// La clé de la vidéo, de bout en bout, comme Frédérick le fera : le bloc M et « dans 30 minutes » dans la base, la régie
// ouverte du disque, le fichier de clé de Mux, puis ce que reçoit un vrai téléphone (le code ESSA22) et l'adresse qu'il ouvre.
// Lancer : RELEVE_DEPOT=/chemin/vers/releve (branche essai-soiree) node --test cle-video.test.mjs
import assert from 'node:assert/strict';
import { createPublicKey, createVerify, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { chromium } from 'playwright-core';
import { construire, sources } from '../construire-essai.mjs';
import { CLE_PUBLIABLE_ESSAI, demarrerServeurEssai, MAITRE_ESSAI } from './serveur-essai.mjs';

const depot = process.env.RELEVE_DEPOT ?? new URL('../../../releve', import.meta.url).pathname;
const importer = (f) => import(pathToFileURL(join(depot, f)).href);
const LECTURE = 'Ess4iLectureDuDirect01';
const KID = 'Ess4iCleDeSignature001';
const paire = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } });

test('la clé de Mux : du fichier au téléphone, contre le bloc M', async () => {
  const { MISE_A_JOUR } = await importer('scripts/soiree-essai/blocs.mjs');
  const { CODE_ESSAI } = await importer('src/config/soireeEssai.ts');
  const { adresseDuFlux } = await importer('src/soiree/video.ts');
  const srv = await demarrerServeurEssai();
  const navigateur = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true });
  try {
    await srv.db.exec(readFileSync(join(depot, 'supabase/essai/essai.sql'), 'utf8'));
    await srv.db.exec(MISE_A_JOUR);
    const app = async (fonction, corps) => (await (await fetch(`${srv.adresse}/rest/v1/rpc/${fonction}`, { method: 'POST',
      headers: { apikey: CLE_PUBLIABLE_ESSAI, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })).json());
    const etat = (p_soiree, p_jeton = null) => app('soiree_etat', { p_code: CODE_ESSAI, p_soiree, p_jeton });
    const courante = () => srv.val("select id from prive.soirees where etat <> 'terminee' order by id desc limit 1");

    const fichier = join(mkdtempSync(join(tmpdir(), 'regie-')), 'Regie-essai.html');
    writeFileSync(fichier, construire(sources()));
    const contexte = await navigateur.newContext({ viewport: { width: 1470, height: 790 }, locale: 'fr-CA' });
    await contexte.addInitScript((r) => { globalThis.REGLAGES_REGIE_ESSAI = r; }, { adresse: srv.adresse, clePubliable: CLE_PUBLIABLE_ESSAI });
    const page = await contexte.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    const connecter = async () => {
      await page.goto(pathToFileURL(fichier).href);
      await page.fill('#code-maitre', MAITRE_ESSAI);
      await page.click('#ouvrir-session');
      await page.locator('#mux-lecture').waitFor({ state: 'visible' });
    };

    // Les deux formes que Mux peut donner : le fichier .pem téléchargé, ou le texte en base64
    for (const [nom, contenu] of [['cle.pem', paire.privateKey], ['cle.txt', Buffer.from(paire.privateKey).toString('base64')]]) {
      assert.match(await srv.val('select prive.essai_dans(30)'), /^Pratique prête/);
      const id = await courante();
      assert.equal(await srv.val('select cle_video from prive.soirees where id = $1', [id]), null, 'une pratique neuve n\'a pas de clé : à redéposer chaque fois');
      await connecter();
      await page.fill('#mux-lecture', LECTURE);
      await page.fill('#mux-kid', KID);
      await page.setInputFiles('#mux-fichier', { name: nom, mimeType: 'text/plain', buffer: Buffer.from(contenu) });
      await page.locator('#signer-cle:not([disabled])').click();
      await page.getByText(/^Clé déposée · valide jusqu’à/).waitFor();
      const secret = Buffer.from(contenu).toString().slice(100, 160);
      assert.ok(!(await page.content()).includes(secret), 'la clé privée ne reste pas dans la page');
      assert.ok(!JSON.stringify(srv.journal ?? []).includes(secret), 'et ne part jamais au serveur');

      // Avant l'ouverture de la salle : le téléphone n'a rien ; dès la salle : la clé, à ESSA22
      assert.equal((await etat(id)).video ?? null, null);
      await srv.val("update prive.soirees set heure_prevue = now() + interval '9 minutes' where id = $1 returning id", [id]);
      await page.getByRole('button', { name: 'Ouvrir la salle' }).click();
      await page.getByRole('button', { name: 'Commencer' }).waitFor();
      const jeton = (await app('soiree_entrer', { p_code: CODE_ESSAI, p_soiree: id, p_jeton: null, p_soirees_avant: 0 })).jeton;
      const { video } = await etat(id, jeton);
      const [entete, charge, signature] = video.cle.split('.');
      const lire = (s) => JSON.parse(Buffer.from(s, 'base64url').toString());
      assert.deepEqual(lire(entete), { alg: 'RS256', typ: 'JWT', kid: KID });
      const c = lire(charge);
      assert.deepEqual([c.sub, c.aud, c.kid], [LECTURE, 'v', KID]);
      assert.equal(c.exp * 1000, Date.parse(video.expire));
      assert.ok(c.exp * 1000 > Date.now() + 60 * 60_000, 'la clé couvre toute la soirée');
      assert.ok(createVerify('RSA-SHA256').update(`${entete}.${charge}`).verify(createPublicKey(paire.publicKey), signature, 'base64url'), 'Mux reconnaîtra la signature');
      assert.equal(adresseDuFlux(video.cle), `https://stream.mux.com/${LECTURE}.m3u8?token=${encodeURIComponent(video.cle)}`);
      // Un code inconnu n'a jamais la clé
      assert.doesNotMatch(JSON.stringify(await app('soiree_etat', { p_code: 'ZZZZZZ', p_soiree: id, p_jeton: null })), new RegExp(signature.slice(0, 40)));
    }
    assert.deepEqual(erreurs, []);
  } finally {
    await navigateur.close();
    await srv.fermer();
  }
});

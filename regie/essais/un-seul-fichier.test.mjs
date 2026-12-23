// La régie d'essai en un seul fichier (regie/construire-essai.mjs), ouverte du disque comme Frédérick le fera.
// Lancer : RELEVE_DEPOT=/chemin/vers/releve node --test un-seul-fichier.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

import { chromium } from 'playwright-core';
import { construire, lireReglages, sources, verifierReglages } from '../construire-essai.mjs';
import { CLE_PUBLIABLE_ESSAI, demarrerServeurEssai, MAITRE_ESSAI } from './serveur-essai.mjs';

const BON = { adresse: 'https://abcdefghijklmnopqrst.supabase.co', clePubliable: 'sb_publishable_essai_1' };

test('garde-fou : la vraie base, une clé secrète et des réglages vides sont refusés', () => {
  verifierReglages(BON);
  assert.throws(() => verifierReglages({ ...BON, adresse: 'https://aibjslmnszthvwqtncpu.supabase.co' }), /VRAIE base/);
  assert.throws(() => verifierReglages({ ...BON, adresse: '' }), /pas encore branchée/);
  assert.throws(() => verifierReglages({ ...BON, clePubliable: 'sb_secret_x' }), /clé publiable/);
  assert.throws(() => verifierReglages({ ...BON, adresse: 'https://exemple.com' }), /forme/);
});

test('ce qui est écrit dans la branche : vide, ou un vrai projet d’essai', () => {
  const r = lireReglages(sources().regie);
  if (r.adresse || r.clePubliable) verifierReglages(r);
});

test('un double clic sur le fichier : la page marche, se connecte et ouvre la salle', async () => {
  const srv = await demarrerServeurEssai();
  const navigateur = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true });
  try {
    // La soirée de pratique dans 5 minutes
    const id = await srv.val("select prive.soiree_creer((now() at time zone 'America/Toronto') + interval '5 minutes')");
    for (let i = 1; i <= 12; i++) await srv.val('select prive.soiree_question($1, $2, $3, $4, $5, $6, 1)', [id, i, `Question ${i} ?`, 'A', 'B', 'C']);
    const fichier = join(mkdtempSync(join(tmpdir(), 'regie-')), 'Regie-essai.html');
    writeFileSync(fichier, construire(sources()));
    const contexte = await navigateur.newContext({ viewport: { width: 860, height: 1000 }, locale: 'fr-CA' });
    await contexte.addInitScript((r) => { globalThis.REGLAGES_REGIE_ESSAI = r; }, { adresse: srv.adresse, clePubliable: CLE_PUBLIABLE_ESSAI });
    const page = await contexte.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
    await page.goto(pathToFileURL(fichier).href);
    await page.fill('#code-maitre', MAITRE_ESSAI);
    await page.click('#ouvrir-session');
    const salle = page.getByRole('button', { name: 'Ouvrir la salle' });
    await salle.waitFor();
    await salle.click();
    await page.getByRole('button', { name: 'Commencer' }).waitFor();
    assert.equal(await srv.val('select etat from prive.soirees where id = $1', [id]), 'salle');
    // Pour le 2e essai (Mux) : la signature de la clé dans la page est permise ici aussi
    assert.equal(await page.evaluate(() => isSecureContext && typeof crypto.subtle?.sign === 'function'), true);
    assert.deepEqual(erreurs, []);
  } finally {
    await navigateur.close();
    await srv.fermer();
  }
});

// 6c : ce que la régie montre à Fred et à la personne en régie, moment par moment (L.scene), et l'écran lui-même à la
// grandeur du MacBook Air (recopié sur l'écran de 27 pouces) : tout tient sans défiler, à chaque moment.
// Lancer : node --test scene.test.mjs   (captures dans essais/captures/6c-….png)
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { chromium } from 'playwright-core';
import { construire, sources } from '../construire-essai.mjs';
import * as L from '../logique.js';

const CAPTURES = join(dirname(fileURLToPath(import.meta.url)), 'captures');
mkdirSync(CAPTURES, { recursive: true });
const h = Date.parse('2027-02-23T01:00:00Z'); // lundi 22 février 2027, 20 h à Québec
const q = (rang, o, plus = {}) => ({ rang, texte: 'Quel pont de Québec, terminé en 1917, a la plus longue travée cantilever du monde, encore aujourd’hui ?',
  choix: ['Le pont Pierre-Laporte', 'Le pont de Québec', 'Le pont de l’Île'], bonne: 2, pourcentages: [21, 67, 12], totaux: [128, 412, 72],
  ouverte_le: new Date(o).toISOString(), fermee_le: new Date(o + 10000).toISOString(), fin_le: new Date(o + 20000).toISOString(),
  repondu: 498, passent: 412, final: false, ...plus });
const base = { heure_prevue: new Date(h).toISOString(), nb_questions: 12, salle_minutes: 10, salle: { presents: 612, en_jeu: 612 }, video: { expire: new Date(h + 5400e3).toISOString() },
  questions: Array.from({ length: 12 }, (_, i) => ({ rang: i + 1, texte: `Question ${i + 1}`, posee: false })), version: 1 };
const c = { numero: 1, debut: 612, avant: 498, etapeFin: 0, etapeDepuis: null };
const lire = (rang) => ({ ...q(rang, 0), ouverte_le: null });
const s = (t, now, plus = {}) => {
  const x = L.scene({ ...base, ...t }, now, { ...c, ...plus });
  return { ...x, consigne: x.consigne.replace(/\u00a0/g, ' ') };
};

test('la régie : une consigne à la fois, à la bonne heure', () => {
  assert.equal(s({ etat: 'prevue' }, h - 90 * 60e3).consigne, 'Rien à faire avant 19 h 48.');
  assert.equal(s({ etat: 'prevue', video: null }, h - 90 * 60e3).consigne, 'Fais l’étape 3. Ensuite, rien avant 19 h 48.');
  assert.equal(s({ etat: 'prevue' }, h - 26 * 3600e3).consigne, 'Rien à faire aujourd’hui.');
  assert.equal(s({ etat: 'prevue' }, h - 12 * 60e3).consigne, 'Dans OBS : « Salle d’attente ». Puis commence la diffusion.');
  assert.equal(s({ etat: 'prevue' }, h - 10 * 60e3).consigne, 'Touche « Ouvrir la salle ».');
  assert.equal(s({ etat: 'salle' }, h - 5 * 60e3).consigne, 'Rien à faire avant 19:59:11.');
  assert.equal(s({ etat: 'salle' }, h - 60e3).consigne, 'Dans 12 s, dans OBS : « Dernière minute ».');
  assert.equal(s({ etat: 'salle' }, h - 48e3).consigne, 'MAINTENANT, dans OBS : « Dernière minute ».');
  assert.equal(s({ etat: 'salle' }, h - 20e3).consigne, 'Le film joue. Dans 20 s : « Moi en direct » dans OBS, puis « Commencer ».');
  assert.equal(s({ etat: 'salle' }, h).consigne, 'Dans OBS : « Moi en direct ». Puis touche « Commencer ».');
  assert.equal(s({ etat: 'en_cours', a_lire: lire(1) }, h + 5e3).consigne, 'Touche le bouton quand Fred dit « Question numéro un ».');
  for (const [d, mot] of [[-1000, 'se prépare'], [3000, 'lit la question'], [12000, 'Fred parle']]) {
    const x = s({ etat: 'en_cours', question: q(4, h), a_lire: lire(5) }, h + d);
    assert.ok(x.consigne.startsWith('Rien à faire.') && x.consigne.includes(mot) && !x.agir, x.consigne);
  }
});

test('Fred : ses mots du conducteur, selon ce qui arrive', () => {
  assert.match(L.phraseNombre(580, 612, 1), /en forme/);
  assert.equal(L.phraseNombre(412, 498, 4), 'Vous êtes 412 à passer à la question cinq !');
  assert.equal(L.phraseNombre(7, 12, 8), 'Il en reste sept. Sept personnes, dans toute la salle.');
  assert.match(L.phraseNombre(1, 3, 8), /Une seule/);
  assert.match(L.phraseNombre(0, 3, 8), /^Zéro\./);
  assert.equal(L.phraseNombre(0, 0, 9), '', 'le « Zéro » ne se dit qu\'une fois');
  assert.match(L.annonceQuestion(6), /moitié/);
  assert.match(L.annonceQuestion(10), /ça rit plus/);
  // Les quatre soirs
  assert.match(L.texteOuverture({ numero: 1, presents: 612 })[1], /Moi, c’est Fred\. Et ce soir, on est 612/);
  assert.match(L.texteOuverture({ numero: 3, presents: 612 })[1], /Re-bonsoir/);
  assert.match(L.texteOuverture({ numero: 4, presents: 612 })[1], /C’est la dernière/);
  assert.match(L.texteFin({ numero: 1, debut: 612, heure: h })[0], /612 personnes, un lundi soir/);
  assert.match(L.texteFin({ numero: 1, debut: 612, heure: h })[1], /^Demain, 20\u00a0h, on recommence/);
  assert.match(L.texteFin({ numero: 4, debut: 612, heure: h })[1], /la dernière des quatre/);
  assert.match(L.texteDevoilement(0, { numero: 4, debut: 612 })[2], /trophée/);
});

const MOT = 'Du 5 décembre au 6 janvier. Après ça, le bonhomme de neige prend ses vacances, lui aussi. Il les a méritées : debout dehors pendant un mois, sans jamais se plaindre du froid, sans café, avec une carotte à la place du nez. Respect.';
// Une question jouée au complet, comme la page : tout ce que Fred voit, aux 100 ms, et combien de temps chaque phrase reste
const suite = (rang, plus, ctx = {}, finalA = 21500, jusqua = 90e3) => {
  const vus = [];
  for (let d = 0; d <= jusqua; d += 100) {
    const final = d >= finalA;
    const x = s({ etat: 'en_cours', question: q(rang, h, { mot: MOT, ...plus, final }), a_lire: rang === 12 ? null : { ...lire(rang + 1), mot: 'SECRET' }, questions: [{ rang: 9, texte: 'x', posee: false, mot: 'SECRET' }] },
      h + d, { finalDepuis: final ? h + finalA : null, ...ctx });
    assert.doesNotMatch(JSON.stringify(x), /SECRET/);
    const cle = x.dit?.texte ?? (x.parole ? 'PAROLE' : '');
    if (vus.at(-1)?.cle !== cle) vus.push({ cle, debut: d, x });
    vus.at(-1).fin = d;
  }
  return vus;
};
test('8a : une phrase à la fois, chacune garde tout son temps ; le nombre attend que Fred ait fini', () => {
  assert.equal(L.dureeParole('Oui.'), 4000, 'jamais moins de 4 s');
  assert.ok(L.dureeParole(MOT) > 25e3, 'un petit mot long a tout son temps');
  for (const mot of ['Personne l’a encore battu.', MOT]) {
    for (const finalA of [15e3, 21500, 60e3]) {
      const v = suite(5, { mot }, {}, finalA, 120e3);
      const textes = v.map((e) => e.cle);
      assert.deepEqual([textes[0], textes[1]], ['', '…'], 'rien avant la fin des 10 s, puis un silence');
      assert.equal(v[1].debut, 10e3);
      assert.match(textes[2], /^C’est terminé ! La bonne réponse… c’est la B : Le pont de Québec !$/);
      assert.equal(textes[3], mot);
      assert.equal(v[3].x.dit.brut, true);
      assert.match(textes.at(-2), /^Vous êtes 412 à passer à la question six !$/);
      assert.match(textes.at(-1), /Question numéro six\.\*\*$/);
      assert.ok(v.at(-2).debut >= finalA, 'jamais le nombre avant qu\'il soit final');
      for (const e of v.slice(2, -1)) if (e.x.dit.duree) assert.ok(e.fin - e.debut + 100 >= L.dureeParole(e.cle) - 100, `${e.cle} : ${e.fin - e.debut} ms`);
      assert.equal(v.at(-1).x.agir, true);
    }
  }
  // Sans petit mot et le nombre en retard : une phrase pour remplir, jamais la même deux fois de suite
  const attente = (r) => suite(r, { mot: null }, {}, 60e3, 40e3).at(-1).cle;
  for (let i = 1; i < 11; i++) { assert.ok(L.PHRASES_ATTENTE.includes(attente(i))); assert.notEqual(attente(i), attente(i + 1)); }
  // Les éliminés, aux questions 3 et 8
  assert.ok(suite(3, {}).some((e) => /éliminé/.test(e.cle)) && !suite(4, {}).some((e) => /éliminé/.test(e.cle)));
  // La 11 et la 12 : le long texte seulement une fois le petit mot fini
  for (const rang of [11, 12]) {
    const v = suite(rang, { mot: MOT });
    assert.equal(v.at(-1).cle, 'PAROLE');
    assert.ok(v.at(-1).debut >= 12e3 + L.dureeParole(MOT));
  }
});

test('la régie peut toucher le bouton dès que le nombre est final, même si Fred va plus vite que ses temps', () => {
  const x = suite(5, {}, {}, 15e3).find((e) => e.fin >= 16e3 && e.x.dit).x;
  assert.ok(x);
  const t = { etat: 'en_cours', question: q(5, h, { mot: MOT, final: true }), a_lire: lire(6) };
  const y = s(t, h + 23e3, { finalDepuis: h + 21500 });
  assert.equal(y.consigne, 'Fred parle. Touche le bouton quand il dit « Question numéro six ».');
  assert.equal(y.bouton, null, 'le bouton du serveur, déjà actif');
  assert.equal(L.boutonPrincipal ? L.boutonPrincipal({ ...base, ...t }, h + 23e3).actif : true, true);
});

test('9a : la question qui tue, quand la moitié tombe ; pas à une personne, ni zéro, ni sous 10', () => {
  assert.equal(L.questionQuiTue(103, 51), true);
  assert.equal(L.questionQuiTue(103, 52), false);
  assert.equal(L.questionQuiTue(9, 3), false);
  assert.equal(L.questionQuiTue(12, 1), false);
  assert.equal(L.questionQuiTue(12, 0), false);
  assert.equal(L.questionQuiTue(null, 4), false, 'page rechargée : on ne sait plus combien ils étaient');
  const v = suite(10, { passent: 51 }, { avant: 103 });
  const rouges = v.filter((e) => e.x.dit?.tue);
  assert.deepEqual(rouges.map((e) => e.cle), ['103 → 51', 'Ouh là là. On était 103. On est 51. **Ça, c’était la question qui tue.**']);
  assert.ok(rouges[0].debut >= 21500, 'jamais avant le nombre final');
  assert.ok(!v.some((e) => /Vous êtes 51/.test(e.cle)));
  assert.match(L.phraseQuiTue(51, 25, 2), /^Encore une ! On était 51\. On est 25\. \*\*Deuxième question qui tue de la soirée\.\*\*$/);
  assert.match(L.phraseQuiTue(25, 12, 3), /C’est moi\. Désolé\.$/);
  assert.ok(suite(11, { passent: 25 }, { avant: 51, tueusesAvant: 1 }).some((e) => /^Encore une/.test(e.cle)));
  assert.ok(!suite(12, { passent: 5 }, { avant: 51 }).some((e) => e.x.dit?.tue), 'jamais à la 12 : c\'est le dévoilement');
});

test('la fin : le film des gagnants seulement s\'il y en a, et « Terminer » 25 s après la fermeture', () => {
  const t = { etat: 'en_cours', question: q(12, h, { final: true, passent: 9 }), a_lire: null, sans_faute: 9 };
  assert.equal(s({ ...t, question: { ...t.question, mot: MOT } }, h + 30e3).bouton.actif, false, 'pas pendant le petit mot');
  assert.equal(s(t, h + 30e3).bouton.etape, 1);
  assert.equal(s({ ...t, sans_faute: 0 }, h + 30e3).bouton.etape, 2, 'aucun gagnant : pas de film');
  assert.equal(s(t, h + 50e3, { etapeFin: 1, etapeDepuis: h + 40e3 }).bouton.actif, false);
  assert.equal(s(t, h + 65e3, { etapeFin: 1, etapeDepuis: h + 40e3 }).bouton.actif, true);
  assert.equal(s(t, h + 64e3, { etapeFin: 3, etapeDepuis: h + 40e3 }).bouton.actif, false);
  assert.deepEqual(s(t, h + 66e3, { etapeFin: 3, etapeDepuis: h + 40e3 }).bouton, { texte: 'Terminer la soirée…', terminer: true, actif: true });
});

test('l\'écran : tout tient sans défiler, à chaque moment, sur le MacBook Air et dans une petite fenêtre', async () => {
  const fichier = join(mkdtempSync(join(tmpdir(), 'scene-')), 'r.html');
  // La même page, avec un serveur joué par l'essai (aucun réseau)
  const page0 = sources();
  writeFileSync(fichier, construire(page0));
  const nav = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true });
  try {
    const p = await (await nav.newContext({ viewport: { width: 1470, height: 790 }, locale: 'fr-CA' })).newPage();
    const erreurs = [];
    p.on('pageerror', (e) => erreurs.push(e.message));
    await p.addInitScript(() => { globalThis.REGLAGES_REGIE_ESSAI = { adresse: 'http://127.0.0.1:9', clePubliable: 'sb_publishable_x' }; });
    let tableau; let now; let depart = null; // depart : l'horloge du serveur avance (sinon elle est arrêtée)
    await p.route('http://127.0.0.1:9/**', (route) => {
      const f = route.request().url().split('/').pop();
      const t = now + (depart === null ? 0 : Date.now() - depart);
      const soiree = { id: 1, heure_prevue: base.heure_prevue, etat: tableau.etat };
      const corps = f === 'regie_session' ? { resultat: 'ok', session: 'x', expire_le: new Date(Date.now() + 3 * 3600e3).toISOString() }
        : f === 'regie_soirees' ? { resultat: 'ok', soirees: [soiree] } : { resultat: 'ok', id: 1, ...tableau };
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { date: new Date(t).toUTCString(), 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-expose-headers': 'date' }, body: JSON.stringify({ ...corps, t: new Date(t).toISOString() }) });
    });
    const finale = (rang, plus) => q(rang, h, { final: true, ...plus });
    const moments = [
      ['1-ouverture', { etat: 'salle' }, h - 20e3],
      ['2-lis', { etat: 'en_cours', question: q(5, h), a_lire: lire(6) }, h - 2000],
      ['3-lecture', { etat: 'en_cours', question: q(5, h), a_lire: lire(6) }, h + 3500],
      ['4-silence', { etat: 'en_cours', question: q(5, h, { passent: 1024 }), a_lire: lire(6) }, h + 11e3],
      ['4a-reponse', { etat: 'en_cours', question: q(5, h, { passent: 1024, mot: MOT }), a_lire: lire(6) }, h + 14e3],
      ['4b-mot', { etat: 'en_cours', question: q(5, h, { mot: MOT }), a_lire: lire(6) }, h + 26e3],
      ['4c-mot-court', { etat: 'en_cours', question: q(5, h, { mot: 'Quatre soirs de suite. Après ça, je dors.' }), a_lire: lire(6) }, h + 26e3],
      ['5-nombre', { etat: 'en_cours', question: finale(3, { passent: 580 }), a_lire: lire(4) }, h + 27e3],
      ['5b-elimines', { etat: 'en_cours', question: finale(3, { passent: 580 }), a_lire: lire(4) }, h + 40e3],
      ['5c-suivante', { etat: 'en_cours', question: finale(5, { passent: 580 }), a_lire: lire(6) }, h + 60e3],
      ['6-zero', { etat: 'en_cours', question: finale(8, { passent: 0 }), a_lire: lire(9) }, h + 27e3],
      ['7-derniere', { etat: 'en_cours', question: finale(11, { passent: 14 }), a_lire: lire(12) }, h + 60e3],
      ['8-devoilement', { etat: 'en_cours', question: finale(12, { passent: 9 }), a_lire: null, sans_faute: 9 }, h + 60e3],
      ['9-pause', { etat: 'pause', question: finale(4), a_lire: lire(5) }, h + 60e3],
    ];
    for (const [l, ht, court] of [[1470, 790, ''], [860, 1000, '-860']]) {
      for (const [nom, t, quand] of moments) {
        tableau = { ...base, ...t }; now = quand;
        await p.setViewportSize({ width: l, height: ht });
        await p.goto(pathToFileURL(fichier).href);
        await p.fill('#code-maitre', 'x');
        await p.click('#ouvrir-session');
        await p.waitForFunction(() => document.querySelector('#consigne')?.textContent);
        await p.waitForTimeout(300);
        const attendu = { '2-lis': /^2$/, '3-lecture': /^[67]$/, '4-silence': /~1024/, '4a-reponse': /~1024/, '4b-mot': /~412/, '4c-mot-court': /~412/, '5-nombre': /^580/, '5b-elimines': /^580/, '5c-suivante': /^580/, '6-zero': /^0/ }[nom];
        if (attendu) assert.match(await p.evaluate(() => [...document.querySelectorAll('#q-rebours-chiffre, #q-decompte-chiffre, #q-nombre-n')].filter((e) => e.checkVisibility({ visibilityProperty: true })).map((e) => e.textContent).join('')), attendu, nom);
        else assert.equal(await p.isVisible('#parole'), true, nom);
        await p.screenshot({ path: join(CAPTURES, `6c-${nom}${court}.png`) });
        const pb = await p.evaluate(() => {
          const sortis = [];
          for (const e of document.querySelectorAll('#regie *')) {
            if (!e.checkVisibility({ visibilityProperty: true }) || !e.getClientRects().length) continue;
            const r = e.getBoundingClientRect();
            if (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < 0) sortis.push(e.id || e.className || e.tagName);
          }
          const temps = document.querySelector('#q-temps').getBoundingClientRect();
          for (const e of document.querySelectorAll('#q-temps *')) {
            if (e.checkVisibility({ visibilityProperty: true }) && e.scrollWidth > temps.width + 1) sortis.push(`${e.id} déborde sur la question`);
          }
          for (const id of ['parole', 'q-haut', 'q-parle', 'q-dire', 'question']) {
            const e = document.getElementById(id);
            if (e.checkVisibility() && e.scrollHeight > e.clientHeight + 1) sortis.push(`${id} coupé (${e.scrollHeight} > ${e.clientHeight})`);
          }
          return sortis;
        });
        assert.deepEqual(pb, [], `${nom} à ${l} × ${ht}`);
      }
    }
    // 9a dans la vraie page : elle a vu 103 joueurs au compte à rebours, puis 51 passent ; le rouge suit, et rien ne déborde
    for (const [l, ht, court] of [[1470, 790, ''], [860, 1000, '-860']]) {
      await p.setViewportSize({ width: l, height: ht });
// L'horloge du serveur avance d'un trait (la page se méfie d'un saut) : c'est la question qui recule dans le temps
      now = h; depart = Date.now();
      const jouer = (plus, d) => { tableau = { ...base, salle: { presents: 600, en_jeu: 103 }, etat: 'en_cours', question: q(10, h + Date.now() - depart - d, { passent: 51, totaux: [31, 51, 21], pourcentages: [30, 50, 20], ...plus }), a_lire: lire(11) }; };
      jouer({}, -2000);
      await p.goto(pathToFileURL(fichier).href);
      await p.fill('#code-maitre', 'x');
      await p.click('#ouvrir-session');
      await p.waitForFunction(() => document.querySelector('#consigne')?.textContent);
      jouer({ final: true }, 22e3);
      await p.waitForFunction(() => document.querySelector('#question.tue'), null, { timeout: 15e3 });
      for (const [nom, attendu] of [['silence', /^103 → 51$/], ['phrase', /^Ouh là là\./]]) {
        await p.waitForFunction((r) => new RegExp(r).test(document.querySelector('#q-dire').textContent), attendu.source, { timeout: 15e3 });
        await p.screenshot({ path: join(CAPTURES, `9a-${nom}${court}.png`) });
        assert.equal(await p.evaluate(() => ['q-parle', 'q-dire', 'question'].every((id) => { const e = document.getElementById(id); return e.scrollHeight <= e.clientHeight + 1; })), true, nom);
      }
      await p.waitForFunction(() => !document.querySelector('#question.tue') && /numéro onze/.test(document.querySelector('#q-dire').textContent), null, { timeout: 25e3 });
    }
    assert.deepEqual(erreurs, []);
  } finally {
    await nav.close();
  }
});

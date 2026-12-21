// Test de la lecture du lien de la page d'installation (EX-a, 21 décembre 2026).
// Lancer avec : node --test tests/lien.test.mjs
//
// LES MÊMES EXEMPLES sont dans l'app (dépôt `releve`, `src/accueil/nip.test.ts`, EXEMPLES_LIEN) : la page doit lire
// ce que l'app écrit (« #H3M8RT.9yno ») et afficher exactement la même heure que le message. Si un exemple change
// d'un côté, il change de l'autre aussi.
//
// Le test lit le bloc « LIEN » du script de index.html tel quel (entre « LIEN : début » et « LIEN : fin ») :
// c'est le vrai code de la page qui est essayé. Rien de ce dossier n'est chargé par la page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const debut = html.indexOf('// ——— LIEN : début');
const fin = html.indexOf('// ——— LIEN : fin ———');
assert.ok(debut > 0 && fin > debut, 'le bloc LIEN est dans index.html');
const page = new Function(
  `${html.slice(debut, fin)}\nreturn { lireLien, aExpire, heureQuebec, texteLimite, phraseAvant, phraseApres, MARGE_HORLOGE };`,
)();

const espaces = (t) => (t === null ? null : t.replace(/\u00a0/g, ' '));

const EXEMPLES_LIEN = [
  { code: 'H3M8RT', limite: '2026-11-19T19:00:00Z', fin: 'H3M8RT.9yno', texte: 'jeudi 14 h' },
  { code: 'ABC234', limite: '2026-12-24T19:00:00Z', fin: 'ABC234.b1jo', texte: 'jeudi 14 h' },
  { code: 'H3M8RT', limite: '2026-12-22T19:32:41Z', fin: 'H3M8RT.azck', texte: 'mardi 14 h 32' },
  { code: 'ZZZ999', limite: '2027-01-01T05:05:00Z', fin: 'ZZZ999.b9sh', texte: 'vendredi 0 h 05' },
  { code: 'KMN456', limite: '2027-03-14T07:30:00Z', fin: 'KMN456.dhwi', texte: 'dimanche 3 h 30' },
  { code: 'PQR789', limite: '2027-11-07T05:59:00Z', fin: 'PQR789.ku9z', texte: 'dimanche 1 h 59' },
  { code: 'PQR789', limite: '2027-11-07T06:30:00Z', fin: 'PQR789.kuau', texte: 'dimanche 1 h 30' },
  { code: 'STU234', limite: '2029-03-01T00:00:00Z', fin: 'STU234.znc0', texte: 'mercredi 19 h' },
  { code: 'VWX567', limite: '2029-06-01T16:00:00Z', fin: 'VWX567.12iao', texte: 'vendredi 12 h' },
];

test('les exemples partagés avec l’app : le code, la minute de l’heure limite, et la même heure écrite', () => {
  for (const e of EXEMPLES_LIEN) {
    const lu = page.lireLien(`#${e.fin}`);
    assert.equal(lu.nip, e.code, e.fin);
    const minute = Math.floor(Date.parse(e.limite) / 60000) * 60000;
    assert.equal(lu.limite.getTime(), minute, `${e.fin} : la minute, sans les secondes`);
    assert.equal(espaces(page.texteLimite(page.heureQuebec(lu.limite))), e.texte, e.fin);
    assert.equal(espaces(page.phraseAvant(lu.limite)), `Ce lien est pour toi seulement. Il expire ${e.texte}.`);
  }
});

test('un ancien lien (sans heure) et une heure illisible : la page d’aujourd’hui, avec le code', () => {
  assert.deepEqual(page.lireLien('#H3M8RT'), { nip: 'H3M8RT', limite: null });
  assert.deepEqual(page.lireLien('#h3m-8rt'), { nip: 'H3M8RT', limite: null });
  assert.deepEqual(page.lireLien('#H3M%2D8RT'), { nip: 'H3M8RT', limite: null });
  for (const illisible of ['#H3M8RT.', '#H3M8RT.zz-z', '#H3M8RT.12345678', '#H3M8RT.9y%20no', '#H3M8RT.%E9t%E9']) {
    const lu = page.lireLien(illisible);
    assert.equal(lu.nip, 'H3M8RT', illisible);
    assert.equal(lu.limite, null, illisible);
  }
  // Pas de code (ou un mauvais code) : la page sans code (25-P11), même avec une heure.
  assert.deepEqual(page.lireLien(''), { nip: null, limite: null });
  assert.deepEqual(page.lireLien('#'), { nip: null, limite: null });
  assert.deepEqual(page.lireLien('#H3M8R.9yno'), { nip: null, limite: null });
  assert.deepEqual(page.lireLien('#H3M8RO.9yno'), { nip: null, limite: null });
  assert.deepEqual(page.lireLien('#%E0%A4%A'), { nip: null, limite: null }, 'une adresse abîmée ne fait pas planter la page');
});

test('EX-1e : le code se cache 15 minutes après l’heure limite, pas avant', () => {
  const limite = page.lireLien('#H3M8RT.b1jo').limite; // jeudi 24 décembre 2026, 14 h
  assert.equal(page.MARGE_HORLOGE, 15 * 60000);
  assert.equal(page.aExpire(limite, new Date('2026-12-24T18:59:00Z')), false);
  assert.equal(page.aExpire(limite, new Date('2026-12-24T19:00:00Z')), false, 'à l’heure même : encore affiché');
  assert.equal(page.aExpire(limite, new Date('2026-12-24T19:14:59Z')), false);
  assert.equal(page.aExpire(limite, new Date('2026-12-24T19:15:00Z')), true);
  assert.equal(page.aExpire(null, new Date('2030-01-01T00:00:00Z')), false, 'un ancien lien n’expire jamais sur la page');
});

test('EX-T3 : « jusqu’à jeudi 14 h. », puis la date à 6 jours ou plus (« jusqu’au 24 décembre, 14 h. »)', () => {
  const limite = page.lireLien('#H3M8RT.b1jo').limite; // jeudi 24 décembre 2026, 14 h
  assert.equal(espaces(page.phraseApres(limite, new Date('2026-12-24T19:20:00Z'))), "Il était valide jusqu'à jeudi 14 h.");
  assert.equal(espaces(page.phraseApres(limite, new Date('2026-12-30T04:59:00Z'))), "Il était valide jusqu'à jeudi 14 h.", 'mardi soir : 5 jours');
  assert.equal(espaces(page.phraseApres(limite, new Date('2026-12-30T05:00:00Z'))), "Il était valide jusqu'au 24 décembre, 14 h.", 'mercredi 0 h : 6 jours');
  assert.equal(espaces(page.phraseApres(limite, new Date('2027-02-01T12:00:00Z'))), "Il était valide jusqu'au 24 décembre, 14 h.");
  const premier = page.lireLien('#ZZZ999.b9sh').limite; // vendredi 1er janvier 2027, 0 h 05
  assert.equal(espaces(page.phraseApres(premier, new Date('2027-01-08T12:00:00Z'))), "Il était valide jusqu'au 1er janvier, 0 h 05.");
  const minutes = page.lireLien('#H3M8RT.azck').limite;
  assert.equal(espaces(page.phraseApres(minutes, new Date('2026-12-22T20:00:00Z'))), "Il était valide jusqu'à mardi 14 h 32.");
});

test('l’heure est toujours celle de Québec, quel que soit le fuseau du téléphone', () => {
  // Le test roule dans le fuseau de la machine ; le résultat ne doit pas en dépendre.
  const h = page.heureQuebec(new Date('2026-12-24T19:00:00Z'));
  assert.deepEqual(
    { jourSemaine: h.jourSemaine, heure: h.heure, minute: h.minute, jour: h.jour, mois: h.mois },
    { jourSemaine: 4, heure: 14, minute: 0, jour: 24, mois: 11 },
  );
});

test('jamais le code après l’heure : la page s’arrête avant de l’écrire, de le copier ou de le passer à Google Play', () => {
  const script = html.slice(html.indexOf('var lu = lireLien(location.hash);'));
  const arret = script.indexOf("return; // ni bandeau, ni code");
  assert.ok(arret > 0);
  for (const usage of ["getElementById('nip-valeur')", "getElementById('bandeau').hidden = false", 'RELEVE-NIP:', '&referrer=', 'intent://']) {
    assert.ok(script.indexOf(usage) > arret, `${usage} vient après l'arrêt de la page expirée`);
  }
  assert.ok(html.indexOf("getElementById('bandeau').hidden = false") > html.indexOf("return; // ni bandeau"), 'le bandeau aussi');
  assert.doesNotMatch(html, /history\.replaceState|history\.pushState/, 'l’adresse n’est jamais réécrite');
  assert.match(html, /@media \(prefers-reduced-motion: reduce\)\{\.haut,\.bas\{animation:none\}\}/, 'EX-RM');
});

test('aucune ressource externe : ni script, ni police, ni image venant d’ailleurs', () => {
  assert.doesNotMatch(html, /<script[^>]+src=/);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/);
  assert.doesNotMatch(html, /<img[^>]+src="https?:/);
  assert.doesNotMatch(html, /fetch\(|XMLHttpRequest|sendBeacon|new Image\(/);
});

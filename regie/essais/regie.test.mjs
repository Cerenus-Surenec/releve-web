// Les essais de la régie de « Relève · La Soirée des lanternes ».
// Lancer (depuis regie/essais) : npm install, puis RELEVE_DEPOT=/chemin/vers/releve npm test
//
//   1. La logique pure (logique.js) : heures de Québec, gros bouton, rappel d'archive SL-R3, clé de lecture signée.
//   2. Les vrais appels, par la couche appeler(), au vrai script de la Soirée dans PGlite (serveur-essai.mjs).
//   3. La page elle-même dans un navigateur sans tête (Chrome), de bout en bout : une soirée simulée, avec captures
//      dans essais/captures/.
//
// Jamais la vraie base, jamais le projet d'essai, jamais une vraie clé de Mux : la clé RSA est générée ici.
import assert from 'node:assert/strict';
import { constants, generateKeyPairSync, verify } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import * as L from '../logique.js';
import { CLE_PUBLIABLE_ESSAI, MAITRE_ESSAI, demarrerServeurEssai } from './serveur-essai.mjs';

const ici = dirname(fileURLToPath(import.meta.url));
const CAPTURES = join(ici, 'captures');
mkdirSync(CAPTURES, { recursive: true });

const T = L.TEXTES_REGIE;
const P = L.TEXTES_REGIE_PROVISOIRES;
const NBSP = '\u00a0';

// Une clé RSA de test, comme Mux la donne : le PEM « RSA PRIVATE KEY » (PKCS#1), encodé en base64.
const paire = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const CLE_FICHIER_MUX = Buffer.from(paire.privateKey).toString('base64');
const LECTURE = 'Ess4iLectureDuDirect01';
const KID = 'Ess4iCleDeSignature001';

function verifierJwt(jeton) {
  const [e, c, s] = jeton.split('.');
  const ok = verify('sha256', Buffer.from(`${e}.${c}`), { key: paire.publicKey, padding: constants.RSA_PKCS1_PADDING },
    Buffer.from(s, 'base64url'));
  return { ok, entete: JSON.parse(Buffer.from(e, 'base64url')), champs: JSON.parse(Buffer.from(c, 'base64url')) };
}

// =============================================================================================================
// 1. La logique pure
// =============================================================================================================

test('heures de Québec : horloge, heures courtes, dates, durées, ordinaux', () => {
  const d = '2027-02-15T02:00:00Z'; // 21 h 00 à Québec, le dimanche 14 février 2027
  assert.equal(L.horloge(d), '21:00:00');
  assert.equal(L.heureCourte(d), `21${NBSP}h`);
  assert.equal(L.heureCourte('2027-02-15T01:55:00Z'), `20${NBSP}h${NBSP}55`);
  assert.equal(L.heureCourte('2027-02-15T05:41:00Z'), `0${NBSP}h${NBSP}41`);
  assert.equal(L.dateLongue(d), 'dimanche 14 février');
  assert.equal(L.duree(1128000), `18${NBSP}min${NBSP}48${NBSP}s`);
  assert.equal(L.duree(80000), `1${NBSP}min${NBSP}20${NBSP}s`);
  assert.equal(L.duree(-5), `0${NBSP}s`);
  assert.equal(L.ordinal(1), '1re');
  assert.equal(L.ordinal(2), '2e');
  // Changement d'heure : 23 h 59 HAE le 10 mars 2030 (UTC−4), 23 h 59 HNE le 3 novembre 2030 (UTC−5).
  assert.equal(L.heureCourte('2030-03-11T03:59:00Z'), `23${NBSP}h${NBSP}59`);
  assert.equal(L.heureCourte('2030-11-04T04:59:00Z'), `23${NBSP}h${NBSP}59`);
});

test('quandRelatif : « ce soir », « demain », sinon la date (provisoire)', () => {
  const lundi14h = Date.parse('2027-02-08T19:12:05Z');
  assert.equal(L.quandRelatif('2027-02-09T04:59:00Z', lundi14h), `ce soir, 23${NBSP}h${NBSP}59`);
  assert.equal(L.quandRelatif('2027-02-10T01:55:00Z', lundi14h), `demain, 20${NBSP}h${NBSP}55`);
  assert.equal(L.quandRelatif('2027-02-12T04:59:00Z', lundi14h), `jeudi 11 février, 23${NBSP}h${NBSP}59`);
  // Juste après minuit, la fin du lendemain devient « ce soir ».
  assert.equal(L.quandRelatif('2027-02-09T04:59:00Z', Date.parse('2027-02-08T05:30:00Z')), `ce soir, 23${NBSP}h${NBSP}59`);
});

test('SL-R3 : les textes approuvés, mot pour mot', () => {
  const avant = Date.parse('2027-02-08T19:12:05Z');
  const fin = '2027-02-09T04:59:00Z';
  assert.equal(L.rappelArchive([], avant), null);
  const un = L.rappelArchive([{ numero: 1, resultatsJusquAu: fin }], avant);
  assert.deepEqual(un, { titre: 'Soirée 1 : à archiver', texte: `Après la fin des résultats (ce soir, 23${NBSP}h${NBSP}59), dans le SQL Editor.`, provisoire: false });
  const apres = Date.parse('2027-02-09T05:00:00Z');
  assert.deepEqual(L.rappelArchive([{ numero: 1, resultatsJusquAu: fin }], apres),
    { titre: 'Soirée 1 : à archiver', texte: 'Les résultats sont finis : tu peux l’archiver maintenant, dans le SQL Editor.', provisoire: false });
  assert.deepEqual(L.rappelArchive([{ numero: 2, resultatsJusquAu: fin }, { numero: 1, resultatsJusquAu: fin }], apres),
    { titre: 'Soirées 1 et 2 : à archiver', texte: 'Les résultats sont finis : tu peux les archiver maintenant, dans le SQL Editor.', provisoire: false });
  // Cas que l'approbation ne couvre pas : marqués provisoires.
  assert.equal(L.rappelArchive([{ numero: 1, resultatsJusquAu: fin }, { numero: 2, resultatsJusquAu: fin },
    { numero: 3, resultatsJusquAu: fin }], apres).titre, 'Soirées 1, 2 et 3 : à archiver');
  assert.equal(L.rappelArchive([{ numero: 1, resultatsJusquAu: fin }, { numero: 2, resultatsJusquAu: fin }], avant).provisoire, true);
});

test('la liste de regie_soirees : numéros, soirée à montrer, rappel d\'archive', () => {
  const now = Date.parse('2027-02-15T19:00:00Z');
  const s = (id, h, etat, autre = {}) => ({ id, heure_prevue: h, etat, salle_ouverte_le: null, commencee_le: null,
    terminee_le: null, devoilement_jusqu_au: null, resultats_jusqu_au: null, archivee: false, nb_questions: 12, ...autre });
  // Le serveur trie par heure prévue : le numéro est le rang, pas l'identifiant.
  const liste = L.numeroter([s(5, '2027-02-08T02:00:00Z', 'terminee', { archivee: true, devoilement_jusqu_au: '2027-02-08T02:28:00Z',
    resultats_jusqu_au: '2027-02-09T04:59:00Z' }), s(6, '2027-02-15T02:00:00Z', 'terminee', { devoilement_jusqu_au: '2027-02-15T02:27:00Z',
    resultats_jusqu_au: '2027-02-16T04:59:00Z' }), s(7, '2027-02-22T02:00:00Z', 'prevue')], now);
  assert.deepEqual(liste.map((x) => [x.id, x.numero]), [[5, 1], [6, 2], [7, 3]]);
  assert.equal(L.choisirSoiree(liste).id, 7, 'la prochaine prévue');
  assert.deepEqual(L.soireesAArchiver(liste, now).map((x) => x.numero), [2], 'terminée, pas archivée');
  // Pendant le moment des lanternes : montrée, et pas encore dans le rappel.
  const pendant = L.numeroter([s(1, '2027-02-15T02:00:00Z', 'terminee', { devoilement_jusqu_au: '2027-02-15T02:27:00Z' }),
    s(2, '2027-02-22T02:00:00Z', 'prevue')], Date.parse('2027-02-15T02:25:00Z'));
  assert.equal(L.choisirSoiree(pendant).id, 1, 'le moment des lanternes passe avant');
  assert.deepEqual(L.soireesAArchiver(pendant, Date.parse('2027-02-15T02:25:00Z')), []);
  assert.deepEqual(L.soireesAArchiver(pendant, Date.parse('2027-02-15T02:28:00Z')).map((x) => x.id), [1], 'dès la fin du moment');
  assert.equal(L.choisirSoiree(L.numeroter([s(1, '2027-02-08T02:00:00Z', 'en_cours'), s(2, '2027-02-15T02:00:00Z', 'prevue')], now)).id,
    1, 'une soirée vivante d\'abord');
  assert.equal(L.choisirSoiree(L.numeroter([s(1, '2027-02-08T02:00:00Z', 'terminee'), s(2, '2027-02-15T02:00:00Z', 'terminee')], now)).id,
    2, 'sinon la dernière terminée');
  assert.equal(L.choisirSoiree(L.numeroter([], now)), null);
  assert.deepEqual(L.numeroter(undefined, now), []);
});

test('le gros bouton : un seul geste à la fois, au bon moment', () => {
  const h = Date.parse('2027-02-15T02:00:00Z');
  const base = { heure_prevue: '2027-02-15T02:00:00Z', nb_questions: 12, salle: { en_jeu: 10 } };
  const tot = L.boutonPrincipal({ ...base, etat: 'prevue' }, h - 3600e3);
  assert.deepEqual([tot.geste, tot.actif, tot.aide], ['salle', false, 'Disponible à 20:30:00.'], 'jamais des heures d\'avance');
  assert.equal(L.boutonPrincipal({ ...base, etat: 'prevue' }, h - 30 * 60e3 - 1000).actif, false);
  assert.equal(L.boutonPrincipal({ ...base, etat: 'prevue' }, h - 30 * 60e3).actif, true, '« Ouvrir la salle » à 20 h 30 (SA-a)');
  // Le réglage du serveur, lu dans le tableau (salle_minutes), passe avant les 30 minutes par défaut.
  const dix = L.boutonPrincipal({ ...base, etat: 'prevue', salle_minutes: 10 }, h - 15 * 60e3);
  assert.deepEqual([dix.actif, dix.aide], [false, 'Disponible à 20:50:00.']);
  assert.equal(L.boutonPrincipal({ ...base, etat: 'prevue', salle_minutes: 0 }, h).actif, true);
  const salleTot = L.boutonPrincipal({ ...base, etat: 'salle' }, h - 1000);
  assert.deepEqual([salleTot.geste, salleTot.actif, salleTot.aide], ['commencer', false, 'Disponible à 21:00:00.']);
  assert.equal(L.boutonPrincipal({ ...base, etat: 'salle' }, h).actif, true);
  const aLire = { rang: 1, texte: 'Q1', choix: ['a', 'b', 'c'], bonne: 1 };
  assert.deepEqual(L.boutonPrincipal({ ...base, etat: 'en_cours', a_lire: aLire }, h + 1000),
    { geste: 'question', texte: 'Question suivante', actif: true, aide: null });
  const q = (o, final) => ({ rang: 3, ouverte_le: new Date(o).toISOString(), fermee_le: new Date(o + 10e3).toISOString(),
    fin_le: new Date(o + 20e3).toISOString(), final, passent: 4 });
  const o = h + 60e3;
  // Pendant le compte à rebours, les 10 s, puis le nombre provisoire : éteint.
  for (const t of [o - 2000, o + 5000, o + 15000]) {
    assert.equal(L.boutonPrincipal({ ...base, etat: 'en_cours', question: q(o, false), a_lire: { ...aLire, rang: 4 } }, t).actif, false);
  }
  // Le nombre final : allumé.
  assert.equal(L.boutonPrincipal({ ...base, etat: 'en_cours', question: q(o, true), a_lire: { ...aLire, rang: 4 } }, o + 21e3).actif, true);
  // Pause : rien.
  assert.equal(L.boutonPrincipal({ ...base, etat: 'pause', question: q(o, true), a_lire: aLire }, o + 30e3).geste, 'reprendre', '6c : en pause, le gros bouton reprend');
  // La 12e, finale : « Terminer, c'est à droite ».
  const douze = { ...q(o, true), rang: 12 };
  assert.equal(L.boutonPrincipal({ ...base, etat: 'en_cours', question: douze }, o + 30e3).texte, 'Terminer, c’est à droite');
});

test('« en direct depuis » part de « Commencer » ; le trop_tot de la salle a ses mots', () => {
  const h = Date.parse('2027-02-15T02:00:00Z');
  const t = { heure_prevue: new Date(h).toISOString(), etat: 'en_cours', commencee_le: new Date(h + 95e3).toISOString() };
  assert.equal(L.ligneSousHorloge(t, h + 95e3 + 42e3), `heure du serveur · en direct depuis 42${NBSP}s`);
  assert.equal(L.ligneSousHorloge({ ...t, commencee_le: undefined }, h + 60e3), `heure du serveur · en direct depuis 1${NBSP}min${NBSP}0${NBSP}s`);
  assert.equal(L.ligneSousHorloge({ ...t, etat: 'salle', commencee_le: undefined }, h - 80e3),
    `heure du serveur · tu commences dans 1${NBSP}min${NBSP}20${NBSP}s`);
  assert.equal(L.ligneSousHorloge({ ...t, etat: 'salle', commencee_le: undefined }, h + 5e3), 'heure du serveur', 'pas encore en direct');
  assert.equal(L.texteRefus({ resultat: 'trop_tot' }, 'salle'), P.refus.trop_tot_salle);
  assert.equal(L.texteRefus({ resultat: 'trop_tot' }, 'question'), P.refus.trop_tot);
});

test('le moment de la question : compte à rebours, 10 s, provisoire, final', () => {
  const o = Date.parse('2027-02-15T02:07:24Z');
  const q = { ouverte_le: new Date(o).toISOString(), fermee_le: new Date(o + 10e3).toISOString(),
              fin_le: new Date(o + 20e3).toISOString(), final: false };
  assert.equal(L.momentQuestion(q, o - 2500).moment, 'compte_a_rebours');
  assert.equal(L.chiffreCompteARebours(2500), 3);
  assert.equal(L.chiffreCompteARebours(900), 1);
  assert.equal(L.chiffreCompteARebours(0), 0);
  assert.equal(L.momentQuestion(q, o + 3000).moment, 'ouverte');
  assert.equal(L.secondesRestantes(L.momentQuestion(q, o + 3000).reste), 7);
  assert.equal(L.momentQuestion(q, o + 12e3).moment, 'fermee');
  assert.equal(L.momentQuestion({ ...q, final: true }, o + 21e3).moment, 'finale');
});

test('la clé de lecture de Mux : PKCS#1 (comme Mux) et PKCS#8, signature RS256 vérifiée par la clé publique', async () => {
  const exp = Date.parse('2027-02-15T03:30:00Z');
  for (const fichier of [CLE_FICHIER_MUX, paire.privateKey,
    generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' } }).privateKey]) {
    const cle = await L.importerClePrivee(L.lireClePrivee(fichier));
    const jeton = await L.signerCleLecture({ cle, identifiantLecture: LECTURE, identifiantCle: KID, expMs: exp });
    assert.match(jeton, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    if (fichier !== CLE_FICHIER_MUX && fichier !== paire.privateKey) continue;
    const { ok, entete, champs } = verifierJwt(jeton);
    assert.ok(ok, 'la signature se vérifie avec la clé publique du test');
    assert.deepEqual(entete, { alg: 'RS256', typ: 'JWT', kid: KID });
    assert.deepEqual(champs, { sub: LECTURE, aud: 'v', exp: exp / 1000, kid: KID });
  }
  assert.throws(() => L.lireClePrivee('pas une clé'), /illisible/);
  assert.throws(() => L.lireClePrivee(Buffer.from('bonjour').toString('base64')), /illisible/);
  await assert.rejects(L.importerClePrivee(new Uint8Array([1, 2, 3])), /illisible/);
  assert.equal(L.identifiantMuxValide(LECTURE), true);
  assert.equal(L.identifiantMuxValide('a b'), false);
});

test('l\'échéance de la clé : 1 h 30 après l\'heure prévue, jamais plus de 12 h, jamais déjà passée', () => {
  const h = Date.parse('2027-02-15T02:00:00Z');
  assert.deepEqual(L.echeanceCle(new Date(h).toISOString(), h - 3600e3), { exp: h + 90 * 60e3 });
  assert.deepEqual(L.echeanceCle(new Date(h).toISOString(), h - 11 * 3600e3), { erreur: 'trop_tot' });
  assert.deepEqual(L.echeanceCle(new Date(h).toISOString(), h + 90 * 60e3), { erreur: 'trop_tard' });
});

test('le rapport en texte : toutes les rubriques', () => {
  const rapport = {
    date: '2027-02-14', salle_ouverte_a: '20:55', commencee_a: '21:00', terminee_a: '21:24', fin_devoilement_a: '21:27',
    participants: 612,
    presence: { par_minute: [{ heure: '20:55', presents: 100 }, { heure: '20:56', presents: 300 }],
                maximum: { presents: 604, heure: '21:12' }, minimum: { presents: 580, heure: '21:03' }, moyenne: 595.2 },
    arrivees: { total_avant_debut: 570, en_retard: 30 },
    temps_en_ligne: { moyenne_min: 24.1, mediane_min: 26, moins_de_5: 12, de_5_a_15: 40, plus_de_15: 560, toute_la_soiree: 500 },
    departs: { pendant_la_soiree: 8, par_question: { 0: 3, 4: 5 } },
    questions: [{ rang: 1, texte: 'Q1 ?', bonne: 2, reponses: 560, par_choix: [10, 540, 10], passent: 540,
                  elimines: { mauvaise_reponse: 20, sans_reponse: 10 }, temps: { moyenne_ms: 4200, mediane_ms: 3900, plus_rapide_ms: 800 } }],
    sans_faute: 23,
    participations: { 1: 400, 2: 150, inconnu: 2 },
  };
  const t = L.texteRapport(rapport, 2);
  for (const attendu of ['Le rapport de la 2e soirée', 'Participants : 612', 'Maximum : 604 à 21:12', 'Minimum : 580 à 21:03',
    'Moyenne : 595,2', '20:55 100', 'En retard (spectateurs) : 30', 'médiane 26 min', 'Départs pendant la soirée : 8',
    'avant la question 1 : 3', '1. Q1 ?', 'B ✓ 540', '540 passent', '20 mauvaise réponse', '10 sans réponse',
    `moyenne 4,2${NBSP}s`, `plus rapide 0,8${NBSP}s`, 'Sans-faute : 23', '1re soirée : 400', '2e soirée : 150', 'inconnu : 2']) {
    assert.ok(t.includes(attendu), `« ${attendu} » dans le rapport`);
  }
  const { barres, max } = L.barresPresence(rapport.presence.par_minute, 600, 90);
  assert.equal(max, 300);
  assert.equal(barres[1].h, 90);
  assert.equal(barres[0].h, 30);
});

test('aucun texte provisoire ne double un texte des maquettes, et aucun secret dans les fichiers de la page', async () => {
  const { readFileSync } = await import('node:fs');
  const aplatir = (o) => Object.values(o).flatMap((v) => (typeof v === 'string' ? [v] : aplatir(v)));
  const maquettes = new Set(aplatir(T));
  for (const p of aplatir(P)) assert.ok(!maquettes.has(p), `« ${p} » est déjà un texte des maquettes`);
  for (const f of ['../index.html', '../regie.js', '../logique.js']) {
    // Branche `regie-essai` : la seule adresse permise en plus est celle du projet d'essai, une seule fois (jamais la vraie base).
    const brut = readFileSync(join(ici, f), 'utf8');
    assert.doesNotMatch(brut, /aibjslmnszthvwqtncpu/, `${f} : jamais la vraie base`);
    const contenu = brut.replace("adresse: 'https://ywtkqhspadkjobwjcphn.supabase.co'", "adresse: ''");
    assert.doesNotMatch(contenu, /sb_secret_|PRIVATE KEY-----[A-Za-z0-9]/, `${f} : aucun secret`);
    assert.doesNotMatch(contenu, /\b(localStorage|sessionStorage|indexedDB|caches)\s*\.|document\.cookie\s*=/, `${f} : rien gardé dans le navigateur`);
    // Permis : les adresses de documentation (dans les commentaires), et, dans la politique de sécurité, la base
    // (*.supabase.co) et le serveur local des essais.
    assert.doesNotMatch(contenu, /https?:\/\/(?!www\.w3\.org|www\.mux\.com|xxxxxxxx|\*\.supabase\.co|127\.0\.0\.1:\*)/, `${f} : aucune ressource externe`);
    assert.doesNotMatch(contenu, /<(script|link|img|iframe)[^>]+(src|href)="https?:/, `${f} : aucune ressource externe chargée`);
    assert.doesNotMatch(contenu, /HQ ?Trivia/i, `${f} : jamais le nom du jeu d'origine`);
  }
});

// =============================================================================================================
// 2 et 3. Les vrais appels, puis la page, contre le vrai script dans PGlite
// =============================================================================================================

const srv = await demarrerServeurEssai();
test.after(() => srv.fermer());

const appeler = L.creerAppeleur({ adresse: srv.adresse, clePubliable: CLE_PUBLIABLE_ESSAI });
const quebec = (decalageMs) => srv.val(`select ((now() + make_interval(secs => $1)) at time zone 'America/Toronto')::timestamp::text`,
  [decalageMs / 1000]);
const creerSoiree = async (decalageMs, n = 12, bonnes = []) => {
  const id = await srv.val('select prive.soiree_creer($1::timestamp)', [await quebec(decalageMs)]);
  for (let r = 1; r <= n; r++) {
    await srv.val('select prive.soiree_question($1, $2, $3, $4, $5, $6, $7, $8)',
      [id, r, `Question ${r} : quelle est la bonne réponse ?`, `Premier ${r}`, `Deuxième ${r}`, `Troisième ${r}`, bonnes[r - 1] ?? 1, `Petit mot *${r}* <b>.`]);
  }
  return id;
};
let code;
const codeActif = async () => {
  const { code: c } = await srv.commeApp('select public.admin_generer($1)', [MAITRE_ESSAI]);
  assert.equal(await srv.commeApp('select public.activer_code($1)', [c]), 'ok');
  return c;
};
const viderFreins = () => srv.exec('delete from prive.soiree_echecs; delete from prive.echecs;');

test('appeler() : la clé publiable est exigée, les réglages vides ne partent pas', async () => {
  await assert.rejects(L.creerAppeleur({ adresse: srv.adresse, clePubliable: 'mauvaise' })('soiree_pouls', { p_soiree: null }),
    (e) => e instanceof L.ErreurReseau && e.statut === 401);
  await assert.rejects(L.creerAppeleur({ adresse: '', clePubliable: '' })('soiree_pouls', {}), /pas_reliee/);
  const p = await appeler('soiree_pouls', { p_soiree: null });
  assert.equal(p.aucune, true);
});

test('connexion : mauvais code maître refusé et freiné ; bon code → session de 4 h, gardée hachée ; session échue refusée', async () => {
  await viderFreins();
  assert.equal((await appeler('regie_session', { p_maitre: 'pas-le-bon' })).resultat, 'acces_refuse');
  const r = await appeler('regie_session', { p_maitre: MAITRE_ESSAI });
  assert.equal(r.resultat, 'ok');
  const duree = Date.parse(r.expire_le) - Date.now();
  assert.ok(duree > 3.9 * 3600e3 && duree <= 4 * 3600e3);
  assert.equal(await srv.val('select count(*)::int from prive.sessions_regie where empreinte_session = $1', [r.session]), 0,
    'jamais le jeton en clair');
  const id = await creerSoiree(3600e3);
  assert.equal((await appeler('regie_tableau', { p_session: r.session, p_soiree: id })).resultat, 'ok');
  await srv.exec(`update prive.sessions_regie set expire_le = now() - interval '1 second'`);
  assert.equal((await appeler('regie_tableau', { p_session: r.session, p_soiree: id })).resultat, 'session_refusee');
  for (let i = 0; i < 4; i++) await appeler('regie_session', { p_maitre: 'encore-faux' });
  assert.equal((await appeler('regie_session', { p_maitre: MAITRE_ESSAI })).resultat, 'trop_de_tentatives',
    '5 mauvais codes en 15 minutes : même le bon est freiné');
  await viderFreins();
  await srv.exec('delete from prive.soiree_questions; delete from prive.soirees; delete from prive.sessions_regie;');
});

test('gestes au bon et au mauvais état, compte à rebours, double clic, clé vidéo hors bornes', async () => {
  await viderFreins();
  const { session } = await appeler('regie_session', { p_maitre: MAITRE_ESSAI });
  // SA-a : une heure d'avance, la salle est refusée (trop_tot), rien ne change.
  const tot = await creerSoiree(3600e3);
  assert.equal((await appeler('regie_geste', { p_session: session, p_soiree: tot, p_geste: 'salle' })).resultat, 'trop_tot');
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [tot]), 'prevue');
  const id = await creerSoiree(8 * 60e3);
  const g = (geste) => appeler('regie_geste', { p_session: session, p_soiree: id, p_geste: geste });
  assert.equal((await g('commencer')).resultat, 'etat_invalide');
  assert.equal((await g('question')).resultat, 'etat_invalide');
  assert.equal((await g('pause')).resultat, 'etat_invalide');
  const h0 = await srv.val('select heure_prevue from prive.soirees where id = $1', [id]);
  assert.equal((await g('decaler')).resultat, 'ok');
  assert.equal(Date.parse(await srv.val('select heure_prevue from prive.soirees where id = $1', [id])) - Date.parse(h0), 60e3);
  assert.equal((await g('salle')).resultat, 'ok');
  assert.equal((await g('salle')).resultat, 'etat_invalide');
  assert.equal((await g('decaler')).resultat, 'ok', 'Décaler en salle aussi (avant « Commencer »)');
  assert.equal((await g('commencer')).resultat, 'ok');
  assert.equal((await g('decaler')).resultat, 'etat_invalide', 'plus de Décaler après « Commencer »');
  const q = await g('question');
  assert.equal(q.resultat, 'ok');
  const rebours = (Date.parse(q.ouverte_le) - Date.parse(q.t)) / 1000;
  assert.equal(rebours, 3, 'le « Lis ! » 3 s après le geste (réglage par défaut)');
  // Double clic : deux gestes coup sur coup → une seule question posée.
  assert.equal((await g('question')).resultat, 'trop_tot');
  assert.equal(await srv.val('select count(*)::int from prive.soiree_questions where soiree = $1 and ouverte_le is not null', [id]), 1);
  // Le réglage 4 s est lu au serveur.
  await srv.val(`select prive.soiree_regler('soiree_compte_rebours', 4)`);
  await srv.passer(id, 30);
  const q2 = await g('question');
  assert.equal((Date.parse(q2.ouverte_le) - Date.parse(q2.t)) / 1000, 4);
  await srv.val(`select prive.soiree_regler('soiree_compte_rebours', 3)`);
  const tab = await appeler('regie_tableau', { p_session: session, p_soiree: id });
  assert.equal(tab.compte_rebours, 3);
  assert.equal(L.momentQuestion(tab.question, Date.parse(tab.t)).moment, 'compte_a_rebours');
  assert.equal((await g('pause')).resultat, 'ok');
  assert.equal((await g('pause')).resultat, 'etat_invalide');
  assert.equal((await g('reprendre')).resultat, 'ok');
  // La clé vidéo : signée ici, acceptée ; échéance passée ou à plus de 12 h refusée par le serveur.
  const cle = await L.importerClePrivee(L.lireClePrivee(CLE_FICHIER_MUX));
  const v = (expMs) => L.signerCleLecture({ cle, identifiantLecture: LECTURE, identifiantCle: KID, expMs })
    .then((j) => appeler('regie_video', { p_session: session, p_soiree: id, p_cle: j, p_expire: new Date(expMs).toISOString() }));
  assert.equal((await v(Date.now() + 2 * 3600e3)).resultat, 'ok');
  assert.equal((await v(Date.now() + 13 * 3600e3)).resultat, 'invalide');
  assert.equal((await v(Date.now() - 1000)).resultat, 'invalide');
  assert.equal((await g('terminer')).resultat, 'ok');
  assert.equal((await g('terminer')).resultat, 'etat_invalide');
  await srv.exec('delete from prive.soiree_reponses; delete from prive.soiree_salle; delete from prive.soiree_presence; delete from prive.soiree_questions; delete from prive.soirees; delete from prive.sessions_regie;');
});

test('regie_soirees : une seule liste, triée par heure prévue, avec l\'archive ; le tableau rend les 12 textes', async () => {
  const { session } = await appeler('regie_session', { p_maitre: MAITRE_ESSAI });
  const loin = await creerSoiree(5 * 86400e3, 1);
  const pres = await creerSoiree(3 * 86400e3, 12);
  const avant = srv.journal.length;
  const r = await appeler('regie_soirees', { p_session: session });
  assert.equal(srv.journal.length - avant, 1, 'un seul appel (plus de sondage)');
  assert.equal(r.resultat, 'ok');
  const liste = L.numeroter(r.soirees, Date.parse(r.t));
  assert.deepEqual(liste.map((x) => [x.id, x.numero]), [[pres, 1], [loin, 2]], 'triée par heure prévue, pas par numéro');
  assert.equal((await appeler('regie_soirees', { p_session: 'faux' })).resultat, 'session_refusee');
  const t = await appeler('regie_tableau', { p_session: session, p_soiree: pres });
  assert.equal(t.questions.length, 12);
  assert.deepEqual(t.questions[4], { rang: 5, texte: 'Question 5 : quelle est la bonne réponse ?', posee: false, mot: 'Petit mot *5* <b>.' });
  assert.equal(t.salle_minutes, 10, 'SA-b, 9e passe');
  await srv.exec('delete from prive.soiree_questions; delete from prive.soirees; delete from prive.soiree_echecs;');
});

// ------------------------------------------------------------------------------------------------------------
// 3. La page, dans Chrome sans tête
// ------------------------------------------------------------------------------------------------------------

const { chromium } = await import('playwright-core');
const navigateur = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome', headless: true,
  args: ['--no-first-run', '--disable-background-networking', '--disable-sync', '--disable-component-update'] });
test.after(() => navigateur.close());
const contexte = await navigateur.newContext({ viewport: { width: 860, height: 1000 }, locale: 'fr-CA', timezoneId: 'America/Toronto' });
await contexte.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: srv.adresse });
await contexte.addInitScript(({ adresse, cle }) => {
  globalThis.REGLAGES_REGIE_ESSAI = { adresse, clePubliable: cle };
}, { adresse: srv.adresse, cle: CLE_PUBLIABLE_ESSAI });

let page;
const corpsEnvoyes = []; // tout ce que la page envoie, pour vérifier qu'aucune clé privée ne part jamais
const erreursPage = [];
async function ouvrirPage() {
  page = await contexte.newPage();
  page.on('request', (r) => { if (r.method() === 'POST') corpsEnvoyes.push(r.postData() ?? ''); });
  page.on('pageerror', (e) => erreursPage.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erreursPage.push(m.text()); });
  await page.goto(`${srv.adresse}/regie/`);
}
const attendre = async (condition, message, delai = 15000) => {
  const fin = Date.now() + delai;
  for (;;) {
    if (await condition()) return;
    if (Date.now() > fin) throw new Error(`Délai dépassé : ${message}`);
    await new Promise((ok) => setTimeout(ok, 150));
  }
};
const txt = (sel) => page.textContent(sel).then((s) => (s ?? '').replace(/\s+/g, ' ').trim());
const visible = (sel) => page.isVisible(sel);
const attendreTexte = (sel, attendu, delai) => attendre(async () => {
  const t = await txt(sel).catch(() => '');
  return attendu instanceof RegExp ? attendu.test(t) : t.includes(attendu);
}, `${sel} ≈ ${attendu}`, delai);
const capture = (nom, plein = false) => page.screenshot({ path: join(CAPTURES, `${nom}.png`), fullPage: plein });
const seConnecter = async (maitre = MAITRE_ESSAI) => {
  await page.fill('#code-maitre', maitre);
  await page.click('#ouvrir-session');
};
const rienDansLeNavigateur = () => page.evaluate(async () => ({
  local: localStorage.length, session: sessionStorage.length, cookie: document.cookie,
  bases: (await indexedDB.databases()).length, caches: (await caches.keys()).length,
}));

let s1; // la soirée 1
const telephones = []; // { jeton, enJeu }
// Les téléphones redonnent signe de vie (aux 30 s en vrai) : après un saut de temps simulé, il faut le refaire.
const signesDeVie = async () => {
  for (const t of telephones) await srv.commeApp('select public.soiree_present($1, $2)', [s1, t.jeton]);
  await srv.exec(`update prive.soirees set presents_le = now() - interval '1 minute' where id = ${s1}`);
};
// Le nombre affiché, quand il est visible et dans l'état voulu (un bloc caché garde son vieux texte).
const attendreNombre = (n, etiquette, mots) => attendre(async () => await visible('#q-nombre')
  && (await txt('#q-nombre-etiquette')) === etiquette && (await txt('#q-nombre-n')) === n
  && (!mots || (await txt('#q-nombre-mots')).includes(mots)), `nombre ${n} ${etiquette} ${mots ?? ''}`);

test('page : sans réglages de base, elle le dit et ne fait rien', async () => {
  const p = await navigateur.newPage({ viewport: { width: 860, height: 700 } });
  await p.addInitScript(() => { globalThis.REGLAGES_REGIE_ESSAI = { adresse: '', clePubliable: '' }; });
  await p.goto(`${srv.adresse}/regie/`);
  await p.waitForFunction(() => document.querySelector('#message-connexion')?.textContent.length > 0);
  assert.equal(await p.textContent('#message-connexion'), P.pasReliee);
  assert.equal(await p.isDisabled('#ouvrir-session'), true);
  await p.close();
});

test('page : connexion, mauvais puis bon code maître ; la préparation', async () => {
  await viderFreins();
  await srv.exec('delete from prive.soiree_stats;');
  s1 = await creerSoiree(3600e3, 12, [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3]);
  await ouvrirPage();
  await page.waitForSelector('#connexion:not([hidden])');
  assert.equal(await txt('#connexion-titre'), P.connexionTitre);
  await capture('01-connexion');
  await seConnecter('pas-le-bon');
  await attendreTexte('#message-connexion', P.codeRefuse);
  assert.equal(await page.inputValue('#code-maitre'), '', 'le champ est vidé : le code n\'est jamais gardé');
  await seConnecter();
  await page.waitForSelector('#regie:not([hidden])');
  await attendreTexte('#titre-soiree', 'Préparer la 1re soirée');
  await attendreTexte('#prep-q-texte', T.pretes);
  // La colonne des 12 questions : les textes viennent du tableau, avant même la première.
  await attendre(async () => (await page.$$eval('#liste-questions li .t', (l) => l.map((x) => x.textContent))).length === 12, '12 rangées');
  const textes = await page.$$eval('#liste-questions li .t', (l) => l.map((x) => x.textContent));
  assert.deepEqual(textes, Array.from({ length: 12 }, (_, i) => `Question ${i + 1} : quelle est la bonne réponse ?`));
  assert.deepEqual(await page.$$eval('#liste-questions li .m', (l) => l.map((x) => x.textContent)), Array(12).fill(''));
  assert.match(await txt('#sous-horloge'), /^heure du serveur · la soirée commence dans (59|1) /);
  assert.equal(await txt('#gros-bouton'), P.ouvrirSalle);
  assert.equal(await txt('#salle'), T.horsOndes);
  assert.match(await txt('#prep-code-texte'), /^Session ouverte jusqu’à \d+ h( \d\d)?\.$/);
  assert.equal(await page.inputValue('#code-maitre'), '');
  await capture('02-preparation', true);
});

test('page : la clé de lecture signée sur le Mac, déposée, puis oubliée ; la clé privée ne part jamais', async () => {
  await page.fill('#mux-lecture', LECTURE);
  await page.fill('#mux-kid', KID);
  assert.equal(await page.isDisabled('#signer-cle'), true, 'pas de clé choisie : rien à signer');
  await page.setInputFiles('#mux-fichier', { name: 'releve-signature.pem', mimeType: 'text/plain', buffer: Buffer.from('pas une clé') });
  await attendreTexte('#message-cle', P.cleIllisible);
  await page.setInputFiles('#mux-fichier', { name: 'releve-signature.txt', mimeType: 'text/plain', buffer: Buffer.from(CLE_FICHIER_MUX) });
  await attendreTexte('#message-cle', P.cleFichierChoisi);
  await page.click('#signer-cle');
  await attendreTexte('#message-cle', P.cleOubliee);
  await attendreTexte('#prep-cle-texte', /^Clé déposée · valide jusqu’à/);
  const { cle_video: jwt, cle_video_expire: expire, heure_prevue: h } = (await srv.db.query(
    'select cle_video, cle_video_expire, heure_prevue from prive.soirees where id = $1', [s1])).rows[0];
  const { ok, champs } = verifierJwt(jwt);
  assert.ok(ok, 'la clé déposée se vérifie avec la clé publique du test');
  assert.equal(champs.sub, LECTURE);
  assert.equal(champs.aud, 'v');
  assert.equal(champs.kid, KID);
  assert.equal(champs.exp * 1000, new Date(expire).getTime(), 'échéance du JWT = échéance déposée');
  // Mux compte en secondes : l'échéance est 1 h 30 après l'heure prévue, à la seconde.
  assert.equal(new Date(expire).getTime(), Math.floor((new Date(h).getTime() + 90 * 60e3) / 1000) * 1000);
  assert.equal(await page.inputValue('#mux-fichier'), '', 'le fichier est oublié');
  const privee = paire.privateKey.split('\n').slice(1, -2).join('');
  for (const c of corpsEnvoyes) {
    assert.ok(!c.includes(CLE_FICHIER_MUX.slice(20, 80)) && !c.includes(privee.slice(10, 60)) && !c.includes('PRIVATE'),
      'aucune requête ne contient la clé de signature');
  }
  await capture('03-cle-deposee', true);
});

test('page : la salle, « Décaler » (un geste dont la réponse se perd n\'est jamais refait), « Commencer » au bon moment', async () => {
  assert.equal(await page.isDisabled('#gros-bouton'), true, '« Ouvrir la salle » éteint une heure d\'avance');
  const h = Date.parse(await srv.val('select heure_prevue from prive.soirees where id = $1', [s1]));
  assert.equal(await txt('#aide-bouton'), `Disponible à ${L.horloge(h - 10 * 60e3)}.`, 'SA-b : 10 minutes avant (salle_minutes du serveur)');
  await srv.passer(s1, 3600 - 9 * 60); // 9 minutes avant l'heure prévue
  await attendre(async () => !(await page.isDisabled('#gros-bouton')), '« Ouvrir la salle » allumé à 10 minutes');
  // Le serveur refuse (son réglage a changé derrière la page, comme une horloge du Mac en avance) : la page le dit, puis
  // le geste se reprend tout seul, sans rien doubler.
  await page.route('**/rest/v1/rpc/regie_tableau', (route) => route.abort('internetdisconnected')); // la page garde son tableau
  await srv.val(`select prive.soiree_regler('soiree_salle_minutes', 5)`);
  await page.click('#gros-bouton');
  await attendreTexte('#message-geste', P.refus.trop_tot_salle);
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'prevue', 'rien de changé');
  await capture('04a-salle-trop-tot', true);
  await srv.val(`select prive.soiree_regler('soiree_salle_minutes', 10)`);
  await page.unroute('**/rest/v1/rpc/regie_tableau');
  await attendreTexte('#salle', /^Salle : 0 téléphones$/, 15000);
  assert.equal(await srv.val('select count(*)::int from prive.soirees where id = $1 and salle_ouverte_le is not null', [s1]), 1);
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'salle');
  code = await codeActif();
  for (let i = 0; i < 20; i++) {
    // 7e passe : le serveur tire le jeton et le rend ; le téléphone le garde pour la présence et ses réponses.
    const entree = await srv.commeApp('select public.soiree_entrer($1, $2, $3, $4)', [code, s1, null, i % 3]);
    assert.equal(entree.resultat, 'ok');
    const j = entree.jeton;
    assert.match(j, /^[A-Za-z0-9_-]{22,43}$/);
    await srv.commeApp('select public.soiree_present($1, $2)', [s1, j]);
    telephones.push({ jeton: j, enJeu: true });
  }
  await srv.exec(`update prive.soirees set presents_le = now() - interval '1 minute' where id = ${s1}`);
  await attendreTexte('#salle', 'Salle : 20 téléphones');
  assert.equal(await txt('#gros-bouton'), P.commencer);
  assert.equal(await page.isDisabled('#gros-bouton'), true, '« Commencer » éteint avant l\'heure');
  assert.match(await txt('#aide-bouton'), /^Disponible à \d\d:\d\d:\d\d\.$/);
  // « Décaler » dont la réponse se perd : le serveur l'a fait, la page relit le tableau et le dit ; jamais deux fois.
  const h0 = await srv.val('select heure_prevue from prive.soirees where id = $1', [s1]);
  await page.route('**/rest/v1/rpc/regie_geste', async (route) => {
    await route.fetch(); // le serveur reçoit le geste…
    await route.abort('connectionreset'); // …mais la réponse se perd
  });
  await page.click('#decaler');
  await attendreTexte('#message-geste', P.gestePasse);
  await page.unroute('**/rest/v1/rpc/regie_geste');
  assert.equal(Date.parse(await srv.val('select heure_prevue from prive.soirees where id = $1', [s1])) - Date.parse(h0), 60e3,
    'décalé d\'une seule minute');
  await capture('04-salle', true);
  // L'heure arrive (on la fait passer) : « Commencer » s'allume.
  await srv.passer(s1, 9 * 60 + 100);
  await signesDeVie();
  await attendre(async () => !(await page.isDisabled('#gros-bouton')), 'Commencer allumé');
  await page.click('#gros-bouton');
  await attendreTexte('#gros-bouton', T.questionSuivante);
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'en_cours');
  await attendreTexte('#q-statut', T.preteALire);
  await attendreTexte('#salle', /^Salle : 20 · en jeu : 20$/);
  // « En direct depuis » part de « Commencer » (il y a quelques secondes), pas de l'heure prévue (il y a plus d'une minute).
  assert.match(await txt('#sous-horloge'), /^heure du serveur · en direct depuis \d{1,2} s$/);
  await capture('05-question-1-prete');
});

// 7e passe : répondre sans le code (soirée, rang, choix, jeton, temps).
const repondre = (rang, choix, j) => srv.commeApp('select public.soiree_repondre($1, $2, $3, $4, $5)', [s1, rang, choix, j, 2500]);
const bonnes = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3];
// À chaque question, combien d'éliminés parmi ceux encore en jeu (les autres ont la bonne réponse).
const elimines = [3, 2, 0, 4, 1, 2, 0, 3, 1, 0, 1, 1];

// Essai réel du 28 décembre 2026 : la question remontait pendant qu'on la lisait. Sa place et celle de tout ce qui la suit.
const places = () => page.evaluate(() => ['#q-texte', '#q-choix li:nth-child(1)', '#q-choix li:nth-child(2)', '#q-choix li:nth-child(3)', '#gros-bouton']
  .map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top + scrollY), Math.round(r.height)]; }));
let placesALire;

test('page : double clic sur « Question suivante » → une seule question ; 3… 2… 1… Lis ! ; le décompte de 10 s', async () => {
  // 6c : avant la question 1, c'est l'ouverture de Fred qui est à l'écran
  assert.match(await txt('#parole-texte'), /^Bonsoir tout le monde !.*on est 20 dans la salle\..*Question numéro un !$/);
  const bouton = (await places())[4];
  await page.dblclick('#gros-bouton');
  await attendre(() => visible('#q-rebours'), 'compte à rebours visible');
  assert.equal(await visible('#parole'), false);
  placesALire = await places();
  assert.deepEqual(placesALire[4], bouton, 'le bouton ne bouge jamais');
  await attendre(async () => (await txt('#q-rebours-chiffre').catch(() => '')).match(/^[123]$/), 'compte à rebours');
  await capture('06-compte-a-rebours');
  assert.equal(await srv.val('select count(*)::int from prive.soiree_questions where soiree = $1 and ouverte_le is not null', [s1]), 1,
    'une seule question posée malgré le double clic');
  assert.equal(await srv.val('select version from prive.soirees where id = $1', [s1]) > 0, true);
  await attendreTexte('#q-rebours-chiffre', T.lis, 6000);
  assert.deepEqual(await places(), placesALire, 'rien ne bouge au « Lis ! »');
  await capture('07-lis');
  await attendre(() => visible('#q-decompte'), 'décompte de 10 s', 4000);
  assert.equal(await visible('#q-rebours'), false);
  assert.deepEqual(await places(), placesALire, 'la question ne bouge jamais pendant la lecture');
  assert.match(await txt('#q-statut'), /^LUE À \d\d:\d\d:\d\d$/);
  assert.match(await txt('#q-decompte-mots'), /secondes, depuis ton « Lis ! »/);
  // Les téléphones répondent.
  let k = 0;
  for (const t of telephones.filter((x) => x.enJeu)) {
    const mauvais = k++ < elimines[0];
    await repondre(1, mauvais ? (bonnes[0] % 3) + 1 : bonnes[0], t.jeton);
    if (mauvais) t.enJeu = false;
  }
  await attendreTexte('#q-reponses', 'Réponses : 20 sur 20');
  assert.equal(await page.isDisabled('#gros-bouton'), true, 'éteint pendant les 10 s');
  assert.deepEqual(await places(), placesALire, 'ni quand les réponses arrivent');
  await capture('08-decompte-10-s');
});

test('page : le nombre qui passent, provisoire puis final ; un geste refusé se dit sans rien casser ; pause', async () => {
  await srv.passer(s1, 11);
  await signesDeVie();
  await attendreNombre('~17', T.provisoire, 'question 2');
  await attendre(async () => /^C’est terminé !/.test(await txt('#q-dire')), 'la réponse à dire', 6000);
  assert.equal(await txt('#q-nombre-mots'), 'passent à la question 2 ·');
  assert.equal(await txt('#q-nombre-aide'), P.attenteDerniers);
  assert.equal(await txt('#q-statut'), T.terminee);
  assert.ok((await txt('#q-choix')).includes('✓ Bonne réponse'));
  await capture('09-nombre-provisoire');
  await attendre(async () => (await txt('#q-dire')) === 'Petit mot *1* <b>.', 'le petit mot de la question 1, tel quel', 15000);
  await srv.passer(s1, 10);
  await signesDeVie();
  await attendreNombre('17', T.final, 'question 2');
  assert.equal(await txt('#q-nombre-aide'), T.tuPeuxLAnnoncer);
  assert.equal(await page.isDisabled('#gros-bouton'), false, '« Question suivante » allumé quand le nombre est final');
  assert.match(await txt('#salle'), /en jeu : 17$/);
  assert.deepEqual((await places())[4], placesALire[4], 'le bouton ne bouge pas non plus quand le nombre est final');
  // Le nombre de personnes d'abord et en gros, le pourcentage en petit (Frédérick, 28 décembre 2026)
  assert.deepEqual(await page.$$eval('#q-choix .pourcent', (l) => l.map((x) => [x.querySelector('.n').textContent, x.querySelector('small').textContent.replace(/\s/g, ' ')])),
    [['17', '85 %'], ['3', '15 %'], ['0', '0 %']]);
  // 8a : la suite des phrases de Fred, à son rythme, jusqu'au signal
  await attendre(async () => /^Vous êtes 17/.test(await txt('#q-dire')), 'le nombre', 15000);
  await attendre(async () => (await txt('#q-dire')) === 'Question numéro deux.', 'le signal', 15000);
  assert.equal(await txt('#consigne'), 'Touche le bouton quand Fred dit « Question numéro deux ».');
  await capture('10-nombre-final');
  // Le bas de la fourchette visée (fenêtre de 700 à 900 px à côté d'OBS) : tout tient, rien ne déborde.
  await page.setViewportSize({ width: 720, height: 1000 });
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 720), true, 'aucun défilement de côté à 720 px');
  await capture('10b-nombre-final-720-px');
  await page.setViewportSize({ width: 860, height: 1000 });
  // Un geste refusé par le serveur (la soirée a changé d'état dans son dos) : dit clairement, rien de cassé.
  await srv.exec(`update prive.soirees set etat = 'pause' where id = ${s1}`);
  await page.click('#gros-bouton');
  await attendreTexte('#message-geste', 'Ce geste n’est pas possible maintenant (la soirée est en pause).');
  await attendreTexte('#gros-bouton', T.reprendre);
  assert.equal(await txt('#consigne'), 'Touche « Reprendre » quand c’est réglé.');
  assert.equal(await srv.val('select count(*)::int from prive.soiree_questions where soiree = $1 and ouverte_le is not null', [s1]), 1);
  await capture('11-geste-refuse');
  await page.click('#pause'); // « Reprendre »
  await attendreTexte('#gros-bouton', T.questionSuivante);
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'en_cours');
  await page.click('#pause');
  await attendreTexte('#pause', T.reprendre);
  await page.click('#pause');
  await attendreTexte('#pause', T.pause);
});

test('page : une soirée simulée jusqu\'à la question 12 (éliminations, en jeu, sans-faute)', async () => {
  for (let rang = 2; rang <= 12; rang++) {
    await attendre(async () => !(await page.isDisabled('#gros-bouton')), `Question suivante pour la ${rang}`);
    await page.click('#gros-bouton');
    await attendreTexte('#q-titre', `Question ${rang} sur 12`);
    await srv.passer(s1, 4);
    await signesDeVie();
    let k = 0;
    for (const t of telephones.filter((x) => x.enJeu)) {
      const mauvais = k++ < elimines[rang - 1];
      if (mauvais && k % 2 === 0) { t.enJeu = false; continue; } // pas de réponse : éliminé aussi
      await repondre(rang, mauvais ? (bonnes[rang - 1] % 3) + 1 : bonnes[rang - 1], t.jeton);
      if (mauvais) t.enJeu = false;
    }
    await srv.passer(s1, 21);
    await signesDeVie();
    const attendu = telephones.filter((x) => x.enJeu).length;
    const oracle = await srv.val('select prive.soiree_passent($1, $2)', [s1, rang]);
    assert.equal(oracle, attendu);
    if (rang === 11) {
      await attendreTexte('#parole-texte', /Vous étiez 20 au début\. Vous êtes 3\..*Question numéro douze\.$/);
    } else if (rang < 12) {
      await attendreNombre(String(attendu), T.final, `question ${rang + 1}`);
      await attendreTexte('#salle', `en jeu : ${attendu}`);
    } else {
      await attendreTexte('#parole-texte', 'Ce soir, on était');
    }
    if (rang === 6) {
      const marques = await page.$$eval('#liste-questions li .m', (l) => l.map((x) => x.textContent));
      assert.deepEqual(marques, [...Array(6).fill('✓'), ...Array(6).fill('')], 'questions 1 à 6 posées, la 6 finale');
      await capture('12-question-6', true);
    }
  }
  const sansFaute = telephones.filter((x) => x.enJeu).length;
  assert.equal(sansFaute, 2);
    // 6c : le dévoilement prend la place de la question, puis le même bouton mène jusqu'à « Terminer »
  await attendre(() => visible('#parole'), 'le dévoilement');
  assert.match(await txt('#parole-texte'), /(^|\.)Ce soir, on était 20\..*2 ! 2 sans-faute !/);
  assert.equal(await txt('#gros-bouton'), 'Le film est parti');
  const liste = await page.$$eval('#liste-questions li .m', (l) => l.map((x) => x.textContent));
  assert.deepEqual(liste, Array(12).fill('✓'));
  await capture('13-sans-faute', true);
});

test('page : la fin en quatre crans, sur le même bouton ; un double clic n\'en saute jamais un', async () => {
  await page.dblclick('#gros-bouton');
  await attendreTexte('#consigne', /^Le film joue\. Dans \d+ s : « Moi en direct » dans OBS\.$/);
  assert.equal(await page.isDisabled('#gros-bouton'), true, 'éteint pendant le film des gagnants');
  assert.match(await txt('#parole-texte'), /^Merci\. Pour vrai\. 20 personnes, un \S+ soir/);
  await capture('13b-mot-de-la-fin');
  await attendre(async () => !(await page.isDisabled('#gros-bouton')), 'le film des gagnants est fini', 30000);
  assert.equal(await txt('#gros-bouton'), 'Fred est à l’écran');
  await page.dblclick('#gros-bouton');
  await attendreTexte('#consigne', 'Après « Bonne nuit ! »');
  await page.waitForTimeout(1600);
  await page.click('#gros-bouton');
  await attendreTexte('#consigne', /^Le film joue\. Attends \d+ s\.$/);
  await attendre(async () => !(await page.isDisabled('#gros-bouton')), '« Terminer » allumé après 25 s', 30000);
  assert.equal(await txt('#consigne'), 'Touche « Terminer la soirée… », puis confirme.');
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'en_cours', 'rien n\'est terminé tout seul');
});

test('page : « Terminer » toujours confirmé (Échap = continuer), puis le moment des lanternes', async () => {
  await page.click('#gros-bouton');
  await attendre(() => page.evaluate(() => document.querySelector('#dialogue-terminer').open), 'confirmation ouverte');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'continuer', '« Continuer la soirée » a le focus');
  await capture('14-terminer-confirmation');
  await page.keyboard.press('Escape');
  await attendre(() => page.evaluate(() => !document.querySelector('#dialogue-terminer').open), 'fermée par Échap');
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'en_cours');
  await page.click('#terminer');
  await page.click('#confirmer');
  await attendreTexte('#fin-titre', P.momentLanternes);
  assert.equal(await srv.val('select etat from prive.soirees where id = $1', [s1]), 'terminee');
  assert.match(await txt('#fin-texte'), /^Encore [23] min/);
  assert.equal(await visible('#bande-archive'), false, 'pas de rappel pendant le moment des lanternes');
  await capture('15-moment-des-lanternes');
});

test('page : le rapport, à la demande, lisible, et copié en texte', async () => {
  const rapports = () => srv.journal.filter((j) => j.fonction === 'regie_rapport').length;
  const avant = rapports();
  await page.click('#voir-rapport');
  // On attend le bon état (le rapport dessiné, jusqu'à la dernière rubrique), jamais un délai fixe.
  await attendreTexte('#rapport-corps', /Participations : /, 15000);
  await attendre(async () => !(await page.isDisabled('#voir-rapport')), 'appel du rapport fini');
  assert.equal(rapports(), avant + 1, 'un seul appel, à la demande (aucun autre appel de la page ne demande le rapport)');
  const r = await txt('#rapport');
  for (const attendu of ['Le rapport de la 1re soirée', 'Participants : 20', 'Présents par minute', 'Maximum', 'Temps en ligne',
    'Sans-faute : 2', '1re soirée', '2e soirée', '3e soirée', '12. Question 12']) {
    assert.ok(r.includes(attendu), `« ${attendu} » dans le rapport`);
  }
  assert.ok(await page.$('#rapport svg rect.b'), 'le petit graphique des présents');
  await page.click('#copier-rapport');
  await attendreTexte('#message-rapport', P.rapportCopie);
  const copie = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(copie.startsWith('Le rapport de la 1re soirée'));
  assert.ok(copie.includes('Sans-faute : 2'));
  await page.evaluate(() => document.querySelector('#rapport').scrollIntoView());
  await capture('16-rapport', true);
  // Le même bouton le réduit, sans appel de plus ; il le rouvre à jour.
  assert.equal(await txt('#voir-rapport'), P.reduireRapport);
  await page.click('#voir-rapport');
  assert.equal(await visible('#rapport'), false);
  assert.equal(await txt('#voir-rapport'), P.voirRapport);
  assert.equal(rapports(), avant + 1);
  await page.click('#voir-rapport');
  await attendre(() => visible('#rapport'), 'le rapport rouvert');
  assert.equal(rapports(), avant + 2);
});

test('page : SL-R3 avant la fin des résultats, rien gardé après la fermeture, la 2e soirée à préparer', async () => {
  await srv.passer(s1, 200); // le moment des lanternes est fini
  await attendreTexte('#fin-titre', P.soireeTerminee, 20000);
  await attendre(() => visible('#bande-archive'), 'rappel d\'archive', 20000);
  const fin = await srv.val('select prive.soiree_resultats_jusqu_au($1)', [s1]);
  const maintenant = Date.parse(await srv.val('select now()'));
  assert.equal(await txt('#archive-titre'), 'Soirée 1 : à archiver');
  assert.equal(await txt('#archive-texte'), `Après la fin des résultats (${L.quandRelatif(fin, maintenant)}), dans le SQL Editor.`.replace(/\u00a0/g, ' '));
  assert.equal(await txt('#fin-aide'), T.rappelOBS);
  await capture('17-archive-avant-la-fin');
  assert.deepEqual(await rienDansLeNavigateur(), { local: 0, session: 0, cookie: '', bases: 0, caches: 0 });
  // On ferme la page : la suivante ne sait rien (aucune session, aucun code, aucune clé).
  await page.close();
  await creerSoiree(7 * 86400e3, 12);
  await ouvrirPage();
  await page.waitForSelector('#connexion:not([hidden])');
  assert.deepEqual(await rienDansLeNavigateur(), { local: 0, session: 0, cookie: '', bases: 0, caches: 0 });
  await seConnecter();
  await attendreTexte('#titre-soiree', 'Préparer la 2e soirée');
  await attendre(() => visible('#bande-archive'), 'rappel d\'archive');
  assert.equal(await txt('#archive-titre'), 'Soirée 1 : à archiver');
  assert.match(await txt('#sous-horloge'), /^heure du serveur · \S+ \d+ \S+$/, 'un autre jour : la date du jour');
  // La clé se prépare le jour même (35c-3) : une semaine d'avance, seulement le rappel, pas de champs.
  await attendreTexte('#prep-cle-titre', T.cleLecture);
  assert.equal(await txt('#prep-cle-texte'), T.aPreparerLeJourMeme);
  assert.equal(await visible('#cle-champs'), false);
  assert.equal(await visible('#ce-soir-ligne'), false, '« CE SOIR » seulement le jour de la soirée');
  assert.equal(await page.isDisabled('#gros-bouton'), true, '« Ouvrir la salle » éteint une semaine d\'avance');
  await capture('18-preparer-la-2e', true);
});

test('page : SL-R3 après la fin des résultats, puis deux soirées, puis il disparaît à l\'archive', async () => {
  await srv.passer(s1, 3 * 86400);
  await page.reload();
  await seConnecter();
  await attendre(() => visible('#bande-archive'), 'rappel d\'archive');
  assert.equal(await txt('#archive-titre'), 'Soirée 1 : à archiver');
  assert.equal(await txt('#archive-texte'), T.archiveApresUne);
  await capture('19-archive-maintenant');
  // La 2e soirée (une semaine plus loin) : la salle, Terminer, puis ses résultats finis (on fait passer 9 jours).
  const s2 = await srv.val(`select max(id) from prive.soirees`);
  const { session } = await appeler('regie_session', { p_maitre: MAITRE_ESSAI });
  await srv.passer(s2, 7 * 86400 - 8 * 60); // 8 minutes avant son heure : la salle peut ouvrir (SA-b)
  assert.equal((await appeler('regie_geste', { p_session: session, p_soiree: s2, p_geste: 'salle' })).resultat, 'ok');
  assert.equal((await appeler('regie_geste', { p_session: session, p_soiree: s2, p_geste: 'terminer' })).resultat, 'ok');
  await srv.passer(s2, 9 * 86400);
  await srv.passer(s1, 9 * 86400);
  await creerSoiree(2 * 86400e3, 12); // la 3e, prévue
  await page.reload();
  await seConnecter();
  await attendreTexte('#archive-titre', 'Soirées 1 et 2 : à archiver');
  assert.equal(await txt('#archive-texte'), T.archiveApresPlusieurs);
  await attendreTexte('#titre-soiree', 'Préparer la 3e soirée');
  await capture('20-deux-soirees-a-archiver');
  // Frédérick archive dans le SQL Editor : le rappel suit.
  await srv.val('select prive.soiree_archiver($1)', [s1]);
  await page.reload();
  await seConnecter();
  await attendreTexte('#archive-titre', 'Soirée 2 : à archiver');
  await srv.val('select prive.soiree_archiver($1)', [s2]);
  await page.reload();
  await seConnecter();
  await attendreTexte('#titre-soiree', 'Préparer la 3e soirée');
  await new Promise((ok) => setTimeout(ok, 1500));
  assert.equal(await visible('#bande-archive'), false, 'plus rien à archiver : plus de rappel');
});

test('page : le réseau tousse (le tableau ne répond plus), puis revient', async () => {
  await page.route('**/rest/v1/rpc/regie_tableau', (route) => route.abort('internetdisconnected'));
  await attendre(() => visible('#bande-reseau'), 'bande du réseau', 15000);
  assert.match(await txt('#bande-reseau'), /^Le réseau ne répond pas : le tableau date de \d+ s\. On réessaie\.$/);
  await capture('21-reseau-tousse');
  await page.unroute('**/rest/v1/rpc/regie_tableau');
  await attendre(async () => !(await visible('#bande-reseau')), 'le réseau revient', 15000);
});

test('page : la session échue ramène au code maître, sans boucle qui freine', async () => {
  await srv.exec(`update prive.sessions_regie set expire_le = now() - interval '1 second'`);
  await page.waitForSelector('#connexion:not([hidden])', { timeout: 10000 });
  assert.equal(await txt('#message-connexion'), P.sessionFinie);
  const echecs = await srv.val(`select count(*)::int from prive.soiree_echecs where genre = 'regie'`);
  await new Promise((ok) => setTimeout(ok, 6000));
  assert.equal(await srv.val(`select count(*)::int from prive.soiree_echecs where genre = 'regie'`), echecs,
    'plus aucun appel avec la session échue');
  await capture('22-session-finie');
  assert.deepEqual(await rienDansLeNavigateur(), { local: 0, session: 0, cookie: '', bases: 0, caches: 0 });
});

test('page : aucune erreur dans la console', () => {
  // Les seules erreurs permises : les requêtes que l'essai a lui-même coupées.
  const vraies = erreursPage.filter((e) => !/net::ERR_(CONNECTION_RESET|INTERNET_DISCONNECTED|FAILED)|Failed to load resource/.test(e));
  assert.deepEqual(vraies, []);
});

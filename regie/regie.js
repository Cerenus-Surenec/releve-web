// La régie de « Relève · La Soirée des lanternes » : la page (Safari, sur le Mac de Frédérick, à côté d'OBS).
//
// Ce que la page garde, et où : RIEN dans le navigateur (ni localStorage, ni sessionStorage, ni témoin, ni base
// locale). Le code maître est tapé chaque fois et envoyé une seule fois (regie_session) ; la session de 4 heures, la
// clé de signature de Mux (le temps de signer) et le tableau restent en mémoire de la page seulement, et disparaissent
// à sa fermeture.
//
// Le serveur : les fonctions regie_* et soiree_pouls du script de la Soirée (dépôt releve, branche soiree-lanternes),
// appelées par l'API REST de Supabase avec la clé publiable. Aucune bibliothèque, aucune ressource externe.

import * as L from './logique.js';

const T = L.TEXTES_REGIE;
const P = L.TEXTES_REGIE_PROVISOIRES;

// ---------------------------------------------------------------------------------------------------------------
// Les réglages : quelle base (à remplir plus tard : le projet d'essai « releve-essai », puis la vraie base).
// La clé PUBLIABLE (sb_publishable_…) est faite pour être dans une page. JAMAIS ici : la clé secrète, un mot de
// passe, le code maître, la clé de signature de Mux ou la clé du flux.
// ---------------------------------------------------------------------------------------------------------------
const REGLAGES = {
  adresse: 'https://ywtkqhspadkjobwjcphn.supabase.co',
  clePubliable: 'sb_publishable_NJfjYiID0UMGp01VRxHM4w__UmowTLp',
};
// Les essais (navigateur sans tête, essais/regie.test.mjs) posent leurs propres réglages avant le chargement de la
// page, pour parler à leur serveur local (PGlite). Rien d'autre ne lit cette valeur.
const reglages = globalThis.REGLAGES_REGIE_ESSAI ?? REGLAGES;

const RELIRE_TABLEAU_MS = 2500;      // « relu aux 2 à 3 s, jamais en boucle serrée »
const RELIRE_APRES_ERREUR_MS = 5000;
const RESONDER_MS = 5 * 60 * 1000;   // les soirées (et le rappel d'archive) relues aux 5 minutes
const AVERTIR_SESSION_MS = 15 * 60 * 1000;

const horlogeServeur = L.creerHorlogeServeur();
const appeler = L.creerAppeleur({ adresse: reglages.adresse, clePubliable: reglages.clePubliable, horloge: horlogeServeur });

const etat = {
  session: null,
  sessionExpire: null,
  soirees: [],
  courante: null,         // { id, numero, heure, etat, … }
  tableau: null,
  derniereLecture: 0,
  enErreur: false,
  enVol: false,           // un geste est en route : aucun autre ne part
  cle: null,              // la clé de signature, en octets PKCS#8, le temps de signer seulement
  rapport: null,
  suivi: null,            // 6c : ce que la page retient pour les textes de Fred
  cleOuverte: false,
  minuterieTableau: null,
  minuterieSondage: null,
  minuterieMessage: null,
};

const $ = (id) => document.getElementById(id);
function texte(el, s) {
  const v = s ?? '';
  if (el.textContent !== v) el.textContent = v;
}
function montrer(el, oui) {
  if (el.hidden === oui) el.hidden = !oui;
}
const maintenant = () => horlogeServeur.maintenant();

// ---------------------------------------------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------------------------------------------

function messageGeste(s, genre = 'erreur') {
  const el = $('message-geste');
  el.className = genre;
  texte(el, s);
  clearTimeout(etat.minuterieMessage);
  if (s) etat.minuterieMessage = setTimeout(() => texte(el, ''), 10000);
}

function messageConnexion(s, genre = 'erreur') {
  const el = $('message-connexion');
  el.className = `message ${genre}`;
  texte(el, s);
}

// ---------------------------------------------------------------------------------------------------------------
// Connexion
// ---------------------------------------------------------------------------------------------------------------

function afficherConnexion(message = '') {
  arreterBoucles();
  oublierCle();
  etat.session = null;
  etat.sessionExpire = null;
  etat.tableau = null;
  etat.rapport = null;
  montrer($('regie'), false);
  document.body.classList.remove('direct');
  montrer($('connexion'), true);
  messageConnexion(message);
  $('code-maitre').value = '';
  $('code-maitre').focus();
}

async function ouvrirSession(evenement) {
  evenement.preventDefault();
  const champ = $('code-maitre');
  const code = champ.value;
  champ.value = ''; // jamais gardé, même dans le champ
  if (!code) return;
  const bouton = $('ouvrir-session');
  bouton.disabled = true;
  messageConnexion('', 'ok');
  try {
    const r = await appeler('regie_session', { p_maitre: code });
    if (r?.resultat === 'ok') {
      etat.session = r.session;
      etat.sessionExpire = Date.parse(r.expire_le);
      montrer($('connexion'), false);
      montrer($('regie'), true);
      await decouvrirSoirees();
      relireTableau();
      etat.minuterieSondage = setInterval(() => decouvrirSoirees().catch(() => {}), RESONDER_MS);
    } else if (r?.resultat === 'trop_de_tentatives') {
      messageConnexion(P.tropDEssais);
    } else {
      messageConnexion(P.codeRefuse);
    }
  } catch {
    messageConnexion(remplirReseau());
  } finally {
    bouton.disabled = false;
  }
}

function remplirReseau() {
  return L.remplir(P.reseauTousse, { duree: L.duree(0) });
}

function arreterBoucles() {
  clearTimeout(etat.minuterieTableau);
  clearInterval(etat.minuterieSondage);
  etat.minuterieTableau = null;
  etat.minuterieSondage = null;
}

function sessionFinie() {
  afficherConnexion(P.sessionFinie);
}

// ---------------------------------------------------------------------------------------------------------------
// Les soirées (sondage, en attendant une fonction du serveur qui les liste : voir logique.js)
// ---------------------------------------------------------------------------------------------------------------

async function decouvrirSoirees() {
  if (!etat.session) return;
  // Un seul appel (6e passe) : toutes les soirées, triées par heure prévue, avec « archivée » et la fin du dévoilement.
  const r = await appeler('regie_soirees', { p_session: etat.session });
  if (r?.resultat === 'session_refusee') return sessionFinie();
  if (r?.resultat !== 'ok') return;
  const soirees = L.numeroter(r.soirees, maintenant());
  etat.soirees = soirees;
  const choisie = L.choisirSoiree(soirees);
  if (!choisie || choisie.id !== etat.courante?.id) {
    etat.tableau = null;
    etat.rapport = null;
    montrerRapport(false);
  }
  etat.courante = choisie;
  rendre();
}

// ---------------------------------------------------------------------------------------------------------------
// Le tableau, relu aux 2,5 s (une seule lecture à la fois, jamais en boucle serrée)
// ---------------------------------------------------------------------------------------------------------------

async function lireTableau() {
  if (!etat.session || !etat.courante) return null;
  const r = await appeler('regie_tableau', { p_session: etat.session, p_soiree: etat.courante.id });
  if (r?.resultat === 'session_refusee') {
    sessionFinie();
    return null;
  }
  if (r?.resultat !== 'ok') return null;
  const avant = etat.tableau;
  etat.tableau = r;
  etat.derniereLecture = Date.now();
  etat.enErreur = false;
  // La soirée vient de finir son moment des lanternes, ou de changer d'état : on relit les soirées (rappel d'archive).
  if (avant && (avant.etat !== r.etat || Boolean(avant.devoilement_jusqu_au) !== Boolean(r.devoilement_jusqu_au))) {
    decouvrirSoirees().catch(() => {});
  }
  return r;
}

async function relireTableau() {
  clearTimeout(etat.minuterieTableau);
  if (!etat.session) return;
  let delai = RELIRE_TABLEAU_MS;
  try {
    if (!etat.courante) await decouvrirSoirees();
    await lireTableau();
  } catch {
    etat.enErreur = true;
    delai = RELIRE_APRES_ERREUR_MS;
  }
  rendre();
  if (etat.session) etat.minuterieTableau = setTimeout(relireTableau, delai);
}

// ---------------------------------------------------------------------------------------------------------------
// Les gestes : jamais deux à la fois, jamais en double, et un geste dont la réponse se perd se vérifie avant tout
// ---------------------------------------------------------------------------------------------------------------

const REESSAIS_SALLE = 3;
const PAUSE_REESSAI_SALLE_MS = 2000;

async function faireGeste(geste, essai = 0) {
  if (etat.enVol || !etat.session || !etat.courante) return;
  etat.enVol = true;
  rendre();
  const versionAvant = etat.tableau?.version ?? null;
  try {
    const r = await appeler('regie_geste', { p_session: etat.session, p_soiree: etat.courante.id, p_geste: geste });
    if (r?.resultat === 'ok') {
      messageGeste('');
      await lireTableau().catch(() => {});
      if (geste === 'terminer') decouvrirSoirees().catch(() => {});
    } else if (r?.resultat === 'session_refusee') {
      sessionFinie();
    } else if (r?.resultat === 'trop_tot' && geste === 'salle' && essai < REESSAIS_SALLE) {
      // SA-a : l'horloge du Mac était un peu en avance sur celle du serveur. On le dit, puis le geste se reprend seul
      // (« salle » ne se fait qu'une fois : un 2e essai réussi ne peut rien doubler).
      messageGeste(L.texteRefus(r, geste));
      setTimeout(() => faireGeste('salle', essai + 1), PAUSE_REESSAI_SALLE_MS);
    } else {
      messageGeste(L.texteRefus(r, geste));
      await lireTableau().catch(() => {});
    }
  } catch {
    // La réponse s'est perdue : le serveur a peut-être fait le geste. On relit le tableau (la version dit tout)
    // AVANT de permettre un autre clic : jamais un geste en double.
    messageGeste(P.gesteIncertain);
    let relu = null;
    for (let essai = 0; essai < 4 && !relu; essai++) {
      await new Promise((ok) => setTimeout(ok, 1200));
      relu = await lireTableau().catch(() => null);
    }
    if (relu && versionAvant !== null && relu.version > versionAvant) messageGeste(P.gestePasse, 'ok');
    else if (relu) messageGeste(P.gesteNonPasse);
    else etat.enErreur = true;
  } finally {
    etat.enVol = false;
    rendre();
  }
}

function demanderTerminer() {
  const d = $('dialogue-terminer');
  if (!d.open) d.showModal();
  $('continuer').focus();
}

// ---------------------------------------------------------------------------------------------------------------
// La clé de lecture de Mux (AC-a) : choisie, signée ici, déposée, puis oubliée
// ---------------------------------------------------------------------------------------------------------------

function messageCle(s, genre = 'erreur') {
  const el = $('message-cle');
  el.className = `message ${genre}`;
  texte(el, s);
}

function oublierCle() {
  if (etat.cle) etat.cle.fill(0);
  etat.cle = null;
  const f = $('mux-fichier');
  if (f) f.value = '';
}

async function choisirFichierCle() {
  const fichier = $('mux-fichier').files?.[0];
  oublierCle();
  if (!fichier) return;
  try {
    const contenu = await fichier.text();
    const pkcs8 = L.lireClePrivee(contenu);
    await L.importerClePrivee(pkcs8); // vérifie que c'est bien une clé RSA lisible
    etat.cle = pkcs8;
    messageCle(P.cleFichierChoisi, 'ok');
  } catch {
    oublierCle();
    messageCle(P.cleIllisible);
  }
  rendre();
}

async function signerEtDeposer() {
  const lecture = $('mux-lecture').value.trim();
  const kid = $('mux-kid').value.trim();
  if (!L.identifiantMuxValide(lecture) || !L.identifiantMuxValide(kid)) return messageCle(P.cleChampsManquants);
  if (!etat.cle) return messageCle(P.cleIllisible);
  if (!etat.tableau || !etat.courante) return;
  const ech = L.echeanceCle(etat.tableau.heure_prevue, maintenant());
  if (ech.erreur) return messageCle(ech.erreur === 'trop_tard' ? P.cleTropTard : P.cleTropTot);
  const bouton = $('signer-cle');
  bouton.disabled = true;
  try {
    const cle = await L.importerClePrivee(etat.cle);
    const jeton = await L.signerCleLecture({ cle, identifiantLecture: lecture, identifiantCle: kid, expMs: ech.exp });
    const r = await appeler('regie_video', {
      p_session: etat.session, p_soiree: etat.courante.id, p_cle: jeton, p_expire: new Date(ech.exp).toISOString(),
    });
    if (r?.resultat === 'ok') {
      messageCle(P.cleOubliee, 'ok');
      await lireTableau().catch(() => {});
    } else if (r?.resultat === 'session_refusee') {
      sessionFinie();
    } else {
      messageCle(P.cleRefusee);
    }
  } catch (e) {
    messageCle(e?.message === 'illisible' ? P.cleIllisible : remplirReseau());
  } finally {
    // La clé de signature est oubliée après chaque essai : elle ne reste jamais dans la page.
    oublierCle();
    bouton.disabled = false;
    rendre();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Le rapport (à la demande seulement : environ 60 ms au serveur)
// ---------------------------------------------------------------------------------------------------------------

/** Le rapport ouvert ou réduit ; le bouton, qui reste à sa place, dit ce qu'il fera */
function montrerRapport(ouvert) {
  montrer($('rapport'), ouvert);
  $('voir-rapport').setAttribute('aria-expanded', String(ouvert));
  texte($('voir-rapport'), ouvert ? P.reduireRapport : P.voirRapport);
}

async function voirRapport() {
  if (!etat.session || !etat.courante) return;
  if (!$('rapport').hidden) return montrerRapport(false);
  const bouton = $('voir-rapport');
  bouton.disabled = true;
  try {
    const r = await appeler('regie_rapport', { p_session: etat.session, p_soiree: etat.courante.id });
    if (r?.resultat === 'session_refusee') return sessionFinie();
    if (r?.resultat !== 'ok' || !r.rapport) return messageGeste(L.texteRefus(r));
    etat.rapport = { rapport: r.rapport, archive: r.archive === true, numero: etat.courante.numero };
    dessinerRapport();
  } catch {
    messageGeste(remplirReseau());
  } finally {
    bouton.disabled = false;
  }
}

const SVG = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, enfants = []) {
  const n = tag.startsWith('svg:') ? document.createElementNS(SVG, tag.slice(4)) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'texte') n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const e of enfants) n.append(e);
  return n;
}

function graphiquePresence(parMinute) {
  const largeur = 600;
  const hauteur = 90;
  const { barres, max } = L.barresPresence(parMinute, largeur, hauteur);
  const svg = el('svg:svg', { viewBox: `0 -16 ${largeur} ${hauteur + 34}`, role: 'img',
    'aria-label': `${P.rapport.presentsParMinute} (${P.rapport.maximum.toLowerCase()} ${max})` });
  svg.append(el('svg:line', { x1: 0, y1: hauteur + 0.5, x2: largeur, y2: hauteur + 0.5, stroke: '#2A3A70' }));
  for (const b of barres) {
    // Une cible plus grande que la barre (toute la colonne) pour l'info-bulle.
    const g = el('svg:g');
    g.append(el('svg:title', { texte: `${b.heure} · ${b.presents}` }));
    g.append(el('svg:rect', { class: 'cible', x: b.x, y: 0, width: b.l, height: hauteur }));
    g.append(el('svg:rect', { class: 'b', x: b.x, y: b.y, width: b.l, height: b.h, rx: Math.min(4, b.l / 2) }));
    svg.append(g);
  }
  const libelle = (x, y, s, ancre = 'start') =>
    el('svg:text', { x, y, fill: '#B9C0DA', 'font-size': 12, 'text-anchor': ancre, texte: s });
  svg.append(libelle(0, -4, String(max)));
  if (parMinute.length) {
    svg.append(libelle(0, hauteur + 15, parMinute[0].heure));
    svg.append(libelle(largeur, hauteur + 15, parMinute[parMinute.length - 1].heure, 'end'));
  }
  return el('div', { class: 'graphique' }, [svg]);
}

function dessinerRapport() {
  const r = etat.rapport;
  if (!r) return;
  const lignes = L.lignesRapport(r.rapport, r.numero);
  texte($('rapport-titre'), lignes[0]);
  const corps = $('rapport-corps');
  corps.replaceChildren();
  if (r.archive) corps.append(el('p', { class: 'petit', texte: P.rapportArchive }));
  const questions = [];
  for (const ligne of lignes.slice(1)) {
    if (ligne.startsWith('  ')) { questions.push(ligne.trim()); continue; }
    if (ligne.startsWith(P.rapport.presentsParMinute)) {
      corps.append(el('p', { class: 'ligne-rapport', texte: P.rapport.presentsParMinute }));
      corps.append(graphiquePresence(r.rapport.presence?.par_minute ?? []));
      const details = el('details', {}, [el('summary', { class: 'petit', texte: P.rapport.presentsParMinute })]);
      details.append(el('p', { class: 'petit chiffres', texte: ligne.slice(P.rapport.presentsParMinute.length + 3) }));
      corps.append(details);
      continue;
    }
    if (ligne === `${P.rapport.questions} :`) {
      corps.append(el('p', { class: 'ligne-rapport', texte: ligne }));
      const zone = el('div', { 'data-questions': '' });
      corps.append(zone);
      continue;
    }
    corps.append(el('p', { class: 'ligne-rapport', texte: ligne }));
  }
  const zone = corps.querySelector('[data-questions]');
  if (zone) {
    for (let i = 0; i < questions.length; i += 2) {
      zone.append(el('p', { class: 'ligne-rapport' }, [el('strong', { texte: questions[i] })]));
      if (questions[i + 1]) zone.append(el('p', { class: 'petit', texte: questions[i + 1] }));
    }
  }
  texte($('message-rapport'), '');
  montrerRapport(true);
}

async function copierRapport() {
  const r = etat.rapport;
  if (!r) return;
  const contenu = L.texteRapport(r.rapport, r.numero);
  try {
    await navigator.clipboard.writeText(contenu);
  } catch {
    // Repli : sélectionner le texte dans une zone cachée (rien n'est envoyé ailleurs).
    const zone = el('textarea', { readonly: '' });
    zone.value = contenu;
    zone.style.position = 'fixed';
    zone.style.opacity = '0';
    document.body.append(zone);
    zone.select();
    document.execCommand('copy');
    zone.remove();
  }
  texte($('message-rapport'), P.rapportCopie);
}

// ---------------------------------------------------------------------------------------------------------------
// L'affichage : tout part du dernier tableau et de l'heure du serveur, redessiné 5 fois par seconde
// ---------------------------------------------------------------------------------------------------------------

function titreSoiree(t) {
  const n = etat.courante?.numero ?? 1;
  const ord = L.ordinal(n);
  const node = $('titre-soiree');
  const s = t.etat === 'prevue'
    ? L.remplir(T.preparerLa, { n: ord })
    : L.remplir(T.soireeDu, { n: ord, date: L.dateLongue(t.heure_prevue) });
  if (node.dataset.s === s) return;
  node.dataset.s = s;
  // « 2e » : le « e » en exposant, comme dans les maquettes.
  const [avant, apres] = s.split(ord);
  node.replaceChildren(avant, String(n), el('sup', { texte: ord.slice(String(n).length) }), apres);
}

function rendreSalle(t) {
  const zone = $('salle');
  const vivante = ['salle', 'en_cours', 'pause'].includes(t.etat) || Boolean(t.devoilement_jusqu_au);
  let cle;
  if (!vivante) cle = 'hors';
  else if (t.etat === 'salle') cle = `s:${t.salle.presents}`;
  else cle = `j:${t.salle.presents}:${t.salle.en_jeu}`;
  if (zone.dataset.s === cle) return;
  zone.dataset.s = cle;
  if (!vivante) {
    zone.replaceChildren(el('span', { class: 'pastille-hors', texte: T.horsOndes }));
  } else if (t.etat === 'salle') {
    zone.replaceChildren(`${T.salle} `, el('strong', { texte: String(t.salle.presents) }), ` ${T.telephones}`);
  } else {
    zone.replaceChildren(`${T.salle} `, el('strong', { texte: String(t.salle.presents) }),
      ` ${T.enJeu} `, el('strong', { texte: String(t.salle.en_jeu) }));
  }
}

function rendreBandes(now) {
  // SL-R3 : le rappel d'archive, tant qu'une soirée terminée n'est pas archivée.
  const rappel = L.rappelArchive(L.soireesAArchiver(etat.soirees, now), now);
  montrer($('bande-archive'), Boolean(rappel));
  if (rappel) {
    texte($('archive-titre'), rappel.titre);
    texte($('archive-texte'), rappel.texte);
  }
  // La session de 4 heures qui achève.
  const fin = etat.sessionExpire;
  const bientot = fin && fin - Date.now() < AVERTIR_SESSION_MS;
  montrer($('bande-session'), Boolean(bientot));
  if (bientot) texte($('bande-session'), L.remplir(P.sessionBientot, { heure: L.heureCourte(fin) }));
  // Le réseau qui tousse.
  const vieux = etat.enErreur && etat.derniereLecture;
  montrer($('bande-reseau'), Boolean(etat.enErreur));
  if (etat.enErreur) {
    texte($('bande-reseau'), L.remplir(P.reseauTousse, { duree: L.duree(vieux ? Date.now() - etat.derniereLecture : 0) }));
  }
}

function rendrePrep(t, now) {
  const prevue = t.etat === 'prevue';
  const cle = L.etatCle(t, now);
  // Salle ouverte sans clé : la clé se dépose encore, mais elle ne cache pas le texte de Fred (petit bouton, en bas)
  const cleManque = t.etat === 'salle' && !cle.deposee;
  montrer($('cle-direct'), cleManque);
  texte($('cle-direct'), P.cleDirect);
  const voirPrep = prevue || (cleManque && etat.cleOuverte);
  montrer($('prep'), voirPrep);
  if (!voirPrep) return;
  texte($('prep-titre'), T.preparerLaSoiree);
  texte($('prep-code-titre'), T.codeMaitre);
  texte($('prep-code-texte'), L.remplir(T.sessionOuverte, { heure: L.heureCourte(etat.sessionExpire) }));
  texte($('prep-code-etat'), T.fait);
  const n = t.nb_questions ?? 0;
  const douze = n >= 12;
  texte($('prep-q-titre'), T.questionsDeCeSoir);
  texte($('prep-q-texte'), douze ? T.pretes : L.remplir(P.questionsNombre, { n }));
  texte($('prep-q-rond'), douze ? '✓' : '2');
  $('prep-q-rond').classList.toggle('fait', douze);
  texte($('prep-q-etat'), douze ? T.fait : '');
  // La clé se signe le jour même (au plus 12 h avant sa fin) : avant, seulement le rappel (35c-3).
  const jourMeme = !L.echeanceCle(t.heure_prevue, now).erreur;
  montrer($('cle-champs'), jourMeme); // une clé déjà déposée peut être remplacée (mauvais identifiant)
  texte($('prep-cle-titre'), jourMeme || cle.deposee ? T.clesTitre : T.cleLecture);
  texte($('prep-cle-texte'), cle.deposee
    ? L.remplir(P.cleDeposee, { heure: L.heureCourte(cle.expire) })
    : jourMeme ? `${T.clesTexte} ${P.cleAucune}` : T.aPreparerLeJourMeme);
  texte($('prep-cle-rond'), cle.deposee ? '✓' : '3');
  $('prep-cle-rond').classList.toggle('fait', cle.deposee);
  texte($('prep-cle-etat'), cle.deposee ? T.fait : '');
  $('signer-cle').disabled = !etat.cle;
  const h = Date.parse(t.heure_prevue);
  texte($('prep-h-titre'), T.lHeure);
  const salle = h - L.salleAvantMs(t);
  texte($('prep-h-texte'), L.remplir(T.heureEtSalle,
    { date: L.dateLongue(h), heure: L.heureCourte(h), salle: L.heureCourte(salle) }));
  // « CE SOIR » : seulement le jour de la soirée.
  const leJour = L.partiesQuebec(h).cleJour === L.partiesQuebec(now).cleJour;
  montrer($('ce-soir-titre').parentElement, leJour);
  texte($('ce-soir-titre'), T.ceSoir);
  texte($('ce-soir-ligne'), L.remplir(T.ceSoirLigne, {
    preparer: L.heureMinute(Math.min(now, salle)), salle: L.heureMinute(salle),
    debut: L.horloge(h), fin: L.heureMinute(h + 25 * 60000),
  }));
}

// ---------------------------------------------------------------------------------------------------------------
// 6c : l'écran du direct (voir L.scene) : ce que Fred dit en haut, la consigne et le gros bouton en bas
// ---------------------------------------------------------------------------------------------------------------

/** Ce que la page retient de la soirée pour les textes de Fred ; recommencé à chaque soirée */
function suivre(t, now) {
  if (etat.suivi?.id !== etat.courante.id) {
    etat.suivi = { id: etat.courante.id, debut: null, rang: 0, avant: null, etapeFin: 0, etapeDepuis: null, pasFinal: 0, finalRang: 0, finalDepuis: null, tueuses: new Set() };
  }
  const s = etat.suivi;
  const q = t.question;
  if (q && ['compte_a_rebours', 'ouverte'].includes(L.momentQuestion(q, now).moment)) {
    if (s.rang !== q.rang) { s.rang = q.rang; s.avant = t.salle.en_jeu; }
    if (q.rang === 1) s.debut = t.salle.en_jeu;
  }
  const avant = s.rang === q?.rang ? s.avant : null;
  if (q && L.momentQuestion(q, now).moment !== 'finale') s.pasFinal = q.rang;
  else if (q) {
    // Page rechargée après le nombre final : l'heure prévue (finalDepuis null), pour ne pas tout redire du début
    if (s.finalRang !== q.rang) { s.finalRang = q.rang; s.finalDepuis = s.pasFinal === q.rang ? now : null; }
    if (!L.estDerniere(t) && L.questionQuiTue(avant, q.passent)) s.tueuses.add(q.rang);
  }
  return { numero: etat.courante.numero, debut: s.debut, avant,
           etapeFin: s.etapeFin, etapeDepuis: s.etapeDepuis,
           finalDepuis: s.finalRang === q?.rang ? s.finalDepuis : null, tueusesAvant: [...s.tueuses].filter((r) => r < (q?.rang ?? 0)).length };
}

/** Un guillemet ou un « ! » ne se retrouve jamais seul au bout d'une ligne */
const insecable = (s) => s.replace(/« /g, '«\u00a0').replace(/ (?=[»!?:;])/g, '\u00a0');

/** « **mot** » en or, « *indication* » en gris */
function paragraphe(s, classe = '') {
  const p = el('p', classe ? { class: classe } : {});
  for (const bout of insecable(s).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
    if (bout.startsWith('**')) p.append(el('strong', { texte: bout.slice(2, -2) }));
    else if (bout.startsWith('*')) p.append(el('em', { texte: bout.slice(1, -1) }));
    else p.append(bout);
  }
  return p;
}

/** Le petit mot, tel qu'il est écrit dans la base (les * restent des *) */
function brut(s, classe = '') {
  return el('p', { class: classe || 'mot', texte: insecable(s) });
}

/** Écrit les paragraphes, le plus gros possible sans dépasser leur place (max en « u ») */
function ecrire(zone, boite, paragraphes, max) {
  const cle = JSON.stringify([paragraphes.map((p) => [p.textContent, p.className]), innerWidth, innerHeight, boite.clientHeight]);
  if (zone.dataset.s === cle) return;
  zone.dataset.s = cle;
  zone.replaceChildren(...paragraphes);
  for (let u = max; u >= 1.2; u -= 0.1) {
    zone.style.fontSize = `calc(${u.toFixed(1)} * var(--u))`;
    if (zone.scrollHeight <= boite.clientHeight && zone.scrollWidth <= boite.clientWidth) break;
  }
}

function rendreScene(t, now) {
  const s = L.scene(t, now, suivre(t, now));
  const direct = ['salle', 'en_cours', 'pause'].includes(t.etat);
  document.body.classList.toggle('direct', direct);
  if (direct) document.body.style.setProperty('--haut-barre', `${$('regie').getBoundingClientRect().top + scrollY}px`);
  texte($('consigne'), insecable(s.consigne));
  $('gros-bouton-zone').classList.toggle('agir', s.agir);
  montrer($('parole'), Boolean(s.parole));
  if (s.parole) {
    montrer($('question'), false);
    montrer($('parole-minuterie'), Boolean(s.minuterie));
    texte($('parole-minuterie'), s.minuterie);
    const boite = $('parole');
    const zone = $('parole-texte');
    const marge = parseFloat(getComputedStyle(boite).paddingTop) * 2;
    ecrire(zone, { clientHeight: boite.clientHeight - marge, clientWidth: zone.clientWidth }, s.parole.map((x) => paragraphe(x)), 4);
  }
  // 8a : une phrase à la fois, avec son signal et son temps ; 9a : l'écran rouge de la question qui tue
  const d = s.dit;
  $('question').classList.toggle('apres', Boolean(d));
  $('question').classList.toggle('tue', Boolean(d?.tue));
  montrer($('q-parle'), Boolean(d));
  if (d && !$('question').hidden) {
    texte($('q-signal'), insecable(d.duree ? `${d.signal} · ${Math.max(1, Math.ceil(d.reste / 1000))} s` : d.signal));
    $('q-barre').style.visibility = d.duree ? '' : 'hidden';
    $('q-barre-pleine').style.width = d.duree ? `${Math.min(100, (1 - d.reste / d.duree) * 100).toFixed(1)}%` : '0';
    texte($('q-ensuite'), s.ensuite ? insecable(`Ensuite : ${s.ensuite}`) : '\u00a0');
    ecrire($('q-dire'), $('q-dire'), [d.brut ? brut(d.texte) : paragraphe(d.texte)], d.silence ? 9 : 5);
  }
  // Le gros bouton : celui du serveur, ou un cran de la fin
  montrer($('gros-bouton-zone'), Boolean(s.consigne));
  if (s.bouton) {
    const b = $('gros-bouton');
    montrer(b, true);
    texte(b, s.bouton.texte);
    b.dataset.geste = '';
    b.dataset.etape = s.bouton.terminer ? 'terminer' : String(s.bouton.etape);
    b.disabled = !s.bouton.actif || etat.enVol;
  } else {
    $('gros-bouton').dataset.etape = '';
  }
}

function toucherGrosBouton() {
  const { geste, etape } = $('gros-bouton').dataset;
  if (etape === 'terminer') return demanderTerminer();
  if (etape) {
    // Un double clic n'avance jamais de deux crans
    if (etat.suivi.etapeDepuis && maintenant() - etat.suivi.etapeDepuis < 1500) return;
    etat.suivi.etapeFin = Number(etape);
    etat.suivi.etapeDepuis = maintenant();
    return rendre();
  }
  if (geste) faireGeste(geste);
}

function choixQuestion(q, avecResultats) {
  const lettres = ['A', 'B', 'C'];
  const cle = JSON.stringify([q.rang, q.choix, q.bonne, avecResultats ? q.pourcentages : null, avecResultats ? q.totaux : null]);
  const ul = $('q-choix');
  if (ul.dataset.s === cle) return;
  ul.dataset.s = cle;
  ul.replaceChildren(...q.choix.map((nom, i) => {
    const bonne = i + 1 === q.bonne;
    const nomEl = el('div', { class: 'nom-choix' }, [nom]);
    if (bonne) nomEl.append(el('span', { class: 'etiquette-bonne', texte: T.bonneReponse }));
    const droite = el('div', { class: 'pourcent chiffres' });
    if (avecResultats && q.pourcentages) {
      // Le nombre de personnes d'abord, en gros (Frédérick, 28 décembre 2026)
      droite.append(el('span', { class: 'n', texte: String(q.totaux[i]) }), ' ', el('small', { texte: `${q.pourcentages[i]}\u00a0%` }));
    }
    return el('li', { class: bonne ? 'bonne' : '' }, [el('span', { class: 'lettre', texte: lettres[i] }), nomEl, droite]);
  }));
}

function rendreQuestion(t, now) {
  const enJeu = ['en_cours', 'pause'].includes(t.etat);
  const posee = t.question;
  const aLire = !posee && t.a_lire ? t.a_lire : null;
  const voir = enJeu && Boolean(posee || aLire);
  montrer($('question'), voir);
  if (!voir) return;
  const n = t.nb_questions ?? 12;
  const q = posee ?? aLire;
  texte($('q-titre'), L.remplir(T.questionNSur, { r: q.rang, n }));
  texte($('q-texte'), q.texte);
  const m = posee ? L.momentQuestion(posee, now) : null;
  const moment = m?.moment ?? 'a_lire';

  texte($('q-statut'), moment === 'a_lire' || moment === 'compte_a_rebours' ? T.preteALire
    : moment === 'ouverte' ? L.remplir(T.lueA, { hms: L.horloge(posee.ouverte_le) }) : T.terminee);

  // 3… 2… 1… Lis ! (chez Frédérick seulement), puis « Lis ! » une seconde et demie.
  const depuisLis = posee ? now - Date.parse(posee.ouverte_le) : -1;
  const voirRebours = moment === 'compte_a_rebours' || (moment === 'ouverte' && depuisLis < 1500);
  montrer($('q-rebours'), voirRebours);
  if (voirRebours) {
    const c = moment === 'compte_a_rebours' ? L.chiffreCompteARebours(m.reste) : 0;
    const chiffre = $('q-rebours-chiffre');
    texte(chiffre, c > 0 ? String(c) : T.lis);
    chiffre.classList.toggle('lis', c === 0);
  }

  choixQuestion(q, Boolean(posee) && moment !== 'compte_a_rebours');

  // Ton décompte de 10 s, depuis ton « Lis ! ».
  const voirDecompte = moment === 'ouverte' && !voirRebours;
  montrer($('q-decompte'), voirDecompte);
  if (voirDecompte) {
    const s = L.secondesRestantes(m.reste);
    texte($('q-decompte-chiffre'), String(s));
    $('q-decompte-chiffre').classList.toggle('fin', s <= 3);
  }
  texte($('q-reponses'), moment === 'ouverte'
    ? L.remplir(T.reponsesSur, { r: posee.repondu, n: t.salle.en_jeu }) : '\u00a0');

  // Le nombre qui passent (ou les sans-faute, après la dernière question) : provisoire, puis final.
  const voirNombre = moment === 'fermee' || moment === 'finale';
  montrer($('q-nombre'), voirNombre);
  if (voirNombre) {
    const final = moment === 'finale';
    const derniere = L.estDerniere(t);
    const nb = derniere && final && typeof t.sans_faute === 'number' ? t.sans_faute : posee.passent;
    const bloc = $('q-nombre');
    bloc.classList.toggle('final', final);
    bloc.classList.toggle('provisoire', !final);
    texte($('q-nombre-n'), `${final ? '' : '~'}${nb}`);
    texte($('q-nombre-mots'), derniere ? `${T.sansFaute} ·` : `${L.remplir(T.passentA, { r: posee.rang + 1 })} ·`);
    texte($('q-nombre-etiquette'), final ? T.final : T.provisoire);
    texte($('q-nombre-aide'), !final ? P.attenteDerniers : derniere ? T.annonceLe : T.tuPeuxLAnnoncer);
  }
}

function rendreFin(t, now) {
  const terminee = t.etat === 'terminee';
  montrer($('fin'), terminee);
  if (!terminee) return;
  if (t.devoilement_jusqu_au) {
    texte($('fin-titre'), P.momentLanternes);
    texte($('fin-texte'), L.remplir(P.encore, { duree: L.duree(Date.parse(t.devoilement_jusqu_au) - now) }));
    texte($('fin-aide'), P.terminerEnsuite);
  } else {
    texte($('fin-titre'), P.soireeTerminee);
    texte($('fin-texte'), '');
    texte($('fin-aide'), T.rappelOBS);
  }
}

function rendreBouton(t, now) {
  const b = L.boutonPrincipal(t, now);
  const bouton = $('gros-bouton');
  montrer(bouton, Boolean(b.texte));
  if (!b.texte) return texte($('aide-bouton'), '');
  texte(bouton, b.texte);
  bouton.dataset.geste = b.geste ?? '';
  bouton.disabled = !b.geste || !b.actif || etat.enVol;
  texte($('aide-bouton'), b.actif && b.geste ? '' : b.aide);
}

function rendreDroite(t) {
  const n = t.nb_questions ?? 0;
  texte($('titre-liste'), n === 12 ? T.lesNQuestions : L.remplir(P.lesNQuestions, { n }));
  const courant = t.question?.rang ?? 0;
  const final = Boolean(t.question?.final);
  // Les textes des 12 questions viennent du tableau (6e passe) ; « posee » dès le geste « question ».
  const questions = Array.isArray(t.questions) ? t.questions : [];
  const cle = JSON.stringify([n, courant, final, questions]);
  const liste = $('liste-questions');
  if (liste.dataset.s !== cle) {
    liste.dataset.s = cle;
    const parRang = new Map(questions.map((q) => [q.rang, q]));
    const lignes = [];
    for (let r = 1; r <= n; r++) {
      const q = parRang.get(r);
      const enCours = r === courant && !final;
      const marque = q?.posee && !enCours ? '✓' : enCours ? '●' : '';
      lignes.push(el('li', { class: enCours ? 'courante' : '' }, [
        el('span', { class: 'chiffres', texte: String(r) }),
        el('span', { class: 't', texte: q?.texte ?? '' }),
        el('span', { class: 'm', texte: marque }),
      ]));
    }
    liste.replaceChildren(...lignes);
  }
  const pause = $('pause');
  const voirPause = t.etat === 'en_cours' || t.etat === 'pause';
  montrer(pause, voirPause);
  montrer($('pause-aide'), voirPause && t.etat === 'en_cours');
  texte(pause, t.etat === 'pause' ? T.reprendre : T.pause);
  texte($('pause-aide'), T.pauseJusquAuLis);
  pause.disabled = etat.enVol;
  const voirDecaler = t.etat === 'prevue' || t.etat === 'salle';
  montrer($('decaler'), voirDecaler);
  montrer($('decaler-aide'), voirDecaler);
  texte($('decaler'), T.decaler);
  texte($('decaler-aide'), L.remplir(T.avantSeulement, { hms: L.horloge(t.heure_prevue) }));
  $('decaler').disabled = etat.enVol;
  montrer($('terminer-zone'), ['salle', 'en_cours', 'pause'].includes(t.etat));
  texte($('terminer'), T.terminerBouton);
  $('terminer').disabled = etat.enVol;
}

function rendre() {
  const now = maintenant();
  if (horlogeServeur.connue()) texte($('horloge'), L.horloge(now));
  if (!etat.session) return;
  rendreBandes(now);
  const t = etat.tableau;
  const aucune = !etat.courante;
  montrer($('aucune'), aucune);
  if (aucune) {
    texte($('aucune-texte'), P.aucuneSoiree);
    texte($('sous-horloge'), T.heureServeur);
    for (const id of ['prep', 'parole', 'question', 'fin', 'gros-bouton-zone', 'voir-rapport', 'terminer-zone']) montrer($(id), false);
    return;
  }
  if (!t) {
    texte($('sous-horloge'), P.chargement);
    return;
  }
  titreSoiree(t);
  texte($('sous-horloge'), L.ligneSousHorloge(t, now));
  rendreSalle(t);
  rendrePrep(t, now);
  rendreQuestion(t, now);
  rendreFin(t, now);
  rendreBouton(t, now);
  rendreDroite(t);
  rendreScene(t, now);
  montrer($('voir-rapport'), t.etat === 'terminee');
}

// ---------------------------------------------------------------------------------------------------------------
// Démarrage
// ---------------------------------------------------------------------------------------------------------------

function textesFixes() {
  texte($('marque'), T.marque);
  texte($('connexion-titre'), P.connexionTitre);
  texte($('label-code'), T.codeMaitre);
  texte($('aide-code'), P.codeMaitreAide);
  texte($('ouvrir-session'), P.ouvrirSession);
  texte($('label-lecture'), P.cleChamps);
  texte($('label-kid'), P.cleKid);
  texte($('label-fichier'), T.choisirFichier);
  texte($('signer-cle'), P.cleSigner);
  texte($('voir-rapport'), P.voirRapport);
  // La place du temps garde sa hauteur dès le début : ses textes y sont avant de servir (cachés)
  texte($('q-rebours-chiffre'), '3');
  texte($('q-rebours-aide'), T.lisExplication);
  texte($('q-decompte-chiffre'), '10');
  texte($('q-decompte-mots'), T.secondesDepuis);
  texte($('q-decompte-aide'), T.aZero);
  texte($('copier-rapport'), P.copierRapport);
  texte($('dlg-titre'), T.terminerTitre);
  texte($('dlg-texte'), P.terminerTexte);
  texte($('dlg-ensuite'), P.terminerEnsuite);
  texte($('continuer'), T.continuer);
  texte($('confirmer'), T.terminerConfirmer);
  texte($('dlg-echap'), T.echap);
}

function demarrer() {
  textesFixes();
  $('form-connexion').addEventListener('submit', ouvrirSession);
  $('gros-bouton').addEventListener('click', toucherGrosBouton);
  $('cle-direct').addEventListener('click', () => { etat.cleOuverte = !etat.cleOuverte; rendre(); });
  $('pause').addEventListener('click', () => faireGeste(etat.tableau?.etat === 'pause' ? 'reprendre' : 'pause'));
  $('decaler').addEventListener('click', () => faireGeste('decaler'));
  $('terminer').addEventListener('click', demanderTerminer);
  $('continuer').addEventListener('click', () => $('dialogue-terminer').close());
  $('confirmer').addEventListener('click', () => {
    $('dialogue-terminer').close();
    faireGeste('terminer');
  });
  // Échap = « Continuer la soirée » (le comportement du dialogue) ; aucun autre raccourci clavier.
  $('mux-fichier').addEventListener('change', choisirFichierCle);
  $('signer-cle').addEventListener('click', signerEtDeposer);
  $('voir-rapport').addEventListener('click', voirRapport);
  $('copier-rapport').addEventListener('click', copierRapport);
  // La page oublie tout en se fermant (rien n'est gardé ailleurs de toute façon).
  addEventListener('pagehide', () => {
    oublierCle();
    etat.session = null;
  });
  setInterval(rendre, 200);

  if (!reglages.adresse || !reglages.clePubliable) {
    montrer($('connexion'), true);
    $('ouvrir-session').disabled = true;
    $('code-maitre').disabled = true;
    messageConnexion(P.pasReliee);
    return;
  }
  afficherConnexion();
}

demarrer();

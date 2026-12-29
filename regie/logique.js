// La régie de « Relève · La Soirée des lanternes » : la logique, sans page.
//
// Tout ici est pur (aucune page, aucun appel réseau caché) : les formats d'heure de Québec, ce que dit le gros bouton,
// le rappel d'archive SL-R3, la signature de la clé de lecture de Mux, le texte du rapport. La page (regie.js) s'en
// sert, et les essais (essais/regie.test.mjs) le vérifient dans Node.
//
// Règles : aucun secret ici (ni code maître, ni clé de signature, ni identifiant Mux) ; rien n'est gardé dans le
// navigateur ; l'heure du serveur fait foi ; jamais le nom, le logo ni les couleurs de l'employeur.

export const FUSEAU = 'America/Toronto'; // l'heure de Québec (même fuseau, changements d'heure compris)

// ---------------------------------------------------------------------------------------------------------------
// Les textes
// ---------------------------------------------------------------------------------------------------------------

// Les textes des maquettes (30i, 30j sans « J'ai fini de lire », 32b, 33e, 35c-3, 35c-4), mot pour mot.
export const TEXTES_REGIE = {
  marque: 'RELÈVE · RÉGIE',
  soireeDu: '{n} soirée · {date}',
  preparerLa: 'Préparer la {n} soirée',
  horsOndes: 'Hors ondes',
  heureServeur: 'heure du serveur',
  commenceDans: 'la soirée commence dans {duree}',
  tuCommencesDans: 'tu commences dans {duree}',
  enDirectDepuis: 'en direct depuis {duree}',
  salle: 'Salle :',
  telephones: 'téléphones',
  enJeu: '· en jeu :',
  preparerLaSoiree: 'Préparer la soirée',
  codeMaitre: 'Code maître',
  sessionOuverte: 'Session ouverte jusqu’à {heure}.',
  fait: 'Fait',
  questionsDeCeSoir: 'Les 12 questions de ce soir',
  lesQuestions: 'Les 12 questions',
  pretes: 'prêtes ✓',
  clesTitre: 'Les clés de la vidéo',
  clesTexte: 'Pour que seuls les codes actifs voient la vidéo. Ton fichier de clé reste sur ton Mac.',
  choisirFichier: 'Choisir le fichier de la clé',
  cleLecture: 'La clé de lecture de la vidéo',
  aPreparerLeJourMeme: 'à préparer le jour même',
  lHeure: 'L’heure',
  heureEtSalle: '{date}, {heure} (salle à {salle})',
  ceSoir: 'CE SOIR',
  ceSoirLigne: '{preparer} préparer · {salle} la salle ouvre · {debut} tu commences à parler · environ {fin} « Terminer ».',
  premierePhraseTitre: 'TA PREMIÈRE PHRASE, À {hms}',
  premierePhrase: '« Bonsoir tout le monde, et bienvenue à la {n} Soirée des lanternes ! »',
  commenceAParler: 'À {hms} à cette horloge, commence à parler.',
  disponibleA: 'Disponible à {hms}.',
  questionNSur: 'Question {r} sur {n}',
  preteALire: 'PRÊTE À LIRE',
  lueA: 'LUE À {hms}',
  terminee: 'TERMINÉE',
  lis: 'Lis !',
  lisExplication: 'Au « Lis ! », lis la question à voix haute. Les chauffeurs ne voient jamais ce compte à rebours.',
  secondesDepuis: 'secondes, depuis ton « Lis ! »',
  aZero: 'À 0, dis « C’est terminé ! », puis la bonne réponse. Tu as le temps de faire durer le suspense.',
  bonneReponse: '✓ Bonne réponse',
  reponsesSur: 'Réponses : {r} sur {n}',
  passentA: 'passent à la question {r}',
  provisoire: 'PROVISOIRE',
  final: 'FINAL',
  tuPeuxLAnnoncer: 'Tu peux l’annoncer.',
  sansFaute: 'sans-faute',
  annonceLe: 'Annonce-le.',
  questionSuivante: 'Question suivante',
  lesNQuestions: 'LES 12 QUESTIONS',
  pause: 'Pause',
  reprendre: 'Reprendre',
  pauseJusquAuLis: '« Pause » est possible jusqu’au « Lis ! » ; après, la question est lancée.',
  decaler: 'Décaler de 1 min',
  avantSeulement: 'Avant {hms} seulement.',
  terminerBouton: 'Terminer la soirée…',
  terminerTitre: 'Terminer la soirée pour tout le monde ?',
  continuer: 'Continuer la soirée',
  terminerConfirmer: 'Terminer la soirée',
  echap: 'Touche Échap = « Continuer la soirée ».',
  terminerADroite: 'Terminer, c’est à droite',
  disAuRevoir: 'Dis au revoir, puis « Terminer la soirée ».',
  rappelOBS: 'Rappel : arrêter le streaming dans OBS (sinon Mux continue de compter).',
  // SL-R3, approuvé mot pour mot (19 déc. 2026, 2 h 45).
  archiveUne: 'Soirée {a} : à archiver',
  archiveDeux: 'Soirées {a} et {b} : à archiver',
  archiveAvant: 'Après la fin des résultats ({quand}), dans le SQL Editor.',
  archiveApresUne: 'Les résultats sont finis : tu peux l’archiver maintenant, dans le SQL Editor.',
  archiveApresPlusieurs: 'Les résultats sont finis : tu peux les archiver maintenant, dans le SQL Editor.',
};

// Les textes qui n'existent dans aucune maquette : écrits ici, PROVISOIRES, à faire approuver par Frédérick (liste dans
// la passation, claude/passation-soiree-regie.md).
export const TEXTES_REGIE_PROVISOIRES = {
  pasReliee: 'La régie n’est pas encore reliée à une base.',
  connexionTitre: 'Ouvrir la régie',
  ouvrirSession: 'Ouvrir la session',
  codeMaitreAide: 'Tape-le chaque fois : la page ne le garde jamais.',
  codeRefuse: 'Code maître refusé.',
  tropDEssais: 'Trop d’essais : attends 15 minutes avant de réessayer.',
  sessionFinie: 'Ta session est finie : retape le code maître.',
  sessionBientot: 'Ta session finit à {heure}.',
  aucuneSoiree: 'Aucune soirée prévue pour l’instant.',
  chargement: 'Lecture du tableau…',
  ouvrirSalle: 'Ouvrir la salle',
  commencer: 'Commencer',
  questionsNombre: '{n} sur 12',
  cleChamps: 'Identifiant de lecture (Mux)',
  cleKid: 'Identifiant de la clé de signature (Mux)',
  cleSigner: 'Signer et déposer la clé',
  cleDeposee: 'Clé déposée · valide jusqu’à {heure}.',
  cleAucune: 'Aucune clé déposée.',
  cleOubliee: 'La page a oublié ta clé de signature : elle n’a jamais quitté ton Mac.',
  cleFichierChoisi: 'Fichier choisi : la clé reste dans cette page, jamais envoyée.',
  cleIllisible: 'Ce fichier n’est pas une clé de signature RSA.',
  cleChampsManquants: 'Remplis l’identifiant de lecture et l’identifiant de la clé.',
  cleTropTot: 'Trop tôt : la clé se prépare le jour même, au plus 12 h avant la fin de la soirée.',
  cleTropTard: 'Trop tard : cette soirée est passée.',
  cleRefusee: 'La base a refusé la clé.',
  disponibleQuandFinal: 'Disponible quand le nombre est final.',
  enPause: 'En pause',
  cleDirect: 'Clé de la vidéo',
  pauseActive: 'La soirée est en pause : « Reprendre » à droite.',
  attenteDerniers: 'On attend encore les derniers chauffeurs (les réseaux lents).',
  terminerTexte: 'Les chauffeurs voient leur résultat, puis les cinq lanternes s’allument : c’est le moment des lanternes, la vidéo continue. On ne peut pas revenir en arrière.',
  terminerEnsuite: 'Après le moment des lanternes : arrête le streaming dans OBS.',
  momentLanternes: 'Le moment des lanternes',
  encore: 'Encore {duree}.',
  soireeTerminee: 'La soirée est terminée.',
  voirRapport: 'Voir le rapport',
  reduireRapport: 'Réduire le rapport',
  copierRapport: 'Copier le rapport',
  rapportCopie: 'Rapport copié.',
  rapportTitre: 'Le rapport de la {n} soirée',
  rapportArchive: 'Rapport gardé (soirée archivée).',
  reseauTousse: 'Le réseau ne répond pas : le tableau date de {duree}. On réessaie.',
  gesteIncertain: 'Pas de réponse du serveur : on relit le tableau avant tout.',
  gestePasse: 'C’est fait (le serveur l’avait bien reçu).',
  gesteNonPasse: 'Le geste n’est pas passé. Tu peux réessayer.',
  refus: {
    trop_tot: 'Trop tôt : la question d’avant n’est pas encore fermée.',
    trop_tot_salle: 'Trop tôt de quelques secondes pour ouvrir la salle : on réessaie.',
    etat_invalide: 'Ce geste n’est pas possible maintenant (la soirée est {etat}).',
    plus_de_question: 'Il n’y a plus de question.',
    inconnue: 'Cette soirée n’existe pas.',
    geste_invalide: 'Ce geste n’existe pas.',
    session_refusee: 'Ta session est finie : retape le code maître.',
    trop_de_tentatives: 'Trop d’essais : attends quelques minutes.',
  },
  etats: { prevue: 'prévue', salle: 'en salle', en_cours: 'en cours', pause: 'en pause', terminee: 'terminée' },
  lesNQuestions: 'LES {n} QUESTIONS',
  archivePlusieurs: 'Soirées {liste} : à archiver',
  quandAutreJour: '{date}, {heure}',
  rapport: {
    participants: 'Participants',
    presentsParMinute: 'Présents par minute',
    maximum: 'Maximum',
    minimum: 'Minimum',
    moyenne: 'Moyenne',
    a: 'à',
    arrivees: 'Arrivées avant le début',
    enRetard: 'En retard (spectateurs)',
    tempsEnLigne: 'Temps en ligne',
    mediane: 'médiane',
    moinsDe5: 'moins de 5 min',
    de5a15: 'de 5 à 15 min',
    plusDe15: 'plus de 15 min',
    touteLaSoiree: 'toute la soirée',
    departs: 'Départs pendant la soirée',
    avantQ1: 'avant la question 1',
    apresQ: 'pendant la question {r}',
    questions: 'Les questions',
    reponses: 'réponses',
    passent: 'passent',
    elimines: 'éliminés',
    mauvaise: 'mauvaise réponse',
    sansReponse: 'sans réponse',
    temps: 'temps',
    plusRapide: 'plus rapide',
    sansFaute: 'Sans-faute',
    participations: 'Participations',
    soireeN: '{n} soirée',
    inconnu: 'inconnu',
    horaire: 'Salle {salle} · début {debut} · « Terminer » {fin} · fin du moment des lanternes {devoilement}',
    rien: '—',
  },
};

/** Remplace {cle} par sa valeur. */
export function remplir(texte, valeurs = {}) {
  return texte.replace(/\{(\w+)\}/g, (tout, cle) => (cle in valeurs ? String(valeurs[cle]) : tout));
}

// ---------------------------------------------------------------------------------------------------------------
// Les heures (toujours celles de Québec)
// ---------------------------------------------------------------------------------------------------------------

const formatParties = new Intl.DateTimeFormat('fr-CA', {
  timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
const formatJour = new Intl.DateTimeFormat('fr-CA', { timeZone: FUSEAU, weekday: 'long', day: 'numeric', month: 'long' });

/** Les parties d'une heure, à Québec. */
export function partiesQuebec(date) {
  const p = {};
  for (const { type, value } of formatParties.formatToParts(new Date(date))) p[type] = value;
  return {
    annee: Number(p.year), mois: Number(p.month), jour: Number(p.day),
    heure: Number(p.hour) % 24, minute: Number(p.minute), seconde: Number(p.second),
    cleJour: `${p.year}-${p.month}-${p.day}`,
  };
}

const deux = (n) => String(n).padStart(2, '0');

/** « 20:41:12 » (la grande horloge). */
export function horloge(date) {
  const p = partiesQuebec(date);
  return `${deux(p.heure)}:${deux(p.minute)}:${deux(p.seconde)}`;
}

/** « 20:55 » */
export function heureMinute(date) {
  const p = partiesQuebec(date);
  return `${deux(p.heure)}:${deux(p.minute)}`;
}

/** « 21 h », « 20 h 55 », « 0 h 41 » (espaces insécables). */
export function heureCourte(date) {
  const p = partiesQuebec(date);
  return p.minute === 0 ? `${p.heure}\u00a0h` : `${p.heure}\u00a0h\u00a0${deux(p.minute)}`;
}

/** « dimanche 14 février » */
export function dateLongue(date) {
  return formatJour.format(new Date(date));
}

/** « 18 min 48 s », « 1 min 20 s », « 48 s », « 1 h 2 min » ; jamais négatif. */
export function duree(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}\u00a0h\u00a0${m}\u00a0min`;
  if (m > 0) return `${m}\u00a0min\u00a0${r}\u00a0s`;
  return `${r}\u00a0s`;
}

/** 1 → « 1re », 2 → « 2e » */
export function ordinal(n) {
  return n === 1 ? '1re' : `${n}e`;
}

/** Le jour de Québec suivant une clé « AAAA-MM-JJ ». */
function lendemain(cleJour) {
  const [a, m, j] = cleJour.split('-').map(Number);
  const d = new Date(Date.UTC(a, m - 1, j + 1, 12));
  return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}`;
}

/** « ce soir, 23 h 59 », « demain, 20 h 55 », sinon « lundi 8 février, 23 h 59 » (provisoire). */
export function quandRelatif(fin, maintenant) {
  const f = partiesQuebec(fin);
  const n = partiesQuebec(maintenant);
  if (f.cleJour === n.cleJour) return `ce soir, ${heureCourte(fin)}`;
  if (f.cleJour === lendemain(n.cleJour)) return `demain, ${heureCourte(fin)}`;
  return remplir(TEXTES_REGIE_PROVISOIRES.quandAutreJour, { date: dateLongue(fin), heure: heureCourte(fin) });
}

// ---------------------------------------------------------------------------------------------------------------
// L'horloge du serveur
// ---------------------------------------------------------------------------------------------------------------

/**
 * Garde l'écart entre l'horloge du Mac et celle du serveur. Chaque réponse qui porte l'heure du serveur (t) donne un
 * écart, au milieu de l'aller-retour ; on garde celui de l'aller-retour le plus court parmi les 10 derniers (le plus
 * juste). L'heure du serveur fait foi : la grande horloge, les comptes à rebours et le gros bouton en partent.
 */
export function creerHorlogeServeur(maintenantLocal = () => Date.now()) {
  const mesures = [];
  return {
    noter(tServeur, envoiLocal, receptionLocale) {
      const t = Date.parse(tServeur);
      if (!Number.isFinite(t)) return;
      const allerRetour = Math.max(0, receptionLocale - envoiLocal);
      mesures.push({ allerRetour, ecart: t - (envoiLocal + allerRetour / 2) });
      if (mesures.length > 10) mesures.shift();
    },
    ecart() {
      if (!mesures.length) return 0;
      return mesures.reduce((a, b) => (b.allerRetour < a.allerRetour ? b : a)).ecart;
    },
    maintenant() {
      return maintenantLocal() + this.ecart();
    },
    connue() {
      return mesures.length > 0;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Les appels au serveur
// ---------------------------------------------------------------------------------------------------------------

export class ErreurReseau extends Error {
  constructor(message, statut = null) {
    super(message);
    this.name = 'ErreurReseau';
    this.statut = statut;
  }
}

/**
 * La petite couche d'appel : appeler(fonction, paramètres) → la réponse de la fonction SQL.
 * En vrai : l'API REST de Supabase (/rest/v1/rpc/…), avec la clé PUBLIABLE seulement (en-tête apikey), comme l'app.
 * En essai : la même requête, vers un petit serveur local qui la passe à PGlite (essais/serveur-essai.mjs).
 * Aucune bibliothèque, aucune ressource externe. Une réponse qui n'arrive pas à temps → ErreurReseau.
 */
export function creerAppeleur({ adresse, clePubliable, fetchFn = globalThis.fetch, delaiMs = 8000, horloge: h = null }) {
  const base = String(adresse || '').replace(/\/+$/, '');
  return async function appeler(fonction, parametres = {}) {
    if (!base || !clePubliable) throw new ErreurReseau('pas_reliee');
    const controleur = new AbortController();
    const minuterie = setTimeout(() => controleur.abort(), delaiMs);
    const envoi = Date.now();
    try {
      const reponse = await fetchFn(`${base}/rest/v1/rpc/${encodeURIComponent(fonction)}`, {
        method: 'POST',
        headers: { apikey: clePubliable, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(parametres),
        signal: controleur.signal,
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!reponse.ok) throw new ErreurReseau(`http_${reponse.status}`, reponse.status);
      const donnees = await reponse.json();
      if (h && donnees && typeof donnees === 'object' && typeof donnees.t === 'string') h.noter(donnees.t, envoi, Date.now());
      return donnees;
    } catch (e) {
      if (e instanceof ErreurReseau) throw e;
      throw new ErreurReseau(e?.name === 'AbortError' ? 'delai' : 'reseau');
    } finally {
      clearTimeout(minuterie);
    }
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Les soirées : les trouver, les numéroter, choisir celle à montrer, le rappel d'archive (SL-R3)
// ---------------------------------------------------------------------------------------------------------------

/**
 * Les soirées, telles que regie_soirees(session) les rend (6e passe du serveur) : déjà triées par heure prévue.
 * Le numéro qu'on dit (« 2e soirée », « Soirée 1 : à archiver ») est le rang dans cette liste.
 * devoilement : vrai si le moment des lanternes de cette soirée court encore (devoilement_jusqu_au dans le futur).
 */
export function numeroter(soirees, maintenant) {
  return (soirees ?? []).map((s, i) => ({
    id: s.id,
    numero: i + 1,
    heure: s.heure_prevue,
    etat: s.etat,
    commenceeLe: s.commencee_le ?? null,
    devoilementJusquAu: s.devoilement_jusqu_au ?? null,
    devoilement: Boolean(s.devoilement_jusqu_au) && Date.parse(s.devoilement_jusqu_au) > maintenant,
    resultatsJusquAu: s.resultats_jusqu_au ?? null,
    archivee: s.archivee === true,
  }));
}

/**
 * Les soirées du rappel d'archive (SL-R3) : terminées, pas archivées, moment des lanternes fini. Le texte dit
 * « Après la fin des résultats (…) » tant que resultats_jusqu_au n'est pas passé, « maintenant » ensuite.
 */
export function soireesAArchiver(soirees, maintenant) {
  return soirees.filter((s) => s.etat === 'terminee' && !s.archivee
    && !(s.devoilementJusquAu && Date.parse(s.devoilementJusquAu) > maintenant));
}

/**
 * La soirée à montrer : une soirée vivante (salle, en cours, pause), sinon une soirée dans son moment des lanternes,
 * sinon la prochaine prévue, sinon la dernière terminée.
 */
export function choisirSoiree(soirees) {
  const vivante = soirees.find((s) => ['salle', 'en_cours', 'pause'].includes(s.etat));
  if (vivante) return vivante;
  const devoilement = soirees.find((s) => s.etat === 'terminee' && s.devoilement);
  if (devoilement) return devoilement;
  const prevues = soirees.filter((s) => s.etat === 'prevue');
  if (prevues.length) return prevues[0];
  const terminees = soirees.filter((s) => s.etat === 'terminee');
  return terminees.length ? terminees[terminees.length - 1] : null;
}

/** « 1 », « 1 et 2 », « 1, 2 et 3 » */
function listeNumeros(numeros) {
  if (numeros.length === 1) return String(numeros[0]);
  return `${numeros.slice(0, -1).join(', ')} et ${numeros[numeros.length - 1]}`;
}

/**
 * Le rappel d'archive (SL-R3). aArchiver : les soirées terminées pas encore archivées ({ numero, resultatsJusquAu }).
 * Rend null s'il n'y a rien à archiver, sinon { titre, texte, provisoire }.
 */
export function rappelArchive(aArchiver, maintenant) {
  if (!aArchiver.length) return null;
  const liste = [...aArchiver].sort((a, b) => a.numero - b.numero);
  const numeros = liste.map((s) => s.numero);
  const pendantes = liste.filter((s) => s.resultatsJusquAu && Date.parse(s.resultatsJusquAu) > maintenant);
  let titre;
  let provisoire = false;
  if (numeros.length === 1) titre = remplir(TEXTES_REGIE.archiveUne, { a: numeros[0] });
  else if (numeros.length === 2) titre = remplir(TEXTES_REGIE.archiveDeux, { a: numeros[0], b: numeros[1] });
  else {
    titre = remplir(TEXTES_REGIE_PROVISOIRES.archivePlusieurs, { liste: listeNumeros(numeros) });
    provisoire = true;
  }
  let texte;
  if (!pendantes.length) {
    texte = numeros.length === 1 ? TEXTES_REGIE.archiveApresUne : TEXTES_REGIE.archiveApresPlusieurs;
  } else {
    // Avant la fin des résultats : l'heure la plus tardive (c'est à partir de là que tout s'archive).
    const fin = pendantes.reduce((a, b) => (Date.parse(b.resultatsJusquAu) > Date.parse(a.resultatsJusquAu) ? b : a));
    texte = remplir(TEXTES_REGIE.archiveAvant, { quand: quandRelatif(fin.resultatsJusquAu, maintenant) });
    if (numeros.length > 1) provisoire = true; // l'approbation couvre « avant » pour une seule soirée
  }
  return { titre, texte, provisoire };
}

// ---------------------------------------------------------------------------------------------------------------
// Ce que la régie montre, selon le tableau et l'heure du serveur
// ---------------------------------------------------------------------------------------------------------------

/**
 * Le moment de la question en cours : 'compte_a_rebours' (avant le « Lis ! »), 'ouverte' (les 10 s), 'fermee'
 * (bonne réponse et totaux ; nombre provisoire), 'finale' (le nombre est final).
 */
export function momentQuestion(question, maintenant) {
  if (!question) return null;
  const o = Date.parse(question.ouverte_le);
  const f = Date.parse(question.fermee_le);
  const fin = Date.parse(question.fin_le);
  if (maintenant < o) return { moment: 'compte_a_rebours', reste: o - maintenant };
  if (maintenant < f) return { moment: 'ouverte', reste: f - maintenant };
  if (!question.final && maintenant < fin + 1500) return { moment: 'fermee', reste: Math.max(0, fin - maintenant) };
  return { moment: question.final ? 'finale' : 'fermee', reste: 0 };
}

/** Le chiffre du compte à rebours 3… 2… 1… (« Lis ! » à 0). */
export function chiffreCompteARebours(resteMs) {
  return Math.max(0, Math.ceil(resteMs / 1000));
}

/** Les secondes qui restent des 10 s, « depuis ton « Lis ! » ». */
export function secondesRestantes(resteMs) {
  return Math.max(0, Math.ceil(resteMs / 1000));
}

/**
 * Combien de temps avant l'heure prévue la salle peut ouvrir : le réglage soiree_salle_minutes du serveur, lu dans le
 * tableau (SA-a : 30 minutes par défaut). Sans lui (tableau d'avant la 6e passe), 30 minutes.
 */
export const SALLE_MINUTES_PAR_DEFAUT = 30;
export function salleAvantMs(tableau) {
  const m = Number.isFinite(tableau?.salle_minutes) ? tableau.salle_minutes : SALLE_MINUTES_PAR_DEFAUT;
  return m * 60 * 1000;
}

/** Est-ce la dernière question de la soirée ? (plus rien à lire après elle) */
export function estDerniere(tableau) {
  return Boolean(tableau.question) && !tableau.a_lire && tableau.question.rang === tableau.nb_questions;
}

/**
 * Le gros bouton or : un seul, toujours au même endroit, qui dit le prochain geste.
 * Rend { geste, texte, actif, aide } ; geste null = rien à faire là (un message à la place).
 */
export function boutonPrincipal(tableau, maintenant) {
  const T = TEXTES_REGIE;
  const P = TEXTES_REGIE_PROVISOIRES;
  const h = Date.parse(tableau.heure_prevue);
  switch (tableau.etat) {
    case 'prevue':
      // SA-a : la salle s'ouvre à la main, salle_minutes avant l'heure prévue (20 h 30 pour 21 h), jamais avant.
      return { geste: 'salle', texte: P.ouvrirSalle, actif: maintenant >= h - salleAvantMs(tableau),
               aide: remplir(T.disponibleA, { hms: horloge(h - salleAvantMs(tableau)) }) };
    case 'salle':
      return { geste: 'commencer', texte: P.commencer, actif: maintenant >= h,
               aide: remplir(T.disponibleA, { hms: horloge(h) }) };
    case 'pause':
      return { geste: 'reprendre', texte: T.reprendre, actif: true, aide: null }; // 6c : le même bouton, jamais un autre à chercher
    case 'en_cours': {
      if (estDerniere(tableau)) {
        const m = momentQuestion(tableau.question, maintenant);
        if (m.moment === 'finale') return { geste: null, texte: T.terminerADroite, actif: false, aide: T.disAuRevoir };
        return { geste: null, texte: T.questionSuivante, actif: false, aide: P.disponibleQuandFinal };
      }
      if (!tableau.a_lire) return { geste: null, texte: T.terminerADroite, actif: false, aide: T.disAuRevoir };
      if (!tableau.question) return { geste: 'question', texte: T.questionSuivante, actif: true, aide: null };
      const m = momentQuestion(tableau.question, maintenant);
      if (m.moment === 'finale') return { geste: 'question', texte: T.questionSuivante, actif: true, aide: null };
      return { geste: 'question', texte: T.questionSuivante, actif: false, aide: P.disponibleQuandFinal };
    }
    case 'terminee':
    default:
      return { geste: null, texte: null, actif: false, aide: null };
  }
}

/** La petite ligne sous la grande horloge. */
export function ligneSousHorloge(tableau, maintenant) {
  const h = Date.parse(tableau.heure_prevue);
  const debut = `${TEXTES_REGIE.heureServeur} · `;
  if (tableau.etat === 'prevue') {
    // Un autre jour que celui de la soirée (35c-3) : la date du jour ; le jour même (30i-1) : le compte à rebours.
    if (partiesQuebec(h).cleJour !== partiesQuebec(maintenant).cleJour) return debut + dateLongue(maintenant);
    return debut + remplir(TEXTES_REGIE.commenceDans, { duree: duree(h - maintenant) });
  }
  if (tableau.etat === 'salle') {
    if (maintenant < h) return debut + remplir(TEXTES_REGIE.tuCommencesDans, { duree: duree(h - maintenant) });
    return TEXTES_REGIE.heureServeur; // l'heure est passée, « Commencer » pas encore touché : pas encore en direct
  }
  if (tableau.etat === 'en_cours' || tableau.etat === 'pause') {
    // « En direct depuis » part du geste « Commencer » (commencee_le, 6e passe) ; sans lui, de l'heure prévue.
    const depuis = tableau.commencee_le ? Date.parse(tableau.commencee_le) : h;
    return debut + remplir(TEXTES_REGIE.enDirectDepuis, { duree: duree(maintenant - depuis) });
  }
  return TEXTES_REGIE.heureServeur;
}

/** Le refus d'un geste, en mots. */
export function texteRefus(reponse, geste = null) {
  const P = TEXTES_REGIE_PROVISOIRES;
  const r = reponse?.resultat;
  if (r === 'trop_tot' && geste === 'salle') return P.refus.trop_tot_salle;
  if (r === 'etat_invalide') {
    return remplir(P.refus.etat_invalide, { etat: P.etats[reponse.etat] ?? reponse.etat ?? '?' });
  }
  return P.refus[r] ?? P.gesteNonPasse;
}

/** La clé est-elle à jour ? (sans la rendre : le tableau ne donne que son échéance) */
export function etatCle(tableau, maintenant) {
  const expire = tableau?.video?.expire;
  if (!expire || Date.parse(expire) <= maintenant) return { deposee: false };
  return { deposee: true, expire };
}

// ---------------------------------------------------------------------------------------------------------------
// La clé de lecture de Mux (AC-a) : signée ici, avec Web Crypto, sur le Mac de Frédérick
// ---------------------------------------------------------------------------------------------------------------
// Champs (documentation publique de Mux, « Secure video playback » : https://www.mux.com/docs/guides/secure-video-playback,
// et « Signing JWTs » : https://www.mux.com/docs/guides/signing-jwts) : un JWT signé en RS256 avec
//   sub = l'identifiant de lecture (playback ID) du direct ;
//   aud = « v » (la vidéo) ;
//   exp = l'échéance, en secondes depuis 1970 ;
//   kid = l'identifiant de la clé de signature (mis dans les champs, comme les exemples de Mux, et aussi dans
//         l'en-tête, comme l'exemple Python de Mux : les deux sont acceptés).
// La clé privée de Mux est un fichier PEM encodé en base64 (copiée du tableau de bord ou de l'API), ou le PEM lui-même.
// Elle reste en mémoire de cette page seulement : jamais envoyée, jamais gardée.

/** Au plus 12 h (règle du serveur, regie_video). */
export const ECHEANCE_MAX_MS = 12 * 3600 * 1000;
/** La clé vaut jusqu'à 1 h 30 après l'heure prévue : la salle, la soirée (environ 25 min) et le moment des lanternes. */
export const DUREE_CLE_APRES_DEBUT_MS = 90 * 60 * 1000;

/** L'échéance de la clé, ou une erreur si elle serait hors des bornes du serveur. */
export function echeanceCle(heurePrevue, maintenant) {
  const exp = Date.parse(heurePrevue) + DUREE_CLE_APRES_DEBUT_MS;
  if (exp > maintenant + ECHEANCE_MAX_MS) return { erreur: 'trop_tot' };
  if (exp <= maintenant + 60000) return { erreur: 'trop_tard' };
  // Mux compte en secondes : l'échéance déposée est exactement celle du JWT.
  return { exp: Math.floor(exp / 1000) * 1000 };
}

function base64VersOctets(b64) {
  const propre = b64.replace(/[\s\r\n]/g, '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(propre);
  const o = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) o[i] = bin.charCodeAt(i);
  return o;
}

function octetsVersBase64url(octets) {
  let bin = '';
  const o = octets instanceof Uint8Array ? octets : new Uint8Array(octets);
  for (let i = 0; i < o.length; i++) bin += String.fromCharCode(o[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function texteVersBase64url(texte) {
  return octetsVersBase64url(new TextEncoder().encode(texte));
}

/** Longueur DER. */
function longueurDer(n) {
  if (n < 0x80) return [n];
  const o = [];
  while (n > 0) { o.unshift(n & 0xff); n >>= 8; }
  return [0x80 | o.length, ...o];
}

function derTLV(tag, contenu) {
  return Uint8Array.from([tag, ...longueurDer(contenu.length), ...contenu]);
}

/**
 * Une clé RSA « PKCS#1 » (« BEGIN RSA PRIVATE KEY », la forme que donne Mux) enveloppée en « PKCS#8 », la seule que
 * Web Crypto sait lire : SEQUENCE { version 0, SEQUENCE { rsaEncryption, NULL }, OCTET STRING { la clé } }.
 */
export function envelopperPkcs1(pkcs1) {
  const version = Uint8Array.from([0x02, 0x01, 0x00]);
  const algo = Uint8Array.from([0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]);
  const cle = derTLV(0x04, pkcs1);
  return derTLV(0x30, Uint8Array.from([...version, ...algo, ...cle]));
}

/**
 * Lit le fichier de la clé de signature : le PEM, ou le PEM encodé en base64 (comme Mux le donne). Rend les octets
 * PKCS#8 de la clé, ou lance une erreur 'illisible'.
 */
export function lireClePrivee(texteFichier) {
  let texte = String(texteFichier || '').trim();
  if (!texte.includes('-----BEGIN')) {
    try {
      texte = new TextDecoder().decode(base64VersOctets(texte)).trim();
    } catch {
      throw new Error('illisible');
    }
  }
  const m = texte.match(/-----BEGIN (RSA )?PRIVATE KEY-----([\s\S]+?)-----END (RSA )?PRIVATE KEY-----/);
  if (!m) throw new Error('illisible');
  let der;
  try {
    der = base64VersOctets(m[2]);
  } catch {
    throw new Error('illisible');
  }
  return m[1] ? envelopperPkcs1(der) : der;
}

/** Importe la clé dans Web Crypto (non exportable : elle ne peut que signer, puis elle est oubliée). */
export async function importerClePrivee(pkcs8, subtle = globalThis.crypto.subtle) {
  try {
    return await subtle.importKey('pkcs8', pkcs8, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  } catch {
    throw new Error('illisible');
  }
}

/** Signe la clé de lecture de Mux (JWT RS256). Rend le jeton « aaa.bbb.ccc ». */
export async function signerCleLecture({ cle, identifiantLecture, identifiantCle, expMs }, subtle = globalThis.crypto.subtle) {
  const entete = { alg: 'RS256', typ: 'JWT', kid: identifiantCle };
  const champs = { sub: identifiantLecture, aud: 'v', exp: Math.floor(expMs / 1000), kid: identifiantCle };
  const corps = `${texteVersBase64url(JSON.stringify(entete))}.${texteVersBase64url(JSON.stringify(champs))}`;
  const signature = await subtle.sign('RSASSA-PKCS1-v1_5', cle, new TextEncoder().encode(corps));
  return `${corps}.${octetsVersBase64url(signature)}`;
}

/** Un identifiant Mux plausible (lettres et chiffres seulement) : rien d'autre ne part dans le jeton. */
export function identifiantMuxValide(texte) {
  return /^[A-Za-z0-9]{8,100}$/.test(String(texte || '').trim());
}

// ---------------------------------------------------------------------------------------------------------------
// Le rapport, en texte (pour le copier) et en graphique sobre (présents par minute)
// ---------------------------------------------------------------------------------------------------------------

const nombre = (n) => (n === null || n === undefined ? TEXTES_REGIE_PROVISOIRES.rapport.rien
  : new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 1 }).format(n));
const secondes = (ms) => (ms === null || ms === undefined ? TEXTES_REGIE_PROVISOIRES.rapport.rien
  : `${new Intl.NumberFormat('fr-CA', { maximumFractionDigits: 1 }).format(ms / 1000)}\u00a0s`);

/** Le rapport en lignes de texte (le même contenu que la page, à copier). */
export function lignesRapport(rapport, numero) {
  const R = TEXTES_REGIE_PROVISOIRES.rapport;
  const lettres = ['A', 'B', 'C'];
  const l = [];
  l.push(remplir(TEXTES_REGIE_PROVISOIRES.rapportTitre, { n: ordinal(numero) }) + ` · ${rapport.date ?? ''}`);
  l.push(remplir(R.horaire, {
    salle: rapport.salle_ouverte_a ?? R.rien, debut: rapport.commencee_a ?? R.rien,
    fin: rapport.terminee_a ?? R.rien, devoilement: rapport.fin_devoilement_a ?? R.rien,
  }));
  l.push(`${R.participants} : ${nombre(rapport.participants)}`);
  const p = rapport.presence ?? {};
  l.push(`${R.maximum} : ${p.maximum ? `${nombre(p.maximum.presents)} ${R.a} ${p.maximum.heure}` : R.rien} · `
    + `${R.minimum} : ${p.minimum ? `${nombre(p.minimum.presents)} ${R.a} ${p.minimum.heure}` : R.rien} · `
    + `${R.moyenne} : ${nombre(p.moyenne)}`);
  l.push(`${R.presentsParMinute} : ${(p.par_minute ?? []).map((m) => `${m.heure} ${m.presents}`).join(' · ') || R.rien}`);
  const a = rapport.arrivees ?? {};
  l.push(`${R.arrivees} : ${nombre(a.total_avant_debut)} · ${R.enRetard} : ${nombre(a.en_retard)}`);
  const t = rapport.temps_en_ligne ?? {};
  l.push(`${R.tempsEnLigne} : ${R.moyenne.toLowerCase()} ${nombre(t.moyenne_min)} min · ${R.mediane} ${nombre(t.mediane_min)} min · `
    + `${R.moinsDe5} : ${nombre(t.moins_de_5)} · ${R.de5a15} : ${nombre(t.de_5_a_15)} · ${R.plusDe15} : ${nombre(t.plus_de_15)} · `
    + `${R.touteLaSoiree} : ${nombre(t.toute_la_soiree)}`);
  const d = rapport.departs;
  if (d) {
    const parQ = Object.entries(d.par_question ?? {}).sort((x, y) => Number(x[0]) - Number(y[0]))
      .map(([r, n]) => `${r === '0' ? R.avantQ1 : remplir(R.apresQ, { r })} : ${n}`);
    l.push(`${R.departs} : ${nombre(d.pendant_la_soiree)}${parQ.length ? ` (${parQ.join(' · ')})` : ''}`);
  }
  l.push(`${R.questions} :`);
  for (const q of rapport.questions ?? []) {
    const choix = (q.par_choix ?? []).map((n, i) => `${lettres[i]}${i + 1 === q.bonne ? ' ✓' : ''} ${n}`).join(' · ');
    const tm = q.temps ?? {};
    l.push(`  ${q.rang}. ${q.texte}`);
    l.push(`     ${nombre(q.reponses)} ${R.reponses} (${choix}) · ${nombre(q.passent)} ${R.passent} · `
      + `${R.elimines} : ${nombre(q.elimines?.mauvaise_reponse)} ${R.mauvaise}, ${nombre(q.elimines?.sans_reponse)} ${R.sansReponse} · `
      + `${R.temps} : ${R.moyenne.toLowerCase()} ${secondes(tm.moyenne_ms)}, ${R.mediane} ${secondes(tm.mediane_ms)}, `
      + `${R.plusRapide} ${secondes(tm.plus_rapide_ms)}`);
  }
  l.push(`${R.sansFaute} : ${nombre(rapport.sans_faute)}`);
  const parts = Object.entries(rapport.participations ?? {})
    .sort((x, y) => (x[0] === 'inconnu') - (y[0] === 'inconnu') || Number(x[0]) - Number(y[0]))
    .map(([k, n]) => `${k === 'inconnu' ? R.inconnu : remplir(R.soireeN, { n: ordinal(Number(k)) })} : ${n}`);
  l.push(`${R.participations} : ${parts.join(' · ') || R.rien}`);
  return l;
}

export function texteRapport(rapport, numero) {
  return lignesRapport(rapport, numero).join('\n');
}

/**
 * Les barres du petit graphique des présents par minute : une seule série, une seule couleur, barres fines au coin
 * arrondi posées sur la ligne du bas, 2 px d'écart, seuls le maximum et le minimum étiquetés.
 */
export function barresPresence(parMinute, largeur, hauteur) {
  const n = parMinute.length;
  if (!n) return { barres: [], max: 0 };
  const max = Math.max(1, ...parMinute.map((m) => m.presents));
  const pas = largeur / n;
  const ecart = Math.min(2, pas * 0.3);
  return {
    max,
    barres: parMinute.map((m, i) => {
      const h = Math.max(m.presents > 0 ? 2 : 0, Math.round((m.presents / max) * hauteur));
      return { x: i * pas + ecart / 2, y: hauteur - h, l: Math.max(1, pas - ecart), h, heure: m.heure, presents: m.presents };
    }),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// 6c (Frédérick, 28 décembre 2026) : la régie est recopiée sur le grand écran devant Fred, c'est aussi son prompteur.
//   - pour Fred : ce qu'il dit en ce moment (T1 à T9 du conducteur, claude/soiree-conducteur.md, « ok pour l'instant ») ;
//   - pour la personne en régie : UNE consigne et UN gros bouton à la fois, rien d'autre à chercher.
// Pur : tout vient du tableau, de l'heure du serveur et d'un petit contexte de la page. Essayé dans essais/scene.test.mjs.
// ---------------------------------------------------------------------------------------------------------------

/** Les scènes d'OBS, avec les noms du studio (claude/studio-soiree.md) */
export const SCENES_OBS = { salle: 'Salle d’attente', minute: 'Dernière minute', direct: 'Moi en direct', gagnants: 'Gagnants', fermeture: 'Fermeture' };
/** La diffusion part 12 min avant ; « Dernière minute » 48,5 s avant l'heure ; Gagnants dure 24 s ; « Terminer » 25 s après Fermeture */
export const TEMPS_SCENE = { diffusionAvantMs: 12 * 60000, minuteAvantMs: 48500, gagnantsMs: 24000, terminerApresMs: 25000 };

const EN_LETTRES = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'];
export const enLettres = (n) => EN_LETTRES[n] ?? String(n);

/** T3 : les phrases qui remplissent l'attente, jamais la même deux fois de suite */
export const PHRASES_ATTENTE = [
  'J’entends déjà des « je le savais ! »',
  'Ceux qui ont changé d’idée à la dernière seconde… mes sympathies.',
  'Les derniers téléphones nous répondent.',
  'Y en a qui viennent de perdre un pari dans leur salon.',
  'Celle-là, elle a fait mal, je pense.',
  'Si tu l’avais, savoure. La prochaine est plus dure.',
];
const T5 = 'Si t’es éliminé, t’es encore là. Pis ta lumière compte : c’est vous tous qui allumez les lanternes à la fin.';

/** Quatre soirs de suite (DT-d, 22 au 25 février 2027) : le dernier a ses propres mots */
export const NOMBRE_SOIREES = 4;
const dernierSoir = (c) => c.numero === NOMBRE_SOIREES;

/** T1 : l'ouverture. **…** : le signal pour la régie. */
export function texteOuverture(c) {
  const qui = dernierSoir(c) ? 'C’est la dernière. Après ce soir, c’est fini. Donc on se retient pas.'
    : c.numero > 1 ? 'Re-bonsoir ! Ceux qui étaient là hier, vous savez ce qui s’en vient.' : 'Moi, c’est Fred.';
  return [
    'Bonsoir tout le monde ! Bienvenue à la Soirée des lanternes !',
    `${qui} Et ce soir, on est ${c.presents} dans la salle.`,
    'Avant de commencer, une chose. Si t’es au volant, tu fermes Relève. Maintenant. Une question, ça se manque. Un arrêt, non.',
    'Bon. C’est simple : douze questions, trois choix, dix secondes. Tu te trompes, t’es éliminé. Mais va-t’en pas : tu restes avec nous, tu joues dans ta tête, pis tu cries la réponse à ton chum ou à ta blonde.',
    'Au début, c’est facile. À la fin… on verra.',
    'Vous êtes prêts ? **Question numéro un !**',
  ];
}

/** T2 : l'annonce de la question ; la régie touche le bouton sur ces mots */
export function annonceQuestion(rang) {
  const q = `**Question numéro ${enLettres(rang)}.**`;
  if (rang === 6) return `On est rendus à la moitié. ${q}`;
  if (rang === 10) return `À partir d’ici, ça rit plus. ${q}`;
  return q;
}

/** T4 : le nombre qui passent. `avant` : combien étaient en jeu à cette question (null si la page ne l'a pas vu). */
export function phraseNombre(passent, avant, rang) {
  if (passent === 0) return avant === 0 ? '' : 'Zéro. Les questions viennent de gagner. Mais on continue : on les fait toutes, ensemble, jusqu’à la douzième.';
  if (passent === 1) return 'Il en reste une. Une seule. Toi, là : respire.';
  if (passent < 10) {
    const mot = enLettres(passent);
    return `Il en reste ${mot}. ${mot[0].toUpperCase()}${mot.slice(1)} personnes, dans toute la salle.`;
  }
  if (avant && rang <= 3 && passent >= avant * 0.9) return `Vous êtes ${passent}. Vous êtes en forme ! Ça durera pas.`;
  return `Vous êtes ${passent} à passer à la question ${enLettres(rang + 1)} !`;
}

/**
 * 8a (29 décembre 2026) : le temps de dire une phrase à voix haute, calmement. Ralenti d'un tiers à la demande de Frédérick
 * (« un peu trop rapide encore ») : un souffle, puis 1,65 mot par seconde. Une phrase ne disparaît jamais avant.
 */
export const TEMPS_PAROLE = { souffleMs: 1500, motsParSeconde: 1.65, minMs: 4000, silenceMs: 2000, silenceTueMs: 3000 };
const enClair = (s) => s.replace(/\*/g, '');
export function dureeParole(s) {
  const mots = enClair(s).split(/\s+/).filter(Boolean).length;
  return Math.round(Math.max(TEMPS_PAROLE.minMs, TEMPS_PAROLE.souffleMs + (mots / TEMPS_PAROLE.motsParSeconde) * 1000));
}

/** 9a : la question qui tue fait tomber la moitié de ceux qui jouaient encore (10 au moins). À une personne ou zéro : T4. */
export const questionQuiTue = (avant, passent) => typeof avant === 'number' && avant >= 10 && passent >= 2 && passent <= avant / 2;

/** 9a : fois = 1 pour la première de la soirée */
export function phraseQuiTue(avant, passent, fois) {
  const n = `On était ${avant}. On est ${passent}.`;
  if (fois <= 1) return `Ouh là là. ${n} **Ça, c’était la question qui tue.**`;
  if (fois === 2) return `Encore une ! ${n} **Deuxième question qui tue de la soirée.**`;
  return `${n} Bon… Qui a écrit ces questions-là ? C’est moi. Désolé.`;
}

/**
 * 8a : ce que Fred dit après les 10 secondes, une phrase à la fois, chacune avec son temps. Les deux ou trois premières
 * partent de la fin du temps ; le nombre attend d'être final ET que Fred ait fini sa phrase.
 * Rend { dit, ensuite, fini } ; dit = null une fois tout dit (l'annonce ou le texte suivant prend la place).
 */
export function etapesParole(q, maintenant, { final, finalDepuis, avant, tueusesAvant = 0, derniere }) {
  const bonne = `C’est terminé ! La bonne réponse… c’est la ${['A', 'B', 'C'][q.bonne - 1]} : ${q.choix[q.bonne - 1]} !`;
  const mot = (q.mot ?? '').trim();
  const debut = [{ signal: 'Silence…', texte: '…', duree: TEMPS_PAROLE.silenceMs, silence: true },
    { signal: 'À toi : la réponse', texte: bonne, duree: dureeParole(bonne) }];
  if (mot) debut.push({ signal: 'À toi : ton petit mot', texte: mot, brut: true, duree: dureeParole(mot) });
  const suite = [];
  if (!derniere) {
    if (questionQuiTue(avant, q.passent)) {
      const x = phraseQuiTue(avant, q.passent, tueusesAvant + 1);
      suite.push({ signal: 'Question qui tue · laisse un silence', texte: `${avant} → ${q.passent}`, duree: TEMPS_PAROLE.silenceTueMs, silence: true, tue: true },
        { signal: 'À toi : la question qui tue', texte: x, duree: dureeParole(x), tue: true });
    } else {
      const x = phraseNombre(q.passent, avant, q.rang);
      if (x) suite.push({ signal: 'À toi : le nombre', texte: x, duree: dureeParole(x) });
    }
    if (q.rang === 3 || q.rang === 8) suite.push({ signal: 'À toi : pour les éliminés', texte: T5, duree: dureeParole(T5) });
  }
  const dire = (liste, depuis, apres) => {
    let t = maintenant - depuis;
    for (const [i, e] of liste.entries()) {
      if (t < e.duree) {
        const y = liste[i + 1];
        return { dit: { ...e, reste: e.duree - t }, ensuite: y ? (y.silence ? 'un silence' : enClair(y.texte)) : apres };
      }
      t -= e.duree;
    }
    return null;
  };
  const f = Date.parse(q.fermee_le);
  const finDebut = f + debut.reduce((n, e) => n + e.duree, 0);
  // Tant que le nombre n'est pas final, il peut encore bouger : on ne l'annonce pas d'avance
  const attendu = final && suite.length ? (suite[0].silence ? 'un silence' : enClair(suite[0].texte)) : derniere ? '' : 'le nombre';
  const a = dire(debut, f, attendu);
  if (a) return a;
  if (!final) {
    return { dit: { signal: 'On attend le nombre', texte: PHRASES_ATTENTE[(q.rang - 1) % PHRASES_ATTENTE.length], duree: 0, reste: 0 }, ensuite: attendu };
  }
  return dire(suite, Math.max(finDebut, finalDepuis ?? Date.parse(q.fin_le) + 1500), '') ?? { dit: null, ensuite: '' };
}

/** T6 : avant la question 12 */
export function texteDerniere(rang, passent, debut) {
  const q = `**Question numéro ${enLettres(rang)}.**`;
  if (passent === 0) return ['On y est. La dernière.', q];
  return [
    `On y est. La dernière. Vous étiez ${debut} au début. ${passent === 1 ? 'Il en reste une. Une seule.' : `Vous êtes ${passent}.`}`,
    'Tu l’as, tu fais un sans-faute. Tu l’as pas… t’étais à une question.',
    q,
  ];
}

/** T7 : le dévoilement. *…* : une indication, pas un mot à dire. */
export function texteDevoilement(sansFaute, c) {
  const debut = `Ce soir, on était ${c.debut}. On a posé douze questions. Pis à la fin, il en reste…`;
  if (sansFaute === 0) {
    return [debut, '*deux secondes*', dernierSoir(c)
      ? '**Zéro.** Personne. Les questions ont gagné. Elles partent avec le trophée.'
      : '**Zéro.** Personne. Les questions ont gagné ce soir. Je suis même pas fâché : ça veut dire qu’on a une revanche.'];
  }
  return [debut, '*deux secondes*',
    sansFaute === 1 ? '**Un !** Une seule personne, douze sur douze !' : `**${sansFaute} !** ${sansFaute} sans-faute !`,
    'Je sais pas c’est qui. Relève le sait pas non plus. Mais toi, tu le sais. Celle-là est pour toi.'];
}

const formatJourSemaine = new Intl.DateTimeFormat('fr-CA', { timeZone: FUSEAU, weekday: 'long' });

/** T8 : le mot de la fin */
export function texteFin(c) {
  return [
    `Merci. Pour vrai. ${c.debut} personnes, un ${formatJourSemaine.format(new Date(c.heure))} soir, à répondre à des questions sur leur téléphone… j’en reviens pas.`,
    dernierSoir(c)
      ? `C’était la dernière des ${enLettres(NOMBRE_SOIREES)}. Je sais pas encore quand on se revoit. Mais on se revoit.`
      : `Demain, ${heureCourte(c.heure)}, on recommence : douze nouvelles questions, tout le monde repart à zéro. Si tu connais un collègue qui aurait aimé ça, invite-le.`,
    'Là, pars pas tout de suite. On va allumer les lanternes. Ensemble.',
    'Moi, c’était Fred. Prenez soin de vous autres. **Bonne nuit !**',
  ];
}

const obs = (scene) => `Dans OBS : « ${SCENES_OBS[scene]} ».`;
const enSecondes = (ms) => Math.max(0, Math.ceil(ms / 1000));

/**
 * Ce que montre la régie en ce moment.
 * contexte : { numero, debut (présents à la question 1, ou null), avant (en jeu à la question courante, ou null),
 *              etapeFin (0 à 3), etapeDepuis (heure du serveur), finalDepuis (quand la page a vu le nombre final),
 *              tueusesAvant (questions qui tuent déjà passées ce soir) }
 * Rend { parole: [paragraphes] | null, minuterie: '18 s' | null, dit, ensuite, consigne, agir, bouton | null }
 *   - parole : le texte de Fred prend la place de la question ;
 *   - dit : la phrase à dire maintenant, pendant que la question est là ({ signal, texte, duree, reste, tue, silence, brut }) ;
 *     duree 0 : pas de barre ; brut : le petit mot tel qu'écrit (jamais avant la fin des 10 s, car il révèle la réponse) ;
 *   - ensuite : ce qu'il dira après, en petit ;
 *   - agir : la personne en régie a quelque chose à faire maintenant (sinon, elle attend) ;
 *   - bouton : remplace le gros bouton ({ etape } : la page avance d'un cran ; { terminer } : la confirmation).
 */
export function scene(t, maintenant, contexte) {
  const h = Date.parse(t.heure_prevue);
  const presents = t.salle?.presents ?? 0;
  const c = { ...contexte, presents, heure: h, debut: contexte.debut ?? presents };
  const rien = { parole: null, minuterie: null, dit: null, ensuite: '', consigne: '', agir: false, bouton: null };
  const quand = (rang) => `Touche le bouton quand Fred dit « Question numéro ${enLettres(rang)} ».`;

  if (t.etat === 'prevue') {
    if (partiesQuebec(h).cleJour !== partiesQuebec(maintenant).cleJour) return { ...rien, consigne: 'Rien à faire aujourd’hui.' };
    const ouverture = h - salleAvantMs(t);
    const diffusion = Math.min(h - TEMPS_SCENE.diffusionAvantMs, ouverture - 2 * 60000);
    if (maintenant >= ouverture) return { ...rien, consigne: 'Touche « Ouvrir la salle ».', agir: true };
    if (t.nb_questions < 12) return { ...rien, consigne: 'Il manque des questions : dis-le à Fred.', agir: true };
    if (maintenant >= diffusion) return { ...rien, consigne: `${obs('salle')} Puis commence la diffusion.`, agir: true };
    return etatCle(t, maintenant).deposee ? { ...rien, consigne: `Rien à faire avant ${heureCourte(diffusion)}.` }
      : { ...rien, consigne: `Fais l’étape 3. Ensuite, rien avant ${heureCourte(diffusion)}.`, agir: true };
  }
  if (t.etat === 'salle') {
    const film = h - TEMPS_SCENE.minuteAvantMs;
    const s = { ...rien, parole: texteOuverture(c), minuterie: maintenant < h ? duree(enSecondes(h - maintenant) * 1000) : null };
    if (maintenant < film - 60000) return { ...s, consigne: `Rien à faire avant ${horloge(film)}.` };
    if (maintenant < film) return { ...s, consigne: `Dans ${enSecondes(film - maintenant)} s, dans OBS : « ${SCENES_OBS.minute} ».`, agir: true };
    if (maintenant < film + 8000) return { ...s, consigne: `MAINTENANT, dans OBS : « ${SCENES_OBS.minute} ».`, agir: true };
    if (maintenant < h) return { ...s, consigne: `Le film joue. Dans ${enSecondes(h - maintenant)} s : « ${SCENES_OBS.direct} » dans OBS, puis « Commencer ».` };
    return { ...s, consigne: `${obs('direct')} Puis touche « Commencer ».`, agir: true };
  }
  if (t.etat === 'terminee') {
    if (t.devoilement_jusqu_au) return { ...rien, consigne: 'Laisse OBS en ondes : les lanternes s’allument.' };
    return { ...rien, consigne: 'Dans OBS : arrête la diffusion.', agir: true };
  }

  // En cours ou en pause
  const q = t.question;
  const m = q ? momentQuestion(q, maintenant).moment : null;
  if (t.etat === 'pause') {
    // Une question déjà lancée se finit : elle reste à l'écran jusqu'à son nombre.
    const s = { ...rien, consigne: 'Touche « Reprendre » quand c’est réglé.', agir: true };
    return !q || m === 'finale' ? { ...s, parole: ['Petite pause technique. C’est ça, du direct. Bougez pas.'] } : s;
  }
  if (!q) return { ...rien, parole: texteOuverture(c), consigne: quand(1), agir: true };
  if (m === 'compte_a_rebours') return { ...rien, consigne: 'Rien à faire. Fred se prépare à lire.' };
  if (m === 'ouverte') return { ...rien, consigne: 'Rien à faire. Fred lit la question.' };
  // Jamais t.a_lire.mot ni ceux de la liste : seulement le petit mot de la question fermée
  const derniere = estDerniere(t);
  const suivante = q.rang + 1;
  const { dit, ensuite } = etapesParole(q, maintenant, { final: m === 'finale', finalDepuis: contexte.finalDepuis, avant: contexte.avant,
    tueusesAvant: contexte.tueusesAvant, derniere });
  if (m === 'fermee') return { ...rien, dit, ensuite, consigne: 'Rien à faire. Fred parle.' };
  if (dit) {
    // Le nombre est final : si Fred va plus vite que ses temps, le bouton marche déjà
    return derniere ? { ...rien, dit, ensuite, consigne: 'Rien à faire. Fred parle.', bouton: { texte: 'Le film est parti', etape: 1, actif: false } }
      : { ...rien, dit, ensuite, consigne: `Fred parle. Touche le bouton quand il dit « Question numéro ${enLettres(suivante)} ».` };
  }
  if (!derniere) {
    if (suivante === t.nb_questions) return { ...rien, parole: texteDerniere(suivante, q.passent, c.debut), consigne: quand(suivante), agir: true };
    return { ...rien, dit: { signal: 'Quand tu es prêt', texte: annonceQuestion(suivante), duree: 0, reste: 0 }, consigne: quand(suivante), agir: true };
  }

  // La fin : quatre crans, le même bouton
  const sansFaute = typeof t.sans_faute === 'number' ? t.sans_faute : q.passent;
  const depuis = maintenant - (contexte.etapeDepuis ?? maintenant);
  switch (contexte.etapeFin ?? 0) {
    case 0:
      return sansFaute > 0
        ? { ...rien, parole: texteDevoilement(sansFaute, c), consigne: `Après « Celle-là est pour toi » : « ${SCENES_OBS.gagnants} » dans OBS, puis touche le bouton.`, agir: true, bouton: { texte: 'Le film est parti', etape: 1, actif: true } }
        : { ...rien, parole: texteDevoilement(0, c), consigne: 'Pas de film ce soir. Touche le bouton quand Fred a fini ce texte.', agir: true, bouton: { texte: 'La suite', etape: 2, actif: true } };
    case 1: {
      const reste = TEMPS_SCENE.gagnantsMs - depuis;
      return { ...rien, parole: texteFin(c), minuterie: reste > 0 ? `${enSecondes(reste)} s` : null,
               consigne: reste > 0 ? `Le film joue. Dans ${enSecondes(reste)} s : « ${SCENES_OBS.direct} » dans OBS.` : `${obs('direct')} Puis touche le bouton.`,
               agir: reste <= 0, bouton: { texte: 'Fred est à l’écran', etape: 2, actif: reste <= 0 } };
    }
    case 2:
      return { ...rien, parole: texteFin(c), consigne: `Après « Bonne nuit ! » : « ${SCENES_OBS.fermeture} » dans OBS, puis touche le bouton.`, agir: true,
               bouton: { texte: 'Le film est parti', etape: 3, actif: true } };
    default: {
      const reste = TEMPS_SCENE.terminerApresMs - depuis;
      return { ...rien, parole: ['Reste en place cinq secondes.'],
               consigne: reste > 0 ? `Le film joue. Attends ${enSecondes(reste)} s.` : 'Touche « Terminer la soirée… », puis confirme.',
               agir: reste <= 0, bouton: { texte: TEXTES_REGIE.terminerBouton, terminer: true, actif: reste <= 0 } };
    }
  }
}

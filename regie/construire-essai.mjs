// Construit la régie d'ESSAI en UN SEUL fichier, « Regie-essai.html », que Frédérick ouvre d'un double clic sur son Mac
// (branche regie-essai, jamais dans main ni dans regie-soiree). La page n'est donc publiée nulle part.
//   node regie/construire-essai.mjs [dossier]
//
// Pourquoi un seul fichier : une page ouverte du disque (file://) n'a pas le droit de charger des modules voisins. Les deux
// modules sont mis dans la page, et la règle de sécurité (CSP) n'accepte que ce code-là, par son empreinte.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const VRAIE_BASE = 'aibjslmnszthvwqtncpu';

/** Le garde-fou : jamais la vraie base, jamais une clé secrète, jamais vide */
export function verifierReglages({ adresse, clePubliable }) {
  if (`${adresse}`.toLowerCase().includes(VRAIE_BASE)) throw new Error('REFUSÉ : cette adresse est celle de la VRAIE base de Relève.');
  if (!adresse || !clePubliable) throw new Error("La régie d'essai n'est pas encore branchée (REGLAGES, en haut de regie/regie.js).");
  if (!/^https:\/\/[a-z]{20}\.supabase\.co$/.test(adresse)) throw new Error("REFUSÉ : l'adresse doit avoir la forme https://<20 lettres>.supabase.co.");
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(clePubliable)) throw new Error('REFUSÉ : seulement la clé publiable (sb_publishable_…).');
}

/** Les réglages écrits dans regie.js */
export function lireReglages(regie) {
  const bloc = regie.match(/const REGLAGES = \{([\s\S]*?)\n\};/)[1];
  return { adresse: bloc.match(/adresse: '([^']*)'/)[1], clePubliable: bloc.match(/clePubliable: '([^']*)'/)[1] };
}

/** La page entière (`connexions` : seulement pour les essais, le serveur local) */
export function construire({ html, regie, logique }, { titre = "Relève · Régie d'ESSAI" } = {}) {
  const enUnSeul = `const L = (() => {\n${logique.replace(/^export (?=(async )?(function|const|class) )/gm, '')}\nreturn { ${[...logique.matchAll(/^export (?:async )?(?:function|const|class) (\w+)/gm)].map((m) => m[1]).join(', ')} };\n})();\n${regie.replace(/^import \* as L from '\.\/logique\.js';$/m, '')}`;
  if (/^(import|export) /m.test(enUnSeul) || enUnSeul.includes('</script')) throw new Error('Les modules ne se mettent plus dans une seule page : à revoir.');
  const code = `\n${enUnSeul}\n`;
  const empreinte = createHash('sha256').update(code).digest('base64');
  return html
    .replace("script-src 'self'", `script-src 'sha256-${empreinte}'`)
    .replace(/<link rel="icon"[^>]*>\n?/, '')
    .replace(/<title>[^<]*<\/title>/, `<title>${titre}</title>`)
    .replace('<script type="module" src="regie.js"></script>', () => `<script type="module">${code}</script>`);
}

export const sources = () => Object.fromEntries([['html', 'index.html'], ['regie', 'regie.js'], ['logique', 'logique.js']].map(([k, f]) => [k, readFileSync(join(ici, f), 'utf8')]));

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const s = sources();
    verifierReglages(lireReglages(s.regie));
    const sortie = join(resolve(process.argv[2] ?? '.'), 'Regie-essai.html');
    writeFileSync(sortie, construire(s));
    console.log(`Construite : ${sortie}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

// Le serveur d'essai de la régie : il imite l'API REST de Supabase (POST /rest/v1/rpc/<fonction>, en-tête apikey) et
// passe chaque appel au VRAI script de la Soirée, chargé avec le script principal dans PGlite (un Postgres local qui
// imite les rôles de Supabase, comme supabase/tests/soiree.test.mjs du dépôt releve). Il sert aussi les fichiers de la
// page (regie/), pour le navigateur sans tête. Jamais la vraie base, jamais le projet d'essai : tout reste ici.
//
// Les scripts SQL sont lus dans une copie du dépôt releve (branche soiree-lanternes), donnée par RELEVE_DEPOT
// (par défaut : le dossier « releve » à côté de « releve-web »). Ils ne sont jamais copiés dans releve-web.
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = dirname(fileURLToPath(import.meta.url));
const racineWeb = resolve(ici, '..', '..'); // le dépôt releve-web
const require = createRequire(import.meta.url);

export const CLE_PUBLIABLE_ESSAI = 'sb_publishable_essai_local_seulement';
export const MAITRE_ESSAI = 'un-code-maitre-de-test';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png',
                '.css': 'text/css; charset=utf-8' };

export async function demarrerServeurEssai({ depot = process.env.RELEVE_DEPOT ?? resolve(racineWeb, '..', 'releve') } = {}) {
  const principal = join(depot, 'supabase/migrations/20261014000000_phase2.sql');
  const soiree = join(depot, 'supabase/migrations/20261218000000_soiree.sql');
  if (!existsSync(principal) || !existsSync(soiree)) {
    throw new Error(`Scripts SQL introuvables dans ${depot} (RELEVE_DEPOT : une copie de releve, branche soiree-lanternes).`);
  }
  const { PGlite } = await import(require.resolve('@electric-sql/pglite'));
  const { pgcrypto } = await import(require.resolve('@electric-sql/pglite/contrib/pgcrypto'));
  const db = await PGlite.create({ extensions: { pgcrypto } });
  await db.exec(`
    create schema extensions;
    create role anon nologin;
    create role authenticated nologin;
    grant usage on schema public to anon, authenticated;
    grant usage on schema extensions to anon, authenticated;
  `);
  await db.exec(readFileSync(principal, 'utf8'));
  await db.exec(readFileSync(soiree, 'utf8'));
  await db.query('select prive.definir_code_maitre($1)', [MAITRE_ESSAI]);

  // Une seule connexion : les appels passent un à la fois (set role anon … reset role ne se mélangent jamais).
  let file = Promise.resolve();
  const enFile = (f) => {
    const p = file.then(f, f);
    file = p.catch(() => {});
    return p;
  };
  const val = (q, p = []) => enFile(async () => Object.values((await db.query(q, p)).rows[0] ?? {})[0]);
  const exec = (q) => enFile(() => db.exec(q));
  const commeApp = (q, p = []) => enFile(async () => {
    await db.exec('set role anon');
    try {
      return Object.values((await db.query(q, p)).rows[0] ?? {})[0];
    } finally {
      await db.exec('reset role');
    }
  });

  // Ce que la page a demandé, dans l'ordre (les essais comptent les appels, jamais leur contenu secret).
  const journal = [];

  const serveur = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://127.0.0.1');
      const rpc = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
      if (rpc && req.method === 'OPTIONS') {
        res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, content-type, accept',
                             'Access-Control-Allow-Methods': 'POST' });
        return res.end();
      }
      if (rpc && req.method === 'POST') {
        const fonction = rpc[1];
        if (req.headers.apikey !== CLE_PUBLIABLE_ESSAI) {
          res.writeHead(401, { 'Content-Type': 'application/json' });
          return res.end('{"message":"clé publiable absente"}');
        }
        if (!/^(soiree|regie)_[a-z_]+$/.test(fonction)) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          return res.end('{"message":"fonction inconnue"}');
        }
        let corps = '';
        for await (const morceau of req) corps += morceau;
        const params = corps ? JSON.parse(corps) : {};
        const noms = Object.keys(params);
        if (noms.some((n) => !/^p_[a-z_]+$/.test(n))) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end('{"message":"paramètre refusé"}');
        }
        journal.push({ fonction, params: noms, a: Date.now() });
        // Comme PostgREST : les paramètres par leur nom.
        const sql = `select public.${fonction}(${noms.map((n, i) => `${n} => $${i + 1}`).join(', ')})`;
        try {
          const r = await commeApp(sql, noms.map((n) => params[n]));
          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          return res.end(JSON.stringify(r ?? null));
        } catch (e) {
          res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          return res.end(JSON.stringify({ message: e.message }));
        }
      }
      // Les fichiers de la page (seulement dans releve-web).
      const chemin = normalize(join(racineWeb, decodeURIComponent(url.pathname === '/' ? '/regie/index.html' : url.pathname)));
      if (!chemin.startsWith(racineWeb) || !existsSync(chemin) || chemin.includes('node_modules')) {
        res.writeHead(404);
        return res.end();
      }
      const fichier = chemin.endsWith('/') ? join(chemin, 'index.html') : chemin;
      res.writeHead(200, { 'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      return res.end(readFileSync(fichier));
    } catch (e) {
      res.writeHead(500);
      return res.end(String(e?.message ?? e));
    }
  });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const adresse = `http://127.0.0.1:${serveur.address().port}`;

  // Faire passer le temps pour une soirée : recule toutes ses heures de N secondes (même méthode que les tests du
  // serveur dans releve).
  const passer = (s, secondes) => {
    const i = `interval '${Number(secondes)} seconds'`;
    const n = Number(s);
    return exec(`
      update prive.soirees set heure_prevue = heure_prevue - ${i}, commencee_le = commencee_le - ${i},
        terminee_le = terminee_le - ${i}, cle_video_expire = cle_video_expire - ${i},
        salle_ouverte_le = salle_ouverte_le - ${i}, presents_le = presents_le - ${i},
        devoilement_fin = devoilement_fin - ${i} where id = ${n};
      update prive.soiree_questions set ouverte_le = ouverte_le - ${i} where soiree = ${n};
      update prive.soiree_salle set entre_le = entre_le - ${i} where soiree = ${n};
      update prive.soiree_reponses set recu_le = recu_le - ${i} where soiree = ${n};
      with d as (delete from prive.soiree_presence where soiree = ${n} returning soiree, jeton, minute)
      insert into prive.soiree_presence select soiree, jeton, date_trunc('minute', minute - ${i}) from d
      on conflict do nothing;
    `);
  };

  return {
    adresse,
    db,
    val,
    exec,
    commeApp,
    passer,
    journal,
    fermer: async () => {
      await new Promise((ok) => serveur.close(ok));
      await db.close();
    },
  };
}

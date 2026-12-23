# Les essais de la régie

Rien ici n'est publié ni appelé par la page : c'est seulement pour vérifier la régie.

- `serveur-essai.mjs` : un petit serveur local qui imite l'API de Supabase (`POST /rest/v1/rpc/<fonction>`, en-tête
  `apikey`) et passe chaque appel au **vrai** script de la Soirée, chargé avec le script principal dans PGlite. Il sert
  aussi la page. Jamais la vraie base, jamais le projet d'essai.
- `regie.test.mjs` : la logique pure, les vrais appels, puis la page dans Chrome sans tête (une soirée simulée de bout en
  bout). Les captures vont dans `captures/`.

Les scripts SQL ne sont jamais copiés ici (ce dépôt est public) : ils sont lus dans une copie du dépôt `releve`
(branche `soiree-lanternes`).

```
cd regie/essais
npm install
RELEVE_DEPOT=/chemin/vers/releve npm test      # CHROME=/chemin/vers/chrome si Chrome n'est pas dans /usr/bin
```

La clé RSA des essais est générée à chaque fois ; aucune vraie clé de Mux, aucun secret.

## La régie d'essai (branche regie-essai)

`node regie/construire-essai.mjs <dossier>` met la page en un seul fichier, `Regie-essai.html`, à ouvrir d'un double clic (Chrome).
Il refuse la vraie base, une clé secrète et des réglages vides. Essai : `un-seul-fichier.test.mjs`.

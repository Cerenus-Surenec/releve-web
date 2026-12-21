# releve-web

Les deux pages publiques de Relève, servies par GitHub Pages :

- `index.html` : la page d'installation où mène le code QR d'un billet
  (`…/releve-web/#NIP`). Elle reconnaît le téléphone, ouvre l'App Store ou Google Play
  et fait suivre le NIP jusque dans l'app.
- `confidentialite.html` : la politique de confidentialité (adresse donnée aux magasins).

Aucune ressource externe, aucun traceur. Les liens de l'App Store et de TestFlight sont à
remplir en haut du script de `index.html` quand ils existeront.

Le lien d'un billet envoyé par message porte aussi son heure limite (`…/releve-web/#H3M8RT.9yno`,
EX-a, 21 décembre 2026). Le format est le même que dans l'app (`src/accueil/nip.ts`) ; les deux
dépôts ont les mêmes exemples dans leurs tests. Vérifier la lecture du lien :

```
node --test tests/lien.test.mjs
```

Le dossier `tests/` n'est jamais chargé par les pages.

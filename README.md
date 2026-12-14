# YoY Workshop

Les techniques des masterclass de production musicale (sound design, mix, compo, workflow Ableton),
présentées comme un arbre de compétences.

**Pour ajouter ou modifier du contenu : lire [GUIDE.md](GUIDE.md).**

## Technique (pour qui code)

- Site statique, sans serveur. `npm run build` lit `noeuds/*.md`, `shop/*.md`, `toolbox/*.md`, `pages/*.md`, `butin/*.yml`, `reglages.yml`, `apparence.css`, `fichiers/`
  et fabrique `dist/` (HTML + JS sans framework).
- `npm start` : aperçu sur http://localhost:8080 avec refabrication automatique.
- `npm test` : tests de la lecture du contenu (`outils/contenu.mjs`).
- Mise en ligne : GitHub Pages, par `.github/workflows/mise-en-ligne.yml` à chaque push sur `main`.
- Carte « constellation » (disposition par forces, glisser/zoomer) : `site/constellation.js`.
- Règles du jeu (XP, niveaux, tickets, tirage) : `site/jeu.js`, fonctions pures testées dans `tests/jeu.test.mjs`. Page : `site/roulette.js`.
- Progression : uniquement dans `site/progression.js` (localStorage). Pour passer à des comptes,
  fournir un stockage `{ lire(), ecrire(etat) }` (promesses acceptées) à `Progression.utiliserStockage()`.
- Espace admin : Sveltia CMS (copié depuis `node_modules/@sveltia/cms` dans `dist/admin/`), configuration écrite par
  `outils/admin.mjs`. Connexion par jeton d'accès GitHub personnel : aucun secret dans le dépôt.

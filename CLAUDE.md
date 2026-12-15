# YoY Workshop : consignes pour l'assistant

- Réponds en français, simplement : la personne n'est pas développeuse.
- Les modifications se poussent directement sur `main` (accord donné). Après un push, vérifie la mise en ligne
  (onglet Actions). Si « deploy-pages » échoue avec « Fetching artifact metadata failed », relance une nouvelle exécution
  (workflow_dispatch), pas un « re-run ».
- Avant de pousser : `npm test` puis `npm run build`.
- Aucun secret, mot de passe ou adresse e-mail réelle dans le dépôt.

## « Ajoute une technique en vrac »

Quand on te dit « ajoute une technique en vrac » (ou « technique en vrac »), **ne crée pas de fiche** dans `noeuds/` :
ajoute seulement une ligne au tableau de [TECHNIQUES-EN-VRAC.md](TECHNIQUES-EN-VRAC.md)
(idée reformulée clairement, famille pressentie parmi `ordre_des_branches` de `reglages.yml`, notes, date),
puis pousse. Ce sont des idées de capsules pour plus tard. On ne les passe sur le site que sur demande explicite.

# Guide : faire vivre YoY Workshop

Tout se fait **dans ton navigateur, sur GitHub**. Pas besoin d'installer quoi que ce soit.
À chaque fois que tu enregistres une modification sur GitHub, le site en ligne se met à jour tout seul
en **une à deux minutes**.

---

## Le plan du projet (ce que tu touches)

| Dossier ou fichier | À quoi il sert |
|---|---|
| `noeuds/` | **Un fichier par technique.** C'est là que tu passes 95 % de ton temps. |
| `noeuds/_modele.md` | Le modèle à copier pour créer un nœud (il n'apparaît pas sur le site). |
| `toolbox/` | **Un fichier par outil** pour l'onglet Toolbox. |
| `toolbox/_modele.md` | Le modèle à copier pour ajouter un outil. |
| `shop/` | **Un fichier par pack** de samples pour l'onglet Shop. |
| `shop/_modele.md` | Le modèle à copier pour ajouter un pack. |
| `butin/` | **Les lots de la roulette** : un fichier texte par rareté. |
| `fichiers/` | Les fichiers à télécharger (presets, racks, samples, PDF) et les pochettes des packs. |
| `reglages.txt` | Nom du site, phrase d'accueil, lien « Il me manque un truc », ordre des branches. |
| `apparence.css` | Toutes les couleurs et les polices. |
| `GUIDE.md` | Ce guide. |

Le reste (`site/`, `outils/`, `tests/`, `.github/`) c'est le moteur : tu n'as pas besoin d'y toucher.

---

## 1. Modifier un fichier sur GitHub (le geste de base)

1. Va sur la page de ton projet sur GitHub.
2. Clique sur le dossier, puis sur le fichier à modifier.
3. Clique sur l'icône **crayon** ✏️ en haut à droite du fichier (« Edit this file »).
4. Fais ta modification.
5. Clique sur le bouton vert **Commit changes...** en haut à droite, puis encore **Commit changes** dans la fenêtre.
   (Tu peux écrire une petite phrase pour te souvenir de ce que tu as changé, ce n'est pas obligatoire.)

C'est tout : 1 à 2 minutes plus tard, c'est en ligne. Recharge le site pour voir.

---

## 2. Ajouter un nœud

1. Ouvre le dossier `noeuds/`, puis le fichier `_modele.md`.
2. Clique sur l'icône **Copy raw file** (deux petits carrés, en haut à droite du fichier) : tout le texte est copié.
3. Reviens dans le dossier `noeuds/`, clique sur **Add file** ▸ **Create new file**.
4. En haut, dans la case du nom, tape le nom du fichier, par exemple : `sidechain-ghost-kick.md`
   - en minuscules, **sans espace ni accent**, des tirets à la place des espaces ;
   - il doit finir par `.md` ;
   - ce nom sert d'identifiant : évite de le changer ensuite (les liens des autres nœuds pointent dessus).
5. Colle le texte du modèle (Ctrl + V, ou Cmd + V sur Mac) et remplis-le :

```
---
titre: Sidechain : le ghost kick
branche: Kick et basse
prerequis:
  - patterns-kick-et-basse
video:
telechargements:
---

## Tip

Le tip, en quelques lignes.

## Exercice

L'exercice.

## Texte libre

Ce que tu veux.
```

6. **Commit changes**. Le nœud apparaît dans la constellation, dans le nuage de sa branche.

Les règles d'écriture :

- **titre** : le nom affiché. Les deux-points, accents et apostrophes sont autorisés.
- **branche** : recopie exactement le nom d'une branche (liste dans `reglages.txt`).
  Si tu tapes un nom nouveau, ça crée une nouvelle branche, affichée en dernier.
- **Les sections** `## Tip`, `## Exercice`, `## Texte libre` : laisse-les même vides.
  Une section vide n'est pas affichée. Un nœud entièrement vide est marqué **« bientôt »** sur le site.
- Les lignes entre `<!--` et `-->` ne s'affichent jamais (tu peux t'en servir pour tes notes).
- Mise en forme possible dans le texte : `**gras**`, `*italique*`, listes avec `- `,
  lien avec `[texte du lien](https://...)`.

**Supprimer un nœud** : ouvre le fichier, clique sur les **trois points** `...` en haut à droite ▸ **Delete file** ▸ **Commit changes**.
Pense à l'enlever des prérequis des autres nœuds (sinon il est juste ignoré, rien ne casse).

---

## 3. Relier deux nœuds : flèches et « voir aussi »

Sur la page d'accueil, la vue **Constellation** montre les techniques en nuages : un nuage par branche (thème).
Rien n'impose d'ordre. On relie deux techniques seulement quand c'est utile, de deux façons.

**La flèche : « conseillé de voir avant »**. À n'utiliser que si c'est vraiment nécessaire.
Elle se règle dans le fichier de la technique qui vient **après**, dans `prerequis` :

```
prerequis:
  - resampling
```

**Les pointillés : « voir aussi »**. Deux techniques proches, sans ordre, même dans deux thèmes différents.
Elle se règle dans `liens`, dans **un seul** des deux fichiers (le lien marche dans les deux sens) :

```
liens:
  - eq-random-natif
  - proba-generator-melodies-random
```

- Un élément par ligne, avec deux espaces, un tiret et un espace devant.
- On écrit le **nom du fichier sans `.md`** (le plus sûr) ou le **titre exact** du nœud.
- Rien à relier : laisse juste `prerequis:` ou `liens:` avec rien derrière.
- J'ai mis trois liens « voir aussi » d'exemple (Randomiser un patch Vital ↔ EQ random natif ↔ Proba Generator,
  et Resampling ↔ Monter son sample pack) : garde-les ou enlève-les.

La fiche d'une technique affiche tout seul « Avant », « Ensuite » et « Voir aussi ».
La position des étoiles sur la carte se calcule toute seule : pas besoin de la régler.

**Naviguer dans la carte** : glisser pour se déplacer, molette (ou pincement à deux doigts) pour zoomer,
boutons + − ⤢ (tout voir) ⛶ (plein écran) en haut à droite, et « Aller à » sous la carte pour sauter à un thème.

---

## 4. Ajouter une vidéo YouTube

1. Sur YouTube, sous ta vidéo, clique sur **Partager** ▸ **Copier**.
2. Dans le fichier du nœud, colle le lien après `video:` :

```
video: https://youtu.be/AbCdEfGhIjK
```

3. **Commit changes**.

- Ta vidéo peut être **« non répertoriée »** sur YouTube : elle s'affiche quand même sur le site,
  mais n'apparaît pas dans les recherches YouTube.
- Pour démarrer à un moment précis, coche « Commencer à » dans la fenêtre Partager de YouTube : le lien garde ce moment.
- Pas encore de vidéo : laisse `video:` vide, la fiche affiche « Vidéo bientôt ».

---

## 5. Ajouter un fichier à télécharger

**Cas 1 : un petit fichier (preset, rack, PDF… moins de 25 Mo)**

1. Ouvre le dossier `fichiers/`, clique sur **Add file** ▸ **Upload files**.
2. Glisse ton fichier dans la page (renomme-le avant, sans espaces ni accents : `rack-id-gems.adg`).
3. **Commit changes**.
4. Dans le fichier du nœud, sous `telechargements:` ajoute une ligne :

```
telechargements:
  - Rack ID gems | rack-id-gems.adg
```

Avant la barre `|` : le nom affiché sur le bouton. Après : le nom du fichier.

**Cas 2 : un fichier ou un dossier de ton Dropbox (samples, packs, gros fichiers)**

Le fichier reste sur ton Dropbox. Le site affiche juste un bouton **⬇ Télécharger** :
la personne clique, et le téléchargement démarre tout de suite, sans passer par la page Dropbox.

1. Sur dropbox.com (ou dans l'appli Dropbox), survole le fichier ou le dossier ▸ **Partager**.
2. Vérifie que l'accès est réglé sur **« Toute personne disposant du lien »** (et pas « Personnes invitées seulement »).
3. Clique sur **Copier le lien**.
4. Dans le fichier du nœud, colle ce lien après la barre `|` :

```
telechargements:
  - Kick ID gem | https://www.dropbox.com/scl/fi/xxxx/kick-id-gem.wav?rlkey=yyyy&dl=0
  - Pack de samples ID gems | https://www.dropbox.com/scl/fo/xxxx/yyyy?rlkey=zzzz&dl=0
  - Preset Vital | basse-trance.vital
```

Colle le lien tel quel : le site le transforme tout seul en téléchargement direct.

- **Un dossier** Dropbox se télécharge en un seul fichier `.zip` (le bouton l'indique).
- **Mettre à jour un pack** : remplace ou ajoute des fichiers dans ce dossier Dropbox. Le lien ne change pas,
  donc rien à modifier sur le site.
- Ça marche aussi avec un lien de **fichier Google Drive** (partagé en « Tous les utilisateurs disposant du lien »).
- Un lien d'un autre site (WeTransfer, etc.) s'ouvre simplement dans un nouvel onglet, marqué ↗.
- Limite Dropbox : avec un compte gratuit, les liens partagés peuvent télécharger environ 20 Go par jour au total
  (200 Go avec un compte payant). Largement assez pour une dizaine de participants ; à surveiller si le site grandit.

---

## 6. Le Shop : donner tes packs de samples

L'onglet **Shop** apparaît dans le menu dès qu'il y a au moins un pack.

1. Ouvre le dossier `shop/`, puis `_modele.md`, et copie son texte (icône **Copy raw file**).
2. Dans `shop/`, **Add file** ▸ **Create new file**, nom par exemple `id-gems-vol-1.md`, colle et remplis :

```
---
titre: ID Gems Vol. 1
prix: prix libre
image: id-gems-vol-1.jpg
telechargement: https://www.dropbox.com/scl/fo/xxxx/yyyy?rlkey=zzzz&dl=0
gumroad: https://tonnom.gumroad.com/l/idgems
contenu: 80 samples WAV, 24 bits, 320 Mo
noeuds:
  - id-gems-2-min-de-matiere
---

Des happy accidents tirés de mes sessions Vital, prêts à poser.
```

3. **Commit changes**.

- **prix** : `gratuit`, `prix libre` ou un prix (`9 €`). C'est seulement l'étiquette affichée sur la carte.
- **telechargement** : le lien de partage Dropbox du pack (fichier .zip ou dossier), collé tel quel.
  Il donne un bouton **⬇ Télécharger gratuitement** qui lance le téléchargement direct.
- **gumroad** : facultatif. À côté du téléchargement, il donne un bouton **♥ Soutenir sur Gumroad**
  pour ceux qui veulent te payer quand même. Sans lien Dropbox, le bouton devient « Récupérer sur Gumroad ».
- **image** : la pochette, de préférence carrée. Envoie-la dans `fichiers/` (voir la partie 5) et écris son nom.
  Vide = un petit ♫ à la place.
- **noeuds** : les techniques qui vont avec. Le pack est alors aussi proposé en bas de leur fiche.
- **ordre** : facultatif, un nombre pour choisir l'ordre d'affichage (1 en premier).

Retirer un pack : supprime son fichier (trois points `...` ▸ **Delete file**).

---

## 7. La Toolbox : les outils pour avancer

Même principe que le Shop, en plus simple : une liste d'outils gratuits rangés par catégorie.
L'onglet **Toolbox** apparaît dès qu'il y a au moins un outil.

1. Ouvre le dossier `toolbox/`, puis `_modele.md`, et copie son texte.
2. Dans `toolbox/`, **Add file** ▸ **Create new file**, nom par exemple `rack-eq-random.md`, colle et remplis :

```
---
titre: Rack EQ random
categorie: Racks
telechargement: https://www.dropbox.com/scl/fi/xxxx/eq-random.adg?rlkey=yyyy&dl=0
contenu: Rack Ableton 12, 40 Ko
noeuds:
  - eq-random-natif
---

Glisse-le sur une piste, puis clique sur le dé du rack.
```

- **categorie** : le nom de la rubrique (Racks, Presets Vital, Templates…). Écris-la toujours pareil.
- **noeuds** : facultatif, l'outil apparaît alors aussi sur la fiche de ces techniques.
- Le nom de l'onglet et sa phrase d'accueil se changent dans `reglages.txt` (`toolbox_titre`, `toolbox_intro`).

---

## 8. La roulette : tickets, niveaux et lots à gagner

Les élèves gagnent de l'XP et des **tickets** en avançant :

| Action | Gain |
|---|---|
| « Je l'ai fait » sur une fiche | +1 ticket, +100 XP |
| « J'ai fait l'exercice » (case sous l'exercice) | +1 ticket, +50 XP |
| Passer un niveau | +1 ticket |
| Chaque semaine où l'élève apprend | +1 ticket |
| Réviser un nœud fait (bouton « Réviser » sur l'accueil) | +10 XP, 5 fois par jour maximum |

Les niveaux n'ont pas de fin. Un ticket = un tirage à la roulette, qui donne un lot au hasard. L'élève le retrouve
ensuite dans **Ma collection**, téléchargeable à volonté. On ne retombe jamais sur un lot déjà gagné tant qu'il en
reste de nouveaux : chaque lot que tu ajoutes redonne de l'intérêt à la roulette.

**Ajouter des lots**

Dans le dossier `butin/`, il y a un fichier par rareté : `commun.txt`, `rare.txt`, `epique.txt`, `legendaire.txt`.
Ouvre-le, clique sur le crayon ✏️ et ajoute **une ligne par lot** :

```
ID gem #12 : drone qui craque | https://www.dropbox.com/scl/fi/xxxx/id-gem-12.wav?rlkey=yyyy&dl=0
Preset Vital : rolling bass | https://www.dropbox.com/scl/fi/xxxx/rolling-bass.vital?rlkey=yyyy&dl=0
```

Avant la barre `|` : le nom que l'élève découvre en gagnant. Après : le lien de partage Dropbox, collé tel quel
(fichier ou dossier, comme pour les téléchargements). Tu peux coller des dizaines de lignes d'un coup.

- **⚠ Les lots actuels sont des exemples avec de faux liens** (ils commencent par « (exemple) ») : supprime ces lignes
  et mets les tiens.
- **Ne change pas le lien d'un lot** une fois en ligne : c'est lui qui sert à reconnaître le lot dans les collections.
  Le nom, lui, peut changer sans souci.
- **Retirer un lot** : supprime sa ligne. Il disparaît aussi des collections.
- L'onglet **🎟 Roulette** et la jauge de niveau en haut n'apparaissent que s'il y a au moins un lot.

**Régler les chances, les noms et les titres de niveau** : dans `reglages.txt`, partie « La roulette ».
Par exemple `rare: Rare | 28` veut dire : nom affiché « Rare », 28 % de chances. Le « filet de sécurité » garantit
au moins un lot Rare ou mieux tous les 10 tirages. Les titres de niveau (« Bidouilleur », « Sound designer »…) se
changent dans la même partie, un par ligne.

**À savoir** : tout est enregistré dans le navigateur de l'élève (comme les cases « je l'ai fait »), et un petit malin
qui fouille le code de la page peut trouver les liens. Ne mets donc dans la roulette que ce que tu acceptes de donner.

---

## 9. Changer le nom du site, le lien « Il me manque un truc », l'ordre des branches

Tout est dans `reglages.txt`, avec des explications à l'intérieur.

- `nom_du_site:` le nom en haut de la page et dans l'onglet.
- `formulaire_lien:` colle le lien de ton Google Form (il passe en priorité).
- `formulaire_email:` sinon, ton adresse : le lien ouvrira la messagerie de la personne.
  **⚠ Pour l'instant c'est une adresse bidon (`ton-adresse@exemple.fr`) : à remplacer.**
- `shop_titre:` et `shop_intro:` le nom de l'onglet Shop et sa phrase d'accueil.
- `ordre_des_branches:` la première est mise en avant comme « point de départ ».

Créer un Google Form : [forms.google.com](https://forms.google.com) ▸ **Vierge** ▸ une question
« Qu'est-ce qui te manque ? » (paragraphe) ▸ bouton **Envoyer** ▸ onglet du lien 🔗 ▸ **Copier**.

---

## 10. Changer les couleurs et les polices

Ouvre `apparence.css`. Chaque ligne est commentée : `--fond` pour le fond, `--accent` pour la couleur
des boutons, `--branche-1` à `--branche-8` pour les couleurs des branches, etc.
Change le code couleur (par exemple `#f2b84b`), **Commit changes**, et c'est en ligne.

---

## 11. Vérifier que la mise en ligne s'est bien passée

Onglet **Actions** de ton projet sur GitHub :

- rond jaune 🟡 = en cours ;
- coche verte ✅ = c'est en ligne ;
- croix rouge ❌ = le site n'a pas été mis à jour (l'ancienne version reste en ligne, rien n'est cassé).
  Clique dessus pour lire le message, ou envoie-le moi.

Quand quelque chose est mal écrit dans un nœud (un prérequis qui n'existe pas, un lien vidéo non reconnu,
un fichier introuvable), le site se publie quand même, et le message est listé dans **Actions** ▸ la dernière
mise en ligne ▸ **publier** ▸ étape **Run npm run build**, avec un ⚠.

---

## 12. Bon à savoir

- **La progression** (cases « je l'ai fait », « reprendre où j'en étais ») est enregistrée dans le navigateur de
  chaque participant. Elle ne te remonte pas, et elle ne suit pas d'un téléphone à un ordinateur.
  Le code est prêt pour ajouter des comptes plus tard (tout est dans `site/progression.js`).
- **Renommer un fichier de nœud** fait perdre la case « fait » de ce nœud aux participants. Changer le titre, non.
- Sur téléphone, le site s'ouvre en vue **Liste** ; le bouton **Constellation / Liste** permet de changer.

---

## Pour plus tard : voir le site sur ton ordi avant de publier (facultatif)

1. Installe **Node.js** depuis [nodejs.org](https://nodejs.org) (bouton « LTS », installer en cliquant sur Suivant).
2. Récupère le projet : sur GitHub, bouton vert **Code** ▸ **Download ZIP**, puis décompresse-le.
3. Ouvre un terminal dans ce dossier
   (Windows : clic droit dans le dossier ▸ **Ouvrir dans le Terminal** ; Mac : clic droit ▸ **Services** ▸ **Nouveau terminal au dossier**).
4. Tape, une seule fois : `npm install`
5. Puis : `npm start` et ouvre **http://localhost:8080** dans ton navigateur.
   Chaque modification enregistrée est visible en rechargeant la page. Pour arrêter : **Ctrl + C**.

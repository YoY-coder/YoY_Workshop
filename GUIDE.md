# Guide : faire vivre YoY Workshop

Deux façons de modifier le site, sans rien installer :

- **L'espace admin** (le plus simple) : des formulaires en français, à l'adresse
  **https://yoy-coder.github.io/YoY_Workshop/admin/**. C'est ce qu'on utilise dans tout ce guide.
- **Les fichiers sur GitHub**, à la main (voir la fin de chaque partie et la partie 13).

Dans les deux cas, chaque modification enregistrée met le site en ligne à jour tout seul en **une à deux minutes**.

---

## 1. L'espace admin

### Se connecter (une seule fois par appareil)

L'admin a besoin d'une **clé** que GitHub te donne : c'est elle qui prouve que c'est toi.
Personne d'autre ne peut rien modifier, même en connaissant l'adresse de l'admin.

1. Va sur **https://github.com/settings/personal-access-tokens/new** (connecté à ton compte GitHub).
2. **Token name** : écris `Admin YoY Workshop`.
3. **Expiration** : choisis une durée (par exemple 1 an). À la fin, il suffira d'en refaire une.
4. **Repository access** : coche **Only select repositories**, puis choisis **YoY_Workshop**.
5. **Permissions** ▸ **Repository permissions** ▸ ligne **Contents** : choisis **Read and write**.
   (Ne touche à rien d'autre.)
6. Tout en bas : **Generate token**, puis confirme. Une clé qui commence par `github_pat_` s'affiche :
   clique sur l'icône pour la **copier**. GitHub ne la remontrera plus jamais.
7. Ouvre **https://yoy-coder.github.io/YoY_Workshop/admin/**, clique sur
   **Se connecter avec un jeton d'accès** (« Sign In Using Access Token »), colle la clé, valide.

Ton navigateur s'en souvient : les fois suivantes, tu arrives directement dans l'admin.

- **Ne donne jamais cette clé** et ne la colle nulle part ailleurs (ni dans un fichier, ni dans un message).
- **Sur ton téléphone** : dans l'admin sur l'ordi, ouvre le menu de ton compte (en haut à droite) ▸
  **Se connecter sur mobile** : un QR code s'affiche, scanne-le avec le téléphone.
- **Clé perdue ou volée** : sur https://github.com/settings/personal-access-tokens, clique sur la clé ▸ **Delete**,
  puis refais-en une.

### Ce qu'il y a dans l'admin

| Onglet de l'admin | Ce que tu y fais |
|---|---|
| **Techniques** | Créer, modifier, supprimer les fiches. Les flèches et pointillés de la constellation se règlent ici. |
| **Pages (onglets)** | Tes pages libres : chaque page devient un onglet du menu (« À propos », « Planning »…). |
| **Toolbox** | Les outils gratuits. |
| **Shop** | Les packs de samples. |
| **Roulette** | Les lots à gagner, par rareté. |
| **Réglages** | Nom du site, phrases d'accueil, chances de la roulette, titres de niveau, ordre des thèmes. |
| **Médias** (icône image) | Les fichiers envoyés dans `fichiers/` (images, presets…). |

Le geste de base : ouvre un onglet, clique sur un élément (ou **Nouveau**), remplis, puis **Enregistrer**.
Le site en ligne est à jour 1 à 2 minutes plus tard : recharge-le pour voir.

L'admin ne fait pas de mise en page libre (glisser des blocs, comme Wix) : la mise en forme se fait dans le texte
(`**gras**`, `*italique*`, `## Sous-titre`, listes…), et l'apparence générale dans `apparence.css` (partie 11).

---

## 2. Ajouter ou modifier une technique

Admin ▸ **Techniques** ▸ **Nouveau** (ou clique sur une technique existante).

- **Titre** : le nom affiché. Les deux-points, accents et apostrophes sont autorisés.
- **Thème (nuage)** : choisis dans la liste. Pour un **nouveau thème**, ajoute-le d'abord dans
  **Réglages** ▸ **Ordre des thèmes**, enregistre, attends 1 à 2 minutes et recharge l'admin.
- **À voir avant** et **Voir aussi** : voir la partie 3.
- **Vidéo**, **Téléchargements** : parties 4 et 5.
- **Tip**, **Exercice**, **Texte libre** : laisse vide ce qui n'existe pas encore. Une partie vide n'est pas affichée.
  Une technique entièrement vide est marquée **« bientôt »** sur le site.
- Les lignes entre `<!--` et `-->` ne s'affichent jamais (pour tes notes).

Le nom du fichier se fabrique tout seul à partir du titre, à la création. Il sert d'identifiant :
changer le titre ensuite ne pose aucun problème, le fichier garde son nom.

**Supprimer une technique** : ouvre-la ▸ menu **⋮** ou bouton **Supprimer**. Rien ne casse : les liens vers elle
sont simplement ignorés.

<details>
<summary>À la main sur GitHub</summary>

Copie `modeles/technique.md` dans `noeuds/` sous un nom sans espace ni accent (`sidechain-ghost-kick.md`).
L'en-tête entre les deux lignes `---` contient `titre:`, `branche:`, `prerequis:`, `liens:`, `video:`,
`telechargements:`, `tip:` et `exercice:`. Le tip et l'exercice peuvent aussi s'écrire en dessous,
dans des parties `## Tip` et `## Exercice`. Le texte libre va sous l'en-tête.
</details>

---

## 3. Relier deux techniques : flèches et « voir aussi »

Sur la page d'accueil, la vue **Constellation** montre les techniques en nuages : un nuage par branche (thème).
Rien n'impose d'ordre. On relie deux techniques seulement quand c'est utile, de deux façons.

**La flèche : « conseillé de voir avant »**. À n'utiliser que si c'est vraiment nécessaire.
Elle se règle dans la technique qui vient **après**, champ **À voir avant** : tape le début d'un titre et choisis.

**Les pointillés : « voir aussi »**. Deux techniques proches, sans ordre, même dans deux thèmes différents.
Champ **Voir aussi**, dans **une seule** des deux techniques (le lien marche dans les deux sens).

- J'ai mis des liens « voir aussi » d'exemple (Randomiser un patch Vital ↔ EQ random natif ↔ Proba Generator) :
  garde-les ou enlève-les.

La fiche d'une technique affiche tout seul « Avant », « Ensuite » et « Voir aussi ».

**Les sous-catégories** (ex. « Les modes de warp » et ses 5 modes). Sur la carte, une technique « mère » porte un petit **+5** :
un clic dessus zoome et fait apparaître ses techniques « filles » en arc autour d'elle (un second clic ouvre sa fiche).
Pour ranger une technique dedans : champ **Dans la sous-catégorie** ▸ choisis la mère, et éventuellement **Ordre dans la sous-catégorie** (1, 2, 3…).
Un seul niveau : une fille ne peut pas avoir elle-même des filles.
La position des étoiles sur la carte se calcule toute seule : pas besoin de la régler.

**Naviguer dans la carte** : glisser pour se déplacer, molette (ou pincement à deux doigts) pour zoomer,
boutons + − ⤢ (tout voir) ⛶ (plein écran) en haut à droite, et « Aller à » sous la carte pour sauter à un thème.

---

## 4. Ajouter une vidéo YouTube

1. Sur YouTube, sous ta vidéo, clique sur **Partager** ▸ **Copier**.
2. Dans l'admin, colle le lien dans le champ **Vidéo YouTube** de la technique, puis **Enregistrer**.

- Ta vidéo peut être **« non répertoriée »** sur YouTube : elle s'affiche quand même sur le site,
  mais n'apparaît pas dans les recherches YouTube.
- Pour démarrer à un moment précis, coche « Commencer à » dans la fenêtre Partager de YouTube : le lien garde ce moment.
- Pas encore de vidéo : laisse le champ vide, la fiche affiche « Vidéo bientôt ».
- Dans un **texte** (texte libre, page libre), un lien YouTube **seul sur sa ligne** devient une vidéo.

---

## 5. Ajouter un fichier à télécharger

Dans la technique, champ **Téléchargements** ▸ **Ajouter** : un **Nom affiché** (le texte du bouton) et un **Lien**.

**Cas 1 : un fichier de ton Dropbox (samples, packs, gros fichiers) : le plus courant**

Le fichier reste sur ton Dropbox. Le site affiche juste un bouton **⬇ Télécharger** :
la personne clique, et le téléchargement démarre tout de suite, sans passer par la page Dropbox.

1. Sur dropbox.com (ou dans l'appli Dropbox), survole le fichier ou le dossier ▸ **Partager**.
2. Vérifie que l'accès est réglé sur **« Toute personne disposant du lien »** (et pas « Personnes invitées seulement »).
3. Clique sur **Copier le lien**, et colle-le dans **Lien**.

Colle le lien tel quel : le site le transforme tout seul en téléchargement direct.

- **Un dossier** Dropbox se télécharge en un seul fichier `.zip` (le bouton l'indique).
- **Mettre à jour un pack** : remplace ou ajoute des fichiers dans ce dossier Dropbox. Le lien ne change pas,
  donc rien à modifier sur le site.
- Ça marche aussi avec un lien de **fichier Google Drive** (partagé en « Tous les utilisateurs disposant du lien »).
- Un lien d'un autre site (WeTransfer, etc.) s'ouvre simplement dans un nouvel onglet, marqué ↗.
- Limite Dropbox : avec un compte gratuit, les liens partagés peuvent télécharger environ 20 Go par jour au total
  (200 Go avec un compte payant). Largement assez pour une dizaine de participants ; à surveiller si le site grandit.

**Cas 2 : un petit fichier posé sur le site (preset, rack, PDF… moins de 25 Mo)**

Admin ▸ **Médias** (icône image) ▸ **Envoyer**, choisis le fichier (renomme-le avant, sans espaces ni accents :
`rack-id-gems.adg`). Puis, dans **Lien**, écris juste son nom : `rack-id-gems.adg`.


---

## 6. Le Shop : donner tes packs de samples

L'onglet **Shop** apparaît dans le menu dès qu'il y a au moins un pack.

Admin ▸ **Shop** ▸ **Nouveau**, remplis, **Enregistrer**.

- **prix** : `gratuit`, `prix libre` ou un prix (`9 €`). C'est seulement l'étiquette affichée sur la carte.
- **telechargement** : le lien de partage Dropbox du pack (fichier .zip ou dossier), collé tel quel.
  Il donne un bouton **⬇ Télécharger gratuitement** qui lance le téléchargement direct.
- **gumroad** : facultatif. À côté du téléchargement, il donne un bouton **♥ Soutenir sur Gumroad**
  pour ceux qui veulent te payer quand même. Sans lien Dropbox, le bouton devient « Récupérer sur Gumroad ».
- **image** : la pochette, de préférence carrée (bouton pour l'envoyer directement). Vide = un petit ♫ à la place.
- **Techniques liées** : celles qui vont avec. Le pack est alors aussi proposé en bas de leur fiche.
- **ordre** : facultatif, un nombre pour choisir l'ordre d'affichage (1 en premier).

Retirer un pack : ouvre-le ▸ **Supprimer**.

---

## 7. La Toolbox : les outils pour avancer

Même principe que le Shop, en plus simple : une liste d'outils gratuits rangés par catégorie.
L'onglet **Toolbox** apparaît dès qu'il y a au moins un outil.

Admin ▸ **Toolbox** ▸ **Nouveau**, remplis, **Enregistrer**.

- **categorie** : le nom de la rubrique (Racks, Presets Vital, Templates…). Écris-la toujours pareil.
- **Techniques liées** : facultatif, l'outil apparaît alors aussi sur la fiche de ces techniques.
- Le nom de l'onglet et sa phrase d'accueil se changent dans **Réglages**.

**Partager la Toolbox seule** : donne l'adresse **https://yoy-coder.github.io/YoY_Workshop/toolbox/**.
La personne voit uniquement la Toolbox : pas de menu, pas de lien vers les techniques, la roulette ou le reste.
⚠ Ce n'est pas un accès protégé : quelqu'un de curieux qui efface `toolbox/` dans l'adresse tombe sur le site complet.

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

Admin ▸ **Roulette** ▸ choisis la rareté (Commun, Rare, Épique, Légendaire) ▸ **Ajouter** un lot :

- **Nom** : ce que l'élève découvre en gagnant (« ID gem #12 : drone qui craque ») ;
- **Lien** : le lien de partage Dropbox, collé tel quel (fichier ou dossier, comme pour les téléchargements).

- **Deux réglages par lot** :
  - la **rareté** (Commun, Rare, Épique, Légendaire) : c'est le fichier où tu le ranges, elle décide des chances ;
    en ce moment : Commun = un preset ou un sample seul, Rare = les IDGems, Épique = les banques et packs,
    Légendaire = la méga banque (le jackpot, avec un « ★ Jackpot ! ★ ») ;
  - la **famille** (facultative) : sa couleur et son symbole quand on le gagne. IDGem mélodique (vert),
    IDGem voix (bleu clair), IDGem drums (jaune), IDGem basse (bleu foncé), IDGem FX (rose),
    Preset Vital (dégradé bleu-violet). Dans l'admin : le menu « Famille » de chaque lot.
- Pour un fichier son (.wav, .mp3…), un bouton **▶ Écouter** permet d'en écouter un aperçu, directement depuis
  Dropbox, sans le télécharger.
- Les chances sont des **poids** : seules les raretés qui ont des lots comptent, et le site les ramène sur 100.
  permet d'en écouter un aperçu, directement depuis Dropbox, sans le télécharger.
- Les familles sans lot n'apparaissent pas dans la roulette : leurs chances sont réparties entre les autres.
- **Ne change pas le lien d'un lot** une fois en ligne : c'est lui qui sert à reconnaître le lot dans les collections.
  Le nom, lui, peut changer sans souci.
- **Retirer un lot** : supprime-le de la liste. Il disparaît aussi des collections.
- L'onglet **🎟 Roulette** et la jauge de niveau en haut n'apparaissent que s'il y a au moins un lot.

**Régler les chances, les noms et les titres de niveau** : admin ▸ **Réglages**. Chaque rareté a un nom affiché
et une chance en % (Rare : 38 %). Le « filet de sécurité » garantit au moins un lot Rare ou mieux tous les 10 tirages.
Les titres de niveau (« Bidouilleur », « Sound designer »…) se changent au même endroit.

**À savoir** : tout est enregistré dans le navigateur de l'élève (comme les cases « je l'ai fait »), et un petit malin
qui fouille le code de la page peut trouver les liens. Ne mets donc dans la roulette que ce que tu acceptes de donner.

---

## 9. Ajouter un onglet : les pages libres

Admin ▸ **Pages (onglets)** ▸ **Nouveau** : un **titre** (le nom de l'onglet), un **ordre** (les pages se rangent
au bout du menu : 1 = la première) et le **texte**. Enregistre : l'onglet apparaît dans le menu du site.

Pour une présentation, un planning des masterclass, une FAQ, des liens utiles… Le texte accepte la même mise en forme
que les fiches, des images (bouton image de l'éditeur) et des vidéos YouTube (lien seul sur sa ligne).
Supprimer la page enlève l'onglet.

---

## 10. Changer le nom du site, l'ordre des thèmes

Admin ▸ **Réglages** (sur GitHub : le fichier `reglages.yml`).

- **Nom du site** : en haut de la page et dans l'onglet du navigateur.
- Noms et phrases d'accueil du Shop, de la Toolbox et de la Roulette.
- **Ordre des thèmes** : le premier est mis en avant comme « point de départ ».

### La barre de recherche et les tags

La barre en haut du site cherche dans les titres, les **tags**, les thèmes et les textes des fiches,
et dans les outils de la Toolbox. Pas besoin des accents : « synthese » trouve « Synthèse ».

Les tags se règlent fiche par fiche : admin ▸ **Techniques** ▸ la fiche ▸ **Tags** ▸ **Ajouter**,
un mot par ligne, en minuscules (`vital`, `kick`, `ableton`…). Ils s'affichent sous le titre de la fiche :
un clic sur un tag montre toutes les fiches qui l'ont. Écris un même tag toujours pareil
(`aléatoire` partout, pas `random` ici et `aléatoire` là).

---

## 11. Changer les couleurs et les polices

Sur GitHub, ouvre `apparence.css` et clique sur le crayon ✏️. Chaque ligne est commentée : `--fond` pour le fond, `--accent` pour la couleur
des boutons, `--branche-1` à `--branche-8` pour les couleurs des branches, etc.
Change le code couleur (par exemple `#f2b84b`), **Commit changes**, et c'est en ligne.

---

## 12. Vérifier que la mise en ligne s'est bien passée

Onglet **Actions** de ton projet sur GitHub :

- rond jaune 🟡 = en cours ;
- coche verte ✅ = c'est en ligne ;
- croix rouge ❌ = le site n'a pas été mis à jour (l'ancienne version reste en ligne, rien n'est cassé).
  Clique dessus pour lire le message, ou envoie-le moi.

Quand quelque chose est mal écrit dans une technique (un prérequis qui n'existe pas, un lien vidéo non reconnu,
un fichier introuvable), le site se publie quand même, et le message est listé dans **Actions** ▸ la dernière
mise en ligne ▸ **publier** ▸ étape **Run npm run build**, avec un ⚠.

---

## 13. Bon à savoir

- **La progression** (cases « je l'ai fait », « reprendre où j'en étais ») est enregistrée dans le navigateur de
  chaque participant. Elle ne te remonte pas, et elle ne suit pas d'un téléphone à un ordinateur.
  Le code est prêt pour ajouter des comptes plus tard (tout est dans `site/progression.js`).
- **Renommer le fichier d'une technique** (sur GitHub) fait perdre la case « fait » de ce nœud aux participants. Changer le titre, non.
- Sur téléphone, le site s'ouvre en vue **Liste** ; le bouton **Constellation / Liste** permet de changer.

---

---

## 14. Modifier les fichiers à la main sur GitHub (sans l'admin)

| Dossier ou fichier | À quoi il sert |
|---|---|
| `noeuds/` | Un fichier par technique. |
| `pages/` | Un fichier par page libre (onglet). |
| `toolbox/`, `shop/` | Un fichier par outil, par pack. |
| `butin/` | Les lots de la roulette, un fichier par rareté (`commun.yml`…). |
| `fichiers/` | Les fichiers posés sur le site (presets, images). |
| `reglages.yml` | Les réglages. |
| `apparence.css` | Les couleurs et les polices. |
| `modeles/` | Des modèles à copier pour créer un fichier à la main. |

Le reste (`site/`, `outils/`, `tests/`, `.github/`) c'est le moteur : pas besoin d'y toucher.

Pour modifier : ouvre le fichier sur GitHub ▸ crayon ✏️ ▸ modifie ▸ bouton vert **Commit changes...** ▸ **Commit changes**.
Pour créer : dans le dossier, **Add file** ▸ **Create new file**, nom sans espace ni accent, finissant par `.md`.

---

## Pour plus tard : voir le site sur ton ordi avant de publier (facultatif)

1. Installe **Node.js** depuis [nodejs.org](https://nodejs.org) (bouton « LTS », installer en cliquant sur Suivant).
2. Récupère le projet : sur GitHub, bouton vert **Code** ▸ **Download ZIP**, puis décompresse-le.
3. Ouvre un terminal dans ce dossier
   (Windows : clic droit dans le dossier ▸ **Ouvrir dans le Terminal** ; Mac : clic droit ▸ **Services** ▸ **Nouveau terminal au dossier**).
4. Tape, une seule fois : `npm install`
5. Puis : `npm start` et ouvre **http://localhost:8080** dans ton navigateur.
   Chaque modification enregistrée est visible en rechargeant la page. Pour arrêter : **Ctrl + C**.

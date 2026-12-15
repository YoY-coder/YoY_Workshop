// L'espace admin (dist/admin/) : Sveltia CMS, un éditeur gratuit qui enregistre directement
// dans le dépôt GitHub. Ce module écrit sa configuration (les formulaires) et copie ses fichiers.
// La connexion se fait avec un jeton GitHub : aucun mot de passe n'est rangé dans le site.

import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { createRequire } from "node:module";
import YAML from "yaml";

const require = createRequire(import.meta.url);

/** Dépôt GitHub : celui de la mise en ligne si on est sur GitHub, sinon celui du projet */
export function depotGithub() {
  return process.env.GITHUB_REPOSITORY || "YoY-coder/YoY_Workshop";
}

export function adresseDuSite(depot) {
  const [proprio, nom] = depot.split("/");
  return `https://${proprio.toLowerCase()}.github.io/${nom}/`;
}

const relation = (label, hint) => ({
  name: label.name, label: label.label, widget: "relation", collection: "noeuds",
  search_fields: ["titre"], value_field: "{{slug}}", display_fields: ["titre"],
  multiple: true, required: false, hint,
});

const lienTelechargement = {
  name: "telechargement", label: "Lien de téléchargement", widget: "string", required: false,
  hint: "Le lien de partage Dropbox (fichier ou dossier), collé tel quel. Ou le nom d'un fichier envoyé dans « Fichiers ».",
};
const techniquesLiees = relation({ name: "noeuds", label: "Techniques liées" }, "Facultatif : l'élément apparaîtra aussi sur la fiche de ces techniques.");

/** La configuration des formulaires */
export function configAdmin({ depot, branches }) {
  const site = adresseDuSite(depot);
  const lot = { name: "lots", label: "Lots", label_singular: "lot", widget: "list", required: false,
    summary: "{{fields.nom}}",
    fields: [
      { name: "nom", label: "Nom du lot (découvert en gagnant)", widget: "string" },
      { name: "famille", label: "Famille (couleur)", widget: "select", required: false, hint: "Facultatif. Donne sa couleur et son symbole au lot quand on le gagne.",
        options: [
          { label: "IDGem mélodique (vert)", value: "melodique" }, { label: "IDGem voix (bleu clair)", value: "voix" },
          { label: "IDGem drums (jaune)", value: "drums" }, { label: "IDGem basse (bleu foncé)", value: "basse" },
          { label: "IDGem FX (rose)", value: "fx" }, { label: "Preset Vital (dégradé bleu-violet)", value: "vital" },
        ] },
      { name: "lien", label: "Lien Dropbox", widget: "string", hint: "Collé tel quel. Ne le change plus une fois en ligne : il sert à reconnaître le lot dans les collections." },
    ] };
  const rarete = (id, label) => ({ name: id, label, widget: "object", fields: [
    { name: "nom", label: "Nom affiché", widget: "string" },
    { name: "chance", label: "Chance (%)", widget: "number", value_type: "float", min: 0 },
  ] });

  return {
    backend: {
      name: "github",
      repo: depot,
      branch: "main",
      commit_messages: {
        create: "Admin : ajout de « {{slug}} » ({{collection}})",
        update: "Admin : modification de « {{slug}} » ({{collection}})",
        delete: "Admin : suppression de « {{slug}} » ({{collection}})",
        uploadMedia: "Admin : envoi du fichier {{path}}",
        deleteMedia: "Admin : suppression du fichier {{path}}",
      },
    },
    site_url: site,
    display_url: site,
    media_folder: "fichiers",
    public_folder: "fichiers",
    slug: { encoding: "ascii", clean_accents: true, sanitize_replacement: "-" },
    collections: [
      {
        name: "noeuds", label: "Techniques", label_singular: "technique", folder: "noeuds",
        create: true, delete: true, extension: "md", format: "frontmatter",
        slug: "{{titre}}", identifier_field: "titre", summary: "{{titre}} · {{branche}}",
        sortable_fields: ["titre", "branche"],
        description: "Une fiche par technique. Les flèches et les pointillés de la constellation se règlent ici.",
        fields: [
          { name: "titre", label: "Titre", widget: "string" },
          { name: "branche", label: "Thème (nuage)", widget: "select", options: branches,
            hint: "Pour créer un nouveau thème : ajoute-le d'abord dans Réglages ▸ Ordre des thèmes, puis attends la mise à jour du site (1 minute)." },
          relation({ name: "prerequis", label: "À voir avant (flèche)" }, "Seulement si c'est vraiment nécessaire."),
          relation({ name: "liens", label: "Voir aussi (pointillés)" }, "Techniques proches, sans ordre. Pas besoin de remettre le lien dans l'autre fiche."),
          { name: "sous_categorie", label: "Dans la sous-catégorie", widget: "relation", collection: "noeuds",
            search_fields: ["titre"], value_field: "{{slug}}", display_fields: ["titre"], multiple: false, required: false,
            hint: "Facultatif. Choisis la technique « mère » (ex. Les modes de warp) : celle-ci tournera autour d'elle sur la carte et s'ouvrira quand on zoome." },
          { name: "ordre", label: "Ordre dans la sous-catégorie", widget: "number", value_type: "int", required: false, hint: "1, 2, 3… Facultatif." },
          { name: "tags", label: "Tags", widget: "list", required: false,
            hint: "Mots-clés pour la barre de recherche : vital, kick, ableton… Un tag par ligne, en minuscules." },
          { name: "video", label: "Vidéo YouTube", widget: "string", required: false, hint: "Le lien copié depuis YouTube (bouton Partager). Vide = « Vidéo bientôt »." },
          { name: "telechargements", label: "Téléchargements", label_singular: "téléchargement", widget: "list", required: false, summary: "{{fields.nom}}",
            fields: [
              { name: "nom", label: "Nom affiché sur le bouton", widget: "string" },
              { name: "lien", label: "Lien", widget: "string", hint: "Lien Dropbox collé tel quel, ou nom d'un fichier envoyé dans « Fichiers »." },
            ] },
          { name: "tip", label: "Tip", widget: "markdown", required: false },
          { name: "exercice", label: "Exercice", widget: "markdown", required: false },
          { name: "body", label: "Texte libre", widget: "markdown", required: false, hint: "Un lien YouTube seul sur une ligne devient une vidéo." },
        ],
      },
      {
        name: "pages", label: "Pages (onglets)", label_singular: "page", folder: "pages",
        create: true, delete: true, extension: "md", format: "frontmatter",
        slug: "{{titre}}", identifier_field: "titre", summary: "{{titre}}",
        description: "Chaque page devient un onglet du menu. Texte, titres, images, vidéos YouTube, liens.",
        fields: [
          { name: "titre", label: "Nom de l'onglet", widget: "string" },
          { name: "ordre", label: "Position dans le menu", widget: "number", value_type: "int", required: false, hint: "Les pages se placent au bout du menu : 1 = la première, puis 2, 3..." },
          { name: "body", label: "Contenu", widget: "markdown", required: false, hint: "Un lien YouTube seul sur une ligne devient une vidéo." },
        ],
      },
      {
        name: "toolbox", label: "Toolbox", label_singular: "outil", folder: "toolbox",
        create: true, delete: true, extension: "md", format: "frontmatter",
        slug: "{{titre}}", identifier_field: "titre", summary: "{{titre}} · {{categorie}}",
        fields: [
          { name: "titre", label: "Titre", widget: "string" },
          { name: "categorie", label: "Catégorie", widget: "string", required: false, hint: "Ex. Racks, Presets Vital, Templates. Toujours écrite pareil." },
          lienTelechargement,
          { name: "contenu", label: "Détails", widget: "string", required: false, hint: "Ex. Rack Ableton 12, 40 Ko" },
          { name: "image", label: "Vignette", widget: "image", required: false },
          techniquesLiees,
          { name: "ordre", label: "Ordre d'affichage", widget: "number", value_type: "int", required: false },
          { name: "body", label: "Description", widget: "markdown", required: false },
        ],
      },
      {
        name: "shop", label: "Shop", label_singular: "pack", folder: "shop",
        create: true, delete: true, extension: "md", format: "frontmatter",
        slug: "{{titre}}", identifier_field: "titre", summary: "{{titre}} · {{prix}}",
        fields: [
          { name: "titre", label: "Titre", widget: "string" },
          { name: "prix", label: "Prix", widget: "string", default: "gratuit", hint: "gratuit, prix libre, ou un prix (ex. 9 €). C'est juste l'étiquette." },
          { name: "image", label: "Pochette (carrée)", widget: "image", required: false },
          lienTelechargement,
          { name: "gumroad", label: "Lien Gumroad", widget: "string", required: false, hint: "Facultatif. Avec un lien de téléchargement, le bouton devient « Soutenir sur Gumroad »." },
          { name: "contenu", label: "Détails", widget: "string", required: false, hint: "Ex. 80 samples WAV, 24 bits, 320 Mo" },
          techniquesLiees,
          { name: "ordre", label: "Ordre d'affichage", widget: "number", value_type: "int", required: false },
          { name: "body", label: "Description", widget: "markdown", required: false },
        ],
      },
      {
        name: "roulette", label: "Roulette", label_singular: "rareté",
        description: "Les lots à gagner, une liste par rareté (la rareté décide des chances). Chaque lot peut avoir une famille, qui lui donne sa couleur.",
        files: [
          { name: "commun", label: "Lots communs (un preset, un sample)", file: "butin/commun.yml", fields: [lot] },
          { name: "rare", label: "Lots rares (les IDGems)", file: "butin/rare.yml", fields: [lot] },
          { name: "epique", label: "Lots épiques (banques, packs)", file: "butin/epique.yml", fields: [lot] },
          { name: "legendaire", label: "Lots légendaires (le jackpot)", file: "butin/legendaire.yml", fields: [lot] },
        ],
      },
      {
        name: "reglages", label: "Réglages", label_singular: "réglages",
        files: [{
          name: "reglages", label: "Réglages du site", file: "reglages.yml",
          fields: [
            { name: "nom_du_site", label: "Nom du site", widget: "string" },
            { name: "sous_titre", label: "Phrase d'accueil", widget: "text", required: false },
            { name: "ordre_des_branches", label: "Ordre des thèmes (nuages)", label_singular: "thème", widget: "list", field: { name: "theme", label: "Thème", widget: "string" }, hint: "Le premier est mis en avant comme point de départ." },
            { name: "toolbox_titre", label: "Nom de l'onglet Toolbox", widget: "string", required: false },
            { name: "toolbox_intro", label: "Phrase d'accueil de la Toolbox", widget: "text", required: false },
            { name: "toolbox_gumroad_lien", label: "Toolbox : lien du bouton Gumroad", widget: "string", required: false, hint: "Vide = pas de bouton." },
            { name: "toolbox_gumroad_texte", label: "Toolbox : texte du bouton Gumroad", widget: "string", required: false, default: "Visit my Gumroad" },
            { name: "shop_titre", label: "Nom de l'onglet Shop", widget: "string", required: false },
            { name: "shop_intro", label: "Phrase d'accueil du Shop", widget: "text", required: false },
            { name: "roulette_titre", label: "Nom de l'onglet Roulette", widget: "string", required: false },
            { name: "raretes", label: "Raretés de la roulette", hint: "Les chances sont des poids : seules les familles qui ont des lots comptent, et le site les ramène sur 100.", widget: "object", fields: [
              rarete("commun", "Commun"), rarete("rare", "Rare"), rarete("epique", "Épique"), rarete("legendaire", "Légendaire"),
            ] },
            { name: "garantie_tous_les", label: "Filet de sécurité : un lot Rare ou mieux tous les N tirages", widget: "number", value_type: "int", min: 2 },
            { name: "titres_de_niveau", label: "Titres de niveau", label_singular: "titre", widget: "list", field: { name: "titre", label: "Titre", widget: "string" }, hint: "Dans l'ordre. Le dernier reste pour tous les niveaux suivants." },
          ],
        }],
      },
    ],
  };
}

/** Écrit dist/admin/ : la page, la configuration et les fichiers de Sveltia CMS */
export function ecrireAdmin(dist, { branches }) {
  const dossier = join(dist, "admin");
  mkdirSync(dossier, { recursive: true });
  const depot = depotGithub();
  writeFileSync(join(dossier, "config.yml"), YAML.stringify(configAdmin({ depot, branches }), { lineWidth: 0 }));
  writeFileSync(join(dossier, "index.html"), `<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Admin · YoY Workshop</title>
</head>
<body>
  <script src="cms/sveltia-cms.js"></script>
</body>
</html>
`);
  const sveltia = join(dirname(require.resolve("@sveltia/cms")), "..", "dist");
  cpSync(sveltia, join(dossier, "cms"), { recursive: true, filter: (f) => !f.endsWith(".map") });
}

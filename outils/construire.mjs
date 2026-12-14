// Fabrique le site final dans le dossier dist/ à partir de :
//   reglages.txt, apparence.css, noeuds/*.md, fichiers/*, site/*
// Lancer avec : npm run build

import { readFileSync, readdirSync, existsSync, rmSync, mkdirSync, cpSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { construireArbre, lireReglages } from "./contenu.mjs";
import { construireShop } from "./shop.mjs";
import { construireButin, RARETES } from "./butin.mjs";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(racine, "dist");

export function construire({ silencieux = false } = {}) {
  const reglages = lireReglages(readFileSync(join(racine, "reglages.txt"), "utf8"));

  const dossierNoeuds = join(racine, "noeuds");
  const fichiers = readdirSync(dossierNoeuds)
    .filter((f) => f.toLowerCase().endsWith(".md") && !f.startsWith("_"))
    .sort()
    .map((f) => ({ id: f.replace(/\.md$/i, ""), texte: readFileSync(join(dossierNoeuds, f), "utf8") }));

  const arbre = construireArbre(fichiers, reglages);

  // Le Shop (shop/) et la Toolbox (toolbox/) : un fichier par élément, dossiers facultatifs
  const lireDossier = (nom) => {
    const dossier = join(racine, nom);
    const fichiers = existsSync(dossier)
      ? readdirSync(dossier)
        .filter((f) => f.toLowerCase().endsWith(".md") && !f.startsWith("_"))
        .sort()
        .map((f) => ({ id: f.replace(/\.md$/i, ""), texte: readFileSync(join(dossier, f), "utf8") }))
      : [];
    const r = construireShop(fichiers, arbre.noeuds);
    arbre.avertissements.push(...r.avertissements.map((a) => a.replace(/^shop\//, `${nom}/`)));
    for (const { pack, fichier } of r.fichiersLocaux) {
      if (!existsSync(join(racine, "fichiers", fichier))) {
        arbre.avertissements.push(`${nom}/${pack}.md : le fichier « ${fichier} » est introuvable dans le dossier fichiers/`);
      }
    }
    return r;
  };
  const shop = lireDossier("shop");
  const toolbox = lireDossier("toolbox");

  // La roulette : un fichier par rareté dans butin/ (dossier facultatif)
  const textesButin = {};
  for (const r of RARETES) {
    const f = join(racine, "butin", `${r.id}.txt`);
    textesButin[r.id] = existsSync(f) ? readFileSync(f, "utf8") : "";
  }
  const butin = construireButin(textesButin, reglages);
  arbre.avertissements.push(...butin.avertissements);
  for (const { source, fichier } of butin.fichiersLocaux) {
    if (!existsSync(join(racine, "fichiers", fichier))) {
      arbre.avertissements.push(`${source} : le fichier « ${fichier} » est introuvable dans le dossier fichiers/`);
    }
  }
  const nbLots = butin.raretes.reduce((n, r) => n + r.lots.length, 0);

  // Les fichiers à télécharger cités doivent exister dans fichiers/
  for (const n of Object.values(arbre.noeuds)) {
    for (const t of n.telechargements) {
      if (t.fichierLocal && !existsSync(join(racine, "fichiers", t.fichierLocal))) {
        arbre.avertissements.push(`${n.id}.md : le fichier « ${t.fichierLocal} » est introuvable dans le dossier fichiers/`);
      }
      delete t.fichierLocal;
    }
  }

  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist, { recursive: true });
  cpSync(join(racine, "site"), dist, { recursive: true });
  cpSync(join(racine, "apparence.css"), join(dist, "apparence.css"));
  cpSync(join(racine, "fichiers"), join(dist, "fichiers"), { recursive: true });

  const donnees = {
    site: {
      nom: reglages.nom, sousTitre: reglages.sousTitre, texteDemande: reglages.texteDemande, demande: reglages.demande,
      shopTitre: reglages.shopTitre, shopIntro: reglages.shopIntro,
      toolboxTitre: reglages.toolboxTitre, toolboxIntro: reglages.toolboxIntro,
      rouletteTitre: reglages.rouletteTitre, titresDeNiveau: reglages.titresDeNiveau,
    },
    roulette: { raretes: butin.raretes, garantie: butin.garantie },
    packs: shop.packs,
    outils: toolbox.packs,
    branches: arbre.branches,
    noeuds: arbre.noeuds,
  };
  writeFileSync(join(dist, "donnees.js"), `window.ARBRE = ${JSON.stringify(donnees)};\n`);

  const echapper = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const index = readFileSync(join(dist, "index.html"), "utf8").replace(/__NOM_DU_SITE__/g, echapper(reglages.nom));
  writeFileSync(join(dist, "index.html"), index);

  if (!silencieux) {
    const nb = Object.keys(arbre.noeuds).length;
    console.log(`✔ Site fabriqué : ${nb} nœuds dans ${arbre.branches.length} branches, ${shop.packs.length} pack(s) dans le Shop, ${toolbox.packs.length} outil(s) dans la Toolbox, ${nbLots} lot(s) dans la roulette.`);
    if (!reglages.demande) console.log("⚠ reglages.txt : ni formulaire_lien ni formulaire_email, le lien « Il me manque un truc » est masqué.");
    for (const a of arbre.avertissements) console.log(`⚠ ${a}`);
  }
  return arbre;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  try {
    construire();
  } catch (erreur) {
    console.error(`✘ Le site n'a pas pu être fabriqué : ${erreur.message}`);
    process.exit(1);
  }
}

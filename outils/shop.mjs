// Lecture du Shop : un fichier par pack dans le dossier shop/.
// Comme pour les nœuds : aucun accès au navigateur ni au réseau.

import { lireEntete, enListe, enHtml, normaliser, lienDirect } from "./contenu.mjs";

/** "gratuit", "prix libre", "0", "9 €" -> { texte, gratuit } */
export function lirePrix(valeur) {
  const v = String(valeur || "").trim();
  const n = normaliser(v);
  if (!v || n === "gratuit" || n === "free" || /^0+([.,]0+)?\s*(€|eur|euros?)?$/i.test(v)) return { texte: "Gratuit", gratuit: true };
  if (n === "prix libre" || n === "pay what you want") return { texte: "Prix libre", gratuit: true };
  return { texte: v, gratuit: false };
}

/** Lien vers un fichier du dossier fichiers/ ou adresse https */
function lienFichier(valeur) {
  const v = String(valeur || "").trim();
  if (!v) return { lien: "", fichierLocal: null };
  if (/^https?:\/\//i.test(v)) return { lien: v, fichierLocal: null };
  const local = v.replace(/^\/?(fichiers\/)?/, "");
  return { lien: `fichiers/${local.split("/").map(encodeURIComponent).join("/")}`, fichierLocal: local };
}

export function lirePack(id, texte) {
  const { champs, corps } = lireEntete(texte);
  const avertissements = [];
  const prix = lirePrix(champs.prix);
  const image = lienFichier(champs.image);
  const fichier = lienFichier(champs.telechargement);
  let telechargement = null;
  if (fichier.lien) {
    const d = fichier.fichierLocal ? { lien: fichier.lien, direct: true, dossier: false } : lienDirect(fichier.lien);
    telechargement = { lien: d.lien, direct: d.direct, dossier: d.dossier, local: !!fichier.fichierLocal };
  }
  const gumroad = /^https?:\/\//i.test(champs.gumroad || "") ? champs.gumroad.trim() : "";
  if (champs.gumroad && !gumroad) avertissements.push(`le lien gumroad « ${champs.gumroad} » doit commencer par https://`);
  if (!telechargement && !gumroad) avertissements.push("ni « telechargement » ni « gumroad » : le pack s'affiche sans bouton");

  const ordre = Number(String(champs.ordre || "").replace(",", "."));
  return {
    pack: {
      id,
      titre: String(champs.titre || id), // « titre: 808 » est lu comme un nombre
      prix: prix.texte,
      gratuit: prix.gratuit,
      image: image.lien,
      details: String(champs.contenu || champs.details || ""),
      categorie: String(champs.categorie || ""),
      telechargement,
      gumroad,
      noeudsTexte: enListe(champs.noeuds || champs.techniques),
      description: enHtml(corps.replace(/<!--[\s\S]*?-->/g, "").trim()),
      ordre: Number.isFinite(ordre) && champs.ordre ? ordre : 1000,
    },
    fichiersLocaux: [image.fichierLocal, fichier.fichierLocal].filter(Boolean),
    avertissements,
  };
}

/**
 * @param fichiers liste de { id, texte }
 * @param noeuds   les nœuds de l'arbre (objet id -> nœud), pour relier packs et techniques
 */
export function construireShop(fichiers, noeuds) {
  const avertissements = [];
  const fichiersLocaux = [];
  const parCle = new Map();
  for (const n of Object.values(noeuds)) {
    parCle.set(normaliser(n.id), n.id);
    parCle.set(normaliser(n.titre), n.id);
  }
  const packs = fichiers.map(({ id, texte }) => {
    const r = lirePack(id, texte);
    for (const a of r.avertissements) avertissements.push(`shop/${id}.md : ${a}`);
    for (const f of r.fichiersLocaux) fichiersLocaux.push({ pack: id, fichier: f });
    r.pack.noeuds = [];
    for (const t of r.pack.noeudsTexte) {
      const cible = parCle.get(normaliser(t.replace(/\.md$/i, "")));
      if (cible) r.pack.noeuds.push(cible);
      else avertissements.push(`shop/${id}.md : la technique « ${t} » ne correspond à aucun nœud (ignorée)`);
    }
    delete r.pack.noeudsTexte;
    return r.pack;
  });
  packs.sort((a, b) => a.ordre - b.ordre || a.titre.localeCompare(b.titre, "fr"));
  return { packs, avertissements, fichiersLocaux };
}

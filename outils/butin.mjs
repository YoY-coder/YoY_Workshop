// Lecture du butin de la roulette : un fichier par rareté dans butin/ (commun, rare, epique, legendaire).
// Chaque lot : un nom, un lien, et une famille facultative (IDGem mélodique, voix… : sa couleur).
// Aucun accès au navigateur ni au réseau.

import { lienDirect } from "./contenu.mjs";

/** Les quatre raretés, de la plus courante à la plus rare : elles décident des chances. */
export const RARETES = [
  { id: "commun", nom: "Commun", chance: 50 },
  { id: "rare", nom: "Rare", chance: 38 },
  { id: "epique", nom: "Épique", chance: 10 },
  { id: "legendaire", nom: "Légendaire", chance: 2 },
];

/** Les familles : le type d'un lot (sa couleur et son symbole), indépendant de sa rareté. */
export const FAMILLES = [
  { id: "melodique", nom: "IDGem mélodique", symbole: "♫" },
  { id: "voix", nom: "IDGem voix", symbole: "∿" },
  { id: "drums", nom: "IDGem drums", symbole: "◉" },
  { id: "basse", nom: "IDGem basse", symbole: "▼" },
  { id: "fx", nom: "IDGem FX", symbole: "✺" },
  { id: "vital", nom: "Preset Vital", symbole: "⬢" },
];

/** Identifiant stable d'un lot, calculé à partir de son lien (le nom peut changer sans rien casser). */
export function idLot(lien) {
  let h = 5381;
  for (const c of String(lien).trim()) h = ((h * 33) ^ c.codePointAt(0)) >>> 0;
  return h.toString(36);
}

/** Lien d'écoute d'un fichier audio (aperçu dans la page), ou null si ce n'est pas un son */
export function lienEcoute(lien) {
  let u;
  try { u = new URL(lien, "https://local.invalid/"); } catch { return null; }
  if (!/\.(wav|mp3|ogg|flac|aiff?|m4a)$/i.test(decodeURIComponent(u.pathname))) return null;
  if (u.hostname === "local.invalid") return lien;
  if (/(^|\.)dropbox\.com$/i.test(u.hostname)) { u.searchParams.delete("dl"); u.searchParams.set("raw", "1"); }
  return u.toString();
}

/** Une ligne « Nom | lien » -> lot (ou null pour une ligne vide ou un commentaire) */
export function lireLigneLot(ligne) {
  const l = ligne.trim();
  if (!l || l.startsWith("#")) return null;
  const morceaux = l.split("|").map((x) => x.trim());
  const cible = morceaux.length > 1 ? morceaux.at(-1) : morceaux[0];
  return creerLot(morceaux.length > 1 ? morceaux.slice(0, -1).join(" | ") : "", cible);
}

/** Un nom et un lien (adresse https ou fichier du dossier fichiers/) -> lot */
function creerLot(nom, cible) {
  const externe = /^https?:\/\//i.test(cible);
  if (!externe) {
    const local = cible.replace(/^\/?(fichiers\/)?/, "");
    return {
      id: idLot(`fichiers/${local}`),
      nom: nom || local.split("/").pop(),
      lien: `fichiers/${local.split("/").map(encodeURIComponent).join("/")}`,
      direct: true, dossier: false, local: true, fichierLocal: local,
      ecoute: lienEcoute(`fichiers/${local}`),
    };
  }
  const d = lienDirect(cible);
  return { id: idLot(cible), nom: nom || "Lot mystère", lien: d.lien, direct: d.direct, dossier: d.dossier, local: false, fichierLocal: null, ecoute: lienEcoute(cible) };
}

/**
 * @param textes   objet { commun: "...", rare: "...", ... } (contenu des fichiers, "" si absent)
 * @param reglages objet issu de lireReglages() (noms, chances, garantie)
 */
export function construireButin(textes, reglages) {
  const avertissements = [];
  const fichiersLocaux = [];
  const vus = new Map();
  const raretes = RARETES.map((r) => {
    const reglage = reglages.raretes?.[r.id] || {};
    const lots = [];
    // Forme admin : une liste d'objets { nom, lien, famille } ; ancienne forme : du texte, une ligne par lot
    const source = textes[r.id];
    const entrees = Array.isArray(source)
      ? source.map((l, i) => ({
        lot: l && l.lien ? creerLot(String(l.nom || "").trim(), String(l.lien).trim()) : null,
        famille: l && l.famille, ou: `butin/${r.id}.yml lot ${i + 1}`,
      }))
      : String(source || "").replace(/\r\n?/g, "\n").split("\n").map((ligne, i) => ({
        lot: lireLigneLot(ligne), famille: null, ou: `butin/${r.id}.txt ligne ${i + 1}`,
      }));
    entrees.forEach(({ lot, famille, ou }) => {
      if (!lot) return;
      if (vus.has(lot.id)) {
        avertissements.push(`${ou} : ce lien est déjà utilisé (${vus.get(lot.id)}), lot ignoré`);
        return;
      }
      vus.set(lot.id, ou);
      if (lot.fichierLocal) fichiersLocaux.push({ source: ou, fichier: lot.fichierLocal });
      delete lot.fichierLocal;
      const f = famille ? String(famille).trim().toLowerCase() : "";
      if (f) {
        if (FAMILLES.some((x) => x.id === f)) lot.famille = f;
        else avertissements.push(`${ou} : famille « ${famille} » inconnue (${FAMILLES.map((x) => x.id).join(", ")})`);
      }
      lots.push(lot);
    });
    const chance = Number.isFinite(reglage.chance) && reglage.chance >= 0 ? reglage.chance : r.chance;
    return { id: r.id, nom: reglage.nom || r.nom, chance, lots };
  });
  const garantie = Number.isInteger(reglages.garantie) && reglages.garantie > 1 ? reglages.garantie : 10;
  const familles = FAMILLES.map((f) => ({ id: f.id, nom: reglages.familles?.[f.id] || f.nom, symbole: f.symbole }));
  return { raretes, familles, garantie, avertissements, fichiersLocaux };
}

// Lecture du butin de la roulette : un fichier texte par rareté dans butin/,
// une ligne par lot : « Nom du lot | lien ».
// Aucun accès au navigateur ni au réseau.

import { lienDirect } from "./contenu.mjs";

/** Les raretés, de la plus courante à la plus rare (« IDGem mélodique » en vert « IDGem voix » en bleu clair, « IDGem drums » en jaune, « IDGem basse » en bleu foncé, « IDGem FX » en rose, « Preset Vital » en dégradé bleu-violet : des familles à part). Le nom du fichier est fixe. */
export const RARETES = [
  { id: "commun", nom: "Commun", chance: 60 },
  { id: "rare", nom: "Rare", chance: 28 },
  { id: "melodique", nom: "IDGem mélodique", chance: 11 },
  { id: "voix", nom: "IDGem voix", chance: 11 },
  { id: "drums", nom: "IDGem drums", chance: 10 },
  { id: "basse", nom: "IDGem basse", chance: 10 },
  { id: "fx", nom: "IDGem FX", chance: 10 },
  { id: "vital", nom: "Preset Vital", chance: 10 },
  { id: "epique", nom: "Épique", chance: 10 },
  { id: "legendaire", nom: "Légendaire", chance: 2 },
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
  const nom = morceaux.length > 1 ? morceaux.slice(0, -1).join(" | ") : "";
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
    String(textes[r.id] || "").replace(/\r\n?/g, "\n").split("\n").forEach((ligne, i) => {
      const lot = lireLigneLot(ligne);
      if (!lot) return;
      if (vus.has(lot.id)) {
        avertissements.push(`butin/${r.id}.txt ligne ${i + 1} : ce lien est déjà utilisé (${vus.get(lot.id)}), ligne ignorée`);
        return;
      }
      vus.set(lot.id, `butin/${r.id}.txt ligne ${i + 1}`);
      if (lot.fichierLocal) fichiersLocaux.push({ source: `butin/${r.id}.txt ligne ${i + 1}`, fichier: lot.fichierLocal });
      delete lot.fichierLocal;
      lots.push(lot);
    });
    const chance = Number.isFinite(reglage.chance) && reglage.chance >= 0 ? reglage.chance : r.chance;
    return { id: r.id, nom: reglage.nom || r.nom, chance, lots };
  });
  const garantie = Number.isInteger(reglages.garantie) && reglages.garantie > 1 ? reglages.garantie : 10;
  return { raretes, garantie, avertissements, fichiersLocaux };
}

// Lecture du contenu : les fichiers de noeuds/ et le fichier reglages.txt.
// Ce module ne touche ni au navigateur ni au réseau : il transforme du texte en données.

import { marked } from "marked";

// ---------------------------------------------------------------------------
// Petits outils
// ---------------------------------------------------------------------------

/** "Prérequis" -> "prerequis", "Téléchargements" -> "telechargements" */
export function normaliser(texte) {
  return String(texte)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function sansGuillemets(valeur) {
  const v = valeur.trim();
  if (v.length >= 2 && ((v[0] === '"' && v.at(-1) === '"') || (v[0] === "'" && v.at(-1) === "'"))) {
    return v.slice(1, -1).trim();
  }
  return v;
}

// ---------------------------------------------------------------------------
// En-tête d'un fichier (entre les deux lignes ---)
// Volontairement tolérant : "titre: ID gems : 2 min" marche sans guillemets,
// les accents des noms de champs sont facultatifs, les listes s'écrivent
// avec des tirets (une ligne par élément) ou séparées par des virgules.
// ---------------------------------------------------------------------------

export function lireEntete(texte) {
  const propre = texte.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const m = propre.match(/^\s*---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return { champs: {}, corps: propre };

  const champs = {};
  let cleCourante = null;
  for (const ligne of m[1].split("\n")) {
    if (!ligne.trim() || ligne.trim().startsWith("#")) continue;
    const element = ligne.match(/^\s*-\s*(.*)$/);
    if (element && cleCourante) {
      const v = sansGuillemets(element[1]);
      if (v) {
        if (!Array.isArray(champs[cleCourante])) champs[cleCourante] = champs[cleCourante] ? [champs[cleCourante]] : [];
        champs[cleCourante].push(v);
      }
      continue;
    }
    const paire = ligne.match(/^([^:]+?)\s*:\s?(.*)$/);
    if (paire) {
      cleCourante = normaliser(paire[1]).replace(/ /g, "_");
      champs[cleCourante] = sansGuillemets(paire[2]);
    }
  }
  return { champs, corps: propre.slice(m[0].length) };
}

/** Une valeur d'en-tête vers une liste : liste à tirets, "a, b", ou "[a, b]". */
export function enListe(valeur) {
  if (valeur == null) return [];
  if (Array.isArray(valeur)) return valeur.map((v) => v.trim()).filter(Boolean);
  const v = String(valeur).trim().replace(/^\[(.*)\]$/, "$1");
  if (!v || normaliser(v) === "aucun" || normaliser(v) === "rien") return [];
  return v.split(",").map((x) => sansGuillemets(x)).filter(Boolean);
}

// ---------------------------------------------------------------------------
// Vidéo YouTube : on accepte tous les formats de lien courants
// ---------------------------------------------------------------------------

export function idYoutube(lien) {
  if (!lien) return null;
  const l = String(lien).trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(l)) return l;
  const motifs = [
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})/,
  ];
  for (const motif of motifs) {
    const r = l.match(motif);
    if (r) return r[1];
  }
  return null;
}

/** "?t=90", "?t=1m30s" -> 90 secondes */
export function debutVideo(lien) {
  const r = String(lien || "").match(/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?s?/);
  if (!r) return 0;
  return (Number(r[1] || 0) * 3600) + (Number(r[2] || 0) * 60) + Number(r[3] || 0);
}

// ---------------------------------------------------------------------------
// Téléchargements : "Nom affiché | fichier-ou-lien" ou juste "fichier-ou-lien"
// ---------------------------------------------------------------------------

/**
 * Transforme un lien de partage en lien de téléchargement direct quand c'est possible :
 * - Dropbox (fichier ou dossier) : dl=1, le dossier arrive en .zip ;
 * - Google Drive (fichier) : lien « uc?export=download ».
 * Les autres liens restent tels quels (ils ouvrent la page du site concerné).
 */
export function lienDirect(lien) {
  let url;
  try {
    url = new URL(lien);
  } catch {
    return { lien, direct: false, dossier: false };
  }
  const hote = url.hostname.toLowerCase();
  if (hote === "dropbox.com" || hote.endsWith(".dropbox.com")) {
    if (hote === "dl.dropboxusercontent.com") return { lien: url.href, direct: true, dossier: false };
    url.hostname = "www.dropbox.com";
    url.searchParams.delete("raw");
    url.searchParams.set("dl", "1");
    const dossier = /^\/(scl\/fo|sh)\//.test(url.pathname);
    return { lien: url.href, direct: true, dossier };
  }
  if (hote === "drive.google.com") {
    const id = url.pathname.match(/\/file\/d\/([^/]+)/)?.[1] || (url.pathname === "/open" || url.pathname === "/uc" ? url.searchParams.get("id") : null);
    if (id) return { lien: `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`, direct: true, dossier: false };
  }
  return { lien: url.href, direct: false, dossier: false };
}

export function lireTelechargement(texte) {
  const [a, b] = String(texte).split("|").map((x) => x.trim());
  const cible = b || a;
  const externe = /^https?:\/\//i.test(cible);
  if (externe) {
    const d = lienDirect(cible);
    return { nom: b ? a : "Télécharger", lien: d.lien, externe: true, direct: d.direct, dossier: d.dossier, fichierLocal: null };
  }
  const local = cible.replace(/^\/?(fichiers\/)?/, "");
  return {
    nom: b ? a : local.split("/").pop(),
    lien: `fichiers/${local.split("/").map(encodeURIComponent).join("/")}`,
    externe: false,
    direct: true,
    dossier: false,
    fichierLocal: local,
  };
}

// ---------------------------------------------------------------------------
// Corps du fichier : sections "## Tip", "## Exercice", le reste est du texte libre
// ---------------------------------------------------------------------------

const SECTIONS = { tip: "tip", astuce: "tip", exercice: "exercice", exo: "exercice" };

export function decouperCorps(corps) {
  const resultat = { tip: "", exercice: "", texte: "" };
  let courante = "texte";
  const morceaux = { tip: [], exercice: [], texte: [] };
  for (const ligne of corps.split("\n")) {
    const titre = ligne.match(/^##\s+(.+?)\s*$/);
    if (titre) {
      const section = SECTIONS[normaliser(titre[1])];
      if (section) {
        courante = section;
        continue;
      }
      if (normaliser(titre[1]) === "texte libre" || normaliser(titre[1]) === "notes") {
        courante = "texte";
        continue;
      }
    }
    // Les commentaires <!-- ... --> du modèle ne s'affichent pas
    morceaux[courante].push(ligne);
  }
  for (const cle of Object.keys(morceaux)) {
    const brut = morceaux[cle].join("\n").replace(/<!--[\s\S]*?-->/g, "").trim();
    resultat[cle] = brut;
  }
  return resultat;
}

export function enHtml(markdown) {
  if (!markdown) return "";
  return marked.parse(markdown, { async: false });
}

// ---------------------------------------------------------------------------
// Un fichier de nœud -> un objet nœud (prérequis encore sous forme de texte)
// ---------------------------------------------------------------------------

export function lireNoeud(id, texte) {
  const { champs, corps } = lireEntete(texte);
  const sections = decouperCorps(corps);
  const lienVideo = champs.video || champs.youtube || "";
  const videoId = idYoutube(lienVideo);
  const avertissements = [];
  if (lienVideo && !videoId) avertissements.push(`le lien vidéo « ${lienVideo} » n'est pas reconnu comme un lien YouTube`);
  if (!champs.titre) avertissements.push("le champ « titre » est vide : le nom du fichier est utilisé à la place");

  const noeud = {
    id,
    titre: champs.titre || id,
    branche: champs.branche || "Sans branche",
    prerequisTexte: enListe(champs.prerequis),
    liensTexte: enListe(champs.liens || champs.voir_aussi),
    video: videoId ? { id: videoId, debut: debutVideo(lienVideo) } : null,
    telechargements: enListe(champs.telechargements).map(lireTelechargement),
    tip: enHtml(sections.tip),
    exercice: enHtml(sections.exercice),
    texte: enHtml(sections.texte),
  };
  noeud.bientot = !noeud.video && !noeud.tip && !noeud.exercice && !noeud.texte && noeud.telechargements.length === 0;
  return { noeud, avertissements };
}

// ---------------------------------------------------------------------------
// Tous les nœuds ensemble : on relie les prérequis, on calcule l'arbre
// ---------------------------------------------------------------------------

/**
 * @param fichiers  liste de { id, texte }
 * @param reglages  objet issu de lireReglages()
 */
export function construireArbre(fichiers, reglages) {
  const avertissements = [];
  const noeuds = [];
  for (const { id, texte } of fichiers) {
    const r = lireNoeud(id, texte);
    noeuds.push(r.noeud);
    for (const a of r.avertissements) avertissements.push(`${id}.md : ${a}`);
  }

  // Un prérequis peut s'écrire avec le nom du fichier ou avec le titre du nœud
  const parCle = new Map();
  for (const n of noeuds) {
    parCle.set(normaliser(n.id), n.id);
    parCle.set(normaliser(n.titre), n.id);
  }
  for (const n of noeuds) {
    n.prerequis = [];
    for (const p of n.prerequisTexte) {
      const cible = parCle.get(normaliser(p.replace(/\.md$/i, "")));
      if (!cible) avertissements.push(`${n.id}.md : le prérequis « ${p} » ne correspond à aucun nœud (ignoré)`);
      else if (cible === n.id) avertissements.push(`${n.id}.md : un nœud ne peut pas être son propre prérequis (ignoré)`);
      else if (!n.prerequis.includes(cible)) n.prerequis.push(cible);
    }
    delete n.prerequisTexte;
  }

  // Liens « voir aussi » : sans ordre, dans les deux sens
  const voirAussi = new Map(noeuds.map((n) => [n.id, new Set()]));
  for (const n of noeuds) {
    for (const l of n.liensTexte) {
      const cible = parCle.get(normaliser(l.replace(/\.md$/i, "")));
      if (!cible) avertissements.push(`${n.id}.md : le lien « ${l} » ne correspond à aucun nœud (ignoré)`);
      else if (cible !== n.id) {
        voirAussi.get(n.id).add(cible);
        voirAussi.get(cible).add(n.id);
      }
    }
    delete n.liensTexte;
  }
  for (const n of noeuds) {
    // Une paire déjà reliée par une flèche n'a pas besoin d'un lien en plus
    n.voirAussi = [...voirAussi.get(n.id)].filter((id) => !n.prerequis.includes(id) && !noeuds.find((x) => x.id === id).prerequis.includes(n.id));
  }

  // Boucles (A avant B avant A) : on coupe la flèche qui ferme la boucle
  const parId = new Map(noeuds.map((n) => [n.id, n]));
  const etat = new Map();
  const visiter = (n) => {
    etat.set(n.id, "en cours");
    n.prerequis = n.prerequis.filter((p) => {
      if (etat.get(p) === "en cours") {
        avertissements.push(`${n.id}.md : le prérequis « ${p} » crée une boucle (ignoré)`);
        return false;
      }
      if (!etat.has(p)) visiter(parId.get(p));
      return true;
    });
    etat.set(n.id, "fini");
  };
  for (const n of noeuds) if (!etat.has(n.id)) visiter(n);

  // Nœuds suivants (l'inverse des prérequis)
  for (const n of noeuds) n.suivants = [];
  for (const n of noeuds) for (const p of n.prerequis) parId.get(p).suivants.push(n.id);

  // Profondeur = plus longue chaîne de prérequis avant ce nœud
  const profondeur = new Map();
  const calculer = (n) => {
    if (profondeur.has(n.id)) return profondeur.get(n.id);
    const d = n.prerequis.length ? 1 + Math.max(...n.prerequis.map((p) => calculer(parId.get(p)))) : 0;
    profondeur.set(n.id, d);
    return d;
  };
  for (const n of noeuds) n.niveau = calculer(n);

  // Branches : d'abord l'ordre des réglages, puis les autres par ordre d'apparition
  const ordre = [...reglages.branches];
  for (const n of noeuds) {
    if (!ordre.some((b) => normaliser(b) === normaliser(n.branche))) ordre.push(n.branche);
  }
  const branches = ordre
    .map((nom, i) => ({
      id: `b${i + 1}`,
      nom,
      couleur: (i % 8) + 1,
      depart: i === 0,
      noeuds: noeuds
        .filter((n) => normaliser(n.branche) === normaliser(nom))
        .sort((a, b) => a.niveau - b.niveau || b.suivants.length - a.suivants.length || ordreTitre(a, b)),
    }))
    .filter((b) => b.noeuds.length > 0);
  for (const b of branches) for (const n of b.noeuds) {
    n.branche = b.nom;
    n.brancheId = b.id;
  }

  return {
    branches: branches.map((b) => ({ ...b, noeuds: b.noeuds.map((n) => n.id) })),
    noeuds: Object.fromEntries(branches.flatMap((b) => b.noeuds).map((n) => [n.id, n])),
    avertissements,
  };
}

function ordreTitre(a, b) {
  return a.titre.localeCompare(b.titre, "fr");
}

// ---------------------------------------------------------------------------
// reglages.txt : même format que l'en-tête d'un nœud, sans les ---
// ---------------------------------------------------------------------------

export function lireReglages(texte) {
  const { champs } = lireEntete(`---\n${texte.replace(/\r\n?/g, "\n")}\n---\n`);
  const email = (champs.formulaire_email || champs.email || "").trim();
  const lien = (champs.formulaire_lien || champs.formulaire || "").trim();
  let demande = "";
  if (/^https?:\/\//i.test(lien)) demande = lien;
  else if (email) {
    const sujet = encodeURIComponent(champs.formulaire_sujet || "Il me manque un truc");
    demande = `mailto:${email}?subject=${sujet}`;
  }
  return {
    nom: champs.nom_du_site || champs.nom || "Arbre de compétences",
    sousTitre: champs.sous_titre || "",
    texteDemande: champs.texte_du_lien || "Il me manque un truc",
    shopTitre: champs.shop_titre || "Shop",
    toolboxTitre: champs.toolbox_titre || "Toolbox",
    toolboxIntro: champs.toolbox_intro || "",
    rouletteTitre: champs.roulette_titre || "Roulette",
    titresDeNiveau: enListe(champs.titres_de_niveau),
    garantie: parseInt(champs.garantie_tous_les, 10),
    raretes: Object.fromEntries(["commun", "rare", "epique", "legendaire"].map((id) => {
      const [nom, chance] = String(champs[id] || "").split("|").map((x) => x.trim());
      return [id, { nom: nom || "", chance: chance === undefined || chance === "" ? NaN : Number(chance.replace("%", "").replace(",", ".")) }];
    })),
    shopIntro: champs.shop_intro || "",
    demande,
    branches: enListe(champs.ordre_des_branches || champs.branches),
  };
}

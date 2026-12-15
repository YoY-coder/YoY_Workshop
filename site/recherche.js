/* ======================================================================
   La recherche : techniques (titre, tags, thème, textes) et outils de la Toolbox.
   Sans accents ni majuscules : « synthese » trouve « Synthèse ».
   Tous les mots tapés doivent se retrouver quelque part dans l'élément.
   ====================================================================== */
window.Recherche = (function () {
  "use strict";

  function normaliser(s) {
    return String(s == null ? "" : s)
      .replace(/<[^>]*>/g, " ")
      .replace(/&[a-z#0-9]+;/gi, " ")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[’']/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function mots(s) {
    var n = normaliser(s);
    return n ? n.split(" ") : [];
  }

  /** Prépare une fois pour toutes ce qui est cherchable. */
  function indexer(D) {
    var index = [];
    var nomBranche = {};
    (D.branches || []).forEach(function (b) { nomBranche[b.id] = b.nom; });
    Object.keys(D.noeuds || {}).forEach(function (id) {
      var n = D.noeuds[id];
      index.push({
        type: "noeud", id: id, titre: n.titre,
        champs: {
          titre: normaliser(n.titre),
          tags: (n.tags || []).map(normaliser),
          branche: normaliser(nomBranche[n.brancheId] || ""),
          texte: normaliser([n.tip, n.exercice, n.texte].join(" ")),
        },
      });
    });
    (D.outils || []).forEach(function (o) {
      index.push({
        type: "outil", id: o.id, titre: o.titre,
        champs: {
          titre: normaliser(o.titre),
          tags: [normaliser(o.categorie || "")],
          branche: "",
          texte: normaliser([o.details, o.description].join(" ")),
        },
      });
    });
    return index;
  }

  // Points d'un mot dans un élément (0 = absent)
  function points(mot, c) {
    var p = 0;
    if (c.tags.indexOf(mot) !== -1) p = Math.max(p, 12);
    if ((" " + c.titre + " ").indexOf(" " + mot) !== -1) p = Math.max(p, 10);
    else if (c.titre.indexOf(mot) !== -1) p = Math.max(p, 6);
    if (c.tags.some(function (t) { return t.indexOf(mot) !== -1; })) p = Math.max(p, 7);
    if (c.branche.indexOf(mot) !== -1) p = Math.max(p, 3);
    if (c.texte.indexOf(mot) !== -1) p = Math.max(p, 1);
    return p;
  }

  /** Les éléments qui contiennent tous les mots, les plus pertinents d'abord. */
  function chercher(index, requete) {
    var m = mots(requete);
    if (!m.length) return [];
    var resultats = [];
    index.forEach(function (e) {
      var total = 0;
      for (var i = 0; i < m.length; i++) {
        var p = points(m[i], e.champs);
        if (!p) return;
        total += p;
      }
      resultats.push({ type: e.type, id: e.id, titre: e.titre, score: total });
    });
    return resultats.sort(function (a, b) {
      return b.score - a.score || a.titre.localeCompare(b.titre, "fr");
    });
  }

  /** Tous les tags des techniques, avec le nombre de techniques pour chacun. */
  function tousLesTags(D) {
    var compte = {};
    var affiche = {};
    Object.keys(D.noeuds || {}).forEach(function (id) {
      (D.noeuds[id].tags || []).forEach(function (t) {
        var k = normaliser(t);
        if (!k) return;
        compte[k] = (compte[k] || 0) + 1;
        if (!affiche[k]) affiche[k] = String(t).trim();
      });
    });
    return Object.keys(compte)
      .map(function (k) { return { tag: affiche[k], nombre: compte[k] }; })
      .sort(function (a, b) { return b.nombre - a.nombre || a.tag.localeCompare(b.tag, "fr"); });
  }

  return { normaliser: normaliser, indexer: indexer, chercher: chercher, tousLesTags: tousLesTags };
})();

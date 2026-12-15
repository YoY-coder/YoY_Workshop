/* ======================================================================
   LA CONSTELLATION : les techniques en nuages (un nuage par thème),
   reliées seulement quand c'est utile :
   - flèche pleine = « conseillé de voir avant » (prerequis)
   - pointillés    = « voir aussi » (liens), sans ordre
   La disposition est calculée une fois, toujours la même pour un même contenu.
   ====================================================================== */
(function () {
  "use strict";

  var RAYON = 13;          // rayon d'une étoile (le glyphe fractal)
  var MARGE = 70;
  var cache = null;        // disposition déjà calculée
  var ORBITE = 58;         // rayon de l'orbite des techniques d'une sous-catégorie autour de leur mère
  var VUE_PROCHE = 620;    // largeur de vue (unités de la carte) en dessous de laquelle les sous-catégories s'ouvrent

  function echapper(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /** Hasard « fixe » : même graine = mêmes nombres (la carte ne bouge pas d'une visite à l'autre) */
  function graine(texte) {
    var h = 2166136261;
    for (var i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () {
      h += 0x6d2b79f5;
      var t = h;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Coupe un titre en 2 lignes maximum */
  function lignes(titre) {
    var mots = titre.split(" ");
    if (titre.length <= 18 || mots.length === 1) return [titre];
    var meilleure = 1, ecart = Infinity;
    for (var i = 1; i < mots.length; i++) {
      var a = mots.slice(0, i).join(" ").length, b = mots.slice(i).join(" ").length;
      if (Math.abs(a - b) < ecart) { ecart = Math.abs(a - b); meilleure = i; }
    }
    return [mots.slice(0, meilleure).join(" "), mots.slice(meilleure).join(" ")];
  }

  function disposer(D) {
    var tous = Object.keys(D.noeuds);
    var signature = tous.join(",") + "|" + tous.map(function (id) { var n = D.noeuds[id]; return n.prerequis.join("+") + "/" + n.voirAussi.join("+") + "/" + (n.parent || ""); }).join(",");
    if (cache && cache.signature === signature) return cache;
    var hasard = graine(signature);
    // Les techniques d'une sous-catégorie ne sont pas placées seules : elles tournent autour de leur mère
    var ids = tous.filter(function (id) { return !D.noeuds[id].parent; });
    var estFille = function (id) { return !!D.noeuds[id].parent; };
    var marge = function (id) { return (D.noeuds[id].enfants || []).length ? ORBITE + 20 : 0; };

    // 1. Les nuages : un par thème, posés en ellipse puis écartés pour ne pas se chevaucher
    var nuages = D.branches.map(function (b, i) {
      var k = D.branches.length;
      var angle = -Math.PI / 2 + (i / k) * Math.PI * 2;
      var R = k === 1 ? 0 : Math.max(200, 68 * k);
      return { branche: b, x: Math.cos(angle) * R * 1.45, y: Math.sin(angle) * R * 0.85, r: 50 + 40 * Math.sqrt(b.noeuds.length) };
    });
    for (var t = 0; t < 200; t++) {
      for (var a = 0; a < nuages.length; a++) for (var c = a + 1; c < nuages.length; c++) {
        var A = nuages[a], C = nuages[c];
        var dx = C.x - A.x, dy = C.y - A.y, d = Math.hypot(dx, dy) || 1, min = A.r + C.r + 40;
        if (d < min) { var p = (min - d) / 2; A.x -= (dx / d) * p; A.y -= (dy / d) * p; C.x += (dx / d) * p; C.y += (dy / d) * p; }
      }
    }
    var nuageDe = {};
    nuages.forEach(function (n) { n.branche.noeuds.forEach(function (id) { nuageDe[id] = n; }); });

    // 2. Les étoiles : attirées par leur nuage, repoussées entre elles, tenues par leurs liens
    var pos = {};
    // Départ : ce qui vient avant à gauche, ce qui vient après à droite (en suivant les flèches)
    var niveauMoyen = {};
    nuages.forEach(function (n) {
      var nv = n.branche.noeuds.filter(function (id) { return !estFille(id); }).map(function (id) { return D.noeuds[id].niveau; });
      niveauMoyen[n.branche.id] = nv.reduce(function (a, b) { return a + b; }, 0) / nv.length;
    });
    ids.forEach(function (id) {
      var n = nuageDe[id], noeud = D.noeuds[id];
      var decal = (noeud.niveau - niveauMoyen[n.branche.id]) * 95;
      pos[id] = { x: n.x + decal + (hasard() - 0.5) * 60, y: n.y + (hasard() - 0.5) * n.r * 1.1 + (noeud.niveau % 2 ? 40 : -40) };
    });
    var liens = [];
    tous.forEach(function (id) {
      D.noeuds[id].prerequis.forEach(function (p) { liens.push([p, id, 1]); });
      D.noeuds[id].voirAussi.forEach(function (v) { if (v < id) liens.push([v, id, 0.6]); });
    });
    var liensLibres = liens.filter(function (l) { return !estFille(l[0]) && !estFille(l[1]); });
    for (var it = 0; it < 450; it++) {
      var chaleur = 1 - it / 450;
      ids.forEach(function (id, i) {
        var P1 = pos[id];
        for (var j = i + 1; j < ids.length; j++) {
          var P2 = pos[ids[j]], dx = P2.x - P1.x, dy = P2.y - P1.y, d = Math.hypot(dx, dy) || 0.1, min = 132 + marge(id) + marge(ids[j]);
          if (d < min) { var f = ((min - d) / d) * 0.5; P1.x -= dx * f; P1.y -= dy * f; P2.x += dx * f; P2.y += dy * f; }
        }
        var n = nuageDe[id], ex = n.x - P1.x, ey = n.y - P1.y, de = Math.hypot(ex, ey);
        var force = de > n.r ? 0.08 : 0.012;
        P1.x += ex * force; P1.y += ey * force;
      });
      liensLibres.forEach(function (l) {
        var P1 = pos[l[0]], P2 = pos[l[1]], memeNuage = nuageDe[l[0]] === nuageDe[l[1]];
        var cible = memeNuage ? 140 : 260, k = (memeNuage ? 0.05 : 0.004) * l[2] * chaleur;
        var dx = P2.x - P1.x, dy = P2.y - P1.y, d = Math.hypot(dx, dy) || 0.1, f = ((d - cible) / d) * k;
        P1.x += dx * f; P1.y += dy * f; P2.x -= dx * f; P2.y -= dy * f;
        // Légère poussée vers la droite : ce qui vient avant se trouve plutôt à gauche
        if (l[2] === 1 && memeNuage && P2.x - P1.x < 90) { P1.x -= 2.5 * chaleur; P2.x += 2.5 * chaleur; }
      });
    }
    // Les sous-catégories : les filles en arc autour de leur mère (le bas reste libre pour le nom de la mère)
    ids.forEach(function (id) {
      var enf = D.noeuds[id].enfants || [];
      enf.forEach(function (e, i) {
        var a = enf.length === 1 ? -Math.PI / 2 : (-190 + (i * 200) / (enf.length - 1)) * Math.PI / 180;
        pos[e] = { x: pos[id].x + Math.cos(a) * ORBITE, y: pos[id].y + Math.sin(a) * ORBITE };
      });
    });
    // Les nuages se recentrent sur leurs étoiles
    nuages.forEach(function (n) {
      var xs = n.branche.noeuds.map(function (id) { return pos[id]; });
      n.x = xs.reduce(function (s, p) { return s + p.x; }, 0) / xs.length;
      n.y = xs.reduce(function (s, p) { return s + p.y; }, 0) / xs.length;
      n.r = Math.max(70, Math.max.apply(null, xs.map(function (p) { return Math.hypot(p.x - n.x, p.y - n.y); })) + 62);
    });

    // 3. Cadre
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    nuages.forEach(function (n) {
      minX = Math.min(minX, n.x - n.r); maxX = Math.max(maxX, n.x + n.r);
      minY = Math.min(minY, n.y - n.r - 20); maxY = Math.max(maxY, n.y + n.r);
    });
    cache = { signature: signature, pos: pos, nuages: nuages, liens: liens, estFille: estFille, x: minX - MARGE, y: minY - MARGE, l: maxX - minX + 2 * MARGE, h: maxY - minY + 2 * MARGE };
    return cache;
  }


  // ------------------------------------------------------------------
  // Géométries (direction artistique du plug Dérive) : traits fins, fractales
  // ------------------------------------------------------------------
  function f1(v) { return v.toFixed(1); }
  function poly(cx, cy, r, cotes, rot) {
    var d = "";
    for (var q = 0; q < cotes; q++) {
      var b = rot + q * 2 * Math.PI / cotes;
      d += (q ? "L" : "M") + f1(cx + Math.cos(b) * r) + "," + f1(cy + Math.sin(b) * r);
    }
    return d + "Z";
  }
  function arc(cx, cy, r, a0, a1) { // arc en segments (évite les cas limites des arcs SVG)
    var d = "", n = Math.max(6, Math.round(Math.abs(a1 - a0) * r / 12));
    for (var j = 0; j <= n; j++) { var b = a0 + (a1 - a0) * j / n; d += (j ? "L" : "M") + f1(cx + Math.cos(b) * r) + "," + f1(cy + Math.sin(b) * r); }
    return d;
  }

  /** Le motif de fond d'un nuage : une géométrie par thème, comme les zones de Dérive.
      Renvoie { traits, pleins } (deux chemins SVG), centrés sur (cx, cy), rayon R. */
  var MOTIFS = [
    function rayons(cx, cy, R, h) { // rayons étirés depuis un cœur vide
      var d = "";
      for (var k = 0; k < 96; k++) { var b = k * Math.PI / 48 + h; d += "M" + f1(cx + Math.cos(b) * R * 0.18) + "," + f1(cy + Math.sin(b) * R * 0.18) + "L" + f1(cx + Math.cos(b) * R) + "," + f1(cy + Math.sin(b) * R); }
      return { traits: d, pleins: "" };
    },
    function damier(cx, cy, R, h) { // damier polaire
      var p = "", n = 24;
      for (var ri = 0; ri < 12; ri++) for (var ai = 0; ai < n; ai++) {
        if ((ri + ai) & 1) continue;
        var r0 = R * (0.16 + ri * 0.07), r1 = r0 + R * 0.07, b0 = h + ai * 2 * Math.PI / n, b1 = b0 + 2 * Math.PI / n;
        p += arc(cx, cy, r0, b0, b1) + arc(cx, cy, r1, b1, b0).replace("M", "L") + "Z";
      }
      return { traits: "", pleins: p };
    },
    function moire(cx, cy, R, h) { // anneaux ondulés qui se croisent
      var d = "";
      for (var r0 = R * 0.14; r0 < R; r0 += R * 0.045) {
        for (var j = 0; j <= 96; j++) { var b = j / 96 * 2 * Math.PI, r = r0 * (1 + 0.07 * Math.sin(b * 7 + r0 / R * 40 + h)); d += (j ? "L" : "M") + f1(cx + Math.cos(b) * r) + "," + f1(cy + Math.sin(b) * r); }
      }
      return { traits: d, pleins: "" };
    },
    function sierpinski(cx, cy, R, h) { // triangle de Sierpinski
      var d = "";
      function tri(x1, y1, x2, y2, x3, y3, n) {
        if (n === 0) { d += "M" + f1(x1) + "," + f1(y1) + "L" + f1(x2) + "," + f1(y2) + "L" + f1(x3) + "," + f1(y3) + "Z"; return; }
        var ax = (x1 + x2) / 2, ay = (y1 + y2) / 2, bx = (x1 + x3) / 2, by = (y1 + y3) / 2, cx2 = (x2 + x3) / 2, cy2 = (y2 + y3) / 2;
        tri(x1, y1, ax, ay, bx, by, n - 1); tri(ax, ay, x2, y2, cx2, cy2, n - 1); tri(bx, by, cx2, cy2, x3, y3, n - 1);
      }
      for (var s = 0; s < 2; s++) {
        var r = R * (s ? 0.62 : 1.05), rot = h - Math.PI / 2 + s * Math.PI;
        var P = [0, 1, 2].map(function (k) { return [cx + Math.cos(rot + k * 2 * Math.PI / 3) * r, cy + Math.sin(rot + k * 2 * Math.PI / 3) * r]; });
        tri(P[0][0], P[0][1], P[1][0], P[1][1], P[2][0], P[2][1], s ? 4 : 5);
      }
      return { traits: d, pleins: "" };
    },
    function spirale(cx, cy, R, h) { // spirale logarithmique à plusieurs bras
      var d = "";
      for (var bras = 0; bras < 8; bras++) {
        for (var j = 0; j < 400; j++) { var th = j * 0.06, r = R * 0.01 * Math.exp(0.16 * th); if (r > R) break; var b = th + bras * Math.PI / 4 + h; d += (j ? "L" : "M") + f1(cx + Math.cos(b) * r) + "," + f1(cy + Math.sin(b) * r); }
      }
      return { traits: d, pleins: "" };
    },
    function tunnel(cx, cy, R, h) { // tunnel de triangles tournants
      var d = "";
      for (var k = 0, r = R * 1.1; k < 30 && r > 2; k++, r *= 0.9) d += poly(cx, cy, r, 3, h + k * 0.19);
      return { traits: d, pleins: "" };
    },
    function tapis(cx, cy, R) { // tapis de Sierpinski
      var p = "", t = R * 1.3;
      function carre(x, y, c) { p += "M" + f1(x) + "," + f1(y) + "h" + f1(c) + "v" + f1(c) + "h" + f1(-c) + "Z"; }
      function rec(x, y, c, n) {
        if (n === 0 || c < 4) return;
        var u = c / 3; carre(x + u, y + u, u);
        for (var a = 0; a < 3; a++) for (var b = 0; b < 3; b++) if (a !== 1 || b !== 1) rec(x + a * u, y + b * u, u, n - 1);
      }
      rec(cx - t / 2, cy - t / 2, t, 4);
      return { traits: "M" + f1(cx - t / 2) + "," + f1(cy - t / 2) + "h" + f1(t) + "v" + f1(t) + "h" + f1(-t) + "Z", pleins: p };
    },
    function scie(cx, cy, R, h) { // anneaux en dents de scie
      var d = "";
      for (var r0 = R * 0.16; r0 < R; r0 += R * 0.06) {
        for (var j = 0; j <= 120; j++) { var b = j / 120 * 2 * Math.PI + h, r = r0 + ((j % 4) - 1.5) * R * 0.008 * (r0 / R * 5); d += (j ? "L" : "M") + f1(cx + Math.cos(b) * r) + "," + f1(cy + Math.sin(b) * r); }
      }
      return { traits: d, pleins: "" };
    },
  ];

  /** Un nombre stable tiré d'un texte (0 à 1) */
  function hasardDe(texte) { return graine(texte)(); }

  /** Le glyphe d'une technique : une fractale de polygones qui tournent en se resserrant */
  function glyphe(cx, cy, r, cotes, torsion, rot) {
    var ext = poly(cx, cy, r, cotes, rot), int = "";
    for (var j = 1; j < 7; j++) int += poly(cx, cy, r * Math.pow(0.8, j), cotes, rot + j * torsion * (j % 2 ? 1 : -1));
    return { ext: ext, int: int };
  }
  function cotesDe(couleur) { return 3 + ((couleur - 1) % 5); }

  /** Petit glyphe autonome (fiche, liste) */
  function glypheSvg(id, couleur, classe) {
    var h = hasardDe(id), g = glyphe(20, 20, 17, cotesDe(couleur), 0.2 + h * 0.5, -Math.PI / 2 + h);
    return '<svg class="glyphe ' + (classe || "") + '" viewBox="0 0 40 40" aria-hidden="true"><g class="c-tourne"><path class="c-glyphe-ext" d="' + g.ext + '"/><path class="c-glyphe-int" d="' + g.int + '"/></g></svg>';
  }

  /** La grande fractale en fond de carte, autour de laquelle gravitent les nuages */
  function fondCarte(L) {
    var cx = L.x + L.l / 2, cy = L.y + L.h / 2, R = Math.max(L.l, L.h) * 0.62, d = "";
    for (var j = 0; j < 40; j++) { var r = R * Math.pow(0.91, j); if (r < 8) break; d += poly(cx, cy, r, 6, j * 0.17); }
    return '<path class="c-fond-fractale" d="' + d + '"/>';
  }

  /** Point au bord d'une étoile, pour que les flèches ne rentrent pas dedans */
  function bord(de, vers, marge) {
    var dx = vers.x - de.x, dy = vers.y - de.y, d = Math.hypot(dx, dy) || 1;
    return { x: de.x + (dx / d) * marge, y: de.y + (dy / d) * marge };
  }

  function dessiner(zone, D, P, options) {
    var L = disposer(D);
    var svg = '<svg class="constellation" viewBox="' + [L.x, L.y, L.l, L.h].map(Math.round).join(" ") + '" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Carte des techniques">';
    svg += "<defs>";
    svg += '<radialGradient id="c-vignette"><stop offset="0%" stop-color="var(--fond)" stop-opacity=".7"/><stop offset="35%" stop-color="var(--fond)" stop-opacity=".1"/>' +
      '<stop offset="75%" stop-color="var(--fond)" stop-opacity="0"/><stop offset="100%" stop-color="var(--fond)" stop-opacity="1"/></radialGradient>';
    svg += '<radialGradient id="c-fond-fondu"><stop offset="0%" stop-color="var(--fond)" stop-opacity="0"/><stop offset="100%" stop-color="var(--fond)" stop-opacity=".9"/></radialGradient>';
    L.nuages.forEach(function (n, i) {
      svg += '<clipPath id="c-clip-' + i + '"><circle cx="' + f1(n.x) + '" cy="' + f1(n.y) + '" r="' + f1(n.r + 24) + '"/></clipPath>';
    });
    svg += '<marker id="c-pointe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="c-pointe"/></marker>';
    svg += "</defs>";
    svg += fondCarte(L);

    // Nuages
    L.nuages.forEach(function (n, i) {
      var b = n.branche, R = n.r + 24, m = MOTIFS[(b.couleur - 1) % MOTIFS.length](n.x, n.y, R, hasardDe(b.nom) * Math.PI);
      svg += '<g class="c-nuage" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
        '<g clip-path="url(#c-clip-' + i + ')">' +
        (m.pleins ? '<path class="c-motif-plein" d="' + m.pleins + '"/>' : "") +
        (m.traits ? '<path class="c-motif" d="' + m.traits + '"/>' : "") +
        '<circle cx="' + f1(n.x) + '" cy="' + f1(n.y) + '" r="' + f1(R) + '" fill="url(#c-vignette)"/></g>' +
        '<circle class="c-nuage-bord" cx="' + f1(n.x) + '" cy="' + f1(n.y) + '" r="' + f1(R) + '"/>' +
        '<text class="c-nuage-nom" x="' + f1(n.x) + '" y="' + f1(n.y - R - 12) + '" text-anchor="middle">' + echapper(b.nom) + (b.depart ? " ✦" : "") + "</text></g>";
    });

    // Liens
    L.liens.forEach(function (l) {
      var a = L.pos[l[0]], c = L.pos[l[1]];
      var depart = bord(a, c, RAYON + 4), arrivee = bord(c, a, RAYON + (l[2] === 1 ? 7 : 4));
      var mx = (depart.x + arrivee.x) / 2, my = (depart.y + arrivee.y) / 2;
      var dx = arrivee.x - depart.x, dy = arrivee.y - depart.y, courbe = 0.12;
      var cx = mx - dy * courbe, cy = my + dx * courbe;
      var fleche = l[2] === 1;
      var actif = fleche ? P.estFait(l[0]) : P.estFait(l[0]) && P.estFait(l[1]);
      var sous = L.estFille(l[0]) || L.estFille(l[1]);
      svg += '<path class="c-lien' + (fleche ? " c-fleche" : " c-voir-aussi") + (actif ? " c-actif" : "") + (sous ? " c-sous" : "") + '" data-a="' + echapper(l[0]) + '" data-b="' + echapper(l[1]) + '" d="M' + depart.x.toFixed(1) + "," + depart.y.toFixed(1) +
        " Q" + cx.toFixed(1) + "," + cy.toFixed(1) + " " + arrivee.x.toFixed(1) + "," + arrivee.y.toFixed(1) + '"' + (fleche ? ' marker-end="url(#c-pointe)"' : "") + "/>";
    });

    // Étoiles
    D.branches.forEach(function (b) {
      // Les mères d'abord (avec leur orbite), les filles ensuite, par-dessus
      b.noeuds.filter(function (id) { return !D.noeuds[id].parent; }).concat(b.noeuds.filter(function (id) { return !!D.noeuds[id].parent; })).forEach(function (id) {
        var n = D.noeuds[id], p = L.pos[id], fait = P.estFait(id);
        var fille = !!n.parent, enf = n.enfants || [];
        if (fille) { svg += etoileFille(id, n, p, b, fait); return; }
        var classes = "c-noeud" + (enf.length ? " c-mere" : "") + (fait ? " est-fait" : "") + (n.bientot ? " est-bientot" : "") + (id === options.depart ? " est-depart" : "") + (id === options.dernier ? " est-dernier" : "");
        var ls = lignes(n.titre), h = hasardDe(id);
        var gl = glyphe(p.x, p.y, RAYON + 5, cotesDe(b.couleur), 0.2 + h * 0.5, -Math.PI / 2 + h);
        svg += '<a class="' + classes + '" href="#/n/' + encodeURIComponent(id) + '" data-id="' + echapper(id) + '" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
          "<title>" + echapper(n.titre) + (fait ? " (fait)" : n.bientot ? " (bientôt)" : "") + "</title>" +
          (id === options.depart && !fait ? '<circle class="c-depart" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (RAYON + 7) + '"/>' : "") +
          (id === options.dernier ? '<circle class="c-dernier" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (RAYON + 7) + '"/>' : "") +
          '<circle class="c-zone" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="' + (RAYON + 8) + '"/>' +
          (enf.length ? '<circle class="c-orbite" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="' + ORBITE + '"/>' +
            '<text class="c-badge" x="' + f1(p.x + RAYON + 8) + '" y="' + f1(p.y - RAYON - 4) + '">+' + enf.length + "</text>" : "") +
          '<g class="c-tourne" style="transform-origin: ' + f1(p.x) + "px " + f1(p.y) + 'px; animation-delay: -' + (hasardDe(id) * 60).toFixed(1) + 's">' +
          '<path class="c-glyphe-ext" d="' + gl.ext + '"/><path class="c-glyphe-int" d="' + gl.int + '"/></g>' +
          '<text class="c-titre" x="' + p.x.toFixed(1) + '" y="' + (p.y + RAYON + 20).toFixed(1) + '" text-anchor="middle">' +
          ls.map(function (t, i) { return '<tspan x="' + p.x.toFixed(1) + '" dy="' + (i ? 15 : 0) + '">' + echapper(t) + "</tspan>"; }).join("") + "</text></a>";
      });
    });
    svg += "</svg>";

    function etoileFille(id, n, p, b, fait) {
      var h = hasardDe(id), gl = glyphe(p.x, p.y, 8, cotesDe(b.couleur), 0.2 + h * 0.5, -Math.PI / 2 + h);
      return '<a class="c-noeud c-fille' + (fait ? " est-fait" : "") + (n.bientot ? " est-bientot" : "") + '" href="#/n/' + encodeURIComponent(id) + '" data-id="' + echapper(id) + '" tabindex="-1" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
        "<title>" + echapper(n.titre) + (fait ? " (fait)" : n.bientot ? " (bientôt)" : "") + "</title>" +
        '<circle class="c-zone" cx="' + f1(p.x) + '" cy="' + f1(p.y) + '" r="13"/>' +
        '<g class="c-tourne" style="transform-origin: ' + f1(p.x) + "px " + f1(p.y) + 'px; animation-delay: -' + (h * 60).toFixed(1) + 's">' +
        '<path class="c-glyphe-ext" d="' + gl.ext + '"/><path class="c-glyphe-int" d="' + gl.int + '"/></g>' +
        '<text class="c-titre c-titre-fille" x="' + f1(p.x) + '" y="' + f1(p.y + 17) + '" text-anchor="middle">' + echapper(n.titre) + "</text></a>";
    }
    var outils = '<div class="carte-outils">' +
      '<button type="button" data-carte="plus" title="Zoomer" aria-label="Zoomer">+</button>' +
      '<button type="button" data-carte="moins" title="Dézoomer" aria-label="Dézoomer">−</button>' +
      '<button type="button" data-carte="tout" title="Tout voir" aria-label="Tout voir">⤢</button>' +
      '<button type="button" data-carte="plein" title="Plein écran" aria-label="Plein écran">⛶</button></div>';
    var aide = '<p class="carte-aide">Glisse pour te déplacer · molette ou pincement pour zoomer</p>';
    var allerA = '<div class="carte-aller"><span>Aller à :</span>' + L.nuages.map(function (n, i) {
      return '<button type="button" data-nuage="' + i + '" style="--couleur-branche: var(--branche-' + n.branche.couleur + ')">' + echapper(n.branche.nom) + "</button>";
    }).join("") + "</div>";
    zone.innerHTML = '<div class="carte" tabindex="0" aria-label="Carte des techniques : flèches pour se déplacer, + et − pour zoomer">' + svg + outils + aide + "</div>" + allerA;
    var nav = naviguer(zone, L);

    // Survol : on allume l'étoile, ses voisines et leurs liens, le reste s'estompe
    var racine = zone.querySelector("svg");
    function allumer(id) {
      racine.classList.add("a-un-focus");
      var voisins = {};
      voisins[id] = true;
      racine.querySelectorAll(".c-lien").forEach(function (l) {
        var lie = l.getAttribute("data-a") === id || l.getAttribute("data-b") === id;
        l.classList.toggle("est-lie", lie);
        if (lie) { voisins[l.getAttribute("data-a")] = true; voisins[l.getAttribute("data-b")] = true; }
      });
      racine.querySelectorAll(".c-noeud").forEach(function (n) { n.classList.toggle("est-lie", !!voisins[n.getAttribute("data-id")]); });
    }
    function eteindre() {
      racine.classList.remove("a-un-focus");
    }
    racine.querySelectorAll(".c-noeud").forEach(function (n) {
      n.addEventListener("mouseenter", function () { allumer(n.getAttribute("data-id")); });
      n.addEventListener("focus", function () { allumer(n.getAttribute("data-id")); });
      n.addEventListener("mouseleave", eteindre);
      n.addEventListener("blur", eteindre);
    });
    // Clic sur une sous-catégorie fermée : on zoome dedans au lieu d'ouvrir la fiche
    racine.querySelectorAll(".c-mere").forEach(function (m) {
      m.addEventListener("click", function (e) {
        if (racine.classList.contains("zoom-proche")) return;
        e.preventDefault();
        var p = L.pos[m.getAttribute("data-id")];
        nav.cadrer(p.x, p.y, ORBITE + 80);
      });
    });
  }

  // ------------------------------------------------------------------
  // Navigation dans la carte : glisser, zoomer (molette, pincement, boutons), plein écran.
  // La vue est gardée en mémoire tant que la page est ouverte.
  // ------------------------------------------------------------------
  var vue = null;

  // Le doigt ou la souris peut sortir de la carte : on les suit sur toute la fenêtre.
  // Posé une seule fois, pour la carte affichée (elle est redessinée à chaque visite).
  var gestes = null; // { bouger, lacher } de la carte affichée
  window.addEventListener("pointermove", function (e) { if (gestes) gestes.bouger(e); });
  window.addEventListener("pointerup", function (e) { if (gestes) gestes.lacher(e); });
  window.addEventListener("pointercancel", function (e) { if (gestes) gestes.lacher(e); });

  function naviguer(zone, L) {
    var carte = zone.querySelector(".carte");
    var svg = carte.querySelector("svg");
    var v;

    function cadre() { return svg.getBoundingClientRect(); }
    function rapport() { var r = cadre(); return r.width ? r.height / r.width : 0.6; }
    function ajuster(x, y, l, h, marge) {
      marge = marge || 1;
      var w = Math.max(l, h / rapport()) * marge;
      return { x: x + l / 2 - w / 2, y: y + h / 2 - (w * rapport()) / 2, w: w };
    }
    function toutVoir() { v = ajuster(L.x, L.y, L.l, L.h, 1); appliquer(); }
    function limites() { return { min: 180, max: Math.max(L.l, L.h / rapport()) * 1.6 }; }
    function appliquer() {
      var r = cadre();
      if (!r.width) return;
      var lim = limites();
      v.w = Math.min(lim.max, Math.max(lim.min, v.w));
      svg.setAttribute("viewBox", [v.x, v.y, v.w, v.w * rapport()].map(function (n) { return n.toFixed(1); }).join(" "));
      var echelle = r.width / v.w;
      svg.classList.toggle("zoom-loin", echelle < 0.5);
      var proche = v.w <= VUE_PROCHE;
      svg.classList.toggle("zoom-proche", proche);
      svg.querySelectorAll(".c-fille").forEach(function (a) { if (proche) a.removeAttribute("tabindex"); else a.setAttribute("tabindex", "-1"); });
      vue = { x: v.x, y: v.y, w: v.w, signature: L.signature };
    }
    function zoomer(facteur, cx, cy) {
      var r = cadre();
      var px = cx == null ? r.width / 2 : cx - r.left, py = cy == null ? r.height / 2 : cy - r.top;
      var k = v.w / r.width, sx = v.x + px * k, sy = v.y + py * k;
      var lim = limites();
      var nw = Math.min(lim.max, Math.max(lim.min, v.w / facteur)), nk = nw / r.width;
      v = { x: sx - px * nk, y: sy - py * nk, w: nw };
      appliquer();
    }
    function deplacer(dx, dy) {
      var k = v.w / cadre().width;
      v.x -= dx * k; v.y -= dy * k;
      appliquer();
    }

    v = vue && vue.signature === L.signature ? { x: vue.x, y: vue.y, w: vue.w } : null;
    if (v) appliquer(); else toutVoir();

    // Molette
    svg.addEventListener("wheel", function (e) {
      e.preventDefault();
      zoomer(Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0016)), e.clientX, e.clientY);
    }, { passive: false });

    // Glisser (souris, doigt) et pincer (deux doigts)
    var pointeurs = {}, bouge = 0, ecartAvant = null, milieuAvant = null;
    function liste() { return Object.keys(pointeurs).map(function (k) { return pointeurs[k]; }); }
    svg.addEventListener("pointerdown", function (e) {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      pointeurs[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (liste().length === 1) bouge = 0;
      ecartAvant = null; milieuAvant = null;
      carte.classList.add("en-deplacement");
    });
    function bouger(e) {
      var p = pointeurs[e.pointerId];
      if (!p) return;
      var ps = liste();
      if (ps.length === 1) {
        bouge += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
        deplacer(e.clientX - p.x, e.clientY - p.y);
      }
      p.x = e.clientX; p.y = e.clientY;
      if (ps.length === 2) {
        bouge += 10;
        var ecart = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
        var milieu = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
        if (ecartAvant) {
          deplacer(milieu.x - milieuAvant.x, milieu.y - milieuAvant.y);
          zoomer(ecart / ecartAvant, milieu.x, milieu.y);
        }
        ecartAvant = ecart; milieuAvant = milieu;
      }
    }
    function lacher(e) {
      if (!pointeurs[e.pointerId]) return;
      delete pointeurs[e.pointerId];
      ecartAvant = null; milieuAvant = null;
      if (!liste().length) carte.classList.remove("en-deplacement");
    }
    gestes = { bouger: bouger, lacher: lacher };
    // Après un glissé, le clic ne doit pas ouvrir la fiche (detail vaut 0 pour la touche Entrée : elle, oui)
    svg.addEventListener("click", function (e) {
      if (bouge > 8 && e.detail !== 0) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    svg.addEventListener("dblclick", function (e) { e.preventDefault(); zoomer(1.8, e.clientX, e.clientY); });

    // Boutons
    function pleinEcran(actif) {
      carte.classList.toggle("carte-plein-ecran", actif);
      document.body.classList.toggle("sans-defilement", actif);
      requestAnimationFrame(appliquer);
    }
    carte.querySelector(".carte-outils").addEventListener("click", function (e) {
      var b = e.target.closest("[data-carte]");
      if (!b) return;
      var a = b.getAttribute("data-carte");
      if (a === "plus") zoomer(1.4);
      else if (a === "moins") zoomer(1 / 1.4);
      else if (a === "tout") toutVoir();
      else if (a === "plein") pleinEcran(!carte.classList.contains("carte-plein-ecran"));
    });
    zone.querySelector(".carte-aller").addEventListener("click", function (e) {
      var b = e.target.closest("[data-nuage]");
      if (!b) return;
      var n = L.nuages[Number(b.getAttribute("data-nuage"))];
      v = ajuster(n.x - n.r, n.y - n.r - 30, n.r * 2, n.r * 2 + 30, 1.15);
      appliquer();
      carte.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });

    // Clavier
    carte.addEventListener("keydown", function (e) {
      var pas = 60;
      if (e.key === "ArrowLeft") deplacer(pas, 0);
      else if (e.key === "ArrowRight") deplacer(-pas, 0);
      else if (e.key === "ArrowUp") deplacer(0, pas);
      else if (e.key === "ArrowDown") deplacer(0, -pas);
      else if (e.key === "+" || e.key === "=") zoomer(1.3);
      else if (e.key === "-") zoomer(1 / 1.3);
      else if (e.key === "Escape" && carte.classList.contains("carte-plein-ecran")) pleinEcran(false);
      else return;
      e.preventDefault();
    });

    if (!window.__carteRedimension) {
      window.__carteRedimension = true;
      window.addEventListener("resize", function () { if (window.__carteAppliquer) window.__carteAppliquer(); });
    }
    window.__carteAppliquer = function () { if (document.body.contains(svg)) appliquer(); };
    return {
      cadrer: function (x, y, r) {
        v = ajuster(x - r, y - r, 2 * r, 2 * r, 1);
        v.w = Math.min(v.w, VUE_PROCHE);
        v.x = x - v.w / 2; v.y = y - (v.w * rapport()) / 2;
        appliquer();
      },
    };
  }

  window.Constellation = { dessiner: dessiner, glyphe: glypheSvg };
})();

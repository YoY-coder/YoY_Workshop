/* ======================================================================
   LA CONSTELLATION : les techniques en nuages (un nuage par thème),
   reliées seulement quand c'est utile :
   - flèche pleine = « conseillé de voir avant » (prerequis)
   - pointillés    = « voir aussi » (liens), sans ordre
   La disposition est calculée une fois, toujours la même pour un même contenu.
   ====================================================================== */
(function () {
  "use strict";

  var RAYON = 11;          // rayon d'une étoile
  var MARGE = 70;
  var cache = null;        // disposition déjà calculée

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
    var ids = Object.keys(D.noeuds);
    var signature = ids.join(",") + "|" + ids.map(function (id) { return D.noeuds[id].prerequis.join("+") + "/" + D.noeuds[id].voirAussi.join("+"); }).join(",");
    if (cache && cache.signature === signature) return cache;
    var hasard = graine(signature);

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
      var nv = n.branche.noeuds.map(function (id) { return D.noeuds[id].niveau; });
      niveauMoyen[n.branche.id] = nv.reduce(function (a, b) { return a + b; }, 0) / nv.length;
    });
    ids.forEach(function (id) {
      var n = nuageDe[id], noeud = D.noeuds[id];
      var decal = (noeud.niveau - niveauMoyen[n.branche.id]) * 95;
      pos[id] = { x: n.x + decal + (hasard() - 0.5) * 60, y: n.y + (hasard() - 0.5) * n.r * 1.1 + (noeud.niveau % 2 ? 40 : -40) };
    });
    var liens = [];
    ids.forEach(function (id) {
      D.noeuds[id].prerequis.forEach(function (p) { liens.push([p, id, 1]); });
      D.noeuds[id].voirAussi.forEach(function (v) { if (v < id) liens.push([v, id, 0.6]); });
    });
    for (var it = 0; it < 450; it++) {
      var chaleur = 1 - it / 450;
      ids.forEach(function (id, i) {
        var P1 = pos[id];
        for (var j = i + 1; j < ids.length; j++) {
          var P2 = pos[ids[j]], dx = P2.x - P1.x, dy = P2.y - P1.y, d = Math.hypot(dx, dy) || 0.1, min = 132;
          if (d < min) { var f = ((min - d) / d) * 0.5; P1.x -= dx * f; P1.y -= dy * f; P2.x += dx * f; P2.y += dy * f; }
        }
        var n = nuageDe[id], ex = n.x - P1.x, ey = n.y - P1.y, de = Math.hypot(ex, ey);
        var force = de > n.r ? 0.08 : 0.012;
        P1.x += ex * force; P1.y += ey * force;
      });
      liens.forEach(function (l) {
        var P1 = pos[l[0]], P2 = pos[l[1]], memeNuage = nuageDe[l[0]] === nuageDe[l[1]];
        var cible = memeNuage ? 140 : 260, k = (memeNuage ? 0.05 : 0.004) * l[2] * chaleur;
        var dx = P2.x - P1.x, dy = P2.y - P1.y, d = Math.hypot(dx, dy) || 0.1, f = ((d - cible) / d) * k;
        P1.x += dx * f; P1.y += dy * f; P2.x -= dx * f; P2.y -= dy * f;
        // Légère poussée vers la droite : ce qui vient avant se trouve plutôt à gauche
        if (l[2] === 1 && memeNuage && P2.x - P1.x < 90) { P1.x -= 2.5 * chaleur; P2.x += 2.5 * chaleur; }
      });
    }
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
    cache = { signature: signature, pos: pos, nuages: nuages, liens: liens, x: minX - MARGE, y: minY - MARGE, l: maxX - minX + 2 * MARGE, h: maxY - minY + 2 * MARGE };
    return cache;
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
    D.branches.forEach(function (b) {
      svg += '<radialGradient id="halo-' + b.id + '"><stop offset="0%" style="stop-color: var(--branche-' + b.couleur + '); stop-opacity: .16"/>' +
        '<stop offset="70%" style="stop-color: var(--branche-' + b.couleur + '); stop-opacity: .06"/><stop offset="100%" style="stop-color: var(--branche-' + b.couleur + '); stop-opacity: 0"/></radialGradient>';
    });
    svg += '<marker id="c-pointe" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="c-pointe"/></marker>';
    svg += "</defs>";

    // Nuages
    L.nuages.forEach(function (n) {
      var b = n.branche;
      svg += '<g class="c-nuage" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
        '<circle cx="' + n.x.toFixed(1) + '" cy="' + n.y.toFixed(1) + '" r="' + (n.r + 20).toFixed(1) + '" fill="url(#halo-' + b.id + ')"/>' +
        '<text class="c-nuage-nom" x="' + n.x.toFixed(1) + '" y="' + (n.y - n.r + 2).toFixed(1) + '" text-anchor="middle">' + echapper(b.nom) + (b.depart ? " ★" : "") + "</text></g>";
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
      svg += '<path class="c-lien' + (fleche ? " c-fleche" : " c-voir-aussi") + (actif ? " c-actif" : "") + '" data-a="' + echapper(l[0]) + '" data-b="' + echapper(l[1]) + '" d="M' + depart.x.toFixed(1) + "," + depart.y.toFixed(1) +
        " Q" + cx.toFixed(1) + "," + cy.toFixed(1) + " " + arrivee.x.toFixed(1) + "," + arrivee.y.toFixed(1) + '"' + (fleche ? ' marker-end="url(#c-pointe)"' : "") + "/>";
    });

    // Étoiles
    D.branches.forEach(function (b) {
      b.noeuds.forEach(function (id) {
        var n = D.noeuds[id], p = L.pos[id], fait = P.estFait(id);
        var classes = "c-noeud" + (fait ? " est-fait" : "") + (n.bientot ? " est-bientot" : "") + (id === options.depart ? " est-depart" : "") + (id === options.dernier ? " est-dernier" : "");
        var ls = lignes(n.titre);
        svg += '<a class="' + classes + '" href="#/n/' + encodeURIComponent(id) + '" data-id="' + echapper(id) + '" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
          "<title>" + echapper(n.titre) + (fait ? " (fait)" : n.bientot ? " (bientôt)" : "") + "</title>" +
          (id === options.depart && !fait ? '<circle class="c-depart" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (RAYON + 7) + '"/>' : "") +
          (id === options.dernier ? '<circle class="c-dernier" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (RAYON + 7) + '"/>' : "") +
          '<circle class="c-etoile" cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + RAYON + '"/>' +
          (fait ? '<text class="c-coche" x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle">✓</text>' : "") +
          '<text class="c-titre" x="' + p.x.toFixed(1) + '" y="' + (p.y + RAYON + 17).toFixed(1) + '" text-anchor="middle">' +
          ls.map(function (t, i) { return '<tspan x="' + p.x.toFixed(1) + '" dy="' + (i ? 15 : 0) + '">' + echapper(t) + "</tspan>"; }).join("") + "</text></a>";
      });
    });
    svg += "</svg>";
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
    naviguer(zone, L);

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
  }

  // ------------------------------------------------------------------
  // Navigation dans la carte : glisser, zoomer (molette, pincement, boutons), plein écran.
  // La vue est gardée en mémoire tant que la page est ouverte.
  // ------------------------------------------------------------------
  var vue = null;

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
    window.addEventListener("pointermove", function (e) {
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
    });
    function lacher(e) {
      if (!pointeurs[e.pointerId]) return;
      delete pointeurs[e.pointerId];
      ecartAvant = null; milieuAvant = null;
      if (!liste().length) carte.classList.remove("en-deplacement");
    }
    window.addEventListener("pointerup", lacher);
    window.addEventListener("pointercancel", lacher);
    // Après un glissé, le clic ne doit pas ouvrir la fiche
    svg.addEventListener("click", function (e) {
      if (bouge > 8) { e.preventDefault(); e.stopPropagation(); }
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
  }

  window.Constellation = { dessiner: dessiner };
})();

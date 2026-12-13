/* ======================================================================
   L'interface du site : arbre, liste, fiche, tip au hasard.
   Les données viennent de donnees.js (fabriqué à partir du dossier noeuds/),
   la progression passe uniquement par window.Progression (progression.js).
   ====================================================================== */
(function () {
  "use strict";

  var D = window.ARBRE;
  var P = window.Progression;
  var J = window.Jeu;
  var R = window.PageRoulette;
  var revisionEnAttente = null;
  var main = document.getElementById("contenu");
  var CLE_VUE = "arbre-competences:vue";

  var tousLesIds = D.branches.reduce(function (acc, b) { return acc.concat(b.noeuds); }, []);
  var depart = D.branches.length ? D.branches[0].noeuds.filter(function (id) { return D.noeuds[id].niveau === 0; })[0] || D.branches[0].noeuds[0] : null;

  // ------------------------------------------------------------------
  // Petits outils
  // ------------------------------------------------------------------
  function echapper(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lienNoeud(id) {
    return "#/n/" + encodeURIComponent(id);
  }
  function brancheDe(id) {
    var n = D.noeuds[id];
    for (var i = 0; i < D.branches.length; i++) if (D.branches[i].id === n.brancheId) return D.branches[i];
    return null;
  }
  function vueParDefaut() {
    var choisie = null;
    try { choisie = localStorage.getItem(CLE_VUE); } catch (e) { /* rien */ }
    if (choisie === "arbre" || choisie === "liste") return choisie;
    return window.matchMedia("(max-width: 760px)").matches ? "liste" : "arbre";
  }
  function choisirVue(v) {
    try { localStorage.setItem(CLE_VUE, v); } catch (e) { /* rien */ }
    afficher();
  }
  function lienDemande(titreFiche) {
    var d = D.site.demande;
    if (!d) return "";
    if (titreFiche && d.indexOf("mailto:") === 0) {
      return d.replace(/subject=([^&]*)/, function (_, s) {
        return "subject=" + s + encodeURIComponent(" (fiche : " + titreFiche + ")");
      });
    }
    return d;
  }

  // ------------------------------------------------------------------
  // Tip au hasard
  // ------------------------------------------------------------------
  function auHasard(seulementFaits) {
    var actuel = idCourant();
    var choix = (seulementFaits ? P.faits().filter(function (id) { return D.noeuds[id]; }) : tousLesIds.filter(function (id) { return !D.noeuds[id].bientot; }));
    if (!choix.length) choix = tousLesIds.slice();
    if (choix.length > 1) choix = choix.filter(function (id) { return id !== actuel; });
    var id = choix[Math.floor(Math.random() * choix.length)];
    if (!id) return;
    if (seulementFaits) revisionEnAttente = id;
    location.hash = lienNoeud(id);
  }

  // ------------------------------------------------------------------
  // Morceaux d'interface
  // ------------------------------------------------------------------
  function puce(id, avecBranche) {
    var n = D.noeuds[id];
    var b = brancheDe(id);
    var fait = P.estFait(id);
    return '<a class="puce' + (fait ? " est-fait" : "") + (n.bientot ? " est-bientot" : "") + '" href="' + lienNoeud(id) + '" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
      '<span class="puce-etat" aria-hidden="true">' + (fait ? "✓" : "") + "</span>" +
      '<span class="puce-texte"><span class="puce-titre">' + echapper(n.titre) + "</span>" +
      (avecBranche ? '<span class="puce-branche">' + echapper(b.nom) + "</span>" : "") +
      (fait ? '<span class="sr">(fait)</span>' : "") + (n.bientot ? '<span class="sr">(bientôt)</span>' : "") +
      "</span></a>";
  }

  function compteur() {
    var j = document.getElementById("jauge");
    if (!R.existe()) return;
    var s = J.stats(P.instantane(), D);
    j.hidden = false;
    j.title = "Niveau " + s.niveau + (s.titre ? " · " + s.titre : "") + " · " + s.xpNiveau + " / " + s.xpPourSuivant + " XP · " + s.tickets + " ticket(s)";
    j.innerHTML = '<span class="jauge-niveau">Niv. ' + s.niveau + '</span><span class="jauge-barre"><span style="width:' + Math.round((100 * s.xpNiveau) / s.xpPourSuivant) + '%"></span></span>' +
      '<span class="jauge-tickets' + (s.tickets ? " a-des-tickets" : "") + '">🎟 ' + s.tickets + "</span>";
  }

  // Petites bulles « +100 XP », « Niveau 3 ! »
  var statsPrecedentes = J.stats(P.instantane(), D);
  function bulle(texte, classe) {
    var zone = document.getElementById("toasts");
    var b = document.createElement("div");
    b.className = "toast" + (classe ? " " + classe : "");
    b.textContent = texte;
    zone.appendChild(b);
    setTimeout(function () { b.classList.add("toast-sortie"); }, 3200);
    setTimeout(function () { b.remove(); }, 3700);
  }
  function feterLesGains() {
    var s = J.stats(P.instantane(), D);
    var avant = statsPrecedentes;
    statsPrecedentes = s;
    if (!R.existe()) return;
    var gains = [];
    if (s.xp > avant.xp) gains.push("+" + (s.xp - avant.xp) + " XP");
    if (s.ticketsGagnes > avant.ticketsGagnes) gains.push("+" + (s.ticketsGagnes - avant.ticketsGagnes) + " 🎟");
    if (gains.length) bulle(gains.join("  ·  "));
    if (s.niveau > avant.niveau) bulle("Niveau " + s.niveau + (s.titre ? " : " + s.titre : "") + " !", "toast-niveau");
  }

  // ------------------------------------------------------------------
  // Page d'accueil
  // ------------------------------------------------------------------
  function pageAccueil() {
    var vue = vueParDefaut();
    var dernier = P.dernierVu();
    if (dernier && !D.noeuds[dernier]) dernier = null;
    var nbFaits = P.faits().filter(function (id) { return D.noeuds[id]; }).length;

    var html = '<section class="accueil">';
    if (D.site.sousTitre) html += '<p class="accroche">' + echapper(D.site.sousTitre) + "</p>";

    html += '<div class="raccourcis">';
    if (dernier) {
      html += '<a class="raccourci raccourci-principal" href="' + lienNoeud(dernier) + '"><span class="raccourci-titre">↩ Reprendre où j’en étais</span><span class="raccourci-detail">' + echapper(D.noeuds[dernier].titre) + "</span></a>";
    }
    if (depart && (!dernier || nbFaits === 0)) {
      html += '<a class="raccourci' + (dernier ? "" : " raccourci-principal") + '" href="' + lienNoeud(depart) + '"><span class="raccourci-titre">★ Nouveau ? Commence ici</span><span class="raccourci-detail">' + echapper(D.noeuds[depart].titre) + "</span></a>";
    }
    html += '<div class="raccourci raccourci-hasard"><span class="raccourci-titre">🎲 Tip au hasard</span>' +
      '<span class="raccourci-boutons"><button type="button" class="bouton bouton-discret" data-hasard="tous">N’importe lequel</button>' +
      '<button type="button" class="bouton bouton-discret" data-hasard="faits"' + (nbFaits ? "" : ' disabled title="Coche d’abord « je l’ai fait » sur au moins une fiche"') + ">Réviser un nœud fait</button></span></div>";
    html += "</div>";

    html += '<div class="barre-vue"><h1 class="titre-section">Les techniques</h1>' +
      '<div class="bascule" role="group" aria-label="Affichage">' +
      '<button type="button" data-vue="arbre" aria-pressed="' + (vue === "arbre") + '">Arbre</button>' +
      '<button type="button" data-vue="liste" aria-pressed="' + (vue === "liste") + '">Liste</button></div></div>';
    html += '<p class="legende"><span class="legende-item"><span class="pastille pastille-fait"></span>fait</span>' +
      '<span class="legende-item"><span class="pastille pastille-bientot"></span>bientôt</span>' +
      '<span class="legende-item"><span class="fleche-legende">→</span>conseillé de voir avant</span>' +
      '<span class="legende-item legende-compte">' + nbFaits + " / " + tousLesIds.length + " faites</span></p>";
    html += "</section>";
    html += vue === "arbre" ? '<section class="zone-arbre" id="zone-arbre"></section>' : vueListe();

    main.innerHTML = html;
    if (vue === "arbre") dessinerArbre(document.getElementById("zone-arbre"), dernier);
    document.title = D.site.nom;
  }

  function vueListe() {
    var html = '<section class="liste">';
    D.branches.forEach(function (b) {
      var faits = b.noeuds.filter(P.estFait).length;
      html += '<div class="liste-branche" style="--couleur-branche: var(--branche-' + b.couleur + ')">' +
        '<h2 class="liste-titre"><span>' + echapper(b.nom) + "</span>" + (b.depart ? '<span class="etiquette etiquette-depart">point de départ</span>' : "") +
        '<span class="liste-compte">' + faits + "/" + b.noeuds.length + "</span></h2><ol>";
      b.noeuds.forEach(function (id) {
        var n = D.noeuds[id];
        var avant = n.prerequis.map(function (p) { return D.noeuds[p].titre; });
        html += "<li>" + puce(id) + (avant.length ? '<span class="liste-avant">après : ' + echapper(avant.join(", ")) + "</span>" : "") + "</li>";
      });
      html += "</ol></div>";
    });
    return html + "</section>";
  }

  // ------------------------------------------------------------------
  // L'arbre : une ligne par branche, les colonnes suivent les prérequis
  // ------------------------------------------------------------------
  function dessinerArbre(zone, dernier) {
    var L = 158, H = 70, EX = 36, EY = 12, TITRE = 34, MARGE = 20, ENTRE = 26;
    var pos = {};
    var y = MARGE;
    var largeur = 0;
    var blocs = "";
    var etiquettes = "";

    D.branches.forEach(function (b) {
      var lignes = {};
      var hauteur = 1;
      b.noeuds.forEach(function (id) {
        var niv = D.noeuds[id].niveau;
        lignes[niv] = (lignes[niv] || 0) + 1;
        hauteur = Math.max(hauteur, lignes[niv]);
      });
      etiquettes += '<div class="arbre-branche" style="top:' + y + "px;left:" + MARGE + "px;--couleur-branche: var(--branche-" + b.couleur + ')">' +
        echapper(b.nom) + (b.depart ? ' <span class="etiquette etiquette-depart">point de départ</span>' : "") + "</div>";
      var rang = {};
      b.noeuds.forEach(function (id) {
        var niv = D.noeuds[id].niveau;
        rang[niv] = rang[niv] || 0;
        var x = MARGE + niv * (L + EX);
        var yy = y + TITRE + rang[niv] * (H + EY);
        rang[niv]++;
        pos[id] = { x: x, y: yy };
        largeur = Math.max(largeur, x + L + MARGE);
        var n = D.noeuds[id];
        var classes = "noeud" + (P.estFait(id) ? " est-fait" : "") + (n.bientot ? " est-bientot" : "") + (id === depart ? " est-depart" : "") + (id === dernier ? " est-dernier" : "");
        blocs += '<a class="' + classes + '" href="' + lienNoeud(id) + '" style="left:' + x + "px;top:" + yy + "px;width:" + L + "px;height:" + H + "px;--couleur-branche: var(--branche-" + b.couleur + ')">' +
          '<span class="noeud-titre">' + echapper(n.titre) + "</span>" +
          '<span class="noeud-etat">' + (P.estFait(id) ? "✓ fait" : n.bientot ? "bientôt" : id === depart ? "★ commencer ici" : "") + "</span></a>";
      });
      y += TITRE + hauteur * (H + EY) - EY + ENTRE;
    });
    var hauteurTotale = y - ENTRE + MARGE;

    var fleches = "";
    tousLesIds.forEach(function (id) {
      D.noeuds[id].prerequis.forEach(function (p) {
        var a = pos[p], c = pos[id];
        if (!a || !c) return;
        var x1 = a.x + L, y1 = a.y + H / 2, x2 = c.x - 7, y2 = c.y + H / 2;
        var dx = Math.max(24, (x2 - x1) / 2);
        var active = P.estFait(p);
        fleches += '<path class="fleche' + (active ? " fleche-active" : "") + '" d="M' + x1 + "," + y1 + " C" + (x1 + dx) + "," + y1 + " " + (x2 - dx) + "," + y2 + " " + x2 + "," + y2 + '" marker-end="url(#pointe' + (active ? "-active" : "") + ')"/>';
      });
    });

    zone.innerHTML = '<div class="arbre" style="width:' + largeur + "px;height:" + hauteurTotale + 'px">' +
      '<svg class="arbre-fleches" width="' + largeur + '" height="' + hauteurTotale + '" aria-hidden="true"><defs>' +
      '<marker id="pointe" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="pointe"/></marker>' +
      '<marker id="pointe-active" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="pointe pointe-active"/></marker>' +
      "</defs>" + fleches + "</svg>" + etiquettes + blocs + "</div>";
  }

  // ------------------------------------------------------------------
  // La fiche d'un nœud
  // ------------------------------------------------------------------
  function pageFiche(id) {
    var n = D.noeuds[id];
    if (!n) {
      main.innerHTML = '<section class="fiche"><h1>Fiche introuvable</h1><p>Ce nœud n’existe pas (ou plus). <a href="#/">Retour à l’arbre</a></p></section>';
      return;
    }
    var b = brancheDe(id);
    var fait = P.estFait(id);
    var manquants = n.prerequis.filter(function (p) { return !P.estFait(p); });

    var html = '<article class="fiche" style="--couleur-branche: var(--branche-' + b.couleur + ')">';
    html += '<nav class="fiche-nav"><a href="#/">← L’arbre</a><span class="fiche-branche">' + echapper(b.nom) + "</span></nav>";
    html += '<h1 class="fiche-titre">' + echapper(n.titre) + (n.bientot ? ' <span class="etiquette">bientôt</span>' : "") + "</h1>";

    if (manquants.length) {
      html += '<div class="alerte" role="note"><strong>Conseillé de voir avant :</strong> ' +
        manquants.map(function (p) { return '<a href="' + lienNoeud(p) + '">' + echapper(D.noeuds[p].titre) + "</a>"; }).join(", ") +
        ". Rien n’est bloqué, tu peux continuer ici.</div>";
    }

    html += '<label class="case-fait' + (fait ? " est-fait" : "") + '"><input type="checkbox" id="case-fait"' + (fait ? " checked" : "") + "> <span>Je l’ai fait</span></label>";

    if (n.video) {
      html += '<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(n.video.id) + "?rel=0" + (n.video.debut ? "&start=" + n.video.debut : "") +
        '" title="Vidéo : ' + echapper(n.titre) + '" loading="lazy" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
    } else {
      html += '<div class="video video-vide"><span>🎬 Vidéo bientôt</span></div>';
    }

    if (n.bientot) html += '<p class="fiche-bientot">Cette fiche arrive bientôt. En attendant, regarde les nœuds autour.</p>';
    if (n.tip) html += '<section class="bloc bloc-tip"><h2>Tip</h2><div class="texte">' + n.tip + "</div></section>";
    if (n.telechargements.length) {
      html += '<section class="bloc"><h2>À télécharger</h2><ul class="telechargements">' + n.telechargements.map(function (t) {
        // Lien direct (fichier du site, Dropbox, Google Drive) : le téléchargement démarre sans quitter la page.
        // Autre lien : il s'ouvre dans un nouvel onglet (signalé par ↗).
        var attributs = !t.externe ? " download" : t.direct ? "" : ' target="_blank" rel="noopener"';
        return '<li><a class="bouton bouton-discret" href="' + echapper(t.lien) + '"' + attributs + ">⬇ " + echapper(t.nom) +
          (t.dossier ? ' <span class="telechargement-detail">(.zip)</span>' : "") + (t.direct ? "" : " ↗") + "</a></li>";
      }).join("") + "</ul></section>";
    }
    if (n.exercice) {
      var exo = P.estExerciceFait(id);
      html += '<section class="bloc bloc-exercice"><h2>Exercice</h2><div class="texte">' + n.exercice + "</div>" +
        '<label class="case-fait case-exercice' + (exo ? " est-fait" : "") + '"><input type="checkbox" id="case-exercice"' + (exo ? " checked" : "") + "> <span>J’ai fait l’exercice</span></label></section>";
    }
    if (n.texte) html += '<section class="bloc"><div class="texte">' + n.texte + "</div></section>";
    var lies = packsDuNoeud(id);
    if (lies.length) {
      html += '<section class="bloc"><h2>Dans le ' + echapper(D.site.shopTitre) + "</h2>" + lies.map(function (p) {
        return '<div class="pack-mini"><div class="pack-mini-entete"><a href="#/shop" class="pack-mini-titre">' + echapper(p.titre) + '</a> <span class="etiquette' + (p.gratuit ? " etiquette-gratuit" : "") + '">' + echapper(p.prix) + '</span></div><div class="pack-boutons">' + boutonsPack(p) + "</div></div>";
      }).join("") + "</section>";
    }

    html += '<div class="voisins">';
    html += '<section class="voisins-colonne"><h2>Avant</h2>' + (n.prerequis.length ? n.prerequis.map(function (p) { return puce(p, D.noeuds[p].brancheId !== n.brancheId); }).join("") : '<p class="vide">Aucun prérequis : on peut commencer par ici.</p>') + "</section>";
    html += '<section class="voisins-colonne"><h2>Ensuite</h2>' + (n.suivants.length ? n.suivants.map(function (s) { return puce(s, D.noeuds[s].brancheId !== n.brancheId); }).join("") : '<p class="vide">Pas de suite pour l’instant.</p>') + "</section>";
    html += "</div>";

    html += '<div class="fiche-bas"><button type="button" class="bouton bouton-discret" data-hasard="tous">🎲 Une autre au hasard</button>';
    var d = lienDemande(n.titre);
    if (d) html += '<a class="lien-discret" href="' + echapper(d) + '" target="_blank" rel="noopener">Il manque quelque chose sur cette fiche ?</a>';
    html += "</div></article>";

    main.innerHTML = html;
    document.title = n.titre + " · " + D.site.nom;
    document.getElementById("case-fait").addEventListener("change", function (ev) {
      P.marquer(id, ev.target.checked);
    });
    var caseExo = document.getElementById("case-exercice");
    if (caseExo) caseExo.addEventListener("change", function (ev) { P.marquerExercice(id, ev.target.checked); });
    P.noterVisite(id);
    if (revisionEnAttente === id) {
      revisionEnAttente = null;
      if (P.estFait(id)) P.noterRevision();
    }
  }

  // ------------------------------------------------------------------
  // Le Shop : un fichier par pack dans le dossier shop/
  // ------------------------------------------------------------------
  var packs = D.packs || [];

  function boutonsPack(p) {
    var html = "";
    if (p.telechargement) {
      var t = p.telechargement;
      var attributs = t.local ? " download" : t.direct ? "" : ' target="_blank" rel="noopener"';
      html += '<a class="bouton bouton-accent" href="' + echapper(t.lien) + '"' + attributs + ">⬇ " + (p.gratuit ? "Télécharger gratuitement" : "Télécharger") +
        (t.dossier ? ' <span class="telechargement-detail">(.zip)</span>' : "") + (t.direct ? "" : " ↗") + "</a>";
    }
    if (p.gumroad) {
      html += '<a class="bouton bouton-discret" href="' + echapper(p.gumroad) + '" target="_blank" rel="noopener">' +
        (p.telechargement ? "♥ Soutenir sur Gumroad" : p.gratuit ? "Récupérer sur Gumroad" : "Acheter sur Gumroad") + " ↗</a>";
    }
    return html;
  }

  function pageShop() {
    var html = '<section class="shop"><h1 class="titre-section">' + echapper(D.site.shopTitre) + "</h1>";
    if (D.site.shopIntro) html += '<p class="accroche">' + echapper(D.site.shopIntro) + "</p>";
    if (!packs.length) html += '<p class="vide">Rien pour l’instant, reviens bientôt.</p>';
    html += '<div class="packs">';
    packs.forEach(function (p) {
      html += '<article class="pack" id="pack-' + echapper(p.id) + '">' +
        (p.image ? '<img class="pack-image" src="' + echapper(p.image) + '" alt="" loading="lazy">' : '<div class="pack-image pack-image-vide" aria-hidden="true">♫</div>') +
        '<div class="pack-corps"><div class="pack-entete"><h2 class="pack-titre">' + echapper(p.titre) + "</h2>" +
        '<span class="etiquette' + (p.gratuit ? " etiquette-gratuit" : "") + '">' + echapper(p.prix) + "</span></div>" +
        (p.details ? '<p class="pack-details">' + echapper(p.details) + "</p>" : "") +
        (p.description ? '<div class="texte pack-description">' + p.description + "</div>" : "") +
        (p.noeuds.length ? '<p class="pack-noeuds">Va avec : ' + p.noeuds.map(function (id) { return '<a href="' + lienNoeud(id) + '">' + echapper(D.noeuds[id].titre) + "</a>"; }).join(", ") + "</p>" : "") +
        '<div class="pack-boutons">' + boutonsPack(p) + "</div></div></article>";
    });
    html += "</div></section>";
    main.innerHTML = html;
    document.title = D.site.shopTitre + " · " + D.site.nom;
  }

  function packsDuNoeud(id) {
    return packs.filter(function (p) { return p.noeuds.indexOf(id) !== -1; });
  }

  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------
  function idCourant() {
    var m = location.hash.match(/^#\/n\/(.+)$/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  var pageAffichee = null;
  function afficher() {
    var id = idCourant();
    var estShop = /^#\/shop\/?$/.test(location.hash);
    var estRoulette = /^#\/roulette\/?$/.test(location.hash) && R.existe();
    var cle = id ? "n:" + id : estShop ? "shop" : estRoulette ? "roulette" : "accueil";
    var memePage = cle === pageAffichee;
    var defilement = window.scrollY;
    var zone = document.getElementById("zone-arbre");
    var defilementArbre = zone ? zone.scrollLeft : 0;
    if (id) pageFiche(id);
    else if (estShop) pageShop();
    else if (estRoulette) R.afficher(main);
    else pageAccueil();
    document.getElementById("onglet-shop").classList.toggle("est-actif", estShop);
    document.getElementById("onglet-roulette").classList.toggle("est-actif", estRoulette);
    document.getElementById("onglet-arbre").classList.toggle("est-actif", !estShop && !estRoulette);
    compteur();
    if (memePage) {
      window.scrollTo(0, defilement);
      var z = document.getElementById("zone-arbre");
      if (z) z.scrollLeft = defilementArbre;
    } else {
      window.scrollTo(0, 0);
      if (pageAffichee !== null) main.focus({ preventScroll: true });
    }
    pageAffichee = cle;
  }

  document.addEventListener("click", function (ev) {
    var h = ev.target.closest("[data-hasard]");
    if (h) return auHasard(h.getAttribute("data-hasard") === "faits");
    var v = ev.target.closest("[data-vue]");
    if (v) return choisirVue(v.getAttribute("data-vue"));
  });
  document.getElementById("bouton-hasard").addEventListener("click", function () { auHasard(false); });
  document.getElementById("bouton-zero").addEventListener("click", function () {
    if (window.confirm("Effacer toutes les cases « je l’ai fait » et le dernier nœud consulté ?")) P.toutEffacer();
  });

  var ongletShop = document.getElementById("onglet-shop");
  if (packs.length) {
    ongletShop.textContent = D.site.shopTitre;
    ongletShop.hidden = false;
    document.getElementById("onglet-arbre").hidden = false;
  }
  var ongletRoulette = document.getElementById("onglet-roulette");
  if (R.existe()) {
    ongletRoulette.textContent = "🎟 " + D.site.rouletteTitre;
    ongletRoulette.hidden = false;
    document.getElementById("onglet-arbre").hidden = false;
  }

  var demande = document.getElementById("lien-demande");
  if (D.site.demande) {
    demande.href = D.site.demande;
    demande.textContent = "💬 " + D.site.texteDemande;
    demande.hidden = false;
  }

  window.addEventListener("hashchange", afficher);
  P.abonner(function () {
    feterLesGains();
    compteur();
    // Pendant le tirage, la page Roulette gère elle-même son affichage
    if (R.enCours()) return;
    // On ne redessine pas la fiche pendant qu'on coche (la vidéo continuerait de jouer)
    var c = document.getElementById("case-fait");
    if (c && idCourant()) {
      var id = idCourant();
      c.checked = P.estFait(id);
      c.parentNode.classList.toggle("est-fait", c.checked);
      var e = document.getElementById("case-exercice");
      if (e) {
        e.checked = P.estExerciceFait(id);
        e.parentNode.classList.toggle("est-fait", e.checked);
      }
      return;
    }
    afficher();
  });
  afficher();
})();

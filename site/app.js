/* ======================================================================
   L'interface du site : arbre, liste, fiche, tip au hasard.
   Les données viennent de donnees.js (fabriqué à partir du dossier noeuds/),
   la progression passe uniquement par window.Progression (progression.js).
   ====================================================================== */
(function () {
  "use strict";

  var D = window.ARBRE;
  // Page seule (ex. la Toolbox partagée à part) : pas de menu, pas d'accès au reste du site
  var SEULE = window.PAGE_SEULE || null;
  var P = window.Progression;
  var J = window.Jeu;
  var R = window.PageRoulette;
  var revisionEnAttente = null;
  var main = document.getElementById("contenu");
  var CLE_VUE = "arbre-competences:vue";
  // Sans prototype : une adresse comme #/n/constructor donne bien « Fiche introuvable »
  D.noeuds = Object.assign(Object.create(null), D.noeuds);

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
    if (choisie === "carte" || choisie === "liste") return choisie;
    return window.matchMedia("(max-width: 760px)").matches ? "liste" : "carte";
  }
  function choisirVue(v) {
    try { localStorage.setItem(CLE_VUE, v); } catch (e) { /* rien */ }
    afficher();
  }
  function lienTag(t) {
    return "#/recherche/" + encodeURIComponent(t);
  }
  function listeTags(tags) {
    return tags.map(function (t) { return '<a class="tag" href="' + lienTag(t.tag || t) + '">#' + echapper(t.tag || t) + (t.nombre ? ' <span class="tag-nombre">' + t.nombre + "</span>" : "") + "</a>"; }).join("");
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
      window.Constellation.glyphe(id, b.couleur, "puce-etat") +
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
      '<span class="jauge-tickets' + (s.tickets ? " a-des-tickets" : "") + '">◈ ' + s.tickets + "</span>";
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
    if (s.ticketsGagnes > avant.ticketsGagnes) gains.push("+" + (s.ticketsGagnes - avant.ticketsGagnes) + " ◈");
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
      html += '<a class="raccourci' + (dernier ? "" : " raccourci-principal") + '" href="' + lienNoeud(depart) + '"><span class="raccourci-titre">✦ Nouveau ? Commence ici</span><span class="raccourci-detail">' + echapper(D.noeuds[depart].titre) + "</span></a>";
    }
    html += '<div class="raccourci raccourci-hasard"><span class="raccourci-titre">↯ Tip au hasard</span>' +
      '<span class="raccourci-boutons"><button type="button" class="bouton bouton-discret" data-hasard="tous">N’importe lequel</button>' +
      '<button type="button" class="bouton bouton-discret" data-hasard="faits"' + (nbFaits ? "" : ' disabled title="Coche d’abord « je l’ai fait » sur au moins une fiche"') + ">Réviser un nœud fait</button></span></div>";
    html += "</div>";

    html += '<div class="barre-vue"><h1 class="titre-section">Les techniques</h1>' +
      '<div class="bascule" role="group" aria-label="Affichage">' +
      '<button type="button" data-vue="carte" aria-pressed="' + (vue === "carte") + '">Constellation</button>' +
      '<button type="button" data-vue="liste" aria-pressed="' + (vue === "liste") + '">Liste</button></div></div>';
    html += '<p class="legende"><span class="legende-item"><span class="pastille pastille-fait"></span>fait</span>' +
      '<span class="legende-item"><span class="pastille pastille-bientot"></span>bientôt</span>' +
      '<span class="legende-item"><span class="fleche-legende">→</span>conseillé de voir avant</span>' +
      '<span class="legende-item"><span class="fleche-legende">┄</span>voir aussi</span>' +
      '<span class="legende-item legende-compte">' + nbFaits + " / " + tousLesIds.length + " faites</span></p>";
    html += "</section>";
    html += vue === "carte" ? '<section class="zone-arbre" id="zone-arbre"></section>' : vueListe();

    main.innerHTML = html;
    if (vue === "carte") window.Constellation.dessiner(document.getElementById("zone-arbre"), D, P, { depart: depart, dernier: dernier });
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
        if (n.parent) return; // affichée sous sa sous-catégorie
        var avant = n.prerequis.map(function (p) { return D.noeuds[p].titre; });
        html += "<li>" + puce(id) + (avant.length ? '<span class="liste-avant">après : ' + echapper(avant.join(", ")) + "</span>" : "") +
          ((n.enfants || []).length ? '<ol class="liste-sous">' + n.enfants.map(function (e) { return "<li>" + puce(e) + "</li>"; }).join("") + "</ol>" : "") + "</li>";
      });
      html += "</ol></div>";
    });
    return html + "</section>";
  }

  // ------------------------------------------------------------------
  // La fiche d'un nœud
  // ------------------------------------------------------------------
  function pageFiche(id) {
    var n = D.noeuds[id];
    if (!n) {
      main.innerHTML = '<section class="fiche"><h1>Fiche introuvable</h1><p>Ce nœud n’existe pas (ou plus). <a href="#/">Retour aux techniques</a></p></section>';
      return;
    }
    var b = brancheDe(id);
    var fait = P.estFait(id);
    var manquants = n.prerequis.filter(function (p) { return !P.estFait(p); });

    var html = '<article class="fiche" style="--couleur-branche: var(--branche-' + b.couleur + ')">';
    html += '<nav class="fiche-nav"><a href="#/">← Toutes les techniques</a><span class="fiche-branche">' + echapper(b.nom) +
      (n.parent ? ' › <a class="fiche-nav-mere" href="' + lienNoeud(n.parent) + '">' + echapper(D.noeuds[n.parent].titre) + "</a>" : "") + "</span></nav>";
    html += '<h1 class="fiche-titre' + (fait ? " est-fait" : "") + '">' + window.Constellation.glyphe(id, b.couleur, "fiche-glyphe") + "<span>" + echapper(n.titre) + "</span>" + (n.bientot ? ' <span class="etiquette">bientôt</span>' : "") + "</h1>";
    if (n.tags && n.tags.length) html += '<p class="tags fiche-tags">' + listeTags(n.tags) + "</p>";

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
      html += '<div class="video video-vide"><span>Vidéo bientôt</span></div>';
    }

    if ((n.enfants || []).length) {
      html += '<section class="bloc"><h2>Dans cette sous-catégorie</h2><div class="fiche-sous">' + n.enfants.map(function (e) { return puce(e); }).join("") + "</div></section>";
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
    var outilsLies = outilsDuNoeud(id);
    if (outilsLies.length) {
      html += '<section class="bloc"><h2>Dans la ' + echapper(D.site.toolboxTitre) + '</h2><ul class="telechargements">' + outilsLies.map(function (o) {
        return '<li class="outil-mini"><a href="#/toolbox" class="pack-mini-titre">' + echapper(o.titre) + "</a> " + boutonOutil(o) + "</li>";
      }).join("") + "</ul></section>";
    }
    var lies = packsDuNoeud(id);
    if (lies.length) {
      html += '<section class="bloc"><h2>Dans le ' + echapper(D.site.shopTitre) + "</h2>" + lies.map(function (p) {
        return '<div class="pack-mini"><div class="pack-mini-entete"><a href="#/shop" class="pack-mini-titre">' + echapper(p.titre) + '</a> <span class="etiquette' + (p.gratuit ? " etiquette-gratuit" : "") + '">' + echapper(p.prix) + '</span></div><div class="pack-boutons">' + boutonsPack(p) + "</div></div>";
      }).join("") + "</section>";
    }

    html += '<div class="voisins">';
    html += '<section class="voisins-colonne"><h2>Avant</h2>' + (n.prerequis.length ? n.prerequis.map(function (p) { return puce(p, D.noeuds[p].brancheId !== n.brancheId); }).join("") : '<p class="vide">Aucun prérequis : on peut commencer par ici.</p>') + "</section>";
    html += '<section class="voisins-colonne"><h2>Ensuite</h2>' + (n.suivants.length ? n.suivants.map(function (s) { return puce(s, D.noeuds[s].brancheId !== n.brancheId); }).join("") : '<p class="vide">Pas de suite pour l’instant.</p>') + "</section>";
    if (n.voirAussi.length) {
      html += '<section class="voisins-colonne voisins-large"><h2>Voir aussi</h2>' + n.voirAussi.map(function (v) { return puce(v, D.noeuds[v].brancheId !== n.brancheId); }).join("") + "</section>";
    }
    html += "</div>";

    html += '<div class="fiche-bas"><button type="button" class="bouton bouton-discret" data-hasard="tous">↯ Une autre au hasard</button>';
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

  // ------------------------------------------------------------------
  // La Toolbox : un fichier par outil dans le dossier toolbox/, rangés par catégorie
  // ------------------------------------------------------------------
  var outils = D.outils || [];

  function boutonOutil(o) {
    if (!o.telechargement) return o.gumroad ? '<a class="bouton bouton-discret" href="' + echapper(o.gumroad) + '" target="_blank" rel="noopener">Voir ↗</a>' : "";
    var t = o.telechargement;
    var attributs = t.local ? " download" : t.direct ? "" : ' target="_blank" rel="noopener"';
    return '<a class="bouton bouton-discret" href="' + echapper(t.lien) + '"' + attributs + ">⬇ Télécharger" +
      (t.dossier ? ' <span class="telechargement-detail">(.zip)</span>' : "") + (t.direct ? "" : " ↗") + "</a>";
  }

  function pageToolbox() {
    var html = '<section class="toolbox"><h1 class="titre-section">' + echapper(D.site.toolboxTitre) + "</h1>";
    if (D.site.toolboxIntro) html += '<p class="accroche">' + echapper(D.site.toolboxIntro) + "</p>";
    if (D.site.toolboxGumroad) html += '<p class="toolbox-gumroad"><a class="bouton bouton-accent" href="' + echapper(D.site.toolboxGumroad) + '" target="_blank" rel="noopener">' + echapper(D.site.toolboxGumroadTexte) + " ↗</a></p>";
    var categories = [];
    outils.forEach(function (o) {
      var c = o.categorie || "Divers";
      if (categories.indexOf(c) === -1) categories.push(c);
    });
    if (categories.length > 1 && categories.indexOf("Divers") !== -1) categories = categories.filter(function (c) { return c !== "Divers"; }).concat("Divers");
    categories.forEach(function (c) {
      html += '<section class="outils-categorie">' + (categories.length > 1 ? "<h2>" + echapper(c) + "</h2>" : "") + '<ul class="outils">';
      outils.filter(function (o) { return (o.categorie || "Divers") === c; }).forEach(function (o) {
        html += '<li class="outil" id="outil-' + echapper(o.id) + '">' +
          (o.image ? '<img class="outil-image" src="' + echapper(o.image) + '" alt="" loading="lazy">' : "") +
          '<div class="outil-corps"><h3 class="outil-titre">' + echapper(o.titre) + "</h3>" +
          (o.details ? '<p class="outil-details">' + echapper(o.details) + "</p>" : "") +
          (o.description ? '<div class="texte outil-description">' + o.description + "</div>" : "") +
          (o.noeuds.length && !SEULE ? '<p class="pack-noeuds">Sert pour : ' + o.noeuds.map(function (id) { return '<a href="' + lienNoeud(id) + '">' + echapper(D.noeuds[id].titre) + "</a>"; }).join(", ") + "</p>" : "") +
          '</div><div class="outil-bouton">' + boutonOutil(o) + "</div></li>";
      });
      html += "</ul></section>";
    });
    if (!outils.length) html += '<p class="vide">Les premiers outils arrivent bientôt.</p>';
    html += "</section>";
    main.innerHTML = html;
    document.title = D.site.toolboxTitre + " · " + D.site.nom;
  }

  var pages = D.pages || [];
  function pageLibre(p) {
    main.innerHTML = '<article class="page-libre"><h1 class="titre-section">' + echapper(p.titre) + "</h1>" +
      '<div class="texte">' + (p.html || '<p class="accroche">Page vide pour l’instant.</p>') + "</div></article>";
    document.title = p.titre + " · " + D.site.nom;
  }

  function outilsDuNoeud(id) {
    return outils.filter(function (o) { return o.noeuds.indexOf(id) !== -1; });
  }

  function packsDuNoeud(id) {
    return packs.filter(function (p) { return p.noeuds.indexOf(id) !== -1; });
  }

  // ------------------------------------------------------------------
  // La recherche
  // ------------------------------------------------------------------
  var S = window.Recherche;
  var indexRecherche = S.indexer({ noeuds: D.noeuds, branches: D.branches, outils: outils });

  function pageRecherche(q) {
    var res = S.chercher(indexRecherche, q);
    var techniques = res.filter(function (r) { return r.type === "noeud"; });
    var outilsTrouves = res.filter(function (r) { return r.type === "outil"; }).map(function (r) {
      return outils.filter(function (o) { return o.id === r.id; })[0];
    });
    var html = '<section class="recherche-page"><h1 class="titre-section">Recherche</h1>';
    if (!q.trim()) {
      html += '<p class="accroche">Tape un mot dans la barre en haut, ou choisis un tag.</p>';
    } else if (!res.length) {
      html += '<p class="accroche">Rien trouvé pour « ' + echapper(q.trim()) + " ». Essaie un autre mot, ou un tag ci-dessous.</p>";
    } else {
      html += '<p class="accroche">' + res.length + " résultat" + (res.length > 1 ? "s" : "") + " pour « " + echapper(q.trim()) + " »</p>";
    }
    if (techniques.length) {
      html += '<section class="bloc"><h2>Techniques</h2><ul class="recherche-resultats">' + techniques.map(function (r) {
        var n = D.noeuds[r.id];
        return "<li>" + puce(r.id, true) + (n.tags && n.tags.length ? '<span class="tags">' + listeTags(n.tags) + "</span>" : "") + "</li>";
      }).join("") + "</ul></section>";
    }
    if (outilsTrouves.length) {
      html += '<section class="bloc"><h2>Dans la ' + echapper(D.site.toolboxTitre) + '</h2><ul class="telechargements">' + outilsTrouves.map(function (o) {
        return '<li class="outil-mini"><a href="#/toolbox" class="pack-mini-titre">' + echapper(o.titre) + "</a> " + boutonOutil(o) + "</li>";
      }).join("") + "</ul></section>";
    }
    if (!res.length) {
      var tags = S.tousLesTags(D);
      if (tags.length) html += '<section class="bloc"><h2>Tous les tags</h2><p class="tags">' + listeTags(tags) + "</p></section>";
    }
    html += "</section>";
    main.innerHTML = html;
    document.title = (q.trim() ? q.trim() + " · " : "") + "Recherche · " + D.site.nom;
  }

  /** decodeURIComponent, sans erreur si l'adresse est mal écrite */
  function decoder(texte) {
    try { return decodeURIComponent(texte); } catch (e) { return texte; }
  }

  function requeteCourante() {
    var m = location.hash.match(/^#\/recherche\/?(.*)$/);
    if (!m) return null;
    return decoder(m[1]);
  }

  // ------------------------------------------------------------------
  // Navigation
  // ------------------------------------------------------------------
  function idCourant() {
    var m = location.hash.match(/^#\/n\/(.+)$/);
    return m ? decoder(m[1]) : null;
  }

  var pageAffichee = null;
  function afficher() {
    if (SEULE === "toolbox") { pageToolbox(); return; }
    var id = idCourant();
    var estShop = /^#\/shop\/?$/.test(location.hash);
    var estToolbox = /^#\/toolbox\/?$/.test(location.hash);
    var estRoulette = /^#\/roulette\/?$/.test(location.hash) && R.existe();
    var mp = location.hash.match(/^#\/p\/(.+)$/);
    var page = mp ? pages.filter(function (p) { return p.id === decoder(mp[1]); })[0] : null;
    var requete = requeteCourante();
    var champRecherche = document.getElementById("champ-recherche");
    if (requete === null) champRecherche.value = "";
    else if (document.activeElement !== champRecherche) champRecherche.value = requete;
    var cle = requete !== null ? "recherche" : page ? "p:" + page.id : id ? "n:" + id : estShop ? "shop" : estToolbox ? "toolbox" : estRoulette ? "roulette" : "accueil";
    var memePage = cle === pageAffichee;
    var defilement = window.scrollY;
    var zone = document.getElementById("zone-arbre");
    var defilementArbre = zone ? zone.scrollLeft : 0;
    if (requete !== null) pageRecherche(requete);
    else if (page) pageLibre(page);
    else if (id) pageFiche(id);
    else if (estShop) pageShop();
    else if (estToolbox) pageToolbox();
    else if (estRoulette) R.afficher(main);
    else pageAccueil();
    if (!estRoulette) R.arreterEcoute();
    // La page défile, sauf si une carte en plein écran est affichée
    document.body.classList.toggle("sans-defilement", !!document.querySelector(".carte-plein-ecran"));
    document.getElementById("onglet-shop").classList.toggle("est-actif", estShop);
    document.getElementById("onglet-roulette").classList.toggle("est-actif", estRoulette);
    document.getElementById("onglet-toolbox").classList.toggle("est-actif", estToolbox);
    document.getElementById("onglet-arbre").classList.toggle("est-actif", requete === null && !page && !estShop && !estRoulette && !estToolbox);
    document.querySelectorAll("[data-onglet-page]").forEach(function (a) {
      a.classList.toggle("est-actif", !!page && a.getAttribute("data-onglet-page") === page.id);
    });
    compteur();
    if (memePage) {
      window.scrollTo(0, defilement);
      var z = document.getElementById("zone-arbre");
      if (z) z.scrollLeft = defilementArbre;
    } else {
      window.scrollTo(0, 0);
      if (pageAffichee !== null && document.activeElement !== champRecherche) main.focus({ preventScroll: true });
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
    if (window.confirm("Effacer toute ta progression ? Les cases « je l’ai fait », les exercices, l’XP, les tickets et toute ta collection de lots seront perdus.")) P.toutEffacer();
  });

  var ongletShop = document.getElementById("onglet-shop");
  if (packs.length) {
    ongletShop.textContent = D.site.shopTitre;
    ongletShop.hidden = false;
    document.getElementById("onglet-arbre").hidden = false;
  }
  // La Toolbox est toujours dans le menu, même vide (elle affiche alors « bientôt »)
  var ongletToolbox = document.getElementById("onglet-toolbox");
  ongletToolbox.textContent = D.site.toolboxTitre;
  ongletToolbox.hidden = false;
  document.getElementById("onglet-arbre").hidden = false;
  var ongletRoulette = document.getElementById("onglet-roulette");
  if (R.existe()) {
    ongletRoulette.textContent = "◈ " + D.site.rouletteTitre;
    ongletRoulette.hidden = false;
    document.getElementById("onglet-arbre").hidden = false;
  }

  var nav = document.querySelector(".entete-onglets");
  pages.forEach(function (p) {
    var a = document.createElement("a");
    a.href = "#/p/" + encodeURIComponent(p.id);
    a.textContent = p.titre;
    a.setAttribute("data-onglet-page", p.id);
    nav.appendChild(a);
    document.getElementById("onglet-arbre").hidden = false;
  });

  // Le nom du site : les majuscules du premier mot en orange (YoY → Y et Y orange, o blanc)
  var nomSite = document.querySelector(".entete-nom");
  nomSite.innerHTML = echapper(D.site.nom).replace(/^\S+/, function (mot) {
    return mot.replace(/[A-ZÀ-Ý]/g, function (l) { return '<span class="entete-nom-accent">' + l + "</span>"; });
  });

  // La barre de recherche : les résultats s'affichent pendant qu'on tape
  var champ = document.getElementById("champ-recherche");
  document.getElementById("recherche").addEventListener("submit", function (ev) {
    ev.preventDefault();
    champ.blur();
  });
  champ.addEventListener("input", function () {
    var q = champ.value;
    var cible = "#/recherche/" + encodeURIComponent(q);
    if (requeteCourante() !== null) history.replaceState(null, "", cible);
    else if (q.trim()) history.pushState(null, "", cible);
    else return;
    afficher();
  });

  if (SEULE) {
    document.body.classList.add("page-seule");
    var lienNom = document.querySelector(".entete-nom");
    var nomFixe = document.createElement("span");
    nomFixe.className = lienNom.className;
    nomFixe.innerHTML = lienNom.innerHTML;
    lienNom.replaceWith(nomFixe);
    var evitement = document.querySelector(".evitement");
    if (evitement) evitement.remove();
  }

  // hashchange suffit, retour depuis la recherche compris (avec popstate en plus, chaque page serait dessinée deux fois)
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

/* ======================================================================
   LA PAGE ROULETTE : niveau, tickets, tirage animé, collection.
   Les règles sont dans jeu.js, la mémoire dans progression.js.
   ====================================================================== */
(function () {
  "use strict";

  var D = window.ARBRE;
  var P = window.Progression;
  var J = window.Jeu;

  var NB_CARTES = 46;
  var POSITION_GAGNANTE = 40;

  var enCours = false;
  var dernierGain = null; // { rarete, lot } du dernier tirage, affiché sous la machine

  function echapper(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function raretes() {
    return D.roulette ? D.roulette.raretes : [];
  }
  function nbLots() {
    return raretes().reduce(function (n, r) { return n + r.lots.length; }, 0);
  }

  function boutonLot(lot) {
    var attributs = lot.local ? " download" : lot.direct ? "" : ' target="_blank" rel="noopener"';
    return '<a class="bouton bouton-discret" href="' + echapper(lot.lien) + '"' + attributs + ">⬇ Télécharger" +
      (lot.dossier ? ' <span class="telechargement-detail">(.zip)</span>' : "") + (lot.direct ? "" : " ↗") + "</a>";
  }

  /** Raretés hautes : un symbole à elles. Familles (IDGem mélodique, voix…) : leur couleur et leur symbole sur le gain. */
  var SYMBOLES_RARETE = { epique: "❖", legendaire: "★" };
  function classeRarete(r) { return "rarete-" + r.id + (SYMBOLES_RARETE[r.id] ? " est-speciale" : ""); }
  function familleDe(lot) {
    var fs = (D.roulette && D.roulette.familles) || [];
    for (var i = 0; i < fs.length; i++) if (fs[i].id === lot.famille) return fs[i];
    return null;
  }

  /** Bouton « Écouter » : aperçu du son, lu directement depuis Dropbox */
  function boutonEcoute(lot) {
    if (!lot.ecoute) return "";
    return '<button type="button" class="bouton ecoute" data-ecoute="' + echapper(lot.ecoute) + '" aria-pressed="false">' +
      '<span class="ecoute-icone" aria-hidden="true">▶</span><span class="ecoute-barres" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="ecoute-texte">Écouter</span></button>';
  }

  var lecteur = null, boutonActif = null;
  function arreterEcoute() {
    if (lecteur) lecteur.pause();
    if (boutonActif) { boutonActif.classList.remove("est-en-lecture", "est-en-chargement"); boutonActif.setAttribute("aria-pressed", "false"); boutonActif.querySelector(".ecoute-texte").textContent = "Écouter"; }
    boutonActif = null;
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-ecoute]");
    if (!b) return;
    if (b === boutonActif) { arreterEcoute(); return; }
    arreterEcoute();
    if (!lecteur) {
      lecteur = new Audio();
      lecteur.preload = "none";
      lecteur.addEventListener("playing", function () { if (boutonActif) { boutonActif.classList.remove("est-en-chargement"); boutonActif.classList.add("est-en-lecture"); } });
      lecteur.addEventListener("ended", arreterEcoute);
      lecteur.addEventListener("error", function () { if (boutonActif) { var t = boutonActif; arreterEcoute(); t.querySelector(".ecoute-texte").textContent = "Aperçu indisponible"; } });
    }
    boutonActif = b;
    b.classList.add("est-en-chargement");
    b.setAttribute("aria-pressed", "true");
    b.querySelector(".ecoute-texte").textContent = "Stop";
    lecteur.src = b.getAttribute("data-ecoute");
    var p = lecteur.play();
    if (p && p.catch) p.catch(function () {});
  });

  /** Une carte de la bande qui défile : on ne voit que la rareté (suspense) */
  function carte(rarete) {
    return '<div class="carte-lot ' + classeRarete(rarete) + '"><span class="carte-symbole" aria-hidden="true">' + (SYMBOLES_RARETE[rarete.id] || "◆") + '</span><span class="carte-nom">' + echapper(rarete.nom) + "</span></div>";
  }

  function rareteAuHasard() {
    var rs = raretes().filter(function (r) { return r.lots.length; });
    var total = rs.reduce(function (s, r) { return s + r.chance; }, 0);
    var x = Math.random() * total;
    for (var i = 0; i < rs.length; i++) {
      x -= rs[i].chance;
      if (x < 0) return rs[i];
    }
    return rs[0];
  }

  function bande(gagnante) {
    var html = "";
    for (var i = 0; i < NB_CARTES; i++) html += carte(i === POSITION_GAGNANTE && gagnante ? gagnante : rareteAuHasard());
    return html;
  }

  function blocResultat(gain) {
    var f = familleDe(gain.lot), r = gain.rarete;
    var fete = r.id === "legendaire" ? "★ Jackpot ! ★" : f || SYMBOLES_RARETE[r.id] ? "✦ Bravo ! ✦" : "";
    return '<div class="resultat rarete-' + r.id + (f ? " famille-" + f.id : "") + (fete ? " est-speciale" : "") + '" role="status">' +
      (fete ? '<span class="resultat-bravo">' + fete + "</span>" : "") +
      (f ? '<span class="resultat-famille">' + f.symbole + " " + echapper(f.nom) + "</span>" : "") +
      '<span class="resultat-rarete">' + echapper(r.nom) + "</span>" +
      '<strong class="resultat-nom">' + echapper(gain.lot.nom) + "</strong>" +
      '<span class="resultat-detail">Ajouté à ta collection</span>' +
      '<span class="resultat-boutons">' + boutonEcoute(gain.lot) + boutonLot(gain.lot) + "</span></div>";
  }

  function ligneGain(quoi, gain) {
    return '<li><span class="gagner-quoi">' + quoi + '</span><span class="gagner-gain">' + gain + "</span></li>";
  }

  function afficher(main) {
    var s = J.stats(P.instantane(), D);
    var toutGagne = Object.keys(s.collection).length >= nbLots();

    var html = '<section class="roulette">';
    html += '<h1 class="titre-section">' + echapper(D.site.rouletteTitre) + "</h1>";

    // Niveau et XP
    html += '<div class="profil"><div class="profil-niveau"><span class="profil-numero">Niveau ' + s.niveau + "</span>" +
      (s.titre ? '<span class="profil-titre">' + echapper(s.titre) + "</span>" : "") + "</div>" +
      '<div class="barre-xp" role="progressbar" aria-valuemin="0" aria-valuemax="' + s.xpPourSuivant + '" aria-valuenow="' + s.xpNiveau + '"><span style="width:' + Math.round((100 * s.xpNiveau) / s.xpPourSuivant) + '%"></span></div>' +
      '<p class="profil-detail">' + s.xpNiveau + " / " + s.xpPourSuivant + " XP vers le niveau " + (s.niveau + 1) + " · " + s.xp + " XP au total</p>" +
      '<p class="profil-chiffres"><span>' + s.faits + " technique" + (s.faits > 1 ? "s" : "") + "</span><span>" + s.exercices + " exercice" + (s.exercices > 1 ? "s" : "") + "</span><span>" + s.semaines + " semaine" + (s.semaines > 1 ? "s" : "") + " active" + (s.semaines > 1 ? "s" : "") + "</span><span>" + s.tirages + " tirage" + (s.tirages > 1 ? "s" : "") + "</span></p></div>";

    // La machine
    html += '<div class="machine">' +
      '<div class="machine-haut"><span class="tickets-gros">◈ ' + s.tickets + " ticket" + (s.tickets > 1 ? "s" : "") + "</span>" +
      '<button type="button" class="bouton bouton-accent bouton-tirer" id="bouton-tirer"' + (s.tickets < 1 || toutGagne ? " disabled" : "") + ">Tirer · 1 ticket</button></div>" +
      '<div class="fenetre"><div class="bande" id="bande">' + bande(null) + '</div><div class="repere" aria-hidden="true"></div></div>' +
      '<div id="zone-resultat">' + (dernierGain ? blocResultat(dernierGain) : "") + "</div>";
    if (toutGagne) html += '<p class="machine-info">Tu as déjà tout gagné ! De nouveaux lots arrivent bientôt.</p>';
    else if (s.tickets < 1) html += '<p class="machine-info">Plus de ticket pour l’instant. Avance dans l’arbre pour en gagner.</p>';
    // Chances réelles du prochain tirage : seulement les raretés où il reste des lots à gagner
    var chances = J.chances(P.instantane(), D.roulette);
    var premiere = raretes()[0];
    if (chances.length) {
      html += '<p class="chances">Chances : ' + chances.map(function (c) {
        var r = c.rarete, pc = c.pourcent;
        return '<span class="rarete-' + r.id + '">' + echapper(r.nom) + " " + (pc >= 10 || pc === Math.round(pc) ? Math.round(pc) : pc.toFixed(1)) + " %</span>";
      }).join(" · ") +
        (chances[0].rarete === premiere && chances.length > 1 ? " · au moins un lot plus rare que « " + echapper(premiere.nom) + " » tous les " + D.roulette.garantie + " tirages" : "") + "</p>";
    }
    html += "</div>";

    // Comment gagner
    html += '<div class="gagner"><h2>Gagner des tickets et de l’XP</h2><ul>' +
      ligneGain("<strong>Je l’ai fait</strong> <span>sur une fiche</span>", "+1 ◈ · +" + J.BAREME.xpNoeud + " XP") +
      ligneGain("<strong>Exercice fait</strong>", "+1 ◈ · +" + J.BAREME.xpExercice + " XP") +
      ligneGain("<strong>Niveau supérieur</strong>", "+1 ◈") +
      ligneGain("<strong>Une semaine où tu apprends</strong>", "+1 ◈") +
      ligneGain("<strong>Réviser un nœud fait</strong> <span>(bouton sur l’accueil)</span>", "+" + J.BAREME.xpRevision + " XP, " + J.BAREME.revisionsParJour + " fois par jour") +
      "</ul></div>";

    // Collection
    html += '<div class="collection"><h2>Ma collection · ' + Object.keys(s.collection).length + " / " + nbLots() + "</h2>";
    raretes().forEach(function (r) {
      if (!r.lots.length) return;
      var miens = r.lots.filter(function (l) { return s.collection[l.id]; });
      html += '<section class="collection-rarete rarete-' + r.id + '"><h3>' + echapper(r.nom) + ' <span class="collection-compte">' + miens.length + " / " + r.lots.length + "</span></h3>";
      if (miens.length) {
        html += "<ul>" + miens.map(function (l) {
          var f = familleDe(l);
          return '<li' + (f ? ' class="famille-' + f.id + '"' : "") + '><span class="collection-lot">' +
            (f ? '<span class="collection-famille">' + f.symbole + " " + echapper(f.nom) + "</span>" : "") +
            '<span class="collection-nom">' + echapper(l.nom) + '</span></span><span class="resultat-boutons">' + boutonEcoute(l) + boutonLot(l) + "</span></li>";
        }).join("") + "</ul>";
      }
      if (r.lots.length > miens.length) html += '<p class="collection-mystere">' + (r.lots.length - miens.length) + " à découvrir</p>";
      html += "</section>";
    });
    html += "</div></section>";

    arreterEcoute();
    main.innerHTML = html;
    document.title = D.site.rouletteTitre + " · " + D.site.nom;
    document.getElementById("bouton-tirer").addEventListener("click", function () { lancer(main); });
  }

  function lancer(main) {
    if (enCours) return;
    var etat = P.instantane();
    var s = J.stats(etat, D);
    if (s.tickets < 1) return;
    var gain = J.tirer(etat, D.roulette);
    if (!gain) return;

    enCours = true;
    dernierGain = null;
    document.getElementById("bouton-tirer").disabled = true;
    document.getElementById("zone-resultat").innerHTML = "";
    P.noterTirage(gain.lot.id, gain.rarete.id);

    var bandeEl = document.getElementById("bande");
    bandeEl.style.transition = "none";
    bandeEl.style.transform = "translateX(0)";
    bandeEl.innerHTML = bande(gain.rarete);
    var fenetre = bandeEl.parentNode.getBoundingClientRect().width;
    // Pas entre deux cartes, mesuré pour suivre la taille d'écran
    var LARGEUR_CARTE = bandeEl.children[1].getBoundingClientRect().left - bandeEl.children[0].getBoundingClientRect().left;
    var decalage = (Math.random() - 0.5) * (LARGEUR_CARTE * 0.6);
    var cible = -(POSITION_GAGNANTE * LARGEUR_CARTE + LARGEUR_CARTE / 2) + fenetre / 2 + decalage;
    var reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    void bandeEl.offsetWidth; // force le navigateur à repartir de zéro
    bandeEl.style.transition = "transform " + (reduit ? 0.01 : 5.2) + "s cubic-bezier(0.08, 0.75, 0.12, 1)";
    bandeEl.style.transform = "translateX(" + cible + "px)";

    var fini = false;
    function finir() {
      if (fini) return;
      fini = true;
      enCours = false;
      dernierGain = gain;
      // Partie sur une autre page pendant le tirage : on n'y touche pas, le gain s'affichera au retour.
      // Déjà revenue sur la Roulette : la page a été redessinée, on y ajoute le gain.
      if (!bandeEl.isConnected) {
        if (document.getElementById("bande")) afficher(main);
        return;
      }
      var gagnante = bandeEl.children[POSITION_GAGNANTE];
      if (gagnante) gagnante.classList.add("est-gagnante");
      afficherApresTirage(main);
    }
    bandeEl.addEventListener("transitionend", finir, { once: true });
    setTimeout(finir, reduit ? 100 : 5600);
  }

  /** Après le tirage : on garde la bande à sa place, on met à jour le reste de la page */
  function afficherApresTirage(main) {
    var bandeEl = document.getElementById("bande");
    var garde = bandeEl ? { html: bandeEl.innerHTML, transform: bandeEl.style.transform } : null;
    afficher(main);
    if (garde) {
      var b = document.getElementById("bande");
      b.innerHTML = garde.html;
      b.style.transition = "none";
      b.style.transform = garde.transform;
    }
    var r = document.querySelector(".resultat");
    if (r) r.classList.add("resultat-apparition");
  }

  window.PageRoulette = {
    afficher: afficher,
    /** À appeler quand on quitte la page : coupe l'aperçu en cours */
    arreterEcoute: arreterEcoute,
    /** Vrai pendant l'animation : la page ne doit pas être redessinée */
    enCours: function () { return enCours; },
    existe: function () { return nbLots() > 0; },
  };
})();

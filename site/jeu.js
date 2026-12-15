/* ======================================================================
   LES RÈGLES DU JEU : XP, niveaux, tickets, tirage de la roulette.
   Ce fichier ne range rien et ne dessine rien : il calcule à partir
   de la progression (progression.js) et des données du site (donnees.js).
   Tout se recalcule à chaque fois : décocher puis recocher ne fait rien gagner.
   ====================================================================== */
(function () {
  "use strict";

  // --- Les barèmes (modifiables ici) ---
  var BAREME = {
    xpNoeud: 100,          // fiche « je l'ai fait »
    xpExercice: 50,        // exercice fait
    xpRevision: 10,        // une révision
    revisionsParJour: 5,   // révisions qui rapportent de l'XP par jour
  };

  /** XP total nécessaire pour atteindre le niveau n (niveau 1 = 0 XP). Pas de niveau maximum. */
  function seuil(n) {
    var total = 0;
    for (var k = 1; k < n; k++) total += 150 + 50 * k;
    return total;
  }

  function niveauPour(xp) {
    var n = 1;
    while (xp >= seuil(n + 1)) n++;
    return n;
  }

  /** Le lundi de la semaine d'une date, en texte : sert à compter les semaines actives */
  function semaine(texteDate) {
    var m = String(texteDate).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(texteDate);
    if (isNaN(d)) return null;
    var decalage = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - decalage);
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }

  function tousLesLots(roulette) {
    var tous = {};
    (roulette ? roulette.raretes : []).forEach(function (r) {
      r.lots.forEach(function (l) { tous[l.id] = { lot: l, rarete: r }; });
    });
    return tous;
  }

  /**
   * Tout ce qu'on affiche : XP, niveau, tickets, collection.
   * @param etat     Progression.instantane()
   * @param donnees  window.ARBRE
   */
  function stats(etat, donnees) {
    var noeuds = donnees.noeuds;
    var faits = Object.keys(etat.faits).filter(function (id) { return noeuds[id]; });
    var exercices = Object.keys(etat.exercices).filter(function (id) { return noeuds[id] && noeuds[id].exercice; });
    var xpRevisions = 0;
    Object.keys(etat.revisions).forEach(function (jour) {
      xpRevisions += Math.min(BAREME.revisionsParJour, etat.revisions[jour]) * BAREME.xpRevision;
    });
    var xp = faits.length * BAREME.xpNoeud + exercices.length * BAREME.xpExercice + xpRevisions;
    var niveau = niveauPour(xp);

    var semaines = {};
    faits.forEach(function (id) { var s = semaine(etat.faits[id]); if (s) semaines[s] = true; });
    exercices.forEach(function (id) { var s = semaine(etat.exercices[id]); if (s) semaines[s] = true; });
    Object.keys(etat.revisions).forEach(function (j) { var s = semaine(j); if (s) semaines[s] = true; });
    var nbSemaines = Object.keys(semaines).length;

    var gagnes = faits.length + exercices.length + (niveau - 1) + nbSemaines;
    var depenses = etat.tirages.length;

    var lots = tousLesLots(donnees.roulette);
    var collection = {};
    etat.tirages.forEach(function (t) { if (lots[t.lot]) collection[t.lot] = t.date; });

    var titres = (donnees.site && donnees.site.titresDeNiveau) || [];
    return {
      xp: xp,
      niveau: niveau,
      titre: titres.length ? titres[Math.min(niveau, titres.length) - 1] : "",
      xpNiveau: xp - seuil(niveau),
      xpPourSuivant: seuil(niveau + 1) - seuil(niveau),
      faits: faits.length,
      exercices: exercices.length,
      semaines: nbSemaines,
      ticketsGagnes: gagnes,
      tickets: Math.max(0, gagnes - depenses),
      tirages: depenses,
      collection: collection,
    };
  }

  /** Les raretés où il reste des lots à gagner, avec ces lots */
  function raretesRestantes(etat, roulette) {
    var possedes = {};
    etat.tirages.forEach(function (t) { possedes[t.lot] = true; });
    return roulette.raretes.map(function (r) {
      return { rarete: r, lots: r.lots.filter(function (l) { return !possedes[l.id]; }) };
    }).filter(function (c) { return c.lots.length > 0; });
  }

  /** Les chances du prochain tirage, ramenées sur 100 (hors filet de sécurité) : [{ rarete, pourcent }] */
  function chances(etat, roulette) {
    var restantes = raretesRestantes(etat, roulette);
    var total = restantes.reduce(function (s, c) { return s + c.rarete.chance; }, 0);
    return restantes.map(function (c) {
      return { rarete: c.rarete, pourcent: total > 0 ? (100 * c.rarete.chance) / total : 100 / restantes.length };
    });
  }

  /**
   * Tire un lot. Renvoie { rarete, lot } ou null si tout a déjà été gagné.
   * - pas de doublon tant qu'il reste des lots jamais gagnés ;
   * - filet de sécurité : après (garantie - 1) lots de la rareté la plus courante d'affilée,
   *   le tirage suivant est forcément plus rare (s'il en reste).
   */
  function tirer(etat, roulette, alea) {
    alea = alea || Math.random;
    var candidates = raretesRestantes(etat, roulette);
    if (!candidates.length) return null;

    var plusCourante = roulette.raretes[0] && roulette.raretes[0].id;
    var serie = 0;
    for (var i = etat.tirages.length - 1; i >= 0 && etat.tirages[i].rarete === plusCourante; i--) serie++;
    if (serie >= roulette.garantie - 1) {
      var plusRares = candidates.filter(function (c) { return c.rarete.id !== plusCourante; });
      if (plusRares.length) candidates = plusRares;
    }

    var total = candidates.reduce(function (s, c) { return s + c.rarete.chance; }, 0);
    var choisie = candidates[candidates.length - 1];
    if (total > 0) {
      var x = alea() * total;
      for (var j = 0; j < candidates.length; j++) {
        x -= candidates[j].rarete.chance;
        if (x < 0) { choisie = candidates[j]; break; }
      }
    } else {
      choisie = candidates[Math.floor(alea() * candidates.length)];
    }
    var lot = choisie.lots[Math.floor(alea() * choisie.lots.length)];
    return { rarete: choisie.rarete, lot: lot };
  }

  window.Jeu = { BAREME: BAREME, seuil: seuil, niveauPour: niveauPour, stats: stats, chances: chances, tirer: tirer, tousLesLots: tousLesLots };
})();

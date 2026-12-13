/* ======================================================================
   PROGRESSION : tout ce qui concerne « je l'ai fait » et « reprendre ».
   C'est le SEUL fichier qui sait où la progression est rangée.

   Aujourd'hui : dans le navigateur (localStorage).
   Plus tard, avec des comptes : écrire un autre « stockage » qui a les
   mêmes deux fonctions (lire, ecrire) et qui parle à un serveur, puis appeler
     Progression.utiliserStockage(monStockageServeur)
   Le reste du site ne change pas : il n'utilise que les fonctions publiques
   en bas de ce fichier.
   ====================================================================== */
(function () {
  "use strict";

  var CLE = "arbre-competences:progression:v1";

  function etatVide() {
    return { version: 1, faits: {}, dernierVu: null };
  }

  function nettoyer(brut) {
    var e = etatVide();
    if (brut && typeof brut === "object") {
      if (brut.faits && typeof brut.faits === "object") e.faits = brut.faits;
      if (typeof brut.dernierVu === "string") e.dernierVu = brut.dernierVu;
    }
    return e;
  }

  /** Stockage dans le navigateur. lire() et ecrire() peuvent aussi renvoyer des promesses. */
  var stockageNavigateur = {
    lire: function () {
      try {
        return JSON.parse(window.localStorage.getItem(CLE));
      } catch (e) {
        return null;
      }
    },
    ecrire: function (etat) {
      try {
        window.localStorage.setItem(CLE, JSON.stringify(etat));
      } catch (e) {
        /* navigation privée ou stockage plein : la progression vit le temps de la visite */
      }
    },
  };

  var stockage = stockageNavigateur;
  var etat = nettoyer(stockage.lire());
  var abonnes = [];

  function prevenir() {
    for (var i = 0; i < abonnes.length; i++) abonnes[i]();
  }
  function sauver() {
    stockage.ecrire(etat);
    prevenir();
  }

  // Si la progression change dans un autre onglet, on se met à jour
  window.addEventListener("storage", function (ev) {
    if (stockage === stockageNavigateur && ev.key === CLE) {
      etat = nettoyer(stockage.lire());
      prevenir();
    }
  });

  window.Progression = {
    /** Ce nœud est-il marqué « je l'ai fait » ? */
    estFait: function (id) {
      return Object.prototype.hasOwnProperty.call(etat.faits, id);
    },
    /** Coche ou décoche « je l'ai fait » */
    marquer: function (id, fait) {
      if (fait) etat.faits[id] = new Date().toISOString();
      else delete etat.faits[id];
      sauver();
    },
    /** Liste des nœuds faits */
    faits: function () {
      return Object.keys(etat.faits);
    },
    /** Dernier nœud consulté (pour « reprendre où j'en étais ») */
    dernierVu: function () {
      return etat.dernierVu;
    },
    noterVisite: function (id) {
      if (etat.dernierVu === id) return;
      etat.dernierVu = id;
      sauver();
    },
    /** Tout effacer */
    toutEffacer: function () {
      etat = etatVide();
      sauver();
    },
    /** Être prévenu quand la progression change. Renvoie une fonction pour arrêter. */
    abonner: function (fonction) {
      abonnes.push(fonction);
      return function () {
        abonnes = abonnes.filter(function (f) { return f !== fonction; });
      };
    },
    /** Changer d'endroit de rangement (ex. comptes utilisateurs plus tard) */
    utiliserStockage: function (nouveau) {
      stockage = nouveau;
      return Promise.resolve(nouveau.lire()).then(function (brut) {
        etat = nettoyer(brut);
        prevenir();
      });
    },
  };
})();

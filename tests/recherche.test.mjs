import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { lireNoeud } from "../outils/contenu.mjs";

const fenetre = {};
vm.runInNewContext(readFileSync(new URL("../site/recherche.js", import.meta.url), "utf8"), { window: fenetre });
const S = fenetre.Recherche;

const D = {
  branches: [{ id: "b1", nom: "Kick et basse" }, { id: "b2", nom: "Racks et aléatoire" }],
  noeuds: {
    "bases": { titre: "Bases de la synthèse", brancheId: "b1", tags: ["vital", "débutant"], tip: "", exercice: "", texte: "<p>Un oscillateur, un filtre.</p>" },
    "kick": { titre: "Créer son kick", brancheId: "b1", tags: ["kick", "vital"], tip: "", exercice: "", texte: "" },
    "rack": { titre: "Racks d’effets", brancheId: "b2", tags: ["rack"], tip: "<p>Sauvegarde tes chaînes.</p>", exercice: "", texte: "" },
  },
  outils: [{ id: "slicer", titre: "VR SUPER SLICER", categorie: "Racks", details: "Rack Ableton (.adg)" }],
};
const index = S.indexer(D);
const ids = (q) => [...S.chercher(index, q)].map((r) => r.id);

test("recherche : sans accents ni majuscules", () => {
  assert.deepEqual(ids("SYNTHESE"), ["bases"]);
  assert.deepEqual(ids("chaines"), ["rack"]);
});

test("recherche : un tag passe devant le texte, tous les mots doivent y être", () => {
  assert.deepEqual(ids("vital"), ["bases", "kick"]);
  assert.equal(ids("vital kick")[0], "kick");
  assert.deepEqual(ids("vital debutant"), ["bases"]);
  assert.deepEqual(ids("filtre"), ["bases"]);
  assert.deepEqual(ids("zzz"), []);
  assert.deepEqual(ids("  "), []);
});

test("recherche : les outils de la Toolbox sont trouvés aussi", () => {
  const r = S.chercher(index, "slicer");
  assert.equal(r.length, 1);
  assert.equal(r[0].type, "outil");
  assert.ok(ids("rack").includes("slicer") && ids("rack")[0] === "rack");
});

test("recherche : liste des tags, les plus utilisés d'abord", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(S.tousLesTags(D).slice(0, 1))), [{ tag: "vital", nombre: 2 }]);
});

test("nœud : les tags sont lus (sans doublon)", () => {
  const { noeud } = lireNoeud("x", "---\ntitre: X\ntags:\n  - vital\n  - kick\n  - vital\n---\n");
  assert.deepEqual(noeud.tags, ["vital", "kick"]);
  assert.deepEqual(lireNoeud("y", "---\ntitre: Y\n---\n").noeud.tags, []);
});

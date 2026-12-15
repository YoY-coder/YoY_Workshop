import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const fenetre = {};
vm.runInNewContext(readFileSync(new URL("../site/jeu.js", import.meta.url), "utf8"), { window: fenetre });
const J = fenetre.Jeu;

const roulette = {
  garantie: 3,
  raretes: [
    { id: "commun", nom: "Commun", chance: 60, lots: [{ id: "c1" }, { id: "c2" }, { id: "c3" }] },
    { id: "rare", nom: "Rare", chance: 40, lots: [{ id: "r1" }] },
  ],
};
const donnees = {
  noeuds: { a: { exercice: "<p>x</p>" }, b: { exercice: "" } },
  roulette,
  site: { titresDeNiveau: ["Bidouilleur", "Sound designer"] },
};
const vide = () => ({ faits: {}, exercices: {}, revisions: {}, tirages: [] });

test("niveaux sans maximum, toujours plus d'XP par niveau", () => {
  assert.equal(J.seuil(1), 0);
  assert.equal(J.seuil(2), 200);
  assert.equal(J.niveauPour(199), 1);
  assert.equal(J.niveauPour(200), 2);
  assert.ok(J.seuil(51) - J.seuil(50) > J.seuil(3) - J.seuil(2));
  assert.equal(J.niveauPour(1e7) > 100, true);
});

test("XP et tickets : fiches, exercices, niveau, semaines, révisions plafonnées", () => {
  const e = vide();
  e.faits = { a: "2026-12-07T10:00:00Z", b: "2026-12-14T10:00:00Z", fantome: "2026-12-14T10:00:00Z" };
  e.exercices = { a: "2026-12-14T11:00:00Z", b: "2026-12-14T11:00:00Z" }; // b n'a pas d'exercice : ignoré
  e.revisions = { "2026-12-15": 9 };
  const s = J.stats(e, donnees);
  assert.equal(s.xp, 200 + 50 + 50); // révisions plafonnées à 5 × 10
  assert.equal(s.niveau, 2);
  assert.equal(s.titre, "Sound designer");
  assert.equal(s.semaines, 2);
  assert.equal(s.ticketsGagnes, 2 + 1 + 1 + 2);
  e.tirages = [{ lot: "c1", rarete: "commun" }];
  assert.equal(J.stats(e, donnees).tickets, 5);
});

test("tirage : pas de doublon, filet de sécurité, fin de collection", () => {
  const e = vide();
  e.tirages = [{ lot: "c1", rarete: "commun" }, { lot: "c2", rarete: "commun" }];
  // deux communs d'affilée avec garantie 3 : le suivant est forcément rare
  assert.equal(J.tirer(e, roulette, () => 0).lot.id, "r1");
  e.tirages = [{ lot: "c1", rarete: "commun" }];
  assert.equal(J.tirer(e, roulette, () => 0).lot.id, "c2");
  e.tirages = ["c1", "c2", "c3"].map((lot) => ({ lot, rarete: "commun" }));
  e.tirages.push({ lot: "r1", rarete: "rare" });
  assert.equal(J.tirer(e, roulette, Math.random), null);
});

test("chances affichées : seulement les raretés où il reste des lots, sur 100", () => {
  const ch = (tirages) => [...J.chances({ ...vide(), tirages }, roulette)].map((c) => [c.rarete.id, c.pourcent]);
  assert.deepEqual(ch([]), [["commun", 60], ["rare", 40]]);
  assert.deepEqual(ch([{ lot: "r1", rarete: "rare" }]), [["commun", 100]]);
  assert.deepEqual(ch(["c1", "c2", "c3", "r1"].map((lot) => ({ lot, rarete: "x" }))), []);
  const sansPoids = { garantie: 3, raretes: roulette.raretes.map((r) => ({ ...r, chance: 0 })) };
  assert.deepEqual([...J.chances(vide(), sansPoids)].map((c) => c.pourcent), [50, 50]);
});

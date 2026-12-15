import { test } from "node:test";
import assert from "node:assert/strict";
import { lienDirect, lireEntete, lireNoeud, idYoutube, debutVideo, lireTelechargement, construireArbre, lireReglages } from "../outils/contenu.mjs";

test("un titre avec deux-points marche sans guillemets", () => {
  const { champs } = lireEntete("---\ntitre: ID gems : 2 min de matière\nPrérequis:\n  - resampling\n---\ncorps");
  assert.equal(champs.titre, "ID gems : 2 min de matière");
  assert.deepEqual(champs.prerequis, ["resampling"]);
});

test("liens YouTube reconnus", () => {
  for (const l of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ?si=abc", "https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"]) {
    assert.equal(idYoutube(l), "dQw4w9WgXcQ");
  }
  assert.equal(idYoutube("https://vimeo.com/123"), null);
  assert.equal(debutVideo("https://youtu.be/dQw4w9WgXcQ?t=1m30s"), 90);
});

test("téléchargements : fichier local ou lien externe", () => {
  assert.deepEqual(lireTelechargement("Preset | basse.vital"), { nom: "Preset", lien: "fichiers/basse.vital", externe: false, direct: true, dossier: false, fichierLocal: "basse.vital" });
  assert.equal(lireTelechargement("Pack | https://dropbox.com/x").externe, true);
});

test("nœud vide = bientôt ; sections tip et exercice", () => {
  assert.equal(lireNoeud("a", "---\ntitre: A\n---\n## Tip\n\n## Exercice\n").noeud.bientot, true);
  const { noeud } = lireNoeud("b", "---\ntitre: B\n---\n## Tip\nUn tip\n## Exercice\nFaire\n\nTexte <!-- caché -->");
  assert.match(noeud.tip, /Un tip/);
  assert.match(noeud.exercice, /Faire/);
  assert.doesNotMatch(noeud.exercice, /caché/);
});

test("arbre : prérequis par fichier ou par titre, inconnus et boucles ignorés", () => {
  const r = construireArbre([
    { id: "a", texte: "---\ntitre: Alpha\nbranche: X\n---\n" },
    { id: "b", texte: "---\ntitre: Beta\nbranche: X\nprerequis: alpha, inconnu\n---\n" },
    { id: "c", texte: "---\ntitre: Gamma\nbranche: Y\nprerequis:\n  - b\n  - d\n---\n" },
    { id: "d", texte: "---\ntitre: Delta\nbranche: Y\nprerequis: c\n---\n" },
  ], lireReglages("ordre_des_branches:\n  - Y\n  - X"));
  assert.deepEqual(r.noeuds.b.prerequis, ["a"]);
  assert.deepEqual(r.noeuds.a.suivants, ["b"]);
  assert.equal(r.noeuds.c.niveau, 2);
  assert.equal(r.branches[0].nom, "Y");
  assert.ok(r.avertissements.some((a) => a.includes("inconnu")));
  assert.ok(r.avertissements.some((a) => a.includes("boucle")));
});

test("réglages : le Google Form passe avant l'e-mail", () => {
  assert.equal(lireReglages("formulaire_lien: https://forms.gle/x\nformulaire_email: a@b.fr").demande, "https://forms.gle/x");
  assert.match(lireReglages("formulaire_email: a@b.fr").demande, /^mailto:a@b\.fr\?subject=/);
});

test("liens Dropbox et Google Drive : téléchargement direct", () => {
  const f = lienDirect("https://www.dropbox.com/scl/fi/abc123/kick.wav?rlkey=xyz&st=k1&dl=0");
  assert.equal(f.lien, "https://www.dropbox.com/scl/fi/abc123/kick.wav?rlkey=xyz&st=k1&dl=1");
  assert.equal(f.direct, true);
  assert.equal(f.dossier, false);
  const d = lienDirect("https://www.dropbox.com/scl/fo/abc123/def?rlkey=xyz");
  assert.equal(d.lien, "https://www.dropbox.com/scl/fo/abc123/def?rlkey=xyz&dl=1");
  assert.equal(d.dossier, true);
  assert.equal(lienDirect("https://dropbox.com/s/abc/pack.zip?raw=1").lien, "https://www.dropbox.com/s/abc/pack.zip?dl=1");
  assert.equal(lienDirect("https://drive.google.com/file/d/1AbC_d/view?usp=sharing").lien, "https://drive.google.com/uc?export=download&id=1AbC_d");
  const autre = lienDirect("https://wetransfer.com/downloads/abc");
  assert.equal(autre.direct, false);
});

import { lirePrix, construireShop } from "../outils/shop.mjs";

test("shop : prix, lien Dropbox direct, techniques liées", () => {
  assert.deepEqual(lirePrix("Prix libre"), { texte: "Prix libre", gratuit: true });
  assert.deepEqual(lirePrix("0 €"), { texte: "Gratuit", gratuit: true });
  assert.deepEqual(lirePrix("9 €"), { texte: "9 €", gratuit: false });
  const r = construireShop([
    { id: "b", texte: "---\ntitre: Pack B\nordre: 2\ngumroad: https://x.gumroad.com/l/b\n---\n" },
    { id: "a", texte: "---\ntitre: Pack A\nordre: 1\nimage: pochette-a.jpg\ntelechargement: https://www.dropbox.com/scl/fo/x/y?rlkey=z&dl=0\nnoeuds:\n  - Alpha\n  - inconnu\n---\nSuper pack" },
  ], { alpha: { id: "alpha", titre: "Alpha" } });
  assert.deepEqual(r.packs.map((p) => p.id), ["a", "b"]);
  const a = r.packs[0];
  assert.equal(a.telechargement.lien, "https://www.dropbox.com/scl/fo/x/y?rlkey=z&dl=1");
  assert.equal(a.telechargement.dossier, true);
  assert.equal(a.image, "fichiers/pochette-a.jpg");
  assert.deepEqual(a.noeuds, ["alpha"]);
  assert.match(a.description, /Super pack/);
  assert.ok(r.avertissements.some((x) => x.includes("inconnu")));
  assert.deepEqual(r.fichiersLocaux, [{ pack: "a", fichier: "pochette-a.jpg" }]);
});

test("liens « voir aussi » : dans les deux sens, sans doublon avec les flèches", () => {
  const r = construireArbre([
    { id: "a", texte: "---\ntitre: A\nbranche: X\nliens:\n  - b\n  - c\n---\n" },
    { id: "b", texte: "---\ntitre: B\nbranche: Y\n---\n" },
    { id: "c", texte: "---\ntitre: C\nbranche: X\nprerequis: a\n---\n" },
  ], lireReglages(""));
  assert.deepEqual(r.noeuds.a.voirAussi, ["b"]);
  assert.deepEqual(r.noeuds.b.voirAussi, ["a"]);
  assert.deepEqual(r.noeuds.c.voirAussi, []);
});

test("fichiers écrits par l'admin (YAML complet) et pages libres", async () => {
  const { lireNoeud, lirePage, lireReglages } = await import("../outils/contenu.mjs");
  const { noeud: n } = lireNoeud("essai", `---
titre: "Essai : admin"
branche: Sound design
prerequis:
  - resampling
liens: []
video: ""
telechargements:
  - nom: Pack
    lien: https://www.dropbox.com/s/abc/pack.zip?dl=0
tip: |-
  Ligne **un**
  ligne deux
exercice: Fais-le.
---
Texte libre.
`);
  assert.equal(n.titre, "Essai : admin");
  assert.deepEqual(n.prerequisTexte, ["resampling"]);
  assert.equal(n.telechargements.length, 1);
  assert.match(n.telechargements[0].lien, /dl=1/);
  assert.match(n.tip, /<strong>un<\/strong>/);
  assert.match(n.exercice, /Fais-le/);
  assert.match(n.texte, /Texte libre/);

  const p = lirePage("a-propos", `---
titre: À propos
ordre: 2
---
Bonjour.

https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30
`);
  assert.equal(p.titre, "À propos");
  assert.equal(p.ordre, 2);
  assert.match(p.html, /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?rel=0&amp;start=30/);

  const r = lireReglages(`nom_du_site: Test
raretes:
  commun: { nom: Commun, chance: 70 }
garantie_tous_les: 5
`);
  assert.equal(r.nom, "Test");
  assert.equal(r.garantie, 5);
});

test("roulette : la famille d'un lot est lue, une famille inconnue est signalée", async () => {
  const { construireButin } = await import("../outils/butin.mjs");
  const b = construireButin({ rare: [
    { nom: "Gem", lien: "https://www.dropbox.com/scl/fi/a/gem.wav?rlkey=x&dl=0", famille: "melodique" },
    { nom: "Autre", lien: "https://www.dropbox.com/scl/fi/b/autre.wav?rlkey=x&dl=0", famille: "inconnue" },
  ] }, {});
  const rare = b.raretes.find((r) => r.id === "rare");
  assert.equal(rare.lots[0].famille, "melodique");
  assert.match(rare.lots[0].ecoute, /raw=1/);
  assert.equal(rare.lots[1].famille, undefined);
  assert.equal(b.avertissements.length, 1);
  assert.equal(b.familles.length, 6);
});

test("sous-catégories : la fille rejoint sa mère (et son thème), dans l'ordre demandé", async () => {
  const { construireArbre, lireReglages } = await import("../outils/contenu.mjs");
  const f = (id, t) => ({ id, texte: `---\n${t}\n---\n` });
  const r = construireArbre([
    f("warp", "titre: Les modes de warp\nbranche: Manipulation audio"),
    f("b", "titre: Mode Beats\nbranche: Autre\nsous_categorie: warp\nordre: 2"),
    f("a", "titre: Mode Complex\nsous_categorie: Les modes de warp\nordre: 1"),
    f("x", "titre: X\nsous_categorie: b"),
  ], lireReglages(""));
  assert.deepEqual(r.noeuds.warp.enfants, ["a", "b"]);
  assert.equal(r.noeuds.b.parent, "warp");
  assert.equal(r.noeuds.b.branche, "Manipulation audio");
  assert.equal(r.noeuds.x.parent, null);
  assert.ok(r.avertissements.some((a) => a.includes("x.md")));
});

// Aperçu local : fabrique le site, le sert sur http://localhost:8080
// et le refabrique dès qu'un fichier change (il suffit de recharger la page).
// Lancer avec : npm start

import { createServer } from "node:http";
import { readFileSync, existsSync, statSync, watch, mkdirSync } from "node:fs";
import { join, dirname, extname, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { construire } from "./construire.mjs";

const racine = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(racine, "dist");
const port = Number(process.env.PORT) || 8080;

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".pdf": "application/pdf",
};

function refaire() {
  try {
    construire();
  } catch (e) {
    console.error(`✘ ${e.message}`);
  }
}
refaire();

let minuterie;
for (const d of ["shop", "toolbox", "butin", "pages"]) mkdirSync(join(racine, d), { recursive: true });
for (const d of ["noeuds", "pages", "shop", "toolbox", "butin", "fichiers", "site"]) {
  watch(join(racine, d), { recursive: true }, () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(refaire, 200);
  });
}
for (const f of ["reglages.yml", "apparence.css"]) {
  if (!existsSync(join(racine, f))) continue;
  watch(join(racine, f), () => {
    clearTimeout(minuterie);
    minuterie = setTimeout(refaire, 200);
  });
}

createServer((req, res) => {
  let chemin;
  try {
    chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
  } catch {
    return res.writeHead(400, { "content-type": "text/plain; charset=utf-8" }).end("Adresse illisible");
  }
  let fichier = normalize(join(dist, chemin));
  if (fichier !== dist && !fichier.startsWith(dist + sep)) return res.writeHead(403).end();
  if (existsSync(fichier) && statSync(fichier).isDirectory()) fichier = join(fichier, "index.html");
  if (!existsSync(fichier)) return res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("Introuvable");
  res.writeHead(200, { "content-type": types[extname(fichier).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
  res.end(readFileSync(fichier));
}).listen(port, "127.0.0.1", () => {
  console.log(`\nLe site tourne : ouvre http://localhost:${port} dans ton navigateur.`);
  console.log("Pour l'arrêter : Ctrl + C dans cette fenêtre.\n");
});

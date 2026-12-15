#!/usr/bin/env node
// Baut den Ordner public/ für Render (Static Site).
//  - Fortschrittsseite (site/ + progress.json + build.json) liegt immer unter /fortschritt/
//  - Sobald ein Client-Build existiert (packages/client/dist), liegt das Spiel unter /
//    und die Fortschrittsseite bleibt unter /fortschritt/ erreichbar.
//  - Solange es noch keinen Client-Build gibt, zeigt / ebenfalls die Fortschrittsseite.
// Keine Abhängigkeiten, läuft mit jedem Node ab Version 18.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public");
const clientDist = join(root, "packages", "client", "dist");

function git(cmd) {
  try { return execSync("git " + cmd, { cwd: root, stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); }
  catch { return ""; }
}

// Falls ein Client-Paket existiert, wird es hier gebaut (ab Phase 1).
if (existsSync(join(root, "package.json"))) {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (pkg.scripts && pkg.scripts["build:client"] && existsSync(join(root, "packages", "client", "index.html"))) {
    execSync("npm ci --no-audit --no-fund && npm run build:client", { cwd: root, stdio: "inherit" });
  }
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const spiel = existsSync(join(clientDist, "index.html"));
const build = {
  commit: process.env.RENDER_GIT_COMMIT || git("rev-parse HEAD") || null,
  branch: process.env.RENDER_GIT_BRANCH || git("rev-parse --abbrev-ref HEAD") || null,
  gebaut: new Date().toISOString(),
  spiel,
};

function writeProgress(dir) {
  mkdirSync(dir, { recursive: true });
  cpSync(join(root, "site"), dir, { recursive: true });
  cpSync(join(root, "progress.json"), join(dir, "progress.json"));
  writeFileSync(join(dir, "build.json"), JSON.stringify(build, null, 2) + "\n");
}

writeProgress(join(out, "fortschritt"));
if (spiel) cpSync(clientDist, out, { recursive: true });
else writeProgress(out);

console.log("[build-site] public/ fertig · Spiel: " + (spiel ? "ja" : "noch nicht") + " · Commit: " + (build.commit || "unbekannt"));

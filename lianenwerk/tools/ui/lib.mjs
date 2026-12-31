// Gemeinsame Helfer für die Browser-Prüfungen (19.1, Punkte 7 und 9):
// startet Vorschau-Server und Koop-Server, sammelt Konsolenfehler, rechnet Rasterzellen in Bildschirmpunkte um.
// Playwright kommt aus den devDependencies (feste Version, lädt keine Browser nach). Wer einen eigenen
// Chromium nutzen will, setzt LW_CHROMIUM auf dessen Pfad.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Profilfeld „gesehen“ für Testprofile: keine Abzeichen und kein Fenster „Neu in dieser Version“. */
export const GESEHEN = { buch: 99, frei: [], neuigkeiten: JSON.parse(readFileSync(join(ROOT, "data/texts.de.json"), "utf8")).ui.neuigkeiten.stand };
export const SHOTS = join(ROOT, "tests", "screenshots");
const require = createRequire(join(ROOT, "package.json"));

export function playwright() {
  try { return require("playwright"); }
  catch { throw new Error("Playwright fehlt: npm install (devDependencies) ausführen, dann einmal npx playwright install chromium."); }
}

export async function launch() {
  const { chromium } = playwright();
  const exe = process.env.LW_CHROMIUM;
  return chromium.launch(exe ? { executablePath: exe, args: ["--no-sandbox"] } : {});
}

/** Argumente der Form --name wert oder --schalter. */
export function args(argv = process.argv.slice(2)) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) continue;
    const k = a.slice(2);
    const v = argv[i + 1];
    if (v === undefined || v.startsWith("--")) out[k] = true;
    else { out[k] = v; i++; }
  }
  return out;
}

async function waitHttp(url, ms) {
  const t0 = Date.now();
  for (;;) {
    try { const r = await fetch(url); if (r.status < 500) return; } catch { /* noch nicht da */ }
    if (Date.now() - t0 > ms) throw new Error(`${url} antwortet nicht`);
    await new Promise((r) => setTimeout(r, 250));
  }
}

const procs = [];
// Bricht ein Skript mit einem Fehler ab, bleibt sonst der Vorschau-Server auf seinem Port zurück
process.on("exit", () => { for (const p of procs) { p.stopping = true; p.kill(); } });
function run(cmd, argv, env = {}) {
  const p = spawn(cmd, argv, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  p.stdout.on("data", (d) => { log += d; });
  p.stderr.on("data", (d) => { log += d; });
  p.on("exit", (code) => { if (code && !p.stopping) console.error(`${cmd} ${argv.join(" ")} endete mit ${code}:\n${log.slice(-2000)}`); });
  procs.push(p);
  return p;
}

/** Baut den Client (falls nötig oder mit build=true) und startet `vite preview`. Mit url wird nichts gestartet. */
export async function startGame({ url, build = false, port = 4173 } = {}) {
  if (url) return url.endsWith("/") ? url : url + "/";
  const dist = join(ROOT, "packages", "client", "dist", "index.html");
  if (build || !existsSync(dist)) {
    console.log("Baue den Client …");
    execFileSync(process.execPath, [join(ROOT, "node_modules", "vite", "bin", "vite.js"), "build", "--config", "packages/client/vite.config.ts", "--logLevel", "warn"], { cwd: ROOT, stdio: "inherit" });
  }
  run(process.execPath, [join(ROOT, "node_modules", "vite", "bin", "vite.js"), "preview", "--config", "packages/client/vite.config.ts", "--port", String(port), "--strictPort"]);
  const base = `http://localhost:${port}/`;
  await waitHttp(base, 30000);
  return base;
}

/** Koop-Server auf 8787 (der Client verbindet sich auf localhost dorthin). */
export async function startKoop() {
  try { await fetch("http://localhost:8787/"); return; } catch { /* nicht da: starten */ }
  run(process.execPath, ["--import", "tsx", "packages/server/src/index.ts"], { PORT: "8787" });
  await waitHttp("http://localhost:8787/", 30000);
}

export function stopAll() {
  for (const p of procs) { p.stopping = true; p.kill("SIGTERM"); }
}

/** Hängt Fehlersammler an eine Seite: Seitenfehler und console.error zählen als Fehler, Warnungen werden mitgeschrieben.
 *  `allow` nimmt Fehlermeldungen aus, die ein Test absichtlich auslöst (etwa ein nicht erreichbarer Server). */
/**
 * Drückt auf dem Startbildschirm von selbst START, damit Prüfungen wie bisher im Hauptmenü beginnen. Den Startbildschirm
 * selbst prüft tests/ui/neues.mjs; dort steht `window.lwStartbild = true` im Fenster, dann bleibt er stehen.
 * Den Namens-Vorspann davor beendet es sofort, außer mit `window.lwNamenZeigen = true`.
 */
export function startWeiter(page) {
  return page.addInitScript(() => {
    const druecke = () => {
      const namen = document.querySelector("#namen:not(.out)");
      if (namen && !window.lwNamenZeigen) namen.dispatchEvent(new Event("animationend"));
      if (!window.lwStartbild) document.querySelector(".start-knopf")?.click();
    };
    new MutationObserver(druecke).observe(document, { childList: true, subtree: true });
  });
}

export function watch(page, tag, log, allow = null) {
  startWeiter(page).catch(() => { /* Seite schon zu */ });
  page.on("pageerror", (e) => log.errors.push(`${tag} Seitenfehler: ${e.stack || e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error" && allow && allow.test(m.text())) log.warnings.push(`${tag} erwartet: ${m.text()}`);
    else if (m.type() === "error") log.errors.push(`${tag} Konsole: ${m.text()}`);
    else if (m.type() === "warning") log.warnings.push(`${tag} Warnung: ${m.text()}`);
  });
  page.on("crash", () => log.errors.push(`${tag}: Seite abgestürzt`));
}

/** Bildschirmpunkt einer Rasterposition. Das Feld (32 × 18 Zellen) ist die erste Ebene in `.stage`; daneben liegt nur gezeichnete Landschaft. */
/** Rechteck des Spielfelds in Client-Pixeln. Die Zeichenflächen reichen bei gemalten Karten darüber hinaus. */
export async function feldRect(page) {
  return page.$eval(".stage .layer-main", (e) => { const b = e.getBoundingClientRect(), [x, y, w, h] = e.dataset.feld.split(" ").map(Number); return { l: b.left + x, t: b.top + y, w, h }; });
}

export async function cellToClient(page, x, y) {
  const r = await feldRect(page);
  return [r.l + (x / 32) * r.w, r.t + (y / 18) * r.h];
}

export async function kerne(page) {
  return page.$eval(".pill-kerne .num", (e) => parseInt(e.textContent.replace(/\D/g, ""), 10));
}

/** Wie `kerne`, wartet aber, bis die Zahl steht: Sie rollt nach jedem Kauf und Verdienst. Höchstens 3 s, denn in einer Runde kommt laufend etwas dazu. */
export async function kerneRuhig(page) {
  let neu = await kerne(page);
  for (let alt = -1, gleich = 0, t = 0; gleich < 2 && t < 3000; t += 90) { await page.waitForTimeout(90); alt = neu; neu = await kerne(page); gleich = alt === neu ? gleich + 1 : 0; }
  return neu;
}

export function ensureShots() { mkdirSync(SHOTS, { recursive: true }); }

/** Kleiner, deterministischer Zufall (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Filter der Bauleiste öffnen (seitlich scrollende Chips, in jeder Bildschirmklasse gleich). */
export async function reiter(page, name) {
  // In der schmalen Leiste gibt es keine Reiter: dort stehen alle Affen untereinander
  const tab = page.locator(`.bb-tab[aria-label^="${name}"]`);
  if (await tab.isVisible().catch(() => false)) await tab.click();
}

/** Was eine Banane und der Festbetrag der Affenbank im Modus wert sind, aus den Daten gerechnet (das Balancing darf die Zahlen ändern). */
export function plantageWerte(modus = "leicht") {
  const lies = (f) => JSON.parse(readFileSync(join(ROOT, "data", f), "utf8"));
  const t = lies("towers.json").tuerme.find((x) => x.id === "T28"), m = lies("modes.json").modi.find((x) => x.id === modus);
  const bank = t.pfade.B[2].effekte.find((e) => e.spezial === "bank").param.grund;
  return { banane: Math.round(t.angriff.spezial.plantage.wert * m.kerneFaktor), grund: Math.round(bank * m.kerneFaktor) };
}

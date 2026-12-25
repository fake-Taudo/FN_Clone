#!/usr/bin/env node
// Abnahme der Oberfläche ohne Mensch (Teil 4, Kapitel 12): die acht automatischen Prüfungen und der Funktionsdurchlauf.
//
//   node tests/ui/check-ui.mjs [--build] [--nur messung,farben,ablauf,neues,freunde,zugang,leistung,git,tests] [--basis bananen-system]
//
//   messung   1 Überlauf · 2 Tippflächen · 3 Schrift · 4 Kontrast · 5 Konsole und Bilder (alle Bildschirme, 8 Größen, Pixelverhältnis 2)
//   farben    6 Pfadfarben in Panel, Werkbuch und Katalog
//   git       7 Werte der Ballons unverändert seit Beginn von Teil 4, Türme und Wirtschaft seit den 27 neuen Türmen, Modi seit den Spielarten, Karten seit dem gemalten Look
//   neues     Laden, Startbild, Affenmenü, Tagesgeschenk, Helden, Turm-XP, Leistungsanzeige und Spielarten auf drei Größen
//   freunde   Freunde, Koop-Seite, Schnelles Spiel und Koop-Tagesaufgabe mit echtem Server und drei Browsern auf vier Größen
//   tests     8 vorhandene Tests unverändert und grün, dazu der Vergleich der Simulation mit dem festgelegten Stand
//   ablauf    Funktionsdurchlauf (Anhang A) auf vier Größen
//   zugang    Tastatur, Drehen, Ziehen, Anzeigehilfen (Kapitel 9)
//   leistung  Rechenzeit je Bild (Kapitel 9), läuft allein
//
// Ergebnis: Zeilen auf der Konsole und docs/ui-screens/check-ui.json. Code 1, sobald etwas rot ist.
import { execFileSync, spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, launch, ROOT, startGame, startKoop, stopAll } from "../../tools/ui/lib.mjs";
import { ablauf } from "./ablauf.mjs";
import { neueSeite, partie, setze, testprofil, waehle } from "./gemeinsam.mjs";
import { freunde } from "./freunde.mjs";
import { leistung } from "./leistung.mjs";
import { affen, anzeige, neues } from "./neues.mjs";
import { spielarten, spielende } from "./spielarten.mjs";
import { drehen, hilfen, tastatur, ziehen } from "./zugang.mjs";

const opt = args();
const want = (k) => typeof opt.nur !== "string" || opt.nur.split(",").includes(k);
const t0 = Date.now(), ergebnis = {}, log = { errors: [], warnings: [] };
/** Meldet in eine Gruppe; gedruckt wird die Gruppe am Stück, damit nebenläufige Teile lesbar bleiben. */
const gruppe = (name) => { const l = (ergebnis[name] ??= []); return (ok, text) => { l.push({ ok: !!ok, text }); return ok; }; };
const drucke = (name, titel) => { console.log(`\n${titel}`); for (const { ok, text } of ergebnis[name] ?? []) console.log(`  ${ok ? "✓" : "✗"} ${text}`); };
const sicher = async (name, was, fn) => { try { await fn(gruppe(name)); } catch (e) { gruppe(name)(false, `${was}: ${String(e.message).split("\n").slice(0, 3).join(" ")}`); } };
const kind = (cmd, a) => new Promise((ja) => { const p = spawn(cmd, a, { cwd: ROOT }); let aus = ""; p.stdout.on("data", (d) => (aus += d)); p.stderr.on("data", (d) => (aus += d)); p.on("close", (code) => ja({ code, aus })); });
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();

async function messung(pruefe) {
  const r = await kind("node", ["tests/ui/screens.mjs", "--out", "nachher", "--messen", "--ohne-bilder", "--scale", "2", "--parallel", ["ablauf", "zugang", "neues"].some(want) ? "2" : "4", "--port", "4191"]);
  const m = JSON.parse(readFileSync(join(ROOT, "docs/ui-screens/nachher/messung.json"), "utf8")), zahl = Object.keys(m).length;
  const T = { ueberlauf: "1 · kein Überlauf, nichts abgeschnitten", tippflaeche: "2 · Tippflächen ≥ 48 × 48 px", schrift: "3 · Schrift ≥ 14 px", kontrast: "4 · Kontrast ≥ 4,5:1", bilder: "5 · keine fehlenden Bilder" };
  for (const [k, text] of Object.entries(T)) {
    const funde = Object.entries(m).flatMap(([wo, x]) => (x[k] ?? ["nicht gemessen"]).map((s) => `${wo}: ${s}`));
    pruefe(funde.length === 0, `${text} (${zahl} Bildschirme)` + (funde.length ? ` – ${funde.length} Funde: ${funde.slice(0, 5).join(" · ")}` : ""));
  }
  pruefe(r.code === 0, "5 · keine Konsolenfehler, alle Bildschirme erreicht" + (r.code ? " – " + r.aus.split("\n").filter((z) => /✗|Fehl|Konsole/.test(z)).slice(0, 5).join(" · ") : ""));
}

async function farben(browser, base, pruefe) {
  const { ctx, page } = await neueSeite(browser, "desktop-1440", "farben", log, testprofil());
  const lese = (raum) => page.evaluate((r) => {
    const rgb = (v) => { const e = document.createElement("i"); e.style.color = v; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
    const aus = {};
    for (const p of ["A", "B", "C"]) {
      const l = [...document.querySelectorAll(`${r} .pfad-ab.pfad-${p}`)];
      aus[p] = { zahl: l.length, farben: [...new Set(l.map((e) => getComputedStyle(e, null).backgroundColor === "rgba(0, 0, 0, 0)" ? rgb(getComputedStyle(e).getPropertyValue("--pc")) : getComputedStyle(e).backgroundColor))], soll: rgb(`var(--c-path-${p.toLowerCase()})`), variable: l.every((e) => e.style.getPropertyValue("--pc").trim() === `var(--c-path-${p.toLowerCase()})`) };
    }
    return aus;
  }, raum);
  const orte = {};
  await partie(page, base); await waehle(page, await setze(page, "q")); orte.Panel = await lese(".tpanel");
  await page.goto(base); await page.waitForSelector(".main-menu"); await page.click(".mm-buch"); await page.waitForSelector(".wb-tile"); await page.locator(".wb-tile").nth(1).click(); await page.waitForTimeout(500);
  orte.Werkbuch = await lese(".wb-screen");
  await page.goto(`${base}?ui-katalog`); await page.waitForSelector(".pfad-ab", { timeout: 15000 }); orte.Katalog = await lese("body");
  for (const p of ["A", "B", "C"]) {
    const l = Object.values(orte).map((o) => o[p]);
    pruefe(l.every((x) => x.zahl > 0 && x.variable && x.farben.length === 1 && x.farben[0] === l[0].soll), `6 · Pfad ${p} hat in ${Object.keys(orte).join(", ")} dieselbe Farbe aus der CSS-Variablen (${l[0].soll})` + ` [${l.map((x) => `${x.zahl}× ${x.farben.join("/")}`).join(", ")}]`);
  }
  const hart = git("grep", "-niE", "#(00C7BE|FF9500|AF52DE)", "--", "packages/client/src").split("\n").filter((z) => !/\/tokens\.(css|ts):/.test(z));
  pruefe(hart.length === 0, "6 · keine Pfadfarbe steht außerhalb der Token-Dateien" + (hart.length ? ": " + hart.slice(0, 3).join(" · ") : ""));
  await ctx.close();
}

/** Beginn von Teil 4: letzter gemeinsamer Stand mit dem Zweig von Teil 3. */
function basis() {
  const name = typeof opt.basis === "string" ? opt.basis : "bananen-system";
  for (const n of [`origin/${name}`, name]) try { return git("merge-base", "HEAD", n); } catch { /* nächster Name */ }
  throw new Error(`Vergleichsstand ${name} fehlt (git fetch origin ${name})`);
}
const geaendert = (von, ...pfade) => git("diff", "--name-only", "--relative", von, "--", ...pfade).split("\n").filter(Boolean);

/** Stand, auf dem die 27 neuen Türme und ihre Balance festgelegt wurden (siehe DECISIONS.md). Bei gewollten Änderungen hier nachziehen. */
const STAND_TUERME = "a910560";
/** Stand, auf dem die Regeln und Werte aller Spielarten festgelegt wurden (freies Spiel und Tagesaufgabe kamen später als eigene Blöcke dazu). */
const STAND_ARTEN = "ebed005";
/** Stand, auf dem alle 20 gemalten Karten und ihre Strecken festgelegt wurden. */
const STAND_KARTEN = "bdbf868";

function gitVergleich(pruefe) {
  // Ballons und Musik sind seit Teil 3 unverändert (Ballons bis auf Texte und gezeichnete Länge, Musik bis auf Titel). Türme, Fähigkeiten, Modi, Wirtschaft und später
  // die Karten wurden auf Wunsch neu gemacht; sie werden mit dem Stand verglichen, der dabei festgelegt wurde.
  const b0 = basis(), ohneText = (json) => JSON.stringify(JSON.parse(json), (k, v) => (k === "text" || k === "laenge" ? undefined : v));
  pruefe(ohneText(git("show", `${b0}:lianenwerk/data/enemies.json`)) === ohneText(readFileSync(join(ROOT, "data/enemies.json"), "utf8")), `7 · Ballons: alle Werte wie in ${b0.slice(0, 7)}, nur Beschreibungen und die gezeichnete Länge der Zeppeline dürfen anders sein`);
  const ohneTitel = (json) => JSON.stringify(JSON.parse(json), (k, v) => (k === "titel" ? undefined : v));
  pruefe(ohneTitel(git("show", `${b0}:lianenwerk/data/music.json`)) === ohneTitel(readFileSync(join(ROOT, "data/music.json"), "utf8")), `7 · Musik: alle Stücke wie in ${b0.slice(0, 7)}, nur Titel dürfen anders sein`);
  const arten = (json) => { const { freispiel, tagesaufgabe, ...rest } = JSON.parse(json); return JSON.stringify(rest); };
  pruefe(arten(git("show", `${STAND_ARTEN}:lianenwerk/data/spielarten.json`)) === arten(readFileSync(join(ROOT, "data/spielarten.json"), "utf8")), `7 · Spielarten: Regeln und Werte wie in ${STAND_ARTEN}`);
  for (const [b, text, pfade] of [
    [STAND_TUERME, "Türme und Fähigkeiten", ["data/towers.json", "data/abilities.json"]],
    [STAND_ARTEN, "Modi", ["data/modes.json"]],
    [STAND_KARTEN, "Karten", ["data/maps"]],
    [STAND_TUERME, "Balance und Bananen", ["data/balance.json", "data/bananen.json"]],
  ]) {
    const l = geaendert(b, ...pfade);
    pruefe(l.length === 0, `7 · ${text}: keine Änderung seit ${b.slice(0, 7)}` + (l.length ? ` – ${l.length} Dateien: ${l.slice(0, 5).join(", ")}` : ""));
  }
}

async function tests(pruefe) {
  const b = basis(), l = geaendert(b, "tests/*.test.ts", "tests/ballon/*.ts", "tests/ballon/*.json", "tests/bananen/*.ts", "tests/bananen/*.json");
  pruefe(true, `8 · seit ${b.slice(0, 7)} geänderte ältere Testdateien: ${l.length ? l.join(", ") : "keine"}`);
  const v = await kind("npx", ["vitest", "run", "--reporter=dot"]);
  const z = (/Tests\s+(.+)/.exec(v.aus.replace(/\u001b\[[0-9;]*m/g, "")) ?? [])[1] ?? "?";
  pruefe(v.code === 0, `8 · alle Unit-Tests grün: ${z}`);
  const r = await kind("npx", ["tsx", "tests/bananen/regression.ts"]);
  pruefe(r.code === 0, "8 · Simulation bit-identisch zum festgelegten Stand (regression.ts)" + (r.code ? " – " + r.aus.split("\n").filter(Boolean).slice(-2).join(" ") : ""));
}

const base = await startGame({ build: !!opt.build, port: 4199 });
if (want("freunde") || want("zugang")) await startKoop(); // auch „Hilfen“ öffnet die Freunde-Seite
const browser = await launch();
try {
  if (want("git")) await sicher("git", "git", async (p) => gitVergleich(p));
  await Promise.all([
    want("messung") && sicher("messung", "Messung", messung),
    (async () => {
      if (want("farben")) await sicher("farben", "Farben", (p) => farben(browser, base, p));
      const auftraege = [
        ...(want("ablauf") ? ["ipad-quer", "ipad-hoch-app", "desktop-1440", "handy-quer-844"].map((vp) => () => sicher("ablauf", vp, (p) => ablauf(browser, base, vp, log, p))) : []),
        ...(want("neues") ? ["ipad-quer", "ipad-hoch-app", "handy-quer-844"].flatMap((vp) => [neues, anzeige, affen, spielarten, spielende].map((f) => () => sicher("neues", vp, (p) => f(browser, base, vp, log, p)))) : []),
        ...(want("freunde") ? ["ipad-quer", "ipad-hoch-app", "handy-quer-844", "handy-hoch"].map((vp) => () => sicher("freunde", vp, (p) => freunde(browser, base, vp, log, p))) : []),
        ...(want("zugang") ? [tastatur, drehen, ziehen].map((f) => () => sicher("zugang", f.name, (p) => f(browser, base, log, p))) : []),
        ...(want("zugang") ? ["ipad-quer", "ipad-hoch-safari", "handy-quer-844"].map((vp) => () => sicher("zugang", "Hilfen " + vp, (p) => hilfen(browser, base, vp, log, p))) : []),
      ];
      await Promise.all([1, 2].map(async () => { for (let a; (a = auftraege.shift());) await a(); }));
    })(),
  ]);
  if (want("tests")) await sicher("tests", "Tests", tests);
  if (want("leistung")) for (const o of [{ vp: "ipad-quer", drossel: 4, budget: 33.3 }, { vp: "desktop-1440", drossel: 1, budget: 16.7 }]) await sicher("leistung", o.vp, (p) => leistung(browser, base, log, p, o));
  gruppe("konsole")(log.errors.length === 0, "5 · keine Konsolenfehler im Funktionsdurchlauf" + (log.errors.length ? ": " + log.errors.slice(0, 5).join(" · ") : ""));
} finally { await browser.close(); stopAll(); }

const TITEL = { messung: "Messung aller Bildschirme", farben: "Pfadfarben", git: "Unberührte Teile", tests: "Vorhandene Tests", ablauf: "Funktionsdurchlauf", neues: "Startbild, Affenmenü, Tagesgeschenk, Helden, Turm-XP und Leistungsanzeige", freunde: "Freunde, Koop-Seite und Tagesaufgabe", zugang: "Eingabe und Barrierefreiheit", leistung: "Leistung", konsole: "Konsole" };
for (const [k, titel] of Object.entries(TITEL)) if (ergebnis[k]) drucke(k, titel);
const alle = Object.values(ergebnis).flat(), rot = alle.filter((x) => !x.ok).length, sek = Math.round((Date.now() - t0) / 1000);
if (typeof opt.nur !== "string") writeFileSync(join(ROOT, "docs/ui-screens/check-ui.json"), JSON.stringify({ stand: git("rev-parse", "--short", "HEAD"), sekunden: sek, gruen: alle.length - rot, rot, ergebnis }, null, 1) + "\n");
console.log(`\n${rot ? "✗" : "✓"} check-ui: ${alle.length - rot} grün, ${rot} rot (${sek} s)`);
process.exit(rot ? 1 : 0);

#!/usr/bin/env node
// Leistung mit 3 Plantagen und vielen liegenden Bananen im Bild (Teil 3, Kapitel 5 „Last“ und 8 Punkt 11).
//
// Zwei gleiche Partien auf M01, einmal leer, einmal mit drei Plantagen auf Produktion Stufe 3, deren Bananen
// liegen bleiben (bis 10 je Plantage, mehr als auf jeder anderen Stufe; Pfad B ist die Bank und lässt nichts liegen).
// Verglichen wird im selben Lauf: die reine Zeichenzeit je Bild (JavaScript) und die Bilddauer. Das kopflose Chromium
// zeichnet in Software; deshalb zählt der Unterschied, nicht die absolute Bildrate.
//
//   node tests/bananen/leistung.mjs [--build] [--port 4198] [--sekunden 8]
import { affenBis } from "../ui/gemeinsam.mjs";
import { readFileSync } from "node:fs";
import { GESEHEN, args, launch, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";
import { FREI, kaufe, setze } from "./plantage-screens.mjs";

/** Erlaubt: höchstens so viel mehr Zeichenzeit je Bild (ms) und höchstens so viel längere Bilder (Anteil). */
const MEHR_MS = 2, MEHR_BILD = 0.1;
const opt = args(), sekunden = Number(opt.sekunden ?? 8);
const log = { errors: [], warnings: [] };
const hinweise = Object.keys(JSON.parse(readFileSync(new URL("../../data/texts.de.json", import.meta.url), "utf8")).hinweise);
const PROFIL = { schemaVersion: 1, tuerme: affenBis(50), name: "Last", level: 50, xp: 0, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true, gesehen: GESEHEN, hinweise, neu: [], siegel: {}, stats: {}, werkbuch: { rostlinge: [], waechter: [], bosse: [] } };
const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4198) });
process.on("unhandledRejection", (e) => { console.error(e); stopAll(); process.exit(1); });
const browser = await launch();

async function partie(plantagen) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((p) => localStorage.setItem("lianenwerk.profil", JSON.stringify(p)), PROFIL);
  const page = await ctx.newPage();
  watch(page, "leistung", log);
  await page.goto(`${base}?debug=1&perf=1&unlockall=1&karte=M01&modus=leicht`);
  await page.waitForSelector(".rules-card .btn.primary, .rules-card button.primary", { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.click(".rules-card button.primary");
  await page.click(".dbg-toggle");
  for (let i = 0; i < 12; i++) await page.getByRole("button", { name: /\+1000/ }).click();
  await page.click(".dbg-toggle");
  const orte = [];
  for (let i = 0; i < plantagen; i++) { const o = await setze(page, FREI.filter((s) => !orte.includes(s))); if (!o) throw new Error("Plantage nicht gebaut"); orte.push(o); await kaufe(page, o, [["A", 3]]); await page.keyboard.press("Escape"); await page.waitForTimeout(250); }
  await page.click(".go-btn");
  await page.waitForTimeout(plantagen ? 14000 : 5000); // volle Beete
  await page.evaluate(() => window.__lwFrames());
  await page.waitForTimeout(sekunden * 1000);
  const f = await page.evaluate(() => window.__lwFrames()), n = (await page.evaluate(() => window.__lwErnte())).bananen.length;
  await ctx.close();
  const mal = f.filter((_, i) => i % 2 === 0), bild = f.filter((_, i) => i % 2 === 1), mittel = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  return { bananen: n, bilder: mal.length, zeichnen: mittel(mal), p95: [...mal].sort((a, b) => a - b)[Math.floor(mal.length * 0.95)], bild: mittel(bild) };
}

const zeile = (l, r) => console.log(`  ${l.padEnd(13)} ${String(r.bananen).padStart(2)} Bananen · ${(1000 / r.bild).toFixed(0)} Bilder/s · Zeichnen Ø ${r.zeichnen.toFixed(2)} ms, P95 ${r.p95.toFixed(2)} ms`);
let ok = false;
try {
  const ohne = await partie(0), mit = await partie(3);
  zeile("ohne", ohne); zeile("3 Plantagen", mit);
  const mehr = mit.zeichnen - ohne.zeichnen, bild = mit.bild / ohne.bild - 1;
  ok = mit.bananen >= 12 && mehr <= MEHR_MS && bild <= MEHR_BILD && !log.errors.length;
  if (mit.bananen < 12) console.log(`✗ Nur ${mit.bananen} Bananen im Bild, mindestens 12 nötig: Die Messung sagt so nichts aus.`);
  console.log(`${ok ? "✓" : "✗"} Leistung: ${mehr >= 0 ? "+" : ""}${mehr.toFixed(2)} ms Zeichenzeit je Bild (erlaubt ${MEHR_MS}), Bilddauer ${bild >= 0 ? "+" : ""}${(100 * bild).toFixed(0)} % (erlaubt ${100 * MEHR_BILD} %)`);
} finally { await browser.close(); stopAll(); }
if (log.errors.length) console.error("✗ Konsolenfehler:\n  " + log.errors.join("\n  "));
process.exit(ok ? 0 : 1);

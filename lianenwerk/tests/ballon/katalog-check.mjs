#!/usr/bin/env node
// Katalogseite ohne Fehler (Teil 2, Kapitel 10 Punkt 5): ?ballon-katalog mit allen Ballons, Modifikatoren, Zeppelinen
// und Luftschiffen; Graustufentest (Nachbarn der Basiskette unterscheidbar), Maßstab 2×, Graustufen- und
// Farbenblind-Schalter, dazu die Szenen mit dem echten Renderer (Auren und Status, Luftschiffe).
//
//   node tests/ballon/katalog-check.mjs [--url URL] [--port 4186]
import { args, launch, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args();
const log = { errors: [], warnings: [] };
const base = await startGame({ url: opt.url, port: Number(opt.port ?? 4186) });
process.on("unhandledRejection", (e) => { console.error(e); stopAll(); process.exit(1); });
const browser = await launch();
const out = [];
let ok = true;
const fail = (m) => { ok = false; out.push("✗ " + m); };
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  watch(page, "katalog", log);
  await page.goto(base + "?ballon-katalog");
  await page.waitForFunction(() => window.__katalogCheck, null, { timeout: 60000 });
  const chk = await page.evaluate(() => window.__katalogCheck);
  const figures = await page.$$eval(".katalog canvas", (l) => l.length);
  const blank = await page.$$eval(".katalog canvas", (l) => l.filter((c) => {
    const x = c.getContext("2d"); if (!x || !c.width || !c.height) return true;
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < d.length; i += 16) if (d[i] > 0) return false;
    return true;
  }).length);
  out.push(`Katalog: ${figures} Bilder, ${blank} leer; Graustufentest ${chk.pairs.length} Paare, kleinster Abstand ${Math.min(...chk.pairs.map((p) => p.d)).toFixed(1)} (Ziel ≥ ${chk.min})`);
  if (!chk.ok) fail("Graustufentest: " + chk.pairs.filter((p) => !p.ok).map((p) => `${p.a}/${p.b} ${p.d.toFixed(1)}`).join(", "));
  if (figures < 100) fail(`nur ${figures} Bilder`);
  if (blank > 0) fail(`${blank} leere Bilder`);
  // Schalter (die Leiste wird bei jedem Klick neu gezeichnet, darum jedes Mal neu suchen): 2× und zurück auf 1×,
  // Graustufen an/aus, Farbenblind-Muster an/aus. Die übrigen Knöpfe starten Lasttest und Szenen (unten geprüft).
  const nth = (i) => page.locator(".katalog .bar button").nth(i);
  for (const [a, b] of [[1, 0], [2, 2], [3, 3]]) { await nth(a).click(); await page.waitForTimeout(300); await nth(b).click(); await page.waitForTimeout(200); }
  out.push("Schalter: Maßstab 2×/1×, Graustufen, Farbenblind-Muster an und aus");
  for (const mode of ["szene", "luftschiffe"]) {
    await page.goto(base + "?ballon-katalog=" + mode);
    await page.waitForTimeout(3500);
    const canvases = await page.$$eval("canvas", (l) => l.length);
    out.push(`Szene „${mode}“: ${canvases} Zeichenflächen`);
    if (!canvases) fail(`Szene ${mode} ohne Zeichenfläche`);
  }
} finally {
  await browser.close();
  stopAll();
}
if (log.errors.length) fail("Konsolenfehler:\n  " + log.errors.join("\n  "));
for (const l of out) console.log(l.startsWith("✗") ? l : "  " + l);
console.log(ok ? "✓ Katalogseite ohne Fehler" : "✗ Katalogseite mit Fehlern");
process.exit(ok ? 0 : 1);

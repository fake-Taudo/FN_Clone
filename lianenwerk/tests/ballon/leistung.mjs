#!/usr/bin/env node
// Leistungstest des Ballon-Umbaus (Teil 2, 5.8 und Kapitel 10): n Ballons laufen über M01, gezeichnet vom echten
// Spiel-Renderer (Katalogseite ?ballon-katalog=last). Gemessen werden Bildrate, Frame-Zeit Ø/P95 und die reine
// Zeichenzeit des Renderers (JavaScript) je Frame.
//
//   node tests/ballon/leistung.mjs                        400 Ballons der Basiskette, ohne Drossel
//   node tests/ballon/leistung.mjs --n 400 --drossel 4    mit vierfach gedrosselter CPU (Tablet-Ersatz)
//   node tests/ballon/leistung.mjs --typen alle           alle Ballon-Arten gemischt (inklusive Auren)
//   node tests/ballon/leistung.mjs --query auren=0         Zusatz-Parameter für die Seite (hier: keine vollen Aura-Bilder)
//
// Hinweis: Das kopflose Chromium zeichnet in Software. Die Werte sind deshalb strenger als auf einem Gerät mit GPU;
// verglichen wird immer mit der leeren Szene (n = 0) im selben Lauf.
import { args, launch, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args();
const n = Number(opt.n ?? 400);
const throttle = Number(opt.drossel ?? 1);
const typen = String(opt.typen ?? "basis");
const minFps = Number(opt.min ?? 0);
const log = { errors: [], warnings: [] };

const base = await startGame({ url: opt.url, build: !!opt.build });
process.on("unhandledRejection", (e) => { console.error(e); stopAll(); process.exit(1); });
const browser = await launch();

async function run(count) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  watch(page, "leistung", log);
  if (throttle > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle }); }
  await page.goto(`${base}?ballon-katalog=last&n=${count}` + (typen === "basis" ? "&typen=basis" : "") + (opt.query ? "&" + opt.query : ""));
  await page.waitForFunction(() => window.__katalogLast, null, { timeout: 150000 });
  const r = await page.evaluate(() => window.__katalogLast);
  await ctx.close();
  return r;
}

let ok = true;
try {
  const leer = await run(0);
  const voll = await run(n);
  const line = (l, r) => `  ${l.padEnd(18)} ${String(r.fps).padStart(3)} Bilder/s · Frame Ø ${r.avg} ms · P95 ${r.p95} ms · Zeichnen Ø ${r.render} ms (P95 ${r.renderP95} ms)` +
    (r.sprites !== undefined ? ` · neue Sprites ${r.neuJeBild}/Bild, Cache ${r.sprites} (${r.spriteMB} MB), eingeschwungen nach ${r.einschwingen} s` : "");
  console.log(`Leistung (Drossel ${throttle}×, Typen ${typen}):`);
  console.log(line("leere Szene", leer));
  console.log(line(`${n} Ballons`, voll));
  if (minFps && voll.fps < minFps) { ok = false; console.error(`✗ unter ${minFps} Bilder/s`); }
} finally {
  await browser.close();
  stopAll();
}
if (log.errors.length) { ok = false; console.error("✗ Konsolenfehler:\n  " + log.errors.join("\n  ")); }
process.exit(ok ? 0 : 1);

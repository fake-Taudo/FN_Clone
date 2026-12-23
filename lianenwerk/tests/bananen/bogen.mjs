#!/usr/bin/env node
// Bildbogen der Plantage (Teil 3, Kapitel 3 und 8): alle Ausbaustufen, Bananen in jedem Zustand, Geldsack,
// Träger-Affe und die 17 neuen Requisiten auf einen Blick. Zeichnet mit dem echten Spielcode, ohne Partie.
//
//   node tests/bananen/bogen.mjs [--out docs/bananen-screens/nachher]
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { args, launch, ROOT } from "../../tools/ui/lib.mjs";

const { build } = createRequire(join(ROOT, "package.json"))("esbuild");
const opt = args();
const OUT = join(ROOT, typeof opt.out === "string" ? opt.out : "docs/bananen-screens/nachher");
mkdirSync(OUT, { recursive: true });

const def = JSON.parse(readFileSync(join(ROOT, "data", "towers.json"), "utf8")).tuerme.find((t) => t.id === "T28");
const code = `
import { drawTower } from "./packages/client/src/render/towerArt";
import { ErnteView, traeger } from "./packages/client/src/render/ernteArt";
import { drawIcon } from "./packages/client/src/render/svgIcon";
import { affenbild } from "./packages/client/src/kunst/affen";
Object.assign(window, { drawTower, ErnteView, traeger, drawIcon, affenbild });
`;
const r = await build({ stdin: { contents: code, resolveDir: ROOT, loader: "ts" }, bundle: true, write: false, format: "iife", logLevel: "error", alias: { "@sim": join(ROOT, "packages/sim/src"), "@data": join(ROOT, "data") } });

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
const fehler = [];
page.on("pageerror", (e) => fehler.push(e.message));
await page.setContent(`<style>body{margin:0;background:#8fc76a;font:600 15px system-ui;color:#2b2d42}canvas{display:block}</style><canvas id="a" width="1500" height="1000"></canvas>`);
await page.addScriptTag({ content: r.outputFiles[0].text });

const stufen = [
  ["Stufe 0", 0, 0, 0], ["A1", 1, 0, 0], ["A2", 2, 0, 0], ["A3", 3, 0, 0], ["A4", 4, 0, 0], ["A5", 5, 0, 0],
  ["B1", 0, 1, 0], ["B2", 0, 2, 0], ["B3", 0, 3, 0], ["B4", 0, 4, 0], ["B5", 0, 5, 0], ["A2 B2", 2, 2, 0],
  ["C1", 0, 0, 1], ["C2", 0, 0, 2], ["C3", 0, 0, 3], ["C4", 0, 0, 4], ["C5", 0, 0, 5], ["B2 C2", 0, 2, 2],
  ["A5 B2", 5, 2, 0], ["A5 C2", 5, 0, 2], ["A2 B5", 2, 5, 0], ["B5 C2", 0, 5, 2], ["A2 C5", 2, 0, 5], ["B2 C5", 0, 2, 5],
];
// Bilder laden beim ersten Zeichnen: einmal anstoßen, kurz warten, dann richtig zeichnen
await page.evaluate(({ def }) => window.drawTower(document.createElement("canvas").getContext("2d"), def, 20, { t: 0, aim: 0, shotAge: 9, levels: { A: 0, B: 0, C: 0 } }), { def });
await page.waitForTimeout(400);
await page.evaluate(({ def, stufen }) => {
  const c = document.getElementById("a").getContext("2d");
  c.textAlign = "center";
  stufen.forEach(([name, A, B, C], i) => {
    const x = 125 + (i % 6) * 250, y = 190 + Math.floor(i / 6) * 248;
    c.save(); c.translate(x, y);
    window.drawTower(c, def, 72, { t: 1.1, aim: -0.4, shotAge: 9, levels: { A, B, C }, blinkSeed: 1, winkt: i % 6 === 5 ? 1 : 0 });
    c.restore();
    c.fillStyle = "#fff"; c.fillText(name, x, y + 52);
  });
}, { def, stufen });
await page.screenshot({ path: join(OUT, "08-plantage-stufen.jpg"), type: "jpeg", quality: 88 });

const namen = ["banane", "korb", "sparschwein", "kassenbuch", "tresor", "bankhaus", "dschungelbank", "duenger", "kuehlkiste", "staude", "goldbanane", "superstaude", "marktstand", "preisschild", "kundschaft", "handelskarren", "boerse"];
await page.evaluate((namen) => { const c = document.createElement("canvas").getContext("2d"); for (const n of namen) window.drawIcon(c, n, 0, 0, 10); }, namen);
await page.waitForTimeout(400);
await page.evaluate(({ def, namen }) => {
  const cv = document.getElementById("a"), c = cv.getContext("2d");
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 1500, 1000);
  c.textAlign = "center"; c.font = "600 15px system-ui";
  const Z = 2.6;
  const v = new window.ErnteView(); v.setScale(Z);
  const t = { id: 1, x: 3, y: 30, r: 0.8 }, T = new Map([[1, t]]);
  const zeige = (name, i, p, uhr) => {
    const x = 1.1 + (i % 7) * 1.55, y = 1.2;
    c.save(); c.scale(Z, Z);
    v.draw(c, [{ id: i * 3 + 1, tower: 1, x, y, wert: 20, golden: false, geboren: 0, haltbar: 16, ...p }], T, undefined, uhr, 1.4, 0.625, 0);
    c.restore(); c.fillStyle = "#fff"; c.fillText(name, x * 50 * Z, y * 50 * Z + 78);
  };
  zeige("frisch", 0, {}, 4); zeige("golden", 1, { golden: true }, 4); zeige("überreif", 2, {}, 11); zeige("fast faul", 3, {}, 15.2);
  zeige("golden überreif", 4, { golden: true }, 13); zeige("faul", 5, {}, 16.3); zeige("verschwindet", 6, {}, 16.9);
  c.save(); c.scale(Z, Z);
  v.drawSaecke(c, [{ tower: 1, n: 55 }], new Map([[1, { x: 1.4, y: 4.8, r: 0.8 }]]), undefined, 0.4, 1);
  v.drawSaecke(c, [{ tower: 1, n: 600 }], new Map([[1, { x: 3.4, y: 4.8, r: 0.8 }]]), undefined, 0.4, 1);
  window.traeger(c, 270, 170, 1, 1.02, "leer"); window.traeger(c, 330, 170, -1, 1.02, "voll"); window.traeger(c, 390, 170, 1, 1.05, "gold");
  c.restore();
  namen.forEach((n, i) => {
    const x = 60 + (i % 9) * 160, y = 560 + Math.floor(i / 9) * 210;
    c.fillStyle = "#FFF6E5"; c.beginPath(); c.roundRect(x, y, 120, 120, 20); c.fill();
    window.drawIcon(c, n, x + 60, y + 60, 96); window.drawIcon(c, n, x + 136, y + 106, 28);
    c.fillStyle = "#fff"; c.fillText(n, x + 60, y + 144);
  });
}, { def, namen });
await page.screenshot({ path: join(OUT, "09-bananen-und-requisiten.jpg"), type: "jpeg", quality: 88 });
await browser.close();
if (fehler.length) { console.error("✗ " + fehler.join("\n")); process.exit(1); }
console.log("✓ Bildbogen in " + OUT);

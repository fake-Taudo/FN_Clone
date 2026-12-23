#!/usr/bin/env node
// Bildraten-Messung als Ersatz für ein Mittelklasse-Handy (19.2 Performance): Pixel-7-Emulation (Touch, 2,6-fache
// Pixeldichte) mit vierfach gedrosselter CPU im kopflosen Chromium. Gezeichnet wird dort in Software, also eher
// strenger als auf einem echten Gerät mit GPU. Gemessen wird eine späte, volle Runde mit Boss bei ×1 und bei ×3,
// abgelesen aus der Leistungsanzeige (?perf=1): Bildrate, Frame-Zeit Ø und P95, Tick-Zeit, Entitäten.
//
//   npm run test:fps                     Messung mit Drossel 4
//   npm run test:fps -- --drossel 1      ohne Drossel
//   npm run test:fps -- --karte M10 --modus schwer
import { args, launch, playwright, startGame, stopAll, watch } from "./lib.mjs";

const opt = args();
const throttle = Number(opt.drossel ?? 4);
const map = String(opt.karte ?? "M10");
const mode = String(opt.modus ?? "schwer");
const seconds = Number(opt.sekunden ?? 15);
const log = { errors: [], warnings: [] };

const base = await startGame({ url: opt.url, build: !!opt.build, port: opt.port ? Number(opt.port) : undefined });
// Bei einem Fehler den Vorschau-Server nicht liegen lassen
process.on("uncaughtException", (e) => { console.error(e); stopAll(); process.exit(1); });
process.on("unhandledRejection", (e) => { console.error(e); stopAll(); process.exit(1); });
const browser = await launch();
const { devices } = playwright();
const ctx = await browser.newContext({ ...devices["Pixel 7 landscape"] });
const page = await ctx.newPage();
watch(page, "fps", log);
const cdp = await ctx.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });

/** Liest die Leistungsanzeige (wird alle 0,5 s erneuert). */
async function overlay() {
  const t = await page.textContent(".perf-overlay");
  const num = (re) => { const m = re.exec(t); return m ? Number(m[1].replace(",", ".")) : NaN; };
  return {
    fps: num(/FPS (\d+)/),
    avg: num(/Frame Ø ([\d.,]+)/),
    p95: num(/P95 ([\d.,]+)/),
    tick: num(/Tick Ø ([\d.,]+)/),
    ent: num(/Entitäten (\d+)/),
    rost: num(/(?:Rostlinge|Ballons) (\d+)/), // alte und neue Anzeige (Teil 2)
    dpr: num(/Auflösung ≤ ([\d.,]+)/),
  };
}

async function measure(label) {
  const rows = [];
  for (let i = 0; i < seconds * 2; i++) { await page.waitForTimeout(500); rows.push(await overlay()); }
  const v = rows.filter((r) => Number.isFinite(r.fps));
  const mean = (k) => v.reduce((s, r) => s + r[k], 0) / Math.max(1, v.length);
  const res = { label, fps: mean("fps"), fpsMin: Math.min(...v.map((r) => r.fps)), avg: mean("avg"), p95: Math.max(...v.map((r) => r.p95)), tick: mean("tick"), ent: Math.max(...v.map((r) => r.ent)), rost: Math.max(...v.map((r) => r.rost)), dpr: v.length ? v[v.length - 1].dpr : NaN };
  console.log(`  ${label.padEnd(22)} FPS Ø ${res.fps.toFixed(1)} (min ${res.fpsMin}) · Frame Ø ${res.avg.toFixed(1)} ms · P95 max ${res.p95.toFixed(1)} ms · Tick Ø ${res.tick.toFixed(2)} ms · bis ${res.ent} Entitäten (${res.rost} Ballons) · Auflösung zuletzt ≤ ${res.dpr}×`);
  return res;
}

const dbg = async (text, times = 1) => {
  await page.click(".dbg-toggle");
  for (let i = 0; i < times; i++) { await page.click(`.dbg-btn:has-text("${text}")`); await page.waitForTimeout(60); }
  await page.click(".dbg-toggle");
};

await page.goto(`${base}?debug=1&unlockall=1&perf=1&karte=${map}&modus=${mode}`);
await page.waitForSelector(".rules-card .btn.primary", { timeout: 30000 });
await page.waitForTimeout(2600);
await page.tap(".rules-card .btn.primary");
await page.waitForSelector(".perf-overlay");
console.log(`Bildrate auf ${map} ${mode}, Pixel 7 quer, CPU-Drossel ×${throttle}:`);
const out = [];
out.push(await measure("Bauphase"));
// Späte Runde: 44 Runden überspringen, Türme mit geschenkten Bananen auf freie Plätze, Runde starten
await dbg("Runde überspringen", 44);
await dbg("+1000", 12);
const stage = await page.$eval(".stage", (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; });
const keys = ["q", "w", "e", "r", "t"];
/** Offenes Fenster in der Partie (alles in .overlays außer Vignette, Bannern, Meldungen und Boss-Einblendung). */
const windowOpen = ".overlays > :not(.vignette):not(.banner-wrap):not(.toast):not(.meldungen):not(.boss-intro)";
for (let i = 0; i < 60; i++) {
  await page.keyboard.press(keys[i % keys.length]);
  const x = stage.l + ((3 + (i * 7) % 26) / 32) * stage.w, y = stage.t + ((2 + (i * 5) % 14) / 18) * stage.h;
  await page.mouse.click(x, y);
  await page.mouse.click(x, y, { button: "right" }); // bricht ein misslungenes Setzen ab, öffnet keine Pause
  // Ein Klick kann ein Fenster geöffnet haben (Werkbuch über die Rundenvorschau, Pause über das HUD): sofort mit Esc
  // schließen, sonst landen die nächsten Klicks darin (z. B. auf „Aufgeben“). Esc schließt, ohne etwas auszulösen.
  for (let k = 0; k < 3 && await page.$(windowOpen); k++) { await page.keyboard.press("Escape"); await page.waitForTimeout(150); }
}
await page.tap(".go-btn");
await page.waitForTimeout(4000);
out.push(await measure("späte Runde ×1"));
await page.tap(".go-btn.fight"); await page.tap(".go-btn.fight");
out.push(await measure("späte Runde ×3"));
await dbg("Boss sofort");
await page.waitForTimeout(1500);
out.push(await measure("Boss ×3"));

await browser.close();
stopAll();
if (log.errors.length) { console.log("Konsolenfehler:\n  " + log.errors.join("\n  ")); process.exit(1); }
console.log(JSON.stringify(out));

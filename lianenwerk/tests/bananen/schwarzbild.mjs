#!/usr/bin/env node
// Kein Schwarzbild, wenn die Qualitätsautomatik (18) auf langsamen Geräten die Auflösung senkt.
// Bremst jedes Bild künstlich auf unter 40 FPS und prüft nach jeder Größenänderung der Spielfeld-Leinwand,
// ob im selben Bild wieder gezeichnet wurde.  node tests/bananen/schwarzbild.mjs [--build] [--url URL] [--port 4194]
import { args, launch, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args(), log = { errors: [], warnings: [] };
const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4194) });
const browser = await launch();
let r = { wechsel: 0, schwarz: 0 };
try {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => {
    const st = (window.__bild = { wechsel: 0, schwarz: 0, an: false });
    const raf = window.requestAnimationFrame.bind(window);
    let offen = false;
    window.requestAnimationFrame = (f) => raf((t) => {
      if (st.an) { const e = performance.now() + 32; while (performance.now() < e); }
      f(t);
      if (!offen) return;
      offen = false;
      const cv = document.querySelector(".stage canvas"), d = cv.getContext("2d").getImageData(cv.width >> 1, cv.height >> 1, 1, 1).data;
      st.wechsel++; if (d[0] + d[1] + d[2] < 12) st.schwarz++;
    });
    const w = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, "width");
    Object.defineProperty(HTMLCanvasElement.prototype, "width", { ...w, set(v) { w.set.call(this, v); if (st.an && this.parentElement?.classList.contains("stage")) offen = true; } });
  });
  const page = await ctx.newPage();
  watch(page, "schwarzbild", log);
  await page.goto(`${base}?karte=M01&modus=leicht`);
  await page.waitForSelector(".stage canvas", { timeout: 20000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__bild.an = true; });
  await page.waitForFunction(() => window.__bild.wechsel >= 2, null, { timeout: 25000 }).catch(() => {});
  r = await page.evaluate(() => window.__bild);
} finally { await browser.close(); stopAll(); }
const ok = r.wechsel >= 2 && r.schwarz === 0 && !log.errors.length;
console.log(`${ok ? "✓" : "✗"} Qualitätsautomatik: ${r.wechsel} Wechsel, ${r.schwarz} schwarze Bilder${log.errors.length ? "\n" + log.errors.join("\n") : ""}`);
process.exit(ok ? 0 : 1);

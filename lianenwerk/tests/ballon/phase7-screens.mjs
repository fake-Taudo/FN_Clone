#!/usr/bin/env node
// Screenshots für Ballon-Umbau Phase 7 (Teil 2 Kapitel 7–9): Ballonkunde-Karten, Tutorial, Ballast-Hinweis,
// Schrottfriedhof mit Ballonresten, Windneigung im Schneesturm.
//
//   node tests/ballon/phase7-screens.mjs [--build] [--out phase-7]
//
// Bricht mit Fehlercode ab, wenn die Seite Konsolenfehler wirft.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GESEHEN, args, cellToClient, launch, ROOT, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args();
const OUT = join(ROOT, "docs", "ballon-screens", typeof opt.out === "string" ? opt.out : "phase-7");
mkdirSync(OUT, { recursive: true });
const log = { errors: [], warnings: [] };
const done = [];
const HINTS = Object.keys(JSON.parse(readFileSync(join(ROOT, "data", "texts.de.json"), "utf8")).hinweise);
const ALL = Array.from({ length: 27 }, (_, i) => "R" + String(i + 1).padStart(2, "0"));

function profile(o = {}) {
  return {
    schemaVersion: 1, name: "Screens", level: 50, xp: 0, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true, gesehen: GESEHEN,
    hinweise: HINTS, neu: [], siegel: {}, stats: {},
    werkbuch: { rostlinge: ALL.filter((id) => !["R10", "R11", "R13"].includes(id)), waechter: ["W1", "W2", "W3", "W4"], bosse: ["B1", "B2", "B3", "B4"] },
    ...o,
  };
}

async function shot(page, name, el = null) {
  await page.waitForTimeout(150);
  await (el || page).screenshot({ path: join(OUT, name + ".jpg"), type: "jpeg", quality: 84 });
  done.push(name);
  console.log("  ✓ " + name);
}

async function open(browser, base, query, prof, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await ctx.addInitScript((p) => { try { localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, prof);
  const page = await ctx.newPage();
  watch(page, query, log);
  await page.goto(base + query);
  await page.waitForSelector(".stage canvas", { timeout: 20000 });
  await page.waitForTimeout(1400);
  return { ctx, page };
}

/** Karten-Intro und Hinweis-Karten schließen (nicht mit Escape: das öffnet die Pause). */
async function dismiss(page, max = 4) {
  for (let i = 0; i < max; i++) {
    const btn = page.locator(".modal .card-btns button, .rules-card .btn.primary, .hint-card button").first();
    if (!(await btn.isVisible().catch(() => false))) break;
    await btn.click().catch(() => {});
    await page.waitForTimeout(250);
  }
}

async function main() {
  const base = await startGame({ url: opt.url, build: !!opt.build, port: 4183 });
  const browser = await launch();
  try {
    // 1) Ballonkunde: Basiskette, Immunität mit Konter-Tipp, Hochballon, Wächter-Zeppelin, Luftschiff mit vier Phasen
    {
      const { ctx, page } = await open(browser, base, "?unlockall=1&karte=M01&modus=leicht", profile());
      await dismiss(page);
      await page.keyboard.press("h");
      await page.waitForSelector(".wb-tabs [role=tab]");
      const tabs = page.locator(".wb-tabs [role=tab]");
      for (const [tab, name, file, bottom] of [
        [1, "Karmesin", "01-ballonkunde-karmesin", false],
        [1, "Gummiballon", "02-ballonkunde-gummi-konter", true],
        [1, "Höhenballon", "03-ballonkunde-hochballon", true],
        [1, "Traubenballon", "04-ballonkunde-traube", false],
        [2, "Torwächter-Zeppelin", "05-ballonkunde-zeppelin", true],
        [2, "Der Eisenwal", "06-ballonkunde-luftschiff", false],
        [2, "Der Eisenwal", "07-ballonkunde-luftschiff-phasen", true],
      ]) {
        await tabs.nth(tab).click(); await page.waitForTimeout(250);
        await page.locator(".wb-list button", { hasText: name }).first().click(); await page.waitForTimeout(350);
        if (bottom) await page.evaluate(() => { const d = document.querySelector(".wb-detail"); if (d) d.scrollTop = d.scrollHeight; });
        await shot(page, file);
      }
      // Unbekannter Eintrag: Silhouette und „???“
      await tabs.nth(1).click(); await page.waitForTimeout(250);
      await page.locator(".wb-list button", { hasText: "???" }).first().click(); await page.waitForTimeout(300);
      await shot(page, "08-ballonkunde-unbekannt");
      await ctx.close();
    }
    // 2) Tutorial (aus dem Hauptmenü, wie beim ersten Spiel): Begrüßung und „Los!“ mit der Matroschka-Erklärung
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((p) => { try { localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, profile({ tutorialErledigt: false, hinweise: [], level: 1 }));
      const page = await ctx.newPage();
      watch(page, "tutorial", log);
      await page.goto(base);
      await page.getByRole("button", { name: /^Spielen/ }).first().click();
      await page.waitForSelector(".tut-card", { timeout: 20000 });
      await page.waitForTimeout(1200);
      await shot(page, "09-tutorial-begruessung");
      await page.locator(".tut-card button", { hasText: "Weiter" }).first().click();
      await page.waitForTimeout(600);
      for (const [cx, cy] of [[18.3, 6.4], [14.2, 8.8], [12.4, 13]]) {
        const [x, y] = await cellToClient(page, cx, cy);
        await page.mouse.move(x, y); await page.keyboard.press("q"); await page.mouse.move(x + 1, y + 1); await page.mouse.click(x, y);
        await page.waitForTimeout(700);
        if (await page.locator(".tut-card", { hasText: "Ballons stecken ineinander" }).isVisible().catch(() => false)) break;
        await page.mouse.click(x, y, { button: "right" }).catch(() => {});
      }
      await shot(page, "10-tutorial-los-schichten");
      await ctx.close();
    }
    // 3) Hinweis „Boden-Ballons“: kommt, sobald ein Minen-Legger steht
    {
      const { ctx, page } = await open(browser, base, "?unlockall=1&karte=M01&modus=leicht", profile({ hinweise: HINTS.filter((k) => k !== "ballast") }));
      await dismiss(page);
      const tabs = page.locator(".bb-tab");
      for (let i = 0; i < (await tabs.count()); i++) {
        if (await page.locator('.bb-item[data-turm="T12"]').isVisible().catch(() => false)) break;
        if (await tabs.nth(i).isVisible()) await tabs.nth(i).click(); await page.waitForTimeout(150);
      }
      await page.locator('.bb-item[data-turm="T12"]').click();
      const [x, y] = await cellToClient(page, 18.3, 6.4);
      await page.mouse.move(x, y); await page.mouse.move(x + 1, y + 1); await page.mouse.click(x, y);
      await page.waitForSelector(".hint-card", { timeout: 8000 }).catch(() => {});
      await shot(page, "11-hinweis-ballast");
      await ctx.close();
    }
    // 4) Schrottfriedhof: Ballonreste, Fetzenhaufen, Propellermotoren, Ballastsäcke, Gasfässer
    {
      const { ctx, page } = await open(browser, base, "?unlockall=1&karte=M17&modus=leicht", profile());
      await dismiss(page);
      await page.mouse.move(700, 880);
      await shot(page, "12-karte-schrottfriedhof");
      await ctx.close();
    }
    // 5) Windneigung im Schneesturm (M11): Runden laufen, bis der Sturm weht
    {
      const { ctx, page } = await open(browser, base, "?debug=1&unlockall=1&karte=M11&modus=leicht", profile());
      await dismiss(page);
      await page.keyboard.press("Space");
      await page.waitForTimeout(400);
      await page.keyboard.press("f"); await page.keyboard.press("f");
      const t0 = Date.now();
      let ok = false;
      while (Date.now() - t0 < 60000) {
        await page.waitForTimeout(1000);
        await dismiss(page, 2);
        ok = await page.evaluate(() => [...document.querySelectorAll(".banner")].some((e) => /Schneesturm!/.test(e.textContent || "")));
        if (ok) break;
        if (await page.locator(".hud .btn-go:not([disabled]), button.go:not([disabled])").first().isVisible().catch(() => false)) await page.keyboard.press("Space");
      }
      await page.waitForTimeout(1200);
      await shot(page, ok ? "13-wind-schneesturm" : "13-wind-schneesturm-ohne-banner");
      await ctx.close();
    }
  } finally {
    await browser.close();
    stopAll();
  }
  console.log(`${done.length} Screenshots in ${OUT}`);
  if (log.errors.length) { console.error("Konsolenfehler:\n  " + log.errors.join("\n  ")); process.exit(1); }
}

main().catch((e) => { console.error(e); stopAll(); process.exit(1); });

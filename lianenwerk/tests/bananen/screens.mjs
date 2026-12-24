#!/usr/bin/env node
// Screenshots für Teil 3 (Kapitel 8): Währung und Bananenplantage, vor und nach dem Umbau.
//
//   node tests/bananen/screens.mjs --out vorher            (Ausgangsstand: Kerne, noch keine Plantage)
//   node tests/bananen/screens.mjs --out nachher [--build]
//   node tests/bananen/screens.mjs --out nachher --nur hud,plantage
//
// Blöcke: hud, bauleiste, panel, werkbuch, modus, sieg, koop und plantage (die letzten beiden nur, wenn es T28 gibt).
// Szenen über das Entwicklermenü (?debug=1). Bricht bei Konsolenfehlern ab.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GESEHEN, args, cellToClient, kerne, launch, ROOT, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args();
const OUT = join(ROOT, "docs", "bananen-screens", typeof opt.out === "string" ? opt.out : "nachher");
mkdirSync(OUT, { recursive: true });
const log = { errors: [], warnings: [] };
const done = [];
const want = (block) => typeof opt.nur !== "string" || opt.nur.split(",").includes(block);
const TOWERS = JSON.parse(readFileSync(join(ROOT, "data", "towers.json"), "utf8")).tuerme;
const HAS_T28 = TOWERS.some((t) => t.id === "T28");
const M01_SPOTS = [[18.3, 6.4], [14.2, 8.8], [23.2, 7.4], [12.4, 13], [7.4, 13], [23.2, 11.6], [5.4, 8.8], [13, 5]];

async function shot(page, name, el) {
  await page.mouse.move(4, 896);
  await page.waitForTimeout(150);
  const target = el ? page.locator(el).first() : page;
  await target.screenshot({ path: join(OUT, name + ".jpg"), type: "jpeg", quality: 84 });
  done.push(name);
  console.log("  ✓ " + name);
}

async function dbg(page, label, times = 1) {
  if (!(await page.locator(".dbg-panel").isVisible())) await page.click(".dbg-toggle");
  for (let i = 0; i < times; i++) { await page.getByRole("button", { name: label }).click(); await page.waitForTimeout(60); }
}
async function closeDbg(page) { if (await page.locator(".dbg-panel").isVisible()) await page.click(".dbg-toggle"); }

/** Karten-Intro, Hinweis-Karten und Ranka-Blasen über ihre eigene Taste schließen. */
async function dismiss(page) {
  for (let i = 0; i < 4; i++) {
    const btn = page.locator(".modal .card-btns button, .hint-card button, .rk-card button").first();
    if (!(await btn.isVisible().catch(() => false))) break;
    await btn.click().catch(() => {});
    await page.waitForTimeout(250);
  }
}

function profileFor() {
  return {
    schemaVersion: 1, name: "Screens", level: 50, xp: 0, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true, gesehen: GESEHEN,
    hinweise: Object.keys(JSON.parse(readFileSync(join(ROOT, "data", "texts.de.json"), "utf8")).hinweise), neu: [], siegel: {}, stats: {},
    werkbuch: { rostlinge: Array.from({ length: 27 }, (_, i) => "R" + String(i + 1).padStart(2, "0")), waechter: ["W1", "W2", "W3", "W4"], bosse: ["B1", "B2", "B3", "B4"] },
  };
}

async function game(browser, base, map, mode, prof, extra = "") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((p) => { try { localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, prof);
  const page = await ctx.newPage();
  watch(page, map, log);
  await page.goto(`${base}?debug=1&unlockall=1&karte=${map}&modus=${mode}${extra}`);
  await page.waitForSelector(".stage canvas", { timeout: 20000 });
  await page.waitForTimeout(1500);
  await dismiss(page);
  return { ctx, page };
}

/** Turm per Bauleisten-Taste an den ersten freien Platz setzen. */
async function place(page, key, spots = M01_SPOTS) {
  for (const [cx, cy] of spots) {
    const k0 = await kerne(page);
    const [x, y] = await cellToClient(page, cx, cy);
    await page.mouse.move(x, y);
    await page.keyboard.press(key);
    await page.mouse.move(x + 1, y + 1);
    await page.mouse.click(x, y);
    await page.waitForTimeout(350);
    if ((await kerne(page)) < k0) return [cx, cy];
    await page.mouse.click(x, y, { button: "right" });
  }
  return null;
}

async function main() {
  const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4187) });
  const browser = await launch();
  const prof = profileFor();
  try {
    if (want("hud") || want("bauleiste") || want("panel")) {
      const { ctx, page } = await game(browser, base, "M01", "mittel", prof);
      await dbg(page, /\+1000/, 2);
      await closeDbg(page);
      if (want("hud")) { await shot(page, "01-hud"); await shot(page, "01b-bananen-pille", ".pill-kerne"); }
      if (want("bauleiste")) await shot(page, "02-bauleiste", ".buildbar");
      if (want("panel")) {
        const spot = await place(page, "q");
        if (spot) {
          const [x, y] = await cellToClient(page, spot[0], spot[1]);
          await page.mouse.click(x, y);
          await page.waitForSelector(".tpanel .tp-path", { timeout: 4000 });
          await page.waitForTimeout(300);
          await shot(page, "03-turm-panel");
        } else console.log("  ✗ 03-turm-panel: kein Bauplatz");
      }
      await ctx.close();
    }
    if (want("werkbuch")) {
      const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
      await closeDbg(page);
      await page.keyboard.press("h");
      await page.waitForSelector(".wb-tile", { timeout: 6000 });
      await page.waitForTimeout(400);
      const tile = page.locator(".wb-tile:not(.unknown)").first();
      await tile.click(); await page.waitForTimeout(500);
      await shot(page, "04-werkbuch-turm");
      if (HAS_T28) await (await import("./plantage-screens.mjs")).werkbuchSeite({ page, shot });
      await ctx.close();
    }
    if (want("modus")) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addInitScript((p) => localStorage.setItem("lianenwerk.profil", JSON.stringify(p)), prof);
      const page = await ctx.newPage(); watch(page, "modus", log);
      await page.goto(base); await page.waitForSelector(".main-menu", { timeout: 20000 }); await page.waitForTimeout(600);
      await page.click(".mm-play");
      await page.waitForSelector(".map-select", { timeout: 15000 });
      await page.click(".ms-card:nth-child(1)");
      await page.waitForSelector(".mode-screen"); await page.waitForTimeout(600);
      await shot(page, "05-modus");
      await ctx.close();
    }
    if (want("koop") && HAS_T28) await (await import("./plantage-screens.mjs")).koopStatistik({ browser, base, prof, shot, watch, log });
    if (want("sieg") && HAS_T28) await (await import("./plantage-screens.mjs")).hinweisUndSieg({ browser, base, prof, game, dbg, closeDbg, shot });
    else if (want("sieg")) {
      const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
      await dbg(page, "Runde überspringen", 39);
      await closeDbg(page);
      await page.keyboard.press("Space"); await page.waitForTimeout(1200);
      await dbg(page, "Runde überspringen", 1);
      await closeDbg(page);
      const won = await page.waitForSelector(".results", { timeout: 20000 }).then(() => true, () => false);
      await page.waitForTimeout(2200);
      if (won) await shot(page, "06-sieg"); else console.log("  ✗ 06-sieg: kein Ergebnisbildschirm");
      await ctx.close();
    }
    if (want("plantage") && HAS_T28) {
      const { plantageScreens } = await import("./plantage-screens.mjs");
      await plantageScreens({ browser, base, prof, game, dbg, closeDbg, dismiss, place, shot, out: OUT, done, log });
    }
  } finally {
    await browser.close();
    stopAll();
  }
  console.log(`${done.length} Screenshots in ${OUT}`);
  if (log.errors.length) { console.error("✗ Konsolenfehler:\n  " + log.errors.join("\n  ")); process.exit(1); }
}

main().catch((e) => { console.error(e); stopAll(); process.exit(1); });

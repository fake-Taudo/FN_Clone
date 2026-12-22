#!/usr/bin/env node
// Screenshots für den Ballon-Umbau (Teil 2, Kapitel 10): dieselben Szenen vor und nach dem Umbau.
//
//   node tests/ballon/screens.mjs --out vorher     (Ausgangsstand)
//   node tests/ballon/screens.mjs --out nachher    (Branch ballon-umbau)
//   node tests/ballon/screens.mjs --out nachher --build
//   node tests/ballon/screens.mjs --out vorher --nur sieg   (nur einzelne Blöcke: katalog, menue, partie, bosse, werkbuch, sieg)
//
// Szenen über das Entwicklermenü (?debug=1): Runden überspringen, Bosse sofort. Bricht bei Konsolenfehlern ab.
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { GESEHEN, args, launch, ROOT, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";

const opt = args();
const OUT = join(ROOT, "docs", "ballon-screens", typeof opt.out === "string" ? opt.out : "nachher");
mkdirSync(OUT, { recursive: true });
const log = { errors: [], warnings: [] };
const done = [];
const want = (block) => typeof opt.nur !== "string" || opt.nur.split(",").includes(block);

async function shot(page, name) {
  await page.mouse.move(640, 880);
  await page.waitForTimeout(120);
  await page.screenshot({ path: join(OUT, name + ".jpg"), type: "jpeg", quality: 82 });
  done.push(name);
  console.log("  ✓ " + name);
}

async function dbg(page, label, times = 1) {
  if (!(await page.locator(".dbg-panel").isVisible())) await page.click(".dbg-toggle");
  for (let i = 0; i < times; i++) { await page.getByRole("button", { name: label }).click(); await page.waitForTimeout(60); }
}
async function closeDbg(page) { if (await page.locator(".dbg-panel").isVisible()) await page.click(".dbg-toggle"); }

async function game(browser, base, map, mode, seedProfile) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript((p) => { try { localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, seedProfile);
  const page = await ctx.newPage();
  watch(page, map, log);
  await page.goto(`${base}?debug=1&unlockall=1&karte=${map}&modus=${mode}`);
  await page.waitForSelector(".stage canvas", { timeout: 20000 });
  await page.waitForTimeout(1500);
  await dismiss(page);
  return { ctx, page };
}

/** Karten-Intro, Hinweis-Karten und Ranka-Blasen über ihre eigene Taste schließen (Escape öffnet sonst die Pause). */
async function dismiss(page) {
  for (let i = 0; i < 4; i++) {
    const btn = page.locator(".modal .card-btns button, .hint-card button, .rk-card button").first();
    if (!(await btn.isVisible().catch(() => false))) break;
    await btn.click().catch(() => {});
    await page.waitForTimeout(250);
  }
  await page.mouse.move(640, 880);
}

async function startRound(page, wait) {
  await closeDbg(page);
  await page.keyboard.press("Space");
  await page.waitForTimeout(wait);
  await dismiss(page);
}

/** Profil mit fertigem Tutorial, damit die Partie direkt startet; Werkbuch hat alles entdeckt. */
function profileFor() {
  return {
    schemaVersion: 1, name: "Screens", level: 50, xp: 0, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true, gesehen: GESEHEN,
    hinweise: Object.keys(JSON.parse(readFileSync(join(ROOT, "data", "texts.de.json"), "utf8")).hinweise), neu: [], siegel: {}, stats: {},
    werkbuch: { rostlinge: Array.from({ length: 27 }, (_, i) => "R" + String(i + 1).padStart(2, "0")), waechter: ["W1", "W2", "W3", "W4"], bosse: ["B1", "B2", "B3", "B4"] },
  };
}

async function main() {
  const base = await startGame({ url: opt.url, build: !!opt.build });
  const browser = await launch();
  const prof = profileFor();
  try {
    // Katalogseite in Farbe und Graustufen (5.3), nur wenn es sie schon gibt
    if (want("katalog")) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage(); watch(page, "katalog", log);
      await page.goto(base + "?ballon-katalog");
      if (await page.waitForSelector(".katalog .kcard", { timeout: 8000 }).catch(() => null)) {
        await page.waitForTimeout(400);
        await page.screenshot({ path: join(OUT, "00-katalog.jpg"), type: "jpeg", quality: 85, fullPage: true }); done.push("00-katalog"); console.log("  ✓ 00-katalog");
        await page.getByRole("button", { name: "Graustufen" }).click(); await page.waitForTimeout(300);
        await page.screenshot({ path: join(OUT, "00-katalog-grau.jpg"), type: "jpeg", quality: 85, fullPage: true }); done.push("00-katalog-grau"); console.log("  ✓ 00-katalog-grau");
        // Wächter-Zeppeline in drei Schadensstufen, Luftschiffe in allen vier Phasen (Abnahme Phase 5)
        await page.getByRole("button", { name: "Graustufen" }).click(); await page.waitForTimeout(300);
        const gw = page.locator('.grid:has(.kcard[data-unit="W1"])');
        if (await gw.count()) { await gw.scrollIntoViewIfNeeded(); await gw.screenshot({ path: join(OUT, "00-zeppeline.jpg"), type: "jpeg", quality: 88 }); done.push("00-zeppeline"); console.log("  ✓ 00-zeppeline"); }
        for (const b of ["B1", "B2", "B3", "B4"]) {
          const el = page.locator(`.grid.boss[data-boss="${b}"]`);
          if (!(await el.count())) continue;
          await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: join(OUT, `00-luftschiff-${b}-phasen.jpg`), type: "jpeg", quality: 88 }); done.push(`00-luftschiff-${b}-phasen`); console.log(`  ✓ 00-luftschiff-${b}-phasen`);
        }
        const check = await page.evaluate(() => window.__katalogCheck);
        if (!check?.ok) log.errors.push("Graustufentest: " + JSON.stringify(check?.pairs?.filter((p) => !p.ok)));
      }
      await ctx.close();
    }
    // Szene mit dem echten Renderer: Auren, Status, Schwergewichte, Flieger (5.5, 5.6), nur wenn es sie schon gibt
    if (want("katalog")) {
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await ctx.newPage(); watch(page, "szene", log);
      await page.goto(base + "?ballon-katalog=szene");
      if (await page.waitForFunction(() => window.__katalogSzene === true, null, { timeout: 15000 }).catch(() => null)) {
        await page.waitForTimeout(300);
        await page.screenshot({ path: join(OUT, "00-szene-auren-status.jpg"), type: "jpeg", quality: 88 }); done.push("00-szene-auren-status"); console.log("  ✓ 00-szene-auren-status");
      }
      await ctx.close();
    }
    // Szene mit Zeppelinen und Luftschiffen: Phasen, Warnmarker, Platzen mit herausfliegenden Kindern (5.7)
    if (want("katalog")) {
      const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      const page = await ctx.newPage(); watch(page, "luftschiffe", log);
      await page.goto(base + "?ballon-katalog=luftschiffe");
      if (await page.waitForFunction(() => window.__katalogSzene === true, null, { timeout: 15000 }).catch(() => null)) {
        await page.waitForTimeout(2900);
        await page.screenshot({ path: join(OUT, "00-szene-zeppeline.jpg"), type: "jpeg", quality: 88 }); done.push("00-szene-zeppeline"); console.log("  ✓ 00-szene-zeppeline");
      }
      await ctx.close();
    }
    // Hauptmenü
    if (want("menue")) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      await ctx.addInitScript((p) => localStorage.setItem("lianenwerk.profil", JSON.stringify(p)), prof);
      const page = await ctx.newPage(); watch(page, "menü", log);
      await page.goto(base); await page.waitForSelector(".main-menu", { timeout: 20000 }); await page.waitForTimeout(1500);
      await shot(page, "01-hauptmenue");
      await ctx.close();
    }
    // Partie früh / mittel / spät, Rundenvorschau
    if (want("partie")) {
      const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
      await dbg(page, /\+1000/, 4);
      await closeDbg(page);
      await shot(page, "02-partie-vor-start");
      await page.locator(".chips, .round-preview, .hud-preview").first().click({ timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(300);
      await shot(page, "03-rundenvorschau");
      await page.keyboard.press("Escape");
      await startRound(page, 5000);
      await shot(page, "04-partie-frueh");
      await dbg(page, "Runde überspringen", 1); // laufende Runde beenden
      await page.waitForTimeout(1500);
      await dbg(page, "Runde überspringen", 7); // → Runde 9 (Hochballons ab R17)
      await startRound(page, 7000);
      await shot(page, "05-runde-flieger");
      // Info-Blase mit Schichtenleiter über dem dicksten Ballon (am PC beim Darüberfahren)
      for (let i = 0; i < 6; i++) {
        const pt = await page.evaluate(() => window.__lwEnemyPoint?.());
        if (!pt) break;
        await page.mouse.move(pt[0] - 2, pt[1]); await page.mouse.move(pt[0], pt[1], { steps: 2 });
        await page.locator(".en-tip:not([hidden])").first().waitFor({ timeout: 400 }).catch(() => {});
        if (await page.locator(".en-tip:not([hidden])").count()) { await page.screenshot({ path: join(OUT, "05b-info-blase.jpg"), type: "jpeg", quality: 82 }); done.push("05b-info-blase"); console.log("  ✓ 05b-info-blase"); break; }
      }
      await page.mouse.move(640, 880);
      await dbg(page, "Runde überspringen", 1); await page.waitForTimeout(1500);
      await startRound(page, 9000); // Runde 10: Wächter
      await shot(page, "06-waechter-runde");
      await dbg(page, "Runde überspringen", 1); await page.waitForTimeout(1500);
      await dbg(page, "Runde überspringen", 14);
      await startRound(page, 8000);
      await shot(page, "07-partie-mittel");
      await dbg(page, "Runde überspringen", 1); await page.waitForTimeout(1500);
      await dbg(page, "Runde überspringen", 12);
      await startRound(page, 9000);
      await shot(page, "08-partie-spaet");
      await ctx.close();
    }
    // Bosse
    for (let b = 1; b <= 4 && want("bosse"); b++) {
      const { ctx, page } = await game(browser, base, b === 2 ? "M07" : "M03", "mittel", prof);
      if (!(await page.locator(".dbg-panel").isVisible())) await page.click(".dbg-toggle");
      await page.selectOption(".dbg-panel select", String(b));
      await page.getByRole("button", { name: "Boss sofort" }).click();
      await closeDbg(page);
      await page.waitForTimeout(800);
      await dismiss(page);
      await page.waitForTimeout(6000);
      await dismiss(page);
      await shot(page, `09-boss-${b}`);
      await ctx.close();
    }
    // Werkbuch: Gegner-Reiter
    if (want("werkbuch")) {
      const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
      await closeDbg(page);
      await page.keyboard.press("h");
      await page.waitForTimeout(700);
      const tabs = page.locator(".wb-tabs [role=tab]");
      const n = await tabs.count();
      for (let i = 1; i < Math.min(n, 3); i++) {
        await tabs.nth(i).click(); await page.waitForTimeout(500);
        await shot(page, `10-werkbuch-reiter-${i + 1}`);
        const card = page.locator(".wb-list button").nth(i === 1 ? 7 : 0);
        if (await card.count()) { await card.click().catch(() => {}); await page.waitForTimeout(500); await shot(page, `11-werkbuch-eintrag-${i + 1}`); }
      }
      await ctx.close();
    }
    // Siegbildschirm (Kapitel 10): bis Runde 40 springen, letzte Runde starten und räumen
    if (want("sieg")) {
      const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
      await dbg(page, "Runde überspringen", 39);
      await startRound(page, 1200);
      await dbg(page, "Runde überspringen", 1);
      await closeDbg(page);
      const won = await page.waitForSelector(".results", { timeout: 20000 }).then(() => true, () => false);
      await page.waitForTimeout(2200);
      if (won) await shot(page, "12-sieg");
      else console.log("  ✗ 12-sieg: kein Ergebnisbildschirm");
      await ctx.close();
    }
  } finally {
    await browser.close();
    stopAll();
  }
  console.log(`${done.length} Screenshots in ${OUT}`);
  if (log.errors.length) { console.error("✗ Konsolenfehler:\n  " + log.errors.join("\n  ")); process.exit(1); }
}

main().catch((e) => { console.error(e); stopAll(); process.exit(1); });

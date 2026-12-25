#!/usr/bin/env node
// Spieltest nach jedem Teil (Gesamtprompt, Einsatzart A): echtes Spiel im Browser, wie ein Mensch es bedient.
// Start → Partie auf M01 → Türme setzen → Turm-Panel und Upgrade → eine Ballonrunde überstehen → Werkbuch →
// Koop-Raum erstellen → keine Konsolenfehler. Sobald es die Bananenplantage (T28) gibt, kommen Plantage bauen und
// Bananen einsammeln dazu (Teil 3).
//
//   node tools/ui/spieltest.mjs [--build] [--url URL] [--port 4185] [--out ordner]
//
// Bricht mit Code 1 ab, wenn ein Schritt scheitert oder die Seite einen Fehler in die Konsole schreibt.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { args, cellToClient, kerne, launch, plantageWerte, reiter, ROOT, startGame, startKoop, stopAll, watch } from "./lib.mjs";

const opt = args();
const OUT = resolve(ROOT, String(opt.out ?? "docs/spieltest"));
mkdirSync(OUT, { recursive: true });
const log = { errors: [], warnings: [] };
const failed = [];
const done = [];
const towers = JSON.parse(readFileSync(join(ROOT, "data", "towers.json"), "utf8"));
const hasPlantage = (Array.isArray(towers) ? towers : towers.tuerme ?? Object.values(towers)).some((t) => t && t.id === "T28");

/** Bewährte freie Bauplätze auf M01 (Raster 32 × 18), in Reihenfolge probiert. */
const M01_SPOTS = [[18.3, 6.4], [14.2, 8.8], [23.2, 7.4], [12.4, 13], [7.4, 13], [23.2, 11.6], [5.4, 8.8], [13, 5]];

function check(ok, msg) {
  if (ok) { console.log(`  ✓ ${msg}`); done.push(msg); }
  else { console.log(`  ✗ ${msg}`); failed.push(msg); }
  return ok;
}
async function step(name, fn) {
  console.log(`• ${name}`);
  try { await fn(); }
  catch (e) { failed.push(`${name}: ${e.message.split("\n")[0]}`); console.log(`  ✗ ${e.message.split("\n")[0]}`); }
}
async function shot(page, name) {
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(OUT, name + ".jpg"), type: "jpeg", quality: 78 });
}
const lives = (page) => page.$eval(".pill-lives .num, .pill-lives b", (e) => parseInt(e.textContent.replace(/\D/g, ""), 10)).catch(() => NaN);
const round = (page) => page.$eval(".pill-round .num", (e) => parseInt(e.textContent, 10));

/** Taste Q (erster Turm) bzw. die Bauleisten-Taste des Turms, dann Klick auf einen freien Platz. */
async function place(page, spots, key = "q") {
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

const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4185) });
process.on("unhandledRejection", (e) => { console.error(e); stopAll(); process.exit(1); });
const browser = await launch();
const t0 = Date.now();
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  watch(page, "spieltest", log);

  await step("Start: Hauptmenü", async () => {
    await page.goto(base + "?debug=1&unlockall=1");
    await page.waitForSelector(".main-menu", { timeout: 20000 });
    check(await page.isVisible(".mm-play"), "Hauptmenü geladen");
    // Frisches Profil: einmal anlegen lassen, dann das Tutorial als erledigt markieren und neu laden
    await page.evaluate(() => {
      const k = "lianenwerk.profil";
      const p = JSON.parse(localStorage.getItem(k) || "null");
      if (p && !p.tutorialErledigt) { p.tutorialErledigt = true; localStorage.setItem(k, JSON.stringify(p)); }
    });
    await page.reload();
    await page.waitForSelector(".main-menu", { timeout: 20000 });
    await page.waitForTimeout(800);
    await shot(page, "01-hauptmenue");
  });

  await step("Partie: Kartenwahl → M01 → Leicht", async () => {
    await page.click(".mm-play");
    const tut = await page.waitForSelector(".map-select, .tut-card", { timeout: 15000 });
    if (await tut.evaluate((e) => e.classList.contains("tut-card"))) {
      // Profil ohne Merker: Tutorial überspringen und über die Pause zurück
      await page.click(".tut-card .tut-skip"); await page.waitForTimeout(200);
      await page.click(".tut-card .tut-go"); await page.waitForTimeout(500);
      await page.keyboard.press("Escape"); await page.waitForTimeout(400);
      await page.click('.pause-card button:has-text("Hauptseite")'); await page.waitForTimeout(300);
      await page.click('button:has-text("Zum Hauptmenü")');
      await page.waitForSelector(".main-menu", { timeout: 8000 });
      await page.click(".mm-play");
      await page.waitForSelector(".map-select", { timeout: 15000 });
    }
    await page.click(".ms-card:nth-child(1)");
    await page.waitForSelector(".mode-screen");
    await page.click('.md-stufe[data-stufe="leicht"]');
    await page.click(".mode-leicht");
    await page.waitForSelector(".rules-card .btn.primary", { timeout: 15000 });
    await page.waitForTimeout(2600);
    await page.click(".rules-card .btn.primary");
    await page.waitForSelector(".hud");
    await page.waitForTimeout(800);
    check(await page.isVisible(".pill-kerne") && await page.isVisible(".go-btn"), "HUD mit Kasse und Los-Knopf");
  });

  let first = null;
  await step("Türme setzen", async () => {
    const placed = [];
    for (let i = 0; i < 3; i++) {
      const left = M01_SPOTS.filter((s) => !placed.some((p) => p[0] === s[0] && p[1] === s[1]));
      const p = await place(page, left, i === 1 ? "w" : "q");
      if (p) placed.push(p);
    }
    first = placed[0] ?? null;
    check(placed.length >= 2, `${placed.length} Türme gesetzt`);
  });

  let farm = null;
  if (hasPlantage) {
    await step("Bananenplantage bauen (Teil 3)", async () => {
      // Das Startgeld reicht auf Leicht nicht für Türme und Plantage: Bananen aus dem Entwicklermenü
      await reiter(page, "Unterstützung");
      const kachel = '.bb-item[data-turm="T28"]';
      check(await page.isVisible(kachel), "Plantage in der Bauleiste (Gruppe Unterstützung)");
      const taste = await page.$eval(kachel + " .bb-max", (e) => e.textContent.trim());
      check(taste === "0 / 3", `Kachel zeigt „${taste}“`);
      if (!(await page.isVisible(".dbg-panel"))) await page.click(".dbg-toggle");
      for (let i = 0; i < 2; i++) { await page.getByRole("button", { name: /\+1000/ }).click(); await page.waitForTimeout(60); }
      await page.click(".dbg-toggle");
      for (const s of M01_SPOTS) {
        const k0 = await kerne(page), [x, y] = await cellToClient(page, s[0], s[1]);
        await page.click(kachel);
        await page.mouse.move(x - 2, y); await page.mouse.move(x, y); await page.mouse.click(x, y);
        await page.waitForTimeout(400);
        if ((await kerne(page)) < k0) { farm = s; break; }
        await page.mouse.click(x, y, { button: "right" });
      }
      check(farm !== null, "Plantage gesetzt");
    });
  }

  await step("Turm-Panel und Upgrade", async () => {
    if (!check(first !== null, "Turm vorhanden")) return;
    const [x, y] = await cellToClient(page, first[0], first[1]);
    await page.mouse.click(x, y);
    await page.waitForSelector(".tpanel .tp-path", { timeout: 4000 });
    const k0 = await kerne(page);
    await page.click('.tp-path[data-p="A"] .tp-up');
    await page.waitForTimeout(500);
    check((await kerne(page)) < k0, "Upgrade gekauft");
    await shot(page, "02-turm-panel");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
  });

  await step("Eine Ballonrunde überstehen", async () => {
    const r0 = await round(page), l0 = await lives(page);
    await page.click(".go-btn");
    await page.click(".go-btn.fight"); await page.click(".go-btn.fight");
    // Der Los-Knopf trägt im Kampf die Klasse „fight“; ist sie wieder weg, ist die Bauphase zurück
    const started = await page.waitForSelector(".go-btn.fight", { timeout: 5000 }).then(() => true, () => false);
    check(started, "Runde läuft (×3)");
    if (farm) {
      // Bananen antippen, sobald sie liegen (bei ×3 etwa alle 2 s eine)
      let geholt = 0, plus = 0;
      const t1 = Date.now();
      while (geholt < 3 && Date.now() - t1 < 25000 && await page.isVisible(".go-btn.fight")) {
        const b = await page.evaluate(() => window.__lwErnte().bananen.find((q) => q.reife < 2));
        if (!b) { await page.waitForTimeout(60); continue; }
        const k0 = await kerne(page);
        await page.mouse.click(b.x, b.y);
        await page.waitForTimeout(350);
        if (!(await page.evaluate((id) => window.__lwErnte().bananen.some((q) => q.id === id), b.id))) { geholt++; plus += Math.max(0, (await kerne(page)) - k0); }
      }
      check(geholt >= 3 && plus >= 3 * plantageWerte("leicht").banane, `${geholt} Bananen angetippt, Kasse +${plus}`);
    } else await page.waitForTimeout(2500);
    await shot(page, "03-ballonrunde");
    const ok = await page.waitForSelector(".go-btn:not(.fight)", { timeout: 120000 }).then(() => true, () => false);
    const r1 = await round(page), l1 = await lives(page);
    check(ok && !(await page.isVisible(".go-btn.done")), `Runde ${r0} überstanden, Bauphase für Runde ${r1}`);
    check(Number.isFinite(l1) && l1 > 0, `Herzbaum lebt (${l0} → ${l1} Leben)`);
  });

  await step("Werkbuch im Spiel (Taste H)", async () => {
    await page.keyboard.press("h");
    await page.waitForSelector(".wb-tile", { timeout: 6000 });
    const tabs = await page.$$(".wb-tabs .st-tab");
    if (tabs[1]) await tabs[1].click();
    await page.waitForTimeout(300);
    const tile = await page.$(".wb-tile:not(.unknown)");
    if (tile) await tile.click();
    await page.waitForTimeout(400);
    check(await page.isVisible(".wb-chain, .wb-head, .wb-detail"), "Werkbuch-Karte offen");
    await shot(page, "04-werkbuch");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    check(await page.isVisible(".hud"), "zurück im Spiel");
  });

  await step("Koop-Raum erstellen", async () => {
    await startKoop();
    const p2 = await ctx.newPage();
    watch(p2, "koop", log);
    await p2.goto(base);
    await p2.waitForSelector(".main-menu", { timeout: 20000 });
    await p2.click(".mm-coop");
    await p2.waitForSelector(".coop-screen");
    await p2.click(".co-card .big-btn.primary");
    await p2.waitForSelector(".lobby-screen", { timeout: 25000 });
    const code = (await p2.textContent(".lb-code-txt")).trim();
    check(/^[A-Z0-9]{6}$/.test(code), `Raum mit Code ${code}`);
    await shot(p2, "05-koop-lobby");
    await p2.close();
  });
  await ctx.close();
} finally {
  await browser.close();
  stopAll();
}
check(log.errors.length === 0, "keine Konsolenfehler" + (log.errors.length ? ":\n    " + log.errors.join("\n    ") : ""));
const secs = ((Date.now() - t0) / 1000).toFixed(0);
writeFileSync(join(OUT, "ergebnis.json"), JSON.stringify({ ok: failed.length === 0, plantage: hasPlantage, done, failed, sekunden: Number(secs) }, null, 1) + "\n");
console.log(failed.length ? `✗ Spieltest: ${failed.length} Fehler (${secs} s)` : `✓ Spieltest: ${done.length} Prüfungen grün (${secs} s)`);
process.exit(failed.length ? 1 : 0);

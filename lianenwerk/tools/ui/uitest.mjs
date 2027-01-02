#!/usr/bin/env node
// UI-Tests im echten Browser (19.1 Nr. 7): alle Bildschirme erreichbar, Desktop und Touch (iPhone, iPad, Android),
// Ziehen-und-Ablegen, Tippen, Maus, Upgrade-Kauf, Bananen senden im Koop. Referenz-Screenshots nach tests/screenshots.
//
//   npm run test:ui                  baut bei Bedarf den Client, startet Vorschau + Koop-Server, prüft alles
//   npm run test:ui -- --build       Client vorher neu bauen
//   npm run test:ui -- --url URL     gegen eine laufende Seite (Koop braucht dann ?server=… oder localhost)
//   npm run test:ui -- --nur desktop|touch|fehler|koop
//
// Bricht mit Code 1 ab, wenn ein Schritt scheitert oder die Seite einen Fehler in die Konsole schreibt.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, cellToClient, ensureShots, kerne, launch, playwright, SHOTS, startGame, startKoop, stopAll, watch } from "./lib.mjs";
import { testprofil, waehleAffen } from "../../tests/ui/gemeinsam.mjs";

const TUERME = JSON.parse(readFileSync(new URL("../../data/towers.json", import.meta.url), "utf8")).tuerme;

const opt = args();
const log = { errors: [], warnings: [] };
const failed = [];
const shots = [];
const only = typeof opt.nur === "string" ? opt.nur : "";
const want = (part) => !only || only === part;

/** Bewährte freie Bauplätze auf M01 (Raster 32 × 18), in Reihenfolge probiert. */
const M01_SPOTS = [[18.3, 6.4], [14.2, 8.8], [23.2, 7.4], [12.4, 13], [7.4, 13], [23.2, 11.6], [5.4, 8.8]];
/** Touch: der Geist steht 60 Weltpunkte (1,2 Zellen) über dem Finger. */
const TOUCH_LIFT = 60 / 50;

function check(ok, msg) {
  if (ok) console.log(`  ✓ ${msg}`);
  else { console.log(`  ✗ ${msg}`); failed.push(msg); }
  return ok;
}

async function shot(page, name, text) {
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(SHOTS, name + ".jpg"), type: "jpeg", quality: 80 });
  shots.push({ name, text });
}

async function step(name, fn) {
  console.log(`• ${name}`);
  try { await fn(); }
  catch (e) { failed.push(`${name}: ${e.message.split("\n")[0]}`); console.log(`  ✗ ${e.message.split("\n")[0]}`); }
}

async function newPage(browser, tag, ctxOpts, init, allow) {
  const ctx = await browser.newContext(ctxOpts);
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  watch(page, tag, log, allow);
  return page;
}

/** Zurück ins Hauptmenü über Esc (jeder Bildschirm reagiert darauf). */
async function backToMenu(page) {
  await page.keyboard.press("Escape");
  await page.waitForSelector(".main-menu", { timeout: 6000 });
  await page.waitForTimeout(300);
}

/** Frisches Profil: „Spielen“ startet das Tutorial. Überspringen und über die Pause zurück ins Menü. */
async function skipTutorial(page, tapping = false) {
  const click = (sel) => (tapping ? page.tap(sel) : page.click(sel));
  await click(".mm-play");
  await page.waitForSelector(".tut-card", { timeout: 15000 });
  await click(".tut-card .tut-skip"); await page.waitForTimeout(200);
  await click(".tut-card .tut-go"); await page.waitForTimeout(500);
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  await click('.pause-card button:has-text("Hauptseite")'); await page.waitForTimeout(300);
  await click('button:has-text("Zum Hauptmenü")');
  await page.waitForSelector(".main-menu", { timeout: 8000 });
  await page.waitForTimeout(400);
}

/** Kartenwahl → M01 → Modus → Regel-Box schließen. */
async function startM01(page, mode = "mittel", tapping = false, onScreens) {
  const click = (sel) => (tapping ? page.tap(sel) : page.click(sel));
  await click(".mm-play");
  await page.waitForSelector(".map-select");
  if (onScreens) await onScreens("karten");
  await click(".ms-card:nth-child(1)");
  await page.waitForSelector(".mode-screen");
  if (onScreens) await onScreens("modus");
  await click(`.md-stufe[data-stufe="${mode}"]`);
  await click(`.mode-${mode}`);
  await page.waitForSelector(".rules-card .btn.primary", { timeout: 15000 });
  await page.waitForTimeout(2600);
  if (onScreens) await onScreens("regeln");
  await click(".rules-card .btn.primary");
  await page.waitForSelector(".hud");
  await page.waitForTimeout(800);
}

/** Maus: Taste Q wählt den ersten Turm, Klick setzt ihn. Liefert den Bauplatz (Felder) oder null. */
async function placeByMouse(page, spots) {
  for (const [cx, cy] of spots) {
    const k0 = await kerne(page);
    const [x, y] = await cellToClient(page, cx, cy);
    await page.mouse.move(x, y);
    await page.keyboard.press("q");
    await page.mouse.move(x + 1, y + 1);
    await page.mouse.click(x, y);
    await page.waitForTimeout(400);
    if ((await kerne(page)) < k0) return [cx, cy];
    await page.keyboard.press("Escape");
  }
  return null;
}

/** Echte Touch-Ereignisse über das DevTools-Protokoll (Playwright kann von sich aus nur tippen). */
async function touchDrag(page, from, to, steps = 14) {
  const cdp = await page.context().newCDPSession(page);
  const pt = (x, y) => [{ x, y, id: 1, radiusX: 6, radiusY: 6, force: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(from[0], from[1]) });
  for (let i = 1; i <= steps; i++) {
    const f = i / steps;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(from[0] + (to[0] - from[0]) * f, from[1] + (to[1] - from[1]) * f) });
    await page.waitForTimeout(16);
  }
  await page.waitForTimeout(80);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

async function center(page, sel) {
  const b = await page.$eval(sel, (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  return b;
}

/**
 * Tippflächen (13.3: mindestens 48 px, auch auf kleinen Handys): alle sichtbaren Bedienelemente des
 * Bildschirms. Ausgenommen sind Links im Fließtext (WCAG 2.5.8, Ausnahme „inline“) und das Entwicklermenü.
 */
async function smallTargets(page) {
  return page.evaluate(async () => {
    // Einflug-Animationen (scale) erst abwarten, gemessen wird die ruhende Fläche
    const anims = document.getAnimations().filter((a) => a.effect && a.effect.getComputedTiming().iterations !== Infinity);
    await Promise.race([Promise.allSettled(anims.map((a) => a.finished)), new Promise((r) => setTimeout(r, 1500))]);
    const out = [];
    for (const el of document.querySelectorAll("button, summary, [role=button], a[href], input, select, [tabindex]:not([tabindex='-1'])")) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest(".dbg") || (el.tagName === "A" && el.closest("p, li"))) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
      if (Math.min(r.width, r.height) < 47.5) out.push(`${el.className || el.tagName} „${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 24)}“ ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
    return [...new Set(out)];
  });
}

async function checkTargets(page, where) {
  const s = await smallTargets(page);
  return check(s.length === 0, `${where}: alle Tippflächen ≥ 48 px` + (s.length ? ` (zu klein: ${s.join("; ")})` : ""));
}

/** Touch: Turmkarte aus der Bauleiste aufs Feld ziehen. */
async function placeByDrag(page, spots) {
  for (const [cx, cy] of spots) {
    const k0 = await kerne(page);
    const from = await center(page, ".bb-item:not(.held)");
    const to = await cellToClient(page, cx, cy + TOUCH_LIFT);
    await touchDrag(page, from, to);
    await page.waitForTimeout(450);
    if ((await kerne(page)) < k0) return [cx, cy];
    if (await page.locator(".game.setzt").count()) await page.tap(".abbruch-btn"); // passt nicht: Der Turm schwebt noch
  }
  return null;
}

/** Touch: Turmkarte antippen, dann den Bauplatz antippen. */
async function placeByTap(page, spots) {
  for (const [cx, cy] of spots) {
    const k0 = await kerne(page);
    await page.tap(".bb-item:not(.held)");
    await page.waitForTimeout(250);
    const [x, y] = await cellToClient(page, cx, cy);
    await page.touchscreen.tap(x, y);
    await page.waitForTimeout(450);
    if ((await kerne(page)) < k0) return [cx, cy];
    await page.keyboard.press("Escape");
  }
  return null;
}

/** Turm anwählen (Klick/Tipp auf seine Zelle), dann Stufe 1 von Pfad A kaufen. */
async function upgradeAt(page, cell, tapping) {
  // Nach dem Bauen ist das Panel schon offen (Einstellung „Nach Platzieren Panel öffnen“); ein weiterer Tipp würde abwählen
  if (!(await page.isVisible(".tpanel .tp-path"))) {
    const [x, y] = await cellToClient(page, cell[0], cell[1]);
    if (tapping) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
  }
  await page.waitForSelector(".tpanel .tp-path", { timeout: 4000 });
  const k0 = await kerne(page);
  const btn = '.tp-path[data-p="A"] .tp-up';
  if (tapping) await page.tap(btn); else await page.click(btn);
  await page.waitForTimeout(500);
  return (await kerne(page)) < k0;
}

// ----------------------------------------------------------------------------------------------

async function desktop(browser, base) {
  const page = await newPage(browser, "Desktop", { viewport: { width: 1280, height: 720 } });
  await step("Ladebildschirm und Hauptmenü", async () => {
    await page.goto(base + "?debug=1", { waitUntil: "commit" });
    await page.waitForSelector("#boot", { timeout: 8000 });
    await page.screenshot({ path: join(SHOTS, "desktop-01-laden.jpg"), type: "jpeg", quality: 80 });
    shots.push({ name: "desktop-01-laden", text: "Ladebildschirm mit der Herzbaum-Münze" });
    await page.waitForSelector(".main-menu", { timeout: 15000 });
    await page.waitForTimeout(1800);
    check(await page.isVisible(".mm-play") && await page.isVisible(".mm-coop"), "Hauptmenü mit Spielen und Zusammen spielen");
    await shot(page, "desktop-02-hauptmenue", "Hauptmenü mit lebendiger Szene");
    const url = page.url();
    await page.evaluate(() => history.back());
    await page.waitForTimeout(400);
    check(page.url() === url && await page.isVisible(".mm-play"), "Zurück im Hauptmenü: Menü bleibt stehen");
    check(!(await page.evaluate(() => history.state && history.state.lianenwerk)), "im Hauptmenü fängt kein Eintrag ein zweites Zurück ab (Seite ließe sich verlassen)");
    await page.mouse.click(5, 5);
    check(await page.evaluate(() => !!(history.state && history.state.lianenwerk)), "nach der nächsten Bedienung ist der Zurück-Schutz wieder aktiv");
  });
  await step("Einstellungen, Info, Affenwissen, Kräfte, Profil", async () => {
    await page.click('.main-menu button:has-text("Einstellungen")');
    await page.waitForSelector(".st-tabs");
    await shot(page, "desktop-03-einstellungen", "Einstellungen");
    await backToMenu(page);
    await page.click(".mm-hilfe"); await page.click(".hm-z-info");
    await page.waitForSelector(".info-screen");
    await shot(page, "desktop-04-info", "Info, Credits und Datenschutz");
    await backToMenu(page);
    await page.click(".mm-wissen");
    await page.waitForSelector(".wissen-screen .ws-podest");
    await shot(page, "desktop-05-affenwissen", "Affenwissen: sechs Zweige");
    await backToMenu(page);
    await page.click(".mm-kraefte");
    await page.waitForSelector(".laden-screen .kl-kachel");
    await shot(page, "desktop-05c-kraefte", "Kräfte-Laden");
    await backToMenu(page);
    await page.click(".hm-bild");
    await page.waitForSelector(".profil-screen");
    await shot(page, "desktop-06-profil", "Profil");
    await backToMenu(page);
    check(true, "fünf Menübildschirme geöffnet und per Esc verlassen");
  });
  await step("Affen: Upgrade-Seite mit drei Pfaden", async () => {
    await page.click(".mm-affen");
    await page.click('.af-karte[data-turm="T01"]');
    await page.waitForSelector(".bm-baum .bm-knoten");
    check((await page.$$(".bm-knoten")).length === 15, "drei Reihen mit je fünf Upgrades");
    // Der Blitz sitzt auf jedem Upgrade, das eine Fähigkeit mitbringt
    const turm = TUERME.find((t) => t.id === "T01");
    const soll = new Set(turm.faehigkeiten.flatMap((f) => (f.pfad ? [f.pfad] : ["A", "B", "C"]).flatMap((p) => [1, 2, 3, 4, 5].filter((n) => n >= f.ab).map((n) => p + n)))).size;
    check((await page.$$(".bm-knoten .bm-blitz")).length === soll, `jedes Upgrade mit einer Fähigkeit trägt den Blitz (${soll})`);
    // Mit nur einem Affen gibt es nichts zu wechseln; die Pfeile selbst prüft „affen“ in tests/ui/neues.mjs
    check((await page.$$(".bm-pfeil")).length === 0, "ein Affe: keine Pfeile zum Wechseln");
    await page.click(".bm-knoten >> nth=3");
    const karte = await page.textContent(".bm-karte");
    check(karte.includes(await page.textContent(".bm-knoten >> nth=3 >> .bm-name")) && /Kosten im Spiel/.test(karte) && (await page.textContent(".bm-text")).length > 10, "Antippen zeigt Name, Text und Kosten auf der Karte");
    await shot(page, "desktop-05b-upgrade-baum", "Affen: Upgrade-Seite");
    await page.keyboard.press("Escape"); await page.waitForSelector(".affen-screen"); // erst zurück zur Affen-Seite, dann ins Hauptmenü
    await backToMenu(page);
  });
  await step("Einstellungen: UI-Größe und „Alles löschen“ (B15)", async () => {
    const schrift = () => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
    const auf = async (reiter) => { await page.click('.main-menu button:has-text("Einstellungen")'); await page.waitForSelector(".settings-card"); await page.click(`.settings-card .st-tab:has-text("${reiter}")`); };
    const vorher = await schrift();
    await auf("Barrierefreiheit");
    await page.click('.st-opt:has-text("Sehr groß")'); await page.waitForTimeout(150);
    const gross = await schrift();
    check(gross > vorher * 1.15, `„Sehr groß“ vergrößert die Oberfläche (${vorher} → ${gross} px)`);
    await page.click('.settings-card .st-tab:has-text("Daten")');
    check((await page.$$(".settings-card .danger")).length === 1 && !(await page.$(".st-hold")), "genau eine rote Taste, kein zweiter Löschschritt sichtbar");
    await page.click(".st-del");
    await page.waitForSelector(".loesch-fenster");
    await shot(page, "desktop-03b-alles-loeschen", "Alles löschen: eigenes Fenster, gedrückt halten");
    await page.click(".st-hold"); await page.waitForTimeout(300);
    check(await page.isVisible(".loesch-fenster") && (await schrift()) === gross, "ein kurzer Tipp löscht nichts");
    await page.click('.loesch-fenster button:has-text("Abbrechen")');
    check(!(await page.$(".loesch-fenster")) && await page.isVisible(".settings-card"), "Abbrechen führt zurück zu den Einstellungen");
    await page.click(".st-del");
    const r = await (await page.waitForSelector(".st-hold")).boundingBox();
    await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
    await page.waitForTimeout(1200);
    check(await page.isVisible(".loesch-fenster"), "nach gut einer Sekunde ist noch nichts gelöscht");
    await page.waitForTimeout(1200); await page.mouse.up();
    await page.waitForTimeout(200);
    check(!(await page.$(".loesch-fenster")) && (await schrift()) === vorher, "zwei Sekunden halten löscht alles, die UI-Größe steht wieder auf Normal");
    await backToMenu(page);
  });
  await step("Tutorial beim ersten Spielen", async () => {
    await page.click(".mm-play");
    await page.waitForSelector(".tut-card", { timeout: 15000 });
    await shot(page, "desktop-07-tutorial", "Tutorial mit Ranka (erste Partie)");
    await page.click(".tut-card .tut-skip"); await page.waitForTimeout(200);
    await page.click(".tut-card .tut-go"); await page.waitForTimeout(500);
    await page.keyboard.press("Escape");
    await page.waitForSelector(".pause-card");
    await shot(page, "desktop-08-pause", "Pause-Menü");
    await page.click('.pause-card button:has-text("Hauptseite")'); await page.waitForTimeout(300);
    await page.click('button:has-text("Zum Hauptmenü")');
    await page.waitForSelector(".main-menu", { timeout: 8000 });
    check(true, "Tutorial übersprungen, über Pause zurück ins Menü");
  });
  let tower = null;
  await step("Partie: Kartenwahl, Modus, Regel-Box, HUD", async () => {
    await startM01(page, "mittel", false, async (s) => {
      if (s === "karten") await shot(page, "desktop-09-kartenwahl", "Kartenwahl mit Siegeln und Level-Sperren");
      if (s === "modus") await shot(page, "desktop-10-modus", "Modus-Wahl");
      if (s === "regeln") await shot(page, "desktop-11-regeln", "Regel-Box der Karte");
    });
    check(await page.isVisible(".go-btn"), "HUD mit Los-Knopf");
    await shot(page, "desktop-12-partie", "Partie: HUD, Bauleiste, Spielfeld");
  });
  await step("Zurück-Taste (Android) verlässt das Spiel nicht", async () => {
    const url = page.url();
    await page.evaluate(() => history.back());
    await page.waitForTimeout(500);
    check(page.url() === url && await page.isVisible(".pause-card"), "Zurück in der Partie öffnet die Pause, die Seite bleibt");
    await page.evaluate(() => history.back());
    await page.waitForTimeout(500);
    check(page.url() === url && await page.isVisible(".game") && !(await page.isVisible(".pause-card")), "zweites Zurück schließt die Pause wieder");
  });
  await step("Maus: Turm setzen und Upgrade kaufen", async () => {
    tower = await placeByMouse(page, M01_SPOTS);
    if (!check(tower !== null, "Turm per Taste Q und Mausklick gesetzt")) return;
    check(await upgradeAt(page, tower, false), "Upgrade A1 gekauft (Bananen gesunken)");
    await shot(page, "desktop-13-turmpanel", "Turm-Panel nach dem ersten Upgrade");
    await page.keyboard.press("Escape");
  });
  await step("Runde mit Vorlauf ×3", async () => {
    await page.click(".go-btn");
    await page.click(".go-btn.fight"); await page.click(".go-btn.fight");
    // Das HUD schreibt den Text im nächsten Bild: darauf warten statt sofort zu lesen
    const x3 = await page.waitForFunction(() => document.querySelector(".go-btn.fight")?.textContent?.includes("3"), null, { timeout: 3000 }).then(() => true, () => false);
    check(x3, "Vorlauf zeigt ×3");
    await page.waitForTimeout(5000);
    await shot(page, "desktop-14-kampf", "Laufende Runde bei ×3");
  });
  await step("Aufgeben → Statistik → Level-Up", async () => {
    // Debug-Menü (?debug=1): 15 Runden überspringen, damit das Aufgeben ein Level bringt
    await page.click(".dbg-toggle");
    for (let i = 0; i < 15; i++) { await page.click('.dbg-btn:has-text("Runde überspringen")'); await page.waitForTimeout(120); }
    await page.click(".dbg-toggle");
    await page.keyboard.press("Escape");
    await page.waitForSelector(".pause-card");
    await page.click('.pause-card button:has-text("Aufgeben")'); await page.waitForTimeout(200);
    await page.click('button:has-text("Ja, aufgeben")');
    await page.waitForSelector(".results", { timeout: 10000 });
    await page.waitForTimeout(1200);
    await shot(page, "desktop-15-statistik", "Niederlage-Bildschirm mit Statistik und XP");
    check((await page.textContent(".rs-title")).includes("Runde"), "Niederlage nennt die erreichte Runde");
    const tipp = ((await page.textContent(".es-tipp p").catch(() => "")) || "").trim();
    check(tipp.length > 20 && !tipp.includes("{"), `„So klappt es besser“: ${tipp}`);
    check((await page.$$(".es-schale .es-ding")).length >= 1, "Belohnungen liegen in der Schale");
    const skip = await page.$(".rs-skip:not([hidden])");
    // Geht die Bühne in diesem Moment von selbst auf, ist die Taste schon weg: dann ist nichts zu überspringen
    if (skip) await skip.click({ timeout: 1500 }).catch(() => {});
    const lvl = await page.waitForSelector(".lu-buehne", { timeout: 8000 }).catch(() => null);
    if (check(lvl !== null, "Level-Up-Bühne erscheint")) {
      await page.waitForTimeout(500);
      await shot(page, "desktop-16-levelup", "Level-Up-Bühne");
      // Die Bühne läuft auch von selbst weiter; ein Klick, der sie knapp verpasst, ist kein Fehler
      for (let i = 0; i < 12 && (await page.$(".lu-weiter")); i++) { await page.click(".lu-weiter", { timeout: 1500 }).catch(() => {}); await page.waitForTimeout(250); await waehleAffen(page, { touch: false }); }
      // Auf einem langsamen Rechner geht das Fenster für den neuen Affen erst etwas später auf
      await page.waitForSelector(".wahl-seite", { timeout: 1500 }).then(() => waehleAffen(page, { touch: false }), () => {});
      check(!(await page.$(".lu-buehne")), "Bühne lässt sich mit „Weiter“ schließen");
    }
    await page.click(".es-stat");
    await page.waitForSelector(".rs-stat", { timeout: 4000 });
    await page.waitForTimeout(1600);
    check((await page.$$(".rs-stat .rs-card.in")).length >= 5, "Ausführliche Statistik öffnet sich");
    await page.keyboard.press("Escape");
    check(!(await page.$(".rs-stat")), "Escape schließt nur die Statistik");
    await page.click('.results button:has-text("Hauptseite")');
    await page.waitForSelector(".main-menu", { timeout: 8000 });
    await page.waitForTimeout(800);
    check(await page.isVisible(".mm-profile"), "zurück im Hauptmenü");
    await shot(page, "desktop-17-hauptmenue-level2", "Hauptmenü nach dem Level-Aufstieg");
  });
  await step("Fortsetzen nach Neustart des Browsers", async () => {
    // Gespeichert wird in der Bauphase nach jeder Änderung (hier: der erste Turm), nicht der leere Start.
    await startM01(page, "leicht");
    if (!check((await placeByMouse(page, M01_SPOTS)) !== null, "Turm gesetzt (löst das Autospeichern aus)")) return;
    await page.waitForTimeout(600);
    const k0 = await kerne(page);
    await page.reload();
    await page.waitForSelector(".main-menu", { timeout: 15000 });
    await page.waitForTimeout(800);
    if (!check((await page.locator(".mm-resume").count()) === 0, "kein Feld „Weiterspielen“ im Hauptmenü")) return;
    await shot(page, "desktop-18-fortsetzen", "Hauptmenü mit Fortsetzen");
    await page.click(".mm-play"); await page.waitForSelector(".kk-stand"); await page.waitForTimeout(700);
    check((await page.locator(".kk:has(.kk-stand)").count()) === 1, "die Karte mit Spielstand trägt ihr Zeichen");
    await page.click(".kk:has(.kk-stand)"); await page.click(".md-stufe:has(.md-stand)"); await page.waitForTimeout(400); await page.click(".mode-card:has(.md-stand)"); await page.waitForTimeout(300); await page.click(".fenster .primary");
    await page.waitForSelector(".hud", { timeout: 15000 });
    const rules = await page.waitForSelector(".rules-card .btn.primary", { timeout: 4000 }).catch(() => null);
    if (rules) { await page.waitForTimeout(2600); await rules.click(); }
    await page.waitForTimeout(1200);
    check((await kerne(page)) === k0, `Fortgesetzt mit denselben Bananen (${k0})`);
  });
  await step("Sieg-Bildschirm (Entwicklermenü: bis Runde 40, letzte Runde räumen)", async () => {
    await page.click(".dbg-toggle");
    for (let i = 0; i < 39; i++) { await page.click('.dbg-btn:has-text("Runde überspringen")'); await page.waitForTimeout(60); }
    await page.click(".dbg-toggle");
    await page.click(".go-btn");
    await page.waitForTimeout(800);
    await page.click(".dbg-toggle");
    await page.click('.dbg-btn:has-text("Runde überspringen")');
    await page.click(".dbg-toggle");
    const won = await page.waitForSelector(".results", { timeout: 15000 }).catch(() => null);
    if (!check(won !== null, "Statistik nach der letzten Runde")) return;
    await page.waitForTimeout(1500);
    check((await page.textContent(".es-teil1 .bl-text")).includes("Sieg!") && (await page.$$(".stk-werte dd")).length >= 8, "Sieg, Teil 1: Statistikkarte");
    await page.waitForTimeout(2200);
    await shot(page, "desktop-19-sieg", "Sieg-Bildschirm, Teil 1: Statistikkarte");
    await page.click(".es-weiter"); await page.waitForSelector(".es-fenster", { timeout: 4000 }); await page.waitForTimeout(400);
    await page.locator(".rs-skip").click({ timeout: 1500 }).catch(() => {});
    for (let i = 0; i < 12; i++) { await page.evaluate(() => document.querySelector(".lu-weiter")?.click()); await page.waitForTimeout(150); await waehleAffen(page, { touch: false }); }
    check((await page.textContent(".rs-title")).includes("Glückwunsch") && (await page.locator('.rs-actions button:has-text("Freies Spiel")').count()) === 1, "Sieg, Teil 2: Glückwunsch, Belohnungen und „Freies Spiel“");
    await page.waitForTimeout(900); await shot(page, "desktop-19b-sieg", "Sieg-Bildschirm, Teil 2: Belohnungen");
  });
  await page.context().close();
}

async function touch(browser, base) {
  const { devices } = playwright();
  const list = [
    ["iphone", "iPhone 13 landscape", "drag"],
    ["ipad", "iPad (gen 7) landscape", "tap"],
    ["android", "Pixel 7 landscape", "drag"],
  ];
  for (const [tag, dev, how] of list) {
    const page = await newPage(browser, tag, { ...devices[dev] });
    await step(`${dev}: Menü, Partie, ${how === "drag" ? "Ziehen-und-Ablegen" : "Tippen"}, Upgrade`, async () => {
      await page.goto(base);
      await page.waitForSelector(".main-menu", { timeout: 15000 });
      await page.waitForTimeout(1500);
      await shot(page, `${tag}-01-hauptmenue`, `${dev}: Hauptmenü`);
      await skipTutorial(page, true);
      await startM01(page, "mittel", true);
      const cell = how === "drag" ? await placeByDrag(page, M01_SPOTS) : await placeByTap(page, M01_SPOTS);
      if (!check(cell !== null, `${dev}: Turm per ${how === "drag" ? "Ziehen" : "Tippen"} gesetzt`)) return;
      check(await upgradeAt(page, cell, true), `${dev}: Upgrade per Tippen gekauft`);
      await checkTargets(page, `${dev}: Partie mit Turm-Panel`);
      await shot(page, `${tag}-02-turmpanel`, `${dev}: Turm-Panel gegenüber dem Turm`);
      await page.tap(".go-btn");
      await page.waitForTimeout(3000);
      await shot(page, `${tag}-03-partie`, `${dev}: laufende Runde`);
    });
    await page.context().close();
  }
  // Drehen ins Hochformat während der Partie: Hinweis „Bitte Gerät drehen“, zurück ins Querformat: weiter wie vorher
  const rot = await newPage(browser, "drehen", { ...devices["iPhone 13 landscape"] });
  await step("Drehen ins Hochformat: Hinweis „Bitte Gerät drehen“", async () => {
    await rot.goto(base);
    await rot.waitForSelector(".main-menu", { timeout: 15000 });
    await skipTutorial(rot, true);
    await startM01(rot, "leicht", true);
    const land = rot.viewportSize();
    await rot.setViewportSize({ width: land.height, height: land.width });
    await rot.waitForTimeout(500);
    check(await rot.isVisible(".rotate-hint"), "Dreh-Hinweis im Hochformat sichtbar");
    await shot(rot, "iphone-04-drehen", "Hochformat: Hinweis „Bitte Gerät drehen“");
    await rot.setViewportSize(land);
    await rot.waitForTimeout(500);
    check(!(await rot.isVisible(".rotate-hint")) && await rot.isVisible(".go-btn"), "zurück im Querformat: Hinweis weg, HUD da");
  });
  await rot.context().close();

  // Kleinstes Querformat (iPhone SE, 568 × 320): Tippflächen auf allen Bildschirmen mit Bedienelementen
  const se = await newPage(browser, "iphone-se", { ...devices["iPhone SE landscape"] });
  await step("iPhone SE: Tippflächen ≥ 48 px auf allen Bildschirmen", async () => {
    await se.goto(base);
    await se.waitForSelector(".main-menu", { timeout: 15000 });
    await se.waitForTimeout(800);
    await checkTargets(se, "Hauptmenü");
    await skipTutorial(se, true);
    for (const [name, taste, sel] of [["Affenwissen", ".mm-wissen", ".ws-podest"], ["Kräfte", ".mm-kraefte", ".kl-kachel"], ["Profil", ".hm-bild", ".pr-karte"], ["Posteingang", ".hm-brief", ".po-zeile"], ["Tägliche Belohnung", ".mm-truhe", ".tb-fenster"], ["Einstellungen", ".mm-seite button:nth-child(1)", ".settings-card"], ["Spielhilfe", ".mm-hilfe", ".hm-fenster"], ["Erfolge", ".mm-pokal", ".ws-erfolge"]]) {
      await se.tap(taste);
      await se.waitForSelector(sel, { timeout: 6000 }).catch(() => undefined);
      await se.waitForTimeout(600);
      await checkTargets(se, name);
      await backToMenu(se);
    }
    await se.tap(".mm-hilfe"); await se.tap(".hm-z-info"); await se.waitForSelector(".info-body"); await se.waitForTimeout(400); await checkTargets(se, "Info"); await backToMenu(se);
    await startM01(se, "mittel", true, async (where) => checkTargets(se, { karten: "Kartenwahl", modus: "Modus-Wahl", regeln: "Regel-Box" }[where]));
    await checkTargets(se, "Partie");
    const cell = await placeByTap(se, M01_SPOTS);
    if (check(cell !== null, "iPhone SE: Turm per Tippen gesetzt") && await upgradeAt(se, cell, true)) await checkTargets(se, "Turm-Panel");
    await se.keyboard.press("Escape"); await se.waitForTimeout(300);
    await se.keyboard.press("Escape");
    await se.waitForSelector(".pause-card");
    await checkTargets(se, "Pause");
    await se.tap('.pause-card button:has-text("Aufgeben")'); await se.waitForTimeout(200);
    await checkTargets(se, "Rückfrage Aufgeben");
    await se.tap('button:has-text("Ja, aufgeben")');
    await se.waitForSelector(".results", { timeout: 10000 });
    await se.waitForTimeout(1200);
    await checkTargets(se, "Statistik");
  });
  await se.context().close();
}

async function errors(browser, base) {
  const desk = { viewport: { width: 1280, height: 720 } };
  await step("Fehlerbildschirm: Speicher voll", async () => {
    const page = await newPage(browser, "speicher", desk, () => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (String(k).startsWith("lianenwerk.") && !String(k).includes("__test")) throw new DOMException("voll", "QuotaExceededError");
        return orig.call(this, k, v);
      };
    });
    await page.goto(base);
    await page.waitForSelector(".main-menu", { timeout: 15000 });
    await page.click(".mm-seite button:nth-child(1)");
    await page.locator(".st-switch").first().click();
    const h = await page.waitForSelector(".fatal h2", { timeout: 5000 });
    check(!!h, `„${await h.textContent()}“ erscheint`);
    await shot(page, "fehler-01-speicher-voll", "Fehlerbildschirm: Speicher voll");
    await page.context().close();
  });
  await step("Fehlerbildschirm: Browser nicht unterstützt", async () => {
    const page = await newPage(browser, "browser", desk, () => { delete window.ResizeObserver; });
    await page.goto(base);
    const h = await page.waitForSelector(".fatal h2", { timeout: 10000 });
    check(!!h, `„${await h.textContent()}“ erscheint`);
    await shot(page, "fehler-02-browser", "Fehlerbildschirm: Browser nicht unterstützt");
    await page.context().close();
  });
  await step("Koop ohne Server: „Server wird geweckt“, dann Verbindungsfehler", async () => {
    // Absichtlich ein Port ohne Server: der Browser meldet die gescheiterten Abrufe selbst in der Konsole.
    const page = await newPage(browser, "verbindung", desk, null, /Failed to load resource|ERR_CONNECTION_REFUSED|WebSocket connection/);
    await page.clock.install();
    await page.goto(base + "?server=" + encodeURIComponent("ws://127.0.0.1:8799/ws"));
    await page.waitForSelector(".main-menu", { timeout: 15000 });
    await page.click(".mm-coop");
    await page.waitForSelector(".coop-screen");
    await page.click(".co-erstellen");
    const wake = await page.waitForSelector(".co-status.wake", { timeout: 15000 }).catch(() => null);
    if (check(wake !== null, "Hinweis „Server wird geweckt …“ mit Fortschrittsbalken")) await shot(page, "fehler-03-server-wecken", "Koop: Server wird geweckt");
    await page.clock.fastForward(95_000);
    const err = await page.waitForSelector(".co-status.error", { timeout: 20000 }).catch(() => null);
    if (check(err !== null, `Verbindungsfehler gemeldet${err ? ": „" + (await err.textContent()).trim().slice(0, 50) + "…“" : ""}`)) await shot(page, "fehler-04-verbindung", "Koop: Server nicht erreichbar");
    await page.context().close();
  });
}

async function koop(browser, base) {
  const { devices } = playwright();
  await startKoop();
  const A = await newPage(browser, "Host", { viewport: { width: 1280, height: 720 } });
  // Der Gast bringt Kräfte und Wissen mit, der Host hat beides nicht: Im Koop gilt für jeden das eigene.
  const gast = JSON.stringify({ ...testprofil({ name: "Gast", level: 40 }), kraefte: { geld: 2, naegel: 1 }, wissen: { an: true, aus: [], bezahlt: [], frei: ["P01"] } });
  const B = await newPage(browser, "Gast", { ...devices["Pixel 7 landscape"] }, `if (!sessionStorage.gast) { sessionStorage.gast = "1"; localStorage.setItem("lianenwerk.profil", ${JSON.stringify(gast)}); }`);
  await step("Koop: Raum, Beitreten-Dialog, Lobby, Start", async () => {
    await A.goto(base);
    await A.waitForSelector(".main-menu", { timeout: 15000 });
    await A.click(".mm-coop");
    await A.waitForSelector(".coop-screen");
    await shot(A, "koop-01-start", "Zusammen spielen: Raum erstellen oder beitreten");
    await A.click(".co-erstellen");
    await A.waitForSelector(".lobby-screen", { timeout: 20000 });
    const code = (await A.textContent(".lb-code-txt")).trim();
    check(/^[A-Z0-9]{6}$/.test(code), `Einladungscode ${code}`);
    await B.goto(base);
    await B.waitForSelector(".main-menu", { timeout: 15000 });
    await B.tap(".mm-coop");
    await B.waitForSelector(".coop-screen .co-beitreten");
    await checkTargets(B, "Android: Zusammen spielen");
    await B.tap(".co-beitreten");
    await B.waitForSelector(".co-fenster .co-code");
    await B.fill(".co-code", code.toLowerCase());
    await checkTargets(B, "Android: Raum beitreten");
    await shot(B, "koop-02-beitreten", "Beitreten-Dialog mit Code (Android)");
    await B.press(".co-code", "Enter");
    await B.waitForSelector(".lobby-screen", { timeout: 20000 });
    await B.waitForTimeout(1200);
    await checkTargets(B, "Android: Koop-Lobby");
    await B.tap(".lb-ready");
    await A.waitForTimeout(800);
    await shot(A, "koop-03-lobby", "Koop-Lobby (Host)");
    await A.click(".lb-ready");
    for (const p of [A, B]) await p.waitForSelector(".game.coop", { timeout: 15000 });
    await A.waitForTimeout(2600);
    for (const p of [A, B]) { const btn = await p.$(".rules-card .big-btn.primary, .rules-card .btn.primary"); if (btn) await btn.click(); }
    await A.waitForTimeout(800);
    check(await A.isVisible(".coop-bar"), "Spielerleiste im Koop sichtbar");
    await checkTargets(B, "Android: Koop-Partie");
  });
  await step("Koop: Bananen senden", async () => {
    // Tippflächen auf dem Touch-Gerät prüfen (der Host ist ein Desktop mit Maus): Fenster öffnen, messen, mit Esc schließen
    await B.tap("button.pl-item");
    await B.waitForSelector(".send-pop");
    await checkTargets(B, "Android: Bananen senden");
    await shot(B, "koop-04b-senden-touch", "Bananen senden auf dem Handy");
    await B.keyboard.press("Escape");
    check(await B.waitForSelector(".send-pop", { state: "detached", timeout: 3000 }).then(() => true, () => false), "Esc schließt das Sende-Fenster");
    const kb0 = await kerne(B);
    await A.click("button.pl-item");
    await A.waitForSelector(".send-pop");
    await A.click(".sd-q:nth-child(2)");
    await shot(A, "koop-04-senden", "Bananen senden: Empfänger und Betrag");
    await A.click(".sd-ok");
    await B.waitForTimeout(1500);
    const kb1 = await kerne(B);
    check(kb1 > kb0, `Gast erhält Bananen (${kb0} → ${kb1})`);
    await shot(B, "koop-05-gast", "Gast (Android) nach dem Empfang");
  });
  await step("Koop: Kräfte", async () => {
    const vorrat = (p) => p.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.profil")).kraefte ?? {});
    check((await B.textContent(".kr-knopf .kr-n")).trim() === "3" && !(await A.isVisible(".kr-knopf .kr-n")), "jeder sieht nur den eigenen Vorrat");
    const [a0, b0] = [await kerne(A), await kerne(B)];
    await B.tap(".kr-knopf"); await B.tap('.kr-item[data-kraft="geld"]'); await B.waitForTimeout(250);
    await checkTargets(B, "Android: Kräfte im Koop");
    await B.tap(".kr-tat"); await B.waitForTimeout(3000);
    const [a1, b1] = [await kerne(A), await kerne(B)];
    check(b1 === b0 + 1000 && a1 === a0, `Geldsegen des Gasts zählt nur für ihn (Gast ${b0} → ${b1}, Host ${a0} → ${a1})`);
    check((await vorrat(B)).geld === 1, "eine Packung ist verbraucht");
    await shot(B, "koop-06-kraefte", "Kräfte im Koop (Gast, Android)");
  });
  await A.context().close();
  await B.context().close();
}

// ----------------------------------------------------------------------------------------------

const t0 = Date.now();
ensureShots();
const base = await startGame({ url: opt.url, build: !!opt.build, ...(opt.port ? { port: Number(opt.port) } : {}) }); // --port: Teile (--nur …) gleichzeitig laufen lassen
const browser = await launch();
try {
  if (want("desktop")) await desktop(browser, base);
  if (want("touch")) await touch(browser, base);
  if (want("fehler")) await errors(browser, base);
  if (want("koop")) await koop(browser, base);
} finally {
  await browser.close();
  stopAll();
}

if (!only) {
  const lines = ["# Referenz-Screenshots", "", "Erzeugt von `npm run test:ui` (tools/ui/uitest.mjs). Jede Datei zeigt einen Bildschirm oder Ablauf aus 13.1 und 19.1.", "", "| Datei | Inhalt |", "|---|---|"];
  for (const s of shots) lines.push(`| [${s.name}.jpg](${s.name}.jpg) | ${s.text} |`);
  writeFileSync(join(SHOTS, "README.md"), lines.join("\n") + "\n");
}

console.log(`\n${shots.length} Screenshots in tests/screenshots, ${Math.round((Date.now() - t0) / 1000)} s.`);
if (log.warnings.length) console.log(`Warnungen (${log.warnings.length}):\n  ` + [...new Set(log.warnings)].slice(0, 20).join("\n  "));
if (log.errors.length) console.log(`Konsolenfehler (${log.errors.length}):\n  ` + log.errors.slice(0, 30).join("\n  "));
if (failed.length) console.log(`Gescheitert (${failed.length}):\n  ` + failed.join("\n  "));
const ok = !failed.length && !log.errors.length;
console.log(ok ? "UI-Tests bestanden." : "UI-Tests NICHT bestanden.");
process.exit(ok ? 0 : 1);

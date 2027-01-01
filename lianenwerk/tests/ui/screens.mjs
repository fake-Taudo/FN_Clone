#!/usr/bin/env node
// Screenshots aller Bildschirme in allen Test-Viewports (Teil 4, Kapitel 12).
//
//   node tests/ui/screens.mjs --out vorher|nachher [--build] [--messen] [--vp ipad-hoch-safari,desktop-1440] [--nur menue,partie,…] [--scale 2] [--ohne-bilder]
//
// Blöcke: menue, start, neu, karten, partie, panel, ende, buch, profil, koop. Die Viewports laufen nebeneinander (3 zugleich).
// Bricht mit Code 1 ab, wenn die Konsole Fehler zeigt oder ein Bild nicht zustande kommt.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { args, cellToClient, launch, ROOT, startGame, startKoop, stopAll } from "../../tools/ui/lib.mjs";
import { affenBis, dbg, druck, kaufe, neueSeite, partie, setze, testprofil, VIEWPORTS, waehle, waehleAffen } from "./gemeinsam.mjs";
import { messen } from "./regeln.mjs";

const opt = args();
const ORDNER = typeof opt.out === "string" ? opt.out : "nachher";
const OUT = join(ROOT, "docs", "ui-screens", ORDNER);
/** Bilder, die es vor dem Umbau nicht geben konnte (neue Fenster und Blasen). */
const OUT_NEU = ORDNER !== "vorher";
const log = { errors: [], warnings: [] };
const fehlt = [];
let anzahl = 0;
/** --messen: je Bild die Verstöße gegen Kapitel 12 Punkt 1 bis 4 (Datei messung.json). */
const messung = {};
const VPS = typeof opt.vp === "string" ? opt.vp.split(",") : Object.keys(VIEWPORTS);
const want = (b) => typeof opt.nur !== "string" || opt.nur.split(",").includes(b);
/** Geräte-Pixelverhältnis der Bilder: Handys 1,5, sonst 1 (hält das Repo klein); mit --scale 2 wie auf dem Gerät. */
const scaleFor = (vp) => Number(opt.scale ?? (vp.startsWith("handy") ? 1.5 : 1));

/** Hochformat vor dem Umbau: Die Partie steht und zeigt nur „Bitte Gerät drehen“. */
const gesperrt = (page) => page.locator(".rotate-hint").isVisible();

async function viewport(browser, base, vp) {
  const dir = join(OUT, vp);
  mkdirSync(dir, { recursive: true });
  const { klasse } = VIEWPORTS[vp], SCALE = scaleFor(vp);
  const shot = async (page, name) => {
    await page.waitForTimeout(250);
    if (!opt["ohne-bilder"]) await page.screenshot({ path: join(dir, name + ".jpg"), type: "jpeg", quality: 76 });
    anzahl++;
    if (opt.messen) messung[`${vp}/${name}`] = await messen(page);
  };
  const block = async (name, fn) => {
    if (!want(name)) return;
    try { await fn(); } catch (e) { const z = e.message.replace(/\u001b\[\d+m/g, "").split("\n"), grund = [z[0], ...z.filter((x) => /waiting for|intercepts/.test(x)).map((x) => x.trim()).filter((x, i, l) => l.indexOf(x) === i).slice(0, 2)].join(" · "); fehlt.push(`${vp}/${name}: ${grund}`); console.log(`  ✗ ${vp}/${name}: ${grund}`); }
  };
  if (klasse === "hoch") {
    await block("menue", async () => {
      const { ctx, page } = await neueSeite(browser, vp, "drehen", log, testprofil(), SCALE);
      await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(700); await shot(page, "01-hauptmenue");
      await partie(page, base, { intro: false }); await shot(page, "05-bitte-drehen");
      await ctx.close();
    });
    return;
  }
  await block("menue", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "menue", log, testprofil(), SCALE);
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(900);
    await shot(page, "01-hauptmenue");
    await page.locator('.main-menu button:has-text("Einstellungen"), .main-menu button[aria-label^="Einstellungen"]').first().click(); await page.waitForTimeout(500);
    const tabs = await page.locator('.settings [role="tab"], [role="tab"]').count();
    for (let i = 0; i < tabs; i++) { await page.locator('.settings [role="tab"], [role="tab"]').nth(i).click(); await shot(page, `12-einstellungen-${i + 1}`); }
    if (OUT_NEU) { await page.locator(".st-del").click(); await page.waitForSelector(".st-hold"); await page.waitForTimeout(400); await shot(page, "12b-alles-loeschen"); await page.locator(".loesch-fenster .card-btns button").click(); }
    void v;
    await ctx.close();
  });
  if (OUT_NEU) await block("start", async () => {
    // Ladebildschirm (das Programm wird aufgehalten) und Startbildschirm (sonst drückt `watch` START von selbst)
    const { ctx, page, v } = await neueSeite(browser, vp, "start", log, testprofil(), SCALE);
    await page.addInitScript(() => { window.lwStartbild = true; });
    let frei; const halt = new Promise((r) => { frei = r; });
    await page.route("**/assets/index-*.js", async (r) => { await halt; await r.continue(); });
    await page.goto(base, { waitUntil: "commit" }); await page.waitForSelector("#boot .vs-flieger"); await page.waitForTimeout(500); await shot(page, "00-laden");
    frei(); await page.waitForSelector(".start-knopf"); await page.waitForSelector(".start-screen.da"); await page.waitForTimeout(1600); await shot(page, "00b-startbild");
    await druck(page, v, ".start-knopf"); await page.waitForSelector(".laden .lade-ritzel"); await shot(page, "00c-ritzel");
    await ctx.close();
  });
  if (OUT_NEU) await block("wahl", async () => {
    // Auswahl neuer Affen in allen Größen und die Geschenkbox vor und nach Level 30
    const seite = async (tag, o) => { const s = await neueSeite(browser, vp, tag, log, testprofil({ schemaVersion: 6, hinweise: [...testprofil().hinweise, "affenwahl"], ...o }), SCALE); await s.page.goto(base); await s.page.waitForTimeout(900); return s; };
    const um = await seite("umstellung", { schemaVersion: 5, tuerme: undefined, level: 14, hinweise: testprofil().hinweise }); await um.page.waitForSelector(".wa-erklaerung"); await shot(um.page, "01r-umstellung"); await um.ctx.close();
    for (const [name, o] of [["5-primaer", { level: 2, tuerme: [] }], ["4-mit-allen", { level: 6, tuerme: ["T15"] }], ["2", { level: 5, tuerme: ["T15", "T02", "T03"] }], ["1", { level: 6, tuerme: ["T15", "T02", "T03", "T18"] }], ["6-militaer", { level: 12, tuerme: affenBis(6) }], ["5-zauberer", { level: 15, tuerme: affenBis(12) }], ["4-hilfe", { level: 22, tuerme: affenBis(20) }]]) {
      const { ctx, page, v } = await seite("wahl" + name, { ...o, turmStufen: { T21: [3, 2, 1] } }); await page.waitForSelector(".wa-karten"); await shot(page, "01s-wahl-" + name);
      if (/^(5-primaer|6-militaer|4-hilfe)$/.test(name)) { const k = name === "5-primaer" ? '[data-turm="T21"]' : ".af-karte >> nth=2"; await druck(page, v, name === "5-primaer" ? ".wa-karten " + k : ".wa-karten " + k); await page.waitForTimeout(450); await shot(page, "01t-info-" + name); await druck(page, v, ".wa-nimm"); await page.waitForSelector(".wa-neu"); await page.waitForTimeout(3600); await shot(page, "01u-neu-" + name); }
      if (name === "6-militaer") { await druck(page, v, ".wa-weiter"); await page.waitForTimeout(450); await druck(page, v, ".wa-alle"); await page.waitForSelector(".wa-neu"); await page.waitForTimeout(3600); await shot(page, "01u-neu-fuenf"); }
      await ctx.close();
    }
    for (const [name, o] of [["zu", { level: 20 }], ["offen", { level: 31, affengeld: 2600, tuerme: [...affenBis(31), "T07"], box: { wahl: "", ballons: { T20: 123456 }, auspacken: [] } }], ["gewaehlt", { level: 31, affengeld: 300, tuerme: [...affenBis(31), "T07"], box: { wahl: "T20", ballons: { T20: 123456 }, auspacken: [] } }]]) {
      const { ctx, page, v } = await seite("box" + name, o); await page.waitForSelector(".mm-box"); await shot(page, "01v-homescreen-box-" + name);
      await druck(page, v, ".mm-box"); await page.waitForSelector(".box-screen"); await page.waitForTimeout(700); await shot(page, "01w-box-" + name);
      if (name !== "zu") { await druck(page, v, ".gb-kauf"); await page.waitForTimeout(400); await shot(page, "01x-box-kaufen-" + name); }
      await ctx.close();
    }
  });
  if (OUT_NEU) await block("neu", async () => {
    // Upgrade-Baum, Helden, tägliche Belohnung und Helden-Panel, mit einem Profil, das noch etwas zu lernen hat
    const { ctx, page, v } = await neueSeite(browser, vp, "neu", log, testprofil({ schemaVersion: 2, turmXp: { T01: 340, T02: 90 }, turmStufen: { T01: [3, 2, 1] } }), SCALE);
    const los = async () => { await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(500); };
    await los(); await druck(page, v, ".mm-truhe"); await page.waitForSelector(".tb-fenster"); await page.waitForTimeout(400); await shot(page, "01b-belohnung");
    await druck(page, v, ".tb-holen"); await page.waitForTimeout(700); await shot(page, "01c-belohnung-enthuellt"); await druck(page, v, ".et-seite .lu-weiter"); await page.waitForSelector(".tb-morgen"); await page.waitForTimeout(200); await shot(page, "01c2-belohnung-geholt");
    await los(); await druck(page, v, ".hm-brief"); await page.waitForSelector(".po-zeile"); await page.waitForTimeout(400); await shot(page, "01l-post"); await druck(page, v, ".po-oeffnen"); await page.waitForTimeout(400); await shot(page, "01m-post-offen");
    await los(); await druck(page, v, ".hm-bild"); await page.waitForSelector(".pr-karte"); await page.waitForTimeout(400); await shot(page, "01n-profil"); await druck(page, v, ".pr-taste"); await page.waitForTimeout(250); await shot(page, "01o-profil-werte");
    await druck(page, v, ".pr-bild"); await page.waitForSelector(".bw-ding"); await page.waitForTimeout(350); await shot(page, "01p-avatare"); await druck(page, v, ".bw-tab >> nth=1"); await page.waitForTimeout(250); await shot(page, "01q-banner");
    await los(); await druck(page, v, ".mm-affen"); await page.waitForSelector(".affen-screen"); await page.waitForTimeout(600);
    for (const [i, g] of ["primaer", "militaer", "zauberer", "unterstuetzung"].entries()) { await druck(page, v, `.af-gruppe >> nth=${i}`); await page.waitForTimeout(500); await shot(page, "01g-affen-" + g); }
    await druck(page, v, ".af-karte.zu"); await page.waitForTimeout(500); await shot(page, "01h-affen-gesperrt");
    await druck(page, v, ".af-gruppe >> nth=0"); await page.waitForTimeout(500);
    await druck(page, v, ".af-karte"); await page.waitForSelector(".baum-screen"); await page.waitForTimeout(400); await shot(page, "01d-upgrade-baum");
    await los(); await druck(page, v, ".mm-helden"); await page.waitForSelector(".helden-screen"); await page.waitForTimeout(400); await shot(page, "01e-helden");
    await druck(page, v, ".hd-bildnis.H03"); await page.waitForTimeout(300); await shot(page, "01f-held-gesperrt");
    await druck(page, v, ".hd-auf"); await page.waitForTimeout(500); await shot(page, "01k-helden-stufen");
    await partie(page, base, { frei: false }); await dbg(page, "1000", 6);
    await waehle(page, await setze(page, "g")); await page.waitForTimeout(400); await shot(page, "06h-held");
    for (let i = 0; i < 6; i++) { await page.keyboard.press("z"); await page.waitForTimeout(120); }
    await page.waitForTimeout(400); await shot(page, "06i-held-stufe-7");
    await ctx.close();
  });
  await block("karten", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "karten", log, testprofil(), SCALE);
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(500);
    await druck(page, v, ".mm-play"); await page.waitForSelector(".map-select"); await page.waitForTimeout(1500);
    await shot(page, "02-kartenwahl");
    await druck(page, v, ".ms-card >> nth=0"); await page.waitForSelector(".mode-screen"); await page.waitForTimeout(500);
    await shot(page, "03-schwierigkeit");
    await druck(page, v, ".md-stufe >> nth=2"); await page.waitForTimeout(500); await shot(page, "03-spielarten"); await druck(page, v, ".ecktaste");
    await page.waitForTimeout(450); await druck(page, v, ".md-stufe >> nth=0"); await druck(page, v, ".mode-leicht"); await page.waitForSelector(".rules-card", { timeout: 20000 }); await page.waitForTimeout(1900);
    await shot(page, "04-karten-intro");
    await ctx.close();
  });
  await block("partie", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "partie", log, testprofil(), SCALE);
    await partie(page, base);
    await shot(page, "05-partie-vor-start");
    if (await gesperrt(page)) { await ctx.close(); return; }
    if (!v.touch) { await page.locator(".bb-item:not(.held)").nth(1).hover(); await page.waitForTimeout(500); await shot(page, "05b-kurzinfo"); }
    // Platzieren: gültig und ungültig
    const [gx, gy] = await cellToClient(page, 12.4, 13), [ux, uy] = await cellToClient(page, 13, 7);
    await page.keyboard.press("q"); await page.mouse.move(gx, gy); await page.mouse.move(gx + 2, gy); await shot(page, "07-platzieren-gueltig");
    await page.mouse.move(ux, uy); await page.mouse.move(ux + 2, uy); await shot(page, "07b-platzieren-ungueltig");
    await page.keyboard.press("Escape");
    await setze(page, "q"); await setze(page, "w");
    await druck(page, v, ".go-btn"); await page.waitForTimeout(3800); await shot(page, "08-runde-laeuft");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    if (!(await page.locator(".pause-card, .pause").first().isVisible().catch(() => false))) { await page.keyboard.press("p"); await page.waitForTimeout(500); }
    await shot(page, "11-pause");
    await ctx.close();
  });
  await block("panel", async () => {
    const { ctx, page } = await neueSeite(browser, vp, "panel", log, testprofil(), SCALE);
    await partie(page, base);
    if (await gesperrt(page)) { await ctx.close(); return; }
    const z1 = await setze(page, "q");
    await waehle(page, z1); await shot(page, "06-panel-stufe-0");
    await page.keyboard.press("Escape");
    await dbg(page, "+1000", 40);
    await waehle(page, z1);
    await kaufe(page, "AABB"); await shot(page, "06b-panel-zwei-pfade");
    await kaufe(page, "A"); await shot(page, "06c-panel-regel");
    await kaufe(page, "AA"); await page.waitForTimeout(900); await shot(page, "06d-panel-stufe-5");
    await page.keyboard.press("Escape"); await page.waitForTimeout(400); await shot(page, "09-faehigkeit-bereit");
    const z2 = await setze(page, "q"); if (z2) { await waehle(page, z2); await shot(page, "06e-panel-zu-teuer-oder-frei"); }
    await ctx.close();
  });
  await block("ende", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "sieg", log, testprofil({ level: 3, xp: 100, tuerme: ["T03", "T15"] }), SCALE);
    await page.goto(`${base}?debug=1`); await page.waitForSelector(".main-menu"); await page.waitForTimeout(400);
    await partie(page, base);
    if (await gesperrt(page)) { await ctx.close(); return; }
    await setze(page, "q");
    await dbg(page, "Runde überspringen", 39);
    await druck(page, v, ".go-btn"); await page.waitForTimeout(1200);
    await dbg(page, "Runde überspringen", 1);
    await page.waitForSelector(".results", { timeout: 20000 }); await page.waitForTimeout(3300); await shot(page, "13-sieg");
    await page.evaluate(() => document.querySelector(".es-stat")?.click()); await page.waitForTimeout(1700); await shot(page, "13c-statistik"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector(".es-weiter")?.click()); await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector(".rs-skip")?.click());
    await page.waitForSelector(".lu-buehne", { timeout: 8000 }).then(() => page.waitForTimeout(700)).then(() => shot(page, "15-levelup"), () => fehlt.push(`${vp}/ende: kein Level-Up`));
    for (let i = 0; i < 12; i++) { await page.evaluate(() => document.querySelector(".lu-weiter")?.click()); await page.waitForTimeout(120); await waehleAffen(page, v); }
    await page.waitForTimeout(900); await shot(page, "13b-sieg-fertig");
    await ctx.close();
    const b = await neueSeite(browser, vp, "niederlage", log, testprofil(), SCALE);
    await partie(b.page, base, { modus: "schwer" });
    await dbg(b.page, "Runde überspringen", 16);
    await b.page.keyboard.press("p"); await b.page.waitForTimeout(400);
    await b.page.locator('button:has-text("Aufgeben")').first().click(); await b.page.waitForTimeout(300);
    await b.page.locator('button:has-text("Ja, aufgeben"), .danger:has-text("Aufgeben")').first().click();
    await b.page.waitForSelector(".results", { timeout: 20000 }); await b.page.waitForTimeout(3800); await shot(b.page, "14-niederlage");
    await b.ctx.close();
  });
  await block("wissen", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "wissen", log, testprofil({ level: 62, affengeld: 5467, wissen: { an: true, aus: ["P02"], bezahlt: [], frei: ["P01", "P02", "P03", "P06", "P07"] }, kraefte: { sturm: 4, boost: 5, naegel: 2 } }), SCALE);
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(400);
    await druck(page, v, ".mm-wissen"); await page.waitForSelector(".ws-podest"); await page.waitForTimeout(400); await shot(page, "16-affenwissen");
    await druck(page, v, ".ws-pille.punkte"); await page.waitForSelector(".ws-woher"); await page.waitForTimeout(400); await shot(page, "16b-wissenspunkte"); await page.locator(".ws-woher .primary").click();
    for (const z of ["primaer", "militaer", "zauber", "hilfe", "helden", "kraefte"]) {
      await druck(page, v, `.ws-podest[data-zweig="${z}"]`); await page.waitForSelector(".ws-knoten"); await page.waitForTimeout(350); await shot(page, "17-wissen-" + z);
      if (z === "primaer") { await page.locator(".ws-knoten.kaufbar").first().click(); await page.waitForTimeout(400); await shot(page, "17b-wissen-tafel"); }
      await page.click(".bm-zurueck"); await page.waitForSelector(".ws-podest");
    }
    await page.click(".bm-zurueck"); await page.waitForSelector(".main-menu"); await druck(page, v, ".mm-kraefte"); await page.waitForSelector(".kl-kachel"); await page.waitForTimeout(400); await shot(page, "17c-kraefte");
    await page.locator(".kl-tab").first().click(); await page.waitForTimeout(300); await shot(page, "17d-kraefte-vorgestellt");
    await partie(page, base); await page.waitForSelector(".kr-knopf"); await druck(page, v, ".kr-knopf"); await page.waitForTimeout(400); await shot(page, "17e-kraefte-partie");
    await druck(page, v, '.kr-item[data-kraft="boost"]'); await page.waitForTimeout(400); await shot(page, "17f-kraft-karte"); await page.locator(".kr-tat").click();
    await druck(page, v, '.kr-item[data-kraft="naegel"]'); await page.waitForTimeout(400); await shot(page, "17g-kraft-aufstellen");
    await ctx.close();
  });
  await block("profil", async () => {
    const { ctx, page } = await neueSeite(browser, vp, "profil", log, testprofil(), SCALE);
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(400);
    await page.locator(".hm-bild").click(); await page.waitForTimeout(900);
    await shot(page, "18-profil");
    await page.evaluate(() => { const e = [...document.querySelectorAll("*")].find((x) => x.scrollHeight > x.clientHeight + 40 && getComputedStyle(x).overflowY !== "visible" && getComputedStyle(x).overflowY !== "hidden"); if (e) e.scrollTop = e.scrollHeight; });
    await shot(page, "18b-profil-siegel");
    await ctx.close();
  });
  await block("freunde", async () => {
    // Freunde und die Fenster der Koop-Seite; die Liste liegt fertig im Speicher, Online-Zustände prüft tests/ui/freunde.mjs
    const { ctx, page, v } = await neueSeite(browser, vp, "freunde", log, testprofil(), SCALE);
    const f = (code, name, bild) => ({ code, name, bild, stufe: 21, medaillen: 14, siege: 33, seit: "2026-12-01", zuletzt: "2026-12-20" });
    await ctx.addInitScript((l) => { if (!localStorage.getItem("lianenwerk.freunde")) localStorage.setItem("lianenwerk.freunde", JSON.stringify(l)); }, { schemaVersion: 1, geheim: "b".repeat(32), anfragen: true, sichtbar: true, freunde: [f("ABCDEFGH23", "Papaya-Paul", "H02"), f("ABCDEFGH24", "Drachenfrucht", "H03")], eingang: [f("ABCDEFGH25", "Mirabellchen", "H01")], offen: [{ code: "ABCDEFGH26", seit: "2026-12-24" }], zu: [] });
    const zu = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(300); };
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(400);
    await druck(page, v, ".mm-coop"); await page.waitForSelector(".coop-screen"); await page.waitForTimeout(300);
    await druck(page, v, ".co-schnell"); await page.waitForSelector(".schnell-screen"); await druck(page, v, '[data-wahl="lang"]'); await page.waitForTimeout(250); await shot(page, "22-schnelles-spiel"); await zu(); await page.waitForSelector(".coop-screen");
    await druck(page, v, ".co-beitreten"); await page.waitForSelector(".co-code"); await shot(page, "23-raum-beitreten"); await zu();
    await druck(page, v, ".kw-koop .ecktaste"); await page.waitForSelector(".freunde-screen .fr-zeile"); await page.waitForTimeout(200); await shot(page, "25-anfragen"); // wartet eine Anfrage, öffnet sich dieser Reiter
    await druck(page, v, ".sz-tab >> nth=0"); await page.waitForTimeout(200); await shot(page, "24-freunde");
    await druck(page, v, '[data-fokus^="info-"]'); await page.waitForSelector(".pr-freund"); await page.waitForTimeout(300); await shot(page, "24b-freund-profil"); await zu();
    await druck(page, v, ".fr-neu"); await page.waitForSelector(".co-fenster"); await shot(page, "26-freund-hinzufuegen");
    await ctx.close();
  });
  await block("koop", async () => {
    const { ctx, page, v } = await neueSeite(browser, vp, "koop", log, testprofil(), SCALE);
    const g = await neueSeite(browser, vp, "koop-gast", log, testprofil({ name: "Kiwi" }), SCALE);
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(400);
    await druck(page, v, ".mm-coop"); await page.waitForSelector(".coop-screen"); await page.waitForTimeout(400); await shot(page, "19-koop-start");
    await druck(page, v, ".co-erstellen"); await page.waitForSelector(".lobby-screen", { timeout: 20000 });
    const code = (await page.textContent(".lb-code-txt")).trim().replace(/\s/g, "");
    await page.waitForTimeout(400); await shot(page, "20a-koop-lobby-allein"); await druck(page, v, '[data-f="art"]'); await page.waitForSelector(".aw-liste"); await page.waitForTimeout(200); await shot(page, "20b-koop-liste"); await page.keyboard.press("Escape"); await page.waitForTimeout(150);
    await druck(page, v, ".lb-regeln"); await page.waitForSelector(".lb-regelfenster"); await page.waitForTimeout(300); await shot(page, "20c-koop-regeln"); await page.keyboard.press("Escape");
    await g.page.goto(base); await g.page.waitForSelector(".main-menu"); await g.page.click(".mm-coop"); await g.page.click(".co-beitreten"); await g.page.waitForSelector(".co-code");
    await g.page.fill(".co-code", code); await g.page.press(".co-code", "Enter"); await g.page.waitForSelector(".lobby-screen", { timeout: 20000 });
    await druck(page, v, '[data-f="pfeil1"]'); await page.waitForTimeout(250); await druck(page, v, '[data-f="pfeil1"]'); await page.waitForTimeout(250); await g.page.click(".lb-ready"); await page.waitForTimeout(700); await shot(page, "20-koop-lobby");
    await druck(page, v, ".lb-ready"); await page.waitForSelector(".game.coop", { timeout: 20000 }); await page.waitForTimeout(2800);
    await page.evaluate(() => document.querySelector(".rules-card .btn.primary, .rules-card .m-los")?.click()); await page.waitForTimeout(700);
    await shot(page, "21-koop-partie");
    await g.page.evaluate(() => document.querySelector(".rules-card .btn.primary, .rules-card .m-los")?.click()); await g.page.waitForTimeout(500); await shot(g.page, "21c-koop-gast"); // der Gast sieht andere Knöpfe als der Host
    if (OUT_NEU && !(await gesperrt(page))) { await druck(page, v, "button.pl-item"); await page.waitForSelector(".send-pop", { timeout: 4000 }).then(() => page.waitForTimeout(400)).then(() => shot(page, "21b-koop-schicken"), () => fehlt.push(`${vp}/koop: kein Bananen-Fenster`)); }
    await ctx.close(); await g.ctx.close();
  });
  console.log(`  ✓ ${vp}`);
}

const t0 = Date.now();
const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4191) });
if (want("koop") || want("freunde")) await startKoop();
const browser = await launch();
try {
  const queue = [...VPS];
  await Promise.all(Array.from({ length: Number(opt.parallel ?? 3) }, async () => { for (let vp; (vp = queue.shift());) await viewport(browser, base, vp); }));
} finally { await browser.close(); stopAll(); }
if (opt.messen) {
  // Ein Teillauf (--nur, --vp) ergänzt die vorhandene Messung, ein voller Lauf ersetzt sie
  const datei = join(OUT, "messung.json"), alt = (opt.nur || opt.vp) && existsSync(datei) ? JSON.parse(readFileSync(datei, "utf8")) : {};
  writeFileSync(datei, JSON.stringify({ ...alt, ...messung }, null, 1));
  const summe = {};
  for (const m of Object.values(messung)) for (const [k, l] of Object.entries(m)) { (summe[k] ??= new Set()); for (const x of l) summe[k].add(x); }
  for (const [k, l] of Object.entries(summe)) console.log(`  ${k}: ${l.size} verschiedene Stellen`);
}
console.log(`${anzahl} ${opt["ohne-bilder"] ? "Bildschirme gemessen, messung.json" : "Bilder"} in docs/ui-screens/${ORDNER} (${Math.round((Date.now() - t0) / 1000)} s)`);
if (log.errors.length) console.log("Konsolenfehler:\n  " + log.errors.slice(0, 20).join("\n  "));
if (fehlt.length) console.log("Fehlt:\n  " + fehlt.join("\n  "));
process.exit(log.errors.length || fehlt.length ? 1 : 0);

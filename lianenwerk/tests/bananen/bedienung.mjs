#!/usr/bin/env node
// Bedienung der Bananenplantage im echten Browser mit Touch (Teil 3, Kapitel 4.3 und 8 Punkt 8).
// Handy im Querformat: Plantage bauen, Bananen am Rand der 48 × 48-Fläche antippen, wischen, Vorrang vor der
// Turmauswahl, kein Sammeln im Platzieren-Modus, Bankkonto abheben, Kachel „x / 3“ mit Sperrgrund, Sammel-Hilfe.
//
//   node tests/bananen/bedienung.mjs [--build] [--url URL] [--port 4189]
import { affenBis } from "../ui/gemeinsam.mjs";
import { GESEHEN, args, cellToClient, kerne, kerneRuhig, launch, plantageWerte, reiter, startGame, stopAll, watch } from "../../tools/ui/lib.mjs";
import { readFileSync } from "node:fs";

const opt = args();
const log = { errors: [], warnings: [] };
const failed = [];
let gut = 0;
const check = (ok, msg) => { console.log(`  ${ok ? "✓" : "✗"} ${msg}`); if (ok) gut++; else failed.push(msg); return ok; };

const W = plantageWerte("leicht");
const HINWEISE = Object.keys(JSON.parse(readFileSync(new URL("../../data/texts.de.json", import.meta.url), "utf8")).hinweise);
const PROFIL = { schemaVersion: 1, tuerme: affenBis(50), name: "Tipp", level: 50, xp: 0, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true, gesehen: GESEHEN, hinweise: HINWEISE, neu: [], siegel: {}, stats: {}, werkbuch: { rostlinge: [], waechter: [], bosse: [] } };
export const PLATZ = [[18.3, 6.4], [14.2, 8.8], [23.2, 7.4], [12.4, 13], [7.4, 13], [23.2, 11.6], [5.4, 8.8], [13, 5], [28.4, 9], [28.4, 6.5]];

const ernte = (page) => page.evaluate(() => window.__lwErnte());
const stand = async (page) => { await page.waitForTimeout(700); return kerne(page); };

/** Echte Touch-Ereignisse über das Entwicklerprotokoll (Playwright kann von sich aus nur tippen, nicht wischen). */
async function finger(page) {
  const cdp = await page.context().newCDPSession(page);
  const ev = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  return {
    async tipp(x, y) { await ev("touchStart", x, y); await page.waitForTimeout(40); await ev("touchEnd"); },
    async wisch(pts) { await ev("touchStart", ...pts[0]); for (const p of pts.slice(1)) { await ev("touchMove", ...p); await page.waitForTimeout(16); } await ev("touchEnd"); },
  };
}

async function warte(page, fn, ms, was) {
  const t0 = Date.now();
  for (;;) {
    const e = await ernte(page), r = e && fn(e);
    if (r) return r;
    if (Date.now() - t0 > ms) { check(false, `Zeit abgelaufen: ${was}`); return null; }
    await page.waitForTimeout(60);
  }
}

async function start(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  await ctx.addInitScript((p) => { try { if (!localStorage.getItem("lianenwerk.profil")) localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, PROFIL);
  const page = await ctx.newPage();
  watch(page, "bedienung", log);
  await page.goto(`${base}?debug=1&unlockall=1&karte=M01&modus=leicht`);
  await page.waitForSelector(".rules-card .btn.primary, .rules-card button.primary", { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.tap(".rules-card button.primary");
  await page.waitForTimeout(300);
  await page.tap(".dbg-toggle");
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /\+1000/ }).tap();
  await page.tap(".dbg-toggle");
  await kerneRuhig(page); // erst wenn die Zahl steht, taugt sie als Vergleichswert
  return page;
}

async function plantageTab(page) {
  await reiter(page, "Unterstützung");
  await page.waitForSelector('.bb-item[data-turm="T28"]');
}

/** Plantage per Tippen-Modus setzen; probiert die Plätze der Reihe nach. */
async function baue(page, f, frei) {
  for (let i = 0; i < frei.length; i++) {
    const k0 = await kerne(page);
    await page.tap('.bb-item[data-turm="T28"]');
    await page.waitForTimeout(80);
    const [x, y] = await cellToClient(page, frei[i][0], frei[i][1]);
    const px = (await ernte(page)).pxZelle;
    await f.tipp(x, y + px * 1.2); // der Geist-Turm steht auf Touch 1,2 Zellen über dem Finger
    await page.waitForTimeout(500);
    if ((await kerne(page)) < k0) return frei.splice(i, 1)[0];
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    await page.waitForTimeout(80);
  }
  return null;
}

const base = await startGame({ url: opt.url, build: !!opt.build, port: Number(opt.port ?? 4189) });
const browser = await launch();
const t0 = Date.now();
try {
  const page = await start(browser, base), f = await finger(page), frei = PLATZ.slice();
  await plantageTab(page);
  const zaehler = () => page.textContent('.bb-item[data-turm="T28"] .bb-max').then((s) => s.trim());
  console.log("• Kachel und Höchstzahl");
  check((await zaehler()) === "0 / 3", "Kachel zeigt „0 / 3“");
  const orte = [];
  const eins = await baue(page, f, frei);
  if (!check(eins !== null, "Plantage per Touch gesetzt")) throw new Error("ohne Plantage kein Test");
  orte.push(eins);
  // Seit Teil 4 öffnet sich auf Touch nach dem Bauen das Turm-Panel (Einstellung „Nach Platzieren Panel öffnen“)
  check(await page.waitForSelector(".tpanel .tp-farm", { timeout: 2000 }).then(() => true, () => false), "Panel öffnet sich nach dem Bauen");
  await page.locator(".tp-close").last().tap();
  await page.waitForTimeout(250);
  check((await zaehler()) === "1 / 3", "Kachel zeigt „1 / 3“");

  console.log("• Antippen");
  await page.tap(".go-btn");
  const [tx, ty] = await cellToClient(page, eins[0], eins[1]);
  const px = (await ernte(page)).pxZelle;
  // 1. Rand der 48er-Fläche: 22 px vom Mittelpunkt weg, von der Plantage nach außen
  const b1 = await warte(page, (e) => e.bananen.find((b) => b.reife === 0), 9000, "erste Banane");
  if (b1) {
    const k0 = await kerne(page), dx = b1.x >= tx ? 22 : -22, dy = b1.y >= ty ? 22 : -22;
    await f.tipp(b1.x + dx, b1.y + dy);
    const sofort = !(await ernte(page)).bananen.some((b) => b.id === b1.id);
    check(sofort, "Banane verschwindet sofort");
    check((await stand(page)) === k0 + W.banane, `Tipp 22 px neben der Mitte zählt (+${W.banane}, Leicht), Zelle ${px.toFixed(1)} px`);
    check(!(await page.isVisible(".tpanel")), "kein Turm-Panel aufgegangen");
  }
  // 2. Vorrang vor der Turmauswahl: Tipp in Richtung Turm, innerhalb von Turm- und Bananenfläche
  const b2 = await warte(page, (e) => e.bananen.find((b) => b.reife === 0), 9000, "zweite Banane");
  if (b2) {
    const d = Math.hypot(tx - b2.x, ty - b2.y), n = Math.min(22, Math.max(0, d - 1));
    const x = b2.x + ((tx - b2.x) / d) * n, y = b2.y + ((ty - b2.y) / d) * n;
    const k0 = await kerne(page);
    await f.tipp(x, y);
    check((await stand(page)) >= k0 + W.banane && !(await page.isVisible(".tpanel")), `Banane hat Vorrang vor dem Turm (Tipp ${(Math.hypot(x - tx, y - ty) / px).toFixed(2)} Zellen neben der Plantage)`);
  }
  // 3. Im Platzieren-Modus wird nichts eingesammelt
  const b3 = await warte(page, (e) => e.bananen.find((b) => b.reife === 0), 9000, "dritte Banane");
  if (b3) {
    await page.tap('.bb-item[data-turm="T28"]');
    await page.waitForTimeout(60);
    await f.wisch([[b3.x - 40, b3.y], [b3.x, b3.y], [4, 200]]);
    await page.waitForTimeout(200);
    check((await ernte(page)).bananen.some((b) => b.id === b3.id), "im Platzieren-Modus bleibt die Banane liegen");
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    await page.waitForTimeout(200);
  }

  console.log("• Wischen");
  const zwei = await warte(page, (e) => (e.bananen.filter((b) => b.reife < 2).length >= 3 ? e.bananen.filter((b) => b.reife < 2) : null), 16000, "drei Bananen zugleich");
  if (zwei) {
    const k0 = await kerne(page);
    // Der Wisch beginnt auf der schwebenden Rundenvorschau: Auch dort muss er zählen
    const chip = await page.locator(".chips").boundingBox();
    const pts = [[chip.x + chip.width / 2, chip.y + chip.height / 2], ...zwei.map((b) => [b.x + 6, b.y - 6])];
    await f.wisch(pts);
    await page.waitForTimeout(300);
    const rest = (await ernte(page)).bananen.filter((b) => zwei.some((z) => z.id === b.id));
    check(rest.length === 0, `ein Wisch holt ${zwei.length} Bananen`);
    check((await stand(page)) >= k0 + W.banane * zwei.length, `+${W.banane * zwei.length} gutgeschrieben`);
    check(!(await page.isVisible(".chip-list")), "Wisch über die Rundenvorschau klappt sie nicht auf");
    await page.locator(".chips").tap();
    check(await page.waitForSelector(".chip-list", { state: "visible", timeout: 2000 }).then(() => true, () => false), "Tipp auf die Rundenvorschau klappt sie auf");
    await page.locator(".chips").tap();
    await page.waitForTimeout(300);
  }

  console.log("• Turm-Panel und Bank");
  await f.tipp(tx, ty);
  const auf = await page.waitForSelector(".tpanel .tp-farm", { timeout: 4000 }).then(() => true, () => false);
  check(auf, "Tipp auf die Plantage öffnet das Panel mit Ernte-Zeile");
  if (auf) {
    check(!(await page.isVisible(".tpanel .tp-targets")), "kein Zielmodus");
    check(/^Nächste Banane in \d+ s$/.test(await page.textContent(".tf-next")), `Zeile „${await page.textContent(".tf-next")}“`);
    check(/^ca\. [\d.]+ pro Runde$/.test((await page.textContent(".tf-ertrag b")).trim()), `Ertrag „${(await page.textContent(".tf-ertrag b")).trim()}“`);
    const h = await page.$eval('.tp-path[data-p="A"] .tp-up', (e) => e.offsetHeight); // Layout-Höhe: Beim Öffnen ist das Panel kurz verkleinert
    check(h >= 48, `Upgrade-Knopf ${h} px hoch`);
    for (let i = 0; i < 3; i++) { await page.locator('.tp-path[data-p="B"] .tp-up').tap(); await page.waitForTimeout(300); } // dritte Stufe: Affenbank
    await page.locator(".tp-close").last().tap();
  }
  await page.tap(".go-btn.fight"); await page.tap(".go-btn.fight");
  // Rundenende: Die Tempo-Taste wird wieder zu „Los“
  const bau = await page.waitForSelector(".go-btn:not(.fight)", { timeout: 200000 }).then(() => true, () => false);
  check(bau, "Runde mit Affenbank zu Ende gespielt");
  if (bau) {
    await page.waitForTimeout(600);
    // Liegt noch eine alte Banane dort, holt der erste Tipp die Banane (Vorrang, siehe oben)
    for (let i = 0; i < 4 && !(await page.isVisible(".tpanel .tf-sack")); i++) { await f.tipp(tx, ty); await page.waitForTimeout(700); }
    await page.waitForSelector(".tpanel .tf-sack", { timeout: 4000 });
    const konto = Number((await page.textContent(".tpanel .tf-stand")).split(" ")[0].replace(/\D/g, ""));
    check(konto >= W.grund, `Konto mit ${konto} Bananen (Festbetrag je Runde ${W.grund})`);
    const k0 = await stand(page);
    const taste = page.locator(".tpanel .tf-sack");
    const th = await taste.evaluate((e) => e.offsetHeight);
    check(th >= 48, `Taste „Bananen abheben“ ${th} px hoch`);
    await taste.tap();
    check((await stand(page)) === k0 + konto, `Abheben schreibt ${konto} Bananen gut`);
    check(/^0 /.test(await page.textContent(".tpanel .tf-stand")), "Konto danach leer");
    await page.locator(".tp-close").last().tap();
  }

  console.log("• Höchstzahl");
  for (let i = 0; i < 2; i++) { const o = await baue(page, f, frei); if (o) orte.push(o); }
  check((await zaehler()) === "3 / 3", `Kachel zeigt „${await zaehler()}“`);
  const voll = page.locator('.bb-item[data-turm="T28"]');
  check((await voll.getAttribute("aria-disabled")) === "true", "Kachel gesperrt");
  const kVoll = await kerne(page);
  const vb = await voll.boundingBox(); // tap() wartet auf „aktiv“; ein Finger tut das nicht
  await f.tipp(vb.x + vb.width / 2, vb.y + vb.height / 2);
  await page.waitForTimeout(250);
  const grund = await page.locator(".toast").last().textContent().catch(() => "");
  check(/Du hast schon 3 Plantagen\./.test(grund), `Sperrgrund „${grund}“`);
  check((await kerne(page)) === kVoll, "keine vierte Plantage");

  console.log("• Einstellung Sammel-Hilfe");
  const an = await page.evaluate(() => JSON.parse(localStorage.getItem("lianenwerk.einstellungen") || "{}").steuerung?.sammelHilfe ?? "standard");
  check(an === true || an === "standard", `auf Touch von selbst an (${an})`);
  await page.context().close();
} catch (e) { failed.push(e.message); console.error("  ✗ " + (e.stack || e.message)); }
finally { await browser.close(); stopAll(); }
check(log.errors.length === 0, "keine Konsolenfehler" + (log.errors.length ? ":\n    " + log.errors.join("\n    ") : ""));
console.log(`${failed.length ? "✗" : "✓"} Bedienung: ${gut} grün, ${failed.length} rot (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(failed.length ? 1 : 0);

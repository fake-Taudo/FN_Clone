// Funktionsdurchlauf (Teil 4, Kapitel 12 und Anhang A): spielt eine Partie von Hand nach, mit echten Klicks und Tipps.
// Das Entwicklermenü gibt nur Bananen und überspringt Runden; jede geprüfte Aktion läuft über die Oberfläche.
// Koop, Tutorial, Offline-Fälle und Export/Import prüft `npm run test:ui`; Ziehen und Drehen stehen in zugang.mjs.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cellToClient, kerneRuhig as kerne, ROOT } from "../../tools/ui/lib.mjs";
import { dbg, druck, kaufe, M01_SPOTS, neueSeite, partie, schliesse, setze, testprofil, waehle, weiterspielen } from "./gemeinsam.mjs";

const TON_AUS = { ton: { gesamt: 0, musik: 0, effekte: 0, oberflaeche: 0, hintergrundStumm: true } };
const M01 = JSON.parse(readFileSync(join(ROOT, "data", "maps", "M01.json"), "utf8"));
const LIFT = 60 / 50; // Touch: Der Turm sitzt über dem Finger

export async function ablauf(browser, base, vp, log, pruefe) {
  const { ctx, page, v } = await neueSeite(browser, vp, "ablauf", log, testprofil(), 2, TON_AUS);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`);
  const warte = (ms) => page.waitForTimeout(ms);
  const text = (sel) => page.locator(sel).first().textContent().then((t) => t.trim()).catch(() => "");
  const tippe = (x, y) => (v.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const zelle = async (cx, cy) => tippe(...(await cellToClient(page, cx, cy)));
  const runde = () => page.locator(".rundenband").first().textContent().then((t) => Number(/Runde\s*(\d+)/.exec(t)?.[1]));
  const panel = () => page.locator(".tpanel:not([hidden]) .tp-path").count().then((n) => n > 0);
  const panelZu = async () => { if (await panel()) { await druck(page, v, ".tp-close:not(.tp-info-btn)"); await warte(350); } };
  const bis = async (fn, ms = 6000) => { for (let t = 0; t < ms; t += 200) { if (await fn()) return true; await warte(200); } return false; };
  const fensterTaste = async (name) => { const b = page.locator(`.modal button:has-text("${name}")`).first(); await b.scrollIntoViewIfNeeded(); await (v.touch ? b.tap() : b.click()); await warte(450); };

  // Setzen: Tippen auf Kachel und Feld, Ziehen von der Kachel aufs Feld, ungültiger Platz
  await partie(page, base);
  let k = await kerne(page), gesetzt = null;
  for (const [cx, cy] of M01_SPOTS) {
    await druck(page, v, ".bb-item:not(.held)"); await warte(150);
    await zelle(cx, cy + (v.touch ? LIFT : 0)); await warte(450);
    if ((await kerne(page)) < k) { gesetzt = [cx, cy]; break; }
    if (await page.locator(".game.setzt").count()) { await page.keyboard.press("Escape"); await warte(200); }
  }
  ok(!!gesetzt, `Turm durch Tippen gesetzt (${k} → ${await kerne(page)} Bananen)`);
  await panelZu();
  k = await kerne(page);
  await page.keyboard.press("q"); await zelle(13, 7 + (v.touch ? LIFT : 0)); await warte(400);
  ok((await kerne(page)) === k, "auf dem Weg lässt sich nichts bauen");
  if (await page.locator(".game.setzt").count()) { await page.keyboard.press("Escape"); await warte(250); }
  if (!v.touch) {
    let zog = false;
    for (const [cx, cy] of M01_SPOTS.slice(1)) {
      const r = await page.locator(".bb-item:not(.held)").nth(1).boundingBox(), [x, y] = await cellToClient(page, cx, cy);
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
      await page.mouse.move((r.x + x) / 2, (r.y + y) / 2, { steps: 6 }); await page.mouse.move(x, y, { steps: 6 }); await page.mouse.up(); await warte(450);
      if ((zog = (await kerne(page)) < k)) break;
      await page.keyboard.press("Escape"); await warte(150);
      if (await page.locator(".pause-card").count()) { await page.keyboard.press("Escape"); await warte(250); }
    }
    ok(zog, "Turm durch Ziehen gesetzt");
    await panelZu();
  }

  // Hindernis wegräumen
  await dbg(page, "+1000", 30);
  await zelle(...M01.hindernisse[1].position); await warte(400);
  const da = await page.locator(".obst-btn").isVisible().catch(() => false);
  k = await kerne(page);
  if (da) await druck(page, v, ".obst-btn");
  ok(da && await bis(async () => (await kerne(page)) < k), "Hindernis gegen Bananen wegräumen");

  // Upgrades, 5/2/0-Regel, Zielmodus
  await waehle(page, gesetzt);
  k = await kerne(page);
  await kaufe(page, "B");
  ok((await kerne(page)) < k, `Upgrade gekauft (${k} → ${await kerne(page)} Bananen)`);
  await kaufe(page, "BAA"); // Pfad B trägt beim Wurfpfeilaffen die Fähigkeit
  ok(/Nur zwei Pfade/.test(await text('.tp-path[data-p="C"]')), "Regel: dritter Pfad gesperrt („Nur zwei Pfade aufrüstbar“)");
  await kaufe(page, "B");
  ok(/Nur ein Pfad/.test(await text('.tp-path[data-p="A"]')), "Regel: zweiter Pfad endet bei Stufe 2 („Nur ein Pfad über Stufe 2“)");
  k = await kerne(page);
  await page.locator('.tp-path[data-p="C"] .tp-up').evaluate((e) => e.click()); await warte(250);
  ok((await kerne(page)) === k, "gesperrtes Upgrade kostet nichts");
  const ziel = () => page.locator(".tp-tgt.on, .tp-targets.eng b").first().textContent();
  const z0 = await ziel();
  await page.locator(await page.locator(".tp-targets.eng").count() ? ".tp-targets.eng button >> nth=1" : ".tp-tgt:not(.on)").first().click(); await warte(350);
  ok((await ziel()) !== z0, `Zielmodus gewechselt (${z0} → ${await ziel()})`);
  await kaufe(page, "B"); await warte(500);
  const abil = await page.locator(".abil").count();
  ok(abil > 0, "Stufe 4 schaltet die Fähigkeit frei");
  await panelZu();

  // Runde: Los, Vorlauf, Fähigkeit, Auto, Pause
  await druck(page, v, ".go-btn"); await warte(900);
  ok((await page.locator(".go-btn.fight").count()) > 0, "„Los!“ startet die Runde, die Taste wird zum Vorlauf");
  const tempi = [];
  for (let i = 0; i < 4; i++) { tempi.push(await text(".go-btn.fight")); await druck(page, v, ".go-btn.fight"); await warte(220); }
  ok(new Set(tempi.slice(0, 3)).size === 3 && tempi[3] === tempi[0], `Vorlauf wechselt im Kreis (${tempi.map((t) => /[123]/.exec(t)?.[0]).join(" → ")})`);
  await bis(async () => (await page.locator(".abil.ready").count()) > 0);
  await druck(page, v, ".abil"); await warte(200);
  if (await page.locator(".game.zielt, .aim-hint:not([hidden])").count()) await zelle(14, 8);
  ok(await bis(async () => (await page.locator(".abil:not(.ready)").count()) > 0, 3000), "Fähigkeit ausgelöst, sie lädt wieder auf");
  const auto = () => page.getAttribute(".auto-btn", "aria-checked");
  const a0 = await auto(); await druck(page, v, ".auto-btn"); await warte(350);
  ok((await auto()) !== a0, "Auto-Start umgeschaltet"); await druck(page, v, ".auto-btn"); await warte(250);
  const balken = () => page.locator(".rb-balken i").first().evaluate((e) => e.style.transform || getComputedStyle(e).transform);
  const l0 = await balken(); await warte(900); const l1 = await balken();
  await druck(page, v, ".menue-btn"); await page.waitForSelector(".pause-card"); await warte(400);
  const s0 = await balken(); await warte(900);
  ok(l0 !== l1 && (await balken()) === s0, "Pause hält die Runde an (der Fortschritt lief vorher und steht jetzt)");
  await fensterTaste("Weiter");
  ok(!(await page.locator(".pause-card").count()), "„Weiter“ schließt die Pause");
  await page.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  await warte(300);
  await page.evaluate(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event("visibilitychange")); }); await warte(400);
  ok((await page.locator(".pause-card, .auto-pause, .overlays .modal").count()) > 0, "App-Wechsel pausiert die Partie");
  if (await page.locator(".overlays .modal").count()) { await page.keyboard.press("Escape"); await warte(400); }

  // Verkaufen mit Rückfrage
  await waehle(page, gesetzt); k = await kerne(page);
  const verk = page.locator(".tp-sell"); await verk.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await verk.click(); await warte(200);
  const frage = /Sicher/.test(await text(".tp-sell"));
  await page.locator(".tp-sell").click(); await warte(600);
  ok(frage && (await kerne(page)) > k && !(await panel()), `Verkaufen fragt „Sicher?“ und zahlt aus (${k} → ${await kerne(page)} Bananen)`);

  // Speichern, Hauptmenü, Fortsetzen, Karte wechseln
  await dbg(page, "Runde überspringen", 2); await warte(900);
  const r0 = await runde(), geld = await kerne(page);
  await druck(page, v, ".menue-btn"); await page.waitForSelector(".pause-card"); await warte(300);
  await fensterTaste("Hauptseite"); await fensterTaste("Zum Hauptmenü");
  await page.waitForSelector(".main-menu", { timeout: 8000 }); await warte(700);
  await weiterspielen(page, v); await page.waitForSelector(".rundenband", { timeout: 15000 }); await warte(1800); await schliesse(page);
  ok((await runde()) === r0 && Math.abs((await kerne(page)) - geld) < 1, `Fortsetzen lädt den Stand (Runde ${r0}, ${geld} Bananen)`);
  await druck(page, v, ".menue-btn"); await page.waitForSelector(".pause-card"); await warte(300);
  await fensterTaste("Kartenwahl"); await fensterTaste("Zur Kartenwahl");
  ok(await bis(async () => (await page.locator(".map-select").count()) > 0), "„Kartenwahl“ aus der Pause");
  await warte(700); await druck(page, v, ".ms-card >> nth=1"); await page.waitForSelector(".mode-screen"); await warte(400);
  await druck(page, v, ".md-stufe >> nth=0"); await druck(page, v, ".mode-leicht"); await page.waitForSelector(".rundenband", { timeout: 15000 }); await warte(1900); await schliesse(page);
  ok((await runde()) === 1, "andere Karte gestartet");

  // Aufgeben, Niederlage, Sieg
  await druck(page, v, ".menue-btn"); await page.waitForSelector(".pause-card"); await warte(300);
  await fensterTaste("Aufgeben"); await fensterTaste("Ja, aufgeben");
  await page.waitForSelector(".results", { timeout: 15000 }); await warte(800);
  ok(/Aufgegeben/.test(await text(".results")), "Aufgeben führt zum Endbildschirm „Aufgegeben“");
  await partie(page, base, { modus: "schwer" });
  await dbg(page, "Runde überspringen", 39); await druck(page, v, ".go-btn"); await warte(700);
  await druck(page, v, ".go-btn.fight"); await warte(200); await druck(page, v, ".go-btn.fight");
  const verloren = await page.waitForSelector(".results", { timeout: 90000 }).then(() => true, () => false); await warte(800);
  ok(verloren && /Herzbaum ist gefallen/.test(await text(".results")) && /So klappt es besser/.test(await text(".results")), "Niederlage nach echter Runde: „Der Herzbaum ist gefallen“ mit Tipp");
  await partie(page, base); await setze(page, "q");
  await dbg(page, "Runde überspringen", 39); await druck(page, v, ".go-btn"); await warte(1000); await dbg(page, "Runde überspringen", 1);
  const sieg = await page.waitForSelector(".results", { timeout: 20000 }).then(() => true, () => false); await warte(900);
  ok(sieg && /Sieg!/.test(await text(".es-teil1")) && /Star der Partie/.test(await text(".es-teil1")), "Sieg, Teil 1: Karte mit Zahlen und Star der Partie");
  await druck(page, v, ".es-weiter"); await page.waitForSelector(".es-fenster", { timeout: 4000 }).catch(() => null); await warte(500);
  ok(/Glückwunsch/.test(await text(".es-fenster")) && (await page.locator('.rs-actions button:has-text("Freies Spiel")').count()) === 1, "Sieg, Teil 2: Glückwunsch, Belohnungen und Tasten");
  await ctx.close();
}

// Barrierefreiheit und Eingabe (Teil 4, Kapitel 9 und 10) im echten Browser: Namen der Tasten, Fenster-Rollen, Fokusfalle,
// Pfeiltasten, „Bewegungen reduzieren“, hoher Kontrast, UI-Größe „Sehr groß“, Drehen mitten in der Partie, Ziehen aus der Leiste.
// Läuft als Teil von check-ui.mjs. Jede Prüfung meldet über `pruefe(ok, text)`.
import { cellToClient, kerneRuhig as kerne } from "../../tools/ui/lib.mjs";
import { dbg, druck, kaufe, M01_SPOTS, neueSeite, partie, setze, testprofil, waehle } from "./gemeinsam.mjs";
import { messen } from "./regeln.mjs";

/** Unter dem Finger liegt der Turm so viele Zellen höher (wie in der Sitzung). */
const TOUCH_LIFT = 60 / 50;
const TON_AUS = { ton: { gesamt: 0, musik: 0, effekte: 0, oberflaeche: 0, hintergrundStumm: true } };

/** Namen, Rollen und laufende Bewegungen des sichtbaren Bildschirms. */
function lage(page) {
  return page.evaluate(() => {
    const kurz = (el) => `${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).split(" ").slice(0, 2).join(".")}`;
    const da = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
    const name = (el) => {
      const by = el.getAttribute("aria-labelledby");
      return (el.getAttribute("aria-label") || (by && document.getElementById(by)?.textContent) || el.textContent || el.title || el.closest("label")?.textContent
        || (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent) || el.placeholder || "").trim();
    };
    const ohneName = [...document.querySelectorAll("button, a[href], input, select, [role=button], [role=tab], [role=switch]")].filter((e) => !e.closest(".dbg") && da(e) && !name(e)).map(kurz);
    const ohneRolle = [...document.querySelectorAll(".modal, .lu-buehne")].filter((e) => da(e) && !(e.matches("[role=dialog][aria-modal=true]") || e.querySelector("[role=dialog][aria-modal=true]"))).map((e) => kurz(e) + ">" + (e.firstElementChild ? kurz(e.firstElementChild) : ""));
    // Bewegung heißt: Lage, Größe oder Drehung ändert sich. Reines Einblenden und Farbwechsel sind erlaubt.
    const bewegt = document.getAnimations().filter((a) => {
      const el = a.effect?.target, cs = el && getComputedStyle(el, a.effect.pseudoElement || null);
      if (!el || el.closest(".dbg") || !da(el) || a.playState === "finished") return false;
      const f = a.effect.getKeyframes(), k = ["transform", "translate", "rotate", "scale", "left", "top", "width", "height"];
      void cs;
      return k.some((p) => new Set(f.map((x) => x[p]).filter((x) => x !== undefined)).size > 1);
    }).map((a) => `${kurz(a.effect.target)}${a.effect.pseudoElement || ""} (${a.animationName || a.transitionProperty || "animate"})`);
    return { ohneName: [...new Set(ohneName)], ohneRolle: [...new Set(ohneRolle)], bewegt: [...new Set(bewegt)] };
  });
}

/** Geht alle Bildschirme ab und ruft auf jedem `an(name)`. */
async function rundgang(page, v, base, an) {
  const zurueck = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(350); };
  await page.goto(`${base}?debug=1`); await page.waitForSelector(".main-menu"); await page.waitForTimeout(500); await an("Hauptmenü");
  await page.locator('.main-menu button[aria-label^="Einstellungen"], .main-menu button:has-text("Einstellungen")').first().click();
  await page.waitForSelector(".settings-card");
  const n = await page.locator(".settings-card .st-tab").count();
  for (let i = 0; i < n; i++) { await page.locator(".settings-card .st-tab").nth(i).click(); await page.waitForTimeout(60); await an(`Einstellungen ${i + 1}`); }
  await page.locator(".st-del").click(); await page.waitForSelector(".loesch-fenster"); await an("Alles löschen"); await zurueck(); await zurueck();
  await page.click(".mm-affen"); await page.waitForSelector(".af-karte"); await page.waitForTimeout(300); await an("Affen"); await page.click('.af-karte[data-turm="T01"]'); await page.waitForSelector(".bm-baum"); await an("Upgrade-Seite"); await zurueck(); await zurueck();
  await page.click(".mm-kraefte"); await page.waitForSelector(".kl-kachel"); await an("Kräfte-Laden"); await zurueck();
  await page.click(".mm-wissen"); await page.waitForSelector(".ws-podest"); await an("Affenwissen"); await page.click(".ws-podest >> nth=0"); await page.waitForSelector(".ws-knoten"); await an("Primärwissen");
  await page.click(".ws-knoten >> nth=0"); await page.waitForTimeout(80); await an("Primärwissen Tafel"); await zurueck(); await zurueck(); if (await page.locator(".wissen-screen").count()) await zurueck();
  await page.click(".hm-bild"); await page.waitForSelector(".profil-screen"); await an("Profil"); await page.click(".pr-taste >> nth=0"); await page.waitForTimeout(80); await an("Öffentliche Werte"); await page.click(".pr-bild"); await page.waitForSelector(".bw-ding"); await an("Bilderauswahl"); await zurueck(); await zurueck();
  await page.click(".hm-brief"); await page.waitForSelector(".po-zeile"); await an("Posteingang"); await zurueck(); await page.click(".mm-truhe", { force: true }); await page.waitForSelector(".tb-fenster"); await an("Tägliche Belohnung"); await zurueck();
  await page.click(".mm-coop"); await page.waitForSelector(".coop-screen"); await an("Koop-Einstieg"); await page.click(".kw-koop .ecktaste"); await page.waitForSelector(".freunde-screen"); await page.waitForTimeout(200); await an("Freunde"); await page.click(".fr-neu"); await page.waitForSelector(".co-fenster"); await an("Freund hinzufügen"); await zurueck(); await zurueck(); await page.waitForSelector(".coop-screen"); await zurueck();
  await page.click(".mm-play"); await page.waitForSelector(".map-select"); await an("Kartenwahl");
  await druck(page, v, ".ms-card >> nth=0"); await page.waitForSelector(".mode-screen"); await an("Schwierigkeit");
  await druck(page, v, ".md-stufe >> nth=2"); await page.waitForTimeout(300); await an("Spielarten Schwer"); await druck(page, v, ".ecktaste");
  await druck(page, v, ".md-stufe >> nth=0"); await druck(page, v, ".mode-leicht"); await page.waitForSelector(".rules-card", { timeout: 20000 }); await page.waitForTimeout(900); await an("Karten-Intro");
  await partie(page, base); await an("Partie");
  await setze(page, "q");
  const z = await setze(page, "w");
  await dbg(page, "+1000", 40);
  await waehle(page, z); await page.waitForTimeout(100); await an("Turm-Panel");
  await kaufe(page, "AAAAA"); await an("Turm-Panel Stufe 5");
  await page.keyboard.press("Escape"); await page.waitForTimeout(250);
  await druck(page, v, ".go-btn"); await page.waitForTimeout(120); await an("Rundenstart"); await page.waitForTimeout(1500); await an("Runde läuft");
  await page.keyboard.press("p"); await page.waitForSelector(".pause-card"); await an("Pause");
  await page.locator('.pause-card button:has-text("Aufgeben")').click(); await page.waitForTimeout(120); await an("Aufgeben?");
  await page.locator('button:has-text("Ja, aufgeben")').first().click(); await page.waitForSelector(".results", { timeout: 20000 }); await page.waitForTimeout(500); await an("Endbildschirm");
}

/** Bewegungen reduzieren, hoher Kontrast und „Sehr groß“ zusammen: nichts bewegt sich, nichts läuft über, alles ist benannt. */
export async function hilfen(browser, base, vp, log, pruefe, bilder = null) {
  const einst = { ...TON_AUS, grafik: { bewegungReduzieren: true, wackeln: false }, zugang: { kontrast: true, farbenblind: true, schrift: "sehrgross" } };
  const { ctx, page, v } = await neueSeite(browser, vp, "hilfen", log, testprofil(), 1, einst);
  const alle = { ohneName: new Map(), ohneRolle: new Map(), bewegt: new Map(), ueberlauf: new Map(), kontrast: new Map(), schrift: new Map(), tippflaeche: new Map() };
  let zahl = 0;
  await rundgang(page, v, base, async (name) => {
    zahl++;
    const l = await lage(page), m = await messen(page);
    for (const [k, liste] of Object.entries({ ...l, ...m })) for (const x of liste) if (alle[k] && !alle[k].has(x)) alle[k].set(x, name);
    if (bilder) await page.screenshot({ path: `${bilder}/h-${vp}-${String(zahl).padStart(2, "0")}.png` });
  });
  const liste = (k) => [...alle[k]].slice(0, 6).map(([x, wo]) => `${wo}: ${x}`).join(" · ");
  const T = { ohneName: "jede Taste hat einen Namen", ohneRolle: "jedes Fenster hat role=dialog und aria-modal", bewegt: "„Bewegungen reduzieren“: nur Einblenden", ueberlauf: "„Sehr groß“ und hoher Kontrast: nichts läuft über", kontrast: "hoher Kontrast: Text ≥ 4,5:1", schrift: "Schrift ≥ 14 px", tippflaeche: "Tippflächen ≥ 48 px" };
  for (const [k, text] of Object.entries(T)) pruefe(alle[k].size === 0, `${vp}: ${text} (${zahl} Bildschirme)` + (alle[k].size ? ` – ${alle[k].size} Stellen: ${liste(k)}` : ""));
  await ctx.close();
}

/** Tastatur: Pfeile erreichen jede Taste des Menüs, Tab bleibt im Fenster, Esc gibt den Fokus zurück. */
export async function tastatur(browser, base, log, pruefe) {
  const { ctx, page } = await neueSeite(browser, "desktop-1440", "tastatur", log, testprofil(), 1, TON_AUS);
  await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(900);
  const wer = () => page.evaluate(() => { const e = document.activeElement; return e ? (e.getAttribute("aria-label") || e.textContent || e.className).trim().slice(0, 30) : ""; });
  /** Von einer Taste aus mit Pfeilen alles besuchen (Breitensuche über echte Tastendrücke). */
  const erreichbar = async (raum) => page.evaluate(async (sel) => {
    // Nummern statt Elemente: Manche Listen bauen sich beim Wechsel neu auf
    const alle = () => [...document.querySelector(sel).querySelectorAll("button:not([disabled]), input, select")].filter((e) => e.offsetParent && e.tabIndex >= 0);
    const da = new Set(), los = [Math.max(0, alle().indexOf(document.activeElement))];
    while (los.length) {
      const i = los.pop();
      if (da.has(i)) continue;
      da.add(i);
      for (const key of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]) {
        const e = alle()[i];
        if (!e) break;
        e.focus({ preventScroll: true });
        e.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        const z = alle().indexOf(document.activeElement);
        if (z >= 0 && !da.has(z)) los.push(z);
      }
    }
    return { zahl: alle().length, fehlt: alle().filter((e, i) => !da.has(i)).map((e) => (e.getAttribute("aria-label") || e.textContent || e.className).trim().slice(0, 30)) };
  }, raum);
  for (const [raum, oeffne] of [[".main-menu", null], [".settings-card", async () => page.locator('.main-menu button[aria-label^="Einstellungen"]').first().click()], [".map-select", async () => page.click(".mm-play")], [".wissen-screen", async () => page.click(".mm-wissen")], [".laden-screen", async () => page.click(".mm-kraefte")], [".coop-screen", async () => page.click(".mm-coop")], [".profil-screen", async () => page.click(".hm-bild")], [".post-screen", async () => page.click(".hm-brief")]]) {
    if (oeffne) { await oeffne(); await page.waitForSelector(raum); await page.waitForTimeout(500); }
    const e = await erreichbar(raum);
    pruefe(e.fehlt.length === 0, `Pfeiltasten erreichen alle ${e.zahl} Tasten (${raum})` + (e.fehlt.length ? ` – fehlt: ${e.fehlt.slice(0, 6).join(", ")}` : ""));
    if (oeffne) { for (let i = 0; i < 3 && await page.locator(raum).count(); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(400); } }
  }
  // Fokusfalle und Rückgabe
  const zahnrad = page.locator('.main-menu button[aria-label^="Einstellungen"]').first();
  await zahnrad.focus(); const vorher = await wer();
  await page.keyboard.press("Enter"); await page.waitForSelector(".settings-card"); await page.waitForTimeout(300);
  let drin = true;
  for (let i = 0; i < 30; i++) { await page.keyboard.press("Tab"); drin &&= await page.evaluate(() => !!document.activeElement?.closest(".settings-card")); }
  for (let i = 0; i < 5; i++) { await page.keyboard.press("Shift+Tab"); drin &&= await page.evaluate(() => !!document.activeElement?.closest(".settings-card")); }
  pruefe(drin, "Tab bleibt im offenen Fenster (Einstellungen, 35 Schritte)");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  pruefe((await wer()) === vorher, `Esc schließt und gibt den Fokus an „${vorher}“ zurück`);
  await page.focus(".mm-play"); await page.keyboard.press("Enter");
  pruefe(!!(await page.waitForSelector(".map-select", { timeout: 4000 }).catch(() => null)), "Eingabetaste öffnet „Spielen“");
  await ctx.close();
}

/** Drehen mitten in der Partie: kein Neuladen, Panel bleibt offen (Seitenpanel ↔ Sheet), Spielstand unverändert. */
export async function drehen(browser, base, log, pruefe) {
  const { ctx, page } = await neueSeite(browser, "ipad-quer", "drehen", log, testprofil(), 1, TON_AUS);
  await partie(page, base);
  const z = await setze(page, "q");
  await waehle(page, z);
  const lese = () => page.evaluate(() => ({ marke: window.__marke, offen: !!document.querySelector(".tpanel:not([hidden])"), sheet: !!document.querySelector(".game.dock .tpanel:not([hidden])"), titel: document.querySelector(".tpanel .tp-title b, .tpanel h2, .tpanel h3")?.textContent, runde: document.querySelector(".rundenband b")?.textContent, bananen: document.querySelector(".pill-kerne .num")?.textContent, feld: (() => { const [, , w, h] = document.querySelector(".stage .layer-main").dataset.feld.split(" ").map(Number); return w / h; })() }));
  await page.evaluate(() => { window.__marke = 7; });
  const a = await lese();
  await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700);
  const b = await lese();
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  const hinweis = await page.locator(".rotate-hint").isVisible();
  await page.setViewportSize({ width: 1180, height: 760 }); await page.waitForTimeout(700);
  const c = await lese();
  pruefe(b.marke === 7 && c.marke === 7, "Drehen lädt die Seite nicht neu");
  pruefe(a.offen && !a.sheet && b.offen && b.sheet && c.offen && !c.sheet, "das Panel bleibt offen: Seitenpanel → Sheet → Seitenpanel");
  pruefe(a.titel === c.titel && a.runde === c.runde && a.bananen === c.bananen, `Turm, Runde und Bananen bleiben gleich (${a.titel}, Runde ${a.runde}, ${a.bananen})`);
  pruefe([a, b, c].every((x) => Math.abs(x.feld - 16 / 9) < 0.02), `das Feld bleibt 16:9 und unbeschnitten (${[a, b, c].map((x) => x.feld.toFixed(3)).join(", ")})`);
  pruefe(hinweis, "Handy hoch: „Bitte Gerät drehen“");
  await ctx.close();
}

/** Dock im Hochformat: seitlich wischen rollt, nach oben ziehen setzt den Turm; Gedrückthalten zeigt nur die Kurzinfo. */
export async function ziehen(browser, base, log, pruefe) {
  const { ctx, page } = await neueSeite(browser, "ipad-hoch-app", "ziehen", log, testprofil(), 1, TON_AUS);
  await partie(page, base);
  const cdp = await ctx.newCDPSession(page);
  const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const kachel = async (n) => { const r = await page.locator(".bb-item:not(.held)").nth(n).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const rolle = () => page.$eval(".bb-list", (e) => e.scrollLeft);
  const [sx, sy] = await kachel(4), s0 = await rolle(), k0 = await kerne(page);
  await finger("touchStart", sx, sy);
  for (let i = 1; i <= 12; i++) { await finger("touchMove", sx - i * 18, sy); await page.waitForTimeout(16); }
  const setzt = await page.locator(".game.setzt").count();
  await finger("touchEnd"); await page.waitForTimeout(400);
  pruefe((await rolle()) > s0 + 60 && !setzt && (await kerne(page)) === k0, "seitlich wischen auf dem Dock rollt und setzt keinen Turm");
  await page.$eval(".bb-list", (e) => { e.scrollLeft = 0; }); await page.waitForTimeout(200);
  for (const [cx, cy] of M01_SPOTS) {
    const [tx, ty] = await kachel(0), [fx, fy] = await cellToClient(page, cx, cy + TOUCH_LIFT);
    await finger("touchStart", tx, ty);
    for (let i = 1; i <= 16; i++) { await finger("touchMove", tx + (fx - tx) * i / 16, ty + (fy - ty) * i / 16); await page.waitForTimeout(16); }
    await finger("touchEnd"); await page.waitForTimeout(600);
    if ((await kerne(page)) < k0) break;
  }
  pruefe((await kerne(page)) < k0, "nach oben ziehen setzt den Turm");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  const [hx, hy] = await kachel(1), k1 = await kerne(page);
  await finger("touchStart", hx, hy); await page.waitForTimeout(500);
  const blase = await page.locator(".bb-tip:not([hidden])").count();
  await finger("touchEnd"); await page.waitForTimeout(300);
  pruefe(blase === 1 && (await kerne(page)) === k1 && !(await page.locator(".game.setzt").count()), "Gedrückthalten zeigt die Kurzinfo und löst nichts aus");
  await ctx.close();
}

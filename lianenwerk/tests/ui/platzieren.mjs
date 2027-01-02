// Freies Platzieren mit echten Fingern (bzw. der Maus): kein Raster, der Turm bleibt auf einer verbotenen Stelle schweben,
// lässt sich von überall auf dem Bild zurechtschieben, steht danach auf den Punkt genau, und das rote X legt ihn zurück.
import { cellToClient, kerneRuhig } from "../../tools/ui/lib.mjs";
import { druck, M01_SPOTS, neueSeite, partie, testprofil } from "./gemeinsam.mjs";

const TON_AUS = { ton: { gesamt: 0, musik: 0, effekte: 0, oberflaeche: 0, hintergrundStumm: true } };
const SCHUB = 0.5; // so viel vom Weg des Fingers macht der Turm mit (packages/client/src/game/platzieren.ts)
const WEG = [13, 7], HUB = 60 / 50; // beim Ziehen sitzt der Turm über dem Finger

export async function platzieren(browser, base, vp, log, pruefe, bild) {
  const { ctx, page, v } = await neueSeite(browser, vp, "platzieren", log, testprofil(), 2, TON_AUS);
  const ok = (b, t) => pruefe(b, `${vp}: ${t}`), warte = (ms) => page.waitForTimeout(ms);
  const platz = () => page.evaluate(() => window.__lwPlatz()), nah = (a, x, y, d = 0.04) => !!a && Math.hypot(a[0] - x, a[1] - y) < d;
  const geist = async () => { const g = (await platz()).geist; return g && [g.x, g.y, g.ok]; };
  const setzt = () => page.locator(".game.setzt").count().then((n) => n > 0);
  await partie(page, base);
  const cdp = v.touch ? await ctx.newCDPSession(page) : null;
  const finger = (type, x, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 1 }] });
  const runter = (x, y) => (cdp ? finger("touchStart", x, y) : page.mouse.move(x, y).then(() => page.mouse.down()));
  const zu = async (a, b, n = 10) => { for (let i = 1; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, y = a[1] + ((b[1] - a[1]) * i) / n; await (cdp ? finger("touchMove", x, y) : page.mouse.move(x, y)); await warte(12); } };
  const hoch = () => (cdp ? finger("touchEnd") : page.mouse.up());
  const kachel = async () => { const r = await page.locator(".bb-item:not(.held)").first().boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  /** Aus der Leiste auf ein Feld ziehen und loslassen. */
  const ziehe = async (cx, cy) => { const a = await kachel(), b = await cellToClient(page, cx, cy + (cdp ? HUB : 0)); await runter(...a); await zu(a, b, 14); await warte(60); await hoch(); await warte(250); };
  const panelZu = async () => { if (await page.locator(".tpanel:not([hidden]) .tp-path").count()) { await druck(page, v, ".tp-close:not(.tp-info-btn)"); await warte(350); } };
  const feld = async () => { const a = await cellToClient(page, 0, 0), b = await cellToClient(page, 1, 0); return b[0] - a[0]; };

  let k = await kerneRuhig(page);
  await ziehe(...WEG);
  let g = await geist();
  ok(await setzt() && nah(g, ...WEG, 0.1) && g[2] === false && (await platz()).tuerme.length === 0 && (await kerneRuhig(page)) === k, "auf dem Weg losgelassen: Der Turm schwebt dort weiter, nichts ist gebaut");
  ok((await page.locator(".abbruch-btn").isVisible()) && !(await page.locator(".menue-btn").isVisible()) && !(await page.locator(".rundenband").isVisible()), "oben rechts steht beim Platzieren nur das rote X");
  ok(/Auf dem Weg/.test(await page.locator(".toast").first().textContent()) && (await page.evaluate(() => getComputedStyle(document.querySelector(".bb-item.active > img")).visibility)) === "hidden", "Meldung nennt den Grund, die Kachel des Affen ist leer");
  const frei = await page.evaluate(([x, y]) => [...document.querySelectorAll(".toast")].every((e) => { const r = e.getBoundingClientRect(); return x < r.left || x > r.right || y - 70 > r.bottom || y + 20 < r.top; }), await cellToClient(page, ...WEG));
  ok(frei, "die Meldung verdeckt den schwebenden Turm nicht");
  if (bild) await bild(page, "1-verboten");

  const e = await feld();
  let ziel = null;
  if (cdp) {
    // Weit weg vom Turm aufsetzen: kein Sprung, dann halb so weit wie der Finger
    const a = await cellToClient(page, 20, 13);
    await runter(...a); await warte(60);
    ok(nah(await geist(), g[0], g[1], 0.001), "Finger woanders aufsetzen: Der Turm springt nicht");
    await zu(a, [a[0] + 24, a[1] - 10], 6); await warte(60);
    const g2 = await geist();
    ok(nah(g2, g[0] + (24 * SCHUB) / e, g[1] - (10 * SCHUB) / e, 0.02), `24 Punkte gewischt, 12 Punkte gewandert (${((g2[0] - g[0]) * e).toFixed(1)})`);
    await warte(260); await hoch(); await warte(150);
    ok(await setzt() && nah(await geist(), g2[0], g2[1], 0.001), "noch auf dem Weg: Er bleibt genau dort schweben");
    g = await geist();
    // Von dort auf einen freien Platz schieben, der auf keinem Viertelfeld liegt
    for (const [cx, cy] of M01_SPOTS) {
      const zx = cx + 0.11, zy = cy + 0.07, von = await cellToClient(page, 16, 9), nach = [von[0] + ((zx - g[0]) * e) / SCHUB, von[1] + ((zy - g[1]) * e) / SCHUB], V = page.viewportSize();
      if (nach[0] < 4 || nach[1] < 4 || nach[0] > V.width - 4 || nach[1] > V.height - 4) continue;
      await runter(...von); await zu(von, nach, 12); await warte(60);
      if (!(await geist())[2]) { await warte(200); await hoch(); g = await geist(); continue; }
      ziel = [zx, zy];
      if (bild) await bild(page, "2-passt");
      await hoch(); await warte(450);
      break;
    }
  } else {
    for (const [cx, cy] of M01_SPOTS) {
      const p = await cellToClient(page, cx + 0.11, cy + 0.07);
      await page.mouse.move(...p); await warte(60);
      if (!(await geist())[2]) continue;
      ziel = [cx + 0.11, cy + 0.07];
      if (bild) await bild(page, "2-passt");
      await page.mouse.down(); await page.mouse.up(); await warte(450);
      break;
    }
  }
  let t = (await platz()).tuerme;
  ok(!!ziel && t.length === 1 && nah(t[0], ...ziel) && !(await setzt()), `auf freier Stelle losgelassen: Der Turm steht genau dort, abseits jedes Rasters (${t[0]?.map((x) => x.toFixed(3))})`);
  ok((await kerneRuhig(page)) < k && (await page.locator(".menue-btn").isVisible()), "bezahlt, und die Anzeige oben rechts ist wieder da");
  await panelZu();

  // Kurzer Tipp: genau auf die Stelle
  k = await kerneRuhig(page);
  await ziehe(...WEG);
  ziel = null;
  for (const [cx, cy] of M01_SPOTS.slice(1)) {
    const p = await cellToClient(page, cx - 0.09, cy + 0.06);
    await (cdp ? page.touchscreen.tap(...p) : page.mouse.click(...p)); await warte(400);
    if (!(await setzt())) { ziel = [cx - 0.09, cy + 0.06]; break; }
  }
  t = (await platz()).tuerme;
  ok(!!ziel && t.length === 2 && nah(t[1], ...ziel), `schwebender Turm: Ein Tipp setzt ihn genau auf die Stelle (${t[1]?.map((x) => x.toFixed(3))} statt ${ziel})`);
  await panelZu();

  // Rotes X
  k = await kerneRuhig(page);
  await ziehe(...WEG); await druck(page, v, ".abbruch-btn"); await warte(300);
  ok(!(await setzt()) && !(await geist()) && (await kerneRuhig(page)) === k && !(await page.locator(".pause-card").count()), "rotes X: Der Turm ist zurück in der Leiste, nichts bezahlt");
  await ctx.close();
}

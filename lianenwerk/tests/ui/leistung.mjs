// Leistung der Oberfläche (Teil 4, Kapitel 9): iPad quer, späte volle Runde, offenes Turm-Panel, CPU vierfach gedrosselt.
// Der Container zeichnet ohne Grafikkarte; die reine Bildrate sagt dort nichts über echte Geräte (siehe DECISIONS.md, „Zeichenzeit“).
// Gemessen wird deshalb die Rechenzeit je Bild (Skript, Stile, Layout) gegen das Bildbudget: 33,3 ms für 30 Bilder/s
// (iPad, CPU vierfach gedrosselt), 16,7 ms für 60 Bilder/s (Desktop, ohne Drossel),
// und wie oft je Sekunde der Browser das Layout neu rechnet.
import { writeFileSync } from "node:fs";
import { dbg, M01_SPOTS, neueSeite, partie, testprofil } from "./gemeinsam.mjs";
import { cellToClient } from "../../tools/ui/lib.mjs";

const PANEL = ".tpanel:not([hidden]) .tp-path";
const EINST = { ton: { gesamt: 0, musik: 0, effekte: 0, oberflaeche: 0, hintergrundStumm: true }, spiel: { vorlaufZuruecksetzen: true } };

export async function leistung(browser, base, log, pruefe, { vp = "ipad-quer", drossel = 4, sekunden = 8, budget = 33.3 } = {}) {
  const { ctx, page } = await neueSeite(browser, vp, "leistung", log, testprofil(), 2, EINST);
  // Runde 95 im Sandkasten: 750 Ballons in 30 s, danach MOABs und DDTs; ohne Lebensverlust bleiben weit über 200 zugleich auf dem Feld
  await partie(page, base, { karte: "M01", modus: "leicht", extra: "&perf=1&art=sandkastenLeicht" });
  await dbg(page, "Runde überspringen", 94);
  const ballons = async () => Number((/Ballons (\d+)/.exec(await page.textContent(".perf-overlay"))?.[1]) ?? NaN);
  // Ein Turm schießt mit: Treffer, Zahlen und Partikel gehören zur Last. Im Sandkasten kostet er nichts, deshalb ohne den Bananen-Vergleich von setze()
  const [tx, ty] = await cellToClient(page, ...M01_SPOTS[0]);
  await page.mouse.move(tx, ty); await page.keyboard.press("q"); await page.mouse.move(tx + 1, ty + 1); await page.waitForTimeout(150); await page.mouse.click(tx + 1, ty + 1); await page.waitForTimeout(300);
  await page.locator(".go-btn").first().click();
  if (!(await page.locator(PANEL).count())) { await page.mouse.click(tx, ty); await page.waitForTimeout(400); }
  for (let i = 0; i < 100; i++) { if ((await ballons()) >= 212) break; await page.waitForTimeout(250); }
  const offen = (await page.locator(PANEL).count()) > 0;
  const cdp = await ctx.newCDPSession(page);
  if (process.env.LEI_PROFIL) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 500 }); }
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: drossel });
  await page.waitForTimeout(9000); // die automatische Qualität stellt sich ein (höchstens zwei Stufen zu je 3 s)
  await page.evaluate(() => { window.__bilder = 0; const f = () => { window.__bilder++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const stand = async () => ({ ...Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value])), bilder: await page.evaluate(() => window.__bilder) });
  if (process.env.LEI_PROFIL) await cdp.send("Profiler.start");
  const a = await stand(), b0 = await ballons();
  const proben = [b0];
  for (let i = 0; i < sekunden; i++) { await page.waitForTimeout(1000); proben.push(await ballons()); }
  const b = await stand();
  if (process.env.LEI_PROFIL) writeFileSync(process.env.LEI_PROFIL, JSON.stringify((await cdp.send("Profiler.stop")).profile));
  const n = Math.max(1, b.bilder - a.bilder), ms = (k) => ((b[k] - a[k]) * 1000) / n;
  const e = { vp, drossel, ballons: Math.round(proben.reduce((s, x) => s + x, 0) / proben.length), bilderJeSekunde: +(n / (b.Timestamp - a.Timestamp)).toFixed(1), skript: +ms("ScriptDuration").toFixed(2), stile: +ms("RecalcStyleDuration").toFixed(2), layout: +ms("LayoutDuration").toFixed(2), layoutsJeBild: +((b.LayoutCount - a.LayoutCount) / n).toFixed(2) };
  const summe = +(e.skript + e.stile + e.layout).toFixed(1);
  if (process.env.LEI) await page.screenshot({ path: process.env.LEI });
  pruefe(offen && e.ballons >= 200 && !(await page.locator(".results").count()), `Leistung: Turm-Panel offen, im Mittel ${e.ballons} Ballons auf dem Feld (${Math.min(...proben)} bis ${Math.max(...proben)}), Partie läuft`);
  pruefe(summe <= budget, `Leistung (${vp}, ${e.ballons} Ballons, Panel offen, CPU ÷${drossel}): Rechenzeit ${summe} ms je Bild ≤ ${budget} ms (Skript ${e.skript}, Stile ${e.stile}, Layout ${e.layout}; ${e.bilderJeSekunde} Bilder/s in Software gezeichnet)`);
  await ctx.close();
  return { ...e, summe };
}

// Szenen der Bananenplantage im echten Spiel (Teil 3, Kapitel 8), aufgerufen von screens.mjs:
// Bauleiste 1 / 3 und gesperrt, Ausbaustufen auf der Karte, Bananen frisch/überreif/faul, Geldsack, Turm-Panel, Markt.
import { cellToClient } from "../../tools/ui/lib.mjs";

const ernte = (page) => page.evaluate(() => window.__lwErnte());

async function warte(page, fn, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = fn(await ernte(page));
    if (r) return r;
    await page.waitForTimeout(80);
  }
  return null;
}

/** Ausschnitt um eine Zelle (Größe in CSS-Pixeln), vergrößert aufgenommen. */
async function nah(page, x, y, w, h) {
  const v = page.viewportSize();
  return { x: Math.max(0, Math.min(v.width - w, x - w / 2)), y: Math.max(0, Math.min(v.height - h, y - h / 2)), width: w, height: h };
}

async function kaufe(page, ort, stufen) {
  const [x, y] = await cellToClient(page, ort[0], ort[1]);
  if (await page.isVisible(".tpanel")) { await page.keyboard.press("Escape"); await page.waitForTimeout(200); }
  await page.mouse.click(x, y);
  await page.waitForSelector(".tpanel .tp-farm", { timeout: 4000 });
  for (const [p, n] of stufen) for (let i = 0; i < n; i++) {
    const knopf = `.tp-path[data-p="${p}"] .tp-up`;
    await page.click(knopf); await page.waitForTimeout(260);
    if (await page.locator(knopf + ".armed").count()) { await page.click(knopf); await page.waitForTimeout(260); } // ab Stufe 4 mit Rückfrage
  }
}

export async function plantageScreens(o) {
  const { browser, base, prof, game, dbg, closeDbg, shot, out, done } = o;
  const setze = async (page, spots) => {
    // Mit Abstand zu Bananen: gesetzt wird in der Bauphase, da liegt nichts im Weg
    await page.click('.bb-tab[aria-label^="Wirtschaft"]').catch(() => {});
    for (const s of spots) {
      const k0 = Number((await page.textContent(".pill-kerne")).replace(/[^\d]/g, ""));
      const [x, y] = await cellToClient(page, s[0], s[1]);
      await page.click('.bb-item[data-turm="T28"]');
      await page.mouse.move(x - 2, y); await page.mouse.move(x, y); await page.mouse.click(x, y);
      await page.waitForTimeout(450);
      if (Number((await page.textContent(".pill-kerne")).replace(/[^\d]/g, "")) !== k0) return s;
      await page.mouse.click(x, y, { button: "right" }); await page.waitForTimeout(100);
    }
    return null;
  };
  const klip = async (page, name, x, y, w, h) => {
    await page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 88, clip: await nah(page, x, y, w, h) });
    done.push(name); console.log("  ✓ " + name);
  };

  const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
  await dbg(page, /\+1000/, 90); // Ausbau aller drei Pfade
  await closeDbg(page);
  const frei = [[11.6, 7.0], [17.6, 6.0], [14, 11.0], [10.5, 12], [22, 10], [8, 9.5], [18.9, 11.2]];
  const eins = await setze(page, frei);
  if (!eins) throw new Error("keine Plantage gebaut");
  await page.waitForTimeout(500);
  await shot(page, "10-bauleiste-1-von-3", ".buildbar");
  const [x1, y1] = await cellToClient(page, eins[0], eins[1]);

  // Runde: Bananen reifen lassen
  await page.click(".go-btn");
  await warte(page, (e) => e.bananen.filter((b) => b.reife === 0).length >= 2, 15000);
  await klip(page, "11-bananen-frisch", x1, y1, 360, 270);
  await warte(page, (e) => e.bananen.some((b) => b.reife === 1), 15000);
  await page.waitForTimeout(600);
  await klip(page, "12-bananen-ueberreif", x1, y1, 360, 270);
  await warte(page, (e) => e.bananen.some((b) => b.reife === 2), 12000);
  await klip(page, "13-banane-faul", x1, y1, 360, 270);
  await page.mouse.click(x1, y1);
  await page.waitForSelector(".tpanel .tp-farm", { timeout: 4000 });
  await page.waitForTimeout(400);
  await shot(page, "14-turm-panel-plantage");
  await page.keyboard.press("Escape");
  // Runde vorbei, dann ausbauen: 2 Stufen in zwei Pfaden, danach A5
  await page.click(".round-btn.speed"); await page.click(".round-btn.speed");
  await page.waitForSelector(".go-btn:not(.fight)", { timeout: 90000 });
  await kaufe(page, eins, [["A", 2], ["B", 2]]);
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  await klip(page, "15-plantage-a2b2", x1, y1, 360, 270);
  const rest = frei.filter((s) => s !== eins);
  const zwei = await setze(page, rest), drei = await setze(page, rest.filter((s) => s !== zwei));
  if (!zwei || !drei) throw new Error("Plantage 2 oder 3 nicht gebaut");
  await page.waitForTimeout(400);
  await shot(page, "16-bauleiste-gesperrt", ".buildbar");
  await kaufe(page, eins, [["A", 3]]);
  await kaufe(page, zwei, [["B", 5]]);
  await kaufe(page, drei, [["C", 5]]);
  await page.waitForTimeout(300);
  await shot(page, "17-turm-panel-markt");
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  for (const [name, s] of [["18-plantage-bank-a5", eins], ["19-plantage-hain-b5", zwei], ["20-plantage-markt-c5", drei]]) {
    const [x, y] = await cellToClient(page, s[0], s[1]);
    await klip(page, name, x, y - 20, 360, 270);
  }
  // Drei voll ausgebaute Plantagen in einer Runde
  await page.click(".go-btn");
  await page.waitForTimeout(4200);
  await shot(page, "21-drei-plantagen");
  const sack = await warte(page, (e) => e.saecke[0], 120000);
  if (sack) { await page.waitForTimeout(250); await shot(page, "22-geldsack"); } else throw new Error("kein Geldsack");
  await ctx.close();
}

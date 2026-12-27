// Szenen der Bananenplantage im echten Spiel (Teil 3, Kapitel 8), aufgerufen von screens.mjs:
// Bauleiste 1 / 3 und gesperrt, Ausbaustufen auf der Karte, Bananen frisch/überreif/faul, Geldsack, Turm-Panel, Markt.
import { cellToClient, kerne, reiter, startKoop } from "../../tools/ui/lib.mjs";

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

export async function kaufe(page, ort, stufen) {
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

/** Plantage auf den ersten freien Platz der Liste. Gesetzt wird in der Bauphase, da liegt keine Banane im Weg. */
export async function setze(page, spots) {
  await reiter(page, "Unterstützung");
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
}
export const FREI = [[18.3, 6.4], [14.2, 8.8], [12.4, 13], [7.4, 13], [23.2, 11.6], [14.2, 8.8], [23.2, 7.4]];

/** Ranka-Hinweise zur Plantage (jeder einmal) und der Siegbildschirm mit den Zeilen der Plantage. */
export async function hinweisUndSieg({ browser, base, prof, game, dbg, closeDbg, shot }) {
  const offen = ["plantage", "plantage_wischen", "plantage_bank"];
  const { ctx, page } = await game(browser, base, "M01", "leicht", { ...prof, hinweise: prof.hinweise.filter((k) => !offen.includes(k)) });
  await dbg(page, /\+1000/, 12);
  await closeDbg(page);
  const ort = await setze(page, FREI);
  if (!ort) throw new Error("keine Plantage gebaut");
  const karte = async (name, tu, ms) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms && !(await page.locator(".hint-card").isVisible())) { await tu(); await page.waitForTimeout(250); }
    if (!(await page.locator(".hint-card").isVisible())) throw new Error("Hinweis fehlt: " + name);
    await page.waitForTimeout(name.includes("wischen") ? 350 : 700);
    await shot(page, name);
    await page.click(".hint-card .hc-ok");
  };
  await karte("23-hinweis-erste-plantage", async () => {}, 8000);
  await kaufe(page, ort, [["A", 1], ["B", 4]]); // B3 aufwärts: Affenbank
  await page.keyboard.press("Escape");
  await page.click(".go-btn");
  await karte("24-hinweis-wischen", async () => { const b = (await ernte(page)).bananen[0]; if (b) await page.mouse.click(b.x, b.y); }, 40000);
  await page.click(".go-btn.fight"); await page.click(".go-btn.fight");
  await karte("25-hinweis-bank", async () => {}, 90000);
  await dbg(page, "Runde überspringen", 38);
  await closeDbg(page);
  await page.keyboard.press("Space"); await page.waitForTimeout(1200);
  await dbg(page, "Runde überspringen", 1);
  await closeDbg(page);
  await page.waitForSelector(".results", { timeout: 20000 });
  await page.waitForTimeout(600);
  await page.click(".es-weiter"); await page.waitForTimeout(500);
  await page.locator(".rs-skip").click({ timeout: 2000 }).catch(() => {});
  await page.waitForTimeout(800);
  await zurStatistik(page);
  await page.locator(".rs-farm").evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(400);
  await shot(page, "06-sieg");
  await ctx.close();
}

/** Werkbuch-Seite T28: oben Werte und Fähigkeit, unten Verderben und Rechenhilfe. */
/** Level-Up-Bühne wegtippen und die ausführliche Statistik öffnen (Teil 4, 7.9). */
async function zurStatistik(page) {
  for (let i = 0; i < 12 && (await page.$(".lu-weiter")); i++) { await page.click(".lu-weiter").catch(() => {}); await page.waitForTimeout(250); }
  // Nach einem Sieg liegt die Statistik auf der ersten Seite; der Klick zählt auch, wenn die zweite schon offen ist
  await page.evaluate(() => document.querySelector(".es-stat")?.click()); await page.waitForSelector(".rs-stat .rs-farm"); await page.waitForTimeout(1500);
}

/** Koop mit zwei Spielern: Der Gast hilft mit Bananen aus und erntet mit, gutgeschrieben wird dem Besitzer; danach die Tabelle je Spieler. */
export async function koopStatistik({ browser, base, prof, shot, watch, log }) {
  await startKoop();
  const seite = async (name) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((p) => localStorage.setItem("lianenwerk.profil", JSON.stringify(p)), { ...prof, name });
    const page = await ctx.newPage(); watch(page, name, log);
    await page.goto(`${base}?debug=1`); await page.waitForSelector(".main-menu", { timeout: 20000 });
    await page.click(".mm-coop"); await page.waitForSelector(".coop-screen");
    return page;
  };
  const A = await seite("Mango"), B = await seite("Kiwi");
  await A.click(".co-erstellen"); await A.waitForSelector(".lobby-screen", { timeout: 25000 });
  const code = (await A.textContent(".lb-code-txt")).trim();
  await B.click(".co-beitreten"); await B.waitForSelector(".co-code"); await B.fill(".co-code", code); await B.press(".co-code", "Enter"); await B.waitForSelector(".lobby-screen", { timeout: 20000 });
  await B.click(".lb-ready"); await A.waitForTimeout(600); await A.click(".lb-ready");
  for (const p of [A, B]) await p.waitForSelector(".game.coop", { timeout: 15000 });
  await A.waitForTimeout(2600);
  for (const p of [A, B]) { const k = p.locator(".rules-card button.primary"); if (await k.count()) await k.click(); }
  // Der Gast schickt alles, der Host baut davon eine Plantage
  await B.click("button.pl-item"); await B.waitForSelector(".send-pop");
  await B.locator(".sd-q").last().click(); await B.click(".sd-ok"); await A.waitForTimeout(1200);
  await reiter(A, "Unterstützung"); // legt die Leiste auf T28
  if (!(await setze(A, FREI))) throw new Error("Koop: Plantage nicht gebaut");
  for (const p of [A, B]) await p.click(".go-btn").catch(() => {});
  const vorher = await kerne(A);
  const b = await warte(B, (e) => e?.bananen.find((x) => x.reife < 1), 20000);
  if (!b) throw new Error("Koop: keine Banane beim Gast");
  await B.mouse.click(b.x, b.y);
  let gut = false;
  for (let i = 0; i < 30 && !gut; i++) { await A.waitForTimeout(100); gut = (await kerne(A)) > vorher; }
  if (!gut) throw new Error("Koop: Der Besitzer bekam die Banane des Gasts nicht");
  console.log("  ✓ Gast tippt, Besitzer bekommt die Banane");
  await A.waitForTimeout(6000);
  await A.keyboard.press("Escape"); await A.click('.pause-card button:has-text("Aufgeben")'); await A.click('button:has-text("Ja, aufgeben")');
  await A.waitForSelector(".results", { timeout: 15000 });
  await A.click(".es-weiter"); await A.waitForTimeout(500);
  await A.locator(".rs-skip, .results button:has-text('Überspringen')").first().click({ timeout: 2000 }).catch(() => {});
  await A.waitForTimeout(800); await zurStatistik(A);
  await A.locator(".rs-farm").scrollIntoViewIfNeeded(); await A.waitForTimeout(400);
  await shot(A, "07-koop-statistik");
  await A.context().close(); await B.context().close();
}

export async function werkbuchSeite({ page, shot }) {
  await page.locator(".wb-tile", { hasText: "Bananenplantage" }).first().click();
  await page.waitForTimeout(400);
  await shot(page, "04b-werkbuch-plantage");
  await page.locator(".wb-paths").evaluate((el) => el.scrollIntoView({ block: "start" }));
  await page.waitForTimeout(200);
  await shot(page, "04c-werkbuch-plantage-upgrades");
  await page.locator(".wb-rechnung").evaluate((el) => el.scrollIntoView({ block: "end" }));
  await page.waitForTimeout(200);
  await shot(page, "04d-werkbuch-plantage-rechenhilfe");
}

export async function plantageScreens(o) {
  const { browser, base, prof, game, dbg, closeDbg, shot, out, done } = o;
  const klip = async (page, name, x, y, w, h) => {
    await page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 88, clip: await nah(page, x, y, w, h) });
    done.push(name); console.log("  ✓ " + name);
  };

  const { ctx, page } = await game(browser, base, "M01", "leicht", prof);
  await dbg(page, /\+1000/, 90); // Ausbau aller drei Pfade
  await closeDbg(page);
  const frei = FREI;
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
  // Runde vorbei, dann ausbauen: 2 Stufen in zwei Pfaden, danach die Bank (B5)
  await page.click(".go-btn.fight"); await page.click(".go-btn.fight");
  await page.waitForSelector(".go-btn:not(.fight)", { timeout: 90000 });
  await kaufe(page, eins, [["A", 2], ["B", 2]]);
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  await klip(page, "15-plantage-a2b2", x1, y1, 360, 270);
  const rest = frei.filter((s) => s !== eins);
  const zwei = await setze(page, rest), drei = await setze(page, rest.filter((s) => s !== zwei));
  if (!zwei || !drei) throw new Error("Plantage 2 oder 3 nicht gebaut");
  await page.waitForTimeout(400);
  await shot(page, "16-bauleiste-gesperrt", ".buildbar");
  await kaufe(page, eins, [["B", 3]]);
  await kaufe(page, zwei, [["A", 5]]);
  await kaufe(page, drei, [["C", 5]]);
  await page.waitForTimeout(300);
  await shot(page, "17-turm-panel-markt");
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  for (const [name, s] of [["18-plantage-bank-b5", eins], ["19-plantage-zentrale-a5", zwei], ["20-plantage-markt-c5", drei]]) {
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

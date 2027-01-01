// Gemeinsames für die UI-Prüfungen von Teil 4: Test-Viewports (Kapitel 12), Testprofil, Partie starten, Entwicklermenü,
// Panel und Bildschirme öffnen. Läuft vor und nach dem Umbau (Auswahl über mehrere mögliche Selektoren).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cellToClient, kerneRuhig as kerne, ROOT, watch } from "../../tools/ui/lib.mjs";

export const VIEWPORTS = {
  "ipad-hoch-safari": { width: 810, height: 1010, touch: true, klasse: "P" },
  "ipad-hoch-app": { width: 820, height: 1180, touch: true, klasse: "P" },
  "ipad-quer": { width: 1180, height: 760, touch: true, klasse: "L" },
  "desktop-1440": { width: 1440, height: 900, touch: false, klasse: "D" },
  "desktop-1920": { width: 1920, height: 1080, touch: false, klasse: "D" },
  "handy-quer-844": { width: 844, height: 390, touch: true, klasse: "K" },
  "handy-quer-932": { width: 932, height: 430, touch: true, klasse: "K" },
  "handy-hoch": { width: 390, height: 844, touch: true, klasse: "hoch" },
};

export const M01_SPOTS = [[18.3, 6.4], [14.2, 8.8], [23.2, 7.4], [12.4, 13], [7.4, 13], [23.2, 11.6], [5.4, 8.8], [13, 5]];
const TEXTE = JSON.parse(readFileSync(join(ROOT, "data", "texts.de.json"), "utf8"));

const FREI = JSON.parse(readFileSync(new URL("../../data/progression.json", import.meta.url), "utf8")).tuerme;
/** So viele Affen hat man auf diesem Level, wenn jede Wahl getroffen ist; ab Level 50 auch die der Geschenkbox. */
export const affenBis = (level) => [...FREI.wahlen.flatMap((w) => w.tuerme.slice(0, w.level.filter((l) => l <= level).length)), ...(level >= 50 ? Object.keys(FREI.box.ballons) : [])];
/** Profil mit etwas Spielgeschichte: Statistik, Siegel und Werkbuch sind gefüllt. */
export function testprofil(over = {}) {
  return {
    tuerme: affenBis(over.level ?? 12),
    schemaVersion: 1, name: "Mango", level: 12, xp: 900, meister: 0, erstesSpiel: "2026-12-01", tutorialErledigt: true,
    hinweise: Object.keys(TEXTE.hinweise), neu: [], siegel: { M01: ["leicht", "mittel", "schwer"], M02: ["leicht", "mittel"], M03: ["leicht"] }, stats: {},
    werkbuch: { ballons: ["rot", "blau", "gruen", "gelb", "pink", "schwarz", "weiss", "lila", "zebra", "blei", "regenbogen"], luftschiffe: ["moab", "bfb"], bosse: ["bloonarius"] },
    gesehen: { frei: [] },
    ...over,
  };
}

/** Ausstehende Affenwahlen treffen, immer die erste Karte, bis das Fenster zu ist. Liefert die gewählten Affen. */
export async function waehleAffen(page, v) {
  const gewaehlt = [];
  for (let i = 0; i < 30 && await page.locator(".wahl-seite").count(); i++) {
    await page.waitForTimeout(420); // gegen doppelte Tipps nimmt ein frisches Fenster kurz nichts an
    if (await page.locator(".wa-karten").count()) { gewaehlt.push(await page.locator(".wa-karten .af-karte").first().getAttribute("data-turm")); await druck(page, v, ".wa-karten .af-karte"); }
    else await druck(page, v, ".wa-nimm, .wa-weiter, .wa-erklaerung .primary");
  }
  return gewaehlt;
}

/** `einst`: Einstellungen vor dem ersten Start, z. B. { grafik: { bewegungReduzieren: true } }. */
export async function neueSeite(browser, vpName, tag, log, profil = testprofil(), scale = 2, einst = null) {
  const v = VIEWPORTS[vpName];
  const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: scale, hasTouch: v.touch, isMobile: v.touch });
  if (profil) await ctx.addInitScript((p) => { try { if (!localStorage.getItem("lianenwerk.profil")) localStorage.setItem("lianenwerk.profil", JSON.stringify(p)); } catch { /* */ } }, profil);
  if (einst) await ctx.addInitScript((s) => { try { if (!localStorage.getItem("lianenwerk.einstellungen")) localStorage.setItem("lianenwerk.einstellungen", JSON.stringify({ schemaVersion: 2, ...s })); } catch { /* */ } }, einst);
  const page = await ctx.newPage();
  watch(page, `${vpName}/${tag}`, log);
  return { ctx, page, v };
}

export const druck = async (page, v, sel) => {
  // Orte im Dorf schweben mit der Kamera immer ein wenig; Playwright wartet sonst vergeblich auf Stillstand. Getroffen werden müssen sie trotzdem.
  const ort = await page.locator(sel).first().evaluate((e) => { if (!e.matches(".hs-ort")) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, frei: e.contains(document.elementFromPoint(x, y)) }; }, null, { timeout: 6000 });
  if (ort && !ort.frei) throw new Error(`${sel} ist verdeckt`);
  if (ort) return v.touch ? page.touchscreen.tap(ort.x, ort.y) : page.mouse.click(ort.x, ort.y);
  return v.touch ? page.locator(sel).first().tap({ timeout: 6000 }) : page.locator(sel).first().click({ timeout: 6000 });
};

/** Entwicklermenü bedienen und wieder schließen (es liegt sonst im Bild). */
export async function dbg(page, label, times = 1) {
  const auf = await page.locator(".dbg-panel").isVisible();
  if (!auf) await page.evaluate(() => document.querySelector(".dbg-toggle").click());
  for (let i = 0; i < times; i++) {
    await page.evaluate((l) => { const b = [...document.querySelectorAll(".dbg-panel button")].find((x) => x.textContent.includes(l)); if (!b) throw new Error("Entwicklertaste fehlt: " + l); b.click(); }, label);
    await page.waitForTimeout(70);
  }
  await page.evaluate(() => { if (!document.querySelector(".dbg-panel").hidden) document.querySelector(".dbg-toggle").click(); });
  await page.waitForTimeout(80);
}
/** Zum Spielstand zurück: Die Karte und die Spielart tragen ein Zeichen, das Fenster fragt „Fortsetzen?“. */
export async function weiterspielen(page, v) {
  await druck(page, v, ".mm-play"); await page.waitForSelector(".kk-stand"); await page.waitForTimeout(700);
  await druck(page, v, ".kk:has(.kk-stand)"); await page.waitForSelector(".md-stufe .md-stand"); await page.waitForTimeout(400);
  await druck(page, v, ".md-stufe:has(.md-stand)"); await page.waitForSelector(".mode-card .md-stand"); await page.waitForTimeout(500);
  await druck(page, v, ".mode-card:has(.md-stand)"); await page.waitForSelector(".fenster .primary"); await page.waitForTimeout(250); await druck(page, v, ".fenster .primary");
}
export const ohneDebug = (page) => page.addStyleTag({ content: ".dbg{opacity:0!important;pointer-events:none!important}" });

export async function schliesse(page) {
  for (let i = 0; i < 4; i++) {
    const da = await page.evaluate(() => {
      const b = document.querySelector(".modal .card-btns button, .modal .m-los, .hint-card button");
      if (!b || !b.offsetParent) return false;
      b.click(); return true;
    });
    if (!da) break;
    await page.waitForTimeout(300);
  }
}

export async function partie(page, base, { karte = "M01", modus = "leicht", extra = "", intro = true, frei = true } = {}) {
  await page.goto(`${base}?debug=1${frei ? "&unlockall=1" : ""}&karte=${karte}&modus=${modus}${extra}`);
  await page.waitForSelector(".stage canvas", { timeout: 30000 });
  await page.waitForTimeout(1700);
  await ohneDebug(page);
  if (intro) await schliesse(page);
  await page.waitForTimeout(300);
}

/** Turm über die Kurztaste der Bauleiste setzen (geht in jeder Klasse, auch auf Touch-Profilen). */
export async function setze(page, key = "q", spots = M01_SPOTS) {
  for (const [cx, cy] of spots) {
    const k0 = await kerne(page);
    const [x, y] = await cellToClient(page, cx, cy);
    await page.mouse.move(x, y);
    await page.keyboard.press(key);
    await page.mouse.move(x + 1, y + 1);
    await page.mouse.click(x, y);
    await page.waitForTimeout(380);
    if ((await kerne(page)) < k0) return [cx, cy];
    await page.mouse.click(x, y, { button: "right" });
  }
  return null;
}

export async function waehle(page, zelle) {
  const auf = () => page.locator(".tpanel").first().isVisible().catch(() => false);
  if (await auf()) { await page.keyboard.press("Escape"); await page.waitForTimeout(250); }
  const [x, y] = await cellToClient(page, zelle[0], zelle[1]);
  await page.mouse.click(x, y);
  // Ein frisch gesetzter Turm öffnet sein Panel selbst. Kam das gerade erst, hat der Klick es wieder geschlossen: noch einmal.
  if (!(await page.waitForSelector(".tpanel :is(.tp-path, .tp-held)", { timeout: 2500 }).catch(() => null))) {
    await page.mouse.click(x, y);
    await page.waitForSelector(".tpanel :is(.tp-path, .tp-held)", { timeout: 5000 });
  }
  await page.waitForTimeout(350);
}

/** Upgrades über die Tasten Z/X/C kaufen; ab Stufe 4 bestätigt der zweite Druck. */
export async function kaufe(page, folge) {
  for (const p of folge) {
    const taste = { A: "z", B: "x", C: "c" }[p];
    const stufe = () => page.$eval(`.tp-path[data-p="${p}"]`, (e) => e.querySelectorAll(".pip.on, .tp-pip.on, .on").length).catch(() => -1);
    const n0 = await kerne(page);
    await page.keyboard.press(taste); await page.waitForTimeout(160);
    if ((await kerne(page)) === n0) { await page.keyboard.press(taste); await page.waitForTimeout(160); }
    void stufe;
  }
  await page.waitForTimeout(250);
}

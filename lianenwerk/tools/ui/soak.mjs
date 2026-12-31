#!/usr/bin/env node
// Soak-Test (19.1 Nr. 9): Zufallsbedienung im echten Browser über lange Zeit, ohne Fehler in der Konsole.
// Der Affe am Gerät tippt Knöpfe, drückt Tasten, zieht Türme aufs Feld, klickt ins Spielfeld, dreht das Gerät,
// nutzt das Entwicklermenü (Bananen, Runden, Bosse) und spielt nebenbei Koop. Jeder Lauf ist über den Seed wiederholbar.
//
//   npm run test:soak                       30 Minuten, Seed 1
//   npm run test:soak -- --minuten 5 --seed 7
//   npm run test:soak -- --url http://localhost:5173/
//
// Bricht mit Code 1 ab, wenn ein Seitenfehler oder console.error auftritt; die letzten Aktionen stehen dann im Protokoll.
import { join } from "node:path";
import { args, ensureShots, launch, rng, SHOTS, startGame, startKoop, stopAll, watch } from "./lib.mjs";

const opt = args();
const minutes = Number(opt.minuten ?? 30);
const seed = Number(opt.seed ?? 1);
const rand = rng(seed);
const pick = (a) => a[Math.floor(rand() * a.length)];
const chance = (p) => rand() < p;

const KEYS = ["q", "w", "e", "r", "t", "y", "u", "i", "z", "x", "c", " ", "f", "a", "p", "h", "Escape", "Tab", "v", "Delete", "1", "2", "3", "[", "]", "Enter", "ArrowLeft", "ArrowRight"];
const VIEWS = [{ width: 1280, height: 720 }, { width: 1920, height: 1080 }, { width: 844, height: 390 }, { width: 1024, height: 768 }, { width: 390, height: 844 }];

const log = { errors: [], warnings: [] };
const recent = [];
const counts = {};
const screens = {};
let heapMax = 0;

function note(what) {
  counts[what.split(" ")[0]] = (counts[what.split(" ")[0]] || 0) + 1;
  recent.push(`${new Date().toISOString().slice(11, 19)} ${what}`);
  if (recent.length > 25) recent.shift();
}

/** Welcher Bildschirm liegt oben? */
function whereAmI(page) {
  return page.evaluate(() => {
    const vis = (s) => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0; };
    if (vis(".fatal")) return "fehler";
    if (vis(".results")) return "statistik";
    if (vis(".game")) return document.querySelector(".modal") ? "partie-dialog" : "partie";
    if (vis(".lobby-screen")) return "lobby";
    if (vis(".freunde-screen")) return "freunde";
    if (vis(".coop-screen")) return "koop";
    if (vis(".map-select")) return "kartenwahl";
    if (vis(".mode-screen")) return "modus";
    if (vis(".wissen-screen")) return "wissen";
    if (vis(".laden-screen")) return "kraefte";
    if (vis(".baum-screen")) return "upgrades";
    if (vis(".affen-screen")) return "affen";
    if (vis(".profil-screen")) return "profil";
    if (vis(".post-screen")) return "post";
    if (vis(".info-screen")) return "info";
    if (vis(".st-tabs")) return "einstellungen";
    if (vis(".main-menu")) return "menue";
    return "sonst";
  });
}

/** Sichtbare, wirklich anklickbare Bedienelemente (das Element unter seiner Mitte gehört dazu). */
function targets(page, scope) {
  return page.evaluate((scope) => {
    const root = scope ? document.querySelector(scope) || document : document;
    const out = [];
    const sel = "button:not([disabled]), [role=button], [role=tab], [role=radio], .ms-card, input, select, .st-switch, summary";
    for (const el of root.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
      const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2));
      const cy = Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2));
      const hit = document.elementFromPoint(cx, cy);
      if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
      if (el.closest("a[href]")) continue; // keine Seiten außerhalb des Spiels öffnen
      out.push({ x: cx, y: cy, tag: el.tagName.toLowerCase(), type: el.getAttribute("type") || "", label: (el.getAttribute("aria-label") || el.textContent || el.className || "").trim().replace(/\s+/g, " ").slice(0, 40) });
    }
    return out;
  }, scope);
}

async function clickSomething(page, scope) {
  const list = await targets(page, scope);
  if (!list.length) { await page.keyboard.press("Escape"); note("taste Escape (nichts klickbar)"); return; }
  const t = pick(list);
  if (t.tag === "input" && (t.type === "text" || t.type === "number" || t.type === "")) {
    await page.mouse.click(t.x, t.y);
    const text = Array.from({ length: 1 + Math.floor(rand() * 7) }, () => pick("ABCDEFGHJKMNPQRSTUVWXYZ23456789 xyzäö-".split(""))).join("");
    await page.keyboard.type(text);
    if (chance(0.5)) await page.keyboard.press("Enter");
    note(`eingabe "${text}" in ${t.label}`);
    return;
  }
  if (t.tag === "input" && t.type === "range") {
    await page.mouse.click(t.x, t.y);
    for (let i = 0, n = Math.floor(rand() * 5); i < n; i++) await page.keyboard.press(chance(0.5) ? "ArrowLeft" : "ArrowRight");
    note(`regler ${t.label}`);
    return;
  }
  if (chance(0.08)) {
    // langes Drücken (Kurzinfo, Halten-zum-Bestätigen)
    await page.mouse.move(t.x, t.y);
    await page.mouse.down();
    await page.waitForTimeout(400 + rand() * 1400);
    await page.mouse.up();
    note(`halten ${t.label}`);
    return;
  }
  await page.mouse.click(t.x, t.y);
  note(`klick ${t.label}`);
}

async function stageRect(page) {
  return page.$eval(".stage", (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, w: b.width, h: b.height }; }).catch(() => null);
}

async function fieldPoint(page) {
  const r = await stageRect(page);
  if (!r) return null;
  return [r.l + rand() * r.w, r.t + rand() * r.h];
}

async function inGame(page) {
  const roll = rand();
  if (roll < 0.28) {
    const k = pick(KEYS);
    await page.keyboard.press(k);
    note(`taste ${JSON.stringify(k)}`);
  } else if (roll < 0.5) {
    const p = await fieldPoint(page);
    if (!p) return;
    await page.mouse.move(p[0], p[1], { steps: 3 });
    if (chance(0.15)) { await page.mouse.click(p[0], p[1], { button: "right" }); note("rechtsklick feld"); }
    else { await page.mouse.click(p[0], p[1], { modifiers: chance(0.1) ? ["Shift"] : [] }); note(`feld ${Math.round(p[0])},${Math.round(p[1])}`); }
  } else if (roll < 0.6) {
    const items = await page.$$eval(".bb-item", (es) => es.map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }).filter(([x, y]) => x > 0 && y > 0 && y < innerHeight));
    const to = await fieldPoint(page);
    if (!items.length || !to) return;
    const from = pick(items);
    await page.mouse.move(from[0], from[1]);
    await page.mouse.down();
    await page.mouse.move(to[0], to[1], { steps: 6 });
    await page.mouse.up();
    note("ziehen bauleiste→feld");
  } else if (roll < 0.82) {
    await clickSomething(page, ".game");
  } else if (roll < 0.88) {
    // Entwicklermenü: Bananen, Runde überspringen, Boss sofort (nur Solo)
    await page.click(".dbg-toggle").catch(() => undefined);
    const btns = await page.$$(".dbg-panel:not([hidden]) .dbg-btn, .dbg-panel:not([hidden]) select");
    if (btns.length) {
      const b = pick(btns);
      if ((await b.evaluate((e) => e.tagName)) === "SELECT") await b.selectOption({ index: Math.floor(rand() * 4) }).catch(() => undefined);
      else await b.click().catch(() => undefined);
      note(`debug ${(await b.textContent().catch(() => "")) || "auswahl"}`);
    }
    await page.click(".dbg-toggle").catch(() => undefined);
  } else if (roll < 0.97) {
    const ms = 300 + rand() * 2500;
    await page.waitForTimeout(ms);
    note(`warten ${Math.round(ms)} ms`);
  } else {
    const v = pick(VIEWS);
    await page.setViewportSize(v);
    note(`ansicht ${v.width}×${v.height}`);
  }
}

async function elsewhere(page) {
  const roll = rand();
  if (roll < 0.8) await clickSomething(page);
  else if (roll < 0.9) { await page.keyboard.press("Escape"); note("taste Escape"); }
  else if (roll < 0.97) { const k = pick(KEYS); await page.keyboard.press(k); note(`taste ${JSON.stringify(k)}`); }
  else { const v = pick(VIEWS); await page.setViewportSize(v); note(`ansicht ${v.width}×${v.height}`); }
}

// ----------------------------------------------------------------------------------------------

ensureShots();
const base = await startGame({ url: opt.url, build: !!opt.build });
await startKoop();
const browser = await launch();
const ctx = await browser.newContext({ viewport: VIEWS[0] });
let page = await ctx.newPage();
watch(page, "soak", log);
const url = base + "?debug=1&unlockall=1";
await page.goto(url);
await page.waitForSelector(".main-menu", { timeout: 20000 });

console.log(`Soak-Test: ${minutes} min, Seed ${seed}, ${url}`);
const t0 = Date.now();
const end = t0 + minutes * 60_000;
let lastReport = t0;
let lastScreen = "", sameSince = Date.now();
let actions = 0;
let errorsSeen = 0;

while (Date.now() < end) {
  let where = "sonst";
  try {
    if (page.isClosed()) { page = await ctx.newPage(); watch(page, "soak", log); await page.goto(url); note("neue Seite"); }
    where = await whereAmI(page);
    screens[where] = (screens[where] || 0) + 1;
    if (where !== lastScreen) { lastScreen = where; sameSince = Date.now(); }
    // Hängt der Affe außerhalb der Partie fest (z. B. Koop-Wartezimmer), lädt er die Seite neu.
    if (!where.startsWith("partie") && Date.now() - sameSince > 120_000) {
      await page.goto(url); note(`neu laden (hing in ${where})`); sameSince = Date.now(); continue;
    }
    if (where === "partie") await inGame(page);
    else await elsewhere(page);
    actions++;
    await page.waitForTimeout(40 + rand() * 160);
  } catch (e) {
    const msg = String(e.message || e).split("\n")[0];
    // Navigation während einer Aktion (neu laden, Bildschirmwechsel) ist kein Fehler des Spiels.
    if (!/Target closed|Execution context was destroyed|navigation|detached|Timeout/i.test(msg)) log.warnings.push(`Werkzeug: ${msg}`);
  }
  if (log.errors.length > errorsSeen) {
    errorsSeen = log.errors.length;
    console.log(`\n!! Fehler nach ${actions} Aktionen (${where}):\n  ${log.errors.at(-1)}\n  letzte Aktionen:\n    ${recent.slice(-12).join("\n    ")}`);
    await page.screenshot({ path: join(SHOTS, `soak-fehler-${errorsSeen}.jpg`), type: "jpeg", quality: 75 }).catch(() => undefined);
  }
  if (Date.now() - lastReport > 60_000) {
    lastReport = Date.now();
    const heap = await page.evaluate(() => (performance.memory ? performance.memory.usedJSHeapSize : 0)).catch(() => 0);
    heapMax = Math.max(heapMax, heap);
    console.log(`  ${Math.round((Date.now() - t0) / 60000)} min · ${actions} Aktionen · jetzt ${where} · Heap ${(heap / 1048576).toFixed(0)} MB · Fehler ${log.errors.length}`);
  }
}

await page.screenshot({ path: join(SHOTS, "soak-ende.jpg"), type: "jpeg", quality: 75 }).catch(() => undefined);
await browser.close();
stopAll();

console.log(`\nSoak-Test beendet: ${actions} Aktionen in ${Math.round((Date.now() - t0) / 60000)} min, Seed ${seed}, größter Heap ${(heapMax / 1048576).toFixed(0)} MB.`);
console.log("Bildschirme:", Object.entries(screens).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", "));
console.log("Aktionen:", Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", "));
const tool = log.warnings.filter((w) => w.startsWith("Werkzeug"));
if (tool.length) console.log(`Hinweise des Werkzeugs (${tool.length}):\n  ` + [...new Set(tool)].slice(0, 10).join("\n  "));
const warn = log.warnings.filter((w) => !w.startsWith("Werkzeug"));
if (warn.length) console.log(`Konsolen-Warnungen (${warn.length}):\n  ` + [...new Set(warn)].slice(0, 15).join("\n  "));
if (log.errors.length) {
  console.log(`Konsolenfehler (${log.errors.length}):\n  ` + [...new Set(log.errors)].slice(0, 20).join("\n  "));
  console.log("Soak-Test NICHT bestanden.");
  process.exit(1);
}
console.log("Soak-Test bestanden: keine Fehler in der Konsole.");

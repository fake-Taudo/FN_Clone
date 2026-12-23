#!/usr/bin/env node
// Bilder der Stilprobe: Hauptmenü (mit Spielstand), Partie mit offenem Turm-Panel und Upgrade-Baum.
//   node tools/ui/stilprobe.mjs --out ordner [--vp ipad-quer,ipad-hoch-app] [--nur menue,partie,baum] [--scale 2] [--lernen] [--build]
//   --lernen: Profil mit Turm-XP und teils gesperrten Upgrades statt „alles frei“
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { args, launch, startGame, stopAll } from "./lib.mjs";
import { dbg, kaufe, neueSeite, partie, setze, testprofil, waehle, M01_SPOTS } from "../../tests/ui/gemeinsam.mjs";

const opt = args(), OUT = resolve(typeof opt.out === "string" ? opt.out : "stilprobe"), S = Number(opt.scale ?? 1);
const VP = (typeof opt.vp === "string" ? opt.vp : "ipad-quer,ipad-hoch-app").split(","), will = (n) => typeof opt.nur !== "string" || opt.nur.split(",").includes(n);
const LERNEN = testprofil({ schemaVersion: 2, turmXp: { T01: 340, T02: 90, T05: 20, T11: 900, T15: 12 }, turmStufen: { T01: [3, 2, 1], T11: [2, 2, 1] } });
const log = { errors: [], warnings: [] };
mkdirSync(OUT, { recursive: true });
const base = await startGame({ build: !!opt.build, port: Number(opt.port ?? 4197) });
const browser = await launch();
const bild = (page, vp, n) => page.screenshot({ path: join(OUT, `${vp}-${n}.png`) });
async function eins(vp) {
  const { ctx, page } = await neueSeite(browser, vp, "stil", log, opt.lernen ? LERNEN : undefined, S);
  if (will("partie") || will("menue")) {
    await partie(page, base, { frei: !opt.lernen }); await dbg(page, "1000", 5).catch(() => {});
    if (will("partie")) for (const [k, p] of [["w", M01_SPOTS.slice(2, 4)], ["r", M01_SPOTS.slice(3, 6)]]) { await setze(page, k, p); await page.keyboard.press("Escape"); }
    const da = await setze(page, "q", M01_SPOTS);
    if (will("partie")) {
      await waehle(page, da);
      await page.waitForTimeout(500); await bild(page, vp, "panel-leer");
      for (const folge of opt.folge ? String(opt.folge).split(",") : ["AAB"]) await kaufe(page, folge);
      await page.waitForTimeout(700); await bild(page, vp, "panel");
    }
  }
  if (will("menue")) {
    await page.goto(base); await page.waitForSelector(".main-menu"); await page.waitForTimeout(1100); await bild(page, vp, "menue");
  }
  if (will("baum")) { await page.goto(base); await page.waitForSelector(".main-menu"); await page.locator(".mm-affen").click(); await page.waitForTimeout(900); await bild(page, vp, "baum"); }
  await ctx.close();
}
try { const q = [...VP]; await Promise.all([0, 1, 2].map(async () => { for (let v; (v = q.shift());) await eins(v).catch((e) => log.errors.push(v + ": " + e.message.split("\n")[0])); })); } finally { await browser.close(); stopAll(); }
console.log(log.errors.length ? "Fehler:\n  " + log.errors.join("\n  ") : "ohne Fehler", "→", OUT);

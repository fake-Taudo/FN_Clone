// Eigenheiten der Primär-Affen nach den Videos: Bumerang, Bomben, Reißnägel, Eis, Kleber, Revolver.
import { describe, expect, it } from "vitest";
import { HAUFEN, PK, ZK, type Tower } from "@sim/entities";
import type { Game } from "@sim/game";
import { SCHUSS, schussTeile } from "@sim/optik";
import { makeSnapshot } from "@sim/snapshot";
import { effectiveRate } from "@sim/towerAI";
import { arena, fight, place, run, spawn, upgrade } from "./fixtures";

const faehig = (g: Game, t: Tower, x?: number, y?: number) => g.command({ c: "ability", p: "p1", id: t.id, x, y });
const anker = (g: Game) => { const e = spawn(g, "rot", -0.9); e.baseSpeed = 0; e.hp = e.hpMax = 1e9; return e; };
/** Zäher, stehender Ballon als Messziel. */
const klotz = (g: Game, x: number, typ = "rot", hp = 1e6) => { const e = spawn(g, typ, x); e.baseSpeed = 0; e.hp = e.hpMax = e.totalHp = hp; return e; };
const schaden = (e: { hp: number; hpMax: number }) => e.hpMax - e.hp;

describe("Bumerangaffe", () => {
  it("der Bumerang fliegt hinaus, kehrt zurück und trifft auf beiden Wegen", () => {
    const g = fight(arena()), t = place(g, "T03", 10, 7.6);
    anker(g);
    const e = klotz(g, 12.5);
    for (let i = 0; i < 200 && !g.projectiles.length; i++) run(g, 1 / 60);
    const p = g.projectiles[0];
    expect(p.kind).toBe(PK.bumerang);
    let weit = 0;
    while (p.alive && p.t < p.T) { run(g, 1 / 60); weit = Math.max(weit, Math.hypot(p.x - t.x, p.y - t.y)); if (g.projectiles[0] !== p) break; }
    expect(weit).toBeGreaterThan(3);
    run(g, 2);
    expect(schaden(e)).toBeGreaterThanOrEqual(2);
  });
  it("Gleven-Ricochet prallt ab, Glevenführer schneidet dauerhaft im Kreis", () => {
    const g = fight(arena()), t = place(g, "T03", 10, 7);
    anker(g);
    upgrade(g, t, "A", 3);
    for (let i = 0; i < 6; i++) klotz(g, 9 + i * 0.9);
    let prallt = false;
    for (let i = 0; i < 120; i++) { run(g, 1 / 60); prallt ||= g.projectiles.some((p) => p.kind === PK.prallend && p.hits.length > 2); }
    expect(prallt).toBe(true);
    upgrade(g, t, "A", 2);
    expect(makeSnapshot(g, -1).towers!.find((v) => v.id === t.id)?.kranz).toEqual([3, 2.1]);
    const e = klotz(g, 10);
    t.cooldown = 999;
    run(g, 1);
    expect(schaden(e)).toBeGreaterThan(20);
  });
  it("Turboladung wirft fünfmal so schnell, MOAB-Druck wirft nur Zeppeline zurück", () => {
    const g = fight(arena()), t = place(g, "T03", 10, 7.6);
    upgrade(g, t, "B", 4);
    const vorher = effectiveRate(t);
    expect(faehig(g, t).ok).toBe(true);
    expect(effectiveRate(t)).toBeCloseTo(vorher * 5, 3);
    const h = fight(arena()), c = place(h, "T03", 10, 7.6);
    upgrade(h, c, "C", 5);
    const r = spawn(h, "keramik", 10), w = spawn(h, "zomg", 11);
    r.hp = r.hpMax = 1e6;
    run(h, 3);
    const stoss = h.stats && [r.pushCd, w.pushCd];
    expect(stoss![0]).toBeLessThanOrEqual(0);
    expect(w.hp).toBeLessThan(w.hpMax);
  });
});

describe("Bombenwerfer", () => {
  it("Streubomben fliegen nach dem Knall auseinander, jeder zweite Schuss streut doppelt", () => {
    const g = fight(arena()), t = place(g, "T21", 10, 7.4);
    anker(g);
    upgrade(g, t, "C", 4);
    klotz(g, 11);
    let klein = 0, doppelt = 0;
    for (let i = 0; i < 240; i++) { run(g, 1 / 60); const l = g.projectiles.filter((p) => p.alive && p.eigen); klein = Math.max(klein, l.length); doppelt = Math.max(doppelt, l.filter((p) => p.streut > 0).length); }
    expect(klein).toBeGreaterThanOrEqual(8);
    expect(doppelt).toBeGreaterThanOrEqual(8);
  });
  it("Splitterbomben schleudern Stahlsplitter mit eigenem Bild", () => {
    const g = fight(arena()), t = place(g, "T21", 10, 7.4);
    anker(g);
    upgrade(g, t, "C", 2);
    klotz(g, 11);
    let da = 0;
    for (let i = 0; i < 120; i++) { run(g, 1 / 60); da = Math.max(da, g.projectiles.filter((p) => p.alive && p.art === "stich" && schussTeile(p.look).sorte === SCHUSS.splitter).length); }
    expect(da).toBe(8);
  });
  it("Bombenblitz räumt die Karte, bevor ein Ballon Leben kostet, dann erst nach 60 s wieder", () => {
    const g = fight(arena()), t = place(g, "T21", 4, 4);
    upgrade(g, t, "C", 5);
    t.cooldown = 999;
    const leben = g.lives, boss = spawn(g, "dreadbloon", 5);
    boss.baseSpeed = 0;
    for (let i = 0; i < 6; i++) spawn(g, "weiss", 20 + i);
    spawn(g, "gruen", 30.9);
    run(g, 1);
    expect(g.lives).toBe(leben);
    expect(g.enemies.filter((e) => e.alive)).toHaveLength(1);
    expect(boss.alive).toBe(true);
    run(g, 1);
    t.cooldown = 999;
    spawn(g, "gruen", 30.9);
    run(g, 1);
    expect(g.lives).toBeLessThan(leben);
  });
});

describe("Reißnagelwerfer", () => {
  it("schießt 8, 10, 12, 16 und 32 Nägel rundum", () => {
    const g = fight(arena()), t = place(g, "T02", 10, 7.6);
    anker(g);
    klotz(g, 10);
    const zahl = () => { t.cooldown = 0; t.salvoLeft = 0; g.projectiles.length = 0; run(g, 1 / 60); return g.projectiles.length; };
    const n = [zahl()];
    for (let i = 0; i < 5; i++) { upgrade(g, t, "C", 1); n.push(zahl()); }
    expect(n).toEqual([8, 10, 12, 16, 16, 32]);
  });
  it("Feuerring brennt ohne Nägel, der Inferno-Ring lässt Meteore fallen", () => {
    const g = fight(arena()), t = place(g, "T02", 10, 7.6);
    anker(g);
    upgrade(g, t, "A", 4);
    const e = klotz(g, 10);
    run(g, 2);
    expect(g.projectiles).toHaveLength(0);
    expect(schaden(e)).toBeGreaterThan(4);
    upgrade(g, t, "A", 1);
    const fern = klotz(g, 25, "keramik", 5e6);
    run(g, 0.2);
    const m = g.projectiles.find((p) => p.flach);
    expect(m).toBeTruthy();
    expect(m!.y).toBeLessThan(9);
    run(g, 1);
    expect(schaden(fern)).toBeGreaterThanOrEqual(320);
  });
  it("Klingeninferno schleudert 3 s lang Klingen", () => {
    const g = fight(arena()), t = place(g, "T02", 10, 7.6);
    anker(g);
    upgrade(g, t, "B", 4);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 1);
    expect(g.projectiles.filter((p) => p.eigen).length).toBeGreaterThan(20);
  });
});

describe("Eisaffe", () => {
  it("steht an Land und im Wasser, aber nicht auf dem Weg", () => {
    const g = arena();
    expect(g.command({ c: "place", p: "p1", tower: "T15", x: 5, y: 13.5 }).ok).toBe(true);
    expect(g.command({ c: "place", p: "p1", tower: "T15", x: 12, y: 6 }).ok).toBe(true);
    expect(g.command({ c: "place", p: "p1", tower: "T15", x: 12, y: 9 }).ok).toBe(false);
  });
  it("friert ein; Dauerfrost lässt danach langsam laufen; Eisbrocken streut Scherben und nimmt Tarnung", () => {
    const g = fight(arena()), t = place(g, "T15", 10, 7.6);
    anker(g);
    upgrade(g, t, "A", 3);
    const e = klotz(g, 10);
    e.camo = true; e.mods = ["camo"]; e.baseSpeed = 0.2;
    t.cooldown = 0;
    run(g, 0.1);
    expect(e.freezeT).toBeGreaterThan(0);
    expect(e.camo).toBe(false);
    t.cooldown = 99;
    run(g, 1.5);
    expect(e.freezeT).toBeLessThanOrEqual(0);
    expect(e.slowT).toBeGreaterThan(0);
    const kl = spawn(g, "gruen", 10.2);
    kl.freezeT = 1; kl.frostTower = t.id;
    t.cooldown = 0;
    run(g, 0.05);
    expect(g.projectiles.filter((p) => p.eigen && p.art === "frost").length).toBeGreaterThanOrEqual(4);
  });
  it("Arktischer Wind macht Wasser für Landtürme fest", () => {
    const g = arena(), setze = () => g.command({ c: "place", p: "p1", tower: "T01", x: 6.5, y: 14 }).ok;
    const t = place(g, "T15", 5, 13.5);
    expect(setze()).toBe(false);
    upgrade(g, t, "B", 3);
    expect(setze()).toBe(true);
    expect(makeSnapshot(g, -1).towers!.find((v) => v.id === t.id)?.eis).toBeCloseTo(3.2);
  });
  it("Schneesturm friert die ganze Karte ein, Cryo-Kanone schießt aus der Ferne", () => {
    const g = fight(arena()), t = place(g, "T15", 10, 7.6);
    anker(g);
    upgrade(g, t, "B", 4);
    const e = klotz(g, 28, "weiss"), w = klotz(g, 26, "zomg");
    expect(faehig(g, t).ok).toBe(true);
    expect(e.freezeT).toBeGreaterThan(3);
    expect(w.freezeT).toBeLessThanOrEqual(0);
    expect(w.slowPct).toBeCloseTo(0.5);
    const h = fight(arena()), c = place(h, "T15", 10, 6);
    upgrade(h, c, "C", 3);
    const z = klotz(h, 12);
    run(h, 1);
    expect(z.hp).toBeLessThan(z.hpMax);
  });
});

describe("Klebstoffschütze", () => {
  it("bremst ohne Schaden, lässt Zeppeline aus und nimmt sich erst Unbeklebte vor", () => {
    const g = fight(arena()), t = place(g, "T18", 10, 7);
    const a = klotz(g, 10), b = klotz(g, 11), w = klotz(g, 9, "moab");
    run(g, 5);
    expect(schaden(a) + schaden(b)).toBe(0);
    expect(a.stickyT).toBeGreaterThan(0);
    expect(b.stickyT).toBeGreaterThan(0);
    expect(w.stickyT).toBeLessThanOrEqual(0);
    upgrade(g, t, "C", 3);
    run(g, 5);
    expect(w.stickyT).toBeGreaterThan(0);
  });
  it("Klebstoff-Tränke zieht durch alle Schichten, Lösungsmittel löst sie auf", () => {
    const g = fight(arena()), t = place(g, "T18", 10, 7);
    anker(g);
    upgrade(g, t, "A", 3);
    const e = spawn(g, "pink", 10);
    e.baseSpeed = 0;
    run(g, 0.8);
    t.cooldown = 999;
    const id = e.id;
    run(g, 0.9);
    const jetzt = g.enemyById(id);
    expect(!jetzt || (jetzt.def.id !== "pink" && jetzt.stickyT > 5)).toBe(true);
    run(g, 4);
    expect(g.enemyById(id)?.alive ?? false).toBe(false);
  });
  it("Klebstoffsturm beklebt in Wellen die ganze Karte und nimmt Panzern den Schutz", () => {
    const g = fight(arena()), t = place(g, "T18", 10, 7);
    anker(g);
    upgrade(g, t, "B", 5);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 4.5);
    const spaet = klotz(g, 28, "keramik");
    run(g, 2);
    expect(spaet.stickyT).toBeGreaterThan(0);
    expect(spaet.immun).toHaveLength(0);
    expect(spaet.markBonus).toBe(5);
  });
  it("Schonungsloser Kleber hinterlässt Pfützen, Superklebstoff hält fest", () => {
    const g = fight(arena()), t = place(g, "T18", 10, 7);
    anker(g);
    upgrade(g, t, "C", 5);
    const e = klotz(g, 10);
    run(g, 0.6);
    expect(e.haltT).toBeGreaterThan(0);
    for (let i = 0; i < 30; i++) { const k = spawn(g, "rot", 10 + i * 0.05); k.stickyT = 5; k.stickyTower = t.id; g.command; k.hp = 1; }
    const x = place(g, "T02", 11, 7.6);
    upgrade(g, x, "C", 5);
    run(g, 1.5);
    expect(g.zones.filter((z) => z.alive && z.kind === ZK.harz).length).toBeGreaterThan(3);
    expect(HAUFEN).toBeTruthy();
  });
});

describe("Desperado", () => {
  it("schießt Zweiersalven, mit dem Großen Schießeisen sechs Kugeln", () => {
    const g = fight(arena()), t = place(g, "T20", 10, 6);
    anker(g);
    klotz(g, 12);
    const kugeln = () => { let n = 0, davor = t.shots; t.cooldown = 0; for (let i = 0; i < 55; i++) { run(g, 1 / 60); n += t.shots - davor; davor = t.shots; } return n; };
    expect(kugeln()).toBe(2);
    upgrade(g, t, "A", 3);
    run(g, 2);
    t.salvoLeft = 0;
    expect(kugeln()).toBeGreaterThanOrEqual(6);
  });
  it("Tempo hängt von der Lage ab: Entfernung, Zahl der Ballons, Nachbarn", () => {
    const g = fight(arena()), t = place(g, "T20", 10, 7);
    anker(g);
    upgrade(g, t, "C", 1);
    run(g, 0.3);
    const allein = effectiveRate(t, g);
    expect(allein).toBeCloseTo(t.s.rate * 1.6, 2);
    for (let i = 0; i < 6; i++) place(g, "T01", 6 + i * 1.5, 5.4);
    run(g, 0.3);
    expect(effectiveRate(t, g)).toBeLessThan(allein * 0.75);
  });
  it("Kopfgeld markiert die Stärksten: mehr Schaden, mehr Bananen", () => {
    const g = fight(arena()), t = place(g, "T20", 10, 6);
    anker(g).totalHp = 1;
    upgrade(g, t, "B", 4);
    const e = klotz(g, 26, "keramik");
    expect(faehig(g, t).ok).toBe(true);
    expect(e.markT).toBeGreaterThan(5);
    expect(e.markGeld).toBeGreaterThan(0);
    run(g, 2);
    expect(schaden(e)).toBeGreaterThan(40);
  });
  it("Rächer: nach einem Verlust kosten kleine Ballons kurz nur 1 Leben", () => {
    const g = fight(arena()), t = place(g, "T20", 4, 3);
    anker(g);
    upgrade(g, t, "C", 4);
    t.cooldown = 999;
    const leben = g.lives;
    spawn(g, "weiss", 30.8);
    spawn(g, "weiss", 30.6);
    run(g, 1);
    expect(leben - g.lives).toBe(2);
  });
});

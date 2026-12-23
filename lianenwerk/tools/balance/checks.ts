// Sanity-Prüfungen aus 8.6, ohne Bots: Einstieg, Wirtschaft, Vollausbau-Kosten, Matrix-Test.
// Genutzt vom Balance-Bericht und von tests/balance.test.ts.
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import { kerneForHull, towerPrice, upgradePrice, type ModId } from "../../packages/sim/src/balance";
import { computeStats } from "../../packages/sim/src/towerStats";
import { generateRound } from "../../packages/sim/src/waves";
import type { DamageType, ModeDef, PathId, TowerDef } from "../../packages/sim/src/types";
import { pickSpots } from "./placement";

const PATHS: PathId[] = ["A", "B", "C"];

// ---------------- Einstiegstest ----------------

export interface EntryResult { mapId: string; seed: number; spent: number; startKerne: number; livesLost: number; ok: boolean }

/**
 * 650 Kerne (Mittel): zwei Schleuder-Späher und das erste Upgrade, danach nichts mehr kaufen.
 * Runde 1–5 müssen ohne Lebensverlust durchlaufen.
 */
export function entryTest(c: Content, mapId: string, seed: number): EntryResult {
  const g = new Game(c, { mapId, modeId: "mittel", runSeed: seed, players: [{ id: "p", name: "Test", farbe: "#fff" }] });
  const start = g.players[0].kerne;
  const def = c.tower.get("T01")!;
  const ids: number[] = [];
  for (const s of pickSpots(g, def, 2)) {
    const r = g.command({ c: "place", p: "p", tower: "T01", x: s.x, y: s.y });
    if (r.ok) ids.push(r.id!);
  }
  if (ids.length) g.command({ c: "upgrade", p: "p", id: ids[0], path: "A" });
  const spent = start - g.players[0].kerne;
  const lives0 = g.lives;
  while (g.round <= 5 && (g.phase === "bau" || g.phase === "kampf")) {
    if (g.phase === "bau") g.command({ c: "start", p: "p" });
    g.tick();
    g.events.length = 0;
  }
  const livesLost = lives0 - g.lives;
  return { mapId, seed, spent, startKerne: start, livesLost, ok: ids.length === 2 && livesLost === 0 };
}

// ---------------- Wirtschaft ----------------

/** Kerne aller Hüllen eines Rostlings samt Kindern (so wie die Sim sie auszahlt). */
function hullTreeKerne(c: Content, id: string, mods: readonly ModId[], mode: ModeDef): number {
  const u = c.units.get(id)!;
  let k = kerneForHull(c, id, mods, mode);
  if (u.kind === "waechter") k += c.balance.waechterPraemie * u.nummer;
  if (u.kind === "boss") k += c.balance.bossPraemie * u.nummer;
  const eliteKids = u.abilities.some((a) => a.typ === "kinderElite");
  for (const ch of u.kinder) {
    const kd = c.units.get(ch.id)!;
    const base = kd.kind === "rostling" && u.kind !== "rostling" ? [] : mods;
    const kidMods = [...new Set([...base, ...(eliteKids ? (["elite"] as ModId[]) : [])])].slice(0, 2);
    k += ch.anzahl * hullTreeKerne(c, ch.id, kidMods, mode);
  }
  return k;
}

/** Verdienbare Kerne bis einschließlich Runde `upTo`: Startkerne plus jede Hülle jeder Runde (8.6 Wirtschaftstest). */
export function earnableKerne(c: Content, mapId: string, modeId: string, upTo: number, seed = 1): number {
  const map = c.map.get(mapId)!;
  const mode = c.mode.get(modeId)!;
  const mapDiff = c.mapDifficulty.get(map.schwierigkeit)!;
  let sum = mode.startKerne;
  for (let r = 1; r <= upTo; r++) {
    const plan = generateRound(c, { map, mode, mapDiff, players: 1, runSeed: seed }, r);
    for (const s of plan.spawns) sum += hullTreeKerne(c, s.unit, s.mods, mode);
  }
  return Math.round(sum);
}

// ---------------- Vollausbau ----------------

export interface BuildCost { tower: string; combo: string; cost: number }

/** Günstigster und teuerster Vollausbau 5/2 je Turm (Modus Mittel). min/max gelten für Kampf- und Hilfstürme, die Plantage hat eigene Preisregeln (Teil 3). */
export function fullBuildCosts(c: Content, modeId = "mittel"): { min: BuildCost; max: BuildCost; perTower: { tower: string; min: number; max: number }[] } {
  const mode = c.mode.get(modeId)!;
  const perTower: { tower: string; min: number; max: number }[] = [];
  let min: BuildCost | null = null, max: BuildCost | null = null;
  for (const def of c.towers) {
    let lo = Infinity, hi = 0;
    for (const main of PATHS) for (const second of PATHS) {
      if (main === second) continue;
      const lv: Record<PathId, number> = { A: 0, B: 0, C: 0 };
      lv[main] = 5; lv[second] = 2;
      let cost = towerPrice(def, mode);
      for (const p of PATHS) for (let k = 1; k <= lv[p]; k++) cost += upgradePrice(c, def, p, k, mode);
      const combo = `${lv.A}${lv.B}${lv.C}`;
      const kampf = !def.angriff.spezial?.plantage;
      if (kampf && (!min || cost < min.cost)) min = { tower: def.id, combo, cost };
      if (kampf && (!max || cost > max.cost)) max = { tower: def.id, combo, cost };
      lo = Math.min(lo, cost); hi = Math.max(hi, cost);
    }
    perTower.push({ tower: def.id, min: lo, max: hi });
  }
  return { min: min!, max: max!, perTower };
}

// ---------------- Matrix-Test ----------------

/** Alle erlaubten Ausbaustände eines Turms (5/2/0-Regel). */
function combos(): Record<PathId, number>[] {
  const out: Record<PathId, number>[] = [];
  for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) for (let c = 0; c <= 5; c++) {
    const lv = [a, b, c];
    if (lv.filter((x) => x > 0).length > 2) continue;
    if (lv.filter((x) => x > 2).length > 1) continue;
    out.push({ A: a, B: b, C: c });
  }
  return out;
}

export interface MatrixRow { gegen: string; tuerme: string[]; ok: boolean }

/**
 * Jede Immunität, Tarnung und Flieger muss von mindestens drei Turmtypen beantwortbar sein:
 * Immunität X — der Turm macht in irgendeinem Ausbaustand Schaden einer anderen Art;
 * Tarnung — Erkennung als Grundwert, per Upgrade oder als Aura; Flieger — trifft Luft.
 */
export function matrixTest(c: Content, min = 3): MatrixRow[] {
  const all = combos();
  const stats = new Map<string, ReturnType<typeof computeStats>[]>();
  for (const def of c.towers) stats.set(def.id, all.map((lv) => computeStats(def, lv)));
  const damaging = (def: TowerDef) => def.angriff.typ !== "aura";
  const immunities = new Set<DamageType>();
  for (const u of c.units.values()) {
    for (const a of u.immun) immunities.add(a);
    for (const ph of u.phasen) for (const a of ph.immun) immunities.add(a);
  }
  const rows: MatrixRow[] = [];
  for (const art of [...immunities].sort()) {
    const ts = c.towers.filter((d) => damaging(d) && stats.get(d.id)!.some((s) => s.art !== art && (s.schaden > 0 || s.status.size > 0 || s.zoneDauer > 0))).map((d) => d.id);
    rows.push({ gegen: `Immunität ${art}`, tuerme: ts, ok: ts.length >= min });
  }
  const camo = c.towers.filter((d) => stats.get(d.id)!.some((s) => s.erkennung || s.buff.erkennung === true)).map((d) => d.id);
  rows.push({ gegen: "Tarnung", tuerme: camo, ok: camo.length >= min });
  const air = c.towers.filter((d) => damaging(d) && stats.get(d.id)!.some((s) => s.trifftLuft)).map((d) => d.id);
  rows.push({ gegen: "Flieger", tuerme: air, ok: air.length >= min });
  return rows;
}

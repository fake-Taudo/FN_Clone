// Gemessene Turmkraft (8.6): Jede erlaubte Ausbaustufe eines Turms schießt je 30 s auf zwei feste Ströme
// von Mess-Ballonsn (dicht mit 100 HP, vereinzelt mit 1.000 HP). Der Schaden pro Sekunde fließt in die Kosten-Nutzen-Rechnung der Bots ein.
// So zählen auch Sonderverhalten (jeder N-te Schuss, Ketten, Zonen …), die eine Formel schlecht schätzt.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import { canUpgradePath } from "../../packages/sim/src/balance";
import type { MapDef, PathId, TowerDef } from "../../packages/sim/src/types";
import { pickSpots } from "./placement";

export const BENCH_SECONDS = 30;
const PATHS: PathId[] = ["A", "B", "C"];

/** Alle nach 5/2/0 erlaubten Ausbaustände (64 Stück). */
export function allLevelCombos(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let a = 0; a <= 5; a++) for (let b = 0; b <= 5; b++) for (let c = 0; c <= 5; c++) {
    const lv = [a, b, c];
    if (lv.filter((x) => x > 0).length > 2 || lv.filter((x) => x > 2).length > 1) continue;
    out.push([a, b, c]);
  }
  return out;
}

export function comboKey(levels: Record<PathId, number> | number[]): string {
  return Array.isArray(levels) ? levels.join("") : `${levels.A}${levels.B}${levels.C}`;
}

/**
 * Feste Messstrecken je Platzierungsart: Stand der Karten M01 und M06 vom 24.12.2026. Sie hängen bewusst nicht an den
 * Spielkarten, sonst würde eine neue Strecke dort die Kaufentscheidungen der Bots auf allen Karten verschieben.
 */
const strecke = (n: string) => JSON.parse(readFileSync(new URL(`./messstrecken/${n}.json`, import.meta.url), "utf8")) as MapDef;
const STRECKEN = { land: strecke("land"), wasser: strecke("wasser") };
export function benchMap(def: TowerDef): string { return STRECKEN[def.platzierung === "wasser" ? "wasser" : "land"].id; }
const mess = new WeakMap<Content, Content>();
/** Inhalte mit den Messstrecken anstelle der Spielkarten. */
export function benchContent(c: Content): Content {
  let m = mess.get(c);
  if (!m) mess.set(c, (m = { ...c, map: new Map([...c.map, ...Object.values(STRECKEN).map((d) => [d.id, d] as const)]) }));
  return m;
}

export interface BenchResult {
  tower: string; combo: string; dps: number; x: number; y: number; range: number;
  /** Schaden/s im dichten Strom (Flächenwirkung) und gegen zähe Einzelziele. */
  strom: number; zaeh: number;
  /** Wegstrecke (Zellen) in Reichweite am Messplatz, zum Umrechnen auf andere Plätze. */
  len: number;
}

/** Messszenarien: dichter Strom (Flächenwirkung zählt) und wenige sehr zähe Ziele (Einzelschaden zählt). */
export const SCENARIOS = {
  /** Alle 0,5 s einer plus alle 4 s ein Pulk aus 6, je 100 HP: bis zu ~350 HP/s Nachschub. */
  strom: { hp: 100, every: 30, pulk: 6, pulkEvery: 240 },
  /** Genau ein unzerstörbares Ziel in Reichweite (wie ein Boss): Schaden/s, solange es in Reichweite ist. */
  zaeh: { hp: 0, every: 0, pulk: 0, pulkEvery: 0 },
} as const;

/** Misst einen Ausbaustand: Mittel aus beiden Szenarien. Unterstützer ohne eigenen Angriff liefern dps 0. */
export function benchTower(c: Content, towerId: string, combo: [number, number, number]): BenchResult {
  const a = benchScenario(c, towerId, combo, SCENARIOS.strom);
  if (c.tower.get(towerId)!.angriff.typ === "aura") return a;
  const b = benchScenario(c, towerId, combo, SCENARIOS.zaeh);
  return { ...a, dps: 0.5 * (a.dps + b.dps), strom: a.dps, zaeh: b.dps };
}

function benchScenario(c: Content, towerId: string, combo: [number, number, number], sc: { hp: number; every: number; pulk: number; pulkEvery: number }): BenchResult {
  const def = c.tower.get(towerId)!;
  const g = new Game(benchContent(c), { mapId: benchMap(def), modeId: "mittel", runSeed: 99, players: [{ id: "b", name: "Bank", farbe: "#fff" }] });
  g.players[0].kerne = 1e9;
  g.lives = 1e15; // durchlaufende Mess-Ballons dürfen die Partie nicht beenden
  const spot = pickSpots(g, def, 1)[0];
  const r = g.command({ c: "place", p: "b", tower: towerId, x: spot.x, y: spot.y });
  if (!r.ok) throw new Error(`Messplatz für ${towerId} ungültig`);
  const t = g.towerById(r.id!)!;
  // Hauptpfad zuerst, damit jeder Zwischenstand erlaubt ist
  const order = PATHS.map((p, i) => ({ p, n: combo[i] })).sort((x, y) => y.n - x.n);
  if (def.held) for (let k = 0; k < combo[0]; k++) g.command({ c: "heldStufe", p: "b", id: t.id });
  else for (const { p, n } of order) for (let k = 0; k < n; k++) {
    if (!canUpgradePath(t.levels, p).ok) throw new Error(`Ausbau ${towerId} ${comboKey(combo)} unmöglich`);
    g.command({ c: "upgrade", p: "b", id: t.id, path: p });
  }
  const res: BenchResult = { tower: towerId, combo: comboKey(combo), dps: 0, strom: 0, zaeh: 0, x: spot.x, y: spot.y, range: t.stats.reichweite, len: pathLenInRange(g, t.x, t.y, Math.min(t.stats.reichweite, 40)) };
  if (def.angriff.typ === "aura") return res;
  g.command({ c: "start", p: "b" });
  g.spawnIdx = g.plan!.spawns.length;
  // Der rote Ballon hat keine Kinder: Treffer zählen nur, solange etwas zu zerstören ist (Überschaden verfällt)
  const unit = c.units.get("rot")!;
  const pr = g.map.paths[0];
  const path = pr.id;
  // Start kurz vor dem ersten Wegstück in Reichweite, damit die Messzeit nicht für die Anreise draufgeht
  const reach = Math.max(t.stats.reichweite, t.stats.auraRadius, 1) + 0.5;
  const tmp = [0, 0, 0];
  let start = 0;
  for (let d = 0; d <= pr.length; d += 0.25) { pr.sample(d, tmp); if ((tmp[0] - t.x) ** 2 + (tmp[1] - t.y) ** 2 <= reach * reach) { start = Math.max(0, d - 1.5); break; } }
  const ticks = BENCH_SECONDS * 60;
  if (!sc.every) {
    // Einzelziel: ein Ziel mit riesiger Hülle läuft durch die Reichweite und wird danach an den Anfang zurückgesetzt
    let exit = pr.length;
    for (let d = pr.length; d >= start; d -= 0.25) { pr.sample(d, tmp); if ((tmp[0] - t.x) ** 2 + (tmp[1] - t.y) ** 2 <= reach * reach) { exit = Math.min(pr.length - 0.3, d + 0.5); break; } }
    const e = g.makeEnemy(unit, [], path, start);
    e.hp = e.hpMax = e.totalHp = 1e9;
    let inRange = 0;
    const r2 = (t.stats.reichweite + e.def.radius) ** 2;
    for (let i = 0; i < ticks; i++) {
      g.tick();
      g.events.length = 0;
      if (!e.alive || g.phase !== "kampf") break;
      if ((e.x - t.x) ** 2 + (e.y - t.y) ** 2 <= r2) inRange++;
      if (e.dist >= exit) e.dist = start;
    }
    res.dps = res.strom = res.zaeh = t.counters.schaden / Math.max(1, inRange / 60);
    return res;
  }
  let sekunden = BENCH_SECONDS;
  for (let i = 0; i < ticks; i++) {
    const n = (i % sc.every === 0 ? 1 : 0) + (sc.pulkEvery && i % sc.pulkEvery === sc.pulkEvery >> 1 ? sc.pulk : 0);
    for (let k = 0; k < n; k++) {
      const e = g.makeEnemy(unit, [], path, start + 0.2 + 0.25 * k);
      e.hp = e.hpMax = e.totalHp = sc.hp;
    }
    g.tick();
    g.events.length = 0;
    // Alles zerstört: Die Runde ist vorbei, gezählt wird nur die gespielte Zeit
    if (g.phase !== "kampf") { sekunden = Math.max(1, (i + 1) / 60); break; }
  }
  res.dps = res.strom = res.zaeh = t.counters.schaden / sekunden;
  return res;
}

/** Wegstrecke aller Wege (Zellen) innerhalb von r um (x, y). */
export function pathLenInRange(g: Game, x: number, y: number, r: number): number {
  const tmp = [0, 0, 0];
  let n = 0;
  for (const p of g.map.paths) for (let d = 0; d <= p.length; d += 0.5) { p.sample(d, tmp); if ((tmp[0] - x) ** 2 + (tmp[1] - y) ** 2 <= r * r) n++; }
  return n * 0.5;
}

/** Prüfsumme der Daten, von denen die Messung abhängt (Cache-Schlüssel). */
export function benchHash(root: string): string {
  const h = createHash("sha1");
  for (const f of ["tools/balance/towerBench.ts", "tools/balance/powerTable.ts", "data/balance.json", "data/enemies.json", "tools/balance/messstrecken/land.json", "tools/balance/messstrecken/wasser.json"]) h.update(readFileSync(root + "/" + f));
  for (const f of ["packages/sim/src/towerAI.ts", "packages/sim/src/combat.ts", "packages/sim/src/projectiles.ts", "packages/sim/src/towerStats.ts"]) h.update(readFileSync(root + "/" + f));
  // Die Plantage kämpft nicht, und die Gruppe eines Turms ist reine Anzeige: beides soll keine neue Messung aller Türme auslösen
  const tuerme = JSON.parse(readFileSync(root + "/data/towers.json", "utf8")) as { tuerme: { kategorie?: string; angriff: { spezial?: { plantage?: unknown } } }[] };
  h.update(JSON.stringify(tuerme.tuerme.filter((t) => !t.angriff.spezial?.plantage).map(({ kategorie: _, ...t }) => t)));
  return h.digest("hex").slice(0, 12);
}

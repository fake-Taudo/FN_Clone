// Karte zur Laufzeit: Wege, Wasser, Hindernisse, Platzierungsregeln (5.5).
import { PathRuntime } from "./path";
import type { MapDef, MapEffectDef, MapEffectType, MapPathDef, PathSectionDef, TowerDef, Vec } from "./types";

export const FIELD_W = 32;
export const FIELD_H = 18;
/** Halbe Wegbreite für die Bauregeln, in Zellen; eine Karte mit `wegBreite` hat ihre eigene (`MapRuntime.wegHalb`). */
export const PATH_HALF_WIDTH = 0.55;
export const FOOTPRINT: Record<TowerDef["fussabdruck"], number> = { klein: 0.45, mittel: 0.6, gross: 0.8 };
export const HEART_RADIUS = 1.5;
/** Abstand zur Wasserkante auf den gemalten Karten (mit `fassung`), in Zellen. */
const UFER = 0.3;
/** Kartenregeln (Karteneffekte), die die Simulation kennt (10.3). */
export const KNOWN_MAP_EFFECTS: MapEffectType[] = ["regen", "nebel", "schneesturm", "hitzewelle", "sturmwellen", "lavafluss", "gezeiten", "magnetkran", "leuchtturm", "laternen", "alarm"];
/** Teleport-Dauer: so lange sind Ballons zwischen den Portalen unsichtbar und unangreifbar. */
export const PORTAL_TIME = 0.4;

/** Zustand eines zyklischen Kartenereignisses: 0 Ruhe, 1 Vorlauf (Warnung, steigendes Wasser), 2 aktiv, 3 Nachlauf. */
export interface CycleState { state: 0 | 1 | 2 | 3; k: number; n: number }

/** Zeitfenster eines Ereignisses (Sekunden), oder null für dauerhafte Regeln. */
export function effectTiming(e: MapEffectDef): { zyklus: number; dauer: number; vor: number; nach: number } | null {
  switch (e.typ) {
    case "gezeiten": return { zyklus: e.zyklus, dauer: e.flut, vor: e.wechsel, nach: e.wechsel };
    case "leuchtturm": return { zyklus: e.zyklus, dauer: e.dauer, vor: 0, nach: 0 };
    case "laternen": case "alarm": return null;
    default: return { zyklus: e.zyklus, dauer: e.dauer, vor: e.warnung, nach: 0 };
  }
}

/**
 * Wo steht ein Ereignis zur Karten-Uhr `mapT`? Das aktive Fenster liegt am Ende jedes Zyklus,
 * damit die erste Partie-Minute ruhig bleibt und jede Aktivierung vorher angekündigt wird.
 */
export function cycleAt(mapT: number, zyklus: number, dauer: number, vor = 0, nach = 0): CycleState {
  const n = Math.floor(mapT / zyklus);
  const ph = mapT - n * zyklus;
  const aEnd = zyklus - nach, aStart = aEnd - dauer, wStart = aStart - vor;
  if (ph >= aEnd) return { state: 3, k: nach > 0 ? (ph - aEnd) / nach : 1, n };
  if (ph >= aStart) return { state: 2, k: (ph - aStart) / dauer, n };
  if (ph >= wStart) return { state: 1, k: vor > 0 ? (ph - wStart) / vor : 1, n };
  return { state: 0, k: wStart > 0 ? ph / wStart : 0, n };
}

export function effectCycle(e: MapEffectDef, mapT: number): CycleState | null {
  const tm = effectTiming(e);
  return tm ? cycleAt(mapT, tm.zyklus, tm.dauer, tm.vor, tm.nach) : null;
}

export const PLACE_REASONS = ["weg", "turm", "hindernis", "deko", "rand", "wasser", "land", "herzbaum", "kerne", "gelaende", "max", "held", "bereich", "aufWeg"] as const;
export type PlaceReason = (typeof PLACE_REASONS)[number];


export interface Blocker {
  x: number; y: number; r: number;
  /** Radius, in dem Wasser zu Eis wird (Arktischer Wind). */
  eis?: number;
  /** Ponton oder Tragbarer See: kein Hindernis, sondern anderer Untergrund. */
  flaeche?: { art: "land" | "wasser"; r: number };
}
/** So weit darf ein Turm über den Rand eines Pontons oder Sees ragen. */
const UEBERSTAND = 0.12;

export class MapRuntime {
  readonly def: MapDef;
  readonly paths: PathRuntime[];
  readonly pathById: Map<string, PathRuntime>;
  readonly wayById: Map<string, MapPathDef>;
  /** Halbe Wegbreite dieser Karte: so nah an der Wegmitte darf nichts stehen. */
  readonly wegHalb: number;
  private restCache = new Map<string, number>();
  /** Wegabschnitte je Weg, nach `von` sortiert. */
  readonly sections = new Map<string, PathSectionDef[]>();
  /** Spawn-Wege (Wege, die weder Abzweigung noch Portal-Ausgang sind). */
  readonly spawns: string[];

  constructor(def: MapDef) {
    this.def = def;
    this.wegHalb = def.wegBreite ? def.wegBreite / 2 : PATH_HALF_WIDTH;
    this.paths = def.wege.map((w) => new PathRuntime(w.id, w.punkte));
    this.pathById = new Map(this.paths.map((p) => [p.id, p]));
    this.wayById = new Map(def.wege.map((w) => [w.id, w]));
    for (const w of def.wege) if (w.abschnitte && w.abschnitte.length) this.sections.set(w.id, w.abschnitte.slice().sort((a, b) => a.von - b.von));
    this.spawns = spawnPathIds(def);
  }

  /** Wegabschnitt an (Weg, Abstand) oder null. */
  sectionAt(pathId: string, dist: number): PathSectionDef | null {
    const list = this.sections.get(pathId);
    if (!list) return null;
    for (const s of list) { if (dist < s.von) return null; if (dist <= s.bis) return s; }
    return null;
  }

  /** Liegt diese Stelle in einem hohlen Baumstamm? Dort lässt sich nichts ablegen und nichts treffen. */
  imTunnel(pathId: string, dist: number): boolean { return this.sections.size > 0 && this.sectionAt(pathId, dist)?.art === "tunnel"; }

  /** Erste Kartenregel dieses Typs oder null. */
  effect<T extends MapEffectType>(typ: T): Extract<MapEffectDef, { typ: T }> | null {
    for (const e of this.def.karteneffekte) if (e.typ === typ) return e as Extract<MapEffectDef, { typ: T }>;
    return null;
  }

  /** Bonus einer Sonderplatte und Erkennung durch Laternen an einer Turmposition. */
  towerBonus(x: number, y: number): { rate: number; range: number; detect: boolean } {
    let rate = 1, range = 0, detect = false;
    for (const p of this.def.sonderplatten || []) {
      if (Math.hypot(x - p.position[0], y - p.position[1]) > p.radius) continue;
      if (p.art === "leuchtplatte") rate = 1.1;
      else range = 1;
    }
    const lt = this.effect("laternen");
    if (lt) for (const [lx, ly] of lt.positionen) if (Math.hypot(x - lx, y - ly) <= lt.radius) detect = true;
    return { rate, range, detect };
  }

  /**
   * Weg-Rest bis zum Herzbaum ab (Weg, Abstand). Folgt Mündungen; bei Weichen zählt die kürzeste Abzweigung.
   * Wird für den Zielmodus „Erster“ und für Minen „weit vorn“ gebraucht.
   */
  remaining(pathId: string, dist: number, depth = 0): number {
    const p = this.pathById.get(pathId)!;
    const w = this.wayById.get(pathId)!;
    if (depth > 8) return p.length - dist;
    if (w.weichen) {
      for (const wb of w.weichen) {
        if (dist < wb.bei) {
          let best = Infinity;
          for (const z of wb.ziele) best = Math.min(best, z === pathId ? p.length - wb.bei + this.tail(pathId, depth + 1) : this.remaining(z, 0, depth + 1));
          return wb.bei - dist + best;
        }
      }
    }
    return p.length - dist + this.tail(pathId, depth + 1);
  }

  private tail(pathId: string, depth: number): number {
    const key = pathId;
    const hit = this.restCache.get(key);
    if (hit !== undefined) return hit;
    const w = this.wayById.get(pathId)!;
    const v = w.muendetIn && this.pathById.has(w.muendetIn.weg) ? this.remaining(w.muendetIn.weg, w.muendetIn.bei, depth) : 0;
    this.restCache.set(key, v);
    return v;
  }

  /** Wasser nach der Gerade/ungerade-Regel: Flächen in Flächen sind Inseln. */
  isWater(x: number, y: number): boolean {
    let inside = false;
    for (const poly of this.def.wasser) if (pointInPoly(x, y, poly)) inside = !inside;
    return inside;
  }

  /** Näher als UFER an der Wasserkante? Dort stünden Landtürme mit den Füßen im Wasser und Boote auf dem Gras. */
  private amUfer(x: number, y: number, water: boolean): boolean {
    for (let i = 0; i < 8; i++) if (this.isWater(x + Math.cos((i * Math.PI) / 4) * UFER, y + Math.sin((i * Math.PI) / 4) * UFER) !== water) return true;
    return false;
  }

  /** Näher als `r` am Herzbaum? Karten, deren Weg aus dem Bild führt, haben keinen. */
  amBaum(x: number, y: number, r: number): boolean {
    const b = this.def.herzbaum;
    return !!b && Math.hypot(x - b[0], y - b[1]) < r;
  }

  /** Liegt der Punkt in einer unbebaubaren Fläche (Lava, Abgrund …)? */
  isBlocked(x: number, y: number): boolean {
    for (const a of this.def.sperrflaechen || []) if (pointInPoly(x, y, a.punkte)) return true;
    return false;
  }

  pathDistance(x: number, y: number): number {
    let best = Infinity;
    for (const p of this.paths) best = Math.min(best, p.distanceTo(x, y));
    return best;
  }

  /**
   * Prüft eine Platzierung. `blockers` = Türme (Mittelpunkt + Fußabdruck),
   * `removed` = Ids bereits entfernter Hindernisse.
   */
  checkPlacement(t: TowerDef, x: number, y: number, towers: readonly Blocker[], removed: ReadonlySet<string>): PlaceReason | null {
    const r = FOOTPRINT[t.fussabdruck];
    if (x - r < 0.1 || y - r < 0.1 || x + r > FIELD_W - 0.1 || y + r > FIELD_H - 0.1) return "rand";
    if (this.amBaum(x, y, HEART_RADIUS + r)) return "herzbaum";
    if (this.pathDistance(x, y) < this.wegHalb + r) return "weg";
    for (const o of this.def.hindernisse) {
      if (removed.has(o.id)) continue;
      if (Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + r) return "hindernis";
    }
    for (const d of this.def.deko) {
      if (!d.kollision) continue;
      if (Math.hypot(x - d.position[0], y - d.position[1]) < d.groesse * 0.55 + r) return "deko";
    }
    if (this.isBlocked(x, y)) return "gelaende";
    const water = this.isWater(x, y);
    const ufer = !!this.def.fassung && this.def.wasser.length > 0 && this.amUfer(x, y, water);
    // Ponton und See: Wer ganz darauf steht, steht auf ihrem Untergrund; halb darauf geht nicht
    let grund: "land" | "wasser" | null = null;
    for (const b of towers) if (b.flaeche) {
      const d = Math.hypot(x - b.x, y - b.y);
      if (d + r <= b.flaeche.r + UEBERSTAND) grund = b.flaeche.art;
      else if (d < b.flaeche.r + r * 0.7) return "turm";
    }
    if (t.platzierung === "land" && grund !== "land" && (grund === "wasser" || water || ufer) && !towers.some((b) => b.eis && Math.hypot(x - b.x, y - b.y) <= b.eis)) return "land";
    if (t.platzierung === "wasser" && grund !== "wasser" && (grund === "land" || !water || ufer)) return "wasser";
    for (const b of towers) {
      if (!b.flaeche && Math.hypot(x - b.x, y - b.y) < b.r + r - 1e-6) return "turm";
    }
    return null;
  }
}

/** Wo ein durchgekommener Ballon Leben kostet: am Herzbaum oder dort, wo der Weg das Feld verlässt (gut sichtbar im Feld). */
export function zielOrt(def: MapDef): Vec {
  if (def.herzbaum) return def.herzbaum;
  const p = def.wege.filter((w) => !w.muendetIn).pop()!.punkte, [x, y] = p[p.length - 1];
  return [Math.max(1.6, Math.min(FIELD_W - 1.6, x)), Math.max(1.8, Math.min(FIELD_H - 1, y))];
}

/** Wege, auf denen Ballons erscheinen: weder Ziel einer Weiche noch Ausgang eines Portals. */
export function spawnPathIds(map: MapDef): string[] {
  const targets = new Set<string>();
  for (const w of map.wege) {
    for (const s of w.weichen || []) for (const z of s.ziele) if (z !== w.id) targets.add(z);
    if (w.muendetIn?.portal) targets.add(w.muendetIn.weg);
  }
  const spawns = map.wege.filter((w) => !targets.has(w.id)).map((w) => w.id);
  return spawns.length ? spawns : [map.wege[0].id];
}

/** Wege, die zum Hauptweg zählen (10.1: Summe der Hauptwege): Spawn-Wege und Portal-Ausgänge, keine Abzweigungen. */
export function mainPathIds(map: MapDef): string[] {
  const branch = new Set<string>();
  for (const w of map.wege) for (const s of w.weichen || []) for (const z of s.ziele) if (z !== w.id) branch.add(z);
  return map.wege.filter((w) => !branch.has(w.id)).map((w) => w.id);
}

/** Genauigkeit einer Platzierung: feiner als ein Bildpunkt, damit Türme frei stehen; rund, damit Spielstände und Koop kurze Zahlen haben. */
export function genau(v: number): number { return Math.round(v * 128) / 128; }

export function pointInPoly(x: number, y: number, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

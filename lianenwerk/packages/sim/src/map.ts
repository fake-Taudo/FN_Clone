// Karte zur Laufzeit: Wege, Wasser, Hindernisse, Platzierungsregeln (5.5).
import { PathRuntime } from "./path";
import type { MapDef, TowerDef, Vec } from "./types";

export const FIELD_W = 32;
export const FIELD_H = 18;
export const PATH_HALF_WIDTH = 0.55;
export const FOOTPRINT: Record<TowerDef["fussabdruck"], number> = { klein: 0.45, mittel: 0.6, gross: 0.8 };
export const HEART_RADIUS = 1.5;
export const SNAP = 0.25;
/** Kartenregeln (Karteneffekte), die die Simulation kennt. Wächst mit Phase 4. */
export const KNOWN_MAP_EFFECTS: string[] = [];

export type PlaceReason = "weg" | "turm" | "hindernis" | "deko" | "rand" | "wasser" | "land" | "herzbaum" | "kerne";

export const PLACE_TEXT: Record<PlaceReason, string> = {
  weg: "Hier ist der Weg im Weg. Stell den Turm etwas daneben.",
  turm: "Zu nah an einem anderen Turm.",
  hindernis: "Da steht noch etwas. Räum es erst weg.",
  deko: "Hier wächst schon etwas. Such dir einen freien Platz.",
  rand: "So nah am Rand passt der Turm nicht hin.",
  wasser: "Nur auf Wasser.",
  land: "Nur an Land.",
  herzbaum: "Der Herzbaum braucht seinen Platz.",
  kerne: "Nicht genug Kerne.",
};

export interface Blocker { x: number; y: number; r: number }

export class MapRuntime {
  readonly def: MapDef;
  readonly paths: PathRuntime[];
  readonly pathById: Map<string, PathRuntime>;
  /** Abstand zum Herzbaum entlang des Weges ab Pfadende (für Wege, die in andere münden). */
  readonly tailLength: Map<string, number>;

  constructor(def: MapDef) {
    this.def = def;
    this.paths = def.wege.map((w) => new PathRuntime(w.id, w.punkte));
    this.pathById = new Map(this.paths.map((p) => [p.id, p]));
    this.tailLength = new Map();
    for (const w of def.wege) {
      // Weg, der in einen anderen mündet: Restlänge = Länge des Zielwegs ab Mündung
      let tail = 0;
      let cur = w;
      const seen = new Set<string>();
      while (cur.muendetIn && !seen.has(cur.id)) {
        seen.add(cur.id);
        const target = def.wege.find((x) => x.id === cur.muendetIn!.weg);
        const tp = target && this.pathById.get(target.id);
        if (!target || !tp) break;
        tail += tp.length - cur.muendetIn.bei;
        cur = target;
      }
      this.tailLength.set(w.id, tail);
    }
  }

  /** Weg-Rest bis zum Herzbaum (für Zielmodus „Erster“). */
  remaining(pathId: string, dist: number): number {
    const p = this.pathById.get(pathId)!;
    return p.length - dist + (this.tailLength.get(pathId) || 0);
  }

  isWater(x: number, y: number): boolean {
    for (const poly of this.def.wasser) if (pointInPoly(x, y, poly)) return true;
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
    const [hx, hy] = this.def.herzbaum;
    if (Math.hypot(x - hx, y - hy) < HEART_RADIUS + r) return "herzbaum";
    if (this.pathDistance(x, y) < PATH_HALF_WIDTH + r) return "weg";
    for (const o of this.def.hindernisse) {
      if (removed.has(o.id)) continue;
      if (Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + r) return "hindernis";
    }
    for (const d of this.def.deko) {
      if (!d.kollision) continue;
      if (Math.hypot(x - d.position[0], y - d.position[1]) < d.groesse * 0.55 + r) return "deko";
    }
    const water = this.isWater(x, y);
    if (t.platzierung === "land" && water) return "land";
    if (t.platzierung === "wasser" && !water) return "wasser";
    for (const b of towers) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + r - 1e-6) return "turm";
    }
    return null;
  }
}

export function snap(v: number): number { return Math.round(v / SNAP) * SNAP; }

export function pointInPoly(x: number, y: number, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

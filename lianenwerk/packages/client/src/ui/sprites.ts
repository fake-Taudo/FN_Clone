// Kleine Bilder von Rostlingen und Türmen als Daten-URL (zwischengespeichert), für HUD, Werkbuch und Statistik.
import type { Content } from "@sim/content";
import type { PathId, TowerDef } from "@sim/types";
import { drawEnemy } from "../render/enemyArt";
import { drawTowerIcon } from "../render/towerArt";
import { CELL } from "../render/art";

const enemyCache = new Map<string, string>();
const towerCache = new Map<string, string>();

/** Rostling, Wächter oder Boss (72 × 72). */
export function enemyIconUrl(c: Content, id: string, px = 72): string {
  const key = id + ":" + px;
  let url = enemyCache.get(key);
  if (url) return url;
  const u = c.units.get(id);
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const cc = cv.getContext("2d")!;
  if (u) {
    const optik = u.kind === "rostling" ? c.enemy.get(id)!.optik : u.kind === "waechter" ? c.guardians.find((g) => g.id === id)!.optik : c.bosses.find((b) => b.id === id)!.optik;
    const size = u.radius * CELL;
    const sc = px / (size * 4.2);
    cc.setTransform(sc, 0, 0, sc, px / 2, px * 0.64);
    drawEnemy(cc, { id, form: optik.form, color: optik.farbe, size, flying: u.fliegend, kind: u.kind }, 0);
  }
  url = cv.toDataURL();
  enemyCache.set(key, url);
  return url;
}

/** Turm mit Stufen (Standard: Grundform), quadratisch. */
export function towerIconUrl(def: TowerDef, px = 128, levels: Record<PathId, number> = { A: 0, B: 0, C: 0 }): string {
  const key = `${def.id}:${px}:${levels.A}${levels.B}${levels.C}`;
  let url = towerCache.get(key);
  if (url) return url;
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  drawTowerIcon(cv.getContext("2d")!, def, px, levels);
  url = cv.toDataURL();
  towerCache.set(key, url);
  return url;
}

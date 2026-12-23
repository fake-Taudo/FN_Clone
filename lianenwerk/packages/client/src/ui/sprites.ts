// Kleine Bilder von Ballons, Zeppelinen und Türmen als Daten-URL (zwischengespeichert), für HUD, Werkbuch und Statistik.
import type { Content } from "@sim/content";
import type { PathId, TowerDef } from "@sim/types";
import { drawEnemyIcon, lookFor } from "../render/enemyArt";
import { drawBalloonChip } from "../render/balloonArt";
import { CELL } from "../render/art";
import { affenbild, ausbauKey, ausbauVon } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";

const enemyCache = new Map<string, string>();

/** Ballon, Wächter-Zeppelin oder Luftschiff (72 × 72). */
export function enemyIconUrl(c: Content, id: string, px = 72): string {
  const key = id + ":" + px;
  let url = enemyCache.get(key);
  if (url) return url;
  const u = c.units.get(id);
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const cc = cv.getContext("2d")!;
  if (u) {
    cc.lineJoin = "round"; cc.lineCap = "round";
    drawEnemyIcon(cc, lookFor(c, u, u.radius * CELL), px, { detail: px >= 48 });
  }
  url = cv.toDataURL();
  enemyCache.set(key, url);
  return url;
}

const chipCache = new Map<string, string>();

/**
 * Kleiner Ballon in Außenfarbe und Muster ohne Leine (Rundenvorschau, Schichtenleiter; 5.2 Punkt 4–5).
 * Zeppeline und Luftschiffe bekommen ihr normales Symbol.
 */
export function balloonChipUrl(c: Content, id: string, px = 48, cb = false): string {
  const e = c.enemy.get(id);
  if (!e) return enemyIconUrl(c, id, px);
  const key = id + ":" + px + (cb ? ":cb" : "");
  let url = chipCache.get(key);
  if (url) return url;
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const cc = cv.getContext("2d")!;
  cc.lineJoin = "round"; cc.lineCap = "round";
  const r = px * 0.36;
  drawBalloonChip(cc, px / 2, px * 0.43, r, e.optik.farbe, e.optik.muster, cb);
  url = cv.toDataURL();
  chipCache.set(key, url);
  return url;
}

/** Turmbild für Leiste, Panel und Fähigkeiten, auf Wunsch mit gekauften Upgrades. */
export function turmFigur(def: TowerDef, levels?: Record<PathId, number>): HTMLImageElement {
  const el = document.createElement("img");
  el.className = "affe"; el.alt = ""; el.draggable = false; el.src = towerIconUrl(def, levels);
  return el;
}

/** Bildadresse eines Turms (Standard: Grundform). */
export function towerIconUrl(def: TowerDef, levels?: Record<PathId, number>): string {
  const a = ausbauVon(def, levels);
  return bildAdresse(ausbauKey(def.id, a), () => affenbild(def.id, a));
}

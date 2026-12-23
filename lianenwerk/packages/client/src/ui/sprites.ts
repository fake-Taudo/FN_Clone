// Kleine Bilder von Ballons, Zeppelinen und Türmen als Daten-URL (zwischengespeichert), für HUD, Werkbuch und Statistik.
import type { Content } from "@sim/content";
import type { PathId, TowerDef } from "@sim/types";
import { drawEnemyIcon, lookFor } from "../render/enemyArt";
import { drawBalloonChip } from "../render/balloonArt";
import { drawTowerIcon } from "../render/towerArt";
import { CELL } from "../render/art";
import { affenbild, hatAffenbild } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";

const enemyCache = new Map<string, string>();
const towerCache = new Map<string, string>();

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

const figurCache = new Map<string, HTMLCanvasElement>();

/** Eigenes Canvas mit der ganzen Figur (Bauleiste, Panel, Fähigkeiten). Gemessen wird je Turm und Stufe nur einmal. */
export function turmBild(def: TowerDef, px = 160, levels: Record<PathId, number> = { A: 0, B: 0, C: 0 }): HTMLCanvasElement {
  const key = `${def.id}:${px}:${levels.A}${levels.B}${levels.C}`;
  let vorlage = figurCache.get(key);
  if (!vorlage) {
    vorlage = ganzeFigur(def, px, levels);
    if (figurCache.size >= 96) figurCache.delete(figurCache.keys().next().value!);
    figurCache.set(key, vorlage);
  }
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  cv.getContext("2d")!.drawImage(vorlage, 0, 0);
  return cv;
}

/** Ganze Figur ohne abgeschnittene Hüte: auf größerer Fläche zeichnen, Umriss messen, eingepasst übertragen. */
function ganzeFigur(def: TowerDef, px: number, levels: Record<PathId, number>): HTMLCanvasElement {
  const gross = document.createElement("canvas"), n = 192, rand = 96, w = gross.width = gross.height = n + 2 * rand;
  const g = gross.getContext("2d", { willReadFrequently: true })!;
  g.translate(rand, rand);
  drawTowerIcon(g, def, n, levels);
  const d = g.getImageData(0, 0, w, w).data;
  let x0 = w, y0 = w, x1 = 0, y1 = 0;
  for (let y = 0; y < w; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const bw = x1 - x0 + 4, bh = y1 - y0 + 4, k = Math.min((px * 0.96) / bw, (px * 0.96) / bh);
  const c = cv.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  c.drawImage(gross, x0 - 2, y0 - 2, bw, bh, (px - bw * k) / 2, px - bh * k - px * 0.02, bw * k, bh * k);
  return cv;
}

/** Turmbild für Leiste, Panel und Fähigkeiten: neue Zeichnung, sonst die alte Figur als Canvas. */
export function turmFigur(def: TowerDef, px = 160, levels?: Record<PathId, number>): HTMLElement {
  if (!hatAffenbild(def.id)) return turmBild(def, px, levels);
  const el = document.createElement("img");
  el.className = "affe"; el.alt = ""; el.draggable = false; el.src = bildAdresse("affe:" + def.id, () => affenbild(def.id));
  return el;
}

/** Turm mit Stufen (Standard: Grundform), quadratisch, als Bildadresse. */
export function towerIconUrl(def: TowerDef, px = 128, levels: Record<PathId, number> = { A: 0, B: 0, C: 0 }): string {
  if (hatAffenbild(def.id)) return bildAdresse("affe:" + def.id, () => affenbild(def.id));
  const key = `${def.id}:${px}:${levels.A}${levels.B}${levels.C}`;
  let url = towerCache.get(key);
  if (url) return url;
  url = ganzeFigur(def, px, levels).toDataURL();
  towerCache.set(key, url);
  return url;
}

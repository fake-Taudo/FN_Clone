// Kleine Bilder von Ballons, Luftschiffen, Bossen und Türmen als Daten-URL (zwischengespeichert), für HUD, Werkbuch und Statistik.
import type { Content } from "@sim/content";
import type { ModId, PathId, TowerDef } from "@sim/types";
import { drawEnemyIcon, lookFor, modBits } from "../render/enemyArt";
import { drawBalloonChip } from "../render/balloonArt";
import { CELL } from "../render/art";
import { affenbild, ausbauKey, ausbauVon } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";

const enemyCache = new Map<string, string>();

const lagen = new Map<string, { s: number; x: number; y: number }>();
/** Luftschiffe und Bosse haben Flossen, Zungen und Wind in jeder Länge: einmal klein zeichnen, ausmessen und so einpassen, dass nichts abgeschnitten wird. */
function lageVon(key: string, look: ReturnType<typeof lookFor>, opts: Parameters<typeof drawEnemyIcon>[3]): { s: number; x: number; y: number } {
  let l = lagen.get(key);
  if (l) return l;
  const n = 128, s = 0.55, cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const cc = cv.getContext("2d", { willReadFrequently: true })!;
  cc.lineJoin = "round"; cc.lineCap = "round";
  drawEnemyIcon(cc, look, n, opts, { s, x: 0, y: 0 });
  const d = cc.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = 0, y1 = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 70) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  const g = Math.max(x1 - x0, y1 - y0) / n, f = g > 0 ? 0.96 / g : 1;
  l = { s: s * f, x: -((x0 + x1) / 2 / n - 0.5) * f, y: -((y0 + y1) / 2 / n - 0.5) * f };
  lagen.set(key, l);
  return l;
}

/** Ballon, Luftschiff oder Boss (72 × 72), auf Wunsch mit Zusätzen und Boss-Stufe. */
export function enemyIconUrl(c: Content, id: string, px = 72, mods: readonly ModId[] = [], stufe = 1): string {
  const key = [id, px, mods.join("+"), stufe].join(":");
  let url = enemyCache.get(key);
  if (url) return url;
  const u = c.units.get(id);
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const cc = cv.getContext("2d")!;
  if (u) {
    cc.lineJoin = "round"; cc.lineCap = "round";
    const look = lookFor(c, u, u.radius * CELL * 2.2), opts = { detail: px >= 48, mods: modBits(mods), stufe };
    drawEnemyIcon(cc, look, px, opts, u.kind === "ballon" ? undefined : lageVon(id + ":" + stufe, look, opts));
  }
  url = cv.toDataURL();
  enemyCache.set(key, url);
  return url;
}

const chipCache = new Map<string, string>();

/** Kleiner Ballon in Farbe, Muster und mit Zusätzen (Rundenvorschau, Schichtenleiter); Luftschiffe bekommen ihr normales Symbol. */
export function balloonChipUrl(c: Content, id: string, px = 48, cb = false, mods: readonly ModId[] = []): string {
  const u = c.units.get(id);
  if (!u || u.kind !== "ballon") return enemyIconUrl(c, id, px, mods);
  const key = [id, px, cb ? "cb" : "", mods.join("+")].join(":");
  let url = chipCache.get(key);
  if (url) return url;
  const cv = document.createElement("canvas");
  cv.width = cv.height = px;
  const cc = cv.getContext("2d")!;
  cc.lineJoin = "round"; cc.lineCap = "round";
  drawBalloonChip(cc, lookFor(c, u, u.radius * CELL * 2.2), px, { cb, mods: modBits(mods) });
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

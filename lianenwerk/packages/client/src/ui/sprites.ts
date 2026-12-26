// Kleine Bilder von Ballons, Luftschiffen, Bossen und Türmen als Daten-URL (zwischengespeichert), für HUD, Werkbuch und Statistik.
import type { Content } from "@sim/content";
import type { ModId, PathId, TowerDef } from "@sim/types";
import { drawEnemyIcon, lookFor, modBits } from "../render/enemyArt";
import { drawBalloonChip } from "../render/balloonArt";
import { CELL } from "../render/art";
import { affenbild, ausbauKey, ausbauVon } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";

const enemyCache = new Map<string, string>();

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
    drawEnemyIcon(cc, lookFor(c, u, u.radius * CELL * 2.2), px, { detail: px >= 48, mods: modBits(mods), stufe });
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

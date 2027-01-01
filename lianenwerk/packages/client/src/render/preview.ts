// Vorschaubilder der Karten (10.1): mit denselben Zeichenfunktionen wie im Spiel gerendert, nicht gemalt.
import type { MapDef } from "@sim/types";
import { MapRuntime } from "@sim/map";
import { CELL, WORLD_H, WORLD_W } from "./art";
import { drawHeartTree, drawSzene } from "./worldArt";
import { szeneVon, szenenFiguren } from "./map/szene";
import { neuerMaler } from "./map/szene/malkasten";

const cache = new Map<string, string>();

/** Vorschaubild als Bild-Adresse (JPEG), `width` in Bildpunkten. Wird je Karte und Breite zwischengespeichert. */
export function mapPreview(def: MapDef, width: number): string {
  const key = `${def.id}:${width}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const k = width / WORLD_W;
  const cv = document.createElement("canvas");
  cv.width = Math.round(width);
  cv.height = Math.round(WORLD_H * k);
  const c = cv.getContext("2d", { alpha: false })!;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.lineJoin = "round";
  c.lineCap = "round";
  const rt = new MapRuntime(def);
  const szene = szeneVon(def), A = { x0: 0, y0: 0, x1: WORLD_W, y1: WORLD_H }, L = { c, t: 2.6, def, A };
  // Hohe Deko und Herzbaum wie im Spiel nach y sortiert
  const items: { y: number; draw: () => void }[] = [];
  drawSzene(c, rt, k);
  szene.boden?.(L);
  const m = neuerMaler(c, k, A);
  for (const f of szenenFiguren(def)) items.push({ y: f.y, draw: () => f.male(c, m) });
  const baum = def.herzbaum;
  if (baum) items.push({ y: baum[1] * CELL, draw: () => drawHeartTree(c, baum[0] * CELL, baum[1] * CELL, 0, 0, 1) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  szene.oben?.(L);
  const url = cv.toDataURL("image/jpeg", 0.86);
  cache.set(key, url);
  return url;
}

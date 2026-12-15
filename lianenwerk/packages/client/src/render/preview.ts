// Vorschaubilder der Karten (10.1): mit denselben Zeichenfunktionen wie im Spiel gerendert, nicht gemalt.
import type { MapDef } from "@sim/types";
import { MapRuntime } from "@sim/map";
import { CELL, WORLD_H, WORLD_W } from "./art";
import { drawBackground, drawHeartTree, drawSpriteDeco, isSpriteDeco } from "./worldArt";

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
  drawBackground(c, rt, new Set());
  // Hohe Deko und Herzbaum wie im Spiel nach y sortiert
  const items: { y: number; draw: () => void }[] = [];
  def.deko.forEach((d, i) => { if (isSpriteDeco(d)) items.push({ y: d.position[1], draw: () => drawSpriteDeco(c, def, i) }); });
  items.push({ y: def.herzbaum[1], draw: () => drawHeartTree(c, def.herzbaum[0] * CELL, def.herzbaum[1] * CELL, 0, 0, 1) });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  const url = cv.toDataURL("image/jpeg", 0.86);
  cache.set(key, url);
  return url;
}

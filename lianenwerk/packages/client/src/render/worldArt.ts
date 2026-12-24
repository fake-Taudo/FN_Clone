// Statischer Kartenhintergrund und Herzbaum – prozedural (keine fremden Bilder).
// Boden, Wasser, Wege, Abschnitte, Deko und Hindernisse kommen aus render/map/*, je Kartenstil.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, INK, WORLD_H, WORLD_W, alpha, ellipse, gloss, hash2, inkFill, mix, type Ctx } from "./art";
import { drawBlocked, drawGround, drawPlate, drawWater } from "./map/ground";
import { drawPaths, drawPortalFrames, drawSections, drawSpawnGates, drawSwitches } from "./map/paths";
import { TALL_DECO, drawDeco } from "./map/decoArt";
import { drawObstacle } from "./map/obstacleArt";
import { lookOf, pal } from "./map/look";
import { szeneVon } from "./map/szene";
import { maleHerzbaum } from "./map/szene/herzbaum";
import { neuerMaler, type Flaeche } from "./map/szene/malkasten";

/** Deko, die als eigene Figur (nach y sortiert mit Türmen und Rostlingen) gezeichnet wird statt im Hintergrund. */
export function isSpriteDeco(d: { typ: string; kollision: boolean }): boolean {
  return d.kollision && TALL_DECO.has(d.typ);
}

/** Lichtquellen für Nacht- und Höhlenkarten: Deko-Typ → [Farbe (Palettenschlüssel, Ersatz), Radius in Zellen je Größe]. */
const LIGHTS: Record<string, [string, string, number]> = {
  laterne: ["gold", "#FFC93C", 2.6], lampionkette: ["gold", "#FFB347", 2.0], fackel: ["glut", "#FF9E3D", 2.4], lampe: ["gold", "#FFE08A", 2.4],
  warnlampe: ["rot", "#FF4D4F", 1.4], warnlicht: ["rot", "#FF4D4F", 1.4], irrlicht: ["neon", "#C6F27A", 1.6], lichtleiste: ["neon", "#19D3C5", 1.6],
  kristall: ["violett", "#9B5DE5", 1.8], leuchtpilz: ["neon", "#19D3C5", 1.7], glutriss: ["lava", "#FF6B35", 1.4], stand: ["gold", "#FFC93C", 1.8],
  leuchtturm: ["gold", "#FFE066", 2.4], seidenband: ["magenta", "#E05297", 0.8],
};

/**
 * Gemalte Szene (map/szene) in den Ausschnitt `A` zeichnen; false, wenn die Karte noch im alten Stil ist. Hindernisse und
 * schlanke Deko gehören nicht dazu: Sie stehen als Figuren zwischen Türmen und Ballons (szenenFiguren).
 */
export function drawSzene(c: Ctx, rt: MapRuntime, k: number, A: Flaeche = { x0: 0, y0: 0, x1: WORLD_W, y1: WORLD_H }): boolean {
  const s = szeneVon(rt.def);
  if (!s) return false;
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  s.male(neuerMaler(c, k, A), rt.def, rt);
  c.restore();
  return true;
}

/** Statischer Hintergrund. ctx ist bereits auf Welt-Einheiten skaliert. Sprite-Deko (isSpriteDeco) zeichnet der Renderer. */
export function drawBackground(c: Ctx, rt: MapRuntime, removed: ReadonlySet<string>): void {
  const def = rt.def;
  const look = lookOf(def);
  drawGround(c, def, rt, look);
  drawWater(c, def, rt);
  drawBlocked(c, def);
  drawPaths(c, def, rt, look);
  drawSections(c, def, rt);
  for (const p of def.sonderplatten || []) drawPlate(c, def, p);
  drawSwitches(c, def, rt, look);
  drawSpawnGates(c, rt);
  drawPortalFrames(c, def, rt);
  // flache Deko und Hindernisse nach y sortiert
  const items: { y: number; draw: () => void }[] = [];
  def.deko.forEach((d, i) => {
    if (isSpriteDeco(d)) return;
    items.push({ y: d.position[1], draw: () => drawDeco(c, def, d.typ, d.position[0] * CELL, d.position[1] * CELL, d.groesse * CELL, hash2(i * 7.3 + d.position[0], d.position[1] * 3.1), d.variante || 0) });
  });
  for (const o of def.hindernisse) {
    if (removed.has(o.id)) continue;
    items.push({ y: o.position[1], draw: () => drawObstacle(c, def, o.typ, o.position[0] * CELL, o.position[1] * CELL, o.radius * CELL) });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  if (look.night > 0) drawNight(c, def, rt, look.night);
}

/** Nacht/Höhle: dunkler Schleier mit Lichtlöchern. Wird in den Hintergrund gebacken; Figuren und Reichweitenkreise liegen darüber und bleiben hell. */
function drawNight(c: Ctx, def: MapDef, rt: MapRuntime, night: number): void {
  const off = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(WORLD_W / 2, WORLD_H / 2) : Object.assign(document.createElement("canvas"), { width: WORLD_W / 2, height: WORLD_H / 2 });
  const o = off.getContext("2d") as Ctx;
  o.scale(0.5, 0.5);
  o.fillStyle = mix(pal(def, "nacht", "#0A0F22"), "#000000", 0.2);
  o.fillRect(0, 0, WORLD_W, WORLD_H);
  o.globalCompositeOperation = "destination-out";
  const hole = (x: number, y: number, r: number, a = 1) => {
    const g = o.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.55, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = g; o.fillRect(x - r, y - r, r * 2, r * 2);
  };
  const tints: [number, number, number, string][] = [];
  for (const d of def.deko) {
    const L = LIGHTS[d.typ];
    if (!L) continue;
    const r = L[2] * CELL * Math.max(0.8, d.groesse);
    hole(d.position[0] * CELL, d.position[1] * CELL - 10, r);
    tints.push([d.position[0] * CELL, d.position[1] * CELL - 10, r, pal(def, L[0], L[1])]);
  }
  for (const e of def.karteneffekte) if (e.typ === "laternen") for (const [x, y] of e.positionen) { hole(x * CELL, y * CELL, e.radius * CELL * 1.1); tints.push([x * CELL, y * CELL, e.radius * CELL, pal(def, "gold", "#FFC93C")]); }
  for (const p of def.sonderplatten || []) hole(p.position[0] * CELL, p.position[1] * CELL, p.radius * CELL * 2.2, 0.8);
  // Weg schwach erkennbar, Herzbaum und Spawn-Tore leuchten
  for (const p of rt.paths) for (let d = 0; d < p.length; d += 1.2) { const q = [0, 0, 0]; p.sample(d, q); hole(q[0] * CELL, q[1] * CELL, CELL * 1.2, 0.28); }
  hole(def.herzbaum[0] * CELL, def.herzbaum[1] * CELL - 30, CELL * 3.2);
  for (const id of rt.spawns) { const p = rt.pathById.get(id); if (p) hole(p.xs[0] * CELL, p.ys[0] * CELL, CELL * 2, 0.7); }
  c.save();
  c.globalAlpha = Math.min(0.85, night * 2);
  c.imageSmoothingEnabled = true;
  c.drawImage(off as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
  c.restore();
  // farbiger Lichtschein
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const [x, y, r, col] of tints) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, alpha(col, 0.22)); g.addColorStop(1, alpha(col, 0));
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.restore();
}

/** Hohe Deko als Figur (Renderer), gleiche Zufallswerte wie im Hintergrund. */
export function drawSpriteDeco(c: Ctx, def: MapDef, i: number): void {
  const d = def.deko[i];
  drawDeco(c, def, d.typ, d.position[0] * CELL, d.position[1] * CELL, d.groesse * CELL, hash2(i * 7.3 + d.position[0], d.position[1] * 3.1), d.variante || 0);
}

/** Der Herzbaum: lebendig, mit pochendem Herz im Stamm. hit = 0..1 Treffer-Zucken. */
export const drawHeartTree = maleHerzbaum;

export function heartShape(c: Ctx): void {
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-14, -2, -10, -14, 0, -7);
  c.bezierCurveTo(10, -14, 14, -2, 0, 8);
  c.closePath();
}

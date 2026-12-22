// Landschaft rund um das Spielfeld (Teil 4, 6.3): Das Feld ist immer 16:9; was am Bildschirm übrig bleibt, wird in den
// Farben der Karte weitergezeichnet. Dichter Bewuchs (oder Fels, Schrott, Wolken) schließt das Feld wie ein Bilderrahmen ab.
import type { MapDef } from "@sim/types";
import { WORLD_H, WORLD_W, alpha, ellipse, fbm, hash2, inkFill, mix, shade, type Ctx } from "../art";
import { lookOf, pal } from "./look";

export interface WeltFlaeche { x0: number; y0: number; x1: number; y1: number }

/** Runde Büsche und Kronen (Dschungel) oder kantige Brocken (Fels, Metall). */
const KANTIG = new Set(["vulkan", "zahnrad", "orbit", "hoehle", "schrott", "klippe", "hauptwerk", "tempel"]);

/** Zeichnet alles außerhalb des Feldes. `c` ist auf Welt-Einheiten skaliert, das Feld selbst bleibt durchsichtig. */
export function drawRand(c: Ctx, def: MapDef, A: WeltFlaeche): void {
  if (A.x0 >= -0.5 && A.y0 >= -0.5 && A.x1 <= WORLD_W + 0.5 && A.y1 <= WORLD_H + 0.5) return;
  const P = def.palette, look = lookOf(def), kantig = KANTIG.has(def.stil);
  const tief = mix(P.bodenDunkel, look.edge, 0.42), mitte = mix(P.bodenDunkel, look.edge, 0.2), hell = mix(P.boden, P.bodenDunkel, 0.55);
  const nacht = look.night > 0 ? 0.45 : 0;
  const farbe = (h: string) => (nacht ? mix(h, pal(def, "nacht", "#0A0F22"), nacht) : h);
  c.save();
  c.fillStyle = farbe(tief);
  c.beginPath();
  c.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
  c.rect(0, 0, WORLD_W, WORLD_H);
  c.fill("evenodd");
  // Reihen von außen nach innen: hinten dunkel und klein, vorn heller; die vorderste greift ein Stück über den Feldrand
  const seed = def.id.charCodeAt(1) * 31 + def.id.charCodeAt(2) * 7;
  const items: { x: number; y: number; r: number; t: number; d: number }[] = [];
  const step = 74;
  for (let gy = Math.floor(A.y0 / step) - 1; gy <= Math.ceil(A.y1 / step) + 1; gy++) {
    for (let gx = Math.floor(A.x0 / step) - 1; gx <= Math.ceil(A.x1 / step) + 1; gx++) {
      const x = (gx + (gy & 1 ? 0.5 : 0) + (hash2(gx, gy, seed) - 0.5) * 0.5) * step, y = (gy + (hash2(gx, gy, seed + 1) - 0.5) * 0.4) * step;
      const r = 40 + hash2(gx, gy, seed + 2) * 26;
      // Abstand zum Feld: negative Werte liegen im Feld
      const dx = Math.max(-x, x - WORLD_W), dy = Math.max(-y, y - WORLD_H), d = Math.max(dx, dy);
      if (d < r * 0.72 || (dx > -r * 0.4 && dy > -r * 0.4 && Math.hypot(Math.max(0, dx), Math.max(0, dy)) < r * 0.72)) continue;
      items.push({ x, y, r, t: hash2(gx, gy, seed + 3), d });
    }
  }
  items.sort((a, b) => b.d - a.d || a.y - b.y);
  for (const it of items) {
    const nah = Math.max(0, 1 - it.d / 260), n = fbm(it.x / 210 + 9, it.y / 210, seed, 3);
    const col = farbe(mix(mix(tief, mitte, Math.min(1, 0.35 + n * 0.9)), hell, nah * 0.75 + (it.t > 0.8 ? 0.12 : 0)));
    if (kantig) brocken(c, it.x, it.y, it.r, col, it.t);
    else busch(c, it.x, it.y, it.r, col, it.t, farbe(P.moos));
  }
  // Schatten des Rahmens auf den Feldrand
  for (let i = 0; i < 10; i++) {
    c.strokeStyle = alpha(look.edge, 0.055);
    c.lineWidth = 4 + i * 4;
    c.strokeRect(0, 0, WORLD_W, WORLD_H);
  }
  c.restore();
}

/** Busch aus fünf Kugeln mit einer gemeinsamen dunklen Kontur und Blattglanz. */
function busch(c: Ctx, x: number, y: number, r: number, col: string, t: number, moos: string): void {
  const k: [number, number, number][] = [];
  for (let i = 0; i < 5; i++) {
    const a = t * 6.28 + (i / 5) * 6.283;
    k.push([Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.42, r * (0.5 + hash2(i, t * 97, 5) * 0.16)]);
  }
  k.push([0, -r * 0.1, r * 0.62]);
  c.fillStyle = shade(col, -0.34);
  for (const [a, b, q] of k) { ellipse(c, x + a, y + b + 3, q + 3.5, q * 0.94 + 3.5); c.fill(); }
  c.fillStyle = col;
  for (const [a, b, q] of k) { ellipse(c, x + a, y + b, q, q * 0.92); c.fill(); }
  c.fillStyle = shade(col, 0.1);
  for (const [a, b, q] of k) { ellipse(c, x + a - q * 0.18, y + b - q * 0.26, q * 0.62, q * 0.46); c.fill(); }
  if (t > 0.72) {
    c.fillStyle = alpha(moos, 0.5);
    for (let i = 0; i < 3; i++) { ellipse(c, x + (hash2(i, t * 53, 2) - 0.5) * r, y - r * 0.2 + (hash2(i, t * 31, 3) - 0.5) * r * 0.6, 4.5, 3); c.fill(); }
  }
}

/** Kantiger Block mit heller Oberseite (Fels, Metall, Eis). */
function brocken(c: Ctx, x: number, y: number, r: number, col: string, t: number): void {
  const n = 6, pts: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = t * 2 + (i / n) * 6.283, q = r * (0.82 + hash2(i, t * 71, 4) * 0.26);
    pts.push(x + Math.cos(a) * q, y + Math.sin(a) * q * 0.86);
  }
  const zug = (dx: number, dy: number, s: number) => { c.beginPath(); for (let i = 0; i < n; i++) { const px = x + (pts[i * 2] - x) * s + dx, py = y + (pts[i * 2 + 1] - y) * s + dy; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath(); };
  c.lineJoin = "round";
  zug(0, 5, 1); inkFill(c, shade(col, -0.3), 5);
  zug(0, 0, 1); c.fillStyle = col; c.fill();
  zug(-r * 0.08, -r * 0.12, 0.68); c.fillStyle = shade(col, 0.1); c.fill();
}

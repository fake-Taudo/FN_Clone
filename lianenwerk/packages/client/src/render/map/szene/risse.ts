// Gesprungene Böden: Ein gestörtes Raster aus Punkten wird in Schollen aufgeteilt (jede Scholle = alles, was ihrem Punkt
// am nächsten liegt). Für Steinböden, Schokoladenkruste und die hellen Felder der Zuckerstraße.
import { wuerfel, type Flaeche, type Pkt } from "./malkasten";

export interface Scholle { x: number; y: number; p: Pkt[]; i: number; j: number }

/** Alle Schollen im Ausschnitt `A`, Rasterweite `g`. Ort und Form hängen nur an der Rasterzelle, nicht am Ausschnitt. */
export function schollen(A: Flaeche, g: number, seed: number, wirr = 0.78, flach = 1): Scholle[] {
  const h = g * flach, punkt = (i: number, j: number): Pkt => { const r = wuerfel(((i + 4000) * 7919) ^ ((j + 4000) * 104729) ^ (seed * 1299721)); return [(i + 0.5 + (r() - 0.5) * wirr) * g, (j + 0.5 + (r() - 0.5) * wirr) * h]; };
  const out: Scholle[] = [], i0 = Math.floor(A.x0 / g) - 1, i1 = Math.ceil(A.x1 / g) + 1, j0 = Math.floor(A.y0 / h) - 1, j1 = Math.ceil(A.y1 / h) + 1;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const [x, y] = punkt(i, j); let p: Pkt[] = [[x - g * 2, y - h * 2], [x + g * 2, y - h * 2], [x + g * 2, y + h * 2], [x - g * 2, y + h * 2]];
    for (let b = -2; b <= 2 && p.length; b++) for (let a = -2; a <= 2; a++) {
      if (!a && !b) continue;
      const [u, v] = punkt(i + a, j + b), mx = (x + u) / 2, my = (y + v) / 2, nx = u - x, ny = v - y, n: Pkt[] = [];
      // Halbebene abschneiden
      for (let k = 0; k < p.length; k++) {
        const P = p[k], Q = p[(k + 1) % p.length], dP = (P[0] - mx) * nx + (P[1] - my) * ny, dQ = (Q[0] - mx) * nx + (Q[1] - my) * ny;
        if (dP <= 0) n.push(P);
        if (dP <= 0 !== dQ <= 0) { const t = dP / (dP - dQ); n.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
      }
      p = n;
    }
    if (p.length > 2) out.push({ x, y, p, i, j });
  }
  return out;
}

/** Scholle zur Mitte hin um `d` Einheiten verkleinert (Fuge). */
export function enger(s: Scholle, d: number): Pkt[] {
  let x = 0, y = 0; for (const [a, b] of s.p) { x += a / s.p.length; y += b / s.p.length; }
  return s.p.map(([a, b]) => { const l = Math.hypot(a - x, b - y) || 1, q = Math.max(0.1, 1 - (d * 1.2) / l); return [x + (a - x) * q, y + (b - y) * q] as Pkt; });
}

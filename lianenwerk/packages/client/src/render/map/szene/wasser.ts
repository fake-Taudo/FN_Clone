// Wasser: Bäche, Teiche, Lagune und Meer mit Ufer, Tiefe, Lichtnetz und Schaum. Dazu Steine im Bach, Schilf, Seerosen.
import type { MapDef, Vec } from "@sim/types";
import { CELL, type Ctx } from "../../art";
import { graesBueschel, stein } from "./laub";
import { alpha, halm, kachel, klecks, mix, oval, rund, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";

export interface Wasserton {
  tief: string; mittel: string; hell: string;
  /** Helle Linie am Rand (Schaum) und Lichtnetz auf dem Wasser. */
  schaum: string;
  /** Ringe um das Wasser von außen nach innen: Breite, Farbe, Deckkraft. */
  ufer: [number, string, number][];
  /** Dunkler Schatten der Uferkante. */
  schatten: string;
}

const WEIT = 900;
/** Gewässer in Welt-Einheiten; was am Feldrand liegt, läuft bis weit aus dem Bild. */
export function gewaesserVon(def: MapDef): Pkt[][] {
  const zieh = (v: number, max: number) => (v < 0 ? v * CELL - WEIT : v > max ? v * CELL + WEIT : v * CELL);
  return def.wasser.map((p) => p.map(([x, y]) => [zieh(x, 32), zieh(y, 18)] as Pkt));
}

/** Weiche geschlossene Kurven als ein Pfad (Inseln bleiben mit „evenodd“ frei). */
export function weichAlle(c: Ctx, ps: readonly Pkt[][], dx = 0, dy = 0): void {
  c.beginPath();
  for (const p of ps) {
    const n = p.length;
    for (let i = 0; i < n; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % n];
      if (!i) { const [zx, zy] = p[n - 1]; c.moveTo((zx + ax) / 2 + dx, (zy + ay) / 2 + dy); }
      c.quadraticCurveTo(ax + dx, ay + dy, (ax + bx) / 2 + dx, (ay + by) / 2 + dy);
    }
    c.closePath();
  }
}

export function wasser(m: Maler, ps: Pkt[][], t: Wasserton, seed: number, netz = 0.2): void {
  const c = m.c;
  if (!ps.length) return;
  c.save(); c.lineJoin = "round";
  for (const [w, f, a] of t.ufer) { weichAlle(c, ps); c.lineWidth = w; c.strokeStyle = alpha(f, a); c.stroke(); }
  weichAlle(c, ps); c.fillStyle = t.tief; c.fill("evenodd");
  weichAlle(c, ps); c.clip("evenodd");
  // Vom flachen Rand in die Tiefe
  const stufen = m.fein ? 9 : 4;
  for (let i = 0; i < stufen; i++) { const q = i / (stufen - 1); weichAlle(c, ps); c.lineWidth = 150 - q * 132; c.strokeStyle = alpha(mix(t.mittel, t.hell, q), 0.2 + q * 0.16); c.stroke(); }
  if (m.fein) {
    // Lichtnetz: weiche, geschlossene Maschen
    kachel(m, "netz-" + t.schaum, 300, (k, wrap) => {
      const rnd = wuerfel(seed + 71);
      for (let i = 0; i < 46; i++) {
        const x = rnd() * 300, y = rnd() * 300, p = klecks(0, 0, 15 + rnd() * 22, 9 + rnd() * 13, rnd, 7, 0.6), a = 0.1 + rnd() * 0.2, w = 0.9 + rnd() * 1.4;
        k.strokeStyle = alpha(t.schaum, a); k.lineWidth = w;
        wrap(x, y, 44, (X, Y) => { rund(k, p.map(([u, v]) => [X + u, Y + v] as Pkt), 12); k.stroke(); });
      }
    }, undefined, netz * 3);
    const rnd = wuerfel(seed + 72);
    for (let i = 0; i < 420; i++) {
      const x = rnd() * 2600 - 500, y = rnd() * 1900 - 500, w = 9 + rnd() * 24, a = 0.1 + rnd() * 0.26;
      if (!sichtbar(m, x, y, 40)) continue;
      c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 4.5, x + w, y); c.lineWidth = 1.7; c.strokeStyle = alpha(t.schaum, a); c.stroke();
    }
  }
  // Schatten der oberen Uferkante, Schaumlinie ringsum
  weichAlle(c, ps, 0, -3); c.lineWidth = 17; c.strokeStyle = alpha(t.schatten, 0.42); c.stroke();
  weichAlle(c, ps, 0, 3.5); c.lineWidth = 3.4; c.strokeStyle = alpha(t.schaum, 0.62); c.stroke();
  weichAlle(c, ps, 0, 9); c.lineWidth = 2; c.strokeStyle = alpha(t.schaum, 0.22); c.stroke();
  c.restore();
}

/** Mittellinie eines Bachs aus `bach()` (Punkt i liegt Punkt n-1-i gegenüber): [x, y, halbe Breite] in Welt-Einheiten. */
export function mittellinie(p: readonly (Pkt | Vec)[], f = CELL): [number, number, number][] {
  const n = p.length, out: [number, number, number][] = [];
  for (let i = 0; i < n / 2; i++) { const [a, b] = p[i], [u, v] = p[n - 1 - i]; out.push([((a + u) / 2) * f, ((b + v) / 2) * f, (Math.hypot(a - u, b - v) / 2) * f]); }
  return out;
}

/** Helle Bachsteine mit Schaumkranz und Kielwasser. `frei` hält Brücken und Bootsplätze frei. */
export function bachsteine(m: Maler, ml: [number, number, number][], farbe: string, schaum: string, seed: number, frei: (x: number, y: number) => boolean, dichte = 0.5): void {
  const c = m.c;
  for (let i = 1; i < ml.length - 1; i++) {
    const rnd = wuerfel(seed * 31 + i), [x, y, b] = ml[i], a = Math.atan2(ml[i + 1][1] - ml[i - 1][1], ml[i + 1][0] - ml[i - 1][0]);
    if (rnd() > dichte) continue;
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const o = (rnd() - 0.5) * b * 1.3, s = (rnd() - 0.5) * 44, X = x - Math.sin(a) * o + Math.cos(a) * s, Y = y + Math.cos(a) * o + Math.sin(a) * s, r = (k ? 6 : 10) + rnd() * 7, z = wuerfel(seed + i * 7 + k);
      if (!frei(X, Y) || !sichtbar(m, X, Y, 40)) continue;
      c.fillStyle = alpha(schaum, 0.3); oval(c, X + Math.cos(a) * r * 0.9, Y + Math.sin(a) * r * 0.9 + r * 0.3, r * 1.7, r * 1.05, a); c.fill();
      stein(c, X, Y, r, farbe, z);
      c.strokeStyle = alpha("#FFFFFF", 0.75); c.lineWidth = 2; c.beginPath(); c.ellipse(X, Y + r * 0.42, r * 1.18, r * 0.78, 0, 0.15, 2.95); c.stroke();
    }
  }
}

export function schilf(c: Ctx, x: number, y: number, g: number, farben: [string, string, string], rnd: () => number, kolben = "#8A4B22"): void {
  graesBueschel(c, x, y + 4, g * 0.75, farben, rnd, 8);
  for (const [dx, h, n] of [[-7, 1.05, -5], [5, 1.3, 5], [14, 0.86, 9]] as const) {
    const H = h * g; halm(c, x + dx, y, x + dx + n * 0.3, y - H * 0.5, x + dx + n, y - H, 5); c.fillStyle = shade(farben[0], -0.45); c.fill(); halm(c, x + dx, y, x + dx + n * 0.3, y - H * 0.5, x + dx + n, y - H, 2.4); c.fillStyle = farben[2]; c.fill();
    c.save(); c.translate(x + dx + n * 0.9, y - H * 0.94); c.rotate(n * 0.02); oval(c, 0, 0, g * 0.1, g * 0.25); c.fillStyle = shade(kolben, -0.6); c.fill(); oval(c, -0.5, -0.5, g * 0.075, g * 0.21); c.fillStyle = kolben; c.fill(); oval(c, -1.4, -2, 0.9, g * 0.11); c.fillStyle = shade(kolben, 0.4); c.fill(); c.restore();
  }
}

export function seerose(c: Ctx, x: number, y: number, r: number, rnd: () => number, blatt = "#3E9E3A", bluete = "#FFD7F0"): void {
  const a = rnd() * 6.28;
  const form = () => { c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * 0.68, a, 0.35, 6.0); c.closePath(); };
  c.save(); c.translate(1.5, 3.5); form(); c.fillStyle = "rgba(4,40,50,0.4)"; c.fill(); c.restore();
  form(); c.fillStyle = blatt; c.fill(); c.strokeStyle = shade(blatt, -0.45); c.lineWidth = 1.6; c.stroke();
  c.save(); c.clip(); c.strokeStyle = alpha(shade(blatt, 0.4), 0.7); c.lineWidth = 1; for (let i = 0; i < 7; i++) { const b = a + 0.5 + i * 0.85; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r * 0.68); c.stroke(); } c.restore();
  if (r > 13 && rnd() > 0.35) { for (let i = 0; i < 8; i++) { const b = i * 0.785; oval(c, x + 2 + Math.cos(b) * r * 0.3, y - 3 + Math.sin(b) * r * 0.22, r * 0.32, r * 0.18, b); c.fillStyle = i % 2 ? bluete : shade(bluete, -0.16); c.fill(); } oval(c, x + 2, y - 4, r * 0.16, r * 0.13); c.fillStyle = "#FFD24A"; c.fill(); }
}
export { stein };

/** Zeichnet etwas nur an Land (Wege enden am Ufer, darüber liegt die Brücke). */
export function ohneWasser(m: Maler, ps: Pkt[][], mal: () => void, dy = 0): void {
  const c = m.c; c.save(); weichAlle(c, ps, 0, dy); c.rect(-1000, -1000, 3600, 2900); c.clip("evenodd"); mal(); c.restore();
}
/** Punkte entlang aller Ufer im festen Abstand (Welt-Einheiten). */
export function uferPunkte(ps: Pkt[][], abstand: number): Pkt[] {
  const out: Pkt[] = [];
  for (const p of ps) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += abstand) out.push([ax + ((bx - ax) * s) / l, ay + ((by - ay) * s) / l]); }
  return out;
}

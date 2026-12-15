// Wege als geglättete Splines mit konstanter Weglänge (3.3).
import type { Vec } from "./types";

const STEP = 0.05; // Abtastabstand in Zellen

export class PathRuntime {
  readonly id: string;
  readonly xs: Float32Array;
  readonly ys: Float32Array;
  readonly n: number;
  readonly length: number;
  /** Rohpunkte des Splines (für Zeichnen und Abstandsprüfung, dichter als Kontrollpunkte). */
  readonly poly: Vec[];

  constructor(id: string, control: Vec[]) {
    this.id = id;
    const dense = catmullRom(control, 12);
    // gleichmäßig neu abtasten
    const cum: number[] = [0];
    for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
    const total = cum[cum.length - 1];
    const count = Math.max(2, Math.ceil(total / STEP) + 1);
    this.xs = new Float32Array(count);
    this.ys = new Float32Array(count);
    let j = 0;
    for (let i = 0; i < count; i++) {
      const d = Math.min(total, i * STEP);
      while (j < cum.length - 2 && cum[j + 1] < d) j++;
      const seg = cum[j + 1] - cum[j] || 1;
      const t = (d - cum[j]) / seg;
      this.xs[i] = dense[j][0] + (dense[j + 1][0] - dense[j][0]) * t;
      this.ys[i] = dense[j][1] + (dense[j + 1][1] - dense[j][1]) * t;
    }
    this.n = count;
    this.length = total;
    this.poly = dense;
  }

  /** Position nach `dist` Zellen Weg. Schreibt in out[0], out[1], out[2] = Richtung (Radiant). */
  sample(dist: number, out: number[] | Float32Array): void {
    const f = Math.min(Math.max(dist, 0), this.length) / STEP;
    let i = Math.floor(f);
    if (i >= this.n - 1) i = this.n - 2;
    const t = Math.min(1, f - i);
    const x0 = this.xs[i], y0 = this.ys[i], x1 = this.xs[i + 1], y1 = this.ys[i + 1];
    out[0] = x0 + (x1 - x0) * t;
    out[1] = y0 + (y1 - y0) * t;
    out[2] = Math.atan2(y1 - y0, x1 - x0);
  }

  /** Kürzester Abstand eines Punktes zur Wegmitte. */
  distanceTo(x: number, y: number): number {
    let best = Infinity;
    const p = this.poly;
    for (let i = 0; i < p.length - 1; i++) {
      const d = segDist(x, y, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]);
      if (d < best) best = d;
    }
    return best;
  }

  /** Wie viele Zellen Weg liegen innerhalb des Kreises (x, y, r)? */
  coverage(x: number, y: number, r: number): number {
    let n = 0;
    const r2 = r * r;
    for (let i = 0; i < this.n; i += 2) {
      const dx = this.xs[i] - x, dy = this.ys[i] - y;
      if (dx * dx + dy * dy <= r2) n++;
    }
    return n * STEP * 2;
  }
}

export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax, vy = by - ay;
  const l2 = vx * vx + vy * vy;
  let t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

/** Zentripetaler Catmull-Rom-Spline durch alle Kontrollpunkte. */
export function catmullRom(pts: Vec[], perSeg: number): Vec[] {
  if (pts.length < 2) return pts.slice();
  const p = [pts[0], ...pts, pts[pts.length - 1]];
  const out: Vec[] = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const t0 = 0;
    const t1 = t0 + Math.pow(Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1e-4, 0.5);
    const t2 = t1 + Math.pow(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) || 1e-4, 0.5);
    const t3 = t2 + Math.pow(Math.hypot(p3[0] - p2[0], p3[1] - p2[1]) || 1e-4, 0.5);
    for (let s = 0; s < perSeg; s++) {
      const t = t1 + ((t2 - t1) * s) / perSeg;
      out.push(cr(p0, p1, p2, p3, t0, t1, t2, t3, t));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function cr(p0: Vec, p1: Vec, p2: Vec, p3: Vec, t0: number, t1: number, t2: number, t3: number, t: number): Vec {
  const lerp = (a: Vec, b: Vec, ta: number, tb: number): Vec => {
    const k = tb - ta === 0 ? 0 : (t - ta) / (tb - ta);
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  };
  const a1 = lerp(p0, p1, t0, t1), a2 = lerp(p1, p2, t1, t2), a3 = lerp(p2, p3, t2, t3);
  const b1 = lerp(a1, a2, t0, t2), b2 = lerp(a2, a3, t1, t3);
  return lerp(b1, b2, t1, t2);
}

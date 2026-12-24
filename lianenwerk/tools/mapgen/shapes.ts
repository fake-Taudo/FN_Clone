// Formen für Wasser, Inseln und Sperrflächen.
import type { Vec } from "../../packages/sim/src/types";

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Organischer Fleck (Teich, Insel, Lavabecken) um (cx, cy). */
export function blob(cx: number, cy: number, rx: number, ry: number, n = 14, seed = 1, wob = 0.18): Vec[] {
  const pts: Vec[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + wob * Math.sin(a * 3 + seed * 1.7) + wob * 0.6 * Math.sin(a * 5 + seed * 3.1);
    pts.push([r2(cx + Math.cos(a) * rx * k), r2(cy + Math.sin(a) * ry * k)]);
  }
  return pts;
}

/** Fluss als Band entlang einer Mittellinie (Punkte), mit Breite w. */
export function band(center: Vec[], w: number, seed = 1, wob = 0.15): Vec[] {
  const left: Vec[] = [], right: Vec[] = [];
  for (let i = 0; i < center.length; i++) {
    const [x, y] = center[i];
    const [ax, ay] = center[Math.max(0, i - 1)], [bx, by] = center[Math.min(center.length - 1, i + 1)];
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l;
    const k = 1 + wob * Math.sin(i * 1.3 + seed);
    const k2 = 1 + wob * Math.sin(i * 1.7 + seed * 2.3);
    left.push([r2(x + nx * w * 0.5 * k), r2(y + ny * w * 0.5 * k)]);
    right.push([r2(x - nx * w * 0.5 * k2), r2(y - ny * w * 0.5 * k2)]);
  }
  return [...left, ...right.reverse()];
}

/** Mittellinie einer Welle von a nach b. */
export function wave(a: Vec, b: Vec, n: number, amp: number, freq = 1, phase = 0): Vec[] {
  const out: Vec[] = [];
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  const nx = -dy / l, ny = dx / l;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const o = Math.sin(t * Math.PI * 2 * freq + phase) * amp;
    out.push([r2(a[0] + dx * t + nx * o), r2(a[1] + dy * t + ny * o)]);
  }
  return out;
}

export function rect(x0: number, y0: number, x1: number, y1: number): Vec[] {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/**
 * Straße mit geraden Stücken und runden Ecken: `ecken` sind die Eckpunkte, `r` der Radius der Kurven. Liefert so dichte
 * Stützpunkte, dass der geglättete Weg die Geraden wirklich gerade lässt.
 */
export function strasse(ecken: Vec[], r = 1.2): Vec[] {
  const out: Vec[] = [];
  const setze = (x: number, y: number) => {
    const l = out[out.length - 1];
    if (!l || Math.hypot(l[0] - x, l[1] - y) > 0.12) out.push([r2(x), r2(y)]);
  };
  const gerade = (a: Vec, b: Vec) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.2));
    for (let i = 0; i <= n; i++) setze(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n);
  };
  let von = ecken[0];
  for (let i = 1; i < ecken.length - 1; i++) {
    const [ax, ay] = ecken[i - 1], [bx, by] = ecken[i], [cx, cy] = ecken[i + 1];
    const l1 = Math.hypot(ax - bx, ay - by), l2 = Math.hypot(cx - bx, cy - by), q = Math.min(r, l1 * 0.5, l2 * 0.5);
    const p: Vec = [bx + ((ax - bx) / l1) * q, by + ((ay - by) / l1) * q], s: Vec = [bx + ((cx - bx) / l2) * q, by + ((cy - by) / l2) * q];
    gerade(von, p);
    // Viertelbogen (bei rechten Winkeln genau, sonst sehr nah dran)
    for (let k = 1; k < 5; k++) {
      const t = k / 5, u = 1 - t, w = 0.7071;
      const n = u * u + 2 * u * t * w + t * t;
      setze((u * u * p[0] + 2 * u * t * w * bx + t * t * s[0]) / n, (u * u * p[1] + 2 * u * t * w * by + t * t * s[1]) / n);
    }
    von = s;
  }
  gerade(von, ecken[ecken.length - 1]);
  return out;
}

/** Ecken abschneiden, bis die Form weich ist: Gezeichnetes Ufer und Regel (Wasser, gesperrt) decken sich dann genau. */
export function glatt(p: Vec[], stufen = 2): Vec[] {
  let q = p;
  for (let s = 0; s < stufen; s++) {
    const n: Vec[] = [];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; n.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); });
    q = n;
  }
  return q.map(([x, y]) => [r2(x), r2(y)]);
}

/**
 * Bachlauf aus Mittelpunkten mit Breite [x, y, breite]; breite Stellen werden zu Teichen. Punkt i und Punkt n-1-i liegen
 * sich gegenüber, daraus liest die Zeichnung die Mittellinie zurück.
 */
export function bach(mitte: [number, number, number][], seed = 1, wob = 0.08, je = 5): Vec[] {
  const at = (i: number) => mitte[Math.max(0, Math.min(mitte.length - 1, i))], pt: [number, number, number][] = [];
  for (let i = 0; i < mitte.length - 1; i++) for (let k = 0; k < je; k++) {
    const t = k / je, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    pt.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as [number, number, number]);
  }
  pt.push(mitte[mitte.length - 1]);
  const li: Vec[] = [], re: Vec[] = [];
  pt.forEach(([x, y, w], i) => {
    const a = pt[Math.max(0, i - 1)], b = pt[Math.min(pt.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    const k1 = 1 + wob * Math.sin(i * 0.9 + seed), k2 = 1 + wob * Math.sin(i * 0.7 + seed * 2.3);
    li.push([r2(x + nx * w * 0.5 * k1), r2(y + ny * w * 0.5 * k1)]); re.push([r2(x - nx * w * 0.5 * k2), r2(y - ny * w * 0.5 * k2)]);
  });
  return [...li, ...re.reverse()];
}

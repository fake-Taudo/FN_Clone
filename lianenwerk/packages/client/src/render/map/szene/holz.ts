// Gewachsenes Holz: Wurzeln und Äste als gebogene Röhren, die mit dem Stamm zu einer Form verschmelzen.
import type { Ctx } from "../../art";
import { alpha, shade, type Pkt } from "./malkasten";

/** Gebogene Röhre: vier Punkte einer Bezierkurve (Anfang im Stamm, Ende an der Spitze) und die Breite am Anfang. */
export interface Rohr { p: [number, number, number, number, number, number, number, number]; b: number; spitz?: number }

interface Lauf { m: Pkt[]; n: Pkt[]; w: number[] }

function lauf(r: Rohr, N = 16): Lauf {
  const [x0, y0, x1, y1, x2, y2, x3, y3] = r.p, m: Pkt[] = [], n: Pkt[] = [], w: number[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    m.push([u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]);
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2), dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2), l = Math.hypot(dx, dy) || 1;
    n.push([-dy / l, dx / l]);
    w.push((r.b * (0.12 + 0.88 * Math.pow(1 - t, 0.85)) + (r.spitz ?? 0) * t) * 0.5);
  }
  return { m, n, w };
}

function umriss(c: Ctx, L: Lauf, e: number): void {
  const N = L.m.length;
  c.beginPath();
  for (let i = 0; i < N; i++) { const x = L.m[i][0] + L.n[i][0] * (L.w[i] + e), y = L.m[i][1] + L.n[i][1] * (L.w[i] + e); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  for (let i = N - 1; i >= 0; i--) c.lineTo(L.m[i][0] - L.n[i][0] * (L.w[i] + e), L.m[i][1] - L.n[i][1] * (L.w[i] + e));
  c.closePath();
}

/** Linie auf der Röhre, `q` = Lage quer (−1 … 1), von t0 bis t1. */
function laengs(c: Ctx, L: Lauf, q: number, t0: number, t1: number, wob: number): void {
  const N = L.m.length - 1;
  c.beginPath();
  for (let i = Math.floor(t0 * N); i <= Math.ceil(t1 * N); i++) {
    const o = L.w[i] * (q + Math.sin(i * 1.7 + q * 9) * wob), x = L.m[i][0] + L.n[i][0] * o, y = L.m[i][1] + L.n[i][1] * o;
    if (i === Math.floor(t0 * N)) c.moveTo(x, y); else c.lineTo(x, y);
  }
}

export interface Rinde { grund: string; kontur: string; licht: string; furche: string }
export const BRAUN: Rinde = { grund: "#94603A", kontur: "#33190A", licht: "#E3AC72", furche: "#4A2611" };

/**
 * Stamm und Wurzeln aus einem Guss: erst alle Konturen, dann alle Flächen mit einem gemeinsamen Verlauf, dann je Röhre
 * Schatten, Licht und Rindenfurchen. `stamm` legt den Umriss des Stamms an (oder null).
 */
export function gewaechs(c: Ctx, rohre: Rohr[], stamm: ((c: Ctx) => void) | null, r: Rinde, x0: number, x1: number, rnd: () => number, fein: boolean, dicke = 3.2, furchen = 7): void {
  const L = rohre.map((q) => lauf(q));
  c.lineJoin = "round"; c.lineCap = "round";
  c.fillStyle = r.kontur; c.strokeStyle = r.kontur;
  for (const l of L) { umriss(c, l, dicke); c.fill(); }
  if (stamm) { stamm(c); c.lineWidth = dicke * 2; c.stroke(); }
  const g = c.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, shade(r.grund, -0.06)); g.addColorStop(0.24, shade(r.grund, 0.18)); g.addColorStop(0.5, r.grund); g.addColorStop(0.78, shade(r.grund, -0.24)); g.addColorStop(1, shade(r.grund, -0.44));
  c.fillStyle = g;
  if (stamm) { stamm(c); c.fill(); }
  L.forEach((l, i) => {
    // Jede Röhre wirft einen Schatten auf die Nachbarn, am Ansatz läuft er aus
    c.save();
    umriss(c, l, 0); c.fillStyle = g; c.fill();
    c.clip();
    const q = rohre[i].p, rechts = q[6] >= q[0];
    const sch = (o: number, f: string, w: number, t0: number, t1: number) => { laengs(c, l, o, t0, t1, 0.02); c.strokeStyle = f; c.lineWidth = w; c.stroke(); };
    const b = rohre[i].b, unten = l.n[8][1] > 0 ? 1 : -1;
    sch(unten * 0.86, alpha(r.kontur, 0.42), b * 0.36, 0.14, 1); sch(unten * 1.0, alpha(r.kontur, 0.5), b * 0.16, 0.08, 1);
    sch(-unten * 0.62, alpha(r.licht, rechts ? 0.3 : 0.55), b * 0.16, 0.16, 0.96); sch(-unten * 0.78, alpha(r.licht, rechts ? 0.22 : 0.4), b * 0.07, 0.12, 0.98);
    if (fein) for (let k = 0; k < furchen; k++) {
      const o = ((k + 0.5) / furchen) * 1.8 - 0.9 + (rnd() - 0.5) * 0.12, t0 = 0.02 + rnd() * 0.3, t1 = Math.min(1, t0 + 0.4 + rnd() * 0.5);
      laengs(c, l, o, t0, t1, 0.05); c.strokeStyle = alpha(r.furche, 0.7); c.lineWidth = Math.max(1, b * 0.045); c.stroke();
      c.save(); c.translate(-0.6, -1.6); laengs(c, l, o, t0, t1, 0.05); c.strokeStyle = alpha(r.licht, 0.34); c.lineWidth = Math.max(0.7, b * 0.024); c.stroke(); c.restore();
    }
    c.restore();
  });
}

/** Einzelner Ast mit Kontur (für kahle Bäume). */
export function ast(c: Ctx, r: Rohr, farbe: string, kontur: string, licht: string, d = 1.6): void {
  const l = lauf(r, 10);
  if (d) { umriss(c, l, d); c.fillStyle = kontur; c.fill(); }
  umriss(c, l, 0); c.fillStyle = farbe; c.fill();
  c.save(); c.clip(); laengs(c, l, l.n[5][1] > 0 ? -0.55 : 0.55, 0, 1, 0.03); c.strokeStyle = licht; c.lineWidth = Math.max(0.8, r.b * 0.16); c.stroke(); c.restore();
}

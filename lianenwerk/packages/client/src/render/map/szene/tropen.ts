// Tropische Pflanzen: Palmen, Farne, Riesenblätter, Blüten. Als Stempel vorgemalt und dann gesetzt.
import type { Ctx } from "../../art";
import type { Laubton } from "./laub";
import { alpha, baustein, bodenSchatten, halm, mix, oval, shade, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";

export const DSCHUNGEL: Laubton = { tief: "#063A2B", dunkel: "#0E5A38", mittel: "#1C8344", hell: "#3BAF4C", licht: "#86DD5E" };
export const DSCHUNGEL2: Laubton = { tief: "#0A4327", dunkel: "#1C6E2C", mittel: "#3B9A33", hell: "#6CC23D", licht: "#B2EA5C" };
export const PALMGRUEN: Laubton = { tief: "#0C4A2A", dunkel: "#1D7432", mittel: "#3C9E37", hell: "#74C83F", licht: "#C2EF62" };
export const MANGROVE: Laubton = { tief: "#0D3F31", dunkel: "#1A6442", mittel: "#2F8C50", hell: "#58B558", licht: "#A8DE6E" };

const ton = (t: Laubton, h: number): string => (h < 0.33 ? mix(t.dunkel, t.mittel, Math.max(0, h) / 0.33) : h < 0.7 ? mix(t.mittel, t.hell, (h - 0.33) / 0.37) : mix(t.hell, t.licht, Math.min(1, (h - 0.7) / 0.3)));

/** Gefiederter Wedel, der nach außen abfällt. */
export function wedel(c: Ctx, x: number, y: number, a: number, L: number, B: number, t: Laubton, h: number, flach = 0.8, fall = 0.24, n = 13): void {
  const P = (q: number): Pkt => [x + Math.cos(a) * L * q, y + Math.sin(a) * L * flach * q + fall * L * q * q - fall * L * 0.34 * Math.sin(q * 3.14)];
  const um = (plus: number): Pkt[] => {
    const li: Pkt[] = [], re: Pkt[] = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n, [px, py] = P(q), [ax, ay] = P(Math.min(1, q + 0.04)), [bx, by] = P(Math.max(0, q - 0.04)), l = Math.hypot(ax - bx, ay - by) || 1, tx = (ax - bx) / l, ty = (ay - by) / l;
      const b = (B * Math.sin(Math.min(1, q * 1.1 + 0.12) * 2.9) + plus) * (1 - q * 0.2), vor = b * 0.72;
      li.push([px - ty * b * 0.28, py + tx * b * 0.28], [px - ty * b + tx * vor, py + tx * b + ty * vor + b * 0.18]); re.push([px + ty * b * 0.28, py - tx * b * 0.28], [px + ty * b + tx * vor, py - tx * b + ty * vor + b * 0.18]);
    }
    return [[x, y], ...li, P(1.06), ...re.reverse()];
  };
  zug(c, um(1.6)); c.fillStyle = t.tief; c.fill(); c.strokeStyle = t.tief; c.lineWidth = 2; c.lineJoin = "round"; c.stroke();
  const [ex, ey] = P(1), g = c.createLinearGradient(x, y, ex, ey); g.addColorStop(0, ton(t, h - 0.34)); g.addColorStop(0.5, ton(t, h)); g.addColorStop(1, ton(t, h + 0.26)); zug(c, um(0)); c.fillStyle = g; c.fill();
  // helle Oberseite: Seite, die zum Licht oben links zeigt
  const ob = Math.cos(a) >= 0 ? 1 : -1; c.strokeStyle = alpha(t.licht, 0.34 + h * 0.3); c.lineWidth = 1.3;
  for (let i = 1; i < n; i++) { const q = i / n, [px, py] = P(q), [ax, ay] = P(q + 0.03), l = Math.hypot(ax - px, ay - py) || 1, tx = (ax - px) / l, ty = (ay - py) / l, b = B * Math.sin(Math.min(1, q * 1.1 + 0.12) * 2.9) * 0.86; c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + ty * ob * b * 0.6 + tx * b * 0.2, py - tx * ob * b * 0.6 + ty * b * 0.2, px + ty * ob * b + tx * b * 0.7, py - tx * ob * b + ty * b * 0.7 + b * 0.18); c.stroke(); }
  c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = P(i / n); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.strokeStyle = alpha(t.tief, 0.7); c.lineWidth = 2.6; c.stroke(); c.strokeStyle = t.licht; c.lineWidth = 1.2; c.stroke();
}

export const PALME_R = 84;
/** Palmenkrone von schräg oben, mit kurzem Stamm darunter. */
export function palmeBild(m: Maler, name: string, t: Laubton, v: number, nuss = "#7A4A22"): Bild {
  const R = PALME_R;
  return baustein(m, `palme-${name}-${v}`, R * 2.9, R * 3.3, R * 1.45, R * 2.1, (c) => {
    const r = wuerfel(v * 71 + 9), nx = (r() - 0.5) * 26, H = R * (0.62 + r() * 0.2);
    // Stamm mit Ringen
    halm(c, 0, 6, nx * 0.2, -H * 0.5, nx, -H, 26); c.fillStyle = "#3A2110"; c.fill();
    for (let i = 0; i < 9; i++) { const q = i / 9, X = nx * q * q, Y = 4 - H * q, w = 10.5 - q * 3.4; c.beginPath(); c.moveTo(X - w, Y); c.quadraticCurveTo(X, Y + 5, X + w, Y); c.lineTo(X + w * 0.86, Y - H / 9 - 1); c.lineTo(X - w * 0.86, Y - H / 9 - 1); c.closePath(); const g = c.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, "#C89A62"); g.addColorStop(0.45, "#A87545"); g.addColorStop(1, "#5E3A1C"); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#3A2110", 0.8); c.lineWidth = 1.6; c.stroke(); }
    const lagen: [number, number, number, number][] = [[9, 1.12, 0.2, 0.34], [8, 0.98, 0.45, 0.22], [6, 0.7, 0.78, 0.08]];
    lagen.forEach(([n, l, h, f], li) => {
      if (li) { c.fillStyle = alpha(t.tief, 0.28); oval(c, nx, -H + 6, R * l * 0.62, R * l * 0.44); c.fill(); }
      const a0 = r() * 6.28, A = Array.from({ length: n }, (_, i) => a0 + ((i + (r() - 0.5) * 0.4) / n) * 6.2832).sort((p, q) => Math.sin(p) - Math.sin(q));
      for (const a of A) wedel(c, nx, -H, a, R * l * (0.9 + r() * 0.2), R * 0.2, t, h - Math.sin(a) * 0.12, 0.78, f);
      if (li === 1) for (const [dx, dy] of [[-9, 5], [8, 6], [0, 10]]) { oval(c, nx + dx, -H + dy, 8, 8); c.fillStyle = shade(nuss, -0.55); c.fill(); oval(c, nx + dx - 0.6, -H + dy - 0.8, 6.4, 6.4); c.fillStyle = nuss; c.fill(); oval(c, nx + dx - 2.4, -H + dy - 3, 2, 1.6); c.fillStyle = shade(nuss, 0.5); c.fill(); }
    });
  }, 1.1);
}

/** Farn: Rosette aus schmalen Wedeln. */
export function farnBild(m: Maler, name: string, t: Laubton, v: number): Bild {
  const R = 46;
  return baustein(m, `farn-${name}-${v}`, R * 2.8, R * 2.6, R * 1.4, R * 1.3, (c) => {
    const r = wuerfel(v * 37 + 3);
    for (const [n, l, h] of [[9, 1.1, 0.2], [7, 0.86, 0.55], [4, 0.5, 0.9]] as const) { const a0 = r() * 6.28; for (const a of Array.from({ length: n }, (_, i) => a0 + ((i + (r() - 0.5) * 0.4) / n) * 6.2832).sort((p, q) => Math.sin(p) - Math.sin(q))) wedel(c, 0, 0, a, R * l * (0.88 + r() * 0.24), R * 0.17, t, h - Math.sin(a) * 0.12, 0.8, 0.14, 11); }
  }, 1.1);
}

/** Ein großes herzförmiges Blatt mit Adern (Elefantenohr). */
export function ohrblatt(c: Ctx, x: number, y: number, a: number, L: number, t: Laubton, h: number, loecher = false): void {
  c.save(); c.translate(x, y); c.rotate(a);
  const f = () => { c.beginPath(); c.moveTo(L * 0.06, 0); c.bezierCurveTo(-L * 0.24, -L * 0.5, L * 0.42, -L * 0.66, L * 0.78, -L * 0.24); c.quadraticCurveTo(L * 0.94, -L * 0.08, L * 1.08, 0); c.quadraticCurveTo(L * 0.94, L * 0.08, L * 0.78, L * 0.24); c.bezierCurveTo(L * 0.42, L * 0.66, -L * 0.24, L * 0.5, L * 0.06, 0); c.closePath(); };
  f(); const g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, ton(t, h - 0.3)); g.addColorStop(0.55, ton(t, h)); g.addColorStop(1, ton(t, h + 0.24)); c.fillStyle = g; c.fill(); c.strokeStyle = t.tief; c.lineWidth = Math.max(1.6, L * 0.045); c.stroke();
  c.save(); f(); c.clip(); const ob = Math.cos(a) >= 0 ? -1 : 1; c.fillStyle = "rgba(255,255,210,0.15)"; c.fillRect(-L, ob < 0 ? -L : 0, L * 2.4, L); c.fillStyle = alpha(t.tief, 0.2); c.fillRect(-L, ob < 0 ? 0 : -L, L * 2.4, L);
  c.strokeStyle = alpha(t.licht, 0.75); c.lineWidth = Math.max(1, L * 0.032); c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); for (const q of [0.12, 0.3, 0.48, 0.66]) for (const s of [-1, 1]) { c.moveTo(L * q, 0); c.quadraticCurveTo(L * (q + 0.1), s * L * 0.2, L * (q + 0.2), s * L * 0.42); } c.stroke();
  if (loecher) { c.fillStyle = t.tief; for (const q of [0.26, 0.46, 0.64]) for (const s of [-1, 1]) { oval(c, L * q, s * L * 0.2, L * 0.07, L * 0.028, s * 0.9); c.fill(); } }
  c.restore(); c.restore();
}

export const OHR_R = 78;
/** Busch aus Riesenblättern. */
export function ohrBild(m: Maler, name: string, t: Laubton, v: number): Bild {
  const R = OHR_R;
  return baustein(m, `ohr-${name}-${v}`, R * 2.7, R * 2.7, R * 1.35, R * 1.35, (c) => {
    const r = wuerfel(v * 43 + 11); c.fillStyle = t.tief; oval(c, 0, 0, R * 0.7, R * 0.62); c.fill();
    for (const [n, ab, l, h] of [[8, 0.42, 0.66, 0.12], [7, 0.26, 0.62, 0.42], [5, 0.08, 0.54, 0.76]] as const) { const a0 = r() * 6.28; if (n < 8) { c.fillStyle = alpha(t.tief, 0.32); oval(c, 0, 4, R * (ab + l * 0.8), R * (ab + l * 0.72)); c.fill(); } for (const a of Array.from({ length: n }, (_, i) => a0 + ((i + (r() - 0.5) * 0.5) / n) * 6.2832).sort((p, q) => Math.sin(p) - Math.sin(q))) ohrblatt(c, Math.cos(a) * R * ab, Math.sin(a) * R * ab * 0.9, a + (r() - 0.5) * 0.3, R * l * (0.88 + r() * 0.24), t, h - Math.sin(a) * 0.12, r() > 0.6); }
  }, 1.1);
}

/** Tropische Blüte mit langem Stempel. */
export function bluete(c: Ctx, x: number, y: number, r: number, f: string, rnd: () => number): void {
  const a0 = rnd() * 6.28; c.fillStyle = "rgba(4,30,20,0.35)"; oval(c, x + 1.5, y + r * 0.4, r * 1.05, r * 0.9); c.fill();
  for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * 0.2, -r * 0.7, r * 1.05, -r * 0.62, r * 1.05, 0); c.bezierCurveTo(r * 1.05, r * 0.62, r * 0.2, r * 0.7, 0, 0); c.closePath(); const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, shade(f, -0.45)); g.addColorStop(0.45, f); g.addColorStop(1, shade(f, 0.35)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(f, -0.55); c.lineWidth = Math.max(0.9, r * 0.08); c.stroke(); c.restore(); }
  halm(c, x, y, x + r * 0.2, y - r * 0.4, x + r * 0.42, y - r * 0.62, r * 0.24); c.fillStyle = "#FFE27A"; c.fill(); oval(c, x + r * 0.42, y - r * 0.62, r * 0.15, r * 0.15); c.fillStyle = "#FFB52E"; c.fill();
}
/** Große Pflanze mit Bodenschatten an fester Stelle. */
export const schattenUnter = (c: Ctx, x: number, y: number, r: number, f = "#062218", a = 0.42): void => bodenSchatten(c, x + r * 0.2, y + r * 0.3, r * 1.25, r * 0.9, a, f);

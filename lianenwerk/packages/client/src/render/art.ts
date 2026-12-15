// Gemeinsame Zeichenwerkzeuge im „dicken Cartoon“-Stil (Kapitel 4). Alles in Welt-Einheiten (1 Zelle = 50).
export const CELL = 50;
export const INK = "#2B2D42";
export const WORLD_W = 1600;
export const WORLD_H = 900;

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

// ---------- Farben ----------

export function hexToRgb(h: string): [number, number, number] {
  const s = h.replace("#", "");
  const n = parseInt(s.length === 3 ? s.split("").map((c) => c + c).join("") : s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgb(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}
/** amount > 0 heller, < 0 dunkler (−1 … 1). */
export function shade(h: string, amount: number): string {
  const [r, g, b] = hexToRgb(h);
  if (amount >= 0) return rgb(r + (255 - r) * amount, g + (255 - g) * amount, b + (255 - b) * amount);
  return rgb(r * (1 + amount), g * (1 + amount), b * (1 + amount));
}
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a), [r2, g2, b2] = hexToRgb(b);
  return rgb(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}
export function alpha(h: string, a: number): string {
  const [r, g, b] = hexToRgb(h);
  return `rgba(${r},${g},${b},${a})`;
}

// ---------- Formen ----------

export function rrect(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

export function ellipse(c: Ctx, x: number, y: number, rx: number, ry: number): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2);
}

export function polygon(c: Ctx, pts: number[]): void {
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
}

/** Gefüllte Form mit dicker Kontur. Erwartet einen offenen Pfad. */
export function inkFill(c: Ctx, fill: string | CanvasGradient, lw = 3.5): void {
  c.fillStyle = fill;
  c.fill();
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.stroke();
}

/** 2,5D-Körper: Vorderseite in Grundfarbe, helle Oberseite, dunkle Seite, Kontur. */
export function block(c: Ctx, x: number, y: number, w: number, h: number, depth: number, color: string, r = 6, lw = 3.5): void {
  // Seite/Unterkante
  rrect(c, x, y, w, h + depth, r);
  c.fillStyle = shade(color, -0.3);
  c.fill();
  // Oberseite + Vorderseite
  rrect(c, x, y, w, h, r);
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, shade(color, 0.28));
  g.addColorStop(0.35, color);
  g.addColorStop(1, shade(color, -0.08));
  c.fillStyle = g;
  c.fill();
  rrect(c, x, y, w, h + depth, r);
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.stroke();
}

/** Weißer Glanzstreifen (30–60 % Deckkraft). */
export function gloss(c: Ctx, x: number, y: number, w: number, h: number, a = 0.5): void {
  c.save();
  c.fillStyle = `rgba(255,255,255,${a})`;
  rrect(c, x, y, w, h, Math.min(w, h) / 2);
  c.fill();
  c.restore();
}

export function glint(c: Ctx, x: number, y: number, r: number): void {
  c.fillStyle = "rgba(255,255,255,0.9)";
  ellipse(c, x, y, r, r);
  c.fill();
}

/** Weicher, flacher Schatten (Ellipse, 25 % schwarz). */
export function dropShadow(c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.25): void {
  c.fillStyle = `rgba(0,0,0,${a})`;
  ellipse(c, x, y, rx, ry);
  c.fill();
}

/** Ein runder Körper mit radialem Verlauf, Kontur und Glanz. */
export function ball(c: Ctx, x: number, y: number, r: number, color: string, lw = 3.5): void {
  ellipse(c, x, y, r, r);
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, shade(color, 0.35));
  g.addColorStop(0.55, color);
  g.addColorStop(1, shade(color, -0.25));
  inkFill(c, g, lw);
  gloss(c, x - r * 0.55, y - r * 0.7, r * 0.7, r * 0.28, 0.55);
}

/** Zwei Linsen-Augen eines Rostlings. look: −1 … 1 (Blickrichtung). */
export function lensEyes(c: Ctx, x: number, y: number, gap: number, r: number, glow = "#19D3C5", look = 0.3): void {
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    ellipse(c, ex, y, r, r);
    inkFill(c, "#1d1f30", Math.max(1.6, r * 0.45));
    ellipse(c, ex + look * r * 0.35, y, r * 0.55, r * 0.55);
    c.fillStyle = glow;
    c.fill();
    glint(c, ex + look * r * 0.35 - r * 0.2, y - r * 0.25, r * 0.22);
  }
}

/** Warnlicht auf dem Kopf. phase 0..1 blinkt. */
export function warnLight(c: Ctx, x: number, y: number, r: number, on: boolean): void {
  c.fillStyle = INK;
  rrect(c, x - r * 0.9, y + r * 0.3, r * 1.8, r * 0.8, 2);
  c.fill();
  ellipse(c, x, y, r, r);
  inkFill(c, on ? "#FF4D4F" : "#B33A3C", Math.max(1.5, r * 0.45));
  if (on) {
    c.fillStyle = "rgba(255,90,90,0.35)";
    ellipse(c, x, y, r * 2.2, r * 2.2);
    c.fill();
  }
  glint(c, x - r * 0.3, y - r * 0.3, r * 0.3);
}

export function gearPath(c: Ctx, x: number, y: number, rOuter: number, rInner: number, teeth: number, rot = 0): void {
  c.beginPath();
  const n = teeth * 2;
  for (let i = 0; i <= n * 2; i++) {
    const a = rot + (i / (n * 2)) * Math.PI * 2;
    const tooth = Math.floor(i / 2) % 2 === 0;
    const r = tooth ? rOuter : rInner;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
}

export function wheel(c: Ctx, x: number, y: number, r: number, rot: number, color = "#3d4058"): void {
  ellipse(c, x, y, r, r);
  inkFill(c, color, Math.max(1.8, r * 0.35));
  c.strokeStyle = shade(color, 0.35);
  c.lineWidth = Math.max(1.2, r * 0.22);
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * Math.PI * 2) / 3;
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7);
  }
  c.stroke();
  ellipse(c, x, y, r * 0.28, r * 0.28);
  c.fillStyle = "#c9cfdb";
  c.fill();
}

export function tracks(c: Ctx, x: number, y: number, w: number, h: number, rot: number): void {
  rrect(c, x - w / 2, y - h / 2, w, h, h / 2);
  inkFill(c, "#3d4058", 3);
  c.save();
  rrect(c, x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4, h / 2 - 2);
  c.clip();
  c.strokeStyle = "#6b7090";
  c.lineWidth = 2;
  const step = 7;
  const off = ((rot * 10) % step + step) % step;
  for (let px = x - w / 2 - step + off; px < x + w / 2 + step; px += step) {
    c.beginPath();
    c.moveTo(px, y - h / 2);
    c.lineTo(px - 3, y + h / 2);
    c.stroke();
  }
  c.restore();
  for (const s of [-1, 1]) wheel(c, x + s * (w / 2 - h / 2), y, h * 0.36, rot, "#555a78");
}

export function rotor(c: Ctx, x: number, y: number, r: number, spin: number): void {
  c.save();
  c.translate(x, y);
  c.scale(1, 0.35);
  c.fillStyle = "rgba(200,220,235,0.35)";
  ellipse(c, 0, 0, r, r);
  c.fill();
  c.rotate(spin);
  c.fillStyle = "#4a4f6a";
  c.strokeStyle = INK;
  c.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI / 2 * i);
    rrect(c, -r, -r * 0.12, r * 2, r * 0.24, r * 0.1);
    c.fill();
    c.stroke();
  }
  c.restore();
  ellipse(c, x, y, r * 0.18, r * 0.18);
  inkFill(c, "#8D99AE", 1.8);
}

// ---------- Rauschen für Bodentexturen ----------

export function hash2(x: number, y: number, s = 0): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise(x: number, y: number, s = 0): number {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number, s = 0, oct = 3): number {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { v += amp * valueNoise(x * f, y * f, s + i * 17); amp *= 0.5; f *= 2; }
  return v;
}

// ---------- Easing ----------

export const ease = {
  outBack: (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  outCubic: (t: number) => 1 - Math.pow(1 - t, 3),
  inQuad: (t: number) => t * t,
  outElastic: (t: number) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
};

export function clamp01(t: number): number { return t < 0 ? 0 : t > 1 ? 1 : t; }

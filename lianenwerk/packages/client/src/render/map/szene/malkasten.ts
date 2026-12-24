// Malkasten für die detailreichen Karten: Zufall, Stempel (vorgemalte Bausteine), Kacheln, weiche Schatten, Umrisse.
// Alles in Welt-Einheiten (1 Zelle = 50). Jede Zeichnung hängt nur an festen Zufallszahlen, damit das Feld und die
// Landschaft daneben (eigene Leinwand, andere Auflösung) nahtlos zusammenpassen.
import { alpha, fbm, hexToRgb, mix, shade, type Ctx } from "../../art";

export interface Flaeche { x0: number; y0: number; x1: number; y1: number }

/** Ein vorgemalter Baustein: Leinwand mit Bezugspunkt (Welt-Einheiten). */
export interface Bild { cv: CanvasImageSource; w: number; h: number; ox: number; oy: number }

export interface Maler {
  c: Ctx;
  /** Bildpunkte je Welt-Einheit. */
  k: number;
  /** Feine Einzelheiten (Halme, Kiesel, Risse) nur, wenn man sie sehen kann – Vorschaubilder kommen ohne aus. */
  fein: boolean;
  /** Der sichtbare Ausschnitt der Welt. */
  A: Flaeche;
  stempel: Map<string, Bild>;
}

export function neuerMaler(c: Ctx, k: number, A: Flaeche): Maler {
  return { c, k, fein: k >= 0.42, A, stempel: new Map() };
}

export const sichtbar = (m: Maler, x: number, y: number, r: number): boolean =>
  x + r > m.A.x0 && x - r < m.A.x1 && y + r > m.A.y0 && y - r < m.A.y1;

// ---------- Zufall ----------

/** Fester Zufall aus einer Startzahl (gleiche Folge bei jedem Zeichnen). */
export function wuerfel(seed: number): () => number {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Startzahl aus einem Ort (für Dinge, die an einer Stelle liegen). */
export const ortSeed = (x: number, y: number, s = 0): number => (Math.round(x * 7.3) * 73856093) ^ (Math.round(y * 7.3) * 19349663) ^ (s * 83492791);

// ---------- Leinwände ----------

export function leinwand(w: number, h: number): { cv: OffscreenCanvas | HTMLCanvasElement; c: Ctx } {
  const W = Math.max(1, Math.ceil(w)), H = Math.max(1, Math.ceil(h));
  const cv = typeof document !== "undefined"
    ? Object.assign(document.createElement("canvas"), { width: W, height: H })
    : new OffscreenCanvas(W, H);
  return { cv, c: cv.getContext("2d") as Ctx };
}

/** Holt oder malt einen Baustein. `s` = größter Maßstab, in dem er gesetzt wird. */
export function baustein(m: Maler, key: string, w: number, h: number, ox: number, oy: number, malen: (c: Ctx) => void, s = 1): Bild {
  const hit = m.stempel.get(key);
  if (hit) return hit;
  const k = m.k * s;
  const { cv, c } = leinwand(w * k, h * k);
  c.setTransform(k, 0, 0, k, ox * k, oy * k);
  c.lineJoin = "round"; c.lineCap = "round";
  malen(c);
  const b: Bild = { cv: cv as CanvasImageSource, w, h, ox, oy };
  m.stempel.set(key, b);
  return b;
}

export function setze(m: Maler, b: Bild, x: number, y: number, s = 1, spiegel = false, dreh = 0): void {
  if (!sichtbar(m, x, y, Math.max(b.w, b.h) * s)) return;
  const c = m.c;
  c.save();
  c.translate(x, y);
  if (dreh) c.rotate(dreh);
  c.scale(spiegel ? -s : s, s);
  c.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h);
  c.restore();
}

/** Füllt den Ausschnitt mit einer nahtlosen Kachel (Größe in Welt-Einheiten). `form` begrenzt die Fläche, sonst alles. */
export function kachel(m: Maler, key: string, gross: number, malen: (c: Ctx, wrap: (x: number, y: number, r: number, f: (x: number, y: number) => void) => void) => void, form?: () => void, a = 1): void {
  let b = m.stempel.get(key);
  if (!b) {
    const px = Math.max(8, Math.round(gross * m.k)), k = px / gross;
    const { cv, c } = leinwand(px, px);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.lineJoin = "round"; c.lineCap = "round";
    // Was über den Rand ragt, taucht gegenüber wieder auf
    malen(c, (x, y, r, f) => {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const X = x + i * gross, Y = y + j * gross;
        if (X + r > 0 && X - r < gross && Y + r > 0 && Y - r < gross) f(X, Y);
      }
    });
    b = { cv: cv as CanvasImageSource, w: gross, h: gross, ox: 0, oy: 0 };
    m.stempel.set(key, b);
  }
  const c = m.c, A = m.A;
  c.save();
  if (form) { form(); c.clip(); }
  c.globalAlpha *= a;
  const mu = c.createPattern(b.cv, "repeat");
  if (mu) {
    // Muster in Bildpunkten malen, am Weltursprung verankert
    const px = (b.cv as HTMLCanvasElement).width, k = px / gross;
    const x0 = Math.floor(A.x0 / gross) * gross, y0 = Math.floor(A.y0 / gross) * gross;
    c.translate(x0, y0);
    c.scale(1 / k, 1 / k);
    c.fillStyle = mu;
    c.fillRect(0, 0, (A.x1 - x0) * k + 2, (A.y1 - y0) * k + 2);
  }
  c.restore();
}

/** Grobes Farbbild (ein Punkt je `schritt` Einheiten), weich hochgezogen: Licht und Schatten auf dem Boden. */
export function farbfeld(m: Maler, schritt: number, farbe: (x: number, y: number, aus: number[]) => void): void {
  const A = m.A, x0 = Math.floor(A.x0 / schritt - 1) * schritt, y0 = Math.floor(A.y0 / schritt - 1) * schritt;
  const w = Math.ceil((A.x1 - x0) / schritt) + 2, h = Math.ceil((A.y1 - y0) / schritt) + 2;
  const { cv, c } = leinwand(w, h);
  const img = c.createImageData(w, h), d = img.data, aus = [0, 0, 0, 255];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    aus[3] = 255;
    farbe(x0 + (i + 0.5) * schritt, y0 + (j + 0.5) * schritt, aus);
    const o = (j * w + i) * 4;
    d[o] = aus[0]; d[o + 1] = aus[1]; d[o + 2] = aus[2]; d[o + 3] = aus[3];
  }
  c.putImageData(img, 0, 0);
  m.c.save();
  m.c.imageSmoothingEnabled = true;
  m.c.imageSmoothingQuality = "high";
  m.c.drawImage(cv as CanvasImageSource, x0, y0, w * schritt, h * schritt);
  m.c.restore();
}

/** Farbverlauf aus mehreren Stützen als schnelle Funktion t (0..1) → aus[r,g,b]. */
export function rampe(farben: string[]): (t: number, aus: number[]) => void {
  const p = farben.map(hexToRgb), n = p.length - 1;
  return (t, aus) => {
    const f = Math.max(0, Math.min(0.9999, t)) * n, i = Math.floor(f), u = f - i, a = p[i], b = p[i + 1];
    aus[0] = a[0] + (b[0] - a[0]) * u; aus[1] = a[1] + (b[1] - a[1]) * u; aus[2] = a[2] + (b[2] - a[2]) * u;
  };
}

// ---------- Formen ----------

export type Pkt = [number, number];

export function zug(c: Ctx, p: readonly Pkt[], zu = true): void {
  c.beginPath();
  for (let i = 0; i < p.length; i++) if (i) c.lineTo(p[i][0], p[i][1]); else c.moveTo(p[0][0], p[0][1]);
  if (zu) c.closePath();
}

/** Vieleck mit runden Ecken. */
export function rund(c: Ctx, p: readonly Pkt[], r: number): void {
  const n = p.length;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p[(i + n - 1) % n], [bx, by] = p[i], [cx, cy] = p[(i + 1) % n];
    const l1 = Math.hypot(ax - bx, ay - by) || 1, l2 = Math.hypot(cx - bx, cy - by) || 1, q = Math.min(r, l1 * 0.45, l2 * 0.45);
    const sx = bx + ((ax - bx) / l1) * q, sy = by + ((ay - by) / l1) * q;
    if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy);
    c.quadraticCurveTo(bx, by, bx + ((cx - bx) / l2) * q, by + ((cy - by) / l2) * q);
  }
  c.closePath();
}

export function rrundeck(c: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  rund(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
}

/** Weiche geschlossene Kurve durch die Mittelpunkte der Kanten. */
export function weich(c: Ctx, p: readonly Pkt[]): void {
  const n = p.length;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % n], mx = (ax + bx) / 2, my = (ay + by) / 2;
    if (!i) { const [zx, zy] = p[n - 1]; c.moveTo((zx + ax) / 2, (zy + ay) / 2); }
    c.quadraticCurveTo(ax, ay, mx, my);
  }
  c.closePath();
}

/** Unregelmäßiger runder Klecks. */
export function klecks(x: number, y: number, rx: number, ry: number, rnd: () => number, n = 9, wob = 0.22): Pkt[] {
  const p: Pkt[] = [], a0 = rnd() * 6.28;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 6.2832, q = 1 - wob / 2 + rnd() * wob;
    p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]);
  }
  return p;
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, dreh = 0): void {
  c.beginPath();
  c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), dreh, 0, Math.PI * 2);
}

/** Linie, die von dick nach dünn ausläuft (Halme, Äste, Risse). */
export function halm(c: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, b: number): void {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * b * 0.5, ny = (dx / l) * b * 0.5;
  c.beginPath();
  c.moveTo(x0 + nx, y0 + ny);
  c.quadraticCurveTo(cx + nx * 0.7, cy + ny * 0.7, x1, y1);
  c.quadraticCurveTo(cx - nx * 0.7, cy - ny * 0.7, x0 - nx, y0 - ny);
  c.closePath();
}

// ---------- Licht ----------

/** Weicher Schattenfleck am Boden. */
export function bodenSchatten(c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.3, farbe = "#0C1D12"): void {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
  g.addColorStop(0, alpha(farbe, a)); g.addColorStop(0.55, alpha(farbe, a * 0.6)); g.addColorStop(1, alpha(farbe, 0));
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

/** Lichtschein (addiert). */
export function schein(c: Ctx, x: number, y: number, r: number, farbe: string, a: number): void {
  c.save();
  c.globalCompositeOperation = "lighter";
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(farbe, a)); g.addColorStop(0.45, alpha(farbe, a * 0.38)); g.addColorStop(1, alpha(farbe, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}

/**
 * Schlagschatten eines Umrisses. Fein: Die Form selbst liegt weit außerhalb, zu sehen ist nur ihr weichgezeichneter
 * Schatten; grob: dieselbe Form versetzt.
 */
export function schlagschatten(m: Maler, form: (c: Ctx) => void, dx: number, dy: number, weichheit: number, a: number, farbe = "#1A1420"): void {
  const c = m.c;
  c.save();
  if (m.fein && weichheit) {
    const weg = 6000;
    c.shadowColor = alpha(farbe, a); c.shadowBlur = weichheit * m.k; c.shadowOffsetX = weg * m.k; c.shadowOffsetY = 0;
    c.translate(dx - weg, dy); c.fillStyle = "#000";
  } else { c.translate(dx, dy); c.fillStyle = alpha(farbe, a * 0.8); }
  form(c); c.fill();
  c.restore();
}

/** Verlauf mit drei Tönen einer Farbe. */
export function verlauf(c: Ctx, x0: number, y0: number, x1: number, y1: number, farbe: string, hell = 0.2, dunkel = 0.2): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, shade(farbe, hell)); g.addColorStop(0.5, farbe); g.addColorStop(1, shade(farbe, -dunkel));
  return g;
}

export { alpha, fbm, mix, shade };

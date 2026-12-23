// Logo „Lianenwerk“ (13.1 Nr. 2), prozedural: Buchstaben aus geflochtenen Lianen, ein Zahnrad als i-Punkt,
// ein großes Kupferzahnrad hinter dem L, eine Liane webt sich durch das Wort, Blätter wiegen sich.
import { gearPath } from "./art";

/** Warme Kontur wie bei allen neuen Zeichnungen. */
const INK = "#2C1407";
const WORD = "Lianenwerk";
const FONT = (px: number) => `400 ${px}px "Lilita One", Fredoka, ui-rounded, system-ui, sans-serif`;

interface Layout {
  W: number; H: number; F: number; dpr: number; x0: number; base: number;
  /** linke Kante jedes Buchstabens und seine Breite */
  xs: number[]; ws: number[];
  capH: number;
  dot: { x: number; y: number; r: number };
}

interface Leaf { x: number; y: number; ang: number; len: number; ph: number }

/** Zeichnet das Logo in eine Leinwand; `draw(t)` animiert Zahnräder und Blätter. */
export class Logo {
  private back: HTMLCanvasElement | null = null;
  private front: HTMLCanvasElement | null = null;
  private L: Layout | null = null;
  private leaves: Leaf[] = [];
  private c: CanvasRenderingContext2D;

  constructor(private cv: HTMLCanvasElement) {
    this.c = cv.getContext("2d")!;
  }

  /** Neu aufbauen (Größe oder Schrift geändert). `w`, `h` in CSS-Pixeln. */
  build(w: number, h: number, dpr: number): void {
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    this.cv.width = W; this.cv.height = H;
    const m = document.createElement("canvas").getContext("2d")!;
    m.font = FONT(100);
    const wide = m.measureText(WORD).width;
    const F = Math.min((W * 0.84) / wide * 100, H * 0.62);
    m.font = FONT(F);
    const total = m.measureText(WORD).width;
    const x0 = (W - total) / 2;
    const base = H * 0.68;
    const xs: number[] = [], ws: number[] = [];
    for (let i = 0; i < WORD.length; i++) {
      xs.push(x0 + m.measureText(WORD.slice(0, i)).width);
      ws.push(m.measureText(WORD[i]).width);
    }
    const capH = m.measureText("L").actualBoundingBoxAscent || F * 0.7;
    this.L = { W, H, F, dpr, x0, base, xs, ws, capH, dot: findDot(F, xs[1], base, ws[1]) };
    this.back = this.paintBack();
    this.front = this.paintFront(m);
    const { xs: X, ws: Wd } = this.L;
    // Blätter: am L oben, am k oben, an der Liane unten
    this.leaves = [
      { x: X[0] + Wd[0] * 0.28, y: base - capH * 0.98, ang: -2.3, len: F * 0.26, ph: 0 },
      { x: X[0] + Wd[0] * 0.3, y: base - capH * 0.98, ang: -1.35, len: F * 0.2, ph: 1.3 },
      { x: X[9] + Wd[9] * 0.25, y: base - capH * 0.97, ang: -0.9, len: F * 0.24, ph: 2.1 },
      { x: X[6] + Wd[6] * 0.5, y: base + F * 0.06, ang: 1.9, len: F * 0.18, ph: 0.7 },
      { x: X[3] + Wd[3] * 0.4, y: base + F * 0.07, ang: 1.2, len: F * 0.16, ph: 2.8 },
    ];
  }

  /** Hintere Ebene: Liane, die hinter dem Wort entlangläuft. */
  private paintBack(): HTMLCanvasElement {
    const L = this.L!;
    const cv = document.createElement("canvas");
    cv.width = L.W; cv.height = L.H;
    const c = cv.getContext("2d")!;
    vine(c, L, () => true);
    return cv;
  }

  /** Vordere Ebene: Buchstaben aus Lianen, darüber die Liane an jedem zweiten Buchstaben (gewebt). */
  private paintFront(m: CanvasRenderingContext2D): HTMLCanvasElement {
    const L = this.L!;
    const cv = document.createElement("canvas");
    cv.width = L.W; cv.height = L.H;
    const c = cv.getContext("2d")!;
    c.font = m.font;
    c.textBaseline = "alphabetic";
    c.lineJoin = "round";
    // Schatten und Kontur
    // Dunkler Schlagschatten, darüber heller Rand (6 px), dann die dunkle Kontur: auf Grün klar lesbar (Teil 4, B1)
    const rand = L.F * 0.15 + 12 * L.dpr;
    c.strokeStyle = "rgba(10,26,20,.9)";
    c.lineWidth = rand;
    c.strokeText(WORD, L.x0, L.base + L.F * 0.085 + 7 * L.dpr);
    c.strokeStyle = "#FFF3D9";
    c.strokeText(WORD, L.x0, L.base + L.F * 0.085);
    c.strokeText(WORD, L.x0, L.base);
    c.fillStyle = INK;
    c.fillText(WORD, L.x0, L.base + L.F * 0.085);
    c.strokeStyle = INK;
    c.lineWidth = L.F * 0.15;
    c.strokeText(WORD, L.x0, L.base + L.F * 0.085);
    c.strokeText(WORD, L.x0, L.base);
    // Füllung mit Lianengeflecht (nur innerhalb der Buchstaben)
    const fill = document.createElement("canvas");
    fill.width = L.W; fill.height = L.H;
    const f = fill.getContext("2d")!;
    f.font = m.font;
    const g = f.createLinearGradient(0, L.base - L.capH, 0, L.base);
    g.addColorStop(0, "#B8F07E");
    g.addColorStop(0.45, "#2FBF71");
    g.addColorStop(1, "#1B7F4C");
    f.fillStyle = g;
    f.fillText(WORD, L.x0, L.base);
    f.globalCompositeOperation = "source-atop";
    braid(f, L);
    // Glanz oben
    f.fillStyle = "rgba(255,255,255,0.22)";
    f.beginPath();
    f.ellipse(L.W / 2, L.base - L.capH * 0.92, L.W * 0.48, L.capH * 0.3, 0, 0, Math.PI * 2);
    f.fill();
    c.drawImage(fill, 0, 0);
    // Gewebt: Liane vor jedem zweiten Buchstaben
    vine(c, L, (i) => i % 2 === 1);
    return cv;
  }

  draw(t: number): void {
    const L = this.L;
    if (!L || !this.back || !this.front) return;
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, L.W, L.H);
    c.lineJoin = "round"; c.lineCap = "round";
    // Großes Kupferzahnrad hinter dem L
    const gx = L.xs[0] + L.ws[0] * 0.1, gy = L.base - L.capH * 0.82, gr = L.F * 0.36;
    gear(c, gx, gy, gr, 11, -t * 0.35, "#E0863C", L.F);
    // Kleines Zahnrad hinter dem k, greift gegenläufig
    const kx = L.xs[9] + L.ws[9] * 0.95, ky = L.base - L.capH * 0.2, kr = L.F * 0.2;
    gear(c, kx, ky, kr, 8, t * 0.6, "#19D3C5", L.F);
    c.drawImage(this.back, 0, 0);
    c.drawImage(this.front, 0, 0);
    // Blätter wiegen sich
    for (const lf of this.leaves) leaf(c, lf.x, lf.y, lf.ang + Math.sin(t * 1.6 + lf.ph) * 0.12, lf.len, L.F);
    // Zahnrad als i-Punkt
    gear(c, L.dot.x, L.dot.y, L.dot.r, 8, t * 0.9, "#F2C14E", L.F);
  }
}

/** Findet den Punkt des „i“ (oberster Pixelklumpen), damit das Zahnrad ihn genau verdeckt. */
function findDot(F: number, x: number, base: number, w: number): { x: number; y: number; r: number } {
  const S = Math.ceil(F * 1.2);
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w + 4); cv.height = S;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  c.font = FONT(F);
  c.fillStyle = "#000";
  const by = Math.round(F);
  c.fillText("i", 2, by);
  const img = c.getImageData(0, 0, cv.width, cv.height).data;
  const rowFilled = (y: number) => { for (let xx = 0; xx < cv.width; xx++) if (img[(y * cv.width + xx) * 4 + 3] > 40) return true; return false; };
  let top = -1, bottom = -1;
  for (let y = 0; y < S; y++) {
    const f = rowFilled(y);
    if (top < 0 && f) top = y;
    else if (top >= 0 && !f) { bottom = y; break; }
  }
  if (top < 0 || bottom < 0) return { x: x + w / 2, y: base - F * 0.78, r: F * 0.13 };
  const cy = (top + bottom) / 2;
  return { x: x + w / 2, y: base - (by - cy), r: Math.max((bottom - top) * 0.78, F * 0.1) };
}

function gear(c: CanvasRenderingContext2D, x: number, y: number, r: number, teeth: number, rot: number, color: string, F: number): void {
  c.save();
  gearPath(c, x, y, r, r * 0.78, teeth, rot);
  c.fillStyle = color;
  c.fill();
  c.lineWidth = F * 0.045;
  c.strokeStyle = INK;
  c.stroke();
  c.beginPath();
  c.arc(x, y, r * 0.36, 0, Math.PI * 2);
  c.fillStyle = "#FFF6E5";
  c.fill();
  c.stroke();
  c.fillStyle = "rgba(255,255,255,0.35)";
  c.beginPath();
  c.arc(x - r * 0.3, y - r * 0.32, r * 0.18, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** Diagonal gedrehte Lianenstränge: dunkle Furchen und helle Glanzlinien, dazu Knoten-Ringe. */
function braid(c: CanvasRenderingContext2D, L: Layout): void {
  const step = L.F * 0.16;
  c.lineCap = "round";
  for (let k = -L.H * 2; k < L.W + L.H; k += step) {
    c.beginPath();
    for (let y = 0; y <= L.H; y += 4) {
      const x = k + y * 0.55 + Math.sin(y / (L.F * 0.12) + k * 0.05) * L.F * 0.025;
      if (y === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = "rgba(20,90,52,0.42)";
    c.lineWidth = L.F * 0.04;
    c.stroke();
    c.save();
    c.translate(L.F * 0.035, -L.F * 0.01);
    c.strokeStyle = "rgba(220,255,190,0.38)";
    c.lineWidth = L.F * 0.016;
    c.stroke();
    c.restore();
  }
  // Knoten: kurze dunkle Ringe quer über jedem Buchstaben
  c.strokeStyle = "rgba(20,90,52,0.45)";
  c.lineWidth = L.F * 0.03;
  for (let i = 0; i < L.xs.length; i++) {
    const y = L.base - L.capH * (0.3 + ((i * 37) % 40) / 100);
    c.beginPath();
    c.moveTo(L.xs[i], y);
    c.quadraticCurveTo(L.xs[i] + L.ws[i] / 2, y + L.F * 0.05, L.xs[i] + L.ws[i], y);
    c.stroke();
  }
}

/** Eine Liane unter dem Wort; `which(i)` wählt, an welchen Buchstaben sie gezeichnet wird (Weben). */
function vine(c: CanvasRenderingContext2D, L: Layout, which: (i: number) => boolean): void {
  const y0 = L.base - L.F * 0.1;
  const amp = L.F * 0.07;
  const left = L.x0 - L.F * 0.35, right = L.xs[9] + L.ws[9] + L.F * 0.25;
  const yAt = (x: number) => y0 + Math.sin((x - left) / (L.F * 0.42)) * amp;
  c.save();
  c.beginPath();
  let any = false;
  for (let i = 0; i < L.xs.length; i++) {
    if (!which(i)) continue;
    any = true;
    const a = i === 0 ? left - 10 : L.xs[i] + L.ws[i] * 0.15;
    const b = i === L.xs.length - 1 ? right + 10 : L.xs[i] + L.ws[i] * 0.85;
    c.rect(a, 0, b - a, L.H);
  }
  if (!any) { c.restore(); return; }
  c.clip();
  c.beginPath();
  for (let x = left; x <= right; x += 3) { const y = yAt(x); if (x === left) c.moveTo(x, y); else c.lineTo(x, y); }
  c.lineCap = "round";
  c.strokeStyle = INK;
  c.lineWidth = L.F * 0.11;
  c.stroke();
  c.strokeStyle = "#5FAE3A";
  c.lineWidth = L.F * 0.065;
  c.stroke();
  c.strokeStyle = "rgba(220,255,190,0.6)";
  c.lineWidth = L.F * 0.02;
  c.translate(0, -L.F * 0.015);
  c.stroke();
  c.restore();
}

function leaf(c: CanvasRenderingContext2D, x: number, y: number, ang: number, len: number, F: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  // Stiel
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.25, -len * 0.1, len * 0.35, 0);
  c.strokeStyle = INK;
  c.lineWidth = F * 0.035;
  c.stroke();
  // Blatt
  c.beginPath();
  c.moveTo(len * 0.3, 0);
  c.quadraticCurveTo(len * 0.62, -len * 0.42, len, 0);
  c.quadraticCurveTo(len * 0.62, len * 0.42, len * 0.3, 0);
  c.closePath();
  c.fillStyle = "#4FC36A";
  c.fill();
  c.lineWidth = F * 0.03;
  c.stroke();
  c.beginPath();
  c.moveTo(len * 0.36, 0);
  c.lineTo(len * 0.9, 0);
  c.strokeStyle = "rgba(20,90,52,0.7)";
  c.lineWidth = F * 0.014;
  c.stroke();
  c.restore();
}

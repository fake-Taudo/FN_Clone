// Bauteile für alles Gebaute: Kästen, Zylinder, Rohre, Zahnräder, Nieten, Warnstreifen, Lampen, Bretterwände.
import type { Ctx } from "../../art";
import { alpha, bodenSchatten, klecks, mix, oval, rrundeck, rund, schein, shade, zug, type Pkt } from "./malkasten";

export const K = "#20160F";

export const fuell = (c: Ctx, p: readonly Pkt[], f: string | CanvasGradient, lw = 2, k = K): void => { zug(c, p); c.fillStyle = f; c.fill(); if (lw) { c.strokeStyle = k; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } };
export const kasten = (c: Ctx, x: number, y: number, w: number, h: number, f: string | CanvasGradient, lw = 2, k = K): void => fuell(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, lw, k);
export const linie = (c: Ctx, p: readonly Pkt[], f: string, w: number): void => { zug(c, p, false); c.strokeStyle = f; c.lineWidth = w; c.stroke(); };
export const senk = (c: Ctx, y0: number, y1: number, f: string, h = 0.16, d = 0.22): CanvasGradient => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(f, h)); g.addColorStop(1, shade(f, -d)); return g; };
/** Rundung von links nach rechts: heller Streifen links, dunkle rechte Seite. */
export const walze = (c: Ctx, x0: number, x1: number, f: string, h = 0.38, d = 0.5): CanvasGradient => { const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, shade(f, -0.22)); g.addColorStop(0.2, shade(f, h)); g.addColorStop(0.36, shade(f, h * 0.35)); g.addColorStop(0.62, shade(f, -0.1)); g.addColorStop(1, shade(f, -d)); return g; };

export function kreis(c: Ctx, x: number, y: number, r: number, f: string | CanvasGradient, lw = 0, k = K, ry = r): void { oval(c, x, y, r, ry); c.fillStyle = f; c.fill(); if (lw) { c.strokeStyle = k; c.lineWidth = lw; c.stroke(); } }

export function niete(c: Ctx, x: number, y: number, r: number, f: string): void { oval(c, x + r * 0.3, y + r * 0.4, r, r); c.fillStyle = shade(f, -0.55); c.fill(); oval(c, x, y, r, r); c.fillStyle = f; c.fill(); oval(c, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.36); c.fillStyle = shade(f, 0.55); c.fill(); }

/** Kasten schräg von vorn: Vorderseite w × h auf dem Fußpunkt (x, y), darüber der Deckel mit Tiefe t. */
export function quader(c: Ctx, x: number, y: number, w: number, h: number, t: number, f: string, lw = 2.2, einzug = 0.06): void {
  const l = x - w / 2, r = x + w / 2, e = w * einzug;
  kasten(c, l, y - h, w, h, senk(c, y - h, y, f, 0.02, 0.32), lw);
  fuell(c, [[l, y - h], [l + e, y - h - t], [r - e, y - h - t], [r, y - h]], senk(c, y - h - t, y - h, shade(f, 0.16), 0.2, 0.02), lw);
  linie(c, [[l + 2, y - h + 1.6], [r - 2, y - h + 1.6]], alpha("#FFFFFF", 0.35), 1.6);
}

/** Stehender Zylinder, (x, y) = Mitte der Unterkante. */
export function zylinder(c: Ctx, x: number, y: number, r: number, h: number, f: string, o: { ringe?: number[]; ring?: string; oben?: string; flach?: number; lw?: number; r2?: number } = {}): void {
  const q = o.flach ?? 0.36, lw = o.lw ?? 2.4, R = o.r2 ?? r;
  c.beginPath(); c.moveTo(x - R, y - h); c.lineTo(x - r, y); c.ellipse(x, y, r, r * q, 0, Math.PI, 0, true); c.lineTo(x + R, y - h); c.closePath();
  c.fillStyle = walze(c, x - r, x + r, f); c.fill(); c.strokeStyle = K; c.lineWidth = lw; c.stroke();
  for (const v of o.ringe || []) { const Y = y - h * v, rr = r + (R - r) * v, w = Math.max(3, r * 0.13); c.beginPath(); c.ellipse(x, Y, rr + 0.8, rr * q, 0, Math.PI, 0, true); c.lineWidth = w + 2.4; c.strokeStyle = K; c.stroke(); c.lineWidth = w; c.strokeStyle = walze(c, x - rr, x + rr, o.ring ?? shade(f, -0.2)); c.stroke(); }
  oval(c, x, y - h, R, R * q); c.fillStyle = o.oben ?? shade(f, 0.12); c.fill(); c.strokeStyle = K; c.lineWidth = lw; c.stroke();
  oval(c, x, y - h + R * q * 0.1, R * 0.8, R * q * 0.76); c.strokeStyle = alpha("#FFFFFF", 0.28); c.lineWidth = 1.4; c.stroke();
}

/** Rohr entlang eines Linienzugs, mit Glanz, Schatten und Flanschen an den genannten Punkten [x, y, winkel]. */
export function rohr(c: Ctx, p: readonly Pkt[], b: number, f: string, flansch: readonly [number, number, number][] = [], schatten = true): void {
  c.save(); c.lineJoin = "round"; c.lineCap = "butt";
  const z = (w: number, s: string, dx = 0, dy = 0) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.lineWidth = w; c.strokeStyle = s; c.stroke(); };
  if (schatten) z(b * 1.1, "rgba(10,8,14,0.34)", b * 0.24, b * 0.5);
  z(b + 4.4, K); z(b, shade(f, -0.42)); z(b * 0.8, shade(f, -0.14), -b * 0.05, -b * 0.07); z(b * 0.52, f, -b * 0.1, -b * 0.12); z(b * 0.2, shade(f, 0.45), -b * 0.17, -b * 0.2);
  for (const [x, y, a] of flansch) {
    c.save(); c.translate(x, y); c.rotate(a);
    const w = b * 0.42, h = b * 1.42, g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, shade(f, 0.1)); g.addColorStop(0.28, shade(f, 0.5)); g.addColorStop(0.6, shade(f, -0.1)); g.addColorStop(1, shade(f, -0.5));
    rrundeck(c, -w / 2, -h / 2, w, h, 2); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
    for (const q of [-0.36, 0, 0.36]) { oval(c, 0, q * h, b * 0.075, b * 0.075); c.fillStyle = shade(f, -0.5); c.fill(); }
    c.restore();
  }
  c.restore();
}

/** Liegendes Zahnrad von oben: Zähne mit Dicke, Kranz, Speichen, Nabe. */
export function zahnrad(c: Ctx, x: number, y: number, r: number, n: number, f: string, o: { dreh?: number; dick?: number; speichen?: number; loch?: string; nabe?: string } = {}): void {
  const dreh = o.dreh ?? 0, dick = o.dick ?? r * 0.14, sp = o.speichen ?? 5, z = r * 0.17;
  const form = (dy: number, plus = 0) => {
    c.beginPath();
    for (let i = 0; i < n; i++) for (const [q, R] of [[-0.3, r - z], [-0.19, r], [0.19, r], [0.3, r - z]] as const) { const a = dreh + ((i + q) / n) * 6.2832, X = x + Math.cos(a) * (R + plus), Y = y + Math.sin(a) * (R + plus) + dy; if (i || q > -0.3) c.lineTo(X, Y); else c.moveTo(X, Y); }
    c.closePath();
  };
  c.lineJoin = "round";
  if (dick > 0) { form(dick, 1); c.fillStyle = shade(f, -0.62); c.fill(); c.strokeStyle = K; c.lineWidth = Math.max(2, r * 0.05); c.stroke(); }
  form(0); const g = c.createLinearGradient(x - r * 0.7, y - r * 0.8, x + r * 0.7, y + r * 0.8); g.addColorStop(0, shade(f, 0.34)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.3));
  c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = Math.max(1.8, r * 0.045); c.stroke();
  // Kranz und Fenster zwischen den Speichen
  const ri = r * 0.66, rn = r * 0.3;
  c.strokeStyle = alpha(shade(f, -0.5), 0.6); c.lineWidth = Math.max(1, r * 0.03); oval(c, x, y, r * 0.75, r * 0.75); c.stroke(); c.strokeStyle = alpha(shade(f, 0.6), 0.6); c.lineWidth = Math.max(1, r * 0.02); oval(c, x - r * 0.01, y - r * 0.02, r * 0.79, r * 0.79); c.stroke();
  if (r > 12) for (let i = 0; i < sp; i++) {
    const a0 = dreh + ((i + 0.17) / sp) * 6.2832, a1 = dreh + ((i + 0.83) / sp) * 6.2832;
    c.beginPath(); c.arc(x, y, ri, a0, a1); c.arc(x, y, rn, a1 - 0.12, a0 + 0.12, true); c.closePath();
    c.fillStyle = o.loch ?? shade(f, -0.72); c.fill(); c.strokeStyle = K; c.lineWidth = Math.max(1.4, r * 0.032); c.stroke();
    c.save(); c.clip(); c.beginPath(); c.arc(x, y + r * 0.05, ri, a0 - 0.2, a1 + 0.2); c.lineWidth = r * 0.07; c.strokeStyle = alpha(shade(f, -0.35), 0.8); c.stroke(); c.restore();
  }
  kreis(c, x, y, r * 0.24, shade(o.nabe ?? f, 0.12), Math.max(1.6, r * 0.04)); kreis(c, x, y, r * 0.1, shade(f, -0.65), Math.max(1.2, r * 0.03));
  if (r > 20) for (let i = 0; i < 6; i++) { const a = dreh + i * 1.047 + 0.3; niete(c, x + Math.cos(a) * r * 0.172, y + Math.sin(a) * r * 0.172, r * 0.026, shade(f, 0.2)); }
}

/** Gelb-schwarze Warnstreifen in einem Streifen von (x, y) mit Länge l, Breite b, Winkel a. */
export function warnstreifen(c: Ctx, x: number, y: number, l: number, b: number, a = 0, f = "#F4B92A", d = "#2A2622"): void {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.rect(0, -b / 2, l, b); c.fillStyle = f; c.fill(); c.save(); c.clip(); c.fillStyle = d;
  for (let s = -b; s < l + b; s += b * 1.5) { c.beginPath(); c.moveTo(s, b / 2); c.lineTo(s + b, -b / 2); c.lineTo(s + b * 1.75, -b / 2); c.lineTo(s + b * 0.75, b / 2); c.closePath(); c.fill(); }
  c.restore(); c.strokeStyle = K; c.lineWidth = 1.6; c.strokeRect(0, -b / 2, l, b); c.restore();
}

export function rost(c: Ctx, x: number, y: number, rx: number, ry: number, rnd: () => number, f = "#A8501F", a = 0.7): void {
  rund(c, klecks(x, y, rx, ry, rnd, 11, 0.6), 2); c.fillStyle = alpha(f, a); c.fill();
  rund(c, klecks(x, y, rx * 0.6, ry * 0.6, rnd, 9, 0.6), 2); c.fillStyle = alpha(shade(f, -0.35), a * 0.8); c.fill();
}

/** Glühende Lampe mit Lichtschein. */
export function lampe(c: Ctx, x: number, y: number, r: number, f: string, hof = 5): void {
  if (hof) schein(c, x, y, r * hof, f, 0.5);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, 0.5, x, y, r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.4, shade(f, 0.45)); g.addColorStop(1, f);
  kreis(c, x, y, r, g, Math.max(1.4, r * 0.22));
}

/** Maserung auf Holz. */
export function maser(c: Ctx, x: number, y: number, w: number, h: number, f: string, rnd: () => number, n: number): void {
  c.strokeStyle = alpha(shade(f, -0.55), 0.42); c.lineWidth = 0.9;
  for (let i = 0; i < n; i++) { const X = x + rnd() * w * 0.8, Y = y + 2 + rnd() * (h - 4), l = 10 + rnd() * 24; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + l / 2, Y + (rnd() - 0.5) * 2.4, Math.min(x + w, X + l), Y); c.stroke(); }
}
/** Waagerechte Bretterwand. */
export function bretter(c: Ctx, x: number, y: number, w: number, h: number, n: number, f: string, rnd: () => number, fein: boolean, lw = 2.4): void {
  for (let i = 0; i < n; i++) { const Y = y + (h * i) / n, t = shade(f, (rnd() - 0.5) * 0.18); kasten(c, x, Y, w, h / n, senk(c, Y, Y + h / n, t, 0.12, 0.14), 0); c.fillStyle = alpha(shade(f, -0.65), 0.8); c.fillRect(x, Y + h / n - 1.5, w, 1.5); c.fillStyle = "rgba(255,235,200,0.16)"; c.fillRect(x, Y + 0.6, w, 1.4); }
  if (fein) maser(c, x, y, w, h, f, rnd, n * 4);
  if (lw) { c.strokeStyle = K; c.lineWidth = lw; c.strokeRect(x, y, w, h); }
}
/** Fenster mit Rahmen, Sprossen und Glas (hell erleuchtet oder dunkel). */
export function fenster(c: Ctx, x: number, y: number, w: number, h: number, rahmen: string, licht = false, warm = "#FFB03C"): void {
  kasten(c, x - 3.5, y - 3.5, w + 7, h + 7, shade(rahmen, 0.08), 2);
  const g = licht ? c.createRadialGradient(x + w / 2, y + h / 2, 1, x + w / 2, y + h / 2, w) : c.createLinearGradient(x, y, x + w, y + h);
  if (licht) { g.addColorStop(0, "#FFF4B8"); g.addColorStop(0.6, warm); g.addColorStop(1, shade(warm, -0.35)); } else { g.addColorStop(0, "#8FB9C6"); g.addColorStop(0.5, "#4C6E7C"); g.addColorStop(1, "#2B414C"); }
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = "rgba(255,255,255,0.26)"; zug(c, [[x, y + h * 0.7], [x + w * 0.5, y], [x + w * 0.72, y], [x, y + h]]); c.fill();
  c.fillStyle = shade(rahmen, 0.14); c.fillRect(x + w / 2 - 1.3, y, 2.6, h); c.fillRect(x, y + h * 0.46, w, 2.6);
  kasten(c, x - 5.5, y + h + 2.5, w + 11, 5, shade(rahmen, 0.2), 1.6);
}
/** Kleiner Holzpfosten mit Pfeilbrettern an jeder Weiche. */
export function schildpfahl(c: Ctx, x: number, y: number, richtungen: readonly number[], pfahl: string, brett: string, zeichen = "#FFF6DE"): void {
  bodenSchatten(c, x + 7, y + 2, 20, 7, 0.42);
  kasten(c, x - 3.6, y - 52, 7.2, 54, walze(c, x - 4, x + 4, pfahl), 2);
  richtungen.forEach((a, i) => {
    const Y = y - 42 + i * 17, li = Math.cos(a) < 0 ? -1 : 1, hub = Math.max(-0.5, Math.min(0.5, Math.sin(a) * 0.5));
    c.save(); c.translate(x, Y); c.scale(li, 1); c.rotate(hub);
    fuell(c, [[-11, -7], [19, -7.6], [29, 0], [19, 7.6], [-11, 7]], senk(c, -8, 8, i ? shade(brett, -0.1) : brett, 0.22, 0.2), 2);
    linie(c, [[-6, 0], [14, 0]], zeichen, 2.6); linie(c, [[9, -4], [15, 0], [9, 4]], zeichen, 2.6); c.restore();
    niete(c, x, Y, 1.5, "#4A3A2C");
  });
}
export { mix };

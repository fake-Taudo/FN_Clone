// Räumbare Kleinigkeiten der neuen Karten: Steine, Stümpfe, Stämme, Pilze, Fässer, Heu, Kisten.
import type { Ctx } from "../../art";
import { alpha, bodenSchatten, halm, klecks, oval, rrundeck, rund, shade, wuerfel, zug, type Pkt } from "./malkasten";
import { graesBueschel, pilz, stein, fallblatt } from "./laub";
import { maleDing } from "./dinge";

type Gras = [string, string, string];
const GRAS: Gras = ["#5DA51C", "#86C92A", "#B4E445"];
const NACHTGRAS: Gras = ["#0F6B50", "#1B8F67", "#37B783"];

/** Jahresringe auf einer Schnittfläche. */
export function ringe(c: Ctx, x: number, y: number, rx: number, ry: number, rnd: () => number, hell = "#EBC288", dunkel = "#B97B3F", n = 5): void {
  const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.3, rx * 0.1, x, y, rx); g.addColorStop(0, shade(hell, 0.18)); g.addColorStop(0.7, hell); g.addColorStop(1, shade(hell, -0.14));
  rund(c, klecks(x, y, rx, ry, rnd, 16, 0.1), 3); c.fillStyle = g; c.fill(); c.strokeStyle = shade(dunkel, -0.35); c.lineWidth = Math.max(1.4, rx * 0.05); c.stroke();
  c.strokeStyle = alpha(dunkel, 0.75);
  for (let i = 1; i <= n; i++) { const q = i / (n + 0.7); c.lineWidth = Math.max(0.8, rx * (0.018 + (i % 2) * 0.014)); rund(c, klecks(x + rx * 0.05 * (1 - q), y, rx * q, ry * q, rnd, 14, 0.09), 3); c.stroke(); }
  c.fillStyle = alpha(dunkel, 0.9); oval(c, x + rx * 0.04, y, rx * 0.06, ry * 0.06); c.fill();
  // Trockenrisse
  c.strokeStyle = alpha(shade(dunkel, -0.5), 0.75); c.lineWidth = Math.max(1, rx * 0.03);
  for (const a of [0.4 + rnd(), 2.6 + rnd(), 4.4 + rnd()]) { c.beginPath(); c.moveTo(x + Math.cos(a) * rx * 0.95, y + Math.sin(a) * ry * 0.95); c.lineTo(x + Math.cos(a + 0.06) * rx * 0.5, y + Math.sin(a + 0.06) * ry * 0.5); c.stroke(); }
}

export function baumstumpf(c: Ctx, x: number, y: number, r: number, rnd: () => number, rinde = "#8A5630", gras: Gras = GRAS): void {
  bodenSchatten(c, x + r * 0.25, y + r * 0.42, r * 1.7, r * 0.95, 0.5);
  const oy = y - r * 0.42, w = r * 0.78;
  // Wurzeln
  for (const [dx, dy, b] of [[-1.18, 0.42, 0.42], [-0.52, 0.86, 0.4], [0.35, 0.92, 0.42], [1.14, 0.5, 0.44], [1.0, 0.02, 0.3], [-1.05, 0.02, 0.3]] as const) {
    halm(c, x + dx * r * 0.42, y - r * 0.05, x + dx * r * 0.72, y + dy * r * 0.35, x + dx * r, y + dy * r * 0.82, b * r * 1.25); c.fillStyle = shade(rinde, -0.62); c.fill();
    halm(c, x + dx * r * 0.42, y - r * 0.08, x + dx * r * 0.72, y + dy * r * 0.32, x + dx * r * 0.95, y + dy * r * 0.78, b * r * 1.02); c.fillStyle = dx < 0 ? rinde : shade(rinde, -0.25); c.fill();
  }
  c.beginPath(); c.moveTo(x - w, oy); c.bezierCurveTo(x - w * 0.94, y + r * 0.1, x - w * 1.1, y + r * 0.35, x - w * 1.25, y + r * 0.48); c.quadraticCurveTo(x, y + r * 0.82, x + w * 1.25, y + r * 0.48); c.bezierCurveTo(x + w * 1.1, y + r * 0.35, x + w * 0.94, y + r * 0.1, x + w, oy); c.closePath();
  const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, shade(rinde, -0.12)); g.addColorStop(0.25, shade(rinde, 0.2)); g.addColorStop(0.6, shade(rinde, -0.12)); g.addColorStop(1, shade(rinde, -0.48));
  c.fillStyle = g; c.fill(); c.strokeStyle = shade(rinde, -0.65); c.lineWidth = Math.max(1.6, r * 0.075); c.stroke();
  c.save(); c.clip();
  for (let i = 0; i < 9; i++) { const q = (i + 0.5) / 9 * 2 - 1, X = x + q * w; c.beginPath(); c.moveTo(X, oy + r * 0.2); c.quadraticCurveTo(X + (rnd() - 0.5) * 5, y, X + q * r * 0.28, y + r * 0.7); c.strokeStyle = alpha(shade(rinde, -0.6), 0.6); c.lineWidth = r * 0.055; c.stroke(); c.beginPath(); c.moveTo(X - 1.8, oy + r * 0.25); c.quadraticCurveTo(X - 1.8, y, X + q * r * 0.28 - 1.8, y + r * 0.7); c.strokeStyle = alpha("#E7B77C", 0.34); c.lineWidth = r * 0.03; c.stroke(); }
  c.restore();
  ringe(c, x, oy, w * 1.03, w * 0.62, rnd);
  graesBueschel(c, x - r * 0.95, y + r * 0.72, r * 0.62, gras, rnd, 7); graesBueschel(c, x + r * 0.62, y + r * 0.88, r * 0.55, gras, rnd, 6);
}

/** Liegender Baumstamm mit Rinde, Astloch, Schnittfläche. `a` = Richtung, die Schnittfläche zeigt nach +. */
export function baumstamm(c: Ctx, x: number, y: number, r: number, a: number, rnd: () => number, rinde = "#8E5A33", gras: Gras = GRAS): void {
  const L = r * 1.05, b = r * 0.52, dx = Math.cos(a), dy = Math.sin(a) * 0.82, nx = -Math.sin(a), ny = Math.cos(a) * 0.86, P = (s: number, o: number): Pkt => [x + dx * s * L + nx * o * b, y + dy * s * L + ny * o * b];
  bodenSchatten(c, x + r * 0.2, y + r * 0.46, r * 1.55, r * 0.95, 0.5);
  // Aststummel
  const [ax, ay] = P(-0.25, -0.8); halm(c, ax, ay, ax + nx * -r * 0.2, ay - r * 0.34, ax - dx * r * 0.1 - nx * r * 0.3, ay - r * 0.62, r * 0.6); c.fillStyle = shade(rinde, -0.2); c.fill(); c.strokeStyle = shade(rinde, -0.62); c.lineWidth = r * 0.06; c.stroke();
  const um: Pkt[] = [P(-1, -0.95), P(-0.4, -1.08), P(0.4, -1), P(1, -1), P(1.06, 0), P(1, 1), P(0.3, 1.08), P(-0.5, 1), P(-1.02, 0.92), P(-1.1, 0)];
  rund(c, um, r * 0.14); const [g0, g1] = [P(0, -1), P(0, 1)], g = c.createLinearGradient(g0[0], g0[1], g1[0], g1[1]);
  const ob = g0[1] < g1[1] ? [0.24, -0.04, -0.5] : [-0.5, -0.04, 0.24]; g.addColorStop(0, shade(rinde, ob[0])); g.addColorStop(0.45, shade(rinde, ob[1])); g.addColorStop(1, shade(rinde, ob[2]));
  c.fillStyle = g; c.fill(); c.strokeStyle = shade(rinde, -0.66); c.lineWidth = Math.max(1.8, r * 0.07); c.stroke();
  c.save(); c.clip();
  for (let i = 0; i < 11; i++) {
    const o = (i + 0.5) / 11 * 2 - 1, s0 = -1.1 + rnd() * 0.5, s1 = s0 + 0.9 + rnd() * 1.1, [x0, y0] = P(s0, o), [x1, y1] = P(s1, o + (rnd() - 0.5) * 0.12), [cx, cy] = P((s0 + s1) / 2, o + (rnd() - 0.5) * 0.4);
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.strokeStyle = alpha(shade(rinde, -0.62), 0.62); c.lineWidth = r * 0.05; c.stroke();
    c.beginPath(); c.moveTo(x0, y0 - 1.9); c.quadraticCurveTo(cx, cy - 1.9, x1, y1 - 1.9); c.strokeStyle = alpha("#EFC48C", 0.36); c.lineWidth = r * 0.028; c.stroke();
  }
  const [kx, ky] = P(-0.15, 0.25); c.strokeStyle = alpha(shade(rinde, -0.6), 0.8); c.lineWidth = r * 0.045; for (const q of [0.2, 0.12, 0.05]) { oval(c, kx, ky, r * q, r * q * 0.62, a); c.stroke(); }
  // Moosrücken
  const [mx, my] = P(-0.55, -0.55); rund(c, klecks(mx, my, r * 0.42, r * 0.2, rnd, 12, 0.5), 3); c.fillStyle = alpha("#7DBB35", 0.9); c.fill(); for (let i = 0; i < 12; i++) { oval(c, mx + (rnd() - 0.5) * r * 0.7, my + (rnd() - 0.5) * r * 0.3, 1.9, 1.4); c.fillStyle = alpha(rnd() > 0.5 ? "#C2E966" : "#4B8420", 0.85); c.fill(); }
  c.restore();
  // Schnittfläche
  const [sx, sy] = P(1, 0); c.save(); c.translate(sx, sy); c.rotate(Math.atan2(dy, dx)); ringe(c, 0, 0, b * 0.52, b * 1.02, rnd); c.restore();
  const [f0, f1] = [P(-0.9, 1), P(0.7, 1)], tief = Math.max(f0[1], P(-0.9, -1)[1]);
  graesBueschel(c, f0[0], tief + r * 0.1, r * 0.5, gras, rnd, 7); graesBueschel(c, f1[0], Math.max(f1[1], P(0.7, -1)[1]) + r * 0.1, r * 0.46, gras, rnd, 6);
}

export function pilzgruppe(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x, y + r * 0.3, r * 1.5, r * 0.8, 0.35);
  const rot = rnd() > 0.4, h1 = rot ? "#E2352B" : "#9A63C8", h2 = rot ? "#9A63C8" : "#E2352B";
  pilz(c, x - r * 0.5, y + r * 0.05, r * 0.36, h2, "#FBEFD8", rnd); pilz(c, x + r * 0.16, y + r * 0.24, r * 0.66, h1, "#FFF4DF", rnd); pilz(c, x + r * 0.78, y + r * 0.46, r * 0.28, h1, "#FFF4DF", rnd); pilz(c, x - r * 0.42, y + r * 0.62, r * 0.3, h2, "#FBEFD8", rnd);
  graesBueschel(c, x + r * 0.36, y + r * 0.76, r * 0.5, GRAS, rnd, 7); graesBueschel(c, x - r * 0.86, y + r * 0.6, r * 0.44, GRAS, rnd, 6);
  fallblatt(c, x - r * 0.1, y + r * 0.8, r * 0.4, 0.5, "#F08A1D"); fallblatt(c, x + r * 0.95, y + r * 0.12, r * 0.36, -0.8, "#E8671B");
}

/** Stehendes Fass mit Dauben und Eisenreifen. */
export function fass(c: Ctx, x: number, y: number, r: number, h: number, holz: string, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.35, y + r * 0.12, r * 1.5, r * 0.62, 0.45, "#3A1E08");
  const form = () => { c.beginPath(); c.moveTo(x - r * 0.84, y - h); c.bezierCurveTo(x - r * 1.14, y - h * 0.66, x - r * 1.14, y - h * 0.34, x - r * 0.84, y); c.quadraticCurveTo(x, y + r * 0.44, x + r * 0.84, y); c.bezierCurveTo(x + r * 1.14, y - h * 0.34, x + r * 1.14, y - h * 0.66, x + r * 0.84, y - h); c.closePath(); };
  form(); const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, shade(holz, -0.2)); g.addColorStop(0.28, shade(holz, 0.2)); g.addColorStop(0.62, shade(holz, -0.1)); g.addColorStop(1, shade(holz, -0.5)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(holz, -0.68); c.lineWidth = Math.max(1.6, r * 0.09); c.stroke();
  c.save(); form(); c.clip(); c.strokeStyle = alpha(shade(holz, -0.6), 0.65); c.lineWidth = r * 0.055;
  for (let i = -3; i <= 3; i++) { const X = x + i * r * 0.27; c.beginPath(); c.moveTo(X * 0.86 + x * 0.14, y - h); c.quadraticCurveTo(X * 1.12 - x * 0.12, y - h * 0.5, X * 0.86 + x * 0.14, y + r * 0.4); c.stroke(); }
  for (const q of [0.2, 0.78]) { const Y = y - h * (1 - q), G = c.createLinearGradient(x - r, 0, x + r, 0); G.addColorStop(0, "#5B5F66"); G.addColorStop(0.3, "#A9AFB6"); G.addColorStop(1, "#33363C"); c.beginPath(); c.moveTo(x - r * 1.2, Y); c.quadraticCurveTo(x, Y + r * 0.42, x + r * 1.2, Y); c.lineWidth = h * 0.12; c.strokeStyle = "#26282D"; c.stroke(); c.lineWidth = h * 0.085; c.strokeStyle = G; c.stroke(); }
  c.restore();
  ringeDeckel(c, x, y - h, r * 0.84, r * 0.38, holz, rnd);
}
function ringeDeckel(c: Ctx, x: number, y: number, rx: number, ry: number, holz: string, rnd: () => number): void {
  oval(c, x, y, rx, ry); c.fillStyle = shade(holz, -0.42); c.fill(); c.strokeStyle = shade(holz, -0.68); c.lineWidth = Math.max(1.4, rx * 0.1); c.stroke();
  oval(c, x, y + ry * 0.08, rx * 0.86, ry * 0.8); c.fillStyle = shade(holz, 0.16); c.fill();
  c.save(); c.clip(); c.strokeStyle = alpha(shade(holz, -0.55), 0.7); c.lineWidth = rx * 0.05; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * rx * 0.36 + rnd(), y - ry); c.lineTo(x + i * rx * 0.36, y + ry); c.stroke(); } c.restore();
}

export function faesserstapel(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  fass(c, x - r * 0.5, y + r * 0.08, r * 0.46, r * 0.92, "#A8662F", rnd); fass(c, x + r * 0.5, y + r * 0.16, r * 0.46, r * 0.92, "#B5713A", rnd); fass(c, x - r * 0.02, y + r * 0.66, r * 0.46, r * 0.88, "#9C5C2B", rnd);
}

export function heuballen(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.35, y + r * 0.5, r * 1.6, r * 0.75, 0.45, "#3A1E08");
  const w = r * 0.98, h = r * 0.62, t = r * 0.62, H = "#E8BE4B";
  zug(c, [[x - w, y - h * 0.3], [x + w * 0.9, y - h * 0.3], [x + w * 0.9, y - h * 0.3 + t * 1.25], [x - w, y - h * 0.3 + t * 1.25]]); const g = c.createLinearGradient(0, y - h * 0.3, 0, y + t); g.addColorStop(0, "#D9A636"); g.addColorStop(1, "#9A6A1C"); c.fillStyle = g; c.fill(); c.strokeStyle = "#5C3D0E"; c.lineWidth = r * 0.07; c.stroke();
  zug(c, [[x - w, y - h * 0.3], [x - w * 0.74, y - h * 1.35], [x + w * 1.12, y - h * 1.35], [x + w * 0.9, y - h * 0.3]]); c.fillStyle = "#F4D468"; c.fill(); c.stroke();
  zug(c, [[x + w * 0.9, y - h * 0.3], [x + w * 1.12, y - h * 1.35], [x + w * 1.12, y - h * 1.35 + t * 1.2], [x + w * 0.9, y - h * 0.3 + t * 1.25]]); c.fillStyle = "#8A5E18"; c.fill(); c.stroke();
  c.lineWidth = r * 0.032;
  for (let i = 0; i < 70; i++) { const oben = i % 2, X = x + (rnd() - 0.5) * w * 1.75 + (oben ? r * 0.08 : 0), Y = oben ? y - h * (0.4 + rnd() * 0.85) : y - h * 0.2 + rnd() * t * 1.05, l = r * (0.1 + rnd() * 0.2), a = (rnd() - 0.5) * (oben ? 1.4 : 0.9); c.strokeStyle = alpha(rnd() > 0.5 ? "#FFF0A8" : "#8F6217", 0.7); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }
  c.strokeStyle = "#A2421F"; c.lineWidth = r * 0.06; for (const q of [-0.5, 0.42]) { c.beginPath(); c.moveTo(x + q * w + r * 0.22, y - h * 1.35); c.lineTo(x + q * w, y - h * 0.3); c.lineTo(x + q * w, y - h * 0.3 + t * 1.25); c.stroke(); }
  c.strokeStyle = H; c.lineWidth = r * 0.045; for (let i = 0; i < 12; i++) { const X = x + (rnd() - 0.5) * w * 2.3, Y = y + t * (0.85 + rnd() * 0.3); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (rnd() - 0.5) * r * 0.5, Y + rnd() * r * 0.16); c.stroke(); }
}

export function holzkiste(c: Ctx, x: number, y: number, r: number, rnd: () => number, holz = "#C08A4C"): void {
  bodenSchatten(c, x + r * 0.35, y + r * 0.62, r * 1.5, r * 0.7, 0.45, "#3A1E08");
  const w = r * 0.86, h = r * 0.98, o = r * 0.5;
  const brett = (p: Pkt[], f: string) => { zug(c, p); c.fillStyle = f; c.fill(); c.strokeStyle = shade(holz, -0.66); c.lineWidth = r * 0.06; c.lineJoin = "round"; c.stroke(); };
  for (let i = 0; i < 3; i++) { const a = -w + (2 * w * i) / 3, b = a + (2 * w) / 3; brett([[x + a, y - h * 0.3], [x + a * 0.92 + r * 0.06, y - h * 0.3 - o], [x + b * 0.92 + r * 0.06, y - h * 0.3 - o], [x + b, y - h * 0.3]], shade(holz, 0.26 - i * 0.05 + rnd() * 0.06)); }
  for (let i = 0; i < 4; i++) { const a = y - h * 0.3 + (h * 1.12 * i) / 4; brett([[x - w, a], [x + w, a], [x + w, a + h * 0.28], [x - w, a + h * 0.28]], shade(holz, -0.04 - i * 0.05 + rnd() * 0.05)); }
  c.strokeStyle = alpha(shade(holz, -0.55), 0.45); c.lineWidth = r * 0.028; for (let i = 0; i < 12; i++) { const X = x - w * 0.9 + rnd() * w, Y = y - h * 0.24 + rnd() * h * 1.02; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + r * 0.2, Y + (rnd() - 0.5) * 3, X + r * (0.3 + rnd() * 0.4), Y); c.stroke(); }
  // Rahmen und Schräge
  const y0 = y - h * 0.3, y1 = y0 + h * 1.12; for (const X of [x - w, x + w - r * 0.24]) brett([[X, y0], [X + r * 0.24, y0], [X + r * 0.24, y1], [X, y1]], shade(holz, 0.1));
  brett([[x - w + r * 0.24, y1 - r * 0.24], [x + w - r * 0.42, y0 + r * 0.02], [x + w - r * 0.24, y0 + r * 0.2], [x - w + r * 0.42, y1]], shade(holz, 0.05));
  c.fillStyle = "#3B2A1A"; for (const X of [x - w + r * 0.12, x + w - r * 0.12]) for (const Y of [y0 + r * 0.14, y1 - r * 0.14]) { oval(c, X, Y, r * 0.05, r * 0.05); c.fill(); }
}

/** Axt, die schräg im Holz steckt. */
export function axt(c: Ctx, x: number, y: number, r: number): void {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  c.fillStyle = "rgba(0,0,0,0.3)"; oval(c, r * 0.3, r * 0.12, r * 0.5, r * 0.12); c.fill();
  c.beginPath(); c.moveTo(-r * 0.06, -r * 0.02); c.quadraticCurveTo(r * 0.5, -r * 0.24, r * 1.15, -r * 0.2); c.lineTo(r * 1.17, -r * 0.05); c.quadraticCurveTo(r * 0.5, -r * 0.08, -r * 0.04, r * 0.12); c.closePath(); c.fillStyle = "#B9783F"; c.fill(); c.strokeStyle = "#23120A"; c.lineWidth = r * 0.07; c.stroke();
  c.beginPath(); c.moveTo(-r * 0.1, -r * 0.26); c.lineTo(r * 0.16, -r * 0.24); c.lineTo(r * 0.18, r * 0.14); c.quadraticCurveTo(r * 0.04, r * 0.4, -r * 0.2, r * 0.44); c.quadraticCurveTo(-r * 0.26, r * 0.12, -r * 0.1, -r * 0.26); c.closePath(); const g = c.createLinearGradient(0, -r * 0.2, 0, r * 0.44); g.addColorStop(0, "#C43A32"); g.addColorStop(0.5, "#A32A28"); g.addColorStop(0.56, "#DDE7EC"); g.addColorStop(1, "#9FB2BC"); c.fillStyle = g; c.fill(); c.stroke();
  c.restore();
}

/** Zeichnet ein Hindernis; false, wenn es hier keine Zeichnung dafür gibt. */
export function maleHindernis(c: Ctx, typ: string, x: number, y: number, r: number): boolean {
  const rnd = wuerfel(Math.round(x * 13 + y * 7));
  if (maleDing(c, typ, x, y, r, rnd)) return true;
  switch (typ) {
    case "stumpf": baumstumpf(c, x, y, r * 0.9, rnd, "#7E5634", ["#1F8A3A", "#46AE3E", "#8FDC55"]); return true;
    case "moosstein": stein(c, x - r * 0.12, y - r * 0.02, r * 0.86, "#A9AAA0", rnd, "#7DBB35"); stein(c, x + r * 0.7, y + r * 0.52, r * 0.34, "#A3A498", rnd); graesBueschel(c, x - r * 0.86, y + r * 0.8, r * 0.5, GRAS, rnd, 7); graesBueschel(c, x + r * 0.24, y + r * 0.95, r * 0.44, GRAS, rnd, 6); return true;
    case "baumstumpf": baumstumpf(c, x, y, r * 0.86, rnd); return true;
    case "stamm": baumstamm(c, x, y, r, rnd() > 0.5 ? 0.5 + rnd() * 0.5 : 2.2 + rnd() * 0.5, rnd); return true;
    case "pilzkreis": pilzgruppe(c, x, y - r * 0.1, r, rnd); return true;
    case "treibfass": fass(c, x, y + r * 0.86, r * 0.7, r * 1.5, "#A97A4C", rnd); graesBueschel(c, x - r * 0.72, y + r * 0.96, r * 0.5, ["#1F7A6A", "#2FA58A", "#7FDCB8"], rnd, 7); graesBueschel(c, x + r * 0.6, y + r * 0.98, r * 0.42, ["#1F7A6A", "#2FA58A", "#7FDCB8"], rnd, 6); return true;
    case "faesser": faesserstapel(c, x, y, r, rnd); return true;
    case "heuballen": heuballen(c, x, y, r, rnd); return true;
    case "holzkiste": holzkiste(c, x, y, r, rnd); return true;
    case "kahlstamm": baumstamm(c, x, y, r, rnd() > 0.5 ? 0.45 : 2.5, rnd, "#4B5560", NACHTGRAS); return true;
    case "mondstein": stein(c, x - r * 0.1, y, r * 0.88, "#7393A0", rnd, "#2FA574"); stein(c, x + r * 0.72, y + r * 0.5, r * 0.34, "#6E8C98", rnd); graesBueschel(c, x - r * 0.8, y + r * 0.84, r * 0.5, NACHTGRAS, rnd, 7); return true;
    case "axtstumpf": baumstumpf(c, x, y + r * 0.1, r * 0.92, rnd, "#6A4A3A", NACHTGRAS); axt(c, x + r * 0.05, y - r * 0.42, r); return true;
  }
  return false;
}
export { rrundeck };

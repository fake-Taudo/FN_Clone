// Karte „Kaktusstadt“: Sandboden, staubige Straße mit gelbem Mittelstrich, sechs Holzhäuser, Windrad, Wasserturm,
// Wassertank, Unterstand mit Pritschenwagen, Kakteen und Zaun. Warmes Licht von oben links, lange weiche Schatten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { freieStellen, maleTore, stelleZufall } from "./bewuchs";
import { aussen, sand } from "./boden";
import { fass, heuballen, holzkiste } from "./hindernisse";
import { graesBueschel, stein } from "./laub";
import { alpha, baustein, bodenSchatten, klecks, mix, oval, ortSeed, rund, setze, schlagschatten, shade, sichtbar, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { asphalt, reifenspur, wegAbstand } from "./wege";

const TROCKEN: [string, string, string] = ["#A07F2A", "#C9A63C", "#E8CF69"];
const SCHATTEN = "#5A2E0C";
const K = "#2E1A10";

/** Großer Sandsteinblock in Schichten. */
export function felsblock(c: Ctx, r: number, v: number): void {
  const rnd = wuerfel(v * 91 + 3);
  bodenSchatten(c, r * 0.3, r * 0.34, r * 1.5, r * 0.8, 0.5, SCHATTEN);
  for (let i = 0; i < 4; i++) {
    const q = 1 - i * 0.2, y = r * 0.42 - i * r * 0.36, p = klecks((rnd() - 0.5) * r * 0.16, y, r * q * 1.06, r * q * 0.62, rnd, 11, 0.24);
    rund(c, p.map(([a, b]) => [a, b + r * 0.3] as Pkt), 5); c.fillStyle = shade("#A9612E", -0.12 + i * 0.03); c.fill(); c.strokeStyle = "#4A220C"; c.lineWidth = 2.6; c.stroke();
    rund(c, p, 5); const g = c.createLinearGradient(-r, y - r * 0.5, r, y + r * 0.5); g.addColorStop(0, "#F2B878"); g.addColorStop(0.5, "#D68C4C"); g.addColorStop(1, "#A9612E"); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#6B3412", 0.8); c.lineWidth = 1.6; c.stroke();
    c.save(); c.clip(); for (let k = 0; k < 9; k++) { const x = (rnd() - 0.5) * r * 1.8, Y = y + (rnd() - 0.5) * r * 0.9; c.beginPath(); c.moveTo(x, Y); c.quadraticCurveTo(x + r * 0.2, Y - 3, x + r * 0.42, Y + (rnd() - 0.5) * 6); c.strokeStyle = alpha(k % 2 ? "#FFE0AE" : "#7A3E16", 0.42); c.lineWidth = 1.6; c.stroke(); } c.restore();
  }
}
export const WESTERNTOR = (m: Maler, x: number, y: number, z: number, i: number): void => {
  const r = 62, b = baustein(m, `fels-${i % 3}`, r * 4, r * 3.6, r * 1.8, r * 2.2, (c) => felsblock(c, r, i % 3));
  setze(m, b, x, y, 0.8 + z * 0.3, false);
  graesBueschel(m.c, x - r * 0.5, y + r * 0.78, 24, TROCKEN, wuerfel(ortSeed(x, y)), 8);
};

export function maleWestern(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 41;
  // Schatten an Hauswänden und rund um die großen Dinge gehört schon zum Boden
  const bau = (def.sperrflaechen || []).filter((a) => a.art === "bauwerk").map((a) => { let x0 = 99, y0 = 99, x1 = 0, y1 = 0; for (const [x, y] of a.punkte) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return [x0 * CELL, y0 * CELL, x1 * CELL, y1 * CELL]; });
  sand(m, { stufen: ["#9C5F24", "#B97A32", "#D2933F", "#E2A84F", "#EDBB64", "#F5CC7C"], hell: "#FFE3A3", dunkel: "#8C5520" }, S, (x, y) => {
    let v = 0; for (const [x0, y0, x1, y1] of bau) { const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)); if (d < 60) v = Math.max(v, 0.2 * (1 - d / 60)); }
    const w = wegAbstand(rt, x, y); if (w < 90) v = Math.max(v, 0.16 * (1 - w / 90));
    return v;
  });
  const [w1] = rt.paths;
  asphalt(m, rt, { teer: "#5C534F", kante: "#7A5530", sand: "#D9A355", linie: "#EBC22F" }, S, [{ p: w1, von: -16, bis: 4.4 }, { p: w1, von: 8.6, bis: 22.4 }, { p: w1, von: w1.length - 4.4, bis: w1.length - 0.4 }]);
  reifenspur(m, 172, 436, 0.05, 170, 14); reifenspur(m, 1212, 470, -0.12, 160, -16); reifenspur(m, 560, 760, -1.4, 130, 18, 0.35); reifenspur(m, 1180, 180, 1.35, 120, -14, 0.35);
  // Streugut: trockenes Gras, Steine, Risse im Boden
  for (const p of freieStellen(def, rt, S + 1, 52, 92, 58)) {
    const rnd = stelleZufall(p), w = rnd(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.6) { bodenSchatten(c, p[0] + 7, p[1] + 2, 24, 8, 0.3, SCHATTEN); graesBueschel(c, p[0], p[1], 20 + rnd() * 12, TROCKEN, rnd, 8 + Math.floor(rnd() * 4)); if (rnd() > 0.5) graesBueschel(c, p[0] + 22, p[1] + 6, 15, TROCKEN, rnd, 6); }
    else if (w < 0.86) { stein(c, p[0], p[1], 7 + rnd() * 7, "#C08E58", rnd); stein(c, p[0] + 16, p[1] + 7, 4 + rnd() * 2, "#C08E58", rnd); }
    else if (m.fein) { let x = p[0], y = p[1]; for (let k = 0; k < 3; k++) { let a = rnd() * 6.28; x = p[0]; y = p[1]; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += Math.cos(a) * 9; y += Math.sin(a) * 6; a += (rnd() - 0.5) * 1.4; c.lineTo(x, y); } c.strokeStyle = alpha("#7A4A1C", 0.5); c.lineWidth = 1.5; c.stroke(); } }
  }
  drumherum(m, rt, S);
  // Dinge von hinten nach vorn
  const dinge = def.deko.map((d) => ({ y: d.position[1], x: d.position[0] * CELL, py: d.position[1] * CELL, typ: d.typ })).sort((a, b) => a.y - b.y);
  for (const d of dinge) if (sichtbar(m, d.x, d.py, 260)) ding(m, d.typ, d.x, d.py);
  zaun(m, [[-900, 868], [-300, 880], [120, 872], [560, 884], [1000, 874], [1420, 884], [1800, 872], [2500, 886]]);
  maleTore(m, rt, WESTERNTOR);
}

/** Landschaft außerhalb: Kakteen, Felsen, Gras. Am Ortseingang liegen Felsen, hinter denen die Ballons auftauchen. */
function drumherum(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, items: { x: number; y: number; z: number; v: number }[] = [];
  for (let j = -7; j < 17; j++) for (let i = -8; i < 23; i++) {
    const rnd = wuerfel(S * 77 + j * 101 + i), x = (i + rnd() * 0.8) * 112, y = (j + rnd() * 0.8) * 104, d = aussen(x, y), z = rnd(), v = rnd();
    if (d < 34 || z > 0.42 + d / 1400 || wegAbstand(rt, x, y) < 95) continue;
    items.push({ x, y, z: rnd(), v });
  }
  items.push({ x: 1500, y: 338, z: 0.1, v: 0.4 }, { x: 1556, y: 600, z: 0.2, v: 0.7 }, { x: 1290, y: 640, z: 0.92, v: 0.2 }, { x: 62, y: 330, z: 0.15, v: 0.6 }, { x: 214, y: 818, z: 0.9, v: 0.5 }, { x: 40, y: 836, z: 0.1, v: 0.3 });
  items.sort((a, b) => a.y - b.y);
  for (const o of items) {
    if (!sichtbar(m, o.x, o.y, 140)) continue;
    const rnd = wuerfel(Math.round(o.x * 3 + o.y));
    if (o.z < 0.3) kaktus(c, o.x, o.y, 44 + o.v * 26, rnd);
    else if (o.z < 0.4) kugelkaktus(c, o.x, o.y, 15 + o.v * 7, rnd);
    else if (o.z < 0.54) dornbusch(c, o.x, o.y, 30 + o.v * 12, rnd);
    else if (o.z < 0.58) knochen(c, o.x, o.y, rnd);
    else if (o.z < 0.8) { stein(c, o.x, o.y, 22 + o.v * 26, "#C48A55", rnd); stein(c, o.x + 34, o.y + 16, 12 + o.v * 8, "#B97F4B", rnd); graesBueschel(c, o.x - 24, o.y + 24, 22, TROCKEN, rnd, 8); }
    else { graesBueschel(c, o.x, o.y, 34, TROCKEN, rnd, 11); graesBueschel(c, o.x + 24, o.y + 8, 24, TROCKEN, rnd, 9); }
  }
}

/** Kandelaberkaktus mit Rippen, Stacheln und manchmal einer Blüte. */
export function kaktus(c: Ctx, x: number, y: number, h: number, rnd: () => number): void {
  bodenSchatten(c, x + h * 0.34, y + 2, h * 0.75, h * 0.2, 0.42, SCHATTEN);
  const arm = (pts: Pkt[], b: number) => {
    const zieh = (w: number, f: string, dx = 0) => { c.beginPath(); c.moveTo(pts[0][0] + dx, pts[0][1]); c.bezierCurveTo(pts[1][0] + dx, pts[1][1], pts[2][0] + dx, pts[2][1], pts[3][0] + dx, pts[3][1]); c.lineCap = "round"; c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
    zieh(b + 5, "#23380F"); zieh(b, "#5C8F2C"); zieh(b * 0.62, "#79AE38", -b * 0.12); zieh(b * 0.24, "#A9D356", -b * 0.24); zieh(b * 0.07, alpha("#2D4A12", 0.75), b * 0.14); zieh(b * 0.07, alpha("#2D4A12", 0.75), -b * 0.12); zieh(b * 0.07, alpha("#2D4A12", 0.6), b * 0.34);
  };
  const l = rnd() > 0.35, r = rnd() > 0.35 || !l, b = h * 0.32;
  if (l) arm([[x, y - h * 0.36], [x - h * 0.44, y - h * 0.3], [x - h * 0.44, y - h * 0.44], [x - h * 0.42, y - h * 0.74]], b * 0.66);
  if (r) arm([[x, y - h * 0.5], [x + h * 0.46, y - h * 0.44], [x + h * 0.44, y - h * 0.6], [x + h * 0.42, y - h * 0.92]], b * 0.62);
  arm([[x, y - h * 0.04], [x, y - h * 0.4], [x, y - h * 0.8], [x, y - h * 1.05]], b);
  c.strokeStyle = "#F4F1C6"; c.lineWidth = 1.1; for (let i = 0; i < 16; i++) { const sx = x + (rnd() - 0.5) * b * 0.9, sy = y - rnd() * h * 1.1; c.beginPath(); c.moveTo(sx - 2, sy - 1.6); c.lineTo(sx + 2, sy + 1.6); c.moveTo(sx + 2, sy - 1.6); c.lineTo(sx - 2, sy + 1.6); c.stroke(); }
  if (rnd() > 0.3) { const bx = x + 2, by = y - h * 1.2; for (let i = 0; i < 6; i++) { const a = i * 1.047; oval(c, bx + Math.cos(a) * 6, by + Math.sin(a) * 5, 5, 3.4, a); c.fillStyle = i % 2 ? "#FFE9F0" : "#FF8FB4"; c.fill(); } oval(c, bx, by, 3.4, 3); c.fillStyle = "#FFC93C"; c.fill(); }
  graesBueschel(c, x - h * 0.2, y + 4, h * 0.3, TROCKEN, rnd, 7);
}

/** Gruppe runder Kakteen mit Rippen und Blüte. */
export function kugelkaktus(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.8, y + r * 0.4, r * 2.4, r * 0.8, 0.42, SCHATTEN);
  for (const [dx, dy, q] of [[-r * 1.1, -r * 0.1, 0.72], [r * 1.15, r * 0.1, 0.82], [0, r * 0.25, 1.1]]) {
    const R = r * q, X = x + dx, Y = y + dy - R * 0.5, g = c.createRadialGradient(X - R * 0.35, Y - R * 0.45, 1, X, Y, R * 1.1); g.addColorStop(0, "#B9DC62"); g.addColorStop(0.5, "#6FA534"); g.addColorStop(1, "#33591A");
    oval(c, X, Y, R, R * 0.95); c.fillStyle = g; c.fill(); c.strokeStyle = "#23380F"; c.lineWidth = 2.4; c.stroke();
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(X, Y - R * 0.92); c.quadraticCurveTo(X + i * R * 0.52, Y - R * 0.1, X + i * R * 0.26, Y + R * 0.9); c.strokeStyle = alpha("#2D4A12", 0.6); c.lineWidth = 1.5; c.stroke(); }
    c.strokeStyle = "#F4F1C6"; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * R * 0.8, sx = X + Math.cos(a) * d, sy = Y + Math.sin(a) * d; c.beginPath(); c.moveTo(sx - 2, sy - 2); c.lineTo(sx + 2, sy + 2); c.moveTo(sx + 2, sy - 2); c.lineTo(sx - 2, sy + 2); c.stroke(); }
    if (rnd() > 0.35) { for (let i = 0; i < 6; i++) { const a = i * 1.047; oval(c, X + Math.cos(a) * 4, Y - R * 0.86 + Math.sin(a) * 3, 4, 2.6, a); c.fillStyle = i % 2 ? "#FFD35A" : "#FF9A3C"; c.fill(); } oval(c, X, Y - R * 0.86, 2.4, 2); c.fillStyle = "#B8461E"; c.fill(); }
  }
}

/** Trockener Dornbusch aus vielen dünnen Zweigen. */
export function dornbusch(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.3, y + 3, r * 1.2, r * 0.4, 0.42, SCHATTEN);
  for (const [n, w, f] of [[24, 3.6, "#4F3214"], [24, 1.8, "#A47A3A"], [16, 1.2, "#DDBB6E"]] as const) for (let i = 0; i < n; i++) {
    const a = -1.5708 + (rnd() - 0.5) * 2.7, l = r * (0.55 + rnd() * 0.5), b = a + (rnd() - 0.5) * 1.1; let X = x + Math.cos(a) * l * 0.55, Y = y + Math.sin(a) * l * 0.55;
    c.beginPath(); c.moveTo(x + (rnd() - 0.5) * 8, y); c.lineTo(X, Y); c.lineTo(X + Math.cos(b) * l * 0.5, Y + Math.sin(b) * l * 0.5); c.moveTo(X, Y); X += Math.cos(b + 0.9) * l * 0.34; Y += Math.sin(b + 0.9) * l * 0.34; c.lineTo(X, Y); c.strokeStyle = f; c.lineWidth = w; c.stroke();
  }
  for (let i = 0; i < 16; i++) { const a = -1.5708 + (rnd() - 0.5) * 2.6, d = r * (0.5 + rnd() * 0.5); oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 3.4, 2.2, a); c.fillStyle = rnd() > 0.5 ? "#B7B24A" : "#8E9438"; c.fill(); }
}

/** Alter Rinderschädel mit Rippenbögen im Sand. */
export function knochen(c: Ctx, x: number, y: number, rnd: () => number): void {
  bodenSchatten(c, x + 10, y + 12, 44, 14, 0.36, SCHATTEN);
  for (let i = 0; i < 4; i++) { const X = x + 26 + i * 11; for (const [w, f] of [[6, "#6B4A2A"], [3.4, "#F1E4C4"]] as const) { c.beginPath(); c.moveTo(X, y + 12); c.quadraticCurveTo(X - 9, y - 12 + i * 2, X + 6, y - 15 + i * 3); c.lineWidth = w; c.strokeStyle = f; c.stroke(); } }
  c.save(); c.translate(x, y); c.rotate(-0.25); zeichen(c, "schaedel", 0, 0, 15); c.restore(); graesBueschel(c, x - 22, y + 14, 16, TROCKEN, rnd, 6);
}

function zaun(m: Maler, p: Pkt[]): void {
  const c = m.c, pf: Pkt[] = [];
  for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.round(l / 118); for (let k = 0; k < n; k++) pf.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]); }
  for (let i = 1; i < pf.length; i++) for (const h of [16, 28]) {
    const [ax, ay] = pf[i - 1], [bx, by] = pf[i]; if (!sichtbar(m, (ax + bx) / 2, ay, 90)) continue;
    c.beginPath(); c.moveTo(ax, ay - h); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - h + 7, bx, by - h); c.strokeStyle = "rgba(60,40,24,0.75)"; c.lineWidth = 1.7; c.stroke();
    c.beginPath(); for (let q = 0.14; q < 1; q += 0.18) { const x = ax + (bx - ax) * q, y = ay + (by - ay) * q - h + 14 * q * (1 - q); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); } c.lineWidth = 1.2; c.stroke();
  }
  pf.forEach(([x, y], i) => {
    if (!sichtbar(m, x, y, 60)) return;
    const rnd = wuerfel(i + 700), n = (rnd() - 0.5) * 5;
    bodenSchatten(c, x + 13, y + 1, 24, 6, 0.4, SCHATTEN);
    zug(c, [[x - 5.5, y + 2], [x - 5 + n, y - 36], [x + n, y - 40], [x + 5.5 + n, y - 35], [x + 6, y + 2]]); const g = c.createLinearGradient(x - 6, 0, x + 7, 0); g.addColorStop(0, "#C59A66"); g.addColorStop(0.45, "#A57A4A"); g.addColorStop(1, "#6B4524"); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
    c.strokeStyle = alpha(K, 0.45); c.lineWidth = 1; c.beginPath(); c.moveTo(x - 1 + n, y - 34); c.lineTo(x - 1, y - 4); c.moveTo(x + 2.5 + n, y - 28); c.lineTo(x + 3, y - 10); c.stroke();
    graesBueschel(c, x - 5, y + 4, 17, TROCKEN, rnd, 6);
  });
}

// ---------- Bauteile ----------

const fuell = (c: Ctx, p: Pkt[], f: string | CanvasGradient, lw = 2, k = K) => { zug(c, p); c.fillStyle = f; c.fill(); if (lw) { c.strokeStyle = k; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } };
const kasten = (c: Ctx, x: number, y: number, w: number, h: number, f: string | CanvasGradient, lw = 2) => fuell(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f, lw);
const senk = (c: Ctx, y0: number, y1: number, f: string, h = 0.14, d = 0.2) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(f, h)); g.addColorStop(1, shade(f, -d)); return g; };

/** Maserung und Astlöcher über einer Bretterfläche. */
function maser(c: Ctx, x: number, y: number, w: number, h: number, f: string, rnd: () => number, n: number): void {
  c.strokeStyle = alpha(shade(f, -0.5), 0.4); c.lineWidth = 0.9;
  for (let i = 0; i < n; i++) { const X = x + rnd() * w * 0.8, Y = y + 2 + rnd() * (h - 4), l = 10 + rnd() * 24; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + l / 2, Y + (rnd() - 0.5) * 2.4, Math.min(x + w, X + l), Y); c.stroke(); }
}

/** Waagerechte Bretterwand. */
function bretter(c: Ctx, x: number, y: number, w: number, h: number, n: number, f: string, rnd: () => number, fein: boolean): void {
  for (let i = 0; i < n; i++) { const Y = y + (h * i) / n, t = shade(f, (rnd() - 0.5) * 0.14); kasten(c, x, Y, w, h / n, senk(c, Y, Y + h / n, t, 0.1, 0.12), 0); c.fillStyle = alpha(shade(f, -0.65), 0.75); c.fillRect(x, Y + h / n - 1.4, w, 1.4); c.fillStyle = "rgba(255,240,210,0.16)"; c.fillRect(x, Y, w, 1.2); }
  if (fein) maser(c, x, y, w, h, f, rnd, n * 4);
}

function fenster(c: Ctx, x: number, y: number, w: number, h: number, rahmen: string, licht = false): void {
  kasten(c, x - 3, y - 3, w + 6, h + 6, shade(rahmen, 0.1), 1.8);
  const g = c.createLinearGradient(x, y, x + w, y + h); if (licht) { g.addColorStop(0, "#FFE38A"); g.addColorStop(1, "#E58A2B"); } else { g.addColorStop(0, "#4B6470"); g.addColorStop(0.5, "#2C3C46"); g.addColorStop(1, "#1B252C"); }
  c.fillStyle = g; c.fillRect(x, y, w, h);
  c.fillStyle = "rgba(255,255,255,0.22)"; zug(c, [[x, y + h * 0.7], [x + w * 0.5, y], [x + w * 0.72, y], [x, y + h]]); c.fill();
  c.fillStyle = shade(rahmen, 0.16); c.fillRect(x + w / 2 - 1.2, y, 2.4, h); c.fillRect(x, y + h * 0.46, w, 2.4);
  c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(x, y, w, 3);
  kasten(c, x - 5, y + h + 2, w + 10, 4.6, shade(rahmen, 0.22), 1.5);
}

/** Markise mit Streifen, die sich nach vorn weitet, Bogenkante und Schlagschatten. */
function markise(c: Ctx, x: number, y: number, w: number, h: number, weit: number, n: number, farben: string[]): void {
  c.fillStyle = "rgba(20,8,2,0.45)"; c.fillRect(x - weit + 4, y + h, w + weit * 2 - 8, 15);
  for (let i = 0; i < n; i++) {
    const f = farben[i % farben.length], a = i / n, b = (i + 1) / n, X = (q: number, u: number) => x - weit * u + (w + weit * 2 * u) * q;
    fuell(c, [[X(a, 0), y], [X(b, 0), y], [X(b, 1), y + h], [X(a, 1), y + h]], senk(c, y, y + h, f, 0.2, 0.1), 0);
    c.beginPath(); c.moveTo(X(a, 1), y + h - 0.5); c.lineTo(X(b, 1), y + h - 0.5); c.quadraticCurveTo(X(b, 1), y + h + 9, (X(a, 1) + X(b, 1)) / 2, y + h + 9); c.quadraticCurveTo(X(a, 1), y + h + 9, X(a, 1), y + h - 0.5); c.closePath(); c.fillStyle = shade(f, -0.2); c.fill(); c.strokeStyle = alpha(K, 0.8); c.lineWidth = 1.3; c.stroke();
    c.strokeStyle = alpha(shade(f, -0.6), 0.5); c.lineWidth = 1; c.beginPath(); c.moveTo(X(b, 0), y); c.lineTo(X(b, 1), y + h); c.stroke();
  }
  zug(c, [[x, y], [x + w, y], [x + w + weit, y + h], [x - weit, y + h]]); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
  c.fillStyle = "rgba(255,255,255,0.22)"; zug(c, [[x + 2, y + 1.5], [x + w - 2, y + 1.5], [x + w, y + 5], [x, y + 5]]); c.fill();
}

type Zeichen = "krug" | "banane" | "mond" | "hufeisen" | "stern" | "schaedel";
function zeichen(c: Ctx, z: Zeichen, x: number, y: number, r: number): void {
  c.lineJoin = "round"; c.strokeStyle = K; c.lineWidth = 2;
  if (z === "stern") {
    const p: Pkt[] = []; for (let i = 0; i < 12; i++) { const a = -1.5708 + (i / 12) * 6.2832, q = i % 2 ? r * 0.5 : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, "#FFF3C2"); g.addColorStop(0.5, "#F2B62E"); g.addColorStop(1, "#A66B12"); fuell(c, p, g, 2);
    for (let i = 0; i < 6; i++) { const a = -1.5708 + (i / 6) * 6.2832; oval(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 2.3, 2.3); c.fillStyle = "#FFE28A"; c.fill(); c.lineWidth = 1.2; c.stroke(); }
    oval(c, x, y, r * 0.3, r * 0.3); c.fillStyle = "#B87514"; c.fill();
  } else if (z === "banane") {
    c.beginPath(); c.moveTo(x - r * 0.9, y - r * 0.35); c.quadraticCurveTo(x - r * 0.3, y + r * 0.95, x + r * 0.95, y - r * 0.1); c.quadraticCurveTo(x + r * 0.8, y - r * 0.3, x + r * 0.7, y - r * 0.32); c.quadraticCurveTo(x - r * 0.1, y + r * 0.3, x - r * 0.62, y - r * 0.6); c.closePath(); c.fillStyle = "#FFD93B"; c.fill(); c.stroke();
    c.strokeStyle = "#C98F12"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - r * 0.7, y - r * 0.3); c.quadraticCurveTo(x - r * 0.1, y + r * 0.62, x + r * 0.8, y - r * 0.12); c.stroke();
  } else if (z === "mond") {
    c.beginPath(); c.arc(x, y, r * 0.8, 0.7, 5.2); c.quadraticCurveTo(x - r * 0.3, y - r * 0.05, x + r * 0.61, y + r * 0.52); c.closePath(); c.fillStyle = "#FFE9A6"; c.fill(); c.stroke(); for (const [a, b] of [[0.55, -0.35], [0.85, 0.15]]) { oval(c, x + a * r, y + b * r, 2, 2); c.fillStyle = "#FFF6D0"; c.fill(); }
  } else if (z === "hufeisen") {
    for (const [w, f] of [[r * 0.62, K], [r * 0.4, "#C9CED6"]] as const) { c.beginPath(); c.arc(x, y - r * 0.05, r * 0.6, 2.5, 6.92); c.lineCap = "butt"; c.lineWidth = w; c.strokeStyle = f; c.stroke(); } c.fillStyle = K; for (let i = 0; i < 6; i++) { const a = 2.85 + i * 0.72; oval(c, x + Math.cos(a) * r * 0.6, y - r * 0.05 + Math.sin(a) * r * 0.6, 1.5, 1.5); c.fill(); }
  } else if (z === "krug") {
    kasten(c, x - r * 0.62, y - r * 0.55, r * 1.0, r * 1.2, "#C58A45", 2); c.beginPath(); c.arc(x + r * 0.42, y + r * 0.05, r * 0.34, -1.4, 1.4); c.lineWidth = 4.4; c.strokeStyle = K; c.stroke(); c.lineWidth = 2; c.strokeStyle = "#C58A45"; c.stroke(); c.fillStyle = "#FFF6E0"; c.strokeStyle = K; for (const [a, b, q] of [[-0.5, -0.6, 0.26], [-0.12, -0.74, 0.32], [0.26, -0.58, 0.24]]) { oval(c, x + a * r, y + b * r, q * r, q * r); c.fill(); } c.fillRect(x - r * 0.6, y - r * 0.62, r * 0.94, r * 0.22);
  } else {
    // Stierschädel
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * r * 0.4, y - r * 0.42); c.quadraticCurveTo(x + s * r * 1.35, y - r * 0.32, x + s * r * 1.5, y - r * 1.08); c.quadraticCurveTo(x + s * r * 0.98, y - r * 0.72, x + s * r * 0.36, y - r * 0.76); c.closePath(); const g = c.createLinearGradient(x, 0, x + s * r * 1.5, 0); g.addColorStop(0, "#E9D8B0"); g.addColorStop(0.55, "#8B6B45"); g.addColorStop(1, "#2C1C12"); c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = K; c.stroke(); }
    c.beginPath(); c.moveTo(x - r * 0.56, y - r * 0.72); c.quadraticCurveTo(x, y - r * 1.0, x + r * 0.56, y - r * 0.72); c.quadraticCurveTo(x + r * 0.72, y - r * 0.2, x + r * 0.34, y + r * 0.1); c.lineTo(x + r * 0.28, y + r * 0.72); c.quadraticCurveTo(x, y + r * 1.02, x - r * 0.28, y + r * 0.72); c.lineTo(x - r * 0.34, y + r * 0.1); c.quadraticCurveTo(x - r * 0.72, y - r * 0.2, x - r * 0.56, y - r * 0.72); c.closePath();
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, "#FFFDF2"); g.addColorStop(1, "#CDB88F"); c.fillStyle = g; c.fill(); c.lineWidth = 2.2; c.strokeStyle = K; c.stroke();
    c.fillStyle = "#3B241A"; for (const s of [-1, 1]) { oval(c, x + s * r * 0.32, y - r * 0.22, r * 0.15, r * 0.2, s * 0.4); c.fill(); oval(c, x + s * r * 0.11, y + r * 0.56, r * 0.06, r * 0.13); c.fill(); }
    c.strokeStyle = alpha("#7A5A3A", 0.7); c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y - r * 0.78); c.lineTo(x + 2, y - r * 0.5); c.lineTo(x - 1, y - r * 0.3); c.stroke();
  }
}

interface Haus { wand: string; dach: string; markise: string[]; zier: string; schild: Zeichen; giebel: "stufe" | "spitz" | "bogen" | "gerade" }
const HAEUSER: Record<string, Haus> = {
  laden: { wand: "#8E4A2E", dach: "#A98663", markise: ["#C4652F", "#E08A4A", "#B4552A"], zier: "#3E7F63", schild: "krug", giebel: "stufe" },
  bank: { wand: "#8A5C3A", dach: "#A48A6C", markise: ["#5E9C93", "#D8A53F", "#7C8F5A", "#C9743A"], zier: "#D9B878", schild: "banane", giebel: "gerade" },
  hotel: { wand: "#A2532F", dach: "#A07A55", markise: ["#DB6E2C", "#F0953F", "#C65C22"], zier: "#E89C5A", schild: "mond", giebel: "bogen" },
  stall: { wand: "#8F3531", dach: "#A67F5C", markise: ["#B9423A", "#D66A50", "#A33630"], zier: "#E2A79A", schild: "hufeisen", giebel: "spitz" },
  sheriff: { wand: "#8A5233", dach: "#9E7C58", markise: ["#C96A2C", "#DE8A3E", "#B95B24"], zier: "#2F9A9A", schild: "stern", giebel: "stufe" },
};

/** Holzhaus von vorn, leicht von oben: Bretterdach, falsche Fassade mit Schild, Markise, Veranda mit Geländer. */
function haus(m: Maler, x: number, y: number, h: Haus): void {
  const c = m.c, rnd = wuerfel(Math.round(x + y * 3)), w = 184, L = x - w / 2, T = y - 88;
  schlagschatten(m, (k) => zug(k, [[L + 4, T + 20], [L + w + 34, T + 44], [L + w + 40, T + 186], [L + 22, T + 190], [L - 8, T + 172]]), 6, 4, 14, 0.4, SCHATTEN);
  // Dach: Bretter laufen nach hinten zusammen
  for (let i = 0; i < 4; i++) { const Y = T + i * 9.5, e = 9 - i * 2.6 + rnd() * 5, e2 = 9 - i * 2.6 + rnd() * 5, f = shade(h.dach, (rnd() - 0.5) * 0.2 - 0.04 + i * 0.03); fuell(c, [[L + e, Y], [L + w - e2, Y], [L + w - e2 + 2, Y + 10.5], [L + e - 2, Y + 10.5]], senk(c, Y, Y + 10, f, 0.14, 0.16), 1.7); if (m.fein) maser(c, L + e, Y, w - 22, 10, f, rnd, 5); }
  // Fassade
  const F = T + 34, fh = 42;
  const gieb: Pkt[] = h.giebel === "spitz" ? [[L + 2, F], [L + w * 0.3, F], [L + w * 0.5, F - 21], [L + w * 0.7, F], [L + w - 2, F]] : h.giebel === "stufe" ? [[L + 2, F], [L + w * 0.27, F], [L + w * 0.27, F - 12], [L + w * 0.73, F - 12], [L + w * 0.73, F], [L + w - 2, F]] : [[L + 2, F], [L + w - 2, F]];
  c.save();
  if (h.giebel === "bogen") { c.beginPath(); c.moveTo(L + 2, F); c.lineTo(L + w * 0.28, F); c.quadraticCurveTo(L + w * 0.5, F - 34, L + w * 0.72, F); c.lineTo(L + w - 2, F); c.lineTo(L + w - 2, F + fh); c.lineTo(L + 2, F + fh); c.closePath(); } else zug(c, [...gieb, [L + w - 2, F + fh], [L + 2, F + fh]]);
  c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.clip();
  bretter(c, L, F - 24, w, fh + 24, 7, h.wand, rnd, m.fein);
  c.restore();
  // Zierleiste auf der Oberkante
  c.lineCap = "butt"; for (const [b, f, o] of [[8.5, K, 0], [5.6, h.zier, 0], [1.6, shade(h.zier, 0.45), -1.8]] as const) { c.beginPath(); if (h.giebel === "bogen") { c.moveTo(L - 3, F + o); c.lineTo(L + w * 0.28, F + o); c.quadraticCurveTo(L + w * 0.5, F - 34 + o, L + w * 0.72, F + o); c.lineTo(L + w + 3, F + o); } else { c.moveTo(L - 3, F + o); for (const [a, bb] of gieb.slice(1, -1)) c.lineTo(a, bb + o); c.lineTo(L + w + 3, F + o); } c.lineWidth = b; c.strokeStyle = f; c.stroke(); }
  // Schild
  const sy = F + 17; oval(c, x + 1.5, sy + 4, 34, 17); c.fillStyle = "rgba(20,8,0,0.4)"; c.fill();
  oval(c, x, sy, 33, 16.5); const sg = c.createLinearGradient(0, sy - 16, 0, sy + 16); sg.addColorStop(0, "#F0D3A0"); sg.addColorStop(1, "#B98A4E"); c.fillStyle = sg; c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); oval(c, x, sy, 28.5, 12.6); c.strokeStyle = alpha("#7A4D22", 0.8); c.lineWidth = 1.5; c.stroke();
  zeichen(c, h.schild, x, sy, 12.5);
  // Wand unter der Markise
  const W = F + fh + 24, wh = 46;
  kasten(c, L + 6, W, w - 12, wh, h.wand, 2.4); bretter(c, L + 6, W, w - 12, wh, 5, shade(h.wand, -0.1), rnd, m.fein);
  fenster(c, L + 21, W + 10, 33, 22, "#C79A66"); fenster(c, L + w - 54, W + 10, 33, 22, "#C79A66", h.schild === "mond");
  // Tür
  const tx = x - 19; kasten(c, tx - 4, W + 2, 46, wh - 2, shade("#C79A66", -0.1), 2); const tg = c.createLinearGradient(0, W, 0, W + wh); tg.addColorStop(0, "#1D110B"); tg.addColorStop(1, "#4A2C1A"); kasten(c, tx, W + 6, 38, wh - 6, tg, 1.6);
  for (const s of [0, 1]) { const X = tx + 1 + s * 18.4; kasten(c, X, W + 17, 17.6, wh - 21, shade(h.zier, -0.12), 1.6); c.fillStyle = alpha(shade(h.zier, -0.55), 0.7); for (let i = 0; i < 4; i++) c.fillRect(X + 3, W + 21 + i * 4.4, 11.6, 1.8); }
  c.fillStyle = "rgba(20,8,0,0.34)"; c.fillRect(L + 6, W, w - 12, 13);
  markise(c, L + 1, F + fh - 3, w - 2, 31, 7, h.markise.length === 4 ? 12 : 11, h.markise);
  // Veranda: Boden, Stufe, Pfosten, Geländer
  const V = W + wh - 2;
  for (let i = 0; i < 3; i++) { const Y = V + i * 7, f = shade("#A87B4E", -i * 0.07 + (rnd() - 0.5) * 0.08); fuell(c, [[L - 2 - i * 1.6, Y], [L + w + 2 + i * 1.6, Y], [L + w + 3 + i * 1.6, Y + 7.4], [L - 3 - i * 1.6, Y + 7.4]], senk(c, Y, Y + 7, f, 0.2, 0.1), 1.6); if (m.fein) maser(c, L, Y, w, 7, f, rnd, 6); }
  kasten(c, L - 7, V + 21.5, w + 14, 8, senk(c, V + 21, V + 30, "#7A5431", 0.02, 0.3), 1.8);
  kasten(c, x - 27, V + 20, 54, 10, senk(c, V + 20, V + 30, "#B98B5C", 0.2, 0.05), 1.8); kasten(c, x - 30, V + 28, 60, 8, senk(c, V + 28, V + 36, "#A5774A", 0.1, 0.2), 1.8);
  const pf = (X: number, z = h.zier) => { kasten(c, X - 3.6, F + fh + 27, 7.2, V - F - fh - 10, (() => { const g = c.createLinearGradient(X - 4, 0, X + 4, 0); g.addColorStop(0, shade(z, 0.3)); g.addColorStop(1, shade(z, -0.3)); return g; })(), 1.8); kasten(c, X - 5.4, V + 13, 10.8, 5, shade(z, 0.05), 1.6); };
  for (const [a, b] of [[L + 4, x - 30], [x + 30, L + w - 4]]) { kasten(c, a, V - 7, b - a, 4.4, "#B88A5A", 1.5); kasten(c, a, V + 6, b - a, 3.4, "#9A6E43", 1.4); for (let X = a + 9; X < b - 4; X += 11) kasten(c, X, V - 3, 3, 9.6, "#A87B4E", 1.1); }
  for (const X of [L + 3, x - 30, x + 30, L + w - 3]) pf(X);
  graesBueschel(c, L - 8, V + 32, 24, TROCKEN, rnd, 8); graesBueschel(c, L + w - 16, V + 35, 20, TROCKEN, rnd, 8);
}

/** Der Saloon: größer, mit türkisfarbenem Walmdach und Stierschädel. */
function saloon(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(808), w = 192, L = x - w / 2, T = y - 92, D = "#3F9A8F", W0 = "#C98F55";
  schlagschatten(m, (k) => zug(k, [[L + 4, T + 20], [L + w + 38, T + 46], [L + w + 42, T + 192], [L + 22, T + 194], [L - 8, T + 176]]), 6, 4, 14, 0.42, SCHATTEN);
  // Walmdach mit Schindeln
  const dach: Pkt[] = [[L + 26, T - 4], [L + w - 26, T - 4], [L + w + 3, T + 52], [L - 3, T + 52]];
  fuell(c, dach, senk(c, T, T + 52, D, 0.26, 0.12), 2.6); c.save(); zug(c, dach); c.clip();
  for (let r = 0; r < 6; r++) for (let i = -1; i < 17; i++) { const q = (r + 1) / 6, X = L - 3 + 29 * (1 - q) + (i + (r % 2) * 0.5) * 13, Y = T - 4 + r * 9.4; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 7); c.quadraticCurveTo(X + 6.5, Y + 12.5, X + 13, Y + 7); c.lineTo(X + 13, Y); c.fillStyle = alpha(rnd() > 0.5 ? "#8FE0CF" : "#1C5F5A", 0.1 + rnd() * 0.16); c.fill(); c.strokeStyle = alpha("#174B48", 0.55); c.lineWidth = 1.2; c.stroke(); }
  zug(c, [[L + 26, T - 4], [L + w - 26, T - 4], [L + w - 44, T + 52], [L + 44, T + 52]]); c.fillStyle = "rgba(255,255,255,0.1)"; c.fill(); c.restore();
  kasten(c, L + 24, T - 8, w - 48, 6, "#7FCDBE", 2);
  // Obergeschoss mit Bogenfenstern
  const F = T + 48; kasten(c, L - 5, F, w + 10, 7, senk(c, F, F + 7, "#E9B872", 0.2, 0.15), 2);
  kasten(c, L + 4, F + 7, w - 8, 33, W0, 2.4); bretter(c, L + 4, F + 7, w - 8, 33, 4, W0, rnd, m.fein);
  for (const X of [L + 18, L + 46, L + w - 66, L + w - 38]) { c.beginPath(); c.moveTo(X - 3, F + 36); c.lineTo(X - 3, F + 22); c.quadraticCurveTo(X + 10, F + 5, X + 23, F + 22); c.lineTo(X + 23, F + 36); c.closePath(); c.fillStyle = "#F2CB90"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.8; c.stroke(); c.beginPath(); c.moveTo(X, F + 36); c.lineTo(X, F + 23); c.quadraticCurveTo(X + 10, F + 9, X + 20, F + 23); c.lineTo(X + 20, F + 36); c.closePath(); const g = c.createLinearGradient(0, F + 10, 0, F + 36); g.addColorStop(0, "#7A3A18"); g.addColorStop(1, "#E9993C"); c.fillStyle = g; c.fill(); c.strokeStyle = "#F2CB90"; c.beginPath(); c.moveTo(X + 10, F + 14); c.lineTo(X + 10, F + 36); c.stroke(); }
  // Untergeschoss
  const W = F + 64, wh = 46; kasten(c, L + 8, W, w - 16, wh, W0, 2.4); bretter(c, L + 8, W, w - 16, wh, 5, shade("#A8683A", -0.02), rnd, m.fein);
  fenster(c, L + 22, W + 11, 40, 22, "#E9B872", true); fenster(c, L + w - 62, W + 11, 40, 22, "#E9B872", true);
  kasten(c, x - 24, W + 2, 48, wh - 2, "#E9B872", 2); const tg = c.createLinearGradient(0, W, 0, W + wh); tg.addColorStop(0, "#2A140A"); tg.addColorStop(1, "#8A4A1C"); kasten(c, x - 20, W + 6, 40, wh - 6, tg, 1.6);
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * 1, W + 17); c.quadraticCurveTo(x + s * 10, W + 12, x + s * 19, W + 19); c.lineTo(x + s * 19, W + 38); c.lineTo(x + s * 1, W + 38); c.closePath(); c.fillStyle = "#9A4B22"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.7; c.stroke(); c.fillStyle = alpha("#4A1E0A", 0.75); for (let i = 0; i < 4; i++) c.fillRect(s > 0 ? x + 4 : x - 16, W + 21 + i * 4, 12, 1.8); }
  c.fillStyle = "rgba(20,8,0,0.34)"; c.fillRect(L + 8, W, w - 16, 14);
  markise(c, L + 1, F + 39, w - 2, 32, 8, 12, ["#4FB0A2", "#79CDBD"]);
  const V = W + wh - 2; for (let i = 0; i < 3; i++) { const Y = V + i * 7, f = shade("#A87B4E", -i * 0.07); fuell(c, [[L - 2 - i * 1.6, Y], [L + w + 2 + i * 1.6, Y], [L + w + 3 + i * 1.6, Y + 7.4], [L - 3 - i * 1.6, Y + 7.4]], senk(c, Y, Y + 7, f, 0.2, 0.1), 1.6); if (m.fein) maser(c, L, Y, w, 7, f, rnd, 6); }
  kasten(c, x - 30, V + 20, 60, 9, senk(c, V + 20, V + 29, "#B98B5C", 0.2, 0.05), 1.8);
  for (const X of [L + 5, x - 32, x + 32, L + w - 5]) { kasten(c, X - 4, W + 4, 8, V - W + 12, senk(c, W, V + 12, "#E9B872", 0.12, 0.3), 1.8); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X + s * 3, W + 18); c.quadraticCurveTo(X + s * 6, W + 8, X + s * 15, W + 6); c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#D9A25C"; c.lineWidth = 2.4; c.stroke(); } }
  // Schädelschild
  oval(c, x, F + 10, 33, 26); c.fillStyle = "rgba(20,8,0,0.3)"; c.fill(); oval(c, x, F + 7, 31, 24); const sg = c.createLinearGradient(0, F - 16, 0, F + 30); sg.addColorStop(0, "#F3C67A"); sg.addColorStop(1, "#B2702F"); c.fillStyle = sg; c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke();
  zeichen(c, "schaedel", x, F + 8, 25);
  fass(c, L + 12, V + 26, 11, 25, "#A8662F", rnd); graesBueschel(c, L + w - 10, V + 27, 22, TROCKEN, rnd, 8);
}

/** Flügel des Windrads, damit die Animation sie drehen kann. */
export function windradFluegel(c: Ctx, x: number, y: number, r: number, dreh: number): void {
  const n = 14;
  c.save(); c.translate(x, y);
  for (let i = 0; i < n; i++) {
    c.save(); c.rotate(dreh + (i / n) * 6.2832);
    c.beginPath(); c.moveTo(r * 0.24, -r * 0.045); c.lineTo(r * 0.97, -r * 0.18); c.quadraticCurveTo(r * 1.03, 0, r * 0.97, r * 0.16); c.lineTo(r * 0.24, r * 0.05); c.closePath();
    const hell = 0.5 - 0.5 * Math.cos(dreh + (i / n) * 6.2832 - 3.9); c.fillStyle = mix("#C9BFA6", "#FFFDF2", 1 - hell); c.fill(); c.strokeStyle = "#5C4A38"; c.lineWidth = 1.8; c.stroke();
    c.beginPath(); c.moveTo(r * 0.3, 0); c.lineTo(r * 0.92, r * 0.02); c.strokeStyle = "rgba(90,70,50,0.45)"; c.lineWidth = 1.2; c.stroke();
    c.restore();
  }
  oval(c, 0, 0, r * 0.62, r * 0.62); c.strokeStyle = "rgba(70,52,38,0.8)"; c.lineWidth = 2; c.stroke();
  oval(c, 0, 0, r * 0.25, r * 0.25); const g = c.createRadialGradient(-r * 0.08, -r * 0.1, 1, 0, 0, r * 0.27); g.addColorStop(0, "#D98A5C"); g.addColorStop(1, "#7A3B22"); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke();
  oval(c, 0, 0, r * 0.07, r * 0.07); c.fillStyle = "#F2C14E"; c.fill(); c.lineWidth = 1.5; c.stroke();
  c.restore();
}
/** Lage der Windradnabe über dem Fußpunkt. */
export const NABE: Pkt = [8, -38];

function windrad(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(55), top: Pkt = [x + 6, y - 28];
  schlagschatten(m, (k) => { oval(k, x + 78, y + 44, 74, 40, 0.2); }, 0, 0, 16, 0.26, SCHATTEN);
  const strebe = (a: Pkt, b: Pkt, w: number, f: string) => { for (const [d, q] of [[w + 4, K], [w, f], [w * 0.35, shade(f, 0.35)]] as const) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineCap = "round"; c.lineWidth = d; c.strokeStyle = q; c.stroke(); } };
  const f1: Pkt[] = [[x - 58, y + 62], [x + 2, y + 84], [x + 66, y + 58], [x + 10, y + 40]];
  strebe(f1[3], top, 6, "#7A4A2E"); strebe(f1[0], f1[3], 4, "#7A4A2E"); strebe(f1[3], f1[2], 4, "#7A4A2E");
  const M = (a: Pkt, b: Pkt, q: number): Pkt => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
  for (const q of [0.34, 0.66]) { strebe(M(f1[0], top, q), M(f1[1], top, q), 4, "#8E5A38"); strebe(M(f1[1], top, q), M(f1[2], top, q), 4, "#7F4F31"); }
  strebe(M(f1[0], top, 0), M(f1[1], top, 0.34), 3.4, "#8E5A38"); strebe(M(f1[1], top, 0), M(f1[2], top, 0.34), 3.4, "#7F4F31"); strebe(M(f1[1], top, 0.34), M(f1[0], top, 0.66), 3, "#8E5A38");
  for (const i of [0, 2, 1]) strebe(f1[i], top, 8, i === 2 ? "#80502F" : "#A06A42");
  // Windfahne
  fuell(c, [[x + 6, y - 40], [x - 70, y - 14], [x - 70, y - 8], [x + 6, y - 32]], "#B7AFA0", 1.8);
  fuell(c, [[x - 58, y - 32], [x - 104, y - 22], [x - 90, y - 7], [x - 102, y + 12], [x - 56, y + 2]], senk(c, y - 32, y + 12, "#EFE6D2", 0.1, 0.18), 2.4);
  // Wegweiser
  const sx = x + 78, sy = y + 70; bodenSchatten(c, sx + 16, sy, 34, 9, 0.4, SCHATTEN); kasten(c, sx - 5, sy - 66, 10, 66, senk(c, sy - 66, sy, "#8E5E38", 0.1, 0.3), 2.2);
  for (const [oy, r, f] of [[-58, 1, "#C08A50"], [-34, -1, "#AF7A45"]] as const) { const k = r * 1; c.save(); c.translate(sx, sy + oy); c.rotate(-0.1 * r); fuell(c, [[-34 * k, -9], [30 * k, -9], [42 * k, 1], [30 * k, 11], [-34 * k, 11]], senk(c, -9, 11, f, 0.16, 0.18), 2.2); c.strokeStyle = alpha(K, 0.75); c.lineWidth = 2.4; c.beginPath(); if (r > 0) { c.moveTo(-22, 1); c.lineTo(18, 1); c.moveTo(10, -5); c.lineTo(19, 1); c.lineTo(10, 7); } else { for (const q of [-18, -6, 6, 16]) { c.moveTo(q, -3); c.lineTo(q + 3, 4); } } c.stroke(); c.fillStyle = K; oval(c, 0, -5.5, 1.6, 1.6); c.fill(); oval(c, 0, 7, 1.6, 1.6); c.fill(); c.restore(); }
  graesBueschel(c, x - 62, y + 68, 24, TROCKEN, rnd, 8); graesBueschel(c, x + 72, y + 74, 20, TROCKEN, rnd, 8); stein(c, x + 30, y + 78, 9, "#C08E58", rnd);
}

/** Unterstand aus Wellblech mit Pritschenwagen und Zapfsäule. */
function unterstand(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(66);
  schlagschatten(m, (k) => zug(k, [[x - 74, y - 30], [x + 100, y - 14], [x + 104, y + 92], [x - 50, y + 98]]), 4, 4, 16, 0.42, SCHATTEN);
  const pfosten = (X: number, Y: number, h: number) => { kasten(c, X - 4.5, Y - h, 9, h, senk(c, Y - h, Y, "#8E5E38", 0.12, 0.3), 2.2); };
  pfosten(x - 66, y + 16, 80); pfosten(x + 76, y + 34, 76);
  // Wagen, Blick schräg von vorn
  const R = "#3E9C82";
  c.save(); c.translate(x - 8, y + 40);
  bodenSchatten(c, 6, 34, 84, 20, 0.55, "#2A1405");
  const rad = (X: number, Y: number, r: number) => { oval(c, X, Y, r, r); c.fillStyle = "#1F1B1C"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); oval(c, X, Y, r * 0.56, r * 0.56); c.fillStyle = "#C9CED2"; c.fill(); c.stroke(); oval(c, X, Y, r * 0.2, r * 0.2); c.fillStyle = "#6B7076"; c.fill(); };
  rad(-40, 28, 14); rad(46, 28, 14);
  // Pritsche
  fuell(c, [[-68, -8], [-2, -8], [-2, 25], [-68, 22]], senk(c, -8, 25, R, 0.1, 0.3), 2.6); fuell(c, [[-66, -22], [-4, -22], [-2, -8], [-68, -8]], "#2A6B5A", 2.2);
  holzkiste(c, -46, -10, 14, rnd); heuballen(c, -20, -12, 15, rnd);
  fuell(c, [[-68, -8], [-2, -8], [-2, -2], [-68, -2]], shade(R, 0.24), 2);
  // Führerhaus
  c.beginPath(); c.moveTo(-4, 26); c.lineTo(-4, -34); c.quadraticCurveTo(-2, -42, 8, -42); c.lineTo(30, -42); c.quadraticCurveTo(38, -40, 42, -12); c.lineTo(66, -7); c.quadraticCurveTo(74, -4, 74, 6); c.lineTo(74, 24); c.lineTo(62, 27); c.closePath(); c.fillStyle = senk(c, -42, 27, R, 0.26, 0.26); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke();
  fuell(c, [[3, -34], [28, -34], [34, -13], [3, -13]], senk(c, -34, -13, "#BFE4E6", 0.3, 0.3), 2); c.fillStyle = "rgba(255,255,255,0.55)"; zug(c, [[8, -16], [18, -32], [23, -32], [13, -16]]); c.fill();
  c.strokeStyle = alpha(K, 0.6); c.lineWidth = 1.6; c.beginPath(); c.moveTo(1, -10); c.lineTo(1, 22); c.lineTo(34, 22); c.lineTo(36, -10); c.stroke(); kasten(c, 6, -5, 8, 3, "#E6EBEC", 1.2);
  c.fillStyle = "rgba(255,255,255,0.3)"; c.fillRect(42, -8, 26, 2.6); oval(c, 71, 6, 4, 5.4); c.fillStyle = "#FFF1B8"; c.fill(); c.lineWidth = 1.8; c.strokeStyle = K; c.stroke(); kasten(c, 58, 19, 20, 6, "#D5DADC", 1.8);
  // Radkästen und Rost
  for (const X of [-40, 46]) { c.beginPath(); c.arc(X, 28, 17, 3.3, 6.12); c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.strokeStyle = shade(R, 0.1); c.lineWidth = 2; c.stroke(); } rad(-40, 28, 13); rad(46, 28, 13);
  for (const [a, b, q] of [[-58, 16, 6], [-14, 18, 5], [20, 18, 5], [64, 12, 4]]) { rund(c, klecks(a, b, q, q * 0.6, rnd, 7, 0.5), 1); c.fillStyle = alpha("#B4602A", 0.75); c.fill(); }
  c.restore();
  // Zapfsäule
  const zx = x + 88, zy = y + 78; bodenSchatten(c, zx + 12, zy, 28, 8, 0.45, SCHATTEN); kasten(c, zx - 13, zy - 48, 26, 48, senk(c, zy - 48, zy, "#D2492C", 0.2, 0.26), 2.4); kasten(c, zx - 9, zy - 42, 18, 14, "#F6EBD0", 1.8); c.strokeStyle = "#B8392A"; c.lineWidth = 2; c.beginPath(); c.moveTo(zx, zy - 31); c.lineTo(zx + 5, zy - 38); c.stroke(); oval(c, zx, zy - 55, 11, 9); c.fillStyle = "#FFE9A8"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); c.beginPath(); c.moveTo(zx + 13, zy - 26); c.bezierCurveTo(zx + 27, zy - 20, zx + 24, zy - 2, zx + 14, zy - 6); c.strokeStyle = "#1F1B1C"; c.lineWidth = 3; c.stroke();
  // Wellblechdach
  const D: Pkt[] = [[x - 80, y - 78], [x + 62, y - 90], [x + 96, y - 44], [x - 84, y - 24]]; fuell(c, D, "#9AA0A3", 2.6); c.save(); zug(c, D); c.clip();
  for (let i = 0; i < 19; i++) { const q = i / 18, a: Pkt = [D[0][0] + (D[1][0] - D[0][0]) * q, D[0][1] + (D[1][1] - D[0][1]) * q], b: Pkt = [D[3][0] + (D[2][0] - D[3][0]) * q, D[3][1] + (D[2][1] - D[3][1]) * q]; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.strokeStyle = i % 2 ? "rgba(255,255,255,0.42)" : "rgba(50,56,62,0.55)"; c.lineWidth = i % 2 ? 3 : 2.4; c.stroke(); }
  for (const [a, b, q] of [[-50, -44, 15], [30, -66, 19], [70, -50, 12], [-20, -76, 10], [6, -36, 13]]) { rund(c, klecks(x + a, y + b, q, q * 0.55, rnd, 10, 0.5), 2); c.fillStyle = alpha("#B8642C", 0.6); c.fill(); } c.restore();
  fuell(c, [[x - 84, y - 24], [x + 96, y - 44], [x + 96, y - 38], [x - 84, y - 18]], "#6E7478", 2);
  pfosten(x - 74, y + 74, 94); pfosten(x + 68, y + 92, 130 - 0);
  graesBueschel(c, x - 80, y + 80, 24, TROCKEN, rnd, 8); graesBueschel(c, x + 62, y + 98, 20, TROCKEN, rnd, 8);
}

function wasserturm(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(77), H = "#A8683C";
  schlagschatten(m, (k) => { oval(k, x + 66, y + 62, 92, 40, 0.15); }, 0, 0, 16, 0.32, SCHATTEN);
  const bein = (a: Pkt, b: Pkt, f: string) => { for (const [d, q] of [[13, K], [8.6, f], [2.6, shade(f, 0.35)]] as const) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineCap = "round"; c.lineWidth = d; c.strokeStyle = q; c.stroke(); } };
  bein([x - 26, y - 4], [x - 34, y + 48], "#7A4A2A"); bein([x + 26, y - 4], [x + 34, y + 48], "#6E4226"); bein([x - 48, y + 6], [x + 50, y + 52], "#7A4A2A"); bein([x + 48, y + 6], [x - 50, y + 52], "#8A5632"); bein([x - 48, y], [x - 60, y + 72], "#94603A"); bein([x + 48, y], [x + 60, y + 72], "#80502F");
  // Bottich
  const r = 62, o = y - 62, u = y + 6, form = () => { c.beginPath(); c.moveTo(x - r, o); c.lineTo(x - r * 0.95, u); c.quadraticCurveTo(x, u + 34, x + r * 0.95, u); c.lineTo(x + r, o); c.closePath(); };
  form(); const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, shade(H, -0.12)); g.addColorStop(0.26, shade(H, 0.22)); g.addColorStop(0.6, shade(H, -0.12)); g.addColorStop(1, shade(H, -0.5)); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
  c.save(); form(); c.clip(); for (let i = -7; i <= 7; i++) { const X = x + Math.sin((i / 7.4) * 1.5708) * r; c.beginPath(); c.moveTo(X, o); c.lineTo(X * 0.97 + x * 0.03, u + 30); c.strokeStyle = alpha(shade(H, -0.62), 0.7); c.lineWidth = 1.7; c.stroke(); c.strokeStyle = "rgba(255,220,170,0.2)"; c.beginPath(); c.moveTo(X + 1.6, o); c.lineTo(X * 0.97 + x * 0.03 + 1.6, u + 30); c.stroke(); }
  for (const q of [0.24, 0.62, 0.94]) { const Y = o + (u - o) * q, B = c.createLinearGradient(x - r, 0, x + r, 0); B.addColorStop(0, "#7D8288"); B.addColorStop(0.28, "#E9EDF0"); B.addColorStop(1, "#4A4E55"); c.beginPath(); c.moveTo(x - r - 2, Y); c.quadraticCurveTo(x, Y + 30, x + r + 2, Y); c.lineWidth = 9; c.strokeStyle = K; c.stroke(); c.lineWidth = 5.6; c.strokeStyle = B; c.stroke(); } c.restore();
  // Deckel aus Bohlen
  const D: Pkt[] = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * 6.2832 + 0.13; return [x + Math.cos(a) * 69, o - 4 + Math.sin(a) * 34] as Pkt; });
  fuell(c, D.map(([a, b]) => [a, b + 7] as Pkt), "#4E2A16", 2.6); fuell(c, D, "#8E5432", 2.6); c.save(); zug(c, D); c.clip(); for (let i = -5; i <= 5; i++) { const X = x + i * 13; c.fillStyle = shade("#9A5E38", (rnd() - 0.5) * 0.24); c.fillRect(X - 6.5, o - 42, 12.4, 80); c.fillStyle = alpha(K, 0.65); c.fillRect(X + 5.4, o - 42, 1.6, 80); } maser(c, x - 66, o - 36, 130, 66, "#9A5E38", rnd, 16); c.fillStyle = "rgba(255,230,180,0.16)"; oval(c, x - 18, o - 14, 46, 17, -0.15); c.fill(); c.restore(); oval(c, x + 8, o - 6, 15, 7.6); c.fillStyle = "#3B2013"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); oval(c, x + 7, o - 8, 13, 6); c.fillStyle = "#B5774A"; c.fill();
  // Leitungsrohr und Hahn
  c.beginPath(); c.moveTo(x - 20, u + 14); c.lineTo(x - 20, u + 44); c.lineTo(x - 32, u + 50); c.lineWidth = 9; c.strokeStyle = K; c.stroke(); c.lineWidth = 5; c.strokeStyle = "#A6ACB2"; c.stroke();
  fass(c, x - 44, y + 88, 16, 34, "#A8662F", rnd); fass(c, x + 78, y + 60, 18, 38, "#B5713A", rnd); fass(c, x + 100, y + 78, 17, 35, "#9C5C2B", rnd); graesBueschel(c, x + 58, y + 84, 24, TROCKEN, rnd, 8); graesBueschel(c, x - 72, y + 82, 22, TROCKEN, rnd, 8);
}

/** Runder Wassertank aus roten Bohlen, echtes Wasser. */
function tank(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(88), rx = 106, ry = 90, n = 12, e = (q: number, dy: number): Pkt[] => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 + 0.262; return [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q + dy] as Pkt; });
  schlagschatten(m, (k) => zug(k, e(1.08, 24)), 22, 10, 14, 0.42, SCHATTEN);
  const a = e(1.06, 0), b = e(1.03, 26);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (a[i][1] < y - 8 && a[j][1] < y - 8) continue; const hell = (a[i][0] + a[j][0]) / 2 < x ? 0.06 : -0.24; for (let k = 0; k < 3; k++) { const L = (q: number, p1: Pkt, p2: Pkt): Pkt => [p1[0] + (p2[0] - p1[0]) * q, p1[1] + (p2[1] - p1[1]) * q]; fuell(c, [L(k / 3, a[i], b[i]), L(k / 3, a[j], b[j]), L((k + 1) / 3, a[j], b[j]), L((k + 1) / 3, a[i], b[i])], shade("#A8483A", hell + (rnd() - 0.5) * 0.12 - k * 0.05), 1.8); } }
  // Rand aus zwölf Bohlen
  const i1 = e(0.87, 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; fuell(c, [a[i], a[j], i1[j], i1[i]], shade("#C98568", (rnd() - 0.5) * 0.16 + (a[i][1] < y ? 0.06 : -0.04)), 2.2); if (m.fein) { c.strokeStyle = alpha("#5E2A1E", 0.4); c.lineWidth = 1; c.beginPath(); c.moveTo((a[i][0] * 2 + i1[i][0]) / 3, (a[i][1] * 2 + i1[i][1]) / 3); c.lineTo((a[j][0] * 2 + i1[j][0]) / 3, (a[j][1] * 2 + i1[j][1]) / 3); c.stroke(); } }
  const g = c.createRadialGradient(x - 24, y - 20, 8, x, y, rx * 0.9); g.addColorStop(0, "#5CC9B8"); g.addColorStop(0.5, "#2E9389"); g.addColorStop(1, "#175A5C"); fuell(c, i1, g, 2.6); c.save(); zug(c, i1); c.clip();
  c.fillStyle = "rgba(5,40,44,0.5)"; zug(c, [...e(0.87, 2), ...[] as Pkt[]]); c.lineWidth = 20; c.strokeStyle = "rgba(6,44,48,0.42)"; c.translate(5, 8); zug(c, i1); c.stroke(); c.restore();
  c.fillStyle = "rgba(255,255,255,0.65)"; for (const [px, py, s] of [[-38, -34, 6], [28, -8, 4], [-8, 30, 4.4]] as const) { zug(c, [[x + px, y + py - s], [x + px + s * 0.25, y + py - s * 0.25], [x + px + s, y + py], [x + px + s * 0.25, y + py + s * 0.25], [x + px, y + py + s], [x + px - s * 0.25, y + py + s * 0.25], [x + px - s, y + py], [x + px - s * 0.25, y + py - s * 0.25]]); c.fill(); }
  c.strokeStyle = "rgba(200,255,245,0.35)"; c.lineWidth = 2; for (const [px, py, w] of [[-20, -46, 34], [30, 26, 40], [-46, 8, 26], [8, -20, 22]] as const) { c.beginPath(); c.moveTo(x + px - w / 2, y + py); c.quadraticCurveTo(x + px, y + py - 4, x + px + w / 2, y + py); c.stroke(); }
  graesBueschel(c, x - 104, y + 66, 26, TROCKEN, rnd, 9); graesBueschel(c, x + 62, y + 104, 24, TROCKEN, rnd, 9); graesBueschel(c, x - 30, y + 118, 20, TROCKEN, rnd, 7);
}

function ding(m: Maler, typ: string, x: number, y: number): void {
  const h = HAEUSER[typ];
  if (h) haus(m, x, y, h);
  else if (typ === "saloon") saloon(m, x, y);
  else if (typ === "windrad") { windrad(m, x, y); }
  else if (typ === "unterstand") unterstand(m, x, y);
  else if (typ === "wasserturm") wasserturm(m, x, y);
  else if (typ === "tank") tank(m, x, y);
}

// Karte „Hohle Stämme“: feuchter Waldboden, rotbraune Lehmwege, dazwischen gelbgrüne Moosbeete und ein türkises Becken.
// Sechs bemooste, hohle Baumstämme liegen über dem Weg: Das dunkle Innere gehört zum Boden, die Rinde steht als Figur davor,
// damit die Ballons darunter verschwinden und vorn wieder herauskommen. Leiser Regen.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { fuell, linie } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { graesBueschel, pilz, stein } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, kachel, klecks, mix, ortSeed, oval, rund, schein, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, uferPunkte, wasser } from "./wasser";
import { alle, amWeg, wegAbstand, wegBis } from "./wege";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.06)` im Kartenwerkzeug). */
const B = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.06) * CELL, (y / 65) * CELL];
const SCHATTEN = "#1C0E04", KONTUR = "#2A180A", MOOS = "#A9A01C";
const GRAS: [string, string, string] = ["#6E7A16", "#A8AE24", "#DCDC52"];
const HUETE = ["#D8432E", "#A86ACB", "#D8432E"];

/** Moosbeete zwischen den Wegen [links, oben, rechts, unten, Licht]. */
const BEETE: [number, number, number, number, number][] = [
  [474, 268, 612, 416, 0.3], [668, 196, 930, 418, 0.86], [985, 286, 1206, 424, 0.72], [1258, 200, 1510, 418, 0.84], [1578, 238, 1700, 424, 0.34],
  [470, 468, 612, 660, 0.46], [672, 470, 930, 662, 1], [1260, 470, 1518, 662, 1], [1580, 468, 1762, 660, 0.4],
  [420, 706, 610, 838, 0.36], [662, 706, 938, 838, 0.8], [986, 704, 1206, 838, 0.86], [1246, 706, 1528, 838, 0.82], [1580, 708, 1700, 838, 0.36],
  [976, 872, 1212, 1016, 0.5], [1580, 884, 1760, 1020, 0.16],
];

export function maleHohlstamm(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 347, dunkel = schattenKarte(def, rt, 0.34);
  wiese(m, { stufen: ["#241406", "#39210C", "#523312", "#6B4818", "#83601C", "#9A7A20"], hell: "#B89A34", dunkel: "#2A1808" }, S, (x, y) => dunkel(x, y) + Math.max(0, Math.hypot((x - 800) / 980, (y - 440) / 560) - 0.56) * 0.62);
  for (const [x, y, r, a] of [[430, 300, 260, 0.2], [820, 400, 420, 0.22], [1150, 330, 260, 0.2], [820, 800, 320, 0.14]] as const) schein(c, x, y, r, "#C8A81E", a);
  laubdecke(m, S);
  for (const [i, b] of BEETE.entries()) beet(m, b, S + i * 13);
  lehmweg(m, rt, S);
  const see = gewaesserVon(def);
  wasser(m, see, { tief: "#2C9684", mittel: "#4BC0A6", hell: "#86E4CC", schaum: "#D2FFF0", ufer: [[40, "#3A1E0C", 0.34], [26, "#4A2A12", 0.6], [13, "#2E1A0A", 0.85]], schatten: "#123F3A" }, S, 0.2);
  uferPunkte(see, 30).forEach(([x, y], i) => { const r = wuerfel(ortSeed(x, y, i)); if (sichtbar(m, x, y, 40)) { if (r() < 0.42) graesBueschel(c, x + (r() - 0.5) * 6, y + 5, 11 + r() * 8, GRAS, r, 5); else if (r() < 0.4) stein(c, x, y, 5 + r() * 5, "#7E7A62", r, MOOS); } });
  // Streugut: Halme, Steine, Pilze
  for (const p of freieStellen(def, rt, S + 2, 120, 58, 44)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.56) { graesBueschel(c, p[0], p[1], 15 + r() * 12, GRAS, r, 8); if (r() > 0.6) graesBueschel(c, p[0] + 15, p[1] + 4, 11, GRAS, r, 5); }
    else if (w < 0.74) stein(c, p[0], p[1], 6 + r() * 7, "#A89A6E", r, r() > 0.5 ? MOOS : undefined);
    else if (w < 0.84) pilzpaar(c, p[0], p[1], 6 + r() * 3, r);
    else waldblatt(c, p[0], p[1], 15 + r() * 8, r() * 6.28, r() > 0.5 ? "#7E6A1C" : "#5E4A16", 0.85);
  }
  for (const [x, y, g] of [[372, 690, 9], [1632, 800, 9], [944, 238, 9], [1338, 866, 8]] as const) { const [X, Y] = B(x, y); if (wegAbstand(rt, X, Y) > 20) pilzpaar(c, X, Y, g, wuerfel(x)); }
  for (const r of staemme(def)) stammBoden(m, r);
  const ps = pflanzen(def, rt, S, 112, (_x, _y, z, n) => ({ art: n > 0.5 ? "a" : "b", s: 0.92 + z * 0.4 }), 30, 100, 14);
  malePflanzen(m, ps, (p) => ({ b: wedelBild(m, Math.floor(p.v * 4)), r: WEDEL_R }), SCHATTEN, 0.5);
  maleTore(m, rt, STAMMTOR);
}
export const STAMMTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, wedelBild(m, i % 4), WEDEL_R, x, y, 0.84 + z * 0.24, z > 0.5, SCHATTEN, 0.46);

/** Alte Blätter, die halb im Boden stecken. */
function laubdecke(m: Maler, S: number): void {
  kachel(m, "waldlaub", 420, (k, wrap) => {
    const r = wuerfel(S + 3);
    for (let i = 0; i < 90; i++) { const x = r() * 420, y = r() * 420, g = 12 + r() * 16, a = r() * 6.28, f = r() > 0.5 ? "#B8982C" : "#2E1A08", d = 0.12 + r() * 0.16; wrap(x, y, 34, (X, Y) => waldblatt(k, X, Y, g, a, f, d)); }
  });
}
function waldblatt(c: Ctx, x: number, y: number, g: number, a: number, f: string, d: number): void {
  const X = Math.cos(a), Y = Math.sin(a) * 0.82, ex = x + X * g, ey = y + Y * g, b = g * 0.34;
  c.beginPath(); c.moveTo(x - X * g * 0.5, y - Y * g * 0.5); c.quadraticCurveTo(x + X * g * 0.2 - Y * b, y + Y * g * 0.2 + X * b, ex, ey); c.quadraticCurveTo(x + X * g * 0.2 + Y * b, y + Y * g * 0.2 - X * b, x - X * g * 0.5, y - Y * g * 0.5); c.closePath();
  c.fillStyle = alpha(f, d); c.fill(); c.beginPath(); c.moveTo(x - X * g * 0.7, y - Y * g * 0.7); c.lineTo(x + X * g * 0.8, y + Y * g * 0.8); c.strokeStyle = alpha(shade(f, 0.3), d * 0.8); c.lineWidth = 1.1; c.stroke();
}

/** Moosbeet mit wolkigem Rand, Blattabdrücken und dunkler Kante nach unten. */
function beet(m: Maler, [ax, ay, bx, by, licht]: [number, number, number, number, number], S: number): void {
  const c = m.c, [x0, y0] = B(ax, ay), [x1, y1] = B(bx, by), r = wuerfel(S), w = x1 - x0, h = y1 - y0; if (!sichtbar(m, (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(w, h) / 2 + 20)) return;
  const P: Pkt[] = [], seite = (X0: number, Y0: number, X1: number, Y1: number, nx: number, ny: number): void => { const l = Math.hypot(X1 - X0, Y1 - Y0), n = Math.max(3, Math.round(l / 25)); for (let i = 0; i < n; i++) { const o = (r() - 0.5) * 5; P.push([X0 + ((X1 - X0) * i) / n + nx * o, Y0 + ((Y1 - Y0) * i) / n + ny * o]); } };
  const e = 9; seite(x0 + e, y0, x1 - e, y0, 0, -1); seite(x1, y0 + e, x1, y1 - e, 1, 0); seite(x1 - e, y1, x0 + e, y1, 0, 1); seite(x0, y1 - e, x0, y0 + e, -1, 0);
  const wolke = (d: number, dy = 0): void => { c.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / l, ny = -(q[0] - p[0]) / l; if (!i) c.moveTo(p[0], p[1] + dy); c.bezierCurveTo(p[0] + nx * d, p[1] + ny * d + dy, 2 * mx - p[0] * 0.5 - q[0] * 0.5 + nx * d * 1.5, 2 * my - p[1] * 0.5 - q[1] * 0.5 + ny * d * 1.5 + dy, q[0], q[1] + dy); }); c.closePath(); };
  const mitte = mix("#6A5418", "#C9B420", licht), rand = mix("#57431A", "#9E8C1E", licht);
  for (const [dy, a] of [[9, 0.2], [6, 0.36]] as const) { wolke(8, dy); c.fillStyle = alpha("#2E1206", a); c.fill(); }
  wolke(8, 3); c.fillStyle = shade(rand, -0.34); c.fill();
  wolke(8); const g = c.createRadialGradient((x0 + x1) / 2, (y0 + y1) / 2, 10, (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(w, h) * 0.56); g.addColorStop(0, mitte); g.addColorStop(0.62, mix(mitte, rand, 0.4)); g.addColorStop(1, rand); c.fillStyle = g; c.fill();
  c.save(); wolke(8); c.clip();
  for (let i = 0; i < 9; i++) { const X = x0 + r() * w, Y = y0 + r() * h, R = 26 + r() * 44; schein(c, X, Y, R, r() > 0.5 ? "#E0C62C" : "#8A6E14", 0.1 + licht * 0.16); }
  if (m.fein) {
    for (let i = 0, n = Math.round((w * h) / 620); i < n; i++) waldblatt(c, x0 + r() * w, y0 + r() * h, 11 + r() * 13, r() * 6.28, r() > 0.5 ? "#8A7A10" : "#E6D24E", 0.12 + r() * 0.13);
    for (let i = 0, n = Math.round((w * h) / 95); i < n; i++) { const X = x0 + r() * w, Y = y0 + r() * h, l = 3 + r() * 6, a = -1.57 + (r() - 0.5) * 1.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.strokeStyle = alpha(r() > 0.45 ? "#F0E066" : "#5E5208", 0.14 + r() * 0.16); c.lineWidth = 0.9 + r() * 0.8; c.stroke(); }
  }
  c.restore();
  // Jede Randwolke bekommt oben ein Licht
  P.forEach((p, i) => { const q = P[(i + 1) % P.length], z = wuerfel(S * 3 + i * 37), X = (p[0] + q[0]) / 2, Y = (p[1] + q[1]) / 2; c.beginPath(); c.ellipse(X, Y, 10, 8, 0, 3.5, 5.9); c.strokeStyle = alpha("#F2E36A", 0.16 + licht * 0.3); c.lineWidth = 2; c.stroke(); if (m.fein && z() > 0.7) graesBueschel(c, X, Y + 5, 9 + z() * 9, GRAS, z, 5); });
  // ein, zwei Kiesel
  for (let i = 0; i < 3; i++) { const X = x0 + 16 + r() * (w - 32), Y = y0 + 14 + r() * (h - 28), g2 = 3 + r() * 5; if (r() > 0.55) continue; oval(c, X + 1, Y + 2.4, g2, g2 * 0.7); c.fillStyle = "rgba(60,40,8,0.4)"; c.fill(); oval(c, X, Y, g2, g2 * 0.72, r()); c.fillStyle = mix("#BDB27A", "#E6DCA8", r()); c.fill(); }
}

/** Glitschiger Lehmweg: rotbraun, in der Mitte heller, mit Schlieren, Kieseln und kleinen Pfützen. */
function lehmweg(m: Maler, rt: MapRuntime, S: number): void {
  let nr = 0; const c = m.c, neu = (): (() => number) => wuerfel(S + 31 + nr++ * 37), b = rt.wegHalb * 2 * CELL; c.save();
  for (const [w, a] of [[b + 30, 0.12], [b + 20, 0.2], [b + 11, 0.36]] as const) alle(c, rt, w, alpha("#4A1E0E", a));
  if (m.fein) for (const p of rt.paths) for (let s = -900; s < wegBis(p); s += 9) for (const o of [-1, 1]) { const r = neu(), [x, y] = amWeg(p, s + r() * 8, o * (b / 2 - 1 + r() * 6)), g = 4 + r() * 6, h = r(); if (!sichtbar(m, x, y, 12)) continue; c.fillStyle = alpha(mix("#6E2C18", "#8E3E22", h), 0.75); oval(c, x, y, g * 1.3, g * 0.8, r() * 3); c.fill(); }
  alle(c, rt, b + 2, "#743019"); alle(c, rt, b - 5, "#893B22"); alle(c, rt, b * 0.62, alpha("#9A4828", 0.8)); alle(c, rt, b * 0.3, alpha("#AC5730", 0.5));
  if (m.fein) {
    for (const p of rt.paths) for (let s = -900; s < wegBis(p); s += 5) { const r = neu(), o = (r() - 0.5) * (b - 4), l = 10 + r() * 26, h = r(), [x, y] = amWeg(p, s, o), [X, Y] = amWeg(p, s + l, o + (r() - 0.5) * 5); if (!sichtbar(m, x, y, 30)) continue; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.strokeStyle = alpha(h > 0.5 ? "#C87448" : "#5A2010", 0.12 + h * 0.12); c.lineWidth = 1.2 + r() * 2.4; c.stroke(); }
    for (const p of rt.paths) for (let s = -900; s < wegBis(p); s += 12) { const r = neu(), [x, y] = amWeg(p, s + r() * 10, (r() - 0.5) * (b + 4)), g = 1 + r() * r() * 3.6, h = r(); if (h > 0.62 || !sichtbar(m, x, y, 8)) continue; oval(c, x + 0.8, y + 1.5, g, g * 0.76); c.fillStyle = "rgba(40,12,4,0.5)"; c.fill(); oval(c, x, y, g, g * 0.76); c.fillStyle = mix("#6E4A3A", "#B88A68", h * 1.5); c.fill(); }
  }
  // Pfützen an denselben Stellen wie in der Vorlage
  for (const [x, y, g] of [[532, 252, 22], [1253, 434, 17], [704, 695, 21], [1595, 674, 16], [1115, 878, 15], [870, 444, 9], [1546, 560, 10]] as const) { const [X, Y] = B(x, y); if (sichtbar(m, X, Y, 40)) pfuetze(c, X, Y, g); }
  c.restore();
}
function pfuetze(c: Ctx, x: number, y: number, g: number): void {
  const P = klecks(x, y, g, g * 0.5, wuerfel(Math.round(x * 3 + y)), 9, 0.2); rund(c, P.map(([a, b]) => [x + (a - x) * 1.16, y + (b - y) * 1.24] as Pkt), 6); c.fillStyle = alpha("#4A1A0E", 0.6); c.fill();
  rund(c, P, 6); const q = c.createLinearGradient(0, y - g * 0.5, 0, y + g * 0.5); q.addColorStop(0, "#5E6E76"); q.addColorStop(1, "#9FB4BC"); c.fillStyle = q; c.fill(); c.strokeStyle = "rgba(226,242,246,0.6)"; c.lineWidth = 1.3; c.stroke();
  c.beginPath(); c.moveTo(x - g * 0.5, y - g * 0.08); c.quadraticCurveTo(x - g * 0.1, y - g * 0.26, x + g * 0.36, y - g * 0.1); c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 1.6; c.stroke();
}

// ---------- Blattwerk am Rand ----------

const WEDEL_R = 92;
/** Gefiederter Wedel: Stiel mit Blattpaaren, oben hell, unten tief. */
function fieder(c: Ctx, x: number, y: number, a: number, L: number, hell: number): void {
  const n = 4, biege = 0.3 * Math.sign(Math.cos(a) || 1), P = (q: number): [number, number, number] => { const w = a + biege * q * q; return [x + Math.cos(w) * L * q, y + Math.sin(w) * L * q * 0.86, w]; };
  const blatt = (bx: number, by: number, w: number, l: number, f: string): void => { const ex = bx + Math.cos(w) * l, ey = by + Math.sin(w) * l * 0.88, b = l * 0.25, nx = -Math.sin(w) * b, ny = Math.cos(w) * b; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + (ex - bx) * 0.42 + nx, by + (ey - by) * 0.42 + ny, ex, ey); c.quadraticCurveTo(bx + (ex - bx) * 0.42 - nx, by + (ey - by) * 0.42 - ny, bx, by); c.closePath(); const g = c.createLinearGradient(bx, by, ex, ey); g.addColorStop(0, shade(f, -0.28)); g.addColorStop(1, shade(f, 0.14)); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(2,26,12,0.7)"; c.lineWidth = 1.4; c.stroke(); c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + (ex - bx) * 0.84, by + (ey - by) * 0.84); c.strokeStyle = alpha("#8AD08A", 0.3); c.lineWidth = 1; c.stroke(); };
  c.beginPath(); for (let i = 0; i <= 8; i++) { const [X, Y] = P(i / 8); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.strokeStyle = "#0A3A1C"; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = "#2E7A3A"; c.lineWidth = 1.5; c.stroke();
  const f = mix("#0E5A2C", "#2F9A44", hell);
  for (let i = 0; i < n; i++) { const q = 0.3 + (i / n) * 0.66, [X, Y, w] = P(q), l = L * (0.56 - Math.abs(q - 0.48) * 0.4); blatt(X, Y, w - 0.8, l, shade(f, -0.08)); blatt(X, Y, w + 0.8, l, shade(f, 0.04)); }
  const [X, Y, w] = P(0.94); blatt(X, Y, w, L * 0.44, shade(f, 0.1));
}
export function wedelBild(m: Maler, v: number): Bild {
  return baustein(m, `waldwedel-${v}`, WEDEL_R * 3.8, WEDEL_R * 3.5, WEDEL_R * 1.9, WEDEL_R * 1.75, (c) => {
    const r = wuerfel(v * 41 + 5), n = 7;
    for (const [lage, k] of [[0, 1], [1, 0.7]] as const) for (let i = 0; i < n - lage * 2; i++) { const a = (i / (n - lage * 2)) * 6.283 + r() * 0.34 + lage * 0.4; fieder(c, 0, 0, a, WEDEL_R * (0.98 + r() * 0.24) * k, 0.12 + lage * 0.42 + (1 - Math.sin(a)) * 0.16); }
  });
}

// ---------- Hohle Baumstämme ----------

export interface Stamm { x: number; y: number; w: number; h: number; quer: boolean }
/** Die sechs Stämme liegen genau auf den gesperrten Grundrissen der Karte. */
export function staemme(def: MapDef): Stamm[] {
  return (def.sperrflaechen || []).filter((a) => a.art === "bauwerk").map(({ punkte: p }) => { const x = p[0][0] * CELL, y = p[0][1] * CELL, w = p[2][0] * CELL - x, h = p[2][1] * CELL - y; return { x, y, w, h, quer: w > h * 1.25 }; });
}
const lage = (s: Stamm) => (p: readonly (readonly [number, number])[]): Pkt[] => p.map(([u, v]) => [s.x + u * s.w, s.y + v * s.h]);
const QUER: [number, number][] = [
  [0.105, 0.005], [0.2, 0.03], [0.33, 0.05], [0.47, 0.055], [0.62, 0.05], [0.78, 0.034], [0.905, 0.012], [0.89, 0.07], [0.872, 0.14], [0.87, 0.2], [0.882, 0.28], [0.898, 0.42], [0.914, 0.6], [0.918, 0.655], [0.78, 0.652], [0.64, 0.664], [0.77, 0.7], [0.9, 0.752], [0.935, 0.84], [0.985, 0.985],
  [0.8, 0.985], [0.6, 0.965], [0.42, 0.965], [0.2, 0.985], [0.0, 0.99], [0.038, 0.85], [0.066, 0.7], [0.084, 0.52], [0.094, 0.39], [0.2, 0.36], [0.335, 0.357], [0.2, 0.335], [0.1, 0.31], [0.1, 0.2], [0.09, 0.1],
];
const LANGS: [number, number][] = [
  [0.09, 0.32], [0.11, 0.17], [0.22, 0.07], [0.36, 0.015], [0.55, 0], [0.72, 0.02], [0.86, 0.085], [0.92, 0.2], [0.935, 0.4], [0.95, 0.6], [0.958, 0.8], [0.936, 0.93], [0.87, 0.985], [0.73, 0.985],
  [0.815, 0.85], [0.775, 0.69], [0.63, 0.595], [0.46, 0.565], [0.31, 0.61], [0.205, 0.74], [0.205, 0.86], [0.31, 0.985], [0.17, 0.95], [0.09, 0.86], [0.07, 0.74], [0.095, 0.6], [0.088, 0.45],
];
const BOGEN: [number, number][] = [[0.07, 0.76], [0.13, 0.6], [0.3, 0.48], [0.5, 0.44], [0.72, 0.485], [0.89, 0.61], [0.958, 0.8]];

/** Weiche Kurve durch die Punkte. */
const kurve = (p: [number, number][], n = 5): [number, number][] => p.flatMap((b, i) => {
  const c = p[i + 1]; if (!c) return [b]; const a = p[i - 1] || b, d = p[i + 2] || c;
  return Array.from({ length: n }, (_, k) => { const t = k / n, f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); return [f(0), f(1)] as [number, number]; });
});
const LANGS_WEICH = [...kurve(LANGS.slice(0, 13)), LANGS[13], ...kurve(LANGS.slice(14, 21)), ...LANGS.slice(21)], BOGEN_WEICH = kurve(BOGEN);

/** Was vom Stamm am Boden liegt: Schatten, Rückwand und das dunkle Innere. */
function stammBoden(m: Maler, s: Stamm): void {
  const c = m.c, L = lage(s); if (!sichtbar(m, s.x + s.w / 2, s.y + s.h / 2, s.w)) return;
  bodenSchatten(c, s.x + s.w * 0.54, s.y + s.h * 0.9, s.w * 0.72, s.h * 0.4, 0.62, SCHATTEN); bodenSchatten(c, s.x + s.w * 0.9, s.y + s.h * 0.62, s.w * 0.3, s.h * 0.56, 0.4, SCHATTEN);
  if (s.quer) {
    // Lehm läuft unter dem Stamm durch, an beiden Enden schaut die Rückwand hervor
    zug(c, L([[0.08, 0.06], [0.92, 0.06], [0.94, 0.94], [0.06, 0.94]])); c.fillStyle = "#4A1C10"; c.fill(); zug(c, L([[0.6, 0.62], [0.95, 0.62], [0.97, 0.8], [0.6, 0.76]])); c.fillStyle = "#8E3E26"; c.fill();
    for (const p of [[[0.105, 0.02], [0.05, 0.11], [0.014, 0.42], [0.02, 0.47], [0.095, 0.47], [0.11, 0.2]], [[0.9, 0.02], [0.955, 0.1], [0.99, 0.4], [0.985, 0.46], [0.9, 0.47], [0.868, 0.2]]] as [number, number][][]) { fuell(c, L(p), "#7E5530", 2.2, KONTUR); }
    linie(c, L([[0.052, 0.14], [0.026, 0.42]]), "#B08250", 2.6); linie(c, L([[0.948, 0.13], [0.976, 0.4]]), "#A87A48", 2.6);
    fuell(c, L([[0.1, 0.16], [0.07, 0.46], [0.11, 0.46]]), "#1E0F06", 0); fuell(c, L([[0.876, 0.17], [0.91, 0.46], [0.88, 0.46]]), "#2A1208", 0);
  } else {
    zug(c, L([[0.2, 0.5], [0.8, 0.5], [0.86, 0.86], [0.76, 1.02], [0.28, 1.02], [0.16, 0.86]])); const g = c.createLinearGradient(0, s.y + s.h * 0.5, 0, s.y + s.h); g.addColorStop(0, "#2A100A"); g.addColorStop(0.45, "#54201A"); g.addColorStop(0.8, "#7E3420"); g.addColorStop(1, alpha("#94422A", 0.1)); c.fillStyle = g; c.fill();
    // Lehm läuft vorn heraus, hinten verliert er sich im Dunkeln
    zug(c, L([[0.33, 0.78], [0.5, 0.72], [0.68, 0.78], [0.76, 1.02], [0.26, 1.02]])); const q = c.createLinearGradient(0, s.y + s.h * 0.72, 0, s.y + s.h); q.addColorStop(0, "rgba(137,59,34,0)"); q.addColorStop(0.55, "rgba(137,59,34,0.85)"); q.addColorStop(1, "rgba(137,59,34,0)"); c.fillStyle = q; c.fill();
    const [mx, my] = L([[0.5, 0.66]])[0]; schein(c, mx, my, s.w * 0.3, "#120402", 0.7);
  }
  for (let i = 0; i < 13; i++) { const r = wuerfel(Math.round(s.x) + i * 53), links = i % 2 === 0, u = links ? -0.02 + r() * 0.06 : 0.94 + r() * 0.07, v = s.quer ? 0.5 + r() * 0.5 : 0.3 + r() * 0.62; if (s.quer && v < 0.86 && v > 0.4) continue; const [x, y] = L([[u, v]])[0]; graesBueschel(c, x, y, 14 + r() * 13, GRAS, r, 7); }
}

/** Die Rinde: lange Fasern, Risse, Astloch und dicke Moospolster. Liegt über den Ballons im Stamm. */
export function stammRinde(c: Ctx, s: Stamm): void {
  const L = lage(s), P = L(s.quer ? QUER : LANGS_WEICH), r = wuerfel(Math.round(s.x * 3 + s.y)), { x, y, w, h } = s;
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  if (!s.quer) { // Aststumpf links
    const A = L([[0.13, 0.5], [-0.02, 0.43], [-0.07, 0.35], [-0.05, 0.28], [0.03, 0.27], [0.14, 0.33]]); fuell(c, A, "#8A6236", 2.6, KONTUR); const [ax, ay] = L([[-0.045, 0.335]])[0]; oval(c, ax, ay, w * 0.045, h * 0.055, 0.5); c.fillStyle = "#4A2A14"; c.fill(); c.strokeStyle = "#D9B27A"; c.lineWidth = 2; c.stroke(); linie(c, L([[-0.01, 0.31], [0.12, 0.37]]), "#C79A5E", 3);
  }
  zug(c, P); c.strokeStyle = KONTUR; c.lineWidth = 5; c.stroke();
  const g = s.quer ? c.createLinearGradient(0, y, 0, y + h) : c.createLinearGradient(x, 0, x + w, 0);
  if (s.quer) { g.addColorStop(0, "#8E6A3A"); g.addColorStop(0.14, "#B8915A"); g.addColorStop(0.4, "#A07A46"); g.addColorStop(0.76, "#765430"); g.addColorStop(1, "#452C16"); }
  else { g.addColorStop(0, "#6E4E2A"); g.addColorStop(0.24, "#AC8450"); g.addColorStop(0.52, "#A07844"); g.addColorStop(0.84, "#6E4E2A"); g.addColorStop(1, "#46301A"); }
  c.fillStyle = g; c.fill(); c.save(); zug(c, P); c.clip();
  // Fasern
  for (let i = 0; i < 64; i++) {
    const q = (i + r()) / 64, d = r(), f = d > 0.55 ? "#E0B87E" : "#3A2410", a = 0.16 + d * 0.16; c.strokeStyle = alpha(f, a); c.lineWidth = 1 + r() * 2.2; c.beginPath();
    if (s.quer) { const Y = y + q * h, X = x + r() * w * 0.7, l = w * (0.14 + r() * 0.4); c.moveTo(X, Y); c.bezierCurveTo(X + l * 0.3, Y + (r() - 0.5) * 9, X + l * 0.7, Y + (r() - 0.5) * 9, X + l, Y + (r() - 0.5) * 5); }
    else { const X = x + q * w, Y = y + r() * h * 0.5, l = h * (0.16 + r() * 0.36), k = (q - 0.5) * 16; c.moveTo(X, Y); c.bezierCurveTo(X + k * 0.3, Y + l * 0.3, X + k * 0.8 + (r() - 0.5) * 6, Y + l * 0.7, X + k, Y + l); }
    c.stroke();
  }
  // Moospolster
  const polster: [number, number, number, number][] = s.quer ? [[0.57, 0.3, 0.27, 0.27], [0.62, 0.62, 0.28, 0.26], [0.34, 0.13, 0.14, 0.1], [0.42, 0.84, 0.2, 0.12], [0.1, 0.93, 0.09, 0.07], [0.82, 0.07, 0.1, 0.06]] : [[0.6, 0.18, 0.34, 0.2], [0.82, 0.4, 0.17, 0.24], [0.24, 0.2, 0.15, 0.14], [0.45, 0.36, 0.2, 0.1], [0.92, 0.7, 0.07, 0.16]];
  for (const [u, v, a, b] of polster) moos(c, x + u * w, y + v * h, a * w, b * h, r);
  if (!s.quer) { // Schnittkante um die Öffnung
    const R = [...L(BOGEN_WEICH), ...L(LANGS.slice(11, 24))]; zug(c, R); const k = c.createLinearGradient(0, y + h * 0.44, 0, y + h); k.addColorStop(0, "#B98E58"); k.addColorStop(0.4, "#94693A"); k.addColorStop(1, "#6A4424"); c.fillStyle = k; c.fill();
    for (const q of [0.3, 0.62]) { const I = LANGS.slice(13, 22).reverse(), A = [[0.1, 0.9], [0.075, 0.77], [0.13, 0.6], [0.3, 0.485], [0.5, 0.445], [0.72, 0.49], [0.885, 0.62], [0.95, 0.8], [0.9, 0.95]], J = kurve(A.map(([u, v], i) => [u + (I[i][0] - u) * q, v + (I[i][1] - v) * q] as [number, number])); c.beginPath(); J.forEach(([u, v], i) => { const X = x + u * w, Y = y + v * h; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.strokeStyle = alpha("#4A2A12", 0.4); c.lineWidth = 1.6; c.stroke(); }
    const B2 = L(BOGEN_WEICH); c.beginPath(); B2.forEach(([X, Y], i) => (i ? c.lineTo(X, Y) : c.moveTo(X, Y))); c.strokeStyle = alpha("#2A180A", 0.55); c.lineWidth = 4; c.stroke(); c.strokeStyle = "#E4BE86"; c.lineWidth = 2.4; c.stroke();
    linie(c, L(kurve(LANGS.slice(14, 21))), "rgba(24,8,2,0.75)", 7);
  }
  c.restore();
  // Helle Bruchkanten, dunkle Risse
  const riss = s.quer ? [[[0.6, 0.15], [0.74, 0.135], [0.88, 0.13], [0.872, 0.25], [0.8, 0.2]]] : [[[0.26, 0.05], [0.33, 0.05], [0.29, 0.2], [0.24, 0.3]], [[0.79, 0.07], [0.85, 0.1], [0.84, 0.26]]];
  for (const p of riss as [number, number][][]) { fuell(c, L(p), "#2A140A", 1.8, KONTUR); linie(c, [L(p)[0], L(p)[1]].map(([a, b]) => [a, b + 2] as Pkt), "#D2A76C", 2); }
  if (s.quer) { linie(c, L([[0.108, 0.03], [0.108, 0.3]]), "#DDB77C", 3.4); linie(c, L([[0.1, 0.4], [0.09, 0.54], [0.072, 0.7], [0.044, 0.86]]), "#D0A76C", 3.2); linie(c, L([[0.868, 0.28], [0.886, 0.44], [0.902, 0.63]]), "#DDB77C", 3.6); linie(c, L([[0.106, 0.405], [0.2, 0.378], [0.31, 0.366]]), "#C79A5E", 2.4); linie(c, L([[0.68, 0.685], [0.89, 0.765], [0.925, 0.85], [0.965, 0.97]]), "#B88C52", 2.6); linie(c, L([[0.12, 0.02], [0.3, 0.062], [0.5, 0.072], [0.74, 0.056]]), alpha("#E8C890", 0.6), 2.4); }
  else linie(c, L([[0.13, 0.19], [0.24, 0.1], [0.38, 0.045], [0.56, 0.028], [0.74, 0.05]]), alpha("#E8C890", 0.6), 2.6);
  zug(c, P); c.strokeStyle = alpha(KONTUR, 0.9); c.lineWidth = 2.2; c.stroke();
  // Pilze und Halme auf und am Stamm
  const [px, py] = L([s.quer ? [0.955, 0.86] : [0.8, 0.13]])[0]; if (r() > 0.25) pilzpaar(c, px, py, 7.5, r);
  for (let i = 0; i < 9; i++) { const u = r() * 0.94 + 0.03; if (!s.quer) break; const [a, b] = L([[u, 1.01 + r() * 0.02]])[0]; if (r() > 0.4) graesBueschel(c, a, b, 11 + r() * 10, GRAS, r, 6); }
  c.restore();
}
/** Moospolster aus vielen kurzen Strichen, oben gelbgrün, unten dunkel. */
function moos(c: Ctx, x: number, y: number, rx: number, ry: number, r: () => number): void {
  const P = klecks(x, y, rx, ry, r, 17, 0.34); rund(c, P.map(([a, b]) => [a + 1.5, b + 3] as Pkt), 5); c.fillStyle = "rgba(40,30,4,0.5)"; c.fill();
  const g = c.createLinearGradient(0, y - ry, 0, y + ry); g.addColorStop(0, "#C8BC2C"); g.addColorStop(0.5, MOOS); g.addColorStop(1, "#767312"); rund(c, P, 5); c.fillStyle = g; c.fill(); c.save(); rund(c, P, 5); c.clip();
  const n = Math.min(420, Math.round((rx * ry) / 9)); for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()), X = x + Math.cos(a) * rx * q * 1.15, Y = y + Math.sin(a) * ry * q * 1.15, l = 3 + r() * 5, h = r(), v = (Y - y) / ry; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (r() - 0.5) * 4, Y - l); c.strokeStyle = alpha(h > 0.5 + v * 0.2 ? "#ECE05A" : "#56560A", 0.3 + r() * 0.3); c.lineWidth = 1 + r() * 0.9; c.stroke(); }
  c.restore(); for (const [a, b] of P) { if (b > y) continue; c.beginPath(); c.moveTo(a, b + 2); c.lineTo(a + (r() - 0.5) * 5, b - 4 - r() * 3); c.strokeStyle = "#D8CC3C"; c.lineWidth = 1.6; c.stroke(); }
}
/** Zwei, drei kleine Pilze mit Punkten. */
function pilzpaar(c: Ctx, x: number, y: number, g: number, r: () => number): void {
  const f = HUETE[Math.floor(r() * 3)]; pilz(c, x + g * 1.3, y - g * 0.5, g * 0.8, f, "#FFF2C0", r); pilz(c, x, y, g, f, "#FFF2C0", r); if (r() > 0.5) pilz(c, x - g * 0.7, y + g * 1.1, g * 0.7, HUETE[1], "#FFF2C0", r);
}

// ---------- Räumbare Dinge ----------

export function moosfels(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  stein(c, x - r * 0.1, y, r * 0.92, "#8C8468", rnd, MOOS); stein(c, x + r * 0.74, y + r * 0.5, r * 0.36, "#7E765C", rnd, MOOS); moos(c, x - r * 0.2, y - r * 0.44, r * 0.6, r * 0.26, rnd);
  graesBueschel(c, x - r * 0.86, y + r * 0.82, r * 0.54, GRAS, rnd, 8); graesBueschel(c, x + r * 0.22, y + r * 0.96, r * 0.48, GRAS, rnd, 7);
}
export function riesenpilz(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const lila = rnd() > 0.5; bodenSchatten(c, x + r * 0.2, y + r * 0.66, r * 1.4, r * 0.6, 0.5, SCHATTEN);
  pilz(c, x + r * 0.5, y + r * 0.3, r * 0.56, lila ? "#D8432E" : "#A86ACB", "#FFF2C0", rnd); pilz(c, x - r * 0.1, y + r * 0.7, r * 0.84, lila ? "#A86ACB" : "#D8432E", "#FFF2C0", rnd); pilz(c, x - r * 0.72, y + r * 0.9, r * 0.36, "#D8432E", "#FFF2C0", rnd);
  graesBueschel(c, x - r * 0.3, y + r * 1.04, r * 0.44, GRAS, rnd, 7); graesBueschel(c, x + r * 0.66, y + r * 0.78, r * 0.42, GRAS, rnd, 7);
}
export function waldfarn(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + r * 0.16, y + r * 0.3, r * 1.3, r * 0.9, 0.5, SCHATTEN);
  for (const [k, n] of [[1.2, 7], [0.76, 5]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k * 2 + Math.sin(x + i) * 0.2; fieder(c, x, y, a, r * k, (k < 1 ? 0.62 : 0.3) + (1 - Math.sin(a)) * 0.14); }
}

// ---------- Bewegung ----------

/** Ringe im Becken, Glanz in den Pfützen. */
export function stammBodenLeben(L: LebenBild): void {
  const p = L.def.wasser[0]; if (!p) return; const xs = p.map((q) => q[0] * CELL), ys = p.map((q) => q[1] * CELL), x0 = Math.min(...xs) + 22, x1 = Math.max(...xs) - 22, y0 = Math.min(...ys) + 18, y1 = Math.max(...ys) - 18;
  for (let i = 0; i < 6; i++) { const T = L.t / 1.9 + i * 0.39, n = Math.floor(T), q = T - n, r = wuerfel(n * 97 + i * 13), x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); oval(L.c, x, y, 3 + q * 17, 1.8 + q * 9.5); L.c.strokeStyle = alpha("#E2FFF4", 0.75 * (1 - q)); L.c.lineWidth = 1.7; L.c.stroke(); }
  for (const [i, [x, y]] of ([[532, 252], [704, 695], [1253, 434]] as const).entries()) { const [X, Y] = B(x, y); fleck(L.c, "#EAF8FF", X, Y, 17, 7, 0.22 + 0.2 * Math.sin(L.t * 1.3 + i * 2)); }
}
/** Feiner Regen: kurze helle Striche, wo sie landen, spritzt ein kleiner Ring. */
export function nieselregen(L: LebenBild): void {
  const c = L.c, W = L.A.x1 - L.A.x0, H = L.A.y1 - L.A.y0; c.lineCap = "round";
  for (let i = 0; i < 30; i++) {
    const T = L.t / (0.9 + (i % 5) * 0.12) + i * 0.377, n = Math.floor(T), q = mod(T, 1), r = wuerfel(n * 131 + i * 17), x = L.A.x0 + r() * W, y = L.A.y0 + r() * H;
    if (q < 0.78) { const s = (0.78 - q) / 0.78, X = x + s * 110, Y = y - s * 190, a = 0.5 * Math.min(1, q * 6); c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 9, Y - 15.5); c.strokeStyle = alpha("#E6F4FF", a); c.lineWidth = 1.8; c.stroke(); }
    else { const s = (q - 0.78) / 0.22; oval(c, x, y, 2 + s * 8, 1.2 + s * 4); c.strokeStyle = alpha("#E6F4FF", 0.5 * (1 - s)); c.lineWidth = 1.3; c.stroke(); }
  }
}
export { weich };

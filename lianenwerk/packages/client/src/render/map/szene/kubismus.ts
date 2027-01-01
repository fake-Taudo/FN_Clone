// Karte „Kubismus“: ein Platz aus gemaltem Ziegelpflaster in Gelb, Orange und Grün. Schnurgerade Steinlinien schneiden ihn
// in Dreiecke, eines davon und das große Becken unten rechts sind voll Wasser, mit grauen Randsteinen eingefasst.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, linie, niete, senk } from "./bau";
import { freieStellen, maleTore, stelleZufall } from "./bewuchs";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, fbm, klecks, mix, ortSeed, oval, rund, schlagschatten, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";

/** Bildpunkte der Vorlage → Welt. */
const Q = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.06) * 50, (y / 65) * 50];
/** Eckpunkte der Linie (Eingang links, Ausgang rechts). */
const ECKEN: Pkt[] = [[-900, -462], Q(226, 195), Q(1262, 838), Q(1310, 578), Q(600, 805), Q(465, 545), Q(1644, 318), Q(1622, 622), Q(1135, 88), Q(785, 690), Q(1258, 1078), Q(1936, 676), Q(1428, 760), [1660, 715], [2600, 861]];
const GELB = "#FBE02A", ORANGE = "#FA5F14", GRUEN = "#8CC432", MANDARIN = "#FF8E14";
/** Farbflächen: Farbe und Umriss. Später gemalte liegen oben; die Linien verdecken die Nähte. */
const FLAECHEN: [string, Pkt[]][] = [
  [GRUEN, [[-900, -900], [2600, -900], [2600, 1900], [-900, 1900]]],
  [GELB, [[-900, -900], Q(1140, -1100), Q(1135, 88), Q(920, 458), Q(726, 496), Q(226, 195), [-900, -462]]],
  [ORANGE, [[-900, -462], Q(226, 195), Q(720, 497), Q(465, 545), Q(600, 805), Q(836, 730), Q(1258, 1078), Q(1290, 1400), [-900, 1900]]],
  [ORANGE, [Q(726, 496), Q(920, 458), Q(852, 576)]],
  [MANDARIN, [Q(852, 576), Q(1018, 674), Q(836, 730), Q(785, 690)]],
  [GELB, [Q(1018, 674), Q(1310, 578), Q(1262, 838)]],
  [ORANGE, [Q(1408, 364), Q(1644, 318), Q(1622, 622)]],
  [MANDARIN, [Q(1428, 760), Q(1936, 676), Q(1700, 818)]],
];
/** Außenkanten der Becken: sie liegen unter der Linie, damit die Randsteine ohne Spalt anschließen. */
const DREIECK: Pkt[] = [Q(1135, 88), Q(1410, 364), Q(920, 458)], BECKENRAND: Pkt[] = [Q(1262, 1250), Q(1260, 1078), Q(1691, 821), [1600, 702], [2600, 861]];

/** Würfel aus bemaltem Stein: drei Flächen, drei Farben. */
export function farbwuerfel(c: Ctx, x: number, y: number, r: number, f: [string, string, string]): void {
  const h = r * 0.9; bodenSchatten(c, x + r * 0.3, y + r * 0.7, r * 1.5, r * 0.6, 0.45, "#24300A");
  const O: Pkt[] = [[x, y - h * 1.1], [x + r * 0.95, y - h * 0.58], [x, y - h * 0.06], [x - r * 0.95, y - h * 0.58]];
  fuell(c, O, senk(c, y - h * 1.1, y, f[0], 0.24, 0.02), 2.4); fuell(c, [O[3], O[2], [x, y + h * 0.95], [x - r * 0.95, y + h * 0.42]], senk(c, y - h, y + h, f[1], 0.1, 0.16), 2.4); fuell(c, [O[1], O[2], [x, y + h * 0.95], [x + r * 0.95, y + h * 0.42]], senk(c, y - h, y + h, f[2], -0.06, 0.34), 2.4);
  linie(c, [[O[3][0] + 2, O[3][1] + 2], [O[2][0], O[2][1] + 2], [O[1][0] - 2, O[1][1] + 2]], "rgba(255,255,255,0.45)", 2); linie(c, [[x, y - h * 0.04], [x, y + h * 0.9]], "rgba(255,255,255,0.3)", 2);
  // Dreieck auf der linken, Kreis auf der rechten Seite
  fuell(c, [[x - r * 0.72, y - h * 0.16], [x - r * 0.2, y + h * 0.14], [x - r * 0.62, y + h * 0.36]], alpha("#FFFFFF", 0.5), 0); oval(c, x + r * 0.48, y + h * 0.16, r * 0.17, r * 0.22, -0.3); c.fillStyle = alpha("#FFFFFF", 0.4); c.fill();
}
/** Pyramide oder Würfelturm am Kartenrand. */
const BUNT: [string, string, string][] = [["#FFE84A", "#FA7A1E", "#D8401A"], ["#8FD0FF", "#3F8FE8", "#1E5AB8"], ["#C8F07A", "#7CB82E", "#4E8420"], ["#FF9AC8", "#E0508A", "#9E2E64"]];
export const KUBUSTOR = (m: Maler, x: number, y: number, z: number, i: number): void => { if (i % 3 === 2) pyramide(m.c, x, y, 50 + z * 16, BUNT[i % 4]); else farbwuerfel(m.c, x, y, 44 + z * 16, BUNT[(i + 1) % 4]); };
function pyramide(c: Ctx, x: number, y: number, r: number, f: [string, string, string]): void {
  bodenSchatten(c, x + r * 0.3, y + r * 0.6, r * 1.5, r * 0.6, 0.45, "#24300A"); fuell(c, [[x, y - r * 1.2], [x - r, y + r * 0.3], [x - r * 0.1, y + r * 0.74]], senk(c, y - r, y + r * 0.7, f[0], 0.2, 0.14), 2.4); fuell(c, [[x, y - r * 1.2], [x - r * 0.1, y + r * 0.74], [x + r * 0.96, y + r * 0.24]], senk(c, y - r, y + r * 0.7, f[2], 0.06, 0.24), 2.4); linie(c, [[x - 1, y - r * 1.1], [x - r * 0.1 - 1, y + r * 0.7]], "rgba(255,255,255,0.45)", 2);
  for (const q of [0.34, 0.64]) linie(c, [[x - r * q, y - r * 1.2 + r * 1.5 * q], [x - r * 0.1 * q, y - r * 1.2 + r * 1.94 * q], [x + r * 0.96 * q, y - r * 1.2 + r * 1.44 * q]], alpha(K, 0.3), 1.8);
}

export function maleKubismus(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 321;
  for (const [i, [f, p]] of FLAECHEN.entries()) ziegel(m, p, f, S + i);
  // weicher Übergang zwischen Gelb und Grün über dem Dreieck
  gully(c, ...Q(1398, 140)); gully(c, ...Q(880, 1086));
  farbkleckse(m, def, rt, S);
  becken(m, [DREIECK], S, [Q(1146, 176), Q(1318, 347), Q(1020, 404)]);
  becken(m, [[...BECKENRAND, [2600, 1900], Q(1262, 1900)]], S + 1);
  linien(m, rt, S);
  for (const [x, y, r, i] of [[-120, 420, 60, 0], [-230, 560, 74, 1], [-90, 700, 52, 3], [1700, 140, 62, 1], [1790, 260, 76, 0], [1690, 420, 54, 2], [-180, 90, 58, 2], [1760, -60, 60, 3]] as const) if (sichtbar(m, x, y, 120)) { if (i % 2) pyramide(c, x, y, r, BUNT[i]); else farbwuerfel(c, x, y, r, BUNT[i]); }
  maleTore(m, rt, KUBUSTOR);
}

/** Große Ziegel im Läuferverband, jede Fläche in ihrer Farbe, mit Pinselspuren. */
function ziegel(m: Maler, p: Pkt[], f: string, S: number): void {
  const c = m.c, xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.max(m.A.x0, Math.min(...xs)), x1 = Math.min(m.A.x1, Math.max(...xs)), y0 = Math.max(m.A.y0, Math.min(...ys)), y1 = Math.min(m.A.y1, Math.max(...ys)); if (x1 <= x0 || y1 <= y0) return;
  const H = 46, B = 104; c.save(); zug(c, p); c.clip(); c.fillStyle = shade(f, -0.17); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let j = Math.floor(y0 / H) - 1; j * H < y1; j++) for (let i = Math.floor(x0 / B) - 1; i * B < x1 + B; i++) {
    const r = wuerfel((i + 60) * 7919 + (j + 60) * 104729), v = (j & 1 ? B / 2 : 0) + (wuerfel(j + 900)() - 0.5) * 24, halb = r() < 0.16; let X = i * B + v; const Y = j * H;
    for (const b of halb ? [B * 0.5, B * 0.5] : [B]) {
      const licht = (fbm((X + 40) / 420, Y / 300, 77, 3) - 0.44) * 0.5 + (1 - Math.min(1, Math.hypot((X - 800) / 1000, (Y - 400) / 620))) * 0.12 + (r() - 0.5) * 0.07, t = shade(f, licht);
      const P: Pkt[] = [[X + 1.6 + r() * 1.6, Y + 1.4 + r() * 1.6], [X + b - 1.6 - r() * 1.6, Y + 1.4 + r() * 1.6], [X + b - 1.6 - r() * 1.6, Y + H - 1.6 - r() * 1.6], [X + 1.6 + r() * 1.6, Y + H - 1.6 - r() * 1.6]]; X += b;
      rund(c, P, 5); c.fillStyle = t; c.fill(); if (!m.fein) continue;
      linie(c, [[P[0][0] + 4, P[0][1] + 1.6], [P[1][0] - 4, P[1][1] + 1.6]], alpha("#FFFFFF", 0.17), 2.2); linie(c, [[P[3][0] + 4, P[3][1] - 1.4], [P[2][0] - 4, P[2][1] - 1.4]], alpha(shade(f, -0.5), 0.2), 2.4);
      for (let q = 0; q < 3; q++) { const u = P[0][0] + r() * b * 0.8, w = P[0][1] + 6 + r() * (H - 14), l = 10 + r() * 26; linie(c, [[u, w], [Math.min(P[1][0] - 3, u + l), w + (r() - 0.5) * 3]], alpha(r() > 0.5 ? "#FFFFFF" : shade(f, -0.4), 0.08 + r() * 0.07), 2 + r() * 3); }
      if (r() > 0.9) { let u = P[0][0] + r() * b * 0.7, w = P[0][1]; c.beginPath(); c.moveTo(u, w); for (let q = 0; q < 4; q++) { u += (r() - 0.35) * 11; w += H / 5; c.lineTo(u, w); } c.strokeStyle = alpha(shade(f, -0.55), 0.35); c.lineWidth = 1.3; c.stroke(); }
    }
  }
  // gewischte Schatten am Rand der Fläche
  zug(c, p); c.lineWidth = 62; c.strokeStyle = alpha(shade(f, -0.6), 0.1); c.stroke(); zug(c, p); c.lineWidth = 96; c.strokeStyle = alpha(shade(f, -0.6), 0.06); c.stroke(); c.restore();
}

/** Graue Steinlinie mit scharfen Ecken, dunkler Kante und Körnung. */
function linien(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, r = wuerfel(S + 4), B = rt.wegHalb * 2 * CELL, h1 = B / 2 - 2.5; c.save(); c.lineJoin = "miter"; c.miterLimit = 7; c.lineCap = "butt";
  const zieh = (b: number, f: string, dy = 0): void => { c.beginPath(); ECKEN.forEach(([x, y], i) => (i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))); c.lineWidth = b; c.strokeStyle = f; c.stroke(); };
  for (const [b, a] of [[44, 0.07], [35, 0.1], [27, 0.18]] as const) zieh(b, alpha("#26330E", a), 3);
  zieh(B + 1, "#3A4036"); zieh(B - 3, "#565C4E"); zieh(B - 7, "#656B5C"); zieh(B - 13, alpha("#767C6C", 0.55));
  const punkte: [Pkt, Pkt][] = ECKEN.slice(1).map((p, i) => [ECKEN[i], p]);
  if (m.fein) for (const [[ax, ay], [bx, by]] of punkte) { const l = Math.hypot(bx - ax, by - ay), tx = (bx - ax) / l, ty = (by - ay) / l;
    for (let s = 0; s < l; s += 2.4) { const o = (r() - 0.5) * (B - 5), x = ax + tx * s - ty * o, y = ay + ty * s + tx * o, g = 0.7 + r() * 1.3, h = r(); if (!sichtbar(m, x, y, 4)) continue; c.fillStyle = alpha(h > 0.5 ? "#A6AC98" : "#2A2E24", 0.3); oval(c, x, y, g, g * 0.8); c.fill(); }
    // Fugen zwischen den langen Platten
    for (let s = 90 + r() * 60; s < l - 50; s += 120 + r() * 70) { const x = ax + tx * s, y = ay + ty * s, q = (r() - 0.5) * 5; if (!sichtbar(m, x, y, 40)) continue; linie(c, [[x + ty * h1 + tx * q, y - tx * h1 + ty * q], [x - ty * h1 - tx * q, y + tx * h1 - ty * q]], alpha("#2A2E24", 0.5), 1.8); linie(c, [[x + ty * h1 + tx * (q + 1.8), y - tx * h1 + ty * (q + 1.8)], [x - ty * h1 - tx * (q - 1.8), y + tx * h1 - ty * (q - 1.8)]], alpha("#A6AC98", 0.3), 1.2); }
    // helle Oberkante
    for (let s = B, o = 3 - B / 2; s < l - B; s += 12) { const x = ax + tx * s - ty * o, y = ay + ty * s + tx * o; if (punkte.some(([u, v]) => !(u[0] === ax && u[1] === ay) && strecke(x, y, u, v) < B / 2 + 2)) continue; linie(c, [[x, y], [x + tx * 12, y + ty * 12]], alpha("#B4BAA4", 0.34), 1.6); } }
  c.restore();
}

/** Abstand eines Punktes zu einer Strecke. */
function strecke(x: number, y: number, [ax, ay]: Pkt, [bx, by]: Pkt): number { const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy))); return Math.hypot(x - ax - vx * t, y - ay - vy * t); }

/** Becken mit Randsteinen: `innen` ist die Wasserkante, sonst wird sie aus dem Umriss nach innen gerückt. */
function becken(m: Maler, ps: Pkt[][], S: number, innen?: Pkt[]): void {
  const c = m.c;
  for (const p of ps) {
    const offen = !innen, I: Pkt[] = innen ?? [Q(1300, 1900), Q(1300, 1124), Q(1703, 884), [1600, 779], [2600, 934], [2600, 1900]];
    schlagschatten(m, (k) => zug(k, p), 3, 7, 8, 0.4, "#26330E");
    zug(c, p); c.fillStyle = "#7C8086"; c.fill();
    // Randsteine: Vierecke zwischen Außen- und Innenkante
    const A = offen ? [Q(1262, 1900), ...BECKENRAND.slice(1)] : p, J = offen ? I.slice(0, 5) : I, n = A.length, bis = offen ? n - 1 : n;
    for (let i = 0; i < bis; i++) { const a = A[i], b = A[(i + 1) % n], a2 = J[i], b2 = J[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.max(2, Math.round(l / 46)), L = (u: Pkt, v: Pkt, t: number): Pkt => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
      for (let k = 0; k < N; k++) { const t0 = k / N, t1 = (k + 1) / N, P = [L(a, b, t0), L(a, b, t1), L(a2, b2, t1), L(a2, b2, t0)], mx = (P[0][0] + P[2][0]) / 2, my = (P[0][1] + P[2][1]) / 2; if (!sichtbar(m, mx, my, 60)) continue; const r = wuerfel(S + i * 131 + k * 17), f = shade("#9A9EA6", (r() - 0.5) * 0.16 + (i % 2 ? -0.05 : 0.05)), E = P.map(([x, y]) => [mx + (x - mx) * 0.965, my + (y - my) * 0.965] as Pkt); rund(c, E, 2); c.fillStyle = f; c.fill(); c.strokeStyle = "#4A4E56"; c.lineWidth = 1.8; c.stroke(); linie(c, [[E[0][0] * 0.96 + E[3][0] * 0.04, E[0][1] * 0.96 + E[3][1] * 0.04 + 1], [E[1][0] * 0.96 + E[2][0] * 0.04, E[1][1] * 0.96 + E[2][1] * 0.04 + 1]], alpha("#FFFFFF", 0.4), 2); if (m.fein) for (let q = 0; q < 5; q++) { oval(c, mx + (r() - 0.5) * 26, my + (r() - 0.5) * 18, 1.4, 1.1); c.fillStyle = alpha("#3A3E46", 0.4); c.fill(); } } }
    // Wasser
    c.save(); zug(c, I); const g = offen ? c.createLinearGradient(1000, 680, 1420, 980) : c.createLinearGradient(760, 130, 980, 330); g.addColorStop(0, "#37A6FF"); g.addColorStop(0.45, "#1F83F0"); g.addColorStop(1, "#1055CC"); c.fillStyle = g; c.fill(); c.clip();
    for (let i = 0; i < 40; i++) { const r = wuerfel(18007 + i * 37); const x = offen ? 900 + r() * 1500 : 740 + r() * 260, y = offen ? 640 + r() * 700 : 130 + r() * 200, w = 14 + r() * 44; if (!sichtbar(m, x, y, 60)) continue; oval(c, x, y, w, w * 0.3, -0.1); c.fillStyle = alpha(r() > 0.5 ? "#6CC4FF" : "#0A48B4", 0.12); c.fill(); c.beginPath(); c.moveTo(x - w * 0.5, y); c.quadraticCurveTo(x, y - 4, x + w * 0.5, y); c.strokeStyle = alpha("#BFE6FF", 0.3); c.lineWidth = 1.6; c.stroke(); }
    zug(c, I); c.lineWidth = 26; c.strokeStyle = alpha("#0A3A8A", 0.3); c.stroke(); zug(c, I.map(([x, y]) => [x, y + 7] as Pkt)); c.lineWidth = 4; c.strokeStyle = alpha("#CFF0FF", 0.55); c.stroke(); c.restore();
    zug(c, I); c.strokeStyle = "#3A3E46"; c.lineWidth = 2.6; c.stroke();
  }
}

function gully(c: Ctx, x: number, y: number): void {
  kasten(c, x - 53, y - 31, 106, 68, "rgba(30,36,18,0.34)", 0); kasten(c, x - 52, y - 34, 104, 66, senk(c, y - 34, y + 32, "#6E7278", 0.14, 0.2), 2.6, "#26282C"); kasten(c, x - 45, y - 28, 90, 54, "#3A3D42", 2, "#1C1E22");
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const X = x - 40 + i * 9.2, Y = y - 24 + j * 25; kasten(c, X, Y, 5.4, 21, "#101216", 0); linie(c, [[X + 7, Y], [X + 7, Y + 21]], "#8A8E96", 1.8); } for (const [a, b] of [[-48, -30], [48, -30], [-48, 28], [48, 28]] as const) niete(c, x + a, y + b, 2.6, "#A0A4AC");
}

/** Farbspritzer, Kreidezeichnungen und liegen gebliebene Pinsel. */
function farbkleckse(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, F = ["#FFF04A", "#FF6A1A", "#3FA0FF", "#F0508A", "#FFFFFF", "#7A3FD0"];
  for (const p of freieStellen(def, rt, S + 2, 24, 150, 54)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 80)) continue;
    if (w < 0.55) { const f = F[Math.floor(r() * 6)], g = 9 + r() * 12; rund(c, klecks(p[0] + 1, p[1] + 2, g, g * 0.8, r, 11, 0.5), 5); c.fillStyle = alpha(shade(f, -0.5), 0.4); c.fill(); rund(c, klecks(p[0], p[1], g, g * 0.8, wuerfel(ortSeed(p[0], p[1], 1)), 11, 0.5), 5); c.fillStyle = f; c.fill(); for (let i = 0; i < 5; i++) { const a = r() * 6.28, q = g * (1.3 + r()), s = 1.6 + r() * 3; oval(c, p[0] + Math.cos(a) * q, p[1] + Math.sin(a) * q, s, s * 0.9); c.fill(); } oval(c, p[0] - g * 0.3, p[1] - g * 0.3, g * 0.26, g * 0.14, -0.4); c.fillStyle = "rgba(255,255,255,0.6)"; c.fill(); }
    else if (w < 0.8) { c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 3; c.lineJoin = "round"; const g = 15 + r() * 8, a = r() * 6; if (r() < 0.5) { zug(c, [0, 1, 2].map((i) => [p[0] + Math.cos(a + i * 2.094) * g, p[1] + Math.sin(a + i * 2.094) * g] as Pkt)); c.stroke(); } else { c.beginPath(); for (let q = 0; q < 26; q++) { const t = q / 25; c.lineTo(p[0] + Math.cos(a + t * 12) * g * t, p[1] + Math.sin(a + t * 12) * g * t); } c.stroke(); } }
    else pinsel(c, p[0], p[1], 24, r() * 6.28, F[Math.floor(r() * 4)]);
  }
}
function pinsel(c: Ctx, x: number, y: number, g: number, a: number, f: string): void {
  c.save(); c.translate(x, y); oval(c, 2, 7, g * 1.1, 5, a); c.fillStyle = "rgba(30,36,18,0.3)"; c.fill(); c.rotate(a); fuell(c, [[-g, -2.4], [g * 0.3, -3.6], [g * 0.3, 3.6], [-g, 2.4]], "#D8964A", 1.6); kasten(c, g * 0.3, -4.6, g * 0.22, 9.2, "#C8CCD4", 1.6); weich(c, [[g * 0.52, -5], [g * 0.8, -6], [g * 1.14, 0], [g * 0.8, 6], [g * 0.52, 5]]); c.fillStyle = f; c.fill(); c.strokeStyle = K; c.lineWidth = 1.6; c.stroke(); c.restore();
}
/** Offener Farbeimer mit Pinsel und Kleckser. */
export function farbeimer(c: Ctx, x: number, y: number, r: number, f: string, rnd: () => number): void {
  rund(c, klecks(x + r * 0.2, y + r * 0.66, r * 1.25, r * 0.55, rnd, 12, 0.36), 5); c.fillStyle = f; c.fill(); c.strokeStyle = alpha(shade(f, -0.5), 0.7); c.lineWidth = 1.6; c.stroke(); oval(c, x - r * 0.5, y + r * 0.62, r * 0.22, r * 0.08); c.fillStyle = "rgba(255,255,255,0.6)"; c.fill();
  const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, "#9AA2AE"); g.addColorStop(0.3, "#F2F5F8"); g.addColorStop(0.7, "#AEB6C2"); g.addColorStop(1, "#6A7280"); fuell(c, [[x - r * 0.78, y - r * 0.56], [x + r * 0.78, y - r * 0.56], [x + r * 0.64, y + r * 0.72], [x - r * 0.64, y + r * 0.72]], g, 2.4); fuell(c, [[x - r * 0.74, y - r * 0.2], [x + r * 0.74, y - r * 0.2], [x + r * 0.67, y + r * 0.4], [x - r * 0.67, y + r * 0.4]], f, 1.6); fuell(c, [[x - r * 0.3, y + r * 0.3], [x, y - r * 0.12], [x + r * 0.3, y + r * 0.3]], "rgba(255,255,255,0.75)", 0);
  oval(c, x, y - r * 0.56, r * 0.8, r * 0.32); c.fillStyle = "#D8DEE6"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); oval(c, x, y - r * 0.54, r * 0.64, r * 0.23); c.fillStyle = shade(f, -0.06); c.fill(); c.lineWidth = 1.4; c.stroke(); oval(c, x - r * 0.2, y - r * 0.6, r * 0.24, r * 0.07); c.fillStyle = "rgba(255,255,255,0.65)"; c.fill();
  fuell(c, [[x + r * 0.28, y - r * 0.5], [x + r * 0.84, y - r * 1.32], [x + r * 0.98, y - r * 1.22], [x + r * 0.46, y - r * 0.44]], "#D8964A", 1.8); fuell(c, [[x - r * 0.3, y - r * 0.3], [x - r * 0.14, y - r * 0.26], [x - r * 0.18, y + r * 0.06], [x - r * 0.28, y + r * 0.02]], f, 0);
}

/** Funkelnde Sterne auf dem Wasser. */
export function kubusglitzern(L: LebenBild): void {
  const c = L.c;
  for (const [i, [x, y]] of ([[820, 235], [870, 260], [850, 205], [905, 270], [800, 270], [1180, 850], [1330, 790], [1440, 870], [1270, 760], [1530, 830], [1100, 880]] as Pkt[]).entries()) { const q = mod(L.t * 0.4 + i * 0.29, 1), a = Math.sin(q * 3.14), g = 9 * a; if (a < 0.1) continue; c.beginPath(); c.moveTo(x - g, y); c.quadraticCurveTo(x, y, x, y - g); c.quadraticCurveTo(x, y, x + g, y); c.quadraticCurveTo(x, y, x, y + g); c.quadraticCurveTo(x, y, x - g, y); c.fillStyle = alpha("#F2FBFF", a); c.fill(); }
  for (let i = 0; i < 3; i++) { const q = mod(L.t * 0.07 + i / 3, 1); fleck(c, "#9ADCFF", 1120 + i * 170, 900 - q * 60 + i * -22, 90, 18, Math.sin(q * 3.14) * 0.3); }
}
export { mix };

// Karte „Lotusinsel“: eine Insel im tiefblauen Meer, ringsum ein breiter, leuchtend türkiser Saum, in dem die Ballons
// schwimmen. Sandstrand, saftige Wiesen, in der Mitte eine graue Tempelruine, dazu Lotusbüsche mit rosa Blüten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, senk, zylinder } from "./bau";
import { stelleZufall } from "./bewuchs";
import { gaensebluemchen, graesBueschel, stein } from "./laub";
import { muschel } from "./lagune";
import { mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, klecks, mix, oval, rampe, rund, schlagschatten, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { weichAlle } from "./wasser";
import { alle, amWeg, wegBis } from "./wege";

const L = (x: number, y: number): Pkt => [(16 + ((x + 200 - 1102) / 65) * 1.06) * 50, (y / 65) * 50];
const SCHATTEN = "#2A4A0E", GRAS: [string, string, string] = ["#4E8A16", "#86B92A", "#C4E24A"];
/** Wiesen auf der Insel (Bildpunkte der Vorlage). */
const WIESEN: Pkt[][] = [
  [[560, 236], [640, 196], [720, 172], [830, 156], [910, 156], [980, 196], [1040, 262], [1090, 320], [1140, 372], [1200, 398], [1250, 364], [1310, 342], [1372, 342], [1406, 388], [1394, 442], [1340, 466], [1290, 482], [1276, 524], [1322, 572], [1330, 640], [1280, 710], [1200, 772], [1120, 800], [1054, 786], [1016, 710], [974, 648], [900, 614], [820, 610], [740, 642], [680, 690], [630, 764], [612, 850], [560, 902], [480, 918], [400, 886], [340, 800], [290, 706], [292, 640], [344, 626], [420, 672], [480, 690], [560, 622], [660, 592], [676, 542], [622, 530], [570, 566], [520, 540], [498, 470], [500, 400], [534, 330], [518, 262]].map(([x, y]) => L(x, y)),
  [[340, 372], [420, 374], [470, 420], [474, 482], [430, 540], [340, 568], [290, 614], [246, 594], [238, 528], [266, 436]].map(([x, y]) => L(x, y)),
  [[1484, 662], [1562, 622], [1624, 614], [1634, 680], [1604, 768], [1540, 836], [1470, 838], [1422, 780], [1428, 710]].map(([x, y]) => L(x, y)),
  [[92, 560], [128, 548], [150, 590], [158, 640], [130, 650], [104, 620]].map(([x, y]) => L(x, y)),
  [[400, 1086], [460, 1072], [510, 1092], [500, 1136], [440, 1142], [400, 1120]].map(([x, y]) => L(x, y)),
];
const inseln = (def: MapDef): Pkt[][] => def.wasser.slice(1).map((p) => p.map(([x, y]) => [x * CELL, y * CELL] as Pkt));

/** Treibende Seerosen und Felsen an den Rändern der Schwimmbahn. */
export const LOTUSTOR = (m: Maler, x: number, y: number, z: number, i: number): void => { if (i % 3 === 0) { stein(m.c, x, y, 30 + z * 14, "#8E9A98", wuerfel(i + 3), "#6FA83A"); return; } for (let k = 0; k < 3; k++) seerose(m.c, x + k * 30 - 30, y + (k % 2) * 22 - 8, 24 + z * 8, i + k, k === 1); };

export function maleLotus(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 361, I = inseln(def);
  // offenes Meer: oben heller, unten tief
  const f = rampe(["#083A70", "#0B5088", "#0F6A9E", "#1480A8", "#1C94B4"]);
  farbfeld(m, m.fein ? 10 : 18, (x, y, aus) => f(0.62 - (y - 250) / 1500 + (fbm(x / 420 + 3, y / 260, S, 3) - 0.45) * 0.7 + (fbm(x / 90, y / 50, S + 5, 2) - 0.45) * 0.14, aus));
  if (m.fein) { const r = wuerfel(S); for (let i = 0; i < 300; i++) { const r = wuerfel(70020 + i * 37); const x = -700 + r() * 3000, y = -500 + r() * 1900, w = 10 + r() * 30; if (!sichtbar(m, x, y, 40)) continue; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 5, x + w, y); c.strokeStyle = alpha("#5CC8DC", 0.1 + r() * 0.14); c.lineWidth = 1.8; c.stroke(); } }
  leuchtsaum(m, rt, I, S);
  schlagschatten(m, (k) => weichAlle(k as Ctx, I), 2, 9, 7, 0.34, "#0A4A6A");
  sandinsel(m, I, S);
  c.save(); weichAlle(c, I); c.clip(); wiesen(m, S); weichAlle(c, I); c.lineWidth = 24; c.strokeStyle = "#D9A650"; c.stroke(); weichAlle(c, I); c.lineWidth = 19; c.strokeStyle = "#F4D27C"; c.stroke(); weichAlle(c, I); c.lineWidth = 5; c.strokeStyle = "#FFEFB8"; c.stroke(); c.restore();
  streu(m, I, S);
  ruine(m, ...L(905, 404));
  schwert(c, ...L(1385, 312)); glocke(c, ...L(950, 992)); pokal(c, ...L(466, 590));
  for (let i = 0; i < 9; i++) { const r = wuerfel(i * 5 + 2), x = -560 + i * 270 + r() * 90, y = i % 2 ? -130 - r() * 130 : 1010 + r() * 130; if (sichtbar(m, x, y, 90)) for (let k = 0; k < 4; k++) seerose(c, x + k * 34 - 50, y + (k % 2) * 26, 22 + r() * 9, i + k, k === 2); }
}

/** Türkises Leuchten um die Ufer und entlang der Schwimmbahn. */
function leuchtsaum(m: Maler, rt: MapRuntime, I: Pkt[][], S: number): void {
  const c = m.c; c.save(); c.lineJoin = c.lineCap = "round";
  for (let i = 0; i < 16; i++) { const w = 268 - i * 9; weichAlle(c, I); c.lineWidth = w; c.strokeStyle = alpha("#12B4C4", 0.022 + i * 0.0036); c.stroke(); alle(c, rt, w * 0.62, alpha("#12B4C4", 0.02 + i * 0.003)); }
  for (let i = 0; i < 8; i++) alle(c, rt, 98 - i * 4, alpha("#1FD8DC", 0.08 + i * 0.012));
  for (let i = 0; i < 12; i++) { weichAlle(c, I); c.lineWidth = 142 - i * 5; c.strokeStyle = alpha("#2BE6E0", 0.05 + i * 0.01); c.stroke(); }
  alle(c, rt, 54, alpha("#5CF2EA", 0.5)); alle(c, rt, 34, alpha("#A8FFF6", 0.44));
  for (const [w, f, a] of [[66, "#7CFFF2", 0.2], [56, "#8CFFF4", 0.24], [46, "#B4FFF8", 0.34], [36, "#D8FFFB", 0.5], [24, "#FFFFFF", 0.75]] as const) { weichAlle(c, I); c.lineWidth = w; c.strokeStyle = alpha(f, a); c.stroke(); }
  // Lichtnetz in der Bahn
  if (m.fein) for (const p of rt.paths) for (let s = -200; s < wegBis(p); s += 19) { const r = wuerfel(Math.round(s * 3) + S), [x, y] = amWeg(p, s, (r() - 0.5) * 46), g = 9 + r() * 13; if (!sichtbar(m, x, y, 30)) continue; rund(c, klecks(x, y, g, g * 0.55, r, 7, 0.5), 6); c.strokeStyle = alpha("#FFFFFF", 0.24 + r() * 0.24); c.lineWidth = 1.6; c.stroke(); }
  c.restore();
}

function sandinsel(m: Maler, I: Pkt[][], S: number): void {
  const c = m.c, r = wuerfel(S + 3); c.save();
  weichAlle(c, I, 0, 6); c.fillStyle = "#B4843A"; c.fill(); weichAlle(c, I); const g = c.createLinearGradient(300, 80, 1100, 860); g.addColorStop(0, "#F2CE74"); g.addColorStop(0.5, "#F6D683"); g.addColorStop(1, "#E4B658"); c.fillStyle = g; c.fill(); c.clip();
  weichAlle(c, I); c.lineWidth = 22; c.strokeStyle = alpha("#C48E3E", 0.36); c.stroke(); weichAlle(c, I, 0, 2); c.lineWidth = 7; c.strokeStyle = alpha("#FFF0B8", 0.7); c.stroke();
  for (let i = 0; i < 260; i++) { const r = wuerfel(74021 + i * 37); const x = r() * 1600, y = r() * 900, l = 18 + r() * 50; if (!sichtbar(m, x, y, 60)) continue; c.beginPath(); c.moveTo(x - l, y); c.bezierCurveTo(x - l * 0.3, y - 6, x + l * 0.3, y + 6, x + l, y); c.strokeStyle = alpha(r() > 0.5 ? "#FFF0B8" : "#C48E3E", 0.24); c.lineWidth = 2 + r() * 2; c.stroke(); }
  for (let i = 0; i < 54; i++) { const r = wuerfel(78022 + i * 37); const x = 120 + r() * 1350, y = 90 + r() * 760, q = 8 + r() * 13; if (!sichtbar(m, x, y, 30)) continue; oval(c, x, y, q, q * 0.86); c.fillStyle = alpha("#D8983C", 0.5); c.fill(); oval(c, x - 1, y - 1.4, q * 0.8, q * 0.66); c.fillStyle = alpha("#E8B050", 0.45); c.fill(); }
  if (m.fein) for (let i = 0; i < 1500; i++) { const r = wuerfel(82023 + i * 37); const x = r() * 1600, y = r() * 900, q = 0.6 + r() * 1.2; if (!sichtbar(m, x, y, 4)) continue; oval(c, x, y, q, q); c.fillStyle = alpha(r() > 0.5 ? "#FFF6CC" : "#A8742A", 0.4); c.fill(); }
  c.restore();
}

/** Wiesen mit gewelltem, buschigem Rand und Lichtflecken. */
function wiesen(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 4);
  for (const p of WIESEN) {
    // Randbüschel: kleine Kugeln auf der Kante
    const K0: [number, number, number][] = []; for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 11) K0.push([ax + ((bx - ax) * s) / l + (r() - 0.5) * 4, ay + ((by - ay) * s) / l + (r() - 0.5) * 4, 8 + r() * 4.4]); }
    c.beginPath(); for (const [x, y, q] of K0) { c.moveTo(x + q, y + 5); c.arc(x, y + 5, q + 1, 0, 6.2832); } c.fillStyle = "#5C7A16"; c.fill();
    weich(c, p); c.fillStyle = "#8FBE2E"; c.fill(); c.beginPath(); for (const [x, y, q] of K0) { c.moveTo(x + q, y); c.arc(x, y, q, 0, 6.2832); } c.fillStyle = "#7EAE26"; c.fill();
    c.save(); c.beginPath(); for (const [x, y, q] of K0) { c.moveTo(x + q, y); c.arc(x, y, q - 2, 0, 6.2832); } for (let i = 0; i < p.length; i++) { const [x, y] = p[i]; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.clip();
    let x0 = 9e9, y0 = 9e9, x1 = -9e9, y1 = -9e9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const A = ((x1 - x0) * (y1 - y0)) / 900; for (let i = 0; i < A * 0.5; i++) { const r = wuerfel(86024 + i * 37); const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = 14 + r() * 40, h = fbm(x / 130, y / 110, S + 8, 3) > 0.47; if (!sichtbar(m, x, y, 60)) continue; oval(c, x, y, q, q * 0.6); c.fillStyle = alpha(h ? "#B4DA44" : "#5E9618", 0.17); c.fill(); }
    if (m.fein) for (let i = 0; i < A * 7; i++) { const r = wuerfel(90025 + i * 37); const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), l = 6 + r() * 8; if (!sichtbar(m, x, y, 12)) continue; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (r() - 0.5) * 3, y - l * 0.6, x + (r() - 0.5) * 7, y - l); c.strokeStyle = alpha(r() > 0.5 ? "#D2EE6A" : "#4E8412", 0.3); c.lineWidth = 1.3; c.stroke(); }
    c.restore();
  }
}

/** Liegt ein Punkt in einem Vieleck? */
const innen = (x: number, y: number, p: Pkt[]): boolean => { let i = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const [ax, ay] = p[a], [bx, by] = p[b]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) i = !i; } return i; };
function streu(m: Maler, I: Pkt[][], S: number): void {
  const c = m.c, r = wuerfel(S + 6), ruinenplatz = ([x, y]: Pkt): boolean => x > 720 && x < 980 && y > 190 && y < 430;
  for (let i = 0; i < 150; i++) { const r = wuerfel(99001 + i * 37), p: Pkt = [r() * 1600, r() * 900], z = stelleZufall(p), w = z(); if (!sichtbar(m, p[0], p[1], 50) || ruinenplatz(p) || !I.some((q) => innen(p[0], p[1], q))) continue;
    if (WIESEN.some((q) => innen(p[0], p[1], q))) { if (w < 0.46) for (let k = 0, n = 1 + Math.floor(z() * 3); k < n; k++) gaensebluemchen(c, p[0] + (z() - 0.5) * 40, p[1] + (z() - 0.5) * 30, 6.4 + z() * 2, z); else if (w < 0.86) graesBueschel(c, p[0], p[1], 19 + z() * 13, GRAS, z, 8); else stein(c, p[0], p[1], 8 + z() * 5, "#B4B8AC", z); }
    else if (w < 0.3) for (let k = 0; k < 3; k++) stein(c, p[0] + k * 11, p[1] + (k % 2) * 7, 4 + z() * 3, "#C8A05A", z); else if (w < 0.42) muschel(c, p[0], p[1], 10 + z() * 3, z); else if (w < 0.56) graesBueschel(c, p[0], p[1], 15 + z() * 9, ["#8A9A2A", "#B4C244", "#DCE46A"], z, 7);
  }
  for (const [x, y, q] of [[486, 300, 0], [510, 480, 1], [232, 500, 2], [560, 850, 3], [1310, 600, 4], [1240, 720, 5], [1460, 690, 6], [130, 556, 7], [452, 1078, 8], [300, 760, 9]] as const) { const [X, Y] = L(x, y); if (sichtbar(m, X, Y, 50)) for (let k = 0; k < 3; k++) graesBueschel(c, X + k * 9 - 9, Y + k * 5, 25, GRAS, wuerfel(q * 3 + k), 7); }
}

/** Seerosenblatt, auf Wunsch mit Blüte. */
function seerose(c: Ctx, x: number, y: number, r: number, v: number, blume = false): void {
  oval(c, x + 3, y + 6, r, r * 0.72); c.fillStyle = "rgba(4,40,70,0.4)"; c.fill(); const a = v * 1.7; c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * 0.74, 0, a, a + 5.8); c.closePath(); const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); g.addColorStop(0, "#3CC48A"); g.addColorStop(1, "#0E7A5A"); c.fillStyle = g; c.fill(); c.strokeStyle = "#064A38"; c.lineWidth = 1.8; c.stroke(); for (let i = 0; i < 6; i++) { const w = a + 0.5 + i * 0.95; linie(c, [[x, y], [x + Math.cos(w) * r * 0.8, y + Math.sin(w) * r * 0.58]], "rgba(190,255,220,0.35)", 1.3); } if (blume) lotusbluete(c, x, y - 2, r * 0.8);
}
/** Rosa Lotusblüte, zwei Kränze spitzer Blätter; (x, y) = unterer Rand. */
function lotusbluete(c: Ctx, x: number, y: number, r: number): void {
  const blatt = (a: number, l: number, b: number, f: string): void => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l * 0.94, nx = Math.cos(a) * b, ny = Math.sin(a) * b; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(a) * l * 0.5 - nx, y - Math.cos(a) * l * 0.5 - ny, X, Y); c.quadraticCurveTo(x + Math.sin(a) * l * 0.5 + nx, y - Math.cos(a) * l * 0.5 + ny, x, y); const g = c.createLinearGradient(x, y, X, Y); g.addColorStop(0, shade(f, 0.4)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.1)); c.fillStyle = g; c.fill(); c.strokeStyle = "#B4485E"; c.lineWidth = 1.5; c.stroke(); };
  for (const a of [-1.35, 1.35, -0.95, 0.95]) blatt(a, r * 0.95, r * 0.34, "#F98E98"); for (const a of [-0.5, 0.5, 0]) blatt(a, r * 1.14, r * 0.38, "#FFA9AE"); for (const a of [-1.1, 1.1, -0.62, 0.62]) blatt(a, r * 0.72, r * 0.3, "#FFC2C2"); blatt(-0.24, r * 0.8, r * 0.28, "#FFD6D2"); blatt(0.24, r * 0.8, r * 0.28, "#FFD6D2"); for (let i = 0; i < 5; i++) kreis(c, x + (i - 2) * r * 0.09, y - r * 0.3 - (i % 2) * 2, r * 0.07, "#FFD23E", 0.8, "#A86A12");
}
/** Hoher Lotusbusch: runde Blätter in Etagen, obenauf die Blüte. */
export function lotusbusch(m: Maler, x: number, y: number, g: number, v: number): void {
  const c = m.c, r = g * 36, rnd = wuerfel(v * 31 + 7), sp = v % 2 ? -1 : 1; bodenSchatten(c, x + 10, y + r * 0.3, r * 2.4, r * 1.1, 0.5, SCHATTEN);
  const teller = (a: number, b: number, q: number, f: string): void => { const X = x + a * r * sp, Y = y + b * r, R = q * r; c.beginPath(); for (let i = 0; i <= 22; i++) { const w = (i / 22) * 6.2832, k = 1 + Math.sin(w * 5 + v) * 0.035; c.lineTo(X + Math.cos(w) * R * k, Y + Math.sin(w) * R * 0.76 * k); } c.closePath(); c.save(); c.translate(0, 5); c.fillStyle = "#04382A"; c.fill(); c.restore(); const h = c.createRadialGradient(X - R * 0.3, Y - R * 0.34, R * 0.1, X, Y, R); h.addColorStop(0, shade(f, 0.3)); h.addColorStop(0.6, f); h.addColorStop(1, shade(f, -0.2)); c.fillStyle = h; c.fill(); c.strokeStyle = "#043A2A"; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 7; i++) { const w = i * 0.8976 + v; linie(c, [[X, Y], [X + Math.cos(w) * R * 0.78, Y + Math.sin(w) * R * 0.58]], alpha("#A8F0C4", 0.26), 1.5); } linie(c, [[X - R * 0.1, Y - R * 0.05], [X + R * 0.1, Y + R * 0.07]], "#04382A", 2); linie(c, [[X + R * 0.1, Y - R * 0.05], [X - R * 0.1, Y + R * 0.07]], "#04382A", 2); };
  linie(c, [[x, y + 4], [x + sp * 3, y - r * 1.2]], "#063A2A", r * 0.24); linie(c, [[x - 1, y + 4], [x + sp * 3 - 1, y - r * 1.2]], "#1A7A52", r * 0.13);
  for (const [a, b, q, f] of [[-0.98, 0.3, 0.3, "#07604A"], [0.86, 0.32, 0.36, "#07604A"], [0.14, 0.52, 0.28, "#0A6A50"], [0.1, -0.78, 0.42, "#08664C"], [-0.8, -0.3, 0.52, "#0F8A62"], [0.72, -0.46, 0.62, "#14966A"], [-0.24, 0.14, 0.52, "#18A272"], [0.56, 0.1, 0.4, "#0F8A62"]] as const) teller(a, b, q, mix(f, "#2ABF84", rnd() * 0.16));
  lotusbluete(c, x + sp * 2, y - r * 0.86, r * 0.62);
}

/** Graue Tempelruine: Plattenboden, Podest mit Treppe, vier gebrochene Säulen, Gestrüpp. */
function ruine(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(91), F = "#8E8C78"; if (!sichtbar(m, x, y, 260)) return; c.save(); c.translate(x, y);
  // Bodenplatten ringsum
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { if (i > 1 && i < 5 && j > 0 && j < 4) continue; const X = -122 + i * 36 + (r() - 0.5) * 5, Y = -104 + j * 46 + (r() - 0.5) * 5; if (r() < 0.14) continue; const P = klecks(X + 17, Y + 21, 20, 24, r, 6, 0.12); rund(c, P.map(([a, b]) => [a + 1, b + 4] as Pkt), 4); c.fillStyle = alpha("#3A4A1A", 0.6); c.fill(); rund(c, P, 4); c.fillStyle = shade("#B4B6AC", (r() - 0.5) * 0.14); c.fill(); c.strokeStyle = "#6E7066"; c.lineWidth = 1.6; c.stroke(); if (r() > 0.6) linie(c, [[X + 6, Y + 8], [X + 16, Y + 18], [X + 14, Y + 30]], alpha("#5E6056", 0.6), 1.4); }
  // Podest
  schlagschatten(m, (k) => zug(k, [[-80, -84], [80, -84], [80, 86], [-80, 86]]), 12, 14, 9, 0.44, "#24340A");
  fuell(c, [[-80, 52], [80, 52], [80, 86], [-80, 86]], senk(c, 52, 86, "#6E6C5A", 0.06, 0.24), 2.4); for (let i = 1; i < 6; i++) linie(c, [[-80 + i * 27, 53], [-80 + i * 27, 85]], alpha("#3A382C", 0.5), 1.8); linie(c, [[-79, 68], [79, 68]], alpha("#3A382C", 0.5), 1.8);
  fuell(c, [[-80, -84], [80, -84], [80, 54], [-80, 54]], senk(c, -84, 54, F, 0.08, 0.06), 2.6); kasten(c, -72, -76, 144, 122, "#99977F", 1.8, "#6A6854");
  for (let i = 0; i < 24; i++) { const X = -66 + r() * 120, Y = -68 + r() * 104; rund(c, [[X, Y], [X + 22, Y + 1], [X + 21, Y + 11], [X + 1, Y + 10]], 2); c.strokeStyle = alpha("#6A6854", 0.4); c.lineWidth = 1.5; c.stroke(); if (i % 4 === 0) { c.fillStyle = alpha("#B4B29A", 0.5); c.fill(); } }
  for (let i = 0; i < 8; i++) { const X = -60 + r() * 120, Y = -60 + r() * 100; rund(c, klecks(X, Y, 9 + r() * 9, 6 + r() * 5, r, 8, 0.5), 4); c.fillStyle = alpha("#7E9A3A", 0.5); c.fill(); }
  // Treppe
  for (let i = 0; i < 4; i++) { const Y = 38 + i * 13; kasten(c, -38, Y, 76, 14, senk(c, Y, Y + 14, "#A8A68E", 0.16 - i * 0.04, 0.2), 2, "#4A4838"); linie(c, [[-36, Y + 3], [36, Y + 3]], alpha("#E6E4CC", 0.6), 1.8); } for (const s of [-1, 1]) kasten(c, s * 46 - 9, 32, 18, 58, senk(c, 32, 90, "#85836E", 0.12, 0.24), 2.2, "#3A382C");
  // Säulenstümpfe
  const saeule = (X: number, Y: number, q: number, h: number, bruch: number): void => { bodenSchatten(c, X + 9, Y + 4, q * 1.8, q, 0.5, "#24240E"); zylinder(c, X, Y, q, h, "#85836E", { oben: "#A6A48C", flach: 0.44 }); for (const k of [-0.6, -0.2, 0.24, 0.62]) linie(c, [[X + k * q, Y - h + q * 0.3], [X + k * q, Y + q * 0.3]], alpha("#4A4838", 0.5), 1.8); fuell(c, [[X - q * 0.8, Y - h - 2], [X - q * 0.1, Y - h - bruch], [X + q * 0.4, Y - h - bruch * 0.3], [X + q * 0.8, Y - h + 1], [X, Y - h + q * 0.4]], "#9A987F", 1.8, "#4A4838"); };
  saeule(-54, -44, 20, 46, 9); saeule(54, -44, 20, 34, 5); saeule(-56, 32, 20, 24, 7); saeule(56, 34, 20, 26, 4);
  // gefallene Brocken, dürres Gestrüpp
  for (const [X, Y, q] of [[-98, 62, 17], [-76, 82, 12], [-112, 30, 9], [104, 92, 10]] as const) { const P = klecks(X, Y, q, q * 0.8, r, 6, 0.2); rund(c, P.map(([a, b]) => [a + 1, b + 5] as Pkt), 3); c.fillStyle = "#4A4838"; c.fill(); rund(c, P, 3); c.fillStyle = "#8A8872"; c.fill(); c.strokeStyle = "#3A382C"; c.lineWidth = 1.8; c.stroke(); linie(c, [[X - q * 0.5, Y - q * 0.3], [X + q * 0.2, Y - q * 0.5]], alpha("#D8D6BE", 0.7), 2); }
  for (const [X, Y, q] of [[-6, -72, 22], [74, -14, 26], [40, 6, 22], [-88, 36, 22]] as const) for (let i = 0; i < 7; i++) { const a = -2.5 + i * 0.3 + r() * 0.16, l = q * (0.6 + r() * 0.5); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.4, X + Math.cos(a) * l, Y + Math.sin(a) * l); c.strokeStyle = i % 2 ? "#4A2E26" : "#6E4A3A"; c.lineWidth = 2.6; c.lineCap = "round"; c.stroke(); }
  graesBueschel(c, -116, 96, 24, GRAS, r, 8); graesBueschel(c, 112, -60, 24, GRAS, r, 8); graesBueschel(c, -70, 92, 20, GRAS, r, 7); c.restore();
}

function schwert(c: Ctx, x: number, y: number): void {
  c.save(); c.translate(x, y); oval(c, 6, 8, 34, 7, 0.44); c.fillStyle = alpha("#7A5414", 0.4); c.fill(); c.rotate(0.44); fuell(c, [[-12, -5], [28, -6], [40, 1], [27, 7], [-12, 5]], senk(c, -6, 7, "#C2CAD2", 0.3, 0.3), 2); linie(c, [[-10, 0], [30, 0]], "#F4F8FC", 1.8); kasten(c, -17, -10, 6, 20, "#E8B02E", 1.8); kasten(c, -31, -4, 15, 8, "#8A4A1E", 1.8); kreis(c, -33, 0, 5, "#E8B02E", 1.8); c.restore();
}
function glocke(c: Ctx, x: number, y: number): void {
  oval(c, x + 4, y + 13, 34, 13); c.fillStyle = alpha("#7A5414", 0.45); c.fill(); c.save(); c.translate(x, y); c.rotate(0.14); oval(c, 0, 5, 28, 17); c.fillStyle = "#C88A12"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); oval(c, 0, -1, 28, 17); c.fillStyle = "#F6BE2A"; c.fill(); c.stroke(); oval(c, 0, -2, 19, 11); c.fillStyle = "#6E4A10"; c.fill(); c.lineWidth = 1.8; c.stroke(); oval(c, 1, -4, 8, 5); c.fillStyle = "#F6BE2A"; c.fill(); c.stroke(); for (const s of [-1, 1]) niete(c, s * 22, 3, 2.2, "#8A5A10"); c.beginPath(); c.ellipse(0, -1, 24, 14, 0, 3.4, 4.9); c.strokeStyle = "#FFF0B0"; c.lineWidth = 2.6; c.stroke(); c.restore();
}
function pokal(c: Ctx, x: number, y: number): void {
  oval(c, x + 4, y + 13, 30, 12); c.fillStyle = alpha("#7A5414", 0.45); c.fill(); fuell(c, [[x - 22, y - 6], [x - 8, y - 12], [x + 2, y - 4], [x + 14, y - 12], [x + 22, y + 4], [x + 12, y + 16], [x - 10, y + 16], [x - 20, y + 8]], senk(c, y - 12, y + 16, "#EFA51E", 0.3, 0.24), 2.2); kreis(c, x - 9, y - 18, 8, "#E8402E", 2); kreis(c, x - 11, y - 21, 2.6, "#FFC2B0"); linie(c, [[x - 12, y + 2], [x + 8, y + 2]], "#FFE48A", 2.6);
}

// ---------- Hindernisse ----------
/** Zerbrochenes blaues Ruderboot: Bug und Heck nebeneinander im Sand. */
export function bootswrack(c: Ctx, x: number, y: number, r: number): void {
  c.save(); c.translate(x, y); bodenSchatten(c, 2, r * 0.44, r * 2.2, r * 0.9, 0.44, "#7A5414");
  const bord = (P: Pkt[], f: string | CanvasGradient): void => fuell(c, P.map(([a, b]) => [a * r, b * r] as Pkt), f, 2.2);
  // Bughälfte links: Rumpf in drei Streifen, darüber der offene Innenraum
  bord([[-1.14, -0.16], [-0.5, 0.2], [0.14, 0.14], [0.06, 0.34], [-0.48, 0.4], [-1.04, 0.06]], "#2E7EB0"); bord([[-1.06, 0.04], [-0.48, 0.38], [0.07, 0.32], [0.02, 0.48], [-0.46, 0.54], [-0.94, 0.24]], "#F2EEE4"); bord([[-0.96, 0.22], [-0.46, 0.52], [0.03, 0.46], [-0.04, 0.62], [-0.44, 0.68], [-0.82, 0.42]], "#D8402E");
  bord([[-1.14, -0.16], [-0.6, -0.5], [-0.06, -0.36], [0.02, -0.2], [0.1, -0.06], [0.14, 0.14], [-0.5, 0.2]], senk(c, -r * 0.5, r * 0.2, "#3F9AD0", 0.14, 0.1)); bord([[-0.92, -0.14], [-0.56, -0.36], [-0.12, -0.26], [-0.04, 0.04], [-0.48, 0.08]], "#D8B276"); for (let i = 0; i < 4; i++) linie(c, [[(-0.74 + i * 0.17) * r, (-0.24 - (i < 2 ? i * 0.05 : 0)) * r], [(-0.66 + i * 0.16) * r, (0.04 + i * 0.01) * r]], "#8A5E2C", 1.8); kreis(c, -r * 0.58, r * 0.4, r * 0.11, "#3A2414", 1.5); kreis(c, -r * 0.12, r * 0.28, r * 0.07, "#3A2414", 1.3);
  // Heckhälfte rechts, umgekippt
  c.save(); c.translate(r * 0.74, -r * 0.26); c.rotate(-0.42); bord([[-0.44, 0.2], [0.44, 0.2], [0.4, 0.5], [-0.38, 0.5]], senk(c, r * 0.2, r * 0.5, "#2E7EB0", 0.06, 0.24)); bord([[-0.46, -0.4], [-0.3, -0.44], [0.3, -0.44], [0.48, -0.4], [0.46, 0.24], [-0.46, 0.24]], "#3F9AD0"); bord([[-0.3, -0.44], [0.3, -0.44], [0.3, 0.08], [-0.3, 0.08]], "#E0BE84"); for (const q of [-0.16, 0, 0.16]) linie(c, [[q * r, -r * 0.42], [q * r, r * 0.07]], "#8A5E2C", 1.8); linie(c, [[-r * 0.4, -r * 0.34], [-r * 0.4, r * 0.18]], "#9AD6F2", 2.2); kreis(c, r * 0.22, r * 0.34, r * 0.08, "#3A2414", 1.4); c.restore(); c.restore();
}
/** Aufgeklappte, leere Schatztruhe. */
export function schatztruhe(c: Ctx, x: number, y: number, r: number): void {
  c.save(); c.translate(x, y); bodenSchatten(c, 4, r * 0.56, r * 1.9, r * 0.8, 0.46, "#7A5414"); c.rotate(-0.24);
  kasten(c, -r * 0.7, -r * 0.94, r * 1.5, r * 0.66, senk(c, -r * 0.94, -r * 0.28, "#A85A34", 0.2, 0.2), 2.4); for (const q of [-0.72, -0.5]) linie(c, [[-r * 0.68, q * r], [r * 0.78, q * r]], alpha("#4A1E0E", 0.6), 1.8); for (const a of [-0.7, 0.62]) kasten(c, a * r, -r * 0.98, r * 0.18, r * 0.72, "#C2C6CC", 1.8);
  kasten(c, -r * 0.8, -r * 0.3, r * 1.6, r * 0.36, "#2E140A", 2.2); kasten(c, -r * 0.84, 0, r * 1.7, r * 0.74, senk(c, 0, r * 0.74, "#9A4E2C", 0.14, 0.3), 2.6); for (const q of [0.24, 0.48]) linie(c, [[-r * 0.82, q * r], [r * 0.84, q * r]], alpha("#4A1E0E", 0.6), 1.8); for (const a of [-0.86, 0.68]) kasten(c, a * r, -r * 0.04, r * 0.2, r * 0.82, "#C2C6CC", 1.8); kasten(c, -r * 0.14, r * 0.02, r * 0.3, r * 0.32, "#E8B02E", 1.8); kreis(c, 0, r * 0.16, r * 0.06, "#3A1E0A"); kreis(c, r * 0.3, -r * 0.1, r * 0.11, "#FFD23E", 1.4); kreis(c, -r * 0.34, -r * 0.08, r * 0.1, "#FFD23E", 1.4); c.restore();
}
/** Behauener Steinblock aus der Ruine. */
export function tempelstein(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const v = rnd(); bodenSchatten(c, x + r * 0.2, y + r * 0.5, r * 1.9, r * 0.8, 0.46, SCHATTEN); const F = "#8A8872";
  if (v < 0.4) { fuell(c, [[x - r, y + r * 0.3], [x - r * 0.44, y - r * 0.8], [x + r * 0.06, y + r * 0.5]], senk(c, y - r, y + r * 0.6, F, 0.24, 0.1), 2.2, "#3A382C"); fuell(c, [[x - r * 0.44, y - r * 0.8], [x + r * 0.96, y + r * 0.1], [x + r * 0.06, y + r * 0.5]], senk(c, y - r, y + r * 0.5, F, -0.1, 0.26), 2.2, "#3A382C"); }
  else { c.save(); c.translate(x, y); c.rotate(v * 0.8 - 0.5); fuell(c, [[-r * 0.96, 0], [r * 0.96, 0], [r * 0.96, r * 0.52], [-r * 0.96, r * 0.52]], senk(c, 0, r * 0.52, F, -0.04, 0.3), 2.4, "#3A382C"); fuell(c, [[-r * 0.96, -r * 0.52], [r * 0.96, -r * 0.52], [r * 0.96, r * 0.04], [-r * 0.96, r * 0.04]], senk(c, -r * 0.5, 0, F, 0.24, 0), 2.4, "#3A382C"); kasten(c, -r * 0.5, -r * 0.34, r * 1, r * 0.2, "#5E5C4A", 1.6, "#3A382C"); linie(c, [[-r * 0.9, -r * 0.46], [r * 0.9, -r * 0.46]], alpha("#E6E4CC", 0.6), 2); c.restore(); }
  graesBueschel(c, x - r * 0.8, y + r * 0.72, r * 0.6, GRAS, rnd, 7);
}

/** Wellenkräusel laufen in der Schwimmbahn mit, Brandung am Strand. */
export function lotusBoden(l: LebenBild): void {
  const c = l.c, I = inseln(l.def);
  for (let i = 0; i < 2; i++) { const q = mod(l.t * 0.2 + i * 0.5, 1); weichAlle(c, I); c.lineJoin = "round"; c.lineWidth = 12 + q * 58; c.strokeStyle = alpha("#FFFFFF", (1 - q) * 0.16); c.stroke(); }
  const P = l.def.wege[0].punkte; for (let i = 0; i < 16; i++) { const q = mod(l.t * 0.02 + i / 16, 1) * (P.length - 1), a = Math.floor(q), f = q - a, A = P[a], B = P[Math.min(P.length - 1, a + 1)], x = (A[0] + (B[0] - A[0]) * f) * CELL, y = (A[1] + (B[1] - A[1]) * f) * CELL, w = Math.atan2(B[1] - A[1], B[0] - A[0]); c.save(); c.translate(x, y); c.rotate(w); for (const s of [-13, 2, 15]) { c.beginPath(); c.moveTo(-12, s - 5); c.quadraticCurveTo(7, s, -12, s + 5); c.strokeStyle = "rgba(255,255,255,0.6)"; c.lineWidth = 2; c.stroke(); } c.restore(); }
}

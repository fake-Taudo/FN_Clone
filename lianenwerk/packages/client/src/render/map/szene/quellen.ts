// Karte „Heiße Quellen“: sechs dampfende, mintgrüne Becken in Steinringen auf gesprungenem Felsboden, ringsum Basaltsäulen,
// Palmen und Farne. Versteinerte Muscheln und Gerippe liegen zwischen den Platten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { fuell } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { aussen } from "./boden";
import { graesBueschel, stein } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { dampf, glitzer } from "./leben2";
import { alpha, bodenSchatten, farbfeld, fbm, kachel, klecks, mix, ortSeed, oval, rampe, rund, schlagschatten, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { blattpflanze } from "./muehle";
import { enger, schollen } from "./risse";
import { DSCHUNGEL2, OHR_R, PALME_R, PALMGRUEN, farnBild, ohrBild, palmeBild } from "./tropen";
import { steinweg, wegAbstand, type Steinton } from "./wege";

const RING: Steinton = {
  platte: ["#DDD0B0", "#D6C8A6", "#E3D7BA", "#CDBF9C", "#DACCA9", "#C7B893"], flanke: "#A08C66", bett: "#85704A",
  kiesel: ["#C2B189", "#AE9C74", "#CFC09A", "#9C8A62", "#B8A77F", "#D6C9A6"], gras: ["#4E8A2A", "#7DB53A", "#B2DC5A"],
};
const SCHATTEN = "#2A200E";
export interface Becken { x: number; y: number; r: number }
/** Mitte und Radius jedes Beckens (Welt-Einheiten). */
export const beckenVon = (def: MapDef): Becken[] => def.wasser.map((p) => { let x = 0, y = 0; for (const [a, b] of p) { x += a / p.length; y += b / p.length; } return { x: x * CELL, y: y * CELL, r: Math.hypot(p[0][0] - x, p[0][1] - y) * CELL }; });

export const QUELLENTOR = (m: Maler, x: number, y: number, z: number, i: number): void =>
  i % 3 ? setzePflanze(m, palmeBild(m, "q", PALMGRUEN, i % 3), PALME_R, x, y + 26, 0.8 + z * 0.22, z > 0.5, SCHATTEN) : saeulen(m, x, y + 50, 7 + i, 0.8);

export function maleQuellen(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 311, B = beckenVon(def);
  felsboden(m, S, schattenKarte(def, rt, 0.42));
  streugut(m, def, rt, S);
  steinweg(m, rt, RING, S);
  for (const b of B) becken(m, b, S);
  // Felsgruppen hinten und rechts
  for (const [x, y, v, s] of [[585, 62, 1, 1], [1290, 190, 2, 1.1], [1420, 250, 3, 1.2], [1540, 190, 4, 1.1], [1345, 290, 5, 0.8], [370, 890, 6, 1], [1310, 850, 7, 1.3], [1420, 890, 8, 1.1], [1235, 905, 9, 0.9]] as const) saeulen(m, x, y, v, s);
  const nass = (x: number, y: number) => B.some((b) => Math.hypot(x - b.x, y - b.y) < b.r + 90);
  const ps = pflanzen(def, rt, S, 104, (x, y, z, n) => (nass(x, y) ? null : n > 0.5 || z > 0.7 ? { art: "palme", s: 1.12 + z * 0.3 } : z > 0.34 ? { art: "ohr", s: 0.6 + z * 0.4 } : { art: "farn", s: 0.62 + z * 0.6 }), 46, 108);
  malePflanzen(m, ps, (p) => (p.art === "palme" ? { b: palmeBild(m, "q", PALMGRUEN, Math.floor(p.v * 3)), r: PALME_R } : p.art === "ohr" ? { b: ohrBild(m, "q", DSCHUNGEL2, Math.floor(p.v * 3)), r: OHR_R } : { b: farnBild(m, "q", PALMGRUEN, Math.floor(p.v * 3)), r: 74 }), SCHATTEN, 0.46);
  maleTore(m, rt, QUELLENTOR);
}

/** Gesprungener Felsboden: große Platten mit tiefen Fugen, Körnung, Flechten. */
function felsboden(m: Maler, S: number, dunkel: (x: number, y: number) => number): void {
  const c = m.c, f = rampe(["#5A4C36", "#7A6A4E", "#917F60", "#A59371", "#B5A482", "#C4B593"]);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const g = fbm(x / 430 + 3, y / 320 + 1, S, 3), k = fbm(x / 90, y / 70, S + 9, 3);
    f(0.5 + (g - 0.45) * 0.8 + (k - 0.45) * 0.34 - Math.min(0.6, dunkel(x, y)) - Math.min(0.24, aussen(x, y) / 900), aus);
  });
  const A = { x0: m.A.x0 - 120, y0: m.A.y0 - 120, x1: m.A.x1 + 120, y1: m.A.y1 + 120 };
  for (const s of schollen(A, 88, S, 1, 0.86)) {
    const r = wuerfel(ortSeed(s.i * 17, s.j * 17, S)), P = enger(s, 2 + r() * 1.6), t = r(), c0 = t > 0.5 ? "#D2C29C" : "#6E5E42";
    // Fuge: dunkel mit hellem unterem Rand
    rund(c, P, 12); c.strokeStyle = alpha("#5A4A30", 0.42); c.lineWidth = 6; c.stroke(); c.strokeStyle = alpha("#40331E", 0.44); c.lineWidth = 2.4; c.stroke();
    rund(c, P, 12); c.fillStyle = alpha(c0, 0.1 + Math.abs(t - 0.5) * 0.32); c.fill();
    if (!m.fein) continue;
    c.save(); rund(c, P, 12); c.clip();
    rund(c, P.map(([x, y]) => [x + 2.4, y + 3.2] as Pkt), 12); c.strokeStyle = alpha("#EADBAE", 0.34); c.lineWidth = 4; c.stroke();
    rund(c, P.map(([x, y]) => [x - 2, y - 3] as Pkt), 12); c.strokeStyle = alpha("#3E3018", 0.28); c.lineWidth = 5; c.stroke();
    // Haarrisse und Absätze
    for (let i = 0, n = Math.floor(r() * 3); i < n; i++) { let x = s.x + (r() - 0.5) * 70, y = s.y + (r() - 0.5) * 56, a = r() * 6.28; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += Math.cos(a) * 11; y += Math.sin(a) * 9; a += (r() - 0.5) * 1.3; c.lineTo(x, y); } c.strokeStyle = alpha("#3E3018", 0.42); c.lineWidth = 1.5; c.stroke(); }
    if (r() < 0.3) { rund(c, klecks(s.x + (r() - 0.5) * 50, s.y + (r() - 0.5) * 40, 22 + r() * 16, 13 + r() * 9, r, 10, 0.4), 6); c.fillStyle = alpha("#CDBC8C", 0.16); c.fill(); c.strokeStyle = alpha("#3E3018", 0.16); c.lineWidth = 1.4; c.stroke(); }
    if (r() < 0.22) for (let i = 0; i < 7; i++) { const q = 2 + r() * 5; oval(c, s.x + (r() - 0.5) * 50, s.y + (r() - 0.5) * 34, q, q * 0.7); c.fillStyle = alpha(r() > 0.5 ? "#9DB24A" : "#7C9A3A", 0.3); c.fill(); }
    c.restore();
  }
  if (m.fein) kachel(m, "felskorn", 340, (k, wrap) => { const r = wuerfel(S + 21); for (let i = 0; i < 1300; i++) { const x = r() * 340, y = r() * 340, q = 0.5 + r() * 1.2; k.fillStyle = alpha(r() > 0.5 ? "#E8DAB0" : "#3E3018", 0.12 + r() * 0.16); wrap(x, y, 3, (X, Y) => { oval(k, X, Y, q, q * 0.8); k.fill(); }); } });
}

/** Ein Becken: heller Kalkrand, mintgrünes Wasser, in der Tiefe dunkler, feines Lichtnetz. */
function becken(m: Maler, b: Becken, S: number): void {
  const c = m.c, { x, y, r } = b; if (!sichtbar(m, x, y, r + 30)) return;
  const q = wuerfel(ortSeed(x, y, S)), form = (R: number, dy = 0): Pkt[] => { const w = wuerfel(ortSeed(x, y, S + 1)); return Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.2832, k = R * (1 + (w() - 0.5) * 0.022); return [x + Math.cos(a) * k, y + dy + Math.sin(a) * k] as Pkt; }); };
  rund(c, form(r + 9, 2), 18); c.fillStyle = "#6B5936"; c.fill(); rund(c, form(r + 5), 18); c.fillStyle = "#A8946A"; c.fill();
  rund(c, form(r + 1), 18); c.fillStyle = "#3C8F78"; c.fill();
  c.save(); rund(c, form(r), 18); c.clip();
  const g = c.createRadialGradient(x, y + r * 0.06, r * 0.12, x, y, r); g.addColorStop(0, "#4FB49A"); g.addColorStop(0.42, "#58C3A0"); g.addColorStop(0.8, "#6AD8A6"); g.addColorStop(0.93, "#7BE6B2"); g.addColorStop(1, "#A6FBD8"); c.fillStyle = g; c.fillRect(x - r - 4, y - r - 4, r * 2 + 8, r * 2 + 8);
  if (m.fein) {
    for (let i = 0; i < r * 0.34; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * r * 0.96, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d; rund(c, klecks(X, Y, 12 + q() * 18, 8 + q() * 11, q, 8, 0.5), 9); c.strokeStyle = alpha("#E6FFF2", 0.07 + q() * 0.13); c.lineWidth = 1 + q() * 1.5; c.stroke(); }
    for (let i = 0; i < 9; i++) { const a = q() * 6.28, d = Math.sqrt(q()) * r * 0.8, g2 = 3 + q() * 5; oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d, g2, g2 * 0.94); c.fillStyle = "rgba(190,255,232,0.24)"; c.fill(); c.strokeStyle = "rgba(226,255,244,0.5)"; c.lineWidth = 1.2; c.stroke(); }
  }
  // Schatten der oberen Kante, heller Saum unten
  rund(c, form(r, -4), 18); c.strokeStyle = alpha("#1E6A58", 0.34); c.lineWidth = 15; c.stroke();
  rund(c, form(r - 4, 1), 18); c.strokeStyle = alpha("#C6FFE6", 0.85); c.lineWidth = 6.5; c.stroke(); rund(c, form(r - 12, 2), 18); c.strokeStyle = alpha("#C6FFE6", 0.24); c.lineWidth = 4; c.stroke();
  c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.12, r * 0.66, r * 0.62, 0, 3.5, 4.5); c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = 8; c.stroke(); c.restore();
}

// ---------- Felsen ----------

/** Eine sechskantige Basaltsäule mit heller, schräger Kappe; (x, y) = Mitte am Boden. */
function saeule(c: Ctx, x: number, y: number, r: number, h: number, rnd: () => number): void {
  const n = 6, a0 = rnd() * 0.9 + 0.1, neig = (rnd() - 0.5) * 7, oben: Pkt[] = [], unten: Pkt[] = [];
  for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832, q = r * (0.9 + rnd() * 0.2); oben.push([x + neig + Math.cos(a) * q * 0.94, y - h + Math.sin(a) * q * 0.56 + Math.cos(a) * neig * 0.6]); unten.push([x + Math.cos(a) * q * 1.08, y + Math.sin(a) * q * 0.5]); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, mx = (oben[i][0] + oben[j][0]) / 2 - x - neig, my = (unten[i][1] + unten[j][1]) / 2 - y; if (my < -r * 0.12) continue;
    const f = mix("#B9AB8C", "#5A4F3C", Math.min(1, Math.max(0, 0.42 + mx / (r * 1.7)))), g = c.createLinearGradient(0, y - h, 0, y + r * 0.5); g.addColorStop(0, shade(f, 0.12)); g.addColorStop(1, shade(f, -0.34));
    fuell(c, [oben[i], oben[j], unten[j], unten[i]], g, 1.8, "#33280F");
    for (let k = 0; k < 2; k++) { const q = 0.2 + rnd() * 0.6, u = 0.25 + rnd() * 0.5; c.beginPath(); c.moveTo(oben[i][0] + (oben[j][0] - oben[i][0]) * q, oben[i][1] + (oben[j][1] - oben[i][1]) * q + h * u * 0.4); c.lineTo(unten[i][0] + (unten[j][0] - unten[i][0]) * q, unten[i][1] + (unten[j][1] - unten[i][1]) * q - h * (1 - u) * 0.6); c.strokeStyle = alpha("#33280F", 0.3); c.lineWidth = 1.2; c.stroke(); }
  }
  rund(c, oben, 3); const g = c.createLinearGradient(x - r, y - h - r * 0.5, x + r, y - h + r * 0.5); g.addColorStop(0, "#E6DCC2"); g.addColorStop(0.6, "#CBBD9C"); g.addColorStop(1, "#AC9D7C"); c.fillStyle = g; c.fill(); c.strokeStyle = "#33280F"; c.lineWidth = 1.9; c.stroke();
  c.save(); rund(c, oben, 3); c.clip(); rund(c, oben.map(([a, b]) => [a + 1.6, b + 2.2] as Pkt), 3); c.strokeStyle = "rgba(255,248,214,0.7)"; c.lineWidth = 2; c.stroke(); if (r > 15 && rnd() > 0.45) { rund(c, klecks(x + neig + (rnd() - 0.5) * r, y - h + (rnd() - 0.5) * r * 0.4, r * 0.42, r * 0.22, rnd, 9, 0.4), 4); c.fillStyle = alpha("#93AE3E", 0.75); c.fill(); } c.restore();
}
/** Gruppe aus Säulen verschiedener Höhe. */
function saeulen(m: Maler, x: number, y: number, v: number, s: number): void {
  const c = m.c, r = wuerfel(v * 37 + 11); if (!sichtbar(m, x, y - 40, 200 * s)) return;
  bodenSchatten(c, x + 24 * s, y + 4, 104 * s, 40 * s, 0.5, SCHATTEN);
  const P = [[0, -34, 30, 84], [-36, -22, 25, 58], [36, -20, 27, 64], [-58, -4, 20, 30], [-14, -2, 25, 46], [22, 4, 24, 34], [58, 2, 21, 26], [-36, 14, 17, 16], [4, 20, 18, 14]].map(([a, b, q, h]) => [x + (a + (r() - 0.5) * 12) * s, y + (b + (r() - 0.5) * 8) * s, q * s * (0.9 + r() * 0.2), h * s * (0.75 + r() * 0.55)]).sort((a, b) => a[1] - b[1]);
  for (const [a, b, q, h] of P) saeule(c, a, b, q, h, r);
  graesBueschel(c, x - 66 * s, y + 16 * s, 18, RING.gras, r, 6); graesBueschel(c, x + 60 * s, y + 18 * s, 20, RING.gras, r, 7);
}
/** Große Felsgruppe über Eingang und Ausgang: Die Ballons kommen darunter hervor. (x, y) = Fuß vorn in der Mitte. */
export function basalt(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(97);
  schlagschatten(m, (k) => { k.beginPath(); k.moveTo(x - 150, y - 210); k.lineTo(x + 90, y - 220); k.lineTo(x + 116, y - 150); k.lineTo(x + 104, y - 20); k.lineTo(x + 40, y + 16); k.lineTo(x - 150, y + 10); k.closePath(); }, 18, 10, 14, 0.5, SCHATTEN);
  const P = [[-130, -150, 34, 96], [-66, -160, 36, 118], [0, -158, 36, 104], [58, -150, 31, 74], [92, -138, 20, 30], [-150, -96, 32, 74], [-94, -104, 36, 92], [-30, -100, 38, 100], [36, -96, 34, 78], [82, -84, 24, 46], [-122, -46, 34, 66], [-60, -44, 37, 84], [4, -42, 36, 72], [62, -34, 30, 50], [98, -26, 18, 22], [-150, 2, 30, 34], [-92, 6, 32, 44], [-34, 8, 31, 40], [24, 10, 28, 30], [72, 12, 20, 16]].map(([a, b, q, h]) => [x + a + (r() - 0.5) * 9, y + b + (r() - 0.5) * 7, q * (0.94 + r() * 0.14), h * (0.85 + r() * 0.35)]).sort((a, b) => a[1] - b[1]);
  for (const [a, b, q, h] of P) saeule(c, a, b, q, h, r);
  for (const [a, b] of [[-100, 30], [-10, 32], [60, 28], [104, -6]] as const) graesBueschel(c, x + a, y + b, 20, RING.gras, r, 7);
}

// ---------- Streugut ----------

/** Versteinerter Ammonit: Spirale mit Rippen. */
export function ammonit(c: Ctx, x: number, y: number, r: number, a: number, f = "#EFE7D2"): void {
  c.save(); c.translate(x, y); oval(c, r * 0.1, r * 0.3, r * 1.08, r * 0.9); c.fillStyle = alpha(SCHATTEN, 0.42); c.fill(); c.rotate(a);
  const R = (w: number) => r * (1 - w / 19), P: Pkt[] = []; for (let w = 0; w <= 6.3; w += 0.2) P.push([Math.cos(w) * R(w), Math.sin(w) * R(w) * 0.94]); P.push([R(6.28) * 0.9, 2]);
  rund(c, P, 3); const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); g.addColorStop(0, shade(f, 0.3)); g.addColorStop(0.7, f); g.addColorStop(1, shade(f, -0.22)); c.fillStyle = g; c.fill(); c.strokeStyle = "#5E4E30"; c.lineWidth = Math.max(1.2, r * 0.07); c.stroke();
  // Spirale und Rippen
  c.beginPath(); for (let w = 0; w <= 17; w += 0.25) { const q = r * Math.exp(-w * 0.155), u = Math.cos(w) * q, v = Math.sin(w) * q * 0.94; if (w) c.lineTo(u, v); else c.moveTo(u, v); } c.stroke();
  c.lineWidth = Math.max(0.9, r * 0.05); for (let w = 0.25; w < 12; w += 0.42 + w * 0.012) { const q = r * Math.exp(-w * 0.155), p = r * Math.exp(-(w + 6.28) * 0.155); c.beginPath(); c.moveTo(Math.cos(w) * q * 0.96, Math.sin(w) * q * 0.9); c.quadraticCurveTo(Math.cos(w + 0.1) * (q + p) * 0.52, Math.sin(w + 0.1) * (q + p) * 0.49, Math.cos(w - 0.04) * p * 1.05, Math.sin(w - 0.04) * p); c.strokeStyle = alpha("#7A6844", 0.75); c.stroke(); }
  c.restore();
}
/** Gerippe eines Urtiers: Wirbel in einer Reihe, daran Rippenbögen. */
function gerippe(c: Ctx, x: number, y: number, a: number, s: number, rnd: () => number): void {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  for (const [o, f] of [[2.5, alpha(SCHATTEN, 0.4)], [0, "#F4EEDC"]] as const) for (let i = 0; i < 6; i++) { const X = i * 19 - 46, l = 30 - Math.abs(i - 2) * 5; for (const q of [-1, 1]) { c.beginPath(); c.moveTo(X + 1, q * 5 + o); c.quadraticCurveTo(X + 8, q * l * 0.7 + o, X - 6, q * l + o); c.quadraticCurveTo(X + 1, q * l * 0.66 + o, X - 4, q * 6 + o); c.closePath(); c.fillStyle = f; c.fill(); if (!o) { c.strokeStyle = "#6E5E3C"; c.lineWidth = 1.3; c.stroke(); } } rund(c, klecks(X, o, 6.5, 5, rnd, 7, 0.2), 2); c.fillStyle = f; c.fill(); if (!o) { c.strokeStyle = "#6E5E3C"; c.lineWidth = 1.3; c.stroke(); } }
  c.restore();
}
/** Basaltblock als Hindernis: drei kurze Säulen mit Farn. */
export function basaltblock(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.3, y + r * 0.5, r * 1.6, r * 0.8, 0.5, SCHATTEN);
  saeule(c, x + r * 0.1, y + r * 0.05, r * 0.62, r * 1.1, rnd); saeule(c, x - r * 0.52, y + r * 0.3, r * 0.46, r * 0.62, rnd); saeule(c, x + r * 0.56, y + r * 0.42, r * 0.44, r * 0.48, rnd); saeule(c, x, y + r * 0.62, r * 0.34, r * 0.24, rnd);
  graesBueschel(c, x - r * 0.8, y + r * 0.86, r * 0.6, RING.gras, rnd, 6);
}

function streugut(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  if (sichtbar(m, 1046, 118, 120)) gerippe(c, 1046, 118, 1.75, 0.92, wuerfel(5)); if (sichtbar(m, 800, 836, 120)) gerippe(c, 806, 842, -0.5, 0.72, wuerfel(6));
  for (const p of freieStellen(def, rt, S + 1, 34, 96)) { const r = stelleZufall(p); if (!sichtbar(m, p[0], p[1], 50)) continue; const w = r(); if (w < 0.3) ammonit(c, p[0], p[1], 9 + r() * 6, r() * 6.28); else for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) stein(c, p[0] + (r() - 0.5) * 36, p[1] + (r() - 0.5) * 24, 6 + r() * 8, mix("#B5A376", "#96855A", r()), r); }
  for (const p of freieStellen(def, rt, S + 2, 30, 112, 44)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 40)) blattpflanze(c, p[0], p[1], 16 + r() * 10, r, r() > 0.4 ? "#5FAE2E" : "#8CC63E"); }
  if (m.fein) for (const p of freieStellen(def, rt, S + 3, 34, 100, 46)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30) && wegAbstand(rt, p[0], p[1]) > 50) graesBueschel(c, p[0], p[1], 12 + r() * 9, RING.gras, r, 5); }
  // Erdspalten, aus denen Dampf steigt
  for (const [x, y] of SPALTEN) { const r = wuerfel(x); if (!sichtbar(m, x, y, 40)) continue; rund(c, klecks(x, y, 15, 8, r, 9, 0.4), 4); c.fillStyle = "#3A2C14"; c.fill(); c.strokeStyle = "#C9B888"; c.lineWidth = 2.4; c.stroke(); oval(c, x + 1, y + 1.5, 8, 3.6); c.fillStyle = "#140E04"; c.fill(); }
}
const SPALTEN: Pkt[] = [[352, 832], [1046, 236], [1186, 742], [300, 532], [1236, 318]];

// ---------- Leben ----------

/** Blubbernde Becken und Dampf über Becken und Spalten. */
export function quellenBoden(L: LebenBild): void {
  const c = L.c, B = beckenVon(L.def);
  for (const [n, b] of B.entries()) for (let i = 0; i < 5; i++) {
    const r = wuerfel(n * 31 + i), takt = 2.4 + r() * 2.6, u = L.t / takt + r(), q = mod(u, 1), w = wuerfel(Math.floor(u) * 13 + n * 7 + i), a = w() * 6.28, d = Math.sqrt(w()) * b.r * 0.8, x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d, g = 2 + q * 7;
    if (q < 0.7) { oval(c, x, y, g, g * 0.94); c.fillStyle = "rgba(200,255,236,0.3)"; c.fill(); c.strokeStyle = "rgba(232,255,246,0.85)"; c.lineWidth = 1.5; c.stroke(); oval(c, x - g * 0.32, y - g * 0.34, g * 0.28, g * 0.2); c.fillStyle = "#FFFFFF"; c.fill(); }
    else { const p = (q - 0.7) / 0.3; oval(c, x, y, g + p * 20, (g + p * 20) * 0.9); c.strokeStyle = alpha("#E8FFF6", 0.7 * (1 - p)); c.lineWidth = 2.2 * (1 - p) + 0.4; c.stroke(); }
  }
  glitzer(L, B.flatMap((b) => [[b.x - b.r * 0.4, b.y - b.r * 0.3], [b.x + b.r * 0.36, b.y + b.r * 0.34]] as [number, number][]), "#FFFFFF");
}
export function quellenDampf(L: LebenBild): void {
  for (const [i, [x, y]] of SPALTEN.entries()) dampf(L, x, y - 4, "#F4F6EE", 0.62, 7 + i);
  for (const b of beckenVon(L.def)) for (let i = 0; i < 3; i++) { const r = wuerfel(Math.round(b.x) + i * 9), q = mod(L.t * 0.07 + r(), 1), x = b.x + (r() - 0.5) * b.r * 1.3 + q * 26, y = b.y + (r() - 0.5) * b.r - q * 74; fleck(L.c, "#F2FFF8", x, y, 42 + q * 34, 24 + q * 20, Math.sin(q * 3.14) * 0.2); }
}

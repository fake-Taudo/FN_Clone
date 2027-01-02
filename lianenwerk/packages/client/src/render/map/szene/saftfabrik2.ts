// Große Dinge der Saftfabrik: Wände mit Glaskuppeln, Kessel, Tanks, Tafel, Werktisch, Teppich, Orangenbaum, Brüstung,
// Hindernisse und die Helferdrohne. Gemalt wird in Bildpunkten der Vorlage (`inVorlage`) oder direkt in Welt-Einheiten.
import type { Ctx } from "../../art";
import { fuell, kasten, kreis, linie, niete, senk, walze } from "./bau";
import { blattrose, graesBueschel, type Laubton } from "./laub";
import { alpha, bodenSchatten, klecks, mix, oval, rrundeck, rund, shade, wuerfel, zug, type Maler, type Pkt } from "./malkasten";

export const SX = (50 * 1.06) / 65, SY = 50 / 65;
/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.06)` im Kartenwerkzeug). */
export const J = (x: number, y: number): Pkt => [800 + (x - 1102) * SX, y * SY];
/** Malt in Bildpunkten der Vorlage. */
export function inVorlage(c: Ctx, mal: () => void): void { c.save(); c.translate(800 - 1102 * SX, 0); c.scale(SX, SY); c.lineJoin = c.lineCap = "round"; mal(); c.restore(); }
export const TUERKIS = "#25A2B8", STAHL = "#A3A6AB", ROSA = "#D9386E", SAFT = "#FF9E2C";
export const TIEF = "#2B2733";
export const ORANGENLAUB: Laubton = { tief: "#1C5410", dunkel: "#2E7C17", mittel: "#4EA420", hell: "#7BC62E", licht: "#B2E650" };
const BAUMLAUB: Laubton = { tief: "#2A5213", dunkel: "#41781D", mittel: "#5F9A28", hell: "#86B936", licht: "#B3D754" };

/** Eine Orange mit Glanz, Poren und Stielansatz. */
export function orange(c: Ctx, x: number, y: number, r: number, blatt = false): void {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05); g.addColorStop(0, "#FFC765"); g.addColorStop(0.45, "#FF9A26"); g.addColorStop(1, "#DB6410");
  oval(c, x, y, r, r * 0.97); c.fillStyle = g; c.fill(); c.strokeStyle = "#8E3C08"; c.lineWidth = Math.max(1, r * 0.1); c.stroke();
  if (r > 6) { c.fillStyle = "rgba(150,60,6,0.35)"; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = r * (0.25 + (i % 3) * 0.22); oval(c, x + Math.cos(a) * d + r * 0.12, y + Math.sin(a) * d + r * 0.12, r * 0.05, r * 0.05); c.fill(); } oval(c, x - r * 0.34, y - r * 0.42, r * 0.24, r * 0.14, -0.6); c.fillStyle = "rgba(255,246,214,0.75)"; c.fill(); }
  if (blatt) { c.beginPath(); c.moveTo(x, y - r * 0.9); c.quadraticCurveTo(x + r * 0.3, y - r * 1.6, x + r * 1.05, y - r * 1.3); c.quadraticCurveTo(x + r * 0.7, y - r * 0.7, x, y - r * 0.9); c.fillStyle = "#6CBB2C"; c.fill(); c.strokeStyle = "#1E5410"; c.lineWidth = Math.max(0.8, r * 0.08); c.stroke(); }
}
/** Saftspritzer: großer Klecks und Tropfen daneben. */
export function spritzer(c: Ctx, x: number, y: number, g: number, r: () => number, f = "#F7A63A", a = 0.85): void {
  rund(c, klecks(x, y, g, g * 0.7, r, 9, 0.6), g * 0.4); c.fillStyle = alpha(f, a); c.fill();
  for (let i = 0; i < 4; i++) { const w = r() * 6.28, d = g * (1.1 + r() * 0.7), q = g * (0.1 + r() * 0.2); oval(c, x + Math.cos(w) * d, y + Math.sin(w) * d * 0.75, q, q * 0.8); c.fill(); }
  oval(c, x - g * 0.25, y - g * 0.2, g * 0.3, g * 0.12, -0.3); c.fillStyle = "rgba(255,240,190,0.5)"; c.fill();
}

// ---------- Wände und Kuppeln ----------

const WANDFUSS: Pkt[] = [[-1400, 352], [-500, 352], [0, 352], [150, 350], [226, 345], [290, 335], [345, 314], [405, 274], [470, 210], [540, 154], [620, 130], [720, 124], [812, 126]];
const KUPPEL: [number, number, number, number, number, number][] = [[812, 1238, 1025, 156, 182, 166], [1345, 1772, 1556, 236, 203, 292]];
const RECHTS: Pkt[] = [[1766, 318], [1784, 352], [1816, 380], [1868, 400], [1950, 410], [2060, 410], [2300, 398], [2700, 392], [3400, 392]];

/** Blaugrüne Hallenwand oben, zwei Glaskuppeln und die Panzerplatten rechts. */
export function waende(m: Maler): void {
  const c = m.c, OBEN = -900;
  inVorlage(c, () => {
    // ---- linke Wand
    const L: Pkt[] = [[-1400, OBEN], ...WANDFUSS, [812, OBEN]];
    for (const [w, a] of [[64, 0.1], [40, 0.13], [22, 0.2]] as const) { zug(c, WANDFUSS, false); c.lineWidth = w; c.strokeStyle = alpha("#2A2038", a); c.stroke(); }
    zug(c, WANDFUSS.map(([x, y]) => [x, y + 7] as Pkt), false); c.lineWidth = 20; c.strokeStyle = "#7E7B94"; c.stroke(); zug(c, WANDFUSS.map(([x, y]) => [x, y + 2] as Pkt), false); c.lineWidth = 17; c.strokeStyle = "#C3C2D4"; c.stroke(); zug(c, WANDFUSS.map(([x, y]) => [x, y - 2] as Pkt), false); c.lineWidth = 4; c.strokeStyle = "#E6E5F0"; c.stroke();
    const g = c.createLinearGradient(-200, 0, 812, 60); g.addColorStop(0, "#0D4C80"); g.addColorStop(0.45, "#0B668E"); g.addColorStop(0.75, "#0A7F93"); g.addColorStop(1, "#0C8C9A");
    zug(c, L.map(([x, y]) => [x, y - 4] as Pkt)); c.fillStyle = g; c.fill(); c.save(); c.clip();
    const u = c.createLinearGradient(0, -260, 0, 340); u.addColorStop(0, "rgba(6,22,50,0.5)"); u.addColorStop(0.5, "rgba(6,22,50,0.06)"); u.addColorStop(1, "rgba(4,24,52,0.34)"); c.fillStyle = u; c.fillRect(-1400, OBEN, 2300, 1400);
    // Plattenfugen mit Nieten, Bullaugen und ein dickes Sammelrohr weiter oben
    for (let i = 0; i < 12; i++) { const x = -1240 + i * 178; linie(c, [[x, OBEN], [x + 6, 360]], "rgba(4,30,54,0.5)", 5); linie(c, [[x + 4, OBEN], [x + 10, 360]], "rgba(120,214,226,0.24)", 2.4); if (m.fein) for (let k = 0; k < 9; k++) niete(c, x + 20, -300 + k * 68, 4.4, "#2E93A8"); }
    for (const y of [-196, 92]) { linie(c, [[-1400, y], [812, y]], "rgba(4,30,54,0.38)", 5); linie(c, [[-1400, y + 4], [812, y + 4]], "rgba(120,214,226,0.2)", 2.4); }
    for (let i = 0; i < 6; i++) { const x = -1010 + i * 356, y = -290; kreis(c, x, y, 62, "#7E8A98", 5, TIEF); kreis(c, x, y, 46, c.createLinearGradient(0, 0, 1, 1), 0); const q = c.createLinearGradient(x - 40, y - 40, x + 40, y + 40); q.addColorStop(0, "#BDF2F2"); q.addColorStop(0.5, "#5CC2D0"); q.addColorStop(1, "#1F7C98"); kreis(c, x, y, 45, q, 4, TIEF); linie(c, [[x - 24, y + 18], [x + 12, y - 26]], "rgba(255,255,255,0.6)", 9); for (let k = 0; k < 8; k++) niete(c, x + Math.cos(k * 0.785) * 54, y + Math.sin(k * 0.785) * 54, 3.6, "#B4BECA"); }
    wandrohr(c, [[-1400, -104], [-420, -104], [-120, -104], [640, -104], [700, -130], [716, -200], [716, OBEN]], 46, "#8A8794", [[-900, -104, 0], [-330, -104, 0], [250, -104, 0], [560, -104, 0], [716, -300, 1.57]]);
    // Magenta Schlauch in weiten Bögen
    for (const [d, f] of [[0, "#7E1E56"], [-3, "#B5336F"], [-6, "#D65A8E"]] as const) { c.beginPath(); c.moveTo(-1400, 210 + d); c.bezierCurveTo(-700, 90 + d, -360, 230 + d, -80, 60 + d); c.bezierCurveTo(60, -30 + d, 240, 62 + d, 330, 54 + d); c.bezierCurveTo(440, 44 + d, 520, 6 + d, 590, -80 + d); c.lineWidth = d ? (d === -3 ? 13 : 4) : 19; c.strokeStyle = f; c.stroke(); }
    // Saftexplosion an der Wand und das Schild „keine Ballons“
    saftstern(c, 590, 62, 92, "#E58A34"); saftstern(c, 590, 66, 46, "#F7B25C");
    kreis(c, 726, 70, 35, "#F3F0EA", 9, "#D33A34"); kreis(c, 724, 64, 13, "#E8483E", 0, K0, 15); fuell(c, [[720, 79], [728, 79], [727, 84], [721, 84]], "#B92E28", 0); linie(c, [[702, 46], [750, 94]], "#D33A34", 8);
    c.restore();
    // ---- Glaskuppeln
    KUPPEL.forEach((k, i) => kuppel(c, k, i, OBEN, m.fein));
    // Pfeiler zwischen den Kuppeln
    const p = c.createLinearGradient(1238, 0, 1345, 0); p.addColorStop(0, "#0A6478"); p.addColorStop(0.35, "#14909E"); p.addColorStop(1, "#0A5E72"); c.fillStyle = p; c.fillRect(1236, OBEN, 112, 1090); linie(c, [[1238, OBEN], [1238, 176]], "#BFC4CC", 7); linie(c, [[1345, OBEN], [1345, 190]], "#BFC4CC", 7); saftstern(c, 1288, 84, 44, "#D98A3C");
    if (m.fein) for (let y = -330; y < 60; y += 62) { niete(c, 1258, y, 4, "#2FA0B0"); niete(c, 1325, y, 4, "#2FA0B0"); }
    // ---- rechte Wand mit Panzerplatten
    for (const [w, a] of [[60, 0.12], [34, 0.18]] as const) { zug(c, RECHTS.map(([x, y]) => [x, y + 10] as Pkt), false); c.lineWidth = w; c.strokeStyle = alpha("#15300A", a); c.stroke(); }
    zug(c, RECHTS.map(([x, y]) => [x, y + 8] as Pkt), false); c.lineWidth = 24; c.strokeStyle = "#8A93A0"; c.stroke(); zug(c, RECHTS, false); c.lineWidth = 20; c.strokeStyle = "#D5DAE0"; c.stroke();
    const R: Pkt[] = [[1766, OBEN], ...RECHTS.map(([x, y]) => [x + 6, y - 8] as Pkt), [3400, OBEN]], h = c.createLinearGradient(1766, 0, 2200, 200); h.addColorStop(0, "#086A80"); h.addColorStop(0.4, "#0A8195"); h.addColorStop(1, "#086076");
    zug(c, R); c.fillStyle = h; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 9; i++) { const x = 1796 + i * 190; linie(c, [[x, OBEN], [x, 420]], "rgba(4,34,48,0.5)", 5); linie(c, [[x + 4, OBEN], [x + 4, 420]], "rgba(130,226,236,0.22)", 2.4); if (m.fein) for (let k = 0; k < 11; k++) niete(c, x + 17, -360 + k * 66, 4, "#2A9CB0"); }
    for (const y of [-286, 58]) { linie(c, [[1766, y], [3400, y]], "rgba(4,34,48,0.4)", 5); linie(c, [[1766, y + 4], [3400, y + 4]], "rgba(130,226,236,0.2)", 2.4); }
    wandrohr(c, [[3400, -330], [2480, -330], [2110, -330], [1840, -330], [1812, -350], [1806, -420], [1806, OBEN]], 40, "#8A8794", [[2460, -330, 0], [2130, -330, 0], [1900, -330, 0], [2900, -330, 0]]);
    for (let i = 0; i < 2; i++) { const x = 2700 + i * 330, y = 130; rrundeck(c, x, y, 190, 120, 12); c.fillStyle = "#083C4E"; c.fill(); c.strokeStyle = "#0A5A70"; c.lineWidth = 7; c.stroke(); for (let k = 0; k < 6; k++) linie(c, [[x + 16, y + 18 + k * 17], [x + 174, y + 18 + k * 17]], "#1E8298", 7); }
    platte(c, [[1818, 86], [1990, 70], [2010, 120], [1985, 158], [1900, 192], [1866, 190], [1812, 128]], "#E2561F", [[1838, 112], [1966, 112], [1886, 172]]);
    platte(c, [[1812, 186], [1900, 200], [1990, 172], [2110, 190], [2120, 322], [2050, 340], [1900, 336], [1836, 306]], "#38AEC2", [[1838, 212], [2086, 214], [1884, 318], [2090, 306]]);
    platte(c, [[2160, 40], [2330, 54], [2340, 300], [2190, 320]], "#E2561F", [[2184, 66], [2312, 78], [2212, 292], [2318, 280]]); platte(c, [[2390, 90], [2620, 60], [2640, 330], [2400, 318]], "#38AEC2", [[2414, 114], [2600, 90], [2420, 296], [2618, 304]]);
    platte(c, [[1810, -240], [2080, -260], [2110, 20], [1990, 42], [1816, 46]], "#38AEC2", [[1836, -214], [2056, -232], [2080, 0], [1842, 22]]); platte(c, [[2170, -300], [2420, -290], [2400, 0], [2180, 6]], "#E2561F", [[2196, -274], [2396, -264], [2378, -24], [2204, -20]]);
    c.restore();
    // Verrußte Ecke: hier ist etwas explodiert
    russ(c, 1842, 356, 120, 77, 0.92); russ(c, 1842, 360, 62, 78, 0.9);
  });
}
const K0 = "#20160F";
function platte(c: Ctx, p: Pkt[], f: string, n: [number, number][]): void { rund(c, p.map(([x, y]) => [x + 3, y + 10] as Pkt), 18); c.fillStyle = "rgba(4,30,44,0.5)"; c.fill(); rund(c, p, 18); c.fillStyle = shade(f, -0.35); c.fill(); rund(c, p.map(([x, y]) => [x - 1, y - 5] as Pkt), 18); const g = c.createLinearGradient(p[0][0], p[0][1], p[0][0] + 120, p[0][1] + 190); g.addColorStop(0, shade(f, 0.18)); g.addColorStop(1, shade(f, -0.1)); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#FFFFFF", 0.3); c.lineWidth = 3; c.stroke(); c.save(); c.clip(); { const z = wuerfel(Math.round(p[0][0] * 3 + p[0][1])), X = p[0][0], Y = p[0][1]; for (let i = 0; i < 9; i++) { const a = X + z() * 260, b = Y + z() * 260, l = 14 + z() * 46; linie(c, [[a, b], [a + l, b - l * 0.5]], i % 2 ? alpha("#FFFFFF", 0.3) : alpha(shade(f, -0.6), 0.32), 2.4); } fuell(c, [[X + 60, Y - 40], [X + 120, Y - 40], [X - 60, Y + 330], [X - 120, Y + 330]], "rgba(255,255,255,0.1)", 0); } c.restore(); for (const [x, y] of n) { oval(c, x + 2, y + 4, 13, 10, 0.3); c.fillStyle = shade(f, -0.5); c.fill(); oval(c, x, y, 12, 9, 0.3); c.fillStyle = "#C2CBD2"; c.fill(); oval(c, x - 3, y - 2, 5, 3, 0.3); c.fillStyle = "#FFFFFF"; c.fill(); } }
function saftstern(c: Ctx, x: number, y: number, g: number, f: string): void { const r = wuerfel(Math.round(x * 3 + g)), P: Pkt[] = []; for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283, d = i % 2 ? g * (0.36 + r() * 0.1) : g * (0.7 + r() * 0.5); P.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.72]); } zug(c, P); c.fillStyle = f; c.fill(); }
/** Rußstern: gezackter Brandfleck mit weichem Rand. */
export function russ(c: Ctx, x: number, y: number, g: number, seed: number, a = 0.6): void {
  for (const [q, b] of [[1.2, 0.16], [1, 0.42], [0.6, 0.42]] as const) { const r = wuerfel(seed), P: Pkt[] = [], n = 8 + Math.floor(r() * 2); for (let i = 0; i < n; i++) { const w = (i / n) * 6.283 + r() * 0.4, l = g * q * (0.62 + r() * 0.55); P.push([x + Math.cos(w) * l, y + Math.sin(w) * l * 0.82]); const v = w + 3.1416 / n, k = g * q * (0.36 + r() * 0.12); P.push([x + Math.cos(v) * k, y + Math.sin(v) * k * 0.82]); } zug(c, P); c.fillStyle = alpha("#2F2C38", a * b); c.fill(); }
  const k = c.createRadialGradient(x, y, 0, x, y, g * 0.5); k.addColorStop(0, alpha("#1E1B26", a * 0.55)); k.addColorStop(1, alpha("#1E1B26", 0)); c.fillStyle = k; c.fillRect(x - g, y - g, g * 2, g * 2);
}
export function wandrohr(c: Ctx, p: Pkt[], b: number, f: string, fl: [number, number, number][]): void {
  const z = (w: number, s: string, dx = 0, dy = 0): void => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.lineWidth = w; c.strokeStyle = s; c.stroke(); };
  z(b * 1.1, "rgba(4,16,34,0.4)", 4, 16); z(b + 5, TIEF); z(b, shade(f, -0.36)); z(b * 0.78, shade(f, -0.12), -1, -3); z(b * 0.48, f, -2, -7); z(b * 0.18, shade(f, 0.4), -3, -12);
  for (const [x, y, a] of fl) { c.save(); c.translate(x, y); c.rotate(a); rrundeck(c, -13, -b * 0.66, 26, b * 1.32, 4); c.fillStyle = senk(c, -b * 0.66, b * 0.66, f, 0.35, 0.45); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); c.restore(); }
}
/** Glaskuppel: Scheiben zwischen hellen Streben rund um eine halbrunde Nische. */
function kuppel(c: Ctx, [x0, x1, cx, cy, rx, ry]: [number, number, number, number, number, number], nr: number, oben: number, fein: boolean): void {
  const form = (): void => { c.beginPath(); c.moveTo(x0, cy); c.lineTo(x0, oben); c.lineTo(x1, oben); c.lineTo(x1, cy); c.lineTo(cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, true); c.closePath(); };
  c.save(); form(); const g = c.createLinearGradient(x0, -300, x1, cy); g.addColorStop(0, "#9FE6EA"); g.addColorStop(0.35, "#6CCBD8"); g.addColorStop(0.7, "#9BE8E8"); g.addColorStop(1, "#4FB4C6"); c.fillStyle = g; c.fill(); c.clip();
  // Himmel mit Wölkchen hinter dem Glas
  const r = wuerfel(91 + nr * 17); for (let i = 0; i < 9; i++) { const x = x0 + r() * (x1 - x0), y = -60 - r() * 480, q = 30 + r() * 40; for (const [a, b, s] of [[0, 0, 1], [0.9, 0.2, 0.7], [-0.9, 0.25, 0.6]] as const) { oval(c, x + a * q, y + b * q, q * s, q * s * 0.6); c.fillStyle = "rgba(255,255,255,0.34)"; c.fill(); } }
  for (let i = 0; i < 9; i++) { const x = x0 - 60 + i * 74; fuell(c, [[x, oben], [x + 26, oben], [x - 150 + 26, cy], [x - 150, cy]], "rgba(255,255,255,0.13)", 0); }
  // Streben
  for (const [w, f, d] of [[13, "#7F8C9C", 2], [9, "#C9D0D8", 0], [3, "#F2F6F8", -2]] as const) {
    c.lineWidth = w; c.strokeStyle = f;
    for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; c.beginPath(); c.moveTo(cx + Math.cos(a) * rx * 0.95 + d, cy + Math.sin(a) * ry * 0.95 + d); c.lineTo(cx + Math.cos(a) * rx * 5 + d, cy + Math.sin(a) * ry * 5 + d); c.stroke(); }
    for (const q of [1.34, 1.84, 2.5, 3.4]) { c.beginPath(); c.ellipse(cx + d, cy + d, rx * q, ry * q, 0, Math.PI, 0); c.stroke(); }
  }
  c.restore();
  // Sockel, auf dem das Glas steht
  for (const [w, f, d] of [[30, "rgba(30,26,48,0.2)", 12], [20, "#8C8EA0", 4], [16, "#C4C7D2", 0], [4, "#ECEEF4", -5]] as const) { c.beginPath(); c.moveTo(cx - rx, cy + 26 + d); c.lineTo(cx - rx, cy + d); c.ellipse(cx, cy + d, rx, ry, 0, Math.PI, 0); c.lineTo(cx + rx, cy + 26 + d); c.lineWidth = w; c.strokeStyle = f; c.lineCap = "butt"; c.stroke(); } c.lineCap = "round";
  if (fein) for (let i = 1; i < 12; i++) { const a = Math.PI + (i / 12) * Math.PI; niete(c, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 3, "#D5D8E0"); }
}

// ---------- Kessel und Tanks ----------

export const KESSEL: Pkt = J(1302, 733), KLEIN: Pkt = J(1283, 184);
/** Der große Saftkessel: dicker Ring mit vier türkisen Platten, in der Mitte der Saft (dort stehen die Boote). */
export function saftkessel(m: Maler, w: readonly Pkt[]): void {
  const c = m.c, [x, y] = KESSEL, A = 129, B = 101, I = 101, E = 78, H = 20, teil = (a: number, e: number, ax: number, ay: number, ix: number, iy: number, d: number): void => { c.beginPath(); c.ellipse(x, y + d, ax, ay, 0, a, e); c.ellipse(x, y + d, ix, iy, 0, e, a, true); c.closePath(); };
  bodenSchatten(c, x + 8, y + 26, 176, 142, 0.5, "#2A2236");
  // Außenwand unten
  c.beginPath(); c.ellipse(x, y + H, A, B, 0, 0, Math.PI); c.lineTo(x - A, y); c.ellipse(x, y, A, B, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = walze(c, x - A, x + A, "#8B9098", 0.2, 0.35); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke();
  for (const q of [0.5, 0.95, 1.57, 2.19, 2.64]) linie(c, [[x + Math.cos(q) * A, y + Math.sin(q) * B], [x + Math.cos(q) * A, y + Math.sin(q) * B + H]], "rgba(40,38,52,0.4)", 1.8);
  // Ring
  oval(c, x, y, A, B); const g = c.createLinearGradient(x - A, y - B, x + A, y + B); g.addColorStop(0, "#C6C9CC"); g.addColorStop(0.5, "#AEB1B5"); g.addColorStop(1, "#9A9EA4"); c.fillStyle = g; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.2; c.stroke();
  oval(c, x, y, A - 5, B - 4); c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 2; c.stroke();
  // Innenwand und Saft
  oval(c, x, y, I + 3, E + 3); c.fillStyle = "#6F747C"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2; c.stroke(); oval(c, x, y + 4, I + 1, E); c.fillStyle = "#8A8F96"; c.fill();
  c.save(); zug(c, w); c.clip(); const s = c.createRadialGradient(x - 20, y - 26, 10, x, y, 106); s.addColorStop(0, "#FFB14E"); s.addColorStop(0.5, "#FFA038"); s.addColorStop(0.85, "#FB8A22"); s.addColorStop(1, "#E8721A"); c.fillStyle = s; c.fillRect(x - 120, y - 100, 240, 200);
  c.beginPath(); c.ellipse(x, y + 10, I, E, 0, Math.PI, 0); c.ellipse(x, y - 4, I + 6, E + 8, 0, 0, Math.PI, true); c.closePath(); c.fillStyle = "rgba(150,58,8,0.3)"; c.fill();
  const r = wuerfel(373); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()), q = 2 + r() * 5; oval(c, x + Math.cos(a) * d * I, y + Math.sin(a) * d * E, q * 2, q * 0.5); c.fillStyle = r() > 0.5 ? "rgba(255,214,120,0.34)" : "rgba(222,104,20,0.28)"; c.fill(); }
  c.restore();
  // Schaumrand und Fruchtfleisch
  for (let i = 0; i < 60; i++) { const z = wuerfel(900 + i * 7), a = (i / 60) * 6.283, q = 3.4 + z() * 3; oval(c, x + Math.cos(a) * (I - 3), y + Math.sin(a) * (E - 2), q, q * 0.7); c.fillStyle = z() > 0.5 ? "#FFBE5E" : "#FFAE46"; c.fill(); }
  // vier türkise Platten, etwas höher als der Ring
  for (const a of [0.5, 2.0, 3.64, 5.14]) { const e = a + 0.64, v = a < 3; teil(a, e, A + 4, B + 4, I - 1, E - 1, v ? 10 : 5); c.fillStyle = "#0E6E84"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2; c.stroke(); teil(a, e, A + 4, B + 4, I - 1, E - 1, -3); const q = c.createLinearGradient(x, y - B, x, y + B); q.addColorStop(0, "#39BBD0"); q.addColorStop(1, "#1FA0BA"); c.fillStyle = q; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2; c.stroke(); teil(a + 0.03, e - 0.03, A + 1, B + 1, I + 3, E + 3, -3); c.strokeStyle = "rgba(190,246,252,0.6)"; c.lineWidth = 1.8; c.stroke(); for (const t of [a + 0.09, e - 0.09]) niete(c, x + Math.cos(t) * (A - 12), y + Math.sin(t) * (B - 10) - 3, 2.4, "#7FD8E6"); }
  for (const [a, q, n] of [[3.95, 7, 1], [5.5, 5, 2], [0.05, 7, 3], [1.72, 8, 4], [2.5, 4, 5], [3.1, 4, 6], [0.95, 4, 7]] as const) spritzer(c, x + Math.cos(a) * 116, y + Math.sin(a) * 90 - 1, q, wuerfel(n * 31));
  // Anzeige vorn
  for (const [d, f] of [[14, "#6FBF3E"], [34, "#EF5A48"]] as const) { oval(c, x + d, y + B + 11, 8, 3.8); c.fillStyle = TIEF; c.fill(); oval(c, x + d, y + B + 10.4, 6.6, 2.8); c.fillStyle = f; c.fill(); }
  rrundeck(c, x - 42, y + B + 5, 34, 11, 3); c.fillStyle = "#3E4450"; c.fill(); for (let i = 0; i < 4; i++) linie(c, [[x - 37 + i * 8, y + B + 8], [x - 37 + i * 8, y + B + 13]], "#8E96A2", 2);
}
/** Kleiner Kessel oben: Zinnen aus türkisen und grauen Platten, im Saft dreht sich ein Strudel. */
export function kleinkessel(c: Ctx): void {
  const [x, y] = KLEIN, R = 60, B = 46, H = 56;
  bodenSchatten(c, x + 8, y + H + 14, 92, 58, 0.5, "#22301A");
  const wand = (h0: number, h1: number, r0: number, r1: number, f: string): void => { c.beginPath(); c.moveTo(x - r1, y + h1); c.lineTo(x - r0, y + h0); c.ellipse(x, y + h0, r0, B * (r0 / R), 0, Math.PI, 0, true); c.lineTo(x + r1, y + h1); c.ellipse(x, y + h1, r1, B * (r1 / R), 0, 0, Math.PI); c.closePath(); c.fillStyle = walze(c, x - r1, x + r1, f, 0.22, 0.45); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.2; c.stroke(); };
  wand(24, H, 63, 67, "#147E94"); wand(0, 28, 60, 64, "#8E949C"); oval(c, x, y + 4, R, B); c.fillStyle = "#565C66"; c.fill();
  // Schriftzug-Klecks und Anschluss
  c.beginPath(); c.ellipse(x + 10, y + H + 31, 27, 8, -0.16, 0, 6.3); c.fillStyle = "#E0587E"; c.fill(); c.strokeStyle = "#8E1E46"; c.lineWidth = 1.8; c.stroke(); linie(c, [[x - 6, y + H + 33], [x + 26, y + H + 28]], "#FFB6C8", 2.4);
  kasten(c, x - 76, y + 30, 15, 26, senk(c, y + 30, y + 56, "#8E949C", 0.2, 0.3), 2, TIEF);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 0.3, e = a + 0.56, t = i % 2 === 0, d = t ? -9 : -3; c.beginPath(); c.ellipse(x, y + 8, R + 2, B + 2, 0, a, e); c.ellipse(x, y + 8, 42, 32, 0, e, a, true); c.closePath(); c.fillStyle = t ? "#0E6478" : "#6C727C"; c.fill(); c.beginPath(); c.ellipse(x, y + d, R + 2, B + 2, 0, a, e); c.ellipse(x, y + d, 42, 32, 0, e, a, true); c.closePath(); c.fillStyle = t ? mix("#2FB2C8", "#1B98B0", i / 10) : "#B3B7BC"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 1.8; c.stroke(); }
  oval(c, x, y + 2, 42, 32); c.fillStyle = "#7A4A20"; c.fill(); const g = c.createRadialGradient(x - 8, y - 6, 3, x, y + 3, 42); g.addColorStop(0, "#FFC062"); g.addColorStop(1, "#F58A1E"); oval(c, x, y + 5, 39, 28.5); c.fillStyle = g; c.fill();
}
/** Großer Lagertank: türkiser Deckel, Sichtfenster mit Saft, zwei Lampen. (x, y) = Mitte des Deckels. */
export function tank(c: Ctx, x: number, y: number, rx: number, ry: number, h: number, v: number): void {
  const d = ry * 0.26, b = rx * 0.95, by = ry * 0.9;
  bodenSchatten(c, x + 14, y + h + 8, rx * 1.35, ry * 1.25, 0.5, "#2A2236");
  c.beginPath(); c.moveTo(x - b, y); c.lineTo(x - b, y + h); c.ellipse(x, y + h, b, by, 0, Math.PI, 0, true); c.lineTo(x + b, y); c.closePath(); c.fillStyle = walze(c, x - b, x + b, "#7E9094", 0.2, 0.42); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke();
  c.save(); c.clip();
  c.beginPath(); c.moveTo(x - b, y + h - 2); c.ellipse(x, y + h - 2, b, by, 0, Math.PI, 0, true); c.lineTo(x + b, y + h + 90); c.lineTo(x - b, y + h + 90); c.closePath(); c.fillStyle = "#0F6E84"; c.fill();
  // heller Streifen links, Sichtfenster rechts
  const fenster = (a: number, e: number, f: string | CanvasGradient, hh: number): void => { const P: Pkt[] = []; for (let i = 0; i <= 8; i++) { const w = a + ((e - a) * i) / 8; P.push([x + Math.cos(w) * b, y + d + 14 + Math.sin(w) * by]); } for (let i = 8; i >= 0; i--) { const w = a + ((e - a) * i) / 8; P.push([x + Math.cos(w) * b, y + d + 14 + hh + Math.sin(w) * by]); } rund(c, P, 7); c.fillStyle = f; c.fill(); };
  fenster(2.1, 2.75, "rgba(214,228,230,0.45)", h * 0.62); fenster(0.22, 1.42, "#3A4A4E", h * 0.72); const g = c.createLinearGradient(x, y + by * 0.5, x + b, y + by + h); g.addColorStop(0, "#FFB648"); g.addColorStop(0.6, "#FF9A26"); g.addColorStop(1, "#F07E14"); fenster(0.27, 1.37, g, h * 0.66);
  fenster(0.98, 1.06, "rgba(255,236,180,0.55)", h * 0.5); { const z = wuerfel(v * 41 + 3); for (let i = 0; i < 16; i++) { const w = 0.34 + z() * 0.96, q = 1.4 + z() * 2.6; oval(c, x + Math.cos(w) * b, y + d + 20 + Math.sin(w) * by + z() * h * 0.56, q, q); c.fillStyle = z() > 0.4 ? "rgba(255,232,160,0.8)" : "rgba(214,92,10,0.45)"; c.fill(); } }
  c.restore();
  for (const [k, f] of [[0, "#E8503E"], [1, "#77B83A"]] as const) { oval(c, x - b * 0.1, y + by + d + 24 + k * 15, 9, 5); c.fillStyle = TIEF; c.fill(); oval(c, x - b * 0.1, y + by + d + 23 + k * 15, 7.4, 3.8); c.fillStyle = f; c.fill(); }
  // Deckel
  c.beginPath(); c.ellipse(x, y + d, rx, ry, 0, 0, Math.PI); c.lineTo(x - rx, y); c.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = walze(c, x - rx, x + rx, "#0F7C94", 0.24, 0.4); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke();
  for (let i = 1; i < 11; i++) { const a = (i / 11) * Math.PI; linie(c, [[x + Math.cos(a) * rx, y + Math.sin(a) * ry + 3], [x + Math.cos(a) * rx, y + Math.sin(a) * ry + d - 2]], "rgba(6,60,76,0.5)", 1.8); }
  oval(c, x, y, rx, ry); const q = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, rx * 0.1, x, y, rx * 1.05); q.addColorStop(0, "#45B8CC"); q.addColorStop(0.7, "#2BA2B8"); q.addColorStop(1, "#1C90A8"); c.fillStyle = q; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.2; c.stroke();
  oval(c, x, y, rx * 0.91, ry * 0.9); c.strokeStyle = "rgba(160,236,246,0.6)"; c.lineWidth = 3; c.stroke(); oval(c, x, y + 1.6, rx * 0.88, ry * 0.87); c.strokeStyle = "rgba(8,84,104,0.45)"; c.lineWidth = 2; c.stroke();
  // Luke und Handrad auf dem Deckel
  const X = x + rx * 0.1, Y = y - ry * 0.06, u = rx * 0.25; oval(c, X + 2, Y + 5, u, u * 0.78); c.fillStyle = "rgba(6,62,80,0.5)"; c.fill(); oval(c, X, Y, u, u * 0.78); c.fillStyle = "#1F8EA6"; c.fill(); c.strokeStyle = "#0B5468"; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 3; i++) { const a = i * 1.047 + v; linie(c, [[X - Math.cos(a) * u * 0.62, Y - Math.sin(a) * u * 0.48], [X + Math.cos(a) * u * 0.62, Y + Math.sin(a) * u * 0.48]], "#C9CFD6", 3.4); } oval(c, X, Y - 1, u * 0.64, u * 0.5); c.strokeStyle = TIEF; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = "#E2533F"; c.lineWidth = 3.2; c.stroke(); kreis(c, X, Y - 1, 3.4, "#D8DCE0", 1.2, TIEF);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; niete(c, x + Math.cos(a) * rx * 0.955, y + Math.sin(a) * ry * 0.95, 1.9, "#67C6D6"); }
}

// ---------- Möbel ----------

const SKIZZE = "#CF3568";
/** Kleine Skizzen in Rosa: 0 Ballon, 1 Zahnrad, 2 Orange mit Pfeil, 3 Presse. `g` = Größe. */
export function skizze(c: Ctx, art: number, x: number, y: number, g: number, lw = g * 0.09): void {
  c.save(); c.translate(x, y); c.strokeStyle = SKIZZE; c.fillStyle = SKIZZE; c.lineWidth = lw; c.lineCap = c.lineJoin = "round"; const z = (...p: Pkt[]): void => { zug(c, p.map(([a, b]) => [a * g, b * g] as Pkt), false); c.stroke(); };
  if (art === 0) { oval(c, 0, -g * 0.16, g * 0.42, g * 0.5); c.stroke(); z([-0.08, 0.34], [0, 0.44], [0.08, 0.34]); z([0, 0.44], [0.06, 0.6], [-0.05, 0.74], [0.04, 0.9]); c.beginPath(); c.arc(-g * 0.1, -g * 0.28, g * 0.2, 3.3, 4.4); c.stroke(); z([0.62, -0.4], [0.86, -0.56]); z([0.66, -0.12], [0.94, -0.14]); z([0.6, 0.16], [0.84, 0.3]); }
  else if (art === 1) { c.beginPath(); for (let i = 0; i < 8; i++) for (const [q, R] of [[-0.24, 0.42], [-0.16, 0.6], [0.16, 0.6], [0.24, 0.42]] as const) { const a = ((i + q) / 8) * 6.283; c.lineTo(Math.cos(a) * R * g, Math.sin(a) * R * g); } c.closePath(); c.stroke(); oval(c, 0, 0, g * 0.18, g * 0.18); c.stroke(); c.beginPath(); c.arc(0, 0, g * 0.84, -0.6, 0.5); c.stroke(); z([0.62, 0.34], [0.74, 0.42], [0.86, 0.28]); z([-0.96, -0.1], [-0.84, 0.02], [-0.94, 0.12], [-0.82, 0.22]); }
  else if (art === 2) { oval(c, -g * 0.22, -g * 0.1, g * 0.4, g * 0.38); c.stroke(); for (let i = 0; i < 6; i++) { const a = i * 1.047; z([-0.22, -0.1], [-0.22 + Math.cos(a) * 0.3, -0.1 + Math.sin(a) * 0.28]); } c.beginPath(); c.moveTo(g * 0.24, -g * 0.36); c.bezierCurveTo(g * 0.6, -g * 0.7, g * 0.9, -g * 0.1, g * 0.6, g * 0.3); c.stroke(); z([0.44, 0.16], [0.58, 0.34], [0.78, 0.22]); z([-0.5, 0.5], [-0.34, 0.42], [-0.2, 0.52], [-0.04, 0.44]); z([0.1, 0.56], [0.1, 0.6]); }
  else { z([-0.4, 0.6], [0.4, 0.6]); z([-0.3, 0.6], [-0.3, 0.1], [0.3, 0.1], [0.3, 0.6]); oval(c, 0, -g * 0.12, g * 0.32, g * 0.2); c.stroke(); z([0, -0.3], [0, -0.7], [0.46, -0.84]); oval(c, 0, g * 0.34, g * 0.12, g * 0.12); c.stroke(); z([0.56, 0.2], [0.84, 0.2]); z([0.56, 0.4], [0.76, 0.4]); }
  c.restore();
}
/** Hingeworfenes Skizzenblatt. */
export function blattpapier(c: Ctx, x: number, y: number, g: number, a: number, art: number): void {
  c.save(); c.translate(x, y); c.scale(1, 0.78); c.rotate(a); rrundeck(c, -g + 3, -g * 0.8 + 5, g * 2, g * 1.6, 5); c.fillStyle = "rgba(38,30,52,0.3)"; c.fill(); rrundeck(c, -g, -g * 0.8, g * 2, g * 1.6, 5); const q = c.createLinearGradient(-g, -g, g, g); q.addColorStop(0, "#FFFFFF"); q.addColorStop(1, "#D9E4E2"); c.fillStyle = q; c.fill(); c.strokeStyle = "rgba(90,98,110,0.6)"; c.lineWidth = 1.2; c.stroke();
  fuell(c, [[g, g * 0.8 - 11], [g - 11, g * 0.8], [g - 10, g * 0.8 - 9]], "#B9C6C6", 0); skizze(c, art, -g * 0.05, 0, g * 0.8); c.restore();
}
/** Weiße Tafel auf Rollen. */
export function tafel(c: Ctx): void {
  inVorlage(c, () => {
    c.save(); c.translate(452, 338); c.rotate(-0.54); bodenSchatten(c, 0, 0, 168, 44, 0.5, "#2A2038"); c.restore();
    const fuss = (x: number, y: number, h: number): void => { for (const [a, b] of [[-30, -14], [30, 36]] as const) { oval(c, x + a, y + b + 14, 12, 10); c.fillStyle = "#33504F"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); } linie(c, [[x - 32, y - 14], [x + 32, y + 32]], TIEF, 20); linie(c, [[x - 32, y - 15], [x + 32, y + 31]], "#9DA1A6", 15); linie(c, [[x - 32, y - 19], [x + 32, y + 27]], "#C3C6CA", 5); kasten(c, x - 11, y - h, 22, h + 8, walze(c, x - 11, x + 11, "#9DA1A6", 0.3, 0.35), 3, TIEF); };
    fuss(540, 254, 126); fuss(331, 372, 102);
    const A: Pkt = [331, 230], B: Pkt = [526, 110], C: Pkt = [540, 214], D: Pkt = [348, 338];
    fuell(c, [[A[0], A[1]], [B[0], B[1]], [B[0] + 12, B[1] + 6], [C[0] + 10, C[1] + 8], [D[0] + 4, D[1] + 12], [D[0] - 8, D[1] + 4]], "#8B8F94", 3, TIEF); fuell(c, [A, B, C, D], "#BBBEC2", 3, TIEF);
    const t = (u: number, v: number): Pkt => { const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u; return [x0 + (x1 - x0) * v, y0 + (y1 - y0) * v]; };
    fuell(c, [t(0.07, 0.13), t(0.94, 0.13), t(0.94, 0.88), t(0.07, 0.88)], "#F2EFF0", 2, "#8C8F98"); fuell(c, [t(0.07, 0.13), t(0.5, 0.13), t(0.2, 0.88), t(0.07, 0.88)], "rgba(255,255,255,0.8)", 0);
    c.save(); c.transform((B[0] - A[0]) / 100, (B[1] - A[1]) / 100, (D[0] - A[0]) / 60, (D[1] - A[1]) / 60, A[0], A[1]); c.lineCap = "round";
    skizze(c, 0, 28, 34, 17, 1.5); skizze(c, 3, 57, 28, 14, 1.5); skizze(c, 2, 80, 38, 14, 1.5); c.strokeStyle = SKIZZE; c.lineWidth = 1.5; for (const [X, Y, l] of [[70, 14, 16], [70, 19, 11], [12, 14, 12], [44, 49, 18]] as const) { c.beginPath(); c.moveTo(X, Y); for (let i = 1; i <= 4; i++) c.lineTo(X + (l * i) / 4, Y + (i % 2 ? 1.6 : -0.6)); c.stroke(); } c.restore();
    // Ablage mit Stift
    fuell(c, [[D[0] - 4, D[1] + 2], [C[0] + 2, C[1] + 2], [C[0] + 16, C[1] + 20], [D[0] + 12, D[1] + 24]], "#C6C9CD", 3, TIEF); c.save(); c.translate(398, 312); c.rotate(-0.56); rrundeck(c, -28, -8, 56, 15, 6); c.fillStyle = "#F6F3F4"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.6; c.stroke(); rrundeck(c, 12, -8, 17, 15, 5); c.fillStyle = ROSA; c.fill(); c.stroke(); rrundeck(c, -28, -8, 9, 15, 4); c.fill(); c.stroke(); linie(c, [[-10, -1], [6, -1]], ROSA, 4); c.restore();
    for (const [x, y] of [[326, 262], [541, 132]] as const) { oval(c, x, y, 13, 16, 0.3); c.fillStyle = "#4A4F58"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); linie(c, [[x - 6, y - 6], [x + 6, y + 6]], "#8A909A", 4); }
  });
}
/** Werktisch mit Plänen, Saftglas, Orangenschnitzen und einer Handpresse. */
export function werktisch(c: Ctx): void {
  inVorlage(c, () => {
    bodenSchatten(c, 706, 258, 210, 62, 0.62, "#2A2038");
    fuell(c, [[596, 232], [800, 218], [800, 240], [596, 254]], "#4E686C", 3, TIEF); for (const [x, y] of [[576, 222], [788, 208]] as const) kasten(c, x, y, 24, 46, senk(c, y, y + 46, "#547277", 0.1, 0.4), 3, TIEF);
    rund(c, [[550, 128], [812, 108], [829, 218], [564, 242]], 18); c.fillStyle = "#7A4220"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke();
    const g = c.createLinearGradient(550, 100, 820, 230); g.addColorStop(0, "#C98250"); g.addColorStop(1, "#A9622F"); rund(c, [[549, 116], [811, 97], [829, 204], [563, 226]], 18); c.fillStyle = g; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); rund(c, [[559, 124], [803, 106], [818, 196], [572, 217]], 14); c.strokeStyle = "rgba(255,214,168,0.5)"; c.lineWidth = 3; c.stroke();
    const r = wuerfel(61); for (let i = 0; i < 12; i++) { const x = 575 + r() * 180, y = 124 + r() * 78, l = 30 + r() * 40; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 6, x + l, y - l * 0.07); c.strokeStyle = "rgba(96,48,16,0.3)"; c.lineWidth = 2; c.stroke(); }
    // Pläne
    for (const [x, y, a, q] of [[690, 168, -0.5, 30], [704, 176, -0.22, 34]] as const) { c.save(); c.translate(x, y); c.rotate(a); rrundeck(c, -q + 3, -q + 5, q * 2, q * 1.9, 4); c.fillStyle = "rgba(60,26,8,0.32)"; c.fill(); rrundeck(c, -q, -q, q * 2, q * 1.9, 4); c.fillStyle = "#F4F7F5"; c.fill(); c.strokeStyle = "rgba(90,98,110,0.7)"; c.lineWidth = 2; c.stroke(); skizze(c, 3, 0, 0, q * 0.8); c.restore(); }
    // Teller mit Schnitzen
    oval(c, 756, 176, 34, 27); c.fillStyle = "rgba(60,26,8,0.3)"; c.fill(); oval(c, 753, 169, 33, 27); c.fillStyle = "#FDFBF8"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); oval(c, 753, 169, 23, 18); c.fillStyle = "#DCD6DC"; c.fill();
    for (const [x, y, a] of [[742, 158, 0.4], [766, 166, 2], [746, 178, 4]] as const) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.arc(0, 0, 13, 0, Math.PI); c.closePath(); c.fillStyle = "#FFA32A"; c.fill(); c.strokeStyle = "#B4540A"; c.lineWidth = 2.6; c.stroke(); for (const q of [0.8, 1.57, 2.34]) linie(c, [[0, 1], [Math.cos(q) * 10, Math.sin(q) * 10]], "#FFE0A0", 2); c.restore(); }
    // Saftglas
    oval(c, 788, 146, 20, 11); c.fillStyle = "rgba(60,26,8,0.3)"; c.fill(); fuell(c, [[766, 108], [802, 108], [797, 142], [772, 142]], "rgba(240,250,250,0.85)", 3, TIEF); fuell(c, [[769, 122], [800, 122], [796, 139], [773, 139]], "#FFA22A", 0); oval(c, 784, 108, 18, 10); c.fillStyle = "#FFFFFF"; c.fill(); c.stroke(); oval(c, 784, 109, 13, 6.5); c.fillStyle = "#FFBE5C"; c.fill(); linie(c, [[788, 106], [798, 84]], ROSA, 5);
    orange(c, 800, 168, 11);
    // Handpresse
    oval(c, 636, 196, 46, 20); c.fillStyle = "rgba(60,26,8,0.34)"; c.fill(); fuell(c, [[598, 180], [672, 176], [680, 194], [594, 198]], TUERKIS, 3, TIEF); kasten(c, 612, 118, 14, 64, walze(c, 612, 626, "#A3A6AB"), 3, TIEF); fuell(c, [[622, 150], [668, 148], [660, 178], [630, 178]], "#F6C62E", 3, TIEF); oval(c, 645, 149, 23, 9); c.fillStyle = "#FFB24A"; c.fill(); c.stroke(); c.beginPath(); c.arc(645, 138, 21, Math.PI, 0); c.closePath(); c.fillStyle = "#D43C74"; c.fill(); c.strokeStyle = TIEF; c.stroke(); linie(c, [[636, 122], [628, 130]], "rgba(255,200,216,0.8)", 5); linie(c, [[619, 116], [645, 112], [690, 92]], TIEF, 11); linie(c, [[619, 116], [645, 112], [690, 92]], "#C4C8CC", 6); kreis(c, 692, 91, 9, "#D43C74", 3, TIEF);
  });
}
/** Runder gelber Teppich mit Sonnenstrahlen und Fransen. */
export function teppich(c: Ctx): void {
  inVorlage(c, () => {
    const x = 1026, y = 166, A = 146, B = 116; oval(c, x + 4, y + 12, A + 6, B + 4); c.fillStyle = "rgba(40,30,50,0.24)"; c.fill();
    for (let i = 0; i < 44; i++) { const a = (i / 44) * 6.283; linie(c, [[x + Math.cos(a) * (A - 4), y + Math.sin(a) * (B - 4)], [x + Math.cos(a + 0.02) * (A + 9), y + Math.sin(a + 0.02) * (B + 9) + 2]], "#C98E12", 5); }
    oval(c, x, y + 5, A, B); c.fillStyle = "#BE8A10"; c.fill(); const g = c.createRadialGradient(x - 30, y - 30, 20, x, y, A); g.addColorStop(0, "#F7D24A"); g.addColorStop(0.7, "#EBBE2C"); g.addColorStop(1, "#DDAA1C"); oval(c, x, y, A, B); c.fillStyle = g; c.fill();
    const s = (n: number, r0: number, r1: number, f: string): void => { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 6.283 + 0.13, r = i % 2 ? r0 : r1; c.lineTo(x + Math.cos(a) * A * r, y + Math.sin(a) * B * r); } c.closePath(); c.fillStyle = f; c.fill(); };
    s(14, 0.62, 0.86, "rgba(255,226,112,0.75)"); oval(c, x, y, A * 0.56, B * 0.56); c.fillStyle = "#E4B424"; c.fill(); oval(c, x, y, A * 0.5, B * 0.5); c.fillStyle = "#F6D048"; c.fill(); s(9, 0.18, 0.4, "rgba(222,160,22,0.55)"); oval(c, x, y, A * 0.2, B * 0.2); c.fillStyle = "#FFE684"; c.fill(); oval(c, x, y, A * 0.94, B * 0.93); c.strokeStyle = "rgba(190,132,12,0.7)"; c.lineWidth = 4; c.stroke();
    const r = wuerfel(83); for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.96, X = x + Math.cos(a) * d * A, Y = y + Math.sin(a) * d * B; c.fillStyle = r() > 0.5 ? "rgba(255,240,170,0.3)" : "rgba(150,98,6,0.2)"; c.fillRect(X, Y, 5, 1.8); }
  });
}
/** Orangenbaum im Glashaus. */
export function orangenbaum(c: Ctx): void {
  const [x, y] = J(1532, 122); bodenSchatten(c, x + 14, y + 92, 180, 122, 0.52, "#1A3A08");
  // Stamm und Wurzeln
  inVorlage(c, () => { for (const [d, f, w] of [[0, "#3E1E0E", 7], [0, "#7E4A2C", 0]] as const) for (const p of [[[1500, 250], [1466, 246], [1396, 256], [1440, 272], [1496, 292]], [[1560, 250], [1600, 244], [1650, 258], [1612, 268], [1566, 292]], [[1496, 268], [1504, 310], [1530, 350], [1548, 314], [1566, 268]]] as Pkt[][]) { rund(c, p.map(([a, b]) => [a, b + d] as Pkt), 9); c.fillStyle = f; c.fill(); if (w) { c.strokeStyle = f; c.lineWidth = w; c.stroke(); } } linie(c, [[1520, 290], [1530, 336]], "rgba(214,150,104,0.6)", 5); linie(c, [[1430, 262], [1480, 264]], "rgba(214,150,104,0.5)", 4); });
  const r = wuerfel(4711); for (let i = 0; i < 9; i++) graesBueschel(c, x - 78 + i * 19, y + 168 + (i % 3) * 7 - Math.abs(i - 4) * 9, 14, ["#3E8A1C", "#62B02A", "#92D244"], r, 6);
  c.fillStyle = BAUMLAUB.tief; oval(c, x, y, 124, 100); c.fill();
  const K: [number, number, number, number][] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.2; K.push([x + Math.cos(a) * 92, y + Math.sin(a) * 70, 52, -0.12 - Math.sin(a) * 0.1]); } K.sort((a, b) => a[1] - b[1]); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.6; K.push([x + Math.cos(a) * 48, y + Math.sin(a) * 40 - 8, 54, 0 - Math.sin(a) * 0.08]); } K.push([x - 6, y - 24, 62, 0.12]);
  K.forEach(([a, b, R, l], i) => blattrose(c, a, b, R, BAUMLAUB, wuerfel(600 + i * 7), false, l));
  for (const [a, b] of [[1416, 152], [1528, 140], [1584, 206], [1650, 168], [1420, 52], [1566, 6], [1640, 44], [1470, 214], [1610, 112], [1470, 100]] as const) { const [X, Y] = J(a, b); oval(c, X + 2, Y + 5, 15, 13); c.fillStyle = "rgba(20,50,8,0.4)"; c.fill(); orange(c, X, Y, 15, a % 4 === 0); }
}
/** Busch mit Orangen (Baustein, Radius 82). */
export function orangenbusch(c: Ctx, v: number): void { blattrose(c, 0, 0, 82, ORANGENLAUB, wuerfel(v * 131 + 29), false); const r = wuerfel(v * 17 + 4); for (let i = 0; i < 2 + (v % 2); i++) { const a = r() * 6.28 + i * 2.1, d = 34 + r() * 24; oval(c, Math.cos(a) * d + 2, Math.sin(a) * d * 0.9 + 5, 14, 12); c.fillStyle = "rgba(16,50,8,0.4)"; c.fill(); orange(c, Math.cos(a) * d, Math.sin(a) * d * 0.9, 14, i === 0); } }

/** Türkise Brüstung unten mit grauen Pfeilern; darunter fällt die Außenwand zur Wiese ab. */
export const PFEILER = [-1090, -760, -430, -100, 395, 738, 1053, 1397], MAUERENDE = 1452, MAUERFUSS = 1310;
export function bruestung(m: Maler): void {
  const c = m.c;
  inVorlage(c, () => {
    for (const [w, a] of [[30, 0.12], [16, 0.18]] as const) { c.fillStyle = alpha("#241C34", a); c.fillRect(-1500, 1127 - w, 1500 + MAUERENDE, w); }
    // Außenwand
    const g = c.createLinearGradient(0, 1160, 0, MAUERFUSS); g.addColorStop(0, "#137E94"); g.addColorStop(0.6, "#0F6A80"); g.addColorStop(1, "#0A4C60"); c.fillStyle = g; c.fillRect(-1500, 1165, 1500 + MAUERENDE, MAUERFUSS - 1165);
    for (let i = 0; i < 20; i++) { const x = -1440 + i * 150; if (x > MAUERENDE) break; linie(c, [[x, 1190], [x, MAUERFUSS]], "rgba(4,40,54,0.5)", 4); linie(c, [[x + 4, 1190], [x + 4, MAUERFUSS]], "rgba(140,230,240,0.2)", 2.4); if (m.fein) for (const y of [1206, 1250, 1290]) niete(c, x + 16, y, 4, "#2A9CB2"); if (i % 3 === 1 && x + 130 < MAUERENDE) { rrundeck(c, x + 40, 1212, 76, 54, 8); c.fillStyle = "#083C4E"; c.fill(); c.strokeStyle = "#0A5A70"; c.lineWidth = 5; c.stroke(); for (let k = 0; k < 4; k++) linie(c, [[x + 50, 1222 + k * 11], [x + 106, 1222 + k * 11]], "#1E8298", 4); } }
    // Handlauf
    c.fillStyle = "#0E7288"; c.fillRect(-1500, 1158, 1500 + MAUERENDE, 14); c.fillStyle = "#23A4BA"; c.fillRect(-1500, 1127, 1500 + MAUERENDE, 36); c.fillStyle = "#47C4D6"; c.fillRect(-1500, 1127, 1500 + MAUERENDE, 8); linie(c, [[-1500, 1126], [MAUERENDE, 1126]], TIEF, 2.6); linie(c, [[-1500, 1163], [MAUERENDE, 1163]], "rgba(6,50,64,0.8)", 3);
    for (const x of PFEILER) {
      c.fillStyle = "rgba(28,22,40,0.24)"; c.fillRect(x - 78, 1094, 166, 40);
      kasten(c, x - 71, 1170, 142, MAUERFUSS - 1160, senk(c, 1170, MAUERFUSS, "#8E9296", 0.02, 0.4), 3, TIEF); rund(c, [[x - 72, 1102], [x + 71, 1098], [x + 72, 1186], [x - 71, 1188]], 5); c.fillStyle = "#BDC0C4"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); rund(c, [[x - 57, 1112], [x + 57, 1110], [x + 57, 1174], [x - 57, 1176]], 4); c.fillStyle = "#A4A8AA"; c.fill(); c.strokeStyle = "rgba(80,82,92,0.5)"; c.lineWidth = 2.4; c.stroke(); linie(c, [[x - 66, 1104], [x + 64, 1101]], "rgba(255,255,255,0.7)", 3.4);
      if (m.fein) { for (const [a, b] of [[-64, 1108], [63, 1106], [-63, 1180], [63, 1179]] as const) niete(c, x + a, b, 3.4, "#D2D5D8"); const r = wuerfel(x + 2000); for (let i = 0; i < 4; i++) { const X = x - 46 + r() * 90, Y = 1118 + r() * 50; linie(c, [[X, Y], [X + 8 + r() * 12, Y - 4 + r() * 4]], "rgba(70,72,84,0.4)", 2); } }
    }
    const s = c.createLinearGradient(0, MAUERFUSS, 0, MAUERFUSS + 46); s.addColorStop(0, "rgba(18,44,8,0.55)"); s.addColorStop(1, "rgba(18,44,8,0)"); c.fillStyle = s; c.fillRect(-1500, MAUERFUSS, 1500 + MAUERENDE + 16, 46);
  });
}
/** Verteilerkasten in der linken Landschaft: Aus seiner Muffe kommen Rohr und Ballons. */
export function verteiler(c: Ctx, y: number): void {
  const x0 = -222, x1 = -52; bodenSchatten(c, x0 + 90, y + 78, 150, 60, 0.5, "#2A2236");
  rrundeck(c, x0, y - 84, x1 - x0, 156, 14); c.fillStyle = "#0B586C"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); rrundeck(c, x0, y - 96, x1 - x0, 136, 14); const g = c.createLinearGradient(x0, y - 96, x1, y + 40); g.addColorStop(0, "#3DB4C8"); g.addColorStop(1, "#1A8AA2"); c.fillStyle = g; c.fill(); c.stroke(); rrundeck(c, x0 + 7, y - 89, x1 - x0 - 14, 122, 10); c.strokeStyle = "rgba(190,246,252,0.4)"; c.lineWidth = 2; c.stroke();
  kreis(c, x0 + 46, y - 44, 24, "#DDE3E6", 3, TIEF); kreis(c, x0 + 46, y - 44, 17, "#FFFFFF", 1.4, "#7E8A94"); c.beginPath(); c.arc(x0 + 46, y - 44, 13, 2.6, 4.4); c.strokeStyle = "#6FBF3E"; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(x0 + 46, y - 44, 13, 5.2, 6.7); c.strokeStyle = "#E8503E"; c.stroke(); linie(c, [[x0 + 46, y - 44], [x0 + 55, y - 54]], TIEF, 2.6);
  for (let i = 0; i < 3; i++) kreis(c, x0 + 92 + i * 18, y - 60, 5.4, ["#77C83E", "#F7C22E", "#E8503E"][i], 2, TIEF); for (let i = 0; i < 4; i++) linie(c, [[x0 + 26, y - 4 + i * 9], [x0 + 82, y - 4 + i * 9]], "#0C5E74", 4);
  for (const [a, b] of [[14, -82], [156, -82], [14, 26], [156, 26]] as const) niete(c, x0 + a, y + b, 3, "#8ADCE8");
  // Muffe, aus der das Rohr kommt
  for (const [X, w, h, f] of [[-74, 34, 84, "#8B8694"], [-46, 30, 70, "#A09BA9"]] as const) { rrundeck(c, X, y - h / 2, w, h, 6); c.fillStyle = senk(c, y - h / 2, y + h / 2, f, 0.3, 0.5); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.6; c.stroke(); for (const q of [-0.36, 0, 0.36]) niete(c, X + w / 2, y + q * h, 2.6, "#C9C5D0"); }
}

// ---------- Hindernisse ----------

/** Saftpumpe: Glaskuppel mit Saft auf türkisem Sockel, Druckuhr, Handrad und Auslaufrohr. */
export function saftpumpe(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.72, r * 1.7, r * 0.75, 0.52, "#2A2236"); spritzer(c, x - r * 1.05, y + r * 0.98, r * 0.3, rnd);
  rund(c, [[x - r * 1.05, y + r * 0.56], [x + r * 1.05, y + r * 0.56], [x + r * 1.12, y + r * 0.98], [x - r * 1.12, y + r * 0.98]], 6); c.fillStyle = senk(c, y + r * 0.56, y + r, "#8E939A", 0.2, 0.4); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke(); for (const q of [-0.94, 0.94]) niete(c, x + q * r, y + r * 0.78, r * 0.07, "#D2D6DA");
  // Auslaufrohr rechts
  const P: Pkt[] = [[x + r * 0.4, y + r * 0.1], [x + r * 1.02, y + r * 0.1], [x + r * 1.18, y + r * 0.24], [x + r * 1.2, y + r * 0.72]]; for (const [w, f, d] of [[r * 0.5, TIEF, 0], [r * 0.4, "#6E6878", 0], [r * 0.26, "#8E8898", -2], [r * 0.09, "#B9B4C2", -5]] as const) { c.lineJoin = "round"; c.lineCap = "butt"; zug(c, P.map(([a, b]) => [a + d * 0.5, b + d] as Pkt), false); c.lineWidth = w; c.strokeStyle = f; c.stroke(); } kasten(c, x + r * 0.9, y + r * 0.62, r * 0.6, r * 0.18, senk(c, y + r * 0.62, y + r * 0.8, "#8E8898", 0.3, 0.3), 2, TIEF);
  // Sockel
  const wand = (y0: number, y1: number, a: number, f: string): void => { c.beginPath(); c.moveTo(x - a, y0); c.lineTo(x - a, y1); c.ellipse(x, y1, a, a * 0.34, 0, Math.PI, 0, true); c.lineTo(x + a, y0); c.ellipse(x, y0, a, a * 0.34, 0, 0, Math.PI, true); c.closePath(); c.fillStyle = walze(c, x - a, x + a, f, 0.34, 0.45); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke(); };
  wand(y - r * 0.2, y + r * 0.5, r * 0.74, TUERKIS); wand(y - r * 0.34, y - r * 0.18, r * 0.84, "#A3A8AE");
  // Glaskuppel
  const gl = (): void => { c.beginPath(); c.moveTo(x - r * 0.66, y - r * 0.4); c.lineTo(x - r * 0.66, y - r * 1.16); c.bezierCurveTo(x - r * 0.66, y - r * 1.9, x + r * 0.66, y - r * 1.9, x + r * 0.66, y - r * 1.16); c.lineTo(x + r * 0.66, y - r * 0.4); c.ellipse(x, y - r * 0.4, r * 0.66, r * 0.2, 0, 0, Math.PI); c.closePath(); };
  gl(); c.fillStyle = "#CFF1F2"; c.fill(); c.save(); c.clip(); const g = c.createLinearGradient(x - r * 0.7, 0, x + r * 0.7, 0); g.addColorStop(0, "#F58A1C"); g.addColorStop(0.3, "#FFBC54"); g.addColorStop(0.6, "#FF9E2C"); g.addColorStop(1, "#D96A10"); c.fillStyle = g; c.fillRect(x - r, y - r * 1.1, r * 2, r); oval(c, x, y - r * 1.1, r * 0.66, r * 0.18); c.fillStyle = "#FFD07A"; c.fill(); for (let i = 0; i < 8; i++) { const a = (rnd() - 0.5) * r * 1.1, b = rnd() * r * 0.6; oval(c, x + a, y - r * 0.38 - b, r * 0.05, r * 0.05); c.fillStyle = "rgba(255,240,190,0.85)"; c.fill(); } c.restore(); gl(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke();
  c.beginPath(); c.moveTo(x - r * 0.44, y - r * 0.5); c.lineTo(x - r * 0.44, y - r * 1.2); c.quadraticCurveTo(x - r * 0.42, y - r * 1.5, x - r * 0.2, y - r * 1.58); c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = r * 0.11; c.lineCap = "round"; c.stroke();
  kasten(c, x - r * 0.15, y - r * 1.96, r * 0.3, r * 0.3, walze(c, x - r * 0.15, x + r * 0.15, "#A3A8AE"), 2, TIEF); oval(c, x, y - r * 2, r * 0.46, r * 0.17); c.strokeStyle = TIEF; c.lineWidth = r * 0.17; c.stroke(); c.strokeStyle = "#E2533F"; c.lineWidth = r * 0.1; c.stroke(); linie(c, [[x - r * 0.42, y - r * 2], [x + r * 0.42, y - r * 2]], "#E2533F", r * 0.08); kreis(c, x, y - r * 2, r * 0.08, "#F2D9D0", 1.6, TIEF);
  kreis(c, x - r * 0.16, y + r * 0.24, r * 0.29, "#E4E8EA", 2.4, TIEF); c.beginPath(); c.arc(x - r * 0.16, y + r * 0.24, r * 0.19, 2.6, 4.6); c.strokeStyle = "#6FBF3E"; c.lineWidth = r * 0.07; c.stroke(); c.beginPath(); c.arc(x - r * 0.16, y + r * 0.24, r * 0.19, 5.3, 6.7); c.strokeStyle = "#E8503E"; c.stroke(); linie(c, [[x - r * 0.16, y + r * 0.24], [x - r * 0.05, y + r * 0.1]], TIEF, 2.4);
  for (const [q, f] of [[0.26, "#77C83E"], [0.44, "#F7C22E"]] as const) kreis(c, x + r * q, y + r * 0.34, r * 0.07, f, 1.6, TIEF);
}
/** Saftfass: orange Blechtonne mit türkisem Streifen, aus dem Hahn tropft Saft. */
export function saftfass(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.24, y + r * 0.8, r * 1.5, r * 0.66, 0.5, "#2A2236"); spritzer(c, x - r * 0.66, y + r * 1.18, r * 0.36, rnd);
  const R = r * 0.84, q = 0.36, o = y - r * 1.0, u = y + r * 0.74; c.beginPath(); c.moveTo(x - R, o); c.bezierCurveTo(x - R * 1.1, o + r * 0.6, x - R * 1.1, u - r * 0.6, x - R, u); c.ellipse(x, u, R, R * q, 0, Math.PI, 0, true); c.bezierCurveTo(x + R * 1.1, u - r * 0.6, x + R * 1.1, o + r * 0.6, x + R, o); c.closePath(); c.fillStyle = walze(c, x - R, x + R, "#F08A28", 0.34, 0.45); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke();
  const band = (Y: number, w: number, f: string): void => { const d = R * (1.005 + 0.06 * (1 - Math.abs(Y - y) / r)); c.beginPath(); c.ellipse(x, Y, d, d * q, 0, Math.PI, 0, true); c.lineWidth = w + 3; c.strokeStyle = TIEF; c.lineCap = "butt"; c.stroke(); c.lineWidth = w; c.strokeStyle = walze(c, x - d, x + d, f, 0.35, 0.45); c.stroke(); };
  c.save(); c.beginPath(); c.moveTo(x - R - 1, o); c.bezierCurveTo(x - R * 1.1 - 1, o + r * 0.6, x - R * 1.1 - 1, u - r * 0.6, x - R - 1, u); c.lineTo(x - R, u + r); c.lineTo(x + R, u + r); c.lineTo(x + R + 1, u); c.bezierCurveTo(x + R * 1.1 + 1, u - r * 0.6, x + R * 1.1 + 1, o + r * 0.6, x + R + 1, o); c.closePath(); c.clip(); band(y - r * 0.66, r * 0.12, "#B9BEC4"); band(y + r * 0.5, r * 0.12, "#B9BEC4"); band(y - r * 0.12, r * 0.5, "#F4F0E6"); c.restore();
  // Orange als Wappen auf dem hellen Band
  kreis(c, x - r * 0.1, y + r * 0.16, r * 0.21, "#FFA22C", 2, "#A84A08"); kreis(c, x - r * 0.1, y + r * 0.16, r * 0.14, "#FFD180", 0); for (let i = 0; i < 6; i++) linie(c, [[x - r * 0.1, y + r * 0.16], [x - r * 0.1 + Math.cos(i * 1.047) * r * 0.14, y + r * 0.16 + Math.sin(i * 1.047) * r * 0.14]], "#FF9A20", 1.6);
  oval(c, x, o, R, R * q); c.fillStyle = "#C2C7CC"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke(); oval(c, x, o + 2, R * 0.82, R * q * 0.78); const g = c.createRadialGradient(x - r * 0.2, o - 2, 2, x, o, R); g.addColorStop(0, "#FFC870"); g.addColorStop(1, "#F28A1E"); c.fillStyle = g; c.fill(); c.strokeStyle = "#7E420E"; c.lineWidth = 1.8; c.stroke(); orange(c, x + r * 0.22, o - r * 0.02, r * 0.2); oval(c, x - r * 0.28, o + r * 0.02, r * 0.16, r * 0.06); c.fillStyle = "rgba(255,244,206,0.8)"; c.fill();
  kasten(c, x + r * 0.34, y + r * 0.86, r * 0.16, r * 0.14, "#8E939A", 1.8, TIEF); linie(c, [[x + r * 0.3, y + r * 0.86], [x + r * 0.54, y + r * 0.86]], "#E2533F", r * 0.09); oval(c, x + r * 0.42, y + r * 1.1, r * 0.05, r * 0.08); c.fillStyle = "#FFA22C"; c.fill();
}
/** Holzkiste voller Orangen. */
export function orangenkiste(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.8, r * 1.6, r * 0.66, 0.5, "#2A2620");
  const w = r * 1.04, o = y - r * 0.24, u = y + r * 0.96, t = r * 0.62; fuell(c, [[x - w, o], [x - w * 0.9, o - t], [x + w * 0.9, o - t], [x + w, o]], "#6A3E18", 2.4, TIEF);
  const P: Pkt[] = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - (j % 2); i++) P.push([x - w * 0.72 + (i + (j % 2) * 0.5) * w * 0.36 + (rnd() - 0.5) * 3, o - t * 0.66 + j * t * 0.42]); for (const [a, b] of P) orange(c, a, b - r * 0.06, r * 0.235); for (const [a, b] of [[-0.3, -0.5], [0.14, -0.56], [0.48, -0.44]] as const) orange(c, x + a * r, o + b * r, r * 0.245, b < -0.52);
  for (let i = 0; i < 3; i++) { const Y = o + ((u - o) * i) / 3, h = (u - o) / 3 - 2; rrundeck(c, x - w, Y, w * 2, h, 2.4); c.fillStyle = senk(c, Y, Y + h, mix("#D49A58", "#BE8242", rnd()), 0.14, 0.16); c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2; c.stroke(); for (let k = 0; k < 3; k++) { const X = x - w + 6 + rnd() * w * 1.5, q = Y + 3 + rnd() * (h - 6); linie(c, [[X, q], [X + 8 + rnd() * 12, q]], "rgba(104,58,18,0.4)", 1.2); } }
  for (const s of [-1, 1]) { kasten(c, x + s * w * 0.9 - r * 0.1, o - 2, r * 0.2, u - o + 2, senk(c, o, u, "#C48C4C", 0.2, 0.2), 2, TIEF); for (let i = 0; i < 3; i++) niete(c, x + s * w * 0.9, o + r * 0.2 + i * r * 0.4, 1.8, "#D8DCE0"); }
  orange(c, x + r * 1.24, y + r * 0.98, r * 0.24, true); oval(c, x, y + r * 0.37, r * 0.44, r * 0.38); c.fillStyle = "#FFF3D6"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2; c.stroke(); orange(c, x, y + r * 0.4, r * 0.24, true);
}

// ---------- Helferdrohne ----------

/** Rumpf der Drohne um den Nullpunkt (vorgemalt): runder Topf mit Auge, zwei Auslegern und Greifer. */
export function drohnenrumpf(c: Ctx): void {
  linie(c, [[-25, -7], [25, -7]], TIEF, 6.4); linie(c, [[-25, -7], [25, -7]], "#B4BBC2", 3.4); for (const s of [-1, 1]) { kasten(c, s * 25 - 3.4, -14, 6.8, 11, walze(c, s * 25 - 3.4, s * 25 + 3.4, "#8E949C"), 1.8, TIEF); }
  for (const s of [-1, 1]) { linie(c, [[s * 7, 11], [s * 9.5, 18], [s * 5, 22]], TIEF, 4.6); linie(c, [[s * 7, 11], [s * 9.5, 18], [s * 5, 22]], "#C4CAD0", 2.2); }
  const g = c.createRadialGradient(-5, -8, 2, 0, 0, 18); g.addColorStop(0, "#7FE0EE"); g.addColorStop(0.45, TUERKIS); g.addColorStop(1, "#0E6A80"); oval(c, 0, 0, 16, 14.5); c.fillStyle = g; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.2; c.stroke();
  c.beginPath(); c.ellipse(0, 4, 15, 9, 0, 0.1, 3.04); c.closePath(); c.fillStyle = "#EDF0F2"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 1.6; c.stroke();
  kreis(c, 0, -2, 7.6, "#F7FAFB", 2, TIEF); kreis(c, 1, -1.4, 4.4, "#FF9E2C", 1.2, "#8E3C08"); kreis(c, 1.4, -1, 2, "#2A1608"); kreis(c, -0.6, -3.2, 1.3, "#FFFFFF"); linie(c, [[0, -14], [0, -20]], TIEF, 2.4); kreis(c, 0, -21, 2.8, "#E8503E", 1.4, TIEF);
}

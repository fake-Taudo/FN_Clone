// Karte „Mondsee“: Nachtwald mit leuchtendem See, Bohlenbrücke, Hütte mit Licht, altem Auto, kahlen Bäumen und Tannen,
// zwischen denen Augen blinzeln. Nacht, aber hell genug, dass man jeden Turm sieht.
import type { MapDef, Vec } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { freieStellen, maleTore, malePflanzen, setzePflanze, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { ringe } from "./hindernisse";
import { ast, type Rohr } from "./holz";
import { NACHTTANNE, TANNE_R, graesBueschel, pilz, stein, tanneBild } from "./laub";
import { alpha, bodenSchatten, halm, klecks, oval, rund, schein, schlagschatten, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { bohlen, pfad, wegGras } from "./wege";

export const NGRAS: [string, string, string] = ["#0F6B50", "#1B8F67", "#37B783"];
const TIEF = "#021613", K = "#0B0E12";

export const NACHTTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, tanneBild(m, "nacht", NACHTTANNE, i % 4), TANNE_R, x, y + 34, 0.72 + z * 0.24, z > 0.5, TIEF, 0.5);

export function maleNachtwald(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 67, dunkel = schattenKarte(def, rt, 0.42), see = def.wasser[0];
  const [sx, sy] = mitte(see);
  wiese(m, { stufen: ["#042B29", "#07443B", "#0B5D4B", "#12785B", "#1B906A", "#2BA97A"], hell: "#58E0A6", dunkel: "#04342D" }, S, (x, y) => dunkel(x, y) - 0.2 * Math.max(0, 1 - Math.hypot((x - sx) / 460, (y - sy) / 330)) + 0.12);
  pfad(m, rt, "#8F7040", "#2F3A22", S);
  wegGras(m, rt, NGRAS, S, 38, 0.3, 13);
  wasser(m, see);
  for (const w of def.wege) for (const a of w.abschnitte || []) { const p = rt.pathById.get(w.id); if (p) bohlen(m, p, a.von - 0.5, a.bis + 0.5, "#7A5140", S); }
  streu(m, def, rt, S, see);
  const dinge = def.deko.slice().sort((a, b) => a.position[1] - b.position[1]);
  for (const d of dinge) {
    const x = d.position[0] * CELL, y = d.position[1] * CELL; if (!sichtbar(m, x, y, 260)) continue;
    if (d.typ === "huette") huette(m, x, y); else if (d.typ === "altesauto") auto(m, x, y);
  }
  const ps = pflanzen(def, rt, S, 82, (_x, _y, z) => ({ art: "t", s: 0.86 + z * 0.4 }), 60, 104, 26, 130);
  malePflanzen(m, ps, (p) => ({ b: tanneBild(m, "nacht", NACHTTANNE, Math.floor(p.v * 4)), r: TANNE_R }), TIEF, 0.6);
  maleTore(m, rt, NACHTTOR);
}

export function mitte(p: Vec[]): Pkt { let x = 0, y = 0; for (const q of p) { x += q[0]; y += q[1]; } return [(x / p.length) * CELL, (y / p.length) * CELL]; }

/** Leuchtender See: dunkles Ufer, helle Flachwasserkante, Tiefe, Mondbild, Wellen. */
function wasser(m: Maler, poly: Vec[]): void {
  const c = m.c, p = poly.map(([x, y]) => [x * CELL, y * CELL] as Pkt), [cx, cy] = mitte(poly), q = (s: number, dy = 0): Pkt[] => p.map(([x, y]) => [cx + (x - cx) * s, cy + (y - cy) * s + dy]);
  schein(c, cx, cy, 420, "#1FD9C0", 0.2);
  weich(c, q(1.075, 2)); c.fillStyle = alpha("#04241F", 0.45); c.fill(); weich(c, q(1.045, 1)); c.fillStyle = "#0A3B33"; c.fill(); weich(c, q(1.02)); c.fillStyle = "#0E5B52"; c.fill();
  const g = c.createRadialGradient(cx + 20, cy - 34, 20, cx, cy, 290); g.addColorStop(0, "#1BC9B4"); g.addColorStop(0.45, "#12A89C"); g.addColorStop(0.8, "#0C8683"); g.addColorStop(1, "#0A6F70");
  weich(c, q(1)); c.fillStyle = g; c.fill();
  c.save(); weich(c, q(1)); c.clip();
  for (const [s, f, w] of [[0.99, "#7FF5DF", 3], [0.94, "#3FDCC7", 8]] as const) { weich(c, q(s, 3)); c.strokeStyle = alpha(f, w === 3 ? 0.5 : 0.14); c.lineWidth = w; c.stroke(); }
  // Uferschatten oben
  weich(c, q(1, -4)); c.strokeStyle = alpha("#03302F", 0.55); c.lineWidth = 16; c.stroke();
  for (const [dx, dy, a, b] of [[-90, 70, 130, 46], [100, 50, 90, 60], [-140, -40, 70, 50]] as const) { bodenSchatten(c, cx + dx, cy + dy, a * 1.25, b * 1.25, 0.34, "#064F58"); }
  // Mondbild aus Streifen
  const rnd = wuerfel(12), mx = cx + 74, my = cy - 78; schein(c, mx, my, 130, "#6BFFE0", 0.4);
  for (let i = -5; i <= 7; i++) { const w = i < 1 ? Math.sqrt(Math.max(0, 1 - (i / 5.4) ** 2)) * 46 : (44 - i * 4) * (0.7 + rnd() * 0.5), y = my + i * 7; weich(c, [[mx - w, y], [mx - w * 0.4, y - 3.8], [mx + w * 0.5, y - 3.6], [mx + w, y], [mx + w * 0.4, y + 3.6], [mx - w * 0.5, y + 3.4]]); c.fillStyle = alpha("#A9FFEB", i < 1 ? 0.92 : 0.7 - i * 0.07); c.fill(); }
  // Wellen
  c.lineCap = "round"; for (let i = 0; i < 26; i++) { const x = cx + (rnd() - 0.5) * 460, y = cy + (rnd() - 0.5) * 320, w = 12 + rnd() * 26; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 4, x + w, y); c.strokeStyle = alpha("#8FFFE9", 0.1 + rnd() * 0.18); c.lineWidth = 1.6; c.stroke(); }
  c.restore();
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number, see: Vec[]): void {
  const c = m.c;
  for (const p of freieStellen(def, rt, S + 1, 50, 84, 60)) {
    const rnd = stelleZufall(p), w = rnd(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.66) { graesBueschel(c, p[0], p[1], 18 + rnd() * 14, NGRAS, rnd, 8); if (rnd() > 0.55) graesBueschel(c, p[0] + 18, p[1] + 6, 15, NGRAS, rnd, 6); }
    else if (w < 0.84) { stein(c, p[0], p[1], 11 + rnd() * 9, "#6E8791", rnd, rnd() > 0.6 ? "#2E9C6C" : undefined); stein(c, p[0] + 20, p[1] + 10, 6, "#6E8791", rnd); }
    else { schein(c, p[0] + 4, p[1] - 6, 46, "#3FF0D0", 0.32); pilz(c, p[0], p[1], 9, "#35D6C4", "#D6FFF6", rnd); pilz(c, p[0] + 14, p[1] + 7, 6, "#35D6C4", "#D6FFF6", rnd); }
  }
  // Rohrkolben und Ufersteine
  const [cx, cy] = mitte(see), rnd = wuerfel(S + 9);
  for (let i = 0; i < see.length; i++) {
    const x = cx + (see[i][0] * CELL - cx) * 1.03, y = cy + (see[i][1] * CELL - cy) * 1.03, w = rnd(); if (rt.pathDistance(x / CELL, y / CELL) < 1.35) continue;
    if (w < 0.42) rohrkolben(c, x, y, rnd); else if (w < 0.7) { stein(c, x, y, 13 + rnd() * 9, "#5F7F88", rnd); stein(c, x + 20, y + 9, 8, "#5F7F88", rnd); } else graesBueschel(c, x, y + 4, 26, NGRAS, rnd, 9);
  }
  for (const [x, y, s] of [[-150, 86, 1], [-118, 104, 0.7], [150, -52, 0.9]] as const) seerose(c, cx + x, cy + y, 17 * s, rnd);
}

function rohrkolben(c: Ctx, x: number, y: number, rnd: () => number): void {
  graesBueschel(c, x, y + 4, 30, NGRAS, rnd, 8);
  for (const [dx, h, n] of [[-7, 44, -5], [6, 54, 5], [16, 36, 9]] as const) { halm(c, x + dx, y, x + dx + n * 0.3, y - h * 0.5, x + dx + n, y - h, 6); c.fillStyle = "#04302A"; c.fill(); halm(c, x + dx, y, x + dx + n * 0.3, y - h * 0.5, x + dx + n, y - h, 2.6); c.fillStyle = "#6FE0A4"; c.fill(); c.save(); c.translate(x + dx + n * 0.9, y - h * 0.94); c.rotate(n * 0.02); oval(c, 0, 0, 4.6, 11); c.fillStyle = "#2A140A"; c.fill(); oval(c, -0.6, -0.6, 3.4, 9.6); c.fillStyle = "#A0592A"; c.fill(); oval(c, -1.6, -3, 1, 5); c.fillStyle = "#E09A55"; c.fill(); c.restore(); }
}
function seerose(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  c.beginPath(); c.moveTo(x, y); c.ellipse(x, y, r, r * 0.66, rnd(), 0.35, 6.1); c.closePath(); c.fillStyle = "#063F3A"; c.save(); c.translate(1, 3); c.fill(); c.restore(); c.fillStyle = "#1E9A63"; c.fill(); c.strokeStyle = "#5CE0A0"; c.lineWidth = 1.3; c.stroke();
  if (r > 14) for (let i = 0; i < 8; i++) { const a = i * 0.785; oval(c, x + 3 + Math.cos(a) * 5, y - 3 + Math.sin(a) * 3.6, 5.4, 3, a); c.fillStyle = i % 2 ? "#FFD7F0" : "#F59AD0"; c.fill(); }
}

/** Kahler, schwarzer Baum mit krallenartigen Ästen. Variante 1 trägt eine Fledermaus, 2 eine Reifenschaukel. */
export function kahlbaum(m: Maler, x: number, y: number, g: number, v: number): void {
  const c = m.c, rnd = wuerfel(v * 31 + 7), s = g * CELL * 0.62, f = "#1D2733", ko = "#04080C", li = alpha("#6FA7B8", 0.55);
  bodenSchatten(c, x + s * 0.3, y + s * 0.2, s * 1.7, s * 0.7, 0.6, TIEF);
  const R = (a: number[], b: number): Rohr => ({ p: a.map((q, i) => (i % 2 ? y + q * s : x + q * s)) as Rohr["p"], b: b * s });
  const aeste: Rohr[] = [
    R([0, -0.7, -0.4, -1.2, -0.9, -1.2, -1.45, -1.75], 0.3), R([0, -0.8, 0.5, -1.2, 0.8, -1.3, 1.4, -1.7], 0.3), R([-0.06, -0.8, -0.2, -1.5, -0.5, -1.8, -0.62, -2.35], 0.26), R([0.05, -0.8, 0.12, -1.5, 0.36, -1.8, 0.5, -2.4], 0.26),
    R([-0.62, -1.24, -0.9, -1.0, -1.3, -1.0, -1.66, -1.16], 0.13), R([-0.9, -1.35, -1.0, -1.7, -0.98, -1.9, -1.1, -2.15], 0.13), R([0.76, -1.3, 1.1, -1.12, 1.4, -1.16, 1.75, -1.3], 0.13), R([0.94, -1.42, 0.98, -1.75, 1.06, -1.9, 1.02, -2.2], 0.12),
    R([-0.36, -1.7, -0.1, -1.9, -0.12, -2.1, -0.02, -2.4], 0.11), R([0.26, -1.7, 0.6, -1.86, 0.7, -2.0, 0.9, -2.35], 0.11), R([-1.2, -1.5, -1.4, -1.5, -1.6, -1.5, -1.8, -1.62], 0.08), R([1.2, -1.56, 1.45, -1.52, 1.6, -1.56, 1.85, -1.72], 0.08),
  ];
  for (const a of aeste) ast(c, a, f, ko, li);
  // Stamm mit Wurzelkrallen
  for (const a of [R([-0.1, -0.3, -0.4, 0.05, -0.6, 0.05, -1.0, 0.3], 0.32), R([0.1, -0.3, 0.4, 0.05, 0.66, 0.05, 1.05, 0.26], 0.32), R([-0.06, -0.2, -0.1, 0.2, -0.24, 0.3, -0.38, 0.52], 0.3), R([0.08, -0.2, 0.14, 0.2, 0.3, 0.3, 0.42, 0.52], 0.3)]) ast(c, a, f, ko, li);
  c.beginPath(); c.moveTo(x - s * 0.34, y + s * 0.1); c.quadraticCurveTo(x - s * 0.16, y - s * 0.4, x - s * 0.24, y - s * 0.96); c.lineTo(x + s * 0.24, y - s * 0.98); c.quadraticCurveTo(x + s * 0.16, y - s * 0.4, x + s * 0.36, y + s * 0.1); c.quadraticCurveTo(x, y + s * 0.2, x - s * 0.34, y + s * 0.1); c.closePath();
  const G = c.createLinearGradient(x - s * 0.3, 0, x + s * 0.3, 0); G.addColorStop(0, "#3C5364"); G.addColorStop(0.4, "#22303D"); G.addColorStop(1, "#0D141B"); c.fillStyle = G; c.fill();
  c.strokeStyle = alpha(ko, 0.8); c.lineWidth = 1.6; for (let i = 0; i < 7; i++) { const X = x + (i / 6 - 0.5) * s * 0.42; c.beginPath(); c.moveTo(X, y - s * 0.95); c.quadraticCurveTo(X + (rnd() - 0.5) * 7, y - s * 0.4, X * 1.0 + (i / 6 - 0.5) * s * 0.18, y + s * 0.1); c.stroke(); }
  oval(c, x + s * 0.02, y - s * 0.5, s * 0.08, s * 0.13); c.fillStyle = "#010203"; c.fill();
  if (v === 1) {
    const bx = x + s * 0.86, by = y - s * 1.12; c.fillStyle = "#4B2E63"; c.strokeStyle = K; c.lineWidth = 1.8; c.beginPath(); c.moveTo(bx - 7, by - 4); c.quadraticCurveTo(bx - 10, by + 14, bx, by + 22); c.quadraticCurveTo(bx + 10, by + 14, bx + 7, by - 4); c.closePath(); c.fill(); c.stroke();
    oval(c, bx, by + 21, 7, 6.4); c.fillStyle = "#6C4490"; c.fill(); c.stroke(); zug(c, [[bx - 6, by + 24], [bx - 7, by + 32], [bx - 1, by + 26]]); c.fill(); c.stroke(); zug(c, [[bx + 6, by + 24], [bx + 7, by + 32], [bx + 1, by + 26]]); c.fill(); c.stroke(); for (const d of [-2.6, 2.6]) { oval(c, bx + d, by + 20, 1.7, 1.9); c.fillStyle = "#FFE76B"; c.fill(); }
  } else if (v === 2) {
    const bx = x - s * 1.18, by = y - s * 1.34; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 1, by + 44); c.strokeStyle = K; c.lineWidth = 4; c.stroke(); c.strokeStyle = "#B08A5A"; c.lineWidth = 2; c.stroke();
    for (const [w, k] of [[13, K], [9, "#39414C"], [2, "#7C8B98"]] as const) { oval(c, bx + 1, by + 60, 14, 17); c.lineWidth = w; c.strokeStyle = k; c.stroke(); }
  }
  graesBueschel(c, x - s * 0.8, y + s * 0.44, 22, NGRAS, rnd, 8); graesBueschel(c, x + s * 0.7, y + s * 0.5, 24, NGRAS, rnd, 8);
}

const fuell = (c: Ctx, p: Pkt[], f: string | CanvasGradient, lw = 2) => { zug(c, p); c.fillStyle = f; c.fill(); if (lw) { c.strokeStyle = K; c.lineWidth = lw; c.lineJoin = "round"; c.stroke(); } };
const L2 = (a: Pkt, b: Pkt, q: number): Pkt => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
/** Fläche in schiefer Lage: vier Ecken, `u` nach rechts, `v` nach unten. */
const feld = (p: [Pkt, Pkt, Pkt, Pkt]) => (u: number, v: number): Pkt => L2(L2(p[0], p[1], u), L2(p[3], p[2], u), v);

/** Lage des Schornsteins (für den Rauch) und des Fensters (für den Lichtschein), bezogen auf die Hüttenmitte. */
export const SCHORNSTEIN: Pkt = [112, -92];

/** Blockhütte schräg von oben: violettes Bretterdach, Steinkamin, leuchtende Fenster, Tür mit Lichtstreif. */
function huette(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(909);
  c.save(); c.translate(x, y);
  schlagschatten(m, (k) => zug(k, [[-118, 60], [40, 130], [150, 60], [176, -10], [60, -60]]), x + 8, y + 10, 18, 0.7, TIEF);
  schein(c, -46, 96, 120, "#FF9A3C", 0.34); schein(c, 128, 70, 90, "#FF7A2E", 0.26);
  // Kamin hinten rechts
  // Wände: Front (links unten) und Giebel (rechts)
  const front: [Pkt, Pkt, Pkt, Pkt] = [[-116, 6], [44, 56], [44, 122], [-116, 66]], seite: [Pkt, Pkt, Pkt, Pkt] = [[44, 56], [124, 2], [124, 62], [44, 122]];
  const wand = (F: [Pkt, Pkt, Pkt, Pkt], n: number, f: string, h: number) => { const q = feld(F); fuell(c, F, f, 3.4); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, t = shade(f, h + (rnd() - 0.5) * 0.16); fuell(c, [q(0, a), q(1, a), q(1, b), q(0, b)], t, 1.8); c.beginPath(); c.moveTo(...q(0.01, a + 0.05)); c.lineTo(...q(0.99, a + 0.05)); c.strokeStyle = alpha("#FFD9A8", 0.2); c.lineWidth = 2; c.stroke(); if (m.fein) { c.strokeStyle = alpha(K, 0.35); c.lineWidth = 1; for (let k = 0; k < 4; k++) { const u = rnd() * 0.8; c.beginPath(); c.moveTo(...q(u, a + 0.4 / n)); c.lineTo(...q(u + 0.14, a + 0.45 / n)); c.stroke(); } } } };
  wand(seite, 5, "#6B4338", -0.16); wand(front, 5, "#8A5A46", 0.04);
  // Giebeldreieck
  fuell(c, [[44, 56], [84, -46], [124, 2]], "#5E3A31", 3); c.save(); zug(c, [[44, 56], [84, -46], [124, 2]]); c.clip(); for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(40, 52 - i * 17); c.lineTo(130, -8 - i * 17); c.strokeStyle = alpha(K, 0.6); c.lineWidth = 1.8; c.stroke(); } c.restore();
  // Tür und Fenster vorn
  const q = feld(front), s = feld(seite);
  const tuer: Pkt[] = [q(0.3, 0.14), q(0.52, 0.14), q(0.52, 1), q(0.3, 1)]; fuell(c, tuer.map(([a, b]) => [a, b] as Pkt), "#3A2430", 3); fuell(c, [q(0.32, 0.2), q(0.5, 0.2), q(0.5, 1), q(0.32, 1)], "#8E2C4E", 2); for (const u of [0.365, 0.41, 0.455]) { c.beginPath(); c.moveTo(...q(u, 0.2)); c.lineTo(...q(u, 1)); c.strokeStyle = alpha(K, 0.6); c.lineWidth = 1.5; c.stroke(); } for (const v of [0.36, 0.78]) { c.beginPath(); c.moveTo(...q(0.32, v)); c.lineTo(...q(0.5, v)); c.strokeStyle = "#5E1D35"; c.lineWidth = 4; c.stroke(); } oval(c, ...q(0.48, 0.6), 2.6, 2.6); c.fillStyle = "#F2C14E"; c.fill();
  c.beginPath(); c.moveTo(...q(0.32, 0.99)); c.lineTo(...q(0.5, 0.99)); c.strokeStyle = "#FFB04A"; c.lineWidth = 3; c.stroke();
  const scheibe = (F: Pkt[]) => { fuell(c, F, "#4A2E28", 2.6); const M: Pkt = [(F[0][0] + F[2][0]) / 2, (F[0][1] + F[2][1]) / 2], I = F.map((p) => L2(M, p, 0.78)); const g = c.createRadialGradient(M[0], M[1], 1, M[0], M[1], 22); g.addColorStop(0, "#FFF0A8"); g.addColorStop(0.6, "#FFB03C"); g.addColorStop(1, "#E0641E"); fuell(c, I, g, 1.6); c.beginPath(); c.moveTo(...L2(I[0], I[1], 0.5)); c.lineTo(...L2(I[3], I[2], 0.5)); c.moveTo(...L2(I[0], I[3], 0.5)); c.lineTo(...L2(I[1], I[2], 0.5)); c.strokeStyle = "#4A2E28"; c.lineWidth = 2.6; c.stroke(); };
  scheibe([q(0.07, 0.2), q(0.22, 0.2), q(0.22, 0.66), q(0.07, 0.66)]); scheibe([q(0.66, 0.2), q(0.84, 0.2), q(0.84, 0.66), q(0.66, 0.66)]); scheibe([s(0.34, 0.1), s(0.68, 0.1), s(0.68, 0.6), s(0.34, 0.6)]);
  // Dach: zwei Flächen, die vordere sichtbar
  const D: [Pkt, Pkt, Pkt, Pkt] = [[-82, -100], [88, -58], [48, 70], [-134, 12]], d = feld(D);
  fuell(c, D.map(([a, b]) => [a + 2, b + 8] as Pkt), "#260E22", 3); fuell(c, D, "#7C2E5B", 3.4);
  for (let i = 0; i < 13; i++) { const a = i / 13, b = (i + 1) / 13, e = 1 + (rnd() - 0.3) * 0.07, f = shade("#8A3565", (rnd() - 0.5) * 0.26 + 0.06 - a * 0.14); fuell(c, [d(a, 0), d(b, 0), d(b, e), d(a, e)], f, 1.8); c.beginPath(); c.moveTo(...d(a + 0.012, 0.02)); c.lineTo(...d(a + 0.012, e - 0.02)); c.strokeStyle = alpha("#E98BC0", 0.38); c.lineWidth = 1.8; c.stroke(); if (m.fein) { c.strokeStyle = alpha(K, 0.4); c.lineWidth = 1; for (let k = 0; k < 2; k++) { const v = 0.1 + rnd() * 0.6; c.beginPath(); c.moveTo(...d(a + 0.04, v)); c.lineTo(...d(a + 0.045, v + 0.18)); c.stroke(); } } }
  // Mondlicht oben auf dem Dach, Moos, ein geflicktes Brett
  c.save(); zug(c, D); c.clip(); const lg = c.createLinearGradient(-60, -100, -20, 50); lg.addColorStop(0, "rgba(150,255,235,0.3)"); lg.addColorStop(0.5, "rgba(150,255,235,0.05)"); lg.addColorStop(1, "rgba(0,0,0,0.25)"); c.fillStyle = lg; c.fillRect(-150, -120, 260, 220); c.restore();
  for (const [u, v, a, b] of [[0.12, 0.9, 24, 9], [0.78, 0.2, 20, 9]] as const) { const [px, py] = d(u, v); rund(c, klecks(px, py, a, b, rnd, 12, 0.5), 3); c.fillStyle = "#2B9A66"; c.fill(); for (let i = 0; i < 12; i++) { oval(c, px + (rnd() - 0.5) * a * 1.6, py + (rnd() - 0.5) * b * 1.5, 2, 1.6); c.fillStyle = alpha("#7DE8AE", 0.75); c.fill(); } }
  fuell(c, [d(0.42, 0.42), d(0.66, 0.4), d(0.66, 0.52), d(0.42, 0.55)], "#B06A8F", 1.8); c.fillStyle = K; for (const [u, v] of [[0.44, 0.48], [0.64, 0.46]]) { oval(c, ...d(u, v), 1.6, 1.6); c.fill(); }
  // First aus dickem Balken
  const f1: Pkt[] = [[-92, -114], [96, -68], [93, -48], [-95, -94]]; fuell(c, f1, "#6E5A48", 3); c.beginPath(); c.moveTo(-90, -110); c.lineTo(94, -64); c.strokeStyle = alpha("#C9F5E6", 0.45); c.lineWidth = 3; c.stroke();
  // Kamin aus Bruchstein
  const kx = 112, form: Pkt[] = [[kx - 17, -84], [kx + 19, -84], [kx + 22, -8], [kx + 36, 22], [kx + 34, 92], [kx - 12, 104], [kx - 14, 40]]; fuell(c, form, "#59493F", 3.2); c.save(); zug(c, form); c.clip();
  for (let j = 0; j < 14; j++) for (let i = 0; i < 4; i++) { const X = kx - 26 + (i + (j % 2) * 0.5) * 18, Y = -82 + j * 14, t = shade("#8C7566", (rnd() - 0.5) * 0.34 - i * 0.05); rund(c, [[X + 1, Y + 1], [X + 16.5, Y + 1 + rnd() * 2], [X + 16.5, Y + 12.4], [X + 1, Y + 12.4 - rnd() * 2]], 3.4); c.fillStyle = t; c.fill(); c.strokeStyle = alpha(K, 0.7); c.lineWidth = 1.6; c.stroke(); c.fillStyle = "rgba(200,255,240,0.16)"; c.fillRect(X + 3, Y + 2.4, 11, 2); } c.restore();
  zug(c, form); c.strokeStyle = K; c.lineWidth = 3.2; c.stroke(); fuell(c, [[kx - 22, -96], [kx + 24, -96], [kx + 23, -82], [kx - 21, -82]], "#A08A78", 2.6); oval(c, kx + 1, -96, 17, 5); c.fillStyle = "#E0561E"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); schein(c, kx + 1, -98, 40, "#FF7A2E", 0.5);
  // Holzstoß an der Seite, Gras
  for (const [a, b] of [[62, 124], [80, 114], [98, 104], [71, 110], [89, 100]] as const) { oval(c, a, b, 11, 10); c.fillStyle = "#2C1710"; c.fill(); ringe(c, a, b, 9, 8.2, rnd, "#C99A68", "#7E4E2B", 3); }
  graesBueschel(c, -112, 76, 26, NGRAS, rnd, 9); graesBueschel(c, -20, 106, 20, NGRAS, rnd, 8); graesBueschel(c, 40, 132, 26, NGRAS, rnd, 9); graesBueschel(c, 146, 100, 26, NGRAS, rnd, 9);
  c.restore();
}

/** Liegen gebliebener Kombi mit offener Haube, aus der Funken steigen. */
function auto(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(303), F = "#A9B23A";
  c.save(); c.translate(x, y); c.rotate(-0.06);
  bodenSchatten(c, 8, 28, 98, 34, 0.72, TIEF);
  schein(c, 96, 16, 100, "#FFE9A0", 0.24);
  const rad = (X: number, Y: number) => { oval(c, X, Y, 13, 13.5); c.fillStyle = "#0B0D10"; c.fill(); oval(c, X, Y, 7.4, 7.8); c.fillStyle = "#94A3AB"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.8; c.stroke(); oval(c, X, Y, 2.6, 2.8); c.fillStyle = "#3B454C"; c.fill(); };
  rad(-44, 27); rad(46, 28);
  // Karosserie
  c.beginPath(); c.moveTo(-82, 22); c.lineTo(-84, -4); c.quadraticCurveTo(-82, -12, -72, -13); c.lineTo(-56, -42); c.quadraticCurveTo(-53, -47, -46, -47); c.lineTo(14, -46); c.quadraticCurveTo(22, -45, 26, -39); c.lineTo(40, -12); c.lineTo(74, -8); c.quadraticCurveTo(84, -6, 85, 4); c.lineTo(85, 22); c.quadraticCurveTo(0, 34, -82, 22); c.closePath();
  const g = c.createLinearGradient(0, -46, 0, 28); g.addColorStop(0, shade(F, 0.3)); g.addColorStop(0.45, F); g.addColorStop(1, shade(F, -0.45)); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
  // Scheiben
  const sg = c.createLinearGradient(0, -42, 0, -12); sg.addColorStop(0, "#CFF6EC"); sg.addColorStop(1, "#4E8E8C");
  for (const p of [[[-62, -13], [-49, -40], [-30, -40], [-30, -13]], [[-25, -13], [-25, -40], [-3, -40], [-3, -13]], [[2, -13], [2, -40], [18, -39], [32, -13]]] as Pkt[][]) { fuell(c, p, sg, 2); c.save(); zug(c, p); c.clip(); c.fillStyle = "rgba(255,255,255,0.35)"; zug(c, [[p[0][0] + 4, -10], [p[0][0] + 17, -44], [p[0][0] + 23, -44], [p[0][0] + 10, -10]]); c.fill(); c.restore(); }
  // Holzleiste an der Seite, Türen, Griffe
  fuell(c, [[-80, 0], [80, 2], [80, 11], [-80, 10]], "#8A5732", 1.8); c.strokeStyle = alpha(K, 0.45); c.lineWidth = 1; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-72 + i * 17, 3 + rnd() * 2); c.lineTo(-60 + i * 17, 6 + rnd() * 2); c.stroke(); }
  c.strokeStyle = alpha(K, 0.7); c.lineWidth = 1.8; c.beginPath(); for (const X of [-28, -1, 34]) { c.moveTo(X, -12); c.lineTo(X, 22); } c.stroke(); for (const X of [-20, 8]) fuell(c, [[X, -7], [X + 9, -7], [X + 9, -4], [X, -4]], "#DDE8E4", 1.2);
  // offene Haube und Motorraum
  fuell(c, [[38, -13], [80, -9], [80, -2], [38, -3]], "#141A1E", 2); for (const [X, f] of [[50, "#FF5A4A"], [62, "#4AA8FF"], [71, "#FFD24A"]] as const) { schein(c, X, -9, 16, f, 0.8); oval(c, X, -9, 3.2, 3.2); c.fillStyle = f; c.fill(); }
  fuell(c, [[36, -14], [44, -60], [86, -54], [78, -10]].map((p) => p as Pkt), shade(F, 0.14), 2.6); fuell(c, [[41, -18], [48, -55], [81, -50], [75, -15]], shade(F, -0.28), 1.8); c.strokeStyle = alpha(K, 0.5); c.beginPath(); c.moveTo(45, -34); c.lineTo(78, -30); c.stroke();
  // Radkästen, Stoßstangen, Lampe, Rost
  for (const X of [-44, 46]) { c.beginPath(); c.arc(X, 27, 17, 3.35, 6.1); c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.strokeStyle = shade(F, 0.2); c.lineWidth = 2; c.stroke(); } rad(-44, 27); rad(46, 28);
  fuell(c, [[-90, 13], [-76, 13], [-76, 20], [-90, 20]], "#C9D3D2", 2); fuell(c, [[76, 14], [92, 13], [92, 20], [76, 21]], "#C9D3D2", 2); oval(c, 83, 2, 4, 6); c.fillStyle = "#FFF3B8"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); fuell(c, [[-86, -3], [-81, -3], [-81, 7], [-86, 7]], "#E0402E", 1.6);
  for (const [a, b, r] of [[-64, 17, 7], [-10, 19, 6], [64, 16, 5], [-68, -7, 5], [20, -42, 5]]) { rund(c, klecks(a, b, r, r * 0.55, rnd, 8, 0.5), 1); c.fillStyle = alpha("#A04E22", 0.8); c.fill(); }
  graesBueschel(c, -86, 34, 24, NGRAS, rnd, 8); graesBueschel(c, 4, 40, 20, NGRAS, rnd, 8); graesBueschel(c, 78, 36, 24, NGRAS, rnd, 8);
  c.restore();
}

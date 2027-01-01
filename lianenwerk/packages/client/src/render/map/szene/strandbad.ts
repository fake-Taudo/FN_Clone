// Karte „Strandbad“: goldener Sand mit weichen Wellen, ein roter Ziegelweg mit dunklen Randsteinen führt um das L-förmige
// Schwimmbecken. Sonnenschirme, Liegen, Handtücher, Palme, oben ein Wiesenstreifen und unten rechts das Meer.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, senk, zylinder } from "./bau";
import { freieStellen, setzePflanze, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { BUSCH_R, GRUEN2, buschBild, gaensebluemchen, graesBueschel, stein } from "./laub";
import { muschel, seestern } from "./lagune";
import { mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, klecks, mix, oval, rund, schlagschatten, setze, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { PALMGRUEN, PALME_R, palmeBild } from "./tropen";
import { weichAlle } from "./wasser";

const SCHATTEN = "#5A2A3E", GRAS: [string, string, string] = ["#4E5E1A", "#7E8E2A", "#B8C04A"];
const ZIEGEL = ["#DE5A30", "#D24E2A", "#E4683C", "#C8421E", "#DC5630", "#E87048", "#B43A1A"];
/** Gerade Stücke des Wegs in Zellen: [x0, y0, x1, y1]. */
const STUECKE: [number, number, number, number][] = [[-20, 2.15, 52, 2.15], [5.83, 13.85, 26.27, 13.85], [17.85, 8.5, 26.27, 8.5], [23.15, 5.2, 26.27, 5.2], [5.83, 2.15, 5.83, 13.85], [17.85, 2.15, 17.85, 8.5], [23.15, 2.15, 23.15, 5.2], [26.27, 2.15, 26.27, 13.85]];
const WASSER: Pkt[] = [[19.02, 3.28], [22, 3.28], [22, 6.33], [25.15, 6.33], [25.15, 7.42], [19.02, 7.42]].map(([x, y]) => [x * CELL, y * CELL] as Pkt);
const RAND: Pkt[] = [[18.42, 2.72], [22.58, 2.72], [22.58, 5.77], [25.73, 5.77], [25.73, 7.93], [18.42, 7.93]].map(([x, y]) => [x * CELL, y * CELL] as Pkt);

export const STRANDBADTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, buschBild(m, "strandgruen", GRUEN2, i % 4, false), BUSCH_R, x, y, 0.72 + z * 0.22, z > 0.5, SCHATTEN);

export function maleStrandbad(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 341;
  sand(m, { stufen: ["#C07E3E", "#D4964C", "#E0A95C", "#E8B668", "#F0C47A", "#F8D490"], hell: "#FFE6A8", dunkel: "#B8763A" }, S, () => 0);
  sandwellen(m, S);
  gruenstreifen(m, S);
  meer(m, def, S);
  randsteine(m); ziegelweg(m);
  becken(m, S);
  handtuch(c, 372, 842, 52, 104, -0.05, "#E8C9DE", "#B8669C"); handtuch(c, 462, 832, 50, 100, 0.02, "#DCD6C0", "#7F8E4A"); handtuch(c, 556, 830, 50, 100, 0.05, "#E4C6E0", "#A65AA8");
  streu(m, def, rt, S);
  // Palme mit Blüten unten links
  bodenSchatten(c, 124, 742, 150, 70, 0.4, SCHATTEN); for (const [x, y, f] of [[40, 760, "#3F7FE8"], [76, 800, "#F0503C"], [146, 806, "#9A6AD8"], [22, 826, "#FF9A2E"], [110, 842, "#F05A9A"]] as const) bromelie(c, x, y, 25, f);
  setze(m, palmeBild(m, "d", PALMGRUEN, 1), 104, 712, 128 / PALME_R);
}

/** Breite, weiche Sandwellen mit Licht oben und Schatten unten. */
function sandwellen(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 3);
  for (let i = 0; i < 120; i++) { const r = wuerfel(50015 + i * 37); const x = -700 + r() * 3000, y = -100 + r() * 1400, l = 80 + r() * 190, h = 5 + r() * 9; if (!sichtbar(m, x, y, l)) continue; c.beginPath(); c.moveTo(x - l, y); c.bezierCurveTo(x - l * 0.4, y - h * 1.6, x + l * 0.3, y + h * 1.3, x + l, y - h * 0.3); c.bezierCurveTo(x + l * 0.3, y + h * 2.5, x - l * 0.4, y + h * 0.3, x - l, y); c.fillStyle = alpha("#B4702E", 0.1 + r() * 0.07); c.fill(); c.beginPath(); c.moveTo(x - l, y - 2); c.bezierCurveTo(x - l * 0.4, y - h * 1.6 - 2, x + l * 0.3, y + h * 1.3 - 2, x + l, y - h * 0.3 - 2); c.strokeStyle = alpha("#FFE9B4", 0.24); c.lineWidth = 2.4; c.stroke(); }
}

/** Wiese mit Steinen, Blumen und Tontöpfen hinter der Mauer am oberen Rand. */
function gruenstreifen(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 5), A = m.A; if (A.y0 > 60) return;
  const g = c.createLinearGradient(0, -300, 0, 46); g.addColorStop(0, "#56661C"); g.addColorStop(1, "#7C8A30"); c.fillStyle = g; c.fillRect(A.x0, A.y0, A.x1 - A.x0, 46 - A.y0);
  for (let i = 0; i < 420; i++) { const r = wuerfel(54016 + i * 37); const x = -700 + r() * 3000, y = -460 + r() * 500, q = 14 + r() * 34; if (!sichtbar(m, x, y, 50)) continue; oval(c, x, y, q, q * 0.5); c.fillStyle = alpha(r() > 0.5 ? "#9EAA44" : "#3E4C12", 0.16); c.fill(); }
  if (m.fein) for (let i = 0; i < 300; i++) { const x = -700 + r() * 3000, y = -460 + r() * 498, z = wuerfel(i + 9); if (sichtbar(m, x, y, 30)) graesBueschel(c, x, y, 13 + r() * 13, GRAS, z, 6); }
  for (let i = 0; i < 64; i++) { const r = wuerfel(58017 + i * 37); const x = -700 + r() * 3000, y = -440 + r() * 466, w = r(), z = wuerfel(i * 3 + 5); if (!sichtbar(m, x, y, 50)) continue; if (w < 0.36) stein(c, x, y, 11 + r() * 13, "#A8785E", z); else if (w < 0.66) gaensebluemchen(c, x, y, 8, z, r() > 0.5 ? "#FFC23A" : "#FFFFFF", "#C8641A"); else if (w < 0.82) bromelie(c, x, y, 17, ["#F0503C", "#FF9A2E", "#F05A9A"][i % 3]); else { zylinder(c, x, y + 10, 14, 22, "#C86A3A", { ringe: [0.84], ring: "#E08A56", r2: 10 }); graesBueschel(c, x, y - 8, 24, GRAS, z, 9); } }
  for (let i = 0; i < 20; i++) { const r = wuerfel(62018 + i * 37); const x = -680 + i * 152 + r() * 60, y = -150 - r() * 210; if (sichtbar(m, x, y, 130)) setzePflanze(m, buschBild(m, "strandgruen", GRUEN2, i % 4, false), BUSCH_R, x, y, 0.8 + r() * 0.3, r() > 0.5, "#1E2A08"); }
  // Beet gleich hinter der Mauer: Steine, Töpfe, Blumen, Halme
  for (let i = 0; i < 58; i++) { const z = wuerfel(i * 11 + S), x = -680 + i * 51 + z() * 26, y = 4 + z() * 26, w = z(); if (!sichtbar(m, x, y, 50)) continue; if (w < 0.3) { stein(c, x, y, 13 + z() * 9, "#A8785E", z); stein(c, x + 20, y + 5, 7 + z() * 4, "#B88A6E", z); } else if (w < 0.42) { zylinder(c, x, y + 10, 15, 24, "#C86A3A", { ringe: [0.84], ring: "#E08A56", r2: 11 }); bromelie(c, x, y - 15, 17, ["#F0503C", "#FFB23A", "#F05A9A"][i % 3]); } else if (w < 0.62) for (let k = 0; k < 3; k++) gaensebluemchen(c, x + k * 17 - 14, y + (k % 2) * 9, 7.5, z, ["#FFC23A", "#FFFFFF", "#FF9AC0"][i % 3], "#C8641A"); else graesBueschel(c, x, y + 10, 24 + z() * 12, w > 0.8 ? ["#9A8A3A", "#C8B45A", "#E8DA8A"] : GRAS, z, 10); }
  kasten(c, A.x0, 44, A.x1 - A.x0, 9, alpha("#2A1E10", 0.35), 0);
}

/** Meer unten rechts: Schaumsaum, flaches Türkis, nasser Sand. */
function meer(m: Maler, def: MapDef, S: number): void {
  const c = m.c, p = def.wasser[1].map(([x, y]) => [x > 32 ? 2600 : x * CELL, y > 18 ? 1900 : y * CELL] as Pkt), r = wuerfel(S + 6); c.save(); c.lineJoin = "round";
  for (const [w, f, a] of [[96, "#B8742E", 0.2], [66, "#C98A48", 0.35], [44, "#FFF0CC", 0.4]] as const) { weichAlle(c, [p]); c.lineWidth = w; c.strokeStyle = alpha(f, a); c.stroke(); }
  weichAlle(c, [p], 0, -8); c.lineWidth = 16; c.strokeStyle = "#FFFFFF"; c.stroke(); weichAlle(c, [p]); const g = c.createLinearGradient(0, 800, 0, 1300); g.addColorStop(0, "#5FE8CE"); g.addColorStop(0.3, "#3CCFC0"); g.addColorStop(1, "#1E8FA8"); c.fillStyle = g; c.fill(); c.clip();
  for (const [dy, w, a] of [[14, 9, 0.85], [34, 4, 0.5], [60, 3, 0.35]] as const) { weichAlle(c, [p], 0, dy); c.lineWidth = w; c.strokeStyle = alpha("#E9FFF8", a); c.stroke(); }
  for (let i = 0; i < 60; i++) { const r = wuerfel(66019 + i * 37); const x = 1000 + r() * 1500, y = 850 + r() * 800, w = 14 + r() * 40; if (!sichtbar(m, x, y, 60)) continue; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 7, x + w, y); c.strokeStyle = alpha("#D6FFF6", 0.34); c.lineWidth = 2; c.stroke(); } c.restore();
}

const laengs = (s: [number, number, number, number]): boolean => s[1] === s[3];
/** Dunkle, violettgraue Randsteine beiderseits des Wegs, mit Schatten in den Sand. */
function randsteine(m: Maler): void {
  const c = m.c, B = 51;
  schlagschatten(m, (k) => { k.beginPath(); for (const [a, b, d, e] of STUECKE) k.rect(a * CELL - B, b * CELL - B, (d - a) * CELL + 2 * B, (e - b) * CELL + 2 * B); }, 9, 15, 9, 0.46, "#8A4A3A");
  for (const [a, b, d, e] of STUECKE) kasten(c, a * CELL - B, b * CELL - B, (d - a) * CELL + 2 * B, (e - b) * CELL + 2 * B, "#3E2E3A", 0);
  for (const s of STUECKE) { const [a, b, d, e] = s.map((v) => v * CELL);
    const l = (laengs(s) ? d - a : e - b) + 2 * B;
    for (const o of [-39.5, 39.5]) for (let q = 0, i = 0; q < l; i++) { const r = wuerfel(Math.round(a * 3 + b * 7 + q * 11 + o)), w = Math.min(l - q, 37 + r() * 8), X = laengs(s) ? a - B + q : a + o - 11.5, Y = laengs(s) ? b + o - 11.5 : b - B + q, W = laengs(s) ? w - 1.6 : 23, H = laengs(s) ? 23 : w - 1.6; q += w; if (!sichtbar(m, X, Y, 60)) continue; const f = shade("#735E6A", (r() - 0.5) * 0.16); rund(c, [[X, Y], [X + W, Y], [X + W, Y + H], [X, Y + H]], 3); c.fillStyle = f; c.fill(); if (!m.fein) continue; linie(c, [[X + 3, Y + 1.6], [X + W - 3, Y + 1.6]], alpha("#C8B2BE", 0.4), 2); linie(c, [[X + 3, Y + H - 1.4], [X + W - 3, Y + H - 1.4]], alpha("#2A1C26", 0.35), 2.2); for (let k = 0; k < 3; k++) { oval(c, X + r() * W, Y + r() * H, 1.3, 1); c.fillStyle = alpha("#2A1C26", 0.4); c.fill(); } } }
}
/** Zwei Reihen roter Ziegel, jede ein bisschen anders. */
function ziegelweg(m: Maler): void {
  const c = m.c, B = 27.5;
  for (const [a, b, d, e] of STUECKE) kasten(c, a * CELL - B, b * CELL - B, (d - a) * CELL + 2 * B, (e - b) * CELL + 2 * B, "#7A2410", 0);
  const gelegt: [number, number, number, number][] = [];
  for (const s of STUECKE) { const [a, b, d, e] = s.map((v) => v * CELL), l = (laengs(s) ? d - a : e - b) + 2 * B;
    for (const [n, o] of [-13.5, 13.5].entries()) for (let q = 0; q < l; ) { const r = wuerfel(Math.round(a * 5 + b * 3 + q * 13 + n * 977)); let w = 23 + r() * 10; if (l - q - w < 12) w = l - q; const X = laengs(s) ? a - B + q : a + o - 13, Y = laengs(s) ? b + o - 13 : b - B + q, W = laengs(s) ? w : 26, H = laengs(s) ? 26 : w; q += w; if (!sichtbar(m, X, Y, 50) || gelegt.some(([x0, y0, x1, y1]) => X + W / 2 > x0 && X + W / 2 < x1 && Y + H / 2 > y0 && Y + H / 2 < y1)) continue;
      const f = shade(ZIEGEL[Math.floor(r() * ZIEGEL.length)], (r() - 0.5) * 0.08), P: Pkt[] = [[X + 0.9 + r(), Y + 0.9 + r()], [X + W - 0.9 - r(), Y + 0.9 + r()], [X + W - 0.9 - r(), Y + H - 1.2 - r()], [X + 0.9 + r(), Y + H - 1.2 - r()]]; rund(c, P, 4.5); c.fillStyle = f; c.fill(); if (!m.fein) continue;
      linie(c, [[P[0][0] + 3, P[0][1] + 1.6], [P[1][0] - 3, P[1][1] + 1.6]], alpha("#FFC8A0", 0.42), 2.2); linie(c, [[P[3][0] + 3, P[3][1] - 1.2], [P[2][0] - 3, P[2][1] - 1.2]], alpha("#5A1406", 0.4), 2.2); for (let k = 0; k < 4; k++) { oval(c, X + 4 + r() * (W - 8), Y + 5 + r() * (H - 10), 1 + r() * 1.6, 0.9 + r()); c.fillStyle = alpha(r() > 0.5 ? "#FFB48A" : "#7A2410", 0.4); c.fill(); } }
    gelegt.push([a - B, b - B, d + B, e + B]); }
}

/** Schwimmbecken: breiter heller Rand, sandiger Boden oben, Türkis unten, Leiter links. */
function becken(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 8); if (!sichtbar(m, 1100, 270, 300)) return;
  schlagschatten(m, (k) => zug(k, RAND), 10, 12, 8, 0.34, "#4A1A1A"); fuell(c, RAND, "#8E8290", 0);
  // Randplatten: entlang jeder Kante
  for (let i = 0; i < 6; i++) { const a = RAND[i], b = RAND[(i + 1) % 6], a2 = WASSER[i], b2 = WASSER[(i + 1) % 6], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 42)), L = (u: Pkt, v: Pkt, t: number): Pkt => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; for (let k = 0; k < n; k++) { const P = [L(a, b, k / n), L(a, b, (k + 1) / n), L(a2, b2, (k + 1) / n), L(a2, b2, k / n)], X = (P[0][0] + P[2][0]) / 2, Y = (P[0][1] + P[2][1]) / 2; fuell(c, P.map(([x, y]) => [X + (x - X) * 0.97, Y + (y - Y) * 0.97] as Pkt), shade(i === 0 || i === 2 ? "#ADA0AE" : i === 3 ? "#9A8C9C" : "#A2949F", (r() - 0.5) * 0.1), 1.2, "#564656"); } }
  c.save(); zug(c, WASSER); const g = c.createLinearGradient(0, WASSER[0][1], 0, WASSER[4][1]); g.addColorStop(0, "#B9C49A"); g.addColorStop(0.3, "#8FCBAE"); g.addColorStop(0.62, "#4FC4BC"); g.addColorStop(1, "#2CB0B4"); c.fillStyle = g; c.fill(); c.clip();
  // Wand oben und Kachelboden
  for (const [x, y, w] of [[WASSER[0][0], WASSER[0][1], 149], [WASSER[2][0], WASSER[2][1], 158]] as const) { kasten(c, x, y, w, 13, "#4A3A4A", 0); kasten(c, x, y + 13, w, 7, alpha("#4A3A4A", 0.24), 0); }
  for (let i = 0; i < 12; i++) linie(c, [[WASSER[0][0] + i * 30, 160], [WASSER[0][0] + i * 30, 380]], alpha("#FFFFFF", 0.1), 2); for (let j = 0; j < 8; j++) linie(c, [[940, 190 + j * 26], [1270, 190 + j * 26]], alpha("#FFFFFF", 0.1), 2);
  for (let i = 0; i < 34; i++) { const x = 945 + r() * 320, y = 190 + r() * 180, w = 12 + r() * 26; rund(c, klecks(x, y, w, w * 0.45, r, 7, 0.5), 8); c.strokeStyle = alpha("#E6FFF6", 0.3); c.lineWidth = 1.6; c.stroke(); }
  zug(c, WASSER.map(([x, y]) => [x + 3, y] as Pkt)); c.strokeStyle = alpha("#0E4A58", 0.28); c.lineWidth = 16; c.stroke(); c.restore(); zug(c, WASSER); c.strokeStyle = "#3E2E3E"; c.lineWidth = 2.4; c.stroke();
  // Leiter
  for (const y of [292, 326]) { linie(c, [[962, y + 34], [962, y + 66]], "#2E7E92", 7); for (const [f, w] of [["#3A2A38", 10.5], ["#8A6E80", 6.6], ["#C8B2C0", 2.2]] as const) { c.beginPath(); c.moveTo(930, y + 22); c.lineTo(930, y + 4); c.quadraticCurveTo(931, y - 8, 943, y); c.lineTo(962, y + 18); c.lineTo(962, y + 36); c.strokeStyle = f; c.lineWidth = w; c.lineJoin = c.lineCap = "round"; c.stroke(); } }
}

/** Gestreiftes Badehandtuch mit Falten; (x, y) = Mitte. */
function handtuch(c: Ctx, x: number, y: number, b: number, h: number, a: number, hell: string, f: string): void {
  c.save(); c.translate(x, y); c.rotate(a); const P: Pkt[] = [[-b / 2, -h / 2], [b / 2, -h / 2 + 3], [b / 2 + 2, h / 2 - 6], [b / 2 - 10, h / 2], [-b / 2 + 4, h / 2 + 3], [-b / 2 - 1, h / 2 - 8]];
  rund(c, P.map(([u, v]) => [u + 4, v + 6] as Pkt), 4); c.fillStyle = alpha(SCHATTEN, 0.34); c.fill(); rund(c, P, 4); c.fillStyle = hell; c.fill(); c.save(); c.clip(); for (let i = 0; i < 4; i++) kasten(c, -b / 2 + 5 + i * b * 0.26, -h, b * 0.12, h * 2, alpha(f, 0.85), 0); for (const q of [-0.2, 0.24]) { linie(c, [[-b, q * h], [b, q * h + 7]], alpha("#4A2A4A", 0.14), 7); linie(c, [[-b, q * h - 5], [b, q * h + 2]], alpha("#FFFFFF", 0.3), 4); } c.restore(); rund(c, P, 4); c.strokeStyle = alpha(shade(f, -0.5), 0.8); c.lineWidth = 1.8; c.stroke();
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) linie(c, [[-b / 2 + 3 + (i * (b - 6)) / 8, (s * h) / 2 + 1], [-b / 2 + 3 + (i * (b - 6)) / 8, (s * h) / 2 + s * 6]], hell, 1.6); c.restore();
}
/** Rosettenpflanze mit bunter Mitte. */
function bromelie(c: Ctx, x: number, y: number, r: number, f: string): void {
  bodenSchatten(c, x + 4, y + 7, r * 1.3, r * 0.8, 0.36, SCHATTEN); for (let k = 0; k < 2; k++) for (let i = 0; i < 9 - k * 2; i++) { const a = i * (6.283 / (9 - k * 2)) + k * 0.3, R = r * (1 - k * 0.38), X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R * 0.86, nx = -Math.sin(a) * r * 0.2, ny = Math.cos(a) * r * 0.2; weich(c, [[x, y], [(x + X) / 2 + nx, (y + Y) / 2 + ny], [X, Y], [(x + X) / 2 - nx, (y + Y) / 2 - ny]]); c.fillStyle = k ? f : shade(mix("#4E9A2E", f, 0.1), (i % 2) * 0.12); c.fill(); c.strokeStyle = alpha(k ? shade(f, -0.5) : "#1E4A10", 0.8); c.lineWidth = 1.4; c.stroke(); } kreis(c, x, y, r * 0.16, "#FFE27A", 1.2, shade(f, -0.5));
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  for (const p of freieStellen(def, rt, S + 1, 40, 100, 70)) { const r = stelleZufall(p), w = r(); if (p[1] < 120 || !sichtbar(m, p[0], p[1], 50)) continue; if (w < 0.24) muschel(c, p[0], p[1], 10 + r() * 4, r); else if (w < 0.34) seestern(c, p[0], p[1], 13, ["#FF7A5A", "#FFB23A"][Math.floor(r() * 2)], r); else if (w < 0.5) for (let i = 0; i < 3; i++) stein(c, p[0] + i * 11 - 9, p[1] + (i % 2) * 7, 4 + r() * 3, "#C89A6A", r); else if (w < 0.68) fusspuren(c, p[0], p[1], r() * 6.28); else if (w < 0.8) graesBueschel(c, p[0], p[1], 20 + r() * 9, ["#8A8A3A", "#B8B04E", "#E0D67A"], r, 9); else for (let i = 0; i < 4; i++) { oval(c, p[0] + (r() - 0.5) * 30, p[1] + (r() - 0.5) * 20, 1.6 + r() * 1.6, 1.3); c.fillStyle = alpha("#8A5226", 0.55); c.fill(); } }
  muschel(c, 776, 846, 24, wuerfel(5));
}
function fusspuren(c: Ctx, x: number, y: number, a: number): void {
  for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1, X = x + Math.cos(a) * i * 17 - Math.sin(a) * s * 6, Y = y + Math.sin(a) * i * 17 + Math.cos(a) * s * 6; oval(c, X, Y, 6.4, 3.8, a); c.fillStyle = alpha("#A8682C", 0.42); c.fill(); for (let k = -1; k < 2; k++) { oval(c, X + Math.cos(a + k * 0.5) * 8, Y + Math.sin(a + k * 0.5) * 8, 1.9, 1.6); c.fill(); } }
}

/** Großer rot-weißer Sonnenschirm von schräg oben, mit Sockel und langem Schatten; (x, y) = Fuß. */
export function sonnenschirm(m: Maler, x: number, y: number, g: number, v: number): void {
  const c = m.c, r = g * 62, oy = y - r * 0.72, w0 = 0.3927 + v * 0.1;
  c.save(); c.beginPath(); for (let i = 0; i < 8; i++) { const a = w0 + i * 0.7854; c.lineTo(x + 30 + Math.cos(a) * r, y + 46 + Math.sin(a) * r * 0.84); } c.closePath(); c.fillStyle = alpha("#7A3A4A", 0.3); c.fill();
  // Sockel und Stab
  fuell(c, [[x - 27, y + 16], [x - 20, y + 2], [x + 20, y + 2], [x + 27, y + 16], [x + 18, y + 30], [x - 18, y + 30]], senk(c, y, y + 30, "#8A6A6A", 0.14, 0.3), 2.2); kasten(c, x - 5, oy, 10, y + 14 - oy, "#8A3A34", 2);
  const P = (i: number, q = 1): Pkt => { const a = w0 + i * 0.7854; return [x + Math.cos(a) * r * q, oy + Math.sin(a) * r * 0.84 * q]; };
  for (let i = 0; i < 8; i++) { const a = P(i), b = P(i + 1), f = i % 2 ? "#F3DCC4" : "#DE3A28", licht = Math.sin(w0 + (i + 0.5) * 0.7854) * -0.13 - 0.02; fuell(c, [[x, oy - 7], a, b], shade(f, licht), 1.6, "#6A1A14"); linie(c, [[x + (a[0] - x) * 0.12, oy - 6], a], alpha("#FFFFFF", 0.25), 2); fuell(c, [a, b, [b[0] * 0.995 + x * 0.005, b[1] + 8], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 12], [a[0] * 0.995 + x * 0.005, a[1] + 8]], shade(f, licht - 0.16), 1.5, "#6A1A14"); }
  c.beginPath(); for (let i = 0; i < 8; i++) { const [a, b] = P(i, 0.52); if (i) c.lineTo(a, b - 3); else c.moveTo(a, b - 3); } c.closePath(); c.strokeStyle = alpha("#6A1A14", 0.24); c.lineWidth = 2; c.stroke(); kreis(c, x, oy - 8, 9, "#B85A4A", 2); kreis(c, x - 2, oy - 11, 5, "#E89A86"); c.restore();
}
/** Sonnenliege mit rosa Polster; längs nach unten. */
export function sonnenliege(c: Ctx, x: number, y: number, r: number): void {
  const b = r * 0.78, o = y - r * 1.16, u = y + r * 1.06; fuell(c, [[x - b * 1.16, o + 16], [x + b * 0.8, o + 16], [x + b * 0.8, u + 18], [x - b * 1.16, u + 18]], alpha("#7A3A4A", 0.34), 0); for (const s of [-0.7, 0.7]) kasten(c, x + s * b - 5, u + 5, 10, 11, "#4A1E1E", 1.8);
  kasten(c, x - b, o, b * 2, u - o + 8, senk(c, o, u, "#A8483E", 0.1, 0.24), 2.4); fuell(c, [[x - b * 0.9, o + 5], [x + b * 0.9, o + 5], [x + b * 0.92, o + r * 0.74], [x - b * 0.92, o + r * 0.74]], senk(c, o, o + r * 0.74, "#E2B6AC", 0.16, 0.06), 1.8, "#8A4A44"); fuell(c, [[x - b * 0.92, o + r * 0.74], [x + b * 0.92, o + r * 0.74], [x + b * 0.92, u - 2], [x - b * 0.92, u - 2]], senk(c, o + r * 0.74, u, "#F4C8BC", 0.1, 0.1), 1.8, "#8A4A44");
  kasten(c, x - b * 0.92, u - 9, b * 1.84, 8, "#9A8A98", 1.5, "#5A3A44"); rund(c, [[x - b * 0.66, o + 9], [x + b * 0.66, o + 9], [x + b * 0.62, o + r * 0.5], [x - b * 0.62, o + r * 0.5]], 8); c.fillStyle = "#FFEDE4"; c.fill(); c.strokeStyle = alpha("#8A4A44", 0.6); c.lineWidth = 1.4; c.stroke(); for (const q of [0.3, 0.64]) linie(c, [[x - b * 0.9, o + r * 0.74 + (u - o - r * 0.74) * q], [x + b * 0.9, o + r * 0.74 + (u - o - r * 0.74) * q]], alpha("#B8706A", 0.4), 1.8);
}
/** Runder Holztisch mit Bananenschale und Erdbeergetränk. */
export function strandtisch(c: Ctx, x: number, y: number, r: number): void {
  const R = r * 1.06; oval(c, x - 5, y + R * 0.5, R * 1.12, R * 0.84); c.fillStyle = alpha("#7A3A4A", 0.36); c.fill(); for (const [a, b] of [[-0.56, 0.72], [0.56, 0.72]] as const) kasten(c, x + a * R - 6, y + b * R, 12, 15, "#4A1A20", 1.8); oval(c, x, y + 8, R, R * 0.9); c.fillStyle = "#4E1E26"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); oval(c, x, y, R, R * 0.9); const g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, 4, x, y, R); g.addColorStop(0, "#B4565A"); g.addColorStop(1, "#7E323E"); c.fillStyle = g; c.fill(); c.stroke(); for (const q of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(x, y, R * 0.96, R * 0.86, 0, q - 0.1, q + 2.2); c.strokeStyle = alpha("#4E1E26", 0.24); c.lineWidth = 1.5; c.stroke(); }
  // Schale mit Bananen
  const sx = x + R * 0.3, sy = y + R * 0.16; oval(c, sx + 2, sy + 8, R * 0.5, R * 0.34); c.fillStyle = alpha("#3A1018", 0.4); c.fill(); oval(c, sx, sy + 3, R * 0.5, R * 0.4); c.fillStyle = "#1E7E96"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.34; oval(c, sx + Math.cos(a) * R * 0.42, sy + 3 + Math.sin(a) * R * 0.32, 2.4, 2.2); c.fillStyle = "#8FE0E8"; c.fill(); }
  // vier Bananen, am Stiel verbunden
  const ax = sx + R * 0.34, ay = sy - R * 0.34; for (let i = 0; i < 4; i++) { const w = 2.5 + i * 0.27, l = R * (0.86 - i * 0.03), tx = ax + Math.cos(w) * l, ty = ay + Math.sin(w) * l * 0.9, qx = (ax + tx) / 2 + Math.sin(w) * l * 0.34, qy = (ay + ty) / 2 - Math.cos(w) * l * 0.34, d = R * 0.17; c.beginPath(); c.moveTo(ax - 2, ay - 2); c.quadraticCurveTo(qx + d * 0.5, qy + d, tx, ty); c.quadraticCurveTo(qx - d * 0.9, qy - d * 0.7, ax - 2, ay - 2); c.closePath(); c.fillStyle = i % 2 ? "#FFD82E" : "#F6C01A"; c.fill(); c.strokeStyle = "#7A4E08"; c.lineWidth = 1.7; c.stroke(); kreis(c, tx, ty, 2, "#5A3A10"); } oval(c, ax, ay, 5, 4.4); c.fillStyle = "#6A4A12"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.4; c.stroke();
  // Glas
  const gx = x - R * 0.34, gy = y - R * 0.3; kasten(c, gx - 2.4, gy + 5, 4.8, 17, "#E8C8E8", 1.3, "#7A4A7A"); oval(c, gx, gy + 23, 9, 4); c.fillStyle = "#F0DCF0"; c.fill(); c.strokeStyle = "#7A4A7A"; c.lineWidth = 1.3; c.stroke(); fuell(c, [[gx - 14, gy - 12], [gx + 14, gy - 12], [gx + 8, gy + 8], [gx - 8, gy + 8]], "#FF8FC0", 1.8, "#8A3A6A"); oval(c, gx, gy - 12, 14, 7); c.fillStyle = "#FFC2DC"; c.fill(); c.stroke(); linie(c, [[gx + 2, gy - 12], [gx + 13, gy - 31]], "#7A3A9A", 4); oval(c, gx - 6, gy - 13, 4, 2); c.fillStyle = "#FFFFFF"; c.fill();
}
/** Sandburg mit Türmchen, Fähnchen und Seetang. */
export function sandburg(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.5, r * 2, r * 0.9, 0.42, SCHATTEN); rund(c, klecks(x, y + r * 0.34, r * 1.14, r * 0.58, rnd, 13, 0.12), 6); c.fillStyle = "#D09A52"; c.fill(); c.strokeStyle = "#7A4A1E"; c.lineWidth = 2; c.stroke();
  const turm = (a: number, b: number, w: number, h: number): void => { const X = x + a * r, Y = y + b * r; zylinder(c, X, Y, w * r, h * r, "#E8B668", { oben: "#F8D490", flach: 0.4, r2: w * r * 0.9 }); for (let i = 0; i < 5; i++) { const q = -0.9 + i * 0.45; kasten(c, X + q * w * r - w * r * 0.16, Y - h * r - w * r * 0.24, w * r * 0.32, w * r * 0.34, "#F4CC84", 1.4, "#7A4A1E"); } oval(c, X, Y - h * r * 0.45, w * r * 0.26, w * r * 0.36); c.fillStyle = "#7A4A1E"; c.fill(); };
  turm(-0.02, -0.1, 0.36, 0.86); turm(-0.62, 0.34, 0.28, 0.54); turm(0.6, 0.3, 0.3, 0.6); quader2(c, x, y + r * 0.62, r * 0.84, r * 0.36); linie(c, [[x, y - r * 1.02], [x, y - r * 1.6]], K, 3.4); fuell(c, [[x + 1, y - r * 1.6], [x + r * 0.46, y - r * 1.44], [x + 1, y - r * 1.26]], "#E8402E", 1.8);
  // Seetang
  for (const [a, b, w] of [[0.9, 0.5, 0.5], [-0.86, 0.74, 2.3], [0.3, 0.92, 0.1]] as const) { let X = x + a * r, Y = y + b * r; for (let i = 0; i < 4; i++) { const q = w + (i % 2 ? 0.5 : -0.5); weich(c, [[X - 4, Y], [X + Math.cos(q) * 9, Y - 7], [X + Math.cos(q) * 19, Y + Math.sin(q) * 11], [X + Math.cos(q) * 9, Y + 8]]); c.fillStyle = i % 2 ? "#5E6A12" : "#7C8A1E"; c.fill(); c.strokeStyle = "#2A3206"; c.lineWidth = 1.4; c.stroke(); X += Math.cos(w) * 11; Y += Math.sin(w) * 8; } }
}
const quader2 = (c: Ctx, x: number, y: number, b: number, h: number): void => { fuell(c, [[x - b / 2, y - h], [x + b / 2, y - h], [x + b / 2 + 4, y], [x - b / 2 - 4, y]], senk(c, y - h, y, "#E0AC5E", 0.14, 0.2), 2, "#7A4A1E"); c.beginPath(); c.moveTo(x - b * 0.14, y); c.lineTo(x - b * 0.14, y - h * 0.4); c.quadraticCurveTo(x, y - h * 0.9, x + b * 0.14, y - h * 0.4); c.lineTo(x + b * 0.14, y); c.closePath(); c.fillStyle = "#6A3E18"; c.fill(); };
/** Bunter Wasserball. */
export function strandball(c: Ctx, x: number, y: number, r: number): void {
  oval(c, x + r * 0.3, y + r * 0.66, r * 1.05, r * 0.5); c.fillStyle = alpha(SCHATTEN, 0.4); c.fill(); c.save(); oval(c, x, y, r, r); c.fillStyle = "#FFFFFF"; c.fill(); c.clip(); for (let i = 0; i < 6; i += 1) { const a = -2 + i * 1.047; c.beginPath(); c.moveTo(x - r * 0.2, y - r * 0.3); c.arc(x - r * 0.2, y - r * 0.3, r * 2, a, a + 1.047); c.closePath(); c.fillStyle = ["#E8402E", "#FFFFFF", "#FFC62E", "#FFFFFF", "#3A8FE8", "#FFFFFF"][i]; c.fill(); } const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.06); g.addColorStop(0, "rgba(255,255,255,0.6)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(60,20,50,0.45)"); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); oval(c, x, y, r, r); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); kreis(c, x - r * 0.2, y - r * 0.3, r * 0.17, "#FFFFFF", 1.4);
}

/** Lichtnetz im Becken und auslaufende Wellen am Strand. */
export function strandbadBoden(L: LebenBild): void {
  const c = L.c; c.save(); zug(c, WASSER); c.clip();
  for (let i = 0; i < 9; i++) { const q = mod(L.t * 0.08 + i * 0.13, 1), x = 960 + ((i * 53) % 290), y = 185 + ((i * 37) % 170) + Math.sin(L.t * 0.8 + i) * 4, w = 18 + q * 26; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.5, y - 6, x, y); c.quadraticCurveTo(x + w * 0.5, y + 6, x + w, y); c.strokeStyle = alpha("#F0FFFA", Math.sin(q * 3.14) * 0.6); c.lineWidth = 2.2; c.stroke(); } c.restore();
  const p = L.def.wasser[1].map(([x, y]) => [x > 32 ? 2600 : x * CELL, y > 18 ? 1900 : y * CELL] as Pkt); for (let i = 0; i < 2; i++) { const q = mod(L.t * 0.16 + i * 0.5, 1), d = (1 - q) * 46 - 12; weichAlle(c, [p], 0, d); c.strokeStyle = alpha("#FFFFFF", Math.sin(q * 3.14) * 0.7); c.lineWidth = 3 + q * 5; c.stroke(); }
}

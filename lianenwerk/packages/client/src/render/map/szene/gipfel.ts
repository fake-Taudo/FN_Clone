// Karte „Schneegipfel-Observatorium“: glitzernder Schnee, freigeschaufelte Steinplatten, blankes Eis, verschneite Tannen,
// Sternwarte mit Teleskop und eine Berghütte.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, bretter, fenster, fuell, kasten, kreis, linie, niete, senk, walze } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { TANNE_R, stein, tanneBild, type Laubton } from "./laub";
import { alpha, bodenSchatten, klecks, ortSeed, oval, rund, schein, setze, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { amWeg, steinweg, vonAussen, wegAbstand, type Steinton } from "./wege";
import { abschnitte, eisbahn, wegweiser } from "./wege2";

const SCHNEETANNE: Laubton = { tief: "#17455A", dunkel: "#2C6E78", mittel: "#5E9FA6", hell: "#CDE8F2", licht: "#FFFFFF" };
const SCHATTEN = "#2C5688";
const TON: Steinton = { platte: ["#A9BACB", "#B7C6D4", "#9DB0C4", "#C2CFDB", "#AEBDCC"], flanke: "#5F7893", bett: "#7E97B0", kiesel: ["#8FA5BB", "#7D94AC", "#A5B8CA", "#6F87A0"], gras: ["#C4DDF0", "#E6F3FC", "#FFFFFF"] };
export const GIPFELTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, tanneBild(m, "schnee", SCHNEETANNE, i % 4), TANNE_R, x, y + 34, 0.78 + z * 0.24, z > 0.5, SCHATTEN, 0.42);

export function maleGipfel(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 101;
  sand(m, { stufen: ["#7FA8D4", "#A3C5E6", "#C3DCF2", "#DCECF9", "#EEF7FE", "#FFFFFF"], hell: "#FFFFFF", dunkel: "#7FAEDB" }, S, schattenKarte(def, rt, 0.4));
  wehen(m, rt, S);
  steinweg(m, rt, TON, S);
  for (const { p, s } of abschnitte(def, rt, "eis")) eisbahn(m, p, s.von, s.bis, S + s.von);
  wegrand(m, rt, S);
  for (const p of freieStellen(def, rt, S + 1, 54, 84, 66)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.3) schneehaufen(c, p[0], p[1], 14 + r() * 12, r);
    else if (w < 0.55) { const g = 15 + r() * 9; stein(c, p[0], p[1], g, "#8DA0B6", r); haube(c, p[0] - 1, p[1] - g * 0.62, g * 0.72, r); stein(c, p[0] + g * 1.2, p[1] + g * 0.5, g * 0.5, "#9FB0C4", r); }
    else if (w < 0.75) for (let i = 0, a = r() * 6.28; i < 6; i++) { const X = p[0] + Math.cos(a) * i * 13 - Math.sin(a) * (i % 2 ? 5 : -5), Y = p[1] + Math.sin(a) * i * 13 + Math.cos(a) * (i % 2 ? 5 : -5); if (wegAbstand(rt, X, Y) < 48) break; oval(c, X, Y, 4.2, 6, a + 1.57); c.fillStyle = alpha("#6FA0D2", 0.55); c.fill(); }
    else if (w < 0.9) beerenzweig(c, p[0], p[1], 20 + r() * 8, r); else eiskristalle(c, p[0], p[1], 15 + r() * 5, r);
  }
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "sternwarte") sternwarte(m, x, y); else if (d.typ === "berghuette") berghuette(m, x, y); }
  wegweiser(m, def, rt, "#6E4E36", "#D2744A");
  const ps = pflanzen(def, rt, S, 82, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.72 + z * 0.4 }), 50, 104, 24, 60);
  malePflanzen(m, ps, (p) => ({ b: tanneBild(m, "schnee", SCHNEETANNE, +p.art % 4), r: TANNE_R }), SCHATTEN, 0.42);
  maleTore(m, rt, GIPFELTOR);
  if (m.fein) { const r = wuerfel(S + 77); for (let i = 0; i < 260; i++) { const x = -300 + r() * 2200, y = -200 + r() * 1300, g = 1.6 + r() * 2.6, v = r(); if (!sichtbar(m, x, y, 8)) continue; c.fillStyle = alpha(v > 0.5 ? "#FFFFFF" : "#BFE4FF", 0.85); c.beginPath(); c.moveTo(x - g * 2, y); c.quadraticCurveTo(x, y, x, y - g * 2); c.quadraticCurveTo(x, y, x + g * 2, y); c.quadraticCurveTo(x, y, x, y + g * 2); c.quadraticCurveTo(x, y, x - g * 2, y); c.fill(); } }
}

/** Weiche Schneewehen mit blauer Schattenseite. */
function wehen(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, r = wuerfel(S + 5);
  for (let i = 0; i < 70; i++) {
    const x = -700 + r() * 3000, y = -500 + r() * 1900, l = 60 + r() * 130, h = 13 + r() * 20, a = (r() - 0.5) * 0.4; if (!sichtbar(m, x, y, l + 40)) continue;
    c.save(); c.translate(x, y); c.rotate(a); weich(c, [[-l, 4], [-l * 0.55, -h * 0.7], [0, -h], [l * 0.5, -h * 0.6], [l, 6], [l * 0.4, h * 0.7], [-l * 0.4, h * 0.6]]);
    const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.45, "rgba(226,240,252,0.55)"); g.addColorStop(1, "rgba(120,168,216,0.42)"); c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(-l * 0.9, 7); c.quadraticCurveTo(0, h * 1.0, l * 0.9, 9); c.strokeStyle = "rgba(96,146,200,0.35)"; c.lineWidth = 2.6; c.stroke(); c.restore();
  }
}
/** Schneewall links und rechts des Weges, mit runden Klumpen. */
function wegrand(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c;
  for (const p of rt.paths) for (let s = vonAussen(p) ? -900 : 0; s < p.length * CELL; s += 15) for (const o of [-1, 1]) {
    const r = wuerfel(Math.round(s * 2) + (o + 2) * 991 + S + p.id.charCodeAt(1) * 31), [x, y] = amWeg(p, s + r() * 8, o * (40 + r() * 7)), g = 6 + r() * 8; if (r() < 0.2 || !sichtbar(m, x, y, 20) || wegAbstand(rt, x, y) < 38) continue;
    oval(c, x + 1.5, y + g * 0.4, g * 1.12, g * 0.82); c.fillStyle = alpha("#5C8CC0", 0.55); c.fill(); oval(c, x, y, g * 1.05, g * 0.76); c.fillStyle = "#D3E6F7"; c.fill(); oval(c, x - g * 0.16, y - g * 0.18, g * 0.8, g * 0.5); c.fillStyle = "#FFFFFF"; c.fill();
  }
}
export function haube(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  rund(c, klecks(x, y + 2, r * 1.02, r * 0.5, rnd, 11, 0.2), 5); c.fillStyle = "#A9CBEA"; c.fill(); rund(c, klecks(x, y, r, r * 0.44, rnd, 11, 0.2), 5); c.fillStyle = "#FFFFFF"; c.fill();
}
export function schneehaufen(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.35, r * 1.5, r * 0.7, 0.4, SCHATTEN);
  for (const [a, b, s] of [[-0.45, 0.16, 0.72], [0.5, 0.2, 0.62], [0, -0.1, 0.86]] as const) { const X = x + a * r, Y = y + b * r, R = r * s, P = klecks(X, Y, R, R * 0.78, rnd, 12, 0.12); weich(c, P); const g = c.createLinearGradient(0, Y - R, 0, Y + R); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.5, "#E4F1FC"); g.addColorStop(1, "#8FBCE4"); c.fillStyle = g; c.fill(); c.strokeStyle = "#5C8CC0"; c.lineWidth = 1.8; c.stroke(); oval(c, X - R * 0.25, Y - R * 0.35, R * 0.4, R * 0.2, -0.3); c.fillStyle = "#FFFFFF"; c.fill(); }
}
export function eiskristalle(c: Ctx, x: number, y: number, r: number, rnd: () => number, n = 5): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.3, r * 1.4, r * 0.5, 0.42, SCHATTEN);
  for (let i = 0; i < n; i++) { const q = (i / Math.max(1, n - 1) - 0.5) * 1.6, h = r * (1.1 + rnd() * 0.9) * (1 - Math.abs(q) * 0.4), X = x + q * r, Y = y + r * 0.3, w = r * (0.2 + rnd() * 0.1), k = q * r * 0.5; fuell(c, [[X - w, Y], [X - w + k, Y - h * 0.75], [X + k * 1.2, Y - h], [X + w + k, Y - h * 0.7], [X + w, Y]], senk(c, Y - h, Y, "#8FD0F5", 0.5, 0.2), 1.8, "#2E6FA6"); fuell(c, [[X - w * 0.7, Y - 1], [X - w * 0.7 + k, Y - h * 0.72], [X + k * 1.1, Y - h * 0.9], [X - w * 0.1, Y - 1]], alpha("#FFFFFF", 0.6), 0); }
}
function beerenzweig(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.52 + rnd() * 0.2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * 0.9; linie(c, [[x, y], [x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.55], [X, Y]], "#5B4238", 2.6); kreis(c, X, Y, 3.6, "#E2452F", 1.4, "#6E1A12"); kreis(c, X - 1, Y - 1.2, 1.1, "#FFFFFF"); }
  haube(c, x, y + 1, r * 0.5, rnd);
}

/** Drehpunkt des Teleskops, relativ zur Mitte der Sternwarte. */
export const STERNLICHT: Pkt = [46, -128];
/** Sternwarte: runder Steinbau, Kupferkuppel mit Spalt, Teleskop, Schneedecke, Treppe. */
function sternwarte(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(61);
  c.save(); c.translate(x, y); bodenSchatten(c, 12, 86, 170, 46, 0.55, SCHATTEN);
  // Anbau
  kasten(c, -124, 22, 70, 62, senk(c, 22, 84, "#8EA0B8", 0.16, 0.3), 2.6); fuell(c, [[-134, 24], [-116, 2], [-54, 2], [-54, 24]], senk(c, 2, 24, "#E9F4FD", 0.1, 0.14), 2.4, "#3E5C80"); fenster(c, -108, 38, 24, 22, "#5C4636", true);
  // Rundbau
  kasten(c, -78, -18, 156, 104, walze(c, -78, 78, "#9FB0C6", 0.24, 0.42), 3);
  for (let j = 0; j < 6; j++) { const Y = -18 + j * 17.3; c.fillStyle = "rgba(38,58,88,0.45)"; c.fillRect(-77, Y + 15.6, 154, 1.8); for (let i = -4; i <= 4; i++) { const X = i * 19 + (j % 2) * 9.5; if (Math.abs(X) > 74) continue; c.fillRect(X, Y, 1.6, 16); if (r() > 0.7) { c.fillStyle = "rgba(255,255,255,0.16)"; c.fillRect(X + 2, Y + 1.4, 16, 13); c.fillStyle = "rgba(38,58,88,0.45)"; } } }
  for (const X of [-54, 32]) fenster(c, X, 14, 20, 28, "#5C4636", true); for (const X of [-58, 28]) haube(c, X + 14, 47, 18, r);
  fuell(c, [[-18, 86], [-18, 34], [-10, 22], [10, 22], [18, 34], [18, 86]], "#4B3426", 2.6); fuell(c, [[-13, 86], [-13, 37], [-7, 28], [7, 28], [13, 37], [13, 86]], senk(c, 28, 86, "#B06A3C", 0.2, 0.2), 1.8); linie(c, [[0, 30], [0, 84]], "rgba(40,20,10,0.6)", 1.6); kreis(c, 7, 60, 2.2, "#FFE08A", 1);
  // Gesims
  kasten(c, -86, -30, 172, 15, senk(c, -30, -15, "#C49A4C", 0.3, 0.25), 2.8); for (let i = -7; i <= 7; i++) niete(c, i * 11.4, -22, 2, "#F3D690");
  // Kuppel
  const kup = () => { c.beginPath(); c.moveTo(-80, -30); c.bezierCurveTo(-82, -96, -44, -130, 0, -130); c.bezierCurveTo(44, -130, 82, -96, 80, -30); c.closePath(); };
  kup(); c.fillStyle = walze(c, -80, 80, "#4F9C95", 0.4, 0.45); c.fill(); c.strokeStyle = K; c.lineWidth = 3; c.stroke(); c.save(); kup(); c.clip();
  for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 20, -28); c.quadraticCurveTo(i * 19, -96, i * 3, -131); c.strokeStyle = "rgba(14,52,56,0.55)"; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(i * 20 + 2, -28); c.quadraticCurveTo(i * 19 + 2, -96, i * 3 + 1, -131); c.strokeStyle = "rgba(200,255,244,0.3)"; c.lineWidth = 1.4; c.stroke(); }
  // Spalt mit Sternenlicht
  fuell(c, [[14, -30], [22, -90], [16, -132], [50, -132], [62, -84], [58, -30]], "#14254A", 2.4); for (let i = 0; i < 14; i++) { c.fillStyle = "#FFF6C8"; oval(c, 22 + r() * 32, -122 + r() * 84, 0.9 + r(), 0.9 + r()); c.fill(); } c.restore();
  // Teleskop
  c.save(); c.translate(34, -74); c.rotate(-0.78); kasten(c, -34, -13, 74, 26, senk(c, -13, 13, "#E9C063", 0.3, 0.35), 2.6); kasten(c, 34, -17, 40, 34, senk(c, -17, 17, "#F2D07C", 0.3, 0.35), 2.6); for (const X of [-22, 0, 22]) kasten(c, X, -14.5, 6, 29, senk(c, -14, 14, "#9A6A34", 0.3, 0.3), 1.8); oval(c, 74, 0, 6, 17); c.fillStyle = "#8FE0FF"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke(); oval(c, 73, -5, 2.4, 6); c.fillStyle = "#FFFFFF"; c.fill(); c.restore();
  // Schnee auf der Kuppel
  const P: Pkt[] = [[-78, -56], [-68, -88], [-46, -114], [-16, -130], [14, -131], [15, -116], [4, -108], [-8, -114], [-18, -98], [-30, -102], [-40, -80], [-52, -84], [-60, -62], [-70, -64]]; weich(c, P.map(([a, b]) => [a + 1, b + 4] as Pkt)); c.fillStyle = "#8FBCE4"; c.fill(); weich(c, P); c.fillStyle = "#FFFFFF"; c.fill(); haube(c, -72, -32, 22, r); haube(c, 66, -32, 18, r);
  kreis(c, 0, -136, 6, "#E9C063", 2.2);
  c.restore();
  schneehaufen(c, x - 66, y + 96, 20, r); schneehaufen(c, x + 78, y + 92, 24, r); setze(m, tanneBild(m, "schnee", SCHNEETANNE, 1), x + 106, y + 84, 0.5); setze(m, tanneBild(m, "schnee", SCHNEETANNE, 2), x - 134, y + 92, 0.46);
}
/** Oberkante des Schornsteins der Berghütte. */
export const HUETTENRAUCH: Pkt = [34, -84];
function berghuette(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(17);
  c.save(); c.translate(x, y); bodenSchatten(c, 12, 56, 120, 34, 0.55, SCHATTEN);
  bretter(c, -66, -14, 132, 70, 6, "#9A6238", r, m.fein); for (const X of [-66, 58]) for (let i = 0; i < 6; i++) { kreis(c, X + 4, -8 + i * 11.7, 6, "#D9A468", 2); kreis(c, X + 4, -8 + i * 11.7, 2.6, "#B97B3F"); }
  fenster(c, -46, 6, 26, 24, "#7A4A2A", true); fenster(c, 26, 6, 26, 24, "#7A4A2A", true); kasten(c, -13, 2, 28, 54, "#4B2E1C", 2.4); kasten(c, -9.5, 6, 21, 50, senk(c, 6, 56, "#3F7F6A", 0.2, 0.2), 1.8); kreis(c, 7, 32, 1.8, "#FFE08A");
  kasten(c, 26, -84, 18, 38, senk(c, -84, -46, "#8C6A5C", 0.2, 0.3), 2.4); kasten(c, 23, -88, 24, 7, "#A9A3A0", 2); haube(c, 35, -89, 13, r);
  // Dach mit dicker Schneedecke und Eiszapfen
  fuell(c, [[-84, -8], [-50, -62], [50, -62], [84, -8]], senk(c, -62, -8, "#6E4630", 0.2, 0.3), 2.6); const D: Pkt[] = [[-80, -14], [-52, -62], [-20, -70], [22, -70], [52, -62], [80, -14], [64, -8], [50, -17], [30, -8], [10, -18], [-14, -8], [-32, -17], [-52, -7], [-66, -14]]; weich(c, D.map(([a, b]) => [a, b + 5] as Pkt)); c.fillStyle = "#8FBCE4"; c.fill(); weich(c, D); const g = c.createLinearGradient(0, -70, 0, -8); g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#D6E9F9"); c.fillStyle = g; c.fill(); c.strokeStyle = "#6E9CCB"; c.lineWidth = 1.8; c.stroke();
  for (let i = 0; i < 11; i++) { const X = -76 + i * 15, l = 8 + r() * 11; fuell(c, [[X - 2.6, -7], [X + 2.6, -7], [X, -7 + l]], "#CDEBFF", 1.1, "#5C8CC0"); }
  // Holzstapel und Ski
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { kreis(c, 74 + i * 10 + j * 5, 50 - j * 9, 5.4, "#D9A468", 1.8); kreis(c, 74 + i * 10 + j * 5, 50 - j * 9, 2, "#A8703E"); } haube(c, 90, 22, 13, r);
  for (const [X, f] of [[-80, "#E2452F"], [-72, "#F2B632"]] as const) { linie(c, [[X, 56], [X + 5, -4], [X + 2, -12]], K, 6); linie(c, [[X, 56], [X + 5, -4], [X + 2, -12]], f, 3.2); }
  c.restore(); schein(c, x - 33, y + 18, 60, "#FFC45A", 0.32); schein(c, x + 39, y + 18, 60, "#FFC45A", 0.32); schneehaufen(c, x - 50, y + 66, 17, r); schneehaufen(c, x + 44, y + 68, 15, r);
}
export { ortSeed, shade };

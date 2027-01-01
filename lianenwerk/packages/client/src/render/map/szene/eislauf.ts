// Karte „Schlittschuhsee“: ein zugefrorener See mit langen Kufenspuren. In der Mitte klafft ein tiefblaues Eisloch mit
// Schollen, rechts stehen drei bunte Fischerhütten, oben drei Pinguine, ringsum Schnee und gezackte Tannen.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, senk, zylinder } from "./bau";
import { dickichte, freieStellen, maleTore, pflanzen, stelleZufall } from "./bewuchs";
import { stein } from "./laub";
import { mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, klecks, oval, rampe, rund, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { SCHNEETOR, flocke, schneeball, schneedecke, setzeTanne } from "./schneewald";
import { alle, amWeg, vonAussen, wegAbstand, wegBis } from "./wege";

const E = (x: number, y: number): Pkt => [(16 + ((x + 200 - 1102) / 65) * 1.08) * 50, (y / 65) * 50];

export function maleEislauf(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 381;
  // Eis: links tiefblau, rechts türkis, mit hellen Streifen
  const f = rampe(["#0E7CD0", "#1C94E0", "#2FA8E8", "#46BCEC", "#66D0F0", "#8FE2F6"]);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => { const links = Math.max(0, 1 - Math.hypot((x - 430) / 420, (y - 480) / 420)), rand = Math.min(1, Math.hypot((x - 800) / 1050, (y - 450) / 640)); f(0.42 + x / 5200 - links * 0.34 + rand * 0.24 + (fbm((x + y) / 260, (x - y) / 90, S, 3) - 0.45) * 0.36 + (fbm(x / 60, y / 60, S + 4, 2) - 0.45) * 0.1, aus); });
  eisstruktur(m, S);
  kufenspuren(m, rt, S);
  eisloch(m, def.wasser[0].map(([x, y]) => [x * CELL, y * CELL] as Pkt), S);
  // Schneeufer unter den Bäumen, oben die Pinguinbank
  const ufer = dickichte(def); schneedecke(c, [...ufer, [[420, -500], E(600, 30), E(640, 62), E(740, 70), E(800, 106), E(900, 92), E(1010, 100), E(1100, 70), E(1160, 60), [1300, -500]], [E(560, 1240), E(560, 1000), E(640, 966), E(740, 990), E(860, 1080), E(1000, 1088), E(1090, 1130), E(1180, 1240)]]);
  schneestruktur(m, ufer, S);
  streu(m, def, rt, S);
  huetten(m);
  for (const [x, y, a, s] of [[E(810, 104)[0], E(810, 104)[1], 0.3, 1], [E(890, 62)[0], E(890, 62)[1], 0, -1], [E(985, 64)[0], E(985, 64)[1], -0.08, 1]] as const) pinguin(c, x, y, 24, a, s);
  const ps = pflanzen(def, rt, S, 118, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.96 + z * 0.3 }), 70, 96, 14, 150);
  for (const p of ps) if (sichtbar(m, p.x, p.y - 60, 220)) setzeTanne(m, p.x, p.y + 34, p.s, +p.art, p.spiegel);
  maleTore(m, rt, SCHNEETOR);
}

/** Kratzer, Sprünge und eingefrorene Blasen. */
function eisstruktur(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 2); c.lineCap = "round";
  for (let i = 0; i < (m.fein ? 620 : 120); i++) { const r = wuerfel(38012 + i * 37); const x = -600 + r() * 2800, y = -400 + r() * 1700, a = 0.5 + (r() - 0.5) * 2.6, l = 20 + r() * 110; if (!sichtbar(m, x, y, l)) continue; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 20, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.strokeStyle = alpha(r() > 0.3 ? "#DDF6FF" : "#0A5AA8", 0.08 + r() * 0.12); c.lineWidth = 0.8 + r() * 1.2; c.stroke(); }
  for (let i = 0; i < 20; i++) { let x = -300 + r() * 2200, y = -100 + r() * 1100, a = r() * 6.28; const P: Pkt[] = [[x, y]]; for (let k = 0; k < 9; k++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 30; y += Math.sin(a) * 26; P.push([x, y]); if (r() > 0.7) { const b = a + (r() > 0.5 ? 0.9 : -0.9); linie(c, [[x, y], [x + Math.cos(b) * 30, y + Math.sin(b) * 26], [x + Math.cos(b + 0.3) * 54, y + Math.sin(b + 0.3) * 48]], alpha("#E8FBFF", 0.3), 1.5); } } linie(c, P.map(([u, v]) => [u + 1.4, v + 2] as Pkt), alpha("#0A5AA8", 0.24), 2); linie(c, P, alpha("#E8FBFF", 0.42), 1.9); }
  for (let i = 0; i < 90; i++) { const r = wuerfel(42013 + i * 37); const x = r() * 1600, y = r() * 900, q = 2 + r() * 5; if (!sichtbar(m, x, y, 9)) continue; oval(c, x, y, q, q * 0.8); c.fillStyle = "rgba(255,255,255,0.16)"; c.fill(); oval(c, x - q * 0.3, y - q * 0.3, q * 0.3, q * 0.2); c.fillStyle = "rgba(255,255,255,0.6)"; c.fill(); }
}

/** Helles, blank geschliffenes Band mit vielen feinen Kufenlinien. */
function kufenspuren(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c; c.save();
  for (const [b, a] of [[92, 0.1], [78, 0.13], [64, 0.16], [48, 0.16]] as const) alle(c, rt, b, alpha("#D6F8FF", a));
  for (const p of rt.paths) {
    const von = vonAussen(p) ? -900 : 0, bis = wegBis(p);
    for (let k = 0; k < 13; k++) { const r = wuerfel(S + k * 17), o0 = -31 + k * 5.2, h = 3 + r() * 7, ph = r() * 6.28, lang = 190 + r() * 260, hell = k === 1 || k === 6 || k === 11; c.beginPath(); let an = false; for (let s = von; s <= bis; s += 9) { const aus = !hell && Math.sin(s / lang + ph * 3) < -0.45; if (aus) { an = false; continue; } const [x, y] = amWeg(p, s, o0 + Math.sin(s / lang + ph) * h); if (an) c.lineTo(x, y); else { c.moveTo(x, y); an = true; } } c.strokeStyle = alpha("#FFFFFF", hell ? 0.82 : 0.4); c.lineWidth = hell ? 2.6 : 1.5; c.lineJoin = "round"; c.stroke(); }
    // Eisspäne am Rand der Kurven
    if (m.fein) for (let s = von; s < bis; s += 3.4) { const r = wuerfel(Math.round(s * 7) + S), seite = r() > 0.5 ? 1 : -1, v = r(), [x, y] = amWeg(p, s, seite * (28 + v * v * 22)); if (!sichtbar(m, x, y, 4)) continue; const q = 0.8 + r() * 1.7; oval(c, x, y, q, q * 0.8); c.fillStyle = alpha("#FFFFFF", 0.5 - v * 0.3); c.fill(); }
  }
  c.restore();
}

/** Eisloch: gezackter Bruchrand mit Kante, dunkles Wasser, Schollen am Rand. */
function eisloch(m: Maler, p: Pkt[], S: number): void {
  const c = m.c, r = wuerfel(S + 7); let cx = 0, cy = 0; for (const [x, y] of p) { cx += x / p.length; cy += y / p.length; }
  // zwischen den Eckpunkten kleine Zacken
  const Z: Pkt[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; Z.push(a); const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(l / 46); for (let k = 1; k <= n; k++) { const t = k / (n + 1), q = r() < 0.3 ? 14 + r() * 12 : (r() - 0.6) * 13, X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t, w = Math.hypot(X - cx, Y - cy); Z.push([X + ((X - cx) / w) * q, Y + ((Y - cy) / w) * q]); } });
  const ruck = (q: number, dy = 0): Pkt[] => Z.map(([x, y]) => [cx + (x - cx) * q, cy + (y - cy) * q + dy] as Pkt);
  c.save(); c.lineJoin = "round"; for (const [w, a] of [[30, 0.2], [18, 0.34], [9, 0.8]] as const) { zug(c, ruck(1.02)); c.lineWidth = w; c.strokeStyle = alpha("#E6FCFF", a); c.stroke(); }
  zug(c, Z); c.fillStyle = "#0A4E9A"; c.fill(); c.save(); zug(c, Z); c.clip();
  // Eiswand unter der Kante, unten sichtbar
  const g = c.createLinearGradient(0, cy - 190, 0, cy + 200); g.addColorStop(0, "#0A7AB8"); g.addColorStop(0.34, "#0B5CAE"); g.addColorStop(0.7, "#093F8A"); g.addColorStop(1, "#083476"); zug(c, ruck(0.955, 5)); c.fillStyle = g; c.fill(); zug(c, ruck(0.955, 5)); c.lineWidth = 5; c.strokeStyle = alpha("#2FB4E0", 0.5); c.stroke();
  for (let i = 0; i < 30; i++) { const x = cx + (r() - 0.5) * 320, y = cy + (r() - 0.5) * 380, w = 16 + r() * 40; oval(c, x, y, w, w * 0.24); c.fillStyle = alpha(r() > 0.5 ? "#2A8AD8" : "#052A66", 0.16); c.fill(); }
  // Schollen: am Rand entlang, unten die größten
  for (let i = 0; i < Z.length; i += 1) { const [x, y] = Z[i], u = (y - cy) / 200, q = (r() < 0.55 ? 12 + r() * 14 : 5 + r() * 6) * (1 + Math.max(0, u) * 0.5), t = 0.84 - r() * 0.1; scholle(c, cx + (x - cx) * t, cy + (y - cy) * t, q, r); } for (let i = 0; i < 9; i++) scholle(c, cx + (r() - 0.5) * 210, cy + (r() - 0.5) * 290, 4 + r() * 5, r);
  c.restore(); zug(c, Z); c.lineWidth = 2.6; c.strokeStyle = "#0E5CA0"; c.stroke(); c.restore();
}
export function scholle(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const P = klecks(x, y, r, r * 0.8, rnd, 6 + Math.floor(rnd() * 2), 0.18); rund(c, P.map(([a, b]) => [a, b + r * 0.36] as Pkt), r * 0.12); c.fillStyle = "#1478BC"; c.fill(); rund(c, P.map(([a, b]) => [a, b + r * 0.2] as Pkt), r * 0.12); c.fillStyle = "#3FB4E2"; c.fill(); rund(c, P, r * 0.12); const g = c.createLinearGradient(x, y - r, x, y + r); g.addColorStop(0, "#F2FEFF"); g.addColorStop(1, "#9FE2F4"); c.fillStyle = g; c.fill(); if (r > 9) { linie(c, [[x - r * 0.4, y - r * 0.2], [x + r * 0.1, y - r * 0.36]], "#FFFFFF", r * 0.12); linie(c, [[x - r * 0.1, y + r * 0.3], [x + r * 0.4, y + r * 0.06]], alpha("#5CC4E4", 0.6), 1.5); }
}

function schneestruktur(m: Maler, D: Pkt[][], S: number): void {
  const c = m.c, r = wuerfel(S + 9); c.save(); c.beginPath(); for (const p of D) { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } c.clip();
  for (let i = 0; i < 230; i++) { const r = wuerfel(46014 + i * 37); const x = -800 + r() * 3200, y = -600 + r() * 2100, w = 30 + r() * 80; if (!sichtbar(m, x, y, 110)) continue; oval(c, x, y, w, w * 0.4, (r() - 0.5) * 0.4); c.fillStyle = alpha(r() > 0.45 ? "#FFFFFF" : "#9FB4EC", 0.28); c.fill(); } c.restore();
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  for (const p of freieStellen(def, rt, S + 1, 40, 76, 58)) { const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 50)) continue; if (w < 0.42) flocke(c, p[0], p[1], 9 + r() * 7, r()); else if (w < 0.86) { schneeball(c, p[0], p[1], 9 + r() * 9, r); if (r() > 0.4) schneeball(c, p[0] + 15, p[1] + 9, 5 + r() * 4, r); } else stein(c, p[0], p[1], 9 + r() * 5, "#8DA0C0", r); }
  // Schneekrümel am Ufer
  for (const p of dickichte(def)) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 26) { const r0 = wuerfel(i * 977 + Math.round(s)), x = ax + ((bx - ax) * s) / l + (r0() - 0.5) * 70, y = ay + ((by - ay) * s) / l + (r0() - 0.5) * 70, q = 3 + r0() * 9; if (sichtbar(m, x, y, 20) && wegAbstand(rt, x, y) > 44) schneeball(c, x, y, q, r0); } }
}

// ---------- Hütten und Pinguine ----------
/** Schornsteinmündungen der drei Hütten (Welt). */
export const KAMINE: Pkt[] = [E(1452, 432), E(1348, 520), E(1356, 676)];
function huetten(m: Maler): void {
  const c = m.c, [sx, sy] = E(1510, 690);
  huette(m, ...E(1506, 590), 0.94, 0.06, "#B8322A", "#8A1E1A", "#C8CCD4"); huette(m, ...E(1390, 648), 0.96, -0.12, "#E8B02E", "#F0EAD8", "#9AA0AC");
  // Fischschild
  bodenSchatten(c, sx + 6, sy + 4, 30, 10, 0.4, "#1A5A9A"); kasten(c, sx - 4, sy - 48, 8, 52, "#7A4A2A", 1.8); kasten(c, sx - 30, sy - 46, 60, 32, senk(c, sy - 46, sy - 14, "#8A5230", 0.16, 0.24), 2.2); weich(c, [[sx - 17, sy - 30], [sx - 2, sy - 39], [sx + 12, sy - 31], [sx + 21, sy - 38], [sx + 21, sy - 22], [sx + 12, sy - 29], [sx - 2, sy - 21]]); c.fillStyle = "#F0E6CC"; c.fill(); kreis(c, sx - 9, sy - 31, 1.8, "#4A2A14"); for (const s of [-26, 26]) niete(c, sx + s, sy - 41, 1.6, "#C8B8A8"); schneeball(c, sx - 10, sy - 48, 9, wuerfel(3)); schneeball(c, sx + 14, sy - 48, 8, wuerfel(4));
  huette(m, ...E(1412, 818), 0.98, 0.1, "#1E7A34", "#14582A", "#F2C02E");
}
/** Kleine Fischerhütte auf Kufen: Bretterwand, Tür, Schneedach, Ofenrohr; (x, y) = Mitte der Vorderkante. */
function huette(m: Maler, x: number, y: number, s: number, a: number, f: string, seite: string, tuer: string): void {
  const c = m.c; if (!sichtbar(m, x, y - 50, 150)) return; bodenSchatten(c, x + 14, y - 4, 120 * s, 44 * s, 0.5, "#0E4A8A"); c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  for (const q of [-46, 40]) fuell(c, [[q - 15, -1], [q + 15, -1], [q + 20, 9], [q - 20, 9]], "#6A3A20", 2); // Kufen
  // Rohr
  zylinder(c, -40, -104, 7, 32, "#4A4E58", { ringe: [0.94], ring: "#70747E", oben: "#1E2026" });
  // Seiten- und Vorderwand
  fuell(c, [[-56, -58], [56, -58], [56, 0], [-56, 0]], senk(c, -58, 0, f, 0.14, 0.24), 2.6); for (let i = 1; i < 8; i++) linie(c, [[-56 + i * 14, -57], [-56 + i * 14, -1]], alpha("#1A0A06", 0.42), 1.8); for (let i = 0; i < 8; i++) linie(c, [[-53 + i * 14, -55], [-53 + i * 14, -3]], alpha("#FFFFFF", 0.22), 1.5);
  kasten(c, -26, -46, 30, 46, senk(c, -46, 0, tuer, 0.14, 0.2), 2.2); kreis(c, -2, -22, 2.4, "#3A2A1A"); linie(c, [[-22, -42], [0, -42]], alpha("#FFFFFF", 0.6), 2); kasten(c, 18, -44, 24, 20, "#5A3A26", 2); kasten(c, 21, -41, 18, 14, "#FFD66A", 1.5); linie(c, [[30, -41], [30, -27]], "#5A3A26", 2);
  kasten(c, -60, -66, 120, 11, senk(c, -66, -55, seite, 0.1, 0.24), 2.2);
  // Dach mit dicker Schneedecke
  fuell(c, [[-68, -62], [-52, -128], [54, -128], [68, -62]], senk(c, -128, -62, seite, 0.1, 0.2), 2.6); weich(c, [[-60, -72], [-64, -84], [-50, -130], [-20, -136], [24, -133], [52, -130], [63, -86], [58, -70], [40, -62], [26, -72], [8, -60], [-10, -70], [-28, -60], [-44, -66]]); const g = c.createLinearGradient(0, -136, 0, -58); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.6, "#E8F2FF"); g.addColorStop(1, "#A4BEEA"); c.fillStyle = g; c.fill(); c.strokeStyle = "#5A7AB4"; c.lineWidth = 1.8; c.stroke(); linie(c, [[-38, -118], [-46, -88]], "#FFFFFF", 5); linie(c, [[34, -116], [44, -86]], alpha("#A4BEEA", 0.5), 6);
  for (const q of [-46, -18, 16, 44]) fuell(c, [[q - 3, -63], [q + 3, -63], [q, -50]], "#DFF6FF", 1, "#8AC4E4"); c.restore();
}
/** Pinguin von vorn. */
export function pinguin(c: Ctx, x: number, y: number, r: number, a: number, s: number): void {
  c.save(); c.translate(x, y); oval(c, 3, r * 0.96, r * 0.9, r * 0.3); c.fillStyle = alpha("#3A5A9A", 0.4); c.fill(); c.rotate(a); c.scale(s, 1);
  for (const q of [-1, 1]) { oval(c, q * r * 0.34, r * 0.92, r * 0.3, r * 0.15); c.fillStyle = "#F6A81E"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.6; c.stroke(); }
  fuell(c, [[-r * 0.6, -r * 0.2], [-r * 1.5, r * 0.1], [-r * 1.44, r * 0.3], [-r * 0.56, r * 0.28]], "#1E3E62", 1.8); fuell(c, [[r * 0.6, -r * 0.2], [r * 1.46, r * 0.02], [r * 1.44, r * 0.24], [r * 0.56, r * 0.28]], "#1E3E62", 1.8);
  weich(c, [[0, -r * 1.16], [r * 0.56, -r * 0.9], [r * 0.74, 0], [r * 0.6, r * 0.8], [0, r * 0.96], [-r * 0.6, r * 0.8], [-r * 0.74, 0], [-r * 0.56, -r * 0.9]]); c.fillStyle = senk(c, -r, r, "#274C76", 0.14, 0.2); c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
  weich(c, [[0, -r * 0.5], [r * 0.4, -r * 0.66], [r * 0.5, -r * 0.3], [r * 0.46, r * 0.5], [0, r * 0.84], [-r * 0.46, r * 0.5], [-r * 0.5, -r * 0.3], [-r * 0.4, -r * 0.66]]); c.fillStyle = "#F6FAFF"; c.fill();
  for (const q of [-1, 1]) { kreis(c, q * r * 0.22, -r * 0.5, r * 0.09, "#14202E"); kreis(c, q * r * 0.22 - 1, -r * 0.54, r * 0.03, "#FFFFFF"); } fuell(c, [[-r * 0.17, -r * 0.34], [r * 0.17, -r * 0.34], [0, -r * 0.12]], "#F6A81E", 1.5); oval(c, -r * 0.24, -r * 0.94, r * 0.17, r * 0.08, -0.5); c.fillStyle = "rgba(190,220,255,0.6)"; c.fill(); c.restore();
}
/** Eisblock, aus dem See gesägt. */
export function eisblock(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.6, r * 1.9, r * 0.8, 0.46, "#0E4A8A"); fuell(c, [[x - r * 0.94, y - r * 0.24], [x + r * 0.2, y + r * 0.1], [x + r * 0.2, y + r * 0.92], [x - r * 0.94, y + r * 0.52]], senk(c, y - r * 0.3, y + r, "#7CD2F2", 0.2, 0.2), 2.2, "#1E6AA8"); fuell(c, [[x + r * 0.2, y + r * 0.1], [x + r * 0.96, y - r * 0.34], [x + r * 0.96, y + r * 0.4], [x + r * 0.2, y + r * 0.92]], senk(c, y - r * 0.3, y + r, "#3FA6DA", 0.1, 0.26), 2.2, "#1E6AA8"); fuell(c, [[x - r * 0.94, y - r * 0.24], [x - r * 0.1, y - r * 0.66], [x + r * 0.96, y - r * 0.34], [x + r * 0.2, y + r * 0.1]], "#DDF8FF", 2.2, "#1E6AA8"); linie(c, [[x - r * 0.76, y], [x - r * 0.5, y + r * 0.4]], "rgba(255,255,255,0.8)", 3.4); linie(c, [[x - r * 0.5, y + r * 0.02], [x - r * 0.3, y + r * 0.34]], "rgba(255,255,255,0.5)", 2.2); linie(c, [[x + r * 0.5, y + r * 0.1], [x + r * 0.62, y + r * 0.4], [x + r * 0.5, y + r * 0.58]], "rgba(255,255,255,0.5)", 1.6); schneeball(c, x - r * 0.1, y - r * 0.44, r * 0.32, wuerfel(Math.round(x)));
}

/** Glanzlichter wandern über das Eis, das Wasser im Loch atmet. */
export function eislaufBoden(L: LebenBild): void {
  const c = L.c; for (let i = 0; i < 4; i++) { const q = mod(L.t * 0.05 + i * 0.25, 1), x = -200 + q * 2000; c.save(); c.globalAlpha = Math.sin(q * 3.14) * 0.07; c.beginPath(); c.moveTo(x, 940); c.lineTo(x + 70 + i * 12, 940); c.lineTo(x + 480 + i * 12, -60); c.lineTo(x + 410, -60); c.closePath(); c.fillStyle = "#FFFFFF"; c.fill(); c.restore(); }
  const [x, y] = E(900, 440); for (let i = 0; i < 3; i++) { const q = mod(L.t * 0.14 + i / 3, 1); oval(c, x, y, 20 + q * 90, 12 + q * 56); c.strokeStyle = alpha("#7FD0FF", (1 - q) * 0.34); c.lineWidth = 2; c.stroke(); }
}

// Karte „Schrottplatz“ (Autofriedhof): staubiger Hof in der Wüste mit Autostapeln, Holzkisten und alten Reifen, gepflasterter
// Kante und Maschendrahtzaun. Über dem Weg hängt eine gelbe Presse, die auf Knopfdruck herunterfällt (game/session.ts).
import type { MapDef, PresseDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { PRESSE_FALL, PRESSE_HOCH, PRESSE_UNTEN } from "@sim/presse";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, quader, senk, walze } from "./bau";
import { freieStellen, pflanzen, setzePflanze, stelleZufall } from "./bewuchs";
import { BUSCH_R, buschBild, graesBueschel, stein, type Laubton } from "./laub";
import type { LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, klecks, oval, rampe, rund, schein, schlagschatten, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { alle, amWeg, reifenspur, wegAbstand, wegBis } from "./wege";
import { kaktus } from "./western";

const S = (x: number, y: number): Pkt => [(16 + ((x + 200 - 1102) / 65) * 1.1) * 50, (y / 65) * 50];
const pfad = (p: [number, number][]): Pkt[] => p.map(([x, y]) => S(x, y));
const SCHATTEN = "#3A1810", DUERR: [string, string, string] = ["#8A6A1E", "#C49A32", "#EACB62"], BUSCH: Laubton = { tief: "#4A5414", dunkel: "#6E7A1E", mittel: "#95A22C", hell: "#B8C23E", licht: "#DCE066" };
export const AUTOHOFTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, buschBild(m, "wuestengruen", BUSCH, i % 4, false), BUSCH_R, x, y, 0.66 + z * 0.2, z > 0.5, SCHATTEN);

export function maleAutohof(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, seed = 411, f = rampe(["#A85A22", "#BE6C2A", "#CF7E34", "#DC9044", "#E8A558"]);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => f(0.5 + (fbm(x / 240, y / 170, seed, 3) - 0.45) * 0.9 + (fbm(x / 34, y / 30, seed + 3, 3) - 0.45) * 0.3, aus));
  krume(m, seed, "#7A3A12", "#F4C07A", 520);
  // rotbrauner Hof
  const hof = pfad([[278, -700], [1548, -700], [1562, 300], [1540, 352], [1478, 380], [1480, 1016], [276, 1018], [280, 300]]); c.save(); rund(c, hof, 16); c.lineWidth = 18; c.strokeStyle = alpha("#8A4A22", 0.3); c.stroke(); rund(c, hof, 16); c.fillStyle = "#96492C"; c.fill(); c.clip(); flecken(m, seed + 1, ["#A8573A", "#843C22", "#B4674A"], 120); krume(m, seed + 2, "#5A2414", "#C88A6A", 420); c.restore();
  teer(m, seed);
  fahrbahn(m, rt, seed);
  schrottecken(m); gras(m, def, rt, seed);
  autoreihe(m); stapel(m);
  // draußen: Büsche, Kakteen, Felsen
  const ps = pflanzen(def, rt, seed, 92, (_x, _y, z) => ({ art: z > 0.68 ? "kaktus" : z > 0.6 ? "fels" : "busch", s: 0.72 + z * 0.3 }), 52, 84, 18, 90);
  for (const p of ps) { if (!sichtbar(m, p.x, p.y, 150)) continue; const r = wuerfel(Math.round(p.x * 3 + p.y)); if (p.art === "kaktus") kaktus(c, p.x, p.y + 30, 50 + p.v * 9, r); else if (p.art === "fels") stein(c, p.x, p.y, 34, "#B8A48E", r); else setzePflanze(m, buschBild(m, "wuestengruen", BUSCH, p.v % 4, false), BUSCH_R, p.x, p.y, p.s, p.spiegel, SCHATTEN, 0.44); }
  zaun(m);
  if (def.presse) { kranbock(m, def.presse); knopfkasten(c, def.presse); }
}

function krume(m: Maler, s: number, dunkel: string, hell: string, n: number): void {
  const c = m.c, r = wuerfel(s); for (let i = 0; i < (m.fein ? n * 4 : n); i++) { const r = wuerfel(22008 + i * 37); const x = -600 + r() * 2800, y = -400 + r() * 1700, q = 0.8 + r() * (r() > 0.9 ? 5 : 1.8); if (!sichtbar(m, x, y, 6)) continue; oval(c, x, y, q, q * 0.72); c.fillStyle = alpha(r() > 0.45 ? dunkel : hell, 0.2 + r() * 0.2); c.fill(); }
}
function flecken(m: Maler, s: number, f: string[], n: number): void { const c = m.c, r = wuerfel(s); for (let i = 0; i < n; i++) { const r = wuerfel(26009 + i * 37); const x = 220 + r() * 1180, y = -200 + r() * 1040, w = 30 + r() * 110; if (!sichtbar(m, x, y, w)) continue; weich(c, klecks(x, y, w, w * 0.5, r, 9, 0.3)); c.fillStyle = alpha(f[i % f.length], 0.2); c.fill(); } }

/** Alte Teerfläche mit Steinkante; zwei rotbraune Inseln bleiben frei. */
function teer(m: Maler, s: number): void {
  const c = m.c, r = wuerfel(s + 5), P = pfad([[276, 776], [440, 812], [600, 806], [650, 770], [640, 470], [676, 394], [740, 372], [806, 396], [840, 470], [838, 372], [1352, 372], [1480, 372], [1480, 1018], [276, 1018]]), insel = pfad([[838, 356], [1352, 356], [1356, 800], [1340, 858], [1290, 886], [900, 886], [828, 866], [772, 820], [822, 754], [842, 660]]);
  rund(c, P, 14); c.fillStyle = "#73625B"; c.fill(); c.save(); c.clip(); for (let i = 0; i < 130; i++) { const x = 270 + r() * 1030, y = 280 + r() * 520, w = 26 + r() * 90; weich(c, klecks(x, y, w, w * 0.5, r, 9, 0.3)); c.fillStyle = alpha(r() > 0.5 ? "#8A7870" : "#5C4C48", 0.2); c.fill(); } krume(m, s + 7, "#3A2E2C", "#B8A8A0", 500); for (let i = 0; i < 9; i++) { let x = 320 + r() * 900, y = 620 + r() * 150, a = r() * 6.28; const L: Pkt[] = [[x, y]]; for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.1; x += Math.cos(a) * 15; y += Math.sin(a) * 11; L.push([x, y]); } linie(c, L, alpha("#3A2E2C", 0.55), 1.8); } c.restore();
  // Inseln: Sand weht über die Kante
  rund(c, insel, 22); c.lineWidth = 15; c.strokeStyle = alpha("#5A3024", 0.5); c.lineJoin = "round"; c.stroke(); rund(c, insel, 22); c.fillStyle = "#8E4428"; c.fill(); c.save(); c.clip(); flecken(m, s + 9, ["#A8573A", "#7A341E", "#B4674A"], 110); krume(m, s + 10, "#5A2414", "#C88A6A", 260); c.restore();
  // Randsteine
  const reihe = (a: Pkt, b: Pkt, br: number): void => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = Math.abs(b[0] - a[0]) < 2; for (let q = 0; q < l - 4; ) { const w = Math.min(l - q, 30 + r() * 24), x = a[0] + ((b[0] - a[0]) * q) / l, y = a[1] + ((b[1] - a[1]) * q) / l; q += w; const X0 = h ? x - br / 2 : x + 1, Y0 = h ? y + 1 : y - br / 2, X1 = h ? x + br / 2 : x + w - 2, Y1 = h ? y + w - 2 : y + br / 2, z = (): number => (r() - 0.5) * 4, V: Pkt[] = [[X0 + z(), Y0 + z()], [X1 + z(), Y0 + z()], [X1 + z(), Y1 + z()], [X0 + z(), Y1 + z()]]; rund(c, V.map(([u, v]) => [u + 1, v + 4] as Pkt), 5); c.fillStyle = "#3E2C26"; c.fill(); rund(c, V, 5); c.fillStyle = shade("#8C7A70", (r() - 0.5) * 0.16); c.fill(); c.strokeStyle = "#4E3C36"; c.lineWidth = 1.8; c.stroke(); linie(c, [[X0 + 5, Y0 + 3], [X1 - 5, Y0 + 3]], alpha("#D8C8BC", 0.45), 2); } };
  reihe(S(295, 790), S(295, 1016), 28); reihe(S(276, 1000), S(1478, 1000), 27); reihe(S(1462, 386), S(1462, 986), 25); reihe(S(1352, 392), S(1446, 392), 24);
}

/** Helle, festgefahrene Spur auf Erde, Hof und Teer. */
function fahrbahn(m: Maler, rt: MapRuntime, s: number): void {
  const c = m.c; c.save(); c.translate(0, 2); alle(c, rt, 74, alpha("#3A1608", 0.13)); c.restore(); alle(c, rt, 69, alpha("#FFE0BE", 0.15)); alle(c, rt, 62, alpha("#FFD9B4", 0.16)); alle(c, rt, 30, alpha("#3A1A10", 0.05));
  for (const p of rt.paths) for (let q = -700; q < wegBis(p); q += 5) { const r = wuerfel(Math.round(q * 7) + s), o = (r() - 0.5) * 60, [x, y] = amWeg(p, q, o); if (!sichtbar(m, x, y, 9)) continue; const w = 1 + r() * (r() > 0.93 ? 5 : 2); oval(c, x, y, w, w * 0.7); c.fillStyle = alpha(r() > 0.5 ? "#5A2A18" : "#FFE6CC", 0.22); c.fill(); }
  for (const [x, y, a, l, b] of [[...S(690, 1054), 0, 290, 5], [...S(1340, 232), 0.06, 220, 62], [...S(1556, 300), 1.5, 150, -12], [...S(226, 560), 1.57, 260, 4], [...S(880, 318), 0, 210, 6], [...S(1180, 930), 3.14, 260, 4]] as [number, number, number, number, number][]) reifenspur(m, x, y, a, l, b, 0.3);
}

const LACK = { flieder: "#B9AEC8", blau: "#7BA3C4", gruen: "#5E8078", petrol: "#1F6A6C", weiss: "#D8D6D2", oliv: "#6E7A2A", wein: "#7A2A4A" };
/** Autowrack von schräg oben, Motorhaube nach unten; (x, y) = Mitte. */
function wrack(c: Ctx, x: number, y: number, b: number, h: number, f: string, seed: number, dreh = 0, flach = false): void {
  const r = wuerfel(seed), w = b / 2, o = -h / 2, u = h / 2, d = shade(f, -0.52), ROST = "#C07A58"; c.save(); c.translate(x, y); c.rotate(dreh); rund(c, [[-w - 2, o + 5], [w + 7, o + 7], [w + 9, u + 9], [-w + 3, u + 9]], 9); c.fillStyle = alpha("#1E0A06", 0.42); c.fill();
  for (const s of [-1, 1]) for (const q of [-0.28, 0.26]) { rund(c, [[s * w - 4, q * h - 11], [s * w + 5, q * h - 11], [s * w + 5, q * h + 11], [s * w - 4, q * h + 11]], 4); c.fillStyle = "#241F22"; c.fill(); }
  const k: Pkt[] = [[-w + 4, o], [w - 4, o], [w, o + h * 0.1], [w, u - h * 0.1], [w - 5, u], [-w + 5, u], [-w, u - h * 0.1], [-w, o + h * 0.1]]; rund(c, k, 7); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, shade(f, 0.16)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.24)); c.fillStyle = g; c.fill(); c.strokeStyle = "#1E1418"; c.lineWidth = 2.6; c.stroke(); c.save(); c.clip();
  if (flach) { kasten(c, -w, o, b, h, senk(c, o, u, f, 0.06, 0.24), 0); for (const q of [-0.5, 0.5]) linie(c, [[q * w, o], [q * w, u]], d, 4); for (const q of [-0.26, 0.04, 0.3]) linie(c, [[-w, q * h], [w, q * h]], d, 3); }
  else { // Heckscheibe, Dach, Frontscheibe, Haube
    fuell(c, [[-w * 0.7, o + h * 0.13], [w * 0.7, o + h * 0.13], [w * 0.8, o + h * 0.22], [-w * 0.8, o + h * 0.22]], "#2E3E62", 1.8); rund(c, [[-w * 0.8, o + h * 0.2], [w * 0.8, o + h * 0.2], [w * 0.76, o + h * 0.47], [-w * 0.76, o + h * 0.47]], 5); c.fillStyle = shade(f, 0.28); c.fill(); c.strokeStyle = "#1E1418"; c.lineWidth = 1.8; c.stroke(); fuell(c, [[-w * 0.76, o + h * 0.47], [w * 0.76, o + h * 0.47], [w * 0.9, o + h * 0.6], [-w * 0.9, o + h * 0.6]], senk(c, o + h * 0.47, o + h * 0.6, "#34487A", 0.1, 0.2), 2); linie(c, [[-w * 0.5, o + h * 0.495], [-w * 0.66, o + h * 0.575]], "rgba(220,236,255,0.6)", 4); linie(c, [[w * 0.1, o + h * 0.5], [w * 0.3, o + h * 0.53], [w * 0.2, o + h * 0.58]], "rgba(220,236,255,0.6)", 1.4);
    for (const s of [-1, 1]) linie(c, [[s * w * 0.62, o + h * 0.63], [s * w * 0.72, u - h * 0.1]], alpha(d, 0.7), 2); linie(c, [[-w * 0.92, o + h * 0.62], [w * 0.92, o + h * 0.62]], alpha(d, 0.8), 1.8); kasten(c, -w, u - h * 0.1, b, h * 0.1, shade(f, -0.28), 1.6); kasten(c, -w * 0.5, u - h * 0.085, w, h * 0.055, "#22201E", 1.2); for (let i = 1; i < 8; i++) linie(c, [[-w * 0.5 + (i * w) / 8, u - h * 0.085], [-w * 0.5 + (i * w) / 8, u - h * 0.03]], "#A8A29A", 1.3); for (const s of [-1, 1]) kreis(c, s * w * 0.74, u - h * 0.057, h * 0.028, "#E8DFC4", 1.3); linie(c, [[-w * 0.94, o + h * 0.1], [-w * 0.94, u - h * 0.12]], "rgba(255,255,255,0.35)", 2.6); }
  for (let i = 0; i < 6; i++) { const X = (r() - 0.5) * b * 0.9, Y = o + h * (0.1 + r() * 0.78), q = 6 + r() * 10; weich(c, klecks(X, Y, q, q * (0.7 + r() * 0.6), r, 9, 0.36)); c.fillStyle = ROST; c.fill(); weich(c, klecks(X + 1, Y + 1, q * 0.5, q * 0.44, r, 7, 0.4)); c.fillStyle = alpha("#8E4A2E", 0.55); c.fill(); } c.restore(); c.restore();
}
/** Abgestellte Wracks am oberen Rand. */
function autoreihe(m: Maler): void {
  const L: [number, number, string, number][] = [[348, 2, LACK.oliv, -0.03], [486, -18, LACK.wein, 0.03], [606, -6, LACK.blau, 0.06], [737, 0, LACK.oliv, 0], [856, -2, LACK.gruen, 0.02], [986, -6, LACK.blau, -0.08], [1116, -10, LACK.flieder, 0.05], [1253, 4, LACK.wein, 0.02], [1398, -24, LACK.blau, 0.04], [1522, -18, LACK.gruen, 0.03]];
  for (const [i, [x, y, f, a]] of L.entries()) { const [X, Y] = S(x, y); if (sichtbar(m, X, Y, 170)) wrack(m.c, X, Y - 50, 84, 150, f, i * 7 + 3, a); }
}
/** Drei Autostapel, in die nichts gebaut werden kann. */
function stapel(m: Maler): void {
  const c = m.c, w = (x: number, y: number, b: number, h: number, f: string, s: number, a = 0, fl = false): void => { const [X, Y] = S(x, y); if (sichtbar(m, X, Y, 190)) wrack(c, X, Y, b, h, f, s, a, fl); };
  w(398, 752, 72, 166, LACK.petrol, 11, 1.57); w(430, 440, 78, 170, LACK.oliv, 12, 1.6); w(394, 398, 82, 172, LACK.flieder, 13, 1.56); w(396, 490, 84, 170, LACK.weiss, 14, 1.6); w(391, 588, 84, 172, LACK.gruen, 15, 1.55); w(383, 680, 88, 180, "#8A6E3A", 16, 1.52, true);
  w(1000, 530, 84, 130, LACK.weiss, 21, 0.1); w(896, 524, 84, 126, LACK.petrol, 22, 0.02); w(1012, 478, 82, 148, LACK.gruen, 23, 0.03); w(902, 462, 84, 152, LACK.blau, 24, 0.05);
  w(1086, 742, 84, 110, LACK.oliv, 31, 0); w(1194, 742, 84, 108, LACK.wein, 32, 0); w(1302, 752, 84, 106, LACK.flieder, 33, 0.02); w(1086, 672, 86, 166, LACK.petrol, 34, 0.01); w(1196, 686, 82, 150, LACK.weiss, 35, 0.02); w(1300, 668, 84, 150, LACK.blau, 36, 0.05);
}
/** Dunkle Ecken voller Kleinteile: Reifen, Blech, Federn, Rohre. */
function schrottecken(m: Maler): void {
  const c = m.c; for (const [x, y, a, b, s] of [[566, 728, 66, 60, 1], [1270, 448, 78, 78, 2], [946, 654, 92, 46, 3], [1004, 764, 40, 44, 4]] as const) { const [X, Y] = S(x, y), r = wuerfel(s * 9); if (!sichtbar(m, X, Y, 110)) continue; weich(c, klecks(X, Y, a, b, r, 11, 0.14)); c.fillStyle = "#4E1E14"; c.fill(); weich(c, klecks(X, Y + 3, a * 0.84, b * 0.8, r, 11, 0.18)); c.fillStyle = "#64281A"; c.fill(); for (let i = 0; i < 9; i++) { const u = X + (r() - 0.5) * a * 1.3, v = Y + (r() - 0.5) * b * 1.3; if (i < 3) { oval(c, u, v, 13, 10, r()); c.lineWidth = 7.5; c.strokeStyle = "#16161A"; c.stroke(); c.lineWidth = 4; c.strokeStyle = "#45454C"; c.stroke(); } else if (i < 5) feder(c, u, v, r() * 3); else if (i < 7) { c.save(); c.translate(u, v); c.rotate(r() * 6.28); fuell(c, [[-19, -11], [16, -14], [20, 9], [-14, 13]], i % 2 ? "#3F86B4" : "#8A4A34", 1.8); for (const q of [-9, -2, 5, 12]) linie(c, [[q, -12], [q + 2, 10]], alpha("#FFFFFF", 0.3), 2.2); c.restore(); } else { c.save(); c.translate(u, v); c.rotate(r() * 3); rund(c, [[-20, -5], [20, -5], [20, 5], [-20, 5]], 3); c.fillStyle = senk(c, -5, 5, "#C4683A", 0.2, 0.2); c.fill(); c.strokeStyle = K; c.lineWidth = 1.8; c.stroke(); for (const q of [-18, 18]) kreis(c, q, 0, 7.5, "#A8502A", 1.8); c.restore(); } } }
}
function feder(c: Ctx, x: number, y: number, a: number): void { c.save(); c.translate(x, y); c.rotate(a); for (let i = -3; i <= 3; i++) { linie(c, [[i * 4 - 3, -6], [i * 4 + 2, 6]], "#26262A", 4); linie(c, [[i * 4 - 3, -6], [i * 4 + 2, 6]], "#A4A4A8", 2); } c.restore(); }

function gras(m: Maler, def: MapDef, rt: MapRuntime, s: number): void {
  const c = m.c; for (const p of freieStellen(def, rt, s + 1, 54, 76, 44)) { const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 40)) continue; if (w < 0.62) graesBueschel(c, p[0], p[1], 20 + r() * 12, DUERR, r, 9); else if (w < 0.82) stein(c, p[0], p[1], 8 + r() * 8, "#B8A48E", r); else if (w < 0.92) feder(c, p[0], p[1], r() * 3); else kreis(c, p[0], p[1], 5, "#B4ACA4", 1.6); }
  for (const [x, y, q] of [[162, 220, 19], [586, 238, 18], [1186, 84, 29], [342, 916, 17], [404, 944, 26]] as const) { const [X, Y] = S(x, y); if (sichtbar(m, X, Y, 50) && wegAbstand(rt, X, Y) > 34) stein(c, X, Y, q, "#C4B49E", wuerfel(x)); }
  for (const [x, y] of [[734, 452], [732, 738], [454, 92], [308, 300], [376, 892], [496, 888], [770, 982], [1240, 996], [1434, 984], [1386, 1012], [1342, 830], [1224, 872], [1084, 838], [1434, 376], [1466, 590], [404, 790], [1200, 268], [416, 986]] as const) { const [X, Y] = S(x, y); if (sichtbar(m, X, Y, 40)) graesBueschel(c, X, Y, 25, DUERR, wuerfel(x + y), 10); }
}

/** Maschendraht: links und rechts schmal von der Seite, unten breit von vorn. */
function zaun(m: Maler): void {
  const c = m.c, netz = (P: Pkt[], x0: number, y0: number, x1: number, y1: number, w: number): void => { c.save(); rund(c, P, 1); c.clip(); c.beginPath(); for (let k = x0 - (y1 - y0); k < x1; k += w) { c.moveTo(k, y0); c.lineTo(k + (y1 - y0), y1); c.moveTo(k, y1); c.lineTo(k + (y1 - y0), y0); } c.strokeStyle = alpha("#3E3438", 0.5); c.lineWidth = 3.2; c.stroke(); c.strokeStyle = "#B9B2B6"; c.lineWidth = 1.7; c.stroke(); c.restore(); };
  const stange = (a: Pkt, b: Pkt, w = 6): void => { linie(c, [a, b], "#3A3236", w + 3); linie(c, [a, b], "#A39CA0", w); linie(c, [[a[0] - 1, a[1] - 1], [b[0] - 1, b[1] - 1]], "#D8D2D6", w * 0.34); };
  const seite = (x: number, s: number, y0: number, y1: number): void => { c.save(); c.beginPath(); c.moveTo(x, y0); c.lineTo(x + 26, y0); c.lineTo(x + 26, y1); c.lineTo(x, y1); c.fillStyle = alpha(SCHATTEN, 0.16); c.fill(); c.restore(); const a = s > 0 ? x : x - 20, b = a + 20; netz([[a, y0], [b, y0 + 20], [b, y1 + 20], [a, y1]], a, y0, b, y1 + 20, 7); stange([a, y0], [a, y1], 4.6); for (let y = y0 + 40; y < y1; y += 104) stange([a, y], [b, y + 26], 4); };
  seite(140, 1, -460, 752); seite(1472, -1, -460, 838);
  const y0 = 850, y1 = 898, x0 = 136, x1 = 1446; kasten(c, x0, y1, x1 - x0, 15, alpha(SCHATTEN, 0.28), 0); netz([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], x0, y0, x1, y1, 8.6); stange([x0, y0], [x1, y0]); stange([x0, y1], [x1, y1], 4); for (let x = x0; x <= x1 + 2; x += 131) stange([x, y0 - 3], [x, y1 + 8]);
  for (const [x, f] of [[250, "#8ADCEA"], [452, "#F0685E"], [1100, "#FFD24A"], [1330, "#F0685E"]] as const) { kasten(c, x, 862, 42, 15, f, 1.8); linie(c, [[x + 8, 869], [x + 34, 869]], alpha("#FFFFFF", 0.8), 3); }
}

// ---------- Presse ----------
const maße = (p: PresseDef): { x: number; l: number; r: number; o: number; u: number } => ({ x: p.position[0] * CELL, l: (p.position[0] - p.breite / 2) * CELL, r: (p.position[0] + p.breite / 2) * CELL, o: (p.position[1] - p.tiefe / 2) * CELL, u: (p.position[1] + p.tiefe / 2) * CELL });
/** Feststehender Bock: Fundament, Säulen, Rückwand und gelber Querträger. */
function kranbock(m: Maler, p: PresseDef): void {
  const c = m.c, { l, r, o } = maße(p); schlagschatten(m, (k) => k.fillRect(l - 24, o - 110, r - l + 48, 106), 14, 14, 10, 0.42, SCHATTEN);
  kasten(c, l - 4, o - 124, r - l + 8, 118, senk(c, o - 124, o - 6, "#6A6462", 0.1, 0.24), 2.4); for (let i = 0; i < 7; i++) linie(c, [[l + 16 + i * 38, o - 122], [l + 16 + i * 38, o - 9]], alpha("#2E2A2A", 0.4), 2); kasten(c, l - 2, o - 22, r - l + 4, 15, "#4A4442", 1.8);
  for (const [X, s] of [[l - 22, -1], [r + 4, 1]] as const) { kasten(c, X - 4, o - 26, 26, 27, senk(c, o - 26, o + 1, "#5A5452", 0.14, 0.24), 2.2); kasten(c, X + 3, o - 138, 12, 114, walze(c, X + 3, X + 15, "#C9C2C6"), 2); kasten(c, X + 1, o - 44, 16, 14, "#4A4442", 1.8); kasten(c, s < 0 ? X + 16 : X - 6, o - 136, 8, 130, "#F4B32A", 2); }
}
/** Querträger vor der Platte (bleibt immer oben). */
function traeger(c: Ctx, p: PresseDef): void {
  const { l, r, o } = maße(p), y = o - 150; fuell(c, [[l + 2, y + 22], [l + 34, y + 22], [l + 8, y + 50], [l + 2, y + 50]], "#E59E1C", 2); fuell(c, [[r - 2, y + 22], [r - 34, y + 22], [r - 8, y + 50], [r - 2, y + 50]], "#E59E1C", 2); kasten(c, l - 32, y, r - l + 64, 25, senk(c, y, y + 25, "#F8BE2E", 0.24, 0.16), 2.6); linie(c, [[l - 28, y + 5], [r + 28, y + 5]], "#FFE48A", 3.4); for (let i = 0; i < 9; i++) niete(c, l - 20 + (i * (r - l + 40)) / 8, y + 16, 2.5, "#C8881A");
}
/** Fallende Platte mit Warnstreifen und Stahlzähnen; `q` = 0 oben, 1 unten. */
function platte(c: Ctx, p: PresseDef, q: number): void {
  const { l, r, o, u } = maße(p), b = r - l, h = 92, y = o - 104 + q * (u - o + 21), N = 5; // y = Oberkante der Platte
  for (const X of [0.18, 0.5, 0.82]) { const x = l + b * X; kasten(c, x - 7, o - 132, 14, y - o + 136, walze(c, x - 7, x + 7, "#DAD4DA"), 2); } for (const [a, e] of [[0.18, 0.5], [0.5, 0.82]] as const) for (const [A, E] of [[a, e], [e, a]]) linie(c, [[l + b * A, y - 2], [l + b * E, y - 24]], "#A8A2A6", 4.4);
  fuell(c, [[l + 8, y], [r - 8, y], [r, y + 17], [l, y + 17]], senk(c, y, y + 17, "#9A9492", 0.12, 0.1), 2.4); kasten(c, l, y + 17, b, h - 17, senk(c, y + 17, y + h, "#5E5856", 0.1, 0.24), 2.6);
  const X0 = l + 11, Y0 = y + 27, W = b - 22, H = h - 44; c.save(); c.beginPath(); c.rect(X0, Y0, W, H); c.fillStyle = "#F4B92A"; c.fill(); c.save(); c.clip(); c.fillStyle = "#423C3A"; for (let s = -H; s < W + H; s += 46) { c.beginPath(); c.moveTo(X0 + s, Y0); c.lineTo(X0 + s + 23, Y0); c.lineTo(X0 + s + 23 + H * 0.7, Y0 + H); c.lineTo(X0 + s + H * 0.7, Y0 + H); c.closePath(); c.fill(); } const g = c.createLinearGradient(0, Y0, 0, Y0 + H); g.addColorStop(0, "rgba(255,255,255,0.24)"); g.addColorStop(0.4, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(40,16,0,0.24)"); c.fillStyle = g; c.fillRect(X0, Y0, W, H); c.restore(); c.strokeStyle = K; c.lineWidth = 2; c.strokeRect(X0, Y0, W, H); c.restore();
  linie(c, [[l + 3, y + 20], [r - 3, y + 20]], "rgba(255,255,255,0.4)", 2.6); for (let i = 0; i < N; i++) { const x = l + 11 + (i * (b - 22)) / (N - 1); fuell(c, [[x - 12, y + h - 4], [x - 7, y + h - 17], [x + 7, y + h - 17], [x + 12, y + h - 4]], "#B0AAA8", 2); } kasten(c, l, y + h - 5, b, 6, "#36302E", 1.6);
}
/** Kasten neben der Presse mit rotem Knopf. */
function knopfkasten(c: Ctx, p: PresseDef): void { const x = p.knopf[0] * CELL, y = p.knopf[1] * CELL; bodenSchatten(c, x + 10, y + 28, 84, 30, 0.46, SCHATTEN); quader(c, x, y + 29, 56, 50, 9, "#8C8482"); for (const [a, b] of [[-21, -20], [21, -20], [-21, 20], [21, 20]]) niete(c, x + a, y + b, 2, "#D8D0CC"); knopf(c, x, y, 0, true); }
function knopf(c: Ctx, x: number, y: number, druck: number, bereit: boolean): void {
  const s = 19 - druck * 1.5, f = bereit ? "#EE2E3E" : "#8E6A6A"; rund(c, [[x - 20, y - 20], [x + 20, y - 20], [x + 20, y + 20], [x - 20, y + 20]], 6); c.fillStyle = "#3A1A1E"; c.fill(); rund(c, [[x - s, y - s], [x + s, y - s], [x + s, y + s - 2], [x - s, y + s - 2]], 5); c.fillStyle = senk(c, y - s, y + s, f, 0.2, 0.2); c.fill(); c.strokeStyle = shade(f, -0.5); c.lineWidth = 1.8; c.stroke(); c.lineCap = "round"; linie(c, [[x - 9, y - 4], [x, y + 5], [x + 9, y - 4]], bereit ? "#FFFFFF" : "#CDBDBB", 5.4); c.lineCap = "butt"; linie(c, [[x - s + 5, y - s + 4], [x + s - 5, y - s + 4]], "rgba(255,255,255,0.5)", 2.6);
}
/** Wie weit die Platte unten ist: fällt, steht, fährt langsam hoch. */
export const pressenweg = (t: number): number => t < PRESSE_FALL ? (t / PRESSE_FALL) ** 2.2 : t < PRESSE_FALL + PRESSE_UNTEN ? 1 - Math.sin(Math.min(1, (t - PRESSE_FALL) / 0.16) * 3.1416) * 0.06 : Math.max(0, 1 - (t - PRESSE_FALL - PRESSE_UNTEN) / PRESSE_HOCH) ** 1.4;

/** Schatten der Platte und gelbe Markierung auf dem Weg. */
export function autohofBoden(L: LebenBild): void {
  const p = L.def.presse; if (!p) return; const c = L.c, { l, r, o, u } = maße(p), q = pressenweg(L.presse?.t ?? 9); rund(c, [[l + 4, o + 6], [r - 4, o + 6], [r - 4, u - 4], [l + 4, u - 4]], 10); c.fillStyle = alpha("#1E0A06", 0.16 + q * 0.34); c.fill();
  c.strokeStyle = alpha("#F4B92A", 0.75); c.lineWidth = 4; for (const [x, y, a, b] of [[l + 2, o + 4, 1, 1], [r - 2, o + 4, -1, 1], [l + 2, u - 2, 1, -1], [r - 2, u - 2, -1, -1]] as const) { c.beginPath(); c.moveTo(x + a * 22, y); c.lineTo(x, y); c.lineTo(x, y + b * 16); c.stroke(); }
}
export function autohofOben(L: LebenBild): void {
  const p = L.def.presse; if (!p) return; const c = L.c, t = L.presse?.t ?? 9, q = pressenweg(t), bereit = L.presse?.bereit ?? true, an = L.presse?.an ?? false, x = p.knopf[0] * CELL, y = p.knopf[1] * CELL;
  platte(c, p, q); traeger(c, p); if (an && bereit) { const z = (Math.sin(L.t * 4) + 1) / 2; schein(c, x, y, 54 + z * 14, "#FF4A4A", 0.4 + z * 0.25); rund(c, [[x - 25 - z * 4, y - 25 - z * 4], [x + 25 + z * 4, y - 25 - z * 4], [x + 25 + z * 4, y + 25 + z * 4], [x - 25 - z * 4, y + 25 + z * 4]], 9); c.strokeStyle = alpha("#FFFFFF", 0.9 - z * 0.5); c.lineWidth = 3; c.stroke(); } knopf(c, x, y, t < 0.4 ? 1 : 0, bereit);
}

// ---------- Hindernisse ----------
/** Große Frachtkiste aus Holz, schräg von vorn. */
export function schrottkiste(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const f = rnd() > 0.5 ? "#E0A83A" : "#DB8A3A", b = r * 1.06, o = y - r * 1.3, k = y + r * 0.2, u = y + r * 1.06; fuell(c, [[x - b + 5, o + 14], [x + b + 12, o + 14], [x + b + 14, u + 9], [x - b + 7, u + 9]], alpha("#1E0A06", 0.4), 0); kasten(c, x - b, o, b * 2, k - o, senk(c, o, k, f, 0.2, 0.02), 2.6, "#4A2208"); for (let i = 1; i < 6; i++) { const Y = o + ((k - o) * i) / 6; linie(c, [[x - b * 0.7, Y], [x + b * 0.7, Y]], alpha("#6A3410", 0.75), 2.4); linie(c, [[x - b * 0.7, Y + 2.4], [x + b * 0.7, Y + 2.4]], alpha("#FFE0A0", 0.4), 1.6); }
  kasten(c, x - b, k, b * 2, u - k, senk(c, k, u, f, -0.16, 0.24), 2.6, "#4A2208"); for (let i = 1; i < 4; i++) linie(c, [[x - b * 0.7, k + ((u - k) * i) / 4], [x + b * 0.7, k + ((u - k) * i) / 4]], alpha("#4A2208", 0.75), 2.2);
  for (const s of [-1, 1]) { const X = s < 0 ? x - b : x + b * 0.68; kasten(c, X, o - 3, b * 0.32, k - o + 4, senk(c, o, k, f, 0.34, 0.06), 2.3, "#4A2208"); kasten(c, X, k, b * 0.32, u - k + 3, senk(c, k, u, f, 0, 0.2), 2.3, "#4A2208"); for (const Y of [o + 7, k - 8, k + 9, u - 6]) niete(c, X + b * 0.16, Y, 2.3, "#8A5A1E"); linie(c, [[X + 4, o + 2], [X + 4, k - 3]], alpha("#FFF0C0", 0.5), 2); }
  if (rnd() > 0.4) { kasten(c, x - b * 0.1, (k + u) / 2 - 7, b * 0.62, 13, rnd() > 0.5 ? "#F0685E" : "#8ADCEA", 1.6); linie(c, [[x, (k + u) / 2], [x + b * 0.4, (k + u) / 2]], alpha("#FFFFFF", 0.85), 2.6); }
}
/** Stapel alter Reifen. */
export function reifenstapel(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.56, r * 2.1, r * 0.9, 0.46, SCHATTEN); const reifen = (X: number, Y: number, q: number): void => { const h = q * 0.42; oval(c, X, Y + h, q, q * 0.72); c.fillStyle = "#121216"; c.fill(); c.fillRect(X - q, Y, q * 2, h); for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.34; linie(c, [[X + Math.cos(a) * q * 0.99, Y + Math.sin(a) * q * 0.71 + 2], [X + Math.cos(a) * q * 0.99, Y + Math.sin(a) * q * 0.71 + h]], "#45454E", 2); } oval(c, X, Y, q, q * 0.72); c.fillStyle = "#3E3E46"; c.fill(); c.strokeStyle = "#0E0E12"; c.lineWidth = 2; c.stroke(); oval(c, X, Y, q * 0.76, q * 0.53); c.strokeStyle = "#5E5E68"; c.lineWidth = 2; c.stroke(); oval(c, X, Y + 1, q * 0.5, q * 0.34); c.fillStyle = "#16100E"; c.fill(); c.strokeStyle = "#0E0E12"; c.stroke(); c.beginPath(); c.ellipse(X, Y, q * 0.88, q * 0.62, 0, 3.5, 4.9); c.strokeStyle = "rgba(255,255,255,0.34)"; c.lineWidth = 2.6; c.stroke(); };
  reifen(x + r * 0.62, y + r * 0.34, r * 0.56); reifen(x - r * 0.24, y + r * 0.24, r * 0.72); reifen(x - r * 0.2 + (rnd() - 0.5) * 4, y - r * 0.1, r * 0.7); reifen(x - r * 0.26 + (rnd() - 0.5) * 6, y - r * 0.44, r * 0.68); graesBueschel(c, x - r * 0.9, y + r * 0.84, r * 0.5, DUERR, rnd, 7);
}

// Karte „Goldgräberlager“: lachsroter Lehm in weichen Bahnen, darin ein heller Trampelpfad, der einmal um das Goldfeld führt.
// Links ein halb trockenes Flussbett mit Bretterbrücken, oben das Zelt mit Lagerfeuer, unten rechts ein Felshang voller Goldkristalle.
import type { MapDef } from "@sim/types";
import { pointInPoly, type MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, senk, walze } from "./bau";
import { freieStellen, maleTore, pflanzen, setzePflanze, stelleZufall } from "./bewuchs";
import { aussen } from "./boden";
import { holzkiste } from "./hindernisse";
import { fleck, huegel, mod, rauch, steppenlaeufer, wasserringe, wolkenschatten, type LebenBild } from "./leben";
import { glitzer } from "./leben2";
import type { Figur } from "./index";
import { alpha, baustein, bodenSchatten, farbfeld, fbm, halm, kachel, klecks, mix, ortSeed, oval, rampe, rund, schein, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, wasser } from "./wasser";
import { alle, amWeg, vonAussen, wegAbstand, wegBis } from "./wege";
import { dornbusch } from "./western";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.06)` im Kartenwerkzeug). */
const G = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.06) * CELL, (y / 65) * CELL];
const g = (p: readonly (readonly [number, number])[]): Pkt[] => p.map(([x, y]) => G(x, y));

const SCHATTEN = "#5A1E12", LEHM = "#E19270", FELS = "#DE7645", FELSLICHT = "#FFAE78", UFER = "#C07A5C", UFERLICHT = "#EBAA8C", HOLZ = "#A9735A", GRAS: [string, string, string] = ["#A86A22", "#E8B04A", "#FFDA86"];

// ---------- Formen der Landschaft ----------

const FEUER = G(304, 410), ZELT: Pkt = [160, 92];
/** Mitte des Flussbetts (Vorlage), halbe Breite in Bildpunkten. */
const BETT: [number, number, number][] = [[640, -700, 96], [690, -420, 92], [716, -200, 88], [706, 0, 86], [704, 130, 84], [708, 260, 80], [694, 360, 78], [678, 450, 78], [680, 560, 86], [686, 660, 88], [698, 770, 82], [708, 870, 80], [706, 980, 84], [704, 1100, 88], [700, 1260, 90], [720, 1420, 94], [680, 1640, 98], [700, 1900, 100]];
const BETTWELT = BETT.map(([x, y, b]) => [...G(x, y), b * 0.815] as [number, number, number]);
/** Abstand zur Mitte des Flussbetts, geteilt durch die halbe Breite (1 = Rand). */
function imBett(x: number, y: number): number {
  let i = 0; while (i < BETTWELT.length - 2 && BETTWELT[i + 1][1] < y) i++;
  const [ax, ay, ab] = BETTWELT[i], [bx, by, bb] = BETTWELT[i + 1], t = Math.max(0, Math.min(1, (y - ay) / (by - ay)));
  return Math.abs(x - (ax + (bx - ax) * t)) / (ab + (bb - ab) * t);
}
/** Stufen des Felshangs, von der untersten zur obersten: Kante links oben, der Rest liegt dahinter. */
const STUFEN: Pkt[][] = ([
  [[1300, 1900], [1380, 1500], [1408, 1260], [1436, 1164], [1530, 1092], [1626, 1040], [1672, 960], [1730, 890], [1826, 812], [1908, 742], [1950, 686], [2050, 636], [2200, 626], [2360, 560], [2620, 520], [2900, 440]],
  [[1440, 1900], [1486, 1480], [1508, 1290], [1552, 1196], [1640, 1124], [1728, 1078], [1764, 990], [1842, 908], [1946, 838], [2014, 766], [2110, 722], [2260, 706], [2420, 640], [2660, 600], [2900, 540]],
  [[1660, 1900], [1690, 1500], [1746, 1310], [1800, 1204], [1884, 1140], [1908, 1046], [1976, 958], [2070, 886], [2180, 842], [2330, 812], [2500, 740], [2700, 704], [2900, 660]],
  [[1900, 1900], [1930, 1540], [1990, 1380], [2050, 1264], [2130, 1168], [2230, 1076], [2380, 1004], [2560, 900], [2900, 820]],
] as [number, number][][]).map((p) => [...g(p), G(3400, 400), G(3400, 1900)]);
const imZelt = (x: number, y: number): boolean => Math.hypot((x - ZELT[0]) / 244, (y - ZELT[1]) / 208) < 1 || Math.hypot(x - FEUER[0], y - FEUER[1]) < 66;
const imHang = (x: number, y: number, rand = 0): boolean => pointInPoly(x + rand, y + rand, STUFEN[0]);
/** Kristalle im Hang: Fuß (Vorlage), Neigung, Länge, halbe Breite. Hinten stehende zuerst. */
const HANGGOLD: [number, number, number, number, number][] = [
  [2210, 700, 0.1, 92, 27], [2160, 716, -0.28, 62, 20], [1930, 796, 0.05, 62, 21], [2058, 862, -0.12, 104, 29], [2100, 872, 0.3, 74, 23], [1726, 962, 0.07, 116, 29], [1694, 986, -0.08, 58, 19], [1884, 978, 0.13, 88, 28], [1832, 1000, -0.22, 108, 31],
  [2270, 960, 0.16, 110, 31], [1772, 1086, 0.28, 82, 24], [1738, 1094, -0.03, 108, 30], [1574, 1108, 0.02, 112, 31], [1522, 1152, -0.2, 78, 27], [2050, 1096, -0.1, 88, 26], [1950, 1172, 0.46, 124, 33], [1880, 1196, -0.3, 74, 24], [1560, 1330, 0.1, 104, 30], [1780, 1400, -0.15, 116, 32], [2400, 1160, 0.2, 130, 36], [2160, 1330, -0.1, 120, 34],
];
/** Brücken: vier Ecken in der Vorlage (links oben, rechts oben, rechts unten, links unten). */
const BRUECKEN: Pkt[][] = [[[593, 277], [829, 292], [820, 371], [580, 339]], [[572, 362], [800, 438], [772, 511], [545, 431]], [[587, 858], [838, 806], [854, 882], [606, 936]]].map((p) => g(p as Pkt[]));
const SPITZE: Pkt = [172, 14];
/** Saum des Zelts: Punkt bei Winkel a (Grad, im Uhrzeigersinn ab rechts). */
const saum = (a: number, q = 1): Pkt => [ZELT[0] + Math.cos((a * Math.PI) / 180) * 224 * q, ZELT[1] + Math.sin((a * Math.PI) / 180) * 188 * q];

/** Trockene Grasflächen (Vorlage) und einzelne Inseln davor [x, y, r]. */
const WIESEN: Pkt[][] = ([
  [[1230, -420], [1250, -120], [1262, 10], [1318, 78], [1372, 150], [1468, 162], [1540, 190], [1556, 268], [1588, 352], [1668, 402], [1740, 430], [1800, 520], [1830, 600], [1888, 650], [1990, 660], [2120, 610], [2300, 560], [2700, 420], [2900, -420]],
  [[-500, 560], [-200, 620], [60, 650], [190, 690], [262, 706], [304, 770], [392, 832], [470, 880], [506, 950], [520, 1030], [548, 1120], [552, 1240], [500, 1400], [300, 1560], [-500, 1700]],
  [[1046, 1560], [1020, 1300], [1044, 1176], [1078, 1084], [1146, 1034], [1236, 996], [1318, 962], [1372, 922], [1444, 922], [1504, 948], [1560, 990], [1620, 1010], [1600, 1100], [1470, 1200], [1440, 1560]],
] as [number, number][][]).map(g);
const INSELN: [number, number, number][] = [[1526, 276, 15], [1566, 332, 24], [1606, 396, 11], [1706, 470, 14], [1768, 590, 22], [1806, 566, 15], [1776, 640, 24], [1812, 676, 28], [1846, 690, 17], [1772, 712, 15], [1400, 176, 20], [1196, 40, 18], [1216, -30, 24], [316, 740, 13], [418, 800, 15], [500, 882, 17], [534, 960, 15], [572, 1034, 13], [250, 682, 14], [1160, 1000, 17], [1290, 940, 15], [1108, 1046, 14], [1030, 1110, 12], [1344, 890, 12], [1482, 906, 18], [1010, 1180, 18]];

// ---------- Festes Bild ----------

export function maleGoldlager(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 383, see = gewaesserVon(def);
  lehm(m, S);
  wiesen(m, S);
  weg(m, rt, S);
  flussbett(m, see, S);
  for (const [i, b] of BRUECKEN.entries()) bruecke(m, b, S + i * 7);
  felshang(m, S);
  // Lager: Kisten hinter dem Zelt, Zelt, Feuerstelle
  for (const [x, y, r] of [[352, 6, 27], [318, -22, 25], [352, -42, 20], [22, 252, 30]] as const) if (sichtbar(m, x, y, 60)) holzkiste(c, x, y, r, wuerfel(x + 7), "#C9813F");
  if (sichtbar(m, 160, 90, 330)) zelt(m, S);
  for (const [x, y, r] of [[58, 262, 29], [12, 292, 25]] as const) if (sichtbar(m, x, y, 60)) holzkiste(c, x, y, r, wuerfel(x + 9), "#D08A46");
  feuerstelle(m);
  streu(m, def, rt, S);
  werkzeug(m);
  const ps = pflanzen(def, rt, S, 176, (_x, _y, z, n) => (n > 0.47 ? { art: "fels", s: 0.72 + z * 0.55 } : { art: "gras", s: 0.9 + z * 0.4 }), 60, 130);
  for (const p of ps) { if (!sichtbar(m, p.x, p.y, 170) || imBett(p.x, p.y) < 2 || imHang(p.x, p.y, 90) || (p.x < 420 && p.y > -190 && p.y < 330)) continue; if (p.art === "fels") setzePflanze(m, felsBild(m, Math.floor(p.v * 4)), 62, p.x, p.y, p.s, p.spiegel, SCHATTEN, 0.4); else stoppeln(c, p.x, p.y, 30 * p.s, wuerfel(ortSeed(p.x, p.y, 3))); }
  maleTore(m, rt, GOLDTOR);
}
/** Kante Nummer `i` der Farbbahnen im Lehm an der Stelle x. */
const bahn = (x: number, i: number): number => i * 118 - 760 + x * 0.4 + Math.sin(x / 230 + i * 1.9) * 30 + Math.sin(x / 96 + i * 3.1) * 9;

/** Lehm: weiche, schräge Bahnen, jede oben hell und nach unten dunkler, mit feinen hellen Linien an den Kanten. */
function lehm(m: Maler, S: number): void {
  const c = m.c, f = rampe(["#A4513E", "#BD6650", "#CE7A5F", "#DC8969", "#E79A77", "#F1AC89"]);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    let i = Math.round((y + 760 - x * 0.4) / 118); while (bahn(x, i) > y) i--; while (bahn(x, i + 1) <= y) i++;
    const o = bahn(x, i), t = (y - o) / (bahn(x, i + 1) - o), gross = fbm(x / 430 + 3, y / 320, S, 3), klein = fbm(x / 70, y / 46, S + 9, 2);
    const mitte = 1 - Math.min(1, Math.hypot((x - 860) / 1000, (y - 440) / 640));
    f(0.52 + (gross - 0.44) * 0.55 + (klein - 0.4) * 0.1 + (0.42 - t) * 0.17 + mitte * 0.24 - Math.min(0.26, aussen(x, y) / 900), aus);
  });
  if (!m.fein) return;
  kachel(m, "goldkoerner", 340, (k, wrap) => {
    const r = wuerfel(S + 11);
    for (let i = 0; i < 1100; i++) { const x = r() * 340, y = r() * 340, q = 0.5 + r() * 1, h = r() > 0.55; k.fillStyle = alpha(h ? "#FFD0B4" : "#8E3E2A", 0.13 + r() * 0.17); wrap(x, y, 3, (X, Y) => { oval(k, X, Y, q, q * 0.8); k.fill(); }); }
    for (let i = 0; i < 34; i++) { const x = r() * 340, y = r() * 340, l = 22 + r() * 46; k.strokeStyle = alpha(r() > 0.5 ? "#FFCDB0" : "#9C4A36", 0.08 + r() * 0.08); k.lineWidth = 1 + r() * 1.5; wrap(x, y, 80, (X, Y) => { k.beginPath(); k.moveTo(X, Y); k.quadraticCurveTo(X + l * 0.5, Y + l * 0.12, X + l, Y + l * 0.42); k.stroke(); }); }
  });
  // Feine helle Linien: laufen ein Stück auf der Kante und verlieren sich
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  for (let i = -4; i < 24; i++) { const r = wuerfel(S + 300 + i * 41); let x = -620 + r() * 260; while (x < 2200) { const l = 190 + r() * 330, e = x + l, b = 2 + r() * 2.2, a = 0.24 + r() * 0.2; if (sichtbar(m, (x + e) / 2, bahn((x + e) / 2, i), l * 0.6)) { const v = c.createLinearGradient(x, 0, e, 0); v.addColorStop(0, alpha("#FFC9AC", 0)); v.addColorStop(0.3 + r() * 0.3, alpha("#FFC9AC", a)); v.addColorStop(1, alpha("#FFC9AC", 0)); c.strokeStyle = v; for (const [w, o] of [[b, 0], [b * 0.5, 0.8]] as const) { const d = l * 0.16 * (o ? 1 : 0); c.beginPath(); for (let s = x + d; s <= e - d; s += 15) { if (s === x + d) c.moveTo(s, bahn(s, i) + o); else c.lineTo(s, bahn(s, i) + o); } c.lineWidth = w; c.stroke(); } } x = e + 60 + r() * 260; } }
  c.restore();
}

/** Trockene Grasflächen: Rand aus vielen runden Büscheln, davor lösen sich kleine Inseln. */
function wiesen(m: Maler, S: number): void {
  const c = m.c, dolden: [number, number, number][] = [];
  for (const [n, p] of WIESEN.entries()) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 19) { const r = wuerfel(ortSeed(ax + s, ay, n)), t = s / l; dolden.push([ax + (bx - ax) * t + (r() - 0.5) * 20, ay + (by - ay) * t + (r() - 0.5) * 18, 9 + r() * 13]); } }
  for (const [i, [x, y, q]] of INSELN.entries()) { const r = wuerfel(i * 31 + 5), [X, Y] = G(x, y); for (let k = 0; k < 5; k++) { const a = k * 1.26 + r(), d = k ? q * 0.62 : 0; dolden.push([X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, q * (k ? 0.34 + r() * 0.22 : 0.62)]); } }
  const form = (plus: number, dx = 0, dy = 0): void => { c.beginPath(); for (const p of WIESEN) { p.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.closePath(); } };
  const dolde = (plus: number, dx: number, dy: number): void => { c.beginPath(); for (const [x, y, q] of dolden) { if (!sichtbar(m, x, y, q + 12)) continue; c.moveTo(x + dx + (q + plus) * 1.08, y + dy); c.ellipse(x + dx, y + dy, (q + plus) * 1.08, q + plus, 0, 0, 6.2832); } };
  c.save();
  for (const [p, a] of [[7, 0.12], [3.4, 0.2]] as const) { c.fillStyle = alpha("#9A3E34", a); dolde(p, 1, 2); c.fill(); }
  const t = "#B07C48"; c.fillStyle = t; form(0); c.fill(); dolde(0, 0, 0); c.fill();
  c.save(); c.beginPath(); for (const p of WIESEN) { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } for (const [x, y, q] of dolden) { c.moveTo(x + q * 1.08, y); c.ellipse(x, y, q * 1.08, q, 0, 0, 6.2832); } c.clip();
  for (let i = 0; i < 90; i++) { const r = wuerfel(S + 700 + i * 37), x = -600 + r() * 2900, y = -420 + r() * 1800, w = 70 + r() * 130, h = r(); if (!sichtbar(m, x, y, w)) continue; const v = c.createRadialGradient(x, y, 0, x, y, w), q = h > 0.5 ? "#D09A58" : "#8A5630"; v.addColorStop(0, alpha(q, 0.3)); v.addColorStop(1, alpha(q, 0)); c.fillStyle = v; c.fillRect(x - w, y - w, w * 2, w * 2); }
  if (m.fein) kachel(m, "trockenhalme", 300, (k, wrap) => { const r = wuerfel(S + 77); k.lineCap = "round"; for (let i = 0; i < 1500; i++) { const x = r() * 300, y = r() * 300, l = 5 + r() * 10, w = -1.57 + (r() - 0.5) * 1.3, h = r(); k.strokeStyle = alpha(h > 0.6 ? "#E8B86C" : h > 0.3 ? "#7E4C26" : "#94602F", 0.14 + r() * 0.2); k.lineWidth = 0.8 + r() * 1; wrap(x, y, 16, (X, Y) => { k.beginPath(); k.moveTo(X, Y); k.quadraticCurveTo(X + Math.cos(w) * l * 0.5 + 1, Y + Math.sin(w) * l * 0.5, X + Math.cos(w) * l, Y + Math.sin(w) * l); k.stroke(); }); } });
  c.restore();
  // heller Saum oben auf den Dolden
  if (m.fein) { c.lineWidth = 1.6; for (const [x, y, q] of dolden) { if (!sichtbar(m, x, y, 30)) continue; c.beginPath(); c.ellipse(x, y + 1, q * 0.9, q * 0.8, 0, 3.7, 5.3); c.strokeStyle = alpha("#E2B070", 0.34); c.stroke(); } }
  c.restore();
}

/** Trampelpfad: jede Ebene in einem Zug, damit der doppelt begangene Bogen ohne Naht ineinander läuft. */
function weg(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, p = rt.paths[0], von = vonAussen(p) ? -700 : 0, bis = wegBis(p);
  c.save();
  for (const [b, a] of [[88, 0.04], [76, 0.05], [66, 0.07], [58, 0.1], [51, 0.16]] as const) alle(c, rt, b, alpha("#A03C2C", a));
  alle(c, rt, 46.5, "#C2705A"); alle(c, rt, 43, "#D9967E"); alle(c, rt, 39, "#E2A78E"); alle(c, rt, 30, "#E6AF97"); alle(c, rt, 17, "#EAB69F");
  if (m.fein) {
    // Rand: flache Dellen und Zungen in Wegrichtung
    for (let s = von; s < bis; s += 13) for (const o of [-1, 1]) { const r = wuerfel(Math.round(s * 3) + o * 17 + S), h = r() > 0.5, [x, y, a] = amWeg(p, s + r() * 9, o * (h ? 21.4 : 19.6)), q = 7 + r() * 12; if (!sichtbar(m, x, y, 24) || wegAbstand(rt, x, y) < 19) continue; c.fillStyle = h ? "#D9967E" : "#D58E75"; oval(c, x, y, q, 1.5 + r() * 1.5, a); c.fill(); }
    // Längsspuren und Tritte
    c.lineCap = "round";
    for (let i = 0; i < 150; i++) { const r = wuerfel(S + 900 + i * 37), s = von + r() * (bis - von), o = (r() - 0.5) * 30, l = 24 + r() * 70, h = r() > 0.45, b = 1 + r() * 1.8; const [x0, y0] = amWeg(p, s, o); if (!sichtbar(m, x0, y0, 100)) continue; c.beginPath(); c.moveTo(x0, y0); for (let q = 8; q <= l; q += 8) { const [x, y] = amWeg(p, s + q, o + Math.sin(q / 30 + i) * 1.6); c.lineTo(x, y); } c.strokeStyle = h ? alpha("#F8D3C0", 0.4) : alpha("#B8674E", 0.26); c.lineWidth = b; c.stroke(); }
    for (let s = von, n = 0; s < bis; s += 21, n++) { const r = wuerfel(S + 1900 + n * 37), [x, y, a] = amWeg(p, s, (n % 2 ? 1 : -1) * 5 + (r() - 0.5) * 9); if (!sichtbar(m, x, y, 14) || r() < 0.34) continue; c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 0.4); c.fillStyle = alpha("#B0604A", 0.2); oval(c, 2, 0, 4.6, 2.5); c.fill(); oval(c, -4.6, 0, 2.2, 2); c.fill(); c.restore(); }
    for (let i = 0; i < 90; i++) { const r = wuerfel(S + 2900 + i * 37), [x, y] = amWeg(p, von + r() * (bis - von), (r() - 0.5) * 38), q = 1 + r() * 1.7; if (!sichtbar(m, x, y, 6)) continue; c.fillStyle = alpha("#9A4E3A", 0.45); oval(c, x + 0.7, y + 0.9, q * 1.2, q); c.fill(); c.fillStyle = "#F4CDB8"; oval(c, x, y, q * 1.1, q * 0.8); c.fill(); }
  }
  c.restore();
}

// ---------- Flussbett ----------

/** Rundlicher Stein mit dicker, dunkler Flanke, heller Oberseite und hellen Kanten. */
function brocken(c: Ctx, x: number, y: number, rx: number, ry: number, f: string, licht: string, r: () => number, n = 8, schatten = 0.42): Pkt[] {
  if (schatten) bodenSchatten(c, x + rx * 0.12, y + ry * 0.42, rx * 1.35, ry * 0.98, schatten, SCHATTEN);
  const a0 = r() * 6.28, d = ry * 0.34, P: Pkt[] = []; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.2832 + (r() - 0.5) * 0.24, q = 0.9 + r() * 0.16; P.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
  const ecke = Math.min(rx, ry) * 0.3, unten = P.map(([a, b]) => [a, b + d * 0.5] as Pkt), oben = P.map(([a, b]) => [x + (a - x) * 0.8, y + (b - y) * 0.77 - d * 0.42] as Pkt);
  rund(c, unten, ecke); const v = c.createLinearGradient(x - rx * 0.4, y - ry, x + rx * 0.4, y + ry * 1.3); v.addColorStop(0, shade(f, -0.14)); v.addColorStop(0.55, shade(f, -0.34)); v.addColorStop(1, shade(f, -0.52)); c.fillStyle = v; c.fill(); c.strokeStyle = shade(f, -0.66); c.lineWidth = Math.max(1.3, ry * 0.07); c.stroke();
  // Kanten von der Oberseite nach außen
  c.lineCap = "round"; c.strokeStyle = alpha(licht, 0.62); c.lineWidth = Math.max(1.2, ry * 0.07); for (let i = 0; i < n; i += 2) { const [a, b] = oben[i], [u, w] = unten[i]; if (w < y + ry * 0.34) continue; c.beginPath(); c.moveTo(a, b); c.lineTo(a + (u - a) * 0.66, b + (w - b) * 0.74); c.stroke(); }
  rund(c, oben, ecke); const o = c.createLinearGradient(x - rx * 0.5, y - ry, x + rx * 0.5, y + ry * 0.6); o.addColorStop(0, shade(f, 0.2)); o.addColorStop(0.6, f); o.addColorStop(1, shade(f, -0.1)); c.fillStyle = o; c.fill(); c.strokeStyle = licht; c.lineWidth = Math.max(1.4, ry * 0.085); c.stroke();
  for (let i = 0; i < 4; i++) { oval(c, x + (r() - 0.5) * rx * 0.9, y - d * 0.4 + (r() - 0.5) * ry * 0.7, rx * 0.05, ry * 0.035); c.fillStyle = alpha(shade(f, -0.5), 0.34); c.fill(); }
  return oben;
}
/** Ufersteine als Stempel: große hochkant (0–5), kleine runde (6–9). */
const uferBild = (m: Maler, v: number): Bild => { const gr = v < 6, w = gr ? 92 : 48, h = gr ? 110 : 48; return baustein(m, `goldufer-${v}`, w, h, w / 2, h / 2, (c) => { const r = wuerfel(v * 23 + 11), f = mix(UFER, ["#A9614A", "#CE8D6E", "#B9785E"][v % 3], 0.5); if (gr) brocken(c, 0, 0, 24 + r() * 5, 29 + r() * 6, f, UFERLICHT, r, 9); else brocken(c, 0, 0, 12 + r() * 4, 12 + r() * 3, f, UFERLICHT, r, 7); }, 1.15); };

function flussbett(m: Maler, see: Pkt[][], S: number): void {
  const c = m.c;
  const rand = (q: number, dx = 0): Pkt[] => { const li: Pkt[] = [], re: Pkt[] = []; for (const [x, y, b] of BETTWELT) { li.push([x - b * q + dx, y]); re.push([x + b * q + dx, y]); } return [...li, ...re.reverse()]; };
  c.save(); c.lineJoin = "round";
  c.fillStyle = alpha("#8A3A28", 0.062); for (let q = 1.72; q > 1.2; q -= 0.07) { weich(c, rand(q)); c.fill(); }
  weich(c, rand(1.12)); c.fillStyle = "#56291A"; c.fill(); c.save(); c.clip();
  // feuchte Erde: Mitte dunkel, Längsschlieren
  for (const [q, f, a] of [[0.95, "#6E3824", 0.8], [0.72, "#7A412A", 0.5], [0.4, "#64301E", 0.6]] as const) { weich(c, rand(q)); c.fillStyle = alpha(f, a); c.fill(); }
  c.lineCap = "round";
  if (m.fein) for (let i = 0; i < 230; i++) { const r = wuerfel(S + 4000 + i * 37), y = -500 + r() * 1900, o = (r() - 0.5) * 2, l = 30 + r() * 80, h = r() > 0.5, b = 1.4 + r() * 3; let k = 0; while (k < BETTWELT.length - 2 && BETTWELT[k + 1][1] < y) k++; const [ax, ay, ab] = BETTWELT[k], [bx, by] = BETTWELT[k + 1], t = (y - ay) / (by - ay), x = ax + (bx - ax) * t + o * ab; if (!sichtbar(m, x, y, 90)) continue; const n = (bx - ax) / (by - ay); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + n * l * 0.5 + (r() - 0.5) * 12, y + l * 0.5, x + n * l, y + l); c.strokeStyle = alpha(h ? "#9C5C3E" : "#3E1A10", 0.16 + r() * 0.16); c.lineWidth = b; c.stroke(); }
  c.restore();
  // Trockenrisse zwischen den Becken
  wasser(m, see, { tief: "#5C8A7A", mittel: "#6FA08C", hell: "#93BBA2", schaum: "#DDF2DC", ufer: [[34, "#4A2012", 0.34], [22, "#3A180E", 0.5], [10, "#86573E", 0.9], [5, "#3A1A10", 0.9]], schatten: "#2A4A40" }, S, 0.1);
  // Steinufer: große Steine dicht an dicht, kleine davor und dahinter
  const reihe: { x: number; y: number; v: number; s: number; sp: boolean; d: number }[] = [];
  for (const seite of [-1, 1]) for (let y = -470, n = 0; y < 1360; n++) {
    const r = wuerfel(S + 50 + n * 37 + seite * 7), s = 0.66 + r() * 0.56; let k = 0; while (k < BETTWELT.length - 2 && BETTWELT[k + 1][1] < y) k++;
    const [ax, ay, ab] = BETTWELT[k], [bx, by, bb] = BETTWELT[k + 1], t = Math.max(0, (y - ay) / (by - ay)), mi = ax + (bx - ax) * t, b = ab + (bb - ab) * t;
    reihe.push({ x: mi + seite * (b * 1.04 + 20 + (r() - 0.5) * 20), y, v: Math.floor(r() * 6), s, sp: r() > 0.5, d: 0 });
    if (r() < 0.62) reihe.push({ x: mi + seite * (b * 1.04 + 58 + r() * 15), y: y + (r() - 0.5) * 30, v: 6 + Math.floor(r() * 4), s: 0.72 + r() * 0.5, sp: r() > 0.5, d: 1 });
    if (r() < 0.62) reihe.push({ x: mi + seite * (b * 0.86 - 4 - r() * 8), y: y + 20 + (r() - 0.5) * 20, v: 6 + Math.floor(r() * 4), s: 0.5 + r() * 0.46, sp: r() > 0.5, d: 2 });
    y += 50 * s;
  }
  // an den Brücken liegen die Steine tief, weiter unten zuletzt
  for (const q of reihe.sort((a, b) => a.y - b.y)) { if (!sichtbar(m, q.x, q.y, 70) || (q.d === 2 && see.some((p) => [-15, 0, 15].some((d) => pointInPoly(q.x + d, q.y, p) || pointInPoly(q.x, q.y + d, p))))) continue; setze(m, uferBild(m, q.v), q.x, q.y, q.s, q.sp); }
  if (m.fein) for (let i = 0; i < 300; i++) { const r = wuerfel(S + 6000 + i * 37), y = -420 + r() * 1750, x = 380 + r() * 200, q = imBett(x, y), w = 1.6 + r() * 3.2, h = r(); if (!sichtbar(m, x, y, 8) || q > 1 || see.some((p) => pointInPoly(x, y, p))) continue; c.fillStyle = alpha("#2A100A", 0.5); oval(c, x + 0.8, y + 1.4, w * 1.2, w * 0.9); c.fill(); c.fillStyle = mix("#8E5A44", "#C99078", h); oval(c, x, y, w * 1.1, w * 0.8); c.fill(); }
  c.restore();
}

/** Bretterbrücke: drei breite Bohlen nebeneinander, Enden ungleich lang, Nägel auf den Querbalken. */
function bruecke(m: Maler, [A, B, C, D]: Pkt[], seed: number): void {
  const c = m.c, mx = (A[0] + B[0] + C[0] + D[0]) / 4, my = (A[1] + B[1] + C[1] + D[1]) / 4; if (!sichtbar(m, mx, my, 170)) return;
  const P = (u: number, v: number): Pkt => { const ox = A[0] + (B[0] - A[0]) * u, oy = A[1] + (B[1] - A[1]) * u, ux = D[0] + (C[0] - D[0]) * u, uy = D[1] + (C[1] - D[1]) * u; return [ox + (ux - ox) * v, oy + (uy - oy) * v]; };
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  for (const [d, a] of [[16, 0.16], [11, 0.2], [6, 0.3]] as const) { rund(c, [P(-0.01, 0), P(1.01, 0), P(1.01, 1), P(-0.01, 1)].map(([x, y]) => [x + d * 0.3, y + d] as Pkt), 5); c.fillStyle = alpha("#2A0E06", a); c.fill(); }
  // Querbalken schauen an beiden Seiten ein Stück heraus
  for (const u of [0.16, 0.84]) { fuell(c, [P(u - 0.022, -0.1), P(u + 0.022, -0.1), P(u + 0.022, 1.1), P(u - 0.022, 1.1)], "#6E4432", 2, "#3A1C10"); }
  const fugen = [0, 0.31, 0.65, 1];
  for (let i = 0; i < 3; i++) {
    const r = wuerfel(seed * 13 + i * 37), v0 = fugen[i] + 0.008, v1 = fugen[i + 1] - 0.008, u0 = -0.01 + (r() - 0.5) * 0.045, u1 = 1.01 + (r() - 0.5) * 0.045, f = shade(mix(HOLZ, "#B98266", r()), (r() - 0.5) * 0.1), knick = (r() - 0.5) * 0.012;
    const F = [P(u0, v0), P(0.5, v0 + knick), P(u1, v0), P(u1 - 0.006, v1), P(0.5, v1 + knick), P(u0 + 0.006, v1)];
    zug(c, F.map(([x, y]) => [x, y + 4.5] as Pkt)); c.fillStyle = "#5E3828"; c.fill(); c.strokeStyle = "#3A1C10"; c.lineWidth = 1.8; c.stroke();
    const [x0, y0] = P(0.5, v0), [x1, y1] = P(0.5, v1), q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, shade(f, 0.17)); q.addColorStop(0.3, f); q.addColorStop(1, shade(f, -0.12)); zug(c, F); c.fillStyle = q; c.fill(); c.strokeStyle = "#5A3424"; c.lineWidth = 1.7; c.stroke();
    linie(c, [P(u0 + 0.01, v0 + 0.03), P(u1 - 0.01, v0 + 0.03)], alpha("#F3CDB2", 0.42), 1.7);
    if (!m.fein) continue;
    c.save(); zug(c, F); c.clip();
    for (let k = 0; k < 7; k++) { const v = v0 + 0.05 + ((k + r() * 0.8) / 7) * (v1 - v0 - 0.06), a = r() * 0.5, b = a + 0.2 + r() * 0.5, [X, Y] = P(a, v), [U, V] = P(b, v), [s, t] = P((a + b) / 2, v + (r() - 0.5) * 0.05); c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(s, t, U, V); c.strokeStyle = alpha(r() > 0.35 ? "#6A3E2C" : "#D9A88C", 0.3); c.lineWidth = 0.8 + r() * 0.8; c.stroke(); }
    if (r() > 0.35) { const [X, Y] = P(0.24 + r() * 0.5, (v0 + v1) / 2); for (const [w, a] of [[7, 0.3], [4.4, 0.4], [2, 0.7]] as const) { oval(c, X, Y, w * 1.3, w * 0.6, 0.1); c.strokeStyle = alpha("#5E3424", a); c.lineWidth = 1.1; c.stroke(); } }
    c.restore();
    for (const u of [0.16, 0.84]) for (const v of [0.3, 0.72]) { const [X, Y] = P(u, v0 + (v1 - v0) * v); oval(c, X + 0.6, Y + 0.8, 1.9, 1.9); c.fillStyle = "#3A1C10"; c.fill(); oval(c, X, Y, 1.5, 1.5); c.fillStyle = "#B9A79C"; c.fill(); }
  }
  c.restore();
}

// ---------- Gold ----------

/** Goldkristall: schlanker Block mit heller Vorderseite, dunklerer Seite und weißgoldener, schräg geschnittener Spitze. */
function gold(c: Ctx, x: number, y: number, a: number, L: number, B: number): void {
  c.save(); c.translate(x, y); c.rotate(a); c.lineJoin = "round"; const k = Math.sin(L * 3 + a * 9) * 0.3;
  const P = { l: [-B * 0.94, 0], lo: [-B * 0.72, -L * 0.66], mo: [B * (0.16 + k), -L * (0.58 + k * 0.1)], mu: [B * (0.24 + k), B * 0.24], ro: [B * 0.76, -L * 0.67], r: [B * 0.98, -B * 0.04], s: [-B * 0.06, -L], t: [B * 0.34, -L * 0.985] } as unknown as Record<string, Pkt>;
  const aus = [P.l, P.lo, P.s, P.t, P.ro, P.r, P.mu];
  const v = (y0: number, y1: number, f: string[]): CanvasGradient => { const q = c.createLinearGradient(0, y0, 0, y1); f.forEach((w, i) => q.addColorStop(i / (f.length - 1), w)); return q; };
  fuell(c, [P.l, P.lo, P.mo, P.mu], v(-L * 0.66, B * 0.2, ["#FFEE8A", "#FFD83C", "#FFB60E"]), 0);
  fuell(c, [P.mu, P.mo, P.ro, P.r], v(-L * 0.67, B * 0.2, ["#FFC62A", "#F79F0A", "#DB7A04"]), 0);
  fuell(c, [P.lo, P.s, P.mo], v(-L, -L * 0.58, ["#FFFFFF", "#FFF2B0", "#FFE06A"]), 0);
  fuell(c, [P.s, P.t, P.ro, P.mo], v(-L, -L * 0.58, ["#FFFDF0", "#FFE98E", "#FFC93C"]), 0);
  // Lichtbahn und tiefer, warmer Kern
  fuell(c, [[-B * 0.68, -L * 0.1], [-B * 0.54, -L * 0.58], [-B * 0.3, -L * 0.565], [-B * 0.36, -L * 0.06]], "rgba(255,255,235,0.5)", 0);
  fuell(c, [[-B * 0.86, 0], [-B * 0.84, -L * 0.1], [B * (0.2 + k), -L * 0.24], [B * (0.23 + k), B * 0.22]], "rgba(240,130,0,0.3)", 0);
  for (const q of [[P.lo, P.mo, P.ro], [P.s, P.mo], [P.mo, P.mu]]) linie(c, q, alpha("#FFFBD0", 0.9), Math.max(1.1, B * 0.075));
  zug(c, aus); c.strokeStyle = "#9A5200"; c.lineWidth = Math.max(1.3, B * 0.085); c.stroke();
  linie(c, [[-B * 0.86, -L * 0.04], [-B * 0.66, -L * 0.64], [-B * 0.06, -L * 0.96]], alpha("#FFFFFF", 0.7), Math.max(1, B * 0.06));
  c.restore();
}

/** Felshang: vier Stufen, jede mit dunkler Wand, heller Kante und glatter Fläche, dazwischen die Kristalle. */
function felshang(m: Maler, S: number): void {
  const c = m.c, ton = ["#CE6338", "#DC7242", "#E8834F", "#F0935E"];
  c.save(); c.lineJoin = "round";
  c.fillStyle = alpha("#6A2014", 0.05); for (let d = 40; d > 2; d -= 4) { rund(c, STUFEN[0].map(([x, y]) => [x - d, y - d * 0.3] as Pkt), 26); c.fill(); }
  STUFEN.forEach((p, i) => {
    const wand = 24 + i * 3;
    // Wand
    if (i) { rund(c, p.map(([x, y]) => [x - 13, y - 8] as Pkt), 24); c.fillStyle = alpha("#6E2412", 0.34); c.fill(); }
    rund(c, p, 22); c.fillStyle = "#A4472A"; c.fill(); c.strokeStyle = "#7A2E1A"; c.lineWidth = 2; c.stroke();
    rund(c, p.map(([x, y]) => [x + wand * 0.45, y + wand * 0.4] as Pkt), 22); c.fillStyle = "#B8542F"; c.fill(); c.strokeStyle = alpha("#E58250", 0.45); c.lineWidth = 1.6; c.stroke();
    // Fläche
    const q = p.map(([x, y]) => [x + wand, y + wand * 0.86] as Pkt); rund(c, q, 22); c.fillStyle = ton[i]; c.fill(); c.strokeStyle = alpha(FELSLICHT, 0.8); c.lineWidth = 3.4; c.stroke();
    c.save(); rund(c, q, 22); c.clip();
    for (const [d, a] of [[60, 0.1], [30, 0.14]] as const) { rund(c, q.map(([x, y]) => [x + d, y + d * 0.86] as Pkt), 30); c.fillStyle = alpha("#FFB27C", a); c.fill(); }
    if (m.fein) for (let k = 0; k < 26; k++) { const r = wuerfel(S + 7000 + i * 977 + k * 37), x = 1080 + r() * 1100, y = 480 + r() * 820, l = 50 + r() * 120, h = r() > 0.5; if (!sichtbar(m, x, y, 130)) continue; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + l * 0.3, y - l * 0.34, x + l * 0.6, y - l * 0.36, x + l, y - l * 0.72); c.strokeStyle = alpha(h ? "#FFC294" : "#A4431F", 0.13 + r() * 0.1); c.lineWidth = 2 + r() * 5; c.lineCap = "round"; c.stroke(); }
    c.restore();
    // senkrechte Risse in der Wand
    if (m.fein) for (let k = 0; k < p.length - 3; k++) for (let n = 0; n < 2; n++) { const r = wuerfel(i * 311 + k * 17 + n), t = r(); if (r() < 0.42) continue; const tief = 0.45 + r() * 0.5, bieg = (r() - 0.5) * 16, x = p[k][0] + (p[k + 1][0] - p[k][0]) * t, y = p[k][1] + (p[k + 1][1] - p[k][1]) * t; if (!sichtbar(m, x, y, 40)) continue; linie(c, [[x + 2, y + 3], [x + wand * 0.5 * tief + bieg * 0.5, y + wand * 0.4 * tief], [x + wand * tief, y + wand * 0.86 * tief + bieg * 0.3]], alpha("#6E2614", 0.5), 1.8); linie(c, [[x + 4.4, y + 2], [x + wand * 0.5 * tief + bieg * 0.5 + 2.4, y + wand * 0.4 * tief - 1]], alpha("#F59A66", 0.4), 1.2); }
  });
  // Dellen und Geröll
  if (m.fein) for (let i = 0; i < 46; i++) { const r = wuerfel(S + 8000 + i * 37), x = 1060 + r() * 980, y = 520 + r() * 660, q = 3 + r() * 6; if (!sichtbar(m, x, y, 14) || !imHang(x, y, -46)) continue; oval(c, x, y, q * 1.3, q); c.fillStyle = alpha("#8E3A1C", 0.42); c.fill(); oval(c, x + 1, y + q * 0.34, q * 1.05, q * 0.6); c.fillStyle = alpha("#FFB484", 0.5); c.fill(); }
  for (const [x, y, r] of [[1400, 1096, 13], [1452, 1066, 9], [1600, 1000, 11], [1642, 940, 8], [1700, 868, 12], [1776, 824, 7], [1862, 742, 10], [1380, 1150, 9], [2010, 612, 11], [2110, 596, 8]] as const) { const [X, Y] = G(x, y); if (sichtbar(m, X, Y, 24)) brocken(c, X, Y, r, r * 0.8, FELS, FELSLICHT, wuerfel(x), 7); }
  for (const [x, y, a, L, B] of HANGGOLD) { const [X, Y] = G(x, y); if (!sichtbar(m, X, Y, 130)) continue; schein(c, X, Y - L * 0.3, L * 0.95, "#FFB020", 0.26); oval(c, X + B * 0.34, Y + B * 0.16, B * 1.28, B * 0.46); c.fillStyle = alpha("#7A2A0E", 0.44); c.fill(); gold(c, X, Y, a, L * 0.8, B * 0.8); const r = wuerfel(x + y); for (let n = 1 + Math.floor(r() * 3); n > 0; n--) { const q = B * (0.14 + r() * 0.24); brocken(c, X + (r() - 0.5) * B * 2.3, Y + B * (0.16 + r() * 0.34), q, q * 0.8, ton[1], FELSLICHT, r, 6, 0.2); } }
  c.restore();
}

// ---------- Lager ----------

const PLANE = ["#F6EEDF", "#F0E4D0", "#E8D8BF", "#DCC6A6", "#CDB08B", "#BF9F79"];
/** Großes Leinenzelt, schräg von oben: zwölf Bahnen laufen zur Spitze, rechts unten steht der Eingang offen. */
function zelt(m: Maler, S: number): void {
  const c = m.c, ring = (q: number, dy = 0): Pkt[] => Array.from({ length: 24 }, (_, i) => { const [x, y] = saum(i * 15, q); return [x, y + dy] as Pkt; });
  c.save(); c.lineJoin = "round"; c.lineCap = "round";
  c.fillStyle = alpha("#4A160C", 0.055); for (let i = 0; i < 9; i++) { weich(c, ring(1.16 - i * 0.015, 9).map(([x, y]) => [x + 6, y] as Pkt)); c.fill(); }
  // Seile und Heringe
  for (const a of [102, 126, 150, 174, 198, 222, 246, 270, 294, 318]) { const [x, y] = saum(a, 0.98), [u, v] = saum(a, 1.2); linie(c, [[x + 2, y + 5], [u + 2, v + 5]], alpha("#4A160C", 0.34), 3); linie(c, [[x, y], [u, v]], "#6E4A2A", 3.4); linie(c, [[x, y], [u, v]], "#E3C994", 1.8); fuell(c, [[u - 4, v - 7], [u + 3, v - 8], [u + 4, v + 5], [u - 2, v + 8]], "#9C6A40", 1.8, "#3A1C10"); }
  // Boden des Zelts mit erhöhtem Rand
  const offen = [-14, 0, 14, 28, 42, 56, 72]; zug(c, [SPITZE, ...offen.map((a) => saum(a, 1.02))]); c.fillStyle = "#8C5638"; c.fill(); c.strokeStyle = "#4A2212"; c.lineWidth = 2.6; c.stroke();
  const fl = c.createLinearGradient(190, 40, 340, 240); fl.addColorStop(0, "#35160C"); fl.addColorStop(0.5, "#5E301C"); fl.addColorStop(1, "#7C4328"); zug(c, [SPITZE, ...offen.map((a) => saum(a, 0.95))]); c.fillStyle = fl; c.fill(); c.save(); c.clip();
  if (m.fein) for (let i = 0; i < 60; i++) { const r = wuerfel(S + 9000 + i * 37), x = 180 + r() * 200, y = 40 + r() * 220, l = 10 + r() * 26; linie(c, [[x, y], [x + l * 0.5, y + l]], alpha(r() > 0.5 ? "#9A5E3E" : "#2E120A", 0.2), 1.4); }
  // Bettrolle, Kiste, Laterne
  bodenSchatten(c, 306, 190, 44, 20, 0.5, "#1E0A04"); c.save(); c.translate(300, 180); c.rotate(-0.5); kasten(c, -34, -13, 62, 26, senk(c, -13, 13, "#3F7F8C", 0.3, 0.36), 2.2); for (const q of [-18, 12]) kasten(c, q - 3, -14, 6, 28, "#D9B46A", 1.4); kreis(c, 28, 0, 13, "#5FA4AE", 2.2); kreis(c, 28, 0, 8, "#3F7F8C", 1.4); kreis(c, 28, 0, 3.4, "#9CCDD2", 0); c.restore();
  holzkiste(c, 322, 112, 22, wuerfel(5), "#C9813F");
  schein(c, 262, 150, 84, "#FFB84A", 0.34); c.restore();
  laterne(c, 262, 166, 17);
  // Bahnen: vom Eingang im Uhrzeigersinn herum
  const bahnen = [72, 98, 124, 150, 176, 202, 228, 254, 280, 306, 328, 346];
  for (let i = 0; i < bahnen.length - 1; i++) {
    const a = bahnen[i], b = bahnen[i + 1], mi = (a + b) / 2, A = saum(a), B = saum(b), M = saum(mi, 0.95), licht = (Math.cos(((mi - 236) * Math.PI) / 180) + 1) / 2, f = PLANE[Math.min(5, Math.round((1 - licht) * 5))];
    c.beginPath(); c.moveTo(SPITZE[0], SPITZE[1]); c.lineTo(A[0], A[1]); c.quadraticCurveTo(M[0], M[1], B[0], B[1]); c.closePath(); const q = c.createLinearGradient(SPITZE[0], SPITZE[1], M[0], M[1]); q.addColorStop(0, shade(f, 0.2)); q.addColorStop(0.45, f); q.addColorStop(1, shade(f, -0.17)); c.fillStyle = q; c.fill(); c.strokeStyle = "#8A6242"; c.lineWidth = 1.6; c.stroke();
    // durchhängende Falte: heller Keil in der Bahn
    const t = (p: Pkt, z: number): Pkt => [SPITZE[0] + (p[0] - SPITZE[0]) * z, SPITZE[1] + (p[1] - SPITZE[1]) * z]; rund(c, [t(saum(a + 5), 0.2), t(saum(a + 4), 0.72), t(M, 0.8), t(saum(b - 5), 0.56), t(saum(b - 6), 0.24)], 12); c.fillStyle = alpha("#FFFCF2", 0.2 * (0.4 + licht)); c.fill();
    if (m.fein) for (let k = 0; k < 3; k++) { const r = wuerfel(i * 31 + k), w = a + 4 + r() * (b - a - 8), z = 0.45 + r() * 0.3; linie(c, [t(saum(w), z), t(saum(w + 2), z + 0.2)], alpha(k % 2 ? "#FFFFFF" : "#A27C56", 0.24), 1.6); }
    // Saum und Stiche
    c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0], M[1], B[0], B[1]); c.strokeStyle = shade(f, -0.28); c.lineWidth = 5; c.stroke(); c.setLineDash([4, 4]); c.strokeStyle = alpha("#FFF6E2", 0.6); c.lineWidth = 1.2; c.stroke(); c.setLineDash([]);
  }
  for (const a of bahnen) { const [x, y] = saum(a); linie(c, [SPITZE, [x, y]], "#B08C66", 4.6); linie(c, [[SPITZE[0] - 1, SPITZE[1] - 1], [x - 1, y - 1]], alpha("#FFF9EC", 0.5), 1.5); }
  // Flicken
  c.save(); c.translate(88, 118); c.rotate(0.35); kasten(c, -15, -12, 30, 24, "#CF9A62", 1.6, "#7A4E2A"); c.setLineDash([3, 3]); c.strokeStyle = "#FFF0D0"; c.lineWidth = 1.2; c.strokeRect(-12.5, -9.5, 25, 19); c.restore();
  // umgeschlagene Plane oben rechts am Eingang
  const E1 = saum(-14), T = SPITZE; fuell(c, [T, E1, [E1[0] - 26, E1[1] + 30], [284, 62], [226, 32]], senk(c, 20, 90, "#F4E8D4", 0.3, 0.2), 1.8, "#8A6242"); linie(c, [T, [284, 62], [E1[0] - 26, E1[1] + 30]], alpha("#A8845C", 0.8), 2);
  // Stangen schauen aus der Spitze und am Saum
  for (const [dx, dy] of [[-9, -22], [3, -27], [13, -20]] as const) { linie(c, [[T[0] - dx * 0.4, T[1] + 8], [T[0] + dx, T[1] + dy]], "#3A1C10", 7); linie(c, [[T[0] - dx * 0.4, T[1] + 8], [T[0] + dx, T[1] + dy]], "#A87044", 4); }
  kreis(c, T[0], T[1] + 1, 9, "#C9A674", 2, "#6A4426"); kreis(c, T[0], T[1] + 1, 5, "#8A6242", 0);
  for (const a of [-14, 72]) { const [x, y] = saum(a); bodenSchatten(c, x + 5, y + 9, 20, 9, 0.4, SCHATTEN); fuell(c, [[x - 9, y - 10], [x + 9, y - 10], [x + 8, y + 10], [x - 8, y + 10]], walze(c, x - 9, x + 9, "#8C5A3A"), 2, "#3A1C10"); kreis(c, x, y - 10, 9.4, "#C08A5E", 2, "#3A1C10", 6.4); kreis(c, x, y - 10, 4.6, "#A8724A", 0, K, 3); }
  c.restore();
}

/** Messinglaterne mit warmem Licht; (x, y) = Fuß. */
function laterne(c: Ctx, x: number, y: number, h: number): void {
  const w = h * 0.62; schein(c, x, y - h * 0.5, h * 2.1, "#FFC04A", 0.5);
  c.beginPath(); c.arc(x, y - h * 1.26, w * 0.62, Math.PI, 0); c.strokeStyle = "#3A2412"; c.lineWidth = h * 0.13; c.stroke(); c.strokeStyle = "#B98A3A"; c.lineWidth = h * 0.06; c.stroke();
  kasten(c, x - w * 0.78, y - h * 0.16, w * 1.56, h * 0.18, walze(c, x - w, x + w, "#C08A34"), h * 0.07, "#3A2412");
  const q = c.createRadialGradient(x, y - h * 0.5, 1, x, y - h * 0.5, h * 0.62); q.addColorStop(0, "#FFFFF0"); q.addColorStop(0.4, "#FFE97A"); q.addColorStop(1, "#FF9E1E"); fuell(c, [[x - w * 0.6, y - h * 0.16], [x - w * 0.72, y - h * 0.5], [x - w * 0.5, y - h * 0.88], [x + w * 0.5, y - h * 0.88], [x + w * 0.72, y - h * 0.5], [x + w * 0.6, y - h * 0.16]], q, h * 0.07, "#3A2412");
  for (const s of [-0.34, 0.34]) linie(c, [[x + s * w, y - h * 0.16], [x + s * w * 1.24, y - h * 0.5], [x + s * w * 0.9, y - h * 0.88]], "#7A4E1E", h * 0.06);
  fuell(c, [[x - w * 0.7, y - h * 0.86], [x - w * 0.34, y - h * 1.18], [x + w * 0.34, y - h * 1.18], [x + w * 0.7, y - h * 0.86]], walze(c, x - w, x + w, "#D29A3C"), h * 0.07, "#3A2412"); kasten(c, x - w * 0.2, y - h * 1.3, w * 0.4, h * 0.14, "#A8782A", h * 0.06, "#3A2412");
}

function feuerstelle(m: Maler): void {
  const c = m.c, [x, y] = FEUER; if (!sichtbar(m, x, y, 120)) return; const r = wuerfel(77);
  for (const [q, a] of [[74, 0.24], [58, 0.3]] as const) bodenSchatten(c, x, y + 4, q, q * 0.8, a, "#3A0E08");
  rund(c, klecks(x, y + 2, 38, 30, r, 11, 0.16), 6); c.fillStyle = "#4A2118"; c.fill(); rund(c, klecks(x, y + 2, 27, 20, r, 10, 0.24), 5); c.fillStyle = "#2A100C"; c.fill(); schein(c, x, y, 40, "#FF7A1E", 0.5);
  // hintere Steine, Scheite, vordere Steine
  const stein = (i: number): void => { const a = (i / 9) * 6.2832 + 0.2, q = wuerfel(i * 19 + 3); brocken(c, x + Math.cos(a) * 42, y + 2 + Math.sin(a) * 33, 14 + q() * 4, 12 + q() * 3, mix(FELS, "#C25C3C", q()), FELSLICHT, q, 7, 0.34); };
  for (const i of [5, 6, 7, 8]) stein(i);
  for (const [a, l] of [[0.35, 27], [-0.5, 26], [1.3, 20], [2.5, 22]] as const) { c.save(); c.translate(x, y + 3); c.rotate(a); kasten(c, -l, -4.6, l * 2, 9.2, senk(c, -5, 5, "#6A3A22", 0.24, 0.4), 1.8); kreis(c, l, 0, 4.6, "#C98A54", 1.6, K, 4.6); kreis(c, l, 0, 2, "#8A5430", 0); kasten(c, -9, -4.6, 18, 9.2, "#2A1410", 0); c.restore(); }
  for (const i of [0, 4, 1, 3, 2]) stein(i);
  for (const [dx, dy, q] of [[64, 6, 6], [70, -6, 4], [-58, 34, 5]] as const) brocken(c, x + dx, y + dy, q, q * 0.8, FELS, FELSLICHT, wuerfel(dx + 90), 6);
  // Sitzbalken, Kessel
  c.save(); c.translate(x - 66, y + 78); c.rotate(-0.08); bodenSchatten(c, 4, 10, 62, 15, 0.42, SCHATTEN); kasten(c, -46, -10, 92, 20, senk(c, -10, 10, "#9A6440", 0.3, 0.42), 2.2); kreis(c, 46, 0, 10, "#D9A26C", 2.2, K, 10); for (const q of [6.4, 3]) { oval(c, 46, 0, q, q); c.strokeStyle = "#9A6236"; c.lineWidth = 1.2; c.stroke(); } for (const q of [-4, 3]) linie(c, [[-42, q], [36, q + 1]], alpha("#4A2412", 0.4), 1.2); c.restore();
}

/** Spitzhacke, flach am Boden; (x, y) = Mitte des Stiels. */
function spitzhacke(c: Ctx, x: number, y: number, a: number, l: number): void {
  for (const sch of [1, 0]) {
    c.save(); c.translate(x + sch * 5, y + sch * 6); c.rotate(a); if (sch) c.globalAlpha = 0.3; const s = sch ? "#3A0E08" : "";
    fuell(c, [[-l * 0.44, -4.2], [l * 0.56, -5], [l * 0.6, 0], [l * 0.56, 5], [-l * 0.44, 4.2]], s || senk(c, -5, 5, "#7A4A2C", 0.28, 0.36), sch ? 0 : 2); if (!sch) { linie(c, [[-l * 0.2, -1], [l * 0.5, -1.4]], alpha("#D9A26C", 0.6), 1.4); for (let i = 0; i < 4; i++) kasten(c, -l * 0.3 + i * 4.6, -5.6, 4, 11.2, i % 2 ? "#E8CFA4" : "#D2B080", 1.1, "#6A4A2A"); }
    c.beginPath(); c.moveTo(-l * 0.5, -6); c.quadraticCurveTo(-l * 0.56, -l * 0.3, -l * 0.26, -l * 0.5); c.quadraticCurveTo(-l * 0.44, -l * 0.26, -l * 0.35, -6); c.lineTo(-l * 0.35, 6); c.quadraticCurveTo(-l * 0.44, l * 0.26, -l * 0.22, l * 0.47); c.quadraticCurveTo(-l * 0.56, l * 0.3, -l * 0.5, 6); c.closePath(); c.fillStyle = s || walze(c, -l * 0.54, -l * 0.26, "#8E99A4", 0.45, 0.35); c.fill(); if (!sch) { c.strokeStyle = "#2A2226"; c.lineWidth = 2; c.stroke(); linie(c, [[-l * 0.48, -l * 0.1], [-l * 0.45, -l * 0.26], [-l * 0.34, -l * 0.42]], alpha("#FFFFFF", 0.75), 1.8); } c.restore();
  }
}
function schaufel(c: Ctx, x: number, y: number, a: number, l: number): void {
  for (const sch of [1, 0]) {
    c.save(); c.translate(x + sch * 4, y + sch * 6); c.rotate(a); if (sch) c.globalAlpha = 0.3; const s = sch ? "#3A0E08" : "";
    fuell(c, [[-l * 0.2, -3.4], [l * 0.5, -3.4], [l * 0.5, 3.4], [-l * 0.2, 3.4]], s || senk(c, -4, 4, "#7A4A2C", 0.28, 0.36), sch ? 0 : 1.8); fuell(c, [[l * 0.48, -12], [l * 0.56, -12], [l * 0.56, 12], [l * 0.48, 12]], s || "#8C5A36", sch ? 0 : 1.8);
    if (!sch) for (let i = 0; i < 3; i++) kasten(c, -l * 0.18 + i * 4.4, -4.6, 3.8, 9.2, i % 2 ? "#E8CFA4" : "#D2B080", 1, "#6A4A2A");
    c.beginPath(); c.moveTo(-l * 0.18, -l * 0.15); c.quadraticCurveTo(-l * 0.44, -l * 0.19, -l * 0.6, 0); c.quadraticCurveTo(-l * 0.44, l * 0.19, -l * 0.18, l * 0.15); c.closePath(); c.fillStyle = s || senk(c, -l * 0.16, l * 0.16, "#AEB8BE", 0.5, 0.3); c.fill(); if (!sch) { c.strokeStyle = "#2A2226"; c.lineWidth = 2; c.stroke(); linie(c, [[-l * 0.22, 0], [-l * 0.44, 0]], alpha("#5A646C", 0.7), 1.8); linie(c, [[-l * 0.24, -l * 0.1], [-l * 0.42, -l * 0.1]], "rgba(255,255,255,0.8)", 1.8); } c.restore();
  }
}
/** Flache Waschpfanne mit Kies und ein paar Goldkörnern. */
function pfanne(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + 4, y + 7, r * 1.3, r * 0.9, 0.44, SCHATTEN); kreis(c, x, y, r, senk(c, y - r, y + r, "#8C97A0", 0.5, 0.35), 2, "#2A2226", r * 0.84); kreis(c, x, y + 1.5, r * 0.8, senk(c, y - r, y + r, "#5E6870", -0.1, -0.2), 1.3, "#2A2226", r * 0.64); rund(c, klecks(x - 1, y + 3, r * 0.56, r * 0.34, wuerfel(9), 9, 0.3), 3); c.fillStyle = "#7C4E34"; c.fill();
  const z = wuerfel(31); for (let i = 0; i < 9; i++) { const a = z() * 6.28, d = z() * r * 0.44, q = 1.2 + z() * 1.7; kreis(c, x + Math.cos(a) * d, y + 3 + Math.sin(a) * d * 0.5, q, i % 3 ? "#FFD23A" : "#C79A78", 0.8, "#8A5200"); } c.beginPath(); c.ellipse(x, y, r * 0.9, r * 0.74, 0, 3.6, 5); c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.8; c.stroke();
}
function eimer(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + 5, y + 2, r * 1.7, r * 0.7, 0.45, SCHATTEN); fuell(c, [[x - r, y - r * 1.5], [x + r, y - r * 1.5], [x + r * 0.76, y], [x, y + r * 0.26], [x - r * 0.76, y]], walze(c, x - r, x + r, "#A9744A"), 2); for (const q of [0.3, 1.1]) { c.beginPath(); c.moveTo(x - r * (0.78 + q * 0.14), y - q * r); c.quadraticCurveTo(x, y - q * r + r * 0.34, x + r * (0.78 + q * 0.14), y - q * r); c.strokeStyle = "#3A2A22"; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = "#8E99A4"; c.lineWidth = 2; c.stroke(); } kreis(c, x, y - r * 1.5, r, "#5E3A22", 2, K, r * 0.38); kreis(c, x, y - r * 1.44, r * 0.8, "#7FB0A0", 0, K, r * 0.28); c.beginPath(); c.ellipse(x, y - r * 1.5, r * 1.02, r * 0.9, 0, 3.3, 6.1); c.strokeStyle = "#3A2A22"; c.lineWidth = 2; c.stroke();
}
function seilrolle(c: Ctx, x: number, y: number, r: number): void { bodenSchatten(c, x + 4, y + 5, r * 1.5, r, 0.4, SCHATTEN); for (let i = 0; i < 4; i++) { const q = r * (1 - i * 0.2); oval(c, x + (i % 2), y - i, q, q * 0.72); c.strokeStyle = "#5E3E20"; c.lineWidth = r * 0.24; c.stroke(); c.strokeStyle = i % 2 ? "#DDBB82" : "#C9A262"; c.lineWidth = r * 0.15; c.stroke(); } c.beginPath(); c.moveTo(x + r * 0.9, y + r * 0.3); c.bezierCurveTo(x + r * 1.5, y + r * 0.7, x + r * 1.7, y - r * 0.1, x + r * 2.2, y + r * 0.4); c.strokeStyle = "#5E3E20"; c.lineWidth = r * 0.24; c.stroke(); c.strokeStyle = "#D2AC6C"; c.lineWidth = r * 0.15; c.stroke(); }

/** Gleisstück auf Schwellen, an den Enden abgebrochen und halb verweht. */
function gleis(c: Ctx, x: number, y: number, l: number, seed: number, schief = 0): void {
  const r = wuerfel(seed); c.save(); c.translate(x, y); c.rotate(schief);
  for (let i = -l; i <= l; i += 19) { const w = (r() - 0.5) * 0.16, h = 15 + r() * 2; c.save(); c.translate(i + (r() - 0.5) * 4, (r() - 0.5) * 3); c.rotate(w); c.fillStyle = alpha("#4A160C", 0.26); c.fillRect(-4, -h + 4, 11, h * 2); kasten(c, -5, -h, 10, h * 2, walze(c, -5, 5, mix("#8A5A3E", "#6E4530", r()), 0.2, 0.3), 1.6, "#3A1C10"); c.restore(); }
  for (const o of [-8, 8]) { const a = -l - 4 - r() * 14, b = l + 2 + r() * 16; linie(c, [[a, o + 3], [b, o + 3]], alpha("#3A0E08", 0.4), 4.6); linie(c, [[a, o], [b, o]], "#3E2A26", 5); linie(c, [[a, o - 0.6], [b, o - 0.6]], "#9A8078", 2.8); linie(c, [[a, o - 1.4], [b, o - 1.4]], alpha("#F0DCD0", 0.75), 1); }
  c.restore();
}

function werkzeug(m: Maler): void {
  const c = m.c, da = (x: number, y: number, r = 90): boolean => sichtbar(m, x, y, r);
  // Stiefelspuren: vom Feuer zur Brücke und vom Goldfeld zur Kiste
  if (m.fein) for (const [A, B, n] of [[G(390, 400), G(552, 330), 9], [G(430, 760), G(300, 560), 8], [G(1560, 420), G(1700, 300), 8], [G(850, 340), G(880, 200), 0]] as const) for (let i = 0; i < n; i++) { const t = i / (n - 1), a = Math.atan2(B[1] - A[1], B[0] - A[0]), s = i % 2 ? 5 : -5, x = A[0] + (B[0] - A[0]) * t - Math.sin(a) * s, y = A[1] + (B[1] - A[1]) * t + Math.cos(a) * s; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = alpha("#702E1C", 0.3); oval(c, 2.4, 0, 5.6, 3.2); c.fill(); oval(c, -6, 0, 2.9, 2.6); c.fill(); c.strokeStyle = alpha("#FFD2B8", 0.34); c.lineWidth = 1; c.beginPath(); c.ellipse(2.4, 0.8, 5.6, 3.2, 0, 0.4, 2.7); c.stroke(); c.restore(); }
  for (const [x, y, a, l] of [[1632, 274, 0.26, 78], [344, 556, -0.22, 74], [1626, 520, 2.3, 64]] as const) { const [X, Y] = G(x, y); if (da(X, Y)) spitzhacke(c, X, Y, a, l); }
  for (const [x, y, a, l] of [[1812, 396, -0.62, 92], [466, 500, 2.3, 70]] as const) { const [X, Y] = G(x, y); if (da(X, Y)) schaufel(c, X, Y, a, l); }
  for (const [x, y, r] of [[482, 800, 18], [1180, 980, 16]] as const) { const [X, Y] = G(x, y); if (da(X, Y)) pfanne(c, X, Y, r); }
  for (const [x, y, r] of [[420, 452, 13], [1660, 210, 12]] as const) { const [X, Y] = G(x, y); if (da(X, Y)) eimer(c, X, Y, r); }
  for (const [x, y, r] of [[1822, 300, 14], [482, 412, 12]] as const) { const [X, Y] = G(x, y); if (da(X, Y)) seilrolle(c, X, Y, r); }
}

/** Trockene Halme, einzeln nebeneinander, in alle Richtungen gebogen. */
function stoppeln(c: Ctx, x: number, y: number, q: number, r: () => number): void {
  const n = 6 + Math.floor(r() * 3); c.fillStyle = alpha("#5A2A12", 0.26); oval(c, x + 2, y + 1, q * 0.95, q * 0.2); c.fill();
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, l = q * (0.95 - Math.abs(u) * 0.34) * (0.72 + r() * 0.5), X = x + u * q * 0.72 + (r() - 0.5) * 4, Y = y + (r() - 0.5) * 5; halm(c, X, Y, X + u * l * 0.16, Y - l * 0.55, X + u * l * 0.66 + (r() - 0.5) * 6, Y - l, Math.max(2.4, q * 0.16)); const g = c.createLinearGradient(0, Y, 0, Y - l); g.addColorStop(0, GRAS[0]); g.addColorStop(0.45, GRAS[1]); g.addColorStop(1, GRAS[1 + (i % 2)]); c.fillStyle = g; c.fill(); }
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, frei = (x: number, y: number): boolean => imBett(x, y) > 1.9 && !imHang(x, y, 40) && !imZelt(x, y);
  if (m.fein) for (let i = 0; i < 420; i++) { const r = wuerfel(S + 12000 + i * 37), x = -560 + r() * 2720, y = -360 + r() * 1620, q = 0.9 + r() * 1.9, h = r(); if (!sichtbar(m, x, y, 6) || wegAbstand(rt, x, y) < 26 || imBett(x, y) < 1.5 || imHang(x, y) || imZelt(x, y)) continue; c.fillStyle = alpha("#7A2E1E", 0.4); oval(c, x + 0.7, y + 1, q * 1.2, q); c.fill(); c.fillStyle = mix("#C8765A", "#F6BE9E", h); oval(c, x, y, q * 1.1, q * 0.8); c.fill(); }
  // Büschel an denselben Stellen wie in der Vorlage
  for (const [x, y, q] of [[1160, 50, 26], [1226, 72, 22], [1198, 680, 26], [1160, 756, 24], [1222, 778, 26], [1528, 836, 24], [1690, 764, 28], [1856, 146, 26], [1894, 196, 27], [1860, 244, 30], [1928, 292, 24], [1908, 402, 26], [1600, 46, 26], [1548, 66, 20], [252, 936, 28], [318, 980, 26], [350, 1010, 28], [262, 1096, 26], [1312, 1066, 26], [1180, 1110, 24], [420, 1100, 24], [140, 800, 28], [2010, 480, 28], [1716, 560, 22], [1420, 120, 20]] as const) { const [X, Y] = G(x, y); if (sichtbar(m, X, Y, 40)) stoppeln(c, X, Y, q * 0.86, wuerfel(x * 3 + y)); }
  for (const p of freieStellen(def, rt, S + 1, 90, 80, 60)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 50) || !frei(p[0], p[1])) continue;
    if (w < 0.34) { brocken(c, p[0], p[1], 5 + r() * 6, 4 + r() * 4, mix(FELS, LEHM, r() * 0.6), FELSLICHT, r, 6, 0.34); if (r() > 0.45) brocken(c, p[0] + 15, p[1] + 7, 3 + r() * 2.6, 2.6 + r() * 2, LEHM, FELSLICHT, r, 6, 0.3); }
    else if (w < 0.62) stoppeln(c, p[0], p[1], 15 + r() * 9, r);
    else if (w < 0.8) { if (WIESEN.some((q) => pointInPoly(p[0], p[1], q))) continue; c.beginPath(); let a = r() * 6.28, X = p[0], Y = p[1]; c.moveTo(X, Y); for (let i = 0; i < 6; i++) { X += Math.cos(a) * 8; Y += Math.sin(a) * 6; a += (r() - 0.5) * 1.5; c.lineTo(X, Y); } c.strokeStyle = alpha("#9A4630", 0.45); c.lineWidth = 1.5; c.stroke(); }
    else if (r() > 0.5) { brocken(c, p[0], p[1], 7 + r() * 3, 6 + r() * 2, FELS, FELSLICHT, r, 7, 0.34); for (const [d, w, l] of [[-4, -0.35, 15], [5, 0.34, 17], [0, 0.02, 22]] as const) gold(c, p[0] + d, p[1] + (l === 22 ? 1 : -1), w, l * (0.85 + r() * 0.3), l * 0.27); }
  }
  for (const [x, y, q] of [[1552, 92, 25], [44, 838, 27], [1494, 372, 19], [1010, 872, 22], [-150, 640, 30], [1720, 330, 30]] as const) if (sichtbar(m, x, y, 60)) dornbusch(c, x, y, q, wuerfel(x + 3000));
  // die losen Steine neben den Goldadern
  for (const [x, y, q] of [[1340, 262, 15], [1050, 556, 17], [506, 700, 15], [1298, 784, 14], [1008, 888, 13], [392, 700, 12]] as const) { const [X, Y] = G(x, y); if (sichtbar(m, X, Y, 24)) brocken(c, X, Y, q, q * 0.84, FELS, FELSLICHT, wuerfel(x), 7); }
}

/** Felsgruppen mit etwas Gold für Rand und Tore. */
const felsBild = (m: Maler, v: number): Bild => baustein(m, `goldfels-${v}`, 200, 190, 96, 120, (c) => {
  const r = wuerfel(v * 17 + 5); brocken(c, 30, -20, 42, 32, mix(FELS, "#C9633C", r()), FELSLICHT, r, 8); if (v % 2 === 0) { gold(c, 40, -24, 0.16, 56, 15); gold(c, 16, -18, -0.24, 38, 11); } brocken(c, -24, 4, 52, 38, FELS, FELSLICHT, r, 9); if (v === 1) { gold(c, -34, 2, -0.16, 52, 15); gold(c, -8, 4, 0.22, 36, 11); } brocken(c, 42, 30, 26, 19, "#CF6A40", FELSLICHT, r, 7); brocken(c, -62, 34, 16, 12, "#E58A58", FELSLICHT, r, 6); stoppeln(c, 0, 50, 26, r);
}, 1.2);
export const GOLDTOR = (m: Maler, x: number, y: number, z: number, i: number): void => { if (imBett(x, y) < 2.05) return; setzePflanze(m, felsBild(m, i % 4), 62, x, y + 10, 0.74 + z * 0.26, z > 0.5, SCHATTEN, 0.5); };

/** Nichts ragt hier über den Weg. */
export const goldFiguren = (_def: MapDef): Figur[] => [];

// ---------- Hindernisse ----------

/** Großer Felsbrocken, in dem drei bis vier Goldkristalle stecken. */
export function goldader(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  for (let i = 0; i < 4; i++) rnd(); const v = Math.floor(rnd() * 3), s = rnd() > 0.5 ? 1 : -1; bodenSchatten(c, x + r * 0.16, y + r * 0.5, r * 1.6, r * 0.84, 0.44, SCHATTEN);
  if (v === 1) brocken(c, x - s * r * 0.5, y + r * 0.34, r * 0.62, r * 0.48, FELS, FELSLICHT, rnd, 8, 0); brocken(c, x + (v === 1 ? s * r * 0.16 : 0), y + r * 0.16, r * 1.02, r * 0.72, FELS, FELSLICHT, rnd, 9, 0);
  schein(c, x, y - r * 0.3, r * 1.5, "#FFB020", 0.34);
  const X = x + (v === 1 ? s * r * 0.16 : 0), liste: [number, number, number, number, number][] = [[s * 0.2, -0.16, s * 0.13, 1.42, 0.3], [-s * 0.34, -0.06, -s * 0.16, 1.02, 0.25], [s * 0.54, 0.02, s * 0.34, 0.92, 0.23], [s * 0.04, 0.14, -s * 0.06, 0.62, 0.2], [-s * 0.56, 0.16, -s * 0.42, 0.52, 0.16]];
  const spitzen: Pkt[] = [];
  for (const [a, b, w0, L0, B] of liste.slice(0, v === 2 ? 5 : 4)) { const L = L0 * (0.76 + rnd() * 0.4), w = w0 + (rnd() - 0.5) * 0.2; spitzen.push([X + a * r + Math.sin(w) * r * L * 0.9, y + b * r - Math.cos(w) * r * L * 0.94]); oval(c, X + a * r, y + b * r + r * 0.03, r * B * 1.25, r * B * 0.5); c.fillStyle = alpha("#7A2A0E", 0.5); c.fill(); gold(c, X + a * r, y + b * r, w, r * L, r * B); }
  brocken(c, x + s * r * 0.84, y + r * 0.7, r * 0.26, r * 0.2, FELS, FELSLICHT, rnd, 7); brocken(c, x - s * r * 0.72, y + r * 0.84, r * 0.16, r * 0.13, LEHM, FELSLICHT, rnd, 6);
  for (const [a, b] of spitzen.slice(0, 3)) stern(c, a, b, r * 0.13, 0.9);
}

/** Holzlore auf Eisenrädern, randvoll mit Gold. */
export function goldlore(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.14, y + r * 0.84, r * 1.5, r * 0.5, 0.5, SCHATTEN); gleis(c, x, y + r * 0.78, r * 1.36, Math.round(x));
  const o = y - r * 0.34, u = y + r * 0.44, kx = r * 0.92, kb = r * 0.72;
  // Goldhaufen
  schein(c, x, o - r * 0.1, r * 1.4, "#FFB82A", 0.4); rund(c, [[x - kx, o + 4], [x - kx * 0.72, o - r * 0.3], [x - r * 0.1, o - r * 0.52], [x + kx * 0.66, o - r * 0.32], [x + kx, o + 4]], r * 0.2); c.fillStyle = senk(c, o - r * 0.5, o + 6, "#F2A818", 0.3, 0.3); c.fill(); c.strokeStyle = "#8A4A00"; c.lineWidth = 2; c.stroke();
  gold(c, x + r * 0.3, o - r * 0.16, 0.2, r * 0.66, r * 0.17); gold(c, x - r * 0.34, o - r * 0.12, -0.28, r * 0.54, r * 0.15);
  for (let i = 0; i < 17; i++) { const t = (i % 9) / 8, reihe = i > 8 ? 1 : 0, X = x - kx * 0.84 + t * kx * 1.68 + (rnd() - 0.5) * 5, Y = o - (reihe ? 0 : r * 0.3 * Math.sin(t * 3.1)) - 1, q = r * (0.1 + rnd() * 0.06); rund(c, klecks(X, Y, q * 1.2, q, rnd, 6, 0.3), 2); c.fillStyle = ["#FFD84A", "#FFC21E", "#FFE98A"][i % 3]; c.fill(); c.strokeStyle = "#9A5600"; c.lineWidth = 1.3; c.stroke(); oval(c, X - q * 0.3, Y - q * 0.34, q * 0.34, q * 0.2); c.fillStyle = "rgba(255,255,255,0.85)"; c.fill(); }
  // Kasten aus Brettern mit Eisenbändern
  const F: Pkt[] = [[x - kx, o], [x + kx, o], [x + kb, u], [x - kb, u]]; fuell(c, F, senk(c, o, u, "#A8693C", 0.2, 0.34), 2.6); c.save(); zug(c, F); c.clip(); for (let i = 1; i < 3; i++) { const Y = o + ((u - o) * i) / 3; linie(c, [[x - kx, Y], [x + kx, Y]], "#4A2412", 2.2); linie(c, [[x - kx, Y + 1.8], [x + kx, Y + 1.8]], alpha("#E8B27C", 0.4), 1.2); } for (let i = 0; i < 9; i++) { const X = x - kx + rnd() * kx * 1.7, Y = o + 3 + rnd() * (u - o - 6); linie(c, [[X, Y], [X + r * 0.3, Y + (rnd() - 0.5) * 2]], alpha("#4A2412", 0.4), 1.1); } c.restore();
  for (const s of [-1, 1]) { const a = x + s * kx * 0.6, b = x + s * kb * 0.62; fuell(c, [[a - 5, o], [a + 5, o], [b + 5, u], [b - 5, u]], "#5E6A74", 1.8); for (const t of [0.16, 0.5, 0.84]) niete(c, a + (b - a) * t, o + (u - o) * t, 1.7, "#B4C0C8"); }
  kasten(c, x - kx - 3, o - 4, kx * 2 + 6, 8, senk(c, o - 4, o + 4, "#6E7A84", 0.3, 0.3), 2); kasten(c, x - kb - 2, u - 2, kb * 2 + 4, 7, "#4E5860", 2);
  for (const s of [-1, 1]) { const X = x + s * r * 0.46, Y = y + r * 0.62; kreis(c, X, Y, r * 0.24, "#3E474E", 2.4); kreis(c, X, Y, r * 0.16, "#8E99A2", 1.4); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; linie(c, [[X, Y], [X + Math.cos(a) * r * 0.16, Y + Math.sin(a) * r * 0.16]], "#3E474E", 2); } kreis(c, X, Y, r * 0.06, "#D2DAE0", 1.2); }
  stern(c, x + r * 0.4, o - r * 0.74, r * 0.14, 0.95); stern(c, x - r * 0.5, o - r * 0.5, r * 0.1, 0.8);
}

/** Holzkiste, darauf brennt eine Laterne. */
export function laternenkiste(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  holzkiste(c, x, y + r * 0.18, r * 0.94, rnd, "#CC8444"); bodenSchatten(c, x + r * 0.1, y - r * 0.3, r * 0.6, r * 0.2, 0.44, "#4A1E08"); laterne(c, x, y - r * 0.3, r * 0.96); stoppeln(c, x - r * 0.9, y + r * 1.04, r * 0.5, rnd);
}

/** Vierstrahliger Lichtblitz. */
function stern(c: Ctx, x: number, y: number, r: number, a: number): void {
  if (a < 0.03) return; const alt = c.globalAlpha; c.globalAlpha = alt * a; c.beginPath(); for (let i = 0; i < 8; i++) { const w = i * 0.7854, q = i % 2 ? r * 0.2 : i % 4 ? r * 0.8 : r * 1.3; const X = x + Math.sin(w) * q, Y = y - Math.cos(w) * q; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.closePath(); c.fillStyle = "#FFFFF2"; c.fill(); c.globalAlpha = alt;
}

// ---------- Bewegung ----------

/** Spitzen der Kristalle im Hang, an denen es blitzt. */
const SPITZEN: Pkt[] = HANGGOLD.map(([x, y, a, L]) => { const [X, Y] = G(x, y); return [X + Math.sin(a) * L * 0.78, Y - Math.cos(a) * L * 0.76]; });

/** Bewegung am Boden, unter den Figuren. */
export function goldBoden(L: LebenBild): void {
  const c = L.c, t = L.t, [fx, fy] = FEUER;
  // Becken
  wasserringe(L, 474, 84, 52, 90, "#E6F6E4", 1); wasserringe(L, 458, 506, 56, 90, "#E6F6E4", 1); wasserringe(L, 476, 812, 54, 70, "#E6F6E4", 1);
  glitzer(L, [[462, 60], [492, 130], [440, 460], [474, 540], [452, 580], [470, 790], [490, 850]], "#F4FFF0");
  wolkenschatten(L, "#5A1E10", 0.11);
  // Lagerfeuer: Lichtschein, drei Flammenlagen, Glut
  const puls = 0.8 + 0.12 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 12.7 + 1);
  c.save(); c.globalCompositeOperation = "lighter"; fleck(c, "#FF8A2A", fx, fy, 128, 100, 0.34 * puls); c.restore();
  for (const [f, q, ph] of [["#FF5A14", 1, 0], ["#FF9A1E", 0.74, 1.7], ["#FFE25A", 0.48, 3.1]] as const) {
    c.beginPath(); c.moveTo(fx - 21 * q, fy + 4);
    for (let i = 0; i < 3; i++) { const u = (i - 1) * 14 * q, h = (i === 1 ? 46 : 31) * q * (0.84 + 0.2 * Math.sin(t * 8.4 + i * 2.1 + ph)), n = Math.sin(t * 5.2 + i * 1.6 + ph) * 5 * q; c.quadraticCurveTo(fx + u - 10 * q + n * 0.3, fy - h * 0.5, fx + u + n, fy - h); c.quadraticCurveTo(fx + u + 9 * q + n * 0.3, fy - h * 0.4, fx + u + (i < 2 ? 7 : 7.4) * q, fy - (i < 2 ? 12 : -4) * q); }
    c.quadraticCurveTo(fx, fy + 14 * q, fx - 21 * q, fy + 4); c.closePath(); c.fillStyle = f; c.fill();
  }
  fleck(c, "#FFFFE0", fx, fy - 4, 13, 12, 0.8 * puls);
  for (let i = 0; i < 6; i++) { const q = mod(t / 1.9 + i / 6, 1), r = wuerfel(i * 13 + Math.floor(t / 1.9 + i / 6) * 7); fleck(c, "#FFC24A", fx + (r() - 0.5) * 30 + Math.sin(q * 6 + i) * 7, fy - 16 - q * 62, 2.8 - q * 1.4, 2.8 - q * 1.4, huegel(q, 0.2)); }
  rauch(L, fx + 2, fy - 40, "#E6D6CC");
  // Zelt: der Zipfel am Eingang bläht sich, oben weht der Wimpel
  const [bx, by] = saum(72), w = Math.sin(t * 1.5) * 5 + Math.sin(t * 3.3) * 2, v = Math.sin(t * 1.5 + 1) * 4;
  c.beginPath(); c.moveTo(SPITZE[0] + 4, SPITZE[1] + 6); c.quadraticCurveTo(232 + w * 0.6, 120, 268 + w, 196 + v); c.quadraticCurveTo(258 + w * 0.7, 244, bx, by - 6); c.quadraticCurveTo(206, 150, SPITZE[0] + 4, SPITZE[1] + 6); c.closePath(); const pl = c.createLinearGradient(200, 120, 272, 150); pl.addColorStop(0, "#D8BF9C"); pl.addColorStop(0.45, "#F7EEDD"); pl.addColorStop(1, "#E6D3B6"); c.fillStyle = pl; c.fill(); c.strokeStyle = "#8A6242"; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.moveTo(SPITZE[0] + 10, SPITZE[1] + 30); c.quadraticCurveTo(222 + w * 0.5, 140, 246 + w * 0.7, 214 + v * 0.6); c.strokeStyle = alpha("#B08C66", 0.6); c.lineWidth = 2; c.stroke();
  wimpel(c, SPITZE[0] + 3, SPITZE[1] - 26, t);
  // Es funkelt im Hang
  SPITZEN.forEach(([x, y], i) => { const q = mod(t + i * 1.37, 5.3) / 0.9; if (q < 1) { const a = Math.sin(q * 3.14); fleck(c, "#FFF2A0", x, y, 26 * a, 26 * a, 0.5 * a); stern(c, x, y, 15 * a, a); } });
  for (let i = 0; i < 9; i++) { const z = t / 3.4 + i / 9, k = Math.floor(z), q = z - k, r = wuerfel(k * 17 + i * 131), [x, y] = SPITZEN[Math.floor(r() * SPITZEN.length)]; stern(c, x + (r() - 0.5) * 60, y + 10 - r() * 34 - q * 12, 4.5, huegel(q, 0.4) * 0.8); }
  staub(L); eidechse(L); steppenlaeufer(L, 374);
}
function wimpel(c: Ctx, x: number, y: number, t: number): void {
  linie(c, [[x, y + 8], [x, y - 34]], "#3A1C10", 5); linie(c, [[x, y + 8], [x, y - 34]], "#B97B4C", 2.6); kreis(c, x, y - 35, 3.4, "#FFD23A", 1.4);
  const P = (q: number, h: number): Pkt => [x + q * 46, y - 32 + h + Math.sin(t * 4.6 - q * 4.4) * 5 * q + q * 9]; c.beginPath(); for (let i = 0; i <= 8; i++) { const [a, b] = P(i / 8, 0); if (i) c.lineTo(a, b); else c.moveTo(a, b); } for (let i = 8; i >= 0; i--) { const [a, b] = P(i / 8 - (i === 8 ? 0.16 : 0), 20 - i * (i === 8 ? 1 : 0.6)); c.lineTo(a, b); } c.closePath(); c.fillStyle = "#D8432E"; c.fill(); c.strokeStyle = "#5A1410"; c.lineWidth = 1.8; c.stroke(); const [a, b] = P(0.36, 9); kreis(c, a, b, 4, "#FFD23A", 0);
}
/** Staub zieht flach über den Lehm. */
function staub(L: LebenBild): void { for (let i = 0; i < 6; i++) { const r = wuerfel(i * 19 + 7), q = mod(L.t * (0.03 + r() * 0.02) + r(), 1), x = 560 + q * 1160, y = 120 + r() * 560 + Math.sin(q * 8 + i) * 22, a = huegel(q, 0.22) * 0.2, s = 38 + r() * 44; fleck(L.c, "#FFDCC4", x, y, s * 1.9, s * 0.6, a); fleck(L.c, "#FFEEDF", x + s * 0.5, y - 7, s, s * 0.36, a * 0.8); } }
/** Alle 21 Sekunden huscht eine Eidechse durch das Goldfeld, hält kurz inne und verschwindet. */
function eidechse(L: LebenBild): void {
  const c = L.c, z = mod(L.t + 9, 21); if (z > 6.2) return; const A: Pkt = [1006, 292], B: Pkt = [902, 590], halt = z < 1.7 ? z / 1.7 * 0.45 : z < 4 ? 0.45 : 0.45 + ((z - 4) / 2.2) * 0.55, rennt = z < 1.7 || z > 4, a0 = Math.min(1, z / 0.3, (6.2 - z) / 0.4), a = Math.atan2(B[1] - A[1], B[0] - A[0]) + Math.sin(halt * 9) * 0.3, x = A[0] + (B[0] - A[0]) * halt, y = A[1] + (B[1] - A[1]) * halt + Math.sin(halt * 9) * 16, w = rennt ? Math.sin(L.t * 24) : Math.sin(L.t * 2) * 0.12;
  c.save(); c.globalAlpha *= a0; c.translate(x, y); c.rotate(a); c.lineCap = "round"; c.fillStyle = alpha("#4A160C", 0.3); oval(c, 0, 5, 15, 4.4); c.fill();
  const schwanz = (f: string, b: number): void => { c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-19, w * 7, -31, -w * 5); c.strokeStyle = f; c.lineWidth = b; c.stroke(); }; schwanz("#2E3A14", 5.4); schwanz("#8FA63C", 3.2);
  for (const [lx, s] of [[6, 1], [6, -1], [-6, 1], [-6, -1]] as const) linie(c, [[lx, s * 3], [lx + w * s * (lx > 0 ? 4 : -4) + 2, s * 10]], "#2E3A14", 2.8);
  oval(c, -1, w * 0.8, 11, 5); c.fillStyle = "#8FA63C"; c.fill(); c.strokeStyle = "#2E3A14"; c.lineWidth = 1.5; c.stroke(); oval(c, 13, 0, 6, 4.4); c.fill(); c.stroke(); linie(c, [[-9, w * 0.8], [7, 0]], "#DDE98A", 1.8); for (const s of [-1, 1]) { oval(c, 14.6, s * 2.9, 1.5, 1.5); c.fillStyle = "#1A1408"; c.fill(); } c.restore();
}
/** Bewegung über den Figuren. */
export function goldOben(_L: LebenBild): void {}

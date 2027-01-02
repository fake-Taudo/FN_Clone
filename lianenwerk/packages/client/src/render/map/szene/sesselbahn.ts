// Karte „Sesselbahn“: ein Skihang im Morgenlicht. Eine vereiste Mulde mit überhängenden Schneelippen schlängelt sich hinab
// und in der Mitte unter dem Sessellift wieder hinauf. Links fahren die Sessel bergauf, rechts kommen sie zurück.
import type { MapDef } from "@sim/types";
import { pointInPoly, type MapRuntime } from "@sim/map";
import type { Vec } from "@sim/types";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, senk, walze } from "./bau";
import { dickichte, freieStellen, maleTore, pflanzen, stelleZufall } from "./bewuchs";
import type { Figur } from "./index";
import { stein } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, halm, kachel, klecks, leinwand, oval, rampe, rrundeck, rund, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { schneeball, setzeTanne } from "./schneewald";
import { amWeg, wegAbstand, wegBis } from "./wege";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.06)` im Kartenwerkzeug). */
const B = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.06) * CELL, (y / 65) * CELL];
const S = 367, SCHATTEN = "#5A6A98", STAHL = "#68748E";
/** Die beiden Seile: links geht es hinauf, rechts herunter. */
const SEIL = [B(1005, 0)[0], B(1201, 0)[0]] as const, MITTE = B(1103, 0)[0];
/** Oberkante der drei Querträger. */
const TRAEGER = [-38, B(0, 450)[1], B(0, 1101)[1]] as const, HOCH = 37;
const PLATTE: readonly (readonly [number, number])[] = [[-96, B(0, 74)[1]], [TRAEGER[1] + 10, B(0, 634)[1]], [TRAEGER[2] + 10, 1000]];

// ---------- Hang ----------

/** Randpunkt mit seiner Stelle auf dem Weg: daran erkennt man die Lücken. */
type Rand = [number, number, number][];
interface Mulde { links: Pkt[]; rechts: Pkt[]; mitte: Pkt[] }
/** Wellige Ränder der Mulde: links und rechts in Laufrichtung. In engen Kurven fallen überschlagende Punkte weg. */
function mulde(rt: MapRuntime): Mulde {
  const p = rt.paths[0], bis = wegBis(p), links: Rand = [], rechts: Rand = [], mitte: Pkt[] = [];
  for (let s = -900; s <= bis; s += 6) {
    const [mx, my] = amWeg(p, s); if (s % 12 === 0) mitte.push([mx, my]);
    for (const [ziel, d] of [[links, -1], [rechts, 1]] as const) {
      const o = 34.5 + (fbm(s / 62 + d * 40, d * 7 + 3, S + 5, 2) - 0.45) * 15, [x, y] = amWeg(p, s, d * o);
      if (wegAbstand(rt, x, y) > o - 2.5) ziel.push([x, y, s]);
    }
  }
  return { links: stumpf(links), rechts: stumpf(rechts), mitte };
}
/** Wo der Innenrand einer Kurve eine Lücke hat, läuft er spitz zu: zurückschneiden und als runde Schneenase schließen. */
function stumpf(r: Rand): Pkt[] {
  const p = r.map(([x, y]): Pkt => [x, y]), aus: Pkt[] = []; let i = 0;
  for (let j = 1; j < p.length; j++) {
    const d = (a: Pkt, b: Pkt): number => Math.hypot(a[0] - b[0], a[1] - b[1]), v = (a: Pkt, b: Pkt): Pkt => { const l = d(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    if (j < 6 || j > p.length - 7 || r[j][2] - r[j - 1][2] < 8) continue;
    const a = v(p[j - 4], p[j - 1]), b = v(p[j], p[j + 3]); if (a[0] * b[0] + a[1] * b[1] > 0.72) continue;
    let k = 0; while (k < 22 && j - 2 - k > i && j + 1 + k < p.length - 5 && d(p[j - 1 - k], p[j + k]) < 30) k++;
    const P = p[j - 1 - k], Q = p[j + k], e = v(p[Math.max(0, j - 5 - k)], P), f = v(p[Math.min(p.length - 1, j + 4 + k)], Q), l = d(P, Q) * 0.62, C: Pkt = [P[0] + e[0] * l, P[1] + e[1] * l], D: Pkt = [Q[0] + f[0] * l, Q[1] + f[1] * l];
    for (let n = i; n < j - 1 - k; n++) aus.push(p[n]);
    for (let n = 0; n <= 12; n++) { const q = n / 12, u = 1 - q; aus.push([u * u * u * P[0] + 3 * u * u * q * C[0] + 3 * u * q * q * D[0] + q * q * q * Q[0], u * u * u * P[1] + 3 * u * u * q * C[1] + 3 * u * q * q * D[1] + q * q * q * Q[1]]); }
    i = j + k + 1; j = i + 6;
  }
  for (; i < p.length; i++) aus.push(p[i]);
  return aus;
}

export function maleSesselbahn(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, M = mulde(rt);
  hang(m, M);
  spuren(m);
  schneeLager(m, def);
  steinchen(m, def, rt);
  eisrinne(m, M, rt);
  seilSchatten(m);
  for (const [i, [o, u]] of PLATTE.entries()) plattform(m, o, u, i);
  klumpen(m, rt);
  stangen(m, rt);
  const ps = pflanzen(def, rt, S, 124, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.98 + z * 0.36 }), 74, 92, 10, 150);
  for (const p of ps) if (sichtbar(m, p.x, p.y - 60, 250) && Math.abs(p.x - MITTE) > 190 && !(p.x > 330 && p.y > 860 && p.y < 1020)) setzeTanne(m, p.x, p.y + 38, p.s, +p.art, p.spiegel);
  maleTore(m, rt, SESSELTOR);
}
/** Tannen neben Ein- und Ausgang: Der Weg selbst bleibt frei, damit man sieht, wo es losgeht. */
export const SESSELTOR = (m: Maler, x: number, y: number, z: number, i: number): void => {
  if (i === 2 || i === 3 || i === 6 || Math.abs(x - MITTE) < 190) return;
  setzeTanne(m, x + (y < 0 ? 0 : 20), y + (y < 0 ? 20 : 70), 0.72 + z * 0.2, i, z > 0.5);
};

/** Warmes Weiß auf der einen, kühles Grau auf der anderen Seite der Spur; dazu Buckel, Körnung und Glitzer. */
function hang(m: Maler, M: Mulde): void {
  const c = m.c, warm = rampe(["#CBD0DC", "#DFE1DF", "#EBECE1", "#F4F3E8", "#FDFCF5"]), kuehl = rampe(["#A9AFC8", "#BABFD2", "#CACDDA", "#D9DBE3", "#E8E9EC"]);
  const grau: Vec[] = [...(M.mitte.filter((_, i) => i % 4 === 0) as Vec[]), [3400, 1900], [3400, -1500]];
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const gross = fbm(x / 420 + 2, y / 300, S, 3) - 0.45, mittel = fbm(x / 110, y / 84 + 9, S + 3, 2) - 0.45;
    if (pointInPoly(x, y, grau)) { const spitze = x < 760 ? Math.max(0, 1 - Math.hypot((x - 300) / 380, (y - 420) / 420)) : Math.max(0, 1 - Math.hypot((x - 1010) / 420, (y - 580) / 260)) * 0.8 + Math.max(0, (x + y - 2050) / 900); kuehl(0.62 + gross * 0.8 + mittel * 0.28 - spitze * 0.46, aus); }
    else { const tal = Math.max(0, Math.min(1, (x - 900) / 800)) * Math.max(0, Math.min(1, (y - 600) / 300)); warm(0.66 + gross * 0.8 + mittel * 0.26 - tal * 0.7, aus); }
  });
  // flache Buckel: oben Licht, unten Schatten
  for (let i = 0; i < 96; i++) {
    const r = wuerfel(S * 7 + i * 37), x = -620 + r() * 2860, y = -420 + r() * 1740, w = 50 + r() * 110, h = w * (0.24 + r() * 0.16), a = (r() - 0.5) * 0.7, q = 0.5 + r() * 0.5; if (!sichtbar(m, x, y, w * 1.3)) continue;
    c.save(); c.translate(x, y); c.rotate(a);
    for (const [dy, f, al] of [[h * 0.5, "#7F8CB4", 0.17], [-h * 0.28, "#FFFFFF", 0.5]] as const) { c.save(); c.translate(0, dy); c.scale(1, h / w); const g = c.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, alpha(f, al * q)); g.addColorStop(0.6, alpha(f, al * q * 0.4)); g.addColorStop(1, alpha(f, 0)); c.fillStyle = g; c.fillRect(-w, -w, w * 2, w * 2); c.restore(); }
    c.restore();
  }
  if (!m.fein) return;
  // feine Windlinien den Hang hinab
  c.lineCap = "round";
  for (let i = 0; i < 170; i++) { const r = wuerfel(S * 11 + i * 37), x = -560 + r() * 2740, y = -380 + r() * 1620, l = 50 + r() * 130, b = (r() - 0.5) * 20, h = r() > 0.45, w = 0.9 + r() * 1.3; if (!sichtbar(m, x, y, 130)) continue; for (const [q, a] of [[7, 0.06], [4.6, 0.07], [2.4, 0.09]] as const) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + b + w * q, y + l * 0.5, x + b * 0.4, y + l); c.quadraticCurveTo(x + b - w * q, y + l * 0.5, x, y); c.fillStyle = alpha(h ? "#FFFFFF" : "#7F8BB2", h ? a * 2.4 : a * 0.45); c.fill(); } }
  kachel(m, "pulver", 340, (k, wrap) => { const r = wuerfel(S + 12); for (let i = 0; i < 1700; i++) { const x = r() * 340, y = r() * 340, g = 0.35 + r() * r() * 1.1, h = r(); k.fillStyle = h > 0.42 ? alpha("#FFFFFF", 0.45 + r() * 0.4) : alpha("#7C88AC", 0.12 + r() * 0.14); wrap(x, y, 3, (X, Y) => { oval(k, X, Y, g, g * 0.8); k.fill(); }); } });
  // kleine Glitzersterne
  for (let i = 0; i < 210; i++) { const r = wuerfel(S * 13 + i * 37), x = -500 + r() * 2600, y = -340 + r() * 1560, g = 1.4 + r() * 2.5; if (sichtbar(m, x, y, 8)) stern(c, x, y, g, alpha(r() > 0.35 ? "#FFFFFF" : "#C6DBFF", 0.9)); }
}
function stern(c: Ctx, x: number, y: number, g: number, f: string): void { c.fillStyle = f; c.beginPath(); c.moveTo(x - g * 2, y); c.quadraticCurveTo(x, y, x, y - g * 2); c.quadraticCurveTo(x, y, x + g * 2, y); c.quadraticCurveTo(x, y, x, y + g * 2); c.quadraticCurveTo(x, y, x - g * 2, y); c.fill(); }

/** Ski- und Snowboardspuren: weiche Rillen mit heller Kante, immer paarweise. */
function spuren(m: Maler): void {
  const c = m.c; c.save(); c.lineCap = "round"; c.lineJoin = "round";
  const P = (...p: [number, number][]): Pkt[] => p.map(([x, y]) => B(x, y));
  const bahnen: [Pkt[], number, number][] = [
    [P([760, -330], [660, -90], [560, 60], [470, 190], [380, 300], [322, 440], [296, 600], [300, 760], [338, 900], [330, 1020], [290, 1160], [280, 1300]), 27, 1],
    [P([-140, 60], [60, 180], [236, 330], [340, 470], [420, 640], [448, 800], [436, 960], [392, 1120], [300, 1290]), 27, 1],
    [P([2100, 90], [2010, 250], [1936, 370], [1866, 500], [1826, 630], [1828, 740], [1866, 860], [1950, 980], [2060, 1120], [2110, 1260]), 25, 0.9],
    [P([1570, 905], [1500, 965], [1400, 1020], [1326, 1100], [1286, 1210], [1290, 1340], [1350, 1500]), 23, 0.7],
    [P([-280, -200], [-120, 60], [-60, 320], [-130, 560], [-90, 800], [60, 1000], [90, 1240]), 27, 0.9],
    [P([2420, -240], [2260, 0], [2240, 260], [2330, 520], [2270, 800], [2360, 1100]), 27, 0.9],
  ];
  const kurve = (p: Pkt[], o: number, dy: number): void => { const Q = p.map(([x, y], i): Pkt => { const [ax, ay] = p[Math.max(0, i - 1)], [bx, by] = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(bx - ax, by - ay); return [x - ((by - ay) / l) * o, y + ((bx - ax) / l) * o + dy]; }); c.beginPath(); c.moveTo(Q[0][0], Q[0][1]); for (let i = 1; i < Q.length - 1; i++) c.quadraticCurveTo(Q[i][0], Q[i][1], (Q[i][0] + Q[i + 1][0]) / 2, (Q[i][1] + Q[i + 1][1]) / 2); c.lineTo(Q[Q.length - 1][0], Q[Q.length - 1][1]); };
  for (const [p, breit, a] of bahnen) for (const o of [-breit / 2, breit / 2]) {
    for (const [w, f, al, dx] of [[14, "#FFFFFF", 0.3, 3], [11, "#FFFFFF", 0.4, 2], [11, "#A9B6CC", 0.26, 0], [8, "#9FADC8", 0.28, -0.4], [4.6, "#8595B8", 0.3, -1], [1.6, "#64759E", 0.34, -2.6]] as const) { kurve(p, o + dx, 0); c.lineWidth = w; c.strokeStyle = alpha(f, al * a); c.stroke(); }
  }
  c.restore();
}

/** Bläulich verschattete Schneepolster unter den Tannen. */
function schneeLager(m: Maler, def: MapDef): void {
  const c = m.c;
  for (const [n, p] of dickichte(def).entries()) {
    const r = wuerfel(S + 41 + n), P = p.map(([x, y]): Pkt => [x + (r() - 0.5) * 14, y + (r() - 0.5) * 14]);
    c.save(); c.lineJoin = "round"; weich(c, P); for (const [w, a] of [[84, 0.05], [74, 0.06], [64, 0.08], [54, 0.1], [45, 0.12], [36, 0.15], [28, 0.2]] as const) { c.lineWidth = w; c.strokeStyle = alpha("#FFFFFF", a); c.stroke(); }
    weich(c, P); c.fillStyle = "#B4C3E0"; c.fill(); c.lineWidth = 5; c.strokeStyle = alpha("#EAF1FF", 0.9); c.stroke();
    c.save(); weich(c, P); c.clip(); for (const [w, a] of [[60, 0.08], [48, 0.1], [37, 0.11], [27, 0.13], [18, 0.15], [10, 0.18]] as const) { weich(c, P); c.lineWidth = w; c.strokeStyle = alpha("#DCE8FB", a); c.stroke(); }
    for (let i = 0; i < 26; i++) { const k = wuerfel(S * 17 + n * 991 + i * 37), a = k(), b = Math.floor(k() * P.length), q = P[b], z = P[(b + 1) % P.length], x = q[0] + (z[0] - q[0]) * a + (k() - 0.5) * 120, y = q[1] + (z[1] - q[1]) * a + (k() - 0.5) * 120, g = 16 + k() * 30; rund(c, klecks(x, y, g, g * 0.5, k, 9, 0.24), 8); c.fillStyle = alpha(k() > 0.5 ? "#D3E0F6" : "#96A9D2", 0.34); c.fill(); }
    c.restore(); c.restore();
  }
}

/** Graue Steinchen, die aus dem Schnee schauen, und ein paar Felsen mit Haube. */
function steinchen(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c;
  const eins = (x: number, y: number, g: number, r: () => number): void => { for (const [q, a] of [[1.5, 0.2], [1.24, 0.34]] as const) { oval(c, x - g * 0.24, y - g * 0.3, g * q, g * q * 0.66); c.fillStyle = alpha("#FFFFFF", a); c.fill(); } oval(c, x + g * 0.5, y + g * 0.44, g * 1.4, g * 0.66); c.fillStyle = alpha(SCHATTEN, 0.3); c.fill(); rund(c, klecks(x, y, g * 1.06, g * 0.76, r, 7, 0.28), 3); const q = c.createLinearGradient(x, y - g, x, y + g); q.addColorStop(0, "#C7CCD8"); q.addColorStop(0.5, "#98A0B2"); q.addColorStop(1, "#6C7690"); c.fillStyle = q; c.fill(); oval(c, x - g * 0.3, y - g * 0.3, g * 0.4, g * 0.2, -0.3); c.fillStyle = "rgba(255,255,255,0.7)"; c.fill(); };
  for (const [x, y, g] of [[637, 454, 6], [610, 470, 3.4], [640, 676, 8], [657, 693, 6], [672, 668, 4], [312, 816, 7], [272, 800, 4], [1482, 377, 6], [1855, 326, 5], [1893, 373, 7], [1650, 646, 9], [1677, 656, 6], [1624, 711, 5], [1750, 900, 7], [1600, 1095, 8], [1619, 1111, 6], [1628, 1076, 4], [1725, 1077, 5], [1280, 300, 5], [1296, 309, 3.4], [930, 430, 5], [820, 870, 4.6], [400, 1010, 5]] as const) { const [X, Y] = B(x, y); if (sichtbar(m, X, Y, 20)) eins(X, Y, g, wuerfel(x * 7 + y)); }
  for (const p of freieStellen(def, rt, S + 1, 90, 96, 72)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60) || Math.abs(p[0] - MITTE) < 130) continue;
    if (w < 0.34) { eins(p[0], p[1], 3.4 + r() * 3.6, r); if (r() > 0.5) eins(p[0] + 13, p[1] + 7, 2.6 + r() * 2, r); }
    else if (w < 0.46) { const g = 13 + r() * 9; bodenSchatten(c, p[0] + 5, p[1] + g * 0.5, g * 1.7, g * 0.8, 0.34, SCHATTEN); stein(c, p[0], p[1], g, "#9AA6BC", r); rund(c, klecks(p[0] - 1, p[1] - g * 0.42, g * 0.94, g * 0.44, r, 10, 0.2), 5); c.fillStyle = "#B9C9E6"; c.fill(); rund(c, klecks(p[0] - 1, p[1] - g * 0.54, g * 0.9, g * 0.38, r, 10, 0.2), 5); c.fillStyle = "#FDFEFF"; c.fill(); }
    else if (w < 0.62) for (let i = 0, a = r() * 6.28; i < 7; i++) { a += (r() - 0.5) * 0.3; const X = p[0] + Math.cos(a) * i * 15 - Math.sin(a) * (i % 2 ? 5 : -5), Y = p[1] + Math.sin(a) * i * 12 + Math.cos(a) * (i % 2 ? 5 : -5); if (wegAbstand(rt, X, Y) < 52) break; oval(c, X + 0.8, Y + 1.2, 4.6, 3.4, a); c.fillStyle = "rgba(255,255,255,0.8)"; c.fill(); oval(c, X, Y, 4, 2.8, a); c.fillStyle = alpha("#8FA0C4", 0.7); c.fill(); }
    else if (w < 0.74) { for (let i = 0; i < 5; i++) { const a = -2.3 + i * 0.36 + (r() - 0.5) * 0.2, l = 12 + r() * 10; halm(c, p[0] + i * 2, p[1], p[0] + Math.cos(a) * l * 0.4 + i * 2, p[1] + Math.sin(a) * l * 0.7, p[0] + Math.cos(a) * l + i * 2, p[1] + Math.sin(a) * l, 2.2); c.fillStyle = i % 2 ? "#A88A54" : "#7C6844"; c.fill(); } oval(c, p[0] + 4, p[1] + 1.5, 11, 4); c.fillStyle = "#FFFFFF"; c.fill(); }
    else schneeball(c, p[0], p[1], 7 + r() * 9, r);
  }
}

// ---------- Eisrinne ----------

/** Die Spur: Schneelippen außen, auf der kühlen Seite ein violetter Schatten, unten blankes Eis mit Längsspuren. */
function eisrinne(m: Maler, M: Mulde, rt: MapRuntime): void {
  const c = m.c, form = [...M.links, ...[...M.rechts].reverse()]; c.save(); c.lineJoin = "round"; c.lineCap = "round";
  const stapel = (dx: number, dy: number, f: string, w: readonly (readonly [number, number])[]): void => { c.save(); c.translate(dx, dy); for (const [b, a] of w) { zug(c, form); c.lineWidth = b; c.strokeStyle = alpha(f, a); c.stroke(); } c.restore(); };
  // Prägung: oben links rollt der Schnee dunkel weg, unten rechts leuchtet die Lippe
  stapel(-4, -6, "#8E90A8", [[38, 0.035], [32, 0.045], [26, 0.055], [20, 0.065], [15, 0.08], [10, 0.1], [6, 0.14]]);
  stapel(3.4, 5, "#FFFFFF", [[38, 0.07], [32, 0.1], [27, 0.13], [22, 0.18], [17, 0.28], [12, 0.5], [7, 0.9]]);
  zug(c, form); c.fillStyle = "#C6D3DC"; c.fill(); c.lineWidth = 2; c.strokeStyle = "#F4F0F4"; c.stroke();
  c.save(); zug(c, form); c.clip();
  // Boden: helles Eis in der Mitte
  const band = (p: readonly Pkt[], b: number, f: string): void => { zug(c, p, false); c.lineWidth = b; c.strokeStyle = f; c.stroke(); };
  for (const [b, a] of [[58, 0.07], [48, 0.09], [38, 0.1], [28, 0.11], [18, 0.12]] as const) band(M.mitte, b, alpha("#E4F0F5", a));
  // die schattige Wand: von der kühlen Seite her
  for (const [b, a] of [[82, 0.07], [75, 0.1], [68, 0.13], [61, 0.17], [54, 0.22], [47, 0.27], [40, 0.3]] as const) band(M.links, b, alpha("#9BA2C8", a));
  for (const [b, a] of [[30, 0.12], [18, 0.16]] as const) band(M.rechts, b, alpha("#B5CAD6", a));
  if (m.fein) laengsspuren(m, rt);
  // Kante wirft einen schmalen Schatten nach innen
  c.translate(2.4, 4); for (const [b, a] of [[18, 0.06], [13, 0.09], [9, 0.13], [5, 0.18], [2.6, 0.22]] as const) { zug(c, form); c.lineWidth = b; c.strokeStyle = alpha("#6C7AA6", a); c.stroke(); }
  c.restore();
  // dünne helle Kante der Lippe
  c.lineWidth = 2.6; c.strokeStyle = alpha("#FFFFFF", 0.85); zug(c, M.links, false); c.stroke(); zug(c, M.rechts, false); c.stroke(); c.restore();
}
/** Feine Kratzer, Glanzstreifen, eingefrorene Sprünge und Schneekrümel auf dem Eis. */
function laengsspuren(m: Maler, rt: MapRuntime): void {
  const c = m.c, p = rt.paths[0], bis = wegBis(p); c.lineCap = "round";
  for (let k = 0; k < 11; k++) {
    const r = wuerfel(S * 19 + k * 37), o0 = -22 + k * 4.4, ph = r() * 6.28, lang = 150 + r() * 220, hell = k % 3 !== 0; c.beginPath(); let an = false;
    for (let s = -900; s <= bis; s += 9) { if (Math.sin(s / (lang * 0.42) + ph * 3) < -0.1) { an = false; continue; } const [x, y] = amWeg(p, s, o0 + Math.sin(s / lang + ph) * 3.4); if (an) c.lineTo(x, y); else { c.moveTo(x, y); an = true; } }
    c.lineWidth = hell ? 1.5 : 1.9; c.strokeStyle = hell ? "rgba(255,255,255,0.5)" : alpha("#7C8FB8", 0.34); c.stroke();
  }
  for (let s = -880, i = 0; s < bis; s += 47, i++) {
    const r = wuerfel(S * 23 + i * 37), [x, y, a] = amWeg(p, s + r() * 30, (r() - 0.5) * 34), w = r(); if (!sichtbar(m, x, y, 40)) continue;
    c.save(); c.translate(x, y); c.rotate(a);
    if (w < 0.42) { const l = 14 + r() * 20; c.beginPath(); c.moveTo(-l, 2); c.quadraticCurveTo(0, -3, l, 1); c.quadraticCurveTo(0, 2.4, -l, 2); c.fillStyle = "rgba(255,255,255,0.62)"; c.fill(); }
    else if (w < 0.72) { let X = -12, Y = 0; c.beginPath(); c.moveTo(X, Y); for (let k = 0; k < 4; k++) { X += 7 + r() * 5; Y += (r() - 0.5) * 9; c.lineTo(X, Y); } c.lineWidth = 1.3; c.strokeStyle = alpha("#6E84B2", 0.5); c.stroke(); c.translate(0.8, 1.2); c.lineWidth = 0.9; c.strokeStyle = "rgba(255,255,255,0.7)"; c.stroke(); }
    else for (let k = 0; k < 5; k++) { oval(c, (r() - 0.5) * 30, (r() - 0.5) * 20, 1.2 + r() * 2, 0.9 + r() * 1.3); c.fillStyle = "rgba(255,255,255,0.85)"; c.fill(); }
    c.restore();
  }
}
/** Runde Schneeklumpen auf den Lippen, von der Pistenraupe zur Seite geschoben. */
function klumpen(m: Maler, rt: MapRuntime): void {
  const p = rt.paths[0], bis = wegBis(p);
  for (let s = -860, i = 0; s < bis; s += 29, i++) { const r = wuerfel(S * 29 + i * 37), d = r() > 0.5 ? 1 : -1, w = r(), g = 3.4 + r() * r() * 9, [x, y] = amWeg(p, s + r() * 20, d * (42 + g * 0.7 + r() * 4)); if (w > 0.5 || !sichtbar(m, x, y, 24) || wegAbstand(rt, x, y) < 41 + g * 0.5) continue; schneeball(m.c, x, y, g, r); if (r() > 0.5) schneeball(m.c, x + g * 1.3, y + g * 0.5, g * 0.55, r); }
}

/** Pistenstangen mit Wimpeln an den Außenkurven. */
function stangen(m: Maler, rt: MapRuntime): void {
  const c = m.c;
  for (const [x, y, f] of [[432, 424, 0], [452, 528, 0], [578, 860, 0], [592, 946, 0], [1804, 372, 1], [1800, 440, 1], [1440, 904, 0], [1680, 1038, 0], [1620, 236, 1], [690, 190, 0]] as const) {
    const [X, Y] = B(x, y); if (!sichtbar(m, X, Y - 20, 46) || wegAbstand(rt, X, Y) < 40) continue;
    const r = wuerfel(x * 3 + y), n = (r() - 0.5) * 0.16, farbe = f ? "#2F7FE0" : "#E8433A";
    c.save(); c.translate(X, Y); bodenSchatten(c, 13, 4, 20, 6, 0.3, SCHATTEN); oval(c, 0.6, 1.6, 7, 3.6); c.fillStyle = "#A9BADB"; c.fill(); oval(c, 0, 0, 6.6, 3.2); c.fillStyle = "#FFFFFF"; c.fill(); c.rotate(n);
    linie(c, [[0, 0], [0, -43]], K, 5.4); linie(c, [[0, -1], [0, -42.4]], farbe, 3); linie(c, [[0, -14], [0, -22]], "#FFFFFF", 3); linie(c, [[0, -30], [0, -33]], "#FFFFFF", 3); linie(c, [[-0.9, -3], [-0.9, -41]], "rgba(255,255,255,0.45)", 0.9);
    fuell(c, [[1, -43], [23, -37.6], [18, -33], [22.4, -28.6], [1, -28]], senk(c, -43, -28, farbe, 0.2, 0.2), 1.9); linie(c, [[3, -39.6], [17, -36.2]], "rgba(255,255,255,0.5)", 1.5); c.restore();
  }
}

// ---------- Lift ----------

function seilSchatten(m: Maler): void { const c = m.c; c.lineCap = "butt"; for (const x of SEIL) for (const [w, a] of [[13, 0.03], [10, 0.04], [7, 0.05], [4, 0.06]] as const) { c.beginPath(); c.moveTo(x + 40, m.A.y0 - 10); c.lineTo(x + 40, m.A.y1 + 10); c.lineWidth = w; c.strokeStyle = alpha("#55658E", a); c.stroke(); } }

/** Blaue Ein- und Ausstiegsplatte; die Eisspur läuft darüber weiter. `i` = Station von oben. */
function plattform(m: Maler, o: number, u: number, i: number): void {
  const c = m.c, l = B(996, 0)[0], r = B(1211, 0)[0], w = r - l; if (!sichtbar(m, MITTE, (o + u) / 2, Math.max(w, u - o))) return;
  c.save(); const rnd = wuerfel(S * 31 + i * 37);
  // Schnee, der an der Platte liegt
  for (const [d, a] of [[24, 0.08], [21, 0.1], [18, 0.13], [15, 0.17], [12, 0.24], [9, 0.34], [6, 0.9]] as const) { rrundeck(c, l - d, o - d, w + 2 * d, u - o + 2 * d, d + 8); c.fillStyle = alpha("#FBFCFF", a); c.fill(); }
  c.save(); c.translate(7, 9); rrundeck(c, l - 2, o, w + 4, u - o, 5); c.fillStyle = alpha(SCHATTEN, 0.34); c.fill(); c.restore();
  // Front und Oberseite
  rrundeck(c, l, o, w, u - o + 7, 5); c.fillStyle = "#2F4E78"; c.fill(); c.strokeStyle = "#1E2C46"; c.lineWidth = 2.6; c.stroke();
  rrundeck(c, l + 1.4, o, w - 2.8, u - o, 4); const g = c.createLinearGradient(l, o, r, u); g.addColorStop(0, "#6A9AC8"); g.addColorStop(0.5, "#5583B2"); g.addColorStop(1, "#466F9E"); c.fillStyle = g; c.fill();
  c.save(); rrundeck(c, l + 1.4, o, w - 2.8, u - o, 4); c.clip();
  // Riffelblech und Gummimatte unter dem Träger
  if (m.fein) for (let y = o + 7, z = 0; y < u - 12; y += 7, z++) for (let x = l + 6 + (z % 2) * 5; x < r - 4; x += 10) { c.save(); c.translate(x, y); c.rotate(z % 2 ? 0.7 : -0.7); oval(c, 0, 0, 2.9, 1); c.fillStyle = "rgba(190,222,248,0.3)"; c.fill(); oval(c, 0.5, 0.9, 2.8, 0.7); c.fillStyle = "rgba(20,44,84,0.22)"; c.fill(); c.restore(); }
  const my = TRAEGER[i] + HOCH - 6; c.fillStyle = "#39435C"; c.fillRect(l, my, w, 30); for (let x = l + 4; x < r; x += 6) { c.fillStyle = "rgba(0,0,0,0.24)"; c.fillRect(x, my, 2.4, 30); c.fillStyle = "rgba(255,255,255,0.07)"; c.fillRect(x + 2.4, my, 1, 30); }
  for (let x = l - 6; x < r + 8; x += 17) fuell(c, [[x, my + 36], [x + 6, my + 30], [x + 14.5, my + 30], [x + 8.5, my + 36]], "#F2C02E", 0);
  // helle Vorderkante
  c.fillStyle = "#86B2DA"; c.fillRect(l, u - 11, w, 11); c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(l, u - 11, w, 2); c.fillStyle = "rgba(24,52,96,0.35)"; c.fillRect(l, u - 13, w, 2);
  // Eis und Schnee auf der Spur
  { const e = c.createLinearGradient(MITTE - 38, 0, MITTE + 38, 0); e.addColorStop(0, "rgba(220,235,243,0)"); e.addColorStop(0.28, "rgba(214,230,242,0.5)"); e.addColorStop(0.6, "rgba(232,244,249,0.66)"); e.addColorStop(1, "rgba(220,235,243,0)"); c.fillStyle = e; c.fillRect(MITTE - 38, o, 76, u - o); }
  for (let k = 0; k < 9; k++) { const q = wuerfel(S * 37 + i * 991 + k * 37), x = MITTE + (q() - 0.5) * 120, y = o + 30 + q() * (u - o - 30), s = 3 + q() * 7; rund(c, klecks(x, y + 1, s, s * 0.42, q, 9, 0.3), 4); c.fillStyle = "rgba(40,80,130,0.3)"; c.fill(); rund(c, klecks(x, y, s, s * 0.4, q, 9, 0.3), 4); c.fillStyle = alpha("#F4F9FF", 0.86); c.fill(); }
  c.restore();
  for (const x of [l + 7, r - 7]) for (const y of [u - 20, u - 5]) niete(c, x, y, 2, "#9CC2E4");
  // verwehte Ecken
  for (const [x, y, s] of [[l - 2, u + 3, 15], [r + 1, u + 4, 17], [l - 3, o + 46, 11], [r + 3, o + 40, 10]] as const) { schneeball(c, x, y, s * (0.9 + rnd() * 0.3), rnd); schneeball(c, x + (x < MITTE ? s : -s) * 0.9, y + 4, s * 0.55, rnd); }
  c.restore();
}

/** Zwei Stützen links und rechts der Spur, darüber der Querträger mit den Umlenkrollen. Nullpunkt = Trägermitte oben. */
function stuetzen(c: Ctx): void {
  for (const s of [-1, 1]) {
    const x = s * 57, k = s * 8;
    bodenSchatten(c, x + 15, HOCH + 74, 34, 12, 0.4, "#1E2C46");
    fuell(c, [[x - 15, HOCH + 74], [x - 12, HOCH + 64], [x + 12, HOCH + 64], [x + 15, HOCH + 74]], "#39435C", 2.2, "#171C2A");
    fuell(c, [[x - 9 + k, HOCH - 6], [x + 9 + k, HOCH - 6], [x + 11, HOCH + 67], [x - 11, HOCH + 67]], walze(c, x - 12, x + 12, STAHL, 0.3, 0.4), 2.4, "#171C2A");
    for (const y of [HOCH + 22, HOCH + 44]) linie(c, [[x - 9 + k * 0.5, y], [x + 9 + k * 0.5, y]], "rgba(20,26,44,0.45)", 1.8);
    for (const y of [HOCH + 58]) { niete(c, x - 6, y, 1.6, "#A9B6CC"); niete(c, x + 6, y, 1.6, "#A9B6CC"); }
    rund(c, klecks(x, HOCH + 74, 18, 6, wuerfel(s + 5), 9, 0.3), 5); c.fillStyle = "#FFFFFF"; c.fill();
  }
}
function querbalken(c: Ctx): void {
  const w = 117, D = "#171C2A";
  // Rollenkästen unter dem Träger
  for (const s of [-1, 1]) { const x = s * 79.9; rrundeck(c, x - 21, HOCH - 5, 42, 17, 5); c.fillStyle = "#262E44"; c.fill(); c.strokeStyle = D; c.lineWidth = 2.2; c.stroke(); for (const q of [-11, 0, 11]) { kreis(c, x + q, HOCH + 5, 4.4, "#8C98B2", 1.6, D); kreis(c, x + q, HOCH + 5, 1.5, "#2E3750"); } }
  // Balken mit Fase oben und unten
  const form: Pkt[] = [[-w, 7], [-w + 7, 0], [w - 7, 0], [w, 7], [w, HOCH - 7], [w - 7, HOCH], [-w + 7, HOCH], [-w, HOCH - 7]];
  fuell(c, form, "#68748E", 2.8, D); c.save(); zug(c, form); c.clip();
  const g = c.createLinearGradient(0, 0, 0, HOCH); g.addColorStop(0, "#A6B1C8"); g.addColorStop(0.22, "#8D99B2"); g.addColorStop(0.23, "#66728C"); g.addColorStop(0.62, "#5D6882"); g.addColorStop(0.66, "#8792AC"); g.addColorStop(0.95, "#74809A"); g.addColorStop(1, "#56617A"); c.fillStyle = g; c.fillRect(-w, 0, 2 * w, HOCH);
  c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(-w, 1.6, 2 * w, 1.6); c.fillStyle = "rgba(20,26,44,0.5)"; c.fillRect(-w, HOCH * 0.22, 2 * w, 1.6); c.fillRect(-w, HOCH * 0.64, 2 * w, 1.6);
  for (const x of [-62, -31, 31, 62]) { c.fillStyle = "rgba(20,26,44,0.4)"; c.fillRect(x, HOCH * 0.24, 2, HOCH * 0.4); c.fillStyle = "rgba(255,255,255,0.2)"; c.fillRect(x + 2, HOCH * 0.24, 1.2, HOCH * 0.4); }
  c.restore();
  for (const x of [-107, -54, 54, 107]) for (const y of [HOCH * 0.34, HOCH * 0.55]) niete(c, x, y, 1.7, "#B4C0D6");
  // Schild mit Liftzeichen und zwei Lampen
  rrundeck(c, -19, 6, 38, 23, 4); c.fillStyle = "#2E6FC4"; c.fill(); c.strokeStyle = D; c.lineWidth = 2; c.stroke(); rrundeck(c, -16.4, 8.4, 32.8, 18.2, 3); c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 1.4; c.stroke();
  for (const s of [-1, 1]) fuell(c, [[s * 10.6, 17.5 + s * 5.2], [s * 10.6 - 4.4, 17.5 - s * 0.6], [s * 10.6 - 1.5, 17.5 - s * 0.6], [s * 10.6 - 1.5, 17.5 - s * 5], [s * 10.6 + 1.5, 17.5 - s * 5], [s * 10.6 + 1.5, 17.5 - s * 0.6], [s * 10.6 + 4.4, 17.5 - s * 0.6]], "#FFFFFF", 0); stern6(c, 0, 17.5, 5.4);
  for (const [x, f] of [[-40, "#4FDC5A"], [40, "#FF5A46"]] as const) { kreis(c, x, HOCH * 0.44, 4.6, "#262E44", 1.6, D); kreis(c, x, HOCH * 0.44, 3, f); kreis(c, x - 1, HOCH * 0.44 - 1, 1, "#FFFFFF"); }
  // Schnee liegt auf dem Träger, darunter hängen Eiszapfen
  const r = wuerfel(S + 71), P: Pkt[] = [[-w + 4, 4]]; for (let x = -w + 12; x < w - 4; x += 15) P.push([x, -7 - r() * 5]); P.push([w - 4, 4]); for (let x = w - 14; x > -w + 6; x -= 13) P.push([x, 4 + r() * 4.6]);
  weich(c, P.map(([x, y]) => [x + 0.6, y + 2.4] as Pkt)); c.fillStyle = "#A9BCE0"; c.fill(); weich(c, P); const sg = c.createLinearGradient(0, -12, 0, 8); sg.addColorStop(0, "#FFFFFF"); sg.addColorStop(0.6, "#F2F7FF"); sg.addColorStop(1, "#CFDDF4"); c.fillStyle = sg; c.fill();
  for (const [x, l] of [[-112, 9], [-104, 14], [-97, 7], [-30, 8], [-23, 12], [22, 11], [29, 7], [98, 8], [105, 13], [112, 8]] as const) { c.beginPath(); c.moveTo(x - 2.6, HOCH - 1); c.lineTo(x, HOCH + l); c.lineTo(x + 2.6, HOCH - 1); c.closePath(); c.fillStyle = "#CFEAFA"; c.fill(); c.strokeStyle = "rgba(70,110,170,0.6)"; c.lineWidth = 0.9; c.stroke(); linie(c, [[x - 0.8, HOCH], [x - 0.2, HOCH + l * 0.6]], "#FFFFFF", 1); }
}

export const sesselFiguren = (_def: MapDef): Figur[] => TRAEGER.map((y) => ({ x: MITTE, y: y + HOCH + 76, l: 130, o: HOCH + 96, b: 260, h: HOCH + 126, male: (c: Ctx) => { c.save(); c.translate(MITTE, y); stuetzen(c); querbalken(c); c.restore(); } }));

// ---------- Sessel ----------

interface Stempel { cv: CanvasImageSource; w: number; h: number; ox: number; oy: number }
const stempel = new Map<string, Stempel>();
function hole(key: string, w: number, h: number, ox: number, oy: number, mal: (c: Ctx) => void): Stempel {
  const da = stempel.get(key); if (da) return da;
  const k = 2.4, { cv, c } = leinwand(w * k, h * k); c.setTransform(k, 0, 0, k, ox * k, oy * k); c.lineJoin = c.lineCap = "round"; mal(c);
  const s: Stempel = { cv: cv as CanvasImageSource, w, h, ox, oy }; stempel.set(key, s); return s;
}
const METALL = "#8FA3B2", RAND = "#1C242E";

/** Klemme am Seil und Bügel; Nullpunkt liegt auf dem Seil. */
function buegel(c: Ctx, s: number): void {
  fuell(c, [[s * 3, 12], [s * 12, 12], [s * 12, 20], [s * 4, 30], [s * 4, 54], [-s * 5, 54], [-s * 5, 26], [s * 3, 18]], walze(c, -12, 12, METALL, 0.35, 0.34), 2.2, RAND);
  kasten(c, -17, 48, 34, 10, senk(c, 48, 58, "#9DB1BF", 0.3, 0.24), 2.2, RAND); niete(c, -11, 53, 1.6, "#D3E0E8"); niete(c, 11, 53, 1.6, "#D3E0E8");
  rrundeck(c, -17.5, -8, 35, 21, 3); c.fillStyle = senk(c, -8, 13, "#9DB1BF", 0.34, 0.3); c.fill(); c.strokeStyle = RAND; c.lineWidth = 2.2; c.stroke(); c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(-15, -5.6, 30, 3); c.fillStyle = "rgba(20,30,44,0.3)"; c.fillRect(-16, 5, 32, 2);
}
function rahmen(c: Ctx, innen: () => void): void {
  rrundeck(c, -34, 55, 68, 78, 8); c.fillStyle = walze(c, -34, 34, METALL, 0.3, 0.3); c.fill(); c.strokeStyle = RAND; c.lineWidth = 2.6; c.stroke();
  c.save(); rrundeck(c, -26, 63, 52, 66, 5); c.globalCompositeOperation = "destination-out"; c.fill(); c.restore();
  rrundeck(c, -26, 63, 52, 66, 5); c.strokeStyle = RAND; c.lineWidth = 2; c.stroke(); innen();
}
function polster(c: Ctx, x: number, y: number, w: number, h: number, f: string): void { rrundeck(c, x, y, w, h, 6); c.fillStyle = senk(c, y, y + h, f, 0.18, 0.26); c.fill(); c.strokeStyle = "#5A0E18"; c.lineWidth = 2.4; c.stroke(); rrundeck(c, x + 5, y + 5, w - 10, h - 10, 4); c.strokeStyle = "rgba(90,14,24,0.35)"; c.lineWidth = 1.8; c.stroke(); c.fillStyle = "rgba(255,255,255,0.3)"; rrundeck(c, x + 4, y + 2.6, w - 8, 4, 2); c.fill(); }

interface Gast { fell: string; gesicht: string; brett: string; brille: string; jacke: string; muetze?: string }
const GAESTE: Gast[] = [
  { fell: "#8A4B22", gesicht: "#E9B477", brett: "#3FD85A", brille: "#9A5CF0", jacke: "#2F8FD8" },
  { fell: "#6E3A1C", gesicht: "#F0C088", brett: "#FF4FA0", brille: "#FF9A2E", jacke: "#F2B92E", muetze: "#2FB8A8" },
  { fell: "#A05A28", gesicht: "#F2C48C", brett: "#FFB42E", brille: "#2FB4F0", jacke: "#D8404E", muetze: "#4F5FE0" },
];
/** Affe von vorn mit Skibrille und Snowboard an den Füßen. */
function gastVorn(c: Ctx, g: Gast): void {
  const k = "#2A130A";
  // Jacke und Arme
  fuell(c, [[-15, 101], [15, 101], [19, 126], [-19, 126]], senk(c, 101, 126, g.jacke, 0.14, 0.26), 2.2, k); linie(c, [[0, 103], [0, 124]], "rgba(255,255,255,0.55)", 1.6);
  for (const s of [-1, 1]) { linie(c, [[s * 15, 105], [s * 22, 116], [s * 13, 125]], k, 10); linie(c, [[s * 15, 105], [s * 22, 116], [s * 13, 125]], g.jacke, 6.4); kreis(c, s * 12, 125.6, 4.4, "#3A3F4C", 1.8, k); }
  // Beine und Brett
  for (const s of [-1, 1]) { linie(c, [[s * 7, 125], [s * 9, 137]], k, 11); linie(c, [[s * 7, 125], [s * 9, 137]], "#4A5468", 7.4); }
  c.save(); c.translate(0, 141); c.rotate(0.13); rrundeck(c, -36, -5.5, 72, 11, 5.5); c.fillStyle = senk(c, -6, 6, g.brett, 0.3, 0.16); c.fill(); c.strokeStyle = k; c.lineWidth = 2.2; c.stroke(); linie(c, [[-29, -2.4], [-15, -2.4]], "rgba(255,255,255,0.7)", 1.8); for (const q of [-9, 9]) { rrundeck(c, q - 6, -8, 12, 9, 3); c.fillStyle = "#2E3340"; c.fill(); c.strokeStyle = k; c.lineWidth = 1.6; c.stroke(); } fuell(c, [[22, -4], [27, 0], [22, 4], [17, 0]], "#FFFFFF", 0); c.restore();
  // Kopf
  for (const s of [-1, 1]) { kreis(c, s * 21, 88, 7.4, g.fell, 2.2, k); kreis(c, s * 21, 88.4, 4, g.gesicht); }
  if (!g.muetze) { fuell(c, [[-3, 72], [-6, 59], [2, 64], [5, 55], [8, 65], [14, 62], [9, 74]], shade(g.fell, 0.08), 2, k); }
  const q = c.createRadialGradient(-6, 79, 2, 0, 86, 22); q.addColorStop(0, shade(g.fell, 0.3)); q.addColorStop(0.6, g.fell); q.addColorStop(1, shade(g.fell, -0.26)); kreis(c, 0, 86, 20, q, 2.4, k, 18.4);
  oval(c, 0, 95, 13.4, 9); c.fillStyle = g.gesicht; c.fill(); c.strokeStyle = alpha(k, 0.5); c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.arc(0, 94, 6.4, 0.35, 2.8); c.strokeStyle = k; c.lineWidth = 1.9; c.stroke(); for (const s of [-1, 1]) { oval(c, s * 2.1, 90.6, 1, 0.8); c.fillStyle = k; c.fill(); }
  // Brille
  linie(c, [[-19.6, 82], [19.6, 82]], "#22262E", 6); rrundeck(c, -15, 75.4, 30, 13, 6); const h = c.createLinearGradient(-14, 75, 12, 90); h.addColorStop(0, shade(g.brille, 0.5)); h.addColorStop(0.45, g.brille); h.addColorStop(1, shade(g.brille, -0.35)); c.fillStyle = h; c.fill(); c.strokeStyle = "#1A1D24"; c.lineWidth = 2.6; c.stroke(); fuell(c, [[-10, 78], [-4, 78], [-8, 85.6], [-12, 84]], "rgba(255,255,255,0.65)", 0);
  if (g.muetze) { c.beginPath(); c.moveTo(-18, 76); c.bezierCurveTo(-18, 60, 18, 60, 18, 76); c.closePath(); c.fillStyle = senk(c, 62, 76, g.muetze, 0.24, 0.16); c.fill(); c.strokeStyle = k; c.lineWidth = 2.2; c.stroke(); rrundeck(c, -19.4, 71.6, 38.8, 6.6, 3); c.fillStyle = shade(g.muetze, 0.42); c.fill(); c.strokeStyle = k; c.lineWidth = 1.8; c.stroke(); kreis(c, 0, 62, 5.4, "#FFFFFF", 1.8, k); }
}
const SITZ = "#DE2E44";
/** Alle Sesselarten: 0–2 bergauf mit Gast, 3 bergauf leer, 4 talwärts leer, 5 talwärts mit Gast (von hinten). */
function sessel(art: number): Stempel {
  return hole(`sessel-${art}`, 96, 176, 48, 16, (c) => {
    if (art < 4) {
      rahmen(c, () => { c.fillStyle = "rgba(30,40,58,0.5)"; rrundeck(c, -26, 63, 52, 66, 5); c.fill(); polster(c, -25, 72, 50, 44, SITZ); polster(c, -26, 113, 52, 17, shade(SITZ, 0.08)); });
      buegel(c, 1); if (art < 3) gastVorn(c, GAESTE[art]); else { linie(c, [[-30, 104], [30, 104]], RAND, 6.4); linie(c, [[-30, 104], [30, 104]], "#C2D0DA", 3.4); }
      return;
    }
    if (art === 5) { const g = GAESTE[1]; for (const s of [-1, 1]) kreis(c, s * 19, 73, 6.6, g.fell, 2, "#2A130A"); }
    rahmen(c, () => {
      if (art === 5) { const g = GAESTE[1]; kreis(c, 0, 74, 18, senk(c, 56, 92, g.fell, 0.16, 0.2), 2.2, "#2A130A", 16); rrundeck(c, -18, 70, 36, 6, 3); c.fillStyle = "#22262E"; c.fill(); }
      else { c.fillStyle = "rgba(122,66,34,1)"; c.fillRect(-25, 68, 50, 11); c.strokeStyle = RAND; c.lineWidth = 1.8; c.strokeRect(-25, 68, 50, 11); linie(c, [[-22, 71.6], [22, 71.6]], "rgba(255,220,170,0.5)", 1.4); for (const x of [-8, 9]) linie(c, [[x, 69], [x, 78]], "rgba(40,16,6,0.6)", 1.4); }
      polster(c, -25, 79, 50, 50, shade(SITZ, -0.06)); for (const x of [-15, 15]) kreis(c, x, 92, 2, shade(SITZ, 0.3), 1, "#5A0E18");
    });
    buegel(c, -1);
    for (const s of [-1, 1]) { kasten(c, s * 30 - 2.6, 126, 5.2, 9, "#6E808E", 1.8, RAND); }
  });
}
const TEMPO = 25, ABSTAND = 430, ANZAHL = 7, LAENGE = ABSTAND * ANZAHL, OBEN = -1000;
/** Reihenfolge der Sessel: links bergauf, rechts talwärts. */
const FOLGE = [[0, 3, 1, 0, 3, 2, 1], [4, 5, 4, 4, 5, 4, 4]] as const;
/** Alle sichtbaren Sessel: Ort am Seil, Art, Schwung. Hängt nur an der Uhr. */
function jeder(L: LebenBild, f: (x: number, y: number, art: number, schwung: number) => void): void {
  for (const s of [0, 1]) for (let i = 0; i < ANZAHL; i++) {
    const weg = mod(i * ABSTAND + s * 190 + 96 + L.t * TEMPO, LAENGE), y = s ? OBEN + weg : OBEN + LAENGE - weg;
    if (y < L.A.y0 - 190 || y > L.A.y1 + 30) continue;
    f(SEIL[s], y, FOLGE[s][i], Math.sin(L.t * 1.3 + i * 2.1 + s) * 0.028);
  }
}

/** Schatten der Sessel auf dem Schnee, Glitzern, das im Sonnenlicht wandert. */
export function sesselBoden(L: LebenBild): void {
  const c = L.c;
  jeder(L, (x, y) => { fleck(c, "#4E5E8C", x + 44, y + 128, 46, 42, 0.4); fleck(c, "#4E5E8C", x + 42, y + 60, 12, 46, 0.2); });
  for (let i = 0; i < 26; i++) { const r = wuerfel(i * 29 + 11), z = L.t / (2.2 + r() * 2) + r() * 9, n = Math.floor(z), q = z - n, w = wuerfel(i * 311 + n * 7), x = -200 + w() * 2000, y = -120 + w() * 1140, a = Math.sin(q * 3.14); if (x < L.A.x0 || x > L.A.x1 || y < L.A.y0 || y > L.A.y1) continue; fleck(c, "#FFFFFF", x, y, 12 * a, 12 * a, 0.7); stern(c, x, y, 2 + 3 * a, alpha("#FFFFFF", a)); }
}
/** Seile, Sessel und die Querträger darüber; dazu ein paar Flocken. */
export function sesselOben(L: LebenBild): void {
  const c = L.c; c.lineCap = "butt";
  for (const x of SEIL) { const y0 = L.A.y0 - 10, y1 = L.A.y1 + 10; linie(c, [[x, y0], [x, y1]], "#15181E", 6.6); linie(c, [[x - 0.8, y0], [x - 0.8, y1]], "#4A515C", 3.2); linie(c, [[x - 1.6, y0], [x - 1.6, y1]], "#98A2B0", 1); }
  jeder(L, (x, y, art, schwung) => { const s = sessel(art); c.save(); c.translate(x, y); c.rotate(schwung); c.drawImage(s.cv, -s.ox, -s.oy, s.w, s.h); c.restore(); });
  const b = hole("querbalken", 250, 72, 125, 18, querbalken);
  for (const y of TRAEGER) if (y + 60 > L.A.y0 && y - 20 < L.A.y1) c.drawImage(b.cv, MITTE - b.ox, y - b.oy, b.w, b.h);
  for (const [i, y] of TRAEGER.entries()) { const an = Math.max(0, Math.sin(L.t * 2.2 + i * 1.4)); fleck(c, "#6CFF7A", MITTE - 40, y + HOCH * 0.44, 15, 15, 0.7 * an); }
  flocken(L);
}
/** Leichter Schneefall, auf dem hellen Schnee mit zartem blauem Rand. */
function flocken(L: LebenBild): void {
  const b = L.A.x1 - L.A.x0, h = L.A.y1 - L.A.y0;
  for (let i = 0; i < 30; i++) { const r = wuerfel(i * 7 + 2), s = 0.5 + r() * 0.8, x = L.A.x0 + mod(r() * b + L.t * 15 * s + Math.sin(L.t * 0.7 + i) * 22, b), y = L.A.y0 + mod(r() * h + L.t * 34 * s, h); fleck(L.c, "#8FA4D0", x + 0.8, y + 1.3, 4.8 * s, 4.8 * s, 0.5); fleck(L.c, "#FFFFFF", x, y, 4.2 * s, 4.2 * s, 1); }
}

// ---------- Hindernisse ----------

/** Schneekanone: gelbes Rohr mit blauem Lüfterring auf einem Fahrgestell, vorne stiebt Schnee heraus. */
export function schneekanone(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const D = "#1C2230", GELB = "#FFC62E", BLAU = "#2F7FD8"; c.save(); c.translate(x, y + r * 0.1);
  bodenSchatten(c, r * 0.2, r * 0.8, r * 1.5, r * 0.5, 0.42, SCHATTEN); schneeball(c, -r * 0.62, r * 0.86, r * 0.36, rnd); schneeball(c, r * 0.72, r * 0.9, r * 0.32, rnd);
  // Fahrgestell: Querrohr, zwei Räder, Deichsel, Ständer
  linie(c, [[-r * 0.1, r * 0.72], [-r * 1.1, r * 0.92]], D, r * 0.17); linie(c, [[-r * 0.1, r * 0.72], [-r * 1.1, r * 0.92]], "#8C98AC", r * 0.09);
  for (const s of [-1, 1]) { const X = s * r * 0.56 + r * 0.06; kreis(c, X, r * 0.74, r * 0.27, "#2A2D36", r * 0.06, D); kreis(c, X, r * 0.74, r * 0.14, "#B9C4D4", r * 0.04, D); kreis(c, X, r * 0.74, r * 0.05, "#5A6478"); }
  kasten(c, -r * 0.62, r * 0.5, r * 1.3, r * 0.16, senk(c, r * 0.5, r * 0.66, BLAU, 0.24, 0.24), r * 0.055, D);
  fuell(c, [[-r * 0.3, r * 0.52], [-r * 0.14, -r * 0.16], [r * 0.24, -r * 0.16], [r * 0.38, r * 0.52]], walze(c, -r * 0.3, r * 0.38, "#4E6FA8", 0.26, 0.34), r * 0.055, D); linie(c, [[-r * 0.16, r * 0.2], [r * 0.28, r * 0.2]], "rgba(255,255,255,0.35)", r * 0.05);
  // Steuerkasten mit Knöpfen
  kasten(c, r * 0.4, r * 0.08, r * 0.42, r * 0.44, senk(c, r * 0.08, r * 0.52, "#C4CEDC", 0.2, 0.18), r * 0.05, D); for (const [a, f] of [[0.5, "#4FDC5A"], [0.63, "#FF5A46"]] as const) kreis(c, r * a, r * 0.2, r * 0.05, f, r * 0.02, D); for (const b of [0.32, 0.4]) linie(c, [[r * 0.47, r * b], [r * 0.75, r * b]], "#7C889C", r * 0.03);
  // Rohr, nach links oben gerichtet
  c.save(); c.translate(r * 0.06, -r * 0.34); c.rotate(0.36); c.lineCap = "round";
  const L0 = -r * 0.86, L1 = r * 0.72, H = r * 0.46;
  c.beginPath(); c.moveTo(L0, -H); c.lineTo(L1 - r * 0.2, -H * 0.9); c.quadraticCurveTo(L1 + r * 0.06, 0, L1 - r * 0.2, H * 0.9); c.lineTo(L0, H); c.closePath(); c.fillStyle = senk(c, -H, H, GELB, 0.3, 0.3); c.fill(); c.strokeStyle = D; c.lineWidth = r * 0.07; c.stroke();
  linie(c, [[L0 + r * 0.26, -H * 0.62], [L1 - r * 0.3, -H * 0.56]], "rgba(255,255,255,0.7)", r * 0.09); for (const q of [0.02, 0.34]) linie(c, [[q * r, -H * 0.9], [q * r + r * 0.05, 0], [q * r, H * 0.9]], "rgba(120,70,0,0.5)", r * 0.045);
  for (const s of [-1, 1]) linie(c, [[-r * 0.3, s * H * 1.02], [r * 0.3, s * H * 0.97]], D, r * 0.05);
  kreis(c, r * 0.18, r * 0.02, r * 0.17, BLAU, r * 0.05, D); stern6(c, r * 0.18, r * 0.02, r * 0.11);
  // Mündung mit Lüfterflügeln und Düsenkranz
  oval(c, L0, 0, r * 0.25, H * 1.14); c.fillStyle = senk(c, -H, H, BLAU, 0.34, 0.28); c.fill(); c.strokeStyle = D; c.lineWidth = r * 0.07; c.stroke();
  oval(c, L0 - r * 0.02, 0, r * 0.165, H * 0.86); c.fillStyle = "#1E2A42"; c.fill(); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; c.beginPath(); c.moveTo(L0 - r * 0.02, 0); c.ellipse(L0 - r * 0.02, 0, r * 0.15, H * 0.8, 0, a, a + 0.55); c.closePath(); c.fillStyle = i % 2 ? "#8FA0BC" : "#C4D0E2"; c.fill(); } kreis(c, L0 - r * 0.02, 0, r * 0.05, GELB, r * 0.03, D, r * 0.12);
  for (let i = 0; i < 9; i++) { const a = i * 0.698; kreis(c, L0 + Math.cos(a) * r * 0.21, Math.sin(a) * H, r * 0.036, "#EAF4FF", r * 0.02, D); }
  c.restore();
  // Schneestaub vor der Mündung
  for (let i = 0; i < 22; i++) { const q = rnd(), w = -2.78 + (rnd() - 0.5) * (0.3 + q * 0.5), d = r * (1.02 + q * 0.72), X = Math.cos(w) * d + r * 0.06, Y = Math.sin(w) * d - r * 0.3, g = r * (0.04 + rnd() * 0.1) * (1.2 - q * 0.5); oval(c, X + 0.8, Y + 1.4, g, g); c.fillStyle = "rgba(120,140,190,0.4)"; c.fill(); oval(c, X, Y, g, g); c.fillStyle = "#FFFFFF"; c.fill(); }
  // Schneehaube und Schlauch
  rund(c, klecks(r * 0.3, -r * 0.72, r * 0.36, r * 0.13, rnd, 10, 0.24), 5); c.fillStyle = "#B9CBEA"; c.fill(); rund(c, klecks(r * 0.3, -r * 0.76, r * 0.34, r * 0.11, rnd, 10, 0.24), 5); c.fillStyle = "#FFFFFF"; c.fill();
  c.beginPath(); c.moveTo(r * 0.8, r * 0.42); c.bezierCurveTo(r * 1.2, r * 0.5, r * 0.9, r * 1.02, r * 1.42, r * 0.98); c.strokeStyle = D; c.lineWidth = r * 0.13; c.stroke(); c.strokeStyle = "#E8573C"; c.lineWidth = r * 0.07; c.stroke(); c.restore();
}
function stern6(c: Ctx, x: number, y: number, r: number): void { for (let i = 0; i < 3; i++) { const a = i * 1.0472; linie(c, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], "#FFFFFF", r * 0.26); } }

/** Holzständer, in dem vier Paar bunte Ski und ein Snowboard lehnen. */
export function skistaender(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const D = "#24140A", HOLZ = "#B87A42"; c.save(); c.translate(x, y); bodenSchatten(c, r * 0.24, r * 0.84, r * 1.5, r * 0.46, 0.42, SCHATTEN);
  // hintere Streben
  for (const s of [-1, 1]) { linie(c, [[s * r * 0.98, r * 0.56], [s * r * 0.9, -r * 0.5]], D, r * 0.2); linie(c, [[s * r * 0.98, r * 0.56], [s * r * 0.9, -r * 0.5]], shade(HOLZ, -0.28), r * 0.12); }
  // Ski: je zwei Latten mit gebogener Spitze
  const ski = (X: number, h: number, f: string, n: number, b: number): void => { c.save(); c.translate(X, r * 0.86); c.rotate(n); for (const s of [-1, 1]) { const o = s * b * 0.62; c.beginPath(); c.moveTo(o - b * 0.5, 0); c.lineTo(o - b * 0.5, -h + b); c.quadraticCurveTo(o - b * 0.5, -h - b * 0.9, o, -h - b * 0.9); c.quadraticCurveTo(o + b * 0.5, -h - b * 0.9, o + b * 0.5, -h + b); c.lineTo(o + b * 0.5, 0); c.closePath(); c.fillStyle = walze(c, o - b * 0.5, o + b * 0.5, f, 0.34, 0.3); c.fill(); c.strokeStyle = D; c.lineWidth = r * 0.045; c.stroke(); c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(o - b * 0.34, -h * 0.86, b * 0.68, r * 0.07); c.fillRect(o - b * 0.34, -h * 0.78, b * 0.68, r * 0.035); c.fillStyle = "#2E3340"; c.fillRect(o - b * 0.42, -h * 0.46, b * 0.84, r * 0.16); } c.restore(); };
  ski(-r * 0.66, r * 1.98, "#E8433A", -0.05, r * 0.15); ski(-r * 0.22, r * 2.2, "#2F8FE8", 0.03, r * 0.15); ski(r * 0.64, r * 2.04, "#FFB92E", 0.06, r * 0.15);
  // Snowboard
  c.save(); c.translate(r * 0.22, r * 0.84); c.rotate(-0.04); rrundeck(c, -r * 0.17, -r * 1.86, r * 0.34, r * 1.86, r * 0.17); c.fillStyle = walze(c, -r * 0.17, r * 0.17, "#7A4FE0", 0.34, 0.3); c.fill(); c.strokeStyle = D; c.lineWidth = r * 0.05; c.stroke(); fuell(c, [[-r * 0.1, -r * 1.5], [r * 0.06, -r * 1.62], [-r * 0.01, -r * 1.34], [r * 0.1, -r * 1.36], [-r * 0.07, -r * 1.02], [-r * 0.02, -r * 1.24], [-r * 0.11, -r * 1.22]], "#FFE23E", r * 0.02, D); c.restore();
  // Stöcke
  for (const [a, f] of [[-0.94, "#4FDC5A"], [0.9, "#FF6FB0"]] as const) { linie(c, [[a * r, r * 0.86], [a * r * 0.9, -r * 0.98]], D, r * 0.085); linie(c, [[a * r, r * 0.84], [a * r * 0.9, -r * 0.96]], "#C4CEDC", r * 0.045); linie(c, [[a * r * 0.91, -r * 0.8], [a * r * 0.9, -r * 1.04]], D, r * 0.15); linie(c, [[a * r * 0.91, -r * 0.8], [a * r * 0.9, -r * 1.02]], f, r * 0.095); oval(c, a * r * 0.99, r * 0.66, r * 0.1, r * 0.045); c.strokeStyle = f; c.lineWidth = r * 0.04; c.stroke(); }
  // Querbalken vor den Skiern, vordere Streben
  for (const [b, q] of [[-0.34, 0.2], [0.34, 0.2]] as const) { c.save(); c.translate(0, b * r); c.rotate((rnd() - 0.5) * 0.02); rrundeck(c, -r * 1.16, -q * r * 0.5, r * 2.32, q * r, r * 0.05); c.fillStyle = senk(c, -q * r * 0.5, q * r * 0.5, HOLZ, 0.24, 0.24); c.fill(); c.strokeStyle = D; c.lineWidth = r * 0.055; c.stroke(); for (let i = 0; i < 5; i++) { const X = -r + rnd() * r * 1.7; linie(c, [[X, (rnd() - 0.5) * r * 0.1], [X + r * 0.26, (rnd() - 0.5) * r * 0.1]], "rgba(70,34,10,0.4)", r * 0.02); } c.restore(); }
  for (const s of [-1, 1]) { linie(c, [[s * r * 1.1, r * 0.94], [s * r * 0.96, -r * 0.5]], D, r * 0.22); linie(c, [[s * r * 1.1, r * 0.92], [s * r * 0.96, -r * 0.48]], HOLZ, r * 0.13); linie(c, [[s * r * 1.08 - r * 0.03, r * 0.8], [s * r * 0.95 - r * 0.03, -r * 0.4]], "rgba(255,226,180,0.5)", r * 0.03); for (const b of [-0.34, 0.34]) niete(c, s * r * 1.02, b * r, r * 0.045, "#C9D2DE"); }
  // Schnee auf dem oberen Balken und am Fuß
  rund(c, klecks(-r * 0.1, -r * 0.47, r * 0.98, r * 0.085, rnd, 16, 0.3), 4); c.fillStyle = "#FFFFFF"; c.fill();
  const fuss = (d: number): Pkt[] => [[-r * 1.42, r * 1.02 + d], [-r * 1.16, r * 0.8 + d], [-r * 0.8, r * 0.86 + d], [-r * 0.4, r * 0.76 + d], [r * 0.06, r * 0.86 + d], [r * 0.5, r * 0.77 + d], [r * 0.86, r * 0.86 + d], [r * 1.2, r * 0.78 + d], [r * 1.44, r * 1.02 + d], [r * 1, r * 1.16 + d], [r * 0.2, r * 1.12 + d], [-r * 0.7, r * 1.18 + d]];
  weich(c, fuss(r * 0.07)); c.fillStyle = "#AFC1E4"; c.fill(); weich(c, fuss(0)); { const g = c.createLinearGradient(0, r * 0.76, 0, r * 1.18); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.5, "#F2F7FF"); g.addColorStop(1, "#CDDCF5"); c.fillStyle = g; c.fill(); } schneeball(c, -r * 1.3, r * 1.04, r * 0.17, rnd); schneeball(c, r * 1.16, r * 1.1, r * 0.2, rnd); c.restore();
}

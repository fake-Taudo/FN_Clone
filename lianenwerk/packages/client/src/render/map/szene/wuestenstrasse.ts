// Karte „Wüstenstraße“: dunkle Landstraße mit gelben Strichen im orangebraunen Sand, türkises Wasserloch, Kakteen,
// Sandsteinblöcke und ein halb versunkenes Luftschiff von Grauwerk. Warmes Licht, lange weiche Schatten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, linie, niete, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { gaensebluemchen, graesBueschel, stein } from "./laub";
import { alpha, baustein, bodenSchatten, klecks, ortSeed, oval, rund, schein, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, schilf, uferPunkte, wasser, type Wasserton } from "./wasser";
import { asphalt, reifenspur, wegAbstand } from "./wege";
import { abschnitte, treibsand, wegweiser } from "./wege2";
import { WESTERNTOR, dornbusch, felsblock, kaktus, knochen, kugelkaktus } from "./western";

const TROCKEN: [string, string, string] = ["#A07A24", "#CFA63A", "#F0D56C"], SCHATTEN = "#5A2A0A";
const LOCH: Wasserton = {
  tief: "#0B3E4C", mittel: "#12727C", hell: "#2FB9AE", schaum: "#D6FFF2", schatten: "#0A2C34",
  ufer: [[78, "#8A4A16", 0.2], [58, "#7C4214", 0.32], [38, "#6B3A16", 0.6], [20, "#8C5A2A", 0.95], [9, "#4E2C12", 1]],
};
const felsBild = (m: Maler, i: number): Bild => baustein(m, `fels-${i % 3}`, 62 * 4, 62 * 3.6, 62 * 1.8, 62 * 2.2, (c) => felsblock(c, 62, i % 3));

export function maleWuestenstrasse(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 81, G = gewaesserVon(def), dunkel = schattenKarte(def, rt, 0.3);
  sand(m, { stufen: ["#7E4312", "#A65E1C", "#C67C2A", "#DC973C", "#EBAD50", "#F6C468"], hell: "#FFE0A0", dunkel: "#7C4212" }, S, (x, y) => dunkel(x, y) + Math.max(0, Math.hypot((x - 800) / 1050, (y - 450) / 640) - 0.62) * 0.5);
  duenen(m, rt, S);
  wasser(m, G, LOCH, S, 0.16);
  const [w1, w2, w3] = rt.paths, ab = abschnitte(def, rt, "treibsand").map((a) => a.s);
  const frei: { p: typeof w1; von: number; bis: number }[] = []; let von = -16;
  for (const a of ab) { frei.push({ p: w1, von, bis: a.von - 0.7 }); von = a.bis + 0.7; } frei.push({ p: w1, von, bis: w1.length - 1.6 }, { p: w2, von: 1.8, bis: w2.length - 1.8 }, { p: w3, von: -16, bis: w3.length - 1.8 });
  asphalt(m, rt, { teer: "#5A4438", kante: "#6E3F1A", sand: "#D08A3C", linie: "#F0BE2C" }, S, frei);
  for (const { p, s } of abschnitte(def, rt, "treibsand")) treibsand(m, p, s.von, s.bis, "#DE9A40", S + s.von);
  reifenspur(m, 330, 560, 0.4, 170, 14); reifenspur(m, 1310, 330, -0.8, 130, -16); reifenspur(m, 640, 700, -1.2, 130, 18, 0.35);
  // Ufer: Schilf, runde Steine, Gras
  uferPunkte(G, 23).forEach(([x, y], i) => { const r = wuerfel(ortSeed(x, y, i)), w = r(); if (!sichtbar(m, x, y, 50) || wegAbstand(rt, x, y) < 56) return; if (w < 0.34) graesBueschel(c, x, y + 4, 18 + r() * 9, ["#5E8A22", "#93B936", "#D2DE5E"], r, 8); else if (w < 0.5) schilf(c, x, y + 6, 38 + r() * 8, ["#5E8A22", "#93B936", "#D2DE5E"], r); else if (w < 0.82) stein(c, x, y, 7 + r() * 9, "#C08A52", r); });
  // Streugut
  for (const p of freieStellen(def, rt, S + 1, 66, 82, 58)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.5) { bodenSchatten(c, p[0] + 9, p[1] + 2, 28, 9, 0.34, SCHATTEN); graesBueschel(c, p[0], p[1], 22 + r() * 13, TROCKEN, r, 9); if (r() > 0.4) graesBueschel(c, p[0] + 21, p[1] + 6, 15, TROCKEN, r, 6); }
    else if (w < 0.72) { stein(c, p[0], p[1], 8 + r() * 9, "#C27E40", r); stein(c, p[0] + 17, p[1] + 8, 4 + r() * 3, "#B87438", r); }
    else if (w < 0.8) { kugelkaktus(c, p[0], p[1], 13 + r() * 5, r); gaensebluemchen(c, p[0], p[1] - 13, 5, r, "#FFFFFF", "#F6B51E"); }
    else if (w < 0.86) knochen(c, p[0], p[1], r);
    else if (w < 0.93) dornbusch(c, p[0], p[1], 24 + r() * 8, r);
    else if (m.fein) for (let k = 0; k < 3; k++) { let a = r() * 6.28, x = p[0], y = p[1]; c.beginPath(); c.moveTo(x, y); for (let i = 0; i < 4; i++) { x += Math.cos(a) * 9; y += Math.sin(a) * 6; a += (r() - 0.5) * 1.4; c.lineTo(x, y); } c.strokeStyle = alpha("#6B3610", 0.55); c.lineWidth = 1.6; c.stroke(); }
  }
  const d = def.deko.find((q) => q.typ === "luftschiffwrack"); if (d) luftschiffwrack(m, d.position[0] * CELL, d.position[1] * CELL);
  // Kakteen und Felsen am Rand
  const ps = pflanzen(def, rt, S, 96, (x, y, z, n) => (n > 0.56 || z > 0.6 ? { art: "fels", s: 0.7 + z * 0.4 } : { art: z > 0.3 ? "kaktus" : "gras", s: 0.8 + z * 0.5 }), 40, 104);
  for (const p of ps) {
    if (!sichtbar(m, p.x, p.y, 180)) continue; const r = wuerfel(ortSeed(p.x, p.y, 3));
    if (p.art === "fels") { setze(m, felsBild(m, Math.floor(p.v * 3)), p.x, p.y, p.s, p.spiegel); graesBueschel(c, p.x - 34, p.y + 46, 26, TROCKEN, r, 9); }
    else if (p.art === "kaktus") kaktus(c, p.x, p.y, 50 + p.v * 26, r); else { graesBueschel(c, p.x, p.y, 34, TROCKEN, r, 11); stein(c, p.x + 30, p.y + 8, 13, "#C27E40", r); }
  }
  for (const [x, y, h] of [[300, 318, 52], [1010, 268, 56], [1290, 480, 48], [560, 540, 46], [330, 800, 60], [1140, 790, 56]] as const) if (wegAbstand(rt, x, y) > 60 && !def.hindernisse.some((o) => Math.hypot(o.position[0] * CELL - x, o.position[1] * CELL - y) < o.radius * CELL + 34)) kaktus(c, x, y, h, wuerfel(x));
  wegweiser(m, def, rt, "#7A4A24", "#E9A23B");
  maleTore(m, rt, WESTERNTOR);
}

/** Lange, flache Dünenkämme mit Licht- und Schattenseite. */
function duenen(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, r = wuerfel(S + 9);
  for (let i = 0; i < 40; i++) {
    const x = -700 + r() * 3000, y = -500 + r() * 1900, l = 110 + r() * 190, h = 10 + r() * 16, a = (r() - 0.5) * 0.5; if (!sichtbar(m, x, y, l + 40)) continue;
    c.save(); c.translate(x, y); c.rotate(a);
    const P: Pkt[] = [[-l, 0], [-l * 0.5, -h * 0.9], [0, -h], [l * 0.5, -h * 0.6], [l, 4], [l * 0.4, h * 0.5], [-l * 0.3, h * 0.45]];
    weich(c, P); const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, alpha("#FFD98C", 0.42)); g.addColorStop(0.4, alpha("#E8A04A", 0.12)); g.addColorStop(1, alpha("#8A4812", 0)); c.fillStyle = g; c.fill();
    c.beginPath(); c.moveTo(-l, 0); c.bezierCurveTo(-l * 0.5, -h * 1.2, l * 0.4, -h * 1.1, l, 4); c.strokeStyle = alpha("#FFE7AE", 0.5); c.lineWidth = 2.4; c.stroke(); c.restore();
  }
}

/** Gestrandetes Luftschiff: Spanten, Längsgurte, Fetzen der Hülle, Leitwerk und Gondel, vorn vom Sand verschluckt. */
export interface Wrackton { huelle: string; streifen: string; wehe: [string, string, string]; schatten: string; gras: [string, string, string]; stein: string }
const WUESTENWRACK: Wrackton = { huelle: "#C9BDA6", streifen: "#B5553C", wehe: ["#F3BC62", "#DE9A40", "#C67C2A"], schatten: SCHATTEN, gras: TROCKEN, stein: "#C27E40" };
export function luftschiffwrack(m: Maler, x: number, y: number, T = WUESTENWRACK, g = 1): void {
  const c = m.c, r = wuerfel(23), ST = "#8E8A92", H = T.huelle;
  c.save(); c.translate(x, y); c.scale(g, g); c.rotate(-0.06);
  bodenSchatten(c, 26, 58, 190, 52, 0.55, T.schatten);
  // Leitwerk hinten
  for (const p of [[[92, -44], [150, -98], [158, -52], [128, -18]], [[100, 18], [156, 44], [152, 66], [96, 44]]] as Pkt[][]) { fuell(c, p, senk(c, p[1][1], p[3][1], "#9A5A48", 0.2, 0.3), 2.8); linie(c, [p[0], p[2]], "rgba(30,16,10,0.6)", 2); }
  const huelle: Pkt[] = [[-138, 26], [-124, -14], [-86, -52], [-30, -74], [40, -72], [100, -50], [136, -18], [140, 12], [120, 44], [40, 58], [-60, 58], [-124, 48]];
  weich(c, huelle); c.fillStyle = "#3B2418"; c.fill(); c.strokeStyle = K; c.lineWidth = 3.4; c.stroke();
  c.save(); weich(c, huelle); c.clip(); schein(c, -10, 30, 150, "#A8622A", 0.6);
  const spant = (X: number, h: number, w: number, d: number) => { c.beginPath(); c.ellipse(X, 14, w, h, 0, 3.0, 6.4); c.strokeStyle = K; c.lineWidth = d + 3.4; c.stroke(); c.strokeStyle = ST; c.lineWidth = d; c.stroke(); c.strokeStyle = shade(ST, 0.5); c.lineWidth = d * 0.3; c.stroke(); };
  for (const [X, h] of [[-104, 58], [-72, 74], [-38, 86], [-2, 90], [34, 88], [70, 76], [102, 58]] as const) spant(X, h, 17, 5);
  for (const [a, b, d] of [[-66, -40, -44], [-38, -14, -20], [-4, 16, 10]] as const) { for (const [w, f] of [[7, K], [4, ST], [1.4, shade(ST, 0.5)]] as const) { c.beginPath(); c.moveTo(-134, b + 14); c.quadraticCurveTo(0, a - 14, 138, d); c.strokeStyle = f; c.lineWidth = w; c.stroke(); } }
  // Reste der Hülle: Bahnen mit gezacktem Rand
  const bahn = (x0: number, x1: number, tief: number, f: string) => { const P: Pkt[] = [[x0, -100], [x1, -100]]; for (let i = 0; i <= 6; i++) P.push([x1 + ((x0 - x1) * i) / 6 + (r() - 0.5) * 6, tief + (r() - 0.5) * 30]); fuell(c, P, senk(c, -80, tief, f, 0.16, 0.26), 2.2); for (let i = 1; i < 3; i++) linie(c, [[x0 + ((x1 - x0) * i) / 3, -90], [x0 + ((x1 - x0) * i) / 3, tief - 22]], "rgba(70,46,26,0.4)", 1.6); };
  bahn(-140, -100, 30, shade(H, -0.08)); bahn(-102, -70, 6, H); bahn(-70, -38, -36, T.streifen); bahn(34, 72, -8, H); bahn(72, 104, 24, T.streifen); bahn(104, 146, 40, H);
  c.restore(); weich(c, huelle); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
  c.strokeStyle = "rgba(255,240,206,0.65)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-118, -20); c.quadraticCurveTo(-70, -66, -30, -70); c.stroke();
  for (let i = 0; i < 9; i++) niete(c, -132 + i * 4.2, 14 - i * 6.6, 1.8, "#D9D2C4");
  // Abgerissene Gondel
  c.save(); c.translate(-30, 52); c.rotate(0.12); kasten(c, -36, -12, 72, 26, senk(c, -12, 14, "#7A5238", 0.24, 0.3), 2.6); for (let i = 0; i < 3; i++) { kasten(c, -28 + i * 21, -7, 14, 11, i === 1 ? "#20160F" : "#7FB4BE", 2); if (i !== 1) linie(c, [[-26 + i * 21, 2], [-20 + i * 21, -5]], "rgba(255,255,255,0.6)", 2); } linie(c, [[-36, 8], [36, 8]], "#E0A43C", 2.6); c.restore();
  // Sandwehen davor
  for (const [a, b, w, h] of [[-104, 60, 70, 20], [-10, 74, 104, 18], [92, 62, 74, 20], [-140, 40, 34, 16]] as const) { weich(c, klecks(a, b, w, h, r, 12, 0.14)); const g = c.createLinearGradient(0, b - h, 0, b + h); g.addColorStop(0, T.wehe[0]); g.addColorStop(0.5, T.wehe[1]); g.addColorStop(1, alpha(T.wehe[2], 0)); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#FFE7AE", 0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(a - w * 0.8, b - h * 0.4); c.quadraticCurveTo(a, b - h * 1.25, a + w * 0.8, b - h * 0.4); c.stroke(); }
  c.restore();
  graesBueschel(c, x - 128 * g, y + 84 * g, 26, T.gras, r, 9); graesBueschel(c, x + 60 * g, y + 92 * g, 24, T.gras, r, 9); stein(c, x + 118 * g, y + 80 * g, 15, T.stein, r); stein(c, x + 10, y + 92 * g, 10, T.stein, r);
}
export { malePflanzen, oval, rund, zug };
export type { Ctx };

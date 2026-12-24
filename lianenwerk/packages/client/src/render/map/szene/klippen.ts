// Karte „Sturmklippen-Leuchtturm“: Küstenwiese auf Felsen, tiefe See mit Schaum an den Klippen, Leuchtturm, Wrack, Stege.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { nassBei } from "./bachlauf";
import { K, fuell, kasten, kreis, lampe, linie, senk, walze } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { pfaehle, wrack } from "./lagune";
import { BUSCH_R, buschBild, gaensebluemchen, graesBueschel, stein, type Laubton } from "./laub";
import { alpha, bodenSchatten, klecks, ortSeed, oval, rund, schein, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, uferPunkte, wasser, type Wasserton } from "./wasser";
import { bohlen, pfad, wegAbstand, wegGras } from "./wege";
import { abschnitte, wegweiser } from "./wege2";

const SEE: Wasserton = {
  tief: "#0F3F78", mittel: "#1C68AE", hell: "#4FB0E0", schaum: "#F2FBFF", schatten: "#0A2448",
  ufer: [[54, "#3E5A2C", 0.24], [30, "#4A4A48", 0.7], [16, "#6E7378", 0.95], [8, "#33404E", 1]],
};
const KG: [string, string, string] = ["#4F8A3E", "#86B24E", "#CFDD84"], FELS = "#8C95A0";
const HEIDE: Laubton = { tief: "#24452E", dunkel: "#3A6B3C", mittel: "#5E9148", hell: "#8FB957", licht: "#D2E57E" };
const HEIDE2: Laubton = { tief: "#5A2A58", dunkel: "#84407E", mittel: "#AE5FA2", hell: "#D488C2", licht: "#F8C4E4" };
export const KLIPPENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => { if (i % 2) stein(m.c, x, y, 40 + z * 16, FELS, wuerfel(ortSeed(x, y)), "#7DAE4A"); else setzePflanze(m, buschBild(m, "heide", HEIDE, i % 4, false), BUSCH_R, x, y, 0.76 + z * 0.2, z > 0.5, "#182A26"); };

export function maleKlippen(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 111, G = gewaesserVon(def), nass = nassBei(G);
  wiese(m, { stufen: ["#3B5E3C", "#567E48", "#749C52", "#93B65E", "#B2CC6E", "#CFDF88"], hell: "#EAF2A8", dunkel: "#436A3C" }, S, schattenKarte(def, rt, 0.4));
  pfad(m, rt, "#D6BE94", "#7A664A", S); wegGras(m, rt, KG, S, 38, 0.5, 14);
  wasser(m, G, SEE, S, 0.26);
  klippenrand(m, rt, G, S);
  for (const { p, s } of abschnitte(def, rt, "steg")) { pfaehle(m, p, s.von, s.bis, "#6E5238"); bohlen(m, p, s.von, s.bis, "#A57A4E", S + s.von); }
  for (const p of freieStellen(def, rt, S + 1, 62, 74, 62)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60) || nass(p[0] + 26, p[1]) || nass(p[0], p[1] + 26)) continue;
    if (w < 0.34) { stein(c, p[0], p[1], 11 + r() * 13, FELS, r, "#86B24E"); stein(c, p[0] + 21, p[1] + 9, 6 + r() * 5, FELS, r); graesBueschel(c, p[0] - 12, p[1] + 12, 14, KG, r, 6); }
    else if (w < 0.68) graesBueschel(c, p[0], p[1], 19 + r() * 11, KG, r, 9);
    else for (let i = 0; i < 4; i++) gaensebluemchen(c, p[0] + (r() - 0.5) * 44, p[1] + (r() - 0.5) * 30, 4.6 + r() * 2, r, w < 0.84 ? "#F3A6D2" : "#FFFFFF", "#F6B51E");
  }
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "wrack") wrack(m, x, y); else if (d.typ === "leuchtturm") leuchtturm(m, x, y); }
  wegweiser(m, def, rt, "#6E5238", "#D8553E");
  const ps = pflanzen(def, rt, S, 80, (x, y, z, n) => (nass(x, y) || nass(x + 60, y) || nass(x, y + 60) || nass(x - 60, y) ? null : n > 0.55 ? { art: "fels", s: 0.8 + z * 0.6 } : { art: z > 0.6 ? "lila" : "gruen", s: 0.62 + z * 0.4 }), 40, 100);
  malePflanzen(m, ps.filter((p) => p.art !== "fels"), (p) => ({ b: buschBild(m, p.art === "lila" ? "heide2" : "heide", p.art === "lila" ? HEIDE2 : HEIDE, Math.floor(p.v * 4), false), r: BUSCH_R }), "#182A26", 0.42);
  for (const p of ps) if (p.art === "fels" && sichtbar(m, p.x, p.y, 90)) { const r = wuerfel(ortSeed(p.x, p.y, 4)); stein(c, p.x, p.y, 40 * p.s, FELS, r, "#7DAE4A"); stein(c, p.x + 40 * p.s, p.y + 18, 17 * p.s, FELS, r); }
  maleTore(m, rt, KLIPPENTOR);
}

/** Klippen: kantige Felsen an jedem Ufer, davor unregelmäßiger Schaum. An kleinen Tümpeln sind die Steine kleiner. */
function klippenrand(m: Maler, rt: MapRuntime, G: Pkt[][], S: number): void {
  const c = m.c, orte = G.flatMap((g, j) => uferPunkte([g], j === 0 || j === 3 ? 25 : 21).map((p, i) => ({ p, i, g: j === 0 || j === 3 ? 1 : 0.56 }))).sort((a, b) => a.p[1] - b.p[1]);
  const da = orte.map((o) => { const r = wuerfel(ortSeed(o.p[0], o.p[1], o.i + S)), R = (15 + r() * 13) * o.g; return { ...o, r, R, w: r() }; }).filter((o) => sichtbar(m, o.p[0], o.p[1], 70) && wegAbstand(rt, o.p[0], o.p[1]) > 52 + o.R * 0.5);
  for (const [q, a] of [[1.62, 0.26], [1.3, 0.85]] as const) for (const { p: [x, y], R, i } of da) { const r = wuerfel(ortSeed(x, y, i + 900)); rund(c, klecks(x + 2, y + R * 0.42, R * q, R * q * 0.72, r, 12, 0.24), 7); c.fillStyle = alpha("#F2FBFF", a); c.fill(); }
  for (const { p: [x, y], r, R, w, g } of da) { if (w < 0.9) stein(c, x, y, R, shade(FELS, (r() - 0.5) * 0.18), r, w < 0.4 ? "#7DAE4A" : undefined); if (w > 0.7) graesBueschel(c, x - R * 0.6, y - R * 0.3, 16 * g, KG, r, 6); }
}

/** Höhe der Lampe über der Kartenposition (die Kartenebene zeichnet dort Schein und Strahl). */
export const LAMPENHOEHE = 134;
/** Rot-weißer Leuchtturm mit Galerie, Laterne und Wärterhaus auf seinem Felsen. */
function leuchtturm(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(7);
  c.save(); c.translate(x, y); bodenSchatten(c, 18, 28, 86, 30, 0.55, "#0A1E3A");
  for (const [a, b, s] of [[-46, 6, 20], [44, 10, 22], [-20, 24, 18], [18, 28, 20]] as const) stein(c, a, b, s, FELS, r, "#7DAE4A");
  // Wärterhaus
  kasten(c, 20, -22, 46, 36, senk(c, -22, 14, "#F0E6D2", 0.1, 0.2), 2.4); fuell(c, [[14, -20], [26, -42], [60, -42], [72, -20]], senk(c, -42, -20, "#C8452F", 0.2, 0.25), 2.4); kasten(c, 48, -12, 11, 12, "#FFC45A", 1.8); kasten(c, 30, -10, 11, 24, "#5C3A24", 1.8);
  // Turm
  const b = (h: number) => 27 - h * 0.085, H = 122; const form: Pkt[] = [[-b(0), 14], [-b(H), 14 - H], [b(H), 14 - H], [b(0), 14]];
  fuell(c, form, walze(c, -26, 26, "#F6F0E4", 0.2, 0.3), 3); c.save(); c.beginPath(); form.forEach(([a, q], i) => (i ? c.lineTo(a, q) : c.moveTo(a, q))); c.clip();
  for (let i = 0; i < 3; i++) { const Y = -8 - i * 42; c.beginPath(); c.moveTo(-30, Y); c.quadraticCurveTo(0, Y + 8, 30, Y); c.lineTo(30, Y - 20); c.quadraticCurveTo(0, Y - 12, -30, Y - 20); c.closePath(); c.fillStyle = walze(c, -26, 26, "#DB3B2C", 0.3, 0.4); c.fill(); c.strokeStyle = "rgba(60,14,10,0.7)"; c.lineWidth = 1.6; c.stroke(); }
  c.restore(); linie(c, form.concat([form[0]]), K, 3); fuell(c, [[-9, 16], [-9, -6], [0, -14], [9, -6], [9, 16]], "#5C3A24", 2.2); kreis(c, 5, 5, 1.6, "#FFE08A"); for (const Y of [-44, -82]) { kasten(c, -4.5, Y, 9, 13, "#FFC45A", 2); linie(c, [[0, Y], [0, Y + 13]], K, 1.4); }
  // Galerie und Laterne
  kasten(c, -25, -112, 50, 8, senk(c, -112, -104, "#4A5260", 0.4, 0.2), 2.4); for (let i = -3; i <= 3; i++) linie(c, [[i * 7.6, -112], [i * 7.6, -124]], K, 2); linie(c, [[-25, -124], [25, -124]], K, 3); linie(c, [[-24, -124.6], [24, -124.6]], "#A9B4C6", 1.4);
  schein(c, 0, -LAMPENHOEHE, 70, "#FFE066", 0.55); kasten(c, -13, -152, 26, 40, "#FFE99A", 2.4); lampe(c, 0, -LAMPENHOEHE, 8, "#FFC93A", 5); for (const X of [-6, 6]) linie(c, [[X, -152], [X, -112]], K, 1.8);
  fuell(c, [[-19, -150], [-10, -168], [10, -168], [19, -150]], senk(c, -168, -150, "#DB3B2C", 0.24, 0.24), 2.6); kreis(c, 0, -171, 4.6, "#F2C14E", 2); linie(c, [[0, -175], [0, -186]], K, 2.4);
  c.restore();
}
export type { Ctx }; export { klecks, rund };

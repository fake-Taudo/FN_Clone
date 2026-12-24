// Karte „Mangroven-Delta“: drei Wasserarme im Abendlicht, Bäume auf Stelzwurzeln, Stege, ein Haus auf Pfählen.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { nassBei } from "./bachlauf";
import { bretter, fenster, fuell, kasten, lampe, linie, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { gewaechs, type Rohr } from "./holz";
import { pfaehle } from "./lagune";
import { blattrose, graesBueschel, stein, type Laubton } from "./laub";
import { alpha, baustein, bodenSchatten, ortSeed, oval, setze, shade, sichtbar, wuerfel, type Bild, type Maler, type Pkt } from "./malkasten";
import { DSCHUNGEL2, MANGROVE, farnBild } from "./tropen";
import { bachsteine, gewaesserVon, mittellinie, schilf, seerose, uferPunkte, wasser, type Wasserton } from "./wasser";
import { bohlen, pfad, wegAbstand, wegGras } from "./wege";
import { abschnitte, wegweiser } from "./wege2";

const DELTA: Wasserton = {
  tief: "#14607E", mittel: "#1E8C9E", hell: "#58C6B8", schaum: "#FFE7C2", schatten: "#0A3A46",
  ufer: [[60, "#3A4A1C", 0.22], [42, "#5A4424", 0.5], [24, "#7E5E34", 0.95], [12, "#4A3420", 1]],
};
const MG: [string, string, string] = ["#4C8A2C", "#86B53C", "#D2DE6A"];
const ABENDLAUB: Laubton = { tief: "#3E4A18", dunkel: "#6A7A20", mittel: "#9CA92C", hell: "#CFC93E", licht: "#FFEB7A" };
export const MANGROVE_R = 88;

/** Mangrove: Krone aus drei Büscheln auf gebogenen Stelzwurzeln. */
export function mangroveBild(m: Maler, v: number): Bild {
  const R = MANGROVE_R;
  return baustein(m, `mangrove-${v}`, R * 3, R * 3.4, R * 1.5, R * 2.3, (c) => {
    const r = wuerfel(v * 53 + 7), W = (x0: number, x1: number, x2: number, y2: number, b: number): Rohr => ({ p: [x0, -46, x1, -44, x2, -18, x2 * 1.12, y2], b, spitz: b * 0.34 });
    gewaechs(c, [W(-6, -40, -64, 8, 13), W(6, 38, 62, 10, 13), W(-4, -26, -34, 22, 13), W(4, 24, 32, 24, 13), W(0, -6, -6, 28, 14), W(-8, -56, -88, -4, 10), W(8, 54, 86, -2, 10)], (k) => { k.beginPath(); k.moveTo(-13, -36); k.quadraticCurveTo(-8, -70, -11, -104); k.lineTo(12, -104); k.quadraticCurveTo(8, -70, 14, -36); k.closePath(); }, { grund: "#8A6A4A", kontur: "#2E1C10", licht: "#DDB98A", furche: "#4A3220" }, -90, 90, r, m.fein, 2.6, 4);
    const t = v === 2 ? ABENDLAUB : MANGROVE; for (const [x, y, s, l] of [[-46, -108, 0.62, -0.1], [46, -112, 0.62, -0.06], [0, -98, 0.6, -0.04], [-2, -146, 0.72, 0.1]] as const) blattrose(c, x, y, R * s, t, r, false, l);
  }, 1.1);
}
export const MANGROVENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, mangroveBild(m, i % 3), MANGROVE_R, x, y + 60, 0.74 + z * 0.2, z > 0.5, "#10281C", 0.4);

export function maleMangroven(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 71, G = gewaesserVon(def), nass = nassBei(G);
  wiese(m, { stufen: ["#33521A", "#567A22", "#7E9E2C", "#A5BC38", "#C8D048", "#E6DF64"], hell: "#FFF29A", dunkel: "#4A661A" }, S, schattenKarte(def, rt, 0.42));
  pfad(m, rt, "#D9A868", "#6E4A28", S);
  wegGras(m, rt, MG, S, 38, 0.6, 15);
  wasser(m, G, DELTA, S, 0.24);
  for (const g of G) bachsteine(m, mittellinie(g, 1), "#A59A7E", "#FFE7C2", S, (x, y) => wegAbstand(rt, x, y) > 70 && Math.abs(y - 450) > 330, 0.4);
  // Ufer: Wurzelbögen, Schilf, Gras, Seerosen
  uferPunkte(G, 24).forEach(([x, y], i) => {
    const r = wuerfel(ortSeed(x, y, i)), w = r(); if (!sichtbar(m, x, y, 60) || wegAbstand(rt, x, y) < 62) return;
    if (w < 0.34) graesBueschel(c, x, y + 4, 16 + r() * 9, MG, r, 7); else if (w < 0.46) schilf(c, x, y + 6, 40 + r() * 10, MG, r); else if (w < 0.6) atemwurzeln(c, x, y, r); else if (w < 0.7) stein(c, x, y, 7 + r() * 8, "#94896C", r, "#8DB03A");
  });
  for (let i = 0; i < 70; i++) { const r = wuerfel(i * 9 + S), x = r() * 1600, y = r() * 900, q = 12 + r() * 10; if (nass(x, y) && nass(x + 24, y) && nass(x - 24, y) && wegAbstand(rt, x, y) > 72 && sichtbar(m, x, y, 30)) seerose(c, x, y, q, r, "#5C9A34", i % 3 ? "#FFB3D1" : "#FFF0C2"); }
  for (const { p, s } of abschnitte(def, rt, "steg")) { pfaehle(m, p, s.von, s.bis, "#6E4A2E"); bohlen(m, p, s.von, s.bis, "#A8703E", S + s.von); }
  for (const p of freieStellen(def, rt, S + 1, 60, 78, 64)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60) || nass(p[0] + 26, p[1]) || nass(p[0] - 26, p[1])) continue;
    if (w < 0.36) setze(m, farnBild(m, "m", w < 0.18 ? DSCHUNGEL2 : MANGROVE, Math.floor(r() * 3)), p[0], p[1], 0.44 + r() * 0.22, r() > 0.5); else if (w < 0.72) graesBueschel(c, p[0], p[1], 18 + r() * 10, MG, r, 8); else if (w < 0.86) stein(c, p[0], p[1], 8 + r() * 8, "#94896C", r, "#8DB03A"); else atemwurzeln(c, p[0], p[1], r);
  }
  const h = def.deko.find((d) => d.typ === "stelzenhaus"); if (h) stelzenhaus(m, h.position[0] * CELL, h.position[1] * CELL);
  wegweiser(m, def, rt, "#6E4A2E", "#E07A4E");
  const ps = pflanzen(def, rt, S, 92, (x, y, z) => (nass(x, y + 40) || nass(x, y) || nass(x - 40, y + 40) || nass(x + 40, y + 40) ? null : { art: z > 0.72 ? "2" : z > 0.36 ? "1" : "0", s: 0.76 + z * 0.24 }), 60, 110, 30, 150);
  malePflanzen(m, ps, (p) => ({ b: mangroveBild(m, +p.art), r: MANGROVE_R }), "#10281C", 0.42);
  maleTore(m, rt, MANGROVENTOR);
}

/** Atemwurzeln ragen als kleine Zapfen aus dem Schlamm. */
function atemwurzeln(c: Ctx, x: number, y: number, r: () => number): void {
  oval(c, x + 2, y + 3, 24, 9); c.fillStyle = "rgba(60,40,18,0.35)"; c.fill();
  for (let i = 0; i < 7; i++) { const X = x + (r() - 0.5) * 38, Y = y + (r() - 0.5) * 12, h = 10 + r() * 13, w = 2.6 + r() * 1.4; fuell(c, [[X - w, Y], [X - w * 0.4, Y - h], [X + w * 0.5, Y - h], [X + w, Y]], senk(c, Y - h, Y, "#8A6A4A", 0.3, 0.3), 1.5, "#2E1C10"); }
}

/** Haus auf Pfählen mit Netz, Laterne und kleinem Vordach. */
function stelzenhaus(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(19);
  bodenSchatten(c, x + 14, y + 74, 124, 42, 0.5, "#10281C");
  for (const X of [-62, -22, 22, 62]) { kasten(c, x + X - 6, y + 26, 12, 56, senk(c, y + 26, y + 82, "#7A5232", 0.1, 0.4), 2.2); }
  linie(c, [[x - 62, y + 74], [x - 22, y + 40]], "#20160F", 7); linie(c, [[x - 62, y + 74], [x - 22, y + 40]], "#8E6440", 4); linie(c, [[x + 62, y + 74], [x + 22, y + 40]], "#20160F", 7); linie(c, [[x + 62, y + 74], [x + 22, y + 40]], "#8E6440", 4);
  // Plattform und Leiter
  kasten(c, x - 80, y + 22, 160, 12, senk(c, y + 22, y + 34, "#B98050", 0.24, 0.3), 2.4); for (let i = 1; i < 10; i++) linie(c, [[x - 80 + i * 16, y + 23], [x - 80 + i * 16, y + 33]], "rgba(40,22,10,0.6)", 1.4);
  for (const X of [-8, 10]) linie(c, [[x + X, y + 32], [x + X + (X > 0 ? 5 : -5), y + 84]], "#20160F", 6), linie(c, [[x + X, y + 32], [x + X + (X > 0 ? 5 : -5), y + 84]], "#C89560", 3); for (let i = 0; i < 5; i++) linie(c, [[x - 9 - i, y + 40 + i * 10], [x + 11 + i, y + 40 + i * 10]], "#8E6440", 3.6);
  bretter(c, x - 58, y - 36, 116, 58, 6, "#C08552", r, m.fein); fenster(c, x - 46, y - 24, 24, 22, "#F2DDB0", true); fenster(c, x + 24, y - 24, 24, 22, "#F2DDB0", true); kasten(c, x - 13, y - 26, 26, 48, "#4A2C18", 2.4); kasten(c, x - 10, y - 23, 20, 45, senk(c, y - 24, y + 22, "#D8643E", 0.2, 0.2), 1.8);
  // Dach aus Schindeln
  const D: Pkt[] = [[x - 78, y - 34], [x - 46, y - 88], [x + 46, y - 88], [x + 78, y - 34]]; fuell(c, D, senk(c, y - 88, y - 34, "#5C8A5A", 0.24, 0.3), 2.8); c.save(); c.beginPath(); D.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.clip(); for (let j = 0; j < 5; j++) for (let i = -8; i <= 8; i++) { const Y = y - 88 + j * 11, X = x + i * 13 + (j % 2) * 6.5, f = shade("#5C8A5A", (r() - 0.5) * 0.34 - j * 0.03); fuell(c, [[X - 6.5, Y], [X + 6.5, Y], [X + 6.5, Y + 9], [X, Y + 13], [X - 6.5, Y + 9]], f, 1.2, "#24361E"); } c.restore(); linie(c, D.concat([D[0]]), "#20160F", 2.8); kasten(c, x - 50, y - 94, 100, 9, senk(c, y - 94, y - 85, "#8E6440", 0.3, 0.2), 2.2);
  // Laterne, Netz, Rettungsring
  linie(c, [[x + 66, y - 30], [x + 84, y - 30], [x + 84, y - 18]], "#20160F", 3.4); lampe(c, x + 84, y - 10, 7, "#FFB03C", 6);
  c.strokeStyle = "#EAD9AE"; c.lineWidth = 1.2; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - 80 + i * 6, y + 34); c.quadraticCurveTo(x - 78 + i * 5, y + 54, x - 70 + i * 3, y + 66); c.moveTo(x - 80, y + 36 + i * 5); c.quadraticCurveTo(x - 64, y + 42 + i * 5, x - 48, y + 36 + i * 4); c.stroke(); }
  oval(c, x + 66, y + 6, 11, 11); c.lineWidth = 9; c.strokeStyle = "#20160F"; c.stroke(); c.lineWidth = 5.6; c.strokeStyle = "#FFF3DC"; c.stroke(); c.strokeStyle = "#E2452F"; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x + 66, y + 6, 11, i * 1.57 + 0.4, i * 1.57 + 1.1); c.stroke(); }
  graesBueschel(c, x - 74, y + 88, 24, MG, r, 9); graesBueschel(c, x + 58, y + 92, 22, MG, r, 8); graesBueschel(c, x + 88, y + 82, 20, MG, r, 8);
}
export { alpha };

// Karte „Bachlauf“: Wiese mit blauem Bach und Teich, Steinweg in weiten Bögen, drei Holzbrücken, grüne und orange Büsche.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL } from "../../art";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { LAUB } from "./herbst";
import { BUSCH_R, GRUEN, GRUEN2, ORANGE, buschBild, fallblatt, gaensebluemchen, graesBueschel, klee, stein } from "./laub";
import { ortSeed, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { bachsteine, gewaesserVon, mittellinie, ohneWasser, schilf, seerose, uferPunkte, wasser, type Wasserton } from "./wasser";
import { bohlen, steinweg, wegAbstand, wegGras } from "./wege";
import { abschnitte } from "./wege2";
import { STEINGRAU } from "./wiese";

const BACH: Wasserton = {
  tief: "#1558B0", mittel: "#1C86DC", hell: "#46C4F6", schaum: "#D8F6FF", schatten: "#0A2F6E",
  ufer: [[56, "#4C7A14", 0.22], [40, "#5B5A2A", 0.4], [26, "#8A7A4C", 0.9], [14, "#5E5136", 1]],
};
const SG = STEINGRAU.gras;
const laub = (m: Maler, i: number) => (i % 3 === 2 ? buschBild(m, "orange", ORANGE, i % 4, false) : buschBild(m, i % 2 ? "b" : "g", i % 2 ? GRUEN : GRUEN2, i % 4));
export const BACHTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, laub(m, i), BUSCH_R, x, y, 0.78 + z * 0.24, z > 0.5, "#0E2A08");

export function maleBachlauf(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 31, G = gewaesserVon(def), ml = mittellinie(G[0], 1);
  wiese(m, { stufen: ["#2C7414", "#4E9F1B", "#73BE22", "#90D22B", "#A8E034", "#BDEB46"], hell: "#E0FF78", dunkel: "#377C10" }, S, schattenKarte(def, rt, 0.42));
  wasser(m, G, BACH, S);
  bachsteine(m, ml, "#DAD8C6", "#D8F6FF", S, (x, y) => wegAbstand(rt, x, y) > 66 && Math.hypot(x - 11.9 * CELL, y - 8.4 * CELL) > 120, 0.36);
  ohneWasser(m, G, () => { steinweg(m, rt, STEINGRAU, S); wegGras(m, rt, SG, S, 39, 0.56, 14); });
  // Ufer: Gras hängt über die Kante, dazwischen runde Steine, Schilf und Herbstblätter
  uferPunkte(G, 21).forEach(([x, y], i) => {
    const r = wuerfel(ortSeed(x, y, i)), w = r(); if (!sichtbar(m, x, y, 50) || wegAbstand(rt, x, y) < 58) return;
    if (w < 0.42) graesBueschel(c, x, y + 4, 13 + r() * 7, SG, r, 6); else if (w < 0.6) stein(c, x, y, 5 + r() * 8, "#B9B7A4", r); else if (w < 0.8) fallblatt(c, x + (r() - 0.5) * 20, y + (r() - 0.5) * 16, 13 + r() * 7, r() * 6.28, LAUB[i % LAUB.length]);
    if (w > 0.95) schilf(c, x, y + 6, 34, SG, r);
  });
  for (const [x, y, r] of [[560, 372, 17], [592, 392, 13], [634, 462, 18], [716, 402, 14]] as const) seerose(c, x, y, r, wuerfel(x));
  for (const { p, s } of abschnitte(def, rt, "bruecke")) bohlen(m, p, s.von, s.bis, "#A8622C", S + s.von);
  for (const p of freieStellen(def, rt, S + 1, 62, 70)) {
    const r = stelleZufall(p), n = 2 + Math.floor(r() * 6), w = r(); if (!sichtbar(m, p[0], p[1], 70)) continue;
    if (w < 0.62) for (let i = 0; i < n; i++) { const a = r() * 6.28, d = 8 + r() * 32; gaensebluemchen(c, p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d * 0.8, 4.6 + r() * 2.4, r, w < 0.14 ? "#FFC727" : "#FFFFFF", w < 0.14 ? "#C9661A" : "#F6B51E"); }
    else if (w < 0.78) klee(c, p[0], p[1], 8 + r() * 3, r);
    else for (let i = 0; i < 2; i++) fallblatt(c, p[0] + (r() - 0.5) * 40, p[1] + (r() - 0.5) * 30, 13 + r() * 7, r() * 6.28, LAUB[Math.floor(r() * LAUB.length)]);
  }
  if (m.fein) for (const p of freieStellen(def, rt, S + 2, 40, 90)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30)) graesBueschel(c, p[0], p[1], 15 + r() * 9, SG, r, 7); }
  for (const p of freieStellen(def, rt, S + 3, 13, 210, 70)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 50)) { stein(c, p[0], p[1], 8 + r() * 8, "#AEAC9C", r); graesBueschel(c, p[0] - 9, p[1] + 9, 13, SG, r, 5); } }
  const nass = nassBei(G);
  const ps = pflanzen(def, rt, S, 76, (x, y, z, n) => (nass(x, y) || nass(x, y + 50) || nass(x + 50, y) || nass(x - 50, y) ? null : { art: n > 0.5 ? (z > 0.6 ? "gelb" : "orange") : z > 0.5 ? "b" : "g", s: 0.8 + z * 0.3 }), 60, 98);
  malePflanzen(m, ps, (p) => ({ b: p.art === "orange" || p.art === "gelb" ? buschBild(m, "orange", ORANGE, Math.floor(p.v * 4), false) : buschBild(m, p.art, p.art === "b" ? GRUEN : GRUEN2, Math.floor(p.v * 4)), r: BUSCH_R }), "#0E2A08", 0.46);
  maleTore(m, rt, BACHTOR);
}

/** Liegt der Punkt (Welt-Einheiten) im Wasser? Gilt auch außerhalb des Feldes. */
export function nassBei(G: Pkt[][]): (x: number, y: number) => boolean {
  return (x, y) => { let ins = false; for (const p of G) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[i], [bx, by] = p[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ins = !ins; } return ins; };
}

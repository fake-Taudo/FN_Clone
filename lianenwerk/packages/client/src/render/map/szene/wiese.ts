// Karte „Steinweg-Wiese“: helle Blumenwiese, Weg aus Steinplatten in zwei Schleifen, dichte Büsche und Tannen in den Ecken.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { WORLD_H, WORLD_W } from "../../art";
import { freieStellen, maleTore, malePflanzen, setzePflanze, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { GRUEN, GRUEN2, TANNE, BUSCH_R, TANNE_R, buschBild, gaensebluemchen, graesBueschel, stein, tanneBild } from "./laub";
import { sichtbar, type Maler } from "./malkasten";
import { steinweg, wegGras, type Steinton } from "./wege";

export const STEINGRAU: Steinton = {
  platte: ["#C2C4B8", "#BDC0B5", "#C8C9BC", "#B6BAB2", "#C0C1B2", "#A9ADA6"], flanke: "#7D8B92", bett: "#756A5E",
  kiesel: ["#8D8478", "#7C7367", "#9B9287", "#6C6459", "#857A6C", "#A59C90"], gras: ["#5DA51C", "#86C92A", "#B4E445"],
};

const laubBild = (m: Maler, i: number) => buschBild(m, i % 2 ? "b" : "g", i % 2 ? GRUEN : GRUEN2, i % 4);
export const WIESENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, laubBild(m, i), BUSCH_R, x, y, 0.8 + z * 0.24, z > 0.5, "#0E2A08");

export function maleWiese(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 11;
  wiese(m, { stufen: ["#2F6E12", "#549A1A", "#7ABB22", "#97CF2A", "#ADDD33", "#C0E945"], hell: "#E4FF7A", dunkel: "#3B7A10" }, S, schattenKarte(def, rt, 0.44));
  steinweg(m, rt, STEINGRAU, S);
  wegGras(m, rt, STEINGRAU.gras, S, 39, 0.56, 14);
  // Blumennester
  for (const p of freieStellen(def, rt, S + 1, 64, 74)) {
    const rnd = stelleZufall(p), n = 2 + Math.floor(rnd() * 7), gelb = rnd() < 0.2;
    if (!sichtbar(m, p[0], p[1], 70)) continue;
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = 8 + rnd() * 34, x = p[0] + Math.cos(a) * r, y = p[1] + Math.sin(a) * r * 0.8, g = 4.6 + rnd() * 2.6;
      if (gelb || rnd() < 0.12) gaensebluemchen(c, x, y, g, rnd, "#FFC727", "#C9661A"); else gaensebluemchen(c, x, y, g, rnd);
    }
  }
  if (m.fein) for (const p of freieStellen(def, rt, S + 2, 46, 90)) { const rnd = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30)) graesBueschel(c, p[0], p[1], 15 + rnd() * 9, STEINGRAU.gras, rnd, 6 + Math.floor(rnd() * 4)); }
  for (const p of freieStellen(def, rt, S + 3, 15, 210, 70)) {
    const rnd = stelleZufall(p), r = 8 + rnd() * 9; if (!sichtbar(m, p[0], p[1], 50)) continue;
    stein(c, p[0], p[1], r, "#A9A898", rnd);
    if (rnd() > 0.4) stein(c, p[0] + r * 1.7, p[1] + r * 0.6, r * 0.5, "#A9A898", rnd);
    graesBueschel(c, p[0] - r, p[1] + r * 0.9, 13, STEINGRAU.gras, rnd, 5);
  }
  // Büsche und Tannen: links und unten rechts mehr Nadeln, sonst Laub
  const ps = pflanzen(def, rt, S, 74, (x, y, z, n) => {
    const nadel = n > 0.52 || (x < 60 && y > 120 && y < 420 && z > 0.4) || (x > WORLD_W - 330 && y > WORLD_H - 330 && z > 0.45);
    return nadel ? { art: "t", s: 0.92 + z * 0.34 } : { art: z > 0.5 ? "b" : "g", s: 0.8 + z * 0.3 };
  });
  malePflanzen(m, ps, (p) => (p.art === "t" ? { b: tanneBild(m, "gruen", TANNE, Math.floor(p.v * 3)), r: TANNE_R } : { b: buschBild(m, p.art, p.art === "b" ? GRUEN : GRUEN2, Math.floor(p.v * 4)), r: BUSCH_R }), "#0E2A08", 0.46);
  maleTore(m, rt, WIESENTOR);
}

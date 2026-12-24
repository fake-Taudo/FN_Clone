// Karte „Vulkanwerk“: Basalt mit Glutrissen, Lavabecken, Stahlsteg, Füllstation mit Gastanks und Leitungen.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, lampe, linie, niete, rohr, rost, senk, warnstreifen, zylinder } from "./bau";
import { freieStellen, maleTore, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { basalt, lavabecken } from "./boden2";
import { graesBueschel, stein } from "./laub";
import { alpha, baustein, bodenSchatten, ortSeed, rund, schein, setze, shade, sichtbar, wuerfel, type Bild, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";
import { abschnitte, lavarost, stahlweg, wegweiser } from "./wege2";

const FELS = "#6B5C74", ASCHE: [string, string, string] = ["#5A4A3A", "#A0703E", "#E8A04A"];
export const lavaVon = (def: MapDef): Pkt[][] => (def.sperrflaechen || []).filter((a) => a.art === "lava").map((a) => a.punkte.map(([x, y]) => [x * CELL, y * CELL] as Pkt));

/** Büschel aus Basaltsäulen, oben hell, an der Kante Glut. */
function saeulen(m: Maler, v: number): Bild {
  const R = 74; return baustein(m, `basalt-${v}`, R * 3, R * 3.4, R * 1.5, R * 2.3, (c) => {
    const r = wuerfel(v * 41 + 3); bodenSchatten(c, 14, 14, R * 1.25, R * 0.6, 0.6, "#0E0814"); const S: { x: number; y: number; h: number; b: number }[] = [];
    for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) { const b = 17 + r() * 4, x = i * 31 + (j % 2) * 15 + (r() - 0.5) * 6, y = -34 + j * 19; if (Math.hypot(x / 74, (y + 6) / 46) > 1.05) continue; S.push({ x, y, b, h: 26 + (1 - Math.abs(x) / 90) * 66 * (0.55 + r() * 0.6) * (1 - j * 0.16) }); }
    for (const { x, y, h, b } of S) {
      const o: Pkt[] = Array.from({ length: 6 }, (_, k) => { const a = 0.52 + k * 1.047; return [x + Math.cos(a) * b, y - h + Math.sin(a) * b * 0.62] as Pkt; }), l = x - b * 0.87, re = x + b * 0.87, f = shade(FELS, (r() - 0.5) * 0.14);
      fuell(c, [[l, y - h], [x, y - h + b * 0.6], [x, y + b * 0.62], [l, y + b * 0.3]], senk(c, y - h, y + 10, shade(f, 0.02), 0.1, 0.4), 2, "#1A1020"); fuell(c, [[x, y - h + b * 0.6], [re, y - h], [re, y + b * 0.3], [x, y + b * 0.62]], senk(c, y - h, y + 10, shade(f, -0.26), 0.1, 0.5), 2, "#1A1020"); fuell(c, o, senk(c, y - h - b, y - h + b, shade(f, 0.28), 0.12, 0.08), 2, "#1A1020"); linie(c, [o[3], o[4], o[5]], "rgba(255,240,230,0.4)", 1.8);
      if (r() > 0.62) { const Y = y - h * 0.3; linie(c, [[x - b * 0.5, Y], [x - b * 0.3, Y + 9], [x - b * 0.55, Y + 18]], "#FF7A1E", 2.6); linie(c, [[x - b * 0.42, Y + 4], [x - b * 0.32, Y + 9]], "#FFE36E", 1.4); }
    }
  }, 1.05);
}
export const VULKANTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setze(m, saeulen(m, i % 3), x, y + 20, 0.86 + z * 0.24, z > 0.5);

export function maleVulkan(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 121, L = lavaVon(def);
  basalt(m, rt, ["#1C1626", "#33283E", "#4C3C54", "#66516A", "#81697F", "#9E8292"], S, schattenKarte(def, rt, 0.4));
  lavabecken(m, L, S);
  for (const p of freieStellen(def, rt, S + 1, 54, 80, 62)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.42) { stein(c, p[0], p[1], 11 + r() * 12, FELS, r); stein(c, p[0] + 21, p[1] + 9, 6 + r() * 5, FELS, r); } else if (w < 0.62) graesBueschel(c, p[0], p[1], 18 + r() * 8, ASCHE, r, 8);
    else if (w < 0.8) { schein(c, p[0], p[1], 40, "#FF7A1E", 0.4); stein(c, p[0], p[1], 10 + r() * 5, "#4A3A48", r); linie(c, [[p[0] - 6, p[1] - 3], [p[0], p[1] + 2], [p[0] + 6, p[1] - 2]], "#FFB02E", 2.2); }
    else { schlot(c, p[0], p[1], 15 + r() * 5, r); }
  }
  leitung(m, rt);
  stahlweg(m, rt, { platte: ["#97A3B4", "#8A96A8", "#A5B0BF", "#7E8B9E"], kante: "#5A6478", fuge: "#2E3240" }, S);
  for (const { p, s } of abschnitte(def, rt, "lava")) lavarost(m, p, s.von, s.bis);
  const d = def.deko.find((q) => q.typ === "fuellstation"); if (d) fuellstation(m, d.position[0] * CELL, d.position[1] * CELL);
  wegweiser(m, def, rt, "#5A6478", "#E8743C");
  for (const p of pflanzen(def, rt, S, 104, (_x, _y, z) => ({ art: String(Math.floor(z * 3)), s: 0.74 + z * 0.4 }), 40, 106, 24, 40)) if (sichtbar(m, p.x, p.y, 200)) setze(m, saeulen(m, +p.art % 3), p.x, p.y, p.s, p.spiegel);
  maleTore(m, rt, VULKANTOR);
}
/** Kleiner rauchender Schlot. */
function schlot(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + 5, y + r * 0.5, r * 1.7, r * 0.7, 0.5, "#0E0814"); fuell(c, [[x - r * 1.2, y + r * 0.6], [x - r * 0.5, y - r * 0.7], [x + r * 0.5, y - r * 0.7], [x + r * 1.2, y + r * 0.6], [x, y + r * 0.9]], senk(c, y - r, y + r, FELS, 0.2, 0.4), 2.2, "#1A1020"); kreis(c, x, y - r * 0.7, r * 0.52, "#FF7A1E", 2, "#1A1020", r * 0.26); kreis(c, x, y - r * 0.68, r * 0.28, "#FFE36E", 0, K, r * 0.13); stein(c, x + r, y + r * 0.6, r * 0.36, FELS, rnd);
}
/** Gasleitung von der Füllstation quer über das Feld bis zum Rand. */
function leitung(m: Maler, rt: MapRuntime): void {
  const c = m.c; for (const [L, f] of [[[[280, 212], [280, 262], [-900, 262]], "#C8643C"], [[[1240, 1500], [1240, 806], [1010, 806], [1010, 1500]], "#C8643C"]] as [Pkt[], string][]) { rohr(c, L, 17, f, L.slice(0, -1).map(([x, y], i) => [(x + L[i + 1][0]) / 2, (y + L[i + 1][1]) / 2, L[i][0] === L[i + 1][0] ? 1.5708 : 0] as [number, number, number])); }
  void rt;
}
/** Dampfauslass der Füllstation. */
export const AUSLASS: Pkt[] = [[-92, -118], [104, -96]];
export const WARNLICHT: Pkt = [6, -112];
function fuellstation(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(33);
  c.save(); c.translate(x, y); bodenSchatten(c, 8, 78, 190, 44, 0.65, "#0E0814");
  kasten(c, -124, 60, 250, 24, senk(c, 60, 84, "#5A6478", 0.2, 0.3), 2.8); warnstreifen(c, -122, 78, 246, 9);
  // Rohre hinter den Tanks
  rohr(c, [[-92, 56], [-92, -96]], 16, "#97A3B4", [[-92, -20, 1.57], [-92, -88, 1.57]], false); rohr(c, [[104, 60], [104, -76]], 15, "#C8643C", [[104, -10, 1.57], [104, -70, 1.57]], false); rohr(c, [[-60, -44], [60, -44]], 13, "#F2B632", [[0, -44, 0]], false);
  // zwei Gastanks und ein Kugeltank
  zylinder(c, -50, 62, 36, 112, "#B9C4D2", { ringe: [0.16, 0.5, 0.86], ring: "#E8743C" }); kreis(c, -50, 6, 17, "#F6EFE0", 2.4); fuell(c, [[-50, -8], [-40, 10], [-50, 17], [-60, 10]], "#FF7A1E", 1.8); fuell(c, [[-50, 1], [-45, 11], [-50, 14], [-55, 11]], "#FFE36E", 0); rost(c, -66, 40, 9, 14, r); rost(c, -36, -34, 7, 11, r);
  for (const X of [26, 78]) linie(c, [[X, 62], [X + (X < 50 ? 8 : -8), 20]], K, 9), linie(c, [[X, 62], [X + (X < 50 ? 8 : -8), 20]], "#7E8B9E", 5);
  const g = c.createRadialGradient(38, -26, 5, 52, -8, 46); g.addColorStop(0, "#FFF0D8"); g.addColorStop(0.3, "#F2A05A"); g.addColorStop(0.75, "#C8553D"); g.addColorStop(1, "#6E2A22"); kreis(c, 52, -8, 42, g, 3); c.strokeStyle = "rgba(60,16,12,0.7)"; c.lineWidth = 2; c.beginPath(); c.ellipse(52, -8, 42, 12, 0, 0, 3.14); c.stroke(); c.beginPath(); c.ellipse(52, -8, 14, 42, 0, 1.57, 4.71); c.stroke(); for (let i = 0; i < 9; i++) { const a = 0.2 + i * 0.34; niete(c, 52 + Math.cos(a) * 40, -8 + Math.sin(a) * 11 + 3, 1.7, "#F2C89A"); }
  // Manometer, Ventilrad, Zapfschlauch mit Ballonhülle
  kreis(c, 6, 20, 15, "#F2B632", 2.6); kreis(c, 6, 20, 11, "#FFFBEF", 1.6); linie(c, [[6, 20], [13, 14]], "#C8342B", 2.4); for (let i = 0; i < 6; i++) { const a = -3.6 + i * 0.7; linie(c, [[6 + Math.cos(a) * 8, 20 + Math.sin(a) * 8], [6 + Math.cos(a) * 10, 20 + Math.sin(a) * 10]], K, 1.4); }
  c.strokeStyle = "#C8342B"; c.lineWidth = 4; c.beginPath(); c.arc(-92, 26, 12, 0, 6.29); c.stroke(); for (const a of [0, 1.05, 2.1]) linie(c, [[-92 + Math.cos(a) * 12, 26 + Math.sin(a) * 12], [-92 - Math.cos(a) * 12, 26 - Math.sin(a) * 12]], "#C8342B", 2.6);
  linie(c, [[104, 40], [120, 48], [122, 66]], K, 8); linie(c, [[104, 40], [120, 48], [122, 66]], "#3E4452", 4.6);
  // Leiter und Warnlampe
  linie(c, [[-22, 60], [-22, -46]], "#D8DEE8", 2.6); linie(c, [[-10, 60], [-10, -46]], "#D8DEE8", 2.6); for (let i = 0; i < 9; i++) linie(c, [[-22, 52 - i * 11], [-10, 52 - i * 11]], "#D8DEE8", 2);
  kasten(c, 1, -100, 10, 58, "#5A6478", 2.2); lampe(c, WARNLICHT[0], WARNLICHT[1] + 6, 8, "#FF4D3A", 4);
  c.restore(); stein(c, x - 138, y + 84, 17, FELS, r); stein(c, x + 142, y + 82, 20, FELS, r);
}
export { alpha, ortSeed, rund, wegAbstand };

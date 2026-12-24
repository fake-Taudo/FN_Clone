// Karte „Riesenstumpf“: Herbstwald mit goldenem Laub, Steinweg in zwei Bögen, in der Mitte ein uralter Baumstumpf.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { dickichte, freieStellen, maleTore, malePflanzen, setzePflanze, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { ringe } from "./hindernisse";
import { BRAUN, gewaechs, type Rohr } from "./holz";
import { BUSCH_R, GELB, ORANGE, ROST, buschBild, fallblatt, gaensebluemchen, graesBueschel, klee, pilz, stein } from "./laub";
import { alpha, bodenSchatten, klecks, oval, rund, sichtbar, weich, wuerfel, type Maler } from "./malkasten";
import { steinweg, wegGras, type Steinton } from "./wege";

const HERBSTSTEIN: Steinton = {
  platte: ["#C6CCCB", "#BCC3C4", "#CDD0CB", "#B3BABC", "#C3C6BF", "#A6AEB2"], flanke: "#7B8A94", bett: "#6B675C",
  kiesel: ["#8B8779", "#77736A", "#9A9688", "#666257", "#A19C8E"], gras: ["#5FA41D", "#8CCB2C", "#BCE647"],
};
export const LAUB = ["#F6921E", "#EE7A17", "#FBB02E", "#E2601A", "#F9C63B", "#D9541A"];

export const HERBSTTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, buschBild(m, ["orange", "gelb", "rost"][i % 3], [ORANGE, GELB, ROST][i % 3], i % 4, false), BUSCH_R, x, y, 0.82 + z * 0.24, z > 0.5, "#3A2406");

export function maleHerbst(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 23;
  wiese(m, { stufen: ["#3B7410", "#659C1A", "#8CC224", "#A8D62D", "#BDE238", "#CFEC4C"], hell: "#EBFF86", dunkel: "#4B8A12" }, S, schattenKarte(def, rt, 0.34));
  erde(m, def);
  steinweg(m, rt, HERBSTSTEIN, S);
  wegGras(m, rt, HERBSTSTEIN.gras, S, 39, 0.5, 14);
  streu(m, def, rt, S);
  const o = def.deko.find((d) => d.typ === "riesenstumpf");
  if (o) riesenstumpf(m, o.position[0] * CELL, o.position[1] * CELL);
  const ps = pflanzen(def, rt, S, 78, (x, _y, z, n) => ({ art: n > 0.5 ? (z > 0.3 ? "gelb" : "orange") : z > 0.24 ? (x > 1200 && z > 0.8 ? "gelb" : "orange") : "rost", s: 0.84 + z * 0.32 }), 60, 100, 42);
  malePflanzen(m, ps, (p) => ({ b: buschBild(m, p.art, p.art === "gelb" ? GELB : p.art === "rost" ? ROST : ORANGE, Math.floor(p.v * 4), false), r: BUSCH_R }), "#3A2406", 0.46);
  maleTore(m, rt, HERBSTTOR);
}

/** Braune Walderde unter den Büschen, mit weichem, grasigem Rand. */
function erde(m: Maler, def: MapDef): void {
  const c = m.c, rnd = wuerfel(91);
  for (const p of dickichte(def)) {
    c.save();
    for (const [w, a] of [[74, 0.2], [52, 0.35], [30, 0.6]] as const) { weich(c, p); c.lineWidth = w; c.strokeStyle = alpha("#A9782F", a); c.stroke(); }
    weich(c, p); c.fillStyle = "#9A6A2C"; c.fill();
    c.clip(); c.lineWidth = 60; c.strokeStyle = alpha("#C08C3F", 0.5); weich(c, p); c.stroke();
    c.restore();
    if (!m.fein) continue;
    // Halme und Krümel auf der Kante
    for (let i = 0; i < p.length; i++) {
      const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay);
      for (let s = 0; s < l; s += 9) {
        const q = s / l, x = ax + (bx - ax) * q + (rnd() - 0.5) * 40, y = ay + (by - ay) * q + (rnd() - 0.5) * 40, r = 1 + rnd() * 2.6, h = rnd();
        if (!sichtbar(m, x, y, 8)) continue;
        c.fillStyle = alpha(h > 0.5 ? "#7A4F1C" : "#D7A755", 0.6); oval(c, x, y, r, r * 0.7); c.fill();
      }
    }
  }
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  // Laubhäufchen, Klee, Blümchen, Steine, Pilze
  for (const p of freieStellen(def, rt, S + 1, 92, 62, 44)) {
    const rnd = stelleZufall(p), w = rnd(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.62) for (let i = 0, n = 2 + Math.floor(rnd() * 6); i < n; i++) fallblatt(c, p[0] + (rnd() - 0.5) * 48, p[1] + (rnd() - 0.5) * 36, 11 + rnd() * 8, rnd() * 6.28, LAUB[Math.floor(rnd() * LAUB.length)]);
    else if (w < 0.78) for (let i = 0; i < 2; i++) klee(c, p[0] + i * 15, p[1] + (rnd() - 0.5) * 14, 7 + rnd() * 3, rnd);
    else for (let i = 0; i < 3; i++) gaensebluemchen(c, p[0] + (rnd() - 0.5) * 40, p[1] + (rnd() - 0.5) * 30, 5 + rnd() * 1.6, rnd, "#FFD02E", "#D9821A");
  }
  for (const p of freieStellen(def, rt, S + 2, 15, 190, 72)) {
    const rnd = stelleZufall(p), w = rnd(); if (!sichtbar(m, p[0], p[1], 50)) continue;
    if (w < 0.5) { stein(c, p[0], p[1], 10 + rnd() * 9, "#C4C1A6", rnd, rnd() > 0.5 ? "#9CCB45" : undefined); stein(c, p[0] + 20, p[1] + 9, 5, "#C4C1A6", rnd); }
    else { pilz(c, p[0], p[1], 9 + rnd() * 4, w < 0.75 ? "#E2352B" : "#9A63C8", "#FFF4DF", rnd); pilz(c, p[0] + 16, p[1] + 9, 6, w < 0.75 ? "#E2352B" : "#9A63C8", "#FFF4DF", rnd); }
    graesBueschel(c, p[0] - 8, p[1] + 11, 14, HERBSTSTEIN.gras, rnd, 6);
  }
  if (m.fein) for (const p of freieStellen(def, rt, S + 4, 34, 100)) { const rnd = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30)) graesBueschel(c, p[0], p[1], 15 + rnd() * 9, HERBSTSTEIN.gras, rnd, 7); }
  // Pilze am Rand der Dickichte
  for (const D of dickichte(def)) for (let i = 0; i < D.length; i++) {
    const [ax, ay] = D[i], [bx, by] = D[(i + 1) % D.length], rnd = stelleZufall([ax, ay]), q = 0.3 + rnd() * 0.4, x = ax + (bx - ax) * q, y = ay + (by - ay) * q, h = rnd() > 0.5 ? "#E2352B" : "#9A63C8";
    if (!sichtbar(m, x, y, 50) || x < -300 || y < -300 || x > 1900 || y > 1200) continue;
    pilz(c, x, y, 14 + rnd() * 6, h, "#FFF4DF", rnd); pilz(c, x + 24, y + 9, 8 + rnd() * 3, h, "#FFF4DF", rnd);
  }
}

/** Der Blickfang: gewaltiger Stumpf mit Jahresringen, Brettwurzeln, Moos, Pilzen und Zunderschwämmen. */
function riesenstumpf(m: Maler, x: number, y: number): void {
  const c = m.c, rnd = wuerfel(314);
  c.save(); c.translate(x, y);
  bodenSchatten(c, 26, 50, 250, 150, 0.55, "#1E3006");
  const R = (x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, b: number, spitz = 0): Rohr => ({ p: [x0, y0, x1, y1, x2, y2, x3, y3], b, spitz });
  const hinten: Rohr[] = [R(-70, -52, -104, -58, -118, -84, -130, -122, 40, 9), R(72, -56, 104, -64, 116, -92, 124, -138, 42, 10)];
  gewaechs(c, hinten, null, { ...BRAUN, grund: "#7E4D2B" }, -130, 130, rnd, m.fein, 3.4, 6);
  const vorn: Rohr[] = [
    R(-62, -40, -110, 0, -150, -6, -212, 26, 74), R(66, -40, 112, 4, 150, 0, 208, 40, 72),
    R(-52, -30, -84, 34, -118, 46, -150, 92, 66), R(58, -30, 92, 40, 126, 52, 156, 104, 66),
    R(-26, -20, -42, 52, -66, 76, -84, 122, 60), R(30, -20, 44, 52, 62, 78, 78, 126, 60), R(2, -16, 0, 50, -8, 70, -10, 108, 54),
  ];
  const form = (k: Ctx) => { k.beginPath(); k.moveTo(-92, -84); k.bezierCurveTo(-88, -40, -88, -10, -104, 16); k.quadraticCurveTo(0, 84, 106, 18); k.bezierCurveTo(90, -10, 90, -44, 92, -84); k.closePath(); };
  gewaechs(c, vorn, form, BRAUN, -190, 190, rnd, m.fein, 3.8, 9);
  // Schatten unter der Schnittfläche
  c.save(); form(c); c.clip(); const g = c.createLinearGradient(0, -90, 0, 10); g.addColorStop(0, "rgba(40,16,4,0.7)"); g.addColorStop(1, "rgba(40,16,4,0)"); c.fillStyle = g; c.fillRect(-120, -100, 240, 120); c.restore();
  // Rindenkragen und Jahresringe
  rund(c, klecks(0, -84, 104, 72, rnd, 26, 0.09), 6); c.fillStyle = "#5E3417"; c.fill(); c.strokeStyle = BRAUN.kontur; c.lineWidth = 4; c.stroke();
  rund(c, klecks(-2, -88, 99, 68, rnd, 26, 0.07), 6); c.fillStyle = "#A96F41"; c.fill();
  ringe(c, -1, -88, 90, 61, rnd, "#F3C78C", "#C68546", 9);
  // Splitter und Keilrisse
  c.strokeStyle = "#5A2E12"; c.lineWidth = 3;
  for (const [a, q] of [[-0.7, 0.62], [3.5, 0.7], [1.1, 0.68]] as const) { c.beginPath(); c.moveTo(Math.cos(a) * 90, -88 + Math.sin(a) * 61); c.lineTo(Math.cos(a + 0.05) * 90 * q, -88 + Math.sin(a + 0.05) * 61 * q); c.stroke(); }
  // Moos
  for (const [mx, my, a, b] of [[-150, 8, 40, 11], [-96, 46, 24, 12], [120, 18, 34, 11], [-70, -132, 40, 11], [62, 92, 14, 10], [-88, -20, 12, 30]] as const) {
    rund(c, klecks(mx, my, a, b, rnd, 14, 0.55), 4); c.fillStyle = "#6FA82B"; c.fill(); c.strokeStyle = alpha("#3E6B14", 0.8); c.lineWidth = 1.4; c.stroke();
    if (m.fein) for (let i = 0; i < 22; i++) { oval(c, mx + (rnd() - 0.5) * a * 1.7, my + (rnd() - 0.5) * b * 1.6, 2.2, 1.7); c.fillStyle = alpha(rnd() > 0.45 ? "#BDE556" : "#477C17", 0.85); c.fill(); }
  }
  // Zunderschwämme an der Seite
  for (const [px, py, r] of [[86, -34, 17], [92, -12, 13], [-84, -46, 12]] as const) {
    c.beginPath(); c.moveTo(px - r, py); c.quadraticCurveTo(px, py - r * 1.2, px + r, py); c.quadraticCurveTo(px, py + r * 0.62, px - r, py); c.closePath();
    const f = c.createLinearGradient(0, py - r, 0, py + r * 0.5); f.addColorStop(0, "#F7D79A"); f.addColorStop(0.6, "#D08A3E"); f.addColorStop(1, "#FFF0CF"); c.fillStyle = f; c.fill(); c.strokeStyle = "#54290E"; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(px - r * 0.7, py - r * 0.2); c.quadraticCurveTo(px, py - r * 0.75, px + r * 0.7, py - r * 0.2); c.strokeStyle = "rgba(120,60,16,0.6)"; c.lineWidth = 1.6; c.stroke();
  }
  pilz(c, -40, 116, 15, "#9A63C8", "#F3E4FF", rnd); pilz(c, -20, 126, 9, "#9A63C8", "#F3E4FF", rnd); pilz(c, 108, 82, 15, "#E2352B", "#FFF4DF", rnd); pilz(c, 128, 94, 9, "#E2352B", "#FFF4DF", rnd);
  for (const [gx, gy, g2] of [[-206, 40, 22], [-176, 60, 18], [-140, 102, 24], [-100, 128, 20], [-54, 134, 18], [14, 122, 22], [60, 136, 22], [94, 126, 18], [150, 118, 24], [186, 66, 20], [208, 52, 22]] as const) graesBueschel(c, gx, gy, g2, HERBSTSTEIN.gras, rnd, 9);
  for (let i = 0; i < 9; i++) fallblatt(c, -40 + rnd() * 100, -112 + rnd() * 48, 13, rnd() * 6.28, LAUB[i % LAUB.length]);
  c.restore();
}

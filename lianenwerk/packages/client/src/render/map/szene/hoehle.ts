// Karte „Kristallhöhlen“: violettblauer Fels mit leuchtenden Adern, Kristallgruppen, Leuchtpilzen und einem Riesenkristall.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { fuell, linie } from "./bau";
import { freieStellen, maleTore, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { basalt } from "./boden2";
import { graesBueschel, pilz, stein } from "./laub";
import { alpha, baustein, bodenSchatten, klecks, rund, schein, setze, shade, sichtbar, wuerfel, type Bild, type Maler, type Pkt } from "./malkasten";
import { steinweg, wegGras } from "./wege";
import { sonderplatte, wegweiser } from "./wege2";

export const KRISTALL = ["#2FE0D0", "#A86BFF", "#FF6FB0", "#5AA8FF"];
const HGRAS: [string, string, string] = ["#1C7F8E", "#2FB8B0", "#8AF5DC"], FELS = "#6C72A8", TIEF = "#0C0A24";

/** Ein Kristall mit drei Flächen; `a` neigt ihn, Spitze oben. */
export function kristall(c: Ctx, x: number, y: number, a: number, L: number, B: number, f: string): void {
  c.save(); c.translate(x, y); c.rotate(a); const t = L * 0.76, D = shade(f, -0.72);
  fuell(c, [[-B, 0], [-B, -t], [-B * 0.1, -L], [B, -t * 0.93], [B, 0], [B * 0.2, B * 0.42]], shade(f, -0.36), 0);
  const g = c.createLinearGradient(0, -L, 0, B * 0.3); g.addColorStop(0, shade(f, 0.5)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.2)); fuell(c, [[-B * 0.36, B * 0.2], [-B * 0.36, -t * 0.9], [-B * 0.1, -L], [B * 0.44, -t * 0.85], [B * 0.44, B * 0.32]], g, 0);
  const h = c.createLinearGradient(0, -L, 0, 0); h.addColorStop(0, "#FFFFFF"); h.addColorStop(0.35, shade(f, 0.62)); h.addColorStop(1, shade(f, 0.1)); fuell(c, [[-B, 0], [-B, -t], [-B * 0.1, -L], [-B * 0.36, -t * 0.9], [-B * 0.36, B * 0.2]], h, 0);
  linie(c, [[-B * 0.36, B * 0.2], [-B * 0.36, -t * 0.9], [-B * 0.1, -L]], alpha("#FFFFFF", 0.55), 1.2); linie(c, [[B * 0.44, B * 0.3], [B * 0.44, -t * 0.85], [-B * 0.1, -L]], alpha(D, 0.4), 1.2); linie(c, [[-B * 0.36, -t * 0.9], [B * 0.44, -t * 0.85]], alpha("#FFFFFF", 0.3), 1.1); linie(c, [[B * 0.04, -t * 0.2], [B * 0.04, -t * 0.62]], alpha("#FFFFFF", 0.6), Math.max(1.2, B * 0.14));
  fuell(c, [[-B, 0], [-B, -t], [-B * 0.1, -L], [B, -t * 0.93], [B, 0], [B * 0.2, B * 0.42]], "rgba(0,0,0,0)", 2.2, D); c.restore();
}
/** Gruppe aus mehreren Kristallen in zwei Farbtönen, mit Schein am Boden. */
export function kristalle(c: Ctx, x: number, y: number, r: number, rnd: () => number, f: string, n = 6, f2 = f): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.4, r * 1.6, r * 0.7, 0.6, TIEF); schein(c, x, y, r * 1.9, f, 0.42); const q = Array.from({ length: n }, (_, i) => { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; return { a: u * 0.74 + (rnd() - 0.5) * 0.16, L: r * (1.5 - Math.abs(u) * 0.75) * (0.86 + rnd() * 0.28), v: rnd() }; }).sort((a, b) => b.L - a.L);
  for (const { a, L, v } of q) kristall(c, x + Math.sin(a) * r * 0.62, y + r * 0.5 - Math.cos(a) * r * 0.18, a, L, r * (0.16 + v * 0.07), v > 0.7 ? f2 : shade(f, (v - 0.4) * 0.24));
  for (let i = 0; i < 4; i++) stein(c, x + (i - 1.5) * r * 0.44, y + r * (0.56 + rnd() * 0.12), r * (0.14 + rnd() * 0.08), FELS, rnd);
}
/** Tropfsteinzacke. */
export function zacke(c: Ctx, x: number, y: number, r: number, h: number, f: string, rnd: () => number): void {
  const n = 7, li: Pkt[] = [], re: Pkt[] = [], v = (rnd() - 0.5) * r * 0.5; for (let i = 0; i <= n; i++) { const t = i / n, b = r * (1 - t) ** 0.8 * (1 + (i % 2 ? 0.1 : -0.04)) + 1; li.push([x + v * t - b, y - h * t + (rnd() - 0.5) * 3]); re.push([x + v * t + b, y - h * t + (rnd() - 0.5) * 3]); }
  const P = [...li, ...re.reverse(), [x + r * 0.4, y + r * 0.34], [x - r * 0.4, y + r * 0.34]] as Pkt[]; rund(c, P, 3); const g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, shade(f, 0.06)); g.addColorStop(0.3, shade(f, 0.36)); g.addColorStop(0.55, f); g.addColorStop(1, shade(f, -0.48)); c.fillStyle = g; c.fill(); c.save(); c.clip();
  for (let i = 1; i < 7; i++) { const t = i / 7, b = r * (1 - t) ** 0.8, Y = y - h * t; c.beginPath(); c.moveTo(x + v * t - b, Y); c.quadraticCurveTo(x + v * t, Y + r * 0.3, x + v * t + b, Y); c.strokeStyle = alpha(TIEF, 0.42); c.lineWidth = 1.8; c.stroke(); c.beginPath(); c.moveTo(x + v * t - b, Y + 2); c.quadraticCurveTo(x + v * t - b * 0.4, Y + r * 0.26 + 2, x + v * t, Y + r * 0.28 + 2); c.strokeStyle = "rgba(255,255,255,0.24)"; c.lineWidth = 1.3; c.stroke(); } c.restore();
  rund(c, P, 3); c.strokeStyle = shade(f, -0.78); c.lineWidth = 2.4; c.stroke();
}
const WR = 78;
const wandBild = (m: Maler, v: number): Bild => baustein(m, `hoehle-${v}`, WR * 3.4, WR * 3.6, WR * 1.7, WR * 2.3, (c) => {
  const r = wuerfel(v * 71 + 9), f = shade(FELS, -0.1 + r() * 0.12); bodenSchatten(c, 8, WR * 0.3, WR * 1.7, WR * 0.8, 0.7, TIEF);
  for (let i = 0; i < 4; i++) zacke(c, (i - 1.5) * WR * 0.42 + (r() - 0.5) * 12, -WR * 0.06 + r() * 8, WR * (0.24 + r() * 0.12), WR * (0.8 + r() * 0.9), shade(f, (r() - 0.6) * 0.2), r);
  if (v % 2) kristalle(c, WR * (r() - 0.5) * 0.9, WR * 0.04, WR * 0.44, r, KRISTALL[(v >> 1) % 4], 5, KRISTALL[(v + 1) % 4]);
  for (let i = 0; i < 5; i++) stein(c, (i - 2) * WR * 0.38, WR * (0.3 + r() * 0.16), WR * (0.2 + r() * 0.13), f, r);
}, 1.05);
export const HOEHLENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setze(m, wandBild(m, i % 8), x, y + 24, 0.8 + z * 0.26, z > 0.5);

export function maleHoehle(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 171;
  basalt(m, rt, ["#232058", "#34337C", "#46489C", "#585EB6", "#6E76CC", "#8C94E0"], S, schattenKarte(def, rt, 0.42), "#19D3C5", "#C8FFF6");
  steinweg(m, rt, { platte: ["#A9B2DE", "#98A2D4", "#B8C0E8", "#8E96CA"], flanke: "#4A4E8C", bett: "#2A2A62", kiesel: ["#7C86C0", "#9AA4D8", "#646CA8"], gras: HGRAS }, S);
  wegGras(m, rt, HGRAS, S, 40, 0.34, 13);
  for (const p of def.sonderplatten || []) if (sichtbar(m, p.position[0] * CELL, p.position[1] * CELL, 90)) sonderplatte(c, p, "#8E86D8", "#2FE0D0");
  const platte = (x: number, y: number) => (def.sonderplatten || []).some((q) => Math.hypot(q.position[0] * CELL - x, q.position[1] * CELL - y) < 74);
  for (const p of freieStellen(def, rt, S + 1, 62, 76, 62)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 80) || platte(p[0], p[1])) continue;
    if (w < 0.32) leuchtpilze(c, p[0], p[1], r); else if (w < 0.52) kristalle(c, p[0], p[1], 13 + r() * 7, r, KRISTALL[Math.floor(r() * 4)], 4); else if (w < 0.7) { stein(c, p[0], p[1], 10 + r() * 9, FELS, r); stein(c, p[0] + 19, p[1] + 9, 6, FELS, r); } else if (w < 0.84) { bodenSchatten(c, p[0] + 4, p[1] + 5, 24, 10, 0.5, TIEF); zacke(c, p[0], p[1], 9, 26 + r() * 12, FELS, r); zacke(c, p[0] + 14, p[1] + 6, 6, 16, FELS, r); } else graesBueschel(c, p[0], p[1], 19 + r() * 9, HGRAS, r, 8);
  }
  const d = def.deko.find((q) => q.typ === "riesenkristall"); if (d) riesenkristall(m, d.position[0] * CELL, d.position[1] * CELL);
  wegweiser(m, def, rt, "#5A4A8A", "#8E86D8", "#C8FFF6");
  for (const p of pflanzen(def, rt, S, 88, (_x, _y, z) => ({ art: "", s: 0.74 + z * 0.44 }), 44, 102, 20, 96)) if (sichtbar(m, p.x, p.y, 200)) setze(m, wandBild(m, Math.floor(p.v * 8)), p.x, p.y, p.s, p.spiegel);
  maleTore(m, rt, HOEHLENTOR);
}
function leuchtpilze(c: Ctx, x: number, y: number, r: () => number): void { const f = KRISTALL[Math.floor(r() * 3)]; schein(c, x + 4, y - 8, 54, f, 0.45); for (const [a, b, g] of [[-10, 2, 7], [0, -2, 11], [14, 6, 7]] as const) pilz(c, x + a, y + b, g, f, "#FFFFFF", r); for (let i = 0; i < 4; i++) schein(c, x + (r() - 0.5) * 46, y - 16 - r() * 22, 4, "#FFFFFF", 0.8); }
/** Leuchtpunkte am Riesenkristall, relativ zur Mitte. */
export const KERN: Pkt[] = [[0, -40], [-58, 14], [62, 20]];
function riesenkristall(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(19), T = "#2FE0D0"; c.save(); c.translate(x, y); schein(c, 0, 10, 230, T, 0.42); bodenSchatten(c, 10, 74, 220, 54, 0.7, TIEF); rund(c, klecks(0, 66, 124, 36, r, 15, 0.16), 8); c.fillStyle = "#3A3C8A"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.6; c.stroke();
  for (const [X, Y, a, L, B, f] of [[-62, 52, -0.62, 104, 15, KRISTALL[1]], [66, 54, 0.6, 112, 16, KRISTALL[1]], [-34, 52, -0.32, 158, 21, KRISTALL[3]], [40, 54, 0.3, 150, 20, T], [2, 58, 0.02, 206, 30, T], [-84, 68, -0.9, 62, 11, KRISTALL[2]], [88, 70, 0.92, 66, 11, KRISTALL[2]], [-22, 72, -0.2, 88, 15, shade(T, 0.14)], [28, 74, 0.24, 80, 14, KRISTALL[1]], [-54, 78, -0.44, 54, 10, T], [60, 80, 0.4, 50, 10, KRISTALL[3]]] as [number, number, number, number, number, string][]) kristall(c, X, Y, a, L, B, f);
  for (let i = 0; i < 11; i++) stein(c, -106 + i * 21, 82 + Math.sin(i * 1.9) * 7, 10 + r() * 7, FELS, r); for (const [a, b] of KERN) { schein(c, a, b, 60, "#FFFFFF", 0.4); linie(c, [[a - 11, b], [a + 11, b]], "rgba(255,255,255,0.9)", 1.6); linie(c, [[a, b - 11], [a, b + 11]], "rgba(255,255,255,0.9)", 1.6); } c.restore();
}

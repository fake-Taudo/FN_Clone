// Karte „Schrottfriedhof“: ockerfarbene Erde, Reifenspuren, Ölpfützen, Berge aus Blech, Fetzen und Rädern, Zeppelinwrack.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, rost, senk, walze, zahnrad } from "./bau";
import { freieStellen, maleTore, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { graesBueschel, stein } from "./laub";
import { alpha, baustein, bodenSchatten, klecks, oval, rund, setze, shade, sichtbar, wuerfel, type Bild, type Maler, type Pkt } from "./malkasten";
import { pfad, reifenspur, wegAbstand } from "./wege";
import { wegweiser } from "./wege2";
import { luftschiffwrack } from "./wuestenstrasse";

const SG: [string, string, string] = ["#7A7A30", "#A8A03E", "#D8CC66"], SCH = "#2C1A10";
const BLECH = ["#8E9AA8", "#B06A42", "#6F8A8E", "#C8A24A", "#A84E3C", "#7E7470"];

/** Ein einzelnes Schrottteil um (0,0). */
function teil(c: Ctx, art: number, r: number, f: string, rnd: () => number): void {
  if (art === 0) { fuell(c, [[-r, -r * 0.5], [r * 0.7, -r * 0.7], [r, r * 0.4], [-r * 0.8, r * 0.6]], senk(c, -r, r, f, 0.24, 0.3), 2); for (let i = 1; i < 5; i++) linie(c, [[-r + i * r * 0.38, -r * 0.55], [-r * 0.9 + i * r * 0.38, r * 0.55]], alpha("#1A100A", 0.4), 1.8); rost(c, r * 0.3, 0, r * 0.3, r * 0.2, rnd); }
  else if (art === 1) { kreis(c, 0, r * 0.12, r * 0.86, K); kreis(c, 0, 0, r * 0.84, "#38343A", 2.2, K, r * 0.72); kreis(c, 0, 0, r * 0.44, "#1C181C", 1.8, K, r * 0.36); c.strokeStyle = "rgba(255,255,255,0.24)"; c.lineWidth = 2; c.beginPath(); c.ellipse(0, 0, r * 0.66, r * 0.55, 0, 3.3, 5.2); c.stroke(); for (let i = 0; i < 12; i++) { const a = i * 0.5236; linie(c, [[Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.63], [Math.cos(a) * r * 0.84, Math.sin(a) * r * 0.72]], "#121014", 2.4); } }
  else if (art === 2) zahnrad(c, 0, 0, r * 0.86, 10, f, { dick: r * 0.14, dreh: rnd() });
  else if (art === 3) { kasten(c, -r * 0.42, -r * 0.8, r * 0.84, r * 1.6, walze(c, -r * 0.42, r * 0.42, f), 2.2); for (const q of [-0.4, 0.3]) kasten(c, -r * 0.45, q * r, r * 0.9, r * 0.13, walze(c, -r * 0.45, r * 0.45, shade(f, -0.2)), 1.6); kreis(c, 0, -r * 0.8, r * 0.42, shade(f, 0.2), 2, K, r * 0.17); rost(c, r * 0.1, r * 0.1, r * 0.2, r * 0.24, rnd); }
  else if (art === 4) { const P: Pkt[] = [[-r, -r * 0.1], [-r * 0.5, -r * 0.6], [r * 0.1, -r * 0.42], [r * 0.8, -r * 0.66], [r, 0], [r * 0.4, r * 0.56], [-r * 0.3, r * 0.36], [-r * 0.8, r * 0.6]]; rund(c, P, r * 0.2); c.fillStyle = senk(c, -r, r, ["#D8543F", "#4E8FC0", "#E8B63A", "#7CB04A"][Math.floor(rnd() * 4)], 0.24, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.3); c.quadraticCurveTo(0, -r * 0.1, r * 0.7, -r * 0.4); c.stroke(); }
  else { linie(c, [[-r, r * 0.3], [r, -r * 0.4]], K, r * 0.34 + 3.6); linie(c, [[-r, r * 0.3], [r, -r * 0.4]], f, r * 0.34); linie(c, [[-r * 0.9, r * 0.2], [r * 0.9, -r * 0.46]], shade(f, 0.45), r * 0.08); kreis(c, r, -r * 0.4, r * 0.2, "#1C181C", 1.8); }
}
/** Berg aus vielen Teilen; v wählt eine von mehreren Mischungen. */
export function schrotthaufen(c: Ctx, x: number, y: number, R: number, v: number): void {
  const r = wuerfel(v * 67 + 5); bodenSchatten(c, x + R * 0.2, y + R * 0.4, R * 1.6, R * 0.85, 0.6, SCH);
  rund(c, klecks(x, y + R * 0.24, R * 1.04, R * 0.62, r, 13, 0.16), 8); c.fillStyle = "#4A3222"; c.fill();
  for (let j = 0; j < 4; j++) { const n = 7 - j * 2 + (j === 3 ? 1 : 0); for (let i = 0; i < n; i++) { const q = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, X = x + q * R * (0.86 - j * 0.2) + (r() - 0.5) * R * 0.14, Y = y + R * (0.42 - j * 0.34) - (1 - Math.abs(q)) * R * 0.16 + (r() - 0.5) * R * 0.1; c.save(); c.translate(X, Y); c.rotate((r() - 0.5) * 1.5); teil(c, Math.floor(r() * 6), R * (0.24 + r() * 0.12), BLECH[Math.floor(r() * 6)], r); c.restore(); } }
}
const HR = 70, haufenBild = (m: Maler, v: number): Bild => baustein(m, `schrott-${v}`, HR * 3.4, HR * 3, HR * 1.6, HR * 1.8, (c) => schrotthaufen(c, 0, 0, HR, v), 1.05);
export const SCHROTTTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setze(m, haufenBild(m, i % 4), x, y, 0.8 + z * 0.24, z > 0.5);

export function maleSchrott(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 141;
  sand(m, { stufen: ["#5A3A22", "#7E5630", "#A07242", "#BC8C54", "#D2A668", "#E6C285"], hell: "#FBE2AE", dunkel: "#5E3C20" }, S, schattenKarte(def, rt, 0.42));
  const r0 = wuerfel(S); for (let i = 0; i < 26; i++) { const x = r0() * 1700 - 50, y = r0() * 960 - 30, a = r0() * 6.28, l = 110 + r0() * 100, b = (r0() - 0.5) * 40; if (wegAbstand(rt, x, y) > 70 && !rt.isBlocked(x / CELL, y / CELL)) reifenspur(m, x, y, a, l, b, 0.4); }
  pfad(m, rt, "#CBB28A", "#5E4630", S); reifenImWeg(m, rt);
  for (const p of freieStellen(def, rt, S + 1, 110, 66, 58)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.2) oelpfuetze(c, p[0], p[1], 20 + r() * 14, r);
    else if (w < 0.62) { bodenSchatten(c, p[0] + 4, p[1] + 8, 24, 10, 0.45, SCH); for (let i = 0, n = 1 + Math.floor(r() * 2); i < n; i++) { c.save(); c.translate(p[0] + i * 20, p[1] + i * 9); c.rotate(r() * 6.28); teil(c, Math.floor(r() * 6), 11 + r() * 7, BLECH[Math.floor(r() * 6)], r); c.restore(); } }
    else if (w < 0.84) graesBueschel(c, p[0], p[1], 20 + r() * 10, SG, r, 9); else { stein(c, p[0], p[1], 9 + r() * 8, "#A08468", r); schraubchen(c, p[0] + 20, p[1] + 6, r); }
  }
  const d = def.deko.find((q) => q.typ === "zeppelinwrack");
  if (d) { luftschiffwrack(m, d.position[0] * CELL, d.position[1] * CELL + 6, { huelle: "#8FA0A8", streifen: "#D8A03C", wehe: ["#D2A668", "#B08048", "#8A6238"], schatten: SCH, gras: SG, stein: "#A08468" }, 0.84); }
  wegweiser(m, def, rt, "#6A5038", "#C8553D");
  for (const p of pflanzen(def, rt, S, 98, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.7 + z * 0.44 }), 40, 104, 24)) if (sichtbar(m, p.x, p.y, 180)) setze(m, haufenBild(m, +p.art % 4), p.x, p.y, p.s, p.spiegel);
  maleTore(m, rt, SCHROTTTOR);
}
function schraubchen(c: Ctx, x: number, y: number, r: () => number): void { for (let i = 0; i < 3; i++) niete(c, x + (r() - 0.5) * 24, y + (r() - 0.5) * 16, 3 + r() * 1.6, BLECH[Math.floor(r() * 4)]); }
export function oelpfuetze(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  rund(c, klecks(x, y, r * 1.14, r * 0.7, rnd, 14, 0.3), 8); c.fillStyle = "rgba(46,28,16,0.5)"; c.fill(); const P = klecks(x, y, r, r * 0.58, rnd, 14, 0.3); rund(c, P, 8); const g = c.createLinearGradient(x - r, y - r * 0.5, x + r, y + r * 0.5); g.addColorStop(0, "#2A2636"); g.addColorStop(0.5, "#1A1824"); g.addColorStop(1, "#34304A"); c.fillStyle = g; c.fill();
  c.save(); c.clip(); [["#F0A03C", 0.6], ["#E05297", 0.48], ["#4E8FE0", 0.36], ["#3FC8A0", 0.24]].forEach(([f, q]) => { c.strokeStyle = alpha(f as string, 0.55); c.lineWidth = r * 0.09; oval(c, x + r * 0.16, y + r * 0.04, r * (q as number), r * (q as number) * 0.52, 0.2); c.stroke(); }); oval(c, x - r * 0.4, y - r * 0.24, r * 0.3, r * 0.08, -0.2); c.fillStyle = "rgba(255,255,255,0.55)"; c.fill(); c.restore();
}
/** Zwei durchgehende Reifenrillen im Weg. */
function reifenImWeg(m: Maler, rt: MapRuntime): void {
  if (!m.fein) return; const c = m.c; for (const p of rt.paths) for (let s = -300; s < p.length * CELL; s += 9) { const t = [0, 0, 0]; p.sample(Math.max(0, s) / CELL, t); const x = t[0] * CELL + (s < 0 ? Math.cos(t[2]) * s : 0), y = t[1] * CELL + (s < 0 ? Math.sin(t[2]) * s : 0); if (!sichtbar(m, x, y, 40)) continue; for (const o of [-15, 15]) { const X = x - Math.sin(t[2]) * o, Y = y + Math.cos(t[2]) * o; c.save(); c.translate(X, Y); c.rotate(t[2]); linie(c, [[-1, -5.5], [2.6, 0], [-1, 5.5]], "rgba(84,56,32,0.42)", 2.8); c.restore(); } }
}

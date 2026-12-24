// Karte „Tempel der Kabel“: helle Dschungelruine. Stufentempel mit leuchtenden Kabeln, Steinweg mit türkisen Runen, Bodenplatten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, lampe, linie, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { BUSCH_R, buschBild, graesBueschel, stein } from "./laub";
import { alpha, bodenSchatten, klecks, ortSeed, oval, rund, schein, setze, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { DSCHUNGELTOR } from "./regenwald";
import { DSCHUNGEL, DSCHUNGEL2, OHR_R, PALME_R, PALMGRUEN, bluete, farnBild, ohrBild, palmeBild } from "./tropen";
import { amWeg, steinweg, wegAbstand, wegGras, type Steinton } from "./wege";
import { sonderplatte, wegweiser } from "./wege2";

export const RUNE = "#19E3D2";
const TGRAS: [string, string, string] = ["#3E8F2E", "#74B93A", "#B9E45E"];
const TON: Steinton = { platte: ["#A9B4AE", "#B4BDB4", "#9DA9A6", "#BCC3B6", "#A3AEA8"], flanke: "#66767A", bett: "#5A584A", kiesel: ["#7D8078", "#6C7068", "#8C9087", "#5E6259"], gras: TGRAS };

export function maleTempel(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 91;
  wiese(m, { stufen: ["#1E5A2C", "#357F30", "#569F36", "#79B940", "#9BCB50", "#BCDD66"], hell: "#DDF58A", dunkel: "#24632A" }, S, schattenKarte(def, rt, 0.44));
  fliesen(m, def, rt, S);
  steinweg(m, rt, TON, S); runen(m, rt, S); wegGras(m, rt, TGRAS, S, 39, 0.44, 14);
  const t = def.deko.find((d) => d.typ === "tempel"), tx = t ? t.position[0] * CELL : 800, ty = t ? t.position[1] * CELL : 285;
  for (const p of def.sonderplatten || []) kabel(m, rt, tx, ty + 80, p.position[0] * CELL, p.position[1] * CELL);
  for (const p of def.sonderplatten || []) sonderplatte(c, p, "#8FA0A4", RUNE);
  for (const p of freieStellen(def, rt, S + 1, 58, 76, 64)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 70) || (def.sonderplatten || []).some((q) => Math.hypot(q.position[0] * CELL - p[0], q.position[1] * CELL - p[1]) < 78)) continue;
    if (w < 0.34) setze(m, farnBild(m, "d", w < 0.17 ? DSCHUNGEL2 : PALMGRUEN, Math.floor(r() * 3)), p[0], p[1], 0.46 + r() * 0.24, r() > 0.5);
    else if (w < 0.6) graesBueschel(c, p[0], p[1], 17 + r() * 9, TGRAS, r, 8); else if (w < 0.8) { stein(c, p[0], p[1], 9 + r() * 10, "#8F9C98", r, "#7CC446"); stein(c, p[0] + 18, p[1] + 9, 5 + r() * 4, "#8F9C98", r); } else for (let i = 0; i < 3; i++) bluete(c, p[0] + (r() - 0.5) * 34, p[1] + (r() - 0.5) * 22, 7 + r() * 3, i ? "#FFD23F" : "#FF8A5C", r);
  }
  if (t) tempel(m, tx, ty);
  wegweiser(m, def, rt, "#6E6A58", "#2BA79C");
  const ps = pflanzen(def, rt, S, 76, (x, y, z, n) => (n > 0.54 && z > 0.4 ? { art: "palme", s: 0.76 + z * 0.3 } : z > 0.62 ? { art: "ohr", s: 0.8 + z * 0.24 } : { art: "busch", s: 0.76 + z * 0.4 }), 50, 100);
  malePflanzen(m, ps, (p) => (p.art === "palme" ? { b: palmeBild(m, "d", PALMGRUEN, Math.floor(p.v * 3)), r: PALME_R } : p.art === "ohr" ? { b: ohrBild(m, "d", DSCHUNGEL, Math.floor(p.v * 3)), r: OHR_R } : { b: buschBild(m, "dsch", DSCHUNGEL2, Math.floor(p.v * 4), false), r: BUSCH_R }), "#0C2A18", 0.46);
  maleTore(m, rt, DSCHUNGELTOR);
}

/** Alter Hofboden: geborstene quadratische Fliesen, die im Gras verschwinden. */
function fliesen(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, g = 54;
  for (let j = 0; j < 17; j++) for (let i = 0; i < 30; i++) {
    const r = wuerfel(S + j * 57 + i * 13), x = i * g + 24 + (r() - 0.5) * 5, y = j * g + 28 + (r() - 0.5) * 5, d = Math.hypot((x - 800) / 560, (y - 400) / 330), v = r();
    if (v < d * 0.92 - 0.02 || !sichtbar(m, x, y, 50) || wegAbstand(rt, x, y) < 62 || rt.isBlocked(x / CELL, y / CELL)) continue;
    void def;
    const h = g * 0.46, P: Pkt[] = [[x - h + r() * 4, y - h + r() * 4], [x + h - r() * 4, y - h + r() * 4], [x + h - r() * 4, y + h - r() * 4], [x - h + r() * 4, y + h - r() * 4]]; if (r() > 0.6) { const q = 9 + r() * 14, e = Math.floor(r() * 4); if (e === 0) P.splice(0, 1, [x - h, y - h + q], [x - h + q, y - h]); else if (e === 1) P.splice(1, 1, [x + h - q, y - h], [x + h, y - h + q]); else if (e === 2) P.splice(2, 1, [x + h, y + h - q], [x + h - q, y + h]); else P.splice(3, 1, [x - h + q, y + h], [x - h, y + h - q]); }
    const f = shade("#A9B8A4", (r() - 0.5) * 0.16); rund(c, P.map(([a, b]) => [a + 1, b + 4] as Pkt), 5); c.fillStyle = "rgba(24,46,26,0.62)"; c.fill(); rund(c, P, 5); c.fillStyle = f; c.fill(); c.strokeStyle = "rgba(52,70,56,0.75)"; c.lineWidth = 1.8; c.stroke();
    if (!m.fein) continue; c.save(); c.clip(); c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 3; c.beginPath(); c.moveTo(x - h, y + h); c.lineTo(x - h + 2, y - h + 2); c.lineTo(x + h, y - h + 2); c.stroke();
    if (r() > 0.45) { let X = x - h + r() * g, Y = y - h, a = 1.2 + r(); c.beginPath(); c.moveTo(X, Y); for (let k = 0; k < 5; k++) { X += Math.cos(a) * 12; Y += Math.sin(a) * 12; a += (r() - 0.5) * 1.3; c.lineTo(X, Y); } c.strokeStyle = "rgba(52,70,56,0.7)"; c.lineWidth = 1.6; c.stroke(); }
    if (r() > 0.45) { rund(c, klecks(x + (r() - 0.5) * g, y + (r() - 0.5) * g, 9 + r() * 14, 7 + r() * 9, r, 11, 0.5), 3); c.fillStyle = alpha("#6FB33C", 0.8); c.fill(); } c.restore();
    if (r() > 0.6) graesBueschel(c, x + (r() - 0.5) * g, y + h, 11, TGRAS, r, 5);
  }
}

/** Leuchtende Schriftzeichen in den Wegplatten. */
function runen(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c; c.save(); c.lineCap = c.lineJoin = "round";
  for (const p of rt.paths) for (let s = -340; s < p.length * CELL - 100; s += 112) {
    const r = wuerfel(Math.round(s) + S + p.id.charCodeAt(1) * 7), [x, y, a] = amWeg(p, s + r() * 40); if (!sichtbar(m, x, y, 50) || r() < 0.14 || wegAbstand(rt, x, y) > 4) continue;
    const z = Math.floor(r() * 4); schein(c, x, y, 34, RUNE, 0.42); c.save(); c.translate(x, y); c.rotate(a + (z % 2) * 1.57); c.beginPath();
    if (z === 0) { c.arc(0, 0, 10, 0.6, 5.7); c.moveTo(-3, 0); c.lineTo(6, 0); } else if (z === 1) { c.moveTo(-10, -9); c.lineTo(0, 9); c.lineTo(10, -9); c.moveTo(-5, 0); c.lineTo(5, 0); } else if (z === 2) { c.rect(-8, -8, 16, 16); c.moveTo(0, -14); c.lineTo(0, 14); } else { c.moveTo(-11, 0); c.lineTo(-3, -9); c.lineTo(3, 9); c.lineTo(11, 0); }
    c.strokeStyle = shade(RUNE, -0.7); c.lineWidth = 6; c.stroke(); c.strokeStyle = RUNE; c.lineWidth = 3; c.stroke(); c.strokeStyle = "#E4FFFB"; c.lineWidth = 1; c.stroke(); c.restore();
  }
  c.restore();
}

/** Dickes Kabel vom Tempel zu einer Leuchtplatte; unter den Wegen läuft es im Boden weiter. */
function kabel(m: Maler, rt: MapRuntime, x0: number, y0: number, x1: number, y1: number): void {
  const c = m.c, r = wuerfel(ortSeed(x1, y1)), n = Math.max(6, Math.round(Math.hypot(x1 - x0, y1 - y0) / 9)), bx = (y1 - y0) * 0.22 * (r() - 0.5) * 2, by = -(x1 - x0) * 0.22 * (r() - 0.5) * 2, P: Pkt[][] = [[]];
  for (let i = 0; i <= n; i++) { const q = i / n, s = Math.sin(q * 3.14), x = x0 + (x1 - x0) * q + bx * s + Math.sin(q * 19) * 6, y = y0 + (y1 - y0) * q + by * s + Math.cos(q * 17) * 5; if (wegAbstand(rt, x, y) < 40) { if (P[P.length - 1].length) P.push([]); } else P[P.length - 1].push([x, y]); }
  c.save(); c.lineCap = "round"; for (const L of P) { if (L.length < 2) continue; linie(c, L.map(([a, b]) => [a + 2, b + 5] as Pkt), "rgba(16,34,22,0.45)", 11); linie(c, L, K, 11); linie(c, L, "#46525A", 7.4); linie(c, L.map(([a, b]) => [a - 1, b - 1.6] as Pkt), "#8597A0", 2); for (let i = 2; i < L.length - 1; i += 4) linie(c, [L[i], L[i + 1]], RUNE, 5); } c.restore();
}

/** Lichtquellen am Tempel, relativ zur Mitte. */
export const TEMPELLICHT: Pkt[] = [[0, -98], [0, 36], [-118, 44], [118, 44]];
/** Stufentempel mit Treppe, glühendem Tor, Kabelbündeln und zwei Wächterköpfen. */
function tempel(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(9), F = "#A5B0A2";
  c.save(); c.translate(x, y); bodenSchatten(c, 16, 82, 210, 50, 0.6, "#0C2A18");
  const stufen: [number, number, number][] = [[134, 80, 44], [106, 38, 40], [78, 0, 36], [50, -34, 34]];
  stufen.forEach(([b, u, h], j) => {
    kasten(c, -b, u - h, b * 2, h, senk(c, u - h, u, F, 0.08, 0.34), 2.8);
    for (let k = 0; k < 2; k++) { const Y = u - h + (k * h) / 2, H = h / 2; let X = -b + (k ? -10 : 0); while (X < b) { const w = 22 + r() * 18, a = Math.max(-b, X), e = Math.min(b, X + w); if (e - a > 5) { fuell(c, [[a + 0.8, Y + 1], [e - 0.8, Y + 1], [e - 0.8, Y + H - 0.8], [a + 0.8, Y + H - 0.8]], senk(c, Y, Y + H, shade(F, (r() - 0.5) * 0.22 - j * -0.02), 0.16, 0.26), 1.4, "#3E4A46"); if (m.fein) { c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(a + 2.4, Y + 2.2, e - a - 5, 1.8); } } X += w; } }
    fuell(c, [[-b - 8, u - h], [-b + 4, u - h - 11], [b - 4, u - h - 11], [b + 8, u - h]], senk(c, u - h - 11, u - h, shade(F, 0.2), 0.14, 0.06), 2.6);
    kasten(c, -b - 8, u - h, b * 2 + 16, 7, senk(c, u - h, u - h + 7, shade(F, -0.04), 0.1, 0.3), 2.2);
    for (let i = 0; i < 5; i++) { const X = (r() - 0.5) * b * 2, L = 10 + r() * 20; rund(c, klecks(X, u - h - 3, 12 + r() * 12, 5, r, 11, 0.5), 2); c.fillStyle = "#3F9A38"; c.fill(); rund(c, klecks(X - 1, u - h - 5, 10 + r() * 8, 3, r, 10, 0.5), 2); c.fillStyle = "#8AD04A"; c.fill(); for (let q = 0; q < 3; q++) { const A = X + (r() - 0.5) * 18; c.strokeStyle = q ? "#3F9A38" : "#74BE40"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(A, u - h); c.quadraticCurveTo(A + 2, u - h + L / 2, A - 1, u - h + L); c.stroke(); } }
  });
  // Treppe mit Wangen
  fuell(c, [[-26, -68], [26, -68], [38, 82], [-38, 82]], senk(c, -68, 82, "#B9C2B2", 0.1, 0.2), 2.6);
  for (let i = 0; i < 14; i++) { const q = i / 14, Y = -68 + q * 150, b = 25 + q * 12; c.fillStyle = "rgba(48,60,54,0.6)"; c.fillRect(-b, Y + 7.4, b * 2, 2.6); c.fillStyle = "rgba(255,255,255,0.36)"; c.fillRect(-b, Y, b * 2, 2); }
  for (const s of [-1, 1]) { fuell(c, [[s * 26, -72], [s * 36, -72], [s * 50, 82], [s * 37, 82]], senk(c, -72, 82, shade(F, -0.06), 0.2, 0.2), 2.4); linie(c, [[s * 31, -64], [s * 43, 74]], shade(RUNE, -0.6), 5); linie(c, [[s * 31, -64], [s * 43, 74]], RUNE, 2.6); }
  // Tor in der Treppe
  schein(c, 0, 48, 62, RUNE, 0.65); fuell(c, [[-24, 82], [-24, 34], [-14, 22], [14, 22], [24, 34], [24, 82]], shade(F, 0.12), 2.6); fuell(c, [[-16, 82], [-16, 40], [-9, 31], [9, 31], [16, 40], [16, 82]], "#0C3A3C", 2.2); schein(c, 0, 62, 26, RUNE, 0.95); linie(c, [[0, 38], [0, 78]], "#D8FFFA", 2.4);
  // Schrein mit Kristallkern
  for (const X of [-32, -14, 14, 32]) kasten(c, X - 5, -108, 10, 32, senk(c, -108, -76, shade(F, 0.1), 0.2, 0.25), 2.2); schein(c, 0, -96, 74, RUNE, 0.75); fuell(c, [[0, -122], [10, -102], [0, -78], [-10, -102]], RUNE, 2.4); fuell(c, [[0, -122], [2, -102], [0, -78], [-10, -102]], "#C9FFF8", 0);
  fuell(c, [[-46, -108], [-34, -122], [34, -122], [46, -108]], senk(c, -122, -108, shade(F, 0.14), 0.2, 0.12), 2.6); fuell(c, [[-28, -122], [0, -142], [28, -122]], senk(c, -142, -122, shade(F, 0.08), 0.2, 0.16), 2.6); lampe(c, 0, -129, 4.4, RUNE, 6);
  // Kabelbündel, die an den Stufen herablaufen
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const P: Pkt[] = []; for (let q = 0; q <= 14; q++) { const v = q / 14, st = Math.floor(v * 4) / 4; P.push([s * (44 + i * 9 + st * 82 + (v * 4 - Math.floor(v * 4)) * 10), -76 + v * 158 + (i - 1) * 3]); } linie(c, P, K, 8.4); linie(c, P, i === 1 ? "#C96B3C" : "#46525A", 5.2); linie(c, P.map(([a, b]) => [a - 1, b - 1.4] as Pkt), i === 1 ? "#F2A66E" : "#8597A0", 1.5); for (let q = 1; q < 14; q += 4) linie(c, [P[q], P[q + 1]], i === 1 ? "#FFE08A" : RUNE, 3.4); }
  // Wächterköpfe
  for (const s of [-1, 1]) waechter(c, s * 118, 66, 25, r);
  c.restore(); graesBueschel(c, x - 60, y + 92, 20, TGRAS, r, 8); graesBueschel(c, x + 66, y + 94, 22, TGRAS, r, 8);
}
/** Steinerner Affenkopf mit leuchtenden Augen. */
export function waechter(c: Ctx, x: number, y: number, r: number, rnd: () => number, F = "#9AA69C"): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.85, r * 1.5, r * 0.5, 0.5); const P: Pkt[] = [[-0.86, 0.95], [-0.96, -0.1], [-0.8, -0.8], [-0.3, -1.12], [0.3, -1.12], [0.8, -0.8], [0.96, -0.1], [0.86, 0.95]].map(([a, b]) => [x + a * r, y + b * r] as Pkt);
  for (const s of [-1, 1]) { oval(c, x + s * r * 0.98, y - r * 0.2, r * 0.3, r * 0.4); c.fillStyle = shade(F, -0.16); c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); }
  rund(c, P, r * 0.24); c.fillStyle = senk(c, y - r, y + r, F, 0.24, 0.32); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke();
  fuell(c, [[x - r * 0.78, y - r * 0.5], [x + r * 0.78, y - r * 0.5], [x + r * 0.7, y - r * 0.26], [x - r * 0.7, y - r * 0.26]], shade(F, 0.14), 1.6);
  for (const s of [-1, 1]) { schein(c, x + s * r * 0.36, y - r * 0.08, r * 0.6, RUNE, 0.7); oval(c, x + s * r * 0.36, y - r * 0.08, r * 0.2, r * 0.13); c.fillStyle = RUNE; c.fill(); c.strokeStyle = "#24302E"; c.lineWidth = 2; c.stroke(); }
  oval(c, x, y + r * 0.4, r * 0.52, r * 0.34); c.fillStyle = shade(F, 0.2); c.fill(); c.strokeStyle = "rgba(36,48,46,0.8)"; c.lineWidth = 1.8; c.stroke(); linie(c, [[x - r * 0.3, y + r * 0.48], [x, y + r * 0.56], [x + r * 0.3, y + r * 0.48]], "#24302E", 2.2); for (const s of [-1, 1]) { oval(c, x + s * r * 0.1, y + r * 0.26, r * 0.05, r * 0.05); c.fillStyle = "#24302E"; c.fill(); }
  linie(c, [[x + r * 0.5, y - r * 1.02], [x + r * 0.36, y - r * 0.66], [x + r * 0.52, y - r * 0.5]], "rgba(36,48,46,0.7)", 1.6); rund(c, klecks(x - r * 0.4, y - r * 0.98, r * 0.44, r * 0.18, rnd, 11, 0.5), 2); c.fillStyle = "#5FAE3C"; c.fill(); rund(c, klecks(x - r * 0.42, y - r * 1.04, r * 0.34, r * 0.1, rnd, 10, 0.5), 2); c.fillStyle = "#9ADB55"; c.fill();
}

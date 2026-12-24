// Karte „Algen-Lagune“: heller Strand, türkises Wasser mit Riffen, Holzstege, Palmen, Strandhütte und ein altes Wrack.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { nassBei } from "./bachlauf";
import { bretter, fenster, fuell, kasten, linie, maser, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { graesBueschel, stein } from "./laub";
import { alpha, bodenSchatten, halm, klecks, ortSeed, oval, rund, setze, shade, sichtbar, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { OHR_R, PALME_R, PALMGRUEN, DSCHUNGEL2, bluete, farnBild, ohrBild, palmeBild } from "./tropen";
import { gewaesserVon, uferPunkte, wasser, type Wasserton } from "./wasser";
import { bohlen, pfad, wegAbstand } from "./wege";
import { abschnitte, wegweiser } from "./wege2";

const LAGUNE: Wasserton = {
  tief: "#0E94C4", mittel: "#19BFD6", hell: "#6FF0DC", schaum: "#F2FFFC", schatten: "#0A6E8E",
  ufer: [[86, "#C79A55", 0.2], [64, "#B98A4A", 0.3], [44, "#D8B071", 0.75], [24, "#BFA06A", 0.9], [12, "#A8F2E0", 0.9]],
};
const DUENE: [string, string, string] = ["#6E9A2E", "#9CC542", "#D3EA7C"];
export const STRANDTOR = (m: Maler, x: number, y: number, z: number, i: number): void =>
  i % 2 ? setzePflanze(m, palmeBild(m, "l", PALMGRUEN, i % 3), PALME_R, x, y + 34, 0.8 + z * 0.22, z > 0.5, "#5A3A12") : setzePflanze(m, ohrBild(m, "l", DSCHUNGEL2, i % 3), OHR_R, x, y, 0.74 + z * 0.24, z > 0.5, "#5A3A12");

export function maleLagune(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 61, G = gewaesserVon(def);
  sand(m, { stufen: ["#B98544", "#D6A75E", "#EBC57F", "#F6D99A", "#FDE9B6", "#FFF4CE"], hell: "#FFFBE6", dunkel: "#B07E3C" }, S, schattenKarte(def, rt, 0.34));
  pfad(m, rt, "#F2D79C", "#B5803F", S);
  wasser(m, G, LAGUNE, S, 0.3);
  riff(m, def, rt, S);
  uferPunkte(G, 17).forEach(([x, y], i) => {
    const r = wuerfel(ortSeed(x, y, i)), w = r(); if (!sichtbar(m, x, y, 40) || wegAbstand(rt, x, y) < 56) return;
    if (w < 0.1) muschel(c, x + (r() - 0.5) * 20, y + (r() - 0.5) * 20, 6 + r() * 4, r); else if (w < 0.17) stein(c, x, y, 6 + r() * 8, "#C9B99A", r); else if (w < 0.24) graesBueschel(c, x, y, 16 + r() * 9, DUENE, r, 7);
  });
  for (const { p, s } of abschnitte(def, rt, "steg")) { pfaehle(m, p, s.von, s.bis); bohlen(m, p, s.von, s.bis, "#C68E55", S + s.von); }
  for (const p of freieStellen(def, rt, S + 1, 60, 74, 60)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.3) muschel(c, p[0], p[1], 8 + r() * 4, r); else if (w < 0.5) seestern(c, p[0], p[1], 11 + r() * 5, r() > 0.5 ? "#FF7A5A" : "#FFB23F", r); else if (w < 0.72) graesBueschel(c, p[0], p[1], 20 + r() * 10, DUENE, r, 9); else if (w < 0.85) stein(c, p[0], p[1], 9 + r() * 7, "#D2C3A2", r); else for (let i = 0; i < 2; i++) bluete(c, p[0] + i * 16, p[1] + (r() - 0.5) * 12, 8, "#FF6F91", r);
  }
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "wrack") wrack(m, x, y); else if (d.typ === "strandhuette") huette(m, x, y); }
  wegweiser(m, def, rt, "#8A5A30", "#FF9A5C");
  const nass = nassBei(G), ps = pflanzen(def, rt, S, 78, (x, y, z, n) => (nass(x, y) || nass(x + 60, y) || nass(x - 60, y) || nass(x, y + 60) || nass(x, y - 60) ? null : z > 0.42 || n > 0.55 ? { art: "palme", s: 0.76 + z * 0.3 } : { art: "ohr", s: 0.6 + z * 0.6 }), 30, 104);
  malePflanzen(m, ps, (p) => (p.art === "palme" ? { b: palmeBild(m, "l", PALMGRUEN, Math.floor(p.v * 3)), r: PALME_R } : { b: ohrBild(m, "l", DSCHUNGEL2, Math.floor(p.v * 3)), r: OHR_R }), "#5A3A12", 0.42);
  maleTore(m, rt, STRANDTOR);
}

/** Gerippte Muschel. */
export function muschel(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const f = ["#FFB9A8", "#FFF0DE", "#F7C6E0", "#FFD79A"][Math.floor(rnd() * 4)], a = rnd() * 6.28;
  c.fillStyle = "rgba(110,66,20,0.35)"; oval(c, x + 1.5, y + r * 0.45, r * 1.05, r * 0.7); c.fill();
  c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, r * 0.75); for (let i = 0; i <= 6; i++) { const b = -2.75 + i * 0.393 + 0.0, q = 1 + (i % 2) * 0.09; c.lineTo(Math.cos(b) * r * q, Math.sin(b) * r * 0.95 * q); } c.closePath(); c.fillStyle = f; c.fill(); c.strokeStyle = shade(f, -0.5); c.lineWidth = 1.3; c.stroke(); c.strokeStyle = alpha(shade(f, -0.4), 0.7); c.lineWidth = 1; for (let i = 1; i < 6; i++) { const b = -2.75 + i * 0.393; c.beginPath(); c.moveTo(0, r * 0.65); c.lineTo(Math.cos(b) * r * 0.9, Math.sin(b) * r * 0.86); c.stroke(); } c.restore();
}
export function seestern(c: Ctx, x: number, y: number, r: number, f: string, rnd: () => number): void {
  const a0 = rnd() * 6.28, P = (R: number, dy = 0): Pkt[] => Array.from({ length: 10 }, (_, i) => { const a = a0 + i * 0.628, q = i % 2 ? R * 0.42 : R; return [x + Math.cos(a) * q, y + Math.sin(a) * q * 0.9 + dy] as Pkt; });
  rund(c, P(r * 1.04, 3), 4); c.fillStyle = "rgba(110,60,16,0.42)"; c.fill(); rund(c, P(r), 4); c.fillStyle = f; c.fill(); c.strokeStyle = shade(f, -0.5); c.lineWidth = 1.6; c.stroke();
  for (let i = 0; i < 5; i++) { const a = a0 + i * 1.2566; for (const q of [0.2, 0.45, 0.7]) { oval(c, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q * 0.9, 1.5, 1.4); c.fillStyle = alpha("#FFF6DA", 0.9); c.fill(); } }
}

/** Korallen, Seegras und dunkle Riffflecken unter Wasser. */
function riff(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, r0 = wuerfel(S + 3);
  for (let i = 0; i < 90; i++) {
    const x = r0() * 1600, y = r0() * 900, v = r0(), s = r0(); if (!sichtbar(m, x, y, 90)) continue;
    const ok = (d: number) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].every(([a, b]) => rt.isWater((x + a) / CELL, (y + b) / CELL)); if (!ok(56) || wegAbstand(rt, x, y) < 78 || rt.isBlocked(x / CELL, y / CELL)) continue;
    const r = wuerfel(i * 7 + S);
    if (v < 0.4) { rund(c, klecks(x, y, 34 + s * 40, 18 + s * 20, r, 13, 0.4), 12); c.fillStyle = alpha("#0B7FA6", 0.3); c.fill(); }
    if (v < 0.52) { const f = ["#FF7A8E", "#FFA64D", "#C77DFF", "#FF5FA2"][Math.floor(s * 4)]; for (let k = 0; k < 5; k++) { const X = x + (r() - 0.5) * 34, h = 12 + r() * 14; for (const [w, q] of [[5.4, shade(f, -0.5)], [3.2, f]] as const) { c.strokeStyle = alpha(q, 0.75); c.lineWidth = w; c.lineCap = "round"; c.beginPath(); c.moveTo(X, y); c.quadraticCurveTo(X + 2, y - h * 0.6, X - 5, y - h); c.moveTo(X + 1, y - h * 0.4); c.lineTo(X + 8, y - h * 0.9); c.stroke(); } } }
    else if (v < 0.82) for (let k = 0; k < 6; k++) { const X = x + (r() - 0.5) * 40, l = 14 + r() * 20; halm(c, X, y + (r() - 0.5) * 12, X + 7, y - l * 0.5, X - 3 + r() * 8, y - l, 5); c.fillStyle = alpha(r() > 0.5 ? "#1E9A6A" : "#48C27C", 0.62); c.fill(); }
    else { stein(c, x, y, 10 + s * 12, "#8FB8AE", r, "#54B98A"); c.strokeStyle = alpha("#F2FFFC", 0.7); c.lineWidth = 2; oval(c, x, y + 6, 17 + s * 14, 9 + s * 7); c.stroke(); }
  }
}

/** Pfähle beiderseits der Stege, die ins Wasser reichen. */
export function pfaehle(m: Maler, p: Parameters<typeof bohlen>[1], von: number, bis: number, holz = "#8A5B30"): void {
  const c = m.c, t = [0, 0, 0];
  for (let s = von + 0.5; s < bis - 0.3; s += 1.35) { p.sample(s, t); for (const o of [-1, 1]) { const x = t[0] * CELL - Math.sin(t[2]) * o * 40, y = t[1] * CELL + Math.cos(t[2]) * o * 40; if (!sichtbar(m, x, y, 30)) continue; c.fillStyle = "rgba(6,70,90,0.35)"; oval(c, x + 5, y + 20, 11, 5); c.fill(); kasten(c, x - 5.5, y - 8, 11, 27, senk(c, y - 8, y + 19, holz, 0.12, 0.4), 2); oval(c, x, y - 8, 5.5, 3.4); c.fillStyle = shade(holz, 0.3); c.fill(); c.strokeStyle = "#20160F"; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = alpha("#F2FFFC", 0.8); c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, y + 18, 9, 4, 0, 0.1, 3.04); c.stroke(); } }
}

/** Halb versunkenes Segelschiff mit gebrochenem Mast. */
export function wrack(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(88), H = "#8C5A34";
  c.save(); c.translate(x, y); c.rotate(-0.12);
  c.fillStyle = alpha("#0A5E7E", 0.42); oval(c, 6, 34, 128, 44); c.fill();
  const rumpf: Pkt[] = [[-108, -8], [-92, -34], [-40, -26], [40, -28], [96, -44], [112, -16], [92, 26], [40, 44], [-46, 42], [-92, 22]];
  rund(c, rumpf.map(([a, b]) => [a, b + 8] as Pkt), 12); c.fillStyle = "#2E1A0E"; c.fill(); rund(c, rumpf, 12); c.fillStyle = senk(c, -44, 44, H, 0.1, 0.4); c.fill(); c.strokeStyle = "#20160F"; c.lineWidth = 3; c.stroke();
  c.save(); rund(c, rumpf, 12); c.clip(); for (let i = 0; i < 7; i++) { c.strokeStyle = "rgba(32,18,8,0.7)"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-120, -20 + i * 11); c.quadraticCurveTo(0, -4 + i * 12, 120, -34 + i * 12); c.stroke(); c.strokeStyle = "rgba(255,214,160,0.24)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-120, -17 + i * 11); c.quadraticCurveTo(0, -1 + i * 12, 120, -31 + i * 12); c.stroke(); } maser(c, -110, -30, 220, 72, H, r, 26); c.restore();
  // offenes Deck mit Spanten
  const deck: Pkt[] = [[-88, -14], [-78, -27], [-36, -19], [38, -21], [84, -34], [92, -18], [40, 2], [-38, 4]]; rund(c, deck, 8); c.fillStyle = "#3A2112"; c.fill(); c.strokeStyle = "#20160F"; c.lineWidth = 2.6; c.stroke();
  for (let i = -3; i <= 3; i++) { halm(c, i * 24 + 4, 6, i * 25, -20, i * 23 + 2, -34 - Math.abs(i) * 2, 9); c.fillStyle = "#20160F"; c.fill(); halm(c, i * 24 + 4, 4, i * 25, -20, i * 23 + 2, -31 - Math.abs(i) * 2, 5.6); c.fillStyle = shade(H, 0.12); c.fill(); }
  // Leck
  rund(c, klecks(-56, 20, 17, 12, r, 9, 0.5), 2); c.fillStyle = "#160C06"; c.fill(); c.strokeStyle = shade(H, 0.3); c.lineWidth = 1.6; c.stroke();
  // Mast mit Segelfetzen
  linie(c, [[14, -8], [36, -112]], "#20160F", 11); linie(c, [[14, -8], [36, -112]], "#A8703F", 7); linie(c, [[-14, -78], [74, -92]], "#20160F", 8); linie(c, [[-14, -78], [74, -92]], "#8C5A34", 4.6);
  fuell(c, [[-10, -76], [28, -83], [26, -56], [16, -50], [10, -36], [2, -46], [-8, -34]], "#EFE3C4", 2.4); fuell(c, [[40, -84], [70, -89], [66, -52], [56, -58], [50, -40], [42, -50]], "#DCCBA2", 2.4); c.strokeStyle = "rgba(120,90,50,0.45)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(4, -78); c.quadraticCurveTo(6, -60, 3, -48); c.moveTo(18, -80); c.quadraticCurveTo(20, -62, 16, -52); c.moveTo(56, -86); c.quadraticCurveTo(58, -68, 54, -50); c.stroke();
  // Bewuchs, Schaumkante
  for (const [a, b] of [[-90, 18], [-20, 40], [60, 36], [98, 4]] as const) { rund(c, klecks(a, b, 15, 6, r, 10, 0.5), 2); c.fillStyle = "#43B57A"; c.fill(); c.strokeStyle = "#14603E"; c.lineWidth = 1.4; c.stroke(); }
  c.strokeStyle = alpha("#F2FFFC", 0.85); c.lineWidth = 3.2; c.beginPath(); c.moveTo(-108, 20); c.quadraticCurveTo(-60, 54, 0, 52); c.quadraticCurveTo(74, 52, 116, 2); c.stroke(); c.strokeStyle = alpha("#F2FFFC", 0.35); c.lineWidth = 2.4; c.beginPath(); c.moveTo(-118, 30); c.quadraticCurveTo(-60, 68, 4, 64); c.quadraticCurveTo(84, 62, 128, 8); c.stroke();
  c.restore();
}

/** Strandhütte mit Palmdach, Surfbrett und Hängelampe. */
function huette(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(41);
  bodenSchatten(c, x + 16, y + 66, 118, 40, 0.5, "#5A3A12");
  for (const X of [-58, 58]) kasten(c, x + X - 6, y + 20, 12, 50, senk(c, y, y + 70, "#8A5B30"), 2.2);
  bretter(c, x - 60, y - 12, 120, 62, 6, "#D09A5E", r, m.fein); kasten(c, x - 68, y + 48, 136, 13, senk(c, y + 48, y + 61, "#A9713E", 0.3, 0.2), 2.4); bretter(c, x - 68, y + 60, 136, 12, 1, "#8A5B30", r, m.fein, 2);
  kasten(c, x - 14, y + 2, 28, 47, "#5E3A1E", 2.4); kasten(c, x - 11, y + 5, 22, 44, senk(c, y, y + 50, "#3FB8B0", 0.2, 0.2), 1.8); oval(c, x + 6, y + 28, 2, 2); c.fillStyle = "#FFE08A"; c.fill();
  fenster(c, x - 48, y + 6, 22, 20, "#F4E2BC"); fenster(c, x + 26, y + 6, 22, 20, "#F4E2BC");
  // Dach aus Palmstroh in drei Lagen
  for (const [b0, b1, y0, h, f] of [[84, 68, -16, 34, "#C08A3E"], [70, 48, -38, 32, "#D6A24E"], [50, 14, -60, 32, "#E8BC68"]] as const) {
    const P: Pkt[] = [[x - b1, y + y0 - h * 0.5], [x + b1, y + y0 - h * 0.5]]; for (let i = 0; i <= 16; i++) { const q = 1 - i / 16; P.push([x - b0 + q * b0 * 2, y + y0 + h * 0.5 + (i % 2 ? 7 : -1) + r() * 3]); }
    zug(c, P); c.fillStyle = senk(c, y + y0 - h / 2, y + y0 + h / 2, f, 0.22, 0.28); c.fill(); c.strokeStyle = "#3A2410"; c.lineWidth = 2.6; c.stroke(); c.save(); zug(c, P); c.clip(); for (let i = 0; i < 30; i++) { const q = i / 29, X0 = x - b1 + q * b1 * 2, X1 = x - b0 + q * b0 * 2; c.strokeStyle = alpha(i % 3 ? "#7A4F1C" : "#FFE9AE", 0.55); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X0, y + y0 - h / 2); c.lineTo(X1, y + y0 + h / 2 + 5); c.stroke(); } c.restore();
  }
  // Surfbretter
  for (const [X, f, g, a] of [[82, "#FF6F61", "#FFF3D6", 0.14], [-86, "#3FA9F5", "#FFE27A", -0.12]] as const) { c.save(); c.translate(x + X, y + 24); c.rotate(a); oval(c, 0, 0, 12, 46); c.fillStyle = f; c.fill(); c.strokeStyle = "#20160F"; c.lineWidth = 2.4; c.stroke(); c.save(); c.clip(); c.fillStyle = g; c.fillRect(-3, -50, 6, 100); c.fillRect(-14, 14, 28, 8); c.fillStyle = "rgba(255,255,255,0.3)"; c.fillRect(-12, -50, 6, 100); c.restore(); c.restore(); }
  graesBueschel(c, x - 70, y + 80, 22, DUENE, r, 8); graesBueschel(c, x + 74, y + 78, 26, DUENE, r, 9); setze(m, farnBild(m, "l", PALMGRUEN, 1), x - 48, y + 82, 0.5);
}

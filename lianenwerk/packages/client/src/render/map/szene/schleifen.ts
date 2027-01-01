// Karte „Herbstschleifen“: rotbraune Walderde, golden zur Mitte hin, übersät mit Ahornblättern. Ein Sandweg voller runder
// Kiesel dreht drei Runden, in einer davon liegt ein türkiser Teich. Ringsum orange Büsche.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { dickichte, freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { LAUB } from "./herbst";
import { BUSCH_R, GELB, ORANGE, ROST, buschBild, graesBueschel, pilz, stein } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, baustein, klecks, mix, ortSeed, oval, rund, schein, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { enger, schollen } from "./risse";
import { gewaesserVon, wasser } from "./wasser";
import { alle, amWeg, vonAussen, wegAbstand, wegBis } from "./wege";

const SCHATTEN = "#4A1E08";
const HALME: [string, string, string] = ["#8A5A1A", "#C08A2C", "#E6BE54"];
const BLATTFARBEN = ["#F0A62C", "#E8801E", "#F6C23A", "#DE5A26", "#F2B436", "#C8481E"];

/** Umriss eines Ahornblatts, Spitze nach oben, Stiel nach unten. */
const HALB: Pkt[] = [[0, -1], [0.11, -0.66], [0.31, -0.76], [0.25, -0.36], [0.6, -0.56], [0.6, -0.38], [0.97, -0.24], [0.74, -0.06], [0.82, 0.14], [0.34, 0.2], [0.42, 0.4], [0.07, 0.32]];
const AHORN: Pkt[] = [...HALB, [0.05, 0.78], [-0.05, 0.78], ...HALB.slice(1).reverse().map(([x, y]) => [-x, y] as Pkt)];
/** Ein Ahornblatt als fertiges Bild, mit Adern, Licht und weichem Schatten. */
export function ahornBild(m: Maler, farbe: number, v: number): Bild {
  return baustein(m, `ahorn-${farbe}-${v}`, 64, 64, 32, 32, (c) => {
    const r = wuerfel(71 + farbe * 9 + v), f = BLATTFARBEN[farbe], P = AHORN.map(([x, y]) => [x * 27 + (r() - 0.5) * 2.6, y * 27 + (r() - 0.5) * 2.6] as Pkt);
    zug(c, P.map(([x, y]) => [x + 1.6, y + 3] as Pkt)); c.fillStyle = alpha("#3A1404", 0.32); c.fill();
    zug(c, P); const g = c.createLinearGradient(-20, -26, 18, 24); g.addColorStop(0, shade(f, 0.28)); g.addColorStop(0.55, f); g.addColorStop(1, shade(f, -0.2)); c.fillStyle = g; c.fill(); c.strokeStyle = alpha(shade(f, -0.52), 0.75); c.lineWidth = 1.2; c.lineJoin = "round"; c.stroke();
    c.strokeStyle = alpha(shade(f, -0.44), 0.8); c.lineWidth = 1.2; for (const [x, y] of [[0, -0.84], [0.5, -0.44], [-0.5, -0.44], [0.72, 0.06], [-0.72, 0.06]] as const) { c.beginPath(); c.moveTo(0, 8); c.quadraticCurveTo(x * 8, y * 10 + 2, x * 26, y * 26); c.stroke(); }
    c.strokeStyle = alpha("#FFFFFF", 0.3); c.lineWidth = 1; c.beginPath(); c.moveTo(-1.4, 6); c.lineTo(-1.4, -20); c.stroke();
  });
}
export const SCHLEIFENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, buschBild(m, ["gelb", "orange", "gelb"][i % 3], [GELB, ORANGE, GELB][i % 3], i % 4, false), BUSCH_R, x, y, 0.84 + z * 0.24, z > 0.5, SCHATTEN);

export function maleSchleifen(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 211;
  wiese(m, { stufen: ["#7A300E", "#A84618", "#C25C1E", "#CC7A26", "#D6962C", "#E6B038"], hell: "#F2C65A", dunkel: "#8A3A10" }, S, schattenKarte(def, rt, 0.42));
  // warmes Licht fällt in die Lichtung
  for (const [x, y, r, a] of [[760, 420, 420, 0.3], [620, 250, 260, 0.2], [980, 330, 300, 0.16]] as const) schein(c, x, y, r, "#FFC640", a);
  laubboden(m, def);
  blaetter(m, def, rt, S, 210, 30, 0.55, 0);
  kiesweg(m, rt, S);
  const see = gewaesserVon(def);
  wasser(m, see, { tief: "#3FA88C", mittel: "#4FBFA4", hell: "#8FE8DC", schaum: "#E4FFF6", ufer: [[46, "#8A5A1E", 0.35], [34, "#C89A48", 0.7], [20, "#EBCB78", 0.9], [9, "#7A4A18", 0.5]], schatten: "#1E5A4A" }, S, 0.16);
  streu(m, def, rt, S);
  blaetter(m, def, rt, S + 9, 300, 34, 1, 0);
  // einzelne Blätter liegen auch auf dem Weg und im Teich
  const r0 = wuerfel(S + 31); for (const p of rt.paths) for (let s = 60; s < wegBis(p) - 60; s += 120 + r0() * 160) { const [x, y] = amWeg(p, s, (r0() - 0.5) * 62); if (sichtbar(m, x, y, 40)) { c.globalAlpha = 0.92; setze(m, ahornBild(m, Math.floor(r0() * 6), 1), x, y, 0.5 + r0() * 0.3, false, r0() * 6.28); c.globalAlpha = 1; } }
  for (const [x, y, a] of [[1032, 318, 0.4], [985, 246, 2.2]] as const) setze(m, ahornBild(m, 1, 0), x, y, 0.62, false, a);
  const ps = pflanzen(def, rt, S, 76, (x, _y, z, n) => ({ art: n > 0.56 || z > 0.7 ? "gelb" : z < 0.16 && x > 1100 ? "rost" : "orange", s: 0.82 + z * 0.34 }), 60, 102, 40);
  malePflanzen(m, ps, (p) => ({ b: buschBild(m, p.art, p.art === "gelb" ? GELB : p.art === "rost" ? ROST : ORANGE, Math.floor(p.v * 4), false), r: BUSCH_R }), SCHATTEN, 0.5);
  maleTore(m, rt, SCHLEIFENTOR);
}

/** Dunkles, feuchtes Laub unter den Büschen. */
function laubboden(m: Maler, def: MapDef): void {
  const c = m.c, r = wuerfel(213);
  for (const p of dickichte(def)) {
    c.save(); for (const [w, a] of [[110, 0.12], [76, 0.18], [44, 0.28]] as const) { weich(c, p); c.lineWidth = w; c.strokeStyle = alpha("#5A2408", a); c.stroke(); } weich(c, p); c.fillStyle = alpha("#5E280C", 0.72); c.fill(); c.restore();
    if (m.fein) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 24) { const r = wuerfel(i * 977 + Math.round(s)), x = ax + ((bx - ax) * s) / l + (r() - 0.5) * 60, y = ay + ((by - ay) * s) / l + (r() - 0.5) * 60, a = r() * 6.28, f = Math.floor(r() * 6), g = 0.5 + r() * 0.36; if (sichtbar(m, x, y, 40)) setze(m, ahornBild(m, f, 2), x, y, g, false, a); } }
  }
}
/** Streut Ahornblätter in Nestern und einzeln; `kraft` unter 1 lässt sie in die Erde einsinken. */
function blaetter(m: Maler, def: MapDef, rt: MapRuntime, S: number, n: number, abstand: number, kraft: number, v: number): void {
  const c = m.c;
  for (const p of freieStellen(def, rt, S + 1, n, abstand, 50)) {
    const r = stelleZufall(p, 2), gross = 0.56 + r() * 0.62, f = r() < 0.62 ? [0, 1, 4][Math.floor(r() * 3)] : Math.floor(r() * 6), a = (r() - 0.5) * 2.6; if (!sichtbar(m, p[0], p[1], 50)) continue;
    c.globalAlpha = kraft * (0.72 + r() * 0.28); setze(m, ahornBild(m, f, v), p[0], p[1], gross, r() > 0.5, a);
    if (r() > 0.62) setze(m, ahornBild(m, Math.floor(r() * 6), 1), p[0] + 16 + r() * 8, p[1] + 12 + r() * 8, gross * 0.66, false, a + 1.4 + r());
  }
  c.globalAlpha = 1;
}

/** Heller Sandweg mit runden Kieselflecken und strohigem Rand. */
function kiesweg(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, r = wuerfel(S + 3); c.save();
  for (const [b, a] of [[100, 0.08], [90, 0.14], [82, 0.22]] as const) alle(c, rt, b, alpha("#5A2A08", a));
  const lauf = (p: MapRuntime["paths"][number]): number => (vonAussen(p) ? -900 : 0);
  // ausgefranster Rand
  for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 8) for (const o of [-1, 1]) { const [x, y] = amWeg(p, s + r() * 8, o * (31 + r() * 6)), g = 5 + r() * 6, h = r(); if (!sichtbar(m, x, y, 14) || wegAbstand(rt, x, y) < 26) continue; c.fillStyle = alpha(h > 0.5 ? "#C89A3E" : "#B07E30", 0.8); oval(c, x, y, g * 1.25, g * 0.9); c.fill(); }
  alle(c, rt, 68, "#C2923E"); alle(c, rt, 62, "#D2A84E"); alle(c, rt, 44, "#DCB85E"); alle(c, rt, 24, alpha("#EBCD78", 0.7));
  // Kiesel: abgerundete Schollen in zwei Größen, auf das Wegband beschnitten
  c.save(); c.beginPath(); for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 6) { const [x, y] = amWeg(p, s); if (!sichtbar(m, x, y, 60)) continue; c.moveTo(x + 30, y); c.arc(x, y, 30, 0, 6.2832); } c.clip();
  if (m.fein) for (const s of schollen({ x0: m.A.x0 - 40, y0: m.A.y0 - 40, x1: m.A.x1 + 40, y1: m.A.y1 + 40 }, 17, S, 1.1, 0.9)) {
    if (wegAbstand(rt, s.x, s.y) > 42) continue; const z = wuerfel(ortSeed(s.i * 11, s.j * 17, S)), w = z(); if (w < 0.24) continue;
    const P = enger(s, 1.6 + z() * 2.2), f = mix("#CFA24A", "#F0D684", z()); rund(c, P.map(([x, y]) => [x + 0.8, y + 1.6] as Pkt), 6); c.fillStyle = alpha("#8E6420", 0.55); c.fill(); rund(c, P, 6); c.fillStyle = alpha(f, 0.86); c.fill();
    oval(c, s.x - 1.6, s.y - 2.2, 3.4, 1.7, -0.3); c.fillStyle = "rgba(255,246,206,0.5)"; c.fill();
  }
  c.restore();
  // Strohhalme hängen über die Kante
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p) - 20; s += 15) for (const o of [-1, 1]) { const z = wuerfel(ortSeed(s, o * 40 + 7, S)), [x, y] = amWeg(p, s + z() * 12, o * (37 + z() * 4)); if (z() > 0.62 || !sichtbar(m, x, y, 24) || wegAbstand(rt, x, y) < 34) continue; graesBueschel(c, x, y + 4, 11 + z() * 8, HALME, z, 5); }
  c.restore();
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  if (m.fein) for (const p of freieStellen(def, rt, S + 2, 90, 66, 52)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 40)) graesBueschel(c, p[0], p[1], 15 + r() * 11, HALME, r, 6); }
  for (const p of freieStellen(def, rt, S + 4, 26, 130)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60)) continue;
    if (w < 0.46) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) gelbstern(c, p[0] + (r() - 0.5) * 50, p[1] + (r() - 0.5) * 40, 7 + r() * 3, r() * 3);
    else if (w < 0.76) { const g = 9 + r() * 8; stein(c, p[0], p[1], g, "#D6C8A6", r); if (r() > 0.5) stein(c, p[0] + g * 1.5, p[1] + g * 0.6, g * 0.5, "#C6B48E", r); }
    else { pilz(c, p[0], p[1], 9 + r() * 4, r() > 0.5 ? "#C8402A" : "#A8642E", "#FFEBC8", r); pilz(c, p[0] + 15, p[1] + 7, 6 + r() * 2, "#C8402A", "#FFEBC8", r); }
  }
}
/** Kleine gelbe Blüte mit fünf Blättern. */
function gelbstern(c: Ctx, x: number, y: number, g: number, a: number): void {
  oval(c, x + 1, y + g * 0.5, g, g * 0.6); c.fillStyle = alpha(SCHATTEN, 0.4); c.fill();
  for (let i = 0; i < 5; i++) { const w = a + i * 1.2566; oval(c, x + Math.cos(w) * g * 0.58, y + Math.sin(w) * g * 0.54, g * 0.5, g * 0.34, w); c.fillStyle = "#FFE23E"; c.fill(); c.strokeStyle = "#A87A0A"; c.lineWidth = 1; c.stroke(); } oval(c, x, y, g * 0.28, g * 0.26); c.fillStyle = "#F08A1E"; c.fill();
}
/** Laubhaufen, hoch aufgeschüttet. */
export function laubhaufen(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  oval(c, x + r * 0.18, y + r * 0.5, r * 1.15, r * 0.6); c.fillStyle = alpha(SCHATTEN, 0.5); c.fill();
  rund(c, klecks(x, y + r * 0.12, r * 0.98, r * 0.74, rnd, 14, 0.16), 5); c.fillStyle = "#9A4A16"; c.fill(); c.strokeStyle = "#4A1E08"; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 46; i++) { const q = 1 - i / 46, a = i * 2.4, R = Math.sqrt(q) * r * 0.94, X = x + Math.cos(a) * R, Y = y + Math.sin(a) * R * 0.68 - (1 - q) * r * 0.34, g = r * (0.25 + rnd() * 0.1), w = rnd() * 6.28, f = BLATTFARBEN[Math.floor(rnd() * 6)]; c.save(); c.translate(X, Y); c.rotate(w); zug(c, AHORN.map(([u, v]) => [u * g, v * g] as Pkt)); c.fillStyle = shade(f, (0.5 - q) * 0.4); c.fill(); c.strokeStyle = alpha(shade(f, -0.56), 0.8); c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(0, g * 0.6); c.lineTo(0, -g * 0.8); c.stroke(); c.restore(); }
}

/** Sonnenstäubchen tanzen im Licht. */
export function sonnenstaub(L: LebenBild): void {
  for (let i = 0; i < 16; i++) { const r = wuerfel(i * 7 + 5), q = mod(L.t * (0.05 + r() * 0.04) + r(), 1), x = 440 + r() * 760 + Math.sin(L.t * 0.7 + i) * 24, y = 690 - q * 420; fleck(L.c, "#FFE27A", x, y, 7, 7, Math.sin(q * 3.14) * 0.8); fleck(L.c, "#FFFFFF", x, y, 2.4, 2.4, Math.sin(q * 3.14)); }
}
export { CELL, LAUB };

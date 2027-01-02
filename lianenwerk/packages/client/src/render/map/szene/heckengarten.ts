// Karte „Heckengarten“: ein Schlossgarten wie aus dem Bilderbuch. Ein heller Kiesweg läuft in rechten Winkeln durch den
// Rasen, drei hohe Hecken stehen in Steintrögen, in der Mitte reckt ein steinerner Affe mit Krone seine Banane in die Luft.
// Ringsum schließt eine dichte Hecke den Garten ab; dahinter liegen Beete, Kieswege und alte Bäume.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kreis, linie, senk } from "./bau";
import { freieStellen, maleTore, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import type { Figur } from "./index";
import { GRUEN, GRUEN2, blatt, buschBild, gaensebluemchen, graesBueschel, klee, stein, type Laubton } from "./laub";
import { falter, fleck, huegel, mod, wolkenschatten, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, fbm, kachel, klecks, leinwand, mix, ortSeed, oval, halm, rrundeck, rund, schlagschatten, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { amWeg, wegBis } from "./wege";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.08)` im Kartenwerkzeug). */
const H = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.08) * CELL, (y / 65) * CELL];
const SCHATTEN = "#12300A", STEIN = "#A9A5AC", STATUE = "#CDC4B2";
const HECKE: Laubton = { tief: "#1C4208", dunkel: "#2F6A0E", mittel: "#4B8C16", hell: "#69AC20", licht: "#97CF38" };
const TRIEB: Laubton = { tief: "#2A6408", dunkel: "#4C9A12", mittel: "#6EBE1C", hell: "#93DA30", licht: "#C4F25E" };
const SCHNITT: Laubton = { tief: "#163E10", dunkel: "#256322", mittel: "#3B8A2C", hell: "#57AA36", licht: "#86CE4E" };

/** Innenkanten der Randhecke und die Durchlässe für den Weg (wie in den Sperrflächen). */
const L = 127, R = 1480, O = 60, U = 842, DO = 483, DU = 539, AL = -62, AR = 1662, AO = -62, AU = 962;
/** Die drei hohen Hecken: links, rechts, oben, Stoß der beiden Blöcke, unten. */
const TROEGE: [number, number, number, number, number][] = [[530, 604, 167, 385, 628], [767, 841, 167, 436, 703], [999, 1073, 167, 385, 628]];
const SOCKEL: Pkt = [804, 431];
const SPRENGER: Pkt = [566, 782];

export function maleHeckengarten(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 391;
  wiese(m, { stufen: ["#33761E", "#448C26", "#58A42C", "#6CB632", "#82C63C", "#9CD64C"], hell: "#B2E25C", dunkel: "#2F7A1E" }, S, (x, y) => (x > L && x < R && y > O && y < U ? Math.max(0, 0.16 - (y - O) / 500) + Math.max(0, 0.1 - (x - L) / 700) : 0.1));
  maehstreifen(m);
  kieswege(m, rt, S);
  kantengras(m, S);
  rasenzier(m, def, rt, S);
  // Alle Schatten zuerst: Licht kommt von links oben
  const H0 = rahmen();
  schlagschatten(m, (k) => teile(k, H0), 15, 20, 13, 0.5, SCHATTEN);
  for (const [l, r, , , u] of TROEGE) schlagschatten(m, (k) => rrundeck(k, l + 2, 196, r - l - 4, u - 196, 4), 15, 9, 9, 0.48, "#3A2A10");
  denkmalSchatten(m);
  aussengarten(m, S);
  randhecke(m, H0, S);
  TROEGE.forEach((t, i) => trog(m, t, S + i * 7));
  sprenger(m, SPRENGER[0], SPRENGER[1]);
  torSchatten(m);
  maleTore(m, rt, GARTENTOR);
}

// ---------- Boden ----------

/** Ganz leichte Mähstreifen. */
function maehstreifen(m: Maler): void {
  const c = m.c; c.save(); c.beginPath(); c.rect(L, O, R - L, U - O); c.clip();
  for (let i = 0; i < 16; i++) { const x = L + i * 88, g = c.createLinearGradient(x, 0, x + 88, 0), f = i % 2 ? "#E8FF9A" : "#0E4A12", a = i % 2 ? 0.075 : 0.085; g.addColorStop(0, alpha(f, 0)); g.addColorStop(0.12, alpha(f, a)); g.addColorStop(0.88, alpha(f, a)); g.addColorStop(1, alpha(f, 0)); c.fillStyle = g; c.fillRect(x, O, 88, U - O); }
  c.restore();
}

/** Eckpunkte des Ballonwegs (Vorlage) und sein Umriss mit Breite `b`: außen knapp gerundet, innen fast eckig. */
const ECKEN: Pkt[] = [[-1100, 510.8], ...([[323, 664], [323, 548], [465, 548], [465, 745], [619, 745], [619, 406], [752, 406], [752, 850], [896, 850], [896, 263], [1029, 263], [1029, 966], [1184, 966], [1184, 263], [1314, 263], [1314, 850], [1458, 850], [1458, 406], [1591, 406], [1591, 745], [1745, 745], [1745, 548], [1890, 548], [1890, 664]] as const).map(([x, y]) => H(x, y)), [2700, 510.8]];
/** Eine Seite des Wegs: [x, y, Eckradius, Laufrichtung danach x, y]. */
function seite(b: number, s: number): [number, number, number, number, number][] {
  const n = ECKEN.length, ri = (i: number): Pkt => { const [ax, ay] = ECKEN[i], [bx, by] = ECKEN[i + 1], l = Math.hypot(bx - ax, by - ay); return [(bx - ax) / l, (by - ay) / l]; }, o = (s * b) / 2, innen = (47 - b) / 2;
  return ECKEN.map(([x, y], i) => { if (!i || i === n - 1) { const [dx, dy] = ri(i ? i - 1 : 0); return [x - dy * o, y + dx * o, 0, dx, dy]; } const [ux, uy] = ri(i - 1), [vx, vy] = ri(i), aussen = (ux * vy - uy * vx) * s < 0; return [x + (-uy - vy) * o, y + (ux + vx) * o, Math.max(2, aussen ? 17 - innen : 5 + innen * 0.8), vx, vy]; });
}
function wegform(c: Ctx, b: number): void {
  const P = [...seite(b, 1), ...seite(b, -1).reverse()]; c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) { const [x, y, r] = P[i], [nx, ny] = P[(i + 1) % P.length]; if (r) c.arcTo(x, y, nx, ny, r); else c.lineTo(x, y); } c.closePath();
}
/** Rundweg hinter der Hecke mit Abzweigen: Mittellinien. */
const ALLEEN: [number, number, number, number][] = [[800, -128, 800, -1100], [800, 1028, 800, 1900], [-128, -128, -1400, -128], [-128, 1028, -1400, 1028], [1728, -128, 3000, -128], [1728, 1028, 3000, 1028]];
function kieswege(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, lage = (d: number, dx: number, dy: number, f: string): void => {
    c.save(); c.translate(dx, dy); c.fillStyle = c.strokeStyle = f; c.lineJoin = "round"; c.lineWidth = 50 + d; c.beginPath(); c.moveTo(-128, 500); for (const [x, y] of [[-128, -128], [1728, -128], [1728, 1028], [-128, 1028]]) c.lineTo(x, y); c.closePath(); for (const [x0, y0, x1, y1] of ALLEEN) { c.moveTo(x0, y0); c.lineTo(x1, y1); } c.stroke(); c.beginPath(); wegform(c, 47 + d); c.fill(); c.restore();
  };
  for (const [d, a] of [[17, 0.08], [13, 0.1], [9, 0.14], [6, 0.2], [3.4, 0.5]] as const) lage(d, -0.5, -0.8, alpha("#24520E", a));
  // vom dunklen Rand weich zur hellen Mitte; oben links bleibt der Schatten der Graskante breiter
  const N = 15; for (let i = 0; i < N; i++) { const q = i / (N - 1), t = 1 - (1 - q) * (1 - q); lage(-q * 32, 1.5 * Math.sin(q * 3.1), 2.5 * Math.sin(q * 3.1), t < 0.5 ? mix("#846A42", "#BDA578", t / 0.5) : mix("#BDA578", "#DECBA4", (t - 0.5) / 0.5)); }
  if (!m.fein) return;
  const korn = (x: number, y: number, a: number, r: () => number): void => { const h = r(), g = r(), z = r(); if (!sichtbar(m, x, y, 12)) return;
    if (z < 0.022) { c.fillStyle = alpha("#5E4A2A", 0.45); oval(c, x + 0.7, y + 1.2, 1.5 + g * 1.7, 1.2 + g); c.fill(); c.fillStyle = mix("#E6D9BC", "#B8A07A", h); oval(c, x, y, 1.4 + g * 1.7, 1.1 + g, a); c.fill(); }
    else if (z < 0.07) { c.fillStyle = alpha(h > 0.5 ? "#F2E4C2" : "#8A7048", 0.12); oval(c, x, y, 5 + g * 9, 1.4 + g * 2, a + (h - 0.5)); c.fill(); }
    else { c.fillStyle = alpha(h > 0.46 ? "#F6ECD0" : "#7E6540", 0.2 + g * 0.26); oval(c, x, y, 0.5 + g * 0.7, 0.45 + g * 0.5); c.fill(); } };
  for (const p of rt.paths) for (let s = -560, i = 0; s < wegBis(p) - 340; s += 2.1, i++) for (let k = 0; k < 3; k++) { const r = wuerfel(S + 7 + i * 111 + k * 37), o = (r() - 0.5) * 42, [x, y, a] = amWeg(p, s + r() * 2, o); korn(x, y, a, r); }
  for (let i = 0; i < 3600; i++) { const r = wuerfel(39100 + i * 37), q = r(), o = (r() - 0.5) * 44, w = r(), s = r() > 0.5; if (w < 0.42) korn(-560 + q * 2720, (s ? -128 : 1028) + o, 0, r); else if (w < 0.76) korn((s ? -128 : 1728) + o, -128 + q * 1156, 1.57, r); else korn(800 + o, s ? -152 - q * 500 : 1052 + q * 400, 1.57, r); }
}
/** Gebogene Halme ragen von der Rasenkante über den Kies, in kleinen Gruppen. */
function kantengras(m: Maler, S: number): void {
  const c = m.c, F = ["#3A8A1C", "#57A828", "#7CC636", "#97D84A"]; let k = 0;
  for (const s of [1, -1]) { const P = seite(47, s); for (let i = 0; i < P.length - 1; i++) { const [ax, ay, , dx, dy] = P[i], [bx, by] = P[i + 1], l = Math.abs(bx - ax) + Math.abs(by - ay), nx = dy * s, ny = -dx * s; for (let t = 4; t < l - 3; t += 7, k++) {
    const r = wuerfel(S + 51 + k * 37), v = (r() - 0.5) * 9, x = ax + dx * (t + v), y = ay + dy * (t + v), oben = ny > 0.5; if (x < -560 || x > 2160 || Math.abs(x + 128) < 32 || Math.abs(x - 1728) < 32 || !sichtbar(m, x, y, 16) || fbm(x / 24, y / 24, S + 3, 2) < (oben ? 0.5 : 0.38) || r() < 0.2) continue;
    const n = 1 + Math.floor(r() * 4), gr = 0.7 + r() * 0.7; for (let j = 0; j < n; j++) { const g = ((oben ? 4 : 5) + r() * 5) * gr, qx = x - nx * 2.4 + dx * (j - n / 2) * 2.6, qy = y - ny * 2.4 + dy * (j - n / 2) * 2.6, ex = nx * g + dx * (r() - 0.5) * 6, ey = ny * g * (oben ? 0.9 : 1) + dy * (r() - 0.5) * 4 - (Math.abs(nx) > 0.5 ? g * 0.3 : 0); halm(c, qx, qy, qx + ex * 0.62, qy + ey * 0.5 - Math.abs(nx) * g * 0.34, qx + ex, qy + ey, 2.3); c.fillStyle = F[(k + j) % 4]; c.fill(); }
  } } }
}

/** Blütenpünktchen, Gänseblümchen, Klee, Steinchen und Grasbüschel auf dem Rasen. */
function rasenzier(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  if (m.fein) for (let i = 0; i < 560; i++) { const r = wuerfel(S + 31 + i * 37), x = L + 6 + r() * (R - L - 12), y = O + 10 + r() * (U - O - 14), w = r(), g = r(); if (!sichtbar(m, x, y, 6) || fbm(x / 110, y / 90, S, 2) < 0.42 || rt.pathDistance(x / CELL, y / CELL) * CELL < 28) continue; c.fillStyle = alpha(w > 0.34 ? "#F6F47C" : "#F4FFE0", 0.5 + g * 0.45); oval(c, x, y, 0.8 + g * g * 1.3, 0.8 + g * g * 1.2); c.fill(); }
  for (const p of freieStellen(def, rt, S + 1, 92, 58, 42)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 50) || p[0] < L + 22 || p[0] > R - 22 || p[1] < O + 30 || p[1] > U - 18) continue;
    if (w < 0.3) for (let i = 0; i < 3; i++) gaensebluemchen(c, p[0] + (r() - 0.5) * 34, p[1] + (r() - 0.5) * 24, 3.4 + r() * 1.6, r);
    else if (w < 0.48) for (let i = 0; i < 2; i++) klee(c, p[0] + (r() - 0.5) * 22, p[1] + (r() - 0.5) * 16, 4.4 + r() * 2, r);
    else if (w < 0.62) { stein(c, p[0], p[1], 4 + r() * 3.4, "#D2BF98", r); if (r() > 0.5) stein(c, p[0] + 9, p[1] + 5, 2.6 + r() * 1.6, "#C6B28A", r); }
    else if (w < 0.72) for (let i = 0; i < 3; i++) gaensebluemchen(c, p[0] + (r() - 0.5) * 30, p[1] + (r() - 0.5) * 22, 3 + r() * 1.4, r, "#FFE15A", "#F09A1E");
    else graesBueschel(c, p[0], p[1], 9 + r() * 5, ["#3E8A1E", "#62B02E", "#98D64A"], r, 7);
  }
  // Blumen in Grüppchen am Fuß der Hecken
  for (let i = 0; i < 24; i++) { const r = wuerfel(S + 77 + i * 37), w = i < 14, X = w ? 190 + i * 93 + r() * 40 : i % 2 ? L + 20 : R - 18, Y = w ? O + 27 : [150, 300, 620, 700, 800][Math.floor((i - 14) / 2)] + r() * 30, f = Math.floor(r() * 4), n = 2 + Math.floor(r() * 4); if (!sichtbar(m, X, Y, 50) || (i > 13 && i < 16)) continue; for (let j = 0; j < n; j++) { const x = X + (r() - 0.5) * (w ? 46 : 16), y = Y + (r() - 0.5) * (w ? 14 : 40); graesBueschel(c, x, y + 4, 10, ["#2F7A18", "#4E9C26", "#7CC23A"], r, 5); gaensebluemchen(c, x, y - 2, 4.2 + r() * 2, r, ["#FF8CC4", "#FFFFFF", "#C79CFF", "#FFD24A"][(f + (j % 3 ? 0 : 1)) % 4], f === 2 ? "#F09A1E" : "#F6C21E"); } }
}

// ---------- Hecken ----------

const sternBild = (m: Maler, name: string, t: Laubton, v: number): Bild => baustein(m, `hstern-${name}-${v}`, 52, 52, 26, 26, (c) => {
  const r = wuerfel(v * 41 + 7), a0 = r() * 6.28;
  for (const [n, L0, h] of [[7, 21, 0.34], [5, 14, 0.66], [3, 9, 0.92]] as const) for (let i = 0; i < n; i++) { const a = a0 + n + ((i + (r() - 0.5) * 0.4) / n) * 6.2832; blatt(c, Math.cos(a) * 2, Math.sin(a) * 2, a, L0 * (0.86 + r() * 0.26), L0 * 0.34, t, Math.max(0, Math.min(1, h - Math.sin(a) * 0.14 + (r() - 0.5) * 0.16)), false); }
}, 1.3);
/** Zweig mit wenigen Blättern für den unruhigen Rand. */
const zweigBild = (m: Maler, name: string, t: Laubton, v: number): Bild => baustein(m, `hzweig-${name}-${v}`, 40, 40, 20, 20, (c) => { const r = wuerfel(v * 59 + 3); for (const [a, h] of [[2.5, 0.2], [0.6, 0.26], [-1.1, 0.5], [-2.5, 0.56], [1.5, 0.36], [-0.2, 0.62]] as const) { const l = 11 + r() * 5; blatt(c, Math.cos(a) * 2, Math.sin(a) * 2, a + (r() - 0.5) * 0.7, l, l * 0.36, t, h + (r() - 0.5) * 0.2, false); } }, 1.3);

/** Blätterdecke als nahtlose Kachel, nur innerhalb von `form`. */
function laubdecke(m: Maler, name: string, t: Laubton, form: () => void): void {
  kachel(m, `hecke-${name}`, 250, (c, wrap) => {
    c.fillStyle = mix(t.tief, t.dunkel, 0.7); c.fillRect(0, 0, 250, 250); const r = wuerfel(name.length * 71 + 5);
    for (const [n, L0, h] of [[330, 18, 0.2], [340, 16, 0.38], [250, 14.5, 0.58], [90, 12.5, 0.82]] as const) for (let i = 0; i < n; i++) { const x = r() * 250, y = r() * 250, a = r() * 6.28, l = L0 * (0.8 + r() * 0.4), q = h + (r() - 0.5) * 0.22 - Math.sin(a) * 0.08; wrap(x, y, 22, (X, Y) => blatt(c, X, Y, a, l, l * 0.36, t, Math.max(0, Math.min(1, q)), false)); }
  }, form);
}
/** Die sechs Stücke der Randhecke, alle im Uhrzeigersinn; die Innenkanten sind leicht unruhig. */
function rahmen(): Pkt[][] {
  const n = (s: number, k: number): number => (fbm(s / 46, k * 7.3, 391, 2) - 0.46) * 15, kante = (von: number, bis: number, f: (s: number) => Pkt): Pkt[] => { const z = Math.max(2, Math.round(Math.abs(bis - von) / 22)), P: Pkt[] = []; for (let i = 0; i <= z; i++) P.push(f(von + ((bis - von) * i) / z)); return P; };
  return [
    [...kante(AL, AR, (s) => [s, AO + n(s, 1)]), ...kante(AR, AL, (s) => [s, O + n(s, 2)])],
    [...kante(AL, AR, (s) => [s, U + n(s, 3)]), ...kante(AR, AL, (s) => [s, AU + n(s, 4)])],
    [[AL, 30], [L, 30], ...kante(40, DO, (s) => [L + n(s, 5) * (s > DO - 30 ? 0.3 : 1), s]), ...kante(L - 20, AL, (s) => [s, DO + n(s, 6) * 0.3]), ...kante(DO - 20, 40, (s) => [AL + n(s, 7), s])],
    [...kante(AL, L, (s) => [s, DU + n(s, 8) * 0.3]), ...kante(DU, 860, (s) => [L + n(s, 9) * (s < DU + 30 ? 0.3 : 1), s]), [AL, 860], ...kante(850, DU + 20, (s) => [AL + n(s, 10), s])],
    [[R, 30], [AR, 30], ...kante(40, DO, (s) => [AR + n(s, 11), s]), ...kante(AR - 20, R, (s) => [s, DO + n(s, 12) * 0.3]), ...kante(DO - 20, 40, (s) => [R + n(s, 13), s])],
    [...kante(R, AR, (s) => [s, DU + n(s, 14) * 0.3]), ...kante(DU + 10, 860, (s) => [AR + n(s, 15), s]), [R, 860], ...kante(850, DU + 20, (s) => [R + n(s, 16), s])],
  ];
}
const teile = (c: Ctx, T: Pkt[][]): void => { c.beginPath(); for (const p of T) { p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); } };

function randhecke(m: Maler, T: Pkt[][], S: number): void {
  const c = m.c;
  c.save(); teile(c, T); c.lineJoin = "round"; c.lineWidth = 4; c.strokeStyle = "#1C420C"; c.stroke(); c.restore();
  laubdecke(m, "rand", HECKE, () => teile(c, T));
  // große Licht- und Schattenflecken, Sterne aus Blättern
  c.save(); teile(c, T); c.clip();
  for (let i = 0; i < 150; i++) { const r = wuerfel(S + 101 + i * 37), [x, y] = imRahmen(r), h = r() > 0.5, g = 26 + r() * 40; if (!sichtbar(m, x, y, 70)) continue; const q = c.createRadialGradient(x, y, 0, x, y, g); q.addColorStop(0, alpha(h ? "#C4EE58" : "#0C2A04", h ? 0.2 : 0.26)); q.addColorStop(1, alpha(h ? "#B4E24A" : "#0C2A04", 0)); c.fillStyle = q; c.fillRect(x - g, y - g, g * 2, g * 2); }
  for (let i = 0; i < 190; i++) { const r = wuerfel(S + 301 + i * 37), [x, y] = imRahmen(r); setze(m, sternBild(m, "rand", HECKE, i % 5), x, y, 0.72 + r() * 0.5, false, r() * 6.28); }
  // Seitenwände: Unten und rechts liegt jede Hecke im Schatten
  const wand = (x0: number, y0: number, x1: number, y1: number, quer: boolean, a: number): void => { const g = quer ? c.createLinearGradient(x0, 0, x1, 0) : c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, alpha("#0A2404", 0)); g.addColorStop(0.4, alpha("#0A2404", a * 0.75)); g.addColorStop(1, alpha("#0A2404", a)); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
  wand(L - 20, O - 26, R + 20, O + 9, false, 0.66); wand(AL - 9, AU - 30, AR + 9, AU + 9, false, 0.7); wand(L - 20, O, L + 9, DO, true, 0.5); wand(L - 20, DU, L + 9, U, true, 0.5); wand(AR - 24, AO, AR + 9, DO, true, 0.6); wand(AR - 24, DU, AR + 9, AU, true, 0.6); wand(AL, DO - 22, L + 9, DO + 5, false, 0.62); wand(R - 9, DO - 22, AR, DO + 5, false, 0.62);
  // Licht auf den Kanten, die nach links oben schauen
  const licht = (x0: number, y0: number, x1: number, y1: number, quer: boolean): void => { const g = quer ? c.createLinearGradient(x0, 0, x1, 0) : c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, alpha("#D8F47A", 0.34)); g.addColorStop(1, alpha("#D8F47A", 0)); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
  licht(AL, AO - 6, AR, AO + 20, false); licht(L - 4, U - 7, R + 4, U + 18, false); licht(R - 7, O, R + 16, DO, true); licht(R - 7, DU, R + 16, U, true); licht(AL - 7, AO, AL + 16, AU, true); licht(AL, DU - 4, L, DU + 14, false); licht(R, DU - 4, AR, DU + 14, false);
  c.restore();
  // helle Rosetten auf der Oberkante: davor fällt die Stirnseite ab
  for (const [y, n] of [[O - 25, 0], [AU - 29, 200]] as const) for (let i = 0; i < 112; i++) { const r = wuerfel(S + 1901 + (n + i) * 37), x = (n ? AL + 8 : L - 24) + i * (n ? 15.3 : 12.5); if (x > (n ? AR - 6 : R + 24)) break; setze(m, sternBild(m, "licht", { ...HECKE, mittel: "#58A01A", hell: "#7CC22A", licht: "#AEE04A" }, i % 5), x, y + (r() - 0.5) * 8, 0.36 + r() * 0.26, false, r() * 6.28); }
  // Zweige ragen über die Kante
  let k = 0; for (const p of T) for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 10) { const r = wuerfel(S + 601 + k++ * 37), x = ax + ((bx - ax) * s) / l, y = ay + ((by - ay) * s) / l; if ((y > 20 && y < 50 && (x < L - 6 || x > R + 6)) || (y > 850 && y < 950 && (x < L - 6 || x > R + 6)) || r() < 0.08) continue; const schatten = (Math.abs(y - O) < 12 && x > L && x < R) || Math.abs(y - AU) < 12 || Math.abs(x - AR) < 12; setze(m, zweigBild(m, schatten ? "dunkel" : "rand", schatten ? { ...HECKE, licht: "#62A022", hell: "#437F18" } : HECKE, k % 5), x + (r() - 0.5) * 9, y + (r() - 0.5) * 9, 0.52 + r() * 0.5, false, r() * 6.28); } }
}
/** Zufälliger Ort in der Randhecke. */
function imRahmen(r: () => number): Pkt { const w = r() * 5.6, q = r(), v = r(); return w < 1.8 ? [AL + q * (AR - AL), AO + v * (O - AO)] : w < 3.6 ? [AL + q * (AR - AL), U + v * (AU - U)] : w < 4.6 ? [AL + v * (L - AL), O + q * (U - O)] : [R + v * (AR - R), O + q * (U - O)]; }

/** Steintrog mit zwei hohen Heckenblöcken hintereinander. */
function trog(m: Maler, [l, r, o, mi, u]: [number, number, number, number, number], S: number): void {
  const c = m.c, mitte = mi === 436, teil = (y0: number, y1: number): void => {
    const e = 6, aus: Pkt[] = [[l + e, y0], [r - e, y0], [r, y0 + e], [r, y1 - e], [r - e, y1], [l + e, y1], [l, y1 - e], [l, y0 + e]];
    zug(c, aus); c.fillStyle = "#5E5A64"; c.fill(); c.strokeStyle = "#35323A"; c.lineWidth = 2.6; c.lineJoin = "round"; c.stroke();
    fuell(c, [[l, y0 + e], [l + e, y0], [l + 8, y0 + 4], [l + 8, y1 - 16], [l, y1 - 11]], shade(STEIN, 0.2), 0); fuell(c, [[r, y0 + e], [r - e, y0], [r - 8, y0 + 4], [r - 8, y1 - 16], [r, y1 - 11]], shade(STEIN, -0.14), 0);
    // Vorderkante: Oberseite und Front
    fuell(c, [[l + 8, y1 - 16], [r - 8, y1 - 16], [r, y1 - 11], [r - 3, y1 - 8], [l + 3, y1 - 8], [l, y1 - 11]], shade(STEIN, 0.12), 0); fuell(c, [[l + 3, y1 - 8], [r - 3, y1 - 8], [r - e, y1], [l + e, y1]], senk(c, y1 - 8, y1, shade(STEIN, -0.24), 0.06, 0.24), 0); linie(c, [[l + 1, y1 - 9.4], [r - 1, y1 - 9.4]], alpha("#FFFFFF", 0.55), 1.4); linie(c, [[l + 1.4, y0 + e], [l + 1.4, y1 - 12]], alpha("#FFFFFF", 0.5), 1.4);
    if (!m.fein) return;
    // Fugen, Flecken und Moos auf dem Stein
    for (let y = y0 + 34, i = 0; y < y1 - 26; y += 44, i++) { linie(c, [[l, y], [l + 8, y + 2]], alpha("#3A363E", 0.7), 1.3); linie(c, [[r - 8, y + 9], [r, y + 7]], alpha("#3A363E", 0.7), 1.3); linie(c, [[l, y + 1.4], [l + 8, y + 3.4]], alpha("#FFFFFF", 0.3), 1); }
    for (let i = 0; i < 26; i++) { const q = wuerfel(S + 11 + i * 37 + Math.round(y0)), links = q() > 0.5, x = links ? l + 1 + q() * 6 : r - 7 + q() * 6, y = y0 + 8 + q() * (y1 - y0 - 22); c.fillStyle = alpha(q() > 0.6 ? "#FFFFFF" : "#3E3A44", 0.2); oval(c, x, y, 0.8 + q() * 1.6, 0.7 + q()); c.fill(); }
    for (let i = 0; i < 6; i++) { const q = wuerfel(S + 211 + i * 37 + Math.round(y0)), links = q() > 0.5, y = y0 + 12 + q() * (y1 - y0 - 30); rund(c, klecks(links ? l + 2 : r - 2, y, 3 + q() * 2, 4 + q() * 5, q, 9, 0.5), 1.5); c.fillStyle = alpha("#6FA02C", 0.85); c.fill(); }
  };
  teil(194, mitte ? 440 : 403); teil(mitte ? 462 : 407, u);
  const block = (y0: number, y1: number, dunkel: number, nr: number): void => {
    const x0 = l + 9, x1 = r - 9, form = (): void => rund(c, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 9);
    c.save(); form(); c.lineWidth = 3.4; c.strokeStyle = "#17360A"; c.stroke(); c.restore(); laubdecke(m, "rand", HECKE, form);
    c.save(); form(); c.clip();
    for (let i = 0; i < 9; i++) { const q = wuerfel(S + 401 + nr * 97 + i * 37); setze(m, sternBild(m, "rand", HECKE, (i + nr) % 5), x0 + 6 + q() * (x1 - x0 - 12), y0 + 14 + ((i + q()) / 9) * (y1 - y0 - 40), 0.66 + q() * 0.3, false, q() * 6.28); }
    const quer = c.createLinearGradient(x0, 0, x1, 0); quer.addColorStop(0, alpha("#E0F880", 0.24)); quer.addColorStop(0.3, alpha("#C8EE60", 0.1)); quer.addColorStop(0.62, alpha("#0A2404", 0)); quer.addColorStop(1, alpha("#0A2404", 0.44)); c.fillStyle = quer; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    const ob = c.createLinearGradient(0, y0, 0, y0 + 26); ob.addColorStop(0, alpha("#E4FA8C", 0.36)); ob.addColorStop(1, alpha("#E4FA8C", 0)); c.fillStyle = ob; c.fillRect(x0, y0, x1 - x0, 26);
    // Stirnseite im Schatten, oben ausgefranst
    zug(c, [[x0, y1 - dunkel], [x0 + 9, y1 - dunkel - 5], [x0 + 19, y1 - dunkel + 2], [x0 + 30, y1 - dunkel - 4], [x0 + 41, y1 - dunkel + 2], [x0 + 51, y1 - dunkel - 5], [x1, y1 - dunkel], [x1, y1], [x0, y1]]); c.fillStyle = alpha("#0E3004", 0.58); c.fill(); const un = c.createLinearGradient(0, y1 - dunkel, 0, y1); un.addColorStop(0, alpha("#081E02", 0)); un.addColorStop(1, alpha("#081E02", 0.5)); c.fillStyle = un; c.fillRect(x0, y1 - dunkel, x1 - x0, dunkel);
    c.restore();
    // Blätterkranz an den Kanten
    for (let y = y0 + 8, i = 0; y < y1 - dunkel; y += 13, i++) for (const s of [0, 1]) { const q = wuerfel(S + 501 + nr * 97 + i * 74 + s * 37); if (q() < 0.3) continue; setze(m, zweigBild(m, "rand", HECKE, i % 5), (s ? x1 - 4 : x0 + 4) + (q() - 0.5) * 2, y + q() * 6, 0.4 + q() * 0.1, false, q() * 6.28); }
    for (let x = x0 + 6, i = 0; x < x1 - 2; x += 10, i++) { const q = wuerfel(S + 801 + nr * 97 + i * 37); setze(m, zweigBild(m, "rand", HECKE, i % 5), x, y0 + 1 + q() * 2, 0.5 + q() * 0.16, false, q() * 6.28); }
  };
  block(o, mitte ? 430 : 389, 27, 0); block(mitte ? 447 : 383, u - 15, 27, 1);
  // Jeder zweite Trieb liegt fest, die anderen wiegen sich (gartenBoden)
  TRIEBE.forEach((t, i) => { if (i % 2 && t.x >= l - 12 && t.x <= r + 12) trieb(m.c, t, 0); });
}

interface Trieb { x: number; y: number; a: number; l: number }
/** Einzelne große Blätter, die seitlich aus den Hecken ragen: Büschel aus zwei bis drei. */
const TRIEBE: Trieb[] = (() => {
  const out: Trieb[] = [], orte: [number, number, number[]][] = [[0, -1, [236, 318, 474, 556]], [0, 1, [214, 288, 452, 524]], [1, -1, [224, 300, 498, 590]], [1, 1, [208, 262, 520, 640]], [2, -1, [214, 316, 448, 536]], [2, 1, [232, 300, 486, 570]]];
  for (const [i, s, ys] of orte) for (const [k, y] of ys.entries()) { const r = wuerfel(i * 91 + s * 17 + k * 37 + 500), [l, re] = TROEGE[i], x = s < 0 ? l + 7 : re - 7, n = 2 + Math.floor(r() * 2); for (let q = 0; q < n; q++) out.push({ x, y: y + q * 10 + r() * 4, a: (s < 0 ? Math.PI : 0) + s * (-0.75 + q * 0.62 + (r() - 0.5) * 0.3), l: 17 + r() * 5 }); }
  return out;
})();
const trieb = (c: Ctx, t: Trieb, w: number): void => { c.fillStyle = "rgba(20,40,4,0.26)"; oval(c, t.x + Math.cos(t.a + w) * t.l * 0.5 + 2, t.y + Math.sin(t.a + w) * t.l * 0.5 + 4, t.l * 0.5, t.l * 0.2, t.a + w); c.fill(); blatt(c, t.x, t.y, t.a + w, t.l, t.l * 0.34, TRIEB, 0.62, false); };

// ---------- Hinter der Hecke ----------

const BLUETEN = ["#FF6FA8", "#FFD23F", "#FFFFFF", "#B57BFF", "#FF7A4F"];
const bluetenBild = (m: Maler, v: number): Bild => baustein(m, `gbluete-${v}`, 20, 20, 10, 10, (c) => { const r = wuerfel(v * 23 + 9), f = BLUETEN[v % 5]; for (let i = 0; i < 4; i++) blatt(c, 0, 1, i * 1.57 + 0.5, 9, 3, SCHNITT, 0.5, false); for (let i = 0; i < 6; i++) { const a = i * 1.0472; oval(c, Math.cos(a) * 3.6, Math.sin(a) * 3.4, 3.2, 2.5, a); c.fillStyle = i < 3 ? shade(f, -0.14) : f; c.fill(); c.strokeStyle = alpha(shade(f, -0.5), 0.5); c.lineWidth = 0.7; c.stroke(); } oval(c, 0, 0, 2.2, 2); c.fillStyle = v % 5 === 1 ? "#E07A1A" : "#FFC21E"; c.fill(); void r; }, 1.2);
/** Rechteckiges Blumenbeet mit niedriger Buchskante. */
function beet(m: Maler, x: number, y: number, w: number, h: number, v: number): void {
  const c = m.c; if (!sichtbar(m, x + w / 2, y + h / 2, Math.max(w, h))) return;
  schlagschatten(m, (k) => rrundeck(k, x - 8, y - 8, w + 16, h + 16, 8), 8, 10, 8, 0.45, SCHATTEN); rrundeck(c, x, y, w, h, 6); c.fillStyle = "#5E3E22"; c.fill();
  for (let j = 0, yy = y + 18; yy < y + h - 10; yy += 19, j++) for (let i = 0, xx = x + 18 + (j % 2) * 9; xx < x + w - 10; xx += 18, i++) { const r = wuerfel(ortSeed(x + i * 3, y + j * 5, v)), raute = Math.abs(xx - x - w / 2) / w + Math.abs(yy - y - h / 2) / h; setze(m, bluetenBild(m, raute < 0.24 ? (v + 1) % 5 : raute < 0.5 ? v % 5 : (v + 2) % 5), xx + (r() - 0.5) * 4, yy + (r() - 0.5) * 4, 0.9 + r() * 0.25, false, r() * 6.28); }
  const rand = (): void => { c.beginPath(); c.rect(x - 9, y - 9, w + 18, h + 18); c.rect(x + 9, y + 9, w - 18, h - 18); };
  c.save(); rand(); c.lineWidth = 3; c.strokeStyle = "#143008"; c.stroke(); kachelRand(m, rand); c.restore();
  const u = 2 * (w + h); for (let s = 0, i = 0; s < u; s += 15, i++) { const r = wuerfel(ortSeed(x, y, i + 9)), [X, Y] = s < w ? [x + s, y - 6] : s < w + h ? [x + w + 6, y + s - w] : s < 2 * w + h ? [x + w - (s - w - h), y + h + 6] : [x - 6, y + h - (s - 2 * w - h)]; setze(m, zweigBild(m, "buchs", SCHNITT, i % 5), X, Y, 0.56 + r() * 0.16, false, r() * 6.28); }
}
function kachelRand(m: Maler, form: () => void): void {
  kachel(m, "buchskante", 120, (c, wrap) => { c.fillStyle = "#256322"; c.fillRect(0, 0, 120, 120); const r = wuerfel(77); for (let i = 0; i < 150; i++) { const x = r() * 120, y = r() * 120, a = r() * 6.28, h = 0.2 + r() * 0.6; wrap(x, y, 12, (X, Y) => blatt(c, X, Y, a, 9, 3.4, SCHNITT, h, false)); } }, () => { form(); m.c.clip("evenodd"); form(); });
}
function baum(m: Maler, x: number, y: number, s: number, v: number): void {
  if (!sichtbar(m, x, y, 190 * s)) return; const t = v % 3 === 0 ? GRUEN2 : v % 3 === 1 ? GRUEN : { ...GRUEN2, hell: "#8ACB3E", licht: "#BCE866" };
  bodenSchatten(m.c, x + 30 * s, y + 38 * s, 118 * s, 96 * s, 0.5, SCHATTEN); setze(m, buschBild(m, `garten${v % 3}`, t, v % 2), x, y, s, v % 2 > 0); setze(m, buschBild(m, `garten${v % 3}`, t, (v + 1) % 2), x - 8 * s, y - 12 * s, s * 0.68, v % 2 === 0);
}
function aussengarten(m: Maler, S: number): void {
  const c = m.c;
  for (const [x, y, w, h, v] of [[-40, -322, 300, 130, 0], [370, -322, 330, 130, 1], [900, -322, 330, 130, 3], [1340, -322, 300, 130, 4], [-40, 1092, 300, 130, 3], [370, 1092, 330, 130, 4], [900, 1092, 330, 130, 0], [1340, 1092, 300, 130, 1], [-330, -56, 140, 220, 2], [-330, 232, 140, 210, 0], [-330, 580, 140, 200, 4], [-330, 848, 140, 120, 1], [1790, -56, 140, 220, 1], [1790, 232, 140, 210, 3], [1790, 580, 140, 200, 2], [1790, 848, 140, 120, 0]] as const) beet(m, x, y, w, h, v);
  for (const [x, y] of [[315, -256], [1284, -256], [315, 1158], [1284, 1158], [-260, 198], [1860, 198], [-260, 814], [1860, 814]] as const) if (sichtbar(m, x, y, 90)) buchskugel(c, x, y, 40, wuerfel(x));
  // Steinkugeln am Abzweig zu den großen Wegen
  for (const [x, y] of [[752, -172], [848, -172], [752, 1076], [848, 1076]] as const) if (sichtbar(m, x, y, 50)) pfosten(c, x, y, 13);
  // Alter Baumbestand weiter draußen
  for (let j = 0, n = 0; j < 15; j++) for (let i = 0; i < 22; i++, n++) { const r = wuerfel(S + 901 + n * 37), x = -860 + i * 158 + (j % 2) * 79 + (r() - 0.5) * 50, y = -700 + j * 146 + (r() - 0.5) * 40, s = 1.02 + r() * 0.42; if ((x > -500 && x < 2100 && y > -490 && y < 1390) || Math.abs(x - 800) < 130 || Math.abs(y - 511) < 125 || Math.abs(y + 128) < 125 || Math.abs(y - 1028) < 125) continue; baum(m, x, y, s, Math.floor(r() * 6)); }
  for (const [x, y, s, v] of [[-300, -292, 1.05, 0], [1900, -292, 1.05, 1], [-300, 1160, 1.05, 2], [1900, 1160, 1.05, 3], [-480, 60, 1.05, 1], [-460, 270, 1, 3], [-480, 720, 1.05, 0], [-470, 885, 0.8, 4], [2080, 60, 1.05, 2], [2060, 270, 1, 5], [2080, 720, 1.05, 1], [2070, 885, 0.8, 3], [120, -452, 1, 2], [560, -450, 0.95, 4], [1060, -452, 1, 1], [1500, -450, 1, 3], [120, 1340, 1, 3], [560, 1338, 0.95, 1], [1060, 1342, 1, 5], [1500, 1338, 1, 0]] as const) baum(m, x, y, s, v);
}

// ---------- Tor ----------

/** Steinpfosten mit Kugel; (x, y) = Fuß. */
function pfosten(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + r * 0.9, y + r * 0.1, r * 2, r * 0.9, 0.5, SCHATTEN); const f = "#BDB6AE";
  for (const [w, y0, h, d] of [[1.15, -0.5, 0.5, -0.1], [0.9, -2.1, 1.6, 0], [1.2, -2.6, 0.5, 0.1]] as const) { rrundeck(c, x - r * w, y + y0 * r, r * w * 2, h * r, 2); const g = c.createLinearGradient(x - r * w, 0, x + r * w, 0); g.addColorStop(0, shade(f, 0.3 + d)); g.addColorStop(0.5, shade(f, d)); g.addColorStop(1, shade(f, -0.34 + d)); c.fillStyle = g; c.fill(); c.strokeStyle = "#3A342E"; c.lineWidth = 1.8; c.stroke(); }
  const g = c.createRadialGradient(x - r * 0.35, y - r * 3.7, r * 0.1, x, y - r * 3.35, r * 0.95); g.addColorStop(0, "#FFFBF0"); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.45)); kreis(c, x, y - r * 3.35, r * 0.86, g, 1.8, "#3A342E");
  c.fillStyle = alpha("#7FAE38", 0.9); rund(c, klecks(x - r * 0.5, y - r * 0.4, r * 0.5, r * 0.3, wuerfel(Math.round(x + y)), 9, 0.5), 1); c.fill();
}
const ROSE = ["#FF5E98", "#FF9CC4", "#FFF3F7"];
function rose(c: Ctx, x: number, y: number, r: number, f: string): void { oval(c, x + 1, y + 1.6, r, r * 0.9); c.fillStyle = "rgba(20,40,4,0.4)"; c.fill(); kreis(c, x, y, r, shade(f, -0.16), 1.1, shade(f, -0.55), r * 0.92); oval(c, x - r * 0.12, y - r * 0.16, r * 0.72, r * 0.64); c.fillStyle = f; c.fill(); c.strokeStyle = alpha(shade(f, -0.5), 0.7); c.lineWidth = Math.max(0.8, r * 0.16); c.beginPath(); c.arc(x - r * 0.1, y - r * 0.1, r * 0.42, 0.4, 4.4); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.16, 0, 5); c.stroke(); }
/** Rosenbogen quer über dem Weg, von der oberen zur unteren Hecke. */
function rosenbogen(m: Maler, x: number): void {
  const c = m.c; if (!sichtbar(m, x, 500, 110)) return;
  const B = 21, P: Pkt[] = [[x - B, 548], [x - B - 1, 490], [x - B + 2, 462], [x - B + 10, 448], [x + B - 10, 448], [x + B - 2, 462], [x + B + 1, 490], [x + B, 548]];
  c.save(); rund(c, P, 9); c.lineWidth = 4; c.strokeStyle = "#17360A"; c.stroke(); c.restore(); laubdecke(m, "rand", HECKE, () => rund(c, P, 9));
  c.save(); rund(c, P, 9); c.clip(); const g = c.createLinearGradient(0, 446, 0, 548); g.addColorStop(0, alpha("#E4FA8C", 0.4)); g.addColorStop(0.34, alpha("#E4FA8C", 0.08)); g.addColorStop(0.6, alpha("#0A2404", 0.08)); g.addColorStop(1, alpha("#0A2404", 0.6)); c.fillStyle = g; c.fillRect(x - 40, 430, 80, 130); const q = c.createLinearGradient(x - B, 0, x + B, 0); q.addColorStop(0, alpha("#E4FA8C", 0.2)); q.addColorStop(0.5, alpha("#0A2404", 0)); q.addColorStop(1, alpha("#0A2404", 0.36)); c.fillStyle = q; c.fillRect(x - 40, 430, 80, 130); c.restore();
  for (const [d, e] of [[0, 1], [7, 0.5]] as const) for (const [w, f] of [[6.6 - d * 0.3, "#4A4238"], [4.2 - d * 0.25, "#E9E4D8"], [1.5 * e, "#FFFFFF"]] as const) { const X = B + 7 - d, Y = 434 + d; c.beginPath(); c.moveTo(x - X, 550); c.bezierCurveTo(x - X - 2, 480, x - X + 2, Y + 2, x, Y); c.bezierCurveTo(x + X - 2, Y + 2, x + X + 2, 480, x + X, 550); c.lineWidth = w; c.strokeStyle = f; c.lineCap = "round"; c.stroke(); }
  for (let i = 0; i < 7; i++) { const r = wuerfel(3950 + i * 37), q = i / 6 - 0.5; setze(m, zweigBild(m, "rand", HECKE, i % 5), x + q * 34, 449 + q * q * 26, 0.6 + r() * 0.16, false, r() * 6.28); setze(m, zweigBild(m, "rand", HECKE, (i + 2) % 5), x + q * 36, 547 + r() * 3, 0.56 + r() * 0.14, false, r() * 6.28); }
  for (let i = 0; i < 22; i++) { const r = wuerfel(3900 + i * 37 + Math.round(x)), s = i % 2 ? 1 : -1, y = 452 + Math.floor(i / 2) * 9; setze(m, zweigBild(m, "rand", HECKE, i % 5), x + s * (B + (y < 462 ? -7 : -4)), y, 0.5 + r() * 0.16, false, r() * 6.28); }
  for (const [dx, y, r, f] of [[-12, 456, 5.6, 0], [3, 450, 4.8, 1], [14, 462, 5.4, 2], [-4, 470, 6, 1], [-17, 478, 4.8, 2], [10, 484, 6, 0], [-9, 494, 5.2, 0], [17, 502, 4.6, 1], [1, 508, 5.4, 2], [-15, 516, 5, 1], [10, 524, 5.2, 0], [-4, 534, 4.6, 2]] as const) rose(c, x + dx, y, r, ROSE[f]);
  for (const s of [-1, 1]) pfosten(c, x + s * 27, 562, 8.8);
}
function torSchatten(m: Maler): void { const c = m.c; for (const x of [92, 1516]) { c.save(); c.beginPath(); c.rect(x - 60, DO + 5, 130, DU - DO - 10); c.clip(); const g = c.createLinearGradient(x - 26, 0, x + 54, 0); g.addColorStop(0, alpha("#2A1E0A", 0)); g.addColorStop(0.24, alpha("#2A1E0A", 0.5)); g.addColorStop(0.62, alpha("#2A1E0A", 0.42)); g.addColorStop(1, alpha("#2A1E0A", 0)); c.fillStyle = g; c.fillRect(x - 26, DO, 80, 60); c.restore(); } }
/** Die Rosenbögen stehen fest in den Durchlässen; gerufen wird einmal je Wegende. */
export const GARTENTOR = (m: Maler, _x: number, _y: number, _z: number, i: number): void => { if (i === 0) rosenbogen(m, 92); else if (i === 7) rosenbogen(m, 1516); };

// ---------- Denkmal ----------

function denkmalSchatten(m: Maler): void {
  const c = m.c, [x, y] = SOCKEL; schlagschatten(m, (k) => { k.beginPath(); k.ellipse(x + 76, y + 28, 24, 15, 0.24, 0, 6.2832); k.closePath(); k.moveTo(x + 10, y + 2); k.lineTo(x + 66, y + 14); k.lineTo(x + 64, y + 38); k.lineTo(x + 6, y + 26); k.closePath(); k.moveTo(x + 96, y + 20); k.lineTo(x + 118, y + 24); k.lineTo(x + 116, y + 32); k.lineTo(x + 94, y + 38); k.closePath(); }, 0, 0, 5, 0.36, "#2E2208"); bodenSchatten(c, x + 12, y + 16, 62, 40, 0.5, "#2E2208");
}
/** Runder Steintrog mit Blumen, darin auf einem Sockelstein der Affe. Gemalt um den Fuß (0, 0). */
function denkmal(c: Ctx): void {
  c.lineJoin = c.lineCap = "round"; const S0 = "#A7A3AA", D = "#3C3840";
  // Trog: achteckig, mit Rand und Vorderseite
  const ring = (rx: number, ry: number, dy: number): Pkt[] => Array.from({ length: 12 }, (_, i): Pkt => { const a = (i / 12) * 6.2832 + 0.2618; return [Math.cos(a) * rx, Math.sin(a) * ry + dy]; });
  const R1 = ring(43, 27, 0), R2 = ring(37, 23, 13), vorn = [11, 0, 1, 2, 3, 4, 5, 6]; zug(c, [...vorn.map((i) => R1[i]), ...[...vorn].reverse().map((i) => R2[i])]); c.strokeStyle = D; c.lineWidth = 4; c.stroke(); c.fillStyle = D; c.fill();
  vorn.slice(0, -1).forEach((i, k) => { const j = vorn[k + 1]; fuell(c, [R1[i], R1[j], R2[j], R2[i]], senk(c, R1[i][1], R2[i][1] + 2, shade(S0, -0.34 + k * 0.065), 0.04, 0.2), 1.3, D); });
  zug(c, ring(43, 27, 0)); c.fillStyle = shade(S0, 0.16); c.fill(); c.strokeStyle = D; c.lineWidth = 2; c.stroke(); zug(c, ring(41, 25.4, -0.8)); c.strokeStyle = alpha("#FFFFFF", 0.6); c.lineWidth = 1.4; c.stroke(); zug(c, ring(36, 21.6, 0)); c.fillStyle = "#2A3E10"; c.fill(); c.strokeStyle = D; c.lineWidth = 1.6; c.stroke();
  const r = wuerfel(717); for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt(i / 34), x = Math.cos(a) * d * 31, y = Math.sin(a) * d * 18; blatt(c, x, y, Math.atan2(y, x) + (r() - 0.5), 10, 3.6, i % 3 ? SCHNITT : TRIEB, 0.4 + r() * 0.4, false); }
  const bl = (n0: number, n1: number): void => { for (let i = n0; i < n1; i++) { const a = (i / 15) * 6.2832 + 0.2, d = i % 2 ? 0.94 : 0.72, x = Math.cos(a) * 31 * d, y = Math.sin(a) * 18.4 * d; gaensebluemchen(c, x, y, 3.9, wuerfel(i * 7 + 1), ["#FF6FB0", "#FFFFFF", "#FF9CCB"][i % 3], "#FFC93C"); } }; bl(7, 15);
  // Sockelstein
  c.fillStyle = "rgba(20,30,6,0.5)"; oval(c, 4, 7, 25, 9); c.fill(); fuell(c, [[-20, -6], [20, -6], [23, 7], [-23, 7]], senk(c, -6, 7, STATUE, 0.02, 0.34), 1.8, "#4A4236"); fuell(c, [[-17, -12], [17, -12], [20, -6], [-20, -6]], shade(STATUE, 0.18), 1.8, "#4A4236");
  c.save(); c.translate(-1, -8); c.scale(0.94, 0.96); affe(c); c.restore();
  bl(0, 7);
}
const KONTUR = "#554B3C";
/** Steinerne Form: Verlauf von links oben, Schattenkante rechts unten, heller Saum links oben. */
function steinform(c: Ctx, form: () => void, x: number, y: number, r: number, d = 0): void {
  form(); c.strokeStyle = KONTUR; c.lineWidth = 3.2; c.stroke(); const g = c.createRadialGradient(x - r * 0.45, y - r * 0.55, r * 0.1, x, y, r * 1.25); g.addColorStop(0, shade(STATUE, 0.42 + d)); g.addColorStop(0.45, shade(STATUE, 0.08 + d)); g.addColorStop(0.8, shade(STATUE, -0.2 + d)); g.addColorStop(1, shade(STATUE, -0.4 + d)); form(); c.fillStyle = g; c.fill();
  c.save(); form(); c.clip(); c.translate(-1.5, -1.7); form(); c.strokeStyle = alpha("#4E4434", 0.3); c.lineWidth = 2.6; c.stroke(); c.translate(3, 3.4); form(); c.strokeStyle = alpha("#FFFBEE", 0.55); c.lineWidth = 1.5; c.stroke(); c.restore();
}
/** Arm, Bein oder Schwanz: ein Schlauch mit Steinschattierung. */
function glied(c: Ctx, p: readonly Pkt[], b: number, d = 0): void {
  const z = (w: number, f: string, dx = 0, dy = 0): void => { c.beginPath(); c.moveTo(p[0][0] + dx, p[0][1] + dy); for (let i = 1; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], e = i === p.length - 2; c.quadraticCurveTo(ax + dx, ay + dy, (e ? bx : (ax + bx) / 2) + dx, (e ? by : (ay + by) / 2) + dy); } c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
  z(b + 3.2, KONTUR); z(b, shade(STATUE, -0.3 + d)); z(b * 0.74, shade(STATUE, -0.06 + d), -b * 0.1, -b * 0.1); z(b * 0.34, shade(STATUE, 0.28 + d), -b * 0.2, -b * 0.2);
}
/** Der steinerne Affe: Krone auf dem Kopf, eine Hand in der Hüfte, in der anderen die Siegesbanane. Füße bei y = 0. */
function affe(c: Ctx): void {
  glied(c, [[12, -18], [30, -8], [39, -20], [35, -33], [27, -30]], 6, -0.08);
  for (const s of [-1, 1]) glied(c, [[s * 9, -24], [s * 12, -14], [s * 11, -3]], 12.5, s > 0 ? -0.08 : 0);
  for (const s of [-1, 1]) steinform(c, () => oval(c, s * 13, -2, 10.4, 5.4), s * 13, -2, 10, s > 0 ? -0.06 : 0.02);
  // Banane und erhobener Arm
  glied(c, [[13, -50], [35, -52], [36, -74], [33, -96]], 10.5, -0.02);
  const ban = (): void => { c.beginPath(); c.moveTo(22, -134); c.lineTo(26.4, -136); c.bezierCurveTo(28, -130, 44, -124, 43, -108); c.bezierCurveTo(42, -96, 30, -89, 21, -90); c.lineTo(19.6, -93.4); c.bezierCurveTo(29, -98, 32, -106, 29.6, -115); c.bezierCurveTo(28, -122, 23, -126, 22, -134); c.closePath(); }; steinform(c, ban, 33, -110, 22, 0.16); c.beginPath(); c.moveTo(26.4, -130); c.bezierCurveTo(34, -122, 38, -116, 36.6, -107); c.bezierCurveTo(35, -99, 29, -94, 23, -92); c.strokeStyle = alpha("#5A4E3C", 0.5); c.lineWidth = 1.3; c.stroke(); fuell(c, [[21.6, -134], [26.6, -136.4], [27.4, -131.6], [22.6, -130]], shade(STATUE, -0.36), 1, KONTUR);
  for (const d of [0, 1, 2]) steinform(c, () => oval(c, 35.6 - d * 1.2, -109.5 + d * 4.8, 6.4, 2.9, -0.12), 35.6 - d * 1.2, -109.5 + d * 4.8, 5.4, 0.05);
  // Rumpf mit Bauchschild
  steinform(c, () => rund(c, [[-15, -56], [15, -56], [19, -34], [15, -16], [-15, -16], [-19, -34]], 11), 0, -36, 23); oval(c, -1, -33, 11.5, 14); c.fillStyle = alpha(shade(STATUE, 0.3), 0.75); c.fill(); c.strokeStyle = alpha("#5A4E3C", 0.45); c.lineWidth = 1.2; c.stroke(); oval(c, -1, -27, 1.6, 1.4); c.fillStyle = "#6A5E4A"; c.fill();
  glied(c, [[-14, -50], [-33, -44], [-31, -32], [-17, -28]], 10, 0.04); steinform(c, () => oval(c, -17, -28, 6.6, 6), -17, -28, 6.6, 0.06);
  // Kopf
  for (const s of [-1, 1]) { steinform(c, () => oval(c, s * 25 - 2, -79, 7.6, 9), s * 25 - 2, -79, 8.4, s > 0 ? -0.12 : 0); oval(c, s * 25 - 2, -78.6, 4, 5.4); c.fillStyle = alpha("#6A5E4A", 0.5); c.fill(); }
  steinform(c, () => rund(c, [[-20, -98], [-8, -106], [6, -106], [18, -98], [22, -82], [17, -66], [5, -59], [-9, -59], [-21, -66], [-26, -82]], 10), -2, -82, 27);
  // Gesicht: helle Maske, große Augen, Schnauze mit Lächeln
  weich(c, [[-16, -92], [-2, -84], [12, -92], [18, -80], [14, -67], [-2, -61], [-18, -67], [-22, -80]]); c.fillStyle = alpha(shade(STATUE, 0.42), 0.85); c.fill(); c.strokeStyle = alpha("#5A4E3C", 0.4); c.lineWidth = 1.2; c.stroke();
  for (const s of [-1, 1]) { const x = -2 + s * 8.4; oval(c, x, -82, 6.6, 7.8); c.fillStyle = "#EFE9DB"; c.fill(); c.strokeStyle = "#62574A"; c.lineWidth = 1.5; c.stroke(); oval(c, x + 1.4, -81, 3, 3.9); c.fillStyle = "#8C806C"; c.fill(); oval(c, x + 0.4, -83, 1.2, 1.4); c.fillStyle = "#FFFDF4"; c.fill(); c.save(); oval(c, x, -82, 6.6, 7.8); c.clip(); c.fillStyle = shade(STATUE, -0.04); c.fillRect(x - 8, -91, 16, 3.4); c.restore(); linie(c, [[x - 5, -87.6], [x + 5, -87.6]], "#62574A", 1.3); linie(c, [[x - s * 5, -93], [x, -94.6], [x + s * 5.4, -91.4]], "#6A5E4E", 2); }
  for (const s of [-1, 1]) { oval(c, -2 + s * 2.2, -73, 0.9, 1.2); c.fillStyle = "#62574A"; c.fill(); } c.beginPath(); c.moveTo(-11, -70); c.quadraticCurveTo(-2, -61.5, 8, -70.4); c.strokeStyle = "#5A4E3E"; c.lineWidth = 1.9; c.stroke(); linie(c, [[-12, -71], [-10.4, -69.4]], "#5A4E3E", 1.5); linie(c, [[7.4, -69.6], [9, -71.4]], "#5A4E3E", 1.5);
  // Krone
  const kr: Pkt[] = [[-17, -100], [-20, -117], [-11, -109], [-3, -122], [5, -110], [14, -118], [13, -101], [-2, -96]]; fuell(c, kr, senk(c, -122, -96, STATUE, 0.44, 0.16), 2.4, KONTUR); c.save(); zug(c, kr); c.clip(); c.fillStyle = alpha("#4E4434", 0.24); c.fillRect(3, -124, 14, 30); c.restore(); linie(c, [[-16.4, -103.4], [-2, -99.6], [12.6, -104.4]], alpha("#5A4E3C", 0.6), 1.4); for (const [x, y] of [[-20, -118], [-3, -123], [14, -119]] as const) { const g = c.createRadialGradient(x - 1, y - 1, 0.2, x, y, 3); g.addColorStop(0, "#FFFDF2"); g.addColorStop(1, shade(STATUE, -0.16)); kreis(c, x, y, 2.9, g, 1.4, KONTUR); } for (const [x, y] of [[-10, -103.6], [-2, -102], [6, -104]] as const) { oval(c, x, y, 1.6, 1.8); c.fillStyle = alpha("#6A5E4A", 0.7); c.fill(); }
  // Risse, Moos und Körnung
  c.strokeStyle = alpha("#4E4434", 0.6); c.lineWidth = 1; for (const p of [[[15, -96], [12, -91], [15, -87], [12, -83]], [[-12, -46], [-9, -42], [-12, -38]], [[9, -20], [12, -14], [10, -9]], [[39, -74], [36, -69], [38, -64]]] as Pkt[][]) { zug(c, p, false); c.stroke(); }
  for (const [x, y, a, b, n] of [[-17, -97, 6, 3.2, 1], [15, -54, 5.4, 2.6, 2], [-15, -4, 6, 2.6, 3], [14, 1, 5, 2, 4], [-28, -48, 4.4, 2.6, 5], [41, -116, 3, 2.4, 6], [-22, -74, 2.6, 4, 7]] as const) { const r = wuerfel(n * 13 + 2); rund(c, klecks(x, y, a, b, r, 11, 0.5), 1.2); c.fillStyle = "#7FA83C"; c.fill(); rund(c, klecks(x - 0.8, y - 0.8, a * 0.6, b * 0.6, r, 9, 0.5), 1); c.fillStyle = "#A8CC5A"; c.fill(); }
  for (let i = 0; i < 60; i++) { const r = wuerfel(i * 37 + 900), a = r() * 6.28, d = Math.sqrt(r()) * 21, kopf = i % 2; oval(c, (kopf ? -2 : 0) + Math.cos(a) * d * (kopf ? 1 : 0.7), (kopf ? -82 : -36) + Math.sin(a) * d * 0.9, 0.7, 0.6); c.fillStyle = alpha(r() > 0.5 ? "#FFFFFF" : "#5A4E3C", 0.3); c.fill(); }
}
export const gartenFiguren = (_def: MapDef): Figur[] => [{ x: SOCKEL[0], y: SOCKEL[1] + 20, l: 56, o: 176, b: 112, h: 196, male: (c) => { c.save(); c.translate(SOCKEL[0], SOCKEL[1]); denkmal(c); c.restore(); } }];

// ---------- Rasensprenger ----------

function sprenger(m: Maler, x: number, y: number): void {
  const c = m.c; if (!sichtbar(m, x, y, 160)) return;
  const g = c.createRadialGradient(x, y, 4, x, y, 110); g.addColorStop(0, alpha("#0E5A2E", 0.3)); g.addColorStop(1, alpha("#0E5A2E", 0)); c.save(); c.translate(x, y); c.scale(1, 0.46); c.translate(-x, -y); c.fillStyle = g; c.fillRect(x - 110, y - 110, 220, 220); c.restore();
  // Schlauch bis unter die untere Hecke
  for (const [w, f] of [[6.4, "#123A1A"], [4, "#2E9A4A"], [1.4, "#8FE08A"]] as const) { c.beginPath(); c.moveTo(x, y + 2); c.bezierCurveTo(x - 30, y + 26, x - 64, y - 4, x - 82, y + 22); c.bezierCurveTo(x - 92, y + 38, x - 78, y + 48, x - 74, y + 66); c.lineWidth = w; c.strokeStyle = f; c.lineCap = "round"; c.stroke(); }
  bodenSchatten(c, x + 4, y + 3, 15, 7, 0.5, SCHATTEN); linie(c, [[x - 11, y + 4], [x + 11, y + 4]], K, 6); linie(c, [[x - 11, y + 4], [x + 11, y + 4]], "#F2B632", 3.4); linie(c, [[x - 6, y + 6.4], [x + 6, y - 2]], K, 5); linie(c, [[x - 6, y + 6.4], [x + 6, y - 2]], "#D9922A", 2.8); kreis(c, x, y, 5, "#E8503A", 1.8); kreis(c, x - 1.2, y - 1.6, 1.7, "#FFC4B0");
}
function wasserbogen(Lb: LebenBild): void {
  const c = Lb.c, [x, y] = SPRENGER, w = Math.sin(Lb.t * 0.62), R0 = 92; c.lineCap = "round";
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.13 + w * 0.5, zx = x + Math.sin(a + w * 0.7) * R0 * (1 + i * 0.02), zy = y - 12 + Math.cos(i * 1.3) * 9, hx = (x + zx) / 2, hy = y - 74 - (4 - Math.abs(i - 4)) * 4;
    c.beginPath(); c.moveTo(x, y - 4); c.quadraticCurveTo(hx, hy, zx, zy); c.strokeStyle = alpha("#E8FBFF", 0.3); c.lineWidth = 2; c.stroke();
    for (let k = 0; k < 4; k++) { const q = mod(Lb.t * 0.9 + k / 4 + i * 0.11, 1), u = 1 - q, X = u * u * x + 2 * u * q * hx + q * q * zx, Y = u * u * (y - 4) + 2 * u * q * hy + q * q * zy; oval(c, X, Y, 1.9 - q * 0.7, 2.4 - q * 0.9); c.fillStyle = alpha("#FFFFFF", 0.9); c.fill(); }
    fleck(c, "#FFFFFF", zx, zy, 9, 4.5, 0.3 + 0.16 * Math.sin(Lb.t * 9 + i * 2));
  }
  // kleiner Regenbogen im Sprühnebel
  const s = Math.max(0, Math.cos(Lb.t * 0.62)) * 0.26; if (s > 0.03) for (const [d, f] of [[0, "#FF6A6A"], [3.4, "#FFD84A"], [6.8, "#6AE07A"], [10.2, "#6AB8FF"]] as const) { c.beginPath(); c.ellipse(x + w * 26, y - 12, 62 - d, 50 - d, 0, 3.6, 5.8); c.strokeStyle = alpha(f, s); c.lineWidth = 3.4; c.stroke(); }
}

// ---------- Bewegung ----------

/** Bewegung am Boden, unter den Figuren. */
export function gartenBoden(Lb: LebenBild): void {
  TRIEBE.forEach((t, i) => { if (i % 2 === 0) trieb(Lb.c, t, Math.sin(Lb.t * 1.3 + i * 1.1 + t.y / 90) * 0.13 + Math.sin(Lb.t * 3.1 + i) * 0.035); });
  wasserbogen(Lb); wolkenschatten(Lb, "#1C4A0C", 0.14);
}

interface Vogel { bauch: string; ruecken: string; fluegel: string; orte: Pkt[] }
const VOEGEL: Vogel[] = [
  { bauch: "#FFD84A", ruecken: "#3E8FD8", fluegel: "#2A5FA8", orte: [[568, 214], [330, 34], [804, 560], [1036, 250], [700, 30]] },
  { bauch: "#FF8A4A", ruecken: "#8A6440", fluegel: "#5E4028", orte: [[1036, 540], [1310, 36], [1508, 260], [804, 660], [1230, 878]] },
  { bauch: "#F4F0E4", ruecken: "#5A6472", fluegel: "#323A46", orte: [[96, 300], [566, 560], [420, 876], [90, 690], [960, 32]] },
];
const vogelBilder = new Map<string, CanvasImageSource>();
/** Kleiner runder Vogel von der Seite (schaut nach rechts); `f` = Flügelstellung: 0 angelegt, 1 oben, 2 unten. */
function vogelBild(v: number, f: number): CanvasImageSource {
  const key = `${v}-${f}`, da = vogelBilder.get(key); if (da) return da;
  const { cv, c } = leinwand(150, 150), V = VOEGEL[v]; c.setTransform(3, 0, 0, 3, 75, 84); c.lineJoin = c.lineCap = "round"; c.strokeStyle = "#1E1A1A"; c.lineWidth = 1.5;
  const kl = (p: Pkt[], farbe: string): void => { weich(c, p); c.fillStyle = farbe; c.fill(); c.stroke(); };
  if (f === 2) kl([[-4, -3], [3, -3], [-2, 13], [-10, 10]], shade(V.fluegel, -0.2));
  kl([[-8, -4], [-19, -7], [-20, -2], [-8, 1]], V.fluegel);
  if (!f) for (const x of [-1, 3]) { c.beginPath(); c.moveTo(x, 6); c.lineTo(x + 0.6, 10); c.lineTo(x + 2.6, 10); c.stroke(); }
  kl([[-10, -5], [0, -10], [9, -5], [10, 3], [3, 8], [-7, 6]], V.bauch); c.save(); weich(c, [[-10, -5], [0, -10], [9, -5], [10, 3], [3, 8], [-7, 6]]); c.clip(); c.fillStyle = V.ruecken; weich(c, [[-14, -14], [10, -14], [5, -4], [-4, -1], [-14, 2]]); c.fill(); c.restore();
  oval(c, 7.4, -9, 6.6, 6.2); c.fillStyle = V.ruecken; c.fill(); c.stroke(); oval(c, 9.4, -7.4, 3.6, 3.2); c.fillStyle = v === 1 ? V.bauch : "#FFFFFF"; c.fill(); c.beginPath(); c.moveTo(13, -10); c.lineTo(18.4, -8); c.lineTo(13, -6.4); c.closePath(); c.fillStyle = "#F2A024"; c.fill(); c.lineWidth = 1.1; c.stroke(); oval(c, 9, -10.2, 1.5, 1.8); c.fillStyle = "#16120E"; c.fill(); oval(c, 9.5, -10.9, 0.55, 0.6); c.fillStyle = "#FFFFFF"; c.fill(); c.lineWidth = 1.5;
  if (f === 1) kl([[-3, -6], [4, -7], [-1, -24], [-11, -21]], V.fluegel); else if (!f) kl([[-9, -4], [2, -6], [3, 1], [-7, 5], [-13, 1]], V.fluegel);
  vogelBilder.set(key, cv as CanvasImageSource); return cv as CanvasImageSource;
}
/** Die Vögel sitzen auf den Hecken, hüpfen ein wenig und fliegen dann in einem Bogen zur nächsten. */
function voegel(Lb: LebenBild): void {
  const c = Lb.c, FLUG = 2.6;
  VOEGEL.forEach((V, v) => {
    const T = 10.5 + v * 1.7, z = Lb.t + v * 4.3, k = Math.floor(z / T), s = z - k * T, n = V.orte.length, [ax, ay] = V.orte[mod(k, n)], [bx, by] = V.orte[mod(k + 1, n)], sitz = T - FLUG;
    let x = ax, y = ay, f = 0, hoch = 0, blick = bx >= ax ? 1 : -1, neig = 0;
    if (s < sitz) {
      // alle 1,6 s ein Hüpfer zur Seite; dazwischen pickt er
      const h = s / 1.6, i = Math.floor(h), q = Math.min(1, (h - i) * 4.5), r = (m: number): number => (m <= 0 ? 0 : (wuerfel(k * 31 + m * 7 + v)() - 0.5) * 26), dx = r(i) + (r(i + 1) - r(i)) * q, letzte = i >= Math.floor(sitz / 1.6);
      x += letzte ? r(i) : dx; hoch = letzte ? 0 : Math.sin(q * 3.1416) * 9; blick = r(i + 1) >= r(i) ? 1 : -1; if (q >= 1 && Math.sin(s * 9) > 0.55) neig = 0.5;
      fleck(c, "#0A2404", x + 2, y + 8, 12, 5, 0.5 - hoch * 0.02);
    } else {
      const q = (s - sitz) / FLUG, w = q * q * (3 - 2 * q), i = Math.floor(sitz / 1.6), x0 = ax + (wuerfel(k * 31 + i * 7 + v)() - 0.5) * 26; x = x0 + (bx - x0) * w; y = ay + (by - ay) * w; hoch = Math.sin(q * 3.1416) * 74 + Math.sin(Lb.t * 13) * 2; f = Math.sin(Lb.t * 26 + v) > 0 ? 1 : 2; neig = -0.3 * Math.cos(q * 3.1416);
      c.fillStyle = "rgba(20,50,10,0.18)"; oval(c, x + 16, y + 14, 12, 4.5); c.fill();
    }
    c.save(); c.translate(x, y - hoch); c.scale(blick, 1); c.rotate(neig); c.drawImage(vogelBild(v, f), -25, -28, 50, 50); c.restore();
  });
}
/** Bewegung über den Figuren. */
export function gartenOben(Lb: LebenBild): void {
  const c = Lb.c;
  // Pollen im Licht und einzelne Rosenblätter
  for (let i = 0; i < 16; i++) { const r = wuerfel(i * 19 + 5), q = mod(Lb.t * (0.012 + r() * 0.014) + r(), 1), x = 60 + q * 1520, y = 110 + r() * 700 + Math.sin(q * 17 + i) * 26, g = 2.6 + r() * 2.4; fleck(c, "#FFF8B0", x, y, g, g, huegel(q, 0.12) * (0.5 + 0.4 * Math.sin(Lb.t * 1.7 + i * 2))); }
  for (let i = 0; i < 7; i++) { const r = wuerfel(i * 29 + 11), q = mod(Lb.t / (17 + r() * 8) + r(), 1), links = i % 2, x = (links ? 96 : 1512) + (links ? 1 : -1) * q * (340 + r() * 300), y = 470 + Math.sin(q * 11 + i) * 30 + q * (r() - 0.3) * 260; c.save(); c.globalAlpha = huegel(q, 0.1); c.translate(x, y); c.rotate(Lb.t * 0.8 + i); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(Lb.t * 1.4 + i))); oval(c, 0, 0, 5.4, 3.6); c.fillStyle = ROSE[i % 3]; c.fill(); c.strokeStyle = "rgba(150,40,90,0.5)"; c.lineWidth = 0.9; c.stroke(); c.restore(); }
  falter(Lb, [[330, 690, "#FFB42E"], [1260, 300, "#7FB8FF"], [690, 790, "#FF8FC0"]]); voegel(Lb);
}

// ---------- Hindernisse ----------

/** Steinbank mit geschwungenen Füßen und Rückenlehne. */
export function steinbank(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const f = "#BEB8B2", k = "#3E3A3C", r0 = wuerfel(Math.round(rnd() * 1e6)); bodenSchatten(c, x + r * 0.24, y + r * 0.62, r * 1.5, r * 0.56, 0.5, SCHATTEN); c.save(); c.translate(x, y); c.scale(r / 33, r / 33); c.lineJoin = c.lineCap = "round";
  // Lehne mit Muschelbogen
  const le: Pkt[] = [[-31, -2], [-31, -24], [-24, -31], [-10, -31], [0, -40], [10, -31], [24, -31], [31, -24], [31, -2]]; rund(c, le.map(([a, b]) => [a + 2, b - 3] as Pkt), 5); c.fillStyle = shade(f, 0.26); c.fill(); c.strokeStyle = k; c.lineWidth = 2; c.stroke(); rund(c, le, 5); c.fillStyle = senk(c, -40, 0, f, 0.12, 0.26); c.fill(); c.stroke(); rund(c, le.map(([a, b]) => [a * 0.84, b * 0.84 - 2] as Pkt), 4); c.strokeStyle = alpha("#3E3A3C", 0.45); c.lineWidth = 1.4; c.stroke(); for (let i = -2; i <= 2; i++) linie(c, [[i * 1.6, -19], [i * 5, -30 + Math.abs(i) * 2]], alpha("#3E3A3C", 0.5), 1.3); kreis(c, 0, -18, 3, shade(f, 0.2), 1.3, k);
  // Füße
  for (const s of [-1, 1]) { const p: Pkt[] = [[s * 15, 6], [s * 29, 6], [s * 27, 14], [s * 31, 25], [s * 13, 25], [s * 18, 14]]; rund(c, p, 2.5); c.fillStyle = senk(c, 6, 25, shade(f, s > 0 ? -0.18 : -0.04), 0, 0.3); c.fill(); c.strokeStyle = k; c.lineWidth = 2; c.stroke(); }
  // Sitzfläche
  fuell(c, [[-31, -3], [31, -3], [35, 4], [-35, 4]], shade(f, 0.32), 2, k); fuell(c, [[-35, 4], [35, 4], [35, 10], [-35, 10]], senk(c, 4, 10, shade(f, -0.08), 0.04, 0.2), 2, k); linie(c, [[-33, 5.4], [33, 5.4]], alpha("#FFFFFF", 0.55), 1.3);
  linie(c, [[12, -3], [9, 0], [13, 4], [11, 10]], alpha("#4A4446", 0.7), 1.2); for (let i = 0; i < 24; i++) { c.fillStyle = alpha(r0() > 0.5 ? "#FFFFFF" : "#4A4446", 0.28); oval(c, -30 + r0() * 60, -26 + r0() * 34, 0.9, 0.7); c.fill(); }
  for (const [a, b, w, h] of [[-26, -3, 7, 2.8], [22, -29, 6, 3], [30, 8, 4, 3]] as const) { rund(c, klecks(a, b, w, h, r0, 11, 0.5), 1.4); c.fillStyle = "#78AA38"; c.fill(); rund(c, klecks(a - 0.8, b - 0.8, w * 0.6, h * 0.6, r0, 9, 0.5), 1); c.fillStyle = "#A6D05A"; c.fill(); }
  c.restore(); graesBueschel(c, x - r * 0.86, y + r * 0.84, r * 0.4, ["#3E8A1E", "#62B02E", "#98D64A"], r0, 7); graesBueschel(c, x + r * 0.9, y + r * 0.86, r * 0.36, ["#3E8A1E", "#62B02E", "#98D64A"], r0, 6);
}
/** Steinerner Kübel voller bunter Blumen. */
export function blumenkuebel(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const f = "#C2B8A8", k = "#453E36", r0 = wuerfel(Math.round(rnd() * 1e6)); bodenSchatten(c, x + r * 0.3, y + r * 0.78, r * 1.4, r * 0.56, 0.52, SCHATTEN); c.save(); c.translate(x, y); c.scale(r / 28, r / 28); c.lineJoin = c.lineCap = "round";
  fuell(c, [[-12, 24], [12, 24], [14, 29], [-14, 29]], senk(c, 24, 29, f, 0, 0.3), 2, k); fuell(c, [[-7, 17], [7, 17], [9, 24], [-9, 24]], senk(c, 17, 24, f, -0.1, 0.34), 2, k);
  c.beginPath(); c.moveTo(-23, -4); c.bezierCurveTo(-22, 10, -12, 19, 0, 19); c.bezierCurveTo(12, 19, 22, 10, 23, -4); c.closePath(); const g = c.createLinearGradient(-23, 0, 23, 0); g.addColorStop(0, shade(f, 0.2)); g.addColorStop(0.3, shade(f, 0.3)); g.addColorStop(0.65, shade(f, -0.1)); g.addColorStop(1, shade(f, -0.42)); c.fillStyle = g; c.fill(); c.strokeStyle = k; c.lineWidth = 2.2; c.stroke();
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 6, 0); c.quadraticCurveTo(i * 5, 11, i * 2.2, 17); c.strokeStyle = alpha(k, 0.34); c.lineWidth = 1.3; c.stroke(); } c.beginPath(); c.moveTo(-20, 3); c.quadraticCurveTo(-10, 12, 0, 4); c.quadraticCurveTo(10, 12, 20, 3); c.strokeStyle = alpha("#FFFBEE", 0.6); c.lineWidth = 2; c.stroke();
  rrundeck(c, -26, -9, 52, 8, 3.5); c.fillStyle = senk(c, -9, -1, f, 0.32, 0.16); c.fill(); c.strokeStyle = k; c.lineWidth = 2.2; c.stroke(); rund(c, klecks(-17, -6, 6, 2.4, r0, 10, 0.5), 1.2); c.fillStyle = "#86B644"; c.fill();
  // Blätterkuppel und Blüten
  for (const [n, d, l, h] of [[11, 9, 17, 0.2], [9, 5, 15, 0.45], [6, 1, 12, 0.7]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + r0() * 0.4; if (Math.sin(a) > 0.55) continue; blatt(c, Math.cos(a) * d * 1.3, -17 + Math.sin(a) * d * 0.9, a, l * (0.86 + r0() * 0.3), l * 0.34, i % 3 ? SCHNITT : TRIEB, h, false); }
  const fs = r0() > 0.5 ? ["#FF5E98", "#FFD23F", "#FFFFFF"] : ["#B57BFF", "#FF7A4F", "#FFF0A0"]; for (const [a, b, q, j] of [[-17, -13, 6, 0], [17, -13, 6, 1], [-9, -22, 6.6, 1], [9, -22, 6.4, 0], [0, -14, 6.8, 2], [-20, -22, 4.8, 2], [20, -23, 5, 2], [0, -31, 6, 0], [-11, -32, 4.6, 2], [11, -32, 4.8, 1]] as const) gaensebluemchen(c, a + (r0() - 0.5) * 2, b + (r0() - 0.5) * 2, q, r0, fs[j], j === 1 ? "#C85A1A" : "#FFC21E");
  // ein Trieb hängt über den Rand
  c.beginPath(); c.moveTo(18, -6); c.bezierCurveTo(26, 0, 24, 8, 27, 13); c.strokeStyle = "#2F6A1E"; c.lineWidth = 2; c.stroke(); for (const [a, b, w] of [[22, -1, 0.9], [25, 5, 2.4], [26, 10, 0.8]] as const) blatt(c, a, b, w, 9, 3.4, TRIEB, 0.6, false);
  c.restore();
}
/** Kugelrund geschnittener Buchsbaum im Steintopf. */
export function buchskugel(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const f = "#AFA59C", k = "#3E3830", r0 = wuerfel(Math.round(rnd() * 1e6)); bodenSchatten(c, x + r * 0.34, y + r * 0.62, r * 1.5, r * 0.72, 0.55, SCHATTEN);
  fuell(c, [[x - r * 0.52, y + r * 0.34], [x + r * 0.52, y + r * 0.34], [x + r * 0.4, y + r * 0.94], [x - r * 0.4, y + r * 0.94]], senk(c, y + r * 0.34, y + r * 0.94, f, 0.02, 0.34), 2.2, k); rrundeck(c, x - r * 0.6, y + r * 0.36, r * 1.2, r * 0.17, 3); c.fillStyle = shade(f, 0.2); c.fill(); c.strokeStyle = k; c.lineWidth = 2; c.stroke(); linie(c, [[x - r * 0.2, y + r * 0.6], [x - r * 0.16, y + r * 0.88]], alpha("#FFFFFF", 0.4), 2);
  // Kugel aus vielen Blättern: unten dunkel, oben links hell
  const X = x, Y = y - r * 0.3, R0 = r * 0.96; oval(c, X, Y, R0 * 0.98, R0 * 0.94); c.fillStyle = "#1D4A12"; c.fill(); c.strokeStyle = "#12300A"; c.lineWidth = 3; c.stroke();
  const P: [number, number, number][] = []; for (let i = 0; i < 120; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 120) * 0.93; P.push([Math.cos(a) * d, Math.sin(a) * d * 0.96, d]); }
  P.sort((a, b) => b[2] - a[2]); for (const [a, b, d] of P) { const l = r * (0.27 - d * 0.03) * (0.86 + r0() * 0.28), h = 0.5 - a * 0.26 - b * 0.42 + (r0() - 0.5) * 0.2; blatt(c, X + a * R0, Y + b * R0, Math.atan2(b + 0.25, a) + (r0() - 0.5) * 1.1, l, l * 0.38, SCHNITT, Math.max(0, Math.min(1, h)), false); }
  c.save(); oval(c, X, Y, R0, R0 * 0.96); c.clip(); const g = c.createRadialGradient(X - r * 0.34, Y - r * 0.42, r * 0.1, X, Y, r * 1.1); g.addColorStop(0, alpha("#E6FF9A", 0.34)); g.addColorStop(0.45, alpha("#E6FF9A", 0)); g.addColorStop(0.7, alpha("#08240A", 0.04)); g.addColorStop(1, alpha("#08240A", 0.5)); c.fillStyle = g; c.fillRect(X - r * 1.1, Y - r * 1.1, r * 2.2, r * 2.2); c.restore();
}

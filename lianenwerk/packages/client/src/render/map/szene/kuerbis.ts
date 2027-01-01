// Karte „Kürbisnacht“: violett-braune Nachterde, der Weg aus roten Lehmplatten zeichnet ein grinsendes Kürbisgesicht, die
// Augen sind leuchtend grüne Tümpel. Am Rand Moosflecken mit Kürbissen und Ranken, oben ein krummer Zaun mit Wurzelbogen,
// rechts ein Hexenkessel auf glühenden Scheiten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, linie, niete, senk, walze } from "./bau";
import { dickichte, freieStellen, maleTore, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { aussen, wiese } from "./boden";
import { gewaechs, type Rinde, type Rohr } from "./holz";
import { BUSCH_R, buschBild, graesBueschel, stein, type Laubton } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, klecks, mix, ortSeed, oval, rund, schein, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, weichAlle } from "./wasser";
import { alle, amWeg, wegAbstand, wegStuecke } from "./wege";

const SCHATTEN = "#0E060C";
const MOOS: Laubton = { tief: "#2A2A0A", dunkel: "#3E3E10", mittel: "#5A5A18", hell: "#7E7A22", licht: "#A8A032" };
const GRAS: [string, string, string] = ["#2A2618", "#454022", "#6A6230"];
const WURZEL: Rinde = { grund: "#5A2A18", kontur: "#1A0A06", licht: "#A85A34", furche: "#2E120A" };
const LEHM = ["#A34C3A", "#9C4636", "#AC563E", "#96422F", "#A85238"];

export const KUERBIS_R = 46;
/** Kürbis mit Rippen und Stiel; `gesicht` schneidet ein leuchtendes Grinsen hinein. */
export function kuerbisBild(m: Maler, v: number, gesicht = false): Bild {
  return baustein(m, `kuerbis-${v}-${gesicht}`, 116, 108, 58, 58, (c) => kuerbis(c, 0, 0, 44, wuerfel(300 + v), gesicht));
}
export function kuerbis(c: Ctx, x: number, y: number, r: number, rnd: () => number, gesicht = false): void {
  const f = mix("#C8641A", "#E88A22", rnd());
  c.save(); c.translate(x, y); oval(c, r * 0.14, r * 0.5, r * 1.1, r * 0.46); c.fillStyle = alpha(SCHATTEN, 0.5); c.fill();
  // Rippen von außen nach innen
  for (const [dx, w, h] of [[-0.66, 0.42, 0.66], [0.66, 0.42, 0.66], [-0.38, 0.46, 0.76], [0.38, 0.46, 0.76], [0, 0.42, 0.8]] as const) {
    oval(c, dx * r, 0, w * r, h * r); const g = c.createRadialGradient(dx * r - r * 0.16, -r * 0.34, r * 0.06, dx * r, 0, r * 0.84); g.addColorStop(0, shade(f, 0.38)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.46)); c.fillStyle = g; c.fill(); c.strokeStyle = "#4A1A08"; c.lineWidth = Math.max(1.4, r * 0.05); c.stroke();
  }
  oval(c, -r * 0.34, -r * 0.44, r * 0.22, r * 0.1, -0.4); c.fillStyle = "rgba(255,236,190,0.5)"; c.fill();
  // Stiel
  c.beginPath(); c.moveTo(-r * 0.16, -r * 0.66); c.quadraticCurveTo(-r * 0.1, -r * 0.94, r * 0.06, -r * 1.12); c.lineTo(r * 0.26, -r * 1.04); c.quadraticCurveTo(r * 0.14, -r * 0.84, r * 0.2, -r * 0.66); c.closePath(); c.fillStyle = "#6E7A26"; c.fill(); c.strokeStyle = "#24260A"; c.lineWidth = 1.8; c.stroke(); linie(c, [[-r * 0.04, -r * 0.7], [r * 0.12, -r * 1.04]], "#B4BC52", 1.6);
  if (gesicht) {
    const loch = (p: Pkt[]): void => { zug(c, p.map(([a, b]) => [a * r, b * r] as Pkt)); const g = c.createRadialGradient(0, r * 0.1, r * 0.1, 0, 0, r * 0.8); g.addColorStop(0, "#FFFBC8"); g.addColorStop(0.6, "#FFD03A"); g.addColorStop(1, "#FF8A1A"); c.fillStyle = g; c.fill(); c.strokeStyle = "#4A1A08"; c.lineWidth = r * 0.06; c.lineJoin = "round"; c.stroke(); };
    loch([[-0.58, -0.02], [-0.3, -0.38], [-0.14, 0]]); loch([[0.58, -0.02], [0.3, -0.38], [0.14, 0]]);
    loch([[-0.66, 0.18], [-0.42, 0.28], [-0.3, 0.16], [-0.14, 0.3], [0.14, 0.3], [0.3, 0.16], [0.42, 0.28], [0.66, 0.18], [0.44, 0.52], [0.26, 0.42], [0.1, 0.6], [-0.1, 0.6], [-0.26, 0.42], [-0.44, 0.52]]);
  }
  c.restore();
}
export const KUERBISTOR = (m: Maler, x: number, y: number, z: number, i: number): void => { setzePflanze(m, buschBild(m, "moos", MOOS, i % 4, false), BUSCH_R, x, y, 0.8 + z * 0.24, z > 0.5, SCHATTEN); if (i % 3 === 1) setze(m, kuerbisBild(m, i % 4), x + 18, y + 24, 0.7, z > 0.5); };

export function maleKuerbis(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 301;
  wiese(m, { stufen: ["#140A10", "#22121B", "#301C27", "#3C2432", "#4A2E40", "#5A3A50"], hell: "#7A5068", dunkel: "#150A10" }, S, schattenKarte(def, rt, 0.34));
  // violetter Dunst entlang des Weges, grüner Schimmer um Augen und Kessel
  c.save(); for (const [b, a] of [[230, 0.07], [180, 0.08], [140, 0.1], [108, 0.12]] as const) alle(c, rt, b, alpha("#9A6488", a)); c.restore();
  const k = def.deko.find((d) => d.typ === "hexenkessel"), kx = (k?.position[0] ?? 27) * CELL, ky = (k?.position[1] ?? 5) * CELL;
  schein(c, kx - 30, ky + 30, 330, "#5CE02A", 0.24); schein(c, kx - 190, ky + 440, 300, "#2FA04A", 0.24);
  erdkrumen(m, S);
  lehmweg(m, rt, S);
  moosflecken(m, def, S);
  schleimaugen(m, gewaesserVon(def), S);
  streu(m, def, rt, S);
  zaun(m); wurzelbogen(m, def, rt);
  froschschild(c, 532, 246);
  kuerbisfeld(m, def, rt, S);
  if (k) hexenkessel(m, kx, ky);
  maleTore(m, rt, KUERBISTOR);
}

function erdkrumen(m: Maler, S: number): void {
  if (!m.fein) return; const c = m.c, r = wuerfel(S + 2);
  for (let i = 0; i < 1500; i++) { const r = wuerfel(6004 + i * 37); const x = -500 + r() * 2600, y = -400 + r() * 1700, g = 1 + r() * 2.4, h = r(); if (!sichtbar(m, x, y, 6)) continue; c.fillStyle = alpha(h > 0.6 ? "#8A6478" : "#0C0509", 0.26 + r() * 0.3); oval(c, x, y, g, g * 0.75); c.fill(); }
  for (let i = 0; i < 46; i++) { const r = wuerfel(10005 + i * 37); let x = -200 + r() * 2000, y = -100 + r() * 1100, a = r() * 6.28; if (!sichtbar(m, x, y, 80)) continue; c.beginPath(); c.moveTo(x, y); for (let q = 0; q < 6; q++) { a += (r() - 0.5) * 1.2; x += Math.cos(a) * 15; y += Math.sin(a) * 12; c.lineTo(x, y); } c.strokeStyle = alpha("#0E060C", 0.35); c.lineWidth = 1.5; c.stroke(); }
}

/** Längliche Lehmplatten mit runden Ecken, dazwischen kleine Brocken. */
function lehmweg(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c, z = wuerfel(S + 6), B = 28;
  c.save(); for (const [b, a] of [[84, 0.2], [74, 0.34], [64, 0.4]] as const) alle(c, rt, b, alpha("#170A10", a)); c.restore();
  for (const w of wegStuecke(rt, z, () => (z() < 0.24 ? 30 + z() * 12 : 74 + z() * 84), 12, 4.4)) {
    const [mx, my] = amWeg(w.p, (w.s0 + w.s1) / 2), r = wuerfel(ortSeed(mx, my, 5)), l = w.s1 - w.s0; if (!sichtbar(m, mx, my, 120)) continue;
    const klein = l < 44, b = klein ? B * (0.62 + r() * 0.2) : B * (0.92 + r() * 0.12), n = Math.max(2, Math.round(l / 17)), P: Pkt[] = [], e = Math.min(l * 0.3, 13);
    const punkt = (s: number, o: number): void => { const [x, y] = amWeg(w.p, s, o); P.push([x, y]); };
    for (let i = 0; i <= n; i++) { const q = i / n, ecke = i === 0 || i === n ? 0.68 : 1; punkt(w.s0 + q * l, -b * ecke + (r() - 0.5) * 4.6); } punkt(w.s1 + 1.5, 0);
    for (let i = n; i >= 0; i--) { const q = i / n, ecke = i === 0 || i === n ? 0.68 : 1; punkt(w.s0 + q * l, b * ecke + (r() - 0.5) * 4.6); } punkt(w.s0 - 1.5, 0);
    const gruen = Math.max(0, 1 - Math.hypot(mx - 1330, my - 330) / 330) * 0.3 + Math.max(0, 1 - Math.hypot(mx - 1120, my - 690) / 220) * 0.2;
    const f = mix(shade(LEHM[Math.floor(r() * 5)], (r() - 0.5) * 0.1), "#8A7A2E", gruen);
    rund(c, P.map(([x, y]) => [x + 1, y + 5] as Pkt), e); c.fillStyle = "#2A0F10"; c.fill();
    rund(c, P, e); const g = c.createLinearGradient(mx, my - 30, mx, my + 32); g.addColorStop(0, shade(f, 0.14)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.26)); c.fillStyle = g; c.fill();
    if (!m.fein) continue;
    c.save(); c.clip(); c.lineWidth = 5; c.strokeStyle = alpha("#E08A6A", 0.3); rund(c, P.map(([x, y]) => [x + 1, y + 1.8] as Pkt), e); c.stroke(); c.lineWidth = 7; c.strokeStyle = alpha("#3A1210", 0.34); rund(c, P.map(([x, y]) => [x - 2, y - 2.6] as Pkt), e); c.stroke();
    for (let i = 0, N = Math.round(l / 3.4); i < N; i++) { const [x, y] = amWeg(w.p, w.s0 + r() * l, (r() - 0.5) * 54), q = 0.8 + r() * 1.5, h = r(); c.fillStyle = alpha(h > 0.5 ? "#D88A6A" : "#4A1A16", 0.34); oval(c, x, y, q * 1.4, q); c.fill(); }
    if (!klein && r() < 0.6) { const [x, y] = amWeg(w.p, w.s0 + l * (0.2 + r() * 0.6), (r() - 0.5) * 26), q = 3 + r() * 3; oval(c, x + 0.8, y + 1.6, q, q * 0.8); c.fillStyle = "#4A2420"; c.fill(); oval(c, x, y, q, q * 0.8); c.fillStyle = "#B49A94"; c.fill(); oval(c, x - q * 0.3, y - q * 0.3, q * 0.4, q * 0.24); c.fillStyle = "#EBDAD4"; c.fill(); }
    c.restore();
  }
  // dunkle Grasbüschel an der Kante
  if (m.fein) for (const p of rt.paths) for (let s = -200; s < p.length * CELL + 200; s += 46) for (const o of [-1, 1]) { const r = wuerfel(ortSeed(s, o * 33, S)); if (r() > 0.34) continue; const [x, y] = amWeg(p, s, o * (34 + r() * 8)); if (sichtbar(m, x, y, 30) && wegAbstand(rt, x, y) > 30) graesBueschel(c, x, y + 5, 17 + r() * 15, GRAS, r, 8); }
}

/** Grüner Schleim: dunkler Rand, leuchtende Haut mit hellen Adern. */
function schleimaugen(m: Maler, ps: Pkt[][], S: number): void {
  const c = m.c;
  c.save(); for (const [w, f, a] of [[110, "#3A7A10", 0.12], [74, "#2E5E0C", 0.26], [40, "#16300A", 0.7]] as const) { weichAlle(c, ps); c.lineWidth = w; c.strokeStyle = alpha(f, a); c.lineJoin = "round"; c.stroke(); }
  weichAlle(c, ps); c.lineWidth = 22; c.strokeStyle = "#0E5A12"; c.stroke(); weichAlle(c, ps, -1, -1.5); c.lineWidth = 13; c.strokeStyle = "#1F8A1A"; c.stroke(); c.restore();
  for (const p of ps) {
    let x = 0, y = 0; for (const [a, b] of p) { x += a / p.length; y += b / p.length; }
    c.save(); weichAlle(c, [p]); const g = c.createRadialGradient(x, y - 14, 10, x, y, 150); g.addColorStop(0, "#7CFF1E"); g.addColorStop(0.55, "#4BE60E"); g.addColorStop(1, "#2DB810"); c.fillStyle = g; c.fill(); c.clip();
    const nach = (q: number): Pkt[] => p.map(([a, b]) => [x + (a - x) * q, y + (b - y) * q] as Pkt);
    weichAlle(c, [nach(0.86)]); c.lineWidth = 15; c.strokeStyle = alpha("#8CFF4A", 0.34); c.stroke(); weichAlle(c, [nach(0.94)]); c.lineWidth = 3.4; c.strokeStyle = alpha("#D4FF9A", 0.85); c.stroke(); weichAlle(c, [nach(0.72)]); c.lineWidth = 3; c.strokeStyle = alpha("#C2FF7A", 0.6); c.stroke();
    const r = wuerfel(ortSeed(x, y, S)); for (let i = 0; i < 15; i++) { let u = x + (r() - 0.5) * 210, v = y + (r() - 0.5) * 110, a = r() * 6.28; c.beginPath(); c.moveTo(u, v); for (let q = 0; q < 4; q++) { a += (r() - 0.5) * 1.5; u += Math.cos(a) * 15; v += Math.sin(a) * 11; c.lineTo(u, v); } c.strokeStyle = alpha("#D8FFA0", 0.5); c.lineWidth = 1.7; c.stroke(); }
    for (let i = 0; i < 9; i++) { const u = x + (r() - 0.5) * 190, v = y + (r() - 0.5) * 90, q = 4 + r() * 6; oval(c, u, v, q, q * 0.8); c.fillStyle = alpha("#2DB810", 0.7); c.fill(); oval(c, u - q * 0.3, v - q * 0.3, q * 0.34, q * 0.24); c.fillStyle = "#F0FFD0"; c.fill(); }
    weichAlle(c, [p], 0, -5); c.lineWidth = 12; c.strokeStyle = alpha("#0E5A12", 0.5); c.stroke(); c.restore();
  }
}

/** Olivgrünes Moos am Kartenrand, in weichen, struppigen Flecken. */
function moosflecken(m: Maler, def: MapDef, S: number): void {
  const c = m.c, r = wuerfel(S + 8);
  for (const p of dickichte(def)) {
    c.save(); weich(c, p); c.lineWidth = 60; c.strokeStyle = alpha(SCHATTEN, 0.3); c.stroke(); weich(c, p); c.lineWidth = 30; c.strokeStyle = alpha("#3A3A10", 0.8); c.stroke(); weich(c, p); c.fillStyle = "#4E4C14"; c.fill(); c.clip();
    for (let i = 0; i < 260; i++) { const r = wuerfel(14006 + i * 37); const x = -300 + r() * 2200, y = -200 + r() * 1300, g = 16 + r() * 34; if (!sichtbar(m, x, y, 60)) continue; c.fillStyle = alpha(r() > 0.5 ? "#7E7420" : "#33340C", 0.24); oval(c, x, y, g, g * 0.7); c.fill(); } c.restore();
    if (!m.fein) continue;
    for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay); for (let s = 0; s < l; s += 13) { const r = wuerfel(i * 977 + Math.round(s)), x = ax + ((bx - ax) * s) / l + (r() - 0.5) * 26, y = ay + ((by - ay) * s) / l + (r() - 0.5) * 26, h = r(); if (sichtbar(m, x, y, 30)) graesBueschel(c, x, y + 4, 12 + h * 10, ["#3E3E10", "#6A661C", "#9A9430"], r, 6); } }
  }
}

/** Kürbisse mit Ranken in den Moosflecken und draußen vor dem Feld. */
function kuerbisfeld(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, D = dickichte(def), P: [number, number, number, number][] = [], r = wuerfel(S + 9);
  const drin = (x: number, y: number, p: Pkt[]): boolean => { let i = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const [ax, ay] = p[a], [bx, by] = p[b]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) i = !i; } return i; };
  for (let j = 0; j < 30; j++) for (let i = 0; i < 44; i++) { const x = -560 + i * 62 + (r() - 0.5) * 44, y = -420 + j * 60 + (r() - 0.5) * 40, w = r(), g = 0.5 + r() * 0.5, v = r(), d = aussen(x, y); if (wegAbstand(rt, x, y) < 96) continue; if (D.some((p) => drin(x, y, p)) ? w < 0.5 : d > 50 && w < 0.34) P.push([x, y, g, v]); }
  P.sort((a, b) => a[1] - b[1]);
  for (const [x, y, g, v] of P) if (v > 0.35 && sichtbar(m, x, y, 110)) ranke(c, x, y, 46 + v * 50, wuerfel(ortSeed(x, y, 3)));
  for (const [x, y, g, v] of P) if (sichtbar(m, x, y, 80)) { bodenSchatten(c, x + 8, y + 16, 48 * g, 26 * g, 0.5, SCHATTEN); setze(m, kuerbisBild(m, Math.floor(v * 5), v > 0.9), x, y, g, v > 0.5); if (v > 0.9) schein(c, x, y, 70 * g, "#FFB02E", 0.3); }
}
/** Ranke mit Blättern und Kringel. */
function ranke(c: Ctx, x: number, y: number, l: number, r: () => number): void {
  let a = r() * 6.28, u = x, v = y; const P: Pkt[] = [[u, v]]; for (let i = 0; i < 7; i++) { a += (r() - 0.5) * 1.3; u += (Math.cos(a) * l) / 5; v += (Math.sin(a) * l) / 6; P.push([u, v]); }
  c.lineCap = "round"; c.lineJoin = "round"; linie(c, P, "#16240A", 6); linie(c, P, "#3E6A1C", 3.4); linie(c, P.map(([p, q]) => [p - 0.6, q - 0.8] as Pkt), "#6AA032", 1.2);
  for (let i = 1; i < P.length; i++) { const [p, q] = P[i], w = r() * 6.28, g = 9 + r() * 6; c.save(); c.translate(p + Math.cos(w) * g, q + Math.sin(w) * g); c.rotate(w); zug(c, [[-g, 0], [-g * 0.4, -g * 0.7], [-g * 0.1, -g * 0.34], [g * 0.5, -g * 0.66], [g * 0.5, -g * 0.16], [g, 0], [g * 0.5, g * 0.2], [g * 0.5, g * 0.66], [-g * 0.1, g * 0.36], [-g * 0.4, g * 0.7]]); c.fillStyle = r() > 0.5 ? "#2F7A2A" : "#3F8E30"; c.fill(); c.strokeStyle = "#102A0C"; c.lineWidth = 1.3; c.stroke(); linie(c, [[-g, 0], [g * 0.8, 0]], "#7AC25A", 1.1); c.restore(); }
}

/** Krummer Lattenzaun am oberen Rand und ein Stück links. */
function zaun(m: Maler): void {
  const c = m.c, strecke = (P: Pkt[], seed: number): void => {
    const r = wuerfel(seed);
    for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [d, e] = P[i], r = wuerfel(i * 61 + 7); if (!sichtbar(m, (a + d) / 2, (b + e) / 2, 130)) continue; for (const o of [-9, 9]) { const q = (r() - 0.5) * 8; linie(c, [[a - 6, b + o + 5], [d + 6, e + o + q + 5]], alpha(SCHATTEN, 0.4), 9); linie(c, [[a - 6, b + o], [d + 6, e + o + q]], "#1E0C08", 9); linie(c, [[a - 6, b + o - 0.5], [d + 6, e + o + q - 0.5]], "#6A3420", 5.6); linie(c, [[a - 6, b + o - 2], [d + 6, e + o + q - 2]], "#A0603C", 1.5); } }
    for (const [x, y] of P) { if (!sichtbar(m, x, y, 60)) continue; const n = (r() - 0.5) * 9; fuell(c, [[x - 6, y + 27], [x - 7 + n, y - 24], [x + n, y - 34], [x + 6 + n, y - 24], [x + 7, y + 27]], walze(c, x - 7, x + 7, "#7A3E26"), 2.2, "#1A0A06"); niete(c, x + n * 0.5, y - 9, 1.8, "#8A7A74"); niete(c, x + n * 0.3, y + 9, 1.8, "#8A7A74"); }
  };
  strecke([[-420, 6], [-320, 12], [-220, 4], [-110, 10], [-10, 2], [92, 8], [190, 0], [300, 6], [420, -2], [520, 6], [606, 2]], 11);
  strecke([[1000, 6], [1080, -2], [1180, 6], [1280, 0], [1390, 8], [1500, 2], [1610, 10], [1720, 4], [1830, 8], [1940, 2], [2040, 8]], 12);
  strecke([[22, 130], [10, 196], [26, 262], [4, 330]], 13);
}
/** Zwei knorrige Wurzeln wölben sich über die Eingänge. */
function wurzelbogen(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, xs = rt.paths.flatMap((p) => [amWeg(p, 0)[0], amWeg(p, p.length * CELL)[0]]), x0 = Math.min(...xs), x1 = Math.max(...xs), mx = (x0 + x1) / 2; void def;
  if (!sichtbar(m, mx, 20, 320)) return; c.save(); c.translate(mx, 26); const b = (x1 - x0) / 2 + 58, r = wuerfel(44);
  bodenSchatten(c, -b + 4, 50, 70, 26, 0.5, SCHATTEN); bodenSchatten(c, b + 4, 50, 70, 26, 0.5, SCHATTEN);
  const R: Rohr[] = [
    { p: [-b - 8, 56, -b + 6, 6, -b + 40, -30, 8, -46], b: 30, spitz: 9 }, { p: [b + 8, 56, b - 6, 6, b - 40, -34, -14, -38], b: 28, spitz: 8 },
    { p: [-b - 4, 40, -b - 26, 48, -b - 40, 62, -b - 66, 58], b: 17, spitz: 3 }, { p: [-b, 46, -b - 2, 62, -b + 6, 74, -b - 8, 92], b: 15, spitz: 3 }, { p: [-b + 4, 40, -b + 24, 50, -b + 30, 66, -b + 44, 70], b: 13, spitz: 3 },
    { p: [b + 4, 40, b + 26, 48, b + 40, 60, b + 68, 54], b: 17, spitz: 3 }, { p: [b, 46, b + 2, 62, b - 6, 76, b + 12, 90], b: 15, spitz: 3 }, { p: [b - 4, 40, b - 22, 50, b - 28, 64, b - 44, 72], b: 13, spitz: 3 },
    { p: [-b + 26, -14, -b - 10, -40, -b - 30, -30, -b - 60, -62], b: 11, spitz: 2 }, { p: [b - 24, -16, b + 14, -46, b + 30, -30, b + 66, -58], b: 11, spitz: 2 },
  ];
  gewaechs(c, R, null, WURZEL, -b - 70, b + 70, r, m.fein, 3, 6); c.restore();
  // Weinblätter hängen am Bogen
  ranke(c, mx - b + 30, 0, 80, wuerfel(7)); ranke(c, mx + b - 20, 4, 74, wuerfel(8));
}

function froschschild(c: Ctx, x: number, y: number): void {
  bodenSchatten(c, x + 26, y + 66, 34, 12, 0.5, SCHATTEN); c.save(); c.translate(x, y);
  fuell(c, [[14, 20], [26, 18], [36, 64], [22, 66]], walze(c, 14, 36, "#7A3E24"), 2, "#1A0A06"); c.rotate(-0.36);
  kasten(c, -40, -22, 78, 46, senk(c, -22, 24, "#8A4628", 0.16, 0.26), 2.6, "#1A0A06"); for (const q of [-7, 9]) linie(c, [[-39, q], [37, q]], alpha("#2A0E06", 0.75), 1.8); linie(c, [[-38, -19], [36, -19]], alpha("#E0986A", 0.6), 1.8); for (const [a, b] of [[-35, -16], [33, -16], [-35, 18], [33, 18]] as const) niete(c, a, b, 1.8, "#C0A89A");
  // Frosch aus weißer Farbe
  c.fillStyle = "#F0EAE4"; oval(c, 0, 4, 15, 9); c.fill(); for (const s of [-1, 1]) { oval(c, s * 8, -7, 5, 5); c.fill(); zug(c, [[s * 9, 8], [s * 24, 2], [s * 22, 14], [s * 12, 13]]); c.fill(); } c.fillStyle = "#3A1A10"; for (const s of [-1, 1]) { oval(c, s * 8, -7, 2.2, 2.2); c.fill(); } c.strokeStyle = "#3A1A10"; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 1, 8, 0.4, 2.74); c.stroke(); c.restore();
}

function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  if (m.fein) for (const p of freieStellen(def, rt, S + 1, 62, 80)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 40)) graesBueschel(c, p[0], p[1], 17 + r() * 14, GRAS, r, 7); }
  for (const p of freieStellen(def, rt, S + 2, 44, 92)) { const r = stelleZufall(p), g = 5 + r() * 8; if (!sichtbar(m, p[0], p[1], 40)) continue; if (r() < 0.24) { knochen(c, p[0], p[1], 12 + r() * 4, r() * 3); continue; } stein(c, p[0], p[1], g, "#6E5A68", r); if (r() > 0.5) stein(c, p[0] + g * 1.7, p[1] + g * 0.7, g * 0.6, "#5E4C5A", r); }
}
function knochen(c: Ctx, x: number, y: number, g: number, a: number): void {
  c.save(); c.translate(x, y); c.rotate(a); linie(c, [[-g, 1], [g, 1]], "#1A0E14", 7); for (const s of [-1, 1]) for (const q of [-3, 3]) kreis(c, s * g, q, 4, "#E6DCCB", 1.5, "#1A0E14"); linie(c, [[-g, 0], [g, 0]], "#E6DCCB", 4.4); c.restore();
}

/** Mitte der Brühe über dem Fußpunkt des Kessels. */
export const BRUEHE: Pkt = [0, -14];
/** Hexenkessel auf einem Kranz glühender Scheite. */
function hexenkessel(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(77); schein(c, x, y + 6, 190, "#FFB42E", 0.4); schein(c, x, y, 130, "#A8FF3A", 0.35); bodenSchatten(c, x + 8, y + 20, 96, 60, 0.6, SCHATTEN);
  for (let i = 0; i < 22; i++) { const a = r() * 6.28, q = 44 + r() * 26; oval(c, x + Math.cos(a) * q, y + 8 + Math.sin(a) * q * 0.8, 7 + r() * 8, 5 + r() * 5, a); c.fillStyle = ["#FF7A1E", "#FFB02E", "#FFE45A"][i % 3]; c.fill(); }
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2, X = x + Math.cos(a) * 62, Y = y + 6 + Math.sin(a) * 52; c.save(); c.translate(X, Y); c.rotate(a + (r() - 0.5) * 0.24); kasten(c, -18, -11, 44, 22, senk(c, -11, 11, "#B07434", 0.2, 0.34), 2.2, "#2A1206"); linie(c, [[-14, -4], [20, -4]], alpha("#5A2E0E", 0.6), 1.5); linie(c, [[-14, 4], [22, 4]], alpha("#5A2E0E", 0.6), 1.5); oval(c, 26, 0, 6, 11); c.fillStyle = "#E8B868"; c.fill(); c.strokeStyle = "#2A1206"; c.lineWidth = 2; c.stroke(); oval(c, 26, 0, 3, 5.6); c.strokeStyle = "#A06A2A"; c.lineWidth = 1.4; c.stroke(); c.restore(); }
  // Kessel
  oval(c, x, y + 4, 56, 48); const g = c.createRadialGradient(x - 20, y - 18, 6, x, y, 62); g.addColorStop(0, "#6A6470"); g.addColorStop(0.5, "#2E2A34"); g.addColorStop(1, "#141018"); c.fillStyle = g; c.fill(); c.strokeStyle = "#08060A"; c.lineWidth = 3; c.stroke();
  for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 54, y + 2, 9, 0, 6.28); c.strokeStyle = "#08060A"; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#5A5462"; c.lineWidth = 3.6; c.stroke(); }
  oval(c, x + BRUEHE[0], y + BRUEHE[1] + 2, 47, 33); c.fillStyle = "#201C26"; c.fill(); c.strokeStyle = "#08060A"; c.lineWidth = 2.4; c.stroke(); oval(c, x + BRUEHE[0], y + BRUEHE[1] - 2, 46, 32); c.strokeStyle = "#6E6876"; c.lineWidth = 5; c.stroke();
  oval(c, x + BRUEHE[0], y + BRUEHE[1], 38, 26); const b = c.createRadialGradient(x - 8, y - 22, 2, x, y - 14, 40); b.addColorStop(0, "#EEFF6A"); b.addColorStop(0.5, "#A8F01E"); b.addColorStop(1, "#4EBE10"); c.fillStyle = b; c.fill(); c.strokeStyle = "#1E5A08"; c.lineWidth = 2; c.stroke();
}

/** Blubbernde Brühe, Blasen in den Augen, grüne Schwaden. */
export function kuerbisBoden(L: LebenBild, kx: number, ky: number): void {
  const c = L.c;
  for (const [i, [x, y, rx, ry, g]] of ([[kx - 14, ky - 18, 20, 12, 7], [kx + 12, ky - 10, 18, 11, 6], [kx + 2, ky - 22, 24, 10, 5], [668, 312, 60, 26, 9], [1092, 312, 56, 26, 9], [610, 318, 24, 20, 7], [1130, 296, 24, 22, 7]] as const).entries()) {
    const n = Math.floor(L.t * 0.5 + i * 0.37), q = mod(L.t * 0.5 + i * 0.37, 1), r = wuerfel(n * 31 + i), X = x + (r() - 0.5) * rx * 2, Y = y + (r() - 0.5) * ry * 2;
    if (q > 0.75) { c.strokeStyle = alpha("#E8FFB0", (1 - q) * 3); c.lineWidth = 2; oval(c, X, Y, g * (1 + (q - 0.75) * 4), g * 0.7 * (1 + (q - 0.75) * 4)); c.stroke(); } else { const s = g * (0.3 + q); oval(c, X, Y, s, s * 0.84); c.fillStyle = "#8CF02E"; c.fill(); c.strokeStyle = "#2A7A0A"; c.lineWidth = 1.5; c.stroke(); oval(c, X - s * 0.3, Y - s * 0.3, s * 0.3, s * 0.2); c.fillStyle = "#F6FFD8"; c.fill(); }
  }
  const f = 0.24 + 0.08 * Math.sin(L.t * 1.3); for (const [x, y] of [[680, 312], [1085, 312]] as const) fleck(c, "#6CFF2E", x, y, 190, 120, f);
}
export function kuerbisOben(L: LebenBild, kx: number, ky: number): void {
  for (let i = 0; i < 7; i++) { const q = mod(L.t * 0.09 + i / 7, 1); fleck(L.c, "#5CE03A", kx - q * 210 + Math.sin(i * 2 + L.t * 0.4) * 30, ky - 40 + q * 420, 70 + q * 130, 46 + q * 84, Math.sin(q * 3.14) * 0.17); }
  for (let i = 0; i < 4; i++) { const q = mod(L.t * 0.35 + i / 4, 1); fleck(L.c, "#D8FF7A", kx + Math.sin(i * 3 + L.t) * 14, ky - 26 - q * 70, 16 + q * 18, 14 + q * 14, (1 - q) * 0.4); }
  const fl = 0.34 + 0.1 * Math.sin(L.t * 9) + 0.06 * Math.sin(L.t * 23); fleck(L.c, "#FF9A2E", kx, ky + 22, 110, 80, fl);
}

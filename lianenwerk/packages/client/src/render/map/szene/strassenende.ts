// Karte „Straßenende“: weite, warme Sandwüste mit alten Reifenspuren. Eine rissige Asphaltstraße mit gelben Strichen schlängelt
// sich um ein dunkles Wasserloch und hört plötzlich auf. Die Ballons fahren auf der einen Spur hin und auf der anderen zurück.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { freieStellen, maleTore, pflanzen, setzePflanze, stelleZufall } from "./bewuchs";
import { sand } from "./boden";
import { graesBueschel, stein } from "./laub";
import { fleck, huegel, mod, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, fbm, klecks, mix, ortSeed, oval, rund, schein, shade, sichtbar, weich, wuerfel, type Bild, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, uferPunkte, wasser } from "./wasser";
import { amWeg, reifenspur } from "./wege";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.08)` im Kartenwerkzeug). */
const B = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.08) * CELL, (y / 65) * CELL];
const SCHATTEN = "#6E3408", TROCKEN: [string, string, string] = ["#B06A22", "#DC9438", "#F6C274"], TEER = "#5B4B43";
/** Halbe Breite der Straße samt Bankett. */
const HALB = 39.5;

/** Mittellinie der Straße: genau zwischen Hin- und Rückspur, am Ende bis in den Wendeplatz. */
function mitte(rt: MapRuntime): [number, number, number][] {
  const p = rt.paths[0], L = p.length * CELL, out: [number, number, number][] = [], q: Pkt[] = [];
  for (let s = 0; s < L / 2; s += 5) { const [ax, ay] = amWeg(p, s), [bx, by] = amWeg(p, L - s); if (Math.hypot(ax - bx, ay - by) < 30) break; q.push([(ax + bx) / 2, (ay + by) / 2]); }
  q.unshift([q[0][0] - 900, q[0][1]]);
  for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], [bx, by] = q[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(l / 5)), a = Math.atan2(by - ay, bx - ax); for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, a]); }
  return out;
}
const abstandZu = (M: [number, number, number][], x: number, y: number): number => { let b = 9e9; for (let i = 0; i < M.length; i += 2) b = Math.min(b, (M[i][0] - x) ** 2 + (M[i][1] - y) ** 2); return Math.sqrt(b); };

export function maleStrassenende(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 359, M = mitte(rt), see = gewaesserVon(def);
  const rand = (x: number, y: number): number => { const k = fbm(x / 240 + 3, y / 200, S, 3); return Math.max(0, Math.hypot((x - 800) / 900, (y - 440) / 500) - 0.74 + (k - 0.45) * 0.5) * 0.9; };
  sand(m, { stufen: ["#8E4C18", "#B26A26", "#CC8836", "#DEA24A", "#EBB75E", "#F6CD7E"], hell: "#FFE6AC", dunkel: "#8E5416" }, S, rand);
  wehen(m, S);
  for (const [x, y, r, a] of [[620, 560, 330, 0.28], [900, 720, 260, 0.16], [1020, 300, 260, 0.2], [500, 330, 170, 0.2]] as const) schein(c, x, y, r, "#FFE0A0", a);
  // Spuren früherer Wagen
  for (const [x, y, a, l, b] of [[1190, 480, -1, 230, 26], [1010, 940, -2.1, 250, -22], [1480, 330, -0.9, 220, 18], [840, 920, -0.5, 200, 24], [420, 1010, -0.7, 170, -14], [690, 90, 0.1, 200, 10], [1700, 1040, -0.4, 210, 20]] as const) { const [X, Y] = B(x, y); if (sichtbar(m, X, Y, 260)) reifenspur(m, X, Y, a, l, b, 0.2); }
  wasser(m, see, { tief: "#27504E", mittel: "#2A7D6E", hell: "#3DA48C", schaum: "#BFF2DC", ufer: [[60, "#B46A22", 0.24], [42, "#A25A1E", 0.3], [25, "#8A4A1A", 0.5], [11, "#5E3212", 0.8]], schatten: "#16302C" }, S, 0.13);
  strasse(m, M, S);
  for (const [x, y] of [[1388, 470], [1358, 508], [1598, 520], [1610, 700], [1352, 720]] as const) { const [X, Y] = B(x, y), r = wuerfel(x); if (abstandZu(M, X, Y) > 50) { stein(c, X, Y, 7 + r() * 5, "#D9C38E", r); stein(c, X + 13, Y + 6, 4 + r() * 2, "#C2A670", r); } }
  uferPunkte(see, 27).forEach(([x, y], i) => { const r = wuerfel(ortSeed(x, y, i)), w = r(); if (!sichtbar(m, x, y, 50) || abstandZu(M, x, y) < 54) return; if (w < 0.4) graesBueschel(c, x, y + 4, 15 + r() * 10, ["#6E8A2A", "#A4B23E", "#DAD66A"], r, 7); else if (w < 0.62) stein(c, x, y, 5 + r() * 6, "#C89A5E", r); });
  // Streugut: Kiesel, Steinkreise, trockenes Gras, kleine Kakteen
  for (const p of freieStellen(def, rt, S + 1, 110, 72, 70)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 60) || abstandZu(M, p[0], p[1]) < 62) continue;
    if (w < 0.3) { stein(c, p[0], p[1], 5 + r() * 7, mix("#C98E4E", "#E0B87A", r()), r); if (r() > 0.4) stein(c, p[0] + 14, p[1] + 7, 3 + r() * 3, "#C08246", r); }
    else if (w < 0.48) abdruck(c, p[0], p[1], 9 + r() * 8, r);
    else if (w < 0.78) strahlengras(c, p[0], p[1], 16 + r() * 10, r);
    else if (w < 0.84) kugel(c, p[0], p[1], 11 + r() * 5, r);
    else if (m.fein) riss(c, p[0], p[1], r);
  }
  for (const [x, y, g] of [[660, 90, 54], [770, 850, 56], [748, 122, 22], [1000, 470, 30], [1560, 980, 48]] as const) { const [X, Y] = B(x, y); if (sichtbar(m, X, Y, g * 1.5) && abstandZu(M, X, Y) > 60) staub(c, X, Y, g, 0.16, wuerfel(x)); }
  const ps = pflanzen(def, rt, S, 190, (_x, _y, z, n) => (n > 0.5 ? { art: "fels", s: 0.7 + z * 0.5 } : { art: z > 0.45 ? "kaktus" : "gras", s: 0.9 + z * 0.3 }), 70, 130);
  for (const p of ps) { if (!sichtbar(m, p.x, p.y, 200)) continue; const r = wuerfel(ortSeed(p.x, p.y, 3)); if (p.art === "fels") setzePflanze(m, felsBild(m, Math.floor(p.v * 3)), 62, p.x, p.y, p.s, p.spiegel, SCHATTEN, 0.4); else if (p.art === "kaktus") saguaro(c, p.x, p.y, 42 + p.v * 20, r); else strahlengras(c, p.x, p.y, 30, r); }
  maleTore(m, rt, ENDETOR);
}
const felsBild = (m: Maler, v: number): Bild => baustein(m, `wuestenfels-${v}`, 190, 150, 90, 84, (c) => { const r = wuerfel(v * 17 + 3); stein(c, 30, -18, 34, "#B8723A", r); stein(c, -20, 2, 48, "#CC8646", r); stein(c, 44, 26, 25, "#C07A3E", r); stein(c, -52, 32, 16, "#D8985A", r); strahlengras(c, -10, 46, 20, r); });
export const ENDETOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, felsBild(m, i % 3), 62, x, y, 0.92 + z * 0.3, z > 0.5, SCHATTEN, 0.5);

/** Große, weiche Sandwehen an den Rändern, wie flache Zungen übereinander. */
function wehen(m: Maler, S: number): void {
  const c = m.c, zungen: [Pkt[], string, number][] = [
    [[[226, 690], [330, 700], [360, 760], [330, 850], [310, 920], [200, 1000], [-400, 1100], [-400, 640]], "#B8692A", 0.42],
    [[[226, 120], [320, 40], [520, 10], [800, 30], [1000, 60], [1250, 30], [1500, 70], [1700, 30], [1900, 90], [2300, 40], [2300, -500], [-300, -500], [-300, 200]], "#BE7430", 0.36],
    [[[1978, 200], [1910, 330], [1896, 470], [1930, 620], [1978, 690], [2500, 800], [2500, 120]], "#B8692A", 0.4],
    [[[300, 1200], [560, 1060], [860, 1030], [1150, 1120], [1480, 1130], [1740, 1060], [1978, 980], [2500, 1000], [2500, 1700], [200, 1700]], "#BE7430", 0.34],
  ];
  for (const [p, f, a] of zungen) { const q = p.map(([x, y]) => B(x, y)); for (const [d, k] of [[34, 0.3], [18, 0.4], [0, 1]] as const) { weich(c, q); if (d) { c.lineWidth = d * 2; c.strokeStyle = alpha(f, a * k * 0.5); c.stroke(); } else { c.fillStyle = alpha(f, a); c.fill(); } } }
  if (!m.fein) return;
  // Windrippel in Gruppen
  for (let i = 0; i < 26; i++) { const r = wuerfel(S + 7 + i * 37), x = -500 + r() * 2600, y = -300 + r() * 1500, l = 40 + r() * 70, n = 3 + Math.floor(r() * 4), a = (r() - 0.5) * 0.3; if (!sichtbar(m, x, y, 120)) continue; c.save(); c.translate(x, y); c.rotate(a); for (let k = 0; k < n; k++) { const w = l * (1 - Math.abs(k - n / 2) / n); c.beginPath(); c.moveTo(-w, k * 9); c.bezierCurveTo(-w * 0.4, k * 9 - 5, w * 0.3, k * 9 + 5, w, k * 9); c.strokeStyle = alpha("#9A5A1E", 0.11); c.lineWidth = 4; c.stroke(); c.beginPath(); c.moveTo(-w, k * 9 - 2.6); c.bezierCurveTo(-w * 0.4, k * 9 - 7.6, w * 0.3, k * 9 + 2.4, w, k * 9 - 2.6); c.strokeStyle = alpha("#FFE9B8", 0.14); c.lineWidth = 2.4; c.stroke(); } c.restore(); }
}

/** Alte Landstraße: bröselige Kanten, Risse, Flicken, gelbe Striche, vom Wind halb zugeweht. */
function strasse(m: Maler, M: [number, number, number][], S: number): void {
  let nr = 0; const c = m.c, r = wuerfel(S + 17), neu = (): (() => number) => wuerfel(S + 19 + nr++ * 37), neben = (i: number, o: number): Pkt => { const [x, y, a] = M[Math.min(M.length - 1, i)]; return [x - Math.sin(a) * o, y + Math.cos(a) * o]; };
  const zieh = (b: number, f: string): void => { c.beginPath(); M.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = b; c.strokeStyle = f; c.stroke(); };
  c.save(); c.lineCap = "round"; c.lineJoin = "round"; const G = HALB * 2;
  for (const [b, a] of [[G + 40, 0.08], [G + 28, 0.11], [G + 18, 0.16], [G + 9, 0.3]] as const) zieh(b, alpha("#7A3E10", a));
  // bröckelnde Kante
  const [ex, ey] = M[M.length - 1];
  if (m.fein) for (let i = 0; i < M.length; i++) for (const o of [-1, 1]) for (let k = 0; k < 2; k++) { const r = neu(), [x, y] = neben(i, o * (HALB - 2 + r() * 3.2)), g = 1.6 + r() * 2.6, h = r(); if (!sichtbar(m, x, y, 10)) continue; c.fillStyle = mix("#3E322C", "#6E5A4C", h); oval(c, x + (r() - 0.5) * 5, y, g * 1.5, g, r() * 3); c.fill(); }
  if (m.fein) for (let i = 0; i < 44; i++) { const a = -1.6 + (i / 43) * 3.2, d = HALB - 1 + r() * 5, g = 2 + r() * 4; c.fillStyle = mix("#3E322C", "#6E5A4C", r()); oval(c, ex + Math.cos(a) * d, ey + Math.sin(a) * d, g * 1.4, g, r() * 3); c.fill(); }
  zieh(G, "#40332D"); zieh(G - 4, mix(TEER, "#40332D", 0.3)); zieh(G - 12, TEER); zieh(G - 30, alpha("#6A5A50", 0.5)); zieh(G - 52, alpha("#74645A", 0.4));
  if (m.fein) {
    for (let i = 0; i < M.length; i++) for (let k = 0; k < 9; k++) { const r = neu(), [x, y] = neben(i, (r() - 0.5) * (G - 3)), w = 0.6 + r() * 1.2, h = r(); if (!sichtbar(m, x, y, 4)) continue; c.fillStyle = h > 0.5 ? alpha("#241C18", 0.34) : alpha("#B9A48C", 0.26); oval(c, x + (r() - 0.5) * 5, y + (r() - 0.5) * 5, w, w); c.fill(); }
    // zwei blanke Fahrspuren
    for (const o of [-19, 19]) { c.beginPath(); M.forEach((_, i) => { const [x, y] = neben(i, o); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.lineWidth = 15; c.strokeStyle = alpha("#2E2420", 0.12); c.stroke(); }
    // Flicken und Risse
    for (let i = 24, n = 0; i < M.length - 14; i += 26, n++) { const z = wuerfel(S * 31 + n * 37), [x, y] = neben(i + Math.floor(z() * 12), (z() - 0.5) * 46); if (!sichtbar(m, x, y, 60)) continue; if (z() > 0.66) { const P = klecks(x, y, 13 + z() * 9, 9 + z() * 6, z, 8, 0.24); rund(c, P, 4); c.fillStyle = alpha("#443630", 0.75); c.fill(); c.strokeStyle = alpha("#2A201C", 0.6); c.lineWidth = 1.4; c.stroke(); } riss(c, x, y, z, "#2A201C", (X, Y) => abstandZu(M, X, Y) < HALB - 3); }
  }
  // gelber Mittelstrich
  for (let i = 8; i < M.length - 9; i += 21) { const e = Math.min(M.length - 5, i + 13); if (e - i < 5) continue; for (const [w, f] of [[7.4, alpha("#2E2014", 0.34)], [5.4, "#D9B022"], [2.4, alpha("#F6DC62", 0.65)]] as const) { c.beginPath(); for (let k = i; k <= e; k++) { const [x, y] = neben(k, w === 2.4 ? -1 : 0); if (k === i) c.moveTo(x, y); else c.lineTo(x, y); } c.lineCap = "butt"; c.lineWidth = w; c.strokeStyle = f; c.stroke(); } if (m.fein) for (let k = 0; k < 9; k++) { const [x, y] = neben(i + Math.floor(r() * (e - i)), (r() - 0.5) * 6); c.fillStyle = alpha(TEER, 0.9); oval(c, x, y, 1 + r() * 2.6, 0.7 + r()); c.fill(); } }
  // Sand kriecht über die Kante; an drei Stellen liegt er quer über der Straße
  if (m.fein) for (let i = 0; i < M.length; i++) for (const o of [-1, 1]) for (let k = 0; k < 7; k++) { const r = neu(), v = r(), dicht = Math.max(0, fbm(i / 26 + o * 9, k * 0.01, S + 5, 2) - 0.4) * 3.2, [x, y] = neben(i, o * (HALB + 2 - v * v * (6 + dicht * 22))), q = r(), h = r(); if (h > 0.22 + dicht || !sichtbar(m, x, y, 6)) continue; c.fillStyle = alpha(mix("#B87C3A", "#DCA45A", r()), 0.3 + q * 0.3); oval(c, x + (r() - 0.5) * 6, y + (r() - 0.5) * 4, 0.6 + q * q * 1.7, 0.5 + q * q * 1.1); c.fill(); }
  for (const [x, y, g] of [[808, 318, 44], [1380, 776, 30], [520, 540, 34], [905, 470, 26]] as const) { const [X, Y] = B(x, y), z = wuerfel(x); if (!sichtbar(m, X, Y, 80)) continue; for (let i = 0; i < (m.fein ? 150 : 0); i++) { const a = z() * 6.28, d = Math.sqrt(z()) * g, q = z(); c.fillStyle = alpha(mix("#B87C3A", "#E0AA62", z()), 0.34); oval(c, X + Math.cos(a) * d * 1.2, Y + Math.sin(a) * d * 0.7, 0.7 + q * 1.7, 0.5 + q); c.fill(); } }
  c.restore();
}

function riss(c: Ctx, x: number, y: number, r: () => number, f = "#8A4E1A", frei: (x: number, y: number) => boolean = () => true): void {
  for (let k = 0; k < 2; k++) { let a = r() * 6.28, X = x, Y = y; c.beginPath(); c.moveTo(X, Y); for (let i = 0; i < 6; i++) { X += Math.cos(a) * 8; Y += Math.sin(a) * 6.4; a += (r() - 0.5) * 1.5; if (!frei(X, Y)) break; c.lineTo(X, Y); } c.strokeStyle = alpha(f, 0.56); c.lineWidth = 1.5; c.stroke(); }
}
/** Flacher Abdruck eines Steins im Sand, nur als Umriss. */
function abdruck(c: Ctx, x: number, y: number, g: number, r: () => number): void { const P = klecks(x, y, g, g * 0.8, r, 7, 0.2); rund(c, P.map(([a, b]) => [a + 1, b + 1.8] as Pkt), 4); c.strokeStyle = "rgba(255,232,180,0.6)"; c.lineWidth = 1.8; c.stroke(); rund(c, P, 4); c.strokeStyle = "rgba(150,92,34,0.6)"; c.lineWidth = 1.8; c.stroke(); }
/** Trockenes Gras, das strahlenförmig am Boden liegt. */
function strahlengras(c: Ctx, x: number, y: number, g: number, r: () => number): void {
  for (let i = 0; i < 11; i++) { const a = -0.5 + (i / 10) * 4.1 + (r() - 0.5) * 0.3, l = g * (0.6 + r() * 0.6), b = 1.5 + r() * 1.1, ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l * 0.66, nx = -Math.sin(a) * b, ny = Math.cos(a) * b; c.beginPath(); c.moveTo(x + Math.cos(a) * 3 - nx, y + Math.sin(a) * 2 - ny); c.lineTo(ex, ey); c.lineTo(x + Math.cos(a) * 3 + nx, y + Math.sin(a) * 2 + ny); c.closePath(); c.fillStyle = TROCKEN[i % 3]; c.fill(); }
}
function kugel(c: Ctx, x: number, y: number, g: number, r: () => number): void {
  bodenSchatten(c, x - g * 0.5, y + g * 0.5, g * 1.6, g * 0.6, 0.4, SCHATTEN); strahlengras(c, x, y + g * 0.5, g * 1.3, r);
  const q = c.createRadialGradient(x - g * 0.3, y - g * 0.4, g * 0.1, x, y, g * 1.1); q.addColorStop(0, "#C9D45C"); q.addColorStop(0.6, "#8FA832"); q.addColorStop(1, "#55701A"); oval(c, x, y, g, g * 0.94); c.fillStyle = q; c.fill(); c.strokeStyle = "#3E4E10"; c.lineWidth = 2; c.stroke();
  for (const k of [-0.62, -0.22, 0.22, 0.62]) { c.beginPath(); c.ellipse(x, y, Math.abs(k) * g, g * 0.92, 0, k < 0 ? 1.7 : -1.45, k < 0 ? 4.6 : 1.45); c.strokeStyle = alpha("#4E6416", 0.7); c.lineWidth = 1.5; c.stroke(); }
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r() * g * 0.8; oval(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, 1.5, 1.1); c.fillStyle = "#F6DC6A"; c.fill(); }
}
function staub(c: Ctx, x: number, y: number, g: number, a: number, r: () => number): void { for (let i = 0; i < 6; i++) { const w = i * 1.05 + r(), d = g * (0.3 + r() * 0.5); rund(c, klecks(x + Math.cos(w) * d, y + Math.sin(w) * d * 0.66, g * 0.4, g * 0.3, r, 8, 0.2), 6); c.fillStyle = alpha(i % 2 ? "#F6D49A" : "#D9A45C", a); c.fill(); } }

// ---------- Kakteen ----------

/** Ein Kaktusglied: Schlauch entlang einer Bogenlinie, oben dicker als unten, mit Rillen und gelben Stacheln. */
function glied(c: Ctx, p: [Pkt, Pkt, Pkt, Pkt], b: number, r: () => number, rillen: number[], fuss = 0.74): void {
  const at = (t: number): [number, number, number, number] => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], d = [-3 * u * u, 3 * u * u - 6 * u * t, 6 * u * t - 3 * t * t, 3 * t * t]; let x = 0, y = 0, dx = 0, dy = 0; p.forEach(([a, e], i) => { x += a * k[i]; y += e * k[i]; dx += a * d[i]; dy += e * d[i]; }); const l = Math.hypot(dx, dy) || 1; return [x, y, -dy / l, dx / l]; };
  const halb = (t: number): number => b * 0.5 * (fuss + (1 - fuss) * Math.sin(Math.min(1, t * 1.25) * 1.5708));
  const form = (plus: number): void => {
    const li: Pkt[] = [], re: Pkt[] = []; for (let i = 0; i <= 16; i++) { const [x, y, nx, ny] = at(i / 16), h = halb(i / 16) + plus; li.push([x + nx * h, y + ny * h]); re.push([x - nx * h, y - ny * h]); }
    const [x, y, nx, ny] = at(1), h = halb(1) + plus, K: Pkt[] = []; for (let i = 1; i < 10; i++) { const a = (i / 10) * 3.1416; K.push([x + nx * h * Math.cos(a) + ny * h * Math.sin(a), y + ny * h * Math.cos(a) - nx * h * Math.sin(a)]); }
    c.beginPath(); [...li, ...K.map(([a, e]) => [a, e] as Pkt), ...re.reverse()].forEach(([a, e], i) => (i ? c.lineTo(a, e) : c.moveTo(a, e))); c.closePath();
  };
  const y0 = p[0][1], y1 = Math.min(p[3][1], p[2][1]) - b * 0.5, g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, "#AEB848"); g.addColorStop(0.35, "#939F38"); g.addColorStop(0.75, "#788A28"); g.addColorStop(1, "#66761E");
  form(2.4); c.fillStyle = "#3A4210"; c.fill(); form(0); c.fillStyle = g; c.fill(); c.save(); form(0); c.clip(); c.lineCap = "round";
  const laengs = (w: number, f: string, o: number): void => { c.beginPath(); for (let i = 0; i <= 17; i++) { const t = i / 16, [x, y, nx, ny] = at(Math.min(1, t)), h = halb(t) * 2 * o * (t > 1 ? 0.7 : 1); if (i) c.lineTo(x + nx * h, y + ny * h - (t > 1 ? b * 0.3 : 0)); else c.moveTo(x + nx * h, y + ny * h); } c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
  laengs(b * 0.3, alpha("#454F10", 0.34), 0.46); laengs(b * 0.34, alpha("#D6DA74", 0.36), -0.3); laengs(b * 0.12, alpha("#F0EEA0", 0.34), -0.36);
  for (const q of rillen) { laengs(4.4, alpha("#B9C258", 0.5), q - 0.05); laengs(2.4, "#4E5A14", q); }
  for (const [n, q] of rillen.entries()) for (let i = 0; i < 6; i++) { const t = 0.12 + ((i + (n % 2) * 0.5) / 6) * 0.9 + r() * 0.03, [x, y, nx, ny] = at(Math.min(1, t)), h = halb(t) * 2 * q; oval(c, x + nx * h, y + ny * h, 3, 2, 0.5); c.fillStyle = "#EBCB4A"; c.fill(); c.strokeStyle = "rgba(84,60,8,0.65)"; c.lineWidth = 0.9; c.stroke(); }
  c.restore();
}
/** Langer Schatten am Nachmittag: nach links unten über den Sand. */
function langerSchatten(c: Ctx, h: number, b: number, arm: number): void { c.save(); c.transform(1, 0, -0.72, -0.36, 0, 0); c.globalAlpha = 0.26; c.strokeStyle = SCHATTEN; c.lineCap = "round"; c.lineJoin = "round"; for (const w of [1.16, 0.9]) { c.lineWidth = b * w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h * 1.02); c.stroke(); if (arm) { c.lineWidth = b * 0.5 * w; c.beginPath(); c.moveTo(-arm, -h * 0.72); c.lineTo(-arm, -h * 0.42); c.lineTo(arm, -h * 0.36); c.lineTo(arm, -h * 0.66); c.stroke(); } } c.restore(); }
/** Mächtiger Armkaktus mit langem Schatten; einzelne tragen eine weiße Blüte. */
export function saguaro(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const h = r * 2.55, b = r * 0.98, n = rnd() * 0.16 - 0.1, l = 0.36 + rnd() * 0.14, q = 0.42 + rnd() * 0.14, sp = rnd() > 0.5 ? 1 : -1, bluete = Math.abs(Math.round(x * 7 + y * 3)) % 3 === 0;
  c.save(); c.translate(x, y + r * 0.56); c.save(); c.scale(1, -1); c.transform(1, 0, 0, 1, 0, 0); langerSchatten(c, -h, b, r * 0.92); c.restore();
  bodenSchatten(c, -r * 0.1, r * 0.06, r * 0.95, r * 0.32, 0.5, SCHATTEN); strahlengras(c, r * 0.1, r * 0.04, r * 0.8, rnd);
  glied(c, [[sp * b * 0.16, -h * l], [sp * r * 1.06, -h * (l - 0.05)], [sp * r * 1.04, -h * (l + 0.06)], [sp * r * 1, -h * (l + 0.27)]], r * 0.5, rnd, [0.04], 0.86);
  glied(c, [[-sp * b * 0.16, -h * (q - 0.1)], [-sp * r * 1.06, -h * (q - 0.15)], [-sp * r * 1.04, -h * (q - 0.02)], [-sp * r * 0.96, -h * (q + 0.16)]], r * 0.46, rnd, [-0.04], 0.86);
  glied(c, [[0, 0], [n * r, -h * 0.3], [n * r * 2.4, -h * 0.6], [n * r * 3, -h * 0.84]], b, rnd, [-0.3, -0.02, 0.27], 0.6);
  c.beginPath(); c.ellipse(0, -r * 0.01, b * 0.33, r * 0.13, 0, 0, 6.3); c.fillStyle = alpha("#9A4E18", 0.9); c.fill();
  if (bluete) { const X = n * r * 3, Y = -h * 0.84 - b * 0.5; for (let i = 0; i < 6; i++) { const a = i * 1.0472 - 0.52; oval(c, X + Math.cos(a) * r * 0.29, Y + Math.sin(a) * r * 0.25, r * 0.22, r * 0.16, a); c.fillStyle = i < 3 ? "#F2EACB" : "#FFF9E4"; c.fill(); c.strokeStyle = "#A8965C"; c.lineWidth = 1.6; c.stroke(); } oval(c, X, Y, r * 0.15, r * 0.13); c.fillStyle = "#F4CA22"; c.fill(); c.strokeStyle = "#A87E0A"; c.lineWidth = 1.3; c.stroke(); }
  c.restore();
}
/** Einzelne Säule. */
export function saeulenkaktus(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  const h = r * 2.7, b = r * 1.02; c.save(); c.translate(x, y + r * 0.6); c.save(); c.scale(1, -1); langerSchatten(c, -h, b, 0); c.restore();
  bodenSchatten(c, 0, 0, r * 1.1, r * 0.34, 0.5, SCHATTEN); strahlengras(c, r * 0.1, r * 0.06, r * 1.25, rnd); glied(c, [[r * 0.2, 0], [r * 0.06, -h * 0.3], [-r * 0.16, -h * 0.56], [-r * 0.18, -h * 0.78]], b, rnd, [-0.24, 0.2], 0.62); glied(c, [[r * 0.82, r * 0.16], [r * 0.86, -r * 0.08], [r * 0.88, -r * 0.24], [r * 0.86, -r * 0.38]], b * 0.58, rnd, [0], 0.8);
  c.beginPath(); c.ellipse(r * 0.2, 0, b * 0.33, r * 0.12, 0, 0, 6.3); c.fillStyle = alpha("#9A4E18", 0.85); c.fill(); c.restore();
}

// ---------- Bewegung ----------

/** Staubfahnen ziehen über Sand und Straße, im Wasserloch kräuselt es sich. */
export function endeStaub(L: LebenBild): void {
  for (let i = 0; i < 9; i++) { const r = wuerfel(i * 19 + 3), q = mod(L.t * (0.035 + r() * 0.025) + r(), 1), x = -180 + q * 1960, y = 130 + r() * 700 + Math.sin(q * 9 + i) * 26, a = huegel(q, 0.2) * 0.3, g = 40 + r() * 50; fleck(L.c, "#FFE6B8", x, y, g * 1.9, g * 0.62, a); fleck(L.c, "#FFF2D6", x + g * 0.6, y - 8, g, g * 0.4, a * 0.8); }
  // kleine Windhose
  const q = mod(L.t / 17, 1), a = huegel(q, 0.12), x = 180 + q * 560, y = 700 + Math.sin(q * 11) * 40; for (let i = 0; i < 7; i++) { const w = L.t * 7 + i * 0.9; fleck(L.c, "#F2CE92", x + Math.cos(w) * (4 + i * 3.4), y - i * 9, 8 + i * 3.6, 4 + i * 1.3, a * 0.5); }
}
/** Flimmernde Hitze über dem Asphalt. */
export function hitzeflimmern(L: LebenBild): void { for (let i = 0; i < 6; i++) { const [x, y] = B(480 + i * 260, [420, 330, 560, 590, 800, 600][i]); fleck(L.c, "#FFF0CE", x + Math.sin(L.t * 1.7 + i) * 10, y - 14 + Math.sin(L.t * 2.3 + i * 2) * 5, 96, 17, 0.1 + 0.07 * Math.sin(L.t * 2.9 + i * 1.7)); } }

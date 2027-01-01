// Karte „Mühlenbucht“: helle Wiese an einer Meeresbucht, Steinplattenweg unter einer Windmühle hindurch, drei Holzhäuser
// mit Bretterdach, Kisten, Zaun, dichte Büsche und Tannen in den Ecken. Im Meer rollt eine ruhige Brandung an den Strand.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { WORLD_H, WORLD_W, type Ctx } from "../../art";
import { K, fuell, kasten, linie, maser, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { BUSCH_R, GRUEN, GRUEN2, TANNE, TANNE_R, buschBild, gaensebluemchen, graesBueschel, klee, stein, tanneBild } from "./laub";
import { type LebenBild } from "./leben";
import { dreher } from "./leben2";
import { alpha, bodenSchatten, klecks, mix, ortSeed, oval, rund, schlagschatten, shade, sichtbar, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { gewaesserVon, uferPunkte, wasser, weichAlle, type Wasserton } from "./wasser";
import { steinweg, wegAbstand, wegGras, type Steinton } from "./wege";

const STEIN: Steinton = {
  platte: ["#C6C9C2", "#BFC3BC", "#CBCDC3", "#B4B9B4", "#C3C5B9", "#A9AEAA"], flanke: "#84908F", bett: "#8A8577",
  kiesel: ["#9C9789", "#8B877A", "#AAA595", "#7B776B", "#948F80", "#B3AE9D"], gras: ["#6CAF1C", "#9AD12C", "#C6EC4B"],
};
const MEER: Wasserton = {
  tief: "#2476C4", mittel: "#3796DD", hell: "#7FE0F0", schaum: "#FFFFFF", schatten: "#1E7FC0",
  ufer: [[134, "#7C9A2A", 0.35], [122, "#DDA63A", 0.85], [110, "#F0C04C", 1], [84, "#F9D468", 0.95], [52, "#FBE08A", 0.9], [26, "#D9B45C", 0.85], [13, "#BDF3F4", 0.95]],
};
const HOLZ = ["#EDA63E", "#F2B24D", "#E2962F", "#F0AB45", "#D98B2A"];

const laub = (m: Maler, i: number) => buschBild(m, i % 2 ? "mb" : "mg", i % 2 ? GRUEN : GRUEN2, i % 4);
export const MUEHLENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, laub(m, i), BUSCH_R, x, y, 0.8 + z * 0.24, z > 0.5, "#1B360A");

export function maleMuehle(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 221, G = gewaesserVon(def), schatten = schattenKarte(def, rt, 0.4);
  wiese(m, { stufen: ["#4B8412", "#74A71B", "#98C122", "#B2D12B", "#C6DC36", "#D6E648"], hell: "#F2FF8E", dunkel: "#5F951A" }, S, schatten);
  wasser(m, G, MEER, S, 0.1);
  strand(m, G, rt, S);
  wellen(m, G);
  steinweg(m, rt, STEIN, S);
  wegGras(m, rt, STEIN.gras, S, 36, 0.6, 15);
  for (const [x, y, r] of [[865, 372, 40], [1160, 668, 42]] as const) kieselfleck(m, x, y, r);
  streugut(m, def, rt, S);
  // Büsche vorn, Tannen unten rechts
  const nass = (x: number, y: number) => G.some((p) => drin(x, y, p));
  const ps = pflanzen(def, rt, S, 74, (x, y, z, n) => {
    if (nass(x, y) || nass(x, y + 70) || nass(x - 70, y) || nass(x + 60, y)) return null;
    const nadel = (x > WORLD_W - 250 && y > WORLD_H - 360 && z > 0.3) || n > 0.68;
    return nadel ? { art: "t", s: 0.92 + z * 0.34 } : { art: z > 0.5 ? "b" : "g", s: 0.84 + z * 0.32 };
  });
  malePflanzen(m, ps, (p) => (p.art === "t" ? { b: tanneBild(m, "mt", TANNE, Math.floor(p.v * 3)), r: TANNE_R } : { b: buschBild(m, p.art === "b" ? "mb" : "mg", p.art === "b" ? GRUEN : GRUEN2, Math.floor(p.v * 4)), r: BUSCH_R }), "#1B360A", 0.46);
  maleTore(m, rt, MUEHLENTOR);
}

function drin(x: number, y: number, p: Pkt[]): boolean {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[i], [bx, by] = p[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ins = !ins; }
  return ins;
}

/** Kante zwischen Sand und Gras: überhängende Büschel; dazu Muscheln und Steinchen im Sand. */
function strand(m: Maler, G: Pkt[][], rt: MapRuntime, S: number): void {
  const c = m.c; if (!m.fein) return;
  const P = uferPunkte(G, 12);
  for (let i = 1; i < P.length; i++) {
    const [x, y] = P[i], [vx, vy] = P[i - 1], l = Math.hypot(x - vx, y - vy) || 1; if (l > 40 || !sichtbar(m, x, y, 110)) continue;
    // nach außen: die Seite, die nicht im Wasser liegt
    let nx = -(y - vy) / l, ny = (x - vx) / l; if (drin(x + nx * 12, y + ny * 12, G[0])) { nx = -nx; ny = -ny; }
    const r = wuerfel(ortSeed(x, y, S)), q = 62 + (r() - 0.5) * 9, gx = x + nx * q, gy = y + ny * q;
    if (wegAbstand(rt, gx, gy) < 40) continue;
    graesBueschel(c, gx, gy + 4, 11 + r() * 8, STEIN.gras, r, 5);
    const w = r(), sx = x + nx * (16 + r() * 36), sy = y + ny * (16 + r() * 36);
    if (w < 0.05) stein(c, sx, sy, 4 + r() * 4, "#CDBB8E", r);
    else if (w < 0.07) krabbe(c, sx, sy, 7, r() * 6.28);
    else if (w < 0.1) { oval(c, sx, sy, 3.6, 2.8); c.fillStyle = "#FFF6E4"; c.fill(); c.strokeStyle = "#B98A4A"; c.lineWidth = 1; c.stroke(); }
  }
}
function krabbe(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = "#8E2F14"; c.lineWidth = 1.6;
  for (const s of [-1, 1]) for (const q of [-0.5, 0.1, 0.6]) { c.beginPath(); c.moveTo(s * r * 0.6, q * r); c.lineTo(s * r * 1.5, q * r * 1.5 + 1); c.stroke(); }
  for (const s of [-1, 1]) { oval(c, s * r * 0.9, -r * 1.05, r * 0.42, r * 0.34, s * 0.5); c.fillStyle = "#E8703A"; c.fill(); c.stroke(); }
  oval(c, 0, 0, r, r * 0.74); c.fillStyle = "#E8703A"; c.fill(); c.stroke(); c.fillStyle = "#2A120A"; for (const s of [-1, 1]) { oval(c, s * r * 0.3, -r * 0.6, 1.3, 1.3); c.fill(); }
  c.restore();
}

/** Offene Linie mit weichen Übergängen durch die Punkte. */
function fluss(c: Ctx, p: Pkt[]): void {
  if (!p.length) return; c.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  const l = p[p.length - 1]; c.lineTo(l[0], l[1]);
}
/** Lange, ruhige Wellenkämme, die dem Ufer folgen. */
function wellen(m: Maler, G: Pkt[][]): void {
  const c = m.c, p = G[0];
  c.save(); weichAlle(c, G); c.clip("evenodd"); c.lineCap = "round";
  // Dieselbe Uferlinie, Stück für Stück weiter hinaus
  for (const [d, a, w, von] of [[30, 0.85, 4.6, 0], [58, 0.5, 3.4, 2], [96, 0.42, 3, 5]] as const) {
    const q = hinaus(p, d); c.strokeStyle = alpha("#F4FEFF", a); c.lineWidth = w;
    for (let i = von; i < q.length - 6; i += 9) { c.beginPath(); fluss(c, q.slice(i, i + 6)); c.stroke(); }
  }
  // Dünung: breite helle Bänder weiter draußen
  const r = wuerfel(77);
  for (let i = 0; i < 34; i++) { const x = r() * 1700 - 420, y = r() * 1200 - 420, l = 60 + r() * 120, a = -0.5 + r() * 0.3; c.save(); c.translate(x, y); c.rotate(a); oval(c, 0, 0, l, 7 + r() * 9); c.fillStyle = alpha(r() > 0.4 ? "#7CC8F4" : "#1B5CA6", 0.16 + r() * 0.12); c.fill(); c.restore(); }
  c.restore();
}
/** Uferpunkte um `d` ins Wasser verschoben (nur das sichtbare Ufer). */
function hinaus(p: Pkt[], d: number): Pkt[] {
  const P = uferPunkte([p], 26).filter(([x, y]) => x > -420 && y > -300 && y < 900 && x < 1300), out: Pkt[] = [];
  for (let i = 1; i < P.length - 1; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i + 1], l = Math.hypot(bx - ax, by - ay) || 1; let nx = -(by - ay) / l, ny = (bx - ax) / l;
    if (!drin(P[i][0] + nx * 10, P[i][1] + ny * 10, p)) { nx = -nx; ny = -ny; }
    const q = d + Math.sin(i * 0.9 + d) * 5, x = P[i][0] + nx * q, y = P[i][1] + ny * q;
    // In engen Buchten würden sich die Linien kreuzen: Was dem Ufer zu nahe kommt, entfällt
    if (P.every(([u, v]) => Math.hypot(u - x, v - y) > d * 0.86)) out.push([x, y]);
  }
  return out;
}
const uferlinie = new Map<string, Pkt[]>();
/** Brandung: Ein Schaumsaum läuft den Sand hinauf und zieht sich zurück, draußen wandern Kämme zum Strand. */
export function brandung(L: LebenBild): void {
  const c = L.c, p = gewaesserVon(L.def)[0], zieh = (d: number): Pkt[] => { const k = `${L.def.id}:${d}`; let q = uferlinie.get(k); if (!q) { q = hinaus(p, d); uferlinie.set(k, q); } return q; };
  c.save(); c.lineJoin = c.lineCap = "round";
  for (let n = 0; n < 2; n++) {
    const q = (L.t / 7 + n / 2) % 1, d = Math.round((1 - q) * 11) * 9 + 2, a = Math.min(1, q * 4) * Math.min(1, (1 - q) * 5) * 0.85, l = zieh(d);
    c.beginPath(); fluss(c, l.map(([x, y], i) => { const w = Math.sin(i * 0.5 + n * 3) * 3; return [x + w, y + w]; }));
    c.strokeStyle = alpha("#FFFFFF", a); c.lineWidth = 3 + q * 4; c.stroke(); c.strokeStyle = alpha("#CFF7FF", a * 0.4); c.lineWidth = 15; c.stroke();
  }
  c.restore();
}

function kieselfleck(m: Maler, x: number, y: number, R: number): void {
  const c = m.c, r = wuerfel(ortSeed(x, y, 5)); if (!sichtbar(m, x, y, 90)) return;
  rund(c, klecks(x, y, R * 1.2, R, r, 12, 0.3), 14); c.fillStyle = alpha("#7E8A2C", 0.45); c.fill();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26) * R, g = 5 + r() * 4.5, X = x + Math.cos(a) * q * 1.15, Y = y + Math.sin(a) * q; oval(c, X + 1, Y + 2.4, g, g * 0.74); c.fillStyle = alpha("#3E4A18", 0.5); c.fill(); rund(c, klecks(X, Y, g, g * 0.76, r, 8, 0.2), 3); const f = mix("#A9AD92", "#8E9478", r()); c.fillStyle = f; c.fill(); oval(c, X - g * 0.2, Y - g * 0.25, g * 0.5, g * 0.26); c.fillStyle = alpha("#FFFFFF", 0.22); c.fill(); }
  if (m.fein) for (let i = 0; i < 7; i++) { const a = r() * 6.28; graesBueschel(c, x + Math.cos(a) * R * 1.1, y + Math.sin(a) * R + 4, 12, STEIN.gras, r, 5); }
}

function streugut(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, G = gewaesserVon(def)[0], sand = (x: number, y: number) => [[0, 0], [66, 0], [-66, 0], [0, 66], [0, -66], [48, 48], [-48, -48]].some(([a, b]) => drin(x + a, y + b, G));
  for (const p of freieStellen(def, rt, S + 1, 74, 70)) {
    const r = stelleZufall(p), n = 2 + Math.floor(r() * 7), gelb = r() < 0.24; if (!sichtbar(m, p[0], p[1], 70) || sand(p[0], p[1])) continue;
    for (let i = 0; i < n; i++) { const a = r() * 6.28, q = 8 + r() * 34, x = p[0] + Math.cos(a) * q, y = p[1] + Math.sin(a) * q * 0.8, g = 4.6 + r() * 2.6; if (gelb || r() < 0.14) gaensebluemchen(c, x, y, g, r, "#FFCF2E", "#D0701C"); else gaensebluemchen(c, x, y, g, r); }
  }
  for (const p of freieStellen(def, rt, S + 2, 26, 130)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 40) && !sand(p[0], p[1])) blattpflanze(c, p[0], p[1], 15 + r() * 7, r); }
  if (m.fein) for (const p of freieStellen(def, rt, S + 3, 44, 92)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30) && !sand(p[0], p[1])) { if (r() < 0.6) graesBueschel(c, p[0], p[1], 16 + r() * 10, STEIN.gras, r, 7); else klee(c, p[0], p[1], 7 + r() * 4, r); } }
  for (const p of freieStellen(def, rt, S + 4, 16, 200, 72)) {
    const r = stelleZufall(p), g = 9 + r() * 9; if (!sichtbar(m, p[0], p[1], 50) || sand(p[0], p[1])) continue;
    stein(c, p[0], p[1], g, "#B9BC9C", r); if (r() > 0.4) stein(c, p[0] + g * 1.7, p[1] + g * 0.6, g * 0.55, "#B9BC9C", r);
  }
}
/** Junge Pflanze mit drei bis fünf breiten, sattgrünen Blättern. */
export function blattpflanze(c: Ctx, x: number, y: number, g: number, r: () => number, f = "#3FAE2E"): void {
  const n = 3 + Math.floor(r() * 2), a0 = r() * 6.28;
  oval(c, x + g * 0.15, y + g * 0.35, g * 0.95, g * 0.55); c.fillStyle = "rgba(20,50,6,0.3)"; c.fill();
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * 6.283 + (r() - 0.5) * 0.3, L = g * (0.85 + r() * 0.35), ux = Math.cos(a), uy = Math.sin(a) * 0.82, t = shade(f, (r() - 0.5) * 0.24 - (uy > 0 ? 0 : 0.08));
    const sx = x + ux * L, sy = y + uy * L, nx = -uy * L * 0.42, ny = ux * L * 0.42;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + ux * L * 0.45 + nx, y + uy * L * 0.45 + ny, sx, sy); c.quadraticCurveTo(x + ux * L * 0.45 - nx, y + uy * L * 0.45 - ny, x, y); c.closePath();
    c.fillStyle = t; c.fill(); c.strokeStyle = shade(f, -0.5); c.lineWidth = 1.5; c.stroke();
    c.beginPath(); c.moveTo(x + ux * L * 0.1, y + uy * L * 0.1); c.lineTo(x + ux * L * 0.84, y + uy * L * 0.84); c.strokeStyle = alpha("#D8FF8E", 0.75); c.lineWidth = 1.3; c.stroke();
  }
}

// ---------- Häuser ----------

const zwischen = (a: Pkt, b: Pkt, q: number): Pkt => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q];
/**
 * Dachseite aus einzelnen Brettern, die vom First zur Traufe laufen. `f0`–`f1` ist der First (hinten → vorn), `t0`–`t1`
 * die Traufe; `licht` hellt die ganze Seite auf oder dunkelt sie ab.
 */
function dachseite(c: Ctx, f0: Pkt, f1: Pkt, t0: Pkt, t1: Pkt, n: number, licht: number, r: () => number, fein: boolean, holz = HOLZ): void {
  fuell(c, [f0, f1, t1, t0], "#5E3510", 0);
  for (let i = 0; i < n; i++) {
    const a = i / n + 0.003, b = (i + 1) / n - 0.003, ue = 1 + (r() - 0.3) * 0.055, A = zwischen(f0, f1, a), B = zwischen(f0, f1, b), C = zwischen(t0, t1, b), D = zwischen(t0, t1, a);
    const u = zwischen(B, C, ue), v = zwischen(A, D, ue + (r() - 0.5) * 0.02), f = shade(holz[Math.floor(r() * holz.length)], licht + (r() - 0.5) * 0.08);
    const g = c.createLinearGradient(A[0], A[1], D[0], D[1]); g.addColorStop(0, shade(f, 0.16)); g.addColorStop(0.6, f); g.addColorStop(1, shade(f, -0.14));
    zug(c, [A, B, u, v]); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#5E3510", 0.75); c.lineWidth = 1.5; c.stroke();
    linie(c, [zwischen(A, B, 0.16), zwischen(v, u, 0.16)], alpha("#FFF0C0", 0.4), 1.4);
    if (fein) for (let k = 0; k < 3; k++) { const q = 0.25 + r() * 0.6, s = r() * 0.7, e = s + 0.12 + r() * 0.24, P = zwischen(A, v, s), Q = zwischen(B, u, s), R = zwischen(A, v, e), T = zwischen(B, u, e); linie(c, [zwischen(P, Q, q), zwischen(R, T, q + (r() - 0.5) * 0.16)], alpha("#8A4E14", 0.4), 1); }
  }
}
/** Firstbrett: helle Leiste über der Dachkante. */
function first(c: Ctx, a: Pkt, b: Pkt, w: number): void {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w, P: Pkt[] = [[a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]];
  const g = c.createLinearGradient(a[0] - nx, a[1] - ny, a[0] + nx, a[1] + ny); g.addColorStop(0, "#F3BC5E"); g.addColorStop(0.5, "#FFDD8E"); g.addColorStop(1, "#E39A38");
  fuell(c, P, g, 1.8, "#6B3E12");
}
/** Senkrechte Bretterwand in beliebiger Form. */
function wand(c: Ctx, form: Pkt[], f: string, r: () => number, fein: boolean, n = 9): void {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of form) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  c.save(); zug(c, form); c.clip();
  for (let i = 0; i < n; i++) { const X = x0 + ((x1 - x0) * i) / n, w = (x1 - x0) / n, t = shade(f, (r() - 0.5) * 0.16); c.fillStyle = senk(c, y0, y1, t, 0.02, 0.26); c.fillRect(X, y0, w + 0.6, y1 - y0); c.fillStyle = alpha("#4A2508", 0.62); c.fillRect(X + w - 1.3, y0, 1.6, y1 - y0); c.fillStyle = "rgba(255,226,170,0.2)"; c.fillRect(X + 0.6, y0, 1.3, y1 - y0); }
  if (fein) { c.save(); c.translate(x0, y1); c.rotate(-Math.PI / 2); maser(c, 0, 0, y1 - y0, x1 - x0, f, r, 16); c.restore(); }
  // Schlagschatten des Dachüberstands
  c.fillStyle = "rgba(60,26,4,0.36)"; c.translate(0, 13); zug(c, form.slice(0, 3).concat([[x1 + 20, y0 - 60], [x0 - 20, y0 - 60]])); c.fill();
  c.restore(); zug(c, form); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
}
/** Gemauerter Schornstein mit dunkler Öffnung; (x, y) = Mitte unten am Dach. */
function schornstein(c: Ctx, x: number, y: number, b: number, h: number, r: () => number): void {
  const n = Math.max(3, Math.round(h / 13));
  fuell(c, [[x - b * 0.5, y + 4], [x + b * 0.5 + 10, y + 9], [x + b * 0.9 + 22, y + 22], [x + 2, y + 20]], "rgba(60,30,4,0.34)", 0);
  for (let i = 0; i < n; i++) { const Y = y - ((i + 1) * h) / n, H = h / n, q = b * (0.5 + (r() - 0.5) * 0.06), X = x + (r() - 0.5) * 3; for (const [u, v, d] of [[-q, 0.04, 0.12], [0.04 * b, q, -0.16]] as const) kasten(c, X + Math.min(u, v), Y, Math.abs(v - u), H, senk(c, Y, Y + H, shade("#9AA4AE", d + (r() - 0.5) * 0.1), 0.14, 0.16), 1.6, "#3C444C"); }
  const Y = y - h, P: Pkt[] = [[x - b * 0.62, Y], [x - b * 0.5, Y - b * 0.42], [x + b * 0.56, Y - b * 0.36], [x + b * 0.64, Y + 2]];
  fuell(c, P, "#B9C3CC", 2, "#3C444C"); fuell(c, [[x - b * 0.4, Y - 2], [x - b * 0.33, Y - b * 0.3], [x + b * 0.37, Y - b * 0.26], [x + b * 0.42, Y - 1]], "#2B2F36", 0);
}
function tuer(c: Ctx, x0: number, y0: number, w: number, h: number): void {
  kasten(c, x0 - 5, y0 - 6, w + 10, h + 6, senk(c, y0, y0 + h, "#E8A347", 0.2, 0.2), 2);
  const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, "#1C0A04"); g.addColorStop(1, "#5A2A10"); c.fillStyle = g; c.fillRect(x0, y0, w, h);
  c.fillStyle = "rgba(255,196,110,0.16)"; zug(c, [[x0, y0 + h], [x0 + w, y0 + h], [x0 + w * 0.76, y0 + h * 0.62], [x0 + w * 0.24, y0 + h * 0.62]]); c.fill();
  c.strokeStyle = K; c.lineWidth = 1.6; c.strokeRect(x0, y0, w, h);
}
export function holzfass(c: Ctx, x: number, y: number, b: number, h: number, r: () => number, f = "#B8702C"): void {
  bodenSchatten(c, x + b * 0.5, y + 2, b * 1.5, b * 0.5, 0.45, "#1B2A08");
  c.beginPath(); c.moveTo(x - b * 0.82, y - h); c.quadraticCurveTo(x - b * 1.16, y - h * 0.5, x - b * 0.82, y); c.quadraticCurveTo(x, y + b * 0.42, x + b * 0.82, y); c.quadraticCurveTo(x + b * 1.16, y - h * 0.5, x + b * 0.82, y - h); c.closePath();
  const g = c.createLinearGradient(x - b, 0, x + b, 0); g.addColorStop(0, shade(f, -0.16)); g.addColorStop(0.3, shade(f, 0.28)); g.addColorStop(0.62, f); g.addColorStop(1, shade(f, -0.42)); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
  for (let i = -2; i <= 2; i++) { const q = i * 0.34; c.beginPath(); c.moveTo(x + q * b * 0.86, y - h + 4); c.quadraticCurveTo(x + q * b * 1.2, y - h * 0.5, x + q * b * 0.86, y + b * 0.24 * (1 - q * q)); c.strokeStyle = alpha("#4A2508", 0.6); c.lineWidth = 1.3; c.stroke(); }
  for (const q of [0.24, 0.76]) { c.beginPath(); c.moveTo(x - b * 0.98, y - h * q); c.quadraticCurveTo(x, y - h * q + b * 0.5, x + b * 0.98, y - h * q); c.strokeStyle = "#3F2A18"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#C08A4C"; c.lineWidth = 2.6; c.stroke(); }
  oval(c, x, y - h, b * 0.84, b * 0.42); c.fillStyle = shade(f, 0.12); c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); oval(c, x, y - h + 1, b * 0.66, b * 0.3); c.fillStyle = shade(f, -0.2); c.fill();
  for (let i = -2; i <= 2; i++) linie(c, [[x + i * b * 0.24, y - h - b * 0.24 + Math.abs(i) * 1.5], [x + i * b * 0.24, y - h + b * 0.28 - Math.abs(i) * 1.5]], alpha("#4A2508", 0.55), 1);
}

/** Das große Haus: steiles Bretterdach mit Vordach über der Tür, Schornstein, Treppe, Fass. Fußpunkt vorn in der Mitte. */
export function gasthaus(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(301);
  c.save(); c.translate(x, y);
  schlagschatten(m, (k) => zug(k, [[-62, -214], [10, -250], [92, -206], [84, -6], [58, 8], [-60, 2], [-92, -44]]), 20, 12, 14, 0.42, "#23340A");
  const B: Pkt = [12, -254], F: Pkt = [-5, -124], LB: Pkt = [-58, -226], LF: Pkt = [-92, -56], RB: Pkt = [86, -214], RF: Pkt = [68, -44];
  wand(c, [[-78, -62], [-5, -116], [60, -50], [54, 2], [-66, -4]], "#C97A2A", r, m.fein, 11);
  tuer(c, -31, -50, 50, 46);
  dachseite(c, B, F, LB, LF, 9, 0.02, r, m.fein); dachseite(c, B, F, RB, RF, 9, -0.1, r, m.fein);
  first(c, B, F, 6.5);
  // Ortgang: vordere Kante beider Dachseiten
  for (const [e, f] of [[LF, "#E9A545"], [RF, "#CC8228"]] as const) { const a: Pkt = [e[0], e[1] + 1], b: Pkt = [F[0], F[1] + 1]; fuell(c, [a, b, [b[0], b[1] + 11], [a[0] + (e === LF ? 3 : -3), a[1] + 11]], f, 2, "#5E3510"); }
  // kleines Vordach mit eigenem First
  const v0: Pkt = [-9, -196], v1: Pkt = [-7, -112]; fuell(c, [[-52, -152], v0, [34, -148], [36, -96], [-7, -126], [-54, -100]], "rgba(70,34,4,0.3)", 0);
  dachseite(c, v0, v1, [-48, -166], [-52, -92], 4, 0.06, r, m.fein); dachseite(c, v0, v1, [30, -162], [36, -88], 4, -0.06, r, m.fein); first(c, v0, v1, 5);
  // rundes Schild mit Fisch
  oval(c, -6, -76, 18, 13); c.fillStyle = "rgba(50,20,4,0.4)"; c.fill(); oval(c, -6, -79, 17, 12.5); c.fillStyle = "#FFF1D2"; c.fill(); c.strokeStyle = "#8A5320"; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(-17, -79); c.quadraticCurveTo(-8, -87, 1, -79); c.lineTo(7, -84); c.lineTo(6, -74); c.lineTo(1, -79); c.quadraticCurveTo(-8, -71, -17, -79); c.fillStyle = "#2F7FC0"; c.fill();
  // Treppe
  for (let i = 0; i < 3; i++) { const Y = -2 + i * 8, w = 27 + i * 3; kasten(c, -6 - w, Y, w * 2, 8.4, senk(c, Y, Y + 8, shade("#B9C0C6", -i * 0.05), 0.24, 0.16), 1.6, "#4C545C"); }
  schornstein(c, 44, -176, 29, 50, r);
  holzfass(c, -74, 6, 19, 40, r);
  for (const [X, Y] of [[-94, 12], [66, 12], [84, 0], [40, 24]] as const) graesBueschel(c, X, Y, 18, STEIN.gras, r, 7);
  c.restore();
}

/** Kleines Haus mit flacherem Dach. */
export function huettchen(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(302);
  c.save(); c.translate(x, y);
  schlagschatten(m, (k) => zug(k, [[-66, -126], [5, -148], [72, -124], [68, 2], [-60, 4], [-76, -34]]), 14, 9, 11, 0.4, "#23340A");
  const B: Pkt = [4, -150], F: Pkt = [-2, -50], LB: Pkt = [-66, -130], LF: Pkt = [-76, -32], RB: Pkt = [72, -130], RF: Pkt = [72, -30];
  wand(c, [[-64, -34], [-2, -46], [62, -32], [54, 2], [-56, 2]], "#C97A2A", r, m.fein, 12);
  tuer(c, -19, -22, 36, 22);
  dachseite(c, B, F, LB, LF, 7, 0.02, r, m.fein); dachseite(c, B, F, RB, RF, 7, -0.07, r, m.fein); first(c, B, F, 8);
  for (const [e, f] of [[LF, "#E9A545"], [RF, "#CC8228"]] as const) fuell(c, [e, F, [F[0], F[1] + 9], [e[0], e[1] + 9]], f, 2, "#5E3510");
  schornstein(c, -32, -98, 24, 20, r);
  for (const [X, Y] of [[-66, 8], [60, 8]] as const) graesBueschel(c, X, Y, 15, STEIN.gras, r, 6);
  c.restore();
}

/** Lange Scheune, schräg gestellt, mit Tür an der linken Stirn, Fahne und Seilzaun davor. */
export function scheune(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(303);
  c.save(); c.translate(x, y);
  schlagschatten(m, (k) => zug(k, [[-106, -106], [66, -160], [102, -150], [118, -18], [-50, 46], [-62, 34]]), 16, 12, 13, 0.42, "#23340A");
  const A: Pkt = [-100, -92], E: Pkt = [88, -146], AO: Pkt = [-106, -116], EO: Pkt = [68, -166], AU: Pkt = [-56, 42], EU: Pkt = [116, -14];
  // Stirnseite links
  wand(c, [[-106, -106], [-100, -86], [-58, 40], [-70, 30], [-96, -34]], "#B86C22", r, m.fein, 4);
  fuell(c, [[-91, -36], [-78, -42], [-60, 14], [-69, 20]], "#3A1A08", 2.4, "#E8A347");
  dachseite(c, E, A, EO, AO, 8, 0.12, r, m.fein); dachseite(c, E, A, EU, AU, 9, -0.03, r, m.fein);
  first(c, E, A, 9);
  fuell(c, [A, AU, [AU[0] - 9, AU[1] - 2], [A[0] - 9, A[1] + 2]], "#CC8228", 2, "#5E3510");
  schornstein(c, 30, -124, 27, 34, r);
  // rotes Tuch an der Dachkante
  linie(c, [[-62, -84], [-50, -126]], K, 6); linie(c, [[-62, -84], [-50, -126]], "#B97A3A", 3.6);
  c.beginPath(); c.moveTo(-51, -124); c.quadraticCurveTo(-72, -138, -90, -126); c.lineTo(-84, -104); c.quadraticCurveTo(-68, -116, -56, -102); c.closePath(); c.fillStyle = "#D8362E"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.8; c.stroke(); c.beginPath(); c.moveTo(-80, -128); c.lineTo(-75, -108); c.moveTo(-66, -130); c.lineTo(-62, -109); c.strokeStyle = "rgba(90,10,10,0.5)"; c.stroke();
  seilzaun(c, [[-142, -74], [-128, -44]], r); seilzaun(c, [[-98, 26], [-82, 62], [-44, 52], [-8, 46]], r);
  for (const [X, Y] of [[-40, 52], [40, 24], [-112, -24]] as const) graesBueschel(c, X, Y, 18, STEIN.gras, r, 7);
  c.restore();
}
function seilzaun(c: Ctx, p: Pkt[], r: () => number): void {
  for (let i = 1; i < p.length; i++) for (const h of [10, 21]) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; c.beginPath(); c.moveTo(ax, ay - h); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 - h + 8, bx, by - h); c.strokeStyle = "#5E3F1E"; c.lineWidth = 2; c.stroke(); c.strokeStyle = "#D9B374"; c.lineWidth = 0.9; c.stroke(); }
  for (const [x, y] of p) { bodenSchatten(c, x + 7, y + 1, 13, 4, 0.4, "#1B2A08"); zug(c, [[x - 4, y + 2], [x - 4.6, y - 26], [x - 1, y - 30], [x + 4, y - 25], [x + 4, y + 2]]); const g = c.createLinearGradient(x - 5, 0, x + 5, 0); g.addColorStop(0, "#C08A4C"); g.addColorStop(1, "#6E4119"); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 1.6; c.stroke(); graesBueschel(c, x - 2, y + 4, 11, STEIN.gras, r, 4); }
}

// ---------- Windmühle ----------

/** Nabe der Flügel über dem Fußpunkt und Länge der Flügel. */
export const MUEHLENNABE: Pkt = [30, -142];
export const FLUEGEL_R = 164;

/** Mühle auf Stelzen: vier Beine mit Steinschuhen, runde Bretterstube, Strohdach. Der Weg läuft unten durch. */
export function windmuehle(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(304);
  c.save(); c.translate(x, y);
  bodenSchatten(c, 14, -38, 132, 62, 0.42, "#23340A");
  const bein = (ax: number, ay: number, bx: number, by: number, b: number) => {
    const l = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / l) * b, ny = ((bx - ax) / l) * b, P: Pkt[] = [[ax - nx, ay - ny], [bx - nx * 1.25, by - ny * 1.25], [bx + nx * 1.25, by + ny * 1.25], [ax + nx, ay + ny]], g = c.createLinearGradient(ax - nx, ay - ny, ax + nx, ay + ny);
    bodenSchatten(c, bx + 9, by + 2, 24, 9, 0.5, "#1B2A08");
    g.addColorStop(0, "#8F4E1C"); g.addColorStop(0.55, "#D08A42"); g.addColorStop(1, "#E9AE62"); fuell(c, P, g, 2.2); for (let i = 0; i < 4; i++) { const q = -0.6 + i * 0.4; linie(c, [[ax + nx * q, ay + ny * q], [bx + nx * q * 1.2, by + ny * q * 1.2]], alpha("#5A2C0C", 0.4), 1); }
    // Steinschuh
    const s = zwischen([ax, ay], [bx, by], 0.66), W = b * 1.5, Q: Pkt[] = [[s[0] - W, s[1]], [s[0] + W, s[1] + 2], [bx + W * 1.1, by + 2], [bx - W * 1.1, by]]; fuell(c, Q, senk(c, s[1], by, "#6E747C", 0.22, 0.34), 2.2); linie(c, [zwischen(Q[0], Q[3], 0.5), zwischen(Q[1], Q[2], 0.5)], alpha("#23272C", 0.6), 2);
  };
  bein(20, -84, 42, -58, 8); // hinten
  for (const [a, b] of [[[-58, -66], [-8, -22]], [[-8, -22], [62, -58]], [[-58, -66], [62, -58]]] as [Pkt, Pkt][]) { linie(c, [a, b], K, 12); linie(c, [a, b], "#A8642A", 8); linie(c, [[a[0], a[1] - 2], [b[0], b[1] - 2]], "#DFA055", 2.4); }
  bein(-42, -94, -73, -42, 10); bein(50, -94, 84, -34, 10); bein(-2, -84, -11, 14, 10.5);
  // Plattform
  oval(c, 2, -86, 70, 24); c.fillStyle = "#5A2C0C"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); oval(c, 2, -93, 72, 25); c.fillStyle = "#C27C36"; c.fill(); c.stroke();
  for (let i = 0; i < 15; i++) { const a = (i / 15) * 3.1416; linie(c, [[2 + Math.cos(a) * 72, -93 + Math.sin(a) * 25], [2 + Math.cos(a) * 52, -95 + Math.sin(a) * 17]], alpha("#5A2C0C", 0.6), 1.5); }
  // Stube
  const H: Pkt[] = [[-56, -134], [60, -134], [52, -96], [28, -82], [-4, -78], [-32, -82], [-50, -98]]; zug(c, H); c.fillStyle = (() => { const g = c.createLinearGradient(-56, 0, 60, 0); g.addColorStop(0, "#A55E22"); g.addColorStop(0.35, "#D48B3E"); g.addColorStop(0.7, "#B56C2A"); g.addColorStop(1, "#7A4014"); return g; })(); c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
  c.save(); zug(c, H); c.clip(); for (let i = 0; i < 11; i++) { const q = -1 + i * 0.2; linie(c, [[2 + q * 62, -136], [2 + q * 52, -78 - q * q * 18]], alpha("#4A2508", 0.6), 1.5); } linie(c, [[-60, -106], [-4, -95], [60, -108]], "#6B3A12", 5); linie(c, [[-60, -107], [-4, -96], [60, -109]], "#DFA055", 1.8); c.fillStyle = "rgba(50,20,2,0.42)"; c.beginPath(); c.ellipse(2, -132, 66, 20, 0, 0, 6.28); c.fill(); c.restore();
  // Strohdach: Kegel mit Lagen
  const S: Pkt = [-4, -196], rand: Pkt[] = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.2832 + 0.1, q = 1 + (i % 2 ? 0.05 : -0.02); rand.push([2 + Math.cos(a) * 70 * q, -146 + Math.sin(a) * 36 * q]); }
  rund(c, rand, 5); c.fillStyle = "#8A4A14"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke();
  const vorn = rand.slice().map((p, i) => ({ p, q: rand[(i + 1) % rand.length] })).sort((a, b) => a.p[1] + a.q[1] - b.p[1] - b.q[1]);
  for (const { p, q } of vorn) { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, h = 0.14 - (mx - 2) / 380 + (my + 146) / 300; const f = shade("#EE9B3C", h - 0.06); fuell(c, [S, p, q], f, 0); for (let i = 0; i < 5; i++) { const u = zwischen(p, q, (i + r() * 0.8) / 5); linie(c, [zwischen(S, u, 0.08 + r() * 0.3), zwischen(S, u, 0.98)], alpha(i % 2 ? "#8A4A14" : "#FFE09A", 0.42), 1.5); } linie(c, [S, p], alpha("#8A4A14", 0.5), 1.4); }
  for (const q of [0.45, 0.76]) { c.beginPath(); c.ellipse(2 - 6 * (1 - q), -146 - 50 * (1 - q), 70 * q, 36 * q, 0, 0.1, 3.04); c.strokeStyle = alpha("#7A3E10", 0.5); c.lineWidth = 3; c.stroke(); }
  rund(c, rand, 5); c.strokeStyle = alpha(K, 0.9); c.lineWidth = 2; c.stroke(); oval(c, S[0], S[1] + 2, 8, 6); c.fillStyle = "#FFD27E"; c.fill(); c.strokeStyle = K; c.stroke();
  // Achse nach vorn
  const [nx, ny] = MUEHLENNABE; linie(c, [[8, -132], [nx, ny]], K, 15); linie(c, [[8, -132], [nx, ny]], "#8F4E1C", 10.5); linie(c, [[7, -135], [nx - 1, ny - 3]], "#DFA055", 3);
  for (const [X, Y] of [[-80, -36], [90, -28], [-18, 20], [2, 20]] as const) graesBueschel(c, X, Y, 17, STEIN.gras, r, 7);
  c.restore();
}

/** Die vier Flügel: Holzrahmen mit Segeltuch, langsam drehend. */
export function muehlenfluegel(L: LebenBild, x: number, y: number): void {
  const X = x + MUEHLENNABE[0], Y = y + MUEHLENNABE[1];
  // Schatten der Flügel auf der Wiese
  L.c.save(); L.c.globalAlpha = 0.2; dreher(L.c, "fluegelschatten", X + 24, Y + 96, FLUEGEL_R, L.t * 0.34, (c, R) => kreuz(c, R, true), 0.62); L.c.restore();
  dreher(L.c, "fluegel", X, Y, FLUEGEL_R, L.t * 0.34, (c, R) => kreuz(c, R, false), 0.95);
  const c = L.c; oval(c, X, Y, 12, 11.4); c.fillStyle = "#B56C2A"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); oval(c, X - 2, Y - 2.4, 6, 5); c.fillStyle = "#F0BE74"; c.fill();
}
function kreuz(c: Ctx, R: number, schatten: boolean): void {
  for (let i = 0; i < 4; i++) {
    c.save(); c.rotate(i * 1.5708);
    const a = R * 0.26, b = R * 0.99, w = R * 0.215;
    if (schatten) { c.fillStyle = "#14240A"; c.fillRect(0, -4, b, 8); c.fillRect(a, 0, b - a, w); c.restore(); continue; }
    // Tuch im Rahmen
    const T: Pkt[] = [[a, 3], [b, 3], [b - 3, w], [a + 3, w - 4]], g = c.createLinearGradient(0, 0, 0, w); g.addColorStop(0, "#D9C7A2"); g.addColorStop(0.35, "#F6EBD2"); g.addColorStop(1, "#E3D3B2"); fuell(c, T, g, 0);
    for (let k = 1; k < 5; k++) { const q = a + ((b - a) * k) / 5; c.beginPath(); c.moveTo(q, 3); c.quadraticCurveTo(q + 4, w / 2, q - 1, w - 3); c.strokeStyle = alpha("#A08A60", 0.5); c.lineWidth = 1.6; c.stroke(); }
    for (const [p, q] of [[[a, 2], [a + 3, w - 3]], [[b - 1, 2], [b - 4, w]], [[a + 2, w - 3], [b - 3, w]]] as [Pkt, Pkt][]) { linie(c, [p, q], K, 7.4); linie(c, [p, q], "#B8702C", 4.4); }
    linie(c, [[0, 0], [b + 3, 0]], K, 11); linie(c, [[0, 0], [b + 3, 0]], "#C27C36", 7.4); linie(c, [[6, -2], [b, -2]], "#F0BE74", 2);
    c.restore();
  }
}

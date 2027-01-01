// Karte „Laufbahn“: orangerote Tartanbahn zwischen saftigem Rasen. Vier weiße Kreise sind der Weg, dazwischen zwei halbrunde
// Wassergräben mit rot-weißen Balken, blasse Bahnlinien, rechts eine Sprunggrube mit Pfotenspuren und die Stoppuhr.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, linie, niete, senk } from "./bau";
import { freieStellen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { BUSCH_R, buschBild, gaensebluemchen, graesBueschel, type Laubton } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, farbfeld, fbm, kachel, mix, ortSeed, oval, rampe, rrundeck, rund, schein, schlagschatten, setze, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { alle, amWeg, wegAbstand, wegBis } from "./wege";

/** Bildpunkte der Vorlage → Welt-Einheiten (wie `ort(1.04)` im Kartenwerkzeug). */
const B = (x: number, y: number): Pkt => [(16 + ((x - 1102) / 65) * 1.04) * CELL, (y / 65) * CELL];
const SCHATTEN = "#2E4A08", LINIE = "#F7D8C4", TARTAN = "#E4602F";
const GRAS: [string, string, string] = ["#5A9416", "#86B820", "#BFDC46"];
const LIMETTE: Laubton = { tief: "#47790F", dunkel: "#639916", mittel: "#84B71E", hell: "#A6CF2E", licht: "#CFE75C" };

/** Rasenkante links und rechts der Bahn, von oben bis weit unter das Feld. */
const LINKS = ([[412, -900], [412, 60], [404, 300], [401, 520], [406, 720], [416, 870], [440, 1000], [486, 1100], [548, 1190], [700, 1380], [1000, 1700]] as const).map(([x, y]) => B(x, y));
const RECHTS = ([[1726, -900], [1724, 80], [1732, 260], [1722, 430], [1714, 620], [1722, 800], [1746, 920], [1788, 1030], [1850, 1130], [1960, 1290], [2260, 1700]] as const).map(([x, y]) => B(x, y));
const bahn = (c: Ctx): void => { c.beginPath(); kurve(c, LINKS, true); kurve(c, RECHTS.slice().reverse(), false); c.closePath(); };
/** Weiche offene Kurve durch Punkte (Mittelpunkte als Stützen). */
function kurve(c: Ctx, p: readonly Pkt[], neu: boolean): void {
  if (neu) c.moveTo(p[0][0], p[0][1]); else c.lineTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length - 1; i++) c.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
  const e = p[p.length - 1]; c.lineTo(e[0], e[1]);
}
/** Punkte alle `schritt` Einheiten auf einer Kurve wie oben, mit Richtung. */
function entlang(p: readonly Pkt[], schritt: number): [number, number, number][] {
  const q: Pkt[] = [p[0]];
  for (let i = 1; i < p.length - 1; i++) { const a = q[q.length - 1], e: Pkt = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; for (let k = 1; k <= 12; k++) { const t = k / 12, u = 1 - t; q.push([u * u * a[0] + 2 * u * t * p[i][0] + t * t * e[0], u * u * a[1] + 2 * u * t * p[i][1] + t * t * e[1]]); } }
  q.push(p[p.length - 1]);
  const out: [number, number, number][] = []; let rest = 0;
  for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], [bx, by] = q[i], l = Math.hypot(bx - ax, by - ay), a = Math.atan2(by - ay, bx - ax); for (let s = rest; s < l; s += schritt) out.push([ax + ((bx - ax) * s) / l, ay + ((by - ay) * s) / l, a]); rest = (rest - l) % schritt; if (rest < 0) rest += schritt; }
  return out;
}

export function maleLaufbahn(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 331, dunkel = schattenKarte(def, rt, 0.3);
  const mitteX = (y: number): number => 790 + Math.max(0, y - 700) * 0.5;
  wiese(m, { stufen: ["#3E7A10", "#5C9416", "#78AC1C", "#92C122", "#ABD02C", "#C6E046"], hell: "#D6EC6A", dunkel: "#3F7A10" }, S, (x, y) => dunkel(x, y) * 0.5 + Math.max(0, 0.16 - Math.abs(Math.abs(x - mitteX(y)) - 540) / 700));
  rasenmuster(m, S);
  grube(m, S);
  // Schatten der Rasenkante, dann der Belag
  schlagschatten(m, bahn, 0, 0, 16, 0.5, "#2A4A06");
  c.save(); bahn(c); c.clip(); belag(m, S); blasseLinien(m, S); c.restore();
  kreise(m, rt, S);
  for (const [i, p] of def.wasser.entries()) becken(m, p.map(([x, y]) => [x * CELL, y * CELL] as Pkt), i === 0, S + i);
  balken(m, B(617, 328), B(1031, 355), true); balken(m, B(1118, 811), B(1532, 838), false);
  for (const [x, y, s] of [[1172, 100, 1], [1490, 102, -1]] as const) dreieck(c, B(x, y), s);
  rasenkante(m, S);
  // Blumen, Halme und Klee auf dem Rasen
  for (const p of freieStellen(def, rt, S + 2, 150, 46, 40)) {
    if (aufBahn(p[0], p[1], -34) || !sichtbar(m, p[0], p[1], 50)) continue; const r = stelleZufall(p), w = r();
    if (inGrube(p)) continue;
    if (w < 0.3) { gaensebluemchen(c, p[0], p[1], 7 + r() * 3, r, "#FFFFFF", "#F2A21C"); if (r() > 0.5) gaensebluemchen(c, p[0] + 18, p[1] + 9, 5, r, "#FFFFFF", "#F2A21C"); }
    else if (w < 0.72) graesBueschel(c, p[0], p[1], 16 + r() * 12, GRAS, r, 8); else blattfleck(c, p[0], p[1], 24 + r() * 20, r);
  }
  uhrKasten(m);
  const ps = pflanzen(def, rt, S, 84, (_x, _y, z, n) => ({ art: n > 0.52 ? "a" : "b", s: 0.72 + z * 0.4 }), 46, 110, 30);
  for (const p of ps) if (!aufBahn(p.x, p.y, 40) && sichtbar(m, p.x, p.y, 220)) setzePflanze(m, buschBild(m, "limette", LIMETTE, Math.floor(p.v * 4)), BUSCH_R, p.x, p.y, p.s, p.spiegel, SCHATTEN, 0.34);
}
/** Zielbogen über Ein- und Auslauf: Unter dem karierten Banner kommen die Ballons hervor und laufen dort wieder hinaus. */
export const LAUFTOR = (m: Maler, _x: number, _y: number, _z: number, i: number): void => { if (i === 6) zielbogen(m); };
function zielbogen(m: Maler): void {
  const c = m.c, x0 = 800, x1 = 1172, y = -96, h = 62;
  for (const x of [x0, x1]) {
    bodenSchatten(c, x + 14, y + h + 34, 40, 14, 0.5, "#4A1204"); rrundeck(c, x - 21, y + h + 12, 42, 20, 8); c.fillStyle = "#2E3440"; c.fill(); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 6; k++) { c.fillStyle = k % 2 ? "#F6F2EA" : "#E2302A"; c.fillRect(x - 9, y - 18 + k * 19, 18, 19.5); } c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(x - 9, y - 18, 18, 114); c.fillStyle = "rgba(255,255,255,0.4)"; c.fillRect(x - 6, y - 16, 4, 110); c.fillStyle = "rgba(60,8,4,0.25)"; c.fillRect(x + 3, y - 16, 5, 110);
  }
  c.fillStyle = "rgba(70,18,4,0.34)"; c.fillRect(x0 + 14, y + 16, x1 - x0, h);
  rrundeck(c, x0 - 4, y, x1 - x0 + 8, h, 9); c.fillStyle = "#1E2430"; c.fill(); c.strokeStyle = K; c.lineWidth = 4; c.stroke();
  const n = 24, q = (x1 - x0 - 8) / n; for (let r = 0; r < 4; r++) for (let k = 0; k < n; k++) if ((r + k) % 2) { c.fillStyle = r < 2 ? "#FFFFFF" : "#E4E8EE"; c.fillRect(x0 + 4 + k * q, y + 4 + r * 13.5, q + 0.3, 13.8); }
  c.fillStyle = "rgba(255,255,255,0.22)"; c.fillRect(x0 + 2, y + 4, x1 - x0 - 4, 8); setze(m, wimpel(m), (x0 + x1) / 2, y + h + 14);
}
const wimpel = (m: Maler): Bild => baustein(m, "wimpelkette", 380, 84, 190, 30, (c) => {
  const F = ["#E8322E", "#FFFFFF", "#FFC02E", "#2F8FE0"], seil = (t: number): Pkt => [-178 + t * 356, -18 + Math.sin(t * 3.1416) * 14];
  for (let i = 0; i < 14; i++) { const [x, y] = seil((i + 0.15) / 14), [X, Y] = seil((i + 0.85) / 14), f = F[i % 4], mx = (x + X) / 2, my = (y + Y) / 2 + 26; fuell(c, [[x + 3, y + 5], [X + 3, Y + 5], [mx + 3, my + 5]], "rgba(60,16,4,0.3)", 0); fuell(c, [[x, y], [X, Y], [mx, my]], senk(c, y, my, f, 0.1, 0.16), 2, shade(f, -0.55)); }
  c.beginPath(); for (let i = 0; i <= 24; i++) { const [x, y] = seil(i / 24); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#F4EAD2"; c.lineWidth = 2.4; c.stroke();
});

/** Liegt der Punkt auf dem roten Belag? `rand` > 0 macht die Bahn schmaler. */
function aufBahn(x: number, y: number, rand = 0): boolean {
  const an = (p: readonly Pkt[]): number => { for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const q = (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]); return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * q; } return p[p.length - 1][0]; };
  return x > an(LINKS) + rand && x < an(RECHTS) - rand;
}
const GR: Pkt[] = [B(1826, 96), B(2120, 92), B(2124, 520), B(1822, 522)];
const inGrube = (p: Pkt): boolean => p[0] > GR[0][0] - 24 && p[0] < GR[1][0] + 24 && p[1] > GR[0][1] - 24 && p[1] < GR[2][1] + 24;

/** Gemähte Streifen und blattförmige Lichtflecken. */
function rasenmuster(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 4);
  for (let i = 0; i < 150; i++) { const x = -700 + r() * 3000, y = -400 + r() * 1700, g = 26 + r() * 34, v = r(); if (aufBahn(x, y, 30) || !sichtbar(m, x, y, 70)) continue; blattfleck(c, x, y, g, wuerfel(i * 31 + S), v > 0.55 ? "#C2DE3C" : "#5E9A18", 0.2 + v * 0.16); }
}
/** Fleck aus spitzen, übereinanderliegenden Blättern wie im Rasen der Vorlage. */
function blattfleck(c: Ctx, x: number, y: number, g: number, r: () => number, farbe = "#A9D02C", a = 0.5): void {
  for (let i = 0; i < 9; i++) {
    const w = -2.9 + (i / 8) * 2.7 + (r() - 0.5) * 0.4, l = g * (0.7 + r() * 0.5), bx = x + Math.cos(w) * g * 0.2, by = y + Math.sin(w) * g * 0.2, ex = bx + Math.cos(w) * l, ey = by + Math.sin(w) * l * 0.8, n = w + 1.57, b = g * 0.2;
    c.beginPath(); c.moveTo(bx - Math.cos(n) * b * 0.4, by - Math.sin(n) * b * 0.4); c.quadraticCurveTo((bx + ex) / 2 - Math.cos(n) * b, (by + ey) / 2 - Math.sin(n) * b, ex, ey); c.quadraticCurveTo((bx + ex) / 2 + Math.cos(n) * b, (by + ey) / 2 + Math.sin(n) * b, bx + Math.cos(n) * b * 0.4, by + Math.sin(n) * b * 0.4); c.closePath();
    c.fillStyle = alpha(i % 2 ? farbe : shade(farbe, 0.12), a); c.fill();
  }
}

/** Gummibelag: warm in der Mitte, dunkel unter der Hecke, mit tausenden Körnern und feinen Nähten. */
function belag(m: Maler, S: number): void {
  const c = m.c, f = rampe(["#8E2A12", "#B23E1C", "#CC4C24", "#E05E2C", "#EE7434", "#F88E44"]);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const g = fbm(x / 300 + 4, y / 260 + S, S, 3), k = fbm(x / 60, y / 50, S + 7, 2);
    const mx = 790 + Math.max(0, y - 700) * 0.5, r = Math.abs(x - mx) / 530, licht = 1 - Math.min(1, Math.hypot((x - 800) / 620, (y - 460) / 520));
    f(0.5 + (g - 0.44) * 0.5 + (k - 0.44) * 0.16 + licht * 0.34 - Math.max(0, r - 0.72) * 1.5 - Math.max(0, (y - 820) / 900), aus);
  });
  if (!m.fein) return;
  kachel(m, "tartan", 260, (k, wrap) => {
    const r = wuerfel(S + 21);
    for (let i = 0; i < 2600; i++) { const x = r() * 260, y = r() * 260, g = 0.7 + r() * 1.5, h = r(), w = r() * 3.14, a = 0.14 + r() * 0.22; k.fillStyle = alpha(h > 0.55 ? "#FFB07A" : h > 0.2 ? "#8A2608" : "#5E1804", a); wrap(x, y, 4, (X, Y) => { oval(k, X, Y, g * 1.3, g * 0.8, w); k.fill(); }); }
    for (let i = 0; i < 60; i++) { const x = r() * 260, y = r() * 260, l = 6 + r() * 12, w = r() * 6.28; k.strokeStyle = alpha(r() > 0.5 ? "#FFC090" : "#7A2008", 0.16); k.lineWidth = 1 + r(); wrap(x, y, 20, (X, Y) => { k.beginPath(); k.moveTo(X, Y); k.quadraticCurveTo(X + Math.cos(w) * l * 0.5 + 2, Y + Math.sin(w) * l * 0.5, X + Math.cos(w) * l, Y + Math.sin(w) * l); k.stroke(); }); }
  });
  // Querstöße der Gummibahnen, Abrieb
  for (const y of [-260, 40, 470, 905, 1180]) { linie(c, [[-200, y], [2200, y + 6]], alpha("#7A200A", 0.28), 2); linie(c, [[-200, y + 2.4], [2200, y + 8.4]], alpha("#FFB07E", 0.22), 1.4); }
  for (let i = 0; i < 34; i++) { const r = wuerfel(S + 5 + i * 37), x = 320 + r() * 1000, y = -40 + r() * 980, g = 30 + r() * 60; if (sichtbar(m, x, y, g)) schein(c, x, y, g, r() > 0.5 ? "#FFA15C" : "#A8340F", 0.1 + r() * 0.08); }
}

/** Drei blasse Bahnlinien, die unten in die Kurve gehen. */
function blasseLinien(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 6);
  for (const [x, u] of [[581, 880], [1076, 880], [1576, 860]] as const) {
    const P = [B(x, -900), B(x, u - 260), B(x, u), B(x + 46, u + 130), B(x + 150, u + 300), B(x + 420, u + 620)];
    for (const [w, a] of [[30, 0.1], [26, 0.28]] as const) { c.beginPath(); kurve(c, P, true); c.lineWidth = w; c.lineCap = "butt"; c.strokeStyle = alpha("#FFDCC8", a); c.stroke(); }
    if (m.fein) for (const [X, Y, a] of entlang(P, 7)) { const o = (r() - 0.5) * 27; if (r() > 0.5) { c.fillStyle = alpha(TARTAN, 0.34 + r() * 0.3); oval(c, X - Math.sin(a) * o, Y + Math.cos(a) * o, 0.8 + r() * 1.6, 0.7 + r()); c.fill(); } }
  }
}

/** Die vier Kreise samt Einlauf und Auslauf: dick aufgetragene Farbe, am Rand leicht abgetreten. */
function kreise(m: Maler, rt: MapRuntime, S: number): void {
  let nr = 0; const c = m.c, b = rt.wegHalb * 2 * CELL, [mx, my] = B(1327, 363), R = B(1576, 363)[0] - mx, H = B(0, 585)[1] - my; c.save();
  // Zwischen Einlauf und Auslauf läuft niemand, der Kreis ist trotzdem ganz gemalt
  const strich = (w: number, f: string): void => { c.beginPath(); c.ellipse(mx, my, R, H, 0, 4.2, 5.22); c.lineWidth = w; c.strokeStyle = f; c.stroke(); alle(c, rt, w, f); };
  strich(b + 5, mix(TARTAN, "#8E2A10", 0.34)); strich(b, "#EDBFA6"); strich(b - 2.6, LINIE); strich(b * 0.5, mix(LINIE, "#FFEADC", 0.6));
  if (m.fein) for (const p of rt.paths) for (let s = -900; s < wegBis(p); s += 2.6) {
    const r = wuerfel(S + 8 + nr++ * 37), rand = r() < 0.62, o = (rand ? (r() > 0.5 ? 1 : -1) * (b / 2 - r() * r() * 7) : (r() - 0.5) * b), [x, y] = amWeg(p, s, o), g = 0.5 + r() * (rand ? 1.5 : 1.1), h = r(); if (!sichtbar(m, x, y, 4)) continue;
    c.fillStyle = h > 0.8 ? alpha("#FFFFFF", 0.7) : alpha(mix(TARTAN, "#B8431C", r()), 0.5 + h * 0.4); oval(c, x, y, g * 1.2, g * 0.8, r() * 3); c.fill();
  }
  c.restore();
}

/** Wassergraben: halbrundes Becken mit Betonrand, dunkler Wand und klarem Wasser. */
function becken(m: Maler, P: Pkt[], oben: boolean, S: number): void {
  const c = m.c, xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, flach = oben ? y1 : y0, rx = (x1 - x0) / 2, ry = y1 - y0;
  if (!sichtbar(m, cx, (y0 + y1) / 2, rx + 60)) return;
  const halb = (d: number, u = d): void => { c.beginPath(); c.moveTo(cx - rx - d, flach + (oben ? u : -u)); c.ellipse(cx, flach, rx + d, ry + d, 0, Math.PI, oben ? Math.PI * 2 : 0, !oben); c.lineTo(cx + rx + d, flach + (oben ? u : -u)); c.closePath(); };
  halb(25, 8); c.fillStyle = alpha("#6E1E08", 0.4); c.save(); c.translate(3, 5); c.fill(); c.restore();
  halb(22, 7); const g = c.createLinearGradient(0, y0 - 22, 0, y1 + 22); g.addColorStop(0, "#FFC9A2"); g.addColorStop(1, "#D98E68"); c.fillStyle = g; c.fill(); c.strokeStyle = "#8E3E20"; c.lineWidth = 2; c.stroke();
  halb(19, 5); c.strokeStyle = "rgba(255,236,216,0.8)"; c.lineWidth = 1.8; c.stroke();
  halb(11, 3); c.fillStyle = "#6A3222"; c.fill(); c.strokeStyle = "#3A150C"; c.lineWidth = 1.6; c.stroke();
  // Fugen im Rand
  for (let i = 1; i < 12; i++) { const a = oben ? Math.PI + (i / 12) * Math.PI : (i / 12) * Math.PI, e = (d: number): Pkt => [cx + Math.cos(a) * (rx + d), flach + Math.sin(a) * (ry + d)]; linie(c, [e(12), e(21)], "rgba(140,70,40,0.55)", 1.3); }
  c.save(); halb(0, 0); c.clip();
  const w = c.createLinearGradient(0, y0, 0, y1); w.addColorStop(0, oben ? "#1FA9B4" : "#1795A2"); w.addColorStop(0.35, "#22C2CC"); w.addColorStop(1, "#3CE6E2"); c.fillStyle = w; c.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
  if (m.fein) {
    kachel(m, "beckennetz", 200, (k, wrap) => { const r = wuerfel(S + 3); for (let i = 0; i < 30; i++) { const x = r() * 200, y = r() * 200, n = 6, P2: Pkt[] = []; for (let q = 0; q < n; q++) { const a = (q / n) * 6.28, l = 12 + r() * 16; P2.push([Math.cos(a) * l, Math.sin(a) * l * 0.6]); } k.strokeStyle = alpha("#D8FFFB", 0.12 + r() * 0.2); k.lineWidth = 1 + r() * 1.2; wrap(x, y, 32, (X, Y) => { rund(k, P2.map(([u, v]) => [X + u, Y + v] as Pkt), 8); k.stroke(); }); } });
    const r = wuerfel(S + 9); for (let i = 0; i < 14; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = 1.6 + r() * 3; c.strokeStyle = "rgba(226,255,252,0.7)"; c.lineWidth = 1.1; oval(c, x, y, q, q * 0.9); c.stroke(); }
  }
  // Wand wirft Schatten, am unteren Rand glitzert es
  halb(0, 0); c.strokeStyle = "rgba(6,70,84,0.5)"; c.lineWidth = 16; c.save(); c.translate(0, -5); c.stroke(); c.restore();
  halb(-3, -2); c.strokeStyle = "rgba(214,255,250,0.6)"; c.lineWidth = 2.2; c.stroke(); c.restore();
  halb(0, 0); c.strokeStyle = "#2A0F0A"; c.lineWidth = 2; c.stroke();
}

/** Rot-weißer Hindernisbalken auf zwei Füßen. `vorn`: das Becken liegt dahinter. */
function balken(m: Maler, a: Pkt, b: Pkt, vorn: boolean): void {
  const c = m.c, [x0, y0] = a, [x1, y1] = b, w = x1 - x0, h = y1 - y0; if (!sichtbar(m, (x0 + x1) / 2, y0, w)) return;
  c.fillStyle = "rgba(70,18,4,0.38)"; c.fillRect(x0 + 5, y1 - 2, w - 2, 9);
  for (const q of [0.12, 0.86]) { const X = x0 + w * q; fuell(c, [[X - 9, y1 - 2], [X + 9, y1 - 2], [X + 6, y1 + 8], [X - 4, y1 + 8]], "#A01414", 1.6, "#4A0606"); }
  c.fillStyle = "#8E8E94"; c.fillRect(x0, y1 - 4, w, 6);
  for (let i = 0; i < 7; i++) { const X = x0 + (w * i) / 7, f = i % 2 ? "#DE1E1C" : "#FFFFFF", g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, i % 2 ? "#F4443C" : "#FFFFFF"); g.addColorStop(0.6, f); g.addColorStop(1, i % 2 ? "#A81212" : "#CFCFD6"); c.fillStyle = g; c.fillRect(X, y0, w / 7 + 0.6, h - 3); }
  c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(x0 + 2, y0 + 2, w - 4, 2); c.strokeStyle = "#5A1410"; c.lineWidth = 1.8; c.strokeRect(x0, y0, w, h + 1);
  for (const q of [0.018, 0.982]) niete(c, x0 + w * q, (y0 + y1) / 2 - 2, 2.2, "#B8B8C0"); if (!vorn) { c.fillStyle = "rgba(60,20,8,0.28)"; c.fillRect(x0 + 10, y1 + 2, w - 20, 5); }
}
/** Gelbe Richtungsdreiecke neben Einlauf und Auslauf. */
function dreieck(c: Ctx, [x, y]: Pkt, s: number): void {
  const P: Pkt[] = [[x - 28, y - 13 * s], [x + 28, y - 13 * s], [x, y + 13 * s]];
  zug(c, P.map(([a, b]) => [a + 1, b + 2] as Pkt)); c.fillStyle = "rgba(110,30,6,0.35)"; c.fill(); zug(c, P); c.fillStyle = "#FFB92C"; c.fill(); c.strokeStyle = "#E89418"; c.lineWidth = 1.6; c.stroke();
  const r = wuerfel(Math.round(x)); for (let i = 0; i < 16; i++) { c.fillStyle = alpha(TARTAN, 0.6); oval(c, x + (r() - 0.5) * 40, y + (r() - 0.5) * 18, 0.7 + r(), 0.6 + r() * 0.6); c.fill(); }
}

/** Blätterkante des Rasens, die über den Belag hängt. */
function rasenkante(m: Maler, S: number): void {
  const c = m.c;
  for (const [p, s] of [[LINKS, 1], [RECHTS, -1]] as const) for (const [lage, farbe, l0, schritt] of [[0, "#3C6E0C", 22, 9], [1, "#6FA41A", 17, 8], [2, "#98C624", 12, 9]] as const) {
    let i = 0;
    for (const [x, y, a] of entlang(p, schritt)) {
      const r = wuerfel(S * 7 + lage * 5003 + i++ * 37 + (s > 0 ? 0 : 90001)); if (!sichtbar(m, x, y, 40)) continue;
      const w = a - (1.57 * s) + (r() - 0.5) * 1.1, l = l0 * (0.7 + r() * 0.7), b = 4 + r() * 3.4, n = w + 1.57, X = x - Math.cos(w) * (4 + lage * 5), Y = y - Math.sin(w) * (4 + lage * 5), ex = X + Math.cos(w) * l, ey = Y + Math.sin(w) * l + 3;
      c.beginPath(); c.moveTo(X - Math.cos(n) * b, Y - Math.sin(n) * b); c.quadraticCurveTo((X + ex) / 2 - Math.cos(n) * b, (Y + ey) / 2 - Math.sin(n) * b, ex, ey); c.quadraticCurveTo((X + ex) / 2 + Math.cos(n) * b, (Y + ey) / 2 + Math.sin(n) * b, X + Math.cos(n) * b, Y + Math.sin(n) * b); c.closePath();
      c.fillStyle = shade(farbe, (r() - 0.5) * 0.24); c.fill(); if (lage === 2) { c.strokeStyle = alpha("#DDF07A", 0.55); c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + (ex - X) * 0.75, Y + (ey - Y) * 0.75); c.stroke(); }
    }
  }
}

/** Sprunggrube: geharkter gelber Sand in Holzbohlen, darin Pfotenspuren. */
function grube(m: Maler, S: number): void {
  const c = m.c, [x0, y0] = GR[0], [x1] = GR[1], [, y1] = GR[2], r = wuerfel(S + 12); if (!sichtbar(m, (x0 + x1) / 2, (y0 + y1) / 2, 260)) return;
  schein(c, (x0 + x1) / 2, (y0 + y1) / 2, 250, "#E6C02A", 0.5);
  kasten(c, x0 - 9, y0 - 9, x1 - x0 + 18, y1 - y0 + 18, "#5A3A16", 2.4, "#2E1C08");
  for (const [a, b, w, h] of [[x0 - 9, y0 - 9, x1 - x0 + 18, 8], [x0 - 9, y1 + 1, x1 - x0 + 18, 8], [x0 - 9, y0 - 9, 8, y1 - y0 + 18], [x1 + 1, y0 - 9, 8, y1 - y0 + 18]] as const) { c.fillStyle = senk(c, b, b + h, "#A87A3A", 0.2, 0.3); c.fillRect(a, b, w, h); c.strokeStyle = "rgba(40,22,6,0.7)"; c.lineWidth = 1.4; c.strokeRect(a, b, w, h); }
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "#E6A018"); g.addColorStop(0.45, "#F6BE2E"); g.addColorStop(1, "#E89E1C"); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  if (m.fein) {
    for (let y = y0 + 4; y < y1 + 20; y += 7.5) { const h = r(); c.beginPath(); for (let x = x0 - 4; x <= x1 + 8; x += 8) { const Y = y + Math.sin(x * 0.045 + y * 0.06) * 4 + Math.sin(x * 0.12 + h * 6) * 1.6; if (x < x0) c.moveTo(x, Y); else c.lineTo(x, Y); } c.strokeStyle = alpha(h > 0.5 ? "#FFE07A" : "#B8740C", 0.24 + h * 0.14); c.lineWidth = 1.2 + h * 1.8; c.stroke(); }
    for (let i = 0; i < 900; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = 0.5 + r() * 1.1; c.fillStyle = alpha(r() > 0.5 ? "#FFEBA0" : "#A8660A", 0.3); oval(c, x, y, q, q * 0.8); c.fill(); }
  }
  c.strokeStyle = "rgba(110,60,6,0.4)"; c.lineWidth = 16; c.strokeRect(x0 - 2, y0 - 6, x1 - x0 + 4, y1 - y0 + 14);
  for (const [x, y, a] of [[1862, 128, -0.5], [1898, 146, 0.3], [1884, 198, -0.4], [1928, 230, 0.3], [1914, 284, -0.3], [1960, 316, 0.4], [1946, 372, -0.3], [1990, 402, 0.4], [1972, 456, -0.3], [2030, 190, 0.9], [2058, 236, 0.6]] as const) { const [X, Y] = B(x, y); pfote(c, X, Y, 9, a + 2.6); }
  c.restore();
  for (const [a, b, n] of [[x0, y0 - 6, 26], [x0, y1 + 12, 26]] as const) for (let i = 0; i < n; i++) { const z = wuerfel(i * 71 + Math.round(b)), x = a - 10 + ((x1 - a + 20) * i) / n + z() * 6; graesBueschel(c, x, b + z() * 6, 11 + z() * 9, GRAS, z, 5); }
  for (let i = 0; i < 22; i++) { const z = wuerfel(i * 53 + 7), y = y0 + ((y1 - y0) * i) / 22; graesBueschel(c, x0 - 8 + z() * 5, y + 10, 11 + z() * 9, GRAS, z, 5); graesBueschel(c, x1 + 8 - z() * 5, y + 10, 11 + z() * 9, GRAS, z, 5); }
}
function pfote(c: Ctx, x: number, y: number, g: number, a: number): void {
  c.save(); c.translate(x, y); c.rotate(a); for (const [f, o] of [["rgba(255,226,130,0.75)", 1.6], ["#A8680E", 0]] as const) { c.fillStyle = f; oval(c, o, g * 0.3 + o, g * 0.72, g * 0.62); c.fill(); for (const [u, v] of [[-0.78, -0.34], [-0.3, -0.84], [0.3, -0.84], [0.78, -0.34]] as const) { oval(c, u * g + o, v * g + o, g * 0.25, g * 0.3); c.fill(); } } c.restore();
}

// ---------- Stoppuhr ----------

/** Liegende Anzeigetafel: Koordinaten 0–186 (Länge) × 0–92 (Höhe), schräg ins Bild gekippt wie in der Vorlage. */
const UHR = B(1808, 617), UX: Pkt = [0.661 * 0.8, 0.753 * 0.769], UY: Pkt = [-0.402 * 0.8, 0.913 * 0.769];
const aufUhr = (c: Ctx): void => c.transform(UX[0], UX[1], UY[0], UY[1], UHR[0], UHR[1]);
const uhrPunkt = (x: number, y: number, h = 0): Pkt => [UHR[0] + x * UX[0] + y * UY[0] + h * 0.8, UHR[1] + x * UX[1] + y * UY[1] - h * 0.5];
function uhrKasten(m: Maler): void {
  const c = m.c; if (!sichtbar(m, UHR[0], UHR[1] + 60, 220)) return;
  const q = (x: number, y: number, h = 0) => uhrPunkt(x, y, h), T = "#20C4D0";
  // Schatten auf dem Rasen, Rückwand, Stirnseite, Deckel
  zug(c, [q(6, 4, 30), q(200, 0, 40), q(206, 60, 46), q(190, 96, 20), q(8, 98, 0)]); c.fillStyle = "rgba(34,62,6,0.42)"; c.fill();
  fuell(c, [q(186, 0), q(186, 0, 28), q(186, 84, 28), q(186, 92)], "#3A302C", 2.2); fuell(c, [q(186, 6, 4), q(186, 6, 23), q(186, 78, 23), q(186, 84, 4)], "#2A221F", 1.4, "#120C0A");
  for (const [a, b] of [[22, 8], [44, 8], [66, 8]] as const) linie(c, [q(186, a, b), q(186, a, 21)], "#564844", 2.2);
  fuell(c, [q(0, 0), q(0, 0, 28), q(186, 0, 28), q(186, 0)], T, 2.4, "#0A4A54"); linie(c, [q(3, 0, 23), q(183, 0, 23)], "#8CF2F4", 2.6); linie(c, [q(2, 0, 2.5), q(184, 0, 2.5)], "#0E98A6", 3);
  // Front
  c.save(); aufUhr(c); c.fillStyle = "#2E2624"; c.fillRect(0, 0, 186, 92); c.strokeStyle = K; c.lineWidth = 3; c.strokeRect(0, 0, 186, 92);
  const g = c.createLinearGradient(0, 8, 0, 84); g.addColorStop(0, "#3E7C86"); g.addColorStop(0.5, "#5CB4B8"); g.addColorStop(1, "#4A9AA2"); rrundeck(c, 20, 7, 146, 76, 4); c.fillStyle = g; c.fill(); c.strokeStyle = "#16282C"; c.lineWidth = 3; c.stroke();
  for (let i = 0; i < 4; i++) { c.fillStyle = "rgba(255,255,255,0.07)"; zug(c, [[34 + i * 34, 7], [52 + i * 34, 7], [30 + i * 34, 83], [12 + i * 34, 83]]); c.fill(); }
  c.fillStyle = T; c.fillRect(0, 86, 186, 7); c.strokeStyle = "#0A4A54"; c.lineWidth = 2; c.strokeRect(0, 86, 186, 7); c.restore();
  for (const x of [8, 178]) for (const y of [8, 78]) { const [a, b] = q(x, y); niete(c, a, b, 2, "#8C7E78"); }
  for (const [x, y] of [[20, 104], [70, 106], [120, 103], [170, 106]] as const) { const [a, b] = q(x, y); graesBueschel(c, a, b, 15, GRAS, wuerfel(x), 7); }
}
/** Sieben Striche je Ziffer: oben, oben rechts, unten rechts, unten, unten links, oben links, Mitte. */
const STRICHE = ["1111110", "0110000", "1101101", "1111001", "0110011", "1011011", "1011111", "1110000", "1111111", "1111011"];
const LAGE: [number, number, number, number][] = [[2, 0, 18, 0], [20, 2, 20, 24], [20, 28, 20, 50], [2, 52, 18, 52], [0, 28, 0, 50], [0, 2, 0, 24], [2, 26, 18, 26]];
function ziffer(c: Ctx, n: number, x: number, an: string, aus: string): void {
  for (const hell of [false, true]) { c.beginPath(); LAGE.forEach(([a, b, d, e], i) => { if ((STRICHE[n][i] === "1") !== hell) return; c.moveTo(x + a, 19 + b); c.lineTo(x + d, 19 + e); }); c.strokeStyle = hell ? an : aus; c.lineWidth = hell ? 5 : 3.4; c.stroke(); }
}
/** Die Uhr läuft mit: Minuten und Sekunden seit dem Start der Karte. */
export function stoppuhr(L: LebenBild): void {
  const c = L.c, s = Math.max(0, Math.floor(L.uhr ?? 11)), z = [Math.floor(s / 600) % 10, Math.floor(s / 60) % 10, Math.floor((s % 60) / 10), s % 10], an = mod(L.uhr ?? 0, 1) < 0.55;
  c.save(); aufUhr(c); c.lineCap = "butt"; c.lineJoin = "miter"; [31, 59, 101, 129].forEach((x, i) => ziffer(c, z[i], x, "#FFFFFF", "rgba(20,60,66,0.22)"));
  c.fillStyle = an ? "#FFFFFF" : "rgba(20,60,66,0.3)"; c.fillRect(86, 34, 6, 6); c.fillRect(86, 51, 6, 6); c.restore();
  const [x, y] = uhrPunkt(92, 46); fleck(c, "#D8FFFF", x, y, 90, 76, 0.16 + 0.05 * Math.sin(L.t * 2.1));
}

// ---------- Räumbare Dinge ----------

/** Zwei Hürden hintereinander. */
export function huerde(c: Ctx, x: number, y: number, r: number): void {
  bodenSchatten(c, x + r * 0.2, y + r * 0.66, r * 1.5, r * 0.5, 0.4, "#5A1606");
  for (const [dx, dy, s] of [[0.16, -0.36, 0.86], [-0.06, 0.18, 1]] as const) {
    const X = x + dx * r, Y = y + dy * r, w = r * 0.92 * s, h = r * 0.9 * s;
    for (const q of [-1, 1]) { linie(c, [[X + q * w * 0.82, Y + h * 0.62], [X + q * w * 0.82 + r * 0.34, Y + h * 0.36]], K, r * 0.17); linie(c, [[X + q * w * 0.82, Y + h * 0.62], [X + q * w * 0.82 + r * 0.34, Y + h * 0.36]], "#9AA4B4", r * 0.09); linie(c, [[X + q * w * 0.82, Y + h * 0.62], [X + q * w * 0.82, Y - h * 0.5]], K, r * 0.19); linie(c, [[X + q * w * 0.82, Y + h * 0.6], [X + q * w * 0.82, Y - h * 0.48]], "#C6CEDA", r * 0.1); }
    for (let i = 0; i < 5; i++) { const a = X - w + (i * w * 2) / 5, f = i % 2 ? "#FFFFFF" : "#E5322C"; c.fillStyle = senk(c, Y - h * 0.72, Y - h * 0.34, f, 0.12, 0.2); c.fillRect(a, Y - h * 0.72, (w * 2) / 5 + 0.5, h * 0.38); } c.strokeStyle = K; c.lineWidth = 2.2; c.strokeRect(X - w, Y - h * 0.72, w * 2, h * 0.38); c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(X - w + 3, Y - h * 0.68, w * 2 - 6, 1.8);
  }
}
/** Netz voller Bälle. */
export function ballnetz(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  bodenSchatten(c, x + r * 0.22, y + r * 0.56, r * 1.5, r * 0.66, 0.42, "#5A1606");
  const F = ["#F0662A", "#FFFFFF", "#FFC92E", "#3F9BE8", "#F0662A", "#E33A4E", "#FFFFFF"], O: [number, number, number][] = [[-0.5, 0.3, 0.42], [0.46, 0.34, 0.42], [-0.02, 0.46, 0.44], [-0.34, -0.14, 0.42], [0.3, -0.1, 0.42], [0, -0.48, 0.38]];
  O.forEach(([a, b, q], i) => { const X = x + a * r, Y = y + b * r, R = q * r, f = F[(i + Math.floor(rnd() * 3)) % 7], g = c.createRadialGradient(X - R * 0.35, Y - R * 0.4, R * 0.1, X, Y, R * 1.05); g.addColorStop(0, shade(f, 0.4)); g.addColorStop(0.55, f); g.addColorStop(1, shade(f, -0.32)); oval(c, X, Y, R, R); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); c.strokeStyle = alpha(shade(f, -0.6), 0.6); c.lineWidth = 1.5; c.beginPath(); c.ellipse(X, Y, R * 0.42, R, 0.5, 0, 6.28); c.stroke(); c.beginPath(); c.moveTo(X - R * 0.9, Y + R * 0.3); c.quadraticCurveTo(X, Y - R * 0.1, X + R * 0.92, Y + R * 0.24); c.stroke(); });
  c.save(); weich(c, [[x - r * 0.98, y + r * 0.44], [x - r * 0.8, y - r * 0.2], [x - r * 0.3, y - r * 0.84], [x + r * 0.28, y - r * 0.84], [x + r * 0.8, y - r * 0.2], [x + r * 0.98, y + r * 0.44], [x + r * 0.4, y + r * 0.96], [x - r * 0.4, y + r * 0.96]]); c.clip();
  for (const [f, w, d] of [["rgba(30,18,8,0.5)", 2.6, 1], ["#F4EBCF", 1.4, 0]] as const) { c.strokeStyle = f; c.lineWidth = w; c.beginPath(); for (let i = -9; i <= 9; i++) { c.moveTo(x + i * r * 0.26 - r * 1.1, y - r * 1.1 + d); c.lineTo(x + i * r * 0.26 + r * 1.1, y + r * 1.1 + d); c.moveTo(x + i * r * 0.26 + r * 1.1, y - r * 1.1 + d); c.lineTo(x + i * r * 0.26 - r * 1.1, y + r * 1.1 + d); } c.stroke(); } c.restore();
  linie(c, [[x - r * 0.08, y - r * 0.84], [x + r * 0.05, y - r * 1.16], [x + r * 0.34, y - r * 1.2]], K, 5.4); linie(c, [[x - r * 0.08, y - r * 0.84], [x + r * 0.05, y - r * 1.16], [x + r * 0.34, y - r * 1.2]], "#F4EBCF", 2.8);
}
/** Drei orange Hütchen. */
export function huetchen(c: Ctx, x: number, y: number, r: number): void {
  for (const [dx, dy, s] of [[-0.36, -0.2, 0.84], [0.46, -0.02, 0.9], [-0.1, 0.5, 1]] as const) {
    const X = x + dx * r, Y = y + dy * r, w = r * 0.5 * s, h = r * 1.02 * s; bodenSchatten(c, X + w * 0.5, Y + w * 0.24, w * 1.5, w * 0.6, 0.42, "#5A1606");
    fuell(c, [[X - w, Y], [X - w * 0.5, Y - w * 0.4], [X + w * 1.02, Y - w * 0.34], [X + w * 0.6, Y + w * 0.22]], "#D8560E", 2);
    const g = c.createLinearGradient(X - w * 0.6, 0, X + w * 0.6, 0); g.addColorStop(0, "#FFA04A"); g.addColorStop(0.45, "#FF7A1E"); g.addColorStop(1, "#C24A0A");
    fuell(c, [[X - w * 0.58, Y - w * 0.12], [X - w * 0.12, Y - h], [X + w * 0.14, Y - h], [X + w * 0.6, Y - w * 0.1], [X, Y + w * 0.06]], g, 2);
    const q = (t: number, k: number): Pkt => [X + k * w * (0.58 - 0.46 * t), Y - w * 0.1 - (h - w * 0.1) * t]; fuell(c, [q(0.36, -1), q(0.62, -1), q(0.62, 1), q(0.36, 1)], "#FFFFFF", 1.4, "#8E4A1E"); fuell(c, [q(0.76, -1), q(0.88, -1), q(0.88, 1), q(0.76, 1)], "#FFFFFF", 1.2, "#8E4A1E");
  }
}

/** Bewegung: Licht im Wasser, kleine Ringe, die Uhr. */
export function laufbahnBoden(L: LebenBild): void {
  for (const [i, p] of L.def.wasser.entries()) {
    const xs = p.map((q) => q[0] * CELL), ys = p.map((q) => q[1] * CELL), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let k = 0; k < 7; k++) { const r = wuerfel(k * 7 + i * 31), q = mod(L.t * (0.16 + r() * 0.1) + r(), 1), b = Math.sin(q * 3.1416), x = x0 + (x1 - x0) * (0.24 + r() * 0.52), y = y0 + (y1 - y0) * (i ? 0.16 + r() * 0.44 : 0.4 + r() * 0.44); L.c.strokeStyle = alpha("#E8FFFC", 0.62 * b); L.c.lineWidth = 1.8; L.c.beginPath(); L.c.moveTo(x - 14 * b - 4, y); L.c.quadraticCurveTo(x, y - 4, x + 14 * b + 4, y); L.c.stroke(); if (k < 2) { oval(L.c, x + 20, y + 8, 4 + q * 16, 2.4 + q * 8); L.c.strokeStyle = alpha("#E8FFFC", 0.5 * (1 - q)); L.c.lineWidth = 1.5; L.c.stroke(); } }
  }
  stoppuhr(L);
}
export { ortSeed, wegAbstand };

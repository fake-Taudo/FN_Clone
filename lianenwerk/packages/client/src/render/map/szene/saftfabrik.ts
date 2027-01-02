// Die Saftfabrik (M37): Riffelblech, Saftrohre mit Glasstücken, zwei Kessel und Tanks; hinter dem Warnstreifen beginnt die Wiese.
import { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import type { MapDef } from "@sim/types";
import { CELL, type Ctx } from "../../art";
import { fuell, kreis, linie, niete } from "./bau";
import { setzePflanze } from "./bewuchs";
import { aussen, halme } from "./boden";
import type { Figur } from "./index";
import { gaensebluemchen, graesBueschel } from "./laub";
import { falter, fleck, huegel, mod, type LebenBild } from "./leben";
import { blinken, dreher } from "./leben2";
import { alpha, baustein, bodenSchatten, farbfeld, fbm, halm, kachel, leinwand, oval, ortSeed, rampe, schein, shade, sichtbar, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { J, KESSEL, KLEIN, MAUERENDE, MAUERFUSS, SX, SY, TIEF, TUERKIS, blattpapier, bruestung, drohnenrumpf, inVorlage, kleinkessel, orange, orangenbaum, orangenbusch, russ, saftkessel, spritzer, tafel, tank, teppich, verteiler, waende, wandrohr, werktisch } from "./saftfabrik2";
import { gewaesserVon } from "./wasser";
import { amWeg, wegAbstand, wegBis } from "./wege";
import { wegZug } from "./wege2";

export { orangenkiste, saftfass, saftpumpe } from "./saftfabrik2";

// ---------- Strecke: Rohrabschnitte nach den Punkten der Vorlage ----------

interface Strecke { glas: [number, number][]; flansche: number[]; kehre: number; ende: number; gras: number }
const strecken = new WeakMap<PathRuntime, Strecke>();
/** Weglänge (Einheiten) des Wegpunkts, der dem Vorlagenpunkt am nächsten liegt. */
function nah(p: PathRuntime, x: number, y: number): number {
  const [X, Y] = J(x, y); let b = 0, d = 1e9;
  for (let s = 0; s <= p.length * CELL; s += 3) { const [u, v] = amWeg(p, s), e = Math.hypot(u - X, v - Y); if (e < d) { d = e; b = s; } }
  return b;
}
function strecke(p: PathRuntime): Strecke {
  let s = strecken.get(p); if (s) return s;
  const n = (x: number, y: number): number => nah(p, x, y), F = 13;
  const a = n(498, 398), b = n(640, 326), c = n(786, 480), d = n(640, 622), e = n(453, 782), f = n(645, 984), g = n(1295, 601), h = n(1481, 750), i = n(1128, 983), k = n(1352, 983);
  s = { glas: [[a + F, b - F], [b + F, c - F], [c + F, d - F], [e + F, f - F], [g + F, h - F], [i + F, k - F]], flansche: [a, b, c, d, e, f, n(660, 920), n(640, 674), n(839, 486), n(980, 376), n(1121, 490), g, h, n(1128, 915), i, k], kehre: n(880, 956), ende: n(1432, 982), gras: n(1508, 968) };
  strecken.set(p, s); return s;
}

/** Rechts vom Warnstreifen (Vorlagenpunkte) liegt die Wiese. */
const STREIFEN: Pkt[] = [[1262, 190], [1266, 250], [1275, 310], [1290, 388], [1338, 450], [1428, 500], [1510, 560], [1566, 640], [1590, 740], [1580, 840], [1550, 930], [1492, 1012], [1422, 1090], [1392, 1136]];
const streifenX = (y: number): number => { if (y <= STREIFEN[0][1]) return STREIFEN[0][0]; for (let i = 1; i < STREIFEN.length; i++) if (y <= STREIFEN[i][1]) { const [a, b] = STREIFEN[i - 1], [c, d] = STREIFEN[i]; return a + ((c - a) * (y - b)) / (d - b); } return MAUERENDE - 30; };
/** Welt-Einheiten: auf der Wiese? */
const wieseBei = (x: number, y: number): boolean => { const Y = y / SY, X = 1102 + (x - 800) / SX; return Y > MAUERFUSS - 60 || X > streifenX(Y); };
function wiesenform(c: Ctx): void {
  const fern = MAUERFUSS * SY - 30, P = STREIFEN.map(([x, y]) => J(x, y));
  c.beginPath(); c.moveTo(3000, -900); c.lineTo(P[0][0], -900); for (const [x, y] of P) c.lineTo(x, y); c.lineTo(J(MAUERENDE - 30, 0)[0], J(0, 1136)[1]); c.lineTo(J(MAUERENDE - 30, 0)[0], fern); c.lineTo(-2000, fern); c.lineTo(-2000, 2200); c.lineTo(3000, 2200); c.closePath();
}
function hallenform(c: Ctx): void { const P = STREIFEN.map(([x, y]) => J(x, y)); c.beginPath(); c.moveTo(-2000, -900); c.lineTo(P[0][0], -900); for (const [x, y] of P) c.lineTo(x, y); c.lineTo(J(MAUERENDE, 0)[0], J(0, 1136)[1]); c.lineTo(J(MAUERENDE, 0)[0], 1000); c.lineTo(-2000, 1000); c.closePath(); }

// ---------- Boden ----------

const BLECH = ["#6E6878", "#8A8492", "#A6A0AC", "#BCB7C0", "#CCC9CF", "#DEDCDF"], GRAS = ["#2C5C10", "#417E18", "#579E20", "#6CB42A", "#82C636", "#A0D84A"];
function boden(m: Maler): void {
  const b = rampe(BLECH), g = rampe(GRAS), stamm = J(1532, 190), busch = J(1990, 640);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const gross = fbm(x / 480 + 9, y / 360 + 3, 37, 3), mittel = fbm(x / 110 + 7, y / 84, 77, 3);
    if (wieseBei(x, y)) {
      const bahn = Math.sin((x * 0.75 + y * 1.15) / 230 + gross * 5) * 0.5 + 0.5;
      let v = 0.52 + (gross - 0.45) * 0.7 + (mittel - 0.45) * 0.4 + bahn * 0.1 - Math.min(0.26, aussen(x, y) / 900);
      v -= 0.4 * Math.max(0, 1 - Math.hypot((x - stamm[0]) / 220, (y - stamm[1]) / 170)) + 0.24 * Math.max(0, 1 - Math.hypot((x - busch[0]) / 260, (y - busch[1]) / 330)); g(v, aus); return;
    }
    const mitte = 1 - Math.min(1, Math.hypot((x - 700) / 900, (y - 480) / 560));
    b(0.42 + mitte * 0.34 + (gross - 0.45) * 0.34 + (mittel - 0.45) * 0.2 - Math.min(0.3, aussen(x, y) / 1100), aus);
    // rosa Schimmer am linken Rand, warmes Licht unten links am Tank, kühles Licht unter der Glaskuppel
    const rosa = Math.max(0, 1 - Math.hypot((x - 10) / 290, (y - 470) / 330)) ** 1.25 * 0.72, warm = Math.max(0, 1 - Math.hypot((x - 320) / 230, (y - 800) / 170)) * 0.36, blau = Math.max(0, 1 - Math.hypot((x - 720) / 420, (y - 470) / 300)) * 0.16;
    for (const [q, R, G, B] of [[rosa, 236, 142, 190], [warm, 236, 188, 142], [blau, 190, 206, 224]]) { aus[0] += (R - aus[0]) * q; aus[1] += (G - aus[1]) * q; aus[2] += (B - aus[2]) * q; }
  });
  if (!m.fein) return;
  // Tränenblech: kurze erhabene Rauten, abwechselnd links und rechts geneigt
  kachel(m, "saft-blech", 288, (c, wrap) => {
    for (let j = 0; j < 10; j++) for (let i = 0; i < 8; i++) {
      const r = wuerfel(i * 31 + j * 977), x = (i + 0.5) * 36 + (r() - 0.5) * 1.6, y = (j + 0.5) * 28.8 + (r() - 0.5) * 1.6, a = (i + j) % 2 ? 0.66 : -0.66, h = r();
      wrap(x, y, 26, (X, Y) => {
        const F: Pkt[] = [[-16.5, 0], [-10, -6], [9, -6.4], [16.5, 0], [10, 6], [-9, 6.4]], raute = (dx: number, dy: number, s: number): void => { const co = Math.cos(a), si = Math.sin(a); zug(c, F.map(([u, v]) => [X + dx + (u * co - v * si) * s, Y + dy + (u * si + v * co) * s] as Pkt)); };
        raute(1.4, 3, 1.03); c.fillStyle = "rgba(58,48,78,0.24)"; c.fill(); raute(-0.9, -1.5, 1); c.fillStyle = "rgba(255,252,255,0.3)"; c.fill(); raute(0, 0, 0.95); c.fillStyle = h > 0.5 ? "rgba(206,200,212,0.5)" : "rgba(190,184,200,0.5)"; c.fill();
      });
    }
    const r = wuerfel(5); c.lineWidth = 1; for (let i = 0; i < 46; i++) { const x = r() * 288, y = r() * 288, l = 6 + r() * 22, a = (r() - 0.5) * 0.9, h = r() > 0.5; wrap(x, y, 30, (X, Y) => { c.strokeStyle = h ? "rgba(255,255,255,0.22)" : "rgba(60,50,80,0.18)"; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); }); }
  }, () => hallenform(m.c));
  const c = m.c; c.save(); hallenform(c); c.clip();
  // Plattenfugen mit Schrauben
  for (let x = -1160; x < 1400; x += 290) { linie(c, [[x, -200], [x, 1000]], "rgba(52,42,70,0.34)", 2.4); linie(c, [[x + 2, -200], [x + 2, 1000]], "rgba(255,255,255,0.26)", 1.2); }
  for (let y = 62; y < 1000; y += 236) { linie(c, [[-1300, y], [1400, y]], "rgba(52,42,70,0.3)", 2.4); linie(c, [[-1300, y + 2], [1400, y + 2]], "rgba(255,255,255,0.24)", 1.2); for (let x = -1160; x < 1400; x += 290) for (const [a, b] of [[-11, -11], [12, -11], [-11, 12], [12, 12]] as const) niete(c, x + a, y + b, 2.5, "#A8A2B0"); }
  // Sonnenlicht, das durch die Glaskuppel auf den Boden fällt
  for (let i = 0; i < 5; i++) { const x = 668 + i * 46; fuell(c, [[x, 210], [x + 27, 214], [x - 88, 520], [x - 128, 516]], "rgba(226,252,255,0.1)", 0); }
  c.restore();
  const w = m.c; w.save(); wiesenform(w); w.clip(); halme(m, "saft-halme", 380, "#C6EC62", "#2C6A10", 2500, 37); w.restore();
}
/** Gewundener Schlauch am Boden. */
function schlauch(c: Ctx, P: Pkt[], b: number, f: string): void {
  const z = (w: number, s: string, dx = 0, dy = 0): void => { c.beginPath(); c.moveTo(P[0][0] + dx, P[0][1] + dy); for (let i = 1; i < P.length - 1; i++) c.quadraticCurveTo(P[i][0] + dx, P[i][1] + dy, (P[i][0] + P[i + 1][0]) / 2 + dx, (P[i][1] + P[i + 1][1]) / 2 + dy); const e = P[P.length - 1]; c.lineTo(e[0] + dx, e[1] + dy); c.lineWidth = w; c.strokeStyle = s; c.stroke(); };
  c.lineCap = c.lineJoin = "round"; z(b + 3, "rgba(38,28,52,0.3)", 3, 6); z(b + 2.6, TIEF); z(b, shade(f, -0.2)); z(b * 0.6, f, -0.8, -1.2); z(b * 0.2, shade(f, 0.5), -1.6, -2.4);
}
function warnband(m: Maler): void {
  const c = m.c, P: Pkt[] = []; let l = 0; const S: number[] = [0], W = STREIFEN.map(([x, y]) => J(x, y));
  // weich unterteilt (Catmull-Rom), danach gleich lange Felder
  for (let i = 0; i < W.length - 1; i++) { const a = W[Math.max(0, i - 1)], b = W[i], d = W[i + 1], e = W[Math.min(W.length - 1, i + 2)]; for (let k = 0; k < 12; k++) { const t = k / 12, f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); P.push([f(0), f(1)]); } } P.push(W[W.length - 1]);
  for (let i = 1; i < P.length; i++) S.push(l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const teil = (von: number, bis: number, dx = 0, dy = 0): void => { c.beginPath(); let an = false; const bei = (s: number): Pkt => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const q = (s - S[i - 1]) / Math.max(0.001, S[i] - S[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q]; }; for (let s = von; ; s += 5) { const [x, y] = bei(Math.min(s, bis)); if (an) c.lineTo(x + dx, y + dy); else { c.moveTo(x + dx, y + dy); an = true; } if (s >= bis) break; } };
  c.save(); c.lineJoin = "round"; c.lineCap = "butt"; teil(0, l, 4, 5); c.lineWidth = 46; c.strokeStyle = "rgba(24,34,16,0.3)"; c.stroke(); teil(0, l); c.lineWidth = 41; c.strokeStyle = TIEF; c.stroke(); c.lineWidth = 37.5; c.strokeStyle = "#56616C"; c.stroke(); teil(0, l, -1, -2); c.lineWidth = 27; c.strokeStyle = "#66727C"; c.stroke();
  const n = Math.round(l / 76), g = l / n; for (let i = 0; i < n; i++) { const a = i * g, b = a + g / 2; teil(a - 1, b + 1); c.lineWidth = 37.5; c.strokeStyle = "#A87A10"; c.stroke(); teil(a, b); c.strokeStyle = "#DDB016"; c.stroke(); teil(a + 0.6, b - 0.6, -1, -1.6); c.lineWidth = 28; c.strokeStyle = "#F9D42C"; c.stroke(); teil(a + 2, b - 2, -3, -6); c.lineWidth = 5; c.strokeStyle = "rgba(255,244,170,0.55)"; c.stroke(); }
  for (let i = 0; i < 70; i++) { const r = wuerfel(i * 43 + 9), s = r() * l, o = (r() - 0.5) * 30; let k = 1; while (k < S.length - 1 && S[k] < s) k++; const w = 2 + r() * 5; oval(c, P[k][0] + o, P[k][1] + (r() - 0.5) * 8, w, w * 0.5, r() * 3); c.fillStyle = r() > 0.4 ? "rgba(40,36,50,0.2)" : "rgba(210,204,214,0.4)"; c.fill(); }
  c.restore();
  // Gras wächst von rechts über die Kante
  if (m.fein) for (let s = 90, i = 0; s < l - 20; s += 15, i++) { const r = wuerfel(i * 61 + 3); let k = 1; while (k < S.length - 1 && S[k] < s) k++; const a = Math.atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0]), q = 21 + r() * 5, x = P[k][0] + Math.sin(a) * q, y = P[k][1] - Math.cos(a) * q; if (r() > 0.72) continue; graesBueschel(c, x + 2, y + 6, 10 + r() * 9, ["#3F8A18", "#6DB62A", "#A2DA48"], r, 5); }
}

// ---------- Rohre ----------

const ROHR = "#8F8A99";
type Lage = [breite: number, farbe: string, dx: number, dy: number];
const STAHLLAGEN: Lage[] = [[47.5, TIEF, 0, 0], [43.6, shade(ROHR, -0.34), 0, 0], [37, shade(ROHR, -0.2), -1.6, -2.4], [28, shade(ROHR, -0.05), -3, -4.6], [17, shade(ROHR, 0.14), -4.4, -7], [5, shade(ROHR, 0.42), -6.6, -10.6]];
const GLASLAGEN: Lage[] = [[47.5, "#6E3208", 0, 0], [43.6, "#EC7A10", 0, 0], [37.5, "#FF9A20", -1.4, -2], [26, "#FFB23C", -3, -4.4], [13, "#FFC75E", -4.6, -7.4]];
const MUFFENLAGEN: Lage[] = [[51, shade(ROHR, -0.46), 0, 0], [44, shade(ROHR, -0.3), -1.4, -2.2], [33, shade(ROHR, -0.15), -3.2, -5], [20, shade(ROHR, 0.06), -5, -8], [6, shade(ROHR, 0.36), -7.4, -12]];
function lagen(c: Ctx, p: PathRuntime, von: number, bis: number, L: Lage[]): void { for (const [b, f, dx, dy] of L) { c.save(); c.translate(dx, dy); wegZug(c, p, von / CELL, bis / CELL); c.lineWidth = b; c.strokeStyle = f; c.stroke(); c.restore(); } }
function rohre(m: Maler, p: PathRuntime): void {
  const c = m.c, S = strecke(p), teile: [number, number][] = [[-900, S.kehre], [S.kehre, S.ende]]; c.save(); c.lineCap = "butt"; c.lineJoin = "round";
  // Saftlicht und Schatten auf dem Boden
  for (const [w, a] of [[108, 0.03], [98, 0.035], [88, 0.04], [79, 0.045], [70, 0.05], [62, 0.055]] as const) for (const [v, b] of S.glas) { wegZug(c, p, v / CELL, b / CELL); c.lineWidth = w; c.strokeStyle = alpha("#FFA02A", a); c.lineCap = "round"; c.stroke(); } c.lineCap = "butt";
  for (const [w, d, a] of [[60, 8, 0.1], [52, 9, 0.16], [46, 10, 0.2]] as const) { c.save(); c.translate(d * 0.55, d); wegZug(c, p, -18, S.ende / CELL); c.lineWidth = w; c.strokeStyle = alpha("#2A2038", a); c.stroke(); c.restore(); }
  teile.forEach(([von, bis]) => {
    lagen(c, p, von, bis, STAHLLAGEN);
    if (m.fein) {
      // Schweißnähte, Kratzer und kleine Beulen
      for (let s = Math.ceil(von / 92) * 92, i = Math.ceil(von / 92); s < bis - 20; s += 92, i++) { if (S.flansche.some((q) => Math.abs(q - s) < 30)) continue; const [a, b] = amWeg(p, s, -21), [u, v] = amWeg(p, s, 21); linie(c, [[a, b], [u, v]], "rgba(40,34,54,0.5)", 2); const [d, e] = amWeg(p, s + 2, -20), [g, h] = amWeg(p, s + 2, 20); linie(c, [[d, e], [g, h]], "rgba(224,220,232,0.3)", 1.2); const r = wuerfel(i * 19 + 700); for (let k = 0; k < 3; k++) { const o = (r() - 0.5) * 30, t = s + 12 + r() * 62, [x, y] = amWeg(p, t, o), [X, Y] = amWeg(p, t + 5 + r() * 14, o + (r() - 0.5) * 3); linie(c, [[x, y], [X, Y]], r() > 0.5 ? "rgba(240,236,246,0.34)" : "rgba(44,36,58,0.3)", 1.2); } }
    }
    for (const [v, b] of S.glas) if (v >= von && v < bis) {
      lagen(c, p, v - 4, b + 4, GLASLAGEN);
      c.save(); c.translate(-7.4, -12.4); wegZug(c, p, v / CELL, b / CELL); c.setLineDash([46, 9, 12, 22]); c.lineWidth = 2.8; c.strokeStyle = "rgba(255,250,226,0.85)"; c.stroke(); c.restore(); c.save(); c.translate(4.6, 9.6); wegZug(c, p, v / CELL, b / CELL); c.setLineDash([30, 34]); c.lineWidth = 2; c.strokeStyle = "rgba(255,206,120,0.5)"; c.stroke(); c.restore();
      for (let s = v + 8, i = 0; s < b - 6; s += 11, i++) { const r = wuerfel(Math.round(v) * 3 + i * 17), [x, y, a] = amWeg(p, s, (r() - 0.5) * 32), q = 1.4 + r() * 2.2; oval(c, x, y, q * 1.5, q, a); c.fillStyle = r() > 0.45 ? "rgba(255,226,130,0.75)" : "rgba(226,104,12,0.5)"; c.fill(); }
    }
    for (const s of S.flansche) if (s >= von && s < bis) {
      c.save(); c.translate(3, 5); wegZug(c, p, (s - 15) / CELL, (s + 15) / CELL); c.lineWidth = 53; c.strokeStyle = "rgba(30,22,42,0.34)"; c.stroke(); c.restore(); wegZug(c, p, (s - 15) / CELL, (s + 15) / CELL); c.lineWidth = 54; c.strokeStyle = TIEF; c.stroke(); c.save(); wegZug(c, p, (s - 13) / CELL, (s + 13) / CELL); c.lineWidth = 51; c.strokeStyle = shade(ROHR, -0.46); c.stroke();
      // Lagen nur innerhalb der Muffe: Ecken aus den vier Randpunkten
      const E = (o: number, t: number): Pkt => { const [x, y] = amWeg(p, s + t, o); return [x, y]; }; zug(c, [E(-25.5, -13), E(-25.5, 0), E(-25.5, 13), E(25.5, 13), E(25.5, 0), E(25.5, -13)]); c.clip(); lagen(c, p, s - 26, s + 26, MUFFENLAGEN); linie(c, [E(-26, -11.4), E(26, -11.4)], "rgba(236,232,244,0.4)", 1.8); linie(c, [E(-26, 11.6), E(26, 11.6)], "rgba(28,22,40,0.4)", 2.4); c.restore();
      if (m.fein) for (const o of [-18, 0, 18]) { const [x, y] = amWeg(p, s, o); niete(c, x, y, 2.5, "#B9B4C2"); }
    }
  });
  // Nietennähte: am ersten Rohrstoß und rund um die beiden Wendestellen
  const t = nah(p, 302, 560); { const [a, b] = amWeg(p, t, -22), [u, v] = amWeg(p, t, 22); linie(c, [[a, b], [u, v]], "rgba(36,30,48,0.7)", 2.6); for (const o of [-16, -5, 6, 16]) for (const d of [-9, 9]) { const [x, y] = amWeg(p, t + d, o); niete(c, x, y, 2.2, "#6E687A"); } }
  for (const [x0, x1, r] of [[790, 904, 1], [1116, 1046, -1]] as const) { const y = r > 0 ? 954 : 949, A = J(x0, y), B = J((x0 + x1) / 2, y - 2), C = J(x1, y + 3); c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(B[0], B[1], C[0], C[1]); c.strokeStyle = "rgba(34,28,46,0.85)"; c.lineWidth = 2.8; c.stroke(); c.save(); c.translate(0, 2.2); c.strokeStyle = "rgba(226,222,234,0.3)"; c.lineWidth = 1.3; c.stroke(); c.restore(); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const q = 0.42 + i * 0.17, [X, Y] = J(x0 + (x1 - x0) * q, y + s * (11 - i * 0.5) + 1); niete(c, X, Y, 2.3, "#6E687A"); } }
  // offenes Ende rechts unten: Kragen, dunkle Öffnung, Saft läuft heraus
  { const [x, y, a] = amWeg(p, S.ende); c.save(); c.translate(x, y); spritzer(c, 44, 15, 16, wuerfel(12), "#F59A26", 0.9); oval(c, 24, 15, 24, 9); c.fillStyle = "rgba(246,152,34,0.92)"; c.fill(); oval(c, 18, 12, 12, 3); c.fillStyle = "rgba(255,226,150,0.8)"; c.fill(); c.rotate(a); lagenKragen(c); oval(c, 6, 0, 12, 24); c.fillStyle = "#A7A2B1"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke(); oval(c, 7, 0, 8.6, 19); const g = c.createLinearGradient(0, -19, 0, 19); g.addColorStop(0, "#1A1524"); g.addColorStop(0.62, "#3A2E3E"); g.addColorStop(0.7, "#E8851A"); g.addColorStop(1, "#FFB43E"); c.fillStyle = g; c.fill(); c.strokeStyle = "#2A2336"; c.lineWidth = 1.6; c.stroke(); c.restore(); }
  c.restore();
}
function lagenKragen(c: Ctx): void { const g = c.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, shade(ROHR, 0.06)); g.addColorStop(0.26, shade(ROHR, 0.34)); g.addColorStop(0.55, ROHR); g.addColorStop(1, shade(ROHR, -0.5)); c.beginPath(); c.moveTo(-18, -25); c.lineTo(6, -25); c.ellipse(6, 0, 12, 25, 0, -Math.PI / 2, Math.PI / 2); c.lineTo(-18, 25); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 2.4; c.stroke(); }
/** Hell ausgetretener Graspfad vom Warnstreifen bis rechts hinaus. */
function graspfad(m: Maler, p: PathRuntime): void {
  const c = m.c, S = strecke(p), bis = wegBis(p), v = S.gras - 46; c.save(); wiesenform(c); c.clip(); c.lineCap = c.lineJoin = "round";
  for (const [w, f, a, dx, dy] of [[68, "#2F6A10", 0.07, 3, 5], [63, "#2F6A10", 0.07, 3, 5], [58, "#3C7C16", 0.09, 2, 4], [60, "#A6D65A", 0.1, 0, 0], [56, "#A6D65A", 0.12, 0, 0], [52, "#A6D65A", 0.14, 0, 0], [48, "#B0DC68", 0.16, 0, 0], [44, "#B6E070", 0.16, 0, 0], [39, "#BCE378", 0.16, 0, 0], [33, "#C4E784", 0.16, 0, 0], [26, "#CDEB92", 0.16, -1, -1], [18, "#D6F0A0", 0.14, -1, -1]] as const) { c.save(); c.translate(dx, dy); wegZug(c, p, v / CELL, bis / CELL); c.lineWidth = w; c.strokeStyle = alpha(f, a); c.stroke(); c.restore(); }
  if (m.fein) for (let s = v, i = 0; s < bis; s += 3.2, i++) {
    const r = wuerfel(i * 37 + 11), rand = i % 5 < 2, o = rand ? (r() > 0.5 ? 1 : -1) * (20 + r() * 10) : (r() - 0.5) * 38, [x, y] = amWeg(p, s, o), l = rand ? 8 + r() * 9 : 5 + r() * 7, d = (r() - 0.5) * 9, h = r(); if (!sichtbar(m, x, y, 24)) continue;
    halm(c, x, y, x + d * 0.3, y - l * 0.6, x + d, y - l, rand ? 2.6 : 1.9); c.fillStyle = rand ? (h > 0.5 ? "#8CCB3C" : "#4E961E") : h > 0.5 ? "rgba(232,250,176,0.6)" : "rgba(104,164,48,0.5)"; c.fill();
  }
  c.restore();
}

// ---------- Wiese rechts, Landschaft außen ----------

const BLUMEN: [number, number, number?][] = [[1386, 412], [1408, 410], [1400, 433], [1538, 369], [1557, 382, 1], [1542, 406], [1694, 368], [1574, 454], [1554, 480], [1737, 547], [1773, 558], [1704, 577], [1748, 579], [1726, 598], [1774, 598], [1786, 694], [1723, 763], [1742, 783], [1731, 853], [1702, 944], [1752, 968, 1], [1658, 990], [1600, 1040], [1632, 1076], [1560, 1100, 1], [1500, 1120], [1824, 1000], [1450, 540], [1610, 560], [1716, 512, 1]];
const BUESCHE: [number, number, number, number][] = [
  // Dickicht rechts Mitte und rechts unten (im Feld), danach der Rand
  [1588, 452, 0.82, 1], [1566, 548, 0.9, 2], [1600, 634, 0.8, 3], [1408, 896, 0.86, 4], [1500, 842, 0.94, 5], [1588, 872, 1, 6],
  [1676, 540, 1.05, 7], [1706, 420, 0.9, 1], [1800, 470, 1.1, 2], [1790, 610, 0.9, 4], [1910, 540, 1.1, 5], [1960, 430, 0.9, 6], [2030, 620, 1, 3], [1700, 860, 1.05, 3], [1810, 830, 0.95, 7], [1920, 880, 1.15, 1], [2050, 820, 1, 2], [1480, 980, 1, 2], [1620, 1000, 1.1, 1], [1760, 980, 1, 6], [1880, 1020, 1.1, 4], [2030, 980, 1.05, 5],
  [1330, 1040, 0.9, 3], [1210, 1110, 1.1, 5], [1040, 1070, 0.85, 7], [860, 1120, 1.05, 2], [690, 1060, 0.8, 4], [560, 1130, 1.1, 1], [360, 1070, 0.9, 6], [200, 1130, 1.1, 3], [20, 1066, 0.86, 5], [-150, 1130, 1.1, 7], [-330, 1070, 0.95, 2], [-500, 1130, 1.1, 4], [1400, 1150, 1.1, 7], [1560, 1160, 1, 3], [1740, 1130, 1.1, 2], [1940, 1180, 1.1, 1],
];
function wiesenkram(m: Maler, rt: MapRuntime): void {
  const c = m.c; if (!m.fein) return;
  for (let i = 0; i < 260; i++) { const r = wuerfel(i * 53 + 101), x = 940 + r() * 1300, y = 120 + r() * 1150, g = 9 + r() * 9, z = r(); if (!sichtbar(m, x, y, 30) || !wieseBei(x - 26, y) || wegAbstand(rt, x, y) < 34) continue; graesBueschel(c, x, y, g, z > 0.5 ? ["#3E8818", "#66B028", "#9CD644"] : ["#357A14", "#57A022", "#86C636"], r, 5); }
  for (let i = 0; i < 90; i++) { const r = wuerfel(i * 71 + 19), x = -520 + r() * 2700, y = 1030 + r() * 240, g = 9 + r() * 10; if (!sichtbar(m, x, y, 30)) continue; graesBueschel(c, x, y, g, ["#3E8818", "#66B028", "#9CD644"], r, 5); if (i % 4 === 0) gaensebluemchen(c, x + 20, y + 6, 6.5, r); }
  for (const [x, y, gelb] of BLUMEN) { const [X, Y] = J(x, y); gaensebluemchen(c, X, Y, 8, wuerfel(ortSeed(X, Y)), gelb ? "#F7D23C" : "#FFFFFF", gelb ? "#E88A1A" : "#F6A51E"); }
  for (let i = 0; i < 40; i++) { const r = wuerfel(i * 67 + 7), x = 1600 + r() * 560, y = 330 + r() * 860; if (!sichtbar(m, x, y, 20) || wegAbstand(rt, x, y) < 40) continue; gaensebluemchen(c, x, y, 7, r); }
}
function buesche(m: Maler): void {
  for (const [x, y, s, v] of BUESCHE) { if (!sichtbar(m, x, y, 130)) continue; setzePflanze(m, baustein(m, `saft-busch-${v}`, 230, 230, 115, 115, (c) => orangenbusch(c, v), 1.1), 82, x, y, s, false, "#183C08", 0.45); }
}
/** Was links außerhalb des Felds in der Halle steht. */
function hallelinks(m: Maler): void {
  const c = m.c; if (m.A.x0 > 20) return;
  wandrohr(c, [[-1300, 640], [-560, 640], [-500, 610], [-470, 560], [-470, 300]], 34, "#25A2B8", [[-760, 640, 0], [-620, 640, 0], [-470, 420, 1.57]]);
  tank(c, -470, 306, 92, 68, 92, 3); tank(c, -690, 380, 92, 68, 92, 4); tank(c, -330, 690, 84, 62, 74, 5); tank(c, -560, 742, 88, 64, 70, 6);
  for (const [x, y, i] of [[-216, 590, 0], [-166, 604, 1], [-206, 640, 2]] as const) { bodenSchatten(c, x + 6, y + 24, 44, 20, 0.4, "#2A2236"); fuell(c, [[x - 24, y], [x + 24, y], [x + 24, y + 26], [x - 24, y + 26]], i % 2 ? "#C98C4A" : "#D69B58", 2.2, TIEF); linie(c, [[x - 23, y + 13], [x + 23, y + 13]], "rgba(90,48,16,0.6)", 2); for (let k = 0; k < 4; k++) orange(c, x - 16 + k * 11, y - 2 - (k % 2) * 4, 7.4); }
}
function kleinkram(m: Maler, rt: MapRuntime): void {
  const c = m.c; if (!m.fein) return;
  for (const [x, y, g, s, a] of [[636, 478, 66, 11, 0.6], [972, 722, 74, 12, 0.62], [976, 950, 40, 13, 0.56], [832, 340, 46, 14, 0.5], [556, 1066, 34, 15, 0.4], [1210, 690, 30, 16, 0.3]] as const) { const [X, Y] = J(x, y); russ(c, X, Y, g, s, a); }
  for (const [x, y, g, f, s] of [[700, 768, 20, "#F7A63A", 1], [1030, 560, 15, "#F7A63A", 2], [1000, 620, 9, "#F7A63A", 3], [560, 760, 10, "#E0588C", 4], [880, 640, 13, "#3FB6C8", 5], [330, 660, 14, "#E0588C", 6], [1170, 800, 16, "#F7A63A", 7], [760, 1060, 13, "#F7A63A", 8], [1250, 1060, 17, "#3FB6C8", 9], [930, 450, 10, "#E0588C", 10], [300, 470, 11, "#3FB6C8", 11]] as const) { const [X, Y] = J(x, y); spritzer(c, X, Y, g, wuerfel(s * 97), f, 0.6); }
  // Schrauben, Muttern, Tropfen
  for (let i = 0; i < 80; i++) { const r = wuerfel(i * 83 + 41), x = -480 + r() * 1700, y = 250 + r() * 600, z = r(), a = r() * 6.3; if (wieseBei(x + 40, y) || wegAbstand(rt, x, y) < 34 || !sichtbar(m, x, y, 14)) continue; c.save(); c.translate(x, y); c.rotate(a); if (z < 0.34) { linie(c, [[-5, 1.6], [6, 1.6]], "rgba(40,30,52,0.35)", 3.6); linie(c, [[-5, 0], [6, 0]], TIEF, 4); linie(c, [[-5, 0], [6, 0]], "#B4B0BA", 2.2); kreis(c, -6, 0, 3.4, "#C8C4CE", 1.3, TIEF); } else if (z < 0.6) { c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(Math.cos(k * 1.047) * 4.6, Math.sin(k * 1.047) * 4.6); c.closePath(); c.fillStyle = "#AFAAB6"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 1.3; c.stroke(); kreis(c, 0, 0, 1.8, "#4A4456"); } else { oval(c, 0, 0, 3 + z * 4, 2 + z * 2); c.fillStyle = z > 0.8 ? "rgba(250,164,52,0.7)" : "rgba(60,50,76,0.22)"; c.fill(); } c.restore(); }
  // Schraubenschlüssel
  { const [x, y] = J(1000, 620); c.save(); c.translate(x, y); c.rotate(-0.5); linie(c, [[-17, 2.6], [17, 2.6]], "rgba(40,30,52,0.35)", 7); linie(c, [[-17, 0], [17, 0]], TIEF, 7.4); linie(c, [[-17, 0], [17, 0]], "#AEB4BC", 4.8); linie(c, [[-14, -1], [14, -1]], "#E4E8EC", 1.4); for (const s of [-1, 1]) { kreis(c, s * 21, 0, 7, "#AEB4BC", 1.8, TIEF); fuell(c, [[s * 21, -2.6], [s * 30, -2.6], [s * 30, 2.6], [s * 21, 2.6]], "#8F8998", 0); } c.restore(); }
}

/** Die Saftfabrik. */
export function maleSaftfabrik(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, p = rt.paths[0]; c.lineJoin = c.lineCap = "round";
  boden(m); graspfad(m, p); kleinkram(m, rt); wiesenkram(m, rt); warnband(m);
  schlauch(c, [[420, 980], [452, 990], [500, 1050], [560, 1062], [650, 1058], [710, 1078], [780, 1110], [800, 1140]].map(([x, y]) => J(x, y)), 9, "#CC4A80");
  schlauch(c, [[240, 420], [262, 470], [232, 520], [180, 520]].map(([x, y]) => J(x, y)), 7, "#CC4A80");
  waende(m); rohrsaeule(c); teppich(c); tafel(c); werktisch(c);
  rohre(m, p);
  schlauch(c, [[1200, 262], [1152, 292], [1142, 350], [1166, 410], [1210, 440], [1290, 446], [1324, 500], [1300, 548], [1296, 620]].map(([x, y]) => J(x, y)), 11, TUERKIS);
  for (const [x, y, g, a, i] of [[604, 404, 27, 0.35, 2], [800, 300, 30, 0.2, 1], [1068, 246, 26, -0.4, 3], [1066, 716, 25, 0.5, 0], [1210, 1066, 27, -0.25, 1]] as const) { const [X, Y] = J(x, y); blattpapier(c, X, Y, g, a, i); }
  kleinkessel(c); orangenbaum(c); hallelinks(m);
  { const [a, b] = J(150, 728); tank(c, a, b, 82, 62, 62, 1); const [u, v] = J(338, 912); tank(c, u, v, 95, 72, 92, 2); }
  const w = gewaesserVon(def)[0]; if (w) saftkessel(m, w); buesche(m); bruestung(m);
  // Licht: rosa Schein links, kühler Schein aus der Kuppel
  schein(c, 10, 420, 250, "#FF7EB8", 0.1); schein(c, 730, 120, 260, "#BFF6FF", 0.12);
}
/** Dickes Rohr, das links aus der Wand kommt und im Boden verschwindet. */
function rohrsaeule(c: Ctx): void {
  inVorlage(c, () => { const x = 250; oval(c, x + 8, 412, 46, 20); c.fillStyle = "rgba(40,30,54,0.34)"; c.fill(); wandrohr(c, [[140, -40], [200, -40], [236, -20], [x, 30], [x, 392]], 46, "#8C8B92", [[x, 118, 1.57], [x, 300, 1.57]]); c.beginPath(); c.moveTo(x - 34, 372); c.lineTo(x - 30, 412); c.ellipse(x, 412, 30, 12, 0, Math.PI, 0, true); c.lineTo(x + 34, 372); c.closePath(); c.fillStyle = "#B67A90"; c.fill(); c.strokeStyle = TIEF; c.lineWidth = 3; c.stroke(); linie(c, [[x - 18, 378], [x - 16, 410]], "rgba(255,220,232,0.6)", 6); });
}

/** Was am Ein- und Ausgang über den Ballons liegt. */
export const SAFTTOR = (m: Maler, _x: number, _y: number, _z: number, i: number): void => {
  if (i === 2) verteiler(m.c, J(0, 562)[1]);
  else if (i === 9) for (const [x, y, s, v] of [[1704, 656, 0.62, 3], [1742, 720, 1.02, 7], [1690, 800, 0.72, 2]] as const) setzePflanze(m, baustein(m, `saft-busch-${v}`, 230, 230, 115, 115, (c) => orangenbusch(c, v), 1.1), 82, x, y, s, false, "#183C08", 0.45);
};

// ---------- Hohes Gras ----------

const HALMFARBEN: [string, string][] = [["#4C9A20", "#7CC636"], ["#64AE28", "#A4DC4C"], ["#3C861A", "#68B42C"]];
/** Ein Büschel breiter Halme, Fuß im Nullpunkt, `g` = Höhe. */
function hochgras(c: Ctx, g: number, n: number, seed: number): void {
  const r = wuerfel(seed); c.lineJoin = "round"; c.fillStyle = "rgba(20,52,8,0.28)"; oval(c, 4, 2, g * 0.34, g * 0.09); c.fill();
  const H: [number, number, number, number, number][] = []; for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) - 0.5 : 0; H.push([q * g * 0.3 + (r() - 0.5) * 4, q * g * 0.95 + (r() - 0.3) * g * 0.3, g * (0.66 + r() * 0.42) * (1 - Math.abs(q) * 0.45), g * (0.07 + r() * 0.03), i % 3]); } H.sort((a, b) => b[2] - a[2]);
  for (const [x, dx, l, b, f] of H) { const X = x + dx, Y = -l; c.beginPath(); c.moveTo(x - b * 0.3, 3); c.bezierCurveTo(x - b * 1.1, -l * 0.3, x - b * 0.7 + dx * 0.2, -l * 0.62, X, Y); c.bezierCurveTo(x + b * 0.9 + dx * 0.34, -l * 0.56, x + b * 1.1 + dx * 0.04, -l * 0.28, x + b * 0.3, 3); c.closePath(); const v = c.createLinearGradient(0, 0, 0, Y); v.addColorStop(0, shade(HALMFARBEN[f][0], -0.24)); v.addColorStop(0.45, HALMFARBEN[f][0]); v.addColorStop(1, HALMFARBEN[f][1]); c.fillStyle = v; c.fill(); c.strokeStyle = "rgba(30,76,12,0.62)"; c.lineWidth = 1; c.stroke(); c.beginPath(); c.moveTo(x, -2); c.quadraticCurveTo(x + dx * 0.16, -l * 0.52, X, Y); c.strokeStyle = "rgba(220,246,150,0.5)"; c.lineWidth = 1.1; c.stroke(); }
  // kurze Halme verdecken den Fuß
  graesBueschel(c, -g * 0.12, 5, g * 0.2, ["#4C9A20", "#70BA2E", "#98D646"], r, 6); graesBueschel(c, g * 0.14, 6, g * 0.18, ["#4C9A20", "#70BA2E", "#98D646"], r, 6);
}
/** Hohe Dinge, die mit Türmen und Ballons nach Höhe sortiert werden (und sie verdecken können). */
const GRASORTE: [number, number, number, number][] = [[1826, 560, 74, 5], [1846, 640, 84, 5], [1926, 612, 78, 4], [1832, 712, 88, 5], [1922, 706, 74, 4], [1836, 800, 92, 6], [1916, 792, 72, 4], [1848, 884, 84, 5], [1884, 936, 70, 4], [1802, 500, 58, 4], [1962, 880, 66, 4]];
export const saftFiguren = (_def: MapDef): Figur[] => GRASORTE.map(([x, y, g, n], i) => { const [X, Y] = J(x, y); return { x: X, y: Y, l: g * 0.9, o: g * 1.15, b: g * 1.9, h: g * 1.3, male: (c: Ctx) => { c.save(); c.translate(X, Y); hochgras(c, g, n, i * 29 + 5); c.restore(); } }; });

// ---------- Bewegung ----------

interface Lauf { glas: { p: PathRuntime; v: number; b: number; z: Pkt[] }[] }
const laeufe = new Map<string, Lauf>();
function laufVon(def: MapDef): Lauf {
  let l = laeufe.get(def.id); if (l) return l;
  const rt = new MapRuntime(def), p = rt.paths[0], S = strecke(p);
  l = { glas: S.glas.map(([v, b]) => { const z: Pkt[] = []; for (let s = v + 11; ; s += 12) { const e = Math.min(s, b - 11), [x, y] = amWeg(p, e); z.push([x, y]); if (s >= b - 11) break; } return { p, v, b, z }; }) };
  laeufe.set(def.id, l); return l;
}
/** Strudel auf dem Saft, von oben (vorgemalt). */
function strudel(c: Ctx, r: number, arme: number): void {
  c.lineCap = "round"; for (let i = 0; i < arme; i++) for (const [d, f, w] of [[0, "rgba(255,220,130,0.3)", 0.07], [0.17, "rgba(214,96,14,0.18)", 0.06], [0.34, "rgba(255,240,186,0.26)", 0.02]] as const) { c.beginPath(); for (let k = 0; k <= 18; k++) { const q = k / 18, a = (i / arme) * 6.283 + d + q * 2.3, R = r * (0.12 + q * 0.82); if (k) c.lineTo(Math.cos(a) * R, Math.sin(a) * R); else c.moveTo(Math.cos(a) * R, Math.sin(a) * R); } c.lineWidth = r * w; c.strokeStyle = f; c.stroke(); }
  const z = wuerfel(77 + arme); for (let i = 0; i < 16; i++) { const a = z() * 6.28, R = r * (0.2 + z() * 0.72), q = r * (0.012 + z() * 0.022); oval(c, Math.cos(a) * R, Math.sin(a) * R, q * 1.6, q, a + 1.57); c.fillStyle = "rgba(255,236,160,0.75)"; c.fill(); }
}
/** Bewegung am Boden, unter den Figuren. */
export function saftBoden(L: LebenBild): void {
  const c = L.c, { glas } = laufVon(L.def); c.save(); c.lineCap = c.lineJoin = "round"; c.beginPath(); c.rect(-100, -100, 1900, 1200); c.ellipse(KESSEL[0], KESSEL[1] - 1, 134, 107, 0, 0, 6.2832); c.clip("evenodd");
  // Saft fließt: helle und dunkle Schlieren wandern, Bläschen treiben mit
  for (const [dx, dy, w, f, muster, tempo] of [[-3.2, -5.2, 5, "rgba(255,236,166,0.6)", [20, 64, 8, 46], 62], [3.4, 6, 4.4, "rgba(216,94,10,0.3)", [26, 58], 48], [0.4, 0.8, 2.6, "rgba(255,222,126,0.6)", [10, 48, 24, 66], 80]] as const) { c.setLineDash([...muster]); c.lineDashOffset = -L.t * tempo; c.lineWidth = w; c.strokeStyle = f; c.beginPath(); for (const { z } of glas) z.forEach(([x, y], i) => (i ? c.lineTo(x + dx, y + dy) : c.moveTo(x + dx, y + dy))); c.stroke(); }
  c.setLineDash([]); c.fillStyle = "#FFF3BE"; c.strokeStyle = "rgba(190,84,10,0.5)"; c.lineWidth = 0.9;
  glas.forEach(({ p, v, b }, j) => { const l = b - v, n = Math.round(l / 24); for (let i = 0; i < n; i++) { const r = wuerfel(i * 23 + j * 101), o = (r() - 0.5) * 30, q = mod(r() + (L.t * (46 + r() * 26)) / l, 1), [x, y] = amWeg(p, v + 6 + q * (l - 12), o + Math.sin(L.t * 2 + i) * 1.6), g = (1.5 + r() * 2.3) * Math.min(1, q * 9, (1 - q) * 9); if (g < 0.3) continue; oval(c, x, y, g, g); c.fill(); c.stroke(); } });
  c.restore();
  // großer Kessel: der Saft kreist langsam und blubbert
  const [kx, ky] = KESSEL; dreher(c, "saft-strudel", kx, ky + 1, 97, L.t * 0.16, (k, r) => strudel(k, r, 5), 0.77);
  for (let i = 0; i < 9; i++) { const d = 2.4 + (i % 4) * 0.5, z = L.t / d + i * 0.37, n = Math.floor(z), q = z - n, r = wuerfel(i * 91 + n * 17), a = r() * 6.28, R = Math.sqrt(r()) * 0.86, x = kx + Math.cos(a) * R * 97, y = ky + Math.sin(a) * R * 73, g = 3 + r() * 5; if (q < 0.7) { const s = g * (q / 0.7); oval(c, x, y, s, s * 0.86); c.fillStyle = "rgba(255,206,104,0.9)"; c.fill(); c.strokeStyle = "rgba(196,82,8,0.6)"; c.lineWidth = 1.2; c.stroke(); oval(c, x - s * 0.3, y - s * 0.34, s * 0.28, s * 0.2); c.fillStyle = "rgba(255,255,236,0.9)"; c.fill(); } else { const u = (q - 0.7) / 0.3; oval(c, x, y, g * (1 + u * 1.3), g * (0.7 + u)); c.strokeStyle = alpha("#FFE9A8", 0.75 * (1 - u)); c.lineWidth = 1.6; c.stroke(); } }
  // kleiner Kessel: schneller Strudel, in den die Drohnen Orangen werfen
  dreher(c, "saft-strudel-klein", KLEIN[0], KLEIN[1] + 5, 37, L.t * 1.5, (k, r) => strudel(k, r, 3), 0.74); fleck(c, "#8A3A08", KLEIN[0], KLEIN[1] + 5, 11, 8, 0.6);
  blinken(L, [[kx + 14, ky + 111, "#8CF04A", 15], [kx + 34, ky + 111, "#FF5A46", 15], lampeAm(338, 912, 95, 72, 0), lampeAm(338, 912, 95, 72, 1)], 1.5);
  // Saft tropft aus dem offenen Rohr
  { const S = J(1452, 1000), q = mod(L.t * 0.55, 1); oval(c, S[0], S[1] + 2, 5 + q * 15, 2 + q * 5); c.strokeStyle = alpha("#FFE2A0", 0.8 * (1 - q)); c.lineWidth = 1.7; c.stroke(); }
}
const lampeAm = (x: number, y: number, rx: number, ry: number, k: number): [number, number, string, number] => { const [X, Y] = J(x, y); return [X - rx * 0.095, Y + ry * 0.9 + ry * 0.26 + 23 + k * 15, k ? "#9CF05A" : "#FF6A50", 14]; };

// Rundflug der Helferdrohnen: Orangenbaum → kleiner Kessel → Halle → großer Kessel → Baum
const FLUG: Pkt[] = [[1150, 96], [1054, 52], [KLEIN[0], KLEIN[1] - 46], [820, 226], [600, 300], [452, 470], [520, 640], [740, 660], [KESSEL[0], KESSEL[1] - 50], [1110, 420], [1180, 250]];
const flugort = (u: number): Pkt => { const n = FLUG.length, i = Math.floor(u), t = u - i, a = FLUG[mod(i - 1, n)], b = FLUG[mod(i, n)], d = FLUG[mod(i + 1, n)], e = FLUG[mod(i + 2, n)], f = (q: 0 | 1): number => 0.5 * (2 * b[q] + (d[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * d[q] - e[q]) * t * t + (3 * b[q] - a[q] - 3 * d[q] + e[q]) * t * t * t); return [f(0), f(1)]; };
const bilder = new Map<string, { cv: CanvasImageSource; w: number; h: number; ox: number; oy: number }>();
/** Einmal vorgemaltes Bild in doppelter Auflösung. */
function bild(key: string, w: number, h: number, ox: number, oy: number, mal: (c: Ctx) => void): { cv: CanvasImageSource; w: number; h: number; ox: number; oy: number } {
  let b = bilder.get(key); if (b) return b;
  const { cv, c } = leinwand(w * 2, h * 2); c.scale(2, 2); c.translate(ox, oy); c.lineJoin = c.lineCap = "round"; mal(c); b = { cv: cv as CanvasImageSource, w, h, ox, oy }; bilder.set(key, b); return b;
}
function drohne(L: LebenBild, i: number, n: number): void {
  const c = L.c, u = mod(L.t * 0.34 + (i * FLUG.length) / n, FLUG.length), [x, y0] = flugort(u), [vx] = flugort(u + 0.1), y = y0 + Math.sin(L.t * 2.4 + i * 2) * 4, neig = Math.max(-0.22, Math.min(0.22, (vx - x) * 0.012)), ab = i % 2 ? 8 : 2, d = u - ab, traegt = d < 0;
  fleck(c, "#1A1426", x + 20, y + 62, 24, 12, 0.34);
  // Orange fällt in den Kessel
  if (!traegt && d < 0.3) { const q = d / 0.3, [a, b] = flugort(ab); orange(c, a, b + 26 + q * q * 26, 8 * (1 - q * 0.35)); } else if (!traegt && d < 0.6) { const q = (d - 0.3) / 0.3, [a, b] = flugort(ab); oval(c, a, b + 53, 6 + q * 16, 4 + q * 9); c.strokeStyle = alpha("#FFEFB8", 0.9 * (1 - q)); c.lineWidth = 2; c.stroke(); }
  const B = bild("drohne", 72, 56, 36, 28, drohnenrumpf); c.save(); c.translate(x, y); c.rotate(neig); if (traegt) orange(c, 0, 27, 9, true); c.drawImage(B.cv, -B.ox, -B.oy, B.w, B.h);
  for (const s of [-1, 1]) dreher(c, "saft-propeller", s * 25, -15, 17, L.t * 21 * s + i, (k, r) => { k.fillStyle = "rgba(232,240,246,0.2)"; oval(k, 0, 0, r, r); k.fill(); for (let a = 0; a < 2; a++) { k.save(); k.rotate(a * 1.571); k.beginPath(); k.ellipse(r * 0.5, 0, r * 0.48, r * 0.13, 0.1, 0, 6.3); k.ellipse(-r * 0.5, 0, r * 0.48, r * 0.13, 0.1, 0, 6.3); k.fillStyle = "#D5DBE1"; k.fill(); k.strokeStyle = TIEF; k.lineWidth = r * 0.06; k.stroke(); k.restore(); } oval(k, 0, 0, r * 0.16, r * 0.16); k.fillStyle = "#E8503E"; k.fill(); }, 0.42);
  c.restore();
}
/** Gras am Rand der Dickichte, das sich im Wind wiegt: Fuß, Höhe, Bild. */
const WIEGE: [number, number, number, number][] = [[1500, 470, 70, 1], [1482, 560, 78, 2], [1490, 640, 70, 3], [1346, 838, 62, 4], [1470, 786, 64, 5], [1300, 872, 56, 6]];
/** Bewegung über den Figuren. */
export function saftOben(L: LebenBild): void {
  const c = L.c;
  for (const [x, y, g, v] of WIEGE) { const b = bild(`gras-${v}`, 150, 110, 75, 98, (k) => hochgras(k, 78, 6, v * 37)), s = g / 78, w = Math.sin(L.t * 1.3 + x * 0.02 + y * 0.01) * 0.07 + Math.sin(L.t * 2.9 + v) * 0.02; c.save(); c.translate(x, y); c.transform(s, 0, -w * s, s, 0, 0); c.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h); c.restore(); }
  falter(L, [[1240, 420, "#F7C93A"], [1330, 690, "#8FD3FF"], [1250, 830, "#FF8FB4"]]);
  for (let i = 0; i < 3; i++) drohne(L, i, 3);
  // Glanzsterne auf dem Saft
  for (const [i, x, y] of [[0, KESSEL[0] - 52, KESSEL[1] - 34], [1, KESSEL[0] + 38, KESSEL[1] - 14], [2, KESSEL[0] - 10, KESSEL[1] + 42]] as const) { const a = huegel(mod(L.t * 0.3 + i * 0.37, 1), 0.5) ** 4; if (a < 0.05) continue; c.strokeStyle = alpha("#FFFBE6", a); c.lineWidth = 1.8; c.beginPath(); c.moveTo(x - 7 * a, y); c.lineTo(x + 7 * a, y); c.moveTo(x, y - 7 * a); c.lineTo(x, y + 7 * a); c.stroke(); }
}

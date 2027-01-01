// Karte „Bonbontal“: dunkelgrüne Wiese voller Süßigkeiten, eine rosa Zuckerstraße mit hellen Feldern, dazwischen das warme
// Schokoladenbett mit Keksrand, das Kekshaus mit Waffeldach und ringsum Bäume aus Zuckerwatte.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, linie, senk } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { graesBueschel } from "./laub";
import { fleck, mod, type LebenBild } from "./leben";
import { alpha, baustein, bodenSchatten, halm, klecks, mix, ortSeed, oval, rund, schlagschatten, shade, sichtbar, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";
import { enger, schollen } from "./risse";
import { weichAlle } from "./wasser";
import { alle, amWeg, vonAussen, wegAbstand, wegBis, wegGras } from "./wege";

const GRAS: [string, string, string] = ["#0E6B3A", "#1E8E48", "#3FB25A"];
const SCHATTEN = "#02231C";
/** Zuckerwatte: Rand, Mitte, Licht, Streusel. */
const WATTE: Record<string, [string, string, string]> = {
  rosa: ["#F58FC4", "#FFC4E2", "#FFE6F3"], blau: ["#63BFF0", "#AEE2FF", "#E3F7FF"], creme: ["#F4A94A", "#FFE3A8", "#FFF6DA"], gruen: ["#8CC94C", "#CDEB9A", "#F0FBD2"], flieder: ["#B58CEB", "#DCC4FA", "#F4EAFF"],
};
const ARTEN = Object.keys(WATTE);
const STREUSEL = ["#E8344E", "#FFB21E", "#3FA9F5", "#5DBB3A", "#B455D9", "#7A4320", "#FFFFFF"];

export const WATTE_R = 88;
/** Baum aus Zuckerwatte von schräg oben: Zuckerstangen-Stamm, bauschige Krone, bunte Streusel. */
export function watteBild(m: Maler, art: string, v: number): Bild {
  return baustein(m, `watte-${art}-${v}`, 236, 262, 118, 122, (c) => {
    const r = wuerfel(900 + v * 13 + ARTEN.indexOf(art) * 7), [rand, mitte, licht] = WATTE[art];
    // Stamm: Zuckerstange
    c.save(); zug(c, [[-16, 50], [15, 50], [20, 118], [-22, 118]]); c.fillStyle = "#F4F7FB"; c.fill(); c.clip();
    for (let i = -1; i < 7; i++) { zug(c, [[-26, 50 + i * 15], [26, 40 + i * 15], [26, 47 + i * 15], [-26, 58 + i * 15]]); c.fillStyle = ["#7D93C8", "#D66AA4", "#E08A3A"][v % 3]; c.fill(); }
    c.fillStyle = "rgba(40,20,60,0.35)"; c.fillRect(-30, 46, 60, 26); c.fillStyle = "rgba(20,20,60,0.18)"; c.fillRect(6, 46, 22, 80); c.restore();
    zug(c, [[-16, 50], [15, 50], [20, 118], [-22, 118]]); c.strokeStyle = "#3C2A4A"; c.lineWidth = 2.4; c.stroke();
    for (let i = 0; i < 6; i++) graesBueschel(c, -26 + i * 10, 122, 17, GRAS, r, 5);
    // Krone: äußerer Kranz dunkler, nach oben heller
    const lage = (n: number, R: number, g: number, f: string, dy: number) => {
      const B = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 + v; return [Math.cos(a) * R, dy + Math.sin(a) * R * 0.86, g * (0.88 + r() * 0.24)] as [number, number, number]; }).sort((a, b) => a[1] - b[1]);
      c.beginPath(); for (const [x, y, q] of B) { c.moveTo(x + q, y); c.ellipse(x, y, q, q * 0.95, 0, 0, 6.2832); } c.moveTo(R, dy); c.ellipse(0, dy, R, R * 0.86, 0, 0, 6.2832); c.lineWidth = 5; c.strokeStyle = shade(rand, -0.34); c.stroke(); c.fillStyle = f; c.fill();
      for (const [x, y, q] of B) { const k = c.createRadialGradient(x - q * 0.3, y - q * 0.4, q * 0.1, x, y, q); k.addColorStop(0, alpha(mix(f, licht, 0.75), 0.95)); k.addColorStop(1, alpha(f, 0)); c.fillStyle = k; oval(c, x, y, q, q * 0.95); c.fill(); }
    };
    lage(11, 64, 27, mix(rand, mitte, 0.25), 6); lage(9, 42, 25, mix(rand, mitte, 0.75), -8); lage(6, 21, 22, mix(mitte, licht, 0.45), -22);
    const g = c.createRadialGradient(-26, -46, 6, -6, -14, 92); g.addColorStop(0, "rgba(255,255,255,0.7)"); g.addColorStop(0.45, "rgba(255,255,255,0)"); g.addColorStop(1, alpha(shade(rand, -0.4), 0.28)); c.fillStyle = g; oval(c, 0, -4, 86, 78); c.globalCompositeOperation = "source-atop"; c.fill(); c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 15; i++) { const a = i * 2.4 + v, q = Math.sqrt((i + 0.6) / 15) * 74, x = Math.cos(a) * q, y = -6 + Math.sin(a) * q * 0.84, f = STREUSEL[Math.floor(r() * 6)], s = 4 + r() * 2.6; oval(c, x + 0.8, y + 1.8, s, s * 0.9); c.fillStyle = alpha(shade(rand, -0.5), 0.5); c.fill(); rund(c, klecks(x, y, s, s * 0.92, r, 6, 0.14), 2); c.fillStyle = f; c.fill(); oval(c, x - s * 0.3, y - s * 0.34, s * 0.34, s * 0.26); c.fillStyle = "rgba(255,255,255,0.75)"; c.fill(); }
  });
}
export const BONBONTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, watteBild(m, ARTEN[(i * 3 + Math.round(x)) % 5], i % 3), WATTE_R, x, y, 0.74 + z * 0.22, z > 0.5, SCHATTEN);

export function maleBonbon(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 261, nacht = schattenKarte(def, rt, 0.42);
  wiese(m, { stufen: ["#023B2C", "#05553E", "#0A6B4C", "#0F7E57", "#188F60", "#2BA56C"], hell: "#55C88A", dunkel: "#033B2A" }, S, nacht);
  const betten = (def.sperrflaechen || []).filter((a) => a.art === "kluft").map((a) => a.punkte.map(([x, y]) => [x * CELL, y < 0 ? y * CELL - 900 : y > 18 ? y * CELL + 900 : y * CELL] as Pkt));
  schokobett(m, betten, S);
  zuckerstrasse(m, rt, S);
  wegGras(m, rt, GRAS, S, 52, 0.5, 21);
  streugut(m, def, rt, S);
  for (const [x, y] of WAFFELROLLEN) waffelrolle(m, x, y);
  const ps = pflanzen(def, rt, S, 92, (x, y, z, n) => ({ art: ARTEN[Math.floor(n * 97 + z * 31 + x * 0.013 + y * 0.021) % 5], s: 0.82 + z * 0.3 }), 60, 108);
  malePflanzen(m, ps, (p) => ({ b: watteBild(m, p.art, Math.floor(p.v * 3)), r: WATTE_R }), SCHATTEN, 0.5);
  maleTore(m, rt, BONBONTOR);
}

/** Warme Schokolade mit Kruste, Brocken und einem breiten Keksrand, über den das Gras hängt. */
function schokobett(m: Maler, ps: Pkt[][], S: number): void {
  const c = m.c;
  // Keksrand: dicke Kante, hell zum Licht
  weichAlle(c, ps, 0, 5); c.lineWidth = 42; c.strokeStyle = alpha(SCHATTEN, 0.4); c.lineJoin = "round"; c.stroke();
  for (const [w, f] of [[30, "#9A4F18"], [25, "#DD8530"], [17, "#F7AF58"], [6, "#FFD08A"]] as const) { weichAlle(c, ps, 0, w < 24 ? -1.5 : 0); c.lineWidth = w; c.strokeStyle = f; c.stroke(); }
  c.save(); weichAlle(c, ps); c.clip();
  const g = c.createLinearGradient(600, 0, 1120, 0); g.addColorStop(0, "#A04E1E"); g.addColorStop(0.3, "#74341A"); g.addColorStop(0.62, "#6A2E16"); g.addColorStop(1, "#A04E1E"); c.fillStyle = g; c.fillRect(m.A.x0, m.A.y0, m.A.x1 - m.A.x0, m.A.y1 - m.A.y0);
  // Kruste: Schollen mit glühend-karamelligen Fugen
  const A = { x0: 560, y0: Math.max(m.A.y0, -900), x1: 1160, y1: Math.min(m.A.y1, 1800) };
  for (const s of schollen(A, 46, S, 0.9, 0.8)) { const r = wuerfel(ortSeed(s.x, s.y, 4)), P = enger(s, 1.6); rund(c, s.p, 2); c.strokeStyle = alpha("#E08A3E", 0.34); c.lineWidth = 1.6; c.stroke(); rund(c, P, 7); c.fillStyle = alpha(mix("#5A2510", "#8E421E", r()), 0.5); c.fill(); if (m.fein) { rund(c, P.map(([x, y]) => [x - 1, y - 1.4] as Pkt), 7); c.strokeStyle = alpha("#B4602C", 0.2); c.lineWidth = 1.4; c.stroke(); } }
  // Brocken aus hellerer Schokolade
  for (const [i, [x, y, q]] of BROCKEN.entries()) if (sichtbar(m, x, y, 70)) brocken(c, x, y, q, wuerfel(i + 40));
  const r0 = wuerfel(S + 5);
  for (let i = 0; i < 26; i++) { const x = 640 + r0() * 380, y = -60 + r0() * 1060, q = 6 + r0() * 7, n = wuerfel(i + 90); if (sichtbar(m, x, y, 60)) brocken(c, x, y, q, n); }
  // Schatten der oberen Kante
  weichAlle(c, ps, 0, -2); c.lineWidth = 52; c.strokeStyle = alpha("#2A0E04", 0.5); c.stroke(); weichAlle(c, ps); c.lineWidth = 15; c.strokeStyle = alpha("#2A0E04", 0.45); c.stroke(); c.restore();
  // Gras und Kekszacken am Rand
  for (const p of ps) for (let i = 0; i < p.length; i++) {
    const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, by - ay);
    for (let s = 0; s < l; s += 21) {
      const x = ax + ((bx - ax) * s) / l, y = ay + ((by - ay) * s) / l, r = wuerfel(ortSeed(x, y, 8)); if (!sichtbar(m, x, y, 40) || y < -40 || y > 940) continue;
      let nx = -(by - ay) / l, ny = (bx - ax) / l; if (innen(x + nx * 9, y + ny * 9, p)) { nx = -nx; ny = -ny; }
      // Zacken ragen nach innen, Halme nach außen
      const tief = 12 + r() * 11, seit = (r() - 0.5) * 16, tx = (bx - ax) / l, ty = (by - ay) / l;
      zug(c, [[x - tx * 11 + nx * 4, y - ty * 11 + ny * 4], [x - tx * 7 - nx * 9, y - ty * 7 - ny * 9], [x - nx * tief + tx * seit, y - ny * tief + ty * seit], [x + tx * 8 - nx * 8, y + ty * 8 - ny * 8], [x + tx * 12 + nx * 4, y + ty * 12 + ny * 4]]); c.fillStyle = r() > 0.4 ? "#F4A650" : "#E08A34"; c.fill();
      if (m.fein && r() > 0.25) graesBueschel(c, x + nx * 20, y + ny * 20 + 5, 15 + r() * 10, GRAS, r, 5);
    }
  }
}
/** Große Brocken: x, y, Halbmesser. */
const BROCKEN: [number, number, number][] = [[700, 42, 20], [694, 96, 24], [860, 30, 17], [728, 344, 24], [700, 366, 14], [856, 318, 26], [884, 346, 20], [826, 306, 13], [700, 526, 24], [716, 566, 32], [766, 514, 20], [812, 580, 15], [900, 592, 17], [852, 754, 26], [886, 790, 32], [692, 760, 24], [700, 850, 28], [836, 862, 17], [744, 738, 14], [906, 846, 20]];
const innen = (x: number, y: number, p: Pkt[]): boolean => { let ins = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[i], [bx, by] = p[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) ins = !ins; } return ins; };
function brocken(c: Ctx, x: number, y: number, q: number, r: () => number): void {
  const P = klecks(x, y, q, q * 0.82, r, 6 + Math.floor(r() * 2), 0.2), f = mix("#B2542A", "#D1713C", r());
  rund(c, P.map(([a, b]) => [a + q * 0.12, b + q * 0.22] as Pkt), q * 0.24); c.fillStyle = "#3A1608"; c.fill();
  rund(c, P, q * 0.24); c.fillStyle = shade(f, -0.26); c.fill(); rund(c, P.map(([a, b]) => [x + (a - x) * 0.8 - q * 0.05, y + (b - y) * 0.78 - q * 0.09] as Pkt), q * 0.2); c.fillStyle = f; c.fill();
  oval(c, x - q * 0.24, y - q * 0.34, q * 0.34, q * 0.14, -0.3); c.fillStyle = alpha("#FFC08A", 0.45); c.fill();
}

/** Rosa Zuckerguss mit dunklerem Rand und hellen, unregelmäßigen Feldern. */
function zuckerstrasse(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c; c.save(); c.lineJoin = c.lineCap = "round";
  c.translate(0, 7); alle(c, rt, 96, alpha(SCHATTEN, 0.34)); alle(c, rt, 88, alpha(SCHATTEN, 0.3)); c.translate(0, -7);
  c.translate(0, 3); alle(c, rt, 82, "#B04A68"); c.translate(0, -3); alle(c, rt, 82, "#EC8AA4"); c.translate(0, -1.5); alle(c, rt, 76, "#F7A6BC"); c.translate(0, 1.5);
  alle(c, rt, 62, "#F19BBB"); alle(c, rt, 59, "#F9BEDA");
  // helle Felder: unregelmäßige Schollen, auf das Straßenband beschnitten
  c.save(); c.beginPath(); for (const p of rt.paths) for (let s = vonAussen(p) ? -900 : 0; s < wegBis(p); s += 6) { const [x, y] = amWeg(p, s); if (!sichtbar(m, x, y, 60)) continue; c.moveTo(x + 29.5, y); c.arc(x, y, 29.5, 0, 6.2832); } c.clip();
  for (const s of schollen({ x0: m.A.x0 - 60, y0: m.A.y0 - 60, x1: m.A.x1 + 60, y1: m.A.y1 + 60 }, 37, S, 1, 0.92)) {
    if (wegAbstand(rt, s.x, s.y) > 62 && s.x > 0 && s.x < 1600 && s.y > 0 && s.y < 900) continue;
    const r = wuerfel(ortSeed(s.i * 13, s.j * 13, S)), P = enger(s, 3.6 + r() * 2.4); if (r() < 0.1) continue;
    rund(c, P, 9); c.fillStyle = r() < 0.24 ? "#FFD3E8" : "#FFE4F1"; c.fill();
    if (m.fein) { rund(c, P.map(([x, y]) => [x - 0.7, y - 1.2] as Pkt), 9); c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 1.2; c.stroke(); }
  }
  c.restore();
  // Glanz links oben am Rand
  if (m.fein) for (const p of rt.paths) { c.beginPath(); for (let s = vonAussen(p) ? -900 : 0, n = 0; s < wegBis(p); s += 9) { const a = amWeg(p, s), o = Math.cos(a[2]) + Math.sin(a[2]) * -0.5 > 0 ? -36 : 36, [x, y] = amWeg(p, s, o); if (n++ && Math.floor(s / 64) % 3 && wegAbstand(rt, x, y) > 34) c.lineTo(x, y); else c.moveTo(x, y); } c.strokeStyle = "rgba(255,232,240,0.62)"; c.lineWidth = 2.4; c.stroke(); }
  c.restore();
}

/** Waffelrollen stehen beiderseits der Straße am Schokoladenbett. */
const WAFFELROLLEN: Pkt[] = [[620, 236], [967, 236], [628, 352], [984, 326], [626, 398], [980, 450], [632, 480], [984, 566], [624, 626], [976, 632], [626, 722], [970, 734]];
function waffelrolle(m: Maler, x: number, y: number, s = 1): void {
  const c = m.c, r = wuerfel(ortSeed(x, y)); if (!sichtbar(m, x, y, 60)) return;
  bodenSchatten(c, x + 9, y + 16, 26 * s, 12 * s, 0.5, SCHATTEN); c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.24); c.scale(s, s);
  const g = c.createLinearGradient(-15, 0, 15, 0); g.addColorStop(0, "#C98A4A"); g.addColorStop(0.28, "#FFDCA2"); g.addColorStop(0.62, "#E9AE66"); g.addColorStop(1, "#9A5A26");
  c.beginPath(); c.moveTo(-14.5, -18); c.lineTo(-13, 15); c.quadraticCurveTo(0, 23, 13, 15); c.lineTo(14.5, -18); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.save(); c.clip(); for (const q of [-7, 4, 15]) { c.beginPath(); c.moveTo(-16, q); c.quadraticCurveTo(0, q + 9, 16, q); c.strokeStyle = "#7A3A1A"; c.lineWidth = 5; c.stroke(); } c.restore();
  oval(c, 0, -18, 14.5, 7.6); c.fillStyle = "#FFD79A"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); oval(c, 0, -17.6, 9.4, 4.6); c.fillStyle = "#6B2C12"; c.fill(); oval(c, 0, -16.6, 6.4, 2.8); c.fillStyle = "#3A1408"; c.fill();
  c.restore(); graesBueschel(c, x - 12, y + 22, 18, GRAS, r, 6); graesBueschel(c, x + 11, y + 23, 16, GRAS, r, 5);
}

// ---------- Süßigkeiten ----------

/** Eingewickeltes Bonbon. */
export function bonbon(c: Ctx, x: number, y: number, r: number, a: number, f: string): void {
  c.save(); c.translate(x, y); oval(c, 1, r * 0.55, r * 1.7, r * 0.55); c.fillStyle = alpha(SCHATTEN, 0.4); c.fill(); c.rotate(a);
  for (const s of [-1, 1]) { zug(c, [[s * r * 0.7, 0], [s * r * 1.75, -r * 0.72], [s * r * 1.5, 0], [s * r * 1.78, r * 0.66]]); c.fillStyle = shade(f, -0.1); c.fill(); c.strokeStyle = shade(f, -0.58); c.lineWidth = 1.5; c.stroke(); linie(c, [[s * r * 0.85, 0], [s * r * 1.5, -r * 0.34]], alpha("#FFFFFF", 0.5), 1); }
  oval(c, 0, 0, r, r * 0.74); const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, shade(f, 0.4)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.3)); c.fillStyle = g; c.fill(); c.save(); c.clip(); for (const q of [-0.5, 0.15, 0.8]) { c.beginPath(); c.moveTo(q * r, -r); c.quadraticCurveTo((q + 0.3) * r, 0, q * r, r); c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = r * 0.16; c.stroke(); } c.restore(); oval(c, 0, 0, r, r * 0.74); c.strokeStyle = shade(f, -0.58); c.lineWidth = 1.7; c.stroke(); oval(c, -r * 0.3, -r * 0.34, r * 0.34, r * 0.14); c.fillStyle = "rgba(255,255,255,0.75)"; c.fill(); c.restore();
}
/** Geleebohne oder runde Kaugummikugel. */
export function bohne(c: Ctx, x: number, y: number, r: number, a: number, f: string, kugel = false): void {
  c.save(); c.translate(x, y); oval(c, 1, r * 0.6, r * 1.1, r * 0.5); c.fillStyle = alpha(SCHATTEN, 0.42); c.fill(); c.rotate(kugel ? 0 : a);
  if (kugel) oval(c, 0, 0, r * 0.74, r * 0.74); else { c.beginPath(); c.moveTo(-r, r * 0.06); c.bezierCurveTo(-r * 1.02, -r * 0.78, -r * 0.1, -r * 0.5, r * 0.2, -r * 0.6); c.bezierCurveTo(r * 1.1, -r * 0.84, r * 1.3, r * 0.1, r * 0.66, r * 0.42); c.bezierCurveTo(r * 0.1, r * 0.66, -r * 0.94, r * 0.84, -r, r * 0.06); }
  const g = c.createLinearGradient(0, -r * 0.7, 0, r * 0.7); g.addColorStop(0, shade(f, 0.34)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.34)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(f, -0.58); c.lineWidth = 1.5; c.stroke(); oval(c, -r * 0.34, -r * 0.3, r * 0.3, r * 0.13, -0.2); c.fillStyle = "rgba(255,255,255,0.85)"; c.fill(); c.restore();
}
/** Flacher Zuckerkringel mit Spirale. */
export function kringel(c: Ctx, x: number, y: number, r: number, f: string): void {
  oval(c, x + r * 0.14, y + r * 0.36, r * 1.14, r * 0.9); c.fillStyle = alpha(SCHATTEN, 0.46); c.fill(); oval(c, x, y + r * 0.16, r, r * 0.9); c.fillStyle = shade(f, -0.5); c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
  oval(c, x, y, r, r * 0.9); c.fillStyle = "#FFF7EE"; c.fill(); c.save(); c.clip();
  for (let i = 0; i < 6; i++) { const a = i * 1.0472; c.beginPath(); c.moveTo(x, y); for (let q = 0; q <= 10; q++) { const w = a + q * 0.17; c.lineTo(x + Math.cos(w) * r * 1.1 * (q / 10), y + Math.sin(w) * r * (q / 10)); } for (let q = 10; q >= 0; q--) { const w = a + 0.52 + q * 0.17; c.lineTo(x + Math.cos(w) * r * 1.1 * (q / 10), y + Math.sin(w) * r * (q / 10)); } c.closePath(); c.fillStyle = f; c.fill(); }
  c.restore(); oval(c, x, y, r, r * 0.9); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); c.beginPath(); c.ellipse(x, y, r * 0.78, r * 0.68, 0, 3.5, 4.7); c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = r * 0.14; c.stroke();
}
/** Lutscher am Stiel, schräg in der Wiese; (x, y) = Fuß. */
export function lutscher(c: Ctx, x: number, y: number, r: number, f: string, neig = 0.2): void {
  const h = r * 2.5, kx = x + Math.sin(neig) * h, ky = y - Math.cos(neig) * h;
  bodenSchatten(c, x + r * 0.9, y + 2, r * 1.3, r * 0.42, 0.45, SCHATTEN);
  linie(c, [[x, y], [kx, ky]], K, 8); linie(c, [[x, y], [kx, ky]], "#F4F1EA", 5); linie(c, [[x + 1.4, y], [kx + 1.4, ky]], "#B9B2C4", 1.4);
  oval(c, kx, ky, r, r * 0.94); const g = c.createRadialGradient(kx - r * 0.35, ky - r * 0.4, r * 0.08, kx, ky, r * 1.05); g.addColorStop(0, shade(f, 0.62)); g.addColorStop(0.45, f); g.addColorStop(1, shade(f, -0.42)); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
  // geschliffene Flächen
  c.save(); c.clip(); for (let i = 0; i < 6; i++) { const a = 0.4 + i * 1.047; linie(c, [[kx + Math.cos(a) * r * 0.5, ky + Math.sin(a) * r * 0.46], [kx + Math.cos(a) * r, ky + Math.sin(a) * r * 0.94]], "rgba(255,255,255,0.34)", 1.6); linie(c, [[kx + Math.cos(a) * r * 0.5, ky + Math.sin(a) * r * 0.46], [kx + Math.cos(a + 1.047) * r * 0.5, ky + Math.sin(a + 1.047) * r * 0.46]], "rgba(255,255,255,0.42)", 1.6); } c.restore();
  oval(c, kx - r * 0.38, ky - r * 0.44, r * 0.3, r * 0.17, -0.6); c.fillStyle = "rgba(255,255,255,0.88)"; c.fill();
}
/** Stück Schokolade mit Affenkopf-Prägung. */
export function schokostueck(c: Ctx, x: number, y: number, r: number, a = -0.3): void {
  c.save(); c.translate(x, y); oval(c, r * 0.14, r * 0.5, r * 1.24, r * 0.7); c.fillStyle = alpha(SCHATTEN, 0.5); c.fill(); c.rotate(a);
  const P: Pkt[] = [[-r, -r * 0.72], [r * 0.94, -r * 0.8], [r, r * 0.66], [-r * 0.92, r * 0.76]]; rund(c, P.map(([u, v]) => [u, v + r * 0.26] as Pkt), 3); c.fillStyle = "#3E1608"; c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke();
  rund(c, P, 4); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, "#A8502A"); g.addColorStop(1, "#6B2A12"); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.stroke(); rund(c, P.map(([u, v]) => [u * 0.74, v * 0.72] as Pkt), 3); c.fillStyle = "#8A3E1E"; c.fill(); c.strokeStyle = alpha("#D88A56", 0.8); c.lineWidth = 1.5; c.stroke();
  c.fillStyle = "#54200C"; for (const s of [-1, 1]) { oval(c, s * r * 0.34, -r * 0.06, r * 0.15, r * 0.15); c.fill(); } oval(c, 0, 0, r * 0.3, r * 0.3); c.fill(); oval(c, 0, r * 0.1, r * 0.2, r * 0.14); c.fillStyle = "#C27444"; c.fill(); c.restore();
}
const klee4 = (c: Ctx, x: number, y: number, g: number, a: number): void => { c.save(); c.translate(x, y); c.rotate(a); for (let i = 0; i < 4; i++) { const w = i * 1.5708; oval(c, Math.cos(w) * g * 0.62, Math.sin(w) * g * 0.62, g * 0.56, g * 0.42, w); c.fillStyle = "rgba(190,240,214,0.55)"; c.fill(); } oval(c, 0, 0, g * 0.24, g * 0.24); c.fillStyle = "rgba(255,240,170,0.75)"; c.fill(); c.restore(); };

function streugut(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c;
  for (const p of freieStellen(def, rt, S + 1, 56, 84)) { const r = stelleZufall(p); if (!sichtbar(m, p[0], p[1], 50)) continue; for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) klee4(c, p[0] + (r() - 0.5) * 46, p[1] + (r() - 0.5) * 38, 7 + r() * 6, r() * 1.5); }
  if (m.fein) for (const p of freieStellen(def, rt, S + 2, 60, 78)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 40)) graesBueschel(c, p[0], p[1], 20 + r() * 14, GRAS, r, 7); }
  // Bonbons, Bohnen und Kugeln in kleinen Gruppen
  const BUNT = ["#FF8A2E", "#C24BE0", "#3FA9F5", "#F0405E", "#5DBB3A", "#FFC52E", "#FF8FD0", "#8A5A34"];
  for (const p of freieStellen(def, rt, S + 3, 20, 150)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 50)) { bonbon(c, p[0], p[1], 11 + r() * 3, r() * 6.28, BUNT[Math.floor(r() * 8)]); graesBueschel(c, p[0] - 8, p[1] + 14, 14, GRAS, r, 4); } }
  for (const p of freieStellen(def, rt, S + 4, 13, 190)) { const r = stelleZufall(p); if (!sichtbar(m, p[0], p[1], 90)) continue; const kugel = r() < 0.4; for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.6, q = 22 + r() * 26, x = p[0] + Math.cos(a) * q, y = p[1] + Math.sin(a) * q * 0.8; if (wegAbstand(rt, x, y) > 54) bohne(c, x, y, 9 + r() * 2.5, r() * 6.28, BUNT[Math.floor(r() * 8)], kugel); } }
  // Kugeln in den Augen der beiden Schleifen
  for (const [x, y] of [[372, 302], [1266, 556]] as const) { const r = wuerfel(x); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; bohne(c, x + Math.cos(a) * 27, y + Math.sin(a) * 23, 10.5, 0, BUNT[(i + x) % 8], true); } graesBueschel(c, x - 3, y + 10, 24, GRAS, r, 8); }
  // Kekse als Trittsteine vom Haus zur Straße
  for (const [x, y, a] of [[1054, 250, -0.5], [1108, 284, 0.5], [1160, 312, 0.42]] as const) keks(c, x, y, 24, a);
}
function keks(c: Ctx, x: number, y: number, r: number, a: number): void {
  c.save(); c.translate(x, y); oval(c, 3, 10, r * 1.2, r * 0.8); c.fillStyle = alpha(SCHATTEN, 0.45); c.fill(); c.rotate(a);
  const P: Pkt[] = [[-r, -r * 0.62], [r, -r * 0.62], [r, r * 0.62], [-r, r * 0.62]]; rund(c, P.map(([u, v]) => [u + 1, v + 6] as Pkt), 9); c.fillStyle = "#B2702A"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.8; c.stroke(); rund(c, P, 9); const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, "#FFE6A4"); g.addColorStop(1, "#F2BE66"); c.fillStyle = g; c.fill(); c.stroke();
  rund(c, P.map(([u, v]) => [u * 0.8, v * 0.74] as Pkt), 7); c.strokeStyle = "rgba(190,120,40,0.55)"; c.lineWidth = 1.5; c.stroke(); for (let i = 0; i < 6; i++) { oval(c, -r * 0.5 + (i % 3) * r * 0.5, i < 3 ? -r * 0.22 : r * 0.24, 1.9, 1.6); c.fillStyle = "#B2702A"; c.fill(); } c.restore();
}

/** Das Kekshaus: Waffeldach, Zuckerguss-Giebel, Keks-Tür, Schornstein aus einer Waffelrolle, Waffelleiter am Dach. */
export function kekshaus(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(410);
  c.save(); c.translate(x, y);
  schlagschatten(m, (k) => zug(k, [[-160, -180], [-90, -230], [90, -236], [104, -74], [84, 4], [-78, 4], [-166, -20]]), 16, 12, 14, 0.5, SCHATTEN);
  // Waffelleiter links
  for (let i = 0; i < 6; i++) { const Y = -186 + i * 29; kasten(c, -164, Y, 70, 22, senk(c, Y, Y + 22, i === 2 ? "#D0542A" : "#FFD27A", 0.18, 0.2), 2); kasten(c, -164, Y + 18, 70, 6, i === 2 ? "#8E3212" : "#D8963A", 1.6); linie(c, [[-160, Y + 5], [-98, Y + 5]], "rgba(255,255,255,0.5)", 2); }
  for (const X of [-158, -106]) kasten(c, X, -192, 9, 190, senk(c, -192, 0, "#E8A74A", 0.2, 0.2), 1.8);
  // Wände
  const W: Pkt[] = [[-74, -48], [0, -74], [82, -56], [80, 2], [-72, 2]]; fuell(c, W, senk(c, -74, 2, "#D26E34", 0.12, 0.28), 2.4); c.save(); zug(c, W); c.clip(); for (let i = 0; i < 9; i++) linie(c, [[-70 + i * 19, -74], [-70 + i * 19, 4]], "rgba(110,40,10,0.4)", 1.8); for (let i = 0; i < 40; i++) { oval(c, -74 + r() * 158, -70 + r() * 72, 1.6, 1.3); c.fillStyle = r() > 0.5 ? "rgba(120,46,14,0.5)" : "rgba(255,200,130,0.4)"; c.fill(); } c.fillStyle = "rgba(80,24,4,0.35)"; zug(c, [[-80, -60], [0, -84], [90, -66], [90, -44], [0, -56], [-80, -32]]); c.fill(); c.restore();
  // Tür
  const tuer = (q: number): void => { c.beginPath(); c.moveTo(-26 * q + 4, 3); c.lineTo(-26 * q + 4, -30 * q); c.quadraticCurveTo(4, -52 * q, 26 * q + 4, -30 * q); c.lineTo(26 * q + 4, 3); c.closePath(); };
  tuer(1.16); c.fillStyle = "#FFE0A0"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); tuer(0.9); c.fillStyle = senk(c, -46, 2, "#F2A93E", 0.16, 0.2); c.fill(); c.lineWidth = 1.8; c.stroke(); tuer(0.66); c.strokeStyle = "rgba(160,86,16,0.6)"; c.lineWidth = 2; c.stroke(); oval(c, 20, -16, 3.4, 3.4); c.fillStyle = "#FFF3C8"; c.fill(); c.strokeStyle = K; c.lineWidth = 1.3; c.stroke();
  // Dach aus zwei Waffeln
  const B0: Pkt = [-88, -196], B1: Pkt = [0, -232], B2: Pkt = [86, -226], F0: Pkt = [-88, -44], F1: Pkt = [0, -84], F2: Pkt = [104, -66];
  for (const [a, b, d, e, licht] of [[B0, B1, F1, F0, 0.04], [B1, B2, F2, F1, -0.07]] as const) waffel(c, a, b, d, e, licht);
  linie(c, [B1, F1], "#B87424", 11); linie(c, [B1, F1], "#FFE3A0", 7); linie(c, [[B1[0] - 2, B1[1]], [F1[0] - 2, F1[1]]], "rgba(255,255,255,0.7)", 2);
  // Zuckerguss an der Dachkante
  for (const [a, b] of [[F0, F1], [F1, F2]] as const) { c.beginPath(); const n = 6; c.moveTo(a[0], a[1] - 3); c.lineTo(b[0], b[1] - 3); for (let i = n; i > 0; i--) { const q = (i - 0.5) / n, p = (i - 1) / n, h = 11 + (i % 2) * 7; c.quadraticCurveTo(a[0] + (b[0] - a[0]) * (q + 0.07), a[1] + (b[1] - a[1]) * (q + 0.07) + h, a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p + 4); } c.closePath(); c.fillStyle = "#FFF4DC"; c.fill(); c.strokeStyle = alpha(K, 0.75); c.lineWidth = 1.8; c.stroke(); }
  c.restore();
  waffelrolle(m, x - 62, y - 176, 2.1);
  graesBueschel(c, x - 82, y + 8, 24, GRAS, r, 8); graesBueschel(c, x + 88, y + 6, 24, GRAS, r, 8); graesBueschel(c, x - 128, y + 6, 20, GRAS, r, 7);
}
/** Viereckige Waffel mit eingedrückten Feldern. */
function waffel(c: Ctx, a: Pkt, b: Pkt, d: Pkt, e: Pkt, licht: number): void {
  const L = (p: Pkt, q: Pkt, t: number): Pkt => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], ort = (u: number, v: number): Pkt => L(L(a, b, u), L(e, d, u), v), f = "#FFCB66";
  rund(c, [a, b, d, e].map(([X, Y]) => [X, Y + 7] as Pkt), 12); c.fillStyle = "#B87424"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
  rund(c, [a, b, d, e], 12); const g = c.createLinearGradient(a[0], a[1], e[0], e[1]); g.addColorStop(0, shade(f, 0.2 + licht)); g.addColorStop(1, shade(f, licht - 0.06)); c.fillStyle = g; c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const u = 0.13 + i * 0.28, v = 0.09 + j * 0.22, P = [ort(u, v), ort(u + 0.2, v), ort(u + 0.2, v + 0.155), ort(u, v + 0.155)]; rund(c, P, 4); c.fillStyle = shade("#E49A34", licht); c.fill(); rund(c, P.map(([X, Y]) => [X + 1.2, Y + 2.6] as Pkt), 4); c.fillStyle = shade("#F4B24A", licht); c.fill(); linie(c, [P[3], P[2]], "rgba(255,244,200,0.8)", 1.8); }
}

/** Aufsteigende Zuckerflocken und blubbernde Schokolade. */
export function zuckerflocken(L: LebenBild): void {
  for (let i = 0; i < 20; i++) { const r = wuerfel(i * 5 + 3), q = mod(L.t * (0.05 + r() * 0.05) + r(), 1), x = r() * 1700 - 50 + Math.sin(L.t * 0.8 + i) * 22, y = 940 - q * 1000; fleck(L.c, i % 3 ? "#FFD7EC" : "#FFF6D0", x, y, 4, 4, Math.sin(q * 3.14) * 0.75); }
}
export function schokoblasen(L: LebenBild): void {
  const c = L.c;
  for (const [i, [x, y]] of ([[690, 90], [760, 170], [845, 60], [720, 385], [870, 372], [770, 530], [880, 590], [700, 560], [760, 800], [880, 770], [690, 850], [850, 870]] as Pkt[]).entries()) {
    const q = mod(L.t * 0.32 + i * 0.37, 1); if (q > 0.72) { const p = (q - 0.72) / 0.28; c.strokeStyle = alpha("#E08A4A", 0.6 * (1 - p)); c.lineWidth = 2; oval(c, x, y, 8 + p * 12, 5 + p * 8); c.stroke(); continue; }
    const g = 2 + (q / 0.72) * 7; oval(c, x, y, g, g * 0.8); c.fillStyle = "#8A3E1A"; c.fill(); c.strokeStyle = "#3A1408"; c.lineWidth = 1.4; c.stroke(); oval(c, x - g * 0.3, y - g * 0.34, g * 0.34, g * 0.22); c.fillStyle = "rgba(255,214,170,0.8)"; c.fill();
  }
}

// Bausteine für die Winterkarten: gezackte Schneetanne in Schichten, verschneiter Boden, Schneeflocken, Schneeränder.
import type { Ctx } from "../../art";
import { linie, senk } from "./bau";
import { alpha, baustein, bodenSchatten, klecks, oval, rund, setze, shade, weich, wuerfel, zug, type Bild, type Maler, type Pkt } from "./malkasten";

export const SCHNEESCHATTEN = "#3A5A9A";
export interface Tannenton { dunkel: string; mittel: string; kante: string; schnee: string; schatten: string }
export const WALDTANNE: Tannenton = { dunkel: "#173F16", mittel: "#2F6A1E", kante: "#5A8E2A", schnee: "#FFFFFF", schatten: "#9FDCEE" };

/** Halbe Breite einer Tanne im Bild. */
export const SCHICHT_R = 74;
/**
 * Tanne aus gezackten Schichten, von der Seite, Fuß bei (0, 0): oben dicker Schnee, darunter schaut der grüne Saum hervor.
 * `schmuck` malt auf jede Schicht (für die bunten Tannen im Tannenhof).
 */
export function schichttanne(c: Ctx, h: number, b: number, t: Tannenton, rnd: () => number, schmuck?: (c: Ctx, i: number, y: number, w: number) => void, lagen = 4, licht = "#FFFFFF"): void {
  // Stamm
  c.beginPath(); c.moveTo(-b * 0.1, -h * 0.1); c.lineTo(b * 0.1, -h * 0.1); c.lineTo(b * 0.13, 2); c.lineTo(-b * 0.13, 2); c.closePath(); c.fillStyle = senk(c, -h * 0.1, 2, "#7A4A2A", 0.1, 0.4); c.fill(); c.strokeStyle = "#2A160A"; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < lagen; i++) {
    const u = -h * (0.07 + (i * 0.72) / lagen), w = b * (1 - i * (0.66 / lagen)) * (0.97 + rnd() * 0.06), o = Math.min(-h * 0.99, 0) * (i === lagen - 1 ? 1 : (0.07 + (i * 0.72) / lagen) + 0.44), n = 6, vers = (rnd() - 0.5) * w * 0.06;
    const form = (tief: number, dy: number, schmal: number): Pkt[] => { const P: Pkt[] = [[vers, o + dy]]; P.push([w * schmal * 0.52, (o + u) / 2 + dy * 0.6]); for (let q = 0; q <= n; q++) { const a = 1 - (q / n) * 2, bauch = (1 - a * a) * h * 0.05; P.push([a * w * schmal, u + bauch + (q % 2 ? -tief * 0.55 : tief * 0.45) + dy]); } P.push([-w * schmal * 0.52, (o + u) / 2 + dy * 0.6]); return P; };
    const z = h * 0.115;
    zug(c, form(z, h * 0.052, 1.02)); c.fillStyle = t.dunkel; c.fill(); c.strokeStyle = "#0C240E"; c.lineWidth = 2.2; c.lineJoin = "round"; c.stroke();
    zug(c, form(z, h * 0.03, 1)); c.fillStyle = t.mittel; c.fill(); zug(c, form(z * 0.95, h * 0.006, 0.97)); c.fillStyle = t.kante; c.fill();
    zug(c, form(z * 0.9, -h * 0.022, 0.92)); const g = c.createLinearGradient(0, o, 0, u + h * 0.06); g.addColorStop(0, t.schnee); g.addColorStop(0.5, shade(t.schnee, -0.02)); g.addColorStop(1, t.schatten); c.fillStyle = g; c.fill();
    c.save(); c.clip(); zug(c, [[w * 0.06, o], [w, u + h * 0.1], [w * 0.2, u + h * 0.1]]); c.fillStyle = alpha("#3F8EC0", 0.16); c.fill(); for (let q = 0; q < 3; q++) { const x = (rnd() - 0.6) * w, y = u - rnd() * h * 0.12; linie(c, [[x, y], [x + w * 0.2, y + 4]], alpha(licht, 0.7), 2.4); } schmuck?.(c, i, u, w); c.restore();
  }
}
export function schichtBild(m: Maler, name: string, t: Tannenton, v: number): Bild {
  return baustein(m, `schicht-${name}-${v}`, 176, 236, 88, 214, (c) => schichttanne(c, 204 - v * 9, SCHICHT_R - v * 2, t, wuerfel(501 + v * 7)));
}
/** Setzt eine Tanne mit Schatten; (x, y) = Fuß. */
export function setzeTanne(m: Maler, x: number, y: number, s: number, v: number, spiegel = false, name = "wald", t = WALDTANNE): void {
  bodenSchatten(m.c, x + 26 * s, y + 2, 92 * s, 34 * s, 0.42, SCHNEESCHATTEN); setze(m, schichtBild(m, name, t, v % 4), x, y, s, spiegel);
}
export const SCHNEETOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzeTanne(m, x, y + 62, 0.74 + z * 0.2, i, z > 0.5);

/** Sechsstrahlige Schneeflocke. */
export function flocke(c: Ctx, x: number, y: number, r: number, a = 0, f = "rgba(255,255,255,0.9)"): void {
  c.lineCap = "round"; for (let i = 0; i < 6; i++) { const w = a + i * 1.0472, X = Math.cos(w), Y = Math.sin(w); linie(c, [[x, y], [x + X * r, y + Y * r]], f, r * 0.16); for (const s of [-1, 1]) linie(c, [[x + X * r * 0.56, y + Y * r * 0.56], [x + X * r * 0.84 + -Y * s * r * 0.24, y + Y * r * 0.84 + X * s * r * 0.24]], f, r * 0.13); }
}
/** Runder Schneeballen oder kleine Wehe. */
export function schneeball(c: Ctx, x: number, y: number, r: number, rnd: () => number): void {
  oval(c, x + r * 0.16, y + r * 0.34, r * 1.06, r * 0.62); c.fillStyle = alpha(SCHNEESCHATTEN, 0.34); c.fill(); rund(c, klecks(x, y, r, r * 0.74, rnd, 9, 0.16), 6); const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.55, "#EAF3FF"); g.addColorStop(1, "#AFC4EE"); c.fillStyle = g; c.fill();
}
/** Weiße Schneedecke mit lila-blauem Schattenrand, über dunklerem Grund (Eis, Weg). */
export function schneedecke(c: Ctx, ps: readonly Pkt[][], hell = "#EEF4FF", rand = "#B7C6F2", lw = 20): void {
  for (const p of ps) { weich(c, p); c.lineJoin = "round"; c.lineWidth = lw * 1.9; c.strokeStyle = alpha("#FFFFFF", 0.24); c.stroke(); weich(c, p); c.lineWidth = lw; c.strokeStyle = rand; c.stroke(); weich(c, p); c.fillStyle = rand; c.fill(); weich(c, p.map(([x, y]) => [x, y - 5] as Pkt)); c.fillStyle = hell; c.fill(); }
}

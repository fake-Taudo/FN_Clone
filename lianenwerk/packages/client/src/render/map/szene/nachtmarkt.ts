// Karte „Nachtmarkt der Lichter“: blauvioletter Steinplatz, Marktstände, Pagode, Brunnen, Häuser mit warmen Fenstern, Lampionketten.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, bretter, fenster, fuell, kasten, kreis, linie, senk, walze, zylinder } from "./bau";
import { freieStellen, maleTore, schattenKarte, stelleZufall } from "./bewuchs";
import { alpha, bodenSchatten, fbm, ortSeed, oval, rrundeck, schein, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";
import { pflaster, wegweiser } from "./wege2";
import { laterne } from "./zahnradstadt";

const WARM = "#FFB84A", TIEF = "#0C0C28", GOLD = "#F2C14E", ROT = "#E2483E";
export const TUCH = [ROT, "#8E5AD8", "#1FA79A", "#F08A2E", "#3F7FD8"];

export const MARKTTOR = (m: Maler, x: number, y: number, z: number, i: number): void => nachthaus(m.c, x, y + 44, 80 + z * 16, 72 + z * 26, i, m.fein);

export function maleNachtmarkt(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 181, licht = def.karteneffekte.flatMap((e) => (e.typ === "laternen" ? e.positionen : [])).map(([x, y]) => [x * CELL, y * CELL] as Pkt);
  steinplatz(m, S, schattenKarte(def, rt, 0.4), rt);
  for (const [x, y] of licht) schein(c, x, y, 190, WARM, 0.5);
  pflaster(m, rt, { steine: ["#C6B4D8", "#B4A4CE", "#D6C6E0", "#A496C2"], fuge: "#4A3F70", rand: "#7A62A8", schatten: TIEF }, S);
  for (const [x, y] of licht) schein(c, x, y, 150, WARM, 0.24);
  for (const p of freieStellen(def, rt, S + 1, 46, 88, 64)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 80) || licht.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 66) || KETTEN.some((k) => p[0] > k[0][0] - 40 && p[0] < k[k.length - 1][0] + 40 && Math.abs(p[1] - k[0][1] + 24) < 66)) continue;
    if (w < 0.24) teppich(c, p[0], p[1], 34 + r() * 8, 21, r); else if (w < 0.44) koerbe(c, p[0], p[1], r); else if (w < 0.62) bodenlicht(c, p[0], p[1], r); else if (w < 0.8) krug(c, p[0], p[1], r); else if (w < 0.9) katze(c, p[0], p[1], r); else blumenkuebel(c, p[0], p[1], r);
  }
  ketten(m, def, rt);
  const bauten = def.deko.slice().sort((a, b) => a.position[1] - b.position[1]);
  for (const d of bauten) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (!sichtbar(m, x, y, 260)) continue; if (d.typ === "pagode") pagode(m, x, y); else if (d.typ === "basarzeile") basar(m, x, y); else if (d.typ === "brunnen") brunnen(m, x, y); else if (d.typ === "nachthaus") nachthaus(c, x, y + 74, 124, 104, d.variante || 0, m.fein); }
  const items: [number, number, number][] = [];
  for (let j = -5; j < 13; j++) for (let i = -7; i < 18; i++) { const r = wuerfel(S * 7 + j * 53 + i), x = i * 142 + (j & 1) * 60 + r() * 20, y = j * 132 + r() * 24, v = Math.floor(r() * 5); if ((x > -80 && x < 1680 && y > -30 && y < 1050) || wegAbstand(rt, x, y - 40) < 116 || wegAbstand(rt, x, y) < 84) continue; items.push([x, y, v]); }
  items.sort((a, b) => a[1] - b[1]); for (const [x, y, v] of items) if (sichtbar(m, x, y - 50, 160)) nachthaus(c, x, y, 116, 92 + (v % 3) * 14, v, m.fein);
  for (const [x, y] of licht) laterne(c, x, y + 8, GOLD, WARM, 66);
  wegweiser(m, def, rt, "#6A4632", ROT);
  maleTore(m, rt, MARKTTOR);
}
/** Steinplatten im Läuferverband, jede mit eigenem Ton, Kantenlicht und Rissen. */
function steinplatz(m: Maler, S: number, dunkel: (x: number, y: number) => number, rt: MapRuntime): void {
  const c = m.c; c.fillStyle = "#232450"; c.fillRect(m.A.x0 - 5, m.A.y0 - 5, m.A.x1 - m.A.x0 + 10, m.A.y1 - m.A.y0 + 10); const H = 46, F = ["#4A5AA4", "#435298", "#5364B0", "#4C5AA8", "#5A62B4"];
  for (let j = Math.floor(m.A.y0 / H) - 1; j <= m.A.y1 / H; j++) {
    const r = wuerfel(S * 97 + j); let x = -960 + r() * 60; for (let k = 0; x < 2560; k++) {
      const b = 48 + r() * 50, v = r(), q = r(), u = r(), y = j * H, mx = x + b / 2, my = y + H / 2; x += b; if (!sichtbar(m, mx, my, 70)) continue;
      const n = fbm(mx / 300 + 3, my / 220, S, 3), mitte = 1 - Math.min(1, Math.hypot((mx - 800) / 1050, (my - 450) / 680)), f = shade(F[Math.floor(v * F.length)], (n - 0.46) * 0.7 + mitte * 0.14 + (q - 0.5) * 0.1 - dunkel(mx, my) * 0.5);
      rrundeck(c, mx - b / 2 + 1.4, y + 1.4, b - 2.8, H - 2.8, 5); const g = c.createLinearGradient(mx - b / 2, y, mx + b / 2, y + H); g.addColorStop(0, shade(f, 0.13)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.13)); c.fillStyle = g; c.fill(); if (!m.fein) continue;
      c.fillStyle = "rgba(255,255,255,0.13)"; c.fillRect(mx - b / 2 + 5, y + 2.6, b - 10, 1.9); c.fillStyle = "rgba(8,8,34,0.26)"; c.fillRect(mx - b / 2 + 5, y + H - 4.6, b - 10, 2);
      if (u > 0.8) { const X = mx + (q - 0.5) * b * 0.4; linie(c, [[X, y + 3], [X + (v - 0.5) * 16, y + H * 0.4], [X + (q - 0.5) * 20, y + H * 0.66]], "rgba(10,10,40,0.4)", 1.5); } else if (u < 0.12 && wegAbstand(rt, mx, my) > 50) for (let i = 0; i < 5; i++) { oval(c, mx + (wuerfel(j * 7 + k + i * 3)() - 0.5) * b * 0.8, my + (wuerfel(j * 5 + k * 3 + i)() - 0.5) * H * 0.7, 3.4, 2, i); c.fillStyle = alpha("#FF9EC8", 0.75); c.fill(); }
    }
  }
}
export function lampion(c: Ctx, x: number, y: number, r: number, f: string, lang = false): void {
  const h = lang ? r * 1.36 : r * 0.94; schein(c, x, y, r * 3, WARM, 0.5); const g = c.createRadialGradient(x, y + h * 0.1, r * 0.1, x, y, r * 1.25); g.addColorStop(0, "#FFF3B8"); g.addColorStop(0.4, shade(f, 0.34)); g.addColorStop(1, shade(f, -0.14)); kreis(c, x, y, r, g, 1.9, K, h); for (const q of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(x, y, Math.abs(q) * r * 1.1 + 0.4, h, 0, q < 0 ? 1.571 : -1.571, q < 0 ? 4.712 : 1.571); c.strokeStyle = alpha(shade(f, -0.5), 0.5); c.lineWidth = 1.2; c.stroke(); }
  for (const s of [-1, 1]) kasten(c, x - r * 0.42, y + s * h * 0.96 - 1.6, r * 0.84, 3.2, GOLD, 1.3); linie(c, [[x, y + h + 1], [x, y + h + r * 0.6]], GOLD, 1.8);
}
/** Lampionketten zwischen schlanken Masten, oben und unten am Platz. */
export const KETTEN: Pkt[][] = [[[190, 96], [420, 96], [650, 92], [880, 94], [1110, 92], [1340, 96]], [[450, 838], [690, 846]], [[1120, 868], [1330, 872], [1540, 862]]];
function ketten(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c; for (const [k, L] of KETTEN.entries()) {
    for (const [x, y] of L) { if (!sichtbar(m, x, y, 90)) continue; bodenSchatten(c, x + 4, y + 3, 17, 7, 0.5, TIEF); kasten(c, x - 2.8, y - 62, 5.6, 64, walze(c, x - 3, x + 3, "#A8604A"), 1.8); kreis(c, x, y - 63, 4.6, GOLD, 1.8); }
    for (let i = 0; i + 1 < L.length; i++) { const [ax, ay] = L[i], [bx, by] = L[i + 1]; if (!sichtbar(m, (ax + bx) / 2, ay, 190)) continue; const an = (t: number): Pkt => [ax + (bx - ax) * t, ay - 60 + (by - ay) * t + 88 * t * (1 - t)]; c.beginPath(); for (let j = 0; j <= 16; j++) { const [x, y] = an(j / 16); if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = "#D8B88A"; c.lineWidth = 1.1; c.stroke(); for (let j = 1; j < 6; j++) { const [x, y] = an(j / 6); lampion(c, x, y + 12, 9 + (j % 2) * 2, TUCH[(i * 2 + j + k * 3) % 5], j % 3 === 0); } }
  } void def; void rt;
}
export function teppich(c: Ctx, x: number, y: number, b: number, h: number, r: () => number): void {
  const f = TUCH[Math.floor(r() * 5)], g = TUCH[Math.floor(r() * 5)]; c.save(); c.translate(x, y); c.rotate((r() - 0.5) * 0.7); kasten(c, -b + 2, -h + 4, b * 2, h * 2, "rgba(8,8,30,0.4)", 0); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) linie(c, [[s * b, -h + 3 + i * (h * 0.235)], [s * (b + 6), -h + 3 + i * (h * 0.235)]], "#FFE9B8", 1.6); kasten(c, -b, -h, b * 2, h * 2, senk(c, -h, h, f, 0.1, 0.16), 2); kasten(c, -b + 4, -h + 4, b * 2 - 8, h * 2 - 8, "rgba(0,0,0,0)", 2.4, GOLD); fuell(c, [[-b * 0.62, 0], [0, -h * 0.66], [b * 0.62, 0], [0, h * 0.66]], g === f ? GOLD : g, 1.6, GOLD); fuell(c, [[-b * 0.28, 0], [0, -h * 0.3], [b * 0.28, 0], [0, h * 0.3]], "#FFE9B8", 1.2, shade(f, -0.4)); for (const a of [-1, 1]) for (const d of [-1, 1]) kreis(c, a * b * 0.7, d * h * 0.55, 3, GOLD); c.restore();
}
/** Waren im Korb: runde Früchte in einer Schale. */
function ware(c: Ctx, x: number, y: number, r: number, f: string, rnd: () => number): void { for (const [a, b] of [[-0.55, 0], [0.1, 0.1], [0.62, 0], [-0.2, -0.5], [0.36, -0.46]] as const) { kreis(c, x + a * r, y + b * r, r * 0.42, shade(f, (rnd() - 0.4) * 0.3), 1.3); kreis(c, x + a * r - r * 0.12, y + b * r - r * 0.14, r * 0.1, "rgba(255,255,255,0.7)"); } }
const OBST = ["#FF7A2E", "#E2483E", "#FFD23F", "#8ED04A", "#C45AE0"];
function korb(c: Ctx, x: number, y: number, r: number, rnd: () => number, f: string): void { ware(c, x, y - r * 0.44, r, f, rnd); fuell(c, [[x - r, y - r * 0.4], [x + r, y - r * 0.4], [x + r * 0.76, y + r * 0.5], [x - r * 0.76, y + r * 0.5]], senk(c, y - r * 0.4, y + r * 0.5, "#C48A4A", 0.16, 0.3), 1.9); for (let i = 1; i < 3; i++) linie(c, [[x - r * 0.92, y - r * 0.4 + i * r * 0.3], [x + r * 0.92, y - r * 0.4 + i * r * 0.3]], "rgba(70,36,10,0.55)", 1.3); for (let i = -2; i <= 2; i++) linie(c, [[x + i * r * 0.36, y - r * 0.36], [x + i * r * 0.3, y + r * 0.46]], "rgba(70,36,10,0.4)", 1.2); }
function koerbe(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 4, y + 9, 38, 13, 0.5, TIEF); korb(c, x - 14, y, 15, r, OBST[Math.floor(r() * 5)]); korb(c, x + 16, y + 6, 13, r, OBST[Math.floor(r() * 5)]); }
function bodenlicht(c: Ctx, x: number, y: number, r: () => number): void { schein(c, x, y, 62, WARM, 0.4); bodenSchatten(c, x + 3, y + 10, 24, 9, 0.45, TIEF); for (const [a, b, g] of [[-9, 4, 8], [9, 0, 10]] as const) lampion(c, x + a, y + b - 4, g, TUCH[Math.floor(r() * 5)], r() > 0.5); }
export function krug(c: Ctx, x: number, y: number, r: () => number, s = 1): void { const f = ["#C8603C", "#3F7FB8", "#D8A24A"][Math.floor(r() * 3)]; bodenSchatten(c, x + 4, y + 8, 25 * s, 10, 0.5, TIEF); c.save(); c.translate(x, y); c.scale(s, s); weich(c, [[-6, -24], [-12, -12], [-13, 0], [-7, 11], [7, 11], [13, 0], [12, -12], [6, -24]]); c.fillStyle = walze(c, -13, 13, f); c.fill(); c.strokeStyle = K; c.lineWidth = 2; c.stroke(); linie(c, [[-12, -7], [-6, -3], [0, -7], [6, -3], [12, -7]], "#FFF1C8", 1.9); linie(c, [[-12, 2], [12, 2]], shade(f, 0.4), 1.7); kreis(c, 0, -24, 7.6, shade(f, 0.2), 2, K, 3.4); kreis(c, 0, -24, 4.4, "#241A2E", 0, K, 1.9); c.restore(); }
function katze(c: Ctx, x: number, y: number, r: () => number): void { const f = ["#F0A04A", "#5A5470", "#F2E8E0"][Math.floor(r() * 3)], K2 = shade(f, -0.72); bodenSchatten(c, x + 3, y + 8, 25, 9, 0.5, TIEF); weich(c, [[-17, 4], [-13, -7], [2, -11], [15, -5], [17, 5], [6, 10], [-10, 10]].map(([a, b]) => [x + a, y + b] as Pkt)); c.fillStyle = senk(c, y - 11, y + 10, f, 0.14, 0.24); c.fill(); c.strokeStyle = K2; c.lineWidth = 2; c.stroke(); for (const a of [-2, 4, 10]) linie(c, [[x + a, y - 9], [x + a + 1.4, y - 3]], alpha(K2, 0.5), 1.8); c.beginPath(); c.moveTo(x + 15, y + 2); c.quadraticCurveTo(x + 12, y + 14, x - 6, y + 10); c.lineWidth = 6; c.stroke(); c.strokeStyle = f; c.lineWidth = 3; c.stroke(); for (const s of [-1, 1]) fuell(c, [[x - 12 + s * 7, y - 4], [x - 12 + s * 7.4, y - 13], [x - 12 + s * 1.4, y - 8]], f, 1.6, K2); kreis(c, x - 12, y - 1, 8.4, shade(f, 0.08), 1.9, K2, 7.2); for (const s of [-1, 1]) { c.beginPath(); c.arc(x - 12 + s * 3.4, y - 2, 1.9, 0.2, 2.9); c.strokeStyle = K2; c.lineWidth = 1.3; c.stroke(); } kreis(c, x - 12, y + 1.4, 1.1, "#FF8FA8"); }
function blumenkuebel(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 4, y + 9, 28, 10, 0.5, TIEF); zylinder(c, x, y + 8, 13, 13, "#8E5AD8", { ringe: [0.5], ring: GOLD, oben: "#3A2434" }); for (let i = 0; i < 9; i++) kreis(c, x + (r() - 0.5) * 26, y - 9 - r() * 15, 6.4, ["#2F8C50", "#45A85C", "#1C6E48"][i % 3], 1.2); for (let i = 0; i < 6; i++) { const X = x + (r() - 0.5) * 26, Y = y - 11 - r() * 14; kreis(c, X, Y, 3.6, ["#FF8FC0", "#FFFFFF"][i % 2], 1.1); kreis(c, X, Y, 1.3, "#FFD23F"); } }

/** Gestreiftes Vordach mit Bogenkante; (x, y) = Mitte der Oberkante. */
export function vordach(c: Ctx, x: number, y: number, b: number, h: number, f: string, n = 6): void {
  const o = b * 0.86; for (let i = 0; i < n; i++) { const a0 = i / n - 0.5, a1 = (i + 1) / n - 0.5, F = i % 2 ? "#FFF4DC" : f, x0 = x + a0 * b, x1 = x + a1 * b; c.beginPath(); c.moveTo(x + a0 * o, y); c.lineTo(x + a1 * o, y); c.lineTo(x1, y + h); c.quadraticCurveTo((x0 + x1) / 2, y + h + (b / n) * 0.66, x0, y + h); c.closePath(); c.fillStyle = senk(c, y, y + h + 6, F, 0.12, 0.22); c.fill(); c.strokeStyle = K; c.lineWidth = 1.9; c.stroke(); } linie(c, [[x - b / 2, y + h], [x + b / 2, y + h]], "rgba(30,10,30,0.4)", 1.8); kasten(c, x - o / 2 - 2, y - 4, o + 4, 6, GOLD, 1.9);
}
/** Marktstand mit Tuch, Theke und Auslage; (x, y) = Mitte unten, b = Breite. */
export function stand(c: Ctx, x: number, y: number, b: number, h: number, f: string, r: () => number, licht = true): void {
  bodenSchatten(c, x + 6, y + 2, b * 1.24, b * 0.3, 0.6, TIEF); kasten(c, x - b * 0.44, y - h * 0.8, b * 0.88, h * 0.6, "#3A2434", 2); if (licht) schein(c, x, y - h * 0.5, b * 0.5, WARM, 0.8); for (let i = 0; i < 4; i++) krugklein(c, x - b * 0.3 + i * b * 0.2, y - h * 0.46, b * 0.045, TUCH[(i + Math.floor(r() * 5)) % 5]); for (const s of [-1, 1]) kasten(c, x + s * b * 0.45 - 3, y - h * 0.84, 6, h * 0.84, walze(c, x + s * b * 0.45 - 3, x + s * b * 0.45 + 3, "#A8604A"), 1.8);
  kasten(c, x - b * 0.5, y - h * 0.34, b, h * 0.32, senk(c, y - h * 0.34, y, "#B0713E", 0.18, 0.26), 2.2); for (let i = 1; i < 6; i++) linie(c, [[x - b * 0.5 + (i * b) / 6, y - h * 0.3], [x - b * 0.5 + (i * b) / 6, y - h * 0.04]], "rgba(60,28,10,0.55)", 1.4); kasten(c, x - b * 0.54, y - h * 0.4, b * 1.08, h * 0.08, senk(c, y - h * 0.4, y - h * 0.32, "#D89A5C", 0.2, 0.2), 2);
  for (let i = 0; i < 4; i++) { const X = x - b * 0.37 + i * b * 0.247; kasten(c, X - b * 0.1, y - h * 0.44, b * 0.2, h * 0.08, "#8A5630", 1.5); ware(c, X, y - h * 0.47, b * 0.085, OBST[Math.floor(r() * 5)], r); } vordach(c, x, y - h, b * 1.16, h * 0.3, f, 7); if (licht) for (const s of [-1, 1]) lampion(c, x + s * b * 0.5, y - h * 0.5, b * 0.068, ROT);
}
const krugklein = (c: Ctx, x: number, y: number, r: number, f: string): void => { kreis(c, x, y, r, f, 1.3, K, r * 1.3); kasten(c, x - r * 0.4, y - r * 2, r * 0.8, r * 0.8, shade(f, 0.2), 1.1); };
function basar(m: Maler, x: number, y: number): void { const c = m.c, r = wuerfel(37); for (const [a, f] of [[-78, TUCH[1]], [78, TUCH[2]], [0, ROT]] as const) stand(c, x + a, y + (a ? 40 : 50), 74, a ? 84 : 92, f, r); korb(c, x - 40, y + 52, 10, r, OBST[2]); korb(c, x + 40, y + 53, 10, r, OBST[0]); krug(c, x + 116, y + 40, r, 0.8); krug(c, x - 118, y + 40, r, 0.8); }

/** Dreistöckige Pagode mit geschwungenen Dächern; Licht hinter Papierfenstern. */
function pagode(m: Maler, x: number, y: number): void {
  const c = m.c, D = "#1F9E94", W = "#C23A34"; c.save(); c.translate(x, y); schein(c, 0, 10, 190, WARM, 0.34); bodenSchatten(c, 10, 92, 260, 54, 0.65, TIEF); kasten(c, -118, 74, 236, 18, senk(c, 74, 92, "#8E8AB8", 0.2, 0.3), 2.6); kasten(c, -100, 62, 200, 13, senk(c, 62, 75, "#A8A4CE", 0.2, 0.24), 2.4); for (let i = 0; i < 3; i++) kasten(c, -30 - i * 3, 64 + i * 9, 60 + i * 6, 10, senk(c, 64 + i * 9, 74 + i * 9, "#C2BEDE", 0.1, 0.2), 1.9);
  const dach = (Y: number, b: number, h: number) => { fuell(c, [[-b * 0.86, Y + 3], [b * 0.86, Y + 3], [b * 0.8, Y + 9], [-b * 0.8, Y + 9]], "#7A2424", 2); c.beginPath(); c.moveTo(-b, Y - 10); c.quadraticCurveTo(-b * 0.72, Y + 5, -b * 0.5, Y + 5); c.lineTo(b * 0.5, Y + 5); c.quadraticCurveTo(b * 0.72, Y + 5, b, Y - 10); c.quadraticCurveTo(b * 0.62, Y - 12, b * 0.44, Y - h); c.lineTo(-b * 0.44, Y - h); c.quadraticCurveTo(-b * 0.62, Y - 12, -b, Y - 10); c.closePath(); c.fillStyle = senk(c, Y - h, Y + 6, D, 0.26, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 2.8; c.stroke(); c.save(); c.clip(); for (let i = -9; i <= 9; i++) { c.beginPath(); c.moveTo((i / 9) * b * 0.42, Y - h); c.quadraticCurveTo((i / 9) * b * 0.56, Y - 12, (i / 9) * b * 0.9, Y + 6); c.strokeStyle = "rgba(4,50,56,0.5)"; c.lineWidth = 1.9; c.stroke(); } c.restore(); c.beginPath(); c.moveTo(-b, Y - 9); c.quadraticCurveTo(-b * 0.72, Y + 5, -b * 0.5, Y + 5); c.lineTo(b * 0.5, Y + 5); c.quadraticCurveTo(b * 0.72, Y + 5, b, Y - 9); c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke(); kasten(c, -b * 0.46, Y - h - 4, b * 0.92, 6, GOLD, 1.9); for (const s of [-1, 1]) { kreis(c, s * b, Y - 11, 3.8, GOLD, 1.7); lampion(c, s * b * 0.9, Y + 15, 7.4, ROT); } };
  const stock = (Y: number, b: number, h: number, n: number) => { kasten(c, -b, Y - h, b * 2, h, senk(c, Y - h, Y, W, 0.1, 0.26), 2.6); for (let i = 0; i < n; i++) { const w = (b * 2) / n, X = -b + i * w; if (n > 3 && i === (n - 1) / 2) continue; fenster(c, X + w * 0.16, Y - h * 0.78, w * 0.68, h * 0.58, "#7A2424", true, WARM); } for (let i = 0; i <= n; i++) kasten(c, -b + (i * b * 2) / n - 3, Y - h, 6, h, walze(c, -b + (i * b * 2) / n - 3, -b + (i * b * 2) / n + 3, "#E8584A"), 1.6); };
  stock(63, 82, 58, 5); fuell(c, [[-14, 62], [-14, 24], [14, 24], [14, 62]], "#5A1E1E", 2.4); linie(c, [[0, 25], [0, 62]], K, 1.8); for (const s of [-1, 1]) kreis(c, s * 4, 44, 2.3, GOLD, 1); dach(4, 118, 28); stock(-26, 56, 34, 4); dach(-60, 90, 24); stock(-84, 34, 28, 3); dach(-112, 64, 30); zylinder(c, 0, -146, 5, 20, GOLD, {}); kreis(c, 0, -170, 6.4, GOLD, 2); schein(c, 0, -170, 26, "#FFE36E", 0.6); c.restore();
}
/** Wassermitte des Brunnens, relativ zur Dekoposition. */
export const BRUNNEN: Pkt = [0, 6];
function brunnen(m: Maler, x: number, y: number): void {
  const c = m.c, ST = "#A8A4CE"; bodenSchatten(c, x + 6, y + 22, 128, 56, 0.6, TIEF); kreis(c, x, y + 16, 58, shade(ST, -0.42), 2.8, K, 34); kreis(c, x, y + 6, 58, senk(c, y - 28, y + 40, ST, 0.28, 0.12), 2.8, K, 34); for (let i = 0; i < 16; i++) { const a = i * 0.3927; linie(c, [[x + Math.cos(a) * 47, y + 6 + Math.sin(a) * 26], [x + Math.cos(a) * 58, y + 6 + Math.sin(a) * 34]], "rgba(30,24,70,0.5)", 1.7); }
  const g = c.createRadialGradient(x, y + 4, 4, x, y + 6, 48); g.addColorStop(0, "#D6FFF8"); g.addColorStop(0.4, "#3FD8D8"); g.addColorStop(1, "#1A6EB8"); kreis(c, x, y + 6, 47, g, 2.4, K, 26); schein(c, x, y + 6, 66, "#4FF0E0", 0.34); for (const [a, b, q] of [[0, 0, 0.8], [2, 1, 0.56]] as const) { oval(c, x + a, y + 6 + b, 47 * q, 26 * q); c.strokeStyle = "rgba(255,255,255,0.5)"; c.lineWidth = 1.6; c.stroke(); }
  zylinder(c, x, y + 8, 7, 28, ST, {}); kreis(c, x, y - 20, 22, senk(c, y - 28, y - 12, ST, 0.3, 0.2), 2.4, K, 9); kreis(c, x, y - 21.5, 17, "#8FF5EC", 1.6, K, 6); for (const s of [-1, 1]) for (const [q, w] of [[1, 3.4], [0.6, 2.4]] as const) { c.beginPath(); c.moveTo(x + s * 3, y - 34); c.quadraticCurveTo(x + s * 26 * q, y - 48 * q, x + s * 33 * q, y + 4); c.strokeStyle = alpha("#D6FFF8", 0.8); c.lineWidth = w; c.lineCap = "round"; c.stroke(); } zylinder(c, x, y - 21, 4, 12, GOLD, {}); kreis(c, x, y - 36, 5, "#FFFFFF"); schein(c, x, y - 36, 20, "#D6FFF8", 0.7);
}
/** Haus mit warmen Fenstern, Balkon und Kuppel, Giebel oder Flachdach; (x, y) = Mitte unten. */
export function nachthaus(c: Ctx, x: number, y: number, b: number, h: number, v: number, fein: boolean): void {
  const W = ["#8A6AB8", "#5F7AC8", "#B8688A", "#6F8AB0", "#9A7AC8"][v % 5], D = ["#3F4FA8", "#C8553D", "#2F8F8A", "#8E3F78", "#D8943C"][v % 5], r = wuerfel(v * 41 + 3); bodenSchatten(c, x + 8, y, b * 1.24, b * 0.3, 0.6, TIEF);
  kasten(c, x - b * 0.42, y - h, b * 0.84, h, senk(c, y - h, y, W, 0.16, 0.26), 2.6); if (fein) for (let i = 0; i < 9; i++) { const X = x + (r() - 0.5) * b * 0.66, Y = y - r() * h * 0.92; kasten(c, X, Y, 11, 5, alpha("#FFFFFF", 0.12), 0); }
  for (const Y of [0.93, 0.5]) for (const X of [-0.27, 0, 0.27]) { if (Y === 0.5 && X === 0) continue; fenster(c, x + X * b - b * 0.085, y - Y * h + 4, b * 0.17, h * 0.24, shade(D, -0.1), r() > 0.14, WARM); } kasten(c, x - b * 0.45, y - h * 0.6, b * 0.9, 5, GOLD, 1.6);
  c.beginPath(); c.moveTo(x - b * 0.1, y); c.lineTo(x - b * 0.1, y - h * 0.32); c.quadraticCurveTo(x, y - h * 0.48, x + b * 0.1, y - h * 0.32); c.lineTo(x + b * 0.1, y); c.closePath(); c.fillStyle = senk(c, y - h * 0.4, y, shade(D, 0.06), 0.2, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); kreis(c, x + b * 0.05, y - h * 0.16, 1.9, GOLD);
  if (v % 3 === 0) { c.beginPath(); c.moveTo(x - b * 0.34, y - h); c.bezierCurveTo(x - b * 0.5, y - h - b * 0.36, x - b * 0.08, y - h - b * 0.42, x, y - h - b * 0.62); c.bezierCurveTo(x + b * 0.08, y - h - b * 0.42, x + b * 0.5, y - h - b * 0.36, x + b * 0.34, y - h); c.closePath(); c.fillStyle = walze(c, x - b * 0.4, x + b * 0.4, D, 0.4, 0.4); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); for (const q of [-0.5, 0, 0.5]) { c.beginPath(); c.moveTo(x + q * b * 0.5, y - h); c.quadraticCurveTo(x + q * b * 0.7, y - h - b * 0.3, x, y - h - b * 0.56); c.strokeStyle = alpha("#0C0C28", 0.35); c.lineWidth = 1.7; c.stroke(); } kreis(c, x, y - h - b * 0.64, 4.4, GOLD, 1.8); kasten(c, x - b * 0.46, y - h - 4, b * 0.92, 8, GOLD, 2); }
  else if (v % 3 === 1) { fuell(c, [[x - b * 0.54, y - h + 4], [x - b * 0.36, y - h - b * 0.34], [x + b * 0.36, y - h - b * 0.34], [x + b * 0.54, y - h + 4]], senk(c, y - h - b * 0.34, y - h, D, 0.24, 0.26), 2.6); for (let j = 1; j < 4; j++) { const t = j / 4; linie(c, [[x - b * (0.36 + 0.18 * t), y - h - b * 0.34 * (1 - t) + 3 * t], [x + b * (0.36 + 0.18 * t), y - h - b * 0.34 * (1 - t) + 3 * t]], "rgba(10,8,36,0.4)", 1.9); } kasten(c, x + b * 0.16, y - h - b * 0.5, 13, b * 0.24, senk(c, y - h - b * 0.5, y - h - b * 0.26, W, 0.1, 0.3), 2); }
  else { kasten(c, x - b * 0.48, y - h - 9, b * 0.96, 11, senk(c, y - h - 9, y - h + 2, shade(W, 0.14), 0.2, 0.2), 2.3); for (let i = 0; i < 5; i++) kasten(c, x - b * 0.46 + i * b * 0.21, y - h - 18, b * 0.1, 10, shade(W, 0.1), 1.8); vordach(c, x, y - h * 0.62, b * 0.94, h * 0.13, D, 7); }
  for (const s of [-1, 1]) lampion(c, x + s * b * 0.36, y - h * 0.4, b * 0.056, s < 0 ? ROT : "#F08A2E"); void bretter;
}
export const NACHTTIEF = TIEF; export { ortSeed };

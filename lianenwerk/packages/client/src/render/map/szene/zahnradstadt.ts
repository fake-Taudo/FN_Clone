// Karte „Zahnradstadt“: Messing- und Kupferplatten, Kopfsteinpflaster, Förderbänder, Uhrturm, drehende Räder in Gruben.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fenster, fuell, kasten, kreis, lampe, linie, niete, quader, rohr, senk, walze, zahnrad, zylinder } from "./bau";
import { freieStellen, maleTore, schattenKarte, stelleZufall } from "./bewuchs";
import { metallboden } from "./boden2";
import { alpha, bodenSchatten, ortSeed, oval, schein, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";
import { abschnitte, laufband, pflaster, wegweiser } from "./wege2";

export const MESSING = "#D9A441", KUPFER = "#C8703C";
export const RADFARBE = [MESSING, KUPFER, "#A9B4C2"];

export const ZAHNRADTOR = (m: Maler, x: number, y: number, z: number, i: number): void => haus(m, x, y + 40, 78 + z * 24, 70 + z * 30, i);

export function maleZahnradstadt(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 131;
  metallboden(m, rt, { platte: ["#C28A52", "#B57C48", "#CC9A5E", "#A8703F", "#8FA294", "#C28A52"], fuge: "#5A3420", licht: "#FFC45A", warm: "#A8573A", niete: "#F0D08C" }, S, schattenKarte(def, rt, 0.42), 100, 0.3);
  intarsien(m, def, rt, S);
  pflaster(m, rt, { steine: ["#C9CBD2", "#B7BBC6", "#D6D5D4", "#A9AFBD"], fuge: "#6A6470", rand: "#8A6A4A", schatten: "#2A1810" }, S);
  for (const { p, s } of abschnitte(def, rt, "laufband")) laufband(m, p, s.von, s.bis, s.tempo && s.tempo > 0 ? "#5E9A4E" : "#C8553D");
  for (const p of freieStellen(def, rt, S + 1, 26, 150, 70)) { const r = stelleZufall(p); if (!sichtbar(m, p[0], p[1], 60)) continue; const w = r(); if (w < 0.5) schrauben(c, p[0], p[1], r); else if (w < 0.8) zahnrad(c, p[0], p[1], 14 + r() * 9, 9 + Math.floor(r() * 4), RADFARBE[Math.floor(r() * 3)], { dreh: r(), dick: 4 }); else federrolle(c, p[0], p[1], 14, r); }
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "uhrturm") uhrturm(m, x, y); else if (d.typ === "zahnradgrube") grube(m, x, y, d.groesse * 25); }
  laternen(m, def, rt);
  wegweiser(m, def, rt, "#7A4A2C", "#4E8FA0");
  haeuserzeile(m, rt, S);
  maleTore(m, rt, ZAHNRADTOR);
}
/** In den Boden eingelassene Zahnradringe aus hellem Messing. */
function intarsien(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c; void def;
  for (const [x, y, R] of [[600, 470, 70], [1130, 610, 84], [1040, 330, 60], [330, 680, 58], [1300, 300, 54]] as const) {
    if (!sichtbar(m, x, y, R + 30)) continue; const n = Math.round(R / 5.4); c.save(); c.beginPath(); for (let i = 0; i < n; i++) for (const [q, d] of [[-0.3, 0], [-0.18, 11], [0.18, 11], [0.3, 0]] as const) { const a = ((i + q) / n) * 6.2832; c.lineTo(x + Math.cos(a) * (R + d), y + Math.sin(a) * (R + d)); } c.closePath(); c.fillStyle = alpha("#FFD98A", 0.24); c.fill(); c.strokeStyle = alpha("#5A3010", 0.55); c.lineWidth = 2.2; c.stroke();
    for (const q of [0.8, 0.46]) { oval(c, x, y, R * q, R * q); c.strokeStyle = alpha("#5A3010", 0.45); c.lineWidth = 3; c.stroke(); oval(c, x - 0.8, y - 1, R * q, R * q); c.strokeStyle = alpha("#FFE9B8", 0.45); c.lineWidth = 1.3; c.stroke(); } for (let i = 0; i < 6; i++) { const a = i * 1.047; linie(c, [[x + Math.cos(a) * R * 0.46, y + Math.sin(a) * R * 0.46], [x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8]], alpha("#5A3010", 0.4), 5); } c.restore();
  }
  void rt; void S;
}
function schrauben(c: Ctx, x: number, y: number, r: () => number): void {
  for (let i = 0; i < 4; i++) { const X = x + (r() - 0.5) * 46, Y = y + (r() - 0.5) * 30, R = 4 + r() * 3.4, a = r() * 6.28, f = RADFARBE[Math.floor(r() * 3)]; const P: Pkt[] = Array.from({ length: 6 }, (_, k) => [X + Math.cos(a + k * 1.047) * R, Y + Math.sin(a + k * 1.047) * R] as Pkt); fuell(c, P.map(([u, v]) => [u + 0.6, v + 2.2] as Pkt), "rgba(30,14,6,0.7)", 0); fuell(c, P, shade(f, 0.14), 1.5); kreis(c, X, Y, R * 0.42, shade(f, -0.5), 1); if (i % 2) { const b = a + 1; linie(c, [[X, Y], [X + Math.cos(b) * 15, Y + Math.sin(b) * 11]], K, 5.4); linie(c, [[X, Y], [X + Math.cos(b) * 15, Y + Math.sin(b) * 11]], shade(f, -0.05), 3); } }
}
function federrolle(c: Ctx, x: number, y: number, r: number, rnd: () => number): void { bodenSchatten(c, x + 4, y + r * 0.6, r * 1.5, r * 0.6, 0.5); const f = rnd() > 0.5 ? KUPFER : "#A9B4C2"; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(x - r + i * r * 0.5, y, r * 0.34, r * 0.72, 0, 0, 6.29); c.strokeStyle = K; c.lineWidth = 5.4; c.stroke(); c.strokeStyle = f; c.lineWidth = 3.2; c.stroke(); c.strokeStyle = shade(f, 0.5); c.lineWidth = 1; c.stroke(); } }

/** Messinglaternen am Wegrand. */
function laternen(m: Maler, def: MapDef, rt: MapRuntime): void {
  for (const p of rt.paths) for (let s = 5; s < p.length - 3; s += 8.5) { const t = [0, 0, 0]; p.sample(s, t); const q = Math.cos(t[2]), o = (Math.abs(q) < 0.35 ? (p.id === "w1" ? 1 : -1) : -Math.sign(q)) * 60, x = t[0] * CELL - Math.sin(t[2]) * o, y = t[1] * CELL + Math.cos(t[2]) * o; if (wegAbstand(rt, x, y) < 52 || rt.isBlocked(x / CELL, y / CELL) || def.hindernisse.some((h) => Math.hypot(h.position[0] * CELL - x, h.position[1] * CELL - y) < h.radius * CELL + 22) || Math.hypot(def.herzbaum![0] * CELL - x, def.herzbaum![1] * CELL - y) < 120 || !sichtbar(m, x, y, 80)) continue; laterne(m.c, x, y, MESSING, "#FFC45A"); }
}
export function laterne(c: Ctx, x: number, y: number, f: string, licht: string, h = 58): void {
  bodenSchatten(c, x + 6, y + 2, 20, 7, 0.5); schein(c, x, y + 2, 46, licht, 0.35); kreis(c, x, y, 8, shade(f, -0.2), 2, K, 4.6); kasten(c, x - 2.6, y - h + 8, 5.2, h - 8, walze(c, x - 3, x + 3, f), 1.8); schein(c, x, y - h, 34, licht, 0.6); fuell(c, [[x - 6, y - h + 9], [x - 8.4, y - h - 6], [x + 8.4, y - h - 6], [x + 6, y - h + 9]], "#FFF1BE", 2); schein(c, x, y - h + 1, 10, licht, 0.95); fuell(c, [[x - 10.6, y - h - 5], [x, y - h - 16], [x + 10.6, y - h - 5]], senk(c, y - h - 16, y - h - 5, f, 0.3, 0.3), 2); kreis(c, x, y - h - 17, 2.6, shade(f, 0.3), 1.4);
}

/** Nabe und Größe der Räder am Uhrturm, relativ zur Mitte: [x, y, r, Zähne, Drehsinn, Farbe]. */
export const TURMRAEDER: [number, number, number, number, number, number][] = [[-82, 14, 31, 12, 1, 0], [-46, 50, 20, 8, -1.5, 1], [84, 26, 27, 11, -1, 2]];
export const UHR: Pkt = [0, -66], SCHLOTE: Pkt[] = [[-92, -92], [96, -80]];
/** Uhrturm-Werkstatt aus Ziegeln und Kupferblech. */
function uhrturm(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(5), Z = "#B4583C";
  c.save(); c.translate(x, y); bodenSchatten(c, 12, 104, 210, 46, 0.6, "#2A1408");
  for (const [X, H] of [[-92, 150], [96, 140]] as const) { zylinder(c, X, 62, 13, H + (X < 0 ? 0 : -8), KUPFER, { ringe: [0.5, 0.92], ring: MESSING }); }
  // Flügel links und rechts
  for (const s of [-1, 1]) { const X0 = s < 0 ? -122 : 42; ziegel(c, X0, -4, 80, 108, Z, r, m.fein); fuell(c, [[X0 - 8, -2], [X0 + 12, -34], [X0 + 68, -34], [X0 + 88, -2]], senk(c, -34, -2, "#3F7F86", 0.24, 0.24), 2.8); for (let i = 1; i < 6; i++) linie(c, [[X0 - 8 + i * 16, -3], [X0 + 12 + i * 9.4, -33]], "rgba(10,40,46,0.5)", 1.8); kasten(c, X0 - 9, -5, 98, 7, senk(c, -5, 2, MESSING, 0.3, 0.3), 2); }
  // Turm
  ziegel(c, -44, -112, 88, 216, shade(Z, 0.06), r, m.fein); for (const X of [-47, 39]) kasten(c, X, -112, 8, 216, walze(c, X, X + 8, KUPFER), 2.2); kasten(c, -54, -122, 108, 13, senk(c, -122, -109, MESSING, 0.34, 0.3), 2.8); for (let i = -5; i <= 5; i++) niete(c, i * 9.4, -115.5, 1.9, "#FFE9B0");
  fuell(c, [[-50, -122], [-30, -170], [30, -170], [50, -122]], senk(c, -170, -122, "#3F7F86", 0.3, 0.24), 3); for (let i = -2; i <= 2; i++) linie(c, [[i * 19, -123], [i * 11, -169]], "rgba(10,40,46,0.5)", 2); fuell(c, [[-14, -170], [0, -198], [14, -170]], senk(c, -198, -170, MESSING, 0.3, 0.2), 2.4); kreis(c, 0, -200, 4.6, "#FFE9B0", 2);
  // Zifferblatt
  kreis(c, UHR[0], UHR[1], 36, senk(c, -102, -30, MESSING, 0.4, 0.35), 3); kreis(c, UHR[0], UHR[1], 28, "#FFF6DC", 2.4); schein(c, UHR[0], UHR[1], 32, "#FFD98A", 0.5); for (let i = 0; i < 12; i++) { const a = i * 0.5236; linie(c, [[Math.cos(a) * 21, UHR[1] + Math.sin(a) * 21], [Math.cos(a) * (i % 3 ? 24 : 26), UHR[1] + Math.sin(a) * (i % 3 ? 24 : 26)]], "#4A2C18", i % 3 ? 1.8 : 3); }
  // Tor, Fenster, Lichter
  fuell(c, [[-24, 104], [-24, 54], [-15, 38], [15, 38], [24, 54], [24, 104]], "#4A2C18", 2.8); fuell(c, [[-18, 104], [-18, 56], [-11, 45], [11, 45], [18, 56], [18, 104]], senk(c, 45, 104, "#4E8FA0", 0.2, 0.3), 2); linie(c, [[0, 46], [0, 104]], K, 2); zahnrad(c, 0, 72, 10, 8, MESSING, { dick: 2 }); lampe(c, -31, 50, 4.6, "#FFC45A", 5); lampe(c, 31, 50, 4.6, "#FFC45A", 5); fenster(c, -14, -14, 28, 32, "#7A4A2C", true); fenster(c, 60, 58, 24, 26, "#7A4A2C", true); fenster(c, 92, 58, 24, 26, "#7A4A2C", true); fenster(c, -112, 70, 22, 22, "#7A4A2C", true);
  // Wellenlager für die Räder, Rohre
  for (const [a, b, q] of TURMRAEDER) { kreis(c, a, b, q * 0.8, "rgba(20,8,4,0.55)"); kreis(c, a, b, q * 0.42, shade(KUPFER, -0.4), 2.2); } rohr(c, [[-122, 96], [-136, 96], [-136, 26], [-122, 26]], 10, MESSING, [], false);
  c.restore();
}
/** Ziegelwand mit einzelnen helleren Steinen. */
export function ziegel(c: Ctx, x: number, y: number, w: number, h: number, f: string, r: () => number, fein: boolean): void {
  kasten(c, x, y, w, h, senk(c, y, y + h, f, 0.1, 0.24), 2.8); if (!fein) return; c.save(); c.beginPath(); c.rect(x + 1.5, y + 1.5, w - 3, h - 3); c.clip();
  for (let j = 0; j * 9 < h; j++) { c.fillStyle = "rgba(60,20,10,0.5)"; c.fillRect(x, y + j * 9 + 8, w, 1.4); for (let i = -1; i * 18 < w; i++) { const X = x + i * 18 + (j % 2) * 9; c.fillRect(X, y + j * 9, 1.4, 8); const v = r(); if (v > 0.6) { c.fillStyle = alpha(v > 0.8 ? "#FFD2A8" : "#4A1810", 0.22); c.fillRect(X + 1.6, y + j * 9 + 0.6, 16, 7.2); c.fillStyle = "rgba(60,20,10,0.5)"; } } } c.restore();
}
/** Offene Grube, in der ein großes Rad läuft (das Rad selbst dreht sich in der Bewegungsebene). */
function grube(m: Maler, x: number, y: number, R: number): void {
  const c = m.c; if (!sichtbar(m, x, y, R + 60)) return; bodenSchatten(c, x + 4, y + 8, R * 2.5, R * 2.3, 0.5, "#2A1408");
  kreis(c, x, y + 5, R * 1.17, "#2A1408", 0); kreis(c, x, y, R * 1.16, senk(c, y - R, y + R, MESSING, 0.3, 0.35), 3.4); kreis(c, x, y, R * 1.03, "#2E1A14", 3); schein(c, x, y, R, "#FF9A3C", 0.5); for (let i = 0; i < 16; i++) { const a = i * 0.3927; niete(c, x + Math.cos(a) * R * 1.095, y + Math.sin(a) * R * 1.095, 2.8, "#FFE9B0"); }
}
/** Haus der Gasse außerhalb des Feldes. */
function haus(m: Maler, x: number, y: number, b: number, h: number, i: number): void {
  const c = m.c, r = wuerfel(ortSeed(x, y)), f = ["#B4583C", "#8C6A5C", "#A8703F"][i % 3], d = ["#3F7F86", "#7A4A5C", "#5C6B8A"][i % 3]; bodenSchatten(c, x + 10, y + 2, b * 1.3, 24, 0.55, "#2A1408");
  ziegel(c, x - b / 2, y - h, b, h, f, r, m.fein); fuell(c, [[x - b / 2 - 9, y - h + 2], [x - b * 0.3, y - h - 38], [x + b * 0.3, y - h - 38], [x + b / 2 + 9, y - h + 2]], senk(c, y - h - 38, y - h, d, 0.24, 0.26), 2.8); for (let k = 1; k < 5; k++) linie(c, [[x - b / 2 - 9 + (k * (b + 18)) / 5, y - h], [x - b * 0.3 + k * b * 0.12, y - h - 37]], "rgba(20,20,30,0.4)", 1.8); kasten(c, x - b / 2 - 10, y - h - 1, b + 20, 7, senk(c, y - h, y - h + 7, MESSING, 0.3, 0.3), 2);
  for (const q of [-0.26, 0.26]) fenster(c, x + b * q - 9, y - h * 0.78, 18, 20, "#7A4A2C", r() > 0.3); kasten(c, x - 11, y - 32, 22, 32, senk(c, y - 32, y, "#4E8FA0", 0.2, 0.2), 2.2); zylinder(c, x + b * 0.26, y - h - 20, 6, 30, KUPFER, { ringe: [0.9], ring: MESSING });
}
function haeuserzeile(m: Maler, rt: MapRuntime, S: number): void {
  const items: [number, number, number][] = []; for (let j = -4; j < 12; j++) for (let i = -6; i < 17; i++) { const r = wuerfel(S * 7 + j * 53 + i), x = i * 128 + r() * 30, y = j * 138 + r() * 24; if (x > -50 && x < 1650 && y > -8 && y < 1000) continue; if (wegAbstand(rt, x, y - 40) < 96 || wegAbstand(rt, x, y) < 80) continue; items.push([x, y, Math.floor(r() * 3)]); }
  items.sort((a, b) => a[1] - b[1]); for (const [x, y, i] of items) if (sichtbar(m, x, y - 60, 130)) haus(m, x, y, 92, 82, i);
}
export { quader };

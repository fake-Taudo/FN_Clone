// Karte „Tannenhof“: Baumreihen auf einem verschneiten Hof, dazwischen schlängelt sich ein geräumter Weg. Jede Tanne steht
// auf einem grünen Fleck und trägt ein Holzschild mit der Runde, in der sie gefällt wird. Oben steht die rote Scheune.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { fuell, kasten, linie, niete, senk, zahnrad } from "./bau";
import { pflanzen } from "./bewuchs";
import { graesBueschel } from "./laub";
import { mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, klecks, oval, rampe, rund, schlagschatten, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { SCHNEETOR, flocke, schichttanne, schneeball, setzeTanne, type Tannenton } from "./schneewald";
import { alle, amWeg, wegBis } from "./wege";

const H = (x: number, y: number): Pkt => [(16 + ((x + 200 - 1102) / 65) * 1.1) * 50, (y / 65) * 50];
const SCHATTEN = "#3E5C94", HOLZ = "#6E3E28", GRAS: [string, string, string] = ["#5E9A1E", "#8AC433", "#C2E65A"];
const GRUPPE: Record<string, { hell: string; dunkel: string }> = { tanneblau: { hell: "#3F8CF0", dunkel: "#1E4EB4" }, tannelila: { hell: "#C04AF0", dunkel: "#6E1E9E" }, tannegruen: { hell: "#4FDC3A", dunkel: "#1E8A24" }, tanneorange: { hell: "#FF9A2E", dunkel: "#BE5A12" }, tannenpaar: { hell: "#3E7E2E", dunkel: "#1E5222" } };
/** Ganz gerade Teile: Mittelachsen der sechs Baumreihen. */
const REIHEN = [3.1, 7.45, 11.8, 16.15, 20.5, 24.85].map((x) => (x + 2.175) * CELL);

export function maleTannenhof(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 401, f = rampe(["#A9C2EA", "#BFD4F2", "#D2E2F7", "#E2EDFA", "#EFF6FD"]);
  farbfeld(m, m.fein ? 10 : 18, (x, y, aus) => f(0.58 + (fbm(x / 260, y / 180, S, 3) - 0.45) * 0.9 + (fbm(x / 46, y / 40, S + 3, 2) - 0.45) * 0.1, aus));
  hof(m, S); wiese(m, S); scheune(m);
  // Schneebeete zwischen den Gassen
  for (const [i, x] of REIHEN.entries()) { const r = wuerfel(S + i), o = i % 2 ? 320 : 214, u = i % 2 ? 905 : 727, P: Pkt[] = []; for (let y = o; y < u; y += 46) P.push([x - 73 + (r() - 0.5) * 5, y]); P.push([x - 62, u + 4], [x, u + 7], [x + 62, u + 4]); for (let y = u - 8; y > o; y -= 46) P.push([x + 73 + (r() - 0.5) * 5, y]); P.push([x + 58, o - 7], [x, o - 10], [x - 58, o - 7]); weich(c, P); const g = c.createLinearGradient(x - 80, 0, x + 80, 0); g.addColorStop(0, "#F4FAFF"); g.addColorStop(0.6, "#E9F3FD"); g.addColorStop(1, "#D9E8F8"); c.fillStyle = g; c.fill(); }
  gasse(m, rt, S);
  for (const o of def.hindernisse) gruenfleck(m, o.position[0] * CELL, o.position[1] * CELL);
  felsen(m);
  // Die Schilder bleiben stehen, auch wenn ihr Baum schon gefallen ist
  for (const o of def.hindernisse) if (o.runde) rundenschild(m.c, o.position[0] * CELL, o.position[1] * CELL, o.radius * CELL, o.runde);
  // verschneite Tannen hinter dem Zaun
  const ps = pflanzen(def, rt, S, 104, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.78 + z * 0.24 }), 58, 88, 14, 120); for (const p of ps) if (sichtbar(m, p.x, p.y - 60, 220) && !(p.x > 420 && p.x < 1180 && p.y < 70)) setzeTanne(m, p.x, p.y + 30, p.s, +p.art, p.spiegel);
  zaeune(m);
  // vier Tafeln der Affengruppen
  tafel(c, ...H(177, 282), "#3FB4F0", "primaer"); tafel(c, ...H(347, 282), "#E070E8", "zauberer"); tafel(c, ...H(1457, 282), "#5FE02E", "militaer"); tafel(c, ...H(1650, 282), "#FFA02E", "unterstuetzung");
}
export const TANNENTOR = SCHNEETOR;

function hof(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 2); for (let i = 0; i < 70; i++) { const r = wuerfel(30010 + i * 37); const x = -500 + r() * 2600, y = -300 + r() * 1500, w = 40 + r() * 100; if (!sichtbar(m, x, y, w)) continue; weich(c, klecks(x, y, w, w * 0.4, r, 9, 0.24)); c.fillStyle = alpha(r() > 0.4 ? "#F6FBFF" : "#A9C2EA", 0.24); c.fill(); }
  for (let i = 0; i < 46; i++) { const r = wuerfel(34011 + i * 37); const x = r() * 1600, y = 50 + r() * 850; if (!sichtbar(m, x, y, 20)) continue; if (i % 4 === 0) flocke(c, x, y, 6 + r() * 4, r(), "rgba(255,255,255,0.85)"); else schneeball(c, x, y, 3 + r() * 5, r); }
}
/** Grüne Wiese vor der Scheune, aus der der Schnee schon schmilzt. */
function wiese(m: Maler, S: number): void {
  const c = m.c, r = wuerfel(S + 5), P = [[560, 60], [700, 40], [870, 46], [1000, 44], [1020, 80], [1090, 120], [1180, 170], [1240, 210], [1225, 250], [1160, 250], [1120, 206], [1060, 176], [990, 168], [930, 196], [880, 232], [800, 236], [720, 226], [670, 204], [590, 180], [540, 160], [536, 110]].map(([x, y]) => H(x, y));
  const fleck = (p: Pkt[]): void => { weich(c, p.map(([x, y]) => [x, y - 4] as Pkt)); c.fillStyle = "#4E7E1A"; c.fill(); weich(c, p); c.fillStyle = "#96C83A"; c.fill(); c.save(); weich(c, p); c.clip(); for (let i = 0; i < 60; i++) { const x = p[0][0] - 60 + r() * 640, y = 30 + r() * 180, q = 16 + r() * 34; oval(c, x, y, q, q * 0.5); c.fillStyle = alpha(r() > 0.5 ? "#B8E04E" : "#6EA426", 0.2); c.fill(); } if (m.fein) for (let i = 0; i < 420; i++) { const x = p[0][0] - 60 + r() * 660, y = 20 + r() * 200, l = 5 + r() * 6; linie(c, [[x, y], [x + (r() - 0.5) * 4, y - l]], alpha(r() > 0.5 ? "#D2F07A" : "#5A8E1E", 0.3), 1.3); } c.restore(); };
  fleck(P); fleck([[1130, 96], [1180, 100], [1240, 122], [1252, 150], [1200, 154], [1140, 130]].map(([x, y]) => H(x, y)));
  const insel = (x: number, y: number, a: number, b: number): void => { const [X, Y] = H(x, y), p = klecks(X, Y, a, b, r, 11, 0.24); weich(c, p.map(([u, v]) => [u, v + 5] as Pkt)); c.fillStyle = "#A4C0E6"; c.fill(); weich(c, p); c.fillStyle = "#F0F7FF"; c.fill(); };
  insel(770, 172, 62, 20); insel(950, 136, 24, 10); insel(632, 82, 28, 12); insel(884, 124, 13, 6); insel(1060, 160, 9, 5); insel(716, 212, 22, 9); insel(600, 108, 9, 5);
  for (const [x, y] of [[672, 50], [874, 222], [1160, 106], [584, 142], [1010, 120], [820, 66]] as const) graesBueschel(c, ...H(x, y), 19, GRAS, r, 9);
}
/** Rote Scheune am oberen Rand: weiße Rahmen mit Kreuzen. */
function scheune(m: Maler): void {
  const c = m.c, x0 = 414, x1 = 1186, u = 32, r = wuerfel(7); if (m.A.y0 > 60) return; schlagschatten(m, (k) => k.fillRect(x0, -40, x1 - x0, u + 40), 0, 12, 10, 0.34, SCHATTEN);
  kasten(c, x0, -290, x1 - x0, u + 290, "#A82E2A", 3, "#4A0E0E"); for (let x = x0 + 16; x < x1; x += 17) { linie(c, [[x, -288], [x, u]], "#7E1C1C", 2.4); linie(c, [[x + 2.6, -288], [x + 2.6, u]], alpha("#FF9A8A", 0.24), 1.6); }
  for (const [a, b] of [[700, 785], [815, 900], [x0 + 4, 530], [1070, x1 - 4]] as const) { for (const [P, w] of [[[[a, u - 8], [b, -150]], 13], [[[b, u - 8], [a, -150]], 13]] as [Pkt[], number][]) { linie(c, P, "#8A9AB4", w + 3.4); linie(c, P, "#FFFFFF", w); } for (const X of [a, b]) kasten(c, X - 7, -160, 14, u + 160, "#FFFFFF", 1.8, "#8A9AB4"); kasten(c, a - 7, -164, b - a + 14, 13, "#FFFFFF", 1.8, "#8A9AB4"); }
  kasten(c, x0 - 6, u - 12, x1 - x0 + 12, 13, "#FFFFFF", 1.8, "#8A9AB4"); for (let i = 0; i < 16; i++) schneeball(c, x0 + i * 52 + r() * 20, u + 3, 11 + r() * 9, r); fuell(c, [[x0 - 30, -286], [x1 + 30, -286], [x1 - 20, -470], [x0 + 20, -470]], "#EEF6FF", 3, "#8A9AB4");
}
/** Freigeschaufelter Weg: tiefer als der Schnee, mit weichen Kanten. */
function gasse(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c; for (const [b, a] of [[84, 0.3], [77, 0.5]] as const) alle(c, rt, b, alpha("#FFFFFF", a)); c.save(); c.translate(0, -1); alle(c, rt, 69, "#93AEC8"); c.restore(); c.save(); c.translate(1, 4); alle(c, rt, 62, "#BACEDC"); c.restore(); c.save(); c.translate(1, 5); alle(c, rt, 44, alpha("#CBDCE7", 0.8)); c.restore();
  for (const p of rt.paths) for (let s = -700; s < wegBis(p); s += 17) { const r = wuerfel(Math.round(s * 5) + S), w = r(), [x, y, a] = amWeg(p, s, (r() - 0.5) * 42); if (!sichtbar(m, x, y, 30)) continue; if (w < 0.3) { c.save(); c.translate(x, y); c.rotate(a); linie(c, [[-20 - r() * 16, 0], [14 + r() * 20, (r() - 0.5) * 5]], alpha(r() > 0.5 ? "#FFFFFF" : "#8FA9C0", 0.3), 2); c.restore(); } else if (w < 0.46) { oval(c, x, y, 2 + r() * 4, 1.6 + r() * 2.6); c.fillStyle = alpha("#FFFFFF", 0.75); c.fill(); } else if (w < 0.56) { const b = a + 1.57; for (const k of [-1, 1]) { oval(c, x + Math.cos(b) * k * 7 + Math.cos(a) * k * 5, y + Math.sin(b) * k * 7 + Math.sin(a) * k * 5, 6, 3.4, a); c.fillStyle = alpha("#8FA9C0", 0.45); c.fill(); } } }
}
/** Grüner Fleck, auf dem ein Baum steht oder nach seiner Runde gebaut werden kann. */
function gruenfleck(m: Maler, x: number, y: number): void {
  const c = m.c; if (!sichtbar(m, x, y, 90)) return; const r = wuerfel(Math.round(x * 3 + y)), y0 = y + 2, P: Pkt[] = []; for (const [a, b, n] of [[[-56, -40], [56, -40], 4], [[56, -40], [56, 42], 3], [[56, 42], [-56, 42], 4], [[-56, 42], [-56, -40], 3]] as [Pkt, Pkt, number][]) for (let i = 0; i < n; i++) P.push([x + a[0] + ((b[0] - a[0]) * i) / n + (r() - 0.5) * 8, y0 + a[1] + ((b[1] - a[1]) * i) / n + (r() - 0.5) * 8]);
  rund(c, P.map(([u, v]) => [x + (u - x) * 1.06, y0 + (v - y0) * 1.08] as Pkt), 9); c.fillStyle = "#FFFFFF"; c.fill(); rund(c, P, 8); c.fillStyle = "#6E9E2A"; c.fill(); rund(c, P.map(([u, v]) => [u, v + 4] as Pkt), 8); c.save(); c.clip(); c.fillStyle = "#98CA3C"; c.fillRect(x - 70, y - 60, 140, 130); for (let i = 0; i < 9; i++) { oval(c, x + (r() - 0.5) * 100, y + (r() - 0.5) * 76, 12 + r() * 14, 7 + r() * 7); c.fillStyle = alpha(r() > 0.5 ? "#BCE458" : "#74AA2A", 0.28); c.fill(); } if (m.fein) for (let i = 0; i < 60; i++) { const X = x + (r() - 0.5) * 110, Y = y + (r() - 0.5) * 84; linie(c, [[X, Y], [X + (r() - 0.5) * 3, Y - 5 - r() * 5]], alpha(r() > 0.5 ? "#D8F284" : "#5A8E1E", 0.35), 1.3); } c.restore(); for (let i = 0; i < 4; i++) schneeball(c, x + (r() - 0.5) * 116, y0 + (r() > 0.5 ? 1 : -1) * (36 + r() * 8), 2.6 + r() * 3.4, r);
}
function felsen(m: Maler): void {
  for (const [x, y] of [[520, 1068], [1035, 1066], [1552, 1064]] as const) for (const [a, b, q] of [[-58, 0, 36], [56, -14, 38], [-14, -40, 20], [8, 8, 14], [34, 42, 30], [-50, 44, 15], [-10, 46, 17]] as const) { const [X, Y] = H(x + a, y + b), r = wuerfel(Math.round(X + Y)), c = m.c; if (!sichtbar(m, X, Y, 60)) continue; const R = q * 0.86; bodenSchatten(c, X + 5, Y + R * 0.6, R * 2.3, R, 0.44, SCHATTEN); const P = klecks(X, Y, R, R * 0.84, r, 9, 0.08); rund(c, P, R * 0.3); c.fillStyle = senk(c, Y - R, Y + R, "#8E969C", 0.1, 0.24); c.fill(); c.strokeStyle = "#565E68"; c.lineWidth = 2; c.stroke(); rund(c, klecks(X - 1, Y - R * 0.2, R * 0.9, R * 0.6, r, 9, 0.1), R * 0.3); const g = c.createLinearGradient(0, Y - R, 0, Y + R * 0.5); g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#CFE0F4"); c.fillStyle = g; c.fill(); }
}

const pfosten = (c: Ctx, x: number, y: number, h: number, b = 20): void => { fuell(c, [[x - b * 0.5, y - h], [x + b * 0.5, y - h], [x + b * 0.56, y], [x - b * 0.56, y]], senk(c, y - h, y, HOLZ, 0.16, 0.24), 2.2, "#2E140A"); linie(c, [[x - b * 0.28, y - h + 4], [x - b * 0.3, y - 3]], alpha("#D89A74", 0.5), 2.2); linie(c, [[x - b * 0.44, y - h + 1], [x + b * 0.44, y - h + 1]], "#A4684A", 4); schneeball(c, x, y - h - 1, b * 0.44, wuerfel(Math.round(x + y))); };
function zaeune(m: Maler): void {
  const c = m.c, quer = (x0: number, x1: number, y: number): void => { oval(c, (x0 + x1) / 2, y + 7, (x1 - x0) / 2, 8); c.fillStyle = alpha(SCHATTEN, 0.34); c.fill(); for (const o of [-27, -12]) { kasten(c, x0, y + o, x1 - x0, 9, senk(c, y + o, y + o + 9, HOLZ, 0.16, 0.2), 1.8, "#2E140A"); linie(c, [[x0, y + o + 2], [x1, y + o + 2]], alpha("#D89A74", 0.45), 1.6); } for (let x = x0 + 26; x < x1; x += 71) pfosten(c, x, y + 3, 42); };
  const hoch = (x: number, y0: number, y1: number): void => { bodenSchatten(c, x + 12, (y0 + y1) / 2, 34, y1 - y0 + 30, 0.3, SCHATTEN); for (const o of [-9, 5]) kasten(c, x + o, y0, 7, y1 - y0, "#5E3220", 1.8, "#2E140A"); for (let y = y0 + 16; y <= y1 + 4; y += 42) pfosten(c, x, y, 30, 26); };
  quer(-700, 396, H(0, 306)[1]); quer(1206, 1505, H(0, 306)[1]); hoch(107, 316, 838); hoch(1507, 226, 716); quer(107, 2300, 898); quer(1507, 2300, 724); quer(-700, 107, 322);
  // hohe Pfosten mit Wimpelketten zur Scheune
  const kette = (x: number, y: number, X: number, Y: number): void => { const q = (t: number): Pkt => [x + (X - x) * t, y + (Y - y) * t + Math.sin(t * 3.1416) * 20]; c.beginPath(); for (let i = 0; i <= 20; i++) { const [a, b] = q(i / 20); if (i) c.lineTo(a, b); else c.moveTo(a, b); } c.strokeStyle = "#4A4E58"; c.lineWidth = 2.6; c.stroke(); const n = 9; for (let i = 0; i < n; i++) { const [a, b] = q((i + 0.5) / n), [e, f] = q((i + 1.3) / n), w = Math.atan2(f - b, e - a); c.save(); c.translate(a, b); c.rotate(w); fuell(c, [[-8, 0], [8, 0], [0, 17]], ["#E8402E", "#FFC22E", "#3F9AE8", "#5FC42E"][i % 4], 1.6); c.restore(); } };
  for (const [x, X] of [[396, 560], [1208, 1050]] as const) { bodenSchatten(c, x + 10, 236, 44, 16, 0.4, SCHATTEN); pfosten(c, x, 236, 118, 25); kette(x, 118, X, -28); }
}
/** Holztafel mit dem Zeichen einer Affengruppe; (x, y) = Unterkante. */
function tafel(c: Ctx, x: number, y: number, f: string, art: "primaer" | "zauberer" | "militaer" | "unterstuetzung"): void {
  for (const s of [-26, 26]) kasten(c, x + s - 5, y - 20, 10, 36, "#4E2818", 1.8, "#2E140A"); kasten(c, x - 41, y - 72, 82, 70, senk(c, y - 72, y - 2, "#6A2E22", 0.12, 0.2), 2.8, "#2E100A"); for (const o of [-50, -27]) linie(c, [[x - 39, y + o], [x + 39, y + o]], alpha("#2E100A", 0.5), 2); kasten(c, x - 45, y - 78, 90, 13, "#8E4230", 2.2, "#2E100A"); for (const s of [-35, 35]) { niete(c, x + s, y - 58, 2.4, "#C8A08A"); niete(c, x + s, y - 10, 2.4, "#C8A08A"); } const X = x, Y = y - 34;
  if (art === "primaer") { fuell(c, [[X, Y - 23], [X + 12, Y - 5], [X + 11, Y + 12], [X - 11, Y + 12], [X - 12, Y - 5]], f, 2.2); fuell(c, [[X - 15, Y + 11], [X - 7, Y + 11], [X - 7, Y + 22], [X - 15, Y + 22]], f, 1.8); fuell(c, [[X + 7, Y + 11], [X + 15, Y + 11], [X + 15, Y + 22], [X + 7, Y + 22]], f, 1.8); linie(c, [[X - 5, Y - 8], [X - 5, Y + 8]], alpha("#FFFFFF", 0.7), 3); }
  else if (art === "zauberer") { const P: Pkt[] = []; for (let i = 0; i < 10; i++) { const a = -1.571 + i * 0.6283, q = i % 2 ? 11 : 24; P.push([X + Math.cos(a) * q, Y + Math.sin(a) * q]); } fuell(c, P, f, 2.2); linie(c, [[X - 4, Y - 11], [X - 7, Y - 2]], alpha("#FFFFFF", 0.7), 3); }
  else if (art === "militaer") for (const o of [-9, 8]) fuell(c, [[X - 25, Y - 10 + o], [X, Y + 2 + o], [X + 25, Y - 10 + o], [X + 25, Y + 1 + o], [X, Y + 15 + o], [X - 25, Y + 1 + o]], f, 2);
  else zahnrad(c, X, Y, 20, 8, f, { dreh: 0.2, loch: "#5A261C" });
}

/** Tanne mit Schild: Nadelsäume in der Farbe der Affengruppe, unten links die Runde, in der sie fällt. */
export function hoftanne(c: Ctx, typ: string, x: number, y: number, r: number): void {
  const g = GRUPPE[typ] ?? GRUPPE.tannenpaar, t: Tannenton = { dunkel: "#0B2A12", mittel: g.dunkel, kante: g.hell, schnee: "#2E6E2A", schatten: "#14421C" }, rnd = wuerfel(Math.round(x * 3 + y)), s = r / 47.5;
  bodenSchatten(c, x + 10, y + 27 * s, 104 * s, 30 * s, 0.34, "#2A4A6E"); c.save(); c.translate(x, y + 32 * s); c.scale(s, s);
  const glanz = (k: Ctx, _i: number, u: number, w: number): void => { for (let q = 0; q < 5; q++) { const a = -0.72 + q * 0.3; linie(k, [[a * w * 0.9, u - 3], [a * w * 0.6, u - 20 - q * 2]], alpha("#8ED05A", 0.42 - q * 0.06), 3); } };
  if (typ === "tannenpaar") { c.save(); c.translate(-25, -13); c.scale(0.72, 0.8); schichttanne(c, 170, 62, t, rnd, glanz, 4, "#A8DE6A"); c.restore(); c.save(); c.translate(25, 0); c.scale(0.74, 0.82); schichttanne(c, 170, 64, t, rnd, glanz, 4, "#A8DE6A"); c.restore(); } else schichttanne(c, 166, 68, t, rnd, glanz, 4, "#A8DE6A");
  c.restore();
}
/** Kleines Holzschild mit der Runde, in der der Baum an (bx, by) gefällt wird; steht unten links davor. */
export function rundenschild(c: Ctx, bx: number, by: number, r: number, n: number): void {
  const x = bx - r * 1.05, y = by + r * 0.8;
  kasten(c, x - 4, y + 9, 8, 15, "#4E2818", 1.8, "#2E140A"); rund(c, [[x - 22, y - 15], [x + 22, y - 16], [x + 21, y + 14], [x - 21, y + 13]], 4); c.fillStyle = senk(c, y - 16, y + 14, "#7A3626", 0.16, 0.24); c.fill(); c.strokeStyle = "#2E100A"; c.lineWidth = 2.4; c.stroke(); linie(c, [[x - 18, y - 12], [x + 18, y - 12.6]], alpha("#E0A08A", 0.6), 2.4);
  c.font = "900 25px 'Baloo 2','Fredoka',system-ui,sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 6; c.strokeStyle = "#2A0E08"; c.strokeText(String(n), x, y + 1.4); c.fillStyle = "#FFFFFF"; c.fillText(String(n), x, y + 1.4);
}
/** Schneeflocken-Glitzer auf den Beeten. */
export function tannenhofBoden(L: LebenBild): void { const c = L.c; for (let i = 0; i < 16; i++) { const q = mod(L.t * 0.3 + i * 0.37, 1), x = REIHEN[i % 6] + ((i * 37) % 120) - 60, y = 300 + ((i * 97) % 420); const a = Math.sin(q * 3.1416) * 0.9; if (a < 0.1) continue; linie(c, [[x - 6 * a, y], [x + 6 * a, y]], alpha("#FFFFFF", a), 1.8); linie(c, [[x, y - 6 * a], [x, y + 6 * a]], alpha("#FFFFFF", a), 1.8); } }

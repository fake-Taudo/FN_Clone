// Karte „Orbit-Dock“: violettes Stationsdeck mit Leuchtlinien, offene Schächte zum Sternenhimmel, Ringplanet, Raumgleiter, Portale.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, lampe, linie, niete, quader, senk, walze, warnstreifen, zylinder } from "./bau";
import { freieStellen, maleTore, schattenKarte, stelleZufall } from "./bewuchs";
import { metallboden } from "./boden2";
import { DSCHUNGEL2, ohrblatt } from "./tropen";
import { alpha, bodenSchatten, ortSeed, oval, rrundeck, rund, schein, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";
import { portale, stahlweg } from "./wege2";

export const NEON = "#19D3C5", MAGENTA = "#FF5CA8";
const METALL = "#B9B6E2", TIEF = "#0E0A26";
export const schaechte = (def: MapDef): Pkt[][] => (def.sperrflaechen || []).filter((a) => a.art === "leere").map((a) => a.punkte.map(([x, y]) => [x < 0 ? -900 : x > 32 ? 2500 : x * CELL, y * CELL] as Pkt));

export const ORBITTOR = (m: Maler, x: number, y: number, _z: number, i: number): void => modul(m.c, x, y + 26, i % 2 ? 2 : 0, wuerfel(ortSeed(x, y, i)));

export function maleOrbit(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 163;
  metallboden(m, rt, { platte: ["#8582C6", "#7B78BC", "#918ECF", "#7470B4", "#7F86CA"], fuge: "#322A66", licht: NEON, warm: "#8A4E9E", niete: "#D9D6FF" }, S, schattenKarte(def, rt, 0.4), 100, 0.24);
  landeplatz(c, 1230, 455, 78);
  leuchtbahnen(m);
  stahlweg(m, rt, { platte: ["#DEDCF6", "#D0CEEE", "#E8E6FA", "#C4C2E8"], kante: "#4B4390", fuge: "#2A2358", licht: NEON }, S);
  for (const P of schaechte(def)) weltall(m, P, S);
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "planet") planet(m, schaechte(def), x, y, d.groesse * 21); else if (d.typ === "raumgleiter") gleiter(m, x, y); }
  portale(m, def, rt, METALL, "#E05297", NEON);
  for (const p of freieStellen(def, rt, S + 1, 22, 150, 74)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 70)) continue;
    if (w < 0.3) roboter(c, p[0], p[1], r); else if (w < 0.62) topf(c, p[0], p[1], r); else if (w < 0.82) kabel(c, p[0], p[1], r); else kapseln(c, p[0], p[1], r);
  }
  const items: [number, number, number][] = [[52, 62, 0], [138, 46, 2], [58, 878, 1], [150, 890, 2]];
  for (let j = -5; j < 13; j++) for (let i = -7; i < 18; i++) { const r = wuerfel(S * 7 + j * 53 + i), x = i * 132 + r() * 40, y = j * 124 + r() * 30, v = Math.floor(r() * 4); if ((x > -70 && x < 1670 && y > -40 && y < 1000) || wegAbstand(rt, x, y) < 104 || Math.abs(y - 460) < 190) continue; items.push([x, y, v]); }
  items.sort((a, b) => a[1] - b[1]); for (const [x, y, v] of items) if (sichtbar(m, x, y, 140)) modul(c, x, y, v, wuerfel(ortSeed(x, y)));
  maleTore(m, rt, ORBITTOR);
}

/** Offener Schacht: Deckkante mit Leuchtlinie, darunter Sterne und Nebel. */
function weltall(m: Maler, P: Pkt[], S: number): void {
  const c = m.c; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const mx = (Math.max(x0, -200) + Math.min(x1, 1800)) / 2, my = (y0 + y1) / 2, r = wuerfel(S + Math.round(mx + my * 3));
  c.save(); c.lineJoin = "round"; for (const [b, a] of [[46, 0.14], [32, 0.22]] as const) { rund(c, P, 8); c.strokeStyle = alpha(TIEF, a); c.lineWidth = b; c.stroke(); }
  c.save(); rund(c, P, 8); c.clip(); const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#1C1250"); g.addColorStop(0.5, "#33208A"); g.addColorStop(1, "#143A7E"); c.fillStyle = g; c.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
  for (let i = 0, n = Math.round((x1 - x0) / 90) + 2; i < n; i++) { const X = x0 + r() * (x1 - x0), Y = y0 + r() * (y1 - y0); schein(c, X, Y, 60 + r() * 90, ["#FF5CA8", "#4FC3FF", "#9B5DE5", "#19D3C5"][i % 4], 0.34); }
  for (let i = 0, n = Math.round(((x1 - x0) * (y1 - y0)) / 560); i < n; i++) { const X = x0 + r() * (x1 - x0), Y = y0 + r() * (y1 - y0), q = r(), R = 0.7 + q * q * 1.9; if (!sichtbar(m, X, Y, 10)) continue; kreis(c, X, Y, R, ["#FFFFFF", "#CFE8FF", "#FFE9B8", "#FFD0EA"][i % 4]); if (q > 0.86) { schein(c, X, Y, 12, "#FFFFFF", 0.6); linie(c, [[X - 7, Y], [X + 7, Y]], "rgba(255,255,255,0.75)", 1); linie(c, [[X, Y - 7], [X, Y + 7]], "rgba(255,255,255,0.75)", 1); } }
  // Dicke des Decks an der oberen Kante
  c.beginPath(); for (const d of [0, 20]) { P.forEach(([x, y], i) => (i ? c.lineTo(x, y + d) : c.moveTo(x, y + d))); c.closePath(); } c.fillStyle = "#4B4390"; c.fill("evenodd"); c.beginPath(); for (const d of [0, 9]) { P.forEach(([x, y], i) => (i ? c.lineTo(x, y + d) : c.moveTo(x, y + d))); c.closePath(); } c.fillStyle = "#6E66B8"; c.fill("evenodd");
  rund(c, P.map(([x, y]) => [x, y + 20] as Pkt), 8); c.strokeStyle = alpha(NEON, 0.35); c.lineWidth = 8; c.stroke(); c.strokeStyle = NEON; c.lineWidth = 2.6; c.stroke(); c.restore();
  // Rand: Metallrahmen mit Warnfeldern und Nieten
  rund(c, P, 8); c.strokeStyle = K; c.lineWidth = 17; c.stroke(); c.strokeStyle = METALL; c.lineWidth = 12.6; c.stroke(); c.save(); c.setLineDash([26, 74]); c.strokeStyle = "#F4B92A"; c.lineWidth = 9; c.stroke(); c.setLineDash([]); c.restore(); rund(c, P.map(([x, y]) => [x - 1, y - 2.6] as Pkt), 8); c.strokeStyle = "rgba(255,255,255,0.55)"; c.lineWidth = 2; c.stroke();
  let q = 0; for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], l = Math.hypot(bx - ax, by - ay); if (l > 700) continue; for (; q < l; q += 34) { const X = ax + ((bx - ax) * q) / l, Y = ay + ((by - ay) * q) / l; if (sichtbar(m, X, Y, 8)) niete(c, X, Y, 2.5, "#E9E7FF"); } q -= l; }
  c.restore();
}
/** Ringplanet mit Wolkenbändern und kleinem Mond, nur im Schacht sichtbar. */
function planet(m: Maler, P: Pkt[][], x: number, y: number, R: number): void {
  const c = m.c, loch = P.find((p) => p[0][0] < 0 && p.some(([a]) => a < 400)) || P[0]; c.save(); rund(c, loch, 8); c.clip(); c.beginPath(); c.rect(-900, -900, 3400, 3400);
  const ring = (von: number, bis: number) => { for (const [q, f, b] of [[1.75, "#FFD98A", 5], [1.58, "#FF9EC8", 7], [1.42, "#B9A0FF", 4]] as const) { c.beginPath(); c.ellipse(x, y + 12, R * q, R * q * 0.3, -0.24, von, bis); c.strokeStyle = alpha(f, 0.9); c.lineWidth = b; c.stroke(); } };
  schein(c, x, y + 12, R * 2.1, "#FF9E5C", 0.42); ring(Math.PI, Math.PI * 2); kreis(c, x, y + 12, R, "#FF9E5C", 2.6, "#5A1E4A"); c.save(); oval(c, x, y + 12, R, R); c.clip();
  for (const [q, h, f] of [[-0.72, 0.2, "#FFD08A"], [-0.36, 0.16, "#F27A5A"], [-0.08, 0.2, "#FFC27A"], [0.24, 0.13, "#E8607A"], [0.5, 0.2, "#FFB06A"], [0.82, 0.2, "#D8508A"]] as const) { c.beginPath(); c.ellipse(x, y + 12 + q * R, R * 1.1, R * h, -0.2, 0, 6.29); c.fillStyle = f; c.fill(); }
  kreis(c, x + R * 0.3, y + 12 + R * 0.2, R * 0.17, "#FFE9B8", 0, K, R * 0.1); const g = c.createRadialGradient(x - R * 0.4, y - R * 0.4, R * 0.2, x, y + 12, R * 1.15); g.addColorStop(0, "rgba(255,255,255,0.5)"); g.addColorStop(0.4, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(50,10,70,0.72)"); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2.4); c.restore(); ring(0, Math.PI);
  kreis(c, x + R * 1.5, y - R * 0.74, R * 0.2, "#D8D6F0", 1.8, "#3A2F6B"); kreis(c, x + R * 1.54, y - R * 0.7, R * 0.06, "#A9A6CC"); c.restore();
}
/** Triebwerk des Raumgleiters, relativ zur Mitte. */
export const TRIEBWERK: Pkt[] = [[84, -18], [84, 26]];
/** Angedockter Raumgleiter, Nase nach links. */
function gleiter(m: Maler, x: number, y: number): void {
  const c = m.c, W = "#EEF0FA", R = "#E4574A"; c.save(); c.translate(x, y); for (const [a, b] of TRIEBWERK) schein(c, a + 20, b, 46, "#4FC3FF", 0.6);
  fuell(c, [[20, -30], [58, -92], [88, -92], [74, -26]], senk(c, -92, -26, R, 0.24, 0.24), 2.8); fuell(c, [[20, 38], [58, 100], [88, 100], [74, 34]], senk(c, 34, 100, R, 0.06, 0.36), 2.8); for (const s of [-1, 1]) linie(c, [[44, 4 + s * 54], [78, 4 + s * 54]], "#FFFFFF", 4);
  for (const [a, b] of TRIEBWERK) { fuell(c, [[a - 20, b - 13], [a + 4, b - 17], [a + 4, b + 17], [a - 20, b + 13]], senk(c, b - 17, b + 17, "#6E6A9A", 0.3, 0.3), 2.4); kreis(c, a + 4, b, 5, "#BFF6FF", 2, K, 16); }
  weich(c, [[-92, 6], [-70, -14], [-30, -30], [30, -34], [72, -28], [76, 4], [72, 36], [30, 42], [-30, 38], [-70, 24]]); c.fillStyle = senk(c, -34, 42, W, 0.1, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 3; c.stroke();
  weich(c, [[-66, 0], [-44, -14], [-16, -16], [-10, 2], [-16, 18], [-44, 14]]); const g = c.createLinearGradient(-60, -16, -20, 18); g.addColorStop(0, "#BFF6FF"); g.addColorStop(0.4, "#3FB8E8"); g.addColorStop(1, "#1A4E96"); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); c.fillStyle = "rgba(255,255,255,0.65)"; weich(c, [[-56, -3], [-42, -10], [-26, -11], [-30, -6], [-44, -4]]); c.fill();
  kasten(c, 8, -33, 9, 74, senk(c, -33, 41, R, 0.2, 0.3), 2); kreis(c, 42, 4, 13, "#FFFFFF", 2.2); fuell(c, [[36, 10], [42, -4], [48, 10], [42, 7]], R, 1.6); for (const X of [-2, 26, 60]) linie(c, [[X, -30], [X, 38]], "rgba(40,36,80,0.3)", 1.6); lampe(c, -90, 6, 4, "#FF4D4F", 5);
  // Dockarm
  quader(c, -104, 24, 26, 26, 8, "#F2B632", 2.2); linie(c, [[-92, 12], [-74, 8]], K, 8); linie(c, [[-92, 12], [-74, 8]], METALL, 4.6); c.restore();
}
/** Flache Landemarkierung im Boden. */
function landeplatz(c: Ctx, x: number, y: number, R: number): void {
  c.save(); kreis(c, x, y, R, alpha("#4B4390", 0.55)); for (const [q, f, w] of [[0.94, "#FFFFFF", 3], [0.82, "#F2B632", 6], [0.5, NEON, 3]] as const) { oval(c, x, y, R * q, R * q); c.strokeStyle = alpha(f, 0.75); c.lineWidth = w; if (w === 6) c.setLineDash([20, 12]); c.stroke(); c.setLineDash([]); }
  c.font = `900 ${Math.round(R * 0.66)}px system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = alpha("#FFFFFF", 0.6); c.fillText("13", x, y + 2); for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; lampe(c, x + Math.cos(a) * R * 0.94, y + Math.sin(a) * R * 0.94, 3, i % 2 ? NEON : "#FFD23F", 4); } c.restore();
}
/** Leuchtende Leitungen im Boden, verlaufen unter den Wegen durch. */
function leuchtbahnen(m: Maler): void {
  const c = m.c; c.save(); c.lineJoin = c.lineCap = "round";
  for (const [P, f] of [[[[-900, 60], [700, 60], [752, 112], [752, 340], [800, 388], [900, 388]], MAGENTA], [[[-900, 852], [648, 852], [700, 800], [700, 570], [752, 518], [900, 518]], MAGENTA], [[[2500, 260], [1560, 260], [1500, 200], [1240, 200], [1160, 280], [1160, 380]], NEON], [[[2500, 660], [1560, 660], [1500, 720], [1240, 720], [1160, 640], [1160, 530]], NEON], [[[240, 460], [560, 460], [600, 460]], NEON]] as [Pkt[], string][]) {
    linie(c, P, alpha(TIEF, 0.5), 12); linie(c, P, "#2A2358", 8.6); linie(c, P, alpha(f, 0.4), 6.6); linie(c, P, f, 3); linie(c, P, "rgba(255,255,255,0.8)", 1); for (const [x, y] of P.slice(1)) { kreis(c, x, y, 7, "#2A2358", 2); kreis(c, x, y, 3.4, f); schein(c, x, y, 26, f, 0.4); }
  } c.restore();
}
/** Kleiner Wartungsroboter. */
function roboter(c: Ctx, x: number, y: number, r: () => number): void {
  const f = ["#F2F0FF", "#FFB65C", "#7FE0D6"][Math.floor(r() * 3)], s = r() > 0.5 ? 1 : -1; bodenSchatten(c, x + 4, y + 11, 26, 10, 0.5, TIEF); for (const a of [-9, 9]) kreis(c, x + a, y + 9, 6, "#332E50", 2, K, 5); rrundeck(c, x - 14, y - 10, 28, 19, 7); c.fillStyle = senk(c, y - 10, y + 9, f, 0.1, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke();
  rrundeck(c, x - 11, y - 28, 22, 17, 7); c.fillStyle = senk(c, y - 28, y - 11, f, 0.24, 0.16); c.fill(); c.stroke(); rrundeck(c, x - 7.6 + s, y - 24, 15, 9, 4); c.fillStyle = "#1E1A3C"; c.fill(); for (const a of [-3.4, 3.4]) kreis(c, x + a + s, y - 19.6, 1.9, NEON); linie(c, [[x + s * 5, y - 28], [x + s * 7, y - 36]], K, 2); lampe(c, x + s * 7, y - 37, 2.6, MAGENTA, 4); linie(c, [[x + s * 14, y - 4], [x + s * 22, y - 9], [x + s * 25, y - 3]], K, 5); linie(c, [[x + s * 14, y - 4], [x + s * 22, y - 9], [x + s * 25, y - 3]], METALL, 2.6);
}
function topf(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 4, y + 9, 26, 10, 0.5, TIEF); zylinder(c, x, y + 8, 12, 15, "#F2F0FF", { ringe: [0.5], ring: NEON, oben: "#6B4A3C" }); for (let i = 0; i < 6; i++) ohrblatt(c, x, y - 9, -2.8 + i * 0.5 + r() * 0.2, 19 + r() * 6, DSCHUNGEL2, 0.4 + r() * 0.4); kreis(c, x + 3, y - 20, 5, MAGENTA, 1.6); kreis(c, x + 3, y - 20, 2, "#FFE36E"); }
function kabel(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 3, y + 5, 26, 14, 0.4, TIEF); const f = ["#F2B632", "#E4574A", "#4FC3FF"][Math.floor(r() * 3)]; for (let i = 0; i < 4; i++) { oval(c, x, y - i * 1.6, 19 - i * 3.4, 11 - i * 1.9); c.strokeStyle = K; c.lineWidth = 5; c.stroke(); c.strokeStyle = i % 2 ? shade(f, -0.18) : f; c.lineWidth = 2.8; c.stroke(); } linie(c, [[x + 18, y], [x + 30, y + 9], [x + 38, y + 6]], K, 5); linie(c, [[x + 18, y], [x + 30, y + 9], [x + 38, y + 6]], f, 2.8); kasten(c, x + 36, y + 2, 9, 7, "#332E50", 1.8); }
function kapseln(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 4, y + 8, 34, 11, 0.5, TIEF); for (let i = 0; i < 3; i++) zylinder(c, x - 16 + i * 16, y + 8 + (i === 1 ? 5 : 0), 7.4, 23, "#E9E7FF", { ringe: [0.5], ring: [MAGENTA, NEON, "#F2B632"][Math.floor(r() * 3)] }); }

/** Aufbauten am Rand: Steuermodul, Gewächskuppel, Sendeschüssel, Tanks. */
function modul(c: Ctx, x: number, y: number, v: number, r: () => number): void {
  bodenSchatten(c, x + 8, y + 16, 82, 30, 0.6, TIEF);
  if (v === 0) { quader(c, x, y + 26, 100, 56, 32, "#A8A4DC"); rrundeck(c, x - 40, y - 20, 52, 26, 5); c.fillStyle = "#1E1A3C"; c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke(); for (let i = 0; i < 6; i++) kasten(c, x - 34 + i * 7.6, y - 1 - 14 * r(), 4.6, 3, i % 2 ? NEON : MAGENTA, 0); linie(c, [[x - 36, y - 14], [x + 8, y - 14]], alpha(NEON, 0.8), 1.8); for (let i = 0; i < 3; i++) lampe(c, x + 22 + i * 10, y - 12, 3.4, [NEON, "#FFD23F", MAGENTA][i], 4); warnstreifen(c, x - 50, y + 20, 100, 8); }
  else if (v === 1) { zylinder(c, x, y + 26, 46, 18, "#A8A4DC", { ringe: [0.5], ring: NEON, oben: "#4E8A3C" }); for (let i = 0; i < 11; i++) ohrblatt(c, x + (r() - 0.5) * 40, y + 6 - r() * 12, -3 + i * 0.29, 24 + r() * 14, DSCHUNGEL2, 0.3 + r() * 0.5); for (let i = 0; i < 5; i++) { const X = x + (r() - 0.5) * 56, Y = y - 8 - r() * 22; kreis(c, X, Y, 4.4, [MAGENTA, "#FFD23F"][i % 2], 1.4); } c.beginPath(); c.moveTo(x - 45, y + 8); c.bezierCurveTo(x - 45, y - 62, x + 45, y - 62, x + 45, y + 8); c.ellipse(x, y + 8, 45, 15, 0, 0, Math.PI); c.closePath(); c.fillStyle = "rgba(190,246,255,0.24)"; c.fill(); c.strokeStyle = "#E9F6FF"; c.lineWidth = 2.6; c.stroke(); for (const q of [-0.45, 0, 0.45]) { c.beginPath(); c.moveTo(x + q * 88, y + 20 - Math.abs(q) * 8); c.quadraticCurveTo(x + q * 78, y - 34, x, y - 44); c.strokeStyle = "rgba(233,246,255,0.7)"; c.lineWidth = 1.6; c.stroke(); } c.fillStyle = "rgba(255,255,255,0.6)"; weich(c, [[x - 34, y - 6], [x - 27, y - 28], [x - 12, y - 37], [x - 20, y - 24], [x - 27, y - 4]]); c.fill(); }
  else if (v === 2) { quader(c, x, y + 26, 44, 20, 12, "#6E66B8"); schuessel(c, x, y - 4, 38, "#F2F0FF"); }
  else for (const X of [-26, 26]) zylinder(c, x + X, y + 24, 23, 70, X < 0 ? "#F2F0FF" : "#FFB65C", { ringe: [0.2, 0.82], ring: X < 0 ? NEON : MAGENTA });
}
/** Sendeschüssel, schaut nach links oben; (x, y) ist das Gelenk. */
export function schuessel(c: Ctx, x: number, y: number, R: number, f: string): void {
  fuell(c, [[x - R * 0.16, y + R * 0.7], [x - R * 0.08, y - R * 0.2], [x + R * 0.12, y - R * 0.2], [x + R * 0.22, y + R * 0.7]], walze(c, x - R * 0.16, x + R * 0.22, "#8A84C8"), 2.2); c.save(); c.translate(x, y - R * 0.44); c.rotate(-0.62);
  c.beginPath(); c.ellipse(0, 0, R * 0.92, R * 0.36, 0, 0, Math.PI); c.bezierCurveTo(-R * 0.7, R * 0.86, R * 0.7, R * 0.86, R * 0.92, 0); c.closePath(); c.fillStyle = walze(c, -R, R, shade(f, -0.14)); c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); kreis(c, 0, 0, R * 0.92, senk(c, -R * 0.36, R * 0.36, f, -0.24, -0.1), 2.6, K, R * 0.36); oval(c, 0, R * 0.03, R * 0.7, R * 0.24); c.strokeStyle = "rgba(60,50,110,0.35)"; c.lineWidth = 1.8; c.stroke(); for (const a of [-0.6, 0.6]) linie(c, [[a * R, 0], [0, -R * 0.62]], K, 2.4); linie(c, [[0, R * 0.06], [0, -R * 0.6]], K, 3); lampe(c, 0, -R * 0.64, R * 0.12, MAGENTA, 5); c.restore();
}

// Karte „Das Grauwerk-Hauptwerk“: helle Werfthalle mit Stahlboden, Förderbändern, Portalen, Schaltpult und einem halbfertigen Zeppelin.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, kreis, lampe, linie, niete, quader, rohr, senk, walze, warnstreifen, zylinder } from "./bau";
import { freieStellen, maleTore, schattenKarte, stelleZufall } from "./bewuchs";
import { metallboden } from "./boden2";
import { alpha, bodenSchatten, ortSeed, schein, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";
import { abschnitte, laufband, portale, stahlweg, wegweiser } from "./wege2";

const BLAU = "#7E8FA8", ROT = "#D8453A", GELB = "#F2B632";
export const HAUPTWERKTOR = (m: Maler, x: number, y: number, _z: number, i: number): void => aufbau(m.c, x, y + 24, i % 2 ? 3 : 0, wuerfel(ortSeed(x, y)));

export function maleHauptwerk(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 151;
  metallboden(m, rt, { platte: ["#8A97AC", "#7F8DA3", "#96A2B5", "#8895A6"], fuge: "#333C50", licht: "#FF8A4A", warm: "#C8553D", niete: "#D6DEEA" }, S, schattenKarte(def, rt, 0.4), 100, 0.34);
  markierung(m, rt);
  leitungen(m);
  stahlweg(m, rt, { platte: ["#C6CED9", "#B8C1CE", "#D2D8E0", "#AEB8C6"], kante: "#4E5A70", fuge: "#2B3142", licht: "#F2B632" }, S);
  for (const { p, s } of abschnitte(def, rt, "laufband")) laufband(m, p, s.von, s.bis, s.tempo && s.tempo > 0 ? "#5E9A4E" : "#C8453A");
  portale(m, def, rt, "#9AA8BC");
  for (const p of freieStellen(def, rt, S + 1, 22, 150, 72)) { const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 70)) continue; if (w < 0.4) kegel(c, p[0], p[1]); else if (w < 0.7) werkzeug(c, p[0], p[1], r); else hydrant(c, p[0], p[1]); }
  for (const d of def.deko) { const x = d.position[0] * CELL, y = d.position[1] * CELL; if (d.typ === "zeppelinbau") zeppelinbau(m, x, y); else if (d.typ === "schaltpult") schaltpult(m, x, y); }
  wegweiser(m, def, rt, "#4E5A70", "#D8453A");
  // Aufbauten in den Ecken und außerhalb
  const items: [number, number, number][] = [[62, 58, 0], [186, 50, 1], [1500, 62, 2], [1574, 98, 0], [54, 868, 2], [176, 884, 0]];
  for (let j = -5; j < 13; j++) for (let i = -7; i < 18; i++) { const r = wuerfel(S * 7 + j * 53 + i), x = i * 122 + r() * 40, y = j * 118 + r() * 30; if ((x > -60 && x < 1660 && y > -30 && y < 990) || wegAbstand(rt, x, y) < 100) continue; items.push([x, y, Math.floor(r() * 4)]); }
  items.sort((a, b) => a[1] - b[1]); for (const [x, y, i] of items) if (sichtbar(m, x, y, 130)) aufbau(c, x, y, i, wuerfel(ortSeed(x, y)));
  maleTore(m, rt, HAUPTWERKTOR);
}
/** Gelbe Bodenlinien, Pfeile und Hallennummern. */
function markierung(m: Maler, rt: MapRuntime): void {
  const c = m.c; c.save(); c.setLineDash([34, 16]); for (const L of [[[-900, 712], [2500, 712]], [[700, -600], [700, 1500]], [[-900, 252], [2500, 252]]] as Pkt[][]) { linie(c, L, alpha("#2A3040", 0.35), 10); linie(c, L, alpha(GELB, 0.6), 6); } c.setLineDash([]);
  c.font = "900 74px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; for (const [t, x, y] of [["A3", 1012, 392], ["B7", 212, 640], ["C1", 530, 330], ["D4", 1500, 350]] as const) { if (wegAbstand(rt, x, y) < 78 || !sichtbar(m, x, y, 80)) continue; c.fillStyle = alpha("#FFFFFF", 0.34); c.fillText(t, x, y); } c.restore();
}
function leitungen(m: Maler): void {
  for (const [L, f] of [[[[-900, 452], [96, 452], [96, 540], [-900, 540]], ROT], [[[1420, -600], [1420, 116], [2500, 116]], GELB], [[[1180, 1500], [1180, 866], [1560, 866], [1560, 1500]], "#5E9AA8"]] as [Pkt[], string][]) rohr(m.c, L, 15, f, L.slice(0, -1).map(([x, y], i) => [(Math.max(-60, Math.min(1660, x)) + Math.max(-60, Math.min(1660, L[i + 1][0]))) / 2, (y + L[i + 1][1]) / 2, x === L[i + 1][0] ? 1.5708 : 0] as [number, number, number]));
}
function kegel(c: Ctx, x: number, y: number): void { bodenSchatten(c, x + 4, y + 3, 18, 8, 0.5); for (const [a, b] of [[0, 0], [22, 8]] as const) { fuell(c, [[x + a - 11, y + b + 2], [x + a + 11, y + b + 2], [x + a + 8, y + b + 7], [x + a - 8, y + b + 7]], "#C8553D", 1.8); fuell(c, [[x + a - 7, y + b + 3], [x + a - 2, y + b - 20], [x + a + 2, y + b - 20], [x + a + 7, y + b + 3]], walze(c, x + a - 7, x + a + 7, "#FF7A3C"), 2); fuell(c, [[x + a - 5, y + b - 5], [x + a - 3.6, y + b - 12], [x + a + 3.6, y + b - 12], [x + a + 5, y + b - 5]], "#FFFFFF", 0); } }
function werkzeug(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 4, y + 6, 30, 12, 0.45); quader(c, x, y + 8, 38, 15, 8, ROT); kasten(c, x - 6, y - 24, 12, 5, "#2B3142", 1.6); linie(c, [[x - 19, y + 1], [x + 19, y + 1]], K, 1.8); c.save(); c.translate(x + 30, y + 14); c.rotate(r() * 2); linie(c, [[-13, 0], [10, 0]], K, 7); linie(c, [[-13, 0], [10, 0]], "#C6CED9", 4); kreis(c, 13, 0, 6, "#C6CED9", 2); kreis(c, 15, 0, 3, "#333C50", 1.4); c.restore(); }
function hydrant(c: Ctx, x: number, y: number): void { bodenSchatten(c, x + 4, y + 5, 20, 8, 0.5); zylinder(c, x, y + 4, 8, 24, ROT, { ringe: [0.2, 0.8], ring: "#E8E2D6" }); kreis(c, x, y - 21, 5, "#E8E2D6", 1.8); for (const s of [-1, 1]) kreis(c, x + s * 9, y - 9, 4, "#E8E2D6", 1.8); }

/** Kran, Generator, Tank oder Kistenstapel am Hallenrand. */
function aufbau(c: Ctx, x: number, y: number, v: number, r: () => number): void {
  bodenSchatten(c, x + 10, y + 12, 86, 32, 0.6);
  if (v === 0) { quader(c, x, y + 20, 104, 58, 34, BLAU); for (let i = 0; i < 6; i++) kasten(c, x - 42 + i * 9, y - 24, 5, 32, "#2B3142", 1.4); kasten(c, x + 16, y - 26, 28, 20, "#1E2A3C", 2); linie(c, [[x + 19, y - 12], [x + 25, y - 18], [x + 31, y - 11], [x + 41, y - 21]], "#5CF0B0", 2); lampe(c, x + 20, y + 4, 3.6, ROT, 4); lampe(c, x + 32, y + 4, 3.6, "#5CF0B0", 4); warnstreifen(c, x - 52, y + 15, 104, 8); }
  else if (v === 1) { for (const X of [-28, 26]) zylinder(c, x + X, y + 18, 25, 74, X < 0 ? "#C6CED9" : "#D8A03C", { ringe: [0.2, 0.82], ring: ROT }); }
  else if (v === 2) { quader(c, x - 22, y + 20, 56, 40, 24, "#B98A54"); quader(c, x + 32, y + 24, 46, 34, 20, "#A87A48"); quader(c, x - 16, y - 34, 44, 32, 20, "#C89A62"); for (const [a, b, w, h] of [[-22, 20, 56, 40], [32, 24, 46, 34], [-16, -34, 44, 32]] as const) linie(c, [[x + a - w / 2 + 4, y + b - 4], [x + a + w / 2 - 4, y + b - h + 4]], "rgba(60,34,14,0.6)", 4); }
  else { kasten(c, x - 50, y - 78, 12, 98, walze(c, x - 50, x - 38, GELB), 2.4); kasten(c, x + 38, y - 78, 12, 98, walze(c, x + 38, x + 50, GELB), 2.4); kasten(c, x - 60, y - 92, 120, 18, senk(c, y - 92, y - 74, GELB, 0.3, 0.24), 2.6); warnstreifen(c, x - 58, y - 83, 116, 8); linie(c, [[x, y - 74], [x, y - 40]], K, 4); c.strokeStyle = K; c.lineWidth = 6; c.beginPath(); c.arc(x, y - 32, 9, -1.2, 2.6); c.stroke(); c.strokeStyle = "#C6CED9"; c.lineWidth = 3; c.stroke(); quader(c, x, y + 18, 50, 26, 14, "#6F8A8E"); }
  void r;
}

/** Zeppelin im Bau: Spanten auf Böcken, vorn schon mit Hülle, Gerüst und Schweißlicht. */
export const SCHWEISSER: Pkt[] = [[64, -40], [104, 4]];
function zeppelinbau(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(77), H = "#E4574A", ST = "#D6DEEA";
  c.save(); c.translate(x, y); bodenSchatten(c, 8, 56, 210, 34, 0.6); kasten(c, -156, 46, 312, 14, senk(c, 46, 60, GELB, 0.2, 0.3), 2.6); warnstreifen(c, -154, 53, 308, 8);
  for (const X of [-104, -34, 40, 108]) { fuell(c, [[X - 16, 48], [X - 9, 22], [X + 9, 22], [X + 16, 48]], senk(c, 22, 48, BLAU, 0.24, 0.3), 2.4); linie(c, [[X - 11, 44], [X + 9, 26]], "rgba(20,24,40,0.55)", 2.6); }
  const form: Pkt[] = [[-150, -6], [-132, -30], [-84, -48], [-16, -56], [56, -50], [112, -32], [146, -6], [112, 20], [56, 34], [-16, 38], [-84, 32], [-132, 16]];
  c.save(); weich(c, form); c.clip(); c.fillStyle = "#39425A"; c.fillRect(-160, -70, 320, 120); schein(c, 70, -6, 90, "#FFB05A", 0.42);
  for (const X of [-6, 24, 54, 84, 112]) { c.beginPath(); c.ellipse(X, -8, 9, 48 - Math.max(0, X - 50) * 0.36, 0, 0, 6.29); c.strokeStyle = K; c.lineWidth = 7.4; c.stroke(); c.strokeStyle = ST; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = "#FFFFFF"; c.lineWidth = 1.2; c.stroke(); } for (const q of [-34, -18, 0, 17]) { linie(c, [[-20, q * 1.1 - 6], [60, q - 6], [146, -6]], K, 6); linie(c, [[-20, q * 1.1 - 6], [60, q - 6], [146, -6]], ST, 3.4); }
  // Hülle vorn mit gezackter Kante
  const hu: Pkt[] = [[-160, -70], [-4, -70], [4, -46], [-10, -28], [6, -10], [-8, 8], [4, 26], [-6, 46], [-160, 46]]; fuell(c, hu, senk(c, -56, 40, H, 0.3, 0.36), 2.6); for (const X of [-120, -84, -48]) { c.beginPath(); c.moveTo(X, -56); c.quadraticCurveTo(X - 9, -8, X, 40); c.strokeStyle = "rgba(90,16,14,0.55)"; c.lineWidth = 2.2; c.stroke(); } c.fillStyle = "rgba(255,255,255,0.32)"; weich(c, [[-138, -22], [-90, -41], [-20, -49], [-22, -39], [-90, -31], [-132, -14]]); c.fill(); kasten(c, -160, -12, 150, 13, "#FFF1DC", 0); kreis(c, -62, -6, 17, "#FFF1DC", 2.4); fuell(c, [[-71, -1], [-66, -15], [-58, -15], [-53, -1], [-62, 5]], "#4E5A70", 2); c.restore();
  weich(c, form); c.strokeStyle = K; c.lineWidth = 3.2; c.stroke(); for (let i = 0; i < 7; i++) niete(c, 0, -46 + i * 13, 1.8, "#FFE9B0");
  // Gerüst und Kran darüber
  for (const X of [-22, 150]) { linie(c, [[X, 50], [X, -78]], K, 7); linie(c, [[X, 50], [X, -78]], GELB, 4); } linie(c, [[-30, -78], [158, -78]], K, 12); linie(c, [[-30, -78], [158, -78]], GELB, 8); for (let i = 0; i < 9; i++) linie(c, [[-22 + i * 20, -74], [-12 + i * 20, -82]], K, 1.8); linie(c, [[88, -74], [88, -52]], K, 3); kasten(c, 78, -84, 20, 12, ROT, 2.2); for (let i = 0; i < 6; i++) linie(c, [[-22, 44 - i * 19], [-10, 44 - i * 19]], ST, 2.6);
  for (const [a, b] of SCHWEISSER) { schein(c, a, b, 30, "#9FE8FF", 0.7); for (let i = 0; i < 7; i++) { const q = r() * 6.28, l = 7 + r() * 9; linie(c, [[a, b], [a + Math.cos(q) * l, b + Math.sin(q) * l]], "#FFF6C8", 1.4); } }
  c.restore();
}
/** Lampen am Schaltpult, relativ zur Mitte: [x, y, Farbe]. */
export const PULTLICHT: [number, number, string][] = [[-54, -60, "#FF4D4F"], [54, -60, "#FF4D4F"], [-20, 26, "#5CF0B0"], [2, 26, "#FFD23F"], [24, 26, "#5CC8FF"]];
function schaltpult(m: Maler, x: number, y: number): void {
  const c = m.c; c.save(); c.translate(x, y); bodenSchatten(c, 8, 44, 116, 24, 0.6); kasten(c, -74, -42, 148, 60, senk(c, -42, 18, "#5E6C86", 0.24, 0.26), 2.8); fuell(c, [[-82, 38], [-70, 14], [70, 14], [82, 38]], senk(c, 14, 38, "#A9B5C6", 0.24, 0.2), 2.6); kasten(c, -82, 38, 164, 9, "#4E5A70", 2.4);
  for (const [a, w] of [[-44, 36], [0, 40], [42, 34]] as const) { kasten(c, a - w / 2, -32, w, 26, "#14243A", 2.4); c.save(); c.beginPath(); c.rect(a - w / 2 + 2, -30, w - 4, 22); c.clip(); c.strokeStyle = a ? "#5CF0B0" : "#5CC8FF"; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i <= 12; i++) { const X = a - w / 2 + (i * w) / 12, Y = -19 + Math.sin(i * 1.3 + a) * 6; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); c.fillStyle = "rgba(255,255,255,0.14)"; c.fillRect(a - w / 2, -30, w, 6); c.restore(); }
  for (const s of [-1, 1]) { kasten(c, s * 54 - 4, -56, 8, 15, "#333C50", 2); lampe(c, s * 54, -60, 7, ROT, 4); } for (let i = 0; i < 5; i++) { const X = -62 + i * 9; linie(c, [[X, 32], [X + 2, 21 - (i % 3) * 2]], K, 3.6); kreis(c, X + 2, 20 - (i % 3) * 2, 3, i % 2 ? ROT : GELB, 1.4); } for (const [a, b, f] of PULTLICHT.slice(2)) lampe(c, a, b, 4.4, f, 3); kreis(c, 54, 26, 8, ROT, 2.4, K, 5.6); c.restore();
}
export { shade };

// Karte „Kronendach-Netzwerk“: Weg aus Holzplanken hoch in den Baumkronen, Hängebrücken über neblige Schluchten, Baumhausdorf, Seilbahn.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, bretter, fenster, fuell, kasten, kreis, lampe, linie, senk, walze } from "./bau";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { BUSCH_R, blatt, buschBild, fallblatt, pilz } from "./laub";
import { alpha, bodenSchatten, kachel, klecks, rund, schein, setze, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { DSCHUNGEL, DSCHUNGEL2, OHR_R, PALMGRUEN, bluete, farnBild, ohrBild } from "./tropen";
import { amWeg, bohlen, vonAussen, wegAbstand } from "./wege";
import { abschnitte, haengebruecke, wegZug, wegweiser } from "./wege2";

const HOLZ = "#C08A4E", SEIL = "#EBD49A", TIEF = "#062A20", BL = ["#FF6FA8", "#FFB02E", "#FFFFFF", "#B072E8"];
export const KRONENTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, i % 3 === 1 ? ohrBild(m, "d", DSCHUNGEL, i % 3) : buschBild(m, i % 2 ? "dsch" : "dtief", i % 2 ? DSCHUNGEL2 : DSCHUNGEL, i % 4, false), i % 3 === 1 ? OHR_R : BUSCH_R, x, y, 0.84 + z * 0.26, z > 0.5, TIEF);
export const klueftung = (def: MapDef): Pkt[][] => (def.sperrflaechen || []).filter((a) => a.art === "kluft").map((a) => a.punkte.map(([x, y]) => [x * CELL, y < 0 ? -900 : y > 18 ? 1800 : y * CELL] as Pkt));

export function maleKrone(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 191;
  wiese(m, { stufen: ["#0F5A2E", "#1C7A38", "#2E9A42", "#4CB54A", "#72CC50", "#9CE062"], hell: "#C6F582", dunkel: "#0F5A2E" }, S, schattenKarte(def, rt, 0.42));
  kachel(m, "laubdach", 440, (k, wrap) => { const r = wuerfel(S); for (let i = 0; i < 210; i++) { const x = r() * 440, y = r() * 440, w = r() * 6.28, L = 26 + r() * 18, h = r(), t = r() > 0.4 ? DSCHUNGEL2 : PALMGRUEN; wrap(x, y, 50, (X, Y) => blatt(k, X, Y, w, L, L * 0.36, t, 0.3 + h * 0.6, false)); } }, undefined, 0.4);
  for (const P of klueftung(def)) schlucht(m, P, rt, S);
  for (const p of freieStellen(def, rt, S + 7, 9, 250, 96)) if (sichtbar(m, p[0], p[1], 90) && !def.deko.some((q) => Math.hypot(q.position[0] * CELL - p[0], (q.position[1] * CELL - p[1]) * 1.4) < 210)) plattform(c, p[0], p[1], 52, stelleZufall(p), m.fein);
  // Zuerst die Abzweige, zuletzt der Hauptweg: So liegen die Bretter an den Einmündungen sauber übereinander.
  const wege = rt.paths.slice().sort((a, b) => (a.id < b.id ? 1 : -1)); wege.sort((a, b) => Number(vonAussen(a)) - Number(vonAussen(b)));
  for (const p of wege) {
    const luecken = abschnitte(def, rt, "bruecke").concat(abschnitte(def, rt, "seilbahn")).filter((q) => q.p === p).map((q) => q.s).sort((a, b) => a.von - b.von); let von = vonAussen(p) ? -18 : 0.3;
    for (const s of [...luecken, { von: p.length, bis: p.length, art: "" }]) { const bis = s.art === "seilbahn" ? s.von + 0.55 : s.von; if (bis - von > 0.2) steg(m, p, von, bis, S); von = s.art === "seilbahn" ? s.bis - 0.55 : s.bis; }
    for (const s of luecken) if (s.art === "bruecke") haengebruecke(m, p, s.von, s.bis, HOLZ, SEIL, S); else seilschatten(m, p, s.von, s.bis);
    for (const s of luecken) if (s.art === "seilbahn") for (const d of [s.von, s.bis]) { const [x, y] = amWeg(p, d * CELL); if (sichtbar(m, x, y, 120)) mast(c, x, y); }
  }
  for (const p of freieStellen(def, rt, S + 1, 44, 92, 66)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 80)) continue;
    if (w < 0.34) setze(m, farnBild(m, "d", w < 0.17 ? DSCHUNGEL2 : PALMGRUEN, Math.floor(r() * 3)), p[0], p[1], 0.46 + r() * 0.2, r() > 0.5);
    else if (w < 0.66) { const f = BL[Math.floor(r() * 4)]; for (let i = 0; i < 3; i++) bluete(c, p[0] + (i - 1) * 15, p[1] + (r() - 0.5) * 16, 8 + r() * 4, f, r); } else if (w < 0.8) nest(c, p[0], p[1], r); else if (w < 0.92) { pilz(c, p[0], p[1], 9, "#FFB02E", "#FFF1C8", r); pilz(c, p[0] + 14, p[1] + 6, 6, "#FFB02E", "#FFF1C8", r); } else for (let i = 0; i < 4; i++) fallblatt(c, p[0] + (r() - 0.5) * 40, p[1] + (r() - 0.5) * 26, 11, r() * 6.28, ["#FFD23F", "#FF9E3C"][i % 2]);
  }
  const d = def.deko.find((q) => q.typ === "baumhausdorf"); if (d) dorf(m, d.position[0] * CELL, d.position[1] * CELL);
  wegweiser(m, def, rt, "#7A4F2A", "#E0A85C");
  const ps = pflanzen(def, rt, S, 76, (_x, _y, z) => ({ art: z > 0.7 ? "ohr" : z > 0.34 ? "busch" : "hell", s: 0.8 + z * 0.36 }), 50, 98).filter((p) => !klueftung(def).some((P) => { const [a, b] = [Math.min(...P.map((q) => q[0])), Math.max(...P.map((q) => q[0]))]; return p.x > a - 50 && p.x < b + 50; }));
  malePflanzen(m, ps, (p) => (p.art === "ohr" ? { b: ohrBild(m, "d", DSCHUNGEL, Math.floor(p.v * 3)), r: OHR_R } : { b: buschBild(m, p.art === "hell" ? "dsch" : "dtief", p.art === "hell" ? DSCHUNGEL2 : DSCHUNGEL, Math.floor(p.v * 4), false), r: BUSCH_R }), TIEF);
  maleTore(m, rt, KRONENTOR);
}
type Weg = MapRuntime["paths"][number];
/** Plankenweg: tragende Balken an den Seiten, darüber die Bretter. */
function steg(m: Maler, p: Weg, von: number, bis: number, S: number): void {
  const c = m.c, zieh = (o: number, dy: number, w: number, f: string) => { c.beginPath(); for (let s = von * CELL; s <= bis * CELL + 0.1; s += 10) { const [x, y] = amWeg(p, Math.min(s, bis * CELL), o); if (s === von * CELL) c.moveTo(x, y + dy); else c.lineTo(x, y + dy); } c.lineWidth = w; c.strokeStyle = f; c.stroke(); };
  c.save(); c.lineCap = "butt"; c.lineJoin = "round"; for (const [w, a] of [[104, 0.12], [92, 0.2]] as const) zieh(0, 9, w, alpha(TIEF, a)); zieh(0, 9, 74, "#4A2C16"); zieh(0, 1, 72, "#6E4524"); bohlen(m, p, von, bis, HOLZ, S + Math.round(von * 7)); for (const o of [-31, 31]) { zieh(o, 0, 7.4, "#4A2C16"); zieh(o, -0.8, 4.6, "#E0B274"); } c.restore();
}
/** Runde Plattform aus Brettern mit Seilgeländer. */
function plattform(c: Ctx, x: number, y: number, R: number, r: () => number, fein: boolean): void {
  bodenSchatten(c, x + 6, y + 12, R * 2.1, R * 1.9, 0.5, TIEF); kreis(c, x, y + 8, R, "#5A3418", 2.6, K, R * 0.92); kreis(c, x, y, R, "#A8713C", 2.6, K, R * 0.92); c.save(); c.beginPath(); c.ellipse(x, y, R - 1.4, R * 0.92 - 1.4, 0, 0, 6.29); c.clip(); c.translate(x, y); c.rotate(r() * 0.8 - 0.4);
  for (let i = -5; i < 5; i++) { const Y = i * R * 0.22, f = shade("#C8935A", (r() - 0.5) * 0.26), g = c.createLinearGradient(0, Y, 0, Y + R * 0.22); g.addColorStop(0, shade(f, 0.16)); g.addColorStop(1, shade(f, -0.16)); kasten(c, -R * 1.2, Y, R * 2.4, R * 0.22, g, 1.7, "#5A3418"); if (fein) { const X = (r() - 0.5) * R * 1.4; linie(c, [[X, Y], [X, Y + R * 0.22]], "#5A3418", 1.7); for (const q of [-4, 4]) kreis(c, X + q, Y + R * 0.11, 1.4, "#3A2010"); linie(c, [[-R, Y + R * 0.07], [R, Y + R * 0.09]], "rgba(90,52,24,0.35)", 1); } }
  c.restore(); for (const [w, f] of [[6, "#5A3418"], [3.4, SEIL]] as const) { c.beginPath(); c.ellipse(x, y, R - 4, R * 0.92 - 4, 0, 0, 6.29); c.strokeStyle = f; c.lineWidth = w; c.stroke(); } for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, X = x + Math.cos(a) * (R - 4), Y = y + Math.sin(a) * (R * 0.92 - 4); kreis(c, X, Y + 1.6, 5, "#5A3418"); kreis(c, X, Y, 4.6, "#E0B274", 1.7); }
}
/** Schlucht: tief unten Baumkronen, Fluss und Nebel; an den Rändern hängen Blätter und Lianen über. */
function schlucht(m: Maler, P: Pkt[], rt: MapRuntime, S: number): void {
  const c = m.c, r = wuerfel(S + Math.round(P[3][0])); let a = 1e9, b = -1e9; for (const [x] of P) { a = Math.min(a, x); b = Math.max(b, x); } const pfad = () => rund(c, P, 14);
  c.save(); pfad(); c.clip(); c.fillStyle = "#3F9C82"; c.fillRect(a, m.A.y0 - 5, b - a, m.A.y1 - m.A.y0 + 10);
  for (let i = 0; i < 330; i++) { const x = a + r() * (b - a), y = -900 + (i / 330) * 2700 + r() * 20, R = 15 + r() * 15, f = ["#3C9A80", "#338C74", "#4AAA8A", "#5CBC98"][Math.floor(r() * 4)], Q = klecks(x, y, R, R * 0.84, r, 9, 0.2), L = klecks(x - R * 0.24, y - R * 0.26, R * 0.5, R * 0.4, r, 7, 0.2); if (!sichtbar(m, x, y, 40)) continue; weich(c, Q.map(([u, v]) => [u + 2, v + 5] as Pkt)); c.fillStyle = "rgba(8,60,60,0.5)"; c.fill(); weich(c, Q); c.fillStyle = f; c.fill(); weich(c, L); c.fillStyle = "rgba(200,255,200,0.3)"; c.fill(); }
  const F: Pkt[] = []; for (let y = -900; y <= 1800; y += 60) F.push([(a + b) / 2 + Math.sin(y / 170 + a) * (b - a) * 0.17, y]); for (const [w, f] of [[15, "rgba(12,80,96,0.5)"], [10, "#5CC8DC"], [2.6, "rgba(230,252,255,0.75)"]] as const) { c.beginPath(); F.forEach(([x, y], i) => { if (!i) c.moveTo(x, y); else { const [u, v] = F[i - 1]; c.quadraticCurveTo(u, v, (x + u) / 2, (y + v) / 2); } }); c.strokeStyle = f; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); }
  for (let i = 0; i < 26; i++) { const x = a + r() * (b - a), y = -900 + i * 104 + r() * 50, R = 60 + r() * 50; if (sichtbar(m, x, y, 120)) schein(c, x, y, R, "#EAFFF6", 0.26); }
  // Schatten und Laubwand unter der Kante
  for (const [w, q] of [[96, 0.14], [66, 0.2], [42, 0.3], [22, 0.5]] as const) { pfad(); c.strokeStyle = alpha("#0A4A36", q); c.lineWidth = w; c.stroke(); } c.restore();
  // Überhängende Zweige, Farne und Lianen an beiden Rändern, in wechselnder Dichte
  const lagen: { x: number; y: number; g: number; v: number; art: number; sp: boolean }[] = [];
  for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], l = Math.hypot(bx - ax, by - ay); if (Math.abs(by - ay) < 8) continue; const s0 = by > ay ? 1 : -1;
    for (let s = 0; s < l; s += 19) { const t = s / l, y = ay + (by - ay) * t + (r() - 0.5) * 16, x0 = ax + (bx - ax) * t, dicht = 0.5 + 0.5 * Math.sin(y / 74 + s0 * 2 + a), z = r(), q = r(), L = 20 + r() * 34, li = r(), sp = r() > 0.5, v = Math.floor(r() * 4), g = 0.16 + dicht * 0.2 + z * 0.1, x = x0 - s0 * (10 + q * 26 * dicht); if (!sichtbar(m, x, y, 80) || wegAbstand(rt, x0, y) < 60) continue;
      if (li > 0.6) { c.beginPath(); c.moveTo(x0 + s0 * 2, y); c.quadraticCurveTo(x0 + s0 * 17, y + L * 0.5, x0 + s0 * 13, y + L); c.strokeStyle = "#0F5A2E"; c.lineWidth = 4; c.stroke(); c.strokeStyle = "#5CB848"; c.lineWidth = 2; c.stroke(); for (let k = 1; k < 4; k++) blatt(c, x0 + s0 * 14, y + (L * k) / 3.4, k % 2 ? 0.5 : 2.6, 12, 4.4, DSCHUNGEL2, 0.6, false); }
      lagen.push({ x, y, g, v, art: z > 0.72 ? 2 : z > 0.4 ? 1 : 0, sp }); } }
  lagen.sort((p, q) => p.y - q.y); for (const k of lagen) { if (k.art === 2) setze(m, farnBild(m, "d", k.v % 2 ? DSCHUNGEL2 : PALMGRUEN, k.v % 3), k.x, k.y, k.g * 1.5, k.sp); else setze(m, buschBild(m, k.art ? "dsch" : "dtief", k.art ? DSCHUNGEL2 : DSCHUNGEL, k.v, false), k.x, k.y, k.g, k.sp); }
}
function seilschatten(m: Maler, p: Weg, von: number, bis: number): void { const c = m.c; c.save(); c.setLineDash([12, 9]); wegZug(c, p, von + 0.5, bis - 0.5, 0, 8); c.lineWidth = 5; c.strokeStyle = alpha(TIEF, 0.36); c.stroke(); c.setLineDash([]); c.restore(); }
/** Seilbahnmast hinter dem Weg; das Seil läuft 46 Einheiten über dem Wegpunkt über die Rolle. */
function mast(c: Ctx, x: number, y: number): void {
  bodenSchatten(c, x + 8, y - 26, 46, 14, 0.5, TIEF); for (const s of [-1, 1]) { linie(c, [[x + s * 23, y - 28], [x + s * 7, y - 92]], K, 11.6); linie(c, [[x + s * 23, y - 28], [x + s * 7, y - 92]], s < 0 ? "#C8935A" : "#9A6432", 7.4); } for (const Y of [-44, -62]) { linie(c, [[x - 18, y + Y], [x + 18, y + Y]], K, 7); linie(c, [[x - 18, y + Y], [x + 18, y + Y]], "#B07A44", 3.8); }
  fuell(c, [[x - 30, y - 84], [x, y - 110], [x + 30, y - 84], [x + 25, y - 78], [x - 25, y - 78]], senk(c, y - 110, y - 78, "#D8553F", 0.2, 0.24), 2.6); linie(c, [[x, y - 78], [x, y - 46]], K, 6); linie(c, [[x, y - 78], [x, y - 46]], "#A9B4C2", 3); kreis(c, x, y - 46, 12, "#F2C14E", 2.6); kreis(c, x, y - 46, 6.4, "#5C6B8A", 2); for (let i = 0; i < 5; i++) { const a = i * 1.257; linie(c, [[x + Math.cos(a) * 7, y - 46 + Math.sin(a) * 7], [x + Math.cos(a) * 11, y - 46 + Math.sin(a) * 11]], "#8A5A14", 1.8); } lampe(c, x - 21, y - 73, 4, "#FFD23F", 5);
}
function nest(c: Ctx, x: number, y: number, r: () => number): void { bodenSchatten(c, x + 3, y + 6, 26, 12, 0.45, TIEF); kreis(c, x, y + 2, 17, "#6E4524", 2, K, 10); kreis(c, x, y - 1, 13, "#4A2C16", 0, K, 6.6); for (const a of [-6, 1, 7]) { kreis(c, x + a, y - 3, 4.6, ["#BFE9F2", "#FFF1DC"][Math.floor(r() * 2)], 1.4, K, 5.8); kreis(c, x + a - 1.4, y - 5, 1.2, "#FFFFFF"); } for (let i = 0; i < 16; i++) { const a = r() * 3.14, X = x + Math.cos(a) * 16, Y = y + 2 + Math.sin(a) * 8; linie(c, [[X - 6, Y + (r() - 0.5) * 5], [X + 6, Y + (r() - 0.5) * 5]], ["#B58450", "#8A5A2E", "#D6A868"][i % 3], 1.8); } }

/** Kleines Baumhaus: Plattform auf Stützen, Bretterwand, Blätterdach; (x, y) = Mitte der Plattform, b = Breite. */
export function hausInDerKrone(c: Ctx, x: number, y: number, b: number, dach: string, r: () => number, fein: boolean, licht = true): void {
  const h = b * 0.56; kasten(c, x - b * 0.6, y, b * 1.2, b * 0.11, senk(c, y, y + b * 0.11, "#D6A868", 0.14, 0.3), 2.4); for (let i = 1; i < 8; i++) linie(c, [[x - b * 0.6 + i * b * 0.15, y + 1], [x - b * 0.6 + i * b * 0.15, y + b * 0.1]], "rgba(70,38,14,0.5)", 1.4);
  bretter(c, x - b * 0.42, y - h, b * 0.84, h, 6, "#C08A4E", r, fein, 2.4); fenster(c, x - b * 0.33, y - h * 0.74, b * 0.24, h * 0.42, "#7A4A26", licht, "#FFC45A"); c.beginPath(); c.moveTo(x + b * 0.05, y); c.lineTo(x + b * 0.05, y - h * 0.5); c.quadraticCurveTo(x + b * 0.18, y - h * 0.86, x + b * 0.31, y - h * 0.5); c.lineTo(x + b * 0.31, y); c.closePath(); c.fillStyle = senk(c, y - h * 0.8, y, "#6E4524", 0.16, 0.3); c.fill(); c.strokeStyle = K; c.lineWidth = 2.2; c.stroke(); kreis(c, x + b * 0.26, y - h * 0.3, 1.9, "#F2C14E");
  // Dach aus Blattlagen
  for (let j = 3; j >= 0; j--) { const Y = y - h * 0.92 - (3 - j) * b * 0.13, w = b * (0.34 + j * 0.115), n = 5 + j * 2; for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * 2 - 1; blatt(c, x + q * w * 0.94, Y - b * 0.14, 1.571 - q * 0.42, b * 0.27, b * 0.1, { tief: shade(dach, -0.66), dunkel: shade(dach, -0.36), mittel: dach, hell: shade(dach, 0.24), licht: shade(dach, 0.5) }, 0.35 + r() * 0.4, false); } } kreis(c, x, y - h * 0.92 - b * 0.55, b * 0.06, "#D8553F", 2); if (licht) lampe(c, x + b * 0.46, y - h * 0.5, b * 0.05, "#FFC45A", 6);
}
/** Fenster und Laternen des Dorfs, relativ zur Mitte. */
export const DORFLICHT: Pkt[] = [[-98, 16], [62, -34], [-16, 32], [106, 34]];
function dorf(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(47); c.save(); c.translate(x, y); bodenSchatten(c, 8, 62, 262, 52, 0.55, TIEF); for (const [a, b, s, v] of [[-86, -46, 0.56, 0], [8, -76, 0.6, 1], [94, -58, 0.56, 2], [-126, 0, 0.42, 3], [130, -6, 0.42, 1]] as const) setze(m, buschBild(m, v % 2 ? "dsch" : "dtief", v % 2 ? DSCHUNGEL2 : DSCHUNGEL, v, false), a, b, s, v > 1);
  // Stämme
  for (const [X, b, o] of [[-62, 21, 34], [64, 19, -16]] as const) { fuell(c, [[X - b * 1.6, 74], [X - b, 40], [X - b * 0.9, o], [X + b * 0.9, o], [X + b, 42], [X + b * 1.7, 74], [X + b * 0.5, 66], [X, 77], [X - b * 0.6, 66]], walze(c, X - b * 1.5, X + b * 1.5, "#94603A"), 2.8); for (let i = 0; i < 4; i++) linie(c, [[X - b * 0.6 + i * b * 0.4, o + 14], [X - b * 0.7 + i * b * 0.46, 60]], "rgba(60,30,12,0.55)", 1.8); }
  // Leiter, Häuser, Brücke
  hausInDerKrone(c, 64, -14, 86, "#E0A23C", r, m.fein); hausInDerKrone(c, -62, 36, 94, "#4FAE42", r, m.fein);
  { const an = (t: number): Pkt => [-4 + 26 * t, 38 - 50 * t + 26 * t * (1 - t)]; for (let i = 0; i < 5; i++) { const [X, Y] = an((i + 0.5) / 5); kasten(c, X - 4, Y - 2, 8, 6, "#D6A868", 1.6); } for (const d of [-13, 0]) { c.beginPath(); for (let i = 0; i <= 8; i++) { const [X, Y] = an(i / 8); if (i) c.lineTo(X, Y + d); else c.moveTo(X, Y + d); } c.strokeStyle = K; c.lineWidth = 4; c.stroke(); c.strokeStyle = SEIL; c.lineWidth = 2; c.stroke(); } }
  for (const X of [84, 98]) { linie(c, [[X, -6], [X + 5, 72]], K, 5.4); linie(c, [[X, -6], [X + 5, 72]], "#D6A868", 3); } for (let i = 0; i < 8; i++) { linie(c, [[84 + i * 0.6, 4 + i * 9], [98 + i * 0.6, 4 + i * 9]], K, 5); linie(c, [[84 + i * 0.6, 4 + i * 9], [98 + i * 0.6, 4 + i * 9]], "#E8C48A", 2.8); }
  for (const [a, b, s, v] of [[-128, 60, 0.36, 2], [-10, 72, 0.32, 0], [26, 66, 0.3, 3], [126, 62, 0.38, 1]] as const) setze(m, buschBild(m, "dsch", DSCHUNGEL2, v, false), a, b, s, v > 1); for (const [a, b, f] of [[-120, 48, 0], [18, 58, 1], [120, 48, 3]] as const) bluete(c, a, b, 10, BL[f], r); for (const [a, b] of DORFLICHT.slice(2)) { linie(c, [[a, b - 14], [a, b - 4]], K, 2); lampe(c, a, b, 5.4, "#FFC45A", 6); } schein(c, 0, 0, 120, "#FFE08A", 0.14); c.restore();
}

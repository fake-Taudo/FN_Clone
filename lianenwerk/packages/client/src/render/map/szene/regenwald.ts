// Karte „Regenwald-Terrassen“: dichter Dschungel mit Palmen und Riesenblättern, bemooste Felsstufen, ein Wasserfall.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { freieStellen, malePflanzen, maleTore, pflanzen, schattenKarte, setzePflanze, stelleZufall } from "./bewuchs";
import { wiese } from "./boden";
import { BUSCH_R, buschBild, graesBueschel, pilz, stein } from "./laub";
import { alpha, bodenSchatten, klecks, ortSeed, oval, rund, schein, setze, shade, sichtbar, weich, wuerfel, zug, type Maler, type Pkt } from "./malkasten";
import { DSCHUNGEL, DSCHUNGEL2, OHR_R, PALME_R, PALMGRUEN, bluete, farnBild, ohrBild, ohrblatt, palmeBild } from "./tropen";
import { pfad, wegAbstand, wegGras } from "./wege";
import { abschnitte, haengebruecke } from "./wege2";

export const DGRAS: [string, string, string] = ["#1F8A3A", "#46AE3E", "#8FDC55"];
const BLUETEN = ["#FF5C8A", "#FF8A2E", "#B072E8", "#FFD23F"];
const FELS = "#7D8A78";

export const DSCHUNGELTOR = (m: Maler, x: number, y: number, z: number, i: number): void =>
  i % 3 === 1 ? setzePflanze(m, palmeBild(m, "d", PALMGRUEN, i % 3), PALME_R, x, y + 30, 0.76 + z * 0.2, z > 0.5, "#062218") : setzePflanze(m, i % 2 ? ohrBild(m, "d", DSCHUNGEL, i % 3) : buschBild(m, "dsch", DSCHUNGEL2, i % 4, false), i % 2 ? OHR_R : BUSCH_R, x, y, 0.8 + z * 0.24, z > 0.5, "#062218");

export function maleRegenwald(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 41;
  wiese(m, { stufen: ["#0B4A2A", "#157036", "#239040", "#3BAC45", "#5CC44B", "#84D858"], hell: "#B4F57A", dunkel: "#0C5A2C" }, S, schattenKarte(def, rt, 0.5));
  stufen(m, def, rt, S);
  pfad(m, rt, "#D8B27A", "#7C5630", S);
  trittsteine(m, rt, S);
  wegGras(m, rt, DGRAS, S, 38, 0.66, 15);
  // Farne, Blüten, Blätter, Steine
  for (const p of freieStellen(def, rt, S + 1, 58, 78, 66)) {
    const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 80)) continue;
    if (w < 0.4) setze(m, farnBild(m, "d", w < 0.2 ? DSCHUNGEL2 : PALMGRUEN, Math.floor(r() * 3)), p[0], p[1], 0.52 + r() * 0.26, r() > 0.5);
    else if (w < 0.7) { const f = BLUETEN[Math.floor(r() * 4)]; for (let i = 0; i < 5; i++) ohrblatt(c, p[0], p[1], i * 1.26 + r(), 17 + r() * 7, DSCHUNGEL2, 0.35 + r() * 0.3); for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) bluete(c, p[0] + (r() - 0.5) * 30, p[1] - 3 + (r() - 0.5) * 20, 8 + r() * 4, f, r); }
    else if (w < 0.85) { stein(c, p[0], p[1], 9 + r() * 9, FELS, r, "#6FBF3E"); graesBueschel(c, p[0] - 8, p[1] + 11, 14, DGRAS, r, 6); }
    else { pilz(c, p[0], p[1], 9, "#FF8A2E", "#FFF1C8", r); pilz(c, p[0] + 15, p[1] + 6, 6, "#FF8A2E", "#FFF1C8", r); }
  }
  if (m.fein) for (const p of freieStellen(def, rt, S + 2, 60, 74)) { const r = stelleZufall(p); if (sichtbar(m, p[0], p[1], 30)) graesBueschel(c, p[0], p[1], 15 + r() * 10, DGRAS, r, 7); }
  const w = def.deko.find((d) => d.typ === "wasserfall"); if (w) wasserfall(m, w.position[0] * CELL, w.position[1] * CELL);
  const ps = pflanzen(def, rt, S, 72, (x, y, z, n) => (x > 1330 && y < 330 && y > -200 ? null : n > 0.52 && z > 0.45 ? { art: "palme", s: 0.8 + z * 0.3 } : z > 0.6 ? { art: "ohr", s: 0.8 + z * 0.26 } : { art: z > 0.3 ? "busch" : "hell", s: 0.76 + z * 0.4 }), 50, 100);
  malePflanzen(m, ps, (p) => (p.art === "palme" ? { b: palmeBild(m, "d", PALMGRUEN, Math.floor(p.v * 3)), r: PALME_R } : p.art === "ohr" ? { b: ohrBild(m, "d", DSCHUNGEL, Math.floor(p.v * 3)), r: OHR_R } : { b: buschBild(m, p.art === "hell" ? "dsch" : "dtief", p.art === "hell" ? DSCHUNGEL2 : DSCHUNGEL, Math.floor(p.v * 4), false), r: BUSCH_R }), "#062218", 0.5);
  for (const { p, s } of abschnitte(def, rt, "bruecke")) haengebruecke(m, p, s.von, s.bis, "#A9743E", "#E3C78A", S);
  maleTore(m, rt, DSCHUNGELTOR);
}

/** Bemooste Felskanten: Das Gelände fällt in Stufen ab. An Wegen bleiben Lücken. */
function stufen(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, linien: Pkt[][] = [[[-300, 330], [90, 300], [250, 318], [420, 300], [640, 262], [820, 282], [1010, 268], [1180, 288], [1330, 330]], [[-300, 540], [130, 560], [250, 520], [430, 545], [620, 575], [830, 545], [1010, 520], [1160, 535], [1290, 580], [1480, 560], [1900, 600]]];
  linien.forEach((L, j) => {
    for (let i = 0; i < L.length - 1; i++) {
      const [ax, ay] = L[i], [bx, by] = L[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 46));
      for (let k = 0; k < n; k++) {
        const q = (k + 0.5) / n, x = ax + (bx - ax) * q, y = ay + (by - ay) * q, r = wuerfel(ortSeed(x, y, S + j));
        if (!sichtbar(m, x, y, 80) || wegAbstand(rt, x, y) < 74 || (x > 1370 && y < 340) || rt.isBlocked(x / CELL, y / CELL) || def.hindernisse.some((o) => Math.hypot(o.position[0] * CELL - x, o.position[1] * CELL - y) < o.radius * CELL + 44) || Math.hypot(def.herzbaum![0] * CELL - x, def.herzbaum![1] * CELL - y) < 130 || r() < 0.05) continue;
        const b = 27 + r() * 9, h = 13 + r() * 13, Y = y + (r() - 0.5) * 15;
        bodenSchatten(c, x + 5, Y + h * 0.9, b * 1.5, 17, 0.5, "#062218");
        const front: Pkt[] = [[x - b, Y - 4], [x + b, Y - 5 + r() * 4], [x + b * 0.95, Y + h * 0.8], [x + b * 0.2, Y + h], [x - b * 0.96, Y + h * 0.85]];
        rund(c, front, 5); const g = c.createLinearGradient(0, Y - 4, 0, Y + h); g.addColorStop(0, shade(FELS, 0.1)); g.addColorStop(1, shade(FELS, -0.45)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(FELS, -0.68); c.lineWidth = 2.2; c.stroke();
        c.strokeStyle = alpha(shade(FELS, -0.6), 0.6); c.lineWidth = 1.3; for (let u = 0; u < 3; u++) { const X = x + (r() - 0.5) * b * 1.5; c.beginPath(); c.moveTo(X, Y + 1); c.lineTo(X + (r() - 0.5) * 8, Y + h * 0.8); c.stroke(); }
        rund(c, klecks(x, Y - 6, b * 1.12, 8.5, r, 13, 0.4), 4); c.fillStyle = "#2F8E34"; c.fill(); c.strokeStyle = "#125024"; c.lineWidth = 1.6; c.stroke(); rund(c, klecks(x - 2, Y - 8, b * 0.98, 5.4, r, 12, 0.4), 3); c.fillStyle = "#6CC843"; c.fill();
        if (m.fein) for (let u = 0; u < 4; u++) { const X = x + (r() - 0.5) * b * 1.8, l = 7 + r() * 13; c.strokeStyle = r() > 0.5 ? "#4FA83A" : "#2B7A2E"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(X, Y - 2); c.quadraticCurveTo(X + 2, Y + l * 0.5, X - 1, Y + l); c.stroke(); }
      }
    }
  });
}

/** Flache Trittsteine im Erdweg. */
function trittsteine(m: Maler, rt: MapRuntime, S: number): void {
  if (!m.fein) return;
  const c = m.c;
  for (const p of rt.paths) for (let s = -300; s < p.length * CELL - 90; s += 58) {
    const r = wuerfel(Math.round(s * 3) + S + p.id.charCodeAt(1)), t = [0, 0, 0]; p.sample(Math.max(0, s) / CELL, t); const x = t[0] * CELL + (s < 0 ? Math.cos(t[2]) * s : 0) + (r() - 0.5) * 26, y = t[1] * CELL + (s < 0 ? Math.sin(t[2]) * s : 0) + (r() - 0.5) * 26, R = 11 + r() * 7; if (r() < 0.3 || !sichtbar(m, x, y, 30)) continue;
    const P = klecks(x, y, R, R * 0.74, r, 8, 0.2); rund(c, P.map(([a, b]) => [a, b + 3] as Pkt), 4); c.fillStyle = "rgba(50,30,12,0.7)"; c.fill(); rund(c, P, 4); const g = c.createLinearGradient(x, y - R, x, y + R); g.addColorStop(0, "#C9C6AE"); g.addColorStop(1, "#8D8C78"); c.fillStyle = g; c.fill(); c.strokeStyle = "#4C4636"; c.lineWidth = 1.5; c.stroke(); c.fillStyle = alpha("#FFFFFF", 0.28); oval(c, x - R * 0.25, y - R * 0.3, R * 0.5, R * 0.2); c.fill(); if (r() > 0.6) { rund(c, klecks(x + R * 0.4, y + R * 0.1, R * 0.4, R * 0.24, r, 8, 0.5), 2); c.fillStyle = "#6DB83C"; c.fill(); }
  }
}

/** Unterkante des Wasserfalls und Becken, relativ zur Mitte (für Gischt und Ringe). */
export const FALL: Pkt = [-6, 52];
/** Felswand mit Wasserfall, der in ein Becken stürzt. */
function wasserfall(m: Maler, x: number, y: number): void {
  const c = m.c, r = wuerfel(77);
  c.save(); c.translate(x, y);
  bodenSchatten(c, 0, 96, 190, 70, 0.55, "#062218");
  // Becken
  const B: Pkt[] = klecks(-4, 74, 104, 50, wuerfel(5), 16, 0.12);
  weich(c, B.map(([a, b]) => [a * 1.13, (b - 74) * 1.18 + 76] as Pkt)); c.fillStyle = "#4A5547"; c.fill(); weich(c, B); const g = c.createRadialGradient(-6, 56, 8, 0, 74, 110); g.addColorStop(0, "#C8FBFF"); g.addColorStop(0.3, "#4FD3E8"); g.addColorStop(0.7, "#1E9CC4"); g.addColorStop(1, "#0F6C98"); c.fillStyle = g; c.fill(); c.strokeStyle = alpha("#E8FFFF", 0.7); c.lineWidth = 3; c.stroke();
  // Felswand aus Blöcken, von hinten nach vorn
  for (let j = 0; j < 7; j++) for (let i = -7; i <= 9; i++) {
    const X = i * 46 + (j % 2) * 22 + (r() - 0.5) * 14, Y = -250 + j * 44 + (r() - 0.5) * 12 + Math.abs(X + 5) * 0.05, br = 27 + r() * 9, h = 25 + r() * 6; if (Math.abs(X + 5) < 33 && j > 0) continue; if (j === 6 && Math.abs(X + 5) < 62) continue; if (X < -150 + j * 9 + (r() - 0.5) * 30) continue;
    const f = shade(FELS, (r() - 0.5) * 0.2 - (6 - j) * 0.02), P: Pkt[] = [[X - br, Y + h], [X - br * 0.9, Y - h * 0.6], [X - br * 0.2, Y - h], [X + br * 0.8, Y - h * 0.75], [X + br, Y + h * 0.9]];
    rund(c, P, 9); const q = c.createLinearGradient(0, Y - h, 0, Y + h); q.addColorStop(0, shade(f, 0.28)); q.addColorStop(0.45, f); q.addColorStop(1, shade(f, -0.45)); c.fillStyle = q; c.fill(); c.strokeStyle = shade(f, -0.7); c.lineWidth = 2.6; c.stroke();
    c.strokeStyle = alpha("#FFFFFF", 0.26); c.lineWidth = 2.4; c.beginPath(); c.moveTo(X - br * 0.75, Y - h * 0.48); c.lineTo(X - br * 0.2, Y - h * 0.82); c.lineTo(X + br * 0.65, Y - h * 0.62); c.stroke();
    if (r() > 0.4) { rund(c, klecks(X, Y - h * 0.82, br * 0.8, 8, r, 11, 0.5), 3); c.fillStyle = "#2F8E34"; c.fill(); rund(c, klecks(X - 2, Y - h * 0.9, br * 0.64, 5, r, 10, 0.5), 3); c.fillStyle = "#74CB45"; c.fill(); }
  }
  // Der Fall
  const F: Pkt[] = [[-36, -250], [24, -250], [28, -90], [34, 40], [36, 60], [-50, 60], [-46, 30], [-38, -90]];
  c.beginPath(); F.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); const w = c.createLinearGradient(-46, 0, 34, 0); w.addColorStop(0, "#58C6E4"); w.addColorStop(0.3, "#C9F6FF"); w.addColorStop(0.55, "#8FE4F6"); w.addColorStop(0.8, "#E2FCFF"); w.addColorStop(1, "#48B6DA"); c.fillStyle = w; c.fill(); c.strokeStyle = "#1B6E8C"; c.lineWidth = 2.4; c.stroke();
  c.save(); c.clip(); for (let i = 0; i < 26; i++) { const X = -44 + r() * 76, l = 40 + r() * 120, Y = -250 + r() * 280; c.strokeStyle = alpha(r() > 0.4 ? "#FFFFFF" : "#3FA9CF", 0.55); c.lineWidth = 1.4 + r() * 3; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + 2, Y + l / 2, X - 2, Y + l); c.stroke(); } c.restore();
  schein(c, -6, 56, 74, "#C8FBFF", 0.5);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28, X = -6 + Math.cos(a) * (30 + r() * 26), Y = 60 + Math.sin(a) * 11; oval(c, X, Y, 9 + r() * 9, 7 + r() * 5); c.fillStyle = alpha("#FFFFFF", 0.62); c.fill(); }
  // Steine und Farne am Becken
  for (const [a, b, s] of [[-116, 74, 17], [-92, 106, 22], [-44, 124, 15], [22, 126, 19], [74, 112, 24], [106, 82, 16]] as const) stein(c, a, b, s, FELS, r, "#6FBF3E");
  c.restore();
  for (const [a, b, s, v] of [[-128, 40, 0.86, 0], [-150, -40, 0.9, 2], [-168, -130, 0.8, 0], [-96, -4, 0.6, 1], [-136, 96, 0.62, 1], [48, 134, 0.6, 2], [110, 124, 0.8, 0], [-60, -120, 0.7, 1], [64, -96, 0.66, 2]] as const) setze(m, farnBild(m, "d", v === 1 ? PALMGRUEN : DSCHUNGEL2, v), x + a, y + b, s, v === 2);
}
export const wasserfallStreifen = (c: Ctx, x: number, y: number, t: number): void => {
  c.lineCap = "round"; for (let i = 0; i < 9; i++) { const r = wuerfel(i * 5 + 2), X = x - 40 + r() * 70, q = (t * (0.5 + r() * 0.25) + r()) % 1, Y = y - 240 + q * 280; c.strokeStyle = alpha("#FFFFFF", 0.75 * Math.sin(q * 3.14)); c.lineWidth = 2.6; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 1, Y + 38); c.stroke(); }
};
export { zug };

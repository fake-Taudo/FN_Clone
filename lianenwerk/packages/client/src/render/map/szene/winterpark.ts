// Karte „Winterpark“: ein Stadtpark im Abendlicht, tief verschneit. Unter dem Schnee schimmern rote Ziegelwege hervor,
// in der Mitte plätschert ein gemauerter Springbrunnen, ringsum warme Laternen und verschneite Hecken.
import type { MapDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { fuell, kasten, kreis, linie, senk, zylinder } from "./bau";
import { freieStellen, pflanzen, setzePflanze, stelleZufall } from "./bewuchs";
import { BUSCH_R, buschBild, graesBueschel, type Laubton } from "./laub";
import { mod, type LebenBild } from "./leben";
import { alpha, bodenSchatten, farbfeld, fbm, klecks, oval, rampe, rund, schein, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { flocke, schneeball } from "./schneewald";
import { alle, amWeg, vonAussen, wegBis } from "./wege";

const HECKE: Laubton = { tief: "#2A3550", dunkel: "#5B6A80", mittel: "#8E9DB0", hell: "#D3DDE9", licht: "#FFFFFF", rippe: "#7E8DA4" };
const SCHATTEN = "#3A3E86", ZIEGEL = ["#C2452E", "#B83C28", "#CE5638", "#D86A4A", "#A83424"], BX = 800, BY = 447.5;
export const PARKTOR = (m: Maler, x: number, y: number, z: number, i: number): void => setzePflanze(m, buschBild(m, "schneehecke", HECKE, i % 4, true), BUSCH_R, x, y, 0.72 + z * 0.2, z > 0.5, SCHATTEN);

const laternen = (def: MapDef): { x: number; y: number; v: number }[] => def.deko.filter((d) => d.typ === "parklaterne").map((d) => ({ x: d.position[0] * CELL, y: d.position[1] * CELL, v: d.variante || 0 }));

export function maleWinterpark(m: Maler, def: MapDef, rt: MapRuntime): void {
  const c = m.c, S = 391, f = rampe(["#7E88D2", "#98A2DE", "#B4BCEA", "#CDD3F2", "#E4E8FA", "#F4F6FD", "#FFFFFF"]);
  farbfeld(m, m.fein ? 10 : 18, (x, y, aus) => { const d = Math.hypot((x - 800) / 760, (y - 440) / 470); f(1.06 - d * d * 0.86 + (fbm(x / 240, y / 150, S, 3) - 0.45) * 0.5 + (fbm(x / 50, y / 40, S + 4, 2) - 0.45) * 0.08, aus); });
  const r = wuerfel(S); for (let i = 0; i < 90; i++) { const r = wuerfel(94026 + i * 37); const x = -500 + r() * 2600, y = -300 + r() * 1500, w = 50 + r() * 130; if (!sichtbar(m, x, y, w)) continue; c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 0.4, y - 16, x + w * 0.2, y - 20, x + w, y + 4); c.bezierCurveTo(x + w * 0.2, y - 6, x - w * 0.4, y - 4, x - w, y); c.fillStyle = alpha("#FFFFFF", 0.3); c.fill(); c.beginPath(); c.moveTo(x - w, y + 2); c.bezierCurveTo(x - w * 0.4, y + 2, x + w * 0.2, y, x + w, y + 8); c.strokeStyle = alpha("#8C96DC", 0.22); c.lineWidth = 3; c.stroke(); }
  // warme Lichtkegel der Laternen
  for (const l of laternen(def)) { const dx = l.v === 2 ? 40 : l.v === 3 ? -40 : 0, dy = l.v === 1 ? -14 : 30; c.save(); c.translate(l.x + dx, l.y + dy); c.scale(1, l.v > 1 ? 1.25 : 0.72); const g = c.createRadialGradient(0, 0, 8, 0, 0, 150); g.addColorStop(0, "rgba(255,246,176,0.95)"); g.addColorStop(0.35, "rgba(255,246,184,0.72)"); g.addColorStop(0.7, "rgba(255,246,196,0.24)"); g.addColorStop(1, "rgba(255,246,206,0)"); c.fillStyle = g; c.fillRect(-150, -150, 300, 300); c.restore(); }
  ziegelwege(m, rt, S);
  hecken(m, def, rt, S);
  streu(m, def, rt, S);
  brunnen(m);
}

/** Eingetretener Weg im Schnee, unter dem einzelne Ziegel hervorschauen. */
function ziegelwege(m: Maler, rt: MapRuntime, S: number): void {
  const c = m.c; for (const [b, a] of [[88, 0.1], [80, 0.16], [73, 0.24]] as const) alle(c, rt, b, alpha("#9AA2DE", a));
  c.save(); c.translate(0, -2); alle(c, rt, 66, "#A9B0E2"); c.restore(); c.save(); c.translate(0, 3); alle(c, rt, 60, "#CDD2F0"); c.restore(); alle(c, rt, 42, alpha("#E0E4F7", 0.9));
  const da = new Map<string, number>(); let nr = 0;
  for (const p of rt.paths) for (let s = vonAussen(p) ? -700 : 0, i = 0; s < wegBis(p); s += 21, i++) { nr++; for (const [z, o] of [-16, -5.4, 5.4, 16].entries()) { const [x, y, a] = amWeg(p, s + (z % 2) * 10.5, o); if (!sichtbar(m, x, y, 30)) continue; const r = wuerfel(Math.round(x * 3 + y * 7)), n = fbm(x / 62, y / 62, S + 7, 3); if (n < 0.43 - r() * 0.1) continue; const k = `${Math.round(x / 14)},${Math.round(y / 14)}`, alt = da.get(k); if (alt !== undefined && nr - alt > 8) continue; da.set(k, nr); const ab = Math.min(1, (n - 0.36) * 5) * (0.5 + r() * 0.5); c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 0.05); rund(c, [[-9.4, -4.6], [9.4, -4.6], [9.4, 4.6], [-9.4, 4.6]], 1.6); c.fillStyle = alpha(ZIEGEL[Math.floor(r() * 5)], ab); c.fill(); if (m.fein) { linie(c, [[-8, -3.6], [8, -3.6]], alpha("#FFD0BC", ab * 0.5), 1.3); linie(c, [[-8, 4], [8, 4]], alpha("#5A1810", ab * 0.45), 1.3); } if (r() > 0.55) { oval(c, (r() - 0.5) * 12, (r() - 0.5) * 7, 2.5 + r() * 4.5, 1.6 + r() * 2.2); c.fillStyle = "rgba(240,243,255,0.85)"; c.fill(); } c.restore(); } }
  // aufgeworfene Schneeränder
  if (m.fein) for (const p of rt.paths) for (let s = -100; s < wegBis(p); s += 13) { const r = wuerfel(Math.round(s * 9) + S), sd = r() > 0.5 ? 1 : -1, [x, y] = amWeg(p, s, sd * (31 + r() * 5)); if (!sichtbar(m, x, y, 9) || r() > 0.6) continue; const q = 2 + r() * 4; if (fbm(x / 62, y / 62, S + 7, 3) > 0.7) continue; oval(c, x, y, q * 1.4, q); c.fillStyle = "rgba(255,255,255,0.8)"; c.fill(); }
}

/** Verschneite Hecken am Rand, mit dicken Schneekissen. */
function hecken(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c, ps = pflanzen(def, rt, S, 66, (_x, _y, z) => ({ art: String(Math.floor(z * 4)), s: 0.62 + z * 0.2 }), 46, 74, 8, 40);
  for (const p of ps) if (sichtbar(m, p.x, p.y, 140)) setzePflanze(m, buschBild(m, "schneehecke", HECKE, +p.art, true), BUSCH_R, p.x, p.y, p.s, p.spiegel, SCHATTEN, 0.5);
  for (const p of ps) { const r = wuerfel(Math.round(p.x * 5 + p.y)), w = r(); if (w > 0.4 || !sichtbar(m, p.x, p.y, 90)) continue; const b = 32 + r() * 30, h = b * (0.42 + r() * 0.16), P = klecks(p.x, p.y - 6, b, h, r, 10, 0.16); weich(c, P.map(([x, y]) => [x, y + 7] as Pkt)); c.fillStyle = "#A4B2E4"; c.fill(); weich(c, P); const g = c.createLinearGradient(0, p.y - h, 0, p.y + h); g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#DCE8FA"); c.fillStyle = g; c.fill(); weich(c, klecks(p.x - b * 0.1, p.y - 10, b * 0.66, h * 0.5, r, 8, 0.2)); c.fillStyle = alpha("#C4F0FA", 0.34); c.fill(); }
}
function streu(m: Maler, def: MapDef, rt: MapRuntime, S: number): void {
  const c = m.c; for (const p of freieStellen(def, rt, S + 1, 30, 90, 60)) { const r = stelleZufall(p), w = r(); if (!sichtbar(m, p[0], p[1], 40) || Math.hypot(p[0] - BX, p[1] - BY) < 150) continue; if (w < 0.4) flocke(c, p[0], p[1], 8 + r() * 5, r(), "rgba(140,150,220,0.5)"); else if (w < 0.66) schneeball(c, p[0], p[1], 7 + r() * 7, r); else if (w < 0.84) for (let i = 0; i < 6; i++) { const a = 0.4, s = i % 2 ? 1 : -1, x = p[0] + Math.cos(a) * i * 15 - Math.sin(a) * s * 6, y = p[1] + Math.sin(a) * i * 15 + Math.cos(a) * s * 6; oval(c, x, y, 6, 3.6, a); c.fillStyle = alpha("#8C96DC", 0.4); c.fill(); } else graesBueschel(c, p[0], p[1], 17, ["#6E7E9A", "#A4B2CC", "#E4EAF6"], r, 7); }
}

/** Runder Springbrunnen aus rotem Stein, schräg von oben. */
function brunnen(m: Maler): void {
  const c = m.c, R = 116, r0 = 90, fl = 0.94, r = wuerfel(17); if (!sichtbar(m, BX, BY, 190)) return;
  c.save(); c.translate(BX, BY); schein(c, 4, 26, 190, "#5A62C4", 0.5);
  // Mauer außen, drei Lagen Ziegel
  const H = 24; c.beginPath(); c.ellipse(0, H, R, R * fl, 0, 0, 3.1416); c.lineTo(-R, 0); c.ellipse(0, 0, R, R * fl, 0, 3.1416, 0, true); c.closePath(); c.fillStyle = senk(c, R * 0.5, R * fl + H, "#A83A2C", 0, 0.34); c.fill(); c.strokeStyle = "#5A1410"; c.lineWidth = 2.6; c.stroke();
  for (let l = 0; l < 2; l++) for (let i = 0; i < 20; i++) { const a = ((i + l * 0.5) / 20) * 3.1416, b = a + 3.1416 / 20 - 0.012, y0 = 1 + l * (H / 2), y1 = y0 + H / 2 - 1.6, q = (w: number, y: number): Pkt => [Math.cos(w) * (R - 1), Math.sin(w) * (R - 1) * fl + y]; fuell(c, [q(a, y0), q(b, y0), q(b, y1), q(a, y1)], shade(["#B8433A", "#A83A30", "#C4564A"][Math.floor(r() * 3)], -0.06 - l * 0.1), 1.2, "#5A1410"); }
  // Krone aus Keilsteinen
  const n = 24; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.1, b = a + 6.2832 / n, q = (w: number, k: number): Pkt => [Math.cos(w) * k, Math.sin(w) * k * fl], f = shade(["#C85A54", "#D46E66", "#BE4C48", "#D87C74"][Math.floor(r() * 4)], Math.sin(a) * -0.1); fuell(c, [q(a, R + 1), q((a + b) / 2, R + 2), q(b, R + 1), q(b, r0), q(a, r0)], f, 2, "#6A1A18"); linie(c, [q(a + 0.04, R - 4), q(b - 0.04, R - 4)], alpha("#FFD2C8", 0.6), 2.6); if (r() > 0.45) { const [x, y] = q((a + b) / 2, r0 + 8 + r() * 12); oval(c, x, y, 7 + r() * 5, 4 + r() * 2, a + 1.57); c.fillStyle = "rgba(246,248,255,0.85)"; c.fill(); } }
  // Becken: Eisrand und dunkles Wasser
  c.beginPath(); c.ellipse(0, 0, r0, r0 * fl, 0, 0, 6.2832); c.fillStyle = "#3A2030"; c.fill(); c.save(); c.clip(); c.beginPath(); c.ellipse(0, 9, r0, r0 * fl, 0, 0, 6.2832); c.fillStyle = "#CFF4FF"; c.fill(); rund(c, klecks(0, 9, r0 * 0.89, r0 * fl * 0.89, r, 26, 0.07), 5); const g = c.createLinearGradient(0, -r0, 0, r0); g.addColorStop(0, "#5B82AE"); g.addColorStop(1, "#7EA6CA"); c.fillStyle = g; c.fill();
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = r0 * (0.6 + r() * 0.22); oval(c, Math.cos(a) * d, 9 + Math.sin(a) * d * fl, 3 + r() * 6, 2 + r() * 2.4, r()); c.fillStyle = "#DDF8FF"; c.fill(); } c.restore(); c.restore();
}

/** Gusseiserne Parklaterne mit warmem Licht; (x, y) = Fuß. */
export function parklaterne(m: Maler, x: number, y: number, g: number, _v: number): void {
  const c = m.c, s = g / 0.7; bodenSchatten(c, x + 5, y + 4, 26 * s, 12 * s, 0.4, SCHATTEN); c.save(); c.translate(x, y); c.scale(s, s);
  zylinder(c, 0, 4, 11, 7, "#2E3034", { lw: 1.8 }); kasten(c, -4, -62, 8, 62, senk(c, -62, 0, "#3C3F45", 0.1, 0.1), 1.8); linie(c, [[-1.6, -58], [-1.6, -6]], "#70757E", 1.8); kasten(c, -6, -18, 12, 5, "#3C3F45", 1.6); kasten(c, -7, -66, 14, 5, "#3C3F45", 1.6);
  schein(c, 0, -80, 40, "#FFF0A0", 0.7); fuell(c, [[-12, -92], [12, -92], [8, -66], [-8, -66]], "#FFF6B4", 2.2, "#1E2024"); fuell(c, [[-5, -90], [5, -90], [3, -68], [-3, -68]], "#FFFFFF", 0); linie(c, [[0, -92], [0, -66]], "#4A4C50", 1.6);
  fuell(c, [[-18, -91], [-12, -104], [12, -104], [18, -91]], "#2E3034", 2.2, "#121316"); kasten(c, -8, -110, 16, 7, "#3C3F45", 1.8); kreis(c, 0, -113, 4, "#3C3F45", 1.6); weich(c, [[-15, -98], [-10, -107], [-2, -106], [6, -108], [12, -105], [15, -98], [6, -99], [-4, -96]]); c.fillStyle = "#F6F9FF"; c.fill(); c.strokeStyle = "#A4B2E4"; c.lineWidth = 1.2; c.stroke(); c.restore();
}
/** Verschneite Parkbank; die Lehne zeigt zum Kartenrand. */
export function parkbank(c: Ctx, x: number, y: number, r: number): void {
  const s = x < 800 ? 1 : -1, h = r * 1.05, rnd = wuerfel(Math.round(x)); c.save(); c.translate(x, y); c.scale(s, 1); bodenSchatten(c, 12, 10, r * 1.7, r * 2, 0.42, SCHATTEN); for (const q of [-h * 0.9, h * 0.9]) { linie(c, [[-r * 0.3, q], [r * 0.72, q + 8]], "#1E2024", 5); linie(c, [[r * 0.66, q + 4], [r * 0.7, q + 15]], "#1E2024", 5); }
  const latte = (a: number, b: number, o: number, u: number, f: string): void => { fuell(c, [[a, -h + o], [b, -h + u], [b, h + u * 0.6], [a, h + o * 0.6]], f, 2, "#3E1E12"); linie(c, [[a + 1.8, -h + o + 3], [a + 1.8, h - 4]], alpha("#FFC09A", 0.5), 1.6); rund(c, klecks((a + b) / 2, -h * 0.5 + rnd() * h, (b - a) * 0.36, h * (0.2 + rnd() * 0.26), rnd, 8, 0.3), 3); c.fillStyle = "rgba(248,250,255,0.9)"; c.fill(); };
  for (let i = 0; i < 3; i++) latte(-r * 0.78 + i * r * 0.25, -r * 0.57 + i * r * 0.25, -12 + i * 5, -7 + i * 5, ["#7A3E26", "#8A4A2E", "#96543A"][i]); for (let i = 0; i < 4; i++) latte(r * 0.02 + i * r * 0.21, r * 0.2 + i * r * 0.21, 2, 2, i % 2 ? "#B06A4A" : "#A45E40"); c.restore();
}
/** Tontopf mit verschneitem Wintergrün und hellblauen Blüten. */
export function pflanzkuebel(c: Ctx, x: number, y: number, r: number): void {
  const rnd = wuerfel(Math.round(x + y * 3)); bodenSchatten(c, x + 8, y + r * 0.9, r * 1.9, r * 0.8, 0.42, SCHATTEN); zylinder(c, x, y + r * 0.95, r * 0.6, r * 0.95, "#C46A42", { ringe: [0.84], ring: "#DC8A5E", r2: r * 0.78, flach: 0.4, oben: "#4A2A1E" });
  for (let i = 0; i < 15; i++) { const a = i * 2.4, d = r * (0.94 - i * 0.05), X = x + Math.cos(a) * d * 0.9, Y = y - r * 0.24 + Math.sin(a) * d * 0.66, w = Math.atan2(Y - y + r * 0.3, X - x), L = r * 0.44; weich(c, [[X - Math.cos(w) * L, Y - Math.sin(w) * L], [X - Math.sin(w) * L * 0.42, Y + Math.cos(w) * L * 0.42], [X + Math.cos(w) * L * 0.7, Y + Math.sin(w) * L * 0.7], [X + Math.sin(w) * L * 0.42, Y - Math.cos(w) * L * 0.42]]); c.fillStyle = ["#1E5A34", "#2C7A44", "#3F9A54"][Math.min(2, Math.floor(i / 5))]; c.fill(); c.strokeStyle = "#0E3A20"; c.lineWidth = 1.5; c.stroke(); }
  for (const [a, b, q] of [[-0.3, -0.56, 0.36], [0.36, -0.34, 0.3], [-0.06, 0.02, 0.24]] as const) { rund(c, klecks(x + a * r, y + b * r, q * r, q * r * 0.62, rnd, 8, 0.16), 4); c.fillStyle = "#F8FAFF"; c.fill(); c.strokeStyle = "#B8C6EC"; c.lineWidth = 1.3; c.stroke(); } for (const [a, b] of [[0.06, -0.72], [-0.56, -0.16], [0.6, 0.02]] as const) { for (let k = 0; k < 5; k++) { const w = k * 1.2566; oval(c, x + a * r + Math.cos(w) * 4.4, y + b * r + Math.sin(w) * 4, 3.4, 3.2); c.fillStyle = "#D6E4FF"; c.fill(); c.strokeStyle = "#7A8AC4"; c.lineWidth = 0.9; c.stroke(); } kreis(c, x + a * r, y + b * r, 2.4, "#FFD86A"); }
}

/** Fontäne: Ringe im Wasser, aufsteigende Tropfen. */
export function winterparkBoden(L: LebenBild): void {
  const c = L.c, x = BX, y = BY + 6; for (let i = 0; i < 4; i++) { const q = mod(L.t * 0.35 + i / 4, 1); c.beginPath(); c.ellipse(x, y, 10 + q * 56, 7 + q * 40, 0, 0, 6.2832); c.strokeStyle = alpha("#DDF8FF", (1 - q) * 0.8); c.lineWidth = 2.6; c.stroke(); }
  const g = c.createLinearGradient(0, y - 64, 0, y); g.addColorStop(0, "rgba(240,252,255,0.2)"); g.addColorStop(1, "rgba(240,252,255,0.9)"); const w = Math.sin(L.t * 7) * 1.6; weich(c, [[x - 9, y], [x - 6 + w, y - 32], [x - 12, y - 56], [x, y - 64], [x + 12, y - 56], [x + 6 + w, y - 32], [x + 9, y]]); c.fillStyle = g; c.fill();
  for (let i = 0; i < 22; i++) { const q = mod(L.t * 0.85 + i * 0.137, 1), s = ((i * 7) % 11) / 11 - 0.5, X = x + s * q * 62, Y = y - 8 - Math.sin(q * 3.1416) * (52 + ((i * 5) % 7) * 4) + q * 12; oval(c, X, Y, 3.6 - q * 1.6, 3.4 - q * 1.4); c.fillStyle = alpha("#FFFFFF", 0.95 - q * 0.5); c.fill(); }
}
/** Warmes Flackern der Laternen. */
export function winterparkOben(L: LebenBild): void { for (const [i, l] of laternen(L.def).entries()) schein(L.c, l.x, l.y - 80, 34 + Math.sin(L.t * 2.3 + i * 1.7) * 4, "#FFE88A", 0.3 + Math.sin(L.t * 5.1 + i) * 0.05); }

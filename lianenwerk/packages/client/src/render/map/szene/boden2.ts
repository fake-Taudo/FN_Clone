// Gebaute und vulkanische Böden: verschraubte Metallplatten mit Gittern, Lüftern und Ölflecken; Basalt mit Glutrissen; Lavabecken.
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { K, fuell, kasten, linie, niete, warnstreifen } from "./bau";
import { alpha, farbfeld, fbm, klecks, ortSeed, oval, rampe, rund, schein, shade, sichtbar, weich, wuerfel, type Maler, type Pkt } from "./malkasten";
import { wegAbstand } from "./wege";

export interface Metallton { platte: string[]; fuge: string; licht: string; warm: string; niete: string }
/**
 * Hallenboden aus Platten im Raster `g`. Einzelne Felder sind Gitter mit Licht darunter, Lüfter, Riffelblech,
 * Klappen oder geflickte Platten. `dunkel` dunkelt Ränder ab, `sonder` = Anteil besonderer Felder.
 */
export function metallboden(m: Maler, rt: MapRuntime, t: Metallton, S: number, dunkel: (x: number, y: number) => number, g = 100, sonder = 0.3): void {
  const c = m.c; c.fillStyle = t.fuge; c.fillRect(m.A.x0 - 5, m.A.y0 - 5, m.A.x1 - m.A.x0 + 10, m.A.y1 - m.A.y0 + 10);
  for (let j = -9; j < 1800 / g; j++) for (let i = -9; i < 2500 / g; i++) {
    const r = wuerfel(S * 131 + j * 71 + i * 17), x = i * g, y = j * g, mx = x + g / 2, my = y + g / 2; if (!sichtbar(m, mx, my, g)) continue;
    const v = r(), w = wegAbstand(rt, mx, my), besonders = v < sonder && w > 74, f = shade(t.platte[Math.floor(r() * t.platte.length)], (r() - 0.5) * 0.08);
    const feld = (X: number, Y: number, B: number, H: number, q: string) => {
      const gr = c.createLinearGradient(X, Y, X + B, Y + H); gr.addColorStop(0, shade(q, 0.16)); gr.addColorStop(0.5, q); gr.addColorStop(1, shade(q, -0.12)); c.fillStyle = gr; c.fillRect(X + 1.4, Y + 1.4, B - 2.8, H - 2.8);
      c.fillStyle = "rgba(255,255,255,0.3)"; c.fillRect(X + 1.4, Y + 1.4, B - 2.8, 1.9); c.fillRect(X + 1.4, Y + 1.4, 1.9, H - 2.8); c.fillStyle = "rgba(0,0,0,0.28)"; c.fillRect(X + 1.4, Y + H - 3.4, B - 2.8, 2); c.fillRect(X + B - 3.4, Y + 1.4, 2, H - 2.8);
      if (m.fein) for (const [a, b] of [[8, 8], [B - 8, 8], [8, H - 8], [B - 8, H - 8]] as const) niete(c, X + a, Y + b, 2.3, t.niete);
    };
    if (v > 0.8) { feld(x, y, g, g / 2, f); feld(x, y + g / 2, g, g / 2, shade(f, (r() - 0.5) * 0.14)); } else if (v > 0.66) { feld(x, y, g / 2, g, f); feld(x + g / 2, y, g / 2, g, shade(f, (r() - 0.5) * 0.14)); } else feld(x, y, g, g, f);
    if (m.fein) {
      for (let k = 0; k < 4; k++) { const X = x + 10 + r() * (g - 30), Y = y + 10 + r() * (g - 20), l = 8 + r() * 26, a = (r() - 0.5) * 0.9; linie(c, [[X, Y], [X + Math.cos(a) * l, Y + Math.sin(a) * l]], alpha(k % 2 ? "#FFFFFF" : "#000000", 0.13), 1.2); }
      if (r() > 0.72) { rund(c, klecks(mx + (r() - 0.5) * 40, my + (r() - 0.5) * 40, 14 + r() * 22, 9 + r() * 14, r, 13, 0.5), 5); c.fillStyle = alpha(shade(t.warm, -0.5), 0.2); c.fill(); }
    }
    if (besonders) {
      const h = g * 0.34;
      if (v < sonder * 0.34) { // Gitter mit warmem Licht
        kasten(c, mx - h, my - h, h * 2, h * 2, shade(t.fuge, -0.2), 2.4); schein(c, mx, my, h * 1.3, t.licht, 0.6); for (let k = 0; k < 7; k++) { const X = mx - h + 5 + k * ((h * 2 - 10) / 6); linie(c, [[X, my - h + 3], [X, my + h - 3]], shade(f, -0.35), 4.6); linie(c, [[X - 1, my - h + 3], [X - 1, my + h - 3]], shade(f, 0.22), 1.5); } c.strokeStyle = shade(f, 0.1); c.lineWidth = 3.4; c.strokeRect(mx - h, my - h, h * 2, h * 2);
      } else if (v < sonder * 0.56) { // Lüfter
        kasten(c, mx - h, my - h, h * 2, h * 2, shade(f, -0.14), 2.2); oval(c, mx, my, h * 0.86, h * 0.86); c.fillStyle = shade(t.fuge, -0.35); c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + v * 20; fuell(c, [[mx, my], [mx + Math.cos(a) * h * 0.78, my + Math.sin(a) * h * 0.78], [mx + Math.cos(a + 0.6) * h * 0.72, my + Math.sin(a + 0.6) * h * 0.72]], shade(f, k % 2 ? -0.1 : 0.06), 1.4); } oval(c, mx, my, h * 0.2, h * 0.2); c.fillStyle = t.warm; c.fill(); c.strokeStyle = K; c.stroke(); for (let k = 1; k < 3; k++) { oval(c, mx, my, h * 0.3 * k, h * 0.3 * k); c.strokeStyle = alpha(shade(f, 0.4), 0.55); c.lineWidth = 1.6; c.stroke(); }
      } else if (v < sonder * 0.8) { // Riffelblech mit Warnkante
        c.save(); c.beginPath(); c.rect(x + 14, y + 14, g - 28, g - 28); c.fillStyle = shade(f, -0.08); c.fill(); c.clip(); for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) { const X = x + 16 + a * 9, Y = y + 16 + b * 9, q = (a + b) % 2 ? 1 : -1; linie(c, [[X - 2.6, Y - 2.6 * q], [X + 2.6, Y + 2.6 * q]], alpha("#FFFFFF", 0.3), 1.8); linie(c, [[X - 2.6, Y - 2.6 * q + 1.3], [X + 2.6, Y + 2.6 * q + 1.3]], alpha("#000000", 0.25), 1.2); } c.restore(); warnstreifen(c, x + 14, y + g - 18, g - 28, 8);
      } else { // Klappe mit Griff
        kasten(c, mx - h, my - h * 0.8, h * 2, h * 1.6, shade(t.warm, -0.1), 2.2); c.fillStyle = "rgba(255,255,255,0.25)"; c.fillRect(mx - h + 2, my - h * 0.8 + 2, h * 2 - 4, 3); kasten(c, mx - 10, my - 3, 20, 7, shade(t.fuge, 0.1), 1.8); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) niete(c, mx + a * (h - 6), my + b * (h * 0.8 - 6), 2.4, shade(t.warm, 0.3));
      }
    }
  }
  // Schatten am Weg und zum Rand hin
  const s = 25; for (let y = Math.floor(m.A.y0 / s) * s; y < m.A.y1; y += s) for (let x = Math.floor(m.A.x0 / s) * s; x < m.A.x1; x += s) { const d = Math.min(0.62, dunkel(x + s / 2, y + s / 2)); if (d > 0.02) { c.fillStyle = `rgba(12,10,22,${(d * 0.8).toFixed(3)})`; c.fillRect(x, y, s + 0.3, s + 0.3); } }
}

/** Basaltboden: dunkle, warm schimmernde Flächen, in der Tiefe glühende Risse. */
export function basalt(m: Maler, rt: MapRuntime, stufen: string[], S: number, dunkel: (x: number, y: number) => number, glut = "#FF7A1E", heiss = "#FFD25A"): void {
  const c = m.c, f = rampe(stufen);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => { const g = fbm(x / 340 + S, y / 260, S, 3), k = fbm(x / 70, y / 60 + S, S + 9, 3), mitte = 1 - Math.min(1, Math.hypot((x - 800) / 1000, (y - 450) / 640)); f(0.3 + (g - 0.44) * 0.8 + (k - 0.44) * 0.5 + mitte * 0.42 - Math.min(0.5, dunkel(x, y)), aus); });
  for (let j = -7; j < 17; j++) for (let i = -8; i < 26; i++) {
    const r = wuerfel(S * 31 + j * 97 + i * 13), x = (i + r()) * 92, y = (j + r()) * 86, R = 26 + r() * 30, v = r(); if (!sichtbar(m, x, y, 90) || wegAbstand(rt, x, y) < 58 + R * 0.4) continue;
    if (v < 0.5) { const P = klecks(x, y, R, R * 0.72, r, 9, 0.24), F = shade(stufen[3], (r() - 0.5) * 0.2); rund(c, P.map(([a, b]) => [a + 1, b + 5] as Pkt), 4); c.fillStyle = "rgba(14,8,20,0.55)"; c.fill(); rund(c, P, 4); const g = c.createLinearGradient(x - R, y - R, x + R, y + R); g.addColorStop(0, shade(F, 0.24)); g.addColorStop(0.5, F); g.addColorStop(1, shade(F, -0.24)); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(16,10,24,0.65)"; c.lineWidth = 1.8; c.stroke(); if (m.fein) { c.save(); c.clip(); for (let k = 0; k < 6; k++) { oval(c, x + (r() - 0.5) * R * 1.6, y + (r() - 0.5) * R, 1.6 + r() * 3, 1.2 + r() * 2); c.fillStyle = "rgba(16,10,24,0.45)"; c.fill(); } linie(c, [[x - R * 0.7, y - R * 0.34], [x - R * 0.1, y - R * 0.56], [x + R * 0.5, y - R * 0.44]], "rgba(255,226,214,0.24)", 2.4); c.restore(); } }
    else if (v < 0.78) { // Glutriss
      const L: Pkt[] = [[x, y]]; let a = r() * 6.28; for (let k = 0; k < 5; k++) { const [X, Y] = L[L.length - 1]; L.push([X + Math.cos(a) * (13 + r() * 12), Y + Math.sin(a) * (10 + r() * 9)]); a += (r() - 0.5) * 1.5; }
      if (L.some(([X, Y]) => wegAbstand(rt, X, Y) < 50 || rt.isBlocked(X / CELL, Y / CELL))) continue; const b = 1.4 + r() * 1.6; schein(c, L[2][0], L[2][1], 62, glut, 0.34); c.lineJoin = "round"; linie(c, L, "rgba(20,8,14,0.9)", b * 4.2); linie(c, L, glut, b * 2.2); linie(c, L.slice(1, 5), heiss, b);
    }
  }
}

/** Glühende Lavabecken mit dunkler Krustenkante und treibenden Schollen. */
export function lavabecken(m: Maler, ps: Pkt[][], S: number): void {
  const c = m.c;
  ps.forEach((p, j) => {
    let x = 0, y = 0; for (const [a, b] of p) { x += a / p.length; y += b / p.length; } let R = 0; for (const [a, b] of p) R = Math.max(R, Math.hypot(a - x, b - y)); if (!sichtbar(m, x, y, R + 120)) return;
    const r = wuerfel(S + j * 7), q = (s: number, dy = 0): Pkt[] => p.map(([a, b]) => [x + (a - x) * s, y + (b - y) * s + dy] as Pkt);
    schein(c, x, y, R * 2.1, "#FF6A1E", 0.5);
    weich(c, q(1.17, 3)); c.fillStyle = "#1A1020"; c.fill(); weich(c, q(1.13)); c.fillStyle = "#4E3E50"; c.fill(); weich(c, q(1.03)); c.fillStyle = "#1E0F16"; c.fill();
    weich(c, q(0.97, 4)); const g = c.createRadialGradient(x, y, 4, x, y, R); g.addColorStop(0, "#FFE36E"); g.addColorStop(0.4, "#FFB02E"); g.addColorStop(0.75, "#FF7A1E"); g.addColorStop(1, "#D8421A"); c.fillStyle = g; c.fill(); c.save(); c.clip();
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R * 0.9; rund(c, klecks(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 10 + r() * 20, 5 + r() * 10, r, 11, 0.4), 5); c.strokeStyle = alpha(i % 2 ? "#FFF6B8" : "#E8541A", 0.75); c.lineWidth = 2.4; c.stroke(); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = (0.45 + r() * 0.5) * R, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d * 0.8, P = klecks(X, Y, 8 + r() * 13, 5 + r() * 8, r, 8, 0.3); rund(c, P, 2); c.fillStyle = "#4A2A30"; c.fill(); c.strokeStyle = "#FFB02E"; c.lineWidth = 1.8; c.stroke(); linie(c, [P[0], P[4]], "#FF7A1E", 1.6); } c.restore();
    for (const [a, b] of q(1.08)) for (let k = 0; k < 2; k++) { const X = a + (r() - 0.5) * 22, Y = b + (r() - 0.5) * 16, s = 8 + r() * 10, P = klecks(X, Y, s, s * 0.8, r, 8, 0.22); rund(c, P.map(([u, v]) => [u, v + 4] as Pkt), 3); c.fillStyle = "#1A1020"; c.fill(); rund(c, P, 3); const h = c.createLinearGradient(X, Y - s, X, Y + s); h.addColorStop(0, "#8A7A90"); h.addColorStop(1, "#3E3246"); c.fillStyle = h; c.fill(); c.strokeStyle = "#1A1020"; c.lineWidth = 1.6; c.stroke(); }
  });
}
export type { Ctx };

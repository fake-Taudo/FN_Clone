// Leuchtende Pfeile vor der Runde: grün am Eingang, orange bis rot vor dem Herzbaum. Sie laufen sanft in Zugrichtung.
import type { MapRuntime } from "@sim/map";
import { CELL, type Ctx } from "../../art";
import { alpha, mix, shade } from "./malkasten";
import { amWeg } from "./wege";

/** Runder Winkelpfeil, Spitze nach +x. */
function pfeil(c: Ctx, r: number): void {
  c.beginPath();
  c.moveTo(r, 0);
  c.quadraticCurveTo(r * 0.72, -r * 0.42, -r * 0.42, -r * 0.94);
  c.quadraticCurveTo(-r * 0.82, -r * 1.0, -r * 0.82, -r * 0.62);
  c.lineTo(-r * 0.36, 0);
  c.lineTo(-r * 0.82, r * 0.62);
  c.quadraticCurveTo(-r * 0.82, r * 1.0, -r * 0.42, r * 0.94);
  c.quadraticCurveTo(r * 0.72, r * 0.42, r, 0);
  c.closePath();
}

function reihe(c: Ctx, orte: [number, number, number][], farben: (i: number) => string, stark: (i: number) => number, t: number): void {
  orte.forEach(([x, y, a], i) => {
    const f = farben(i), welle = 0.5 + 0.5 * Math.sin(t * 4.4 - i * 0.95), al = stark(i) * (0.72 + welle * 0.28);
    c.save();
    c.translate(x, y); c.rotate(a);
    const r = 19 * (1 + welle * 0.07);
    c.globalAlpha = al * 0.4; c.fillStyle = f; c.beginPath(); c.ellipse(0, 0, r * 1.75, r * 1.55, 0, 0, 6.2832); c.globalCompositeOperation = "lighter"; c.globalAlpha = al * 0.09 * (0.6 + welle); c.fill(); c.globalCompositeOperation = "source-over";
    c.globalAlpha = al;
    pfeil(c, r); c.lineJoin = "round"; c.lineWidth = 5.5; c.strokeStyle = shade(f, -0.62); c.stroke();
    c.fillStyle = f; c.fill();
    // Lichtkante
    c.save(); c.clip(); c.strokeStyle = alpha(mix(f, "#FFFFFF", 0.6), 0.85); c.lineWidth = 4; c.rotate(-a); c.translate(1.5, 2.4); c.rotate(a); pfeil(c, r); c.stroke(); c.restore();
    c.restore();
  });
}

/** `an` = 0..1 blendet die Pfeile ein und aus. */
export function malePfeile(c: Ctx, rt: MapRuntime, t: number, an: number): void {
  if (an <= 0.01) return;
  c.save();
  const n = 4, abst = 46;
  for (const id of rt.spawns) {
    const p = rt.pathById.get(id);
    if (!p) continue;
    // erst dort beginnen, wo der Weg im Bild ist
    let s0 = 0; while (s0 < 6 * CELL) { const [x, y] = amWeg(p, s0); if (x > 74 && y > 74 && x < 1526 && y < 826) break; s0 += 10; }
    reihe(c, Array.from({ length: n }, (_, i) => amWeg(p, s0 + i * abst)), (i) => mix("#35F04E", "#4FC54B", i / n), (i) => an * (1 - i * 0.21), t);
  }
  for (const w of rt.def.wege) {
    if (w.muendetIn) continue;
    const p = rt.pathById.get(w.id);
    if (!p) continue;
    const e = p.length * CELL - 134 - (n - 1) * abst;
    reihe(c, Array.from({ length: n }, (_, i) => amWeg(p, e + i * abst)), (i) => mix("#FFB03A", "#FF3B24", i / (n - 1)), (i) => an * (0.4 + i * 0.2), t);
  }
  c.restore();
}

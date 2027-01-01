// Laufende Pfeile vor der Runde: Am Eingang gleiten grüne Pfeile in Gruppen den Weg hinein und verblassen, am Ende kommen
// gelbliche zum Vorschein und werden bis zum Ziel (Herzbaum oder Bildrand) leuchtend rot.
import type { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { CELL, type Ctx } from "../../art";
import { alpha, mix, shade } from "./malkasten";
import { amWeg, nachAussen } from "./wege";

/** Abstand zweier Pfeile und Tempo (Einheiten, Einheiten je Sekunde). */
const ABSTAND = 54, TEMPO = 540;
/** Pfeile je Gruppe und Strecke, auf der sie zu sehen sind (Zellen), wenn die Karte nichts anderes sagt. */
const ZAHL = 4, STRECKE = 9.7;
/** Lücke zwischen zwei Gruppen in Pfeilen. */
const LUECKE = 4.5;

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

function setze(c: Ctx, [x, y, a]: [number, number, number], f: string, al: number): void {
  c.save();
  c.translate(x, y); c.rotate(a); c.globalAlpha = al;
  pfeil(c, 22); c.lineJoin = "round"; c.lineWidth = 6; c.strokeStyle = shade(f, -0.66); c.stroke();
  c.fillStyle = f; c.fill();
  // Lichtkante
  c.clip(); c.strokeStyle = alpha(mix(f, "#FFFFFF", 0.55), 0.8); c.lineWidth = 4; c.rotate(-a); c.translate(1.5, 2.4); c.rotate(a); pfeil(c, 22); c.stroke();
  c.restore();
}

/** Orte der Pfeile auf einer Strecke (0 bis `z`) zur Zeit `t`: Gruppen von `n`, dazwischen eine Lücke. Stehend: eine Gruppe. */
export function pfeilOrte(z: number, n: number, t: number, ruhig = false): number[] {
  const out: number[] = [], runde = (n + LUECKE) * ABSTAND, kopf = ruhig ? (n + 0.3) * ABSTAND : (t * TEMPO) % runde;
  for (let g = kopf; g - (n - 1) * ABSTAND <= z; g += runde) { for (let i = 0; i < n; i++) { const s = g - i * ABSTAND; if (s >= 0 && s <= z) out.push(s); } if (ruhig) break; }
  return out;
}

/** `an` = 0..1 blendet die Pfeile ein und aus; `ruhig` (Bewegung reduzieren) lässt sie stehen. */
export function malePfeile(c: Ctx, rt: MapRuntime, t: number, an: number, ruhig = false): void {
  if (an <= 0.01) return;
  const { zahl, strecke } = rt.def.pfeile ?? { zahl: ZAHL, strecke: STRECKE };
  // Auf kurzen Wegen treffen sich Anfang und Ende nicht
  const weite = (p: PathRuntime): number => Math.min(strecke * CELL, p.length * CELL * 0.44);
  c.save();
  for (const id of rt.spawns) {
    const p = rt.pathById.get(id);
    if (!p) continue;
    const z = weite(p);
    for (const s of pfeilOrte(z, zahl, t, ruhig)) { const k = s / z; setze(c, amWeg(p, s), mix("#16F02A", "#48B84A", k), an * Math.min(1, (1 - k) * 1.25)); }
  }
  for (const w of rt.def.wege) {
    const p = w.muendetIn ? undefined : rt.pathById.get(w.id);
    if (!p) continue;
    // Am Herzbaum enden die Pfeile vor dem Stamm, sonst laufen sie aus dem Bild
    const z = weite(p), ende = p.length * CELL - (nachAussen(p) ? 0 : 92);
    for (const s of pfeilOrte(z, zahl, t, ruhig)) {
      const k = s / z, aus = nachAussen(p) ? 1 : Math.min(1, (z - s) / 30);
      setze(c, amWeg(p, ende - z + s), k < 0.5 ? mix("#E6C070", "#F2862C", k * 2) : mix("#F2862C", "#FF2410", k * 2 - 1), an * aus * Math.min(1, k * 1.4));
    }
  }
  c.restore();
}

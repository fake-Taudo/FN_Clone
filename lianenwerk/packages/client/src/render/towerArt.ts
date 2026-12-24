// Affen-Türme auf dem Spielfeld: die Zeichnungen aus kunst/ stehen auf einem Schatten, atmen, drehen sich zum Ziel und
// holen beim Schuss aus. Dazu die Geschosse der Helden.
import { INK, alpha, ball, ellipse, gearPath, gloss, inkFill, rrect, shade, type Ctx } from "./art";
import type { TowerDef, PathId } from "@sim/types";
import { PATH_COLOR } from "../tokens";
import { ausbauVon } from "../kunst/affen";
import { feldbild } from "../kunst/feldbild";
import { hatFigur } from "../kunst/figuren";
import { maleRuhend } from "./figurenFeld";

export interface TowerPose {
  t: number;            // Zeit in s (Animation)
  aim: number;          // Zielwinkel (Radiant)
  shotAge: number;      // s seit dem letzten Schuss
  levels: Record<PathId, number>;
  scaleX?: number;
  scaleY?: number;
  happy?: number;       // 0..1 Freude (z. B. nach Upgrade)
  ghost?: boolean;
  blinkSeed?: number;
}

const STEEL = "#8D99AE";
const PATHS: PathId[] = ["A", "B", "C"];

/** Stufen-Pips am Sockelrand (Pfadfarben). */
export function drawPips(c: Ctx, rx: number, ry: number, h: number, levels: Record<PathId, number>): void {
  let k = 0;
  for (const p of PATHS) {
    for (let i = 0; i < levels[p]; i++) {
      const a = Math.PI * 0.18 + k * 0.17;
      const px = -Math.cos(a) * rx * 0.86, py = -h * 0.35 + Math.sin(a) * ry * 0.86 + h * 0.2;
      ellipse(c, px, py, 2.6, 2.6);
      c.fillStyle = PATH_COLOR[p]; c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
      k++;
    }
    if (levels[p] > 0) k += 0.5;
  }
}

/** Held: goldener Stern mit der Stufe vorn am Sockel. */
function drawHeldStufe(c: Ctx, r: number, stufe: number): void {
  const y = r * 0.5;
  c.beginPath();
  for (let k = 0; k < 10; k++) { const rr = k % 2 ? 11 : 19, a = -Math.PI / 2 + (k * Math.PI) / 5; c.lineTo(Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.lineJoin = "round";
  inkFill(c, "#FFC83A", 3);
  c.font = "400 18px 'Lilita One', Fredoka, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  c.strokeStyle = INK; c.lineWidth = 4.5; c.strokeText(String(stufe), 0, y + 1.5);
  c.fillStyle = "#fff"; c.fillText(String(stufe), 0, y + 1.5);
}

// ---------- ganzer Turm ----------

function muzzle(c: Ctx, x: number, y: number, S: number, def: TowerDef): void {
  const col: Record<string, string> = { energie: "#FFE066", hitze: "#FF9F1C", frost: "#BDE8FF", saeure: "#B5D33D", natur: "#8BD450", explosion: "#FFB703", stich: "#FFF6E5", wucht: "#FFF6E5" };
  c.fillStyle = col[def.angriff.art] || "#FFF6E5";
  c.beginPath();
  for (let k = 0; k < 10; k++) { const rr = k % 2 ? 1.6 * S : 4.2 * S; const aa = (k * Math.PI) / 5; c.lineTo(x + 2 * S + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
  c.closePath(); c.fill();
}

/** Schatten auf dem Boden, auf dem Wasser laufende Ringe. */
export function turmboden(c: Ctx, wasser: boolean, r: number, t: number): void {
  if (wasser) {
    // Ringe auf dem Wasser, laufen langsam nach außen
    for (let i = 0; i < 2; i++) { const k = (t * 0.35 + i * 0.5) % 1; c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; c.lineWidth = 2.5; ellipse(c, 0, 0, r * (1.3 + k * 0.7), r * (0.46 + k * 0.26)); c.stroke(); }
  } else { c.fillStyle = "rgba(24,40,16,.34)"; ellipse(c, 0, 0, r * 1.1, r * 0.38); c.fill(); }
}

/** Ganzer Turm am Ursprung (Fußpunkt). */
export function drawTower(c: Ctx, def: TowerDef, r: number, pose: TowerPose): void {
  const wasser = def.platzierung === "wasser", b = r * 4.1;
  if (hatFigur(def.id)) {
    turmboden(c, wasser, r, pose.t);
    c.save(); c.scale(pose.scaleX ?? 1, pose.scaleY ?? 1);
    maleRuhend(c, def.id, pose.levels, r, pose.t, Math.cos(pose.aim) < -0.05);
    c.restore();
    if (!pose.ghost) drawPips(c, r * 0.98, r * 0.34, r * 0.1, pose.levels);
    return;
  }
  turmboden(c, wasser, r, pose.t);
  const bild = feldbild(def.id, ausbauVon(def, pose.levels));
  if (bild) {
    const links = Math.cos(pose.aim) < -0.05, h = (b * bild.height) / bild.width;
    c.save();
    const atmen = 1 + Math.sin(pose.t * 2.2 + (pose.blinkSeed || 0)) * 0.018, k = pose.shotAge < 0.22 ? 1 - pose.shotAge / 0.22 : 0;
    c.scale((pose.scaleX ?? 1) * (links ? -1 : 1) * (1 + k * 0.05), (pose.scaleY ?? 1) * atmen * (1 - k * 0.05));
    c.rotate(k * 0.13 + Math.sin(pose.t * (wasser ? 1.7 : 1.1) + (pose.blinkSeed || 0) * 3) * (wasser ? 0.03 : 0.012));
    c.imageSmoothingQuality = "high";
    c.drawImage(bild, -b * 0.47, -h * 0.955, b, h);
    const typ = def.angriff.typ;
    if (pose.shotAge < 0.08 && typ !== "aura" && typ !== "keiner" && typ !== "minen" && typ !== "puls") muzzle(c, b * 0.4, -h * 0.5, r / 22.5, def);
    c.restore();
  }
  if (pose.ghost) { /* noch keine Stufen */ } else if (def.held) drawHeldStufe(c, r, pose.levels.A + 1); else drawPips(c, r * 0.98, r * 0.34, r * 0.1, pose.levels);
}

// ---------- Geschosse ----------

/** Geschoss-Optik je Flugart (0 gerade, 1 verfolgend, 2 Wurf, 3 prallend, 4 Drohne); Farbe nach Schadensart. */
export function drawProjectileSprite(c: Ctx, kind: number, heavy: boolean, color = "#B8C0CC"): void {
  switch (kind) {
    case 1:
      c.beginPath(); c.moveTo(-12, 0); c.lineTo(-20, -3); c.lineTo(-20, 3); c.closePath(); c.fillStyle = "#FF9F1C"; c.fill();
      rrect(c, -10, -3.5, 16, 7, 3.5); c.fillStyle = "#E9ECEF"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(6, -3.5); c.lineTo(11, 0); c.lineTo(6, 3.5); c.closePath(); c.fillStyle = color; c.fill(); c.stroke();
      break;
    case 2:
      ball(c, 0, 0, heavy ? 6.5 : 5, shade(color, -0.35), 2);
      c.fillStyle = "#FFE066"; c.fillRect(-1, -9, 2.5, 3.5);
      break;
    case 3: {
      ellipse(c, 0, 0, 7, 4.5); c.fillStyle = color; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      ellipse(c, 0, 0, 2.2, 1.5); c.fillStyle = INK; c.fill();
      break;
    }
    case 4:
      ellipse(c, 0, 0, 4.5, 2); c.fillStyle = color; c.fill();
      break;
    default:
      c.fillStyle = shade(color, 0.2); c.fillRect(-9, -1, 7, 2);
      ball(c, 0, 0, heavy ? 4.4 : 3.6, heavy ? STEEL : color, 1.8);
  }
}

/** Geschosse der Helden; sonst die Grundform je Flugart (Türme haben eigene Bilder, siehe kunst/schussbild). */
export function drawShot(c: Ctx, def: TowerDef | undefined, kind: number, color: string, t: number): void {
  switch (def?.id) {
    case "H01": // Bernsteinkugel mit Lichthof
      c.fillStyle = "rgba(255,190,60,0.35)"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill();
      ball(c, 0, 0, 5.4, "#FFA928", 1.6);
      c.fillStyle = "#FFF1B8"; c.beginPath(); c.arc(1.6, -1.8, 1.7, 0, 7); c.fill();
      return;
    case "H03": // Mondsichel, dreht sich langsam
      c.rotate(t * 5);
      c.fillStyle = "rgba(255,236,160,0.35)"; c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill();
      c.beginPath(); c.arc(0, 0, 6.4, 0.7, 5.6); c.quadraticCurveTo(-3.4, 0, 4.9, 4.1); c.closePath(); inkFill(c, "#FFE27A", 1.5);
      return;
    default:
      drawProjectileSprite(c, kind, kind === 2, color);
  }
}

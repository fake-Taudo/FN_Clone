// Affen-Türme (4.3/4.4): großer Kopf, kleiner Körper, eigener Kopfschmuck und eigene Waffe je Turm.
// Upgrades hängen sichtbare Requisiten an: Pfad A an die Waffe, Pfad B auf den Rücken, Pfad C an den Kopf.
// Der Sockel wächst mit der Stufe (Holz → Kupfer → Messing); Wasser-Türme sitzen in Kanu oder Schwimmring.
import { INK, ball, ellipse, gearPath, gloss, glint, inkFill, rrect, shade, alpha, type Ctx } from "./art";
import { drawPlantage } from "./plantageArt";
import { propImage } from "./props";
import type { TowerDef, PathId } from "@sim/types";

import { PATH_COLOR } from "../tokens";
import { feldbild } from "../kunst/feldbild";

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
  /** Plantage: Der Farmer winkt (0..1 nach dem Ernten), die Stauden wackeln (0..1 beim Abwurf). */
  winkt?: number;
  schuettelt?: number;
}

const BRASS = "#F2C14E";
const COPPER = "#E0863C";
const WOOD = "#B5793F";
const STEEL = "#8D99AE";
const DARK = "#1E2228";
const PATHS: PathId[] = ["A", "B", "C"];

/** Körperform: Breite, Höhe des Rumpfs. */
const SILHOUETTE: Record<string, { bw: number; bh: number }> = {
  schlank: { bw: 0.86, bh: 1.06 }, mittel: { bw: 1, bh: 1 }, massig: { bw: 1.22, bh: 1.05 }, klein: { bw: 0.92, bh: 0.88 },
};

function topTier(l: Record<PathId, number>): number { return Math.max(l.A, l.B, l.C); }
function mainColor(l: Record<PathId, number>): string | null {
  const m = topTier(l);
  if (m === 0) return null;
  const p = PATHS.find((x) => l[x] === m)!;
  return PATH_COLOR[p];
}

// ---------- kleine Zeichenhelfer (alle in lokalen Einheiten) ----------

/** Dicke Linie mit Kontur. */
function stick(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, color: string): void {
  c.lineCap = "round";
  c.strokeStyle = INK; c.lineWidth = w + 2.6;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = color; c.lineWidth = w;
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
}
/** Rohr entlang der x-Achse. */
function tube(c: Ctx, x0: number, x1: number, w: number, color: string, y = 0): void {
  rrect(c, x0, y - w / 2, x1 - x0, w, w * 0.4);
  inkFill(c, color, 2.4);
  gloss(c, x0 + w * 0.3, y - w * 0.38, (x1 - x0) * 0.7, w * 0.2, 0.4);
}
function band(c: Ctx, x: number, w: number, h: number, color: string, y = 0): void {
  rrect(c, x - w / 2, y - h / 2, w, h, Math.min(w, h) * 0.3);
  inkFill(c, color, 1.8);
}
/** Flamme entlang +x (Länge len, Breite wid), flackernd. */
function flameX(c: Ctx, x: number, y: number, len: number, wid: number, t: number, outer = "#FF7A3D", inner = "#FFD23F"): void {
  const fl = 1 + Math.sin(t * 31) * 0.12 + Math.sin(t * 17) * 0.08;
  c.beginPath();
  c.moveTo(x, y - wid * 0.5);
  c.quadraticCurveTo(x + len * 0.6 * fl, y - wid * 0.9, x + len * fl, y + Math.sin(t * 23) * wid * 0.2);
  c.quadraticCurveTo(x + len * 0.6 * fl, y + wid * 0.9, x, y + wid * 0.5);
  c.closePath();
  c.fillStyle = outer; c.fill();
  c.beginPath();
  c.moveTo(x, y - wid * 0.25);
  c.quadraticCurveTo(x + len * 0.4 * fl, y - wid * 0.4, x + len * 0.65 * fl, y);
  c.quadraticCurveTo(x + len * 0.4 * fl, y + wid * 0.4, x, y + wid * 0.25);
  c.closePath();
  c.fillStyle = inner; c.fill();
}
/** Flamme nach oben (Fackel, Glut). */
function flameUp(c: Ctx, x: number, y: number, h: number, w: number, t: number): void {
  const fl = 1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 29) * 0.06;
  c.beginPath();
  c.moveTo(x - w, y);
  c.quadraticCurveTo(x - w * 0.9, y - h * 0.6 * fl, x + Math.sin(t * 7) * w * 0.3, y - h * fl);
  c.quadraticCurveTo(x + w * 0.9, y - h * 0.6 * fl, x + w, y);
  c.closePath();
  inkFill(c, "#FF7A3D", 1.8);
  c.beginPath();
  c.moveTo(x - w * 0.5, y);
  c.quadraticCurveTo(x - w * 0.4, y - h * 0.4, x, y - h * 0.6 * fl);
  c.quadraticCurveTo(x + w * 0.4, y - h * 0.4, x + w * 0.5, y);
  c.closePath();
  c.fillStyle = "#FFD23F"; c.fill();
}
/** Kuppel (Helm, Mütze) über dem Kopf. */
function dome(c: Ctx, S: number, hy: number, rx: number, ry: number, base: number, color: string): void {
  c.beginPath();
  c.ellipse(0, hy - base * S, rx * S, ry * S, 0, Math.PI, 0);
  c.closePath();
  inkFill(c, color, 2.6);
}
function zap(c: Ctx, x0: number, y0: number, x1: number, y1: number, seed: number, color: string, w = 1.6): void {
  c.strokeStyle = color; c.lineWidth = w;
  c.beginPath(); c.moveTo(x0, y0);
  for (let i = 1; i < 4; i++) {
    const k = i / 4, j = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
    const off = (j - Math.floor(j) - 0.5) * 6;
    c.lineTo(x0 + (x1 - x0) * k - (y1 - y0) * off * 0.08, y0 + (y1 - y0) * k + (x1 - x0) * off * 0.08);
  }
  c.lineTo(x1, y1); c.stroke();
}

// ---------- Sockel ----------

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

/** Sockel: Holz (Stufe 0–2), Kupfer mit Nieten (3–4), Gold-Messing mit Glimmen (5). Gibt die Höhe zurück. */
export function drawPedestal(c: Ctx, r: number, levels: Record<PathId, number>, t: number): number {
  const tier = topTier(levels);
  const rx = r * 1.0, ry = r * 0.46, h = tier >= 3 ? r * 0.42 : r * 0.32;
  const base = tier >= 5 ? BRASS : tier >= 3 ? COPPER : WOOD;
  if (tier >= 5) {
    c.fillStyle = `rgba(255,214,102,${0.25 + 0.12 * Math.sin(t * 3)})`;
    ellipse(c, 0, 0, rx * 1.35, ry * 1.5);
    c.fill();
  }
  c.beginPath();
  c.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
  c.lineTo(-rx, -h);
  c.ellipse(0, -h, rx, ry, 0, Math.PI, 0, true);
  c.closePath();
  inkFill(c, shade(base, -0.25), 3.2);
  if (tier >= 3) {
    c.fillStyle = shade(base, 0.35);
    for (let i = 0; i < 5; i++) { const a = 0.35 + i * 0.6; ellipse(c, Math.cos(a) * rx * 0.92, -h * 0.45 + Math.sin(a) * ry * 0.92, 1.8, 1.8); c.fill(); }
  } else {
    c.strokeStyle = shade(base, -0.45);
    c.lineWidth = 1.4;
    c.beginPath(); c.ellipse(0, -h * 0.4, rx * 0.98, ry * 0.98, 0, 0.2, Math.PI - 0.2); c.stroke();
  }
  ellipse(c, 0, -h, rx, ry);
  const g = c.createLinearGradient(0, -h - ry, 0, -h + ry);
  g.addColorStop(0, shade(base, 0.35));
  g.addColorStop(1, shade(base, 0.05));
  inkFill(c, g, 3.2);
  c.strokeStyle = shade(base, -0.2);
  c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(0, -h, rx * 0.65, ry * 0.6, 0, 0, Math.PI * 2); c.stroke();
  drawPips(c, rx, ry, h, levels);
  return h;
}

/** Wasser-Türme: Kanu (T26) oder Messing-Schwimmring, schaukelnd mit Wellenringen. Gibt die Sitzhöhe zurück. */
function drawBoat(c: Ctx, def: TowerDef, r: number, levels: Record<PathId, number>, t: number): number {
  const tier = topTier(levels);
  const bob = Math.sin(t * 2.1) * r * 0.04;
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.5 + i * 0.5) % 1;
    c.strokeStyle = `rgba(255,255,255,${0.45 * (1 - k)})`; c.lineWidth = 2;
    ellipse(c, 0, 0, r * (1.1 + k * 0.5), r * (0.45 + k * 0.2)); c.stroke();
  }
  c.save();
  c.translate(0, bob);
  if (tier >= 5) { c.fillStyle = `rgba(255,214,102,${0.22 + 0.1 * Math.sin(t * 3)})`; ellipse(c, 0, 0, r * 1.45, r * 0.62); c.fill(); }
  let h: number;
  if (def.id === "T26") {
    const L = r * 1.35, hullCol = tier >= 3 ? COPPER : WOOD;
    c.beginPath();
    c.moveTo(-L, -r * 0.32);
    c.quadraticCurveTo(-L * 0.6, r * 0.42, 0, r * 0.42);
    c.quadraticCurveTo(L * 0.6, r * 0.42, L, -r * 0.32);
    c.quadraticCurveTo(0, -r * 0.05, -L, -r * 0.32);
    c.closePath();
    inkFill(c, shade(hullCol, -0.1), 3);
    c.strokeStyle = def.look.leitfarbe; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-L * 0.82, -r * 0.05); c.quadraticCurveTo(0, r * 0.3, L * 0.82, -r * 0.05); c.stroke();
    c.beginPath(); c.moveTo(-L, -r * 0.32); c.quadraticCurveTo(0, -r * 0.05, L, -r * 0.32);
    c.strokeStyle = shade(hullCol, 0.3); c.lineWidth = 2; c.stroke();
    h = r * 0.12;
  } else {
    const ringCol = tier >= 3 ? BRASS : def.look.leitfarbe;
    ellipse(c, 0, -r * 0.05, r * 1.05, r * 0.46); inkFill(c, shade(ringCol, -0.15), 3);
    ellipse(c, 0, -r * 0.12, r * 1.0, r * 0.4); inkFill(c, ringCol, 2.4);
    ellipse(c, 0, -r * 0.12, r * 0.62, r * 0.22); c.fillStyle = "#1D4E89"; c.fill();
    c.fillStyle = shade(ringCol, 0.4);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; ellipse(c, Math.cos(a) * r * 0.82, -r * 0.12 + Math.sin(a) * r * 0.32, 1.8, 1.8); c.fill(); }
    h = r * 0.2;
  }
  drawPips(c, r * 1.05, r * 0.46, r * 0.1, levels);
  c.restore();
  return h - bob;
}

// ---------- ganzer Turm ----------

/** Neue Figur: steht auf einem weichen Schatten, atmet, dreht sich zum Ziel und holt beim Schuss aus. */
function drawNeu(c: Ctx, bild: HTMLCanvasElement, r: number, pose: TowerPose): void {
  const links = Math.cos(pose.aim) < -0.05, b = r * 4.1, h = (b * bild.height) / bild.width;
  c.fillStyle = "rgba(24,40,16,.34)";
  ellipse(c, 0, 0, r * 1.1, r * 0.38); c.fill();
  c.save();
  const atmen = 1 + Math.sin(pose.t * 2.2 + (pose.blinkSeed || 0)) * 0.018, k = pose.shotAge < 0.22 ? 1 - pose.shotAge / 0.22 : 0;
  c.scale((pose.scaleX ?? 1) * (links ? -1 : 1) * (1 + k * 0.05), (pose.scaleY ?? 1) * atmen * (1 - k * 0.05));
  c.rotate(k * 0.13 + Math.sin(pose.t * 1.1 + (pose.blinkSeed || 0) * 3) * 0.012);
  c.imageSmoothingQuality = "high";
  c.drawImage(bild, -b * 0.47, -h * 0.955, b, h);
  c.restore();
  if (!pose.ghost) drawPips(c, r * 0.98, r * 0.34, r * 0.1, pose.levels);
}

/** Ganzer Turm am Ursprung (Fußpunkt). */
export function drawTower(c: Ctx, def: TowerDef, r: number, pose: TowerPose): void {
  const L = def.look;
  // Die Bananenplantage ist kein Affe auf einem Sockel, sondern eine ganze Anlage
  if (def.id === "T28") { drawPlantage(c, L, r, pose); return; }
  const neu = feldbild(def.id);
  if (neu) { drawNeu(c, neu, r, pose); return; }
  const accent = mainColor(pose.levels);
  const facingLeft = Math.cos(pose.aim) < -0.05;
  const h = def.platzierung === "wasser" ? drawBoat(c, def, r, pose.levels, pose.t) : drawPedestal(c, r, pose.levels, pose.t);
  c.save();
  c.translate(0, -h - 1);
  const breathe = 1 + Math.sin(pose.t * 2.2 + (pose.blinkSeed || 0)) * 0.02;
  c.scale((pose.scaleX ?? 1) * (facingLeft ? -1 : 1), (pose.scaleY ?? 1) * breathe);
  const aimLocal = facingLeft ? Math.PI - pose.aim : pose.aim;
  const attacking = pose.shotAge < 0.25;
  const recoil = pose.shotAge < 0.12 ? (0.12 - pose.shotAge) / 0.12 : 0;
  const S = r / 22.5;
  const sil = SILHOUETTE[L.silhouette] ?? SILHOUETTE.mittel;
  const bw = sil.bw, bh = sil.bh;

  // Schwanz
  const tw = Math.sin(pose.t * 1.6 + (pose.blinkSeed || 0)) * 2 * S;
  c.strokeStyle = INK; c.lineWidth = 6.5 * S; c.lineCap = "round";
  c.beginPath(); c.moveTo(-8 * S * bw, -6 * S); c.bezierCurveTo(-24 * S * bw, -4 * S, -24 * S * bw + tw, -26 * S, -14 * S * bw + tw, -28 * S); c.stroke();
  c.strokeStyle = L.fell; c.lineWidth = 3.4 * S;
  c.beginPath(); c.moveTo(-8 * S * bw, -6 * S); c.bezierCurveTo(-24 * S * bw, -4 * S, -24 * S * bw + tw, -26 * S, -14 * S * bw + tw, -28 * S); c.stroke();

  // Beine
  for (const x of [-5 * S * bw, 5 * S * bw]) { ellipse(c, x, -2 * S, 5 * S, 3.6 * S); inkFill(c, shade(L.fell, -0.1), 2.6); }
  // Körper
  const cy = -13 * S * bh, rx = 11 * S * bw, ry = 11.5 * S * bh;
  ellipse(c, 0, cy, rx, ry);
  inkFill(c, L.fell, 3.2);
  ellipse(c, 1.5 * S, cy + 2 * S, rx * 0.6, ry * 0.65);
  c.fillStyle = "#E8C9A0"; c.fill();
  // Kleidung in Leitfarbe (Weste) mit Zweitfarbe-Saum
  c.save();
  ellipse(c, 0, cy, rx, ry); c.clip();
  c.fillStyle = L.leitfarbe;
  c.beginPath(); c.moveTo(-rx, cy - ry); c.lineTo(-2 * S, cy - ry); c.lineTo(-3 * S, cy + ry); c.lineTo(-rx, cy + ry); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(rx, cy - ry); c.lineTo(6 * S, cy - ry); c.lineTo(7 * S, cy + ry); c.lineTo(rx, cy + ry); c.closePath(); c.fill();
  c.fillStyle = L.zweitfarbe;
  c.fillRect(-rx, cy + ry * 0.55, rx * 2, 2.4 * S);
  c.restore();
  ellipse(c, 0, cy, rx, ry);
  c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();

  // Hinterer Arm
  stick(c, -6 * S * bw, -16 * S * bh, -9 * S * bw, -8 * S * bh, 3.2 * S, L.fell);

  // Rücken-Requisiten (Pfad B) hinter den Kopf
  drawPathProps(c, "B", def, S, pose.levels, pose.t, 0);

  // Kopf
  const hy = -33 * S * (0.25 + 0.75 * bh);
  drawHead(c, def, S, hy, pose, attacking, aimLocal);

  // Waffe am vorderen Arm (Wurf-Türme heben das Rohr, Unterstützer halten ihr Werkzeug ruhig)
  const typ = def.angriff.typ;
  let a = Math.max(-1.25, Math.min(1.25, aimLocal));
  if (typ === "wurf") a = -0.85 + recoil * 0.15;
  else if (typ === "aura" || typ === "keiner" || typ === "minen") a = 0.18 + Math.sin(pose.t * 1.5) * 0.04;
  else if (typ === "puls") a = 0.1 + recoil * -0.3;
  c.save();
  c.translate(6 * S * bw, -17 * S * bh);
  c.rotate(a);
  c.translate(-recoil * 4 * S, 0);
  stick(c, 0, 0, 9 * S, 0, 3.2 * S, L.fell);
  const tip = drawWeapon(c, def, S, pose, recoil, accent);
  if (pose.shotAge < 0.08 && tip > 0 && typ !== "aura" && typ !== "keiner") muzzle(c, tip, 0, S, def);
  drawPathProps(c, "A", def, S, pose.levels, pose.t, a);
  c.restore();

  // Kopf-Requisiten (Pfad C); hohe Hüte schieben die Stufe-5-Requisite nach oben
  c.save(); c.translate(0, hy);
  topLift = (HAT_HEIGHT[L.accessoire] ?? 0) * S;
  drawPathProps(c, "C", def, S, pose.levels, pose.t, 0);
  c.restore();
  c.restore();
}

function muzzle(c: Ctx, x: number, y: number, S: number, def: TowerDef): void {
  const col: Record<string, string> = { energie: "#FFE066", hitze: "#FF9F1C", frost: "#BDE8FF", saeure: "#B5D33D", natur: "#8BD450", explosion: "#FFB703", stich: "#FFF6E5", wucht: "#FFF6E5" };
  c.fillStyle = col[def.angriff.art] || "#FFF6E5";
  c.beginPath();
  for (let k = 0; k < 10; k++) { const rr = k % 2 ? 1.6 * S : 4.2 * S; const aa = (k * Math.PI) / 5; c.lineTo(x + 2 * S + Math.cos(aa) * rr, y + Math.sin(aa) * rr); }
  c.closePath(); c.fill();
}

// ---------- Upgrade-Requisiten ----------

/** Plätze je Pfad (in S-Einheiten). A: an der Waffe (Waffenraum), B: Rücken, C: Kopf (relativ zur Kopfmitte). */
const SLOTS: Record<PathId, [number, number][]> = {
  A: [[12, -7.5], [18, -7.5], [14, 7.5], [20, 7.5], [24, -9]],
  B: [[-14, -5], [-17, -15], [-23, -8], [-24, -19], [-20, -30]],
  C: [[-10, -15], [10, -15], [-19, -5], [19, -5], [0, -24]],
};

/** Zusätzliche Höhe des Kopfschmucks (S-Einheiten) für die Stufe-5-Kopf-Requisite. */
const HAT_HEIGHT: Record<string, number> = { zylinder: 9, teslaspule: 9, satellitenschuessel: 6, federschmuck: 4, messinghelm: 3, pilzhut: 2 };
let topLift = 0;

function drawPathProps(c: Ctx, p: PathId, def: TowerDef, S: number, lv: Record<PathId, number>, t: number, counterRot: number): void {
  const n = lv[p];
  for (let i = 0; i < n; i++) {
    const up = def.pfade[p][i];
    const img = propImage(up.optik || up.icon);
    const [sx, sy0] = SLOTS[p][i];
    const big = i === 4;
    const sy = p === "C" && big ? sy0 - topLift / S : sy0;
    const size = (big ? 12.5 : 8.5) * S;
    c.save();
    c.translate(sx * S, sy * S);
    if (counterRot) c.rotate(-counterRot);
    const bob = Math.sin(t * 2.4 + i * 1.3) * (big ? 0.8 : 0.4) * S;
    if (big) {
      c.fillStyle = alpha(PATH_COLOR[p], 0.35 + 0.15 * Math.sin(t * 3));
      ellipse(c, 0, bob, size * 0.62, size * 0.62); c.fill();
    }
    if (img) c.drawImage(img, -size / 2, -size / 2 + bob, size, size);
    else { ellipse(c, 0, bob, size * 0.32, size * 0.32); inkFill(c, PATH_COLOR[p], 1.6); }
    c.restore();
  }
}

// ---------- Kopf ----------

function drawHead(c: Ctx, def: TowerDef, S: number, hy: number, pose: TowerPose, attacking: boolean, aim: number): void {
  const L = def.look;
  for (const x of [-15 * S, 15 * S]) {
    ellipse(c, x, hy + 1 * S, 5.5 * S, 5.5 * S); inkFill(c, L.fell, 3);
    ellipse(c, x, hy + 1 * S, 3 * S, 3 * S); c.fillStyle = "#E8A98F"; c.fill();
  }
  if (L.accessoire === "kapuze" || L.accessoire === "tarnkapuze" || L.accessoire === "pelzkapuze") hood(c, def, S, hy, true);
  ellipse(c, 0, hy, 15 * S, 14 * S);
  const g = c.createRadialGradient(-5 * S, hy - 7 * S, 2 * S, 0, hy, 16 * S);
  g.addColorStop(0, shade(L.fell, 0.25)); g.addColorStop(1, shade(L.fell, -0.12));
  inkFill(c, g, 3.4);
  c.beginPath();
  c.ellipse(-4 * S, hy + 1 * S, 6.5 * S, 7 * S, 0, 0, Math.PI * 2);
  c.ellipse(5 * S, hy + 1 * S, 6.5 * S, 7 * S, 0, 0, Math.PI * 2);
  c.fillStyle = "#EED3AE"; c.fill();
  ellipse(c, 1 * S, hy + 6.5 * S, 8 * S, 5 * S); c.fill();
  const bt = (pose.t + (pose.blinkSeed || 0) * 7) % 4.7;
  const blink = bt < 0.12;
  const look = Math.max(-1, Math.min(1, Math.sin(aim) * 1.2));
  for (const x of [-4 * S, 5 * S]) {
    if (blink) {
      c.strokeStyle = INK; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(x - 3 * S, hy); c.quadraticCurveTo(x, hy + 2 * S, x + 3 * S, hy); c.stroke();
      continue;
    }
    ellipse(c, x, hy, 3.6 * S, attacking ? 3.4 * S : 4.2 * S);
    inkFill(c, "#fff", 2);
    ellipse(c, x + 1.3 * S, hy + look * 1.2 * S, 2 * S, 2.3 * S); c.fillStyle = INK; c.fill();
    glint(c, x + 0.6 * S, hy - 1 * S + look * 1.2 * S, 0.8 * S);
    if (attacking) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3.5 * S, hy - 5.2 * S); c.lineTo(x + 3 * S, hy - 3.8 * S); c.stroke(); }
  }
  ellipse(c, 1 * S, hy + 4.5 * S, 1.6 * S, 1 * S); c.fillStyle = shade(L.fell, -0.4); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.8;
  c.beginPath();
  if ((pose.happy || 0) > 0.1) { c.arc(1 * S, hy + 6.5 * S, 3.2 * S, 0.1, Math.PI - 0.1); c.fillStyle = "#8a2f3a"; c.fill(); }
  else if (attacking) { c.moveTo(-1.5 * S, hy + 8 * S); c.lineTo(3.5 * S, hy + 8 * S); }
  else { c.moveTo(-1.5 * S, hy + 7.5 * S); c.quadraticCurveTo(1 * S, hy + 9.2 * S, 3.5 * S, hy + 7.5 * S); }
  c.stroke();
  drawHeadgear(c, def, S, hy, pose);
}

/** Kapuze: Rückseite (hinter dem Kopf) und Rand (davor). */
function hood(c: Ctx, def: TowerDef, S: number, hy: number, back: boolean): void {
  const kind = def.look.accessoire;
  const col = kind === "kapuze" ? def.look.zweitfarbe : kind === "tarnkapuze" ? def.look.zweitfarbe : def.look.leitfarbe;
  if (back) {
    ellipse(c, 0, hy - 1 * S, 18 * S, 17 * S); inkFill(c, col, 3);
    return;
  }
  c.beginPath();
  c.ellipse(0, hy - 1 * S, 18 * S, 17 * S, 0, Math.PI * 1.02, Math.PI * 1.98);
  c.ellipse(0, hy + 1 * S, 14.5 * S, 12.5 * S, 0, Math.PI * 1.98, Math.PI * 1.02, true);
  c.closePath();
  inkFill(c, col, 2.6);
  if (kind === "kapuze") {
    c.strokeStyle = def.look.leitfarbe; c.lineWidth = 1.6 * S;
    c.beginPath(); c.ellipse(0, hy, 16 * S, 14.8 * S, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  } else if (kind === "tarnkapuze") {
    c.fillStyle = shade(col, -0.3);
    for (const [x, y] of [[-12, -6], [-4, -13], [7, -13], [13, -5]]) { ellipse(c, x * S, hy + y * S, 2.4 * S, 1.6 * S); c.fill(); }
    c.fillStyle = "#8BD450";
    for (const [x, y] of [[-9, -11], [2, -15], [11, -9]]) { ellipse(c, x * S, hy + y * S, 1.8 * S, 1.2 * S); c.fill(); }
  } else {
    c.fillStyle = def.look.zweitfarbe;
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI * 1.05 + (i / 8) * Math.PI * 0.9;
      ellipse(c, Math.cos(a) * 16 * S, hy + Math.sin(a) * 14.5 * S, 3 * S, 3 * S); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
    }
  }
}

function drawHeadgear(c: Ctx, def: TowerDef, S: number, hy: number, pose: TowerPose): void {
  const L = def.look, t = pose.t;
  switch (L.accessoire) {
    case "schutzbrille": {
      c.strokeStyle = INK; c.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(-13 * S * s, hy - 6 * S);
        c.quadraticCurveTo(-18 * S * s, hy + 2 * S, -15 * S * s, hy + 10 * S + Math.sin(t * 3 + s) * 1.2 * S);
        c.stroke();
        c.strokeStyle = s > 0 ? "#E0863C" : "#19D3C5"; c.lineWidth = 1.4; c.stroke();
        c.strokeStyle = INK; c.lineWidth = 2.6;
      }
      rrect(c, -14.5 * S, hy - 9 * S, 29 * S, 4.2 * S, 2 * S); inkFill(c, L.leitfarbe, 2.2);
      for (const x of [-5 * S, 5.5 * S]) {
        ellipse(c, x, hy - 9.5 * S, 4.8 * S, 4 * S); inkFill(c, L.zweitfarbe, 2.4);
        ellipse(c, x, hy - 9.5 * S, 3 * S, 2.4 * S); c.fillStyle = "#cff7a6"; c.fill();
        glint(c, x - 1.2 * S, hy - 10.5 * S, 0.9 * S);
      }
      break;
    }
    case "dornenhelm": {
      const spikeCol = shade(L.leitfarbe, -0.35);
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 1.15 + (i / 4) * Math.PI * 0.7, bx = Math.cos(a) * 13 * S, by = hy - 4 * S + Math.sin(a) * 10 * S;
        c.beginPath(); c.moveTo(bx - 2.2 * S, by + 1 * S); c.lineTo(bx + Math.cos(a) * 6 * S, by + Math.sin(a) * 6 * S); c.lineTo(bx + 2.2 * S, by + 1 * S); c.closePath();
        inkFill(c, spikeCol, 1.8);
      }
      dome(c, S, hy, 14.5, 10.5, 4, L.leitfarbe);
      gloss(c, -8 * S, hy - 12 * S, 8 * S, 2 * S, 0.45);
      break;
    }
    case "rollhelm": {
      dome(c, S, hy, 15, 11, 4, L.leitfarbe);
      c.save(); c.beginPath(); c.ellipse(0, hy - 4 * S, 15 * S, 11 * S, 0, Math.PI, 0); c.clip();
      c.fillStyle = L.zweitfarbe; c.fillRect(-2.5 * S, hy - 16 * S, 5 * S, 13 * S); c.restore();
      rrect(c, -16 * S, hy - 5.5 * S, 32 * S, 3.2 * S, 1.5 * S); inkFill(c, shade(L.leitfarbe, -0.25), 2);
      gloss(c, -9 * S, hy - 12 * S, 6 * S, 2 * S, 0.5);
      break;
    }
    case "kupferreif": {
      rrect(c, -14.5 * S, hy - 9.5 * S, 29 * S, 3.6 * S, 1.8 * S); inkFill(c, L.leitfarbe, 2.2);
      c.beginPath(); c.moveTo(0, hy - 15 * S); c.lineTo(3 * S, hy - 9 * S); c.lineTo(0, hy - 6.5 * S); c.lineTo(-3 * S, hy - 9 * S); c.closePath();
      inkFill(c, "#19D3C5", 1.8); glint(c, -0.8 * S, hy - 11 * S, 0.8 * S);
      break;
    }
    case "lampenhelm": {
      dome(c, S, hy, 15, 11.5, 4, L.leitfarbe);
      rrect(c, -17 * S, hy - 5.5 * S, 34 * S, 3 * S, 1.5 * S); inkFill(c, shade(L.leitfarbe, -0.2), 2);
      const on = 0.7 + 0.3 * Math.sin(t * 4);
      c.fillStyle = `rgba(255,240,150,${0.35 * on})`; ellipse(c, 2 * S, hy - 11 * S, 7 * S, 7 * S); c.fill();
      ellipse(c, 2 * S, hy - 11 * S, 3.6 * S, 3.6 * S); inkFill(c, "#FFF3B0", 2);
      rrect(c, -1.5 * S, hy - 8 * S, 7 * S, 2 * S, 1 * S); c.fillStyle = L.zweitfarbe; c.fill();
      break;
    }
    case "visier": {
      rrect(c, -14 * S, hy - 5 * S, 28 * S, 8 * S, 4 * S);
      c.fillStyle = alpha(L.leitfarbe, 0.55); c.fill(); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke();
      const sweep = ((t * 0.6) % 1) * 30 - 15;
      c.save(); rrect(c, -14 * S, hy - 5 * S, 28 * S, 8 * S, 4 * S); c.clip();
      c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(sweep * S, hy - 6 * S, 3 * S, 10 * S); c.restore();
      rrect(c, -15 * S, hy - 9 * S, 30 * S, 3 * S, 1.5 * S); inkFill(c, L.zweitfarbe, 1.8);
      break;
    }
    case "teslaspule": {
      rrect(c, -13 * S, hy - 9 * S, 26 * S, 3.5 * S, 1.6 * S); inkFill(c, L.leitfarbe, 2);
      rrect(c, -3 * S, hy - 24 * S, 6 * S, 14 * S, 1.5 * S); inkFill(c, COPPER, 2);
      c.strokeStyle = shade(COPPER, -0.35); c.lineWidth = 1;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-3 * S, hy - (21 - i * 3) * S); c.lineTo(3 * S, hy - (20 - i * 3) * S); c.stroke(); }
      ball(c, 0, hy - 26.5 * S, 3.6 * S, L.zweitfarbe, 2);
      if (Math.sin(t * 9) > 0.4) zap(c, 0, hy - 26.5 * S, 7 * S, hy - 30 * S, Math.floor(t * 20), "#8ECAE6");
      break;
    }
    case "vrbrille": {
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0, hy - 1 * S, 15.5 * S, 6 * S, 0, Math.PI, 0); c.stroke();
      rrect(c, -13 * S, hy - 5.5 * S, 27 * S, 10 * S, 3.5 * S); inkFill(c, L.leitfarbe, 2.6);
      rrect(c, -10.5 * S, hy - 3 * S, 22 * S, 5 * S, 2.5 * S); c.fillStyle = L.zweitfarbe; c.fill();
      const blink = (t * 2) % 1 < 0.5;
      ellipse(c, 9 * S, hy - 0.5 * S, 1.2 * S, 1.2 * S); c.fillStyle = blink ? "#3CE05A" : "#1B6CA8"; c.fill();
      break;
    }
    case "kapuze": case "tarnkapuze": case "pelzkapuze": {
      hood(c, def, S, hy, false);
      break;
    }
    case "satellitenschuessel": {
      rrect(c, -13 * S, hy - 9 * S, 26 * S, 3.4 * S, 1.6 * S); inkFill(c, L.leitfarbe, 2);
      stick(c, 0, hy - 9 * S, 0, hy - 17 * S, 1.6 * S, STEEL);
      c.save(); c.translate(0, hy - 20 * S); c.rotate(-0.35 + Math.sin(t * 0.8) * 0.25);
      c.beginPath(); c.ellipse(0, 0, 8 * S, 4 * S, 0, 0, Math.PI); c.closePath(); inkFill(c, L.zweitfarbe, 2.2);
      stick(c, 0, 0, 0, -6 * S, 1 * S, STEEL);
      ellipse(c, 0, -6.5 * S, 1.6 * S, 1.6 * S); inkFill(c, L.leitfarbe, 1.4);
      c.restore();
      break;
    }
    case "gehoerschutz": {
      c.strokeStyle = INK; c.lineWidth = 4.5 * S; c.beginPath(); c.ellipse(0, hy, 15.5 * S, 15.5 * S, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.strokeStyle = L.zweitfarbe; c.lineWidth = 2 * S; c.stroke();
      for (const s of [-1, 1]) { rrect(c, s * 15 * S - 4.5 * S, hy - 5 * S, 9 * S, 12 * S, 4 * S); inkFill(c, L.leitfarbe, 2.4); gloss(c, s * 15 * S - 2.5 * S, hy - 3.5 * S, 2 * S, 6 * S, 0.4); }
      break;
    }
    case "minenhelm": {
      dome(c, S, hy, 15, 11, 4, L.leitfarbe);
      c.save(); c.beginPath(); c.ellipse(0, hy - 4 * S, 15 * S, 11 * S, 0, Math.PI, 0); c.clip();
      c.fillStyle = L.zweitfarbe; c.fillRect(-16 * S, hy - 9 * S, 32 * S, 2.6 * S); c.restore();
      rrect(c, -16.5 * S, hy - 5.5 * S, 33 * S, 3 * S, 1.5 * S); inkFill(c, shade(L.leitfarbe, -0.25), 2);
      break;
    }
    case "stahlhelm": {
      c.beginPath(); c.ellipse(0, hy - 5 * S, 19 * S, 4 * S, 0, 0, Math.PI * 2); inkFill(c, shade(L.leitfarbe, -0.2), 2.4);
      dome(c, S, hy, 14.5, 11, 5, L.leitfarbe);
      ellipse(c, 0, hy - 10 * S, 3 * S, 3 * S); inkFill(c, L.zweitfarbe, 1.6);
      gloss(c, -9 * S, hy - 13 * S, 6 * S, 2 * S, 0.45);
      break;
    }
    case "zylinder": {
      c.beginPath(); c.ellipse(0, hy - 10 * S, 15 * S, 3.4 * S, 0, 0, Math.PI * 2); inkFill(c, shade(L.leitfarbe, -0.2), 2.4);
      rrect(c, -9 * S, hy - 28 * S, 18 * S, 19 * S, 2.5 * S); inkFill(c, L.leitfarbe, 2.6);
      c.fillStyle = L.zweitfarbe; c.fillRect(-9 * S + 1.2, hy - 15.5 * S, 18 * S - 2.4, 3.2 * S);
      gloss(c, -6.5 * S, hy - 26 * S, 2.4 * S, 9 * S, 0.35);
      if (Math.sin(t * 5) > 0.7) { c.fillStyle = "#FFD23F"; ellipse(c, 8 * S, hy - 26 * S, 1.4 * S, 1.4 * S); c.fill(); }
      break;
    }
    case "schutzmaske": {
      rrect(c, -14.5 * S, hy - 9 * S, 29 * S, 3.2 * S, 1.5 * S); inkFill(c, L.zweitfarbe, 2);
      rrect(c, -6 * S, hy + 2.5 * S, 15 * S, 9 * S, 4.5 * S); inkFill(c, L.zweitfarbe, 2.4);
      for (const x of [-6.5 * S, 9.5 * S]) { ellipse(c, x, hy + 7 * S, 3.4 * S, 3.4 * S); inkFill(c, STEEL, 1.8); ellipse(c, x, hy + 7 * S, 1.4 * S, 1.4 * S); c.fillStyle = L.leitfarbe; c.fill(); }
      c.strokeStyle = shade(L.zweitfarbe, 0.3); c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-2 * S + i * 3 * S, hy + 5 * S); c.lineTo(-2 * S + i * 3 * S, hy + 9 * S); c.stroke(); }
      break;
    }
    case "tropfenbrille": {
      rrect(c, -14.5 * S, hy - 9 * S, 29 * S, 3.6 * S, 1.8 * S); inkFill(c, L.zweitfarbe, 2);
      for (const x of [-5 * S, 5.5 * S]) {
        ellipse(c, x, hy - 9.5 * S, 4.6 * S, 4.2 * S); inkFill(c, STEEL, 2.2);
        ellipse(c, x, hy - 9.5 * S, 3 * S, 2.7 * S); c.fillStyle = alpha(L.leitfarbe, 0.85); c.fill();
        glint(c, x - 1.2 * S, hy - 10.5 * S, 0.9 * S);
      }
      c.beginPath(); c.moveTo(14 * S, hy - 16 * S); c.quadraticCurveTo(17 * S, hy - 12 * S, 14 * S, hy - 11 * S); c.quadraticCurveTo(11 * S, hy - 12 * S, 14 * S, hy - 16 * S);
      inkFill(c, L.leitfarbe, 1.4);
      break;
    }
    case "kopftuch": {
      dome(c, S, hy, 15, 10.5, 3, L.leitfarbe);
      c.fillStyle = shade(L.leitfarbe, 0.45);
      for (const [x, y] of [[-8, -8], [-1, -11], [6, -9], [-4, -5], [9, -5]]) { ellipse(c, x * S, hy + y * S, 1.3 * S, 1.3 * S); c.fill(); }
      const flap = Math.sin(t * 3) * 1.5 * S;
      c.beginPath(); c.moveTo(-14 * S, hy - 4 * S); c.lineTo(-21 * S, hy - 1 * S + flap); c.lineTo(-17 * S, hy + 2 * S); c.closePath(); inkFill(c, L.leitfarbe, 1.8);
      c.beginPath(); c.moveTo(-14 * S, hy - 3 * S); c.lineTo(-19 * S, hy + 5 * S + flap); c.lineTo(-15 * S, hy + 4 * S); c.closePath(); inkFill(c, shade(L.leitfarbe, -0.15), 1.8);
      break;
    }
    case "bandana": {
      rrect(c, -15 * S, hy - 10 * S, 30 * S, 4.6 * S, 2 * S); inkFill(c, L.leitfarbe, 2.2);
      c.fillStyle = "#FFF6E5"; for (const x of [-9, -2, 5, 11]) { ellipse(c, x * S, hy - 7.7 * S, 0.9 * S, 0.9 * S); c.fill(); }
      const flap = Math.sin(t * 4) * 1.8 * S;
      for (const k of [0, 1]) {
        c.beginPath(); c.moveTo(-14 * S, hy - 8 * S); c.quadraticCurveTo(-20 * S, hy - 6 * S + flap, -23 * S, hy - 2 * S + k * 4 * S + flap);
        c.lineTo(-20 * S, hy - 3 * S + k * 4 * S); c.closePath(); inkFill(c, L.leitfarbe, 1.6);
      }
      break;
    }
    case "schweissermaske": {
      c.save(); c.translate(0, hy - 11 * S); c.rotate(-0.12);
      rrect(c, -12 * S, -10 * S, 24 * S, 11 * S, 3 * S); inkFill(c, "#5C6670", 2.4);
      rrect(c, -7 * S, -7 * S, 14 * S, 4.5 * S, 1.5 * S); c.fillStyle = DARK; c.fill();
      c.fillStyle = alpha(L.zweitfarbe, 0.5 + 0.3 * Math.sin(t * 6)); c.fillRect(-6 * S, -6.2 * S, 12 * S, 1.4 * S);
      c.restore();
      for (const s of [-1, 1]) { ellipse(c, s * 13.5 * S, hy - 6 * S, 2.2 * S, 2.2 * S); inkFill(c, STEEL, 1.6); }
      break;
    }
    case "lianenkrone": {
      c.strokeStyle = INK; c.lineWidth = 4.6 * S; c.beginPath(); c.ellipse(0, hy - 7 * S, 14.5 * S, 5 * S, 0, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
      c.strokeStyle = L.leitfarbe; c.lineWidth = 2.4 * S; c.stroke();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * 1.0 + (i / 5) * Math.PI, x = Math.cos(a) * 14.5 * S, y = hy - 7 * S + Math.sin(a) * 5 * S;
        c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2 + Math.sin(t * 2 + i) * 0.1);
        c.beginPath(); c.ellipse(0, -3 * S, 1.8 * S, 3.4 * S, 0, 0, Math.PI * 2); inkFill(c, L.zweitfarbe, 1.4);
        c.restore();
      }
      break;
    }
    case "pilzhut": {
      c.beginPath(); c.ellipse(0, hy - 7 * S, 19 * S, 12 * S, 0, Math.PI, 0); c.closePath(); inkFill(c, L.leitfarbe, 2.6);
      c.strokeStyle = shade(L.zweitfarbe, -0.2); c.lineWidth = 1.2;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 4.5 * S, hy - 7 * S); c.lineTo(i * 3.2 * S, hy - 5 * S); c.stroke(); }
      c.fillStyle = L.zweitfarbe;
      for (const [x, y, rr] of [[-9, -12, 2.6], [1, -16, 2.2], [9, -11, 2.4], [-2, -10, 1.5], [14, -8.5, 1.4]]) { ellipse(c, x * S, hy + y * S, rr * S, rr * S); c.fill(); }
      break;
    }
    case "blumenkranz": {
      c.strokeStyle = INK; c.lineWidth = 4 * S; c.beginPath(); c.ellipse(0, hy - 8 * S, 14 * S, 4.5 * S, 0, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
      c.strokeStyle = L.leitfarbe; c.lineWidth = 2 * S; c.stroke();
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 1.05 + (i / 4) * Math.PI * 0.9, x = Math.cos(a) * 14 * S, y = hy - 8 * S + Math.sin(a) * 4.5 * S;
        c.fillStyle = i % 2 ? L.zweitfarbe : "#FFF6E5";
        for (let k = 0; k < 5; k++) { const b = (k / 5) * Math.PI * 2 + t * 0.3; ellipse(c, x + Math.cos(b) * 2 * S, y + Math.sin(b) * 2 * S, 1.6 * S, 1.6 * S); c.fill(); }
        ellipse(c, x, y, 1.3 * S, 1.3 * S); c.fillStyle = "#FFD23F"; c.fill();
      }
      break;
    }
    case "federschmuck": {
      // Geflochtene Dschungelkappe mit einer Papageienfeder an der Seite und Glut-Abzeichen
      c.save(); c.translate(-9 * S, hy - 12 * S); c.rotate(-0.6 + Math.sin(t * 2) * 0.06);
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-9 * S, -8 * S, -6 * S, -20 * S); c.quadraticCurveTo(1 * S, -10 * S, 0, 0); c.closePath();
      inkFill(c, L.leitfarbe, 1.8);
      c.strokeStyle = L.zweitfarbe; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-1 * S, -2 * S); c.quadraticCurveTo(-5 * S, -10 * S, -5.5 * S, -18 * S); c.stroke();
      c.restore();
      dome(c, S, hy, 15, 10, 4, L.zweitfarbe);
      c.save(); c.beginPath(); c.ellipse(0, hy - 4 * S, 15 * S, 10 * S, 0, Math.PI, 0); c.clip();
      c.strokeStyle = shade(L.zweitfarbe, -0.3); c.lineWidth = 1.1;
      for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(k * 4 * S, hy - 4 * S); c.lineTo(k * 4 * S + 6 * S, hy - 15 * S); c.moveTo(k * 4 * S, hy - 4 * S); c.lineTo(k * 4 * S - 6 * S, hy - 15 * S); c.stroke(); }
      c.restore();
      rrect(c, -16 * S, hy - 6 * S, 32 * S, 3.4 * S, 1.6 * S); inkFill(c, L.leitfarbe, 2);
      ellipse(c, 6 * S, hy - 9 * S, 2.6 * S, 2.6 * S); inkFill(c, "#FF7A3D", 1.4);
      c.fillStyle = "#FFD23F"; ellipse(c, 6 * S, hy - 9.4 * S, 1.1 * S, 1.3 * S); c.fill();
      break;
    }
    case "blaetterhut": {
      c.save(); c.translate(0, hy - 11 * S); c.rotate(-0.08 + Math.sin(t * 1.5) * 0.03);
      c.beginPath(); c.moveTo(-21 * S, 2 * S); c.quadraticCurveTo(-4 * S, -12 * S, 21 * S, -1 * S); c.quadraticCurveTo(2 * S, 7 * S, -21 * S, 2 * S); c.closePath();
      inkFill(c, L.leitfarbe, 2.6);
      c.strokeStyle = shade(L.leitfarbe, -0.35); c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(-19 * S, 1.5 * S); c.quadraticCurveTo(0, -3 * S, 20 * S, -1 * S); c.stroke();
      stick(c, 20 * S, -1 * S, 24 * S, -4 * S, 1.2 * S, shade(L.leitfarbe, -0.2));
      c.restore();
      break;
    }
    case "messinghelm": {
      ellipse(c, 1 * S, hy + 1 * S, 12 * S, 11 * S); c.fillStyle = "rgba(190,230,255,0.28)"; c.fill();
      c.strokeStyle = INK; c.lineWidth = 7.5 * S; ellipse(c, 0, hy, 17 * S, 16 * S); c.stroke();
      c.strokeStyle = L.leitfarbe; c.lineWidth = 4.8 * S; c.stroke();
      c.fillStyle = shade(L.leitfarbe, 0.45);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ellipse(c, Math.cos(a) * 17 * S, hy + Math.sin(a) * 16 * S, 1.2 * S, 1.2 * S); c.fill(); }
      rrect(c, -3 * S, hy - 23 * S, 6 * S, 6 * S, 1.5 * S); inkFill(c, L.leitfarbe, 2);
      glint(c, -6 * S, hy - 6 * S, 2 * S);
      if ((t * 0.7) % 1 < 0.5) { const k = (t * 1.4) % 1; c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 1.2; ellipse(c, 4 * S, hy - 26 * S - k * 8 * S, 1.6 * S, 1.6 * S); c.stroke(); }
      break;
    }
    default: {
      rrect(c, -13 * S, hy - 9 * S, 26 * S, 4 * S, 2 * S);
      inkFill(c, L.leitfarbe, 2.2);
    }
  }
}

// ---------- Waffen ----------

/** Zeichnet die Waffe im Waffenraum (Hand bei x = 9 S, Blick nach +x). Gibt die Mündung (x) zurück. */
function drawWeapon(c: Ctx, def: TowerDef, S: number, pose: TowerPose, recoil: number, accent: string | null): number {
  const L = def.look, t = pose.t, lv = pose.levels;
  const loaded = pose.shotAge > 0.35;
  switch (def.id) {
    case "T01": {
      const two = lv.A >= 4;
      const machine = lv.B >= 5;
      const draws = two ? [-3.5 * S, 3.5 * S] : [0];
      for (const off of draws) {
        c.save();
        c.translate(0, off);
        c.strokeStyle = INK; c.lineWidth = 5 * S;
        c.beginPath(); c.moveTo(8 * S, 0); c.lineTo(14 * S, 0); c.moveTo(14 * S, 0); c.lineTo(19 * S, -5 * S); c.moveTo(14 * S, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        c.strokeStyle = machine ? STEEL : "#9C6644"; c.lineWidth = 2.6 * S;
        c.beginPath(); c.moveTo(8 * S, 0); c.lineTo(14 * S, 0); c.moveTo(14 * S, 0); c.lineTo(19 * S, -5 * S); c.moveTo(14 * S, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        const pull = recoil > 0 ? 0 : Math.min(1, pose.shotAge * 1.5) * 4 * S;
        c.strokeStyle = accent || "#FF5C8A"; c.lineWidth = 1.8 * S;
        c.beginPath(); c.moveTo(19 * S, -5 * S); c.lineTo(17 * S - pull, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        if (pull > 0.5) { ellipse(c, 17 * S - pull, 0, 1.7 * S, 1.7 * S); inkFill(c, lv.A >= 3 ? STEEL : "#B8C0CC", 1.2); }
        c.restore();
      }
      if (machine) {
        c.strokeStyle = INK; c.lineWidth = 2;
        const k = t * 14;
        c.beginPath(); c.moveTo(12 * S, 0); c.lineTo(12 * S + Math.cos(k) * 5 * S, Math.sin(k) * 5 * S); c.stroke();
      }
      return 19 * S;
    }
    case "T02": {
      tube(c, 7 * S, 25 * S, 4 * S, "#A7C957");
      band(c, 11 * S, 2 * S, 4.6 * S, L.leitfarbe); band(c, 20 * S, 2 * S, 4.6 * S, L.leitfarbe);
      if (loaded) { c.beginPath(); c.moveTo(25 * S, -1.4 * S); c.lineTo(29 * S, 0); c.lineTo(25 * S, 1.4 * S); c.closePath(); inkFill(c, L.leitfarbe, 1.4); }
      return 26 * S;
    }
    case "T03": {
      tube(c, 6 * S, 13 * S, 4.4 * S, L.zweitfarbe);
      const ext = recoil > 0 ? 1.3 : 1;
      let x = 13 * S, y = 0;
      for (let i = 0; i < 6; i++) {
        x = 14 * S + i * 3.3 * S * ext;
        y = Math.sin(t * 5 + i * 0.7) * i * 0.6 * S * (1 - recoil);
        ellipse(c, x, y, 2.2 * S, 1.5 * S);
        c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke();
        c.strokeStyle = L.leitfarbe; c.lineWidth = 1.2; c.stroke();
      }
      ball(c, x + 2.8 * S, y, 2.8 * S, "#7D8A96", 1.8);
      return x + 3 * S;
    }
    case "T04": {
      rrect(c, 9 * S, -7 * S, 14 * S, 13 * S, 2 * S); inkFill(c, L.leitfarbe, 2.4);
      c.strokeStyle = "#FFF6E5"; c.lineWidth = 1.2;
      c.beginPath(); for (let i = 0; i <= 4; i++) c.lineTo(9 * S + i * 3.5 * S, i % 2 ? 5 * S : -6 * S); c.stroke();
      ellipse(c, 16 * S, -7 * S, 7 * S, 2.6 * S); inkFill(c, "#FFF6E5", 2);
      c.save(); c.translate(12 * S, -13 * S); c.rotate(recoil > 0 ? 0.5 : -0.5 + Math.sin(t * 2) * 0.12);
      stick(c, 0, 0, 7 * S, 0, 1.8 * S, L.zweitfarbe); ball(c, 7.5 * S, 0, 1.8 * S, "#FFF6E5", 1.4);
      c.restore();
      return 16 * S;
    }
    case "T05": {
      stick(c, 6 * S, 0, 20 * S, 0, 2.2 * S, STEEL);
      c.strokeStyle = COPPER; c.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(15 * S + i * 1.8 * S, 0, 0.9 * S, 3 * S, 0, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = alpha(L.zweitfarbe, 0.3 + 0.2 * Math.sin(t * 8)); ellipse(c, 24 * S, 0, 6 * S, 6 * S); c.fill();
      ball(c, 24 * S, 0, 3.2 * S, L.zweitfarbe, 2);
      if (recoil > 0 || Math.sin(t * 7) > 0.85) for (let k = 0; k < 3; k++) { const aa = k * 2.1 + t * 9; zap(c, 24 * S, 0, 24 * S + Math.cos(aa) * 7 * S, Math.sin(aa) * 7 * S, Math.floor(t * 30) + k, L.leitfarbe, 1.4); }
      return 24 * S;
    }
    case "T06": {
      rrect(c, 7 * S, -4 * S, 13 * S, 8 * S, 3 * S); inkFill(c, L.leitfarbe, 2.4);
      for (const x of [11, 14]) { c.strokeStyle = shade(L.leitfarbe, -0.35); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x * S, -4 * S); c.lineTo(x * S, 4 * S); c.stroke(); }
      tube(c, 20 * S, 27 * S, 4 * S, "#EAF4FF");
      c.fillStyle = alpha(L.zweitfarbe, 0.4 + 0.3 * Math.sin(t * 6)); ellipse(c, 27.5 * S, 0, 3.6 * S, 3.6 * S); c.fill();
      ellipse(c, 27.5 * S, 0, 1.4 * S, 2.2 * S); inkFill(c, L.zweitfarbe, 1.4);
      return 28 * S;
    }
    case "T07": {
      stick(c, 8 * S, 0, 12 * S, 0, 3 * S, STEEL);
      const glow = 0.35 + 0.2 * Math.sin(t * 5) + recoil * 0.3;
      c.fillStyle = alpha("#8ECAE6", glow); ellipse(c, 17 * S, 0, 10 * S, 10 * S); c.fill();
      ellipse(c, 17 * S, 0, 6 * S, 6 * S);
      const g = c.createRadialGradient(15 * S, -2 * S, 1, 17 * S, 0, 6 * S);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.5, L.zweitfarbe); g.addColorStop(1, L.leitfarbe);
      inkFill(c, g, 2.4);
      for (let k = 0; k < 3; k++) { const aa = k * 2.09 + Math.floor(t * 12) * 0.7; zap(c, 17 * S, 0, 17 * S + Math.cos(aa) * 5.4 * S, Math.sin(aa) * 5.4 * S, Math.floor(t * 24) + k, "#FFFFFF", 1.2); }
      return 17 * S;
    }
    case "T08": {
      rrect(c, 8 * S, -5 * S, 10 * S, 10 * S, 2.5 * S); inkFill(c, L.zweitfarbe, 2.2);
      for (const y of [-2 * S, 2 * S]) { ellipse(c, 11.5 * S, y, 1.4 * S, 1.4 * S); c.fillStyle = L.leitfarbe; c.fill(); }
      rrect(c, 14 * S, -2.5 * S, 3 * S, 5 * S, 1 * S); c.fillStyle = "#EAF4FF"; c.fill();
      stick(c, 16 * S, -5 * S, 18 * S, -13 * S, 0.9 * S, STEEL);
      ellipse(c, 18.2 * S, -13.8 * S, 1.6 * S, 1.6 * S); inkFill(c, (t * 3) % 1 < 0.5 ? "#FF4D4F" : L.leitfarbe, 1.2);
      return 18 * S;
    }
    case "T09": {
      rrect(c, 7 * S, 1 * S, 15 * S, 3 * S, 1 * S); inkFill(c, STEEL, 2);
      c.save(); c.translate(8 * S, 1.5 * S); c.rotate(-0.35);
      rrect(c, 0, -12 * S, 14 * S, 11.5 * S, 1.5 * S); inkFill(c, L.zweitfarbe, 2.2);
      c.save(); rrect(c, 1.5 * S, -10.5 * S, 11 * S, 8.5 * S, 1 * S); c.clip();
      c.fillStyle = L.leitfarbe;
      const off = (t * 8) % 3;
      for (let i = 0; i < 5; i++) { const w = (3 + ((i * 7) % 5)) * S; c.fillRect(2.5 * S, -10 * S + (i * 2 + off) * S, w, 0.9 * S); }
      c.restore(); c.restore();
      return 18 * S;
    }
    case "T10": {
      rrect(c, 8 * S, -6 * S, 13 * S, 12 * S, 2 * S); inkFill(c, L.zweitfarbe, 2.2);
      ellipse(c, 14.5 * S, 0, 4.6 * S, 4.6 * S); c.fillStyle = "#1E3A2A"; c.fill();
      c.strokeStyle = "#3CE05A"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(14.5 * S, 0); c.lineTo(14.5 * S + Math.cos(t * 3) * 4.4 * S, Math.sin(t * 3) * 4.4 * S); c.stroke();
      ellipse(c, 14.5 * S, 0, 2.2 * S, 2.2 * S); c.stroke();
      c.fillStyle = L.leitfarbe; ellipse(c, 16 * S, -2 * S, 0.8 * S, 0.8 * S); c.fill();
      return 0;
    }
    case "T11": {
      tube(c, 0, 24 * S, 8 * S, L.leitfarbe);
      band(c, 6 * S, 2.2 * S, 8.8 * S, L.zweitfarbe); band(c, 18 * S, 2.2 * S, 8.8 * S, L.zweitfarbe);
      ellipse(c, 24 * S, 0, 1.6 * S, 3.6 * S); c.fillStyle = DARK; c.fill();
      if (pose.shotAge > 0.6) { c.beginPath(); c.moveTo(23 * S, -3 * S); c.lineTo(29 * S, 0); c.lineTo(23 * S, 3 * S); c.closePath(); inkFill(c, L.zweitfarbe, 1.6); }
      rrect(c, 9 * S, 4 * S, 3 * S, 4 * S, 1 * S); inkFill(c, DARK, 1.4);
      return 25 * S;
    }
    case "T12": {
      ellipse(c, 15 * S, 1 * S, 7 * S, 3.6 * S); inkFill(c, "#4A4E69", 2.2);
      rrect(c, 11 * S, -4 * S, 8 * S, 5 * S, 1.6 * S); inkFill(c, L.leitfarbe, 2);
      ellipse(c, 15 * S, -4.6 * S, 1.6 * S, 1.6 * S); inkFill(c, Math.sin(t * 6) > 0 ? L.zweitfarbe : "#6B5A1E", 1.2);
      return 15 * S;
    }
    case "T13": {
      rrect(c, 4 * S, -6 * S, 17 * S, 12 * S, 3 * S); inkFill(c, L.leitfarbe, 2.6);
      band(c, 10 * S, 2.4 * S, 12.6 * S, L.zweitfarbe);
      rrect(c, 20 * S, -7.5 * S, 4 * S, 15 * S, 1.5 * S); inkFill(c, shade(L.leitfarbe, -0.25), 2.2);
      ellipse(c, 24 * S, 0, 1.4 * S, 5 * S); c.fillStyle = DARK; c.fill();
      gloss(c, 6 * S, -4.5 * S, 12 * S, 1.6 * S, 0.4);
      return 24 * S;
    }
    case "T14": {
      const cols = [L.leitfarbe, L.zweitfarbe, "#3A7BD5"];
      for (let i = 0; i < 3; i++) {
        const y = (i - 1) * 3.6 * S;
        tube(c, 7 * S, 20 * S, 3.4 * S, cols[i], y);
        if (pose.shotAge > 0.4 || i !== 1) { c.beginPath(); c.moveTo(20 * S, y - 1.7 * S); c.lineTo(23 * S, y); c.lineTo(20 * S, y + 1.7 * S); c.closePath(); inkFill(c, "#FFF6E5", 1.2); }
      }
      if (Math.sin(t * 11) > 0.3) { c.fillStyle = "#FFD23F"; ellipse(c, 6 * S, -6 * S + Math.sin(t * 20) * S, 1.2 * S, 1.2 * S); c.fill(); }
      return 22 * S;
    }
    case "T15": {
      rrect(c, 4 * S, -6 * S, 10 * S, 12 * S, 4 * S); inkFill(c, L.zweitfarbe, 2.4);
      c.strokeStyle = L.leitfarbe; c.lineWidth = 1.4;
      for (let k = 0; k < 3; k++) { const aa = (k * Math.PI) / 3; c.beginPath(); c.moveTo(9 * S + Math.cos(aa) * 3 * S, Math.sin(aa) * 3 * S); c.lineTo(9 * S - Math.cos(aa) * 3 * S, -Math.sin(aa) * 3 * S); c.stroke(); }
      tube(c, 14 * S, 24 * S, 4.2 * S, L.leitfarbe);
      if (recoil > 0 || pose.shotAge < 0.4) for (let k = 0; k < 4; k++) {
        const q = (pose.shotAge * 4 + k * 0.25) % 1;
        c.fillStyle = `rgba(223,244,255,${0.7 * (1 - q)})`; ellipse(c, 26 * S + q * 8 * S, Math.sin(k * 2.3) * 3 * S * q, (1.5 + q * 2.5) * S, (1.5 + q * 2.5) * S); c.fill();
      }
      return 25 * S;
    }
    case "T16": {
      rrect(c, 3 * S, -5.5 * S, 10 * S, 11 * S, 3 * S); inkFill(c, L.zweitfarbe, 2.4);
      ellipse(c, 8 * S, -6 * S, 2 * S, 1.2 * S); c.fillStyle = L.leitfarbe; c.fill();
      tube(c, 13 * S, 24 * S, 3.8 * S, STEEL);
      if (pose.shotAge < 0.3) flameX(c, 24 * S, 0, 16 * S, 8 * S, t);
      else flameX(c, 24 * S, 0, 3 * S, 2.2 * S, t, "#3DA9FC", "#BDE8FF");
      return 24 * S;
    }
    case "T17": {
      rrect(c, 14 * S, -11 * S, 4 * S, 6 * S, 1 * S); inkFill(c, "#F2EEFA", 1.8);
      rrect(c, 13.5 * S, -13 * S, 5 * S, 2.6 * S, 1 * S); inkFill(c, "#9C6644", 1.4);
      ellipse(c, 16 * S, 0, 6.4 * S, 6.4 * S); inkFill(c, "#F2EEFA", 2.4);
      c.save(); ellipse(c, 16 * S, 0, 6.4 * S - 1, 6.4 * S - 1); c.clip();
      c.fillStyle = L.leitfarbe; c.fillRect(9 * S, -1.5 * S + Math.sin(t * 3) * 0.6 * S, 14 * S, 9 * S); c.restore();
      for (let k = 0; k < 2; k++) { const q = (t * 0.9 + k * 0.5) % 1; ellipse(c, 15 * S + k * 2.5 * S, 3 * S - q * 12 * S, (0.8 + q) * S, (0.8 + q) * S); c.fillStyle = `rgba(255,255,255,${0.8 * (1 - q)})`; c.fill(); }
      glint(c, 13.5 * S, -2.5 * S, 1.2 * S);
      return 16 * S;
    }
    case "T18": {
      stick(c, 5 * S, 0, 18 * S, -1 * S, 2.2 * S, "#8C5A3C");
      c.beginPath(); c.ellipse(20.5 * S, -1.5 * S, 4.6 * S, 3 * S, 0, 0, Math.PI); c.closePath(); inkFill(c, L.zweitfarbe, 2);
      if (pose.shotAge > 0.4) { ball(c, 20.5 * S, -3 * S, 3 * S, L.leitfarbe, 1.8); c.fillStyle = L.leitfarbe; ellipse(c, 23 * S, 0.5 * S + ((t * 0.8) % 1) * 3 * S, 0.9 * S, 1.3 * S); c.fill(); }
      return 21 * S;
    }
    case "T19": {
      rrect(c, 1 * S, -2.5 * S, 9 * S, 6 * S, 2 * S); inkFill(c, "#6B4226", 2);
      tube(c, 6 * S, 31 * S, 3.2 * S, L.zweitfarbe);
      rrect(c, 12 * S, -7.5 * S, 9 * S, 3.8 * S, 1.8 * S); inkFill(c, DARK, 2);
      stick(c, 14 * S, -3.7 * S, 14 * S, -2 * S, 0.8 * S, DARK);
      ellipse(c, 21 * S, -5.6 * S, 0.9 * S, 1.6 * S); c.fillStyle = L.leitfarbe; c.fill();
      band(c, 29 * S, 2 * S, 4 * S, L.leitfarbe);
      if (pose.shotAge > 1) { c.strokeStyle = alpha(L.leitfarbe, 0.35); c.lineWidth = 1; c.beginPath(); c.moveTo(31 * S, 0); c.lineTo(60 * S, 0); c.stroke(); }
      return 31 * S;
    }
    case "T20": {
      tube(c, 5 * S, 22 * S, 4 * S, "#6B4226");
      const pull = loaded ? 11 * S : 15 * S;
      c.strokeStyle = "#FFF6E5"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(16 * S, -10 * S); c.lineTo(pull, 0); c.lineTo(16 * S, 10 * S); c.stroke();
      c.beginPath(); c.moveTo(16 * S, -10 * S); c.quadraticCurveTo(22 * S, 0, 16 * S, 10 * S);
      c.strokeStyle = INK; c.lineWidth = 4.4; c.stroke(); c.strokeStyle = L.zweitfarbe; c.lineWidth = 2.2; c.stroke();
      if (loaded) {
        stick(c, pull, 0, 25 * S, 0, 1 * S, "#B5793F");
        c.beginPath(); c.moveTo(25 * S, -1.6 * S); c.lineTo(28 * S, 0); c.lineTo(25 * S, 1.6 * S); c.closePath(); inkFill(c, STEEL, 1.2);
        c.fillStyle = L.leitfarbe; c.fillRect(pull, -1.4 * S, 2.4 * S, 2.8 * S);
      }
      return 24 * S;
    }
    case "T21": {
      rrect(c, 6 * S, -5 * S, 11 * S, 10 * S, 2 * S); inkFill(c, "#7D8A96", 2.2);
      c.fillStyle = L.zweitfarbe; c.fillRect(8 * S, -1 * S, 7 * S, 2 * S);
      if (pose.shotAge > 0.3) {
        gearPath(c, 21 * S, 0, 6 * S, 4.6 * S, 7, t * 14);
        inkFill(c, L.leitfarbe, 1.8);
        ellipse(c, 21 * S, 0, 2 * S, 2 * S); inkFill(c, L.zweitfarbe, 1.4);
      }
      return 21 * S;
    }
    case "T22": {
      stick(c, 2 * S, 0, 24 * S, 0, 3 * S, "#8C5A3C");
      c.strokeStyle = L.leitfarbe; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i <= 20; i++) { const x = 4 * S + i * S; c.lineTo(x, Math.sin(i * 0.9 + t * 2) * 2 * S); } c.stroke();
      c.fillStyle = alpha(L.zweitfarbe, 0.35 + 0.2 * Math.sin(t * 3)); ellipse(c, 26 * S, 0, 6 * S, 6 * S); c.fill();
      ball(c, 26 * S, 0, 3.4 * S, L.leitfarbe, 2);
      for (const s of [-1, 1]) { c.save(); c.translate(24 * S, s * 2 * S); c.rotate(s * 0.9); c.beginPath(); c.ellipse(0, s * 3 * S, 1.6 * S, 3 * S, 0, 0, Math.PI * 2); inkFill(c, L.zweitfarbe, 1.2); c.restore(); }
      return 26 * S;
    }
    case "T23": {
      ellipse(c, 13 * S, 0, 5.6 * S * (1 - recoil * 0.25), 5 * S); inkFill(c, L.leitfarbe, 2.4);
      c.fillStyle = L.zweitfarbe; for (const [x, y] of [[11, -2], [15, -1], [13, 2.5]]) { ellipse(c, x * S, y * S, 1 * S, 1 * S); c.fill(); }
      tube(c, 18 * S, 24 * S, 2.6 * S, L.zweitfarbe);
      if (pose.shotAge < 0.5) for (let k = 0; k < 4; k++) { const q = (pose.shotAge * 2 + k * 0.2) % 1; c.fillStyle = `rgba(255,209,220,${0.8 * (1 - q)})`; ellipse(c, 25 * S + q * 7 * S, Math.sin(k * 1.9) * 3 * S * q, 1.4 * S, 1.4 * S); c.fill(); }
      return 24 * S;
    }
    case "T24": {
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(13 * S, -5 * S, 4 * S, Math.PI, 0); c.stroke();
      rrect(c, 8 * S, -5 * S, 11 * S, 10 * S, 3 * S); inkFill(c, L.leitfarbe, 2.4);
      stick(c, 18 * S, 1 * S, 25 * S, -5 * S, 1.4 * S, L.leitfarbe);
      ellipse(c, 25.5 * S, -5.5 * S, 1.6 * S, 2.4 * S); inkFill(c, shade(L.leitfarbe, -0.2), 1.4);
      c.beginPath(); c.moveTo(13.5 * S, 3 * S); c.bezierCurveTo(9 * S, 0, 11 * S, -3.5 * S, 13.5 * S, -1.5 * S); c.bezierCurveTo(16 * S, -3.5 * S, 18 * S, 0, 13.5 * S, 3 * S);
      c.fillStyle = L.zweitfarbe; c.fill();
      const q = (t * 0.8) % 1; if (q < 0.6) { c.fillStyle = "#3DA9FC"; ellipse(c, 26.5 * S, -4 * S + q * 10 * S, 0.9 * S, 1.3 * S); c.fill(); }
      return 0;
    }
    case "T25": {
      stick(c, 4 * S, 0, 17 * S, 0, 3 * S, "#8C5A3C");
      band(c, 17 * S, 3 * S, 5 * S, L.zweitfarbe);
      c.save(); c.translate(19.5 * S, 0); c.rotate(-0.18);
      flameUp(c, 0, 0, 10 * S, 3.4 * S, t);
      c.restore();
      return 0;
    }
    case "T26": {
      const fired = pose.shotAge < 0.6;
      stick(c, 2 * S, 0, 25 * S, 0, 2.4 * S, "#B5793F");
      band(c, 8 * S, 3 * S, 4.4 * S, L.leitfarbe);
      if (!fired) {
        c.beginPath(); c.moveTo(25 * S, -2 * S); c.lineTo(31 * S, 0); c.lineTo(25 * S, 2 * S); c.lineTo(26.5 * S, 0); c.closePath(); inkFill(c, "#B8C0CC", 1.6);
        c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(27 * S, -1.2 * S); c.lineTo(25 * S, -3.2 * S); c.moveTo(27 * S, 1.2 * S); c.lineTo(25 * S, 3.2 * S); c.stroke();
      }
      c.strokeStyle = L.zweitfarbe; c.lineWidth = 1.2; c.beginPath(); c.moveTo(4 * S, 0); c.quadraticCurveTo(2 * S, 6 * S, -2 * S, 5 * S); c.stroke();
      return 30 * S;
    }
    case "T27": {
      tube(c, 4 * S, 22 * S, 9 * S, L.zweitfarbe);
      band(c, 8 * S, 2.4 * S, 9.8 * S, L.leitfarbe); band(c, 18 * S, 2.4 * S, 9.8 * S, L.leitfarbe);
      ellipse(c, 22 * S, 0, 1.6 * S, 4 * S); c.fillStyle = DARK; c.fill();
      if (pose.shotAge > 0.6) { c.beginPath(); c.ellipse(22.5 * S, 0, 3 * S, 3 * S, 0, -Math.PI / 2, Math.PI / 2); c.closePath(); inkFill(c, "#1D4E89", 1.6); }
      return 23 * S;
    }
    default: {
      rrect(c, 8 * S, -3 * S, 12 * S, 6 * S, 2 * S);
      inkFill(c, L.zweitfarbe, 2.4);
      return 20 * S;
    }
  }
}

/** Kleines Bild für Bauleiste und Panel (ohne Zeit-Animation). */
export function drawTowerIcon(c: Ctx, def: TowerDef, size: number, levels: Record<PathId, number> = { A: 0, B: 0, C: 0 }): void {
  c.save();
  // Die Plantage ist breiter als ein einzelner Affe: etwas kleiner und höher, damit der Preis Platz hat
  const anlage = def.id === "T28";
  c.translate(size / 2, size * (anlage ? 0.79 : 0.86));
  const k = (size / 64) * (anlage ? 0.86 : 1);
  c.scale(k * 1.1, k * 1.1);
  drawTower(c, def, 22.5, { t: 0.3, aim: -0.35, shotAge: 1, levels, blinkSeed: 0 });
  c.restore();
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

/** Turm-eigene Geschosse (Kiesel, Dorn, Bolzen, Harpune, Torpedo …); sonst die Grundform je Flugart. */
export function drawShot(c: Ctx, def: TowerDef | undefined, kind: number, color: string, t: number): void {
  const L = def?.look;
  switch (def?.id) {
    case "T01":
      c.fillStyle = "rgba(255,255,255,0.35)"; c.fillRect(-10, -1, 7, 2);
      ball(c, 0, 0, 3.8, "#B8C0CC", 1.6);
      return;
    case "T02":
      c.beginPath(); c.moveTo(-8, -2); c.lineTo(7, 0); c.lineTo(-8, 2); c.closePath(); inkFill(c, L!.leitfarbe, 1.4);
      c.fillStyle = "#8BD450"; ellipse(c, -8, 0, 2.2, 1.4); c.fill();
      return;
    case "T08":
      c.fillStyle = alpha(L!.leitfarbe, 0.4); c.fillRect(-10, -1, 8, 2);
      ellipse(c, 0, 0, 4, 1.8); inkFill(c, L!.leitfarbe, 1.2);
      return;
    case "T11":
      drawProjectileSprite(c, 1, false, L!.zweitfarbe);
      return;
    case "T13":
      ball(c, 0, 0, 7, "#4A4E69", 2.2);
      c.fillStyle = L!.zweitfarbe; c.fillRect(-7, -1.2, 14, 2.4);
      c.fillStyle = "#FFE066"; ellipse(c, 0, -9 + Math.sin(t * 30), 1.6, 1.6); c.fill();
      return;
    case "T14": {
      const cols = ["#FF5C8A", "#FFD23F", "#19D3C5", "#9B5DE5"];
      rrect(c, -6, -2.4, 12, 4.8, 2); inkFill(c, cols[Math.floor(t * 6) % 4], 1.4);
      for (let k = 0; k < 4; k++) { c.fillStyle = cols[k]; ellipse(c, -8 - k * 2, Math.sin(t * 40 + k) * 2.5, 1.2, 1.2); c.fill(); }
      return;
    }
    case "T15":
      c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -2.2); c.lineTo(8, 0); c.lineTo(0, 2.2); c.closePath(); inkFill(c, "#DFF4FF", 1.2);
      return;
    case "T17":
      ellipse(c, 0, 1, 4.6, 4.6); inkFill(c, "#F2EEFA", 1.6);
      c.fillStyle = L!.leitfarbe; ellipse(c, 0, 2.2, 3.4, 2.6); c.fill();
      rrect(c, -1.4, -6, 2.8, 3.4, 0.8); inkFill(c, "#F2EEFA", 1.2);
      return;
    case "T18":
      ball(c, 0, 0, 4.4, L!.leitfarbe, 1.6);
      c.fillStyle = L!.leitfarbe; ellipse(c, -5, 1.5, 2, 1.4); c.fill();
      return;
    case "T20":
      stick(c, -10, 0, 6, 0, 1.2, "#B5793F");
      c.beginPath(); c.moveTo(6, -2); c.lineTo(10, 0); c.lineTo(6, 2); c.closePath(); inkFill(c, STEEL, 1.2);
      c.fillStyle = L!.leitfarbe; c.fillRect(-11, -2.2, 3, 4.4);
      return;
    case "T21":
      c.save(); c.rotate(t * 20);
      gearPath(c, 0, 0, 7, 5.2, 7); inkFill(c, L!.leitfarbe, 1.6);
      ellipse(c, 0, 0, 2, 2); inkFill(c, L!.zweitfarbe, 1.2);
      c.restore();
      return;
    case "T23":
      for (let k = 0; k < 3; k++) { c.fillStyle = alpha(L!.zweitfarbe, 0.8); ellipse(c, Math.cos(k * 2.1 + t * 3) * 3, Math.sin(k * 2.1 + t * 3) * 3, 3.4, 3.4); c.fill(); }
      ball(c, 0, 0, 3.6, L!.leitfarbe, 1.4);
      return;
    case "T26":
      c.strokeStyle = alpha(L!.zweitfarbe, 0.8); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-18, 4, -24, 2); c.stroke();
      stick(c, -12, 0, 6, 0, 1.6, "#B5793F");
      c.beginPath(); c.moveTo(5, -2.4); c.lineTo(11, 0); c.lineTo(5, 2.4); c.closePath(); inkFill(c, "#B8C0CC", 1.2);
      return;
    case "T27":
      c.fillStyle = "rgba(255,255,255,0.6)";
      for (let k = 0; k < 3; k++) { const q = (t * 3 + k / 3) % 1; ellipse(c, -10 - q * 10, Math.sin(k * 3 + t * 9) * 2, 1 + q, 1 + q); c.fill(); }
      rrect(c, -9, -3.2, 17, 6.4, 3.2); inkFill(c, L!.zweitfarbe, 1.6);
      c.fillStyle = L!.leitfarbe; c.fillRect(-4, -3, 2, 6);
      return;
    default:
      drawProjectileSprite(c, kind, kind === 2, color);
  }
}

export { gloss };

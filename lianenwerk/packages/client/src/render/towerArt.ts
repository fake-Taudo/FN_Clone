// Affen-Türme: großer Kopf, kleiner Körper, Sockel wächst mit der Stufe (4.3/4.4).
import { INK, ball, ellipse, gloss, glint, inkFill, rrect, shade, type Ctx } from "./art";
import type { TowerDef, PathId } from "@sim/types";

export const PATH_COLOR: Record<PathId, string> = { A: "#19D3C5", B: "#E0863C", C: "#9B5DE5" };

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

const BRASS = "#F2C14E";
const COPPER = "#E0863C";
const WOOD = "#B5793F";

function topTier(l: Record<PathId, number>): number { return Math.max(l.A, l.B, l.C); }
function mainColor(l: Record<PathId, number>): string | null {
  const m = topTier(l);
  if (m === 0) return null;
  const p = (["A", "B", "C"] as PathId[]).find((x) => l[x] === m)!;
  return PATH_COLOR[p];
}

/** Sockel: Holz (Stufe 0–2), Kupfer mit Nieten (3–4), Gold-Messing mit Glimmen (5). */
export function drawPedestal(c: Ctx, r: number, levels: Record<PathId, number>, t: number): void {
  const tier = topTier(levels);
  const rx = r * 1.0, ry = r * 0.46, h = tier >= 3 ? r * 0.42 : r * 0.32;
  const base = tier >= 5 ? BRASS : tier >= 3 ? COPPER : WOOD;
  if (tier >= 5) {
    c.fillStyle = `rgba(255,214,102,${0.25 + 0.12 * Math.sin(t * 3)})`;
    ellipse(c, 0, 0, rx * 1.35, ry * 1.5);
    c.fill();
  }
  // Seite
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
  // Deckel
  ellipse(c, 0, -h, rx, ry);
  const g = c.createLinearGradient(0, -h - ry, 0, -h + ry);
  g.addColorStop(0, shade(base, 0.35));
  g.addColorStop(1, shade(base, 0.05));
  inkFill(c, g, 3.2);
  c.strokeStyle = shade(base, -0.2);
  c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(0, -h, rx * 0.65, ry * 0.6, 0, 0, Math.PI * 2); c.stroke();
  // Stufen-Pips am Rand (Pfadfarben)
  let k = 0;
  for (const p of ["A", "B", "C"] as PathId[]) {
    for (let i = 0; i < levels[p]; i++) {
      const a = Math.PI * 0.18 + k * 0.17;
      const px = -Math.cos(a) * rx * 0.86, py = -h * 0.35 + Math.sin(a) * ry * 0.86 + h * 0.2;
      ellipse(c, px, py, 2.6, 2.6);
      c.fillStyle = PATH_COLOR[p];
      c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.1; c.stroke();
      k++;
    }
    if (levels[p] > 0) k += 0.5;
  }
}

/** Ganzer Turm am Ursprung (Fußpunkt). */
export function drawTower(c: Ctx, def: TowerDef, r: number, pose: TowerPose): void {
  const L = def.look;
  const tier = topTier(pose.levels);
  const accent = mainColor(pose.levels);
  const facingLeft = Math.cos(pose.aim) < -0.05;
  const h = tier >= 3 ? r * 0.42 : r * 0.32;
  drawPedestal(c, r, pose.levels, pose.t);
  c.save();
  c.translate(0, -h - 1);
  const breathe = 1 + Math.sin(pose.t * 2.2 + (pose.blinkSeed || 0)) * 0.02;
  c.scale((pose.scaleX ?? 1) * (facingLeft ? -1 : 1), (pose.scaleY ?? 1) * breathe);
  const aimLocal = facingLeft ? Math.PI - pose.aim : pose.aim;
  const attacking = pose.shotAge < 0.25;
  const recoil = pose.shotAge < 0.12 ? (0.12 - pose.shotAge) / 0.12 : 0;
  const S = r / 22.5; // Grundgröße bezogen auf kleinen Fußabdruck

  // Schwanz
  c.strokeStyle = INK; c.lineWidth = 6.5 * S; c.lineCap = "round";
  c.beginPath(); c.moveTo(-8 * S, -6 * S); c.bezierCurveTo(-24 * S, -4 * S, -24 * S, -26 * S, -14 * S, -28 * S); c.stroke();
  c.strokeStyle = L.fell; c.lineWidth = 3.4 * S;
  c.beginPath(); c.moveTo(-8 * S, -6 * S); c.bezierCurveTo(-24 * S, -4 * S, -24 * S, -26 * S, -14 * S, -28 * S); c.stroke();

  // Beine
  for (const x of [-5 * S, 5 * S]) { ellipse(c, x, -2 * S, 5 * S, 3.6 * S); inkFill(c, shade(L.fell, -0.1), 2.6); }
  // Körper
  ellipse(c, 0, -13 * S, 11 * S, 11.5 * S);
  inkFill(c, L.fell, 3.2);
  ellipse(c, 1.5 * S, -11 * S, 6.5 * S, 7.5 * S);
  c.fillStyle = "#E8C9A0"; c.fill();
  // Weste / Kleidung in Leitfarbe
  c.save();
  ellipse(c, 0, -13 * S, 11 * S, 11.5 * S); c.clip();
  c.fillStyle = L.leitfarbe;
  rrect(c, -12 * S, -10 * S, 24 * S, 4 * S, 2 * S); c.fill();
  c.restore();
  ellipse(c, 0, -13 * S, 11 * S, 11.5 * S);
  c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();

  // Hinterer Arm
  c.strokeStyle = INK; c.lineWidth = 6 * S;
  c.beginPath(); c.moveTo(-6 * S, -16 * S); c.lineTo(-9 * S, -8 * S); c.stroke();
  c.strokeStyle = L.fell; c.lineWidth = 3.2 * S;
  c.beginPath(); c.moveTo(-6 * S, -16 * S); c.lineTo(-9 * S, -8 * S); c.stroke();

  // Kopf
  const hy = -33 * S;
  drawHead(c, def, S, hy, pose, attacking, aimLocal);

  // Waffe am vorderen Arm
  c.save();
  c.translate(6 * S, -17 * S);
  const a = Math.max(-1.25, Math.min(1.25, aimLocal));
  c.rotate(a);
  c.translate(-recoil * 4 * S, 0);
  drawWeapon(c, def, S, pose, recoil, accent);
  c.restore();

  // Zubehör aus Upgrades
  drawUpgradeBits(c, def, S, pose.levels, pose.t, hy);
  c.restore();
}

function drawHead(c: Ctx, def: TowerDef, S: number, hy: number, pose: TowerPose, attacking: boolean, aim: number): void {
  const L = def.look;
  // Ohren
  for (const x of [-15 * S, 15 * S]) {
    ellipse(c, x, hy + 1 * S, 5.5 * S, 5.5 * S); inkFill(c, L.fell, 3);
    ellipse(c, x, hy + 1 * S, 3 * S, 3 * S); c.fillStyle = "#E8A98F"; c.fill();
  }
  // Kopf
  ellipse(c, 0, hy, 15 * S, 14 * S);
  const g = c.createRadialGradient(-5 * S, hy - 7 * S, 2 * S, 0, hy, 16 * S);
  g.addColorStop(0, shade(L.fell, 0.25)); g.addColorStop(1, shade(L.fell, -0.12));
  inkFill(c, g, 3.4);
  // Gesichtsmaske
  c.beginPath();
  c.ellipse(-4 * S, hy + 1 * S, 6.5 * S, 7 * S, 0, 0, Math.PI * 2);
  c.ellipse(5 * S, hy + 1 * S, 6.5 * S, 7 * S, 0, 0, Math.PI * 2);
  c.fillStyle = "#EED3AE"; c.fill();
  ellipse(c, 1 * S, hy + 6.5 * S, 8 * S, 5 * S); c.fill();
  // Augen (Blinzeln alle 3–6 s)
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
  // Nase und Mund
  ellipse(c, 1 * S, hy + 4.5 * S, 1.6 * S, 1 * S); c.fillStyle = shade(L.fell, -0.4); c.fill();
  c.strokeStyle = INK; c.lineWidth = 1.8;
  c.beginPath();
  if ((pose.happy || 0) > 0.1) { c.arc(1 * S, hy + 6.5 * S, 3.2 * S, 0.1, Math.PI - 0.1); c.fillStyle = "#8a2f3a"; c.fill(); }
  else if (attacking) { c.moveTo(-1.5 * S, hy + 8 * S); c.lineTo(3.5 * S, hy + 8 * S); }
  else { c.moveTo(-1.5 * S, hy + 7.5 * S); c.quadraticCurveTo(1 * S, hy + 9.2 * S, 3.5 * S, hy + 7.5 * S); }
  c.stroke();
  drawHeadgear(c, def, S, hy, pose);
}

function drawHeadgear(c: Ctx, def: TowerDef, S: number, hy: number, pose: TowerPose): void {
  switch (def.look.accessoire) {
    case "schutzbrille": {
      // Stirnband mit Kabelzöpfen und hellgrüner Schutzbrille auf der Stirn
      c.strokeStyle = INK; c.lineWidth = 2.6;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(-13 * S * s, hy - 6 * S);
        c.quadraticCurveTo(-18 * S * s, hy + 2 * S, -15 * S * s, hy + 10 * S + Math.sin(pose.t * 3 + s) * 1.2 * S);
        c.stroke();
        c.strokeStyle = s > 0 ? "#E0863C" : "#19D3C5";
        c.lineWidth = 1.4;
        c.stroke();
        c.strokeStyle = INK; c.lineWidth = 2.6;
      }
      rrect(c, -14.5 * S, hy - 9 * S, 29 * S, 4.2 * S, 2 * S);
      inkFill(c, def.look.leitfarbe, 2.2);
      for (const x of [-5 * S, 5.5 * S]) {
        ellipse(c, x, hy - 9.5 * S, 4.8 * S, 4 * S);
        inkFill(c, "#8BD450", 2.4);
        ellipse(c, x, hy - 9.5 * S, 3 * S, 2.4 * S);
        c.fillStyle = "#cff7a6"; c.fill();
        glint(c, x - 1.2 * S, hy - 10.5 * S, 0.9 * S);
      }
      break;
    }
    default: {
      rrect(c, -13 * S, hy - 9 * S, 26 * S, 4 * S, 2 * S);
      inkFill(c, def.look.leitfarbe, 2.2);
    }
  }
}

function drawWeapon(c: Ctx, def: TowerDef, S: number, pose: TowerPose, recoil: number, accent: string | null): void {
  // Arm
  c.strokeStyle = INK; c.lineWidth = 6 * S; c.lineCap = "round";
  c.beginPath(); c.moveTo(0, 0); c.lineTo(9 * S, 0); c.stroke();
  c.strokeStyle = def.look.fell; c.lineWidth = 3.2 * S;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(9 * S, 0); c.stroke();
  switch (def.id) {
    case "T01": {
      const two = pose.levels.A >= 4;
      const machine = pose.levels.B >= 5;
      const draws = two ? [-3.5 * S, 3.5 * S] : [0];
      for (const off of draws) {
        c.save();
        c.translate(0, off);
        // Y-Gabel aus Holz
        c.strokeStyle = INK; c.lineWidth = 5 * S;
        c.beginPath(); c.moveTo(8 * S, 0); c.lineTo(14 * S, 0); c.moveTo(14 * S, 0); c.lineTo(19 * S, -5 * S); c.moveTo(14 * S, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        c.strokeStyle = machine ? "#8D99AE" : "#9C6644"; c.lineWidth = 2.6 * S;
        c.beginPath(); c.moveTo(8 * S, 0); c.lineTo(14 * S, 0); c.moveTo(14 * S, 0); c.lineTo(19 * S, -5 * S); c.moveTo(14 * S, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        // Gummischlauch (gespannt vor dem Schuss)
        const pull = recoil > 0 ? 0 : Math.min(1, pose.shotAge * 1.5) * 4 * S;
        c.strokeStyle = accent || "#FF5C8A"; c.lineWidth = 1.8 * S;
        c.beginPath(); c.moveTo(19 * S, -5 * S); c.lineTo(17 * S - pull, 0); c.lineTo(19 * S, 5 * S); c.stroke();
        if (pull > 0.5) { ellipse(c, 17 * S - pull, 0, 1.7 * S, 1.7 * S); inkFill(c, pose.levels.A >= 3 ? "#8D99AE" : "#B8C0CC", 1.2); }
        c.restore();
      }
      if (machine) {
        // Kurbel
        c.strokeStyle = INK; c.lineWidth = 2;
        const k = pose.t * 14;
        c.beginPath(); c.moveTo(12 * S, 0); c.lineTo(12 * S + Math.cos(k) * 5 * S, Math.sin(k) * 5 * S); c.stroke();
      }
      break;
    }
    default: {
      rrect(c, 8 * S, -3 * S, 12 * S, 6 * S, 2 * S);
      inkFill(c, def.look.zweitfarbe, 2.4);
    }
  }
}

/** Sichtbare Veränderungen durch Upgrades (je Pfad und Stufe). */
function drawUpgradeBits(c: Ctx, def: TowerDef, S: number, lv: Record<PathId, number>, t: number, hy: number): void {
  if (def.id !== "T01") return;
  // A: Kieselbeutel (1), Fernrohr (2), Meisterhut (5)
  if (lv.A >= 1) { ellipse(c, -9 * S, -6 * S, 4.5 * S, 3.8 * S); inkFill(c, "#9C6644", 2); ellipse(c, -9 * S, -9 * S, 2.6 * S, 1.2 * S); c.fillStyle = "#B8C0CC"; c.fill(); }
  if (lv.A >= 2) {
    c.save(); c.translate(11 * S, hy - 4 * S); c.rotate(-0.3);
    rrect(c, -2 * S, -2 * S, 10 * S, 4 * S, 1.5 * S); inkFill(c, "#9C6644", 2);
    ellipse(c, 8 * S, 0, 2.2 * S, 2.6 * S); inkFill(c, "#8ECAE6", 1.6);
    c.restore();
  }
  if (lv.A >= 5) {
    c.beginPath(); c.ellipse(0, hy - 12 * S, 16 * S, 4 * S, 0, 0, Math.PI * 2); inkFill(c, "#2B5E3F", 2.4);
    rrect(c, -8 * S, hy - 22 * S, 16 * S, 10 * S, 4 * S); inkFill(c, "#2FBF71", 2.4);
    rrect(c, -8 * S, hy - 15 * S, 16 * S, 3 * S, 1 * S); c.fillStyle = BRASS; c.fill();
    c.save(); c.translate(6 * S, hy - 20 * S); c.rotate(0.6 + Math.sin(t * 2) * 0.1);
    c.beginPath(); c.ellipse(0, -5 * S, 2 * S, 6 * S, 0, 0, Math.PI * 2); inkFill(c, "#FF5C8A", 1.6); c.restore();
  }
  // B: Gürtel mit Kieseln (2), Bambus-Magazin auf dem Rücken (3)
  if (lv.B >= 2) {
    c.strokeStyle = INK; c.lineWidth = 3.6 * S; c.beginPath(); c.moveTo(-10 * S, -8 * S); c.lineTo(10 * S, -8 * S); c.stroke();
    c.strokeStyle = "#7F5539"; c.lineWidth = 2.2 * S; c.beginPath(); c.moveTo(-10 * S, -8 * S); c.lineTo(10 * S, -8 * S); c.stroke();
    for (const x of [-6 * S, -2 * S, 2 * S]) { ellipse(c, x, -8 * S, 1.4 * S, 1.4 * S); c.fillStyle = "#B8C0CC"; c.fill(); }
  }
  if (lv.B >= 3) {
    for (let i = 0; i < 3; i++) { rrect(c, -17 * S + i * 3.4 * S, -28 * S, 3.4 * S, 16 * S, 1.5 * S); inkFill(c, i % 2 ? "#C9B458" : "#A7C957", 1.8); }
  }
  // C: Antenne (4), Zielschirm (5)
  if (lv.C >= 4) {
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(-10 * S, hy - 8 * S); c.lineTo(-14 * S, hy - 22 * S); c.stroke();
    ellipse(c, -14 * S, hy - 23 * S, 2.4 * S, 2.4 * S); inkFill(c, t % 1 < 0.5 ? "#FF4D4F" : "#ff9a9b", 1.5);
  }
  if (lv.C >= 5) {
    c.save(); c.translate(-18 * S, -18 * S);
    rrect(c, -6 * S, -5 * S, 12 * S, 10 * S, 2 * S); inkFill(c, "#1d1f30", 2);
    c.strokeStyle = "#19D3C5"; c.lineWidth = 1.2;
    c.beginPath(); c.arc(0, 0, 3 * S, 0, Math.PI * 2); c.moveTo(-4 * S, 0); c.lineTo(4 * S, 0); c.moveTo(0, -4 * S); c.lineTo(0, 4 * S); c.stroke();
    c.restore();
  }
  if (lv.C >= 2) {
    // Infrarot: rötliches Glühen in der Brille
    for (const x of [-5 * S, 5.5 * S]) { ellipse(c, x, hy - 9.5 * S, 2.2 * S, 1.8 * S); c.fillStyle = "rgba(255,77,79,0.75)"; c.fill(); }
  }
}

/** Kleines Bild für Bauleiste und Panel (ohne Zeit-Animation). */
export function drawTowerIcon(c: Ctx, def: TowerDef, size: number, levels: Record<PathId, number> = { A: 0, B: 0, C: 0 }): void {
  c.save();
  c.translate(size / 2, size * 0.86);
  const k = size / 64;
  c.scale(k * 1.1, k * 1.1);
  drawTower(c, def, 22.5, { t: 0.3, aim: -0.35, shotAge: 1, levels, blinkSeed: 0 });
  c.restore();
}

/** Geschoss-Optik je Flugart (0 gerade, 1 verfolgend, 2 Wurf, 3 prallend, 4 Drohne); Farbe nach Schadensart. */
export function drawProjectileSprite(c: Ctx, kind: number, heavy: boolean, color = "#B8C0CC"): void {
  switch (kind) {
    case 1: // Rakete mit Flammenschweif
      c.beginPath(); c.moveTo(-12, 0); c.lineTo(-20, -3); c.lineTo(-20, 3); c.closePath(); c.fillStyle = "#FF9F1C"; c.fill();
      rrect(c, -10, -3.5, 16, 7, 3.5); c.fillStyle = "#E9ECEF"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.moveTo(6, -3.5); c.lineTo(11, 0); c.lineTo(6, 3.5); c.closePath(); c.fillStyle = color; c.fill(); c.stroke();
      break;
    case 2: // Wurfkugel mit Lunte
      ball(c, 0, 0, heavy ? 6.5 : 5, shade(color, -0.35), 2);
      c.fillStyle = "#FFE066"; c.fillRect(-1, -9, 2.5, 3.5);
      break;
    case 3: { // Scheibe
      ellipse(c, 0, 0, 7, 4.5); c.fillStyle = color; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      ellipse(c, 0, 0, 2.2, 1.5); c.fillStyle = INK; c.fill();
      break;
    }
    case 4: // kleiner Drohnenschuss
      ellipse(c, 0, 0, 4.5, 2); c.fillStyle = color; c.fill();
      break;
    default:
      c.fillStyle = shade(color, 0.2); c.fillRect(-9, -1, 7, 2);
      ball(c, 0, 0, heavy ? 4.4 : 3.6, heavy ? "#8D99AE" : color, 1.8);
  }
}

export { gloss };

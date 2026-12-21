// Gegner-Grafik: Ballons (balloonArt.ts) und, bis Phase 5 des Ballon-Umbaus, die Großformen von Zeppelinen und Luftschiffen.
import type { Content, UnitDef } from "@sim/content";
import { INK, block, ellipse, gearPath, gloss, glint, inkFill, lensEyes, polygon, rrect, rotor, shade, tracks, warnLight, type Ctx } from "./art";
import { balloonIconBox, drawBalloon, type DrawOpts, type EnemyLook } from "./balloonArt";

export type { EnemyLook, DrawOpts } from "./balloonArt";

/** Aussehen eines Gegners aus den Daten (Name egal, nur optik). size = Kollisionsradius × Darstellungsfaktor in Welt-Pixeln. */
export function lookFor(c: Content, u: UnitDef, size: number): EnemyLook {
  const optik: { form: string; farbe: string; muster?: string; material?: string; groesse?: number; laenge?: number } =
    u.kind === "rostling" ? c.enemy.get(u.id)!.optik : u.kind === "waechter" ? c.guardians.find((g) => g.id === u.id)!.optik : c.bosses.find((b) => b.id === u.id)!.optik;
  const kid = u.kind === "rostling" && u.kinder.length ? c.enemy.get(u.kinder[0].id) : undefined;
  return {
    id: u.id, form: optik.form, color: optik.farbe, size, flying: u.fliegend, kind: u.kind, muster: optik.muster, material: optik.material,
    groesse: optik.groesse, laenge: optik.laenge, hp: u.huelleHp, immun: u.kind === "rostling" ? u.immun : undefined, kidColor: kid?.optik.farbe,
  };
}

/** Zeichnet einen Gegner eingepasst in ein Quadrat der Kantenlänge px (Symbole in HUD, Werkbuch, Statistik). */
export function drawEnemyIcon(c: Ctx, L: EnemyLook, px: number, opts: DrawOpts = {}): void {
  if (L.kind === "rostling") {
    const b = balloonIconBox(L);
    const sc = (px * 0.94) / Math.max(b.w * 0.8, b.h);
    c.setTransform(sc, 0, 0, sc, px / 2 + (b.ox - b.w / 2) * sc, (px - b.h * sc) / 2 + b.oy * sc);
    drawEnemy(c, L, 0, { ...opts, icon: true });
    return;
  } else {
    const sc = px / (L.size * 4.2);
    c.setTransform(sc, 0, 0, sc, px / 2, px * 0.64);
  }
  drawEnemy(c, L, 0, opts);
}

/**
 * Zeichnet einen Gegner am Bodenpunkt, Blick nach rechts (oder nach opts.face). frame 0..3.
 */
export function drawEnemy(c: Ctx, L: EnemyLook, frame: number, opts: DrawOpts = {}): void {
  if (L.kind === "rostling") { drawBalloon(c, L, { ...opts, frame }); return; }
  const rot = (frame / 4) * Math.PI * 2;
  const light = frame % 2 === 0;
  const lw = L.kind === "boss" ? 5.5 : 5;
  c.lineJoin = "round";
  c.lineCap = "round";
  drawBigUnit(c, L, frame, rot, light, lw);
}

function drawBigUnit(c: Ctx, L: EnemyLook, frame: number, rot: number, light: boolean, lw: number): void {
  const s = L.size;
  const col = L.color;
  if (L.flying) {
    // Schwebende Großform (z. B. Netzweber): Spinnenkörper mit Rotoren
    c.strokeStyle = INK; c.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      const a = -0.4 + i * 0.27 + Math.sin(rot + i) * 0.05;
      for (const sgn of [-1, 1]) {
        c.beginPath(); c.moveTo(0, -s * 0.2);
        c.quadraticCurveTo(sgn * s * 1.0, -s * (0.9 - a), sgn * s * (1.3 + i * 0.12), s * (0.2 + a * 0.4)); c.stroke();
      }
    }
    ellipse(c, 0, -s * 0.3, s * 0.85, s * 0.7);
    inkFill(c, grad(c, col, -s, s * 0.5), lw);
    for (const x of [-s * 0.8, s * 0.8]) rotor(c, x, -s * 1.05, s * 0.5, rot * 2 + x);
    lensEyes(c, 0, -s * 0.35, s * 0.3, s * 0.16, "#FF4D4F");
    gloss(c, -s * 0.55, -s * 0.8, s * 0.6, s * 0.18, 0.5);
    return;
  }
  tracks(c, 0, s * 0.55, s * 2.1, s * 0.5, rot);
  block(c, -s * 1.05, -s * 1.25, s * 2.1, s * 1.6, s * 0.28, col, s * 0.22, lw);
  // Visier
  rrect(c, -s * 0.7, -s * 0.95, s * 1.4, s * 0.45, s * 0.2);
  inkFill(c, "#1d1f30", 2.5);
  lensEyes(c, 0, -s * 0.72, s * 0.4, s * 0.15, L.kind === "boss" ? "#FF4D4F" : "#19D3C5");
  gearPath(c, -s * 0.6, -s * 0.05, s * 0.25, s * 0.18, 6, rot);
  inkFill(c, "#F2C14E", 2);
  gearPath(c, s * 0.6, -s * 0.05, s * 0.25, s * 0.18, 6, -rot);
  inkFill(c, "#E0863C", 2);
  if (L.form === "koenigswalze" || L.kind === "boss") {
    // Krone / Aufsatz
    polygon(c, [-s * 0.55, -s * 1.25, -s * 0.45, -s * 1.7, -s * 0.2, -s * 1.42, 0, -s * 1.8, s * 0.2, -s * 1.42, s * 0.45, -s * 1.7, s * 0.55, -s * 1.25]);
    inkFill(c, "#F2C14E", 3);
    glint(c, 0, -s * 1.55, s * 0.07);
  } else {
    warnLight(c, 0, -s * 1.45, s * 0.2, light);
  }
  if (frame >= 0) gloss(c, -s * 0.9, -s * 1.15, s * 0.8, s * 0.16, 0.4);
}

export function spark(c: Ctx, x: number, y: number, r: number, frame: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(frame * 0.6);
  c.fillStyle = frame % 2 ? "#FFE066" : "#FFC93C";
  c.strokeStyle = INK;
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = i % 2 ? r * 0.45 : r;
    if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
  c.stroke();
  c.restore();
}

function grad(c: Ctx, col: string, y0: number, y1: number): CanvasGradient {
  const g = c.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, shade(col, 0.3));
  g.addColorStop(0.45, col);
  g.addColorStop(1, shade(col, -0.22));
  return g;
}

/** Höhe über dem Boden, in der Flieger schweben (0,3 Zellen). */
export const FLY_HEIGHT = 15;

// Gegner-Grafik: Ballons (balloonArt.ts), Wächter-Zeppeline und Luftschiffe (zeppelinArt.ts).
import type { Content, UnitDef } from "@sim/content";
import { CELL, INK, type Ctx } from "./art";
import { balloonIconBox, bodyLift, drawBalloon, type DrawOpts, type EnemyLook } from "./balloonArt";
import { drawZeppelin, zeppelinGeom, zeppelinLift } from "./zeppelinArt";

export type { EnemyLook, DrawOpts } from "./balloonArt";

/**
 * Gezeichnete Größe eines Gegners in Welt-Pixeln (Kollisionsradius × Darstellungsfaktor). Kleine Ballons füllen etwa zwei
 * Drittel der Wegbreite, damit man sie auch auf dem Handy erkennt; dicke wachsen etwas weniger, sie sind ohnehin groß.
 * Die Treffer rechnet die Simulation unverändert mit dem Kollisionsradius.
 */
export function gegnerGroesse(u: UnitDef): number {
  const k = u.kind !== "rostling" ? 2.1 : u.radius < 0.3 ? 2.35 : u.radius < 0.4 ? 2.2 : 2.0;
  return u.radius * CELL * k;
}

/** Aussehen eines Gegners aus den Daten (Name egal, nur optik). */
export function lookFor(c: Content, u: UnitDef, size = gegnerGroesse(u)): EnemyLook {
  const optik: { form: string; farbe: string; muster?: string; material?: string; groesse?: number; laenge?: number } =
    u.kind === "rostling" ? c.enemy.get(u.id)!.optik : u.kind === "waechter" ? c.guardians.find((g) => g.id === u.id)!.optik : c.bosses.find((b) => b.id === u.id)!.optik;
  const kid = u.kind === "rostling" && u.kinder.length ? c.enemy.get(u.kinder[0].id) : undefined;
  return {
    id: u.id, form: optik.form, color: optik.farbe, size, flying: u.fliegend, kind: u.kind, muster: optik.muster, material: optik.material,
    groesse: optik.groesse, laenge: optik.laenge, hp: u.huelleHp, immun: u.kind === "rostling" ? u.immun : undefined, kidColor: kid?.optik.farbe,
  };
}

/** Körpermitte über dem Bodenpunkt (Welt-Pixel): Info-Blase, Treffer, Fetzen. */
export function enemyLift(L: EnemyLook): number { return L.kind === "rostling" ? bodyLift(L) : zeppelinLift(L); }

/** Zeichnet einen Gegner eingepasst in ein Quadrat der Kantenlänge px (Symbole in HUD, Werkbuch, Statistik). */
export function drawEnemyIcon(c: Ctx, L: EnemyLook, px: number, opts: DrawOpts = {}): void {
  if (L.kind === "rostling") {
    const b = balloonIconBox(L);
    const sc = (px * 0.94) / Math.max(b.w * 0.8, b.h);
    c.setTransform(sc, 0, 0, sc, px / 2 + (b.ox - b.w / 2) * sc, (px - b.h * sc) / 2 + b.oy * sc);
    drawEnemy(c, L, 0, { ...opts, icon: true });
    return;
  }
  // Zeppelin: Rumpf (mit Flossen und Gondel) füllt das Quadrat, Masten dürfen oben angeschnitten sein
  const G = zeppelinGeom(L);
  const xL = -G.len * 0.62, xR = G.len * 0.56, yT = G.cy - G.hh * 1.35, yB = G.gy + G.gh * 1.15;
  const sc = (px * 0.96) / Math.max(xR - xL, yB - yT);
  c.setTransform(sc, 0, 0, sc, px / 2 - ((xL + xR) / 2) * sc, px / 2 - ((yT + yB) / 2) * sc);
  drawEnemy(c, L, 0, { ...opts, icon: true });
}

/** Zeichnet einen Gegner am Bodenpunkt, Blick nach rechts (oder nach opts.face). frame 0..3 (nur Ballons). */
export function drawEnemy(c: Ctx, L: EnemyLook, frame: number, opts: DrawOpts = {}): void {
  if (L.kind === "rostling") { drawBalloon(c, L, { ...opts, frame }); return; }
  drawZeppelin(c, L, opts);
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

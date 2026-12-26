// Gegner-Grafik: Ballons (balloonArt.ts), Luftschiffe und Bosse (luftschiffArt.ts).
import type { Content, UnitDef } from "@sim/content";
import { CELL, type Ctx } from "./art";
import { MOD, balloonIconBox, bodyLift, drawBalloon, type DrawOpts, type EnemyLook } from "./balloonArt";
import { drawLuftschiff, luftschiffGeom, luftschiffLift, luftschiffLive } from "./luftschiffArt";
import type { ModId } from "@sim/types";

export type { EnemyLook, DrawOpts } from "./balloonArt";

/**
 * Gezeichnete Größe eines Gegners in Welt-Pixeln (Kollisionsradius × Darstellungsfaktor). Ballons füllen etwa zwei Drittel der
 * Wegbreite, damit man sie auch auf dem Handy erkennt. Die Treffer rechnet die Simulation mit dem Kollisionsradius.
 */
export function gegnerGroesse(u: UnitDef): number { return u.radius * CELL * (u.kind !== "ballon" || u.radius > 0.6 ? 1.6 : u.radius < 0.3 ? 2.35 : 2.2); }

/** Aussehen eines Gegners aus den Daten. */
export function lookFor(_c: Content, u: UnitDef, size = gegnerGroesse(u)): EnemyLook {
  const o = u.optik;
  return { id: u.id, form: o.form, color: o.farbe, size, kind: o.form === "glied" ? "luftschiff" : u.kind, muster: o.muster, groesse: o.groesse, laenge: o.laenge };
}

/** Zusätze als Sprite-Bits. */
export const modBits = (mods: readonly ModId[] = []): number => (mods.includes("camo") ? MOD.camo : 0) | (mods.includes("regrow") ? MOD.regen : 0) | (mods.includes("fortified") ? MOD.fort : 0);

/** Körpermitte über dem Bodenpunkt (Welt-Pixel): Info-Blase, Treffer, Fetzen. */
export function enemyLift(L: EnemyLook): number { return L.kind === "ballon" ? bodyLift(L) : luftschiffLift(L); }

/** Zeichnet einen Gegner eingepasst in ein Quadrat der Kantenlänge px (Symbole in HUD, Werkbuch, Statistik). */
export function drawEnemyIcon(c: Ctx, L: EnemyLook, px: number, opts: DrawOpts = {}, lage = { s: 1, x: 0, y: 0 }): void {
  if (L.kind === "ballon") {
    const b = balloonIconBox(L), k = (px * 0.94) / Math.max(b.w * (opts.mods && opts.mods & MOD.regen ? 0.95 : 0.8), b.h);
    c.setTransform(k, 0, 0, k, px / 2, (px - b.h * k) / 2 + b.oy * k);
    drawBalloon(c, L, { ...opts, icon: true });
    return;
  }
  // Luftschiff: schräg nach rechts oben, so füllt der lange Rumpf das Quadrat
  const G = luftschiffGeom(L), w = 0.55, a = G.len * 1.16, b = G.hh * 2.9, k = px * lage.s / Math.max(a * Math.cos(w) + b * Math.sin(w), a * Math.sin(w) + b * Math.cos(w));
  c.setTransform(k * Math.cos(w), -k * Math.sin(w), k * Math.sin(w), k * Math.cos(w), px * (0.5 + lage.x), px * (0.5 + lage.y));
  luftschiffLive(c, L, { now: 0.6, spd: 0, id: 1, still: true, schild: 0, stufe: opts.stufe ?? 1, hitze: 0 });
  drawLuftschiff(c, L, { ...opts, icon: true });
}

/** Zeichnet einen Gegner: Ballon am Bodenpunkt, Luftschiff um seine Rumpfmitte (Nase rechts). */
export function drawEnemy(c: Ctx, L: EnemyLook, opts: DrawOpts = {}): void {
  if (L.kind === "ballon") drawBalloon(c, L, opts); else drawLuftschiff(c, L, opts);
}

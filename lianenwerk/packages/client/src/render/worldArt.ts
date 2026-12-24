// Festes Kartenbild und Herzbaum. Gemalt wird alles in map/szene, je Kartenstil eine Szene.
import type { MapRuntime } from "@sim/map";
import { WORLD_H, WORLD_W, type Ctx } from "./art";
import { szeneVon } from "./map/szene";
import { maleHerzbaum } from "./map/szene/herzbaum";
import { neuerMaler, type Flaeche } from "./map/szene/malkasten";

/**
 * Gemalte Szene (map/szene) in den Ausschnitt `A` zeichnen; `c` ist auf Welt-Einheiten skaliert. Hindernisse und schlanke
 * Deko gehören nicht dazu: Sie stehen als Figuren zwischen Türmen und Ballons (szenenFiguren).
 */
export function drawSzene(c: Ctx, rt: MapRuntime, k: number, A: Flaeche = { x0: 0, y0: 0, x1: WORLD_W, y1: WORLD_H }): void {
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  szeneVon(rt.def).male(neuerMaler(c, k, A), rt.def, rt);
  c.restore();
}

/** Der Herzbaum: lebendig, mit pochendem Herz im Stamm. hit = 0..1 Treffer-Zucken. */
export const drawHeartTree = maleHerzbaum;

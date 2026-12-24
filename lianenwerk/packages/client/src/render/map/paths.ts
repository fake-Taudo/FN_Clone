// Gemeinsames zu den Wegen: Teilstücke, Tragseil der Seilbahn, Lage der Portale. Gemalt werden die Wege in map/szene.
import type { MapDef, PathSectionDef, Vec } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { CELL, INK, type Ctx } from "../art";

export const PATH_W = 1.1 * CELL;
const tmp = [0, 0, 0];

/** Teilstück eines Wegs als Punktliste (Zellen). */
export function polyRange(p: PathRuntime, a: number, b: number, step = 0.2): Vec[] {
  const out: Vec[] = [];
  for (let d = a; d < b; d += step) { p.sample(d, tmp); out.push([tmp[0], tmp[1]]); }
  p.sample(b, tmp); out.push([tmp[0], tmp[1]]);
  return out;
}

/** Höhe des Tragseils über dem Weg. */
export const CABLE_H = 46;

/** Das Seil selbst (über allem am Boden, unter den Gondeln) – im dynamischen Layer gezeichnet. */
export function drawCable(c: Ctx, p: PathRuntime, s: PathSectionDef): void {
  const pts = polyRange(p, s.von, s.bis, 0.4);
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  for (const [lw, col] of [[4.5, INK], [2, "#C9CFDB"]] as [number, string][]) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const sag = Math.sin((i / (pts.length - 1)) * Math.PI) * 10;
      const x = pts[i][0] * CELL, y = pts[i][1] * CELL - CABLE_H + sag;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = col; c.lineWidth = lw; c.stroke();
  }
  c.restore();
}

/** Portale: Eingang (Magenta) am Wegende, Ausgang (Türkis) am Anfang des Zielwegs. */
export function portalPairs(def: MapDef, rt: MapRuntime): { ax: number; ay: number; bx: number; by: number }[] {
  const out: { ax: number; ay: number; bx: number; by: number }[] = [];
  for (const w of def.wege) {
    if (!w.muendetIn?.portal) continue;
    const p = rt.pathById.get(w.id)!;
    p.sample(p.length, tmp);
    const ax = tmp[0] * CELL, ay = tmp[1] * CELL;
    rt.pathById.get(w.muendetIn.weg)!.sample(w.muendetIn.bei, tmp);
    out.push({ ax, ay, bx: tmp[0] * CELL, by: tmp[1] * CELL });
  }
  return out;
}

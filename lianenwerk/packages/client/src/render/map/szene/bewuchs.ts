// Bewuchs am Kartenrand: füllt die Dickichte der Karte und die Landschaft außerhalb des Feldes mit Büschen und Tannen,
// dazu Streugut (Blumen, Laub, Steine) auf freien Flächen. Alles liegt in einem festen Raster der Welt.
import type { MapDef, Vec } from "@sim/types";
import { pointInPoly, type MapRuntime } from "@sim/map";
import { CELL, WORLD_H, WORLD_W } from "../../art";
import { aussen } from "./boden";
import { bodenSchatten, fbm, setze, sichtbar, wuerfel, ortSeed, type Bild, type Maler, type Pkt } from "./malkasten";
import { amWeg, nachAussen, wegAbstand } from "./wege";

const WEIT = 900;
/** Dickichte bis weit vor den Bildrand verlängern. */
export function dickichte(def: MapDef): Pkt[][] {
  const zieh = (v: number, max: number) => (v < 0 ? -WEIT : v > max ? max * CELL + WEIT : v * CELL);
  return (def.sperrflaechen || []).filter((a) => a.art === "dickicht").map((a) => a.punkte.map(([x, y]) => [zieh(x, 32), zieh(y, 18)] as Pkt));
}

/** Abstand zum Rand eines Vielecks, innen positiv. */
function tiefe(x: number, y: number, p: Pkt[]): number {
  let d = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, y - ay - vy * t));
  }
  return pointInPoly(x, y, p as Vec[]) ? d : -d;
}

export interface Pflanze { x: number; y: number; s: number; art: string; v: number; spiegel: boolean }

/** Pflanzenplätze: dicht in den Dickichten, außerhalb des Feldes nach und nach dichter. `waehle` bestimmt Art und Größe. */
export function pflanzen(def: MapDef, rt: MapRuntime, seed: number, schritt: number, waehle: (x: number, y: number, z: number, n: number) => { art: string; s: number } | null, frei = 60, wegFrei = 100, rand = 24, hoch = 0): Pflanze[] {
  const D = dickichte(def), out: Pflanze[] = [];
  // Hohe Pflanzen ragen nach oben: Weg und Blickfänge hinter ihnen müssen frei bleiben.
  const bau = hoch ? (def.sperrflaechen || []).filter((a) => a.art === "bauwerk").map((a) => a.punkte.map(([x, y]) => [x * CELL, y * CELL] as Pkt)) : [];
  const baeume = hoch ? def.deko.map((d) => [d.position[0] * CELL, d.position[1] * CELL] as Pkt) : [];
  const verdeckt = (x: number, y: number) => { for (const h of [0, hoch * 0.5, hoch]) { if (wegAbstand(rt, x, y - h) < wegFrei - h * 0.3 || bau.some((p) => tiefe(x, y - h, p) > -78 + h * 0.2) || baeume.some((p) => Math.hypot(p[0] - x, p[1] - 40 - y + h) < 118)) return true; } return false; };
  const spannX = Math.ceil((WORLD_W + 2 * WEIT) / schritt), spannY = Math.ceil((WORLD_H + 2 * WEIT) / (schritt * 0.82));
  for (let j = 0; j < spannY; j++) for (let i = 0; i < spannX; i++) {
    const rnd = wuerfel(seed * 977 + j * 1009 + i), x = -WEIT + (i + (j & 1 ? 0.5 : 0) + (rnd() - 0.5) * 0.5) * schritt, y = -WEIT + (j + (rnd() - 0.5) * 0.5) * schritt * 0.82;
    const z = rnd(), v = rnd(), sp = rnd() > 0.5, d = aussen(x, y);
    const n = fbm(x / 260 + 5, y / 260, seed, 3);
    let innen = -Infinity; for (const p of D) innen = Math.max(innen, tiefe(x, y, p));
    if (innen < rand && !(d > Math.max(rand, frei + (n - 0.4) * 260))) continue;
    if (hoch ? verdeckt(x, y) : wegAbstand(rt, x, y) < wegFrei) continue;
    const w = waehle(x, y, z, n);
    if (w) out.push({ x, y, s: w.s, art: w.art, v, spiegel: sp });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Verdunkelt den Boden unter und neben dem Bewuchs (0..1), für die Wiese. */
export function schattenKarte(def: MapDef, rt: MapRuntime, staerke = 0.5): (x: number, y: number) => number {
  const D = dickichte(def);
  return (x, y) => {
    let v = 0;
    for (const p of D) { const t = tiefe(x, y, p); if (t > -130) v = Math.max(v, t > 0 ? staerke : staerke * (1 + t / 130) ** 1.6); }
    const w = wegAbstand(rt, x, y); if (w < 86) v = Math.max(v, 0.1 * (1 - w / 86));
    return v;
  };
}

/** Malt Pflanzen hintereinander: erst alle Bodenschatten, dann die Bilder von hinten nach vorn. */
export function malePflanzen(m: Maler, ps: Pflanze[], bild: (p: Pflanze) => { b: Bild; r: number }, schatten: string, a = 0.42): void {
  for (const p of ps) { if (!sichtbar(m, p.x, p.y, 220)) continue; const { r } = bild(p); bodenSchatten(m.c, p.x + r * p.s * 0.22, p.y + r * p.s * 0.34, r * p.s * 1.3, r * p.s * 1.05, a, schatten); }
  for (const p of ps) { if (!sichtbar(m, p.x, p.y, 260)) continue; const { b } = bild(p); setze(m, b, p.x, p.y, p.s, p.spiegel); }
}

/** Freie Stellen für Streugut: weg von Weg, Dickicht, Blickfang, Wasser, Herzbaum und Hindernissen. */
export function freieStellen(def: MapDef, rt: MapRuntime, seed: number, n: number, abstand: number, wegAb = 62): Pkt[] {
  const rnd = wuerfel(seed), out: Pkt[] = [], D = dickichte(def), [hx, hy] = def.herzbaum ?? [-99, -99];
  for (let i = 0; i < n * 6 && out.length < n; i++) {
    const x = rnd() * (WORLD_W + 900) - 450, y = rnd() * (WORLD_H + 700) - 350;
    if (wegAbstand(rt, x, y) < wegAb || Math.hypot(x - hx * CELL, y - hy * CELL) < 110) continue;
    if (D.some((p) => tiefe(x, y, p) > -46)) continue;
    if (aussen(x, y) === 0 && (rt.isWater(x / CELL, y / CELL) || rt.isBlocked(x / CELL, y / CELL))) continue;
    if (def.hindernisse.some((o) => Math.hypot(o.position[0] * CELL - x, o.position[1] * CELL - y) < o.radius * CELL + 26)) continue;
    if (out.some((p) => Math.hypot(p[0] - x, p[1] - y) < abstand)) continue;
    out.push([x, y]);
  }
  return out;
}

export const stelleZufall = (p: Pkt, s = 0): (() => number) => wuerfel(ortSeed(p[0], p[1], s));

/**
 * Büsche, Tannen oder Felsen beiderseits der Eingänge und Ausgänge und quer über dem Weg weiter draußen. Dieselben Bilder malt der
 * Renderer noch einmal über die Figuren: Die Ballons kommen darunter hervor.
 */
export function torPlaetze(rt: MapRuntime): { x: number; y: number; z: number; i: number }[] {
  const out: { x: number; y: number; z: number; i: number }[] = [];
  // Wo der Weg aus dem Bild führt, gehen die Ballons genauso darunter verloren
  const enden = [...rt.spawns.flatMap((id) => { const p = rt.pathById.get(id); return p ? [amWeg(p, 0)] : []; }),
    ...rt.paths.filter(nachAussen).map((p) => { const [x, y, a] = amWeg(p, p.length * CELL); return [x, y, a + Math.PI]; })];
  for (const [x, y, a] of enden) {
    const rnd = wuerfel(ortSeed(x, y, 3));
    // in Zellen gedacht: `vor` liegt draußen, `quer` neben dem Weg
    for (const [vor, quer] of [[52, -78], [58, 76], [112, -30], [116, 34], [150, -92], [152, 92], [190, 0]]) {
      const v = vor + rnd() * 8, q = quer + (rnd() - 0.5) * 10;
      out.push({ x: x - Math.cos(a) * v - Math.sin(a) * q, y: y - Math.sin(a) * v + Math.cos(a) * q, z: rnd(), i: out.length });
    }
  }
  return out.sort((a, b) => a.y - b.y);
}
export function maleTore(m: Maler, rt: MapRuntime, mal: (m: Maler, x: number, y: number, z: number, i: number) => void): void {
  for (const t of torPlaetze(rt)) if (sichtbar(m, t.x, t.y, 240)) mal(m, t.x, t.y, t.z, t.i);
}
/** Eine Pflanze samt Bodenschatten setzen. */
export function setzePflanze(m: Maler, b: Bild, r: number, x: number, y: number, s: number, spiegel: boolean, schatten: string, a = 0.4): void {
  bodenSchatten(m.c, x + r * s * 0.2, y + r * s * 0.3, r * s * 1.2, r * s, a, schatten); setze(m, b, x, y, s, spiegel);
}

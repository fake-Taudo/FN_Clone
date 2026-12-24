// Einsammeln auf dem Spielfeld (Teil 3, 4.3): Welche Banane liegt unter dem Finger, welche auf dem Wischweg?
// Reine Geometrie in Zellen, ohne DOM, damit Tests die Tippfläche nachmessen können.
import type { PickupView, SackView } from "@sim/snapshot";
import type { BananenFile } from "@sim/types";

/** Trefferflächen in Zellen: `tipp` = halbe Kantenlänge der Tippfläche, `wisch` = Radius um den Wischweg. */
export interface SammelMass { tipp: number; wisch: number }

/** Maße aus den Daten. `pxZelle`: CSS-Pixel je Zelle. Die Tippfläche ist nie kleiner als 48 × 48 CSS-Pixel. */
export function sammelMass(B: BananenFile, pxZelle: number, hilfe: boolean): SammelMass {
  const f = hilfe ? B.hilfeFaktor : 1;
  return { tipp: Math.max(B.tippFlaechePx / 2 / Math.max(1, pxZelle), B.wischRadius) * f, wisch: B.wischRadius * f };
}

/** Lebensphase einer Banane zur Karten-Uhr: 0 frisch, 1 überreif, 2 faul. Bananen für den Markt bleiben frisch. */
export function reife(p: PickupView, uhr: number, ueberreifAb: number): 0 | 1 | 2 {
  if (p.holen !== undefined) return 0;
  const k = (uhr - p.geboren) / p.haltbar;
  return k >= 1 ? 2 : k >= ueberreifAb ? 1 : 0;
}

/** Darf man sie holen? Nicht faul und nicht schon unterwegs. */
function frei(p: PickupView, uhr: number, weg: ReadonlyMap<number, number>): boolean {
  return !weg.has(p.id) && (p.holen !== undefined || uhr - p.geboren < p.haltbar);
}

/** Nächste Banane, deren Tippfläche den Punkt enthält. */
export function bananeBei(list: readonly PickupView[], x: number, y: number, m: SammelMass, uhr: number, weg: ReadonlyMap<number, number>, kreis: (p: PickupView) => number = () => 1): PickupView | null {
  let best: PickupView | null = null, bd = Infinity;
  for (const p of list) {
    const dx = Math.abs(p.x - x), dy = Math.abs(p.y - y), tipp = m.tipp * kreis(p);
    if (dx > tipp || dy > tipp || !frei(p, uhr, weg)) continue;
    const d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

/** Alle Bananen, die höchstens den Wischradius vom Wegstück (x0,y0)–(x1,y1) entfernt liegen, in Wischrichtung sortiert. */
export function bananenAufWeg(list: readonly PickupView[], x0: number, y0: number, x1: number, y1: number, m: SammelMass, uhr: number, weg: ReadonlyMap<number, number>, kreis: (p: PickupView) => number = () => 1): PickupView[] {
  const vx = x1 - x0, vy = y1 - y0, l2 = vx * vx + vy * vy;
  const out: { p: PickupView; k: number }[] = [];
  for (const p of list) {
    if (!frei(p, uhr, weg)) continue;
    const k = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - x0) * vx + (p.y - y0) * vy) / l2)) : 0;
    if (Math.hypot(p.x - (x0 + vx * k), p.y - (y0 + vy * k)) <= m.wisch * kreis(p)) out.push({ p, k });
  }
  return out.sort((a, b) => a.k - b.k).map((o) => o.p);
}

/** Der Geldsack schwebt über der Plantage; am oberen Kartenrand rutscht er so weit herunter, dass er ganz zu sehen ist. */
export const SACK_HOEHE = 2;
export function sackOrt(t: { x: number; y: number }): [number, number] { return [t.x, Math.max(0.7, t.y - SACK_HOEHE)]; }

/** Geldsack unter dem Punkt (Tippfläche wie bei Bananen). */
export function sackBei(list: readonly SackView[], ort: (tower: number) => { x: number; y: number } | undefined, x: number, y: number, m: SammelMass, weg: ReadonlyMap<number, number>): SackView | null {
  for (const s of list) {
    const t = weg.has(s.tower) ? undefined : ort(s.tower);
    if (!t) continue;
    const [sx, sy] = sackOrt(t);
    if (Math.abs(sx - x) <= m.tipp && Math.abs(sy - y) <= m.tipp) return s;
  }
  return null;
}

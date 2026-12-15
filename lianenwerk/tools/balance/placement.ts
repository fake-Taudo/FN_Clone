// Platzwahl für Bots und Tests: gierige Abdeckung des Weges, spätere Wegstücke zählen mehr.
import type { Game } from "../../packages/sim/src/game";
import type { TowerDef } from "../../packages/sim/src/types";

export interface Spot { x: number; y: number; score: number; cov: number }

/** Abtastpunkte aller Wege (alle 0,25 Zellen) mit Gewicht nach Nähe zum Herzbaum. */
function samples(g: Game): { x: number; y: number; w: number }[] {
  const out: { x: number; y: number; w: number }[] = [];
  const tmp = [0, 0, 0];
  for (const p of g.map.paths) {
    for (let d = 0; d <= p.length; d += 0.25) {
      p.sample(d, tmp);
      if (tmp[0] < 0 || tmp[1] < 0 || tmp[0] > 32 || tmp[1] > 18) continue;
      out.push({ x: tmp[0], y: tmp[1], w: 0.6 + (0.8 * d) / p.length });
    }
  }
  return out;
}

/** Kandidaten auf 0,5er-Raster, die gültig sind. */
export function candidates(g: Game, def: TowerDef, extra: { x: number; y: number; r: number }[] = []): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  const blockers = [...g.towers, ...extra];
  for (let x = 0.5; x < 31.6; x += 0.5) {
    for (let y = 0.5; y < 17.6; y += 0.5) {
      if (g.map.checkPlacement(def, x, y, blockers, g.removed) === null) out.push({ x, y });
    }
  }
  return out;
}

/**
 * Wählt `count` Plätze nacheinander: jeder neue Platz deckt möglichst viel bisher
 * wenig abgedeckten Weg ab. `range` überschreibt die Reichweite (z. B. nach Upgrades).
 */
export function pickSpots(g: Game, def: TowerDef, count: number, range = def.reichweite): Spot[] {
  const S = samples(g);
  const covered = new Float32Array(S.length);
  // bestehende Türme zählen als Abdeckung
  for (const t of g.towers) {
    const r2 = t.range * t.range;
    S.forEach((s, i) => { if ((s.x - t.x) ** 2 + (s.y - t.y) ** 2 <= r2) covered[i]++; });
  }
  const picked: Spot[] = [];
  const extra: { x: number; y: number; r: number }[] = [];
  const r2 = range * range;
  for (let k = 0; k < count; k++) {
    let best: Spot | null = null;
    for (const c of candidates(g, def, extra)) {
      let score = 0, cov = 0;
      for (let i = 0; i < S.length; i++) {
        const s = S[i];
        if ((s.x - c.x) ** 2 + (s.y - c.y) ** 2 > r2) continue;
        score += s.w / (1 + covered[i]);
        cov += 0.25;
      }
      if (!best || score > best.score) best = { x: c.x, y: c.y, score, cov };
    }
    if (!best) break;
    picked.push(best);
    extra.push({ x: best.x, y: best.y, r: 0.45 });
    S.forEach((s, i) => { if ((s.x - best!.x) ** 2 + (s.y - best!.y) ** 2 <= r2) covered[i]++; });
  }
  return picked;
}

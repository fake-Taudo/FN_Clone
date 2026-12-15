import { loadContent } from "@sim/data";
import { Game, type GameOptions } from "@sim/game";
import { FOOTPRINT } from "@sim/map";
import { towerPrice } from "@sim/balance";
import { pickSpots } from "../tools/balance/placement";

export const content = loadContent();

export function newGame(o: Partial<GameOptions> = {}): Game {
  return new Game(content, { mapId: "M01", modeId: "mittel", runSeed: 12345, players: [{ id: "p1", name: "Testaffe", farbe: "#2FBF71" }], ...o });
}

/** Gute Bauplätze nacheinander (Abdeckung, spätere Wegstücke zählen mehr). */
export function goodSpots(g: Game, towerId: string, count: number) {
  return pickSpots(g, content.tower.get(towerId)!, count);
}

/** Beste freie Bauplätze für einen Turm (größte Wegabdeckung), auf 0,25-Raster. */
export function bestSpots(g: Game, towerId: string, count: number): { x: number; y: number; cov: number }[] {
  const def = content.tower.get(towerId)!;
  const r = def.reichweite;
  const spots: { x: number; y: number; cov: number }[] = [];
  for (let x = 0.5; x < 31.5; x += 0.5) {
    for (let y = 0.5; y < 17.5; y += 0.5) {
      if (g.map.checkPlacement(def, x, y, g.towers, g.removed)) continue;
      let cov = 0;
      for (const p of g.map.paths) cov += p.coverage(x, y, r);
      spots.push({ x, y, cov });
    }
  }
  spots.sort((a, b) => b.cov - a.cov);
  const out: typeof spots = [];
  const fr = FOOTPRINT[def.fussabdruck];
  for (const s of spots) {
    if (out.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < fr * 2 + 0.6)) continue;
    out.push(s);
    if (out.length >= count) break;
  }
  return out;
}

export function runRound(g: Game, maxSeconds = 600): void {
  if (g.phase === "bau") g.command({ c: "start", p: "p1" });
  const r = g.round;
  let ticks = 0;
  while (g.phase === "kampf" && g.round === r && ticks < maxSeconds * 60) { g.tick(); ticks++; }
}

export { towerPrice };

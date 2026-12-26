// Gemeinsame Helfer der Plantagen-Tests (Teil 3).
import { expect } from "vitest";
import type { Tower } from "@sim/entities";
import type { Game, GameEvent } from "@sim/game";
import type { PathId } from "@sim/types";
import { spawn } from "./fixtures";

export type Ev<K extends GameEvent["k"]> = Extract<GameEvent, { k: K }>;

/** Laufende Runde ohne Gegnerstrom; ein unverwüstlicher Ballon hält sie offen. */
export function kampf(g: Game): Game {
  g.lives = 1e6;
  if (g.phase === "bau") g.command({ c: "start", p: "p1" });
  g.spawnIdx = g.plan!.spawns.length;
  const e = spawn(g, "rot", 28);
  e.hp = e.hpMax = 1e9;
  e.baseSpeed = 0;
  return g;
}
/** Runde beenden: Halte-Ballon weg, ein paar Ticks weiter. */
export function beenden(g: Game): void {
  for (const e of g.enemies) e.alive = false;
  g.enemies.length = 0;
  g.tick();
  expect(g.phase).not.toBe("kampf");
}
export function baue(g: Game, x = 8, y = 4, stufen: Partial<Record<PathId, number>> = {}, p = "p1"): Tower {
  const r = g.command({ c: "place", p, tower: "T28", x, y });
  if (!r.ok) throw new Error(r.text);
  const t = g.towerById(r.id!)!;
  for (const [pfad, n] of Object.entries(stufen)) for (let i = 0; i < n!; i++) {
    const u = g.command({ c: "upgrade", p, id: t.id, path: pfad as PathId });
    if (!u.ok) throw new Error(u.text);
  }
  return t;
}
/** Lässt n Ticks laufen und sammelt die Ereignisse mit Zeitpunkt. */
export function laufe(g: Game, n: number): { tick: number; ev: GameEvent }[] {
  const out: { tick: number; ev: GameEvent }[] = [];
  g.events.length = 0;
  for (let i = 1; i <= n; i++) {
    g.tick();
    for (const ev of g.events) out.push({ tick: i, ev });
    g.events.length = 0;
  }
  return out;
}
export const vom = <K extends GameEvent["k"]>(l: { tick: number; ev: GameEvent }[], k: K) => l.filter((e) => e.ev.k === k) as { tick: number; ev: Ev<K> }[];

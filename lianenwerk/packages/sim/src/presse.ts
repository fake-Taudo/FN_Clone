// Presse über dem Weg: Ein Knopfdruck je Runde, die Platte fällt und zerquetscht alles, was gerade darunter ist.
import { NO_SRC, strike, type HitSrc } from "./combat";
import type { Enemy } from "./entities";
import type { CommandResult, Game, PlayerState } from "./game";
import { fehler } from "./texts";

/** So lange fällt die Platte; danach steht sie kurz unten und fährt wieder hoch. */
export const PRESSE_FALL = 0.35, PRESSE_UNTEN = 0.45, PRESSE_HOCH = 1.1;

/** Liegt der Ballon unter der Platte? Große Luftschiffe zählen schon, wenn ihre Mitte nahe am Rand ist. */
export function unterPresse(p: { position: readonly [number, number] | readonly number[]; breite: number; tiefe: number }, e: Pick<Enemy, "x" | "y" | "def">): boolean {
  const q = Math.min(0.5, e.def.radius * 0.6);
  return Math.abs(e.x - p.position[0]) <= p.breite / 2 + q && Math.abs(e.y - p.position[1]) <= p.tiefe / 2 + q;
}

export function druecke(g: Game, p: PlayerState): CommandResult {
  const d = g.map.def.presse;
  if (!d) return { ok: false, grund: "presse", text: fehler("nichtErlaubt") };
  if (g.phase !== "kampf") return { ok: false, grund: "phase", text: fehler("presseRunde") };
  if (g.presseRunde === g.round) return { ok: false, grund: "presse", text: fehler("presseBenutzt") };
  g.presseRunde = g.round;
  g.events.push({ k: "presse", x: d.position[0], y: d.position[1], dauer: PRESSE_FALL });
  const src: HitSrc = { ...NO_SRC, owner: p.id };
  g.schedule(PRESSE_FALL, () => {
    // Nichts ist gegen die Presse gefeit; der Überschuss zerquetscht auch, was aus den Ballons herauskommt
    for (const e of g.enemies.slice()) if (e.alive && e.portalT <= 0 && unterPresse(d, e)) strike(g, e, d.schaden, "wucht", src, { alles: true, area: true, noStatus: true });
  });
  return { ok: true };
}

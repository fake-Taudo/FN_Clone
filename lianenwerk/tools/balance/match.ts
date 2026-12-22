// Eine komplette Solo-Partie mit einem Bot, headless (8.6). Liefert Ergebnis und Verlauf je Runde.
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import { PROGRESSION } from "../../packages/sim/src/data";
import { makeBot, type BotKind } from "./bots";

export interface MatchSpec {
  mapId: string;
  modeId: string;
  bot: BotKind;
  seed: number;
  /** Werkbank-Level des Bots (bestimmt die verfügbaren Türme). */
  level: number;
  /** Teil 3: true = Bot darf Bananenplantagen (T28) bauen. Fehlt sie, spielt er wie vor Teil 3 (Regressionstest). */
  plantage?: boolean;
}

export interface MatchResult extends MatchSpec {
  win: boolean;
  /** Letzte erreichte Runde (bei Sieg = Rundenzahl des Modus). */
  round: number;
  rounds: number;
  /** Leben und unverbrauchte Kerne am Ende jeder Runde (Index 0 = Runde 1). */
  lives: number[];
  kerne: number[];
  /** Insgesamt verdiente Kerne am Ende jeder Runde. */
  earned: number[];
  /** Runde 1–5 ohne Lebensverlust? */
  cleanStart: boolean;
  /** Ausgaben je Turmtyp. */
  spent: Record<string, number>;
  ms: number;
  /** Davon im Bot (Entscheidungen) verbrachte Zeit. */
  msBot: number;
}

/** Türme, die ein Spieler mit diesem Werkbank-Level hat (11.3). */
export function towersForLevel(level: number): string[] {
  return Object.entries(PROGRESSION.turmLevel).filter(([, l]) => l <= level).map(([id]) => id).sort();
}

/** Spielerlevel für eine Karte: Kartenlevel (mindestens Modus-Level) plus ein paar Partien Vorsprung. */
export function botLevel(c: Content, mapId: string, modeId: string, plus = 4): number {
  const m = c.map.get(mapId)!;
  return Math.min(PROGRESSION.maxLevel, Math.max(m.level, (PROGRESSION.modusLevel as Record<string, number>)[modeId] ?? 1) + plus);
}

/** Wie oft der Bot während einer Runde handelt (in Ticks). Zwischen den Runden handelt er immer. */
const ACT_EVERY = 90;
/** Sicherheitsgrenze: eine Runde dauert nie länger als 8 Minuten Spielzeit. */
const MAX_ROUND_TICKS = 60 * 60 * 8;

export function runMatch(c: Content, spec: MatchSpec): MatchResult {
  const t0 = performance.now();
  const g = new Game(c, { mapId: spec.mapId, modeId: spec.modeId, runSeed: spec.seed, players: [{ id: "bot", name: "Bot " + spec.bot, farbe: "#2FBF71" }] });
  const allowed = towersForLevel(spec.level).filter((id) => spec.plantage === true || id !== "T28");
  const bot = makeBot(spec.bot, g, "bot", allowed, spec.seed ^ 0x5bd1e995);
  const lives: number[] = [], kerne: number[] = [], earned: number[] = [];
  let roundTicks = 0;
  let lastRound = g.round;
  const over = () => (g.phase as string) === "sieg" || (g.phase as string) === "niederlage";
  const record = () => {
    lives.push(g.lives);
    kerne.push(g.players[0].kerne);
    earned.push(g.players[0].verdient);
  };
  let msBot = 0;
  const act = (inCombat: boolean) => { const t = performance.now(); bot.act(inCombat); msBot += performance.now() - t; };
  while (g.phase === "bau" || g.phase === "kampf") {
    if (g.phase === "bau") {
      act(false);
      g.command({ c: "start", p: "bot" });
      roundTicks = 0;
    }
    g.tick();
    g.events.length = 0;
    roundTicks++;
    if (g.phase === "kampf" && roundTicks % ACT_EVERY === 0) act(true);
    if (g.round !== lastRound || over()) {
      // Runde beendet (oder Partie vorbei)
      while (lives.length < Math.min(g.round, g.mode.runden) - (over() ? 0 : 1)) record();
      lastRound = g.round;
    }
    if (roundTicks > MAX_ROUND_TICKS) break;
  }
  const win = g.phase === "sieg";
  const spent: Record<string, number> = {};
  for (const [k, v] of bot.spent) spent[k] = v;
  return {
    ...spec,
    win,
    round: win ? g.mode.runden : g.round,
    rounds: g.mode.runden,
    lives, kerne, earned,
    cleanStart: lives.length >= 5 && lives[4] >= g.baseLives,
    spent,
    ms: Math.round(performance.now() - t0),
    msBot: Math.round(msBot),
  };
}

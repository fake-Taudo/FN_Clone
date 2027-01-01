// Eine komplette Solo-Partie mit einem Bot, headless (8.6). Liefert Ergebnis und Verlauf je Runde.
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import { PROGRESSION } from "../../packages/sim/src/data";
import { spielart, turmErlaubt } from "../../packages/sim/src/spielarten";
import { makeBot, type BotKind } from "./bots";

export interface MatchSpec {
  mapId: string;
  modeId: string;
  /** Spielart (fehlt = Standard). */
  artId?: string;
  /** Abweichende Werte der Spielart, um Einstellungen zu vergleichen. */
  regeln?: Record<string, unknown>;
  bot: BotKind;
  seed: number;
  /** Werkbank-Level des Bots (bestimmt die verfügbaren Türme). */
  level: number;
  /** Genau diese Türme statt der üblichen für das Level (um einzelne Wahlen zu prüfen). */
  tuerme?: string[];
  /** Teil 3: true = Bot darf Bananenplantagen (T28) bauen. Fehlt sie, spielt er wie vor Teil 3 (Regressionstest). */
  plantage?: boolean;
  /** Held, den der Bot als zweiten Kauf setzt (fehlt = ohne Held, wie in den alten Vergleichen). */
  held?: string;
  /** Nach dem Sieg im freien Spiel weiter, höchstens so viele Runden. */
  frei?: number;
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
  /** Kampfdauer je Runde in Sekunden Spielzeit. */
  sek: number[];
  /** Plantagen des Bots (nur mit `plantage`): Bau-Runden, Ausbau am Ende, geerntete, verdorbene und Bank-Bananen, Ertrag je Runde. */
  farm?: { gebaut: number[]; ausbau: string[]; geerntet: number; verdorben: number; ertrag: number; bank: number; jeRunde: number[] };
  /** Freies Spiel: geschaffte Runden nach dem Sieg und Bananen am Ende. */
  freiRunden?: number;
  freiKerne?: number;
  /** Runde 1–5 ohne Lebensverlust? */
  cleanStart: boolean;
  /** Ausgaben je Turmtyp. */
  spent: Record<string, number>;
  ms: number;
  /** Davon im Bot (Entscheidungen) verbrachte Zeit. */
  msBot: number;
}

/** So wählt ein gewöhnlicher Spieler: erst Affen, die gegen viele oder zähe Ballons helfen. */
const LIEBER = ["T02", "T21", "T15", "T03", "T18", "T19", "T26", "T10", "T27", "T08", "T13", "T14", "T16", "T17", "T06", "T22", "T28", "T25", "T05", "T12"];
/** Alle so viele Level ist ab der Geschenkbox ein weiterer Affe daraus fertig. */
const BOX_ALLE = 3;
/** Türme, die ein Spieler mit diesem Werkbank-Level hat: Startaffen, seine Wahlen und mit der Zeit die der Geschenkbox. */
export function towersForLevel(level: number): string[] {
  const { start, wahlen, box } = PROGRESSION.tuerme;
  return [
    ...start,
    ...wahlen.flatMap((w) => [...w.tuerme].sort((a, b) => LIEBER.indexOf(a) - LIEBER.indexOf(b)).slice(0, w.level.filter((l) => l <= level).length)),
    ...Object.keys(box.ballons).slice(0, Math.max(0, Math.floor((level - box.abLevel) / BOX_ALLE))),
  ].sort();
}

/** Angenommenes Spielerlevel für eine Karte: Richtwert der Karte (Schwer: mindestens 5) plus ein paar Partien Vorsprung. */
export function botLevel(c: Content, mapId: string, modeId: string, plus = 4): number {
  const m = c.map.get(mapId)!;
  return Math.min(PROGRESSION.maxLevel, Math.max(m.level, modeId === "schwer" ? 5 : 1) + plus);
}

/** Wie oft der Bot während einer Runde handelt (in Ticks). Zwischen den Runden handelt er immer. */
const ACT_EVERY = 90;
/** Wie oft ein Bot nach Bananen greift (in Ticks). */
const SAMMELN_ALLE = 30;
/** Sicherheitsgrenze: eine Runde dauert nie länger als 8 Minuten Spielzeit. */
const MAX_ROUND_TICKS = 60 * 60 * 8;

export function runMatch(c: Content, spec: MatchSpec): MatchResult {
  const t0 = performance.now(), art = spec.regeln && spec.artId ? spielart(spec.artId) : undefined, vorher = art?.regeln;
  if (art) art.regeln = { ...art.regeln, ...spec.regeln };
  // Die Regeln einer Spielart merkt sich das Spiel je Inhalt: für eine Variante braucht es deshalb einen eigenen
  const g = new Game(art ? { ...c } : c, { mapId: spec.mapId, modeId: spec.modeId, artId: spec.artId, runSeed: spec.seed, players: [{ id: "bot", name: "Bot " + spec.bot, farbe: "#2FBF71" }] });
  if (art) art.regeln = vorher;
  const allowed = (spec.tuerme ?? towersForLevel(spec.level)).filter((id) => (spec.plantage === true || id !== "T28") && turmErlaubt(g.mode, c.tower.get(id)!));
  const bot = makeBot(spec.bot, g, "bot", allowed, spec.seed ^ 0x5bd1e995);
  bot.vorausschauend = !!spec.held;
  const lives: number[] = [], kerne: number[] = [], earned: number[] = [], sek: number[] = [];
  const jeRunde: number[] = [], gebaut: number[] = [];
  let roundTicks = 0;
  let lastRound = g.round;
  // Partien ab Runde 3, 6 oder 31: Die Listen beginnen trotzdem bei Runde 1
  for (let r = 1; r < g.round; r++) { lives.push(g.lives); kerne.push(g.players[0].kerne); earned.push(0); sek.push(0); jeRunde.push(0); }
  const over = () => (g.phase as string) === "sieg" || (g.phase as string) === "niederlage";
  const record = () => {
    lives.push(g.lives);
    kerne.push(g.players[0].kerne);
    earned.push(g.players[0].verdient);
    sek.push(Math.round(roundTicks / 6) / 10);
    const b = g.stats.bananen?.bot;
    jeRunde.push((b ? b.ertrag + b.bank : 0) - jeRunde.reduce((x, y) => x + y, 0));
  };
  let msBot = 0;
  const farmen = () => g.towers.filter((t) => t.farm);
  const act = (inCombat: boolean) => {
    const t = performance.now();
    if (spec.plantage) bot.sammeln();
    // Erst ein Turm, dann der Held; bis er steht, wird darauf gespart
    if (!spec.held || !g.towers.length || !bot.spartAufHeld(spec.held)) bot.act(inCombat);
    if (spec.plantage) while (gebaut.length < farmen().length) gebaut.push(g.round);
    msBot += performance.now() - t;
  };
  while (g.phase === "bau" || g.phase === "kampf") {
    if (g.phase === "bau") {
      act(false);
      g.command({ c: "start", p: "bot" });
      roundTicks = 0;
    }
    g.tick();
    g.events.length = 0;
    roundTicks++;
    if (spec.plantage && roundTicks % SAMMELN_ALLE === 0 && roundTicks % ACT_EVERY !== 0) bot.sammeln();
    if (g.phase === "kampf" && roundTicks % ACT_EVERY === 0) act(true);
    if (g.round !== lastRound || over()) {
      // Runde beendet (oder Partie vorbei)
      while (lives.length < Math.min(g.round, g.mode.runden) - (over() ? 0 : 1)) record();
      // Ohne Pause kommt nie eine Bauphase, dann zählt die Zeit ab dem Rundenwechsel
      if (g.mode.ohnePause && !over()) roundTicks = 0;
      lastRound = g.round;
    }
    if (roundTicks > MAX_ROUND_TICKS) break;
  }
  const win = g.phase === "sieg", ziel = g.mode.runden;
  if (win && spec.frei) {
    g.command({ c: "freispiel", p: "bot" });
    let t = 0;
    while (over() === false && g.round <= ziel + spec.frei && t < MAX_ROUND_TICKS) {
      if (g.phase === "bau") { act(false); g.command({ c: "start", p: "bot" }); t = 0; }
      g.tick();
      g.events.length = 0;
      if (g.phase === "kampf" && ++t % ACT_EVERY === 0) act(true);
    }
  }
  const spent: Record<string, number> = {};
  for (const [k, v] of bot.spent) spent[k] = v;
  return {
    ...spec,
    win,
    round: win ? ziel : g.round,
    rounds: ziel,
    ...(spec.frei ? { freiRunden: win ? g.round - 1 - ziel : 0, freiKerne: g.players[0].kerne } : {}),
    lives, kerne, earned, sek,
    ...(spec.plantage ? { farm: { gebaut, ausbau: farmen().map((t) => `${t.levels.A}${t.levels.B}${t.levels.C}`), geerntet: g.stats.bananen?.bot?.geerntet ?? 0, verdorben: g.stats.bananen?.bot?.verdorben ?? 0, ertrag: g.stats.bananen?.bot?.ertrag ?? 0, bank: g.stats.bananen?.bot?.bank ?? 0, jeRunde } } : {}),
    cleanStart: lives.length >= 5 && lives[4] >= g.baseLives,
    spent,
    ms: Math.round(performance.now() - t0),
    msBot: Math.round(msBot),
  };
}

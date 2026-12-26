// Bericht am Ende einer Partie (16.3): alles, was der Statistik-Bildschirm braucht, als JSON.
import { towerRecord, type Game } from "./game";
import type { MatchStats, TowerRecord } from "./stats";

export interface MatchReport {
  mapId: string;
  modus: string;
  /** Spielart (bei „Standard“ gleich dem Modus). */
  art: string;
  /** Nach dem Sieg im Freispiel weitergespielt. */
  frei?: boolean;
  /** Erste Runde der Partie. */
  startRunde: number;
  ergebnis: "sieg" | "niederlage" | "laufend";
  /** Runde, in der die Partie endete (bzw. gerade läuft). */
  runde: number;
  runden: number;
  /** Vollständig geschaffte Runden. */
  geschafft: number;
  leben: number;
  startLeben: number;
  /** Spielzeit in Spielsekunden (Vorlauf beschleunigt sie). */
  spielzeit: number;
  spieler: { id: string; name: string; farbe: string; kerne: number; verdient: number; ausgegeben: number }[];
  stats: MatchStats;
  /** Alle Türme der Partie, auch verkaufte. */
  tuerme: TowerRecord[];
  /** Im Koop vom Host aufgegeben (zählt als Niederlage). */
  aufgegeben?: boolean;
}

export function matchReport(g: Game): MatchReport {
  const ergebnis = g.phase === "sieg" ? "sieg" : g.phase === "niederlage" ? "niederlage" : "laufend";
  // In der Bauphase von Runde r sind r − 1 Runden geschafft, im Kampf ebenso; nach dem Sieg alle.
  // Ein Boss-Kampf endet schon in der Runde, in der die fünfte Stufe fällt.
  const geschafft = ergebnis === "sieg" ? (g.mode.boss ? g.round : g.mode.runden) : Math.max(0, g.round - 1), start = g.mode.startRunde ?? 1;
  return {
    mapId: g.map.def.id,
    modus: g.mode.id,
    art: g.mode.art ?? g.mode.id,
    ...(g.frei ? { frei: true } : {}),
    startRunde: start,
    ergebnis,
    runde: g.round,
    runden: g.mode.runden,
    geschafft,
    leben: g.lives,
    startLeben: g.baseLives,
    spielzeit: Math.round(g.tickCount / 60),
    spieler: g.players.map((p) => ({ id: p.id, name: p.name, farbe: p.farbe, kerne: p.kerne, verdient: p.verdient, ausgegeben: p.ausgegeben })),
    stats: structuredClone(g.stats),
    tuerme: [...g.stats.archiv, ...g.towers.map((t) => towerRecord(t, false))],
  };
}

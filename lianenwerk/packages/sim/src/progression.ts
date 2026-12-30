// Werkbank-Level, XP und Freischaltungen (Kapitel 11). Reine Funktionen: Client (Solo) und Server (Koop) rechnen gleich.
import type { ModeDef, MapDifficultyDef, PathId, ProgressionFile, TowerDef } from "./types";

/** Mit Levels kommen nur noch Türme dazu. Karten öffnen sich durch Siege, Helden kosten Affengeld (spielarten.ts). */
export type UnlockKind = "turm";
export interface Unlock { kind: UnlockKind; id: string; level: number }

/** XP für den Schritt von Level L auf L+1: round(250 + 90·L + 4·L²), ab Level 50 nur noch 25 mehr je Level. */
export function xpForLevel(pr: ProgressionFile, level: number): number {
  const L = Math.max(1, Math.min(level, pr.maxLevel));
  const K = Math.min(L, pr.xp.flachAb);
  return Math.round(pr.xp.basis + pr.xp.linear * K + pr.xp.quadrat * K * K + pr.xp.flach * (L - K));
}

/** XP je Meisterstufe (nach dem höchsten Level): so viel wie der letzte Levelschritt. */
export function xpPerMaster(pr: ProgressionFile): number { return xpForLevel(pr, pr.maxLevel); }

export interface MatchXpInput {
  /** Geschaffte Runden (bei Sieg alle). */
  runden: number;
  sieg: boolean;
  modus: ModeDef["id"];
  kartenSchwierigkeit: MapDifficultyDef["id"];
  spieler: number;
  /** Faktor der Spielart (xpFaktor in spielarten.ts), ohne Angabe 1. */
  artFaktor?: number;
}

export interface MatchXp {
  basis: number;
  rundenXp: number;
  siegXp: number;
  modusFaktor: number;
  kartenFaktor: number;
  koopFaktor: number;
  artFaktor: number;
  gesamt: number;
}

/** XP_pro_Partie = (Runden × 25 + Sieg 800) × Modus × Karte × Koop × Spielart (11.2). */
export function matchXp(pr: ProgressionFile, m: MatchXpInput): MatchXp {
  const rundenXp = Math.max(0, Math.floor(m.runden)) * pr.xp.proRunde;
  const siegXp = m.sieg ? pr.xp.sieg : 0;
  const modusFaktor = pr.modusFaktor[m.modus] ?? 1;
  const kartenFaktor = pr.kartenFaktor[m.kartenSchwierigkeit] ?? 1;
  const koopFaktor = 1 + pr.koopFaktorProSpieler * (Math.max(1, Math.min(4, m.spieler)) - 1);
  const basis = rundenXp + siegXp, artFaktor = m.artFaktor ?? 1;
  return { basis, rundenXp, siegXp, modusFaktor, kartenFaktor, koopFaktor, artFaktor, gesamt: Math.round(basis * modusFaktor * kartenFaktor * koopFaktor * artFaktor) };
}

/** Turm-XP, um Stufe `stufe` (1–5) eines Pfads dauerhaft freizuschalten. Teure Türme kosten mehr, aber nur mit der Wurzel des Preises. */
export function stufenXp(pr: ProgressionFile, def: TowerDef, path: PathId, stufe: number): number {
  const n = pr.turmXp.stufen[stufe - 1] ?? 0;
  return Math.round((n * Math.sqrt(def.kosten / pr.turmXp.bezugspreis) * def.pfadFaktor[path]) / 10) * 10;
}

/** So viele Stufen je Pfad sind bei jedem Turm von Anfang an frei (die ohne XP-Preis). */
export function gratisStufen(pr: ProgressionFile): number {
  const i = pr.turmXp.stufen.findIndex((n) => n > 0);
  return i < 0 ? 5 : i;
}

/** Turm-XP für eine geschaffte Runde, verteilt auf die eigenen Turmarten nach investierten Bananen. */
export function rundenTurmXp(pr: ProgressionFile, m: { runde: number; modus: ModeDef["id"]; kartenSchwierigkeit: MapDifficultyDef["id"]; spieler: number; artFaktor?: number }, tuerme: readonly { typ: string; invested: number }[]): Record<string, number> {
  const koop = 1 + pr.koopFaktorProSpieler * (Math.max(1, Math.min(4, m.spieler)) - 1);
  const topf = (pr.turmXp.basis + pr.turmXp.linear * m.runde) * (pr.modusFaktor[m.modus] ?? 1) * (pr.kartenFaktor[m.kartenSchwierigkeit] ?? 1) * koop * (m.artFaktor ?? 1);
  const je = new Map<string, number>();
  let summe = 0;
  for (const t of tuerme) { const n = Math.max(1, t.invested); je.set(t.typ, (je.get(t.typ) || 0) + n); summe += n; }
  const out: Record<string, number> = {};
  for (const [typ, n] of je) out[typ] = Math.max(1, Math.round((topf * n) / summe));
  return out;
}

export interface LevelState { level: number; xp: number; meister: number }

export interface LevelStep { level: number; meister: number; unlocks: Unlock[] }

export interface XpResult { vorher: LevelState; nachher: LevelState; schritte: LevelStep[] }

/** Bucht XP und liefert jeden Aufstieg einzeln (für Balken, Konfetti und Geschenke). */
export function addXp(pr: ProgressionFile, table: Unlock[], s: LevelState, gain: number): XpResult {
  const vorher = { ...s };
  let { level, xp, meister } = s;
  xp += Math.max(0, Math.round(gain));
  const schritte: LevelStep[] = [];
  for (;;) {
    if (level < pr.maxLevel) {
      const need = xpForLevel(pr, level);
      if (xp < need) break;
      xp -= need;
      level++;
      schritte.push({ level, meister, unlocks: table.filter((u) => u.level === level) });
    } else {
      const need = xpPerMaster(pr);
      if (xp < need) break;
      xp -= need;
      meister++;
      schritte.push({ level, meister, unlocks: [] });
    }
  }
  return { vorher, nachher: { level, xp, meister }, schritte };
}

/** Alle Freischaltungen, nach Level sortiert. */
export function unlockTable(pr: ProgressionFile): Unlock[] {
  return Object.entries(pr.turmLevel).map(([id, level]): Unlock => ({ kind: "turm", id, level })).sort((a, b) => a.level - b.level || a.id.localeCompare(b.id));
}

/** Nächste Freischaltung über dem aktuellen Level (für „Gesperrt“-Slot und Profil). */
export function nextUnlock(table: Unlock[], level: number): Unlock | null {
  return table.find((u) => u.level > level) || null;
}

/** Ehrentitel einer Meisterstufe (rein kosmetisch). Nach der Liste geht es mit Zahl weiter. */
export function masterTitle(pr: ProgressionFile, meister: number): string {
  if (meister <= 0) return "";
  const list = pr.meisterTitel;
  if (meister <= list.length) return list[meister - 1];
  return `${list[list.length - 1]} ${meister - list.length + 1}`;
}

/** Summe der XP bis zu einem Level (für Tests und Balance). */
export function xpToReach(pr: ProgressionFile, level: number): number {
  let sum = 0;
  for (let L = 1; L < Math.min(level, pr.maxLevel); L++) sum += xpForLevel(pr, L);
  return sum;
}

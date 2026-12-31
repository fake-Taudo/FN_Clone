// Statistik einer Partie (16.3). Nur JSON-fähige Werte, damit sie im Spielstand mitgespeichert werden kann.
import type { DamageType } from "./types";

/** Durchbrüche, zusammengefasst je Runde, Ballonart und Eigenschaft. */
export interface LeakRecord { r: number; unit: string; leben: number; n: number; tarn: boolean; flug: boolean }

/** Zeit vom Auftauchen bis zum Besiegen eines Luftschiffs oder Bosses (Spielsekunden). */
export interface BossTime { unit: string; runde: number; sek: number }

/** Turm mit seinen Zählern (auch verkaufte Türme bleiben in der Statistik). */
/** Leistung einer Affenart: geplatzte Schichten, Schaden, verdiente Bananen. */
export type AffenWerte = [platzer: number, schaden: number, bananen: number];
type Leistung = Pick<TowerRecord, "typ" | "huellen" | "schaden" | "kerne">;
/** Leistung und Anzahl der Affen je Art, ohne das, was in `davor` schon gezählt ist. */
export function affenBilanz(tuerme: readonly Leistung[], davor: AffenBilanz = LEER): AffenBilanz {
  const werte: Record<string, AffenWerte> = {}, gebaut: Record<string, number> = {};
  for (const t of tuerme) {
    const w = (werte[t.typ] ??= [0, 0, 0]);
    w[0] += t.huellen; w[1] += t.schaden; w[2] += t.kerne;
    gebaut[t.typ] = (gebaut[t.typ] ?? 0) + 1;
  }
  for (const id of Object.keys(werte)) {
    const v = davor.werte[id];
    if (v) werte[id] = werte[id].map((x, i) => Math.max(0, x - v[i])) as AffenWerte;
    gebaut[id] = Math.max(0, gebaut[id] - (davor.gebaut[id] ?? 0));
  }
  return { werte, gebaut };
}
export interface AffenBilanz { werte: Record<string, AffenWerte>; gebaut: Record<string, number> }
const LEER: AffenBilanz = { werte: {}, gebaut: {} };

export interface TowerRecord { id: number; typ: string; owner: string; placer: string; schaden: number; huellen: number; kerne: number; stufen: [number, number, number]; verkauft: boolean }

/** Ertrag der Bananenplantagen eines Spielers (Teil 3): Stück geerntet/verdorben/Kisten, Bananen aus Ernte und Bank. */
export interface BananenStat { geerntet: number; ertrag: number; verdorben: number; bank: number; kisten: number }
export const newBananenStat = (): BananenStat => ({ geerntet: 0, ertrag: 0, verdorben: 0, bank: 0, kisten: 0 });

export interface MatchStats {
  huellen: number;
  /** Verlorene Leben gesamt. */
  durchbrueche: number;
  schaden: Partial<Record<DamageType, number>>;
  /** Zerstörte Hüllen je Typ. */
  getoetet: Record<string, number>;
  lebenProRunde: number[];
  kerneProRunde: number[];
  geheilt: number;
  /** Erschienene Ballons je Typ (auch Kinder), für Entdeckungen und Statistik. */
  begegnet: Record<string, number>;
  leaks: LeakRecord[];
  bossZeiten: BossTime[];
  faehigkeiten: number;
  verkauft: number;
  upgrades: number;
  gebaut: Record<string, number>;
  hindernisse: number;
  /** Verkaufte Türme mit ihren Zählern. */
  archiv: TowerRecord[];
  /** Koop: geholfene Upgrades und verteilte/erhaltene Kerne je Spieler. */
  beitrag: Record<string, { geholfen: number; gesendet: number; erhalten: number }>;
  /** Bananenplantagen je Spieler; fehlt, solange niemand eine hatte (alte Spielstände bleiben gleich). */
  bananen?: Record<string, BananenStat>;
  /** Boss-Kampf: höchste besiegte Stufe. */
  bossStufe?: number;
  /** Geplatzte Fortified-Ballons und Luftschiffe; so viele Türme standen höchstens gleichzeitig (für Erfolge). */
  zaehe?: number;
  meiste?: number;
  /** Eingesetzte Kräfte (Id → Anzahl). */
  kraefte?: Record<string, number>;
  /** Affengeld aus goldenen Ballons und besiegten Boss-Stufen (bekommt jeder Spieler). */
  affengeld?: number;
}

export function newStats(): MatchStats {
  return {
    huellen: 0, durchbrueche: 0, schaden: {}, getoetet: {}, lebenProRunde: [], kerneProRunde: [], geheilt: 0,
    begegnet: {}, leaks: [], bossZeiten: [], faehigkeiten: 0, verkauft: 0, upgrades: 0, gebaut: {}, hindernisse: 0, archiv: [], beitrag: {},
  };
}

export function addLeak(s: MatchStats, r: number, unit: string, leben: number, tarn: boolean, flug: boolean): void {
  const rec = s.leaks.find((l) => l.r === r && l.unit === unit && l.tarn === tarn && l.flug === flug);
  if (rec) { rec.leben += leben; rec.n++; }
  else s.leaks.push({ r, unit, leben, n: 1, tarn, flug });
}

/** Verlorene Leben je Runde (Index 0 = Runde 1). */
export function leaksPerRound(s: MatchStats, rounds: number): number[] {
  const out = new Array<number>(Math.max(0, rounds)).fill(0);
  for (const l of s.leaks) if (l.r >= 1 && l.r <= out.length) out[l.r - 1] += l.leben;
  return out;
}

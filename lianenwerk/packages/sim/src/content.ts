// Bündelt alle Spieldaten mit Nachschlage-Tabellen. Daten kommen aus data/*.json.
import type { AuraDef, BalanceFile, BananenFile, BossDef, BossPhaseDef, ChildRef, DamageType, EnemiesFile, EnemyDef, GuardianDef, MapDef, ModeDef, ModesFile, ModifierDef, TowerDef, TowersFile, MapDifficultyDef } from "./types";

/** Gemeinsame Sicht auf Rostlinge, Wächter und Bosse. */
export interface UnitDef {
  id: string;
  name: string;
  kind: "rostling" | "waechter" | "boss";
  nummer: number;
  huelleHp: number;
  tempo: number;
  kinder: ChildRef[];
  immun: DamageType[];
  resistent: DamageType[];
  fliegend: boolean;
  radius: number;
  index: number;
  /** Aura (R19–R22) oder null. */
  aura: AuraDef | null;
  /** Fähigkeiten (Sprung, Schildring, Auren der Wächter …). */
  abilities: { typ: string; [k: string]: unknown }[];
  /** Boss-Phasen (nur Bosse). */
  phasen: BossPhaseDef[];
}

export interface Content {
  balance: BalanceFile;
  /** Regeln für Bananen am Boden (Teil 3). */
  bananen: BananenFile;
  enemies: EnemyDef[];
  enemy: Map<string, EnemyDef>;
  modifiers: ModifierDef[];
  guardians: GuardianDef[];
  bosses: BossDef[];
  modes: ModeDef[];
  mode: Map<string, ModeDef>;
  mapDifficulty: Map<string, MapDifficultyDef>;
  towers: TowerDef[];
  tower: Map<string, TowerDef>;
  maps: MapDef[];
  map: Map<string, MapDef>;
  /** Index jedes Rostling-, Wächter- und Boss-Typs für kompakte Snapshots. */
  unitIndex: Map<string, number>;
  unitIds: string[];
  units: Map<string, UnitDef>;
  unitList: UnitDef[];
}

export function buildContent(src: { balance: BalanceFile; bananen: BananenFile; enemies: EnemiesFile; modes: ModesFile; towers: TowersFile; maps: MapDef[] }): Content {
  const unitIds = [
    ...src.enemies.rostlinge.map((e) => e.id),
    ...src.enemies.waechter.map((e) => e.id),
    ...src.enemies.bosse.map((e) => e.id),
  ];
  const unitList: UnitDef[] = [
    ...src.enemies.rostlinge.map((e): UnitDef => ({ id: e.id, name: e.name, kind: "rostling", nummer: 0, huelleHp: e.huelleHp, tempo: e.tempo, kinder: e.kinder, immun: e.immun, resistent: e.resistent, fliegend: e.fliegend, radius: e.huelleHp >= 14 ? 0.42 : e.huelleHp >= 5 ? 0.34 : 0.28, index: 0, aura: e.aura || null, abilities: e.faehigkeiten || [], phasen: [] })),
    ...src.enemies.waechter.map((e): UnitDef => ({ id: e.id, name: e.name, kind: "waechter", nummer: e.nummer, huelleHp: e.huelleHp, tempo: e.tempo, kinder: e.kinder, immun: [], resistent: [], fliegend: e.fliegend, radius: 0.5, index: 0, aura: null, abilities: e.faehigkeiten, phasen: [] })),
    ...src.enemies.bosse.map((e): UnitDef => ({ id: e.id, name: e.name, kind: "boss", nummer: e.nummer, huelleHp: e.huelleHp, tempo: e.tempo, kinder: e.kinder, immun: e.phasen[0].immun, resistent: e.phasen[0].resistent, fliegend: e.fliegend, radius: 0.62, index: 0, aura: null, abilities: [], phasen: e.phasen })),
  ];
  unitList.forEach((u, i) => (u.index = i));
  return {
    units: new Map(unitList.map((u) => [u.id, u])),
    unitList,
    balance: src.balance,
    bananen: src.bananen,
    enemies: src.enemies.rostlinge,
    enemy: new Map(src.enemies.rostlinge.map((e) => [e.id, e])),
    modifiers: src.enemies.modifikatoren,
    guardians: src.enemies.waechter,
    bosses: src.enemies.bosse,
    modes: src.modes.modi,
    mode: new Map(src.modes.modi.map((m) => [m.id, m])),
    mapDifficulty: new Map(src.modes.kartenSchwierigkeit.map((m) => [m.id, m])),
    towers: src.towers.tuerme,
    tower: new Map(src.towers.tuerme.map((t) => [t.id, t])),
    maps: src.maps,
    map: new Map(src.maps.map((m) => [m.id, m])),
    unitIndex: new Map(unitIds.map((id, i) => [id, i])),
    unitIds,
  };
}

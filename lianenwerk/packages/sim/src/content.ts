// Bündelt alle Spieldaten mit Nachschlage-Tabellen. Daten kommen aus data/*.json.
import type { AuraDef, BalanceFile, BananenFile, BossDef, BossPhaseDef, ChildRef, DamageType, EnemiesFile, EnemyDef, GuardianDef, HeldenRegeln, HeldRoh, HeroesFile, MapDef, ModeDef, ModesFile, ModifierDef, TowerDef, TowersFile, MapDifficultyDef } from "./types";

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
  /** Alle Türme und Helden nach Id. */
  tower: Map<string, TowerDef>;
  /** Helden in der Form eines Turms (höchstens einer je Spieler). Nicht in `towers`. */
  helden: TowerDef[];
  heldenRegeln: HeldenRegeln;
  maps: MapDef[];
  map: Map<string, MapDef>;
  /** Index jedes Rostling-, Wächter- und Boss-Typs für kompakte Snapshots. */
  unitIndex: Map<string, number>;
  unitIds: string[];
  units: Map<string, UnitDef>;
  unitList: UnitDef[];
}

/** Ein Held spielt sich wie ein Turm mit einem einzigen Pfad: Stufe 2 bis 10 liegen in `pfade.A`. */
function heldAlsTurm(h: HeldRoh): TowerDef {
  const { stufen, titel, faehigkeiten, ...rest } = h;
  return {
    ...rest,
    pfadFaktor: { A: 1, B: 1, C: 1 },
    pfadNamen: { A: h.name, B: "", C: "" },
    pfade: { A: stufen.map((s, i) => ({ id: `${h.id}S${i + 2}`, name: s.name, text: s.text, icon: s.icon, sound: "", effekte: s.effekte })), B: [], C: [] },
    aktiv: { ...faehigkeiten[0], beschreibungsPfad: "A" },
    held: { titel, faehigkeiten },
  };
}
const OHNE_HELDEN: HeroesFile = { regeln: { xpProRunde: { basis: 0, linear: 0 }, stufenXp: [], preisJeXp: 1 }, helden: [] };

export function buildContent(src: { balance: BalanceFile; bananen: BananenFile; enemies: EnemiesFile; modes: ModesFile; towers: TowersFile; maps: MapDef[]; helden?: HeroesFile }): Content {
  const H = src.helden ?? OHNE_HELDEN, helden = H.helden.map(heldAlsTurm);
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
    tower: new Map([...src.towers.tuerme, ...helden].map((t) => [t.id, t])),
    helden,
    heldenRegeln: H.regeln,
    maps: src.maps,
    map: new Map(src.maps.map((m) => [m.id, m])),
    unitIndex: new Map(unitIds.map((id, i) => [id, i])),
    unitIds,
  };
}

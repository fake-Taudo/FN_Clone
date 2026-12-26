// Bündelt alle Spieldaten mit Nachschlage-Tabellen. Daten kommen aus data/*.json.
import type { BalanceFile, BananenFile, BossDef, ChildRef, DamageType, EnemiesFile, EnemyDef, HeldenRegeln, HeldRoh, HeroesFile, MapDef, ModeDef, ModesFile, ModifierDef, TowerDef, TowersFile, MapDifficultyDef, UnitOptik } from "./types";

/** Gemeinsame Sicht auf Ballons, Luftschiffe und Bosse. */
export interface UnitDef {
  id: string;
  name: string;
  kind: "ballon" | "luftschiff" | "boss";
  /** Größe der Luftschiffe von 1 (MOAB) bis 5 (BAD), sonst 0. */
  nummer: number;
  huelleHp: number;
  /** Hülle mit dem Zusatz Fortified (0: gibt es nicht). */
  fortHp: number;
  super: EnemyDef["super"] | null;
  tempo: number;
  kinder: ChildRef[];
  immun: DamageType[];
  camo: boolean;
  /** Bremsen, Zurückstoßen und Wegschleudern wirken nicht (Bosse, BAD). */
  stur: boolean;
  /** Jeder Treffer nimmt höchstens 1 Leben. */
  einzeln: boolean;
  /** Kommt nicht in den Runden vor (goldener Ballon, Begleiter der Bosse). */
  sonder: boolean;
  radius: number;
  index: number;
  optik: UnitOptik;
  boss: BossDef | null;
}

export interface Content {
  balance: BalanceFile;
  /** Regeln für Bananen am Boden (Teil 3). */
  bananen: BananenFile;
  enemies: EnemyDef[];
  enemy: Map<string, EnemyDef>;
  modifiers: ModifierDef[];
  bosses: BossDef[];
  boss: Map<string, BossDef>;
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
  /** Index jedes Ballons, Luftschiffs und Bosses für kompakte Snapshots. */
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
    faehigkeiten: [],
    held: { titel, faehigkeiten },
  };
}
const OHNE_HELDEN: HeroesFile = { regeln: { xpProRunde: { basis: 0, linear: 0 }, stufenXp: [], preisJeXp: 1 }, helden: [] };

export function buildContent(src: { balance: BalanceFile; bananen: BananenFile; enemies: EnemiesFile; modes: ModesFile; towers: TowersFile; maps: MapDef[]; helden?: HeroesFile }): Content {
  const H = src.helden ?? OHNE_HELDEN, helden = H.helden.map(heldAlsTurm);
  const unitIds = [...src.enemies.ballons.map((e) => e.id), ...src.enemies.bosse.map((e) => e.id)];
  const unitList: UnitDef[] = [
    ...src.enemies.ballons.map((e): UnitDef => ({
      id: e.id, name: e.name, kind: e.klasse === "luftschiff" ? "luftschiff" : "ballon", nummer: e.nummer ?? 0, huelleHp: e.huelleHp, fortHp: e.fortHp ?? 0, super: e.super ?? null,
      tempo: e.tempo, kinder: e.kinder, immun: e.immun, camo: !!e.immerCamo, stur: !!e.stur, einzeln: !!e.einzeln, sonder: e.klasse === "sonder", radius: e.radius, index: 0, optik: e.optik, boss: null,
    })),
    ...src.enemies.bosse.map((e): UnitDef => ({
      id: e.id, name: e.name, kind: "boss", nummer: 6, huelleHp: e.huelle[0], fortHp: 0, super: null,
      tempo: e.tempo[0], kinder: [], immun: e.immun, camo: !!e.camo, stur: true, einzeln: false, sonder: false, radius: e.radius, index: 0, optik: e.optik, boss: e,
    })),
  ];
  unitList.forEach((u, i) => (u.index = i));
  return {
    units: new Map(unitList.map((u) => [u.id, u])),
    unitList,
    balance: src.balance,
    bananen: src.bananen,
    enemies: src.enemies.ballons,
    enemy: new Map(src.enemies.ballons.map((e) => [e.id, e])),
    modifiers: src.enemies.zusaetze,
    bosses: src.enemies.bosse,
    boss: new Map(src.enemies.bosse.map((e) => [e.id, e])),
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

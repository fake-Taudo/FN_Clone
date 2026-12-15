// Datentypen, wie sie in data/*.json stehen. Die Simulation liest nur diese Typen.

export type DamageType = "stich" | "wucht" | "energie" | "hitze" | "frost" | "saeure" | "explosion" | "natur";
export const DAMAGE_TYPES: DamageType[] = ["stich", "wucht", "energie", "hitze", "frost", "saeure", "explosion", "natur"];

export type PathId = "A" | "B" | "C";
export const PATHS: PathId[] = ["A", "B", "C"];

export interface ChildRef { id: string; anzahl: number }

export interface AuraDef {
  typ: "reparatur" | "schild" | "tarnung" | "magnet";
  radius: number;
  intervall?: number;
  menge?: number;
  erneuerung?: number;
  nachwirkung?: number;
  anteil?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  huelleHp: number;
  tempo: number;
  kinder: ChildRef[];
  immun: DamageType[];
  resistent: DamageType[];
  fliegend: boolean;
  abRunde: number;
  basisgewicht: number;
  aura?: AuraDef;
  faehigkeiten?: { typ: string; [k: string]: unknown }[];
  optik: { form: string; farbe: string; symbol?: string };
  text: string;
}

export interface ModifierDef {
  id: "getarnt" | "regenerierend" | "gedaempft" | "elite";
  name: string;
  abRunde: number;
  proRunde: number;
  max: number;
  gpAufschlag: number;
  intervall?: number;
  hpBonus?: number;
  tempoFaktor?: number;
  text: string;
}

export interface GuardianDef {
  id: string;
  nummer: number;
  name: string;
  huelleHp: number;
  tempo: number;
  kinder: ChildRef[];
  fliegend: boolean;
  faehigkeiten: { typ: string; [k: string]: unknown }[];
  optik: { form: string; farbe: string };
  text: string;
}

export interface BossPhaseDef {
  ab: number;
  name: string;
  immun: DamageType[];
  resistent: DamageType[];
  effekte: { typ: string; [k: string]: unknown }[];
}

export interface BossDef {
  id: string;
  nummer: number;
  name: string;
  huelleHp: number;
  tempo: number;
  fliegend: boolean;
  kinder: ChildRef[];
  warnung: string;
  phasen: BossPhaseDef[];
  optik: { form: string; farbe: string };
}

export interface EnemiesFile {
  rostlinge: EnemyDef[];
  modifikatoren: ModifierDef[];
  waechter: GuardianDef[];
  bosse: BossDef[];
}

export interface ModeDef {
  id: "leicht" | "mittel" | "schwer";
  name: string;
  runden: number;
  leben: number;
  startKerne: number;
  kostenFaktor: number;
  verkauf: number;
  tempoFaktor: number;
  budgetFaktor: number;
  kerneFaktor: number;
  waechter: number[];
  bosse: number[];
  letzterBoss: number;
}

export interface MapDifficultyDef { id: "anfaenger" | "mittel" | "fortgeschritten" | "experte"; name: string; budgetFaktor: number }

export interface ModesFile { modi: ModeDef[]; kartenSchwierigkeit: MapDifficultyDef[] }

export interface GroupKindDef { id: "strom" | "mix" | "truppe" | "stoss"; gewicht: number; abstand?: [number, number]; block?: [number, number]; versatz?: number }

export interface BalanceFile {
  tierFaktor: number[];
  kerneProGp: number;
  budget: { basis: number; linear: number; faktor: number; exponent: number };
  koopFaktorProSpieler: number;
  gp: { tempoGewicht: number; immunitaet: number; resistenz: number; fliegend: number; aura: number };
  gruppen: { min: number; max: number; rundenProGruppe: number; anteilMin: number; anteilMax: number; maxTypAnteil: number };
  gruppenarten: GroupKindDef[];
  spawnDauer: { basis: number; proRunde: number; max: number };
  gruppenPause: [number, number];
  einblendRunden: number;
  altTypNachRunden: number;
  altTypFaktor: number;
  spezialrunde: { alle: number; budgetFaktor: number; anteil: number; familien: string[] };
  bossRunde: { start: number; budgetAnteil: number };
  waechterPraemie: number;
  bossPraemie: number;
  durchbruchMax: { boss: number; waechter: number };
  statusFaktor: { boss: number; waechter: number };
  autoStartCountdown: number;
}

// ---------- Türme ----------

export type StatKey =
  | "reichweite" | "minReichweite" | "schaden" | "rate" | "durchschlag" | "projektile" | "faecher" | "salve"
  | "streuung" | "projektilTempo" | "flaeche" | "dauer" | "staerke"
  | "sprunge" | "sprungweite" | "kegel" | "ziele" | "linie" | "drehrate" | "trefferRadius"
  | "zoneRadius" | "zoneDauer" | "zoneIntervall" | "zoneSchaden"
  | "minenMax" | "drohnen" | "drohnenTempo" | "drohnenReichweite"
  | "zweitSchaden" | "zweitRadius" | "splitter" | "splitterSchaden"
  | "auraRadius" | "kerneBonus" | "art" | "zweitArt" | "zoneArt";

/** Statuseffekte, die Türme verursachen können (Kapitel 6.6). */
export type StatusId =
  | "langsam" | "frost" | "brand" | "saeure" | "wurzel" | "hack" | "mark" | "klebrig" | "schwach"
  | "halt" | "rueckstoss" | "zurueck" | "rueckwaerts" | "enthuellen" | "aurasperre" | "sprungsperre" | "spore";

export interface StatusParams {
  dauer?: number;
  staerke?: number;
  chance?: number;
  nurFlieger?: boolean;
  schaden?: number;
  intervall?: number;
  stapel?: number;
  bonus?: number;
  weite?: number;
  bossMax?: number;
  bossFaktor?: number;
  sperre?: number;
  radius?: number;
  [k: string]: number | boolean | string | undefined;
}

export interface EffectDef {
  stat?: StatKey;
  modus: "set" | "add" | "mul" | "max" | "flag" | "spezial" | "status" | "buff" | "feld" | "bonus";
  wert?: number | string | boolean;
  flag?: string;
  spezial?: string;
  status?: StatusId;
  /** Bei modus "status": wirkt beim Treffer (Standard) oder in der Zone. */
  ort?: "treffer" | "zone";
  param?: Record<string, number | string | boolean | string[]>;
}

export interface UpgradeDef {
  id: string;
  name: string;
  text: string;
  icon: string;
  sound: string;
  effekte: EffectDef[];
  optik?: string;
}

export type AttackType =
  | "hitscan" | "geradlinig" | "verfolgend" | "wurf" | "prallend" | "strahl" | "puls" | "kegel"
  | "minen" | "drohnen" | "aura" | "keiner";

export interface AttackDef {
  art: DamageType;
  schaden: number;
  rate: number;
  durchschlag: number;
  typ: AttackType;
  trifft: ("boden" | "luft")[];
  erkennung: boolean;
  projektilTempo?: number;
  projektile?: number;
  faecher?: number;
  salve?: number;
  streuung?: number;
  flaeche?: number;
  sprunge?: number;
  sprungweite?: number;
  kegel?: number;
  ziele?: number;
  linie?: number;
  drehrate?: number;
  zone?: { radius: number; dauer: number; intervall: number; schaden: number; art?: DamageType };
  minenMax?: number;
  drohnen?: number;
  drohnenTempo?: number;
  drohnenReichweite?: number;
  auraRadius?: number;
  status?: Partial<Record<StatusId, StatusParams>>;
  zoneStatus?: Partial<Record<StatusId, StatusParams>>;
  buff?: Record<string, number | boolean | string>;
  feld?: Record<string, number | boolean | string>;
  /** Grund-Flags (z. B. „manuell“ beim Mörser, „zoneLuft“ bei Sporen). */
  flags?: string[];
  minReichweite?: number;
  /** Grund-Spezialverhalten (z. B. „pflege“ beim Herzbaum-Pfleger). */
  spezial?: Record<string, Record<string, unknown>>;
}

export interface AbilityDef {
  id: string;
  name: string;
  text: string;
  beschreibungsPfad: PathId;
  dauer: number;
  abklingzeit: number;
  zielpunkt?: boolean;
  icon?: string;
  sound?: string;
  wirkung: { typ: string; [k: string]: unknown };
}

export interface TowerDef {
  id: string;
  name: string;
  kategorie: "Fernkampf" | "Technik" | "Explosiv" | "Elemente" | "Natur" | "Unterstützung" | "Wasser";
  rolle: string;
  beschreibung: string;
  kosten: number;
  reichweite: number;
  fussabdruck: "klein" | "mittel" | "gross";
  platzierung: "land" | "wasser";
  angriff: AttackDef;
  pfadFaktor: Record<PathId, number>;
  pfadNamen: Record<PathId, string>;
  pfade: Record<PathId, UpgradeDef[]>;
  aktiv: AbilityDef;
  look: { leitfarbe: string; zweitfarbe: string; fell: string; accessoire: string; silhouette: string };
  platzierSprueche: string[];
  verkaufSpruch: string;
}

export interface TowersFile { tuerme: TowerDef[] }

// ---------- Karten ----------

export type Vec = [number, number];

export interface MapPathDef {
  id: string;
  punkte: Vec[];
  weichen?: { bei: number; ziele: string[] }[];
  muendetIn?: { weg: string; bei: number };
}

export interface ObstacleDef { id: string; typ: string; name: string; position: Vec; radius: number; preis: number }

export interface DecoDef { typ: string; position: Vec; groesse: number; kollision: boolean; variante?: number }

export interface MapDef {
  id: string;
  name: string;
  thema: string;
  schwierigkeit: MapDifficultyDef["id"];
  level: number;
  beschreibung: string;
  rankaSatz: string;
  besonderheit: string;
  palette: Record<string, string>;
  herzbaum: Vec;
  wege: MapPathDef[];
  wasser: Vec[][];
  hindernisse: ObstacleDef[];
  deko: DecoDef[];
  karteneffekte: { typ: string; [k: string]: unknown }[];
  musik: { bpm: number; skala: string; akkorde: string[]; instrumente: string[]; stimmung: string };
}

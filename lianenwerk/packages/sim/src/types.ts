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

/** Klang (Teil 2, Kapitel 6): Güteklasse 1–8 bestimmt die Platz-Tonhöhe, das Material den Abprall-Klang. */
export interface UnitKlang { klasse: number; material?: string }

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
  /** Darstellung (Teil 2, Tabelle 4.1): Muster der Basiskette, Material der Spezial-Ballons, Größenfaktor. */
  optik: { form: string; farbe: string; symbol?: string; muster?: string; material?: string; groesse?: number };
  klang?: UnitKlang;
  text: string;
  /** Konter-Tipp für die Ballonkunde (nur Anzeige). */
  konter: string;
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
  optik: { form: string; farbe: string; laenge?: number };
  klang?: UnitKlang;
  text: string;
  /** Konter-Tipp für die Ballonkunde (nur Anzeige). */
  konter: string;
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
  /** Beschreibung für die Ballonkunde (nur Anzeige). */
  text: string;
  /** Konter-Tipp für die Ballonkunde (nur Anzeige). */
  konter: string;
  phasen: BossPhaseDef[];
  optik: { form: string; farbe: string; laenge?: number };
  klang?: UnitKlang;
}

export interface EnemiesFile {
  rostlinge: EnemyDef[];
  modifikatoren: ModifierDef[];
  waechter: GuardianDef[];
  bosse: BossDef[];
}

/** Sonderregeln einer Spielart (data/spielarten.json, `regeln`). Fehlt ein Feld, gilt die normale Regel. */
export interface Spielregeln {
  /** Nur diese Gruppen dürfen gebaut werden (Helden immer). */
  gruppen?: TowerDef["kategorie"][];
  /** Diese Türme bringen in der Spielart nichts und sind gesperrt. */
  gesperrt?: string[];
  /** Anteil der Bananen fürs Platzen. */
  platzFaktor?: number;
  /** Anteil aller übrigen Einnahmen (Plantagen, Handel, Schrott, Zuschläge aufs Platzen …). */
  extraFaktor?: number;
  keinVerkauf?: boolean;
  /** Keine Startbananen aus dem Tagesgeschenk. */
  keineHilfen?: boolean;
  /** Koop: Startbananen werden geteilt, Senden ist gesperrt. */
  geteilt?: boolean;
  /** Sind alle Ballons einer Runde da, beginnt sofort die nächste. */
  ohnePause?: boolean;
  /** Zufällige Runden: mal leichter, mal schwerer, starke Ballons auch früher. */
  zufall?: boolean;
  /** Ballons starten am Ausgang und fliegen zum Eingang, die Reihenfolge jeder Runde ist umgedreht. */
  umgekehrt?: boolean;
  /** Eigener Rundensatz: Arten und Eigenschaften kommen bis zu so viele Runden früher. */
  vorsprung?: number;
  /** Faktor auf die Hülle aller Zeppeline und Luftschiffe. */
  zeppelinFaktor?: number;
  /** Erste Runde, in der große Zeppeline und Luftschiffe kommen (fehlt = wie immer ab Runde 10). */
  zeppelinAb?: number;
  /** Weitere Luftschiffe in der letzten Runde (Nummern). */
  finale?: number[];
  /** Endlos Bananen und Leben, Ballons auf Knopfdruck, kein Sieg und keine Belohnung. */
  sandkasten?: boolean;
}

export interface ModeDef extends Spielregeln {
  id: "leicht" | "mittel" | "schwer";
  /** Spielart, falls es nicht die Standard-Spielart ist. */
  art?: string;
  name: string;
  /** Erste Runde (fehlt = 1). */
  startRunde?: number;
  runden: number;
  /** Freies Spiel: die reguläre letzte Runde; ab da werden die Ballons schneller und zäher. */
  freiAb?: number;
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

export interface MapDifficultyDef {
  id: "anfaenger" | "mittel" | "fortgeschritten" | "experte";
  name: string;
  budgetFaktor: number;
  /** Faktor auf die Hülle von Wächtern und Bossen. */
  bossHpFaktor: number;
}

export interface ModesFile { modi: ModeDef[]; kartenSchwierigkeit: MapDifficultyDef[] }

/** Werkbank-Level, XP und Freischaltungen (Kapitel 11, data/progression.json). */
export interface ProgressionFile {
  maxLevel: number;
  xp: { basis: number; linear: number; quadrat: number; proRunde: number; sieg: number };
  /** Turm-XP: je geschaffter Runde r gibt es basis + linear·r; `stufen` ist der Freischaltpreis je Stufe für einen Turm zum Bezugspreis. */
  turmXp: { basis: number; linear: number; stufen: number[]; bezugspreis: number };
  modusFaktor: Record<ModeDef["id"], number>;
  kartenFaktor: Record<MapDifficultyDef["id"], number>;
  koopFaktorProSpieler: number;
  turmLevel: Record<string, number>;
  /** Helden kosten Affengeld; 0 = von Anfang an dabei. */
  heldenPreis: Record<string, number>;
  /** Truhe im Dorf: fünf Tage mit steigendem Inhalt; `hoechstens` so viele Startbananen lassen sich ansparen. */
  tagesgeschenk: { tage: { xp: number; bananen: number }[]; hoechstens: number };
  meisterTitel: string[];
}

export interface GroupKindDef { id: "strom" | "mix" | "truppe" | "stoss"; gewicht: number; abstand?: [number, number]; block?: [number, number]; versatz?: number }

export interface BalanceFile {
  tierFaktor: number[];
  kerneProGp: number;
  /** schwierigkeitAnlauf: Runden, bis die Kartenschwierigkeit voll aufs Budget wirkt (davor linear von ×1 aus). */
  budget: { basis: number; linear: number; faktor: number; exponent: number; schwierigkeitAnlauf: number };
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
  /** Sperrzeiten gegen Dauer-Zurückwerfen: nach einem Rückstoß bzw. nach dem Ende eines Rückwärtslaufs (Bosse/Wächter eigene Werte). */
  bewegungsSperre: { rueckstoss: number; rueckstossBoss: number; rueckwaerts: number; rueckwaertsBoss: number };
  autoStartCountdown: number;
}

/** Regeln für Bananen am Boden, die für alle Plantagen gelten (Teil 3, data/bananen.json). */
export interface BananenFile {
  ringInnen: number; ringAussen: number; abstand: number; versuche: number; ersatzAbstand: number;
  startAnteil: number; ueberreifAb: number; faulDauer: number;
  wischRadius: number; hilfeFaktor: number; tippFlaechePx: number;
  /** Typische Rundendauer in Sekunden für die Ertragsangabe im Panel. */
  rundenSekunden: number;
}

// ---------- Türme ----------

export type StatKey =
  | "reichweite" | "minReichweite" | "schaden" | "rate" | "durchschlag" | "projektile" | "faecher" | "salve"
  | "streuung" | "projektilTempo" | "flaeche" | "dauer" | "staerke"
  | "sprunge" | "sprungweite" | "kegel" | "ziele" | "linie" | "drehrate" | "trefferRadius"
  | "zoneRadius" | "zoneDauer" | "zoneIntervall" | "zoneSchaden"
  | "minenMax"
  | "zweitSchaden" | "zweitRadius" | "splitter" | "splitterSchaden"
  | "auraRadius" | "kerneBonus" | "art" | "zweitArt" | "zoneArt" | "typ";

/** Statuseffekte, die Türme verursachen können (Kapitel 6.6). */
export type StatusId =
  | "langsam" | "frost" | "brand" | "saeure" | "wurzel" | "hack" | "mark" | "klebrig" | "schwach"
  | "halt" | "rueckstoss" | "zurueck" | "rueckwaerts" | "schock" | "enthuellen" | "aurasperre" | "sprungsperre" | "spore"
  | "reinigen" | "vergolden";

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
  | "minen" | "aura" | "keiner" | "rundum" | "flieger" | "tiere" | "sauger";

export interface AttackDef {
  art: DamageType;
  schaden: number;
  rate: number;
  durchschlag: number;
  typ: AttackType;
  trifft: ("boden" | "luft")[];
  erkennung: boolean;
  projektilTempo?: number;
  /** Breite des Geschosses in Zellen (sonst 0,12). */
  trefferRadius?: number;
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
  dauer: number;
  abklingzeit: number;
  zielpunkt?: boolean;
  icon?: string;
  sound?: string;
  wirkung: { typ: string; [k: string]: unknown };
}

export interface PfadFaehigkeit extends AbilityDef {
  /** Fehlt bei Türmen mit nur einer Fähigkeit: Dann zählt jeder Pfad. */
  pfad?: PathId;
  ab: number;
}

export interface TowerDef {
  id: string;
  name: string;
  /** Gruppe im Affenmenü, in der Bauleiste und im Werkbuch; hat keinen Einfluss auf das Spiel. */
  kategorie: "Primär" | "Militär" | "Zauberer" | "Unterstützung";
  rolle: string;
  beschreibung: string;
  kosten: number;
  reichweite: number;
  fussabdruck: "klein" | "mittel" | "gross";
  /** `beides`: steht an Land und im Wasser. */
  platzierung: "land" | "wasser" | "beides";
  angriff: AttackDef;
  /** Höchstzahl je Spieler (fehlt: unbegrenzt). */
  maxProSpieler?: number;
  /** Ersetzt `kosten` in der Preisformel der Upgrades (5.6), z. B. bei der Plantage. */
  upgradeKostenBasis?: number;
  pfadFaktor: Record<PathId, number>;
  pfadNamen: Record<PathId, string>;
  pfade: Record<PathId, UpgradeDef[]>;
  /** Aktive Fähigkeiten: frei ab Stufe `ab` ihres Pfads, die höchste erreichte gilt. Leer bei Helden (dort in `held`). */
  faehigkeiten: PfadFaehigkeit[];
  /** Nur Helden: Stufen und beide Fähigkeiten. `pfade.A` enthält dann die Stufen 2 bis 10, B und C sind leer. */
  held?: HeldInfo;
  look: { leitfarbe: string; zweitfarbe: string; fell: string; accessoire: string; silhouette: string };
  platzierSprueche: string[];
  verkaufSpruch: string;
}

export interface TowersFile { tuerme: TowerDef[] }

// ---------- Helden ----------

/** Fähigkeit eines Helden: frei ab Stufe `ab`, auf Wunsch später verstärkt. */
export interface HeldFaehigkeit extends AbilityDef {
  ab: number;
  icon: string;
  verstaerkt?: { ab: number; text: string; wirkung: Record<string, unknown> };
}
export interface HeldInfo { titel: string; faehigkeiten: HeldFaehigkeit[] }

export interface HeldRoh extends Omit<TowerDef, "pfade" | "pfadFaktor" | "pfadNamen" | "faehigkeiten" | "held" | "maxProSpieler" | "upgradeKostenBasis">, HeldInfo {
  stufen: { name: string; text: string; icon: string; effekte: EffectDef[] }[];
}
export interface HeldenRegeln {
  xpProRunde: { basis: number; linear: number };
  /** XP für den Schritt auf Stufe 2 bis 10. */
  stufenXp: number[];
  /** Bananen je fehlender XP, wenn eine Stufe sofort gekauft wird. */
  preisJeXp: number;
}
export interface HeroesFile { regeln: HeldenRegeln; helden: HeldRoh[] }

// ---------- Karten ----------

export type Vec = [number, number];

/** Wegabschnitt mit eigener Optik und Wirkung (Steg, Förderband, Eis, Treibsand, Seilbahn, Lava …). */
export type SectionArt = "bruecke" | "steg" | "laufband" | "eis" | "treibsand" | "stroemung" | "seilbahn" | "lava";
export interface PathSectionDef { von: number; bis: number; art: SectionArt; tempo?: number }

export interface MapPathDef {
  id: string;
  punkte: Vec[];
  weichen?: { bei: number; ziele: string[] }[];
  /** Weg mündet in einen anderen Weg; mit `portal` springen Rostlinge dorthin (Teleport). */
  muendetIn?: { weg: string; bei: number; portal?: boolean };
  abschnitte?: PathSectionDef[];
}

/** Darstellungsstil einer Karte (Boden, Wege, Deko, Hindernisse). */
export type MapStyle = "dschungel" | "lagune" | "tempel" | "vulkan" | "zahnrad" | "schnee" | "wueste" | "orbit" | "hoehle" | "mangrove" | "nachtmarkt" | "schrott" | "krone" | "klippe" | "hauptwerk"
  | "wiese" | "herbst" | "western" | "nachtwald" | "bach";

/** Unbebaubare Fläche: Lava, Abgrund, Leere im All, Kluft, dichter Bewuchs am Kartenrand oder der Grundriss eines Blickfangs. */
export interface BlockedAreaDef { art: "lava" | "abgrund" | "leere" | "kluft" | "dickicht" | "bauwerk"; punkte: Vec[] }

/** Sonderplatte: Türme, deren Mittelpunkt darauf steht, erhalten einen Bonus. */
export interface PlateDef { art: "leuchtplatte" | "kristallplatte"; position: Vec; radius: number }

/** Kartenregeln (10.3). Zyklische Ereignisse: alle `zyklus` s für `dauer` s, `warnung` s vorher angekündigt. */
export type MapEffectDef =
  | { typ: "regen"; zyklus: number; dauer: number; warnung: number; tempo: number }
  | { typ: "nebel"; zyklus: number; dauer: number; warnung: number; reichweite: number }
  | { typ: "schneesturm"; zyklus: number; dauer: number; warnung: number; tempo: number; reichweite: number }
  | { typ: "hitzewelle"; zyklus: number; dauer: number; warnung: number; rate: number }
  | { typ: "sturmwellen"; zyklus: number; dauer: number; warnung: number; rate: number }
  | { typ: "lavafluss"; zyklus: number; dauer: number; warnung: number; schaden: number; intervall: number }
  | { typ: "gezeiten"; zyklus: number; wechsel: number; flut: number; tempo: number }
  | { typ: "magnetkran"; zyklus: number; dauer: number; warnung: number; position: Vec; radius: number; zurueck: number }
  | { typ: "leuchtturm"; zyklus: number; dauer: number; position: Vec }
  | { typ: "laternen"; radius: number; positionen: Vec[] }
  | { typ: "alarm"; dauer: number; tempo: number };
export type MapEffectType = MapEffectDef["typ"];

export interface ObstacleDef { id: string; typ: string; name: string; position: Vec; radius: number; preis: number }

export interface DecoDef { typ: string; position: Vec; groesse: number; kollision: boolean; variante?: number }

export interface MapDef {
  id: string;
  /** Fassung der Karte: steigt, wenn sich Strecke oder Blickfänge ändern (alte Spielstände werden dann angepasst). */
  fassung?: number;
  name: string;
  thema: string;
  stil: MapStyle;
  schwierigkeit: MapDifficultyDef["id"];
  level: number;
  beschreibung: string;
  rankaSatz: string;
  besonderheit: string;
  palette: Record<string, string>;
  herzbaum: Vec;
  wege: MapPathDef[];
  /** Wasserflächen; liegt eine Fläche in einer anderen, ist sie eine Insel (gerade/ungerade Regel). */
  wasser: Vec[][];
  sperrflaechen?: BlockedAreaDef[];
  hindernisse: ObstacleDef[];
  deko: DecoDef[];
  sonderplatten?: PlateDef[];
  karteneffekte: MapEffectDef[];
  musik: { bpm: number; skala: string; akkorde: string[]; instrumente: string[]; stimmung: string };
}

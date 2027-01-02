// Datentypen, wie sie in data/*.json stehen. Die Simulation liest nur diese Typen.

export type DamageType = "stich" | "wucht" | "energie" | "hitze" | "frost" | "saeure" | "explosion" | "natur";
export const DAMAGE_TYPES: DamageType[] = ["stich", "wucht", "energie", "hitze", "frost", "saeure", "explosion", "natur"];

export type PathId = "A" | "B" | "C";
export const PATHS: PathId[] = ["A", "B", "C"];

/** Zusätze eines Ballons: Camo (Tarnung), Regrow (wächst nach), Fortified (verstärkt). */
export type ModId = "camo" | "regrow" | "fortified";

export interface ChildRef { id: string; anzahl: number; mods?: ModId[] }

/** Klang: Güteklasse 1–8 bestimmt die Platz-Tonhöhe, das Material den Abprall-Klang. */
export interface UnitKlang { klasse: number; material?: string }

export interface UnitOptik { form: string; farbe: string; muster?: string; groesse?: number; laenge?: number }

/** Ballon, Luftschiff (MOAB-Klasse) oder Sonderballon. */
export interface EnemyDef {
  id: string;
  name: string;
  klasse: "ballon" | "luftschiff" | "sonder";
  /** Luftschiffe: Größe von 1 (MOAB) bis 5 (BAD). */
  nummer?: number;
  huelleHp: number;
  /** Lebenspunkte der Hülle mit dem Zusatz Fortified (fehlt: gibt es nicht). */
  fortHp?: number;
  /** Ab Runde 81: andere Hülle; `geld` = Bananen für diese Hülle, damit der Ballon gleich viel wert bleibt. */
  super?: { huelleHp: number; fortHp: number; geld: number };
  /** Im Vergleich zum roten Ballon. */
  tempo: number;
  kinder: ChildRef[];
  immun: DamageType[];
  /** Zusätze, mit denen es diesen Ballon gibt. */
  varianten: ModId[];
  /** Erste Runde in den normalen und in den alternativen Runden (null: kommt dort nicht vor). */
  abRunde: number;
  abRundeAlt: number | null;
  /** Trefferradius in Zellen. */
  radius: number;
  /** Immer getarnt (DDT). */
  immerCamo?: boolean;
  /** Bremsen, Zurückstoßen und Wegschleudern wirken nicht. */
  stur?: boolean;
  /** Jeder Treffer nimmt höchstens 1 Leben. */
  einzeln?: boolean;
  optik: UnitOptik;
  klang?: UnitKlang;
  text: string;
  /** Was hilft (nur Anzeige). */
  konter: string;
}

export interface ModifierDef {
  id: ModId;
  name: string;
  /** Deutsche Bezeichnung hinter dem Namen. */
  deutsch: string;
  abRunde: number;
  abRundeAlt: number;
  /** Regrow: Sekunden je Schicht. */
  intervall?: number;
  text: string;
  beispiele: string;
}

/** Boss-Ballon des Boss-Modus: fünf Stufen (Runde 40, 60, 80, 100, 120), normal und als Elite. */
export interface BossDef {
  id: string;
  name: string;
  titel: string;
  /** Leben je Stufe. */
  huelle: number[];
  huelleElite: number[];
  /** Panzer (Dreadbloon) bzw. Schild (Phayze) je Stufe, kommt bei jedem Totenkopf wieder. */
  schild?: number[];
  schildElite?: number[];
  /** Schild am Schwanz (Diamondback). */
  schwanz?: number[];
  schwanzElite?: number[];
  /** Totenköpfe auf dem Lebensbalken: normal, Elite. */
  totenkoepfe: [number, number];
  tempo: number[];
  tempoElite: number[];
  /** Tempo-Faktor, solange der Panzer hält: normal, Elite. */
  panzerTempo?: [number, number];
  /** Tempo-Faktor mit Schild je Stufe: normal, Elite. */
  schildTempo?: [number[], number[]];
  /** Glieder der Schlange: normal, Elite. */
  glieder?: [number, number];
  camo?: boolean;
  immun: DamageType[];
  radius: number;
  optik: UnitOptik;
  klang?: UnitKlang;
  warnung: string;
  text: string;
  konter: string;
  /** Was er kann, für die Anzeige. */
  faehigkeiten: string[];
}

export interface EnemiesFile { ballons: EnemyDef[]; zusaetze: ModifierDef[]; bosse: BossDef[] }

/** Boss-Modus: welcher Boss, normal oder Elite. */
export interface BossWahl { id: string; elite: boolean }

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
  /** Kein zusätzliches Startgeld aus dem Affenwissen und keine goldenen Ballons. */
  keineHilfen?: boolean;
  /** Kein Affenwissen und keine Kräfte. */
  pur?: boolean;
  /** Koop: Startbananen werden geteilt, Senden ist gesperrt. */
  geteilt?: boolean;
  /** Sind alle Ballons einer Runde da, beginnt sofort die nächste. */
  ohnePause?: boolean;
  /** Ballons starten am Ausgang und fliegen zum Eingang. */
  umgekehrt?: boolean;
  /** Alternative Runden: der zweite Rundensatz. */
  alternativ?: boolean;
  /** Faktor auf die Hülle aller Luftschiffe. */
  luftschiffFaktor?: number;
  /** Boss-Modus. */
  boss?: BossWahl;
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
  kerneFaktor: number;
}

export interface MapDifficultyDef {
  id: "anfaenger" | "mittel" | "fortgeschritten" | "experte";
  name: string;
}

export interface ModesFile { modi: ModeDef[]; kartenSchwierigkeit: MapDifficultyDef[] }

/** Wie Affen frei werden: Startaffen, eine Wahl je Level aus einer Gruppe, sechs Affen in der Geschenkbox. */
export interface TurmFreischaltung {
  start: string[];
  /** Auf jedem `level` wählt man einen Affen aus `tuerme`; es sind genau so viele Level wie Affen. */
  wahlen: TurmWahl[];
  box: {
    abLevel: number;
    /** Affengeld, um einen Affen sofort zu holen. */
    preis: number;
    /** So viele Ballons müssen platzen, während der Affe ausgewählt ist. */
    ballons: Record<string, number>;
  };
}
export interface TurmWahl { gruppe: TowerDef["kategorie"]; level: number[]; tuerme: string[] }

/** Werkbank-Level, XP und Freischaltungen (Kapitel 11, data/progression.json). */
export interface ProgressionFile {
  maxLevel: number;
  /** Ab Level `flachAb` steigt der Bedarf je Level nur noch um `flach`. */
  xp: { basis: number; linear: number; quadrat: number; flachAb: number; flach: number; proRunde: number; sieg: number };
  /** Turm-XP: je geschaffter Runde r gibt es basis + linear·r; `stufen` ist der Freischaltpreis je Stufe für einen Turm zum Bezugspreis. */
  turmXp: { basis: number; linear: number; stufen: number[]; bezugspreis: number };
  modusFaktor: Record<ModeDef["id"], number>;
  kartenFaktor: Record<MapDifficultyDef["id"], number>;
  koopFaktorProSpieler: number;
  tuerme: TurmFreischaltung;
  /** Helden kosten Affengeld; 0 = von Anfang an dabei. */
  heldenPreis: Record<string, number>;
  meisterTitel: string[];
}

export interface BalanceFile {
  tierFaktor: number[];
  /** Bananen je geplatzter Hülle: [bis zu dieser Runde, Bananen]. */
  geldJeHuelle: [number, number][];
  /** Bonus am Ende jeder Runde: basis + Runde. */
  rundenBonus: { basis: number; linear: number };
  /** Alle Ballons bewegen sich so viele Zellen je Sekunde (× Tempo des Ballons). */
  grundTempo: number;
  statusFaktor: { boss: number; luftschiff: number };
  /** Sperrzeiten gegen Dauer-Zurückwerfen: nach einem Rückstoß bzw. nach dem Ende eines Rückwärtslaufs (Bosse und Luftschiffe eigene Werte). */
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
  | "halt" | "rueckstoss" | "zurueck" | "rueckwaerts" | "schock" | "enthuellen" | "spore"
  | "reinigen" | "vergolden";

export interface StatusParams {
  dauer?: number;
  staerke?: number;
  chance?: number;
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
  modus: "set" | "add" | "mul" | "max" | "flag" | "spezial" | "status" | "buff" | "feld" | "bonus" | "param";
  wert?: number | string | boolean;
  flag?: string;
  spezial?: string;
  status?: StatusId;
  /** Bei modus "status": wirkt beim Treffer (Standard) oder in der Zone. */
  ort?: "treffer" | "zone";
  param?: Record<string, number | string | boolean | string[]>;
  /** Modus "param" (nur Affenwissen): ändert einen einzelnen Wert von `spezial`, `status`, den Nachbar-Werten (`buff`) oder dem Bonus gegen `ziel`. */
  buff?: boolean;
  ziel?: string;
  schluessel?: string;
  plus?: number;
  mal?: number;
  setze?: unknown;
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
  /** Gruppe im Affenmenü, und in der Bauleiste; hat keinen Einfluss auf das Spiel. */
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

/** Wegabschnitt mit eigener Optik und Wirkung (Steg, Förderband, Eis, Treibsand, Seilbahn, Lava …). Im Tunnel sind Ballons verborgen. */
export type SectionArt = "bruecke" | "steg" | "laufband" | "eis" | "treibsand" | "stroemung" | "seilbahn" | "lava" | "tunnel";
export interface PathSectionDef { von: number; bis: number; art: SectionArt; tempo?: number }

export interface MapPathDef {
  id: string;
  punkte: Vec[];
  weichen?: { bei: number; ziele: string[] }[];
  /** Weg mündet in einen anderen Weg; mit `portal` springen Ballons dorthin (Teleport). */
  muendetIn?: { weg: string; bei: number; portal?: boolean };
  abschnitte?: PathSectionDef[];
}

/** Darstellungsstil einer Karte (Boden, Wege, Deko, Hindernisse). */
export type MapStyle = "dschungel" | "lagune" | "tempel" | "vulkan" | "zahnrad" | "schnee" | "wueste" | "orbit" | "hoehle" | "mangrove" | "nachtmarkt" | "schrott" | "krone" | "klippe" | "hauptwerk"
  | "wiese" | "herbst" | "western" | "nachtwald" | "bach" | "muehle" | "bonbon" | "quellen"
  | "schleifen" | "autohof" | "strandbad" | "tannenhof" | "lotus" | "eislauf" | "winterpark" | "kuerbis" | "kubismus"
  | "laufbahn" | "hohlstamm" | "strassenende" | "sesselbahn" | "saftfabrik" | "goldlager" | "heckengarten";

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

/** `runde`: verschwindet von selbst, sobald diese Runde an der Reihe ist (Tannenhof), und lässt sich nicht kaufen. */
export interface ObstacleDef { id: string; typ: string; name: string; position: Vec; radius: number; preis: number; runde?: number }

/** Presse über dem Weg (Schrottplatz): Der rote Knopf lässt sie einmal je Runde auf alles darunter fallen. */
export interface PresseDef { position: Vec; breite: number; tiefe: number; knopf: Vec; schaden: number }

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
  /** Fehlt er, laufen die Ballons am Ende des Weges aus dem Bild. */
  herzbaum?: Vec;
  /** Laufende Pfeile vor der Runde: wie viele je Gruppe und wie weit sie zu sehen sind (Zellen). Ohne Angabe 4 auf 9,7 Zellen. */
  pfeile?: { zahl: number; strecke: number };
  /** Breite des Weges in Zellen, für Bild und Bauregel. Ohne Angabe gilt die übliche Breite (1,1). */
  wegBreite?: number;
  wege: MapPathDef[];
  /** Wasserflächen; liegt eine Fläche in einer anderen, ist sie eine Insel (gerade/ungerade Regel). */
  wasser: Vec[][];
  sperrflaechen?: BlockedAreaDef[];
  hindernisse: ObstacleDef[];
  deko: DecoDef[];
  sonderplatten?: PlateDef[];
  presse?: PresseDef;
  karteneffekte: MapEffectDef[];
  musik: { bpm: number; skala: string; akkorde: string[]; instrumente: string[]; stimmung: string };
}

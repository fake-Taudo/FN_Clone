// Laufzeit-Objekte. Ballons, Geschosse und Zonen werden über Pools wiederverwendet.
import type { Trank } from "./zauber";
import type { Rng } from "./rng";
import type { ModId } from "./balance";
import type { HitOpts } from "./combat";
import type { UnitDef } from "./content";
import type { BossZustand } from "./bosse";
import type { TowerStats, Levels } from "./towerStats";
import type { DamageType, EffectDef, TowerDef } from "./types";
import { turmFaehigkeit } from "./helden";
import { OHNE_WISSEN, type WissenStand } from "./wissen";

export type TargetMode = "erster" | "letzter" | "staerkster" | "naechster" | "manuell" | "vorn" | "nah" | "verstreut" | "tauchen" | "kreis" | "acht" | "mitte" | "verfolgen" | "elite";
export const TARGET_MODES: TargetMode[] = ["erster", "letzter", "staerkster", "naechster"];
export const MINE_MODES: TargetMode[] = ["vorn", "nah", "verstreut"];
export const TARGET_NAME: Record<TargetMode, string> = {
  erster: "Erster", letzter: "Letzter", staerkster: "Stärkster", naechster: "Nächster", manuell: "Festes Ziel",
  vorn: "Weit vorn", nah: "Nah am Turm", verstreut: "Verstreut", tauchen: "Untergetaucht",
  kreis: "Kreis", acht: "Acht", mitte: "Kartenmitte", verfolgen: "Verfolgen", elite: "Elite",
};

export class Enemy {
  id = 0;
  alive = false;
  def!: UnitDef;
  hp = 0;
  /** Maximale HP der äußeren Hülle (inklusive Elite-Bonus). */
  hpMax = 0;
  /** Summe der Hüllen-HP inklusive aller Kinder (für Durchbruch und „Stärkster“). */
  totalHp = 0;
  path = "";
  dist = 0;
  x = 0;
  y = 0;
  dir = 0;
  /** Seitlicher Versatz zur Wegmitte (Fächer beim Schlüpfen), klingt ab. */
  lat = 0;
  baseSpeed = 0;
  mods: ModId[] = [];
  /** Zusätze: getarnt, wächst nach, verstärkt. */
  camo = false;
  regen = false;
  fort = false;
  /** Runde, mit der er kam: Sie bestimmt Hülle, Kinder und Bananen, auch für seine Kinder. */
  runde = 1;
  /** Regrow: aus welchen Ballons er entstanden ist (außen zuerst). Bis dahin wächst er nach. */
  ahnen: string[] = [];
  /** Regrow: So viele Schichten dürfen alle Nachkommen desselben Ballons zusammen noch nachwachsen. */
  stamm: { rest: number } | null = null;
  /** So viele seiner Schichten sind nachgewachsen: Sie bringen keine Bananen mehr. */
  nach = 0;
  /** Bringt gar keine Bananen (Ballons der Bosse, Geschwister einer nachgewachsenen Schicht). */
  ohneGeld = false;
  /** Goldener Ballon: So lange flitzt er nach einem Treffer noch davon. */
  fluchtT = 0;
  /** Statusdauer-Faktor (Bosse 0,5, Luftschiffe 0,75). */
  statusF = 1;
  /** Aktuelle Immunitäten. */
  immun: DamageType[] = [];
  /** Immun gegen alle Türme dieser Gruppe (Dreadbloon und seine Gesteinsballons). */
  klasse: string | null = null;
  /** Tempo-Faktor: Boss mit Panzer oder Schild, goldener Ballon auf der Flucht. */
  speedF = 1;
  /** Rückenwind von Vortex oder Sog von Phayze (jeden Tick neu gesetzt). */
  wind = 1;
  /** Panzer oder Schild: Er nimmt den Schaden, bevor die Hülle etwas abbekommt. */
  schild = 0; schildMax = 0;
  /** Boss-Kampf: Zustand des Bosses, Begleiter (halten die Runde nicht auf), Zombie-Luftschiff (ohne Kinder). */
  boss: BossZustand | null = null;
  gefolge = false;
  zombie = false;
  /** Glied einer Schlange: Id des Kopfes und Platz dahinter. */
  kopf = 0; platz = 0;
  /** Rostfraß (3 Säure-Stapel): Immunitäten gegen Stich/Wucht/Explosion/Energie für einige Sekunden aufgehoben. */
  rustT = 0;
  /** Eingefroren von (für Splitter beim Zerbrechen). */
  frostTower = 0;
  // Status (Kapitel 6.6)
  slowPct = 0; slowT = 0;
  freezeT = 0; thawT = 0;
  /** Dauerfrost: So stark und so lange bleibt der Ballon nach dem Auftauen langsam. */
  frostNach = 0; frostNachT = 0;
  burnT = 0; burnTick = 0; burnIv = 0.5; burnDmg = 1; burnOwner = ""; burnTower = 0;
  acidT = [0, 0, 0]; acidOwner = ""; acidTower = 0; acidBonus = 0.1; acidDecayT = 0; acidDecayIv = 0;
  rootT = 0; rootThaw = 0;
  hackT = 0; hackBonus = 0; hackDrainT = 0; hackDrainIv = 0; hackOwner = ""; hackTower = 0;
  markT = 0; markBonus = 1; markGeld = 0;
  /** Zusätzliche Bananen beim Platzen (vergoldet). */
  gold = 0;
  stickyT = 0; stickySlow = 0; stickyPct = 0;
  /** Kleber: Schaden über Zeit; durchtränkt alle Schichten (`stickyTief`). */
  stickyDmg = 0; stickyIv = 1; stickyTick = 0; stickyTief = false; stickyOwner = ""; stickyTower = 0;
  weakT = 0; weakPct = 0.15;
  haltT = 0; haltCd = 0; schockT = 0;
  revT = 0;
  /** Sperren gegen Dauer-Zurückwerfen (Rückstoß bzw. erneuter Rückwärtslauf erst danach). */
  pushCd = 0; revCd = 0;
  revealT = 0;
  /** Feld-Effekte von Türmen (jeden Tick neu gesetzt). */
  fieldSlow = 0;
  fieldMarkT = 0;
  /** Zeit in Feldern mit „markiert nach n s“ (Kriegsgesang). */
  fieldTime = 0;
  /** Bereits passierte Weichen (Weg-Id@Abstand). */
  passed: string[] = [];
  /** In einem Turm-Feld (jeden Tick neu gesetzt). */
  inField = false;
  inZoneSlow = 0;
  regenT = 0;
  immuneFxT = 0;
  dmgFrac = 0;
  hitFlash = 0;
  spawnTick = 0;
  /** Unverwundbar für so viele Sekunden. */
  invulnT = 0;
  /** Säure wirkt auch bei Bossen voll (T02 B5). */
  acidFull = false;
  /** Fernsteuerung (T09 B3): Gehackte schaden Nachbarn (Schaden/s, Radius). */
  hackRemote = 0; hackRemoteR = 1; hackRemoteT = 0;
  /** Brennen springt über (T16 B5): Radius. */
  burnSpread = 0;
  /** Würgefeige (T22 A4): Schaden während der Verwurzelung. */
  rootDmg = 0; rootIv = 0.5; rootTick = 0; rootOwner = ""; rootTower = 0;
  /** Sporenwolke (T23 B3–B5): Zeit in der Wolke, Abstand seit letzter Berührung, Quelle. */
  cloudTime = 0; cloudSeen = 99; cloudTower = 0; cloudEatT = 0; cloudBreak = 0; cloudEat = 0; cloudStorm = false;
  /** Kartenregeln (10.3): Tempo-Faktor aus Wegabschnitt, Wetter und Alarm (jeden Tick neu gesetzt). */
  mapTempo = 1;
  /** Hängt an der Seilbahn (zählt als fliegend). */
  cable = false;
  /** Restzeit im Portal (unsichtbar, unangreifbar). */
  portalT = 0;
  /** In einem Tunnel (hohler Baumstamm): gilt wie im Portal als nicht da, `wx`/`wy` ist der wahre Ort für das Bild. */
  tunnel = false; wx = 0; wy = 0;
  /** Letzte Kran-Aktivierung, die diesen Ballon schon zurückgezogen hat. */
  craneN = -1;
  /** Im Trichter eines Ballonverschrotters: Turm, Zeit darin und Sperre, bis er wieder angesaugt werden kann. */
  sog = 0; sogT = 0; sogSperre = 0;

  reset(): void {
    this.alive = false; this.hp = 0; this.hpMax = 0; this.totalHp = 0; this.dist = 0; this.lat = 0; this.mods = [];
    this.camo = this.regen = this.fort = this.ohneGeld = this.gefolge = this.zombie = false; this.runde = 1; this.ahnen = []; this.stamm = null; this.klasse = null; this.wind = 1;
    this.schild = this.schildMax = this.kopf = this.platz = this.nach = this.fluchtT = 0; this.boss = null;
    this.statusF = 1;
    this.slowPct = this.slowT = this.freezeT = this.thawT = this.burnT = this.burnTick = 0;
    this.burnIv = 0.5; this.burnDmg = 1; this.burnOwner = ""; this.burnTower = 0;
    this.acidT[0] = this.acidT[1] = this.acidT[2] = 0; this.acidOwner = ""; this.acidTower = 0; this.acidBonus = 0.1;
    this.acidDecayT = this.acidDecayIv = 0;
    this.rootT = this.rootThaw = this.hackT = this.hackBonus = this.hackDrainT = this.hackDrainIv = 0; this.hackOwner = ""; this.hackTower = 0;
    this.frostNach = this.frostNachT = this.markGeld = this.gold = 0;
    this.stickyDmg = this.stickyTick = 0; this.stickyIv = 1; this.stickyTief = false; this.stickyOwner = ""; this.stickyTower = 0;
    this.markT = this.stickyT = this.stickySlow = this.stickyPct = this.weakT = 0;
    this.markBonus = 1; this.weakPct = 0.15;
    this.haltT = this.haltCd = this.schockT = this.revT = this.pushCd = this.revCd = 0;
    this.revealT = 0;
    this.fieldSlow = this.fieldMarkT = this.inZoneSlow = 0; this.fieldTime = 0; this.passed = []; this.inField = false;
    this.regenT = this.immuneFxT = this.dmgFrac = this.hitFlash = 0;
    this.invulnT = 0;
    this.immun = []; this.speedF = 1; this.rustT = 0; this.frostTower = 0;
    this.acidFull = false;
    this.hackRemote = 0; this.hackRemoteR = 1; this.hackRemoteT = 0;
    this.burnSpread = 0;
    this.rootDmg = 0; this.rootIv = 0.5; this.rootTick = 0; this.rootOwner = ""; this.rootTower = 0;
    this.cloudTime = 0; this.cloudSeen = 99; this.cloudTower = 0; this.cloudEatT = 0; this.cloudBreak = 0; this.cloudEat = 0; this.cloudStorm = false;
    this.mapTempo = 1; this.cable = false; this.portalT = 0; this.tunnel = false; this.craneN = -1; this.sog = this.sogT = this.sogSperre = 0;
  }

  /** Hängt an der Seilbahn: für alles, was am Boden liegt, unerreichbar. */
  get flying(): boolean { return this.cable; }
  get offGround(): boolean { return this.cable; }
  get acidStacks(): number { return (this.acidT[0] > 0 ? 1 : 0) + (this.acidT[1] > 0 ? 1 : 0) + (this.acidT[2] > 0 ? 1 : 0); }
  /** Ist der Ballon für gerichtete Angriffe getarnt? */
  get hidden(): boolean { return this.camo && this.hackT <= 0; }
  /** Luftschiff oder Boss. */
  get isBossLike(): boolean { return this.def.kind !== "ballon"; }
}

/** Geschossarten (Optik und Flugverhalten). */
export const PK = { gerade: 0, verfolgend: 1, wurf: 2, prallend: 3, drohne: 4, bumerang: 5, weg: 6 } as const;

export class Projectile {
  id = 0;
  alive = false;
  kind = 0;
  /** Optik-Variante (Turmtyp-Index), damit der Renderer das passende Geschoss zeichnet. */
  look = 0;
  x = 0; y = 0;
  vx = 0; vy = 0;
  speed = 0;
  life = 0;
  pierce = 0;
  damage = 0;
  art: DamageType = "stich";
  owner = "";
  tower = 0;
  stats: TowerStats | null = null;
  hitAir = true;
  hitGround = true;
  crit = 0; critMult = 1;
  radius = 0.12;
  /** Verfolgend/prallend: aktuelles Ziel. */
  targetId = 0;
  turn = 0;
  /** Wurf: Start, Ziel, Flugzeit. */
  sx = 0; sy = 0; tx = 0; ty = 0; t = 0; T = 0; z = 0;
  /** Prallend: verbleibende Sprünge. */
  bounces = 0;
  returning = false;
  hits: number[] = [];
  /** Eigene Explosion beim Einschlag (Drohnen-Raketen, Finale, Glühklumpen): Radius, Schaden, Art. */
  boomR = 0; boomDmg = 0; boomArt: DamageType = "explosion";
  /** Flugzeit und Höchstdauer (Endlosblatt). */
  age = 0; maxAge = 0;
  /** Eigener Status statt der Turmwerte (Eisnadeln: keiner). */
  noStatus = false;
  /** Feuerwerk: Zahl der Funken (Mini-Explosionen) beim Einschlag. */
  funken = 0;
  /** Riesenkugel: hat sich schon geteilt. Bruchteil des ursprünglichen Durchschlags, ab dem sie es tut. */
  geteilt = false; teiltBei = 0;
  /** Riesenkugel: Restweg, bei dem sie spätestens das erste Mal zerfällt. */
  teiltWeg = 0;
  /** Geschoss einer Zusatzwaffe: eigene Trefferwirkung statt der Turmwerte. */
  eigen = false;
  mehr: HitOpts | null = null;
  /** Fällt vom Himmel: ohne Wurfbogen. */
  flach = false;
  /** Fallzeit einer abgeworfenen Bombe; danach liegt sie, bis der Zünder abläuft (0: normaler Wurf). */
  fall = 0;
  /** So oft streut eine Streubombe beim Einschlag weiter. */
  streut = 0;
  /** Geisterballon: der Weg, den er zurückläuft (`t` ist der Abstand vom Anfang). */
  weg = "";
  /** Kugelblitz: Datensatz der Funken und Zeit bis zum nächsten; Wachstum je Zelle Flug. */
  puls: Record<string, unknown> | null = null;
  pulsT = 0;
  waechst = 0;
  /** Bumerang, der schon ein zweites Mal geworfen wurde; Tornado, der am Ende zerfällt. */
  nochmal = false;
  kinder: Record<string, unknown> | null = null;

  reset(): void {
    this.alive = false; this.hits.length = 0; this.crit = 0; this.critMult = 1; this.targetId = 0; this.turn = 0; this.t = 0; this.T = 0; this.z = 0; this.bounces = 0; this.returning = false;
    this.stats = null; this.radius = 0.12; this.look = 0;
    this.boomR = 0; this.boomDmg = 0; this.boomArt = "explosion"; this.age = 0; this.maxAge = 0; this.noStatus = false; this.funken = 0; this.geteilt = false; this.teiltBei = 0; this.teiltWeg = 0;
    this.eigen = false; this.mehr = null; this.flach = false; this.fall = 0; this.streut = 0; this.weg = ""; this.puls = null; this.pulsT = 0; this.waechst = 0; this.nochmal = false; this.kinder = null;
  }
}

/** Zonenarten (Optik). */
export const ZK = { pfuetze: 0, wolke: 1, feuer: 2, harz: 3, moos: 4, absperr: 5, leucht: 6, mine: 7, glut: 8, eis: 9, haufen: 10, riss: 46, falle: 40, schlacke: 41, dornen: 42, feuerwand: 43, schaum: 44, tuempel: 45,
  // Affenwissen und Kräfte
  plasma: 47, strassennaegel: 48, klebefalle: 49, tarnfalle: 50, moabmine: 51 } as const;
/** Aussehen eines Nagelhaufens: Zonenart = ZK.haufen + Nummer. */
export const HAUFEN = ["grau", "heiss", "kugel", "mine", "supermine", "blau", "orange", "gold", "klinge", "sturm", "teppich"] as const;

/** Liegengebliebene Fläche: Pfütze, Wolke, Feuer, Mine … */
export class Zone {
  id = 0;
  alive = false;
  kind = 0;
  x = 0; y = 0;
  r = 1;
  t = 0;
  dur = 1;
  interval = 0.5;
  tickT = 0;
  damage = 0;
  art: DamageType = "saeure";
  owner = "";
  tower = 0;
  stats: TowerStats | null = null;
  hitAir = false;
  /** Mine: löst bei Kontakt aus. */
  mine = false;
  armed = 0;
  /** Treibt auf dem Weg rückwärts (Zellen/s), Weg-Id und -Abstand. */
  drift = 0;
  path = "";
  dist = 0;
  /** Freier Zeitgeber (Pilze). */
  aux = 0;
  /** Nagelhaufen: übrige Nägel, Anfangszahl, schon Getroffene, Runden, die er noch überdauert, zählt zur Höchstzahl. */
  naegel = 0; naegelMax = 0;
  hits: number[] = [];
  /** Fläche mit eigenen Werten: Statuswirkung und Durchbruch statt der Zonenwerte des Turms. */
  mehr: HitOpts | null = null;
  runden = 0;
  zaehlt = true;
  /** Falle einer Kraft (kraefte.ts): welche, ihre Werte, und ob sie zur Vorbereitung jede Runde neu kommt. */
  kraft = "";
  werte: Record<string, number> | null = null;
  vorbereitet = false;
  reset(): void { this.kraft = ""; this.werte = null; this.vorbereitet = false; this.mehr = null; this.naegel = 0; this.naegelMax = 0; this.hits.length = 0; this.runden = 0; this.zaehlt = true; this.alive = false; this.mine = false; this.drift = 0; this.stats = null; this.hitAir = false; this.armed = 0; this.path = ""; this.aux = 0; }
}

/** Etwas, das zu einem Turm gehört, aber an einem anderen Ort ist: Flugzeug, Hubschrauber, abgesetzter Affe (begleiter.ts). */
export class Begleiter {
  id = 0;
  /** Aussehen (Nummer im Zustandsbild), Datensatz und laufende Nummer in der Gruppe. */
  art = 1; quelle = ""; nr = 0;
  daten: Record<string, unknown> | null = null;
  x = 0; y = 0; vx = 0; vy = 0;
  /** Blickrichtung und Phase auf der Flugbahn. */
  w = 0; u = 0;
  /** Restzeit in Sekunden (−1: bleibt für immer). */
  rest = -1;
  cd: number[] = [];
  schuss = -999;
  /** Tiere: Zustand (0 lauert, 1 springt, 2 hält fest, 3 kehrt zurück), Zeit darin, Beute, Revier und Tümpel. */
  zustand = 0; zeit = 0;
  beute: number[] = [];
  heimX = 0; heimY = 0;
  zone = 0;
  /** Fahrender Sauger: Weg, Abstand vom Anfang und Fahrtrichtung. */
  weg = ""; dist = 0; vor = 1;
}

export interface TowerCounters { schaden: number; huellen: number; kerne: number }

/** Zustand einer Bananenplantage (Teil 3). Zeiten in Ticks. */
export interface Farm {
  /** Restzeit bis zum nächsten Abwurf. */
  restT: number;
  /** Eigener Zufallsstrom (Positionen). */
  rng: Rng;
  /** So oft hat sie schon abgeworfen. */
  abwuerfe: number;
  /** Kontostand der Bank. */
  sack: number;
  /** Zähler fürs Panel: Stück, Bananen daraus, Stück, Bananen aus der Bank, Stück. */
  geerntet: number; ertrag: number; verdorben: number; bank: number; kisten: number;
}

/** Eine Banane am Boden. Der Besitzer ist der Besitzer der Plantage `tower`. */
export interface Pickup {
  id: number; tower: number; x: number; y: number;
  /** Gutschrift beim Einsammeln (steht beim Abwurf fest). */
  wert: number;
  /** Eine ganze Kiste statt einer Banane. */
  kiste: boolean;
  /** Alter und Haltbarkeit in Ticks. */
  alter: number; haltbar: number;
  reif: boolean; faul: boolean;
  /** Markt: Ticks bis zur Abholung (−1 = liegt, bis jemand sie holt). */
  abholT: number;
  /** Karten-Uhr beim Abwurf (für die Darstellung). */
  bornT: number;
  /** Eingesammelt oder verschwunden, wird im selben Tick entfernt. */
  weg?: boolean;
}

export class Tower {
  id = 0;
  def!: TowerDef;
  x = 0;
  y = 0;
  r = 0.45;
  owner = "";
  /** Wer den Turm gebaut hat (bleibt, auch wenn er herrenlos wird; für die Statistik). */
  placer = "";
  /** Koop: Mitspieler dürfen helfen (12.2). */
  shared = false;
  levels: Levels = { A: 0, B: 0, C: 0 };
  /** Affenwissen des Besitzers und die Lage auf dem Feld, an der manches davon hängt. */
  wissen: WissenStand = OHNE_WISSEN;
  wissenLage = "";
  invested = 0;
  target: TargetMode = "erster";
  /** Manueller Zielpunkt (Mörser). */
  aimX = 0;
  aimY = 0;
  stats!: TowerStats;
  /** Werte während einer aktiven Fähigkeit mit Stat-Änderung (sonst null). */
  abilityStats: TowerStats | null = null;
  cooldown = 0;
  salvoLeft = 0;
  salvoT = 0;
  aim = -Math.PI / 2;
  targetId = 0;
  abilityCd = 0;
  abilityT = 0;
  /** Helden: Abklingzeit der zweiten Fähigkeit und gesammelte XP dieser Partie. */
  abilityCd2 = 0;
  heldXp = 0;
  stunT = 0;
  /** Gesamtzahl abgefeuerter Salven (für „jeder N-te Schuss“). */
  shots = 0;
  /** Strahl: aktuelle Ziele und Fokuszeit. */
  beam: number[] = [];
  focusT = 0;
  focusId = 0;
  /** Zweite Salve (z. B. Doppelschlag) und Neben-Timer. */
  auxT = 0;
  aux2T = 0;
  /** Nächster Schuss mit Sonderschaden (Todesschuss). */
  nextShot = 0;
  /** Weitere Neben-Timer (Glühklumpen, Feuerlache, Auto-Zonen, Mutterschiff). */
  aux3T = 0;
  aux4T = 0;
  /** Der Turm selbst, wenn er fliegt, und seine Begleiter. */
  flug: Begleiter | null = null;
  begleiter: Begleiter[] = [];
  begleiterNr = 0;
  /** Sperre bis zum nächsten Hilferuf; Ballons, die der Fallwind schon erwischt hat. */
  rufT = 0;
  geblasen = new Set<number>();
  /** Ende des Dauerstrahls. */
  strahl: [number, number] | null = null;
  /** Wegpunkte in Reichweite (Minen, Zonen auf dem Weg), bei Wertänderung neu berechnet. */
  pathPts: { path: string; dist: number; x: number; y: number; rem: number }[] | null = null;
  pathPtsRange = 0;
  /** Eigene liegende Minen. */
  mines = 0;
  /** Buffs von Unterstützern (werden bei jeder Turmänderung neu berechnet). */
  buffMarkBonus = 0;
  buffSeesMarked = false;
  buffDetect = false;
  buffRange = 0;
  /** Absolute Reichweite in Zellen (Signalpfeile). */
  buffRangeAdd = 0;
  /** Tesla-Netz: Zahl verbundener gleicher Türme. */
  netLinks = 0;
  buffRate = 1;
  buffSpeed = 1;
  buffPierce = 0;
  buffDamage = 0;
  buffDamagePct = 0;
  buffEveryN = 0;
  /** Größere Geschosse (Affenwissen). */
  buffGross = 1;
  buffHull3 = 0;
  /** Zeitgeber der Zauber (zauber.ts), Vorrat des Nekromanten, Pfeil-Kombo und Trank des Alchemisten. */
  uhren: Record<string, number> = {};
  seelen = 0;
  kombo = 0; komboT = 0;
  trank: Trank | null = null;
  /** Zusatzschaden gegen Zeppeline (Trank). */
  buffBoss = 0;
  buffStun = 1;
  buffStunImmune = false;
  buffKerne = 0;
  buffSell = 0;
  /** Anteil, um den Abklingzeiten kürzer sind. */
  buffCd = 0;
  /** Primärmentoring: Bis zu dieser Stufe kosten Upgrades nichts. Bruchteile des Extrageldes je Ballon. */
  buffGratis = 0;
  geldRest = 0;
  /** Übertaktet: Restzeit und Faktor. Ultraboost: so viele bleibende Schübe. */
  taktT = 0; taktF = 1;
  ultra = 0;
  /** Affenpionier: laufende Nummer der Wachkanonen, Falle auf dem Weg. */
  wachNr = 0;
  falle = 0;
  /** Verschrotter: gesammelter Schrott, Wut (0–1). */
  schrott = 0;
  wut = 0;
  /** Monkeyopolis: Wert der Plantagen, die in ihr aufgegangen sind. */
  metropole = 0;
  /** Vorübergehend verwandelt (Fanclub): Restzeit, Gestalt (1 Superaffe, 2 Plasmaaffe) und Werte. */
  formT = 0;
  form = 0;
  formEffekte: EffectDef[] | null = null;
  formStats: TowerStats | null = null;
  /** Sonnentempel: geopferter Wert je Gruppe (Primär, Militär, Zauberer, Unterstützung). */
  opfer: [number, number, number, number] | null = null;
  /** Schwarzes Loch: Restzeit und Abklingzeit. */
  lochT = 0;
  lochCd = 0;
  /** Zusatzwaffen: Zeitgeber, letzter Schuss und welche Waffe es war. */
  waffenT = [0, 0, 0];
  lastWaffe = -999;
  waffeNr = 0;
  kranzT = 0;
  zapfenT = 0;
  /** Lagetempo: letzter Faktor, Wut (0–1), Schreck nach einem Lebensverlust. */
  lage = 1;
  lageAt = -99;
  zorn = 0;
  panikT = 0;
  /** Sperren: Bombenblitz, Schonung der Leben. */
  rettungCd = 0;
  schonT = 0;
  schonCd = 0;
  /** Trifft jede Ballonart, auch gegen Immunität (Nachrichtendienst). */
  buffAlles = false;
  /** Bosse in der Partie: Faktor auf die Rate (Phayze, jeden Tick neu), auf die Reichweite (Blastapopoulos), geliehene Tarnerkennung gestört (Phayze). */
  debuffRate = 1;
  bossReich = 1;
  gestoert = false;
  counters: TowerCounters = { schaden: 0, huellen: 0, kerne: 0 };
  /** Bananenplantage (sonst null). */
  farm: Farm | null = null;
  /** Kartenregeln: Sonderplatten (fest je Ort), Laternen-Erkennung, Wetter (Reichweite/Rate, bei Wechsel gesetzt). */
  plateRate = 1;
  mapRangeAdd = 0;
  mapDetect = false;
  mapRangeMul = 1;
  mapRateMul = 1;
  placedTick = 0;
  lastShot = -999;

  /** Tutorial (17.1): Fähigkeit vorab geschenkt. */
  abilityGift = false;
  /** Stufe eines Helden (1 bis 10); bei Türmen ohne Bedeutung. */
  get heldStufe(): number { return this.levels.A + 1; }
  get abilityUnlocked(): boolean { if (this.def.held) return this.heldStufe >= this.def.held.faehigkeiten[0].ab; return this.abilityGift || turmFaehigkeit(this.def, this.levels) !== null; }
  get mainPath(): "A" | "B" | "C" | null {
    if (this.levels.A > 2) return "A";
    if (this.levels.B > 2) return "B";
    if (this.levels.C > 2) return "C";
    return null;
  }
  get totalLevel(): number { return this.levels.A + this.levels.B + this.levels.C; }
  /** Aktive Werte (mit Fähigkeit, falls gerade aktiv). */
  get s(): TowerStats { return this.abilityStats && this.abilityT > 0 ? this.abilityStats : this.formStats ?? this.stats; }
  get range(): number { return (this.s.reichweite + this.buffRangeAdd + this.mapRangeAdd) * (1 + this.buffRange) * this.mapRangeMul * this.bossReich * (this.panikT > 0 ? Number(this.s.spezial.get("lagetempo")?.panikReichweite ?? 1) : 1); }
  /** Gefrorenes Wasser um den Turm trägt Landtürme. */
  get eis(): number { return Number((this.stats.spezial.get("eisflaeche") ?? this.stats.spezial.get("deck"))?.radius ?? 0); }
  get detects(): boolean { return this.s.erkennung || ((this.buffDetect || this.mapDetect) && !this.gestoert); }
  get isSupport(): boolean { return this.def.angriff.typ === "aura" || this.def.angriff.typ === "keiner"; }
}

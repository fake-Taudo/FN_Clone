// Die Partie: Zustand, Befehle, fester Tick (1/60 s). Läuft im Worker (Solo) und auf dem Server (Koop).
// Die Regeln stecken in Modulen: combat (Schaden/Status), enemyAI (Ballons), bosse (Boss-Kämpfe), towerAI (Türme),
// projectiles (Geschosse, Zonen), abilities (aktive Fähigkeiten).
import { activate, abilityCooldown } from "./abilities";
import { ernteAuszahlen, hilfenErlaubt, objektBlocker, setzeKraftEin, stepKraefte, type Objekt } from "./kraefte";
import { lageNeu, loeseAktionAus, primaerLage, schildFaengt, standFuer, stepWissen, vorbereitung } from "./wissenWirkung";
import { OHNE_WISSEN, type WissenPreis, type WissenStand } from "./wissen";
import { canUpgradePath, huelleVon, round5, rundenBonus, sellValue, staerkeVon, tempoStaerke, towerPrice, upgradePrice, type ModId } from "./balance";
import { bossRuhe, fristRunde, LYCH_VERKAUF, ruesteBoss, ruesteGold, stepBosse, type BossZustand } from "./bosse";
import { deal, hit, strike, type HitSrc } from "./combat";
import type { Content, UnitDef } from "./content";
import { clearTickFlags, NACHWACHSEN, placeOnPath, spawnChildren, speedOf, stepEnemies } from "./enemyAI";
import { Enemy, Projectile, Tower, Zone, PK, ZK, type Pickup, type TargetMode } from "./entities";
import { bereichVon, teilungFuer, type Teilung } from "./bereiche";
import { FOOTPRINT, MapRuntime, genau, type Blocker, type PlaceReason } from "./map";
import { hinterlasse, rettung, verlust } from "./waffen";
import { OPFER_GRUPPEN, haufenRundenende, setzeWerte, stepForm, turmWerte, verschluckt } from "./besonderes";
import { SCHUSS, schussOptik } from "./optik";
import { TEXTS, fehler } from "./texts";
import { faehigkeitFrei, faehigkeitVon, heldenRundenende, heldStufenPreis, heldVon, heldXpBis, setzeHeldXp } from "./helden";
import { applyMapBonus, calmMapFx, MapFxState, stepMapFx } from "./mapFx";
import { anzahlVon, collectPickups, farmSold, farmsRoundEnd, farmUpgraded, initFarm, leereSack, stepPlantagen, zahleEin, EINZAHLEN_AB } from "./plantage";
import { stepProjectiles, stepZones } from "./projectiles";
import { Rng, hashSeed } from "./rng";
import { partieKarte } from "./rueckwaerts";
import { bossLohn, ENDLOS, freispielModus, partieModus, startBananen, turmErlaubt } from "./spielarten";
import { sabotiert } from "./zauber";
import { recomputeBuffs, stepFields, stepPause, stepTowers, targetModesFor } from "./towerAI";
import { handelRundenende, standardZiel } from "./militaer";
import { druecke } from "./presse";
import { dorfRundenende, dorfRundenstart, plantagenFuer, rabattAn, stepTakt, turmBei } from "./hilfe";
import { lassAlle, schrottRundenende } from "./sauger";
import type { TowerStats } from "./towerStats";
import type { DamageType, MapEffectType, ModeDef, MapDifficultyDef, PathId, TowerDef } from "./types";
import { generateRound, goldRunde, spawnPaths, type RoundPlan, type RoundPreview } from "./waves";
import { addLeak, newStats, type MatchStats, type TowerRecord } from "./stats";

/** Zähler eines Turms für die Statistik (16.3). */
export function towerRecord(t: Tower, verkauft: boolean): TowerRecord {
  return { id: t.id, typ: t.def.id, owner: t.owner, placer: t.placer || t.owner, schaden: Math.round(t.counters.schaden), huellen: t.counters.huellen, kerne: t.counters.kerne, stufen: [t.levels.A, t.levels.B, t.levels.C], verkauft };
}

/** Nummer der Geschoss-Optik: Türme 1 bis 28, Helden ab 101. */

/** Turm, den eine Affengroßstadt spendiert. */
export const GRATIS_TURM = "T01";
export const DT = 1 / 60;
export const TICKS_PER_SECOND = 60;

export interface PlayerInfo {
  id: string; name: string; farbe: string;
  /** Koop: Türme, die dieser Spieler selbst freigeschaltet hat (12.2). Fehlt die Liste, ist alles erlaubt. */
  towers?: string[];
  /** Eingeschaltetes Affenwissen (Ids aus data/wissen.json). */
  wissen?: string[];
  /** Vorrat an Kräften (Id → Anzahl); in der Partie zählt er herunter. */
  kraefte?: Record<string, number>;
}
export interface PlayerState extends PlayerInfo {
  /** Was das Wissen bewirkt. */
  stand: WissenStand;
  /** Wissen, das nur beim ersten Kauf gilt und schon verbraucht ist. */
  erste?: string[];
  /** Gemeinsame Fähigkeiten aus dem Wissen: Tick, ab dem sie wieder bereit sind. */
  aktionBis?: Record<string, number>;
  /** Kräfte: Affen-Boost (Restzeit, Faktor), Reiche Ernte (Anteil, bisherige Einnahmen der Runde). */
  boostT?: number;
  boostF?: number;
  ernte?: number;
  ernteSumme?: number;
  kerne: number;
  verdient: number;
  ausgegeben: number;
  /** XP des verkauften Helden: Wird er neu gesetzt, macht er auf seiner Stufe weiter. */
  heldXp?: number;
  /** Hat die Partie verlassen: Sein Bereich gehört jetzt allen. */
  weg?: boolean;
  /** Kredit: Die Hälfte jeder Einnahme geht weg, bis er zurückgezahlt ist. */
  schulden?: number;
  /** Affengroßstadt: So viele Wurfpfeilaffen sind frei. */
  gutscheine?: number;
  /** Koop: false, solange der Spieler getrennt ist oder den Raum verlassen hat. */
  aktiv: boolean;
}

export type Phase = "bau" | "kampf" | "sieg" | "niederlage";

export type Command =
  | { c: "place"; p: string; tower: string; x: number; y: number }
  | { c: "upgrade"; p: string; id: number; path: PathId }
  | { c: "sell"; p: string; id: number }
  | { c: "target"; p: string; id: number; mode: TargetMode; x?: number; y?: number }
  /** nr 1: zweite Fähigkeit eines Helden. */
  | { c: "ability"; p: string; id: number; x?: number; y?: number; nr?: number }
  /** Held: nächste Stufe sofort mit Bananen kaufen. */
  | { c: "heldStufe"; p: string; id: number }
  | { c: "clear"; p: string; obstacle: string }
  /** Roter Knopf der Presse (Schrottplatz), einmal je Runde. */
  | { c: "presse"; p: string }
  | { c: "start"; p: string }
  | { c: "auto"; p: string; on: boolean }
  /** Koop: Mitspieler dürfen an diesem Turm helfen (Upgrades mit eigenem Geld, Zielmodus). */
  | { c: "share"; p: string; id: number; on: boolean }
  /** Koop: Kerne an einen Mitspieler senden (12.2). */
  | { c: "transfer"; p: string; to: string; n: number }
  /** Koop: herrenlosen Turm übernehmen (nur der Host, prüft der Raum). */
  | { c: "adopt"; p: string; id: number }
  | { c: "debug"; p: string; op: "kerne" | "runde" | "boss"; n?: number }
  /** Tutorial (17.1, Schritt 9): Fähigkeit dieses Turms vorab freischalten. */
  | { c: "geschenk"; p: string; id: number }
  /** Nach dem Sieg ohne letzte Runde weiterspielen. */
  | { c: "freispiel"; p: string }
  /** Sandkasten: n Ballons einer Art schicken, Runde n wählen oder das Feld leeren. */
  | { c: "sandkasten"; p: string; op: "ballon" | "runde" | "leeren"; unit?: string; n?: number; mods?: ModId[] }
  /** Bananen einsammeln (Teil 3), auch mehrere beim Wischen. Ungültige Ids werden still übergangen. */
  | { c: "collectPickups"; p: string; ids: number[] }
  /** Geldsack der Bank antippen; id = Plantage. */
  | { c: "collectBankSack"; p: string; id: number }
  /** Kraft einsetzen, je nach Art mit einem Ort. */
  | { c: "kraft"; p: string; kraft: string; x?: number; y?: number }
  /** Gemeinsame Fähigkeit aus dem Affenwissen. */
  | { c: "aktion"; p: string; id: string; x?: number; y?: number }
  /** Bananen in eine Bank einzahlen (Affenwissen). */
  | { c: "einzahlen"; p: string; id: number; n?: number };

/** Gehört dieser Turm zu den Opfergaben, wenn `t` zum Sonnentempel wird? */
export const imOpferkreis = (t: { id: number; x: number; y: number; owner: string }, o: { id: number; x: number; y: number; owner: string; def: { held?: unknown } }, kreis: number): boolean =>
  o.id !== t.id && o.owner === t.owner && !o.def.held && Math.hypot(o.x - t.x, o.y - t.y) <= kreis;

export type CommandResult = { ok: true; id?: number } | { ok: false; grund: string; text: string };

export type GameEvent =
  | { k: "spawn"; id: number; unit: string }
  | { k: "hit"; id: number; x: number; y: number; art: DamageType; amt: number; dx: number; dy: number }
  | { k: "pop"; id: number; unit: string; next: string | null; x: number; y: number; kerne: number; owner: string }
  | { k: "kill"; id: number; unit: string; x: number; y: number }
  | { k: "leak"; id: number; unit: string; leben: number }
  | { k: "immun"; id: number; x: number; y: number; art: DamageType }
  /** Panzer oder Schild eines Bosses gebrochen. */
  | { k: "schildBruch"; id: number; unit: string; x: number; y: number }
  /** Ein Boss wirkt auf seine Umgebung: Sturmstoß, Saugen, Störung, Überhitzung. */
  | { k: "bossPuls"; id: number; unit: string; x: number; y: number; r: number }
  /** Affengeld aus dieser Runde: goldene Ballons und besiegte Boss-Stufen (alle Spieler bekommen es). */
  | { k: "affengeld"; n: number }
  | { k: "heal"; id: number; x: number; y: number; from?: number }
  | { k: "freeze"; id: number; x: number; y: number }
  | { k: "shatter"; id: number; x: number; y: number; tower: number }
  | { k: "rust"; id: number; x: number; y: number }
  | { k: "push"; id: number; x: number; y: number; weite: number }
  | { k: "drop"; id: number; unit: string; x: number; y: number; n: number }
  | { k: "phase"; id: number; unit: string; phase: number; name: string; x: number; y: number }
  | { k: "bossIn"; id: number; unit: string }
  | { k: "bossDown"; id: number; unit: string; x: number; y: number }
  /** Große Boss-Fähigkeit kündigt sich an (15.3): diese Türme trifft es in `t` Sekunden. */
  | { k: "bossWarn"; id: number; unit: string; typ: string; towers: number[]; t: number }
  | { k: "stun"; tower: number; dauer: number; cause: string; from: number }
  | { k: "stunBlocked"; tower: number }
  | { k: "shot"; tower: number; angle: number }
  | { k: "zap"; tower: number; art: DamageType; pts: number[] }
  | { k: "arcs"; tower: number; art: DamageType; pts: number[] }
  | { k: "pulse"; tower: number; r: number; art: DamageType; x?: number; y?: number }
  | { k: "boom"; x: number; y: number; r: number; art: DamageType }
  | { k: "blast"; tower: number; x: number; y: number; r: number; art: DamageType }
  | { k: "kreisel"; tower: number; n: number; r: number; dauer: number }
  | { k: "zoneGone"; x: number; y: number }
  | { k: "place"; tower: number; typ: string; x: number; y: number; owner: string }
  | { k: "upgrade"; tower: number; path: PathId; stufe: number }
  | { k: "sell"; tower: number; typ: string; x: number; y: number; kerne: number; owner: string }
  | { k: "ability"; tower: number; name: string; x: number; y: number; nr?: number }
  /** Verwandelt (Fanclub): 1 Superaffe, 2 Plasmaaffe, 0 wieder der Alte. */
  | { k: "form"; tower: number; form: number }
  /** Der Sonnentempel hat einen Turm geopfert (`tower` ist der Tempel). */
  | { k: "opfer"; tower: number; typ: string; x: number; y: number }
  /** Schwarzes Loch am Herzbaum. */
  | { k: "loch"; tower: number; x: number; y: number; dauer: number }
  /** Turm hat den Ort gewechselt. */
  | { k: "wechsel"; tower: number; x: number; y: number; x2: number; y2: number }
  /** Nagelhaufen `id` fliegt vom Turm auf den Weg. */
  | { k: "haufen"; tower: number; id: number; x: number; y: number }
  /** Große Bombe fällt auf die Kartenmitte. */
  | { k: "bombe"; tower: number; x: number; y: number; dauer: number }
  /** Fallwind eines Hubschraubers. */
  | { k: "wind"; x: number; y: number; r: number }
  /** Bananen vom Handelsschiff oder von einer Harpune. */
  | { k: "geld"; tower: number; x: number; y: number; n: number }
  /** Nachschubkiste am Fallschirm. */
  | { k: "kiste"; tower: number; x: number; y: number; n: number; leben: number }
  /** Harpune zieht Zeppelin `id` herunter. */
  | { k: "harpune"; tower: number; id: number; x: number; y: number; dauer: number }
  /** Haftbombe klebt an Zeppelin `id`; Trank fliegt zu Turm `id`; Ranke packt Ballon `id`. */
  | { k: "haftbombe"; tower: number; id: number; x: number; y: number; dauer: number }
  | { k: "trank"; tower: number; id: number; x: number; y: number; dauer: number }
  | { k: "ranke"; tower: number; id: number; x: number; y: number; dauer: number }
  /** Ballon wird zu Gold bzw. schrumpft zu einem roten Ballon. */
  /** Unterstützung: neue Wachkanone oder Falle, Schaum, zuschnappende Falle, Übertakten, Biss, Stampfen, Sog, Schreddern, Auswurf, Fetzen. */
  | { k: "wache"; tower: number; id: number; x: number; y: number }
  | { k: "schaum"; tower: number; x: number; y: number }
  | { k: "schnapp"; tower: number; id: number; x: number; y: number }
  | { k: "takt"; tower: number; id: number; x: number; y: number; dauer: number }
  | { k: "biss"; tower: number; id: number; art: number; x: number; y: number }
  | { k: "stampfen"; tower: number; x: number; y: number; r: number }
  | { k: "sog"; tower: number; id: number; x: number; y: number }
  | { k: "schredder"; tower: number; x: number; y: number }
  | { k: "auswurf"; tower: number; id: number; x: number; y: number }
  | { k: "fetzen"; tower: number; x: number; y: number }
  /** Der Kredit ist zurückgezahlt. */
  | { k: "schuldenfrei"; owner: string }
  | { k: "gold"; id: number; x: number; y: number }
  | { k: "geschrumpft"; id: number; unit: string; x: number; y: number }
  /** Eine Flutwelle rollt über die ganze Karte. */
  | { k: "welle"; tower: number; dauer: number }
  /** Gesang des Meeraffen; Tentakel packen zu (Zielpunkte); Pfeil-Kombo des Himmelswächters. */
  | { k: "lied"; tower: number; x: number; y: number; r: number }
  | { k: "griff"; tower: number; pts: number[] }
  | { k: "kombo"; tower: number; art: string; stufe: number; x: number; y: number }
  /** Held ist aufgestiegen. */
  | { k: "heldStufe"; tower: number; stufe: number }
  | { k: "clearStart"; obstacle: string }
  | { k: "cleared"; obstacle: string }
  /** Die Presse fällt und trifft nach `dauer` Sekunden. */
  | { k: "presse"; x: number; y: number; dauer: number }
  | { k: "roundStart"; round: number }
  | { k: "roundEnd"; round: number }
  | { k: "portal"; id: number; x: number; y: number; x2: number; y2: number }
  | { k: "karte"; typ: MapEffectType; state: number }
  | { k: "kran"; id: number; x: number; y: number }
  | { k: "transfer"; from: string; to: string; n: number }
  | { k: "herrenlos"; owner: string; n: number }
  | { k: "adopt"; tower: number; owner: string }
  /** Kraft eingesetzt; `id`: Nummer des Objekts oder der Falle. */
  | { k: "kraft"; owner: string; kraft: string; x: number; y: number; dauer: number; id: number }
  /** Reiche Ernte zahlt am Rundenende aus; der Technikroboter hat eine Fähigkeit ausgelöst; der Manaschild hat Schaden geschluckt. */
  | { k: "ernteZahlt"; owner: string; n: number }
  | { k: "roboter"; id: number; x: number; y: number }
  | { k: "schild"; n: number }
  | { k: "sieg" }
  | { k: "niederlage" }
  /** Bananenplantage (Teil 3): Banane abgeworfen. */
  | { k: "banane"; id: number; tower: number; x: number; y: number; wert: number; kiste: number }
  /** Eingesammelt. art: 0 getippt, 1 Markt, 2 Fähigkeit; owner bekommt die Bananen, by hat gesammelt. */
  | { k: "ernte"; id: number; tower: number; x: number; y: number; wert: number; kiste: number; art: number; owner: string; by: string }
  /** Reife: 1 überreif, 2 faul, 3 verschwunden. */
  | { k: "reife"; id: number; tower: number; x: number; y: number; stufe: number }
  /** Bank: Geldsack bereit bzw. gutgeschrieben (auto = 1: von selbst beim Rundenstart). */
  | { k: "sack"; tower: number; x: number; y: number; n: number; owner: string }
  | { k: "bank"; tower: number; x: number; y: number; n: number; auto: number; owner: string; by: string };

export interface GameOptions {
  mapId: string;
  modeId: string;
  /** Spielart (data/spielarten.json); fehlt = Standard der Schwierigkeit. */
  artId?: string;
  /** Freispiel: Der Sieg ist schon da, es geht ohne Ende weiter (nur aus einem Spielstand). */
  frei?: boolean;
  runSeed: number;
  players: PlayerInfo[];
  /** Koop: Kerne an den Verursacher (Standard) oder gleichmäßig geteilt (5.4). */
  beute?: "verursacher" | "geteilt";
  /** Koop: Jeder baut nur in seinem Teil der Karte (Reihenfolge wie in `players`). */
  teilung?: Teilung;
  /** Solo aus einem Spielstand: heutiger Vorrat an Kräften. */
  vorrat?: Record<string, number>;
  /** Entwicklermenü erlauben (nur Solo mit ?debug=1). */
  debug?: boolean;
  /** Tutorial (17.1): erlaubt das Vorab-Geschenk einer Fähigkeit. */
  tutorial?: boolean;
}

/** Sandkasten: höchstens so viele Ballons auf einen Schlag. */
export const SAND_MENGE = 100;

const GRID = 2; // Zellgröße des Raumrasters (2 × 2 Zellen)
const GX0 = -2, GY0 = -2, GCOLS = 18, GROWS = 11;

export interface ZoneSpec {
  kind: number; x: number; y: number; r: number; dur: number; interval?: number; damage: number;
  art?: DamageType; owner?: string; tower?: number; stats?: TowerStats | null; hitAir?: boolean;
}

export class Game {
  readonly c: Content;
  readonly map: MapRuntime;
  /** Werte und Sonderregeln der Partie. Im Freispiel nach dem Sieg läuft sie ohne letzte Runde weiter. */
  mode: ModeDef;
  frei = false;
  /** Sandkasten: Die laufende „Runde“ sind nur Ballons auf Knopfdruck, sie zählt nicht. */
  private nurBallons = false;
  /** Aplatzolypse: wird zwischen zwei Runden aufgerufen, solange kein Ballon der neuen Runde da ist (Zwischenstand sichern). */
  onWechsel: (() => void) | null = null;
  /** Halbe Bananen: noch nicht ausgezahlter Bruchteil. */
  bananenRest = 0;
  readonly mapDiff: MapDifficultyDef;
  /** Phayze: Portal, aus dem neue Ballons kommen, solange er lebt. */
  riss: { path: string; dist: number; passed: string[] } | null = null;
  /** Affengeld dieser Runde, gutgeschrieben an ihrem Ende. */
  private affengeld = 0;
  readonly runSeed: number;
  readonly players: PlayerState[];
  readonly beute: "verursacher" | "geteilt";
  readonly teilung: Teilung;
  lives: number;
  readonly baseLives: number;
  round = 1;
  phase: Phase = "bau";
  plan: RoundPlan | null = null;
  spawnIdx = 0;
  roundTime = 0;
  tickCount = 0;
  autoStart = false;
  autoStartT = 0;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  zones: Zone[] = [];
  /** Bananen am Boden (Teil 3); `pickupVersion` steigt bei jeder Änderung an Bananen oder Geldsäcken. */
  pickups: Pickup[] = [];
  pickupVersion = 0;
  nextPickupId = 1;
  towers: Tower[] = [];
  removed = new Set<string>();
  /** Runde, in der die Presse zuletzt gedrückt wurde. */
  presseRunde = 0;
  clearing: { id: string; t: number; owner: string }[] = [];
  events: GameEvent[] = [];
  /** Erhöht sich bei jeder Turmänderung (für Snapshots). */
  towerVersion = 0;
  rng: Rng;
  /** Alle Getarnten überall sichtbar (Scan). */
  revealAllT = 0;
  buffDirty = true;
  /** Aufgestellte Kräfte (Bananenbauer, Technikroboter, Ponton, See). */
  objekte: Objekt[] = [];
  nextObjektId = 1;
  /** Zeitstopp: Restzeit und Tempo der Bosse währenddessen. */
  zeitT = 0;
  zeitBoss = 0.5;
  /** Manaschild (Affenwissen): So viele Leben fängt er noch ab. */
  schild = 0;
  schildMax = 0;
  schildT = 0;
  /** Big Bloon Sabotage: So viel Hülle fehlt jedem Luftschiff. */
  private sabotage = 0;
  /** Round-Robin-Zähler je Weiche (8.4.5). */
  branchCounter = new Map<string, number>();
  /** Kartenregeln (10.3). */
  readonly fx = new MapFxState();
  private scheduled: { at: number; run: () => void }[] = [];
  private enemyPool: Enemy[] = [];
  private projPool: Projectile[] = [];
  private zonePool: Zone[] = [];
  private enemyMap = new Map<number, Enemy>();
  private nextEnemyId = 1;
  private nextProjId = 1;
  private nextZoneId = 1;
  nextTowerId = 1;
  private gridStart = new Int32Array(GCOLS * GROWS + 1);
  private gridItems = new Int32Array(4096);
  private gridCell = new Int32Array(4096);
  private loot = 0;
  readonly stats: MatchStats = newStats();
  /** Entwicklermenü (11.6): Debug-Befehle nur mit dieser Option (nie im Koop). */
  readonly debug: boolean;
  /** Tutorial-Partie (17.1). */
  readonly tutorial: boolean;

  constructor(c: Content, o: GameOptions) {
    this.c = c;
    if (!c.map.has(o.mapId)) throw new Error("Unbekannte Karte " + o.mapId);
    this.mode = partieModus(c, o.modeId, o.artId);
    const mapDef = partieKarte(c, o.mapId, this.mode), sand = this.mode.sandkasten;
    this.map = new MapRuntime(mapDef);
    this.mapDiff = c.mapDifficulty.get(mapDef.schwierigkeit)!;
    if (o.frei) { this.frei = true; this.mode = freispielModus(this.mode); }
    this.round = this.mode.startRunde ?? 1;
    this.runSeed = o.runSeed >>> 0;
    const hilfen = hilfenErlaubt(this.mode) && !o.tutorial;
    this.players = o.players.map((p) => {
      const stand = standFuer(p, hilfen), mehr = this.mode.keineHilfen ? 0 : Math.floor(stand.regel("startgeld") * Math.min(1, this.mode.extraFaktor ?? 1));
      return {
        ...p, towers: p.towers ? p.towers.slice() : undefined, wissen: stand.leer ? undefined : [...stand.ids], kraefte: hilfen && p.kraefte ? { ...p.kraefte } : undefined, stand,
        kerne: sand ? ENDLOS : startBananen(this.mode, o.players.length) + mehr, verdient: 0, ausgegeben: 0, aktiv: true,
      };
    });
    this.schild = this.schildMax = sand ? 0 : Math.max(0, ...this.players.map((p) => p.stand.regel("schild")));
    this.sabotage = Math.max(0, ...this.players.map((p) => p.stand.regel("sabotage")));
    this.beute = o.beute || "verursacher";
    this.teilung = teilungFuer(o.teilung, o.players.length);
    this.debug = !!o.debug;
    this.tutorial = !!o.tutorial;
    this.lives = this.baseLives = sand ? ENDLOS : this.mode.leben;
    this.rng = new Rng(hashSeed(mapDef.id, this.mode.id, this.runSeed, "kampf", 0));
    this.rundenHindernisse(false);
  }

  /** Hindernisse mit Runde (Tannenhof): Ist ihre Runde an der Reihe, sind sie weg und der Platz ist frei. */
  rundenHindernisse(melde = true): void {
    for (const o of this.map.def.hindernisse) {
      if (!o.runde || o.runde > this.round || this.removed.has(o.id)) continue;
      this.removed.add(o.id);
      this.towerVersion++;
      if (melde) this.events.push({ k: "cleared", obstacle: o.id });
    }
  }

  /** Höchstes Herzbaum-Leben. */
  get maxLives(): number { return this.baseLives; }

  // ---------------- Abfragen ----------------

  player(id: string): PlayerState | undefined { return this.players.find((p) => p.id === id); }
  towerById(id: number): Tower | null { for (const t of this.towers) if (t.id === id) return t; return null; }
  enemyById(id: number): Enemy | null { const e = this.enemyMap.get(id); return e && e.alive ? e : null; }
  speedOf(e: Enemy): number { return speedOf(e); }

  previewFor(r: number): RoundPreview | null {
    if (r > this.mode.runden) return null;
    return generateRound(this.c, this.waveCtx(), r).preview;
  }

  private waveCtx() {
    return { map: this.map.def, mode: this.mode };
  }

  /** Preis an einer Stelle: Affendörfer geben Rabatt, eine Großstadt spendiert Wurfpfeilaffen. */
  priceAt(def: TowerDef, x: number, y: number, player?: string): number {
    return this.preisAn(def, x, y, player ? this.player(player) : undefined).preis;
  }
  /** Preis samt dem Wissen, das nur beim ersten Kauf gilt. */
  private preisAn(def: TowerDef, x: number, y: number, p?: PlayerState): WissenPreis {
    if (p && def.id === GRATIS_TURM && p.gutscheine) return { preis: 0, erste: [] };
    const { preis: base, erste } = p ? p.stand.preis(towerPrice(def, this.mode), def, p.erste ?? []) : { preis: towerPrice(def, this.mode), erste: [] };
    const d = rabattAn(this, x, y, 0);
    return { preis: d > 0 ? round5(base * (1 - d)) : base, erste };
  }

  upgradeCost(t: Tower, path: PathId, stufe: number): number {
    return this.stufenPreisAn(t, path, stufe).preis;
  }
  private stufenPreisAn(t: Tower, path: PathId, stufe: number): WissenPreis {
    if (stufe <= t.buffGratis) return { preis: 0, erste: [] };
    const roh = upgradePrice(this.c, t.def, path, stufe, this.mode), p = t.wissen.leer ? undefined : this.player(t.owner);
    const { preis, erste } = t.wissen.leer ? { preis: roh, erste: [] } : t.wissen.preis(roh, t.def, p?.erste ?? [], path, stufe);
    // Come On Everybody!: Sind alle Primäraffen auf Stufe 3 oder 4, ist alles für sie billiger
    const g = p && t.def.kategorie === "Primär" && !t.def.held ? t.wissen.regel("gemeinsam") : 0, base = g && primaerLage(this, p!.id) === "reif" ? round5(preis * (1 - g)) : preis;
    const d = rabattAn(this, t.x, t.y, stufe);
    return { preis: d > 0 ? round5(base * (1 - d)) : base, erste };
  }

  sellFor(t: Tower): number { return Math.floor(sellValue(t.invested, this.mode) * (1 + t.buffSell + Number(t.stats.spezial.get("sammlung")?.verkauf ?? 0) + t.wissen.verkauf(t.def)) * (this.boss?.def.id === "lych" ? LYCH_VERKAUF : 1)); }

  /** Der lebende Boss des Boss-Kampfs. */
  get boss(): Enemy | null { for (const e of this.enemies) if (e.alive && e.boss) return e; return null; }

  obstaclePrice(base: number): number { return round5(base * this.mode.kostenFaktor); }

  /** Geteilte Karte: Darf dieser Spieler hier bauen? */
  bereichFrei(p: PlayerState, x: number, y: number): boolean {
    const i = bereichVon(this.teilung, this.players.length, x, y), wem = this.players[i];
    return !wem || wem === p || !!wem.weg;
  }

  /** Alles, was Platz wegnimmt oder den Untergrund ändert: Türme und aufgestellte Kräfte. */
  belegt(ohne?: Tower): Blocker[] {
    const t: Blocker[] = ohne ? this.towers.filter((o) => o !== ohne) : this.towers;
    return this.objekte.length ? [...t, ...objektBlocker(this.objekte)] : t;
  }
  /** Steht hier Wasser, auch in einem Tragbaren See? */
  imWasser(x: number, y: number): boolean { return this.map.isWater(x, y) || this.objekte.some((o) => o.art === "see" && Math.hypot(o.x - x, o.y - y) < o.r); }
  objekteGeaendert(): void { this.towerVersion++; }
  wissenVon(owner: string): WissenStand { return this.player(owner)?.stand ?? OHNE_WISSEN; }

  placementReason(towerId: string, x: number, y: number, player?: string): PlaceReason | null {
    const def = this.c.tower.get(towerId);
    if (!def) return "rand";
    const r = this.map.checkPlacement(def, x, y, this.belegt(), this.removed);
    if (r) return r;
    if (player) {
      if (def.maxProSpieler && anzahlVon(this, def.id, player) >= def.maxProSpieler) return "max";
      if (def.held && heldVon(this, player)) return "held";
      const p = this.player(player);
      if (p && !this.bereichFrei(p, x, y)) return "bereich";
      if (!p || p.kerne < this.priceAt(def, x, y, player)) return "kerne";
    }
    return null;
  }

  // ---------------- Befehle ----------------

  command(cmd: Command): CommandResult {
    const p = this.player(cmd.p);
    if (!p) return fail("spieler", fehler("spieler"));
    // Einsammeln schlägt nie fehl: Zu spät oder doppelt getippt ist kein Fehler (Kapitel 5)
    if ((cmd.c === "collectPickups" || cmd.c === "collectBankSack") && (this.phase === "sieg" || this.phase === "niederlage")) return { ok: true };
    if (cmd.c === "freispiel") return this.freispiel();
    if (this.phase === "sieg" || this.phase === "niederlage") return fail("ende", fehler("ende"));
    switch (cmd.c) {
      case "place": {
        const def = this.c.tower.get(cmd.tower);
        if (!def) return fail("turm", fehler("turmUnbekannt"));
        if (p.towers && !p.towers.includes(def.id) && !p.stand.erlaubt(def.id)) return fail("gesperrt", fehler("turmGesperrt"));
        if (!turmErlaubt(this.mode, def)) return fail("modus", fehler("turmModus"));
        if (def.maxProSpieler && anzahlVon(this, def.id, p.id) >= def.maxProSpieler) return fail("max", TEXTS.platzieren.lang.max);
        if (def.held && heldVon(this, p.id)) return fail("held", TEXTS.platzieren.lang.held);
        if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) return fail("ort", fehler("ort"));
        const x = genau(cmd.x), y = genau(cmd.y);
        const reason = this.map.checkPlacement(def, x, y, this.belegt(), this.removed) ?? (this.bereichFrei(p, x, y) ? null : "bereich");
        if (reason) return fail(reason, TEXTS.platzieren.lang[reason]);
        const { preis: price, erste } = this.preisAn(def, x, y, p);
        if (p.kerne < price) return fail("kerne", fehler("kerneFehlen", { n: price - p.kerne }));
        if (erste.length) p.erste = [...(p.erste ?? []), ...erste];
        else if (!price && p.gutscheine) p.gutscheine--;
        const t = new Tower();
        t.id = this.nextTowerId++;
        t.def = def;
        t.x = x; t.y = y;
        t.r = FOOTPRINT[def.fussabdruck];
        t.owner = p.id;
        t.placer = p.id;
        t.invested = price;
        t.wissen = p.stand;
        t.stats = turmWerte(t);
        t.target = targetModesFor(t)[0] || "erster";
        [t.aimX, t.aimY] = standardZiel(this, t);
        if (t.target === "manuell") t.aim = Math.atan2(t.aimY - t.y, t.aimX - t.x);
        t.placedTick = this.tickCount;
        t.cooldown = 0.25;
        applyMapBonus(this, t);
        initFarm(this, t);
        const start = def.held ? p.stand.regel("heldStart") : 0;
        if (start && !p.heldXp) setzeHeldXp(this, t, heldXpBis(this.c.heldenRegeln, start), true);
        if (def.held && p.heldXp) {
          // Wieder aufgestellt: gleiche Stufe, die Fähigkeiten laden erst auf
          setzeHeldXp(this, t, p.heldXp, true);
          t.abilityCd = faehigkeitVon(t, 0)!.abklingzeit; t.abilityCd2 = faehigkeitVon(t, 1)!.abklingzeit;
        }
        this.towers.push(t);
        this.spend(p, price);
        this.stats.gebaut[def.id] = (this.stats.gebaut[def.id] || 0) + 1;
        this.towersChanged();
        this.events.push({ k: "place", tower: t.id, typ: def.id, x, y, owner: p.id });
        return { ok: true, id: t.id };
      }
      case "upgrade": {
        const t = this.towerById(cmd.id);
        if (!t) return fail("turm", fehler("turmWeg"));
        if (t.def.held) return fail("held", fehler("heldLerntSelbst"));
        const helper = t.owner !== p.id;
        if (helper && !(t.shared && t.owner)) return fail("besitz", fehler(t.owner ? "nichtDeinTurmHilfe" : "herrenlos"));
        const can = canUpgradePath(t.levels, cmd.path);
        if (!can.ok) return fail(can.grund!, fehler(can.grund === "max" ? "pfadVoll" : "pfadGesperrt"));
        const stufe = t.levels[cmd.path] + 1;
        const { preis: price, erste } = this.stufenPreisAn(t, cmd.path, stufe);
        if (p.kerne < price) return fail("kerne", fehler("kerneFehlen", { n: price - p.kerne }));
        if (erste.length) { const b = this.player(t.owner); if (b) b.erste = [...(b.erste ?? []), ...erste]; }
        const hadAbility = t.abilityUnlocked;
        const kreis = t.range;
        t.levels = { ...t.levels, [cmd.path]: stufe };
        t.invested += price;
        t.stats = turmWerte(t);
        if (cmd.path === "A" && stufe >= 4 && t.stats.spezial.has("opfer")) this.opfere(t, kreis);
        if (cmd.path === "C" && t.stats.spezial.has("metropole")) for (const o of plantagenFuer(this, t)) {
          t.metropole += o.invested;
          this.entferne(o);
          this.events.push({ k: "opfer", tower: t.id, typ: o.def.id, x: o.x, y: o.y });
        }
        setzeWerte(t);
        if (t.abilityStats && t.abilityT > 0) t.abilityStats = turmWerte(t, (faehigkeitVon(t, 0)?.wirkung.effekte as never) || []);
        if (!targetModesFor(t).includes(t.target)) t.target = targetModesFor(t)[0] || "erster";
        if (!hadAbility && t.abilityUnlocked) t.abilityCd = 0;
        farmUpgraded(this, t);
        this.spend(p, price);
        this.stats.upgrades++;
        if (helper) this.contrib(p.id).geholfen++;
        this.towersChanged();
        this.events.push({ k: "upgrade", tower: t.id, path: cmd.path, stufe });
        return { ok: true };
      }
      case "sell": {
        const i = this.towers.findIndex((x) => x.id === cmd.id);
        if (i < 0) return fail("turm", fehler("turmWeg"));
        const t = this.towers[i];
        if (t.owner !== p.id) return fail("besitz", fehler("nichtDeinTurm"));
        if (this.mode.keinVerkauf) return fail("modus", fehler("keinVerkauf"));
        const value = this.sellFor(t);
        if (t.def.held) p.heldXp = t.heldXp;
        this.entferne(t);
        if (!this.mode.sandkasten) p.kerne += value;
        this.stats.verkauft++;
        this.towersChanged();
        this.events.push({ k: "sell", tower: t.id, typ: t.def.id, x: t.x, y: t.y, kerne: value, owner: p.id });
        return { ok: true };
      }
      case "target": {
        const t = this.towerById(cmd.id);
        if (!t) return fail("turm", fehler("turmWeg"));
        if (t.owner !== p.id && !(t.shared && t.owner)) return fail("besitz", fehler("nichtDeinTurm"));
        if (!targetModesFor(t).includes(cmd.mode)) return fail("modus", fehler("zielmodus"));
        t.target = cmd.mode;
        this.buffDirty = true;
        if (cmd.mode === "manuell" && Number.isFinite(cmd.x) && Number.isFinite(cmd.y)) { t.aimX = cmd.x!; t.aimY = cmd.y!; }
        this.towerVersion++;
        return { ok: true };
      }
      case "ability": {
        const t = this.towerById(cmd.id);
        if (!t) return fail("turm", fehler("turmWeg"));
        if (t.owner !== p.id) return fail("besitz", fehler("faehigkeitBesitzer"));
        const nr = cmd.nr === 1 && t.def.held ? 1 : 0, f = faehigkeitVon(t, nr);
        if (!f || !faehigkeitFrei(t, nr)) return fail("gesperrt", fehler(t.def.held ? "heldGesperrt" : "faehigkeitGesperrt"));
        if ((nr ? t.abilityCd2 : t.abilityCd) > 0) return fail("abklingen", fehler("faehigkeitLaedt"));
        if (f.wirkung.nurInRunde && this.phase !== "kampf") return fail("phase", fehler("nurInRunde"));
        if (f.zielpunkt && (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.y))) return fail("ziel", fehler("zielpunkt"));
        if (f.wirkung.typ === "uebertakten" && !turmBei(this, cmd.x!, cmd.y!)) return fail("ziel", fehler("turmWaehlen"));
        if (f.wirkung.typ === "wechsel") {
          const x = genau(cmd.x!), y = genau(cmd.y!);
          if (Math.hypot(x - t.x, y - t.y) > Number(f.wirkung.radius ?? 6) + 0.3) return fail("ort", fehler("zuWeit"));
          const grund = this.map.checkPlacement(t.def, x, y, this.belegt(t), this.removed) ?? (this.bereichFrei(p, x, y) ? null : "bereich");
          if (grund) return fail(grund, TEXTS.platzieren.lang[grund]);
          activate(this, t, x, y, nr);
        } else activate(this, t, cmd.x, cmd.y, nr);
        this.stats.faehigkeiten++;
        return { ok: true };
      }
      case "heldStufe": {
        const t = this.towerById(cmd.id);
        if (!t || !t.def.held) return fail("turm", fehler("turmWeg"));
        if (t.owner !== p.id) return fail("besitz", fehler("nichtDeinTurm"));
        const r = this.c.heldenRegeln, price = heldStufenPreis(r, t.heldStufe, t.heldXp, this.mode, t.wissen.regel("heldStufe"));
        if (price === null) return fail("max", fehler("pfadVoll"));
        if (p.kerne < price) return fail("kerne", fehler("kerneFehlen", { n: price - p.kerne }));
        this.spend(p, price);
        setzeHeldXp(this, t, heldXpBis(r, t.heldStufe + 1));
        return { ok: true };
      }
      case "clear": {
        const o = this.map.def.hindernisse.find((x) => x.id === cmd.obstacle);
        if (!o || this.removed.has(o.id) || this.clearing.some((x) => x.id === o.id)) return fail("hindernis", fehler("hindernisWeg"));
        if (o.runde) return fail("hindernis", fehler("hindernisRunde", { n: o.runde }));
        const price = this.obstaclePrice(o.preis);
        if (p.kerne < price) return fail("kerne", fehler("kerneFehlen", { n: price - p.kerne }));
        this.spend(p, price);
        this.stats.hindernisse++;
        this.clearing.push({ id: o.id, t: 1.5, owner: p.id });
        this.events.push({ k: "clearStart", obstacle: o.id });
        return { ok: true };
      }
      case "presse": return druecke(this, p);
      case "start": {
        if (this.phase !== "bau") return fail("laeuft", fehler("rundeLaeuft"));
        this.startRound();
        return { ok: true };
      }
      case "sandkasten": {
        if (!this.mode.sandkasten) return fail("modus", fehler("nichtErlaubt"));
        return this.sandkasten(cmd);
      }
      case "auto": {
        this.autoStart = !!cmd.on;
        this.autoStartT = this.autoStart && this.phase === "bau" && this.round > 1 ? this.c.balance.autoStartCountdown : 0;
        return { ok: true };
      }
      case "share": {
        const t = this.towerById(cmd.id);
        if (!t) return fail("turm", fehler("turmWeg"));
        if (t.owner !== p.id) return fail("besitz", fehler("hilfeBesitzer"));
        t.shared = !!cmd.on;
        this.towerVersion++;
        return { ok: true };
      }
      case "transfer": {
        const to = this.player(cmd.to);
        if (!to || to.id === p.id) return fail("empfaenger", fehler("empfaenger"));
        if (this.mode.geteilt || this.mode.sandkasten) return fail("modus", fehler("keinSenden"));
        const n = Math.floor(Number(cmd.n));
        if (!Number.isFinite(n) || n <= 0) return fail("betrag", fehler("betrag"));
        if (n > p.kerne) return fail("kerne", fehler("kerneZuWenig"));
        p.kerne -= n;
        to.kerne += n;
        this.contrib(p.id).gesendet += n;
        this.contrib(to.id).erhalten += n;
        this.events.push({ k: "transfer", from: p.id, to: to.id, n });
        return { ok: true };
      }
      case "adopt": {
        const t = this.towerById(cmd.id);
        if (!t) return fail("turm", fehler("turmWeg"));
        if (t.owner) return fail("besitz", fehler("hatBesitzer"));
        if (t.def.maxProSpieler && anzahlVon(this, t.def.id, p.id) >= t.def.maxProSpieler) return fail("max", TEXTS.platzieren.lang.max);
        if (t.def.held && heldVon(this, p.id)) return fail("held", TEXTS.platzieren.lang.held);
        t.owner = p.id;
        t.shared = false;
        t.wissen = p.stand; t.wissenLage = "";
        setzeWerte(t);
        this.towersChanged();
        this.events.push({ k: "adopt", tower: t.id, owner: p.id });
        return { ok: true };
      }
      case "debug": {
        if (!this.debug) return fail("debug", fehler("nichtErlaubt"));
        return this.debugCommand(p, cmd.op, cmd.n);
      }
      case "geschenk": {
        if (!this.tutorial) return fail("tutorial", fehler("nichtErlaubt"));
        const t = this.towers.find((x) => x.id === cmd.id);
        if (!t || t.owner !== p.id) return fail("turm", fehler("turmWeg"));
        if (!t.abilityUnlocked) { t.abilityGift = true; t.abilityCd = 0; this.towerVersion++; }
        return { ok: true, id: t.id };
      }
      case "collectPickups": {
        collectPickups(this, p.id, cmd.ids);
        return { ok: true };
      }
      case "collectBankSack": {
        const t = this.towerById(cmd.id);
        if (t) leereSack(this, t, p.id);
        return { ok: true };
      }
      case "kraft": return setzeKraftEin(this, p, cmd.kraft, cmd.x, cmd.y);
      case "aktion": {
        const r = loeseAktionAus(this, p, cmd.id, cmd.x, cmd.y);
        if (r.ok) this.stats.faehigkeiten++;
        return r;
      }
      case "einzahlen": {
        const t = this.towerById(cmd.id);
        if (!t || t.owner !== p.id || !t.farm) return fail("turm", fehler("turmWeg"));
        if (!p.stand.regel("einzahlen") || t.levels.B < EINZAHLEN_AB) return fail("gesperrt", fehler("nichtErlaubt"));
        const n = zahleEin(this, t, p.kerne, cmd.n);
        if (n <= 0) return fail("voll", fehler("bankVoll"));
        p.kerne -= n;
        return { ok: true };
      }
    }
  }

  /** Nimmt einen Turm vom Feld (Verkauf, Opfer). Seine Minen und Nägel verschwinden mit ihm. */
  private entferne(t: Tower): void {
    farmSold(this, t);
    if (t.s.typ === "sauger") lassAlle(this, t);
    this.towers.splice(this.towers.indexOf(t), 1);
    for (const z of this.zones) if (z.tower === t.id && (z.mine || z.kind === ZK.tuempel || z.kind === ZK.falle)) z.alive = false;
    this.stats.archiv.push(towerRecord(t, true));
  }

  /** Sonnentempel: Alle eigenen Türme im Kreis (außer Helden) gehen in ihm auf; ihr Wert zählt je Gruppe. */
  private opfere(t: Tower, kreis: number): void {
    t.opfer ??= [0, 0, 0, 0];
    for (const o of this.towers.filter((x) => imOpferkreis(t, x, kreis))) {
      t.opfer[OPFER_GRUPPEN.indexOf(o.def.kategorie)] += o.invested;
      this.entferne(o);
      this.events.push({ k: "opfer", tower: t.id, typ: o.def.id, x: o.x, y: o.y });
    }
  }

  private spend(p: PlayerState, n: number): void { if (!this.mode.sandkasten) p.kerne -= n; p.ausgegeben += n; }

  /** Nach dem Sieg ohne Ziel weiterspielen. Der Sieg bleibt gewonnen. */
  private freispiel(): CommandResult {
    if (this.phase !== "sieg" || this.mode.boss) return fail("phase", fehler("nichtErlaubt"));
    this.frei = true;
    this.mode = freispielModus(this.mode);
    this.naechsteRunde();
    return { ok: true };
  }

  /** Sandkasten: Ballons auf Knopfdruck, Runde wählen, Feld leeren. */
  private sandkasten(cmd: Extract<Command, { c: "sandkasten" }>): CommandResult {
    if (cmd.op === "leeren") {
      for (const e of this.enemies) { e.alive = false; this.enemyMap.delete(e.id); }
      this.enemies.length = 0;
      if (this.plan) this.spawnIdx = this.plan.spawns.length;
      return { ok: true };
    }
    if (cmd.op === "runde") {
      if (this.phase !== "bau") return fail("laeuft", fehler("rundeLaeuft"));
      const n = Math.floor(Number(cmd.n));
      if (!(n >= 1 && n <= this.mode.runden)) return fail("runde", fehler("nichtErlaubt"));
      this.round = n;
      this.rundenHindernisse();
      return { ok: true };
    }
    const def = this.c.units.get(cmd.unit ?? ""), n = Math.max(1, Math.min(SAND_MENGE, Math.floor(Number(cmd.n ?? 1)) || 1));
    if (!def) return fail("ballon", fehler("nichtErlaubt"));
    const kann = this.c.enemy.get(def.id)?.varianten ?? [], mods = (cmd.mods ?? []).filter((m, i, l) => kann.includes(m) && l.indexOf(m) === i);
    if (this.phase === "bau") {
      this.nurBallons = true;
      this.beginne({ round: this.round, duration: 0, spawns: [], preview: this.previewFor(this.round)! });
    }
    const plan = this.plan!, rest = plan.spawns.slice(this.spawnIdx), wege = spawnPaths(this.map.def), schritt = Math.max(0.12, 0.35 / def.tempo);
    // Neue Ballons hängen sich an die wartenden an, damit sie nicht übereinander liegen
    const ab = this.nurBallons && rest.length ? rest[rest.length - 1].t + schritt : this.roundTime;
    for (let i = 0; i < n; i++) rest.push({ t: ab + i * schritt, unit: def.id, kind: def.kind, mods: mods.slice(), path: wege[(this.spawnIdx + rest.length) % wege.length] });
    plan.spawns.splice(this.spawnIdx, plan.spawns.length, ...rest.sort((a, b) => a.t - b.t));
    return { ok: true };
  }

  /** Beiträge eines Spielers für die Koop-Statistik (16.3). */
  contrib(id: string): { geholfen: number; gesendet: number; erhalten: number } {
    let b = this.stats.beitrag[id];
    if (!b) { b = { geholfen: 0, gesendet: 0, erhalten: 0 }; this.stats.beitrag[id] = b; }
    return b;
  }

  /** Koop: Spieler ist getrennt (false) oder wieder da (true). */
  setActive(id: string, on: boolean): void { const p = this.player(id); if (p) p.aktiv = on; }

  /**
   * Koop (3.2): Nach 120 s ohne Verbindung werden die Türme eines Spielers herrenlos.
   * Sie arbeiten weiter; ihre Beute geht an die verbundenen Spieler, der Host kann sie übernehmen.
   */
  freezePlayer(id: string): number {
    let n = 0;
    for (const t of this.towers) if (t.owner === id) { t.owner = ""; t.shared = false; n++; }
    this.setActive(id, false);
    const p = this.player(id);
    if (p) p.weg = true;
    if (n) { this.towersChanged(); this.events.push({ k: "herrenlos", owner: id, n }); }
    return n;
  }

  /** Entwicklermenü (11.6): Kerne, Runde überspringen, Boss sofort. */
  private debugCommand(p: PlayerState, op: "kerne" | "runde" | "boss", n?: number): CommandResult {
    if (op === "kerne") { const add = Math.max(0, Math.min(1e6, Math.floor(n ?? 1000))); p.kerne += add; p.verdient += add; return { ok: true }; }
    if (op === "runde") {
      if (this.phase === "bau") { if (this.round < this.mode.runden) { this.round++; this.events.push({ k: "roundEnd", round: this.round - 1 }); this.rundenHindernisse(); } return { ok: true }; }
      for (const e of this.enemies) { e.alive = false; this.enemyMap.delete(e.id); }
      this.enemies.length = 0;
      if (this.plan) this.spawnIdx = this.plan.spawns.length;
      return { ok: true };
    }
    const def = this.c.units.get(this.c.bosses[Math.max(1, Math.min(this.c.bosses.length, Math.floor(n ?? 1))) - 1].id);
    if (!def) return fail("boss", fehler("bossUnbekannt"));
    if (this.phase === "bau") this.startRound();
    const e = this.makeEnemy(def, [], spawnPaths(this.map.def)[0], 0);
    this.events.push({ k: "spawn", id: e.id, unit: def.id }, { k: "bossIn", id: e.id, unit: def.id });
    return { ok: true };
  }

  /** Bananen fürs Platzen. Bruchteile (späte Runden, halbe Bananen) sammeln sich, ausgezahlt werden ganze Bananen. */
  payPlatzen(owner: string, n: number, tower: Tower | null): number {
    this.bananenRest += n * (this.mode.platzFaktor ?? 1);
    n = Math.floor(this.bananenRest + 1e-9);
    if (n <= 0) return 0;
    this.bananenRest = Math.max(0, this.bananenRest - n);
    this.pay(owner, n, tower);
    return n;
  }

  verdieneAffengeld(n: number): void { if (!this.mode.sandkasten) this.affengeld += n; }
  verdieneBoss(b: BossZustand): void { if (this.mode.boss) this.verdieneAffengeld(bossLohn(b.elite, b.stufe)); }
  private zahleAffengeld(): void {
    if (this.affengeld) { this.stats.affengeld = (this.stats.affengeld ?? 0) + this.affengeld; this.events.push({ k: "affengeld", n: this.affengeld }); }
    this.affengeld = 0;
  }

  /** Zahlt Kerne aus: an den Verursacher oder gleichmäßig geteilt (Koop-Option). */
  pay(owner: string, n: number, tower: Tower | null): void {
    if (this.mode.sandkasten) return;
    if (tower) tower.counters.kerne += n;
    if (this.beute === "geteilt" && this.players.length > 1) {
      const each = Math.floor(n / this.players.length);
      let rest = n - each * this.players.length;
      for (const p of this.players) this.einnahme(p, each);
      while (rest-- > 0) { const p = this.players[this.loot++ % this.players.length]; p.kerne++; p.verdient++; }
      return;
    }
    const p = this.player(owner);
    if (!p) {
      // Herrenloser Turm: gleichmäßig an die verbundenen Spieler
      const act = this.players.filter((x) => x.aktiv);
      const to = act.length ? act : this.players;
      const each = Math.floor(n / to.length);
      let rest = n - each * to.length;
      for (const q of to) this.einnahme(q, each);
      while (rest-- > 0) { const q = to[this.loot++ % to.length]; q.kerne++; q.verdient++; }
      return;
    }
    this.einnahme(p, n);
  }

  /** Einnahme eines Spielers; läuft ein Kredit, geht die Hälfte an die Bank zurück. */
  einnahme(p: PlayerState, n: number): void {
    if (this.mode.sandkasten) return;
    p.verdient += n;
    if (p.ernte) p.ernteSumme = (p.ernteSumme ?? 0) + n;
    if (p.schulden) {
      const ab = Math.min(p.schulden, Math.ceil(n * (0.5 + p.stand.regel("kreditrate"))));
      p.schulden -= ab;
      n -= ab;
      if (!p.schulden) this.events.push({ k: "schuldenfrei", owner: p.id });
    }
    p.kerne += n;
  }

  /** Heilt den Herzbaum (nie über das Maximum). */
  heal(n: number): number {
    const before = this.lives;
    this.lives = Math.min(this.maxLives, this.lives + Math.max(0, n));
    this.stats.geheilt += this.lives - before;
    return this.lives - before;
  }

  /** Turmwerte haben sich von außen geändert (Wetter der Karte): Snapshot neu schicken. */
  markTowersChanged(): void { this.towerVersion++; }

  towersChanged(): void {
    this.towerVersion++;
    this.stats.meiste = Math.max(this.stats.meiste ?? 0, this.towers.length);
    this.buffDirty = true;
    lageNeu(this);
    if (this.lives > this.maxLives) this.lives = this.maxLives;
  }

  private startRound(): void {
    dorfRundenstart(this);
    this.nurBallons = false;
    const plan = generateRound(this.c, this.waveCtx(), this.round);
    if (goldRunde(this.mode, this.map.def.id, this.runSeed, this.round)) {
      const wege = spawnPaths(this.map.def), t = plan.duration * 0.35 + 1;
      plan.spawns.push({ t, unit: "gold", kind: "ballon", mods: [], path: wege[this.round % wege.length] });
      plan.spawns.sort((a, b) => a.t - b.t);
    }
    this.beginne(plan);
    vorbereitung(this);
    this.events.push({ k: "roundStart", round: this.round });
  }

  private beginne(plan: RoundPlan): void {
    this.plan = plan;
    this.spawnIdx = 0;
    this.roundTime = 0;
    this.phase = "kampf";
    this.autoStartT = 0;
    this.rng = new Rng(hashSeed(this.map.def.id, this.mode.id, this.runSeed, "kampf", this.round));
  }

  /** Plant eine Wirkung in `delay` Sekunden Spielzeit. */
  schedule(delay: number, run: () => void): void {
    if (delay <= 0) { run(); return; }
    this.scheduled.push({ at: this.tickCount + Math.round(delay * TICKS_PER_SECOND), run });
  }

  // ---------------- Tick ----------------

  tick(): void {
    this.tickCount++;
    const dt = DT;
    for (let i = this.clearing.length - 1; i >= 0; i--) {
      const cl = this.clearing[i];
      cl.t -= dt;
      if (cl.t <= 0) { this.removed.add(cl.id); this.clearing.splice(i, 1); this.towerVersion++; this.events.push({ k: "cleared", obstacle: cl.id }); }
    }
    for (const t of this.towers) {
      const cd = dt / (1 - t.buffCd);
      if (t.abilityCd > 0) t.abilityCd = Math.max(0, t.abilityCd - cd);
      if (t.abilityCd2 > 0) t.abilityCd2 = Math.max(0, t.abilityCd2 - cd);
      stepForm(this, t, dt);
      stepTakt(this, t, dt);
      if (t.abilityT > 0) {
        t.abilityT = Math.max(0, t.abilityT - dt);
        if (t.abilityT === 0) { t.abilityStats = null; this.buffDirty = true; this.towerVersion++; }
      }
      if (t.stunT > 0) t.stunT = Math.max(0, t.stunT - dt);
    }
    if (this.scheduled.length) {
      const due = this.scheduled.filter((s) => s.at <= this.tickCount);
      if (due.length) {
        this.scheduled = this.scheduled.filter((s) => s.at > this.tickCount);
        for (const s of due) s.run();
      }
    }
    if (this.buffDirty) recomputeBuffs(this);
    if (this.phase === "bau") {
      if (this.autoStart && this.autoStartT > 0) {
        this.autoStartT -= dt;
        if (this.autoStartT <= 0) this.startRound();
      }
      stepProjectiles(this, dt);
      for (const t of this.towers) stepPause(this, t, dt);
      return;
    }
    if (this.phase !== "kampf") return;
    if (this.zeitT > 0) this.zeitT = Math.max(0, this.zeitT - dt);
    else this.roundTime += dt;
    this.spawnDue();
    stepMapFx(this, dt);
    stepEnemies(this, dt);
    if (this.phase !== "kampf") return;
    this.buildGrid();
    clearTickFlags(this);
    stepBosse(this, dt);
    stepWissen(this, dt);
    stepKraefte(this, dt);
    stepFields(this, dt);
    if (this.buffDirty) recomputeBuffs(this);
    stepZones(this, dt);
    stepTowers(this, dt);
    stepProjectiles(this, dt);
    stepPlantagen(this);
    this.checkRoundEnd();
  }

  private spawnDue(): void {
    const plan = this.plan!;
    while (this.spawnIdx < plan.spawns.length && plan.spawns[this.spawnIdx].t <= this.roundTime) {
      const s = plan.spawns[this.spawnIdx++];
      const def = this.c.units.get(s.unit)!;
      const riss = def.kind === "boss" ? null : this.riss, neu = def.kind === "boss" || (def.kind === "luftschiff" && !this.enemies.some((o) => o.alive && o.def.nummer >= def.nummer));
      const e = this.makeEnemy(def, s.mods, riss?.path ?? s.path, riss?.dist ?? 0);
      if (riss) e.passed = riss.passed.slice();
      this.events.push({ k: "spawn", id: e.id, unit: def.id });
      if (neu) this.events.push({ k: "bossIn", id: e.id, unit: def.id });
    }
  }

  makeEnemy(def: UnitDef, mods: readonly ModId[], path: string, dist: number, reuse?: Enemy, runde = this.round): Enemy {
    const e = reuse || this.enemyPool.pop() || new Enemy();
    if (!reuse) { e.reset(); e.id = this.nextEnemyId++; this.enemies.push(e); }
    this.enemyMap.set(e.id, e);
    e.alive = true;
    e.def = def;
    e.runde = runde;
    e.mods = mods.slice();
    e.camo = def.camo || mods.includes("camo");
    e.regen = mods.includes("regrow");
    e.fort = mods.includes("fortified");
    e.hp = e.hpMax = this.hullHp(def, e.fort, runde);
    e.totalHp = this.staerke(def, mods, runde);
    e.immun = def.immun.slice();
    e.statusF = def.kind === "boss" ? this.c.balance.statusFaktor.boss : def.kind === "luftschiff" ? this.c.balance.statusFaktor.luftschiff : 1;
    e.path = path;
    e.dist = dist;
    e.baseSpeed = this.tempoVon(def, runde);
    e.regenT = NACHWACHSEN;
    e.spawnTick = this.tickCount;
    if (def.kind === "luftschiff" && !reuse) sabotiert(this, e);
    if (this.sabotage && def.kind === "luftschiff") { const weg = Math.floor(e.hpMax * this.sabotage); e.hp -= weg; e.totalHp -= weg; }
    this.stats.begegnet[def.id] = (this.stats.begegnet[def.id] || 0) + 1;
    placeOnPath(this, e);
    if (def.boss) ruesteBoss(this, e);
    else if (def.id === "gold") ruesteGold(this, e);
    return e;
  }

  /** Tempo eines Ballons in Runde r (Zellen/s). */
  tempoVon(def: UnitDef, r: number): number { return def.tempo * this.c.balance.grundTempo * this.mode.tempoFaktor * (def.boss ? 1 : tempoStaerke(r)); }

  recycleEnemy(e: Enemy): void {
    this.enemyMap.delete(e.id);
    e.reset();
    this.enemyPool.push(e);
  }

  /** Äußere Hülle eines Ballons in Runde r. */
  hullHp(def: UnitDef, fort: boolean, r: number): number { return huelleVon(def, fort, r, this.mode.luftschiffFaktor ?? 1); }

  private staerken = new Map<string, number>();
  /** Alle Hüllen eines Ballons samt Kindern in Runde r. */
  staerke(def: UnitDef, mods: readonly ModId[], r: number): number {
    const key = def.id + (mods.includes("fortified") ? "+" : ":") + (r < 81 ? 0 : r);
    let v = this.staerken.get(key);
    if (v === undefined) {
      if (this.staerken.size > 400) this.staerken.clear();
      this.staerken.set(key, (v = staerkeVon(this.c, def.id, mods, r, this.mode.luftschiffFaktor ?? 1)));
    }
    return v;
  }

  spawnChildren(e: Enemy): Enemy[] { return spawnChildren(this, e); }

  /** Nach dem Platzen einer Hülle (vor dem Erzeugen der Kinder). */
  onPop(e: Enemy, src: HitSrc): void {
    hinterlasse(this, e);
    const x = e.x, y = e.y;
    // Pilzsturm: Ballons, die in der Sporenwolke vergehen, hinterlassen eine kleine Wolke
    if (e.cloudStorm && e.cloudSeen < 0.3 && e.cloudTower) {
      const ct = this.towerById(e.cloudTower);
      if (ct && ct.s.zoneDauer > 0) {
        const s = ct.s;
        this.addZone({ kind: 1, x, y, r: (s.zoneRadius || 1) * 0.5, dur: 3, interval: s.zoneIntervall, damage: s.zoneSchaden, art: s.zoneArt, owner: ct.owner, tower: ct.id, stats: s, hitAir: s.flags.has("zoneLuft") });
      }
    }
  }

  /** Boss oder das erste Luftschiff seiner Art besiegt: Zeit seit dem Auftauchen festhalten (16.3). */
  noteBossDown(e: Enemy): void {
    if (!e.boss && this.stats.bossZeiten.some((b) => b.unit === e.def.id)) return;
    this.stats.bossZeiten.push({ unit: e.def.id, runde: this.round, sek: Math.round(((this.tickCount - e.spawnTick) / TICKS_PER_SECOND) * 10) / 10 });
  }

  leak(e: Enemy): void {
    // Der goldene Ballon und die Seelen verschwinden einfach
    if (e.def.id === "gold" || e.def.id === "seele") { e.alive = false; this.events.push({ k: "leak", id: e.id, unit: e.def.id, leben: 0 }); return; }
    if (!e.boss) {
      if (verschluckt(this, e)) return;
      if (rettung(this)) { if (!e.alive || !e.isBossLike) { e.alive = false; return; } }
    }
    // Er kostet so viele Leben, wie noch Hüllen übrig sind; ein Boss beendet die Partie
    let dmg = e.boss && !this.mode.sandkasten ? this.lives : verlust(this, e, e.totalHp);
    if (this.schild > 0 && !e.boss) dmg = schildFaengt(this, dmg);
    if (!this.mode.sandkasten) this.lives -= dmg;
    this.stats.durchbrueche += dmg;
    if (dmg > 0) addLeak(this.stats, this.round, e.def.id, dmg, e.camo || e.hidden, e.flying);
    e.alive = false;
    this.events.push({ k: "leak", id: e.id, unit: e.def.id, leben: dmg });
    if (e.boss) bossRuhe(this);
    if (this.lives <= 0) this.verliere();
  }

  private verliere(): void {
    this.lives = 0;
    this.zahleAffengeld();
    this.stats.lebenProRunde.push(0);
    this.stats.kerneProRunde.push(this.players.reduce((a, p) => a + p.kerne, 0));
    this.phase = "niederlage";
    this.events.push({ k: "niederlage" });
  }

  private checkRoundEnd(): void {
    if (this.phase !== "kampf") return;
    if (this.spawnIdx < this.plan!.spawns.length) return;
    const letzte = this.mode.boss ? (this.stats.bossStufe ?? 0) >= 5 : this.round >= this.mode.runden, boss = this.boss;
    if (boss && this.mode.boss) {
      // Boss-Kampf: Fliegt nur noch der Boss mit seinem Gefolge, kommt die nächste Runde ohne Pause
      if (this.roundTime < 4 || this.enemies.some((e) => e.alive && !e.gefolge)) return;
      if (this.round >= fristRunde(boss.boss!.stufe)) { this.verliere(); return; }
      this.wechsleRunde();
      return;
    }
    if (this.mode.ohnePause && !letzte) { this.wechsleRunde(); return; }
    if (this.enemies.length > 0) return;
    // liegende Flächen (außer Minen) verschwinden
    for (const z of this.zones) if (!z.mine) z.alive = false;
    haufenRundenende(this);
    this.scheduled.length = 0;
    if (this.nurBallons) { this.pause(); return; }
    this.rundeGeschafft(letzte);
    if (letzte && !this.mode.sandkasten) {
      this.phase = "sieg";
      this.events.push({ k: "sieg" });
      return;
    }
    this.naechsteRunde();
  }

  /** Einnahmen, Helden-XP und Statistik am Ende einer Runde. */
  private rundeGeschafft(letzte: boolean): void {
    // Rundenbonus, im Koop gerecht geteilt; wer die Partie verlassen hat, bekommt wie bei der Beute nichts
    const da = this.players.filter((p) => p.aktiv), an = da.length ? da : this.players;
    const bonus = Math.floor(rundenBonus(this.c, this.round, this.mode) / an.length);
    if (bonus > 0) for (const p of an) this.einnahme(p, bonus);
    this.zahleAffengeld();
    farmsRoundEnd(this, letzte);
    handelRundenende(this);
    dorfRundenende(this);
    schrottRundenende(this);
    ernteAuszahlen(this);
    for (const t of this.towers) t.geblasen.clear();
    if (!this.mode.sandkasten) heldenRundenende(this, this.round);
    this.stats.lebenProRunde.push(this.lives);
    this.stats.kerneProRunde.push(this.players.reduce((a, p) => a + p.kerne, 0));
    this.events.push({ k: "roundEnd", round: this.round });
  }

  private naechsteRunde(): void {
    if (this.round < this.mode.runden) this.round++;
    this.rundenHindernisse();
    this.pause();
    if (this.autoStart) this.autoStartT = this.c.balance.autoStartCountdown;
  }

  /** Zurück in die Bauphase. */
  private pause(): void {
    this.phase = "bau";
    this.plan = null;
    calmMapFx(this);
  }

  /** Aplatzolypse und Boss-Kampf: Die nächste Runde beginnt sofort. Was noch fliegt, bleibt auf dem Feld. */
  private wechsleRunde(): void {
    this.rundeGeschafft(false);
    this.round++;
    this.rundenHindernisse();
    this.phase = "bau";
    // Mitten im Boss-Kampf wird nicht gesichert: Der Boss stünde nicht im Spielstand
    if (!this.boss) this.onWechsel?.();
    this.startRound();
  }

  // ---------------- Geschosse und Zonen ----------------

  newProjectile(): Projectile {
    const p = this.projPool.pop() || new Projectile();
    p.reset();
    p.alive = true;
    p.id = this.nextProjId++;
    this.projectiles.push(p);
    return p;
  }

  recycleProjectile(p: Projectile): void { p.stats = null; this.projPool.push(p); }

  /** Geschoss eines Turms (gerade, verfolgend, prallend) in Richtung `angle`, optional von einem anderen Startpunkt (Drohne). */
  spawnProjectile(t: Tower, angle: number, kind: number, fromX?: number, fromY?: number): Projectile {
    const s = t.s;
    const p = this.newProjectile();
    p.kind = kind;
    p.look = schussOptik(t.def.id, t.levels, [SCHUSS.normal, SCHUSS.super, SCHUSS.plasma, SCHUSS.monster][t.form] ?? 0);
    p.x = (fromX ?? t.x) + Math.cos(angle) * (fromX === undefined ? 0.35 : 0.1);
    p.y = (fromY ?? t.y) + Math.sin(angle) * (fromX === undefined ? 0.35 : 0.1) - (fromX === undefined ? 0.15 : 0);
    p.speed = s.projektilTempo * t.buffSpeed;
    p.vx = Math.cos(angle) * p.speed;
    p.vy = Math.sin(angle) * p.speed;
    p.life = (t.range + 2) * Number(s.spezial.get("weitflug")?.mal ?? 1);
    p.pierce = Math.max(1, Math.round(s.durchschlag + t.buffPierce));
    p.damage = s.schaden;
    p.art = s.art;
    p.owner = t.owner;
    p.tower = t.id;
    p.stats = s;
    p.hitAir = s.trifftLuft;
    p.hitGround = s.trifftBoden;
    p.radius = 0.12 * (s.trefferRadius / 0.12) * t.buffGross;
    p.turn = kind === PK.verfolgend ? (s.drehrate || 6) : 0;
    if (kind === PK.prallend) { p.bounces = Math.max(1, Math.round(s.sprunge)); p.pierce = 999; }
    const vt = s.spezial.get("volltreffer");
    if (vt) { p.crit = Number(vt.chance); p.critMult = Number(vt.faktor); }
    const ks = s.spezial.get("kugelsplitter");
    if (ks) { p.teiltBei = Math.ceil(p.pierce * Number(ks.bei ?? 0.5)); p.teiltWeg = p.life / 2; }
    return p;
  }

  /** Wurfgeschoss (Bogen) zum Punkt (tx, ty). */
  spawnLob(t: Tower, tx: number, ty: number): Projectile {
    const s = t.s;
    const p = this.newProjectile();
    p.kind = PK.wurf;
    p.look = schussOptik(t.def.id, t.levels);
    p.sx = p.x = t.x; p.sy = p.y = t.y - 0.2;
    p.tx = tx; p.ty = ty;
    const d = Math.hypot(tx - t.x, ty - t.y);
    p.speed = s.projektilTempo * t.buffSpeed;
    p.T = Math.max(0.35, d / p.speed);
    p.damage = s.schaden;
    p.art = s.art;
    p.owner = t.owner;
    p.tower = t.id;
    p.stats = s;
    p.hitAir = s.trifftLuft;
    p.hitGround = s.trifftBoden;
    p.life = 99;
    return p;
  }

  addZone(z: ZoneSpec): Zone {
    const o = this.zonePool.pop() || new Zone();
    o.reset();
    o.alive = true;
    o.id = this.nextZoneId++;
    o.kind = z.kind; o.x = z.x; o.y = z.y; o.r = z.r; o.t = z.dur; o.dur = z.dur;
    o.interval = z.interval ?? 0.5; o.tickT = 0;
    o.damage = z.damage; o.art = z.art ?? "natur";
    o.owner = z.owner ?? ""; o.tower = z.tower ?? 0; o.stats = z.stats ?? null; o.hitAir = !!z.hitAir;
    this.zones.push(o);
    return o;
  }

  recycleZone(z: Zone): void { z.stats = null; this.zonePool.push(z); }

  // ---------------- Raumraster ----------------

  buildGrid(): void {
    const n = this.enemies.length;
    if (this.gridItems.length < n) { this.gridItems = new Int32Array(n * 2); this.gridCell = new Int32Array(n * 2); }
    const start = this.gridStart;
    start.fill(0);
    for (let i = 0; i < n; i++) {
      const e = this.enemies[i];
      const cx = Math.min(GCOLS - 1, Math.max(0, Math.floor((e.x - GX0) / GRID)));
      const cy = Math.min(GROWS - 1, Math.max(0, Math.floor((e.y - GY0) / GRID)));
      const cell = cy * GCOLS + cx;
      this.gridCell[i] = cell;
      start[cell + 1]++;
    }
    for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
    const fill = start.slice(0, start.length - 1);
    for (let i = 0; i < n; i++) this.gridItems[fill[this.gridCell[i]]++] = i;
    this.gridN = n;
  }
  private gridN = 0;

  /** Alle lebenden Ballons im Kreis (x, y, r). Ergebnis wird in `out` geschrieben. */
  queryCircle(x: number, y: number, r: number, out: Enemy[]): Enemy[] {
    out.length = 0;
    const x0 = Math.max(0, Math.floor((x - r - 0.7 - GX0) / GRID)), x1 = Math.min(GCOLS - 1, Math.floor((x + r + 0.7 - GX0) / GRID));
    const y0 = Math.max(0, Math.floor((y - r - 0.7 - GY0) / GRID)), y1 = Math.min(GROWS - 1, Math.floor((y + r + 0.7 - GY0) / GRID));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const cell = cy * GCOLS + cx;
        for (let k = this.gridStart[cell]; k < this.gridStart[cell + 1]; k++) {
          const idx = this.gridItems[k];
          if (idx >= this.gridN) continue;
          const e = this.enemies[idx];
          if (!e || !e.alive) continue;
          const dx = e.x - x, dy = e.y - y, rr = r + e.def.radius;
          if (dx * dx + dy * dy <= rr * rr) out.push(e);
        }
      }
    }
    // Kinder, die nach dem Rasterbau entstanden sind
    for (let i = this.gridN; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.alive) continue;
      const dx = e.x - x, dy = e.y - y, rr = r + e.def.radius;
      if (dx * dx + dy * dy <= rr * rr) out.push(e);
    }
    return out;
  }

  // ---------------- Test-Hilfen ----------------

  /** Direkter Treffer ohne Turm (Tests, Kartenereignisse). */
  hit(e: Enemy, amount: number, art: DamageType, owner = "", tower: Tower | null = null, o: { dot?: boolean } = {}): number {
    return hit(this, e, amount, art, { owner, tower, stats: tower ? tower.s : null }, o);
  }
  strike(e: Enemy, amount: number, art: DamageType, src: HitSrc): number { return strike(this, e, amount, art, src); }
  deal(e: Enemy, amt: number, art: DamageType, src: HitSrc): number { return deal(this, e, amt, art, src, 0, 0); }
  abilityCooldownOf(t: Tower): number { return abilityCooldown(t); }
}

function fail(grund: string, text: string): CommandResult { return { ok: false, grund, text }; }

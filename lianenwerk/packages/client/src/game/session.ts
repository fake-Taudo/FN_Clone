// Eine laufende Partie im Browser: Simulation (Worker), Renderer, Eingabe, HUD.
import type { Content } from "@sim/content";
import { FIELD_H, FIELD_W, FOOTPRINT, MapRuntime, genau, zielOrt, type Blocker, type PlaceReason } from "@sim/map";
import { istTipp, verschoben } from "./platzieren";
import { huelleVon, round5, towerPrice } from "@sim/balance";
import { GRATIS_TURM } from "@sim/game";
import { rabattVon, type Rabatt } from "@sim/hilfe";
import type { TargetMode } from "@sim/entities";
import { imOpferkreis, type Command, type CommandResult, type GameEvent } from "@sim/game";
import { computeStats } from "@sim/towerStats";
import { hilfenErlaubt, kraftDef, kraftPlatz, objektBlocker, wegpunkt, type KraftDef } from "@sim/kraefte";
import { wissenStand, type WissenAktion, type WissenStand } from "@sim/wissen";
import { setzePartieStand, werteVon } from "../ui/stand";
import { KraftLeiste } from "../ui/kraftLeiste";
import { gruppenKlasse } from "../ui/gruppen";
import { EF, EN_STRIDE, TW_STRIDE, type PickupView, type Snapshot, type TowerView } from "@sim/snapshot";
import { ERNTE } from "@sim/plantage";
import { DT } from "@sim/game";
import type { AbilityDef, MapEffectType, ModeDef, PathId, TowerDef } from "@sim/types";
import type { UnitDef } from "@sim/content";
import { turmFaehigkeit } from "@sim/helden";
import { WorkerLink, type SimLink } from "../simClient";
import { NetLink } from "../net/netLink";
import type { CoopClient, CoopState } from "../net/coopClient";
import { CoopBar, lookOf } from "../ui/coopBar";
import { SandkastenLeiste } from "../ui/sandkasten";
import { PingMenu } from "../ui/pingMenu";
import { MARK_SECONDS, type MarkKind, type RoomView, type ServerMsg, type StartInfo } from "@sim/net/protocol";
import { gegnerGroesse } from "../render/enemyArt";
import { Renderer, fremderBereich, type BereichSicht, type Ghost, type KraftGeist, type MapMark, type OwnerLook, type SceneState, type Wish } from "../render/renderer";
import { balloonChipUrl, towerIconUrl, turmFigur } from "../ui/sprites";
import { hatFigur } from "../kunst/figuren";
import { EnemyTip } from "../ui/enemyTip";
import { CELL } from "../render/art";
import { ART_COLOR } from "../render/effects";
import { HudView } from "../ui/hud";
import { PerfOverlay, leistungAn, perfRequested } from "../ui/perfOverlay";
import { autoQualityStep } from "./quality";
import { bananeBei, bananenAufWeg, reife, sackBei, sackOrt, sammelMass, type SammelMass } from "./ernte";
import { BuildBar } from "../ui/buildBar";
import { TowerPanel } from "../ui/towerPanel";
import { Overlays } from "../ui/overlays";
import { button, fmtInt, h, neuStarten } from "../ui/dom";
import { haptik } from "../ui/haptik";
import { teilungFuer } from "@sim/bereiche";
import { LayoutWaechter, kameraHub, kartenKern, teileAuf, type Aufteilung, type Kern } from "../ui/layout";
import { BaumScreen } from "../screens/baum";
import { Blase, blasenText } from "../ui/komponenten";
import { icon } from "../ui/icons";
import { MAP_EVENT_TEXT } from "../ui/mapTexts";
import { TEXTS, fehler, fill, meldung, sprueche } from "@sim/texts";
import { bossStufe, neuInRunde } from "@sim/waves";
import { ENDLOS, artName, bossArtId, freiAffengeld, freispielModus, partieModus, spielart, startBananen, turmErlaubt, xpFaktor } from "@sim/spielarten";
import { stufeInRunde } from "@sim/bosse";
import { partieKarte } from "@sim/rueckwaerts";
import { applyFontScale, profile, settings, store } from "../store/app";
import { deleteSave, readSave, standBilanz, writeSave, type SaveFile } from "../store/saves";
import { affenBilanz, type AffenBilanz } from "@sim/stats";
import type { MatchSummary } from "../store/profile";
import type { MatchReport } from "@sim/report";
import type { Settings } from "../store/settings";
import { pausenfenster, type PauseOpts } from "../screens/pause";
import { settingsView, toggleFullscreen } from "../screens/settingsView";
import { ResultsView } from "../screens/results";
import { calm } from "../screens/statistik";
import { GameAudio } from "../audio/gameAudio";
import { RankaCoach } from "./rankaCoach";
import { rundenTurmXp } from "@sim/progression";
import { waehleAffen } from "../ui/affenwahl";
import { levelUpKlein } from "../ui/levelUp";
import { TutorialView, type TutTarget } from "./tutorial";
import { HintCard, RankaBubble } from "../ui/rankaBubble";
import { DMG_NAME, MOD_NAME } from "../ui/names";
import { geld, kalender, modusBild } from "../ui/kartenteile";
import { audio } from "../audio";

export const ME = "p1";
/** Anteil der Turm-XP im Freispiel. */

/** Kurzgründe für den Geist-Turm (5.5). */
const GHOST_TEXT: Record<PlaceReason, string> = TEXTS.platzieren.kurz;
const TP = TEXTS.ui.partie, TK = TEXTS.ui.kraefte;
/** Ein Knopf der Fähigkeiten-Leiste: Türme mit derselben Fähigkeit oder eine gemeinsame aus dem Affenwissen. */
interface AbilGruppe { typ: string; nr: number; k: string; ids: number[]; ready: number[]; cd: number; max: number; act: boolean; aktion?: WissenAktion }
/** Bedienelemente über dem Feld: Berührungen dort gehören nicht dem Spielfeld. */
const UEBER_DEM_FELD = ".btn, .buildbar, .chips, .chip-list, .abil-bar, .tpanel, .obst-tip, .coop-bar, .kr-karte, .ping-menu, .toast.tippbar, .ranka-say, .hint-card";

export interface SessionOptions {
  mapId: string;
  modeId: string;
  /** Spielart (data/spielarten.json); fehlt = Standard der Schwierigkeit. */
  artId?: string;
  seed: number;
  playerName: string;
  /** Fortsetzen (16.2): Partie aus diesem Spielstand. */
  save?: SaveFile | null;
  /** Entwicklermenü (11.6, nur mit ?debug=1). */
  debug?: boolean;
  /** Tutorial (17.1): geführte erste Partie, ohne Speichern. */
  tutorial?: boolean;
  /** Koop (12): Verbindung und Startdaten vom Server. Dann gibt es kein Speichern und kein Entwicklermenü (16.2). */
  coop?: { client: CoopClient; info: StartInfo } | null;
}

/** Ende einer Partie: Sieg, Niederlage oder Aufgeben (zählt als Niederlage). */
export type MatchEnd = "sieg" | "niederlage" | "aufgegeben";
/** Wohin die Partie verlassen wird: neu starten, die verlorene Runde wiederholen, zur Kartenwahl, ins Hauptmenü oder (Koop) zurück in die Lobby. */
export type SessionExit = "restart" | "wiederholen" | "maps" | "home" | "lobby";

interface Placing {
  def: TowerDef;
  pointerId: number;
  /** „schwebt“: passte beim Loslassen nicht und wartet auf die nächste Berührung (siehe platzieren.ts). */
  state: "pending" | "drag" | "tap" | "schwebt";
  touch: boolean;
  sx: number; sy: number;
  multi: boolean;
  /** Gedrückt gehalten: zeigt nur die Kurzinfo, Loslassen wählt den Turm nicht. */
  gehalten?: boolean;
  /** Finger liegt gerade auf dem Feld: seit wann, wie weit gewischt und von wo der schwebende Turm losgeschoben wird. */
  unten?: { t: number; weit: number; von?: [number, number] };
  /** Zuletzt gemeldeter Grund, damit beim Zurechtschieben nicht jedes Loslassen neu meldet. */
  gemeldet?: PlaceReason;
  /** Der Zeiger war schon außerhalb der Leiste: Zurück über die Leiste heißt „Abbrechen“. */
  raus?: boolean;
}

export class GameSession implements SceneState {
  // SceneState
  snap: Snapshot | null = null;
  recvAt = 0;
  alpha = 0;
  speed = 1;
  paused = false;
  towers: TowerView[] = [];
  selected: number | null = null;
  selectedObstacle: string | null = null;
  private geist: Ghost | null = null;
  get ghost(): Ghost | null { return this.geist; }
  /** Der Affe hängt am Finger: Seine Kachel in der Leiste ist so lange leer. */
  set ghost(g: Ghost | null) { if (!g !== !this.geist) this.root.classList.toggle("schwebt", !!g); this.geist = g; }
  private geistGrund: PlaceReason | null = null;
  kraftGeist: KraftGeist | null = null;
  placing = false;
  aim: { x: number; y: number; tower?: TowerView; r: number; fest?: boolean; leer?: boolean } | null = null;
  // Koop (12)
  owners: Map<string, OwnerLook> | null = null;
  /** Koop mit geteilter Karte: wem welcher Teil gehört (null = alle dürfen überall bauen). */
  bereiche: BereichSicht | null = null;
  marks: MapMark[] = [];
  wishes: (Wish & { until?: number })[] = [];
  /** Zielpunkt-Wahl: Fähigkeit mit Zielpunkt oder manueller Zielpunkt (Mörser). */
  private rabatt = 0;
  /** `turm`: Gewählt wird ein Turm, kein Ort (Übertakten). `kraft`: eine Kraft wird aufgestellt, `aktion`: gemeinsame Fähigkeit aus dem Affenwissen. */
  private aiming: { id: number; kind: "ability" | "manuell" | "kraft" | "aktion"; r: number; nr: number; turm?: boolean; kraft?: KraftDef; aktion?: string } | null = null;
  /** Mein Affenwissen in dieser Partie; ein geladener Spielstand bringt seins mit. */
  private readonly stand: WissenStand;
  private readonly kraefte: KraftLeiste | null;
  /** Laufende Kräfte mit Dauer: Ende in Rundenzeit. */
  private laufend: { kraft: KraftDef; bis: number }[] = [];
  private aimHint!: HTMLElement;
  /** Zielmenü: rote Taste setzt das Ziel, die graue bricht ab. */
  private zielMenue!: HTMLElement;

  readonly root: HTMLElement;
  private stage: HTMLElement;
  private link: SimLink;
  private renderer: Renderer;
  private map: MapRuntime;
  private mode: ModeDef;
  private hud: HudView;
  private bar: BuildBar;
  private panel: TowerPanel;
  private ov: Overlays;
  private abilBar: HTMLElement;
  private obstacleTip: HTMLElement;
  private place: Placing | null = null;
  /** Finger auf dem Feld. `lx`/`ly`: letzter Punkt (Wischweg), `ernte`: hat Bananen geholt und wählt darum keinen Turm; `n`: so viele. */
  private fieldDown: { id: number; x: number; y: number; t: number; moved?: boolean; lx?: number; ly?: number; ernte?: boolean; n?: number ; schwebt?: boolean } | null = null;
  // Bananenplantage (Teil 3): schon geholt, aber vom Zustandsbild noch nicht bestätigt (id → Zeit)
  geholt = new Map<number, number>();
  saeckeGeholt = new Map<number, number>();
  private sammelHilfe = false;
  /** Neue Geldsäcke dieses Zustandsbilds (eine Meldung für alle Plantagen). */
  private fetzenNr = 0;
  private sackSumme = 0;
  /** Gerade selbst gebauter Turm: Panel beim nächsten Zustandsbild öffnen. */
  private neuGebaut: number | null = null;
  private gespeichertGemeldet = false;
  private raf = 0;
  private last = 0;
  private disposed = false;
  private towerById = new Map<number, TowerView>();
  private userPaused = false;
  private autoPaused = false;
  private ended = false;
  private dprCap = 2;
  private slowT = 0;
  private fpsAcc = { t: 0, n: 0 };
  private abilKey = "";
  /** Fähigkeiten (Turmart), die gerade abklingen. */
  private readonly abilWartet = new Set<string>();
  /** Leistung je Affe, die schon in der Gesamtstatistik steht (freies Spiel, wiederholte Runde). */
  private affenVorher?: AffenBilanz;
  private abilGroups: AbilGruppe[] = [];
  private kerneSeen = 0;
  /** In dieser Runde schon angesagte Kartenereignisse (Typ + Zustand). */
  private announced = new Set<string>();
  // Einstellungen (13.5), live angewendet
  private dmgNumbers = false;
  private autoQuality = true;
  private qualityName = "auto";
  /** Leistungsanzeige (18): Einstellung „Grafik“ oder ?perf=1. */
  private perf: PerfOverlay | null = null;
  private baseDensity = 1;
  private autoDensity = 1;
  private dmgAcc = new Map<number, { amt: number; x: number; y: number; art: string; t: number }>();
  private unsubSettings: () => void = () => {};
  // Ballon-Info (13.2): Blase am Ballon; Hover am PC, langes Drücken auf Touch
  private enemyTip: EnemyTip;
  private tipId: number | null = null;
  private tipUntil = 0;
  private tipHover = false;
  private pressTimer = 0;
  private pressUsed = -1;
  private mouse = { x: -1, y: -1, inside: false };
  private onKey = (e: KeyboardEvent) => this.key(e);
  /** Bildschirmklasse und Aufteilung (Teil 4, Kapitel 6), per ResizeObserver nachgeführt. */
  private waechter!: LayoutWaechter;
  private auf!: Aufteilung;
  private infoBlase = new Blase("info-blase");
  /** Tab im Hintergrund: Solo pausiert; im Koop läuft das Spiel für die anderen weiter. */
  private onVis = () => { if (document.hidden && !this.ended && !this.coop) this.openPause(); };
  /** Echte Spielzeit ohne Pausen (für Statistik und Spielstand). */
  private playTime = 0;
  /** In dieser Partie begegnete Ballons (als entdeckt gespeichert, je Runde). */
  private seen = new Set<string>();
  /** Schon vorgestellte Zusätze dieser Partie (Camo, Regrow, Fortified). */
  private zusaetze = new Set<string>();
  private finishing = false;
  private results: ResultsView | null = null;
  /** Eigene Spieler-Id (Solo „p1“, im Koop vom Server). */
  private me = ME;
  private coop: CoopClient | null = null;
  private coopBar: CoopBar | null = null;
  private sand: SandkastenLeiste | null = null;
  private pingMenu: PingMenu | null = null;
  private coopOff: (() => void)[] = [];
  private connEl: HTMLElement | null = null;
  private pausedEl: HTMLElement | null = null;
  private pingTimer = 0;
  /** Ton der Partie (14): Ereignisklänge, Umwelt, Musik. */
  private sound!: GameAudio;
  private lastSnapAt = 0;
  /** Ranka (17.2): Sprüche, Ansagen und einmalige Kontext-Hinweise. */
  private ranka: RankaCoach;
  /** Rankas Spruch räumt das Feld, sobald man baut oder einen Turm wählt (auf dem Handy läge er sonst über neuen Türmen). */
  private bubble = new RankaBubble();
  private hintCard = new HintCard();
  /** Tutorial (17.1), nur in der Tutorial-Partie. */
  private tut: TutorialView | null = null;

  constructor(parent: HTMLElement, private c: Content, private opts: SessionOptions, private exit: (action: SessionExit) => void) {
    this.artId = opts.artId ?? opts.modeId;
    this.mode = partieModus(c, opts.modeId, opts.artId);
    this.frei = !!opts.save?.state.opts.frei;
    if (this.frei) this.mode = freispielModus(this.mode);
    this.name = artName(c, opts.modeId, opts.artId);
    this.map = new MapRuntime(partieKarte(c, opts.mapId, this.mode));
    const co = opts.coop || null, hilfen = hilfenErlaubt(this.mode) && !opts.tutorial;
    this.stand = wissenStand(!hilfen ? [] : opts.save ? opts.save.state.players[0]?.wissen ?? [] : profile.aktivesWissen);
    setzePartieStand(this.stand);
    if (co) { this.coop = co.client; this.me = co.client.id; }
    this.stage = h("div", { class: "stage" });
    this.renderer = new Renderer(this.stage, c, this.map);
    this.hud = new HudView(c, {
      pause: () => this.pauseButton(),
      auto: () => this.toggleAuto(),
      info: (anker) => this.showInfo(anker),
      abbruch: () => this.cancelPlace(),
      start: () => this.startOrSpeed(),
    });
    // Wasser-Türme nur auf Karten mit Wasserflächen anbieten
    const hasWater = this.map.def.wasser.length > 0;
    profile.markGezeigt();
    this.bar = new BuildBar(c, this.mode, {
      pick: (def, ev) => this.beginPlace(def, ev),
      blocked: (def) => {
        // Der Held steht schon: Tippen auf seine Kachel wählt ihn auf dem Feld aus
        const da = def.held && this.towers.find((t) => t.held && t.owner === this.me);
        if (da) { this.select(da.id); return; }
        this.bar.schuetteln(def.id); this.towerLimit();
      },
      gesperrt: (def) => {
        const { art, level } = profile.woher(def.id), T = TEXTS.ui.partie;
        this.ov.toast(fill(art !== "box" ? T.zuWahl : profile.boxOffen ? T.zuBoxOffen : T.zuBox, { name: def.name, n: level }), 3000, { icon: "schloss" }); audio.play("ui_gesperrt");
      },
      upgrades: () => this.openUpgrades(),
      gesehen: (id) => { profile.markUsed(id); this.bar.refreshBadges(); },
    }, (def) => (hasWater || def.platzierung !== "wasser") && turmErlaubt(this.mode, def), {
      unlocked: (id) => profile.isUnlocked(id),
      isNew: (id) => profile.isNew(id),
      rang: (id) => profile.rang(id),
      woher: (id) => profile.woher(id),
    }, this.meinHeld(), (def) => this.preisOhneOrt(def));
    this.kraefte = !hilfen ? null : new KraftLeiste(this.mode, {
      sofort: (k) => this.setzeKraft(k),
      setzen: (k) => { if (k) this.waehleKraftPlatz(k); else if (this.aiming?.kind === "kraft") this.stopAim(); },
      offen: (an) => { this.cancelPlace(); this.bar.zeigeKraefte(an ? this.kraefte!.liste : null); },
      meldung: (t) => this.ov.toast(t),
    });
    this.hud.setKraefte(this.kraefte?.knopf ?? null);
    this.panel = new TowerPanel(c, {
      upgrade: (id, p) => this.upgrade(id, p),
      fragtSelbst: (id, p) => this.opfergaben(id, p) !== null,
      sell: (id) => this.sell(id),
      target: (id, m) => this.setTarget(id, m),
      ability: (id, nr) => this.ability(id, nr),
      heldStufe: (id) => { void this.send({ c: "heldStufe", p: this.me, id }); },
      close: () => this.deselect(),
      toast: (t) => this.ov.toast(t),
      einzahlen: (id) => { void this.send({ c: "einzahlen", p: this.me, id }); },
      share: (id, on) => { void this.send({ c: "share", p: this.me, id, on }); },
      adopt: (id) => { void this.send({ c: "adopt", p: this.me, id }); },
      sack: (id) => this.holeSack(id),
    }, this.mode, profile);
    this.ov = new Overlays();
    this.sound = new GameAudio({ map: this.map.def, content: c, me: this.me, coop: !!co });
    this.abilBar = h("div", { class: "abil-bar", attrs: { "aria-label": "Fähigkeiten" } });
    this.obstacleTip = h("div", { class: "obst-tip" });
    this.obstacleTip.hidden = true;
    this.obstacleTip.addEventListener("pointerdown", (e) => e.stopPropagation());
    this.aimHint = h("div", { class: "aim-hint", attrs: { hidden: "", role: "status" } });
    const rot = h("div", { class: "rotate-hint" }, h("div", { class: "rh-card" }, h("div", { class: "rh-phone" }), h("b", { text: "Bitte Gerät drehen" }), h("span", { text: "Lianenwerk spielt sich im Querformat." })));
    this.enemyTip = new EnemyTip(c, (id, mods) => this.hud.enemyIcon(id, mods), (id, mods) => balloonChipUrl(c, id, 48, settings.value.zugang.farbenblind, mods),
      (u, elite) => this.huelle(u, elite));
    this.ranka = new RankaCoach(c, this.map.def, {
      say: (t) => this.bubble.show(t),
      hint: (k) => {
        this.hintCard.show(TEXTS.hinweise[k], () => this.ranka.hintClosed());
        // Hinweise zur Plantage dürfen sie nicht verdecken: dann wandert die Karte nach unten
        if (k.startsWith("plantage")) this.hintCard.ausweichen([...this.towerById.values()].filter((t) => t.typ === "T28" && t.owner === this.me).map((t) => this.renderer.toClient(t.x, t.y)), 2 * CELL * this.renderer.ppu);
      },
      hintSeen: (k) => profile.hintSeen(k),
      markHint: (k) => profile.markHint(k),
      enabled: () => settings.value.spiel.rankaTipps && !this.tut?.active,
      rand: Math.random,
    }, { coop: !!co, me: this.me, mode: this.mode, ownerOf: (id) => this.towerById.get(id)?.owner, hatMarkt: (id) => { const f = this.towerById.get(id)?.farm; return !f || f.markt || f.grenze > 0; } });
    if (opts.tutorial && !co) this.tut = this.makeTutorial();
    if (co) {
      this.coopBar = new CoopBar(this.me, {
        send: (to, n) => { void this.send({ c: "transfer", p: this.me, to, n }); },
        chat: (i) => co.client.msg({ t: "chat", i }),
        emote: (i) => co.client.msg({ t: "emote", i }),
      }, !this.mode.geteilt);
      this.pingMenu = new PingMenu();
      this.connEl = h("div", { class: "conn-lost", attrs: { hidden: "", role: "alert" } });
      this.pausedEl = h("div", { class: "coop-paused", attrs: { hidden: "", role: "status" } }, h("span", { html: icon("pause") }), h("b", { text: "Pausiert vom Host" }));
    }
    if (this.coopBar) this.hud.links.append(this.coopBar.el);
    if (this.mode.sandkasten) {
      const w = profile.value.werkbuch, bekannt = new Set([...w.ballons, ...w.luftschiffe, ...w.bosse]);
      this.sand = new SandkastenLeiste(c, (id) => profile.unlockAll || bekannt.has(id), this.mode.runden, settings.value.zugang.farbenblind, {
        ballon: (unit, n, mods) => { void this.send({ c: "sandkasten", p: this.me, op: "ballon", unit, n, mods }); },
        runde: (n) => { void this.send({ c: "sandkasten", p: this.me, op: "runde", n }); },
        leeren: () => { void this.send({ c: "sandkasten", p: this.me, op: "leeren" }); },
      });
      this.hud.links.append(this.sand.el);
    }
    this.hud.mitte.append(this.bubble.el, this.hintCard.el, this.aimHint);
    this.zielMenue = h("div", { class: "ziel-menue", attrs: { hidden: "" } },
      button("zm-ab", icon("schliessen") + `<span>${TP.zielAbbrechen}</span>`, () => this.stopAim(), TP.zielAbbrechen),
      button("zm-setzen", `<i class="zm-kreuz"></i><b>${TP.zielSetzen}</b>`, () => this.setzeZiel(), TP.zielSetzen));
    this.ov.mitte = this.hud.mitte;
    this.bar.fuss.append(this.hud.startGruppe);
    this.root = h("div", { class: "game" + (co ? " coop" : "") }, this.stage, this.hud.el, this.kraefte?.karte ?? null, this.abilBar, this.obstacleTip, this.enemyTip.el, this.bar.el, this.panel.el, this.zielMenue, this.tut?.el ?? null, this.pausedEl, this.ov.el, this.connEl, this.pingMenu?.el ?? null, rot);
    parent.append(this.root);

    // Eingabe auf dem Spielfeld
    this.root.addEventListener("pointerdown", (e) => this.pointerDown(e));
    this.root.addEventListener("pointerdown", (e) => this.sammelVorrang(e), true);
    this.root.addEventListener("click", (e) => { if (this.tippVerbraucht) { this.tippVerbraucht = false; e.stopPropagation(); e.preventDefault(); } }, true);
    window.addEventListener("pointermove", this.pm);
    window.addEventListener("pointerup", this.pu);
    window.addEventListener("pointercancel", this.pc);
    this.root.addEventListener("contextmenu", (e) => { e.preventDefault(); if (this.aiming) this.stopAim(); else if (this.place) this.cancelPlace(); });
    // Mittelklick setzt im Koop einen Marker; der Browser soll dabei nicht automatisch scrollen
    this.root.addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); });
    window.addEventListener("keydown", this.onKey);
    this.waechter = new LayoutWaechter(this.root, () => this.layout(true));
    document.addEventListener("visibilitychange", this.onVis);

    this.link = co ? new NetLink(co.client) : new WorkerLink();
    this.link.onSnapshot = (s, a) => this.onSnap(s, a);
    this.link.onError = (m, restore) => {
      console.error(m);
      if (restore) this.restoreFailed();
      else this.ov.toast(fehler("gehakt"));
    };
    // Autospeichern (16.2): Der Worker meldet nach jeder Änderung in der Bauphase und beim Rundenstart einen Stand.
    // Koop hat kein Speichern, nur Wiederverbinden (16.2).
    if (!co && !opts.tutorial) this.link.onSave = (st) => {
      if (this.ended || this.disposed) return;
      writeSave(store, st, this.playTime, new Date(), this.bezahlt, this.frei ? { dauer: this.vorher, huellen: this.schichtenVorher, affen: this.affenVorher } : undefined, st.round <= this.bezahlt + 1 ? this.vorab : 0);
    };
    this.playTime = opts.save?.dauer ?? 0;
    this.vorher = opts.save?.gezaehlt?.dauer ?? this.playTime;
    this.schichtenVorher = this.frei ? opts.save?.gezaehlt?.huellen ?? opts.save?.state.stats.huellen ?? 0 : 0;
    this.zaeheVorher = this.frei ? opts.save?.state.stats.zaehe ?? 0 : 0;
    this.bezahlt = opts.save?.bezahlt ?? 0;
    this.affenVorher = opts.save && (this.frei || this.bezahlt) ? opts.save.gezaehlt?.affen ?? standBilanz(opts.save.state) : undefined;
    this.vorab = opts.save?.vorab ?? 0;
    if (!co) this.link.start({ mapId: opts.mapId, modeId: opts.modeId, artId: this.mode.art, runSeed: opts.save?.state.opts.runSeed ?? opts.seed, players: [{ id: ME, name: opts.playerName, farbe: "#19D3C5", ...(hilfen ? { wissen: profile.aktivesWissen, kraefte: profile.value.kraefte } : {}) }], ...(hilfen ? { vorrat: profile.value.kraefte } : {}), debug: !!opts.debug, tutorial: !!opts.tutorial }, opts.save?.state ?? null);
    else this.setupCoop(co.client);
    this.applySettings(settings.value);
    this.unsubSettings = settings.subscribe((st) => this.applySettings(st));
    const sp = settings.value.spiel;
    if (sp.autoStart && !opts.tutorial && (!co || co.client.isHost)) this.send({ c: "auto", p: this.me, on: true });
    if (!co && !opts.tutorial && !sp.vorlaufZuruecksetzen && sp.vorlauf > 1) { this.link.setSpeed(sp.vorlauf); this.speed = sp.vorlauf; }
    this.layout();
    this.hud.jumpKerne(opts.save?.state.players[0]?.kerne ?? this.startGeld);
    if (opts.save?.state.neueKarte) this.ov.toast(fill(TP.karteNeu, { n: fmtInt(opts.save.state.erstattet ?? 0) }), 8000, { icon: "banane" });
    else if (opts.save?.state.erstattet) this.ov.toast(fill(TP.tuermeNeu, { n: fmtInt(opts.save.state.erstattet) }), 7000, { icon: "banane" });
    this.raf = requestAnimationFrame(this.loop);
    // Ladebildschirm, danach die Kartenregeln (10.1: vor Spielstart erklärt)
    this.userPaused = !co;
    this.setPaused(true);
    // Im Tutorial erklärt Ranka selbst: keine Regel-Box
    this.ov.mapLoading(this.ov.reduceMotion ? 500 : 1100, () => (this.tut ? this.resume() : this.showRules(true)));
  }

  // ---------------- Ablauf ----------------

  /** Nur mit ?perf=1: Zeichenzeit und Bilddauer je Frame (abwechselnd), für die Leistungsprüfung; `debugFrames` leert die Liste. */
  private zeichenMs: number[] = [];
  private readonly misst = perfRequested();
  /** Nur mit ?debug=1: schickt einen Befehl im eigenen Namen, die Simulation prüft ihn wie jeden anderen. */
  debugBefehl(b: Omit<Command, "p"> & { p?: string }): Promise<unknown> { return this.link.send({ ...b, p: this.me } as Command); }
  /** Nur mit ?debug=1: schwebender Turm und gebaute Türme in Feldern, für die Prüfung des freien Platzierens. */
  debugPlatz(): unknown { return { geist: this.ghost && { x: this.ghost.x, y: this.ghost.y, ok: this.ghost.ok }, tuerme: this.towers.map((t) => [t.x, t.y]) }; }
  debugFrames(): number[] { return this.zeichenMs.splice(0); }

  private loop = (ts: number) => {
    if (this.disposed) return;
    const now = ts / 1000;
    const dt = this.last ? Math.min(0.1, now - this.last) : 1 / 60;
    this.last = now;
    if (!this.paused && !this.ended && !document.hidden) this.playTime += dt;
    this.link.frame(dt);
    this.sound.setPaused(this.paused || this.ended);
    // Vor dem Zeichnen: Eine neue Auflösung leert die Leinwand, das Bild muss danach noch entstehen
    this.watchFps(dt);
    const t0 = this.misst ? performance.now() : 0;
    this.renderer.render(this, now, dt);
    if (this.misst) this.zeichenMs.push(performance.now() - t0, dt * 1000);
    this.frameUi(now);
    this.ranka.update(now, this.snap, this.paused || this.ended || this.ov.modalOpen || !!this.results || this.ov.introOpen);
    if (this.tut?.active) {
      if (this.tipId !== null) this.tut.signal("enemyTip");
      this.tut.frame(now);
    }
    if (this.perf) {
      const s = this.snap;
      this.perf.frame(now, dt, {
        enemies: s?.enN ?? 0, projectiles: s?.prN ?? 0, towers: s?.twN ?? 0, zones: s?.znN ?? 0,
        particles: this.renderer.fx.live, tickMs: this.link.tickMs, tickPeakMs: this.link.tickPeakMs,
        dprCap: Math.min(window.devicePixelRatio || 1, this.dprCap), quality: this.qualityName, speed: this.link.speed,
      });
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  private onSnap(s: Snapshot, alpha: number): void {
    const old = this.towerById;
    const now = performance.now() / 1000;
    this.ranka.tempo = this.link.speed;
    for (const ev of s.ev) { this.onEvent(ev, old, now); this.sound.event(ev, old, this.towerById); this.ranka.event(ev, this.snap); }
    if (this.sackSumme > 0) { this.ov.toast(meldung("bankBereit", { n: fmtInt(this.sackSumme) }), 2600); this.sackSumme = 0; }
    // Bananen am Kartenrand bleiben im Bild, sonst wären sie nicht zu greifen
    if (s.pickups.length) { const F = this.renderer.sichtfeld; for (const p of s.pickups) { p.x = Math.max(F.x0 + 0.4, Math.min(F.x1 - 0.4, p.x)); p.y = Math.max(F.y0 + 0.4, Math.min(F.y1 - 0.4, p.y)); } }
    this.snap = s;
    this.alpha = alpha;
    this.recvAt = now;
    this.abgleich(s, now);
    if (s.towers) {
      this.towers = s.towers;
      this.towerById = new Map(s.towers.map((t) => [t.id, t]));
      this.pruefeKern(s.towers);
      this.bar.setCounts(s.towers.filter((t) => t.owner === this.me));
      this.rabatt = this.besterRabatt(this.doerfer());
      if (this.selected !== null) {
        const v = this.towerById.get(this.selected);
        if (!v) this.deselect(); else this.panel.refresh(v, this.kerne);
      }
      // Nach dem Platzieren das Panel öffnen (Einstellung), außer man baut gerade weiter oder folgt dem Tutorial
      if (this.neuGebaut !== null) {
        const id = this.neuGebaut;
        this.neuGebaut = null;
        if (!this.place && !this.aiming && !this.tut?.active && !this.ov.modalOpen) this.select(id);
      }
    }
    this.sound.frame(s, this.towerById, this.lastSnapAt ? Math.min(0.5, now - this.lastSnapAt) : 0);
    this.lastSnapAt = now;
  }

  get kerne(): number { return this.snap?.hud.players.find((p) => p.id === this.me)?.kerne ?? this.startGeld; }
  private get startGeld(): number { return this.mode.sandkasten ? ENDLOS : startBananen(this.mode, this.opts.coop?.info.players.length ?? 1); }

  private onEvent(ev: GameEvent, old: Map<number, TowerView>, now: number): void {
    const R = this.renderer, fx = R.fx;
    switch (ev.k) {
      case "hit": {
        fx.hitOn(ev.id, ev.x * CELL, ev.y * CELL - 12, ev.art, ev.dx, ev.dy);
        if (this.dmgNumbers) {
          const d = this.dmgAcc.get(ev.id);
          if (d) { d.amt += ev.amt; d.x = ev.x; d.y = ev.y; } else this.dmgAcc.set(ev.id, { amt: ev.amt, x: ev.x, y: ev.y, art: ev.art, t: now });
        }
        break;
      }
      case "pop": {
        const u = this.c.units.get(ev.unit);
        const col = u?.optik.farbe ?? "#8D99AE";
        if (ev.next) this.seen.add(ev.next);
        if (u) {
          // Platzen: Fetzen in Schichtfarbe aus der Körpermitte, Kind ploppt auf (5.2 Punkt 2)
          fx.fetzen(ev.x * CELL, ev.y * CELL - R.liftOf(u.index), col, u.kind === "ballon" ? 1 : 1.6);
          R.onPop(ev.id, now);
          // Luftschiff platzt: Die Ballons an Bord fliegen aus dem Rumpf
          if (u.kind !== "ballon") R.onBurst(ev.x * CELL, ev.y * CELL, u.index, now);
        }
        if (ev.owner === this.me && ev.kerne > 0) fx.coins(ev.x * CELL, ev.y * CELL - 12, ev.kerne);
        break;
      }
      case "kill": { const u = this.c.units.get(ev.unit); fx.puff(ev.x * CELL, ev.y * CELL - (u ? R.liftOf(u.index) : 10), "#FFFFFF"); break; }
      case "immun": fx.puff(ev.x * CELL, ev.y * CELL - 14); fx.text(ev.x * CELL, ev.y * CELL - 34, meldung("immun"), "#DDE3EE"); break;
      case "leak":
        if (ev.leben > 0) { R.onLeak(now, ev.leben); if (settings.value.grafik.wackeln) this.ov.hurt(); haptik("treffer"); }
        break;
      case "heal": {
        const w = R.enemyWorld(ev.id), boss = ev.id === this.snap?.hud.boss?.id && this.snap.hud.boss.kind === "boss";
        const x = w ? w[0] : ev.x * CELL, y = w ? w[1] - w[2] : ev.y * CELL - 20;
        if (boss) { for (const dx of [-34, 0, 34]) fx.herz(x + dx, y - 20, "#7BE04A"); } else fx.herz(x, y - 12);
        break;
      }
      case "schildBruch": fx.important(() => { fx.ring(ev.x * CELL, ev.y * CELL - 20, "#8ECAE6", 150, 0.5, 8); fx.shatter(ev.x * CELL, ev.y * CELL - 24); }); fx.text(ev.x * CELL, ev.y * CELL - 80, meldung("schildWeg"), "#BDE8FF", true); R.shake(4, 0.3); break;
      case "bossPuls": {
        R.bossFx.puls(ev.x, ev.y, ev.r, ev.unit);
        if (ev.unit === "blastapopoulos") { this.ov.banner(meldung("ueberhitzt"), "", "warn"); R.shake(6, 0.4); }
        break;
      }
      case "affengeld": {
        // Wird eine verlorene Runde wiederholt, zählt nur, was dafür noch nicht gutgeschrieben ist
        const n = Math.max(0, ev.n - this.vorab);
        this.vorab -= ev.n - n;
        if (!n) break;
        profile.gibAffengeld(n);
        this.extraGeld += n;
        this.ov.toast(meldung("affengeld", { n: fmtInt(n) }), 3500, { bild: geld(n >= 100) });
        break;
      }
      case "freeze": fx.ring(ev.x * CELL, ev.y * CELL, "#BDE8FF", 46, 0.3, 4); break;
      case "shatter": fx.shatter(ev.x * CELL, ev.y * CELL - 12); break;
      case "rust": fx.text(ev.x * CELL, ev.y * CELL - 40, meldung("rostfrass"), "#E0863C"); fx.sparks(ev.x * CELL, ev.y * CELL - 12, 4, "#C1693C"); break;
      case "push": fx.dust(ev.x * CELL, ev.y * CELL, 3); break;
      case "drop": fx.dust(ev.x * CELL, ev.y * CELL, 6, "#8D99AE", 30); break;
      case "phase": {
        const [n, max] = ev.name.split("/");
        this.ov.banner(this.c.units.get(ev.unit)?.name ?? "", meldung("totenkopf", { n, max }), "warn");
        // Totenkopf erreicht: doppelter Ring, Funken; hat Vorrang vor dem Partikel-Budget
        fx.important(() => {
          fx.ring(ev.x * CELL, ev.y * CELL - 20, "#FF4D4F", 160, 0.6, 9);
          fx.ring(ev.x * CELL, ev.y * CELL - 20, "#FFE066", 100, 0.45, 5);
          fx.sparks(ev.x * CELL, ev.y * CELL - 30, 10, "#FF4D4F", 0, 0, 260);
        });
        R.shake(5, 0.35);
        haptik("phase");
        break;
      }
      case "spawn":
        if (!this.seen.has(ev.unit)) { this.neuerBallon(ev.unit); this.seen.add(ev.unit); }
        break;
      case "bossIn": {
        const u = this.c.units.get(ev.unit);
        if (u?.kind === "boss") {
          const b = this.snap?.hud.boss, stufe = b?.kind === "boss" ? b.stufe : bossStufe(this.mode, this.snap?.hud.round ?? 1);
          this.ov.bossIntro(u.name, stufe ? fill(this.mode.boss?.elite ? TP.bossElite : TP.bossStufe, { n: stufe }) : TEXTS.begriffe.boss);
        } else if (u) this.ov.banner(u.name, TEXTS.begriffe.luftschiff, "warn");
        R.shake(3, 0.3);
        break;
      }
      case "bossDown": {
        const du = this.c.units.get(ev.unit), boss = du?.kind === "boss";
        if (boss && this.mode.boss) this.bossNeu = profile.bossGeschafft(bossArtId(this.mode.boss.id, this.mode.boss.elite), stufeInRunde(this.snap?.hud.round ?? 1)) || this.bossNeu;
        fx.important(() => {
          // Rumpf zerfällt in Segmente (5.7), danach Explosion und Konfetti
          if (du) {
            const G = R.zepGeom(du.index);
            if (G) fx.segmente(ev.x * CELL, ev.y * CELL, -G.cy, G.len, G.hh, du.optik.farbe, boss ? 7 : 4);
          }
          fx.explosion(ev.x * CELL, ev.y * CELL, 2.6, "#FFC93C");
          fx.confetti(ev.x * CELL, ev.y * CELL - 40, "#FFC93C", 30);
          if (boss) { fx.confetti(ev.x * CELL - 40, ev.y * CELL - 60, "#FF5C8A", 18); fx.confetti(ev.x * CELL + 40, ev.y * CELL - 60, "#4CC9F0", 18); }
        });
        // Zeitlupe (15.3): 0,6 s auf ×0,4 – nur Solo, im Koop läuft die Zeit für alle gleich
        if (boss && !this.coop) R.slowmo(0.4, 0.6);
        // Kleine Luftschiffe platzen in späten Runden zu Dutzenden: Nur der Boss bekommt ein Banner
        if (boss) this.ov.banner(meldung("bossBesiegt"), meldung("bossBesiegtSub", { name: du?.name || "" }), "good");
        R.shake(boss ? 6 : 3, 0.4);
        break;
      }
      case "bossWarn": R.bossFx.warn(ev.towers, ev.typ, ev.t, ev.id); break;
      case "stun": {
        R.bossFx.resolve(ev.tower);
        const t = this.towerById.get(ev.tower);
        if (t) fx.text(t.x * CELL, t.y * CELL - 90, meldung("betaeubt"), "#FFE066");
        break;
      }
      case "stunBlocked": {
        R.bossFx.resolve(ev.tower);
        const t = this.towerById.get(ev.tower);
        if (t) { fx.ring(t.x * CELL, t.y * CELL - 30, "#8ECAE6", 60, 0.35, 5); fx.text(t.x * CELL, t.y * CELL - 90, meldung("geschuetzt"), "#8ECAE6"); }
        break;
      }
      case "zap": case "arcs": {
        const pts = ev.pts.map((v) => v * CELL);
        const von = ev.k === "zap" ? this.towerById.get(ev.tower) : undefined, mund = von && R.figuren.mund(von);
        if (mund) {
          pts.unshift(mund[0], mund[1] + 12);
          // Kugel: gerade Leuchtspur vom Lauf zum Ziel
          if (ev.art === "stich" || ev.art === "wucht") { const st = Math.max(von.levels.A, von.levels.B, von.levels.C); fx.bolt(pts, st >= 5 ? "#FFC531" : "#FFE9A8", 0.14, 2.4 + Math.max(0, st - 2) * 0.9, 0); break; }
        } else if (von) pts.unshift(von.x * CELL, von.y * CELL - 24);
        fx.bolt(pts, ART_COLOR[ev.art] || "#4CC9F0", ev.k === "zap" ? 0.16 : 0.12, ev.k === "zap" ? 3.5 : 2.4, ev.k === "zap" ? 1 : 0.6);
        break;
      }
      case "pulse": {
        const t = this.towerById.get(ev.tower);
        if (ev.r >= 90) { R.shake(5, 0.35); if (t) fx.ring(t.x * CELL, t.y * CELL, ART_COLOR[ev.art] || "#fff", 40 * CELL, 0.6, 10); break; }
        const px = ev.x ?? t?.x, py = ev.y ?? t?.y;
        if (px !== undefined && py !== undefined) fx.welle(px * CELL, py * CELL, ev.r * CELL, ev.art, ART_COLOR[ev.art] || "#fff", ev.x === undefined && !!t && hatFigur(t.typ));
        break;
      }
      case "boom": fx.burst(ev.x * CELL, ev.y * CELL, ev.r, ev.art, ART_COLOR[ev.art] || "#FFB703"); break;
      case "blast": fx.burst(ev.x * CELL, ev.y * CELL, ev.r, ev.art, ART_COLOR[ev.art] || "#9B5DE5"); R.shake(ev.r >= 2.4 ? 4 : 3, 0.2); break;
      case "kreisel": {
        const t = this.towerById.get(ev.tower);
        if (t) fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", ev.r * CELL * 2, 0.5, 5);
        break;
      }
      case "zoneGone": fx.puff(ev.x * CELL, ev.y * CELL - 4, "#C9B79C"); break;
      case "shot": {
        const t = old.get(ev.tower) || this.towerById.get(ev.tower);
        if (t && !hatFigur(t.typ)) fx.flash(t.x * CELL + Math.cos(ev.angle) * t.r * CELL * 1.1, t.y * CELL - t.r * CELL * 1.25 + Math.sin(ev.angle) * t.r * CELL * 0.5, ev.angle, 11);
        break;
      }
      case "haufen": {
        const t = this.towerById.get(ev.tower) || old.get(ev.tower);
        if (t) R.figuren.onWurf(ev.id, t.x, t.y, now);
        break;
      }
      case "form": {
        const t = this.towerById.get(ev.tower) || old.get(ev.tower);
        R.figuren.onForm(ev.tower, ev.form, now);
        if (t) { fx.ring(t.x * CELL, t.y * CELL - 20, ev.form === 3 ? "#6BE04A" : ev.form === 2 ? "#FF5CF0" : "#4F9BFF", 60, 0.4, 7); fx.sparks(t.x * CELL, t.y * CELL - 30, 8, ev.form === 3 ? "#B9FF6B" : ev.form === 2 ? "#FF9BF6" : "#FFE27A", 0, 0, 200); }
        break;
      }
      case "opfer": {
        // Der geopferte Turm löst sich in Licht auf, das zum Tempel fliegt
        const t = this.towerById.get(ev.tower) || old.get(ev.tower);
        fx.ring(ev.x * CELL, ev.y * CELL - 16, "#FFC02E", 70, 0.6, 8);
        if (t) { const dx = t.x - ev.x, dy = t.y - ev.y, l = Math.hypot(dx, dy) || 1; fx.sparks(ev.x * CELL, ev.y * CELL - 24, 14, "#FFE27A", dx / l, dy / l, 420); fx.ring(t.x * CELL, t.y * CELL - 30, "#FFE27A", 150, 0.8, 10); }
        break;
      }
      case "wind": if (!fx.reduceMotion) { fx.ring(ev.x * CELL, ev.y * CELL, "#DDF2FF", ev.r * CELL * 1.7, 0.45, 6); fx.dust(ev.x * CELL, ev.y * CELL, 5, "#EAF6FF", ev.r * CELL * 0.8); } break;
      case "geld": {
        const t = this.towerById.get(ev.tower);
        if (t && t.owner !== this.me) break;
        fx.coins(ev.x * CELL, ev.y * CELL - 34, ev.n);
        break;
      }
      case "kiste": {
        const t = this.towerById.get(ev.tower);
        R.figuren.flieger.onKiste(ev.x, ev.y, ev.n, ev.leben, now);
        if (ev.n && t?.owner === this.me) setTimeout(() => fx.coins(ev.x * CELL - 22, ev.y * CELL - 30, ev.n), 1400);
        if (ev.leben) setTimeout(() => fx.text(ev.x * CELL + 22, ev.y * CELL - 34, "+" + ev.leben, "#FF8FA0"), 1500);
        break;
      }
      case "bombe": {
        const t = this.towerById.get(ev.tower);
        R.figuren.flieger.onBombe(ev.x, ev.y, ev.dauer, (t?.levels.B ?? 0) >= 5, now);
        break;
      }
      case "haftbombe": R.figuren.zauber.onHaftbombe(ev.tower, ev.id, ev.x, ev.y, ev.dauer, (this.towerById.get(ev.tower)?.levels.C ?? 0) >= 5, now); break;
      case "trank": {
        R.figuren.zauber.onTrank(ev.tower, ev.x, ev.y, ev.dauer, now);
        setTimeout(() => { fx.ring(ev.x * CELL, ev.y * CELL - 20, "#FF9B3C", 58, 0.35, 5); fx.sparks(ev.x * CELL, ev.y * CELL - 26, 8, "#FFC27A", 0, -60, 170); }, ev.dauer * 1000);
        break;
      }
      case "ranke": R.figuren.zauber.onRanke(ev.id, ev.x, ev.y, ev.dauer, now); break;
      case "gold": R.figuren.zauber.onGold(ev.id); fx.sparks(ev.x * CELL, ev.y * CELL - 16, 6, "#FFD75A", 0, 0, 150); fx.glint(ev.x * CELL, ev.y * CELL - 16, "#FFC531", 16); break;
      case "geschrumpft": fx.puff(ev.x * CELL, ev.y * CELL - 14, "#FF9BE8", 15); fx.glint(ev.x * CELL, ev.y * CELL - 14, "#FF4FC0", 13); break;
      case "lied": R.figuren.zauber.onLied(ev.x, ev.y, ev.r, now); break;
      case "griff": {
        const t = this.towerById.get(ev.tower);
        R.figuren.zauber.onGriff(ev.tower, ev.pts, t?.levels.A ?? 3, now);
        for (let i = 0; i < Math.min(ev.pts.length, 10); i += 2) fx.hit(ev.pts[i] * CELL, ev.pts[i + 1] * CELL - 12, "wucht");
        break;
      }
      case "kombo": R.figuren.zauber.onKombo(ev.x, ev.y, ev.art, ev.stufe, now); break;
      case "welle": R.figuren.zauber.onWelle(ev.dauer, now); if (!fx.reduceMotion) R.shake(4, ev.dauer * 0.8); break;
      case "wache":
        // Landet nach dem Wurf des Pioniers (Fallen fallen einfach auf den Weg)
        setTimeout(() => { fx.dust(ev.x * CELL, ev.y * CELL, 6, "#E9DCC0", 24); if (ev.id) fx.sparks(ev.x * CELL, ev.y * CELL - 12, 5, "#FFE27A", 0, -40, 130); }, ev.id ? 430 : 260);
        break;
      case "schaum": {
        const t = this.towerById.get(ev.tower), m = t && R.figuren.mund(t);
        if (m) for (let i = 0; i < 6; i++) { const q = i / 5; setTimeout(() => fx.puff(m[0] + (ev.x * CELL - m[0]) * q, m[1] + (ev.y * CELL - m[1]) * q - Math.sin(q * Math.PI) * 18, "#F4FBFF", 9 + i * 2), i * 28); }
        break;
      }
      case "schnapp": R.figuren.hilfe.onSchnapp(ev.x, ev.y, now); fx.hit(ev.x * CELL, ev.y * CELL - 14, "stich"); break;
      case "takt": R.figuren.hilfe.onTakt(ev.tower, ev.x, ev.y, now); fx.ring(ev.x * CELL, ev.y * CELL - 16, "#5FD3FF", 110, 0.45, 8); fx.sparks(ev.x * CELL, ev.y * CELL - 30, 12, "#BFEFFF", 0, 0, 260); break;
      case "biss": R.figuren.hilfe.onBiss(ev.x, ev.y, ev.art, now); if (ev.art % 10 >= 4) R.shake(ev.art % 10 - 2, 0.18); break;
      case "stampfen": R.figuren.hilfe.onStampfen(ev.x, ev.y, ev.r, now); fx.dust(ev.x * CELL, ev.y * CELL, 14, "#E9DCC0", 60); R.shake(ev.r > 20 ? 7 : 4, 0.35); break;
      case "sog": R.figuren.hilfe.onSog(ev.tower, ev.x, ev.y, now); break;
      case "schredder": {
        const t = this.towerById.get(ev.tower), m = t && R.figuren.mund(t);
        if (m) { fx.shard(m[0], m[1], ["#E5312B", "#3D8BE0", "#FFC531", "#7DEB3C"][this.fetzenNr++ % 4]); if (t.levels.B >= 3) fx.sparks(m[0], m[1], 2, "#FFC27A", 0, -40, 150); }
        break;
      }
      case "auswurf": { const t = this.towerById.get(ev.tower), m = t && R.figuren.mund(t); fx.puff(m?.[0] ?? ev.x * CELL, m?.[1] ?? ev.y * CELL, "#F2F5FB", 20); fx.ring(m?.[0] ?? ev.x * CELL, m?.[1] ?? ev.y * CELL, "#FFFFFF", 46, 0.28, 5); break; }
      case "fetzen": R.figuren.hilfe.onFetzen(ev.tower, ev.x, ev.y, now); break;
      case "harpune": R.figuren.flieger.onHarpune(ev.tower, ev.id, ev.x, ev.y, ev.dauer, now); break;
      case "loch": R.figuren.onLoch(ev.x, ev.y, ev.dauer, now); R.shake(4, 0.5); break;
      case "wechsel":
        for (const [x, y] of [[ev.x, ev.y], [ev.x2, ev.y2]]) { fx.ring(x * CELL, y * CELL - 14, "#8E4BFF", 95, 0.5, 9); fx.smoke(x * CELL, y * CELL - 18, 9); fx.sparks(x * CELL, y * CELL - 24, 10, "#C77BFF", 0, 0, 240); }
        break;
      case "place":
        R.onPlace(ev.tower, ev.x, ev.y, now, false);
        if (ev.owner === this.me) { if (settings.value.steuerung.panelNachBau) this.neuGebaut = ev.tower; haptik("setzen"); this.tut?.signal("place"); if (profile.isNew(ev.typ)) { profile.markUsed(ev.typ); this.bar.refreshBadges(); } }
        break;
      case "upgrade": {
        const t = old.get(ev.tower);
        if (t) R.onUpgrade(ev.tower, ev.path, t.x, t.y, now, t.levels[ev.path] + 1);
        if (t?.owner === this.me) { this.tut?.signal("upgrade"); haptik(ev.stufe >= 5 ? "stufe5" : "upgrade"); }
        break;
      }
      case "sell": {
        const t = old.get(ev.tower);
        if (t) R.onSell(t, now);
        if (ev.owner === this.me) {
          haptik("verkaufen");
          fx.coins(ev.x * CELL, ev.y * CELL - 30, ev.kerne);
          const [cx, cy] = R.toClient(ev.x, ev.y - 0.6);
          this.ov.coinArc(cx, cy, this.root.querySelector(".pill-kerne"), Math.min(5, 2 + Math.floor(ev.kerne / 150)));
        }
        break;
      }
      case "ability": {
        const t = old.get(ev.tower) || this.towerById.get(ev.tower);
        if (t && Math.hypot(ev.x - t.x, ev.y - t.y) > 0.3) { fx.ring(ev.x * CELL, ev.y * CELL, "#9B5DE5", 2.4 * CELL, 0.5, 6); fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", 1.5 * CELL, 0.4, 5); }
        else if (t) fx.ring(t.x * CELL, t.y * CELL, "#9B5DE5", Math.min(t.range, 8) * CELL, 0.6, 7);
        this.ov.banner(ev.name + "!", "", "small");
        if (t) R.onAbility(t.id, now);
        if (t?.owner === this.me) {
          this.tut?.signal("ability");
          haptik("faehigkeit");
          const taste = this.abilBar.querySelector<HTMLElement>(`.abil[data-typ="${this.faehigkeitKey(t, ev.nr ?? 0)}"]`);
          if (taste) neuStarten(taste, "blitz");
        }
        break;
      }
      case "heldStufe": {
        const t = old.get(ev.tower) || this.towerById.get(ev.tower), def = t && this.c.tower.get(t.typ);
        if (!t || !def?.held) break;
        R.onUpgrade(ev.tower, "A", t.x, t.y, now, ev.stufe === def.pfade.A.length + 1 ? 5 : 1);
        fx.text(t.x * CELL, t.y * CELL - 70, fill(TEXTS.ui.panel.heldStufe, { n: ev.stufe }), "#FFD75A", true, 1.3);
        if (t.owner !== this.me) break;
        haptik("upgrade");
        const neu = def.held.faehigkeiten.find((f) => f.ab === ev.stufe);
        if (neu) this.ov.toast(fill(TP.heldKommt, { name: def.name, was: neu.name }), 3500, { bild: towerIconUrl(def), info: true, on: () => this.select(t.id) });
        break;
      }
      case "cleared": {
        const o = this.map.def.hindernisse.find((x) => x.id === ev.obstacle);
        if (o) { fx.dust(o.position[0] * CELL, o.position[1] * CELL, 10, "#E8C98F", 40); fx.leaves(o.position[0] * CELL, o.position[1] * CELL + 40, 4); }
        if (this.selectedObstacle === ev.obstacle) this.closeObstacle();
        break;
      }
      case "presse": {
        R.presseT = 0;
        haptik("upgrade");
        // Aufprall: Staub an den Kanten, sobald die Platte unten ist
        const d = this.map.def.presse;
        if (d) window.setTimeout(() => { if (this.disposed) return; for (const s of [-1, -0.5, 0, 0.5, 1]) fx.dust((ev.x + (s * d.breite) / 2) * CELL, (ev.y + d.tiefe / 2) * CELL, 5, "#D9B48A", 50); R.shake(5, 0.3); }, (ev.dauer * 1000) / Math.max(1, this.speed));
        break;
      }
      case "roundStart": {
        this.announced.clear();
        const pv = this.snap?.hud.preview;
        const neu = pv?.luftschiff && neuInRunde(this.c, this.mode, ev.round).includes(pv.luftschiff) ? pv.luftschiff : "", name = (id: string) => this.c.units.get(id)?.name ?? id;
        const sub = pv?.boss ? meldung("bossKommt", { name: name(pv.boss.id) }) : neu ? meldung("luftschiffKommt", { name: name(neu) }) : "";
        this.ov.banner(meldung("runde", { n: ev.round }), sub, sub ? "warn" : "");
        if (pv) for (const m of pv.modifikatoren) this.neuerZusatz(m);
        this.hud.closePreview();
        this.tut?.signal("roundStart");
        break;
      }
      case "karte": this.mapEvent(ev.typ, ev.state); break;
      case "roundEnd":
        this.laufend = []; R.kraft.schluss();
        if (this.seen.size) profile.see(this.seen);
        this.verteileTurmXp(ev.round);
        if (ev.round > this.bezahlt) this.vorab = 0;
        if (this.frei) this.freiRunde(ev.round);
        if (!this.ended) { this.ov.banner(fill(TP.rundeGeschafft, { n: ev.round }), "", "small good"); this.ansagen(ev.round); }
        break;
      case "ernte": {
        const mein = ev.owner === this.me;
        // Der Markt verkauft am Stand: Betrag über der Plantage statt über der Banane
        const t = ev.art === ERNTE.markt ? this.towerById.get(ev.tower) : undefined;
        if (t) R.ernte.onMarkt(ev.x, ev.y, t, !!ev.kiste);
        if (mein) fx.coins((t?.x ?? ev.x) * CELL, (t ? t.y - t.r * 1.6 : ev.y) * CELL - 6, ev.wert);
        // Selbst getippte Bananen fliegen schon seit dem Tippen; Mitspieler und Fähigkeit lösen den Flug hier aus
        if (ev.art === ERNTE.markt || (ev.art === ERNTE.tippen && ev.by === this.me)) break;
        if (mein) this.flug(ev.x, ev.y, ev.owner, !!ev.kiste);
        break;
      }
      case "reife": if (ev.stufe === 3) fx.blubb(ev.x * CELL, ev.y * CELL); break;
      case "sack": if (ev.owner === this.me) this.sackSumme += ev.n; break;
      case "bank": {
        if (ev.owner !== this.me) break;
        const [sx, sy] = sackOrt(ev);
        fx.coins(sx * CELL, sy * CELL, ev.n);
        if (ev.auto || ev.by !== this.me) this.flug(sx, sy, ev.owner, false, 3);
        break;
      }
      case "schuldenfrei": if (ev.owner === this.me) this.ov.toast(TP.kreditFertig, 2600, { icon: "banane" }); break;
      case "kraft": this.kraftEreignis(ev, now); break;
      case "ernteZahlt": if (ev.owner === this.me) { this.ov.toast(fill(TK.ernteZahlt, { n: fmtInt(ev.n) }), 3500, { icon: "k_ernte" }); this.flug(16, 9, ev.owner, false, 4); } break;
      case "roboter": fx.ring(ev.x * CELL, ev.y * CELL - 22, "#FFC531", 46, 0.4, 5); fx.sparks(ev.x * CELL, ev.y * CELL - 40, 6, "#FFE27A", 0, -40, 140); break;
      case "schild": this.hud.schildTreffer(); break;
      case "transfer": this.coopBar?.transfer(ev.from, ev.to, ev.n); break;
      case "adopt": {
        const who = this.owners?.get(ev.owner)?.name;
        if (who) this.ov.toast(ev.owner === this.me ? meldung("adoptIch") : meldung("adoptAndere", { name: who }));
        break;
      }
      case "sieg": this.ended = true; setTimeout(() => this.finish("sieg"), 1200); break;
      case "niederlage": this.ended = true; setTimeout(() => this.finish("niederlage"), 900); break;
      default: break;
    }
  }

  /** Kennung der Spielart („Standard“ = Schwierigkeit) und ihr Name für Anzeigen. */
  private readonly artId: string;
  private readonly name: string;
  /** Nach dem Sieg ohne letzte Runde weitergespielt: Medaille und XP sind schon verbucht. */
  private frei: boolean;
  /** Für so viele Runden gab es schon XP (die verlorene Runde wird wiederholt). */
  private bezahlt = 0;
  /** Affengeld, das für die wiederholte Runde schon gutgeschrieben ist. */
  private vorab = 0;
  /** Spielzeit und Schichten, die schon in der Gesamtstatistik stehen (fortgesetzt bzw. Freispiel). */
  private vorher = 0;
  private schichtenVorher = 0;
  private zaeheVorher = 0;
  /** Turm-XP dieser Partie je Turmart (für den Endbildschirm). */
  private turmXp: Record<string, number> = {};
  /** Freies Spiel: in dieser Partie verdientes Affengeld und ob der Rekord der Karte gefallen ist. */
  private freiGeld = 0;
  private rekordNeu = false;
  /** Freies Spiel, Runde geschafft: Rekord der Karte und alle zehn Runden ein wenig Affengeld. */
  private freiRunde(runde: number): void {
    const n = freiAffengeld(this.mode, runde, this.map.def.schwierigkeit);
    // Der erste Eintrag einer Karte ist kein gefallener Rekord, den man feiern müsste
    const alt = profile.value.rekorde[this.opts.mapId] ?? 0, neu = profile.freiRunde(this.opts.mapId, runde + 1, n);
    if (neu && alt && !this.rekordNeu) this.ov.toast(fill(TP.rekordNeu, { n: runde + 1 }), 3500, { icon: "stern", info: true });
    this.rekordNeu ||= neu;
    this.freiGeld += n;
    if (n) this.ov.toast(fill(TP.freiGeld, { n }), 3500, { bild: geld(false) });
  }
  /** Affengeld aus goldenen Ballons und besiegten Bossen dieser Partie; es ist schon gutgeschrieben. */
  private extraGeld = 0;
  /** Boss-Kampf: In dieser Partie ist eine Stufe zum ersten Mal gefallen. */
  private bossNeu = false;
  /** Volle Hülle eines Ballons in dieser Runde (Fortified, doppelte Luftschiffe, ab Runde 81 stärker). */
  private huelle(u: UnitDef, fort: boolean): number {
    return huelleVon(u, fort, this.snap?.hud.round ?? 1, this.mode.luftschiffFaktor ?? 1);
  }
  /** Nach jeder geschafften Runde: XP für die eigenen Türme auf dem Feld. Reicht sie neu für eine Stufe, sagt es eine Meldung. */
  private verteileTurmXp(runde: number): void {
    const eigene = this.towers.filter((t) => t.owner === this.me && !t.held);
    if (!eigene.length || this.mode.sandkasten) return;
    // Affenwissen: mehr Turm-XP, für Militäraffen und je Held auf dem Feld noch etwas mehr
    const grund = rundenTurmXp(profile.pr, { runde, artFaktor: xpFaktor(this.artId), modus: this.mode.id, kartenSchwierigkeit: this.map.def.schwierigkeit, spieler: this.opts.coop ? this.opts.coop.info.players.length : 1 }, eigene);
    const helden = this.towers.filter((t) => t.held).length, S = this.stand;
    const plus = S.leer ? grund : Object.fromEntries(Object.entries(grund).map(([id, n]) => [id, Math.round(n * (1 + S.regel("xp") + (this.c.tower.get(id)!.kategorie === "Militär" ? S.regel("militaerXp") : 0) + S.regel("xpProHeld") * helden))]));
    const defs = Object.keys(plus).map((id) => this.c.tower.get(id)!), vorher = new Set(defs.filter((d) => profile.kannAufwerten(d)));
    profile.gibTurmXp(plus);
    for (const [id, n] of Object.entries(plus)) this.turmXp[id] = (this.turmXp[id] || 0) + n;
    const neu = defs.find((d) => !vorher.has(d) && profile.kannAufwerten(d));
    if (neu && !this.tut?.active && !this.ended) this.ov.toast(fill(TP.turmXpReicht, { name: neu.name }), 3500, { bild: towerIconUrl(neu), info: true, on: () => { const t = this.towers.find((x) => x.typ === neu.id && x.owner === this.me); if (t) this.select(t.id); } });
  }

  /** Erste Begegnung mit einem Ballon überhaupt: Meldung mit Bild und seinen Immunitäten. */
  private neuerBallon(id: string): void {
    const u = this.c.units.get(id);
    if (!u || u.kind !== "ballon" || this.tut?.active || profile.hasSeen(id)) return;
    const arten = u.immun.map((a) => DMG_NAME[a] || a).join(", ");
    this.ov.toast(fill(arten ? TP.neuerBallonImmun : TP.neuerBallon, { name: u.name, arten }), 3500, { bild: this.hud.enemyIcon(id), info: true });
  }

  /** Erste Runde mit Camo, Regrow oder Fortified in dieser Partie: kurz ansagen, solange der Hinweis dazu nicht schon da war. */
  private neuerZusatz(m: string): void {
    if (this.zusaetze.has(m) || this.tut?.active) return;
    this.zusaetze.add(m);
    if (profile.value.hinweise.includes(m)) return;
    const z = this.c.modifiers.find((x) => x.id === m)!;
    this.ov.toast(fill(TP.neuerZusatz, { name: MOD_NAME[m], text: z.deutsch }), 3500, { icon: m === "camo" ? "getarnt" : m, info: true });
  }

  /** Nach der Runde: Boss oder ein neues Luftschiff ankündigen, beim ersten Mal auf das Autospeichern hinweisen. */
  private ansagen(runde: number): void {
    const sagen = (id: string, k: number, naechste: string, in2: string) => this.ov.toast(fill(k === 1 ? naechste : in2, { n: k, name: this.c.units.get(id)?.name ?? id }), 3000, { bild: this.hud.enemyIcon(id) });
    for (const k of [1, 2]) {
      if (bossStufe(this.mode, runde + k)) { sagen(this.mode.boss!.id, k, TP.bossNaechste, TP.bossIn); return; }
      const neu = this.mode.freiAb ? undefined : neuInRunde(this.c, this.mode, runde + k).find((id) => this.c.units.get(id)?.kind === "luftschiff");
      if (neu) { sagen(neu, k, TP.luftschiffNaechste, TP.luftschiffIn); return; }
    }
    if (!this.coop && !this.opts.tutorial && !this.gespeichertGemeldet) { this.gespeichertGemeldet = true; this.ov.toast(TP.gespeichert, 2000, { icon: "haken" }); }
  }

  /** Kartenereignisse ankündigen (Warnung vorher, Beginn, bei Gezeiten auch die Ebbe). */
  private mapEvent(typ: MapEffectType, state: number): void {
    const t = MAP_EVENT_TEXT[typ];
    if (!t || state === 0) return;
    // Häufige Ereignisse (Zyklus unter 40 s) nur einmal pro Runde ansagen, das Bild zeigt sie ohnehin
    const e = this.map.def.karteneffekte.find((x) => x.typ === typ);
    if (e && "zyklus" in e && e.zyklus < 40) {
      if (this.announced.has(typ + state)) return;
      this.announced.add(typ + state);
    }
    if (state === 1 && t.warn) this.ov.banner(t.warn, t.warnSub || "", "small warn");
    else if (state === 2 && t.on) this.ov.banner(t.on, t.onSub || "", "small" + (t.bad === false ? " good" : " warn"));
    else if (state === 3 && t.end) this.ov.toast(t.end, 1800);
  }

  private frameUi(now: number): void {
    if (this.dmgAcc.size) this.flushDamage(performance.now() / 1000);
    const s = this.snap;
    if (!s) return;
    this.updateEnemyTip(s);
    const kerne = this.kerne;
    if (this.coop) this.frameCoop(s, now);
    this.hud.update(s.hud, kerne, this.link.speed, this.paused, now);
    this.sand?.update(s.hud.round, s.hud.phase === "bau");
    const ich = s.hud.players.find((p) => p.id === this.me);
    this.hud.setSchulden(ich?.schulden ?? 0);
    this.bar.setRabatt(this.rabatt, GRATIS_TURM, ich?.gutscheine ?? 0);
    this.bar.preise((ich?.erste ?? []).join());
    const kampf = s.hud.phase === "kampf";
    this.kraefte?.update({ vorrat: ich?.kraefte ?? {}, kampf, ernte: !!ich?.ernte });
    this.laufend = this.laufend.filter((l) => l.bis > this.uhr());
    this.hud.setWirkungen(this.laufend.map((l) => ({ icon: l.kraft.icon, text: fill(TK.laufend, { name: l.kraft.name, n: Math.ceil(l.bis - this.uhr()) }), n: Math.ceil(l.bis - this.uhr()) })), !!ich?.ernte, s.hud.schild ?? null);
    this.bar.update(kerne);
    if (kerne !== this.kerneSeen) { this.kerneSeen = kerne; if (this.panel.open) this.panel.refresh(this.towerById.get(this.selected!), kerne); if (this.selectedObstacle) this.renderObstacleTip(); }
    // Ghost bei Kerne-Änderung neu bewerten
    if (this.ghost) this.updateGhost(this.ghost.x, this.ghost.y);
    // Fähigkeiten-Leiste: ein Knopf je Turmart (eigene Türme mit freigeschalteter Fähigkeit)
    const groups = new Map<string, AbilGruppe>();
    for (const t of this.towers) {
      if (!t.abilityUnlocked || t.owner !== this.me) continue;
      const o = this.twOffset(t.id);
      // Helden haben zwei Fähigkeiten und damit zwei Knöpfe
      const zweite = t.held && this.c.tower.get(t.typ)?.held?.faehigkeiten[1];
      for (const nr of zweite && t.held!.stufe >= zweite.ab ? [0, 1] : [0]) {
        const cd = o >= 0 ? s.tw[o + (nr ? 7 : 3)] : 0, act = o >= 0 && !nr ? s.tw[o + 4] : 0, k = this.faehigkeitKey(t, nr);
        let g = groups.get(k);
        if (!g) { g = { typ: t.typ, nr, k, ids: [], ready: [], cd: Infinity, max: 1, act: false }; groups.set(k, g); }
        g.ids.push(t.id);
        if (cd <= 0) g.ready.push(t.id);
        if (cd < g.cd) { g.cd = cd; g.max = Math.max(1, nr && zweite ? zweite.abklingzeit : t.abilityMax); }
        if (act > 0) g.act = true;
      }
    }
    // Affenwissen: eine Fähigkeit für alle Türme einer Art
    if (!this.stand.leer) for (const t of this.towers) {
      const a = t.owner === this.me ? this.stand.aktion(t.typ) : null;
      if (!a || groups.has("wissen:" + a.id)) continue;
      const cd = Math.max(0, ((ich?.aktionBis?.[a.id] ?? 0) - s.tick) / 60);
      groups.set("wissen:" + a.id, { typ: t.typ, nr: 9, k: "wissen:" + a.id, ids: [t.id], ready: cd > 0 ? [] : [t.id], cd, max: a.abklingzeit, act: cd > a.abklingzeit - a.dauer, aktion: a });
    }
    const order = [...groups.values()].sort((a, b) => this.c.towers.findIndex((d) => d.id === a.typ) - this.c.towers.findIndex((d) => d.id === b.typ) || a.nr - b.nr || a.k.localeCompare(b.k));
    this.abilGroups = order;
    const key = order.map((g) => g.k + ":" + g.ids.length).join(",");
    if (key !== this.abilKey) {
      this.abilKey = key;
      this.abilBar.innerHTML = "";
      order.forEach((g, i) => {
        const def = this.c.tower.get(g.typ)!, kann = g.aktion ?? this.faehigkeitVon(g.ids[0], g.nr)!;
        const hk = i < 9 ? `<kbd>${i + 1}</kbd>` : "";
        const cv = turmFigur(def);
        const b = button("abil", `<i class="ab-ring"></i><b class="ab-rest"></b><span class="ab-art">${icon(kann.icon || "faehigkeit")}</span>${hk}<em class="ab-n"></em>`, () => this.abilityGroup(i), `${kann.name} – ${def.name}${i < 9 ? ` (${i + 1})` : ""}`);
        b.dataset.typ = g.k;
        b.classList.toggle("held", !!def.held); b.classList.toggle("wissen", !!g.aktion);
        b.prepend(cv);
        this.abilBar.append(b);
      });
    }
    const btns = this.abilBar.children;
    for (let i = 0; i < order.length && i < btns.length; i++) {
      const b = btns[i] as HTMLElement, g = order[i];
      b.style.setProperty("--k", String(g.ready.length ? 0 : g.cd / g.max));
      // Glockenton, wenn eine Fähigkeit nach dem Abklingen wieder bereit ist (Kapitel 8)
      const bereit = g.ready.length > 0;
      if (bereit && this.abilWartet.delete(g.k)) audio.play("ui_bereit");
      else if (!bereit) this.abilWartet.add(g.k);
      b.classList.toggle("ready", bereit);
      b.classList.toggle("running", g.act);
      const n = b.querySelector(".ab-n") as HTMLElement;
      const txt = g.ids.length > 1 ? `${g.ready.length}/${g.ids.length}` : "";
      if (n.textContent !== txt) n.textContent = txt;
      const rest = b.querySelector(".ab-rest") as HTMLElement, sek = g.ready.length ? "" : String(Math.ceil(g.cd));
      if (rest.textContent !== sek) rest.textContent = sek;
    }
    if (this.panel.open && this.selected !== null) {
      const o = this.twOffset(this.selected);
      if (o >= 0) this.panel.tickAbility(s.tw[o + 3], s.tw[o + 4], s.tw[o + 7]);
      this.panel.tickFarm(s.hud.phase === "kampf" ? this.uhr() : null);
    }
  }

  private twOffset(id: number): number {
    const s = this.snap!;
    for (let i = 0; i < s.twN; i++) if (s.tw[i * TW_STRIDE] === id) return i * TW_STRIDE;
    return -1;
  }

  /** Automatische Qualitätsstufe (quality.ts): 3 s unter 40 FPS → Auflösung und Partikel senken. */
  private watchFps(dt: number): void {
    this.fpsAcc.t += dt; this.fpsAcc.n++;
    if (this.fpsAcc.t < 0.5) return;
    const fps = this.fpsAcc.n / this.fpsAcc.t;
    this.fpsAcc = { t: 0, n: 0 };
    if (document.hidden) return;
    const q = { slowT: this.slowT, dprCap: this.dprCap, density: this.autoDensity };
    const lowered = autoQualityStep(q, fps, this.autoQuality, window.devicePixelRatio || 1);
    this.slowT = q.slowT;
    if (lowered) {
      const aufloesung = q.dprCap !== this.dprCap;
      this.dprCap = q.dprCap;
      this.autoDensity = q.density;
      this.renderer.fx.density = this.baseDensity * this.autoDensity;
      if (aufloesung) this.layout();
    }
  }

  /** Immer sichtbarer Kern der Karte. Türme am Rand (alte Spielstände, Mitspieler) weiten ihn. */
  private kern: Kern | null = null;
  private pruefeKern(tuerme: readonly TowerView[]): void {
    const k = this.kern;
    if (!k || !tuerme.some((t) => t.x < k.x0 + 0.2 || t.x > k.x1 - 0.2 || t.y < k.y0 + 0.2 || t.y > k.y1 - 0.2)) return;
    const neu = kartenKern(this.map.def, tuerme);
    if (neu.x0 === k.x0 && neu.x1 === k.x1 && neu.y0 === k.y0 && neu.y1 === k.y1) return;
    this.kern = neu;
    this.layout();
  }

  /** Fenster aufteilen: Feld immer 16:9 und so weit herangeholt, wie der Kern der Karte passt; Leiste rechts oder Dock unten. `weich`: Wechsel beim Drehen einblenden. */
  layout(weich = false): void {
    const W = window.innerWidth, H = window.innerHeight;
    applyFontScale();
    const alt = this.auf?.klasse;
    const a = this.auf = teileAuf(W, H, this.waechter.hover, settings.value.steuerung.layout, this.safeRand(), (this.kern ??= kartenKern(this.map.def)));
    this.renderer.layout(a.feld, Math.min(window.devicePixelRatio || 1, this.dprCap), a.flaeche);
    const st = this.root.style, px = (k: string, v: number) => st.setProperty(k, v.toFixed(1) + "px");
    // Ränder des sichtbaren Feldes: Was herangeholt über die Fläche ragt, zählt nicht mit
    const fr = a.flaeche.left + a.flaeche.width, fu = a.flaeche.top + a.flaeche.height;
    px("--field-l", Math.max(0, a.feld.left)); px("--field-t", Math.max(0, a.feld.top));
    px("--field-r", W - Math.min(fr, a.feld.left + a.feld.width)); px("--field-b", H - Math.min(fu, a.feld.top + a.feld.height));
    px("--leiste", a.leiste); px("--flaeche-b", a.dock ? a.leiste : 0); px("--flaeche-r", a.dock ? 0 : a.leiste);
    px("--panel-w", a.panel); px("--sheet-h", a.sheet);
    if (alt !== a.klasse) {
      for (const k of ["L", "D", "K", "P", "hoch"]) this.root.classList.toggle("lay-" + k, k === a.klasse);
      this.root.classList.toggle("dock", a.dock);
      this.bar.dock = a.dock;
      // Fähigkeiten: im Querformat unten auf dem Feld, im Dock neben der Start-Gruppe
      if (a.dock) this.bar.fuss.prepend(this.abilBar); else this.hud.el.after(this.abilBar);
      if (weich && alt && !this.ov.reduceMotion) { neuStarten(this.root, "wechsel"); }
    }
    this.panel.breite = a.dock ? 380 : a.panel;
    const sel = this.selected !== null ? this.towerById.get(this.selected) : undefined;
    if (sel && this.panel.open) this.panel.setSide(this.panelSeite(sel));
    this.kamera(true);
    // Handy hochkant: nur der Hinweis „Bitte Gerät drehen“, die Partie ruht so lange
    const hoch = a.klasse === "hoch";
    this.root.classList.toggle("portrait", hoch);
    if (hoch && !this.paused) { this.autoPaused = true; this.setPaused(true); }
    else if (!hoch && this.autoPaused && !this.userPaused) { this.autoPaused = false; this.setPaused(false); }
    if (this.selectedObstacle) this.renderObstacleTip();
  }

  private probe: HTMLElement | null = null;
  /** Sicherheitsränder des Geräts (Notch, Home-Balken). */
  private safeRand(): { t: number; r: number; b: number; l: number } {
    if (!this.probe) {
      this.probe = h("div", { style: { position: "absolute", visibility: "hidden", padding: "var(--sat) var(--sar) var(--sab) var(--sal)" } });
      this.root.append(this.probe);
    }
    const cs = getComputedStyle(this.probe), n = (v: string) => parseFloat(v) || 0;
    return { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
  }

  private panelSeite(v: TowerView): "left" | "right" | "sheet" { return this.auf.dock ? "sheet" : v.x < 16 ? "right" : "left"; }

  /** Hochformat: Würde das Sheet den gewählten Turm verdecken, rückt das Feld sanft nach oben; beim Schließen zurück. */
  private kamera(sofort = false): void {
    const v = this.selected !== null ? this.towerById.get(this.selected) : undefined;
    let hub = 0;
    if (this.auf.dock && v && this.panel.open) {
      const fuss = this.renderer.ruheTop + (v.y + v.r) * CELL * this.renderer.ppu;
      // Lage ohne laufende Einblendung: Unterkante des Sheets minus seine Höhe
      const oben = window.innerHeight - this.bar.fuss.offsetHeight - this.panel.el.offsetHeight;
      hub = kameraHub(fuss, oben, 18, this.auf.feld.top + this.auf.feld.height);
    }
    this.renderer.hub(hub, sofort);
    this.root.style.setProperty("--hub", hub.toFixed(1) + "px");
  }

  // ---------------- Koop ----------------

  private get myReady(): boolean { return !!this.coop?.room?.players.find((p) => p.id === this.me)?.ready; }

  private setupCoop(cc: CoopClient): void {
    this.owners = new Map();
    const info = cc.startInfo, n = info?.players.length ?? 0, teilung = teilungFuer(info?.teilung, n);
    if (info && teilung !== "ganz") {
      this.bereiche = { teilung, n, ich: info.players.findIndex((p) => p.id === this.me), teile: info.players.map((p) => ({ id: p.id, nr: p.id.toUpperCase(), name: p.name, farbe: p.farbe ?? "#FFFFFF", frei: false })), bis: Infinity };
    }
    if (cc.room) this.onRoom(cc.room);
    this.panel.coop = { me: this.me, host: cc.isHost, look: (id) => this.owners?.get(id) };
    if (this.coopBar) this.coopBar.reduceMotion = this.ov.reduceMotion;
    this.coopOff.push(cc.on((m) => this.onServer(m)), cc.onStatus((st) => this.onConn(st.state, st.text)));
    // Schon während des Wiederverbindens gestartet: Zustand gleich zeigen
    if (cc.status.state !== "offen") this.onConn(cc.status.state, cc.status.text);
  }

  private onRoom(room: RoomView): void {
    for (const p of room.players) { const L = lookOf(p.slot); this.owners!.set(p.id, { farbe: L.farbe, form: L.form, name: p.name }); }
    if (this.bereiche) for (const t of this.bereiche.teile) t.frei = (room.players.find((p) => p.id === t.id)?.status ?? "weg") === "weg";
    const host = room.players.find((p) => p.id === this.me)?.host ?? false;
    if (this.panel.coop && this.panel.coop.host !== host) {
      this.panel.coop = { ...this.panel.coop, host };
      if (this.selected !== null) this.panel.refresh(this.towerById.get(this.selected), this.kerne);
    }
    this.hud.setRole(host ? "host" : "gast");
    if (!host) this.results?.coopPhase(room.phase);
  }

  private onServer(m: ServerMsg): void {
    const now = performance.now() / 1000;
    switch (m.t) {
      case "room": this.onRoom(m.room); break;
      case "chat": this.coopBar?.bubble(m.from, "chat", m.i); break;
      case "emote": this.coopBar?.bubble(m.from, "emote", m.i); break;
      case "mark": {
        const o = this.owners?.get(m.from);
        this.marks.push({ x: m.x, y: m.y, kind: m.kind, farbe: o?.farbe || "#FFFFFF", form: o?.form || "kreis", name: o?.name || "", t0: now });
        if (this.marks.length > 12) this.marks.shift();
        break;
      }
      case "notice": this.ov.toast(m.text, 3600); break;
      case "end":
        // Auch wer die Sieg-/Niederlage-Meldung verpasst hat (z. B. beim Wiederverbinden), sieht die Statistik
        if (!this.finishing) {
          this.ended = true;
          const end: MatchEnd = m.report.aufgegeben ? "aufgegeben" : m.report.ergebnis === "sieg" ? "sieg" : "niederlage";
          if (end === "aufgegeben") this.ov.closeModal();
          setTimeout(() => this.finish(end), end === "aufgegeben" ? 200 : 1300);
        }
        break;
      default: break;
    }
  }

  /** Verbindungszustand (12.4): Hinweis bei Abbruch, Ende mit Rückweg ins Hauptmenü. */
  private onConn(state: CoopState, text: string): void {
    const el = this.connEl;
    if (!el) return;
    if (state === "getrennt") {
      el.hidden = false;
      el.innerHTML = "";
      el.append(h("div", { class: "cl-card" }, h("span", { class: "cl-spin" }), h("b", { text: "Verbindung verloren" }), h("span", { text: text.replace("Verbindung verloren. ", "") }),
        h("small", { text: "Deine Türme sind 2 Minuten lang geschützt." })));
      return;
    }
    el.hidden = true;
    if (state === "beendet" && !this.disposed) {
      if (this.results) { this.ov.toast(text, 4000); return; }
      this.ended = true;
      this.ov.menu("Verbindung beendet", text || "Die Verbindung zum Raum ist weg.", [
        { label: "Hauptmenü", icon: "haus", cls: "primary", on: () => this.exit("home") },
      ], "lose", () => {});
    }
  }

  /** Pro Bild: Spielerleiste, Rollen, Pause-Banner, Marker und Wunsch-Geister aufräumen. */
  private frameCoop(s: Snapshot, now: number): void {
    const cc = this.coop!;
    this.coopBar?.update(cc.room, s.hud);
    this.hud.setReady(this.myReady);
    this.speed = this.link.speed;
    this.paused = this.link.paused;
    if (this.pausedEl) this.pausedEl.hidden = !this.paused || this.ended;
    const t = performance.now() / 1000, B = this.bereiche;
    if (B && t > B.bis) this.ranka.start(t); // Ihre Sprechblase läge sonst auf der Marke „Dein Teil“
    if (this.marks.length && t - this.marks[0].t0 > MARK_SECONDS) this.marks = this.marks.filter((m) => t - m.t0 <= MARK_SECONDS);
    if (this.wishes.length) {
      this.wishes = this.wishes.filter((w) => {
        if (!w.until) return true;
        if (t > w.until) return false;
        return !this.towers.some((tw) => Math.abs(tw.x - w.x) < 0.05 && Math.abs(tw.y - w.y) < 0.05);
      });
    }
    void now;
  }

  private openPing(clientX: number, clientY: number): void {
    const cc = this.coop, menu = this.pingMenu;
    if (!cc || !menu || this.ended) return;
    const [x, y] = this.renderer.toCells(clientX, clientY);
    const cx = Math.max(0, Math.min(32, x)), cy = Math.max(0, Math.min(18, y));
    menu.show(clientX, clientY, (kind: MarkKind) => cc.msg({ t: "mark", x: cx, y: cy, kind }));
  }

  // ---------------- Befehle ----------------

  private async send(cmd: Command): Promise<CommandResult> {
    const r = await this.link.send(cmd);
    if (!r.ok && r.grund !== "laeuft") { this.ov.toast(r.text); audio.play("ui_fehler"); if (r.grund === "kerne") this.hud.denied(); }
    return r;
  }

  // ---------------- Bananen einsammeln (Teil 3, 4.3) ----------------

  /** Karten-Uhr zwischen zwei Zustandsbildern (steht außerhalb der Runde und in der Pause still). */
  uhr(): number {
    const s = this.snap;
    if (!s) return 0;
    if (s.hud.phase !== "kampf" || this.paused) return s.mapT;
    return s.mapT + Math.min(3 * DT, this.alpha * DT + Math.max(0, performance.now() / 1000 - this.recvAt)) * this.speed;
  }

  /** EZ-Sammlung: Bananen dieser Plantage lassen sich aus größerem Umkreis holen. */
  private kreis = (p: PickupView): number => this.towerById.get(p.tower)?.farm?.sammeln ?? 1;
  private mass(): SammelMass { return sammelMass(this.c.bananen, CELL * this.renderer.ppu, this.sammelHilfe); }

  /** Flug zur Bananen-Pille (Mitspieler: zu dessen Eintrag in der Spielerleiste). */
  private flug(x: number, y: number, owner: string, kiste: boolean, n = kiste ? 3 : 1): void {
    const [cx, cy] = this.renderer.toClient(x, y);
    const ziel = owner === this.me || !owner ? this.root.querySelector<HTMLElement>(".pill-kerne") : this.coopBar?.itemEl(owner) ?? null;
    this.ov.coinArc(cx, cy, ziel, n);
  }

  /** Bananen holen: sofort ausblenden und losfliegen lassen, gezählt wird in der Simulation. */
  private hole(list: readonly PickupView[]): void {
    if (!list.length) return;
    const now = performance.now() / 1000, fx = this.renderer.fx;
    for (const p of list) {
      this.geholt.set(p.id, now);
      fx.sparks(p.x * CELL, p.y * CELL - 6, p.kiste ? 6 : 2, p.kiste ? "#E9B26A" : "#FFF3A3", 0, 0, 120);
      this.flug(p.x, p.y, this.towerById.get(p.tower)?.owner ?? "", p.kiste);
    }
    haptik("banane");
    void this.link.send({ c: "collectPickups", p: this.me, ids: list.slice(0, 64).map((p) => p.id) });
  }

  private holeSack(tower: number): void {
    const t = this.towerById.get(tower);
    if (!t || this.saeckeGeholt.has(tower)) return;
    this.saeckeGeholt.set(tower, performance.now() / 1000);
    const [sx, sy] = sackOrt(t);
    this.renderer.fx.ring(sx * CELL, sy * CELL, "#FFE066", 46, 0.35, 5);
    this.flug(sx, sy, t.owner, false, 3);
    haptik("sack");
    void this.link.send({ c: "collectBankSack", p: this.me, id: tower });
  }

  private tippVerbraucht = false;
  /**
   * Auf dem Handy schweben Vorschau, Pillen, Meldungen und Rankas Sprechblase über dem Feld. Liegt darunter eine Banane
   * oder ein Geldsack, sammelt der Tipp, statt die Anzeige zu bedienen (gleicher Vorrang wie vor der Turmauswahl, 4.3).
   */
  private sammelVorrang(e: PointerEvent): void {
    this.tippVerbraucht = false;
    if (this.place || !(e.target as Element).closest?.(".chips, .ranka-say, .pill, .toast")) return;
    if (!this.sammelTipp(e.clientX, e.clientY)) {
      // Ein Wisch darf auch auf einer schwebenden Anzeige beginnen; ein Tipp bedient sie wie immer
      if (!this.aiming && !this.ov.modalOpen) this.fieldDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), schwebt: true };
      return;
    }
    this.tippVerbraucht = true;
    e.stopPropagation();
  }

  /** Tippen auf Geldsack oder Banane. true: etwas geholt (dann wird kein Turm gewählt). */
  private sammelTipp(clientX: number, clientY: number): boolean {
    const s = this.snap;
    if (!s || this.ended || (!s.pickups.length && !s.saecke.length)) return false;
    const [x, y] = this.renderer.toCells(clientX, clientY), m = this.mass();
    const sack = sackBei(s.saecke, (id) => this.towerById.get(id), x, y, m, this.saeckeGeholt);
    if (sack) { this.holeSack(sack.tower); return true; }
    const p = bananeBei(s.pickups, x, y, m, this.uhr(), this.geholt, this.kreis);
    if (!p) return false;
    this.hole([p]);
    return true;
  }

  /** Wischen: alles auf dem Weg vom letzten zum neuen Punkt. Ruckelt das Bild, fasst der Browser mehrere Bewegungen zu einem Ereignis zusammen; die Zwischenpunkte zählen mit. */
  private wischWeg(fd: NonNullable<GameSession["fieldDown"]>, e: PointerEvent): void {
    for (const p of e.getCoalescedEvents?.() ?? []) this.sammelWisch(fd, p.clientX, p.clientY);
    this.sammelWisch(fd, e.clientX, e.clientY);
  }
  private sammelWisch(fd: NonNullable<GameSession["fieldDown"]>, clientX: number, clientY: number): void {
    const s = this.snap;
    const [x0, y0] = this.renderer.toCells(fd.lx ?? fd.x, fd.ly ?? fd.y), [x1, y1] = this.renderer.toCells(clientX, clientY);
    fd.lx = clientX; fd.ly = clientY;
    // Offenes Ping-Menü sperrt das Wischen, die Ballon-Info nicht: Der Finger lag dann nur zufällig auf einem Ballon
    if (!s || this.ended || !s.pickups.length || (this.pressUsed === fd.id && this.tipId === null)) return;
    const l = bananenAufWeg(s.pickups, x0, y0, x1, y1, this.mass(), this.uhr(), this.geholt, this.kreis);
    if (l.length) { fd.ernte = true; fd.n = (fd.n ?? 0) + l.length; if (fd.n > 1) this.ranka.gewischt(); this.hole(l); }
  }

  /** Optimistisch Ausgeblendetes freigeben: bestätigt (weg) oder nach 1,5 s doch wieder zeigen. */
  private abgleich(s: Snapshot, now: number): void {
    if (this.geholt.size) {
      const da = new Set(s.pickups.map((p) => p.id));
      for (const [id, t] of this.geholt) if (!da.has(id) || now - t > 1.5) this.geholt.delete(id);
    }
    if (this.saeckeGeholt.size) {
      const da = new Set(s.saecke.map((x) => x.tower));
      for (const [id, t] of this.saeckeGeholt) if (!da.has(id) || now - t > 1.5) this.saeckeGeholt.delete(id);
    }
  }

  /** Rabatt gebende Affendörfer. */
  private doerfer(): Rabatt[] {
    return this.towers.flatMap((t) => {
      const def = t.support && t.levels.C ? this.c.tower.get(t.typ) : undefined, w = def && werteVon(def, t.levels, t.lage, t.owner === this.me).spezial.get("rabatt");
      return w ? [{ w, x: t.x, y: t.y, r: t.aura }] : [];
    });
  }
  private gutscheine(): number { return this.snap?.hud.players.find((p) => p.id === this.me)?.gutscheine ?? 0; }
  /** Preis eines Turms an diesem Ort; ohne Ort der günstigste irgendwo auf der Karte. */
  private preis(def: TowerDef, x?: number, y?: number): number {
    if (def.id === GRATIS_TURM && this.gutscheine()) return 0;
    const base = this.preisOhneOrt(def), d = this.doerfer();
    if (!d.length || def.held) return base;
    const r = x === undefined ? this.besterRabatt(d) : rabattVon(d, x, y!, 0);
    return r > 0 ? round5(base * (1 - r)) : base;
  }
  /** Preis ohne Rabatt eines Dorfs, aber mit meinem Affenwissen (auch dem, das nur beim ersten Kauf gilt). */
  private preisOhneOrt(def: TowerDef): number { return this.stand.preis(towerPrice(def, this.mode), def, this.snap?.hud.players.find((p) => p.id === this.me)?.erste ?? []).preis; }
  private besterRabatt(d: Rabatt[]): number { return Math.max(0, ...d.map((o) => rabattVon(d, o.x, o.y, 0))); }

  /** Zu wenig Bananen: Kachel schüttelt, Pille blinkt rot, Meldung und tiefer Ton. */
  private zuTeuer(def: TowerDef): void {
    this.bar.schuetteln(def.id);
    this.hud.denied();
    this.ov.toast(fill(TP.fehlen, { n: fmtInt(this.preis(def) - this.kerne) }), 2500, { icon: "banane" });
    audio.play("ui_fehler");
  }

  /** Höchstzahl erreicht (3 Plantagen): Grund nennen statt platzieren. */
  private towerLimit(): void { this.ov.toast(TEXTS.platzieren.lang.max); audio.play("ui_fehler"); }

  private startOrSpeed(): void {
    const ph = this.snap?.hud.phase;
    if (this.coop && !this.coop.isHost) {
      // Gäste melden „Bereit“; Runden startet nur der Host (12.2)
      if (ph === "bau") this.coop.msg({ t: "ready", on: !this.myReady });
      else if (ph === "kampf") this.ov.toast(meldung("vorlaufHost"));
      return;
    }
    if (ph === "bau") {
      if (this.snap?.hud.autoStart && this.snap.hud.autoStartT > 0) { this.send({ c: "start", p: this.me }); return; }
      this.send({ c: "start", p: this.me });
      if (this.paused && !this.ended) this.resume();
    } else if (ph === "kampf") this.cycleSpeed();
  }

  private cycleSpeed(): void {
    if (this.coop && !this.coop.isHost) { this.ov.toast(meldung("vorlaufHost")); return; }
    const n = this.link.speed >= 3 ? 1 : this.link.speed + 1;
    this.link.setSpeed(n);
    this.speed = n;
    if (!this.coop && !settings.value.spiel.vorlaufZuruecksetzen) settings.set("spiel.vorlauf", n);
  }

  private toggleAuto(): void {
    if (this.coop && !this.coop.isHost) { this.ov.toast(meldung("autoStartHost")); return; }
    this.send({ c: "auto", p: this.me, on: !(this.snap?.hud.autoStart) });
  }

  /** Turm setzen; im Koop erscheint sofort ein Wunsch-Geist, bis der Server antwortet (12.4). */
  private placeTower(def: TowerDef, x: number, y: number): void {
    const cmd: Command = { c: "place", p: this.me, tower: def.id, x, y };
    if (!this.coop) { void this.send(cmd); return; }
    const w: Wish & { until?: number } = { def, x, y };
    this.wishes.push(w);
    void this.link.send(cmd).then((r) => {
      if (r.ok) { w.until = performance.now() / 1000 + 0.5; return; }
      this.wishes = this.wishes.filter((o) => o !== w);
      this.ov.toast(r.grund === "turm" ? "Hier war gerade jemand schneller." : r.text);
    });
  }

  /** Einstellungen auf Darstellung, Effekte, Bedienung und Qualität übertragen. */
  private applySettings(st: Settings): void {
    if (leistungAn(st)) this.perf ??= new PerfOverlay(this.hud.links);
    else { this.perf?.dispose(); this.perf = null; }
    const g = st.grafik;
    const calm = g.bewegungReduzieren;
    this.renderer.shakeEnabled = g.wackeln && !calm;
    this.renderer.fx.reduceMotion = calm;
    this.ov.reduceMotion = calm;
    this.renderer.setAccess(st.zugang.kontrast, st.zugang.farbenblind);
    this.renderer.layerDots = st.zugang.schichtenPunkte;
    this.hud.colorblind = st.zugang.farbenblind;
    this.renderer.dustOn = g.qualitaet !== "niedrig" && !calm;
    // Auren voll animiert nur in Hoch/Mittel (5.5), sonst statisches Grundbild
    this.renderer.bossFx.anim = g.qualitaet !== "niedrig" && !calm;
    this.baseDensity = ({ viel: 1.4, normal: 1, wenig: 0.5 } as const)[g.partikel] * (g.qualitaet === "niedrig" ? 0.7 : 1);
    this.autoQuality = g.qualitaet === "auto";
    this.qualityName = g.qualitaet;
    if (!this.autoQuality) this.autoDensity = 1;
    this.renderer.fx.density = this.baseDensity * this.autoDensity;
    const cap = ({ auto: 2, hoch: 2, mittel: 1.5, niedrig: 1 } as const)[g.qualitaet];
    const changed = this.autoQuality ? this.dprCap > cap : this.dprCap !== cap;
    if (changed) this.dprCap = cap;
    this.dmgNumbers = g.schadenszahlen;
    if (!this.dmgNumbers) this.dmgAcc.clear();
    this.sammelHilfe = st.steuerung.sammelHilfe;
    this.panel.confirmMode = st.steuerung.upgradeBestaetigung;
    if (this.raf) this.layout();
  }

  /** Schadenszahlen: je Ballon 0,3 s zusammengefasst, damit es nicht flimmert. */
  private flushDamage(now: number): void {
    for (const [id, d] of this.dmgAcc) {
      if (now - d.t < 0.3) continue;
      this.dmgAcc.delete(id);
      if (d.amt < 0.5) continue;
      this.renderer.fx.text(d.x * CELL, d.y * CELL - 34, fmtInt(d.amt), ART_COLOR[d.art] || "#FFFFFF", false, 0.7);
    }
  }

  private upgrade(id: number, p: PathId): void {
    const gaben = this.opfergaben(id, p), t = this.towerById.get(id);
    const kaufe = () => void this.send({ c: "upgrade", p: this.me, id, path: p });
    if (!gaben || !t || !this.snap || this.kerne < (t.next[p]?.price ?? 0)) { kaufe(); return; }
    // Der Tempel verschlingt alle eigenen Türme im Kreis: vorher zeigen, welche das sind
    const O = TEXTS.ui.opfer, name = this.c.tower.get(t.typ)!.pfade[p][t.levels[p]].name;
    const inhalt = h("div", { class: "opfer" }, h("p", { text: gaben.length ? fill(gaben.length === 1 ? O.einer : O.viele, { n: gaben.length }) : O.keiner }));
    if (gaben.length) {
      const reihe = h("div", { class: "opfer-reihe" });
      for (const o of gaben.slice(0, 14)) { const d = this.c.tower.get(o.typ)!; reihe.append(h("span", { class: gruppenKlasse(d), attrs: { title: d.name } }, turmFigur(d, o.levels))); }
      if (gaben.length > 14) reihe.append(h("b", { text: `+${gaben.length - 14}` }));
      inhalt.append(reihe, h("p", { class: "opfer-klein", text: O.wozu }));
    }
    const zu = () => this.ov.closeModal();
    this.ov.menu(name, inhalt, [{ label: gaben.length ? O.ja : O.jaOhne, cls: "primary", on: () => { zu(); kaufe(); } }, { label: O.nein, on: zu }], "opfer-karte", zu);
  }

  /** Eigene Türme, die dieser Kauf opfern würde; null, wenn das Upgrade nichts opfert. */
  private opfergaben(id: number, p: PathId): TowerView[] | null {
    const t = this.towerById.get(id), def = t && this.c.tower.get(t.typ);
    if (!t || !def || p !== "A" || t.levels.A < 3 || !computeStats(def, { ...t.levels, A: t.levels.A + 1 }).spezial.has("opfer")) return null;
    const mit = (v: TowerView) => ({ id: v.id, x: v.x, y: v.y, owner: v.owner, def: this.c.tower.get(v.typ)! });
    return this.towers.filter((o) => imOpferkreis(mit(t), mit(o), t.range));
  }
  private sell(id: number): void { this.send({ c: "sell", p: this.me, id }); this.deselect(); }
  /** Knopf der Fähigkeiten-Leiste: löst den nächsten bereiten Turm dieser Art aus. */
  private abilityGroup(i: number): void {
    const g = this.abilGroups[i];
    if (!g) return;
    if (!g.ready.length) { this.ov.toast(g.aktion ? fill(TK.aktionLaedt, { name: g.aktion.name, n: Math.ceil(g.cd) }) : fehler("faehigkeitLaedt")); return; }
    if (g.aktion) {
      if (g.aktion.zielpunkt) { this.startAim(g.ids[0], "aktion", 1.2, fill(TP.zielpunkt, { name: g.aktion.name })); this.aiming!.aktion = g.aktion.id; }
      else void this.send({ c: "aktion", p: this.me, id: g.aktion.id });
      return;
    }
    this.ability(g.ready[0], g.nr);
  }

  /** Held in der Bauleiste: der aus einem geladenen Spielstand, sonst der gewählte. Im Tutorial keiner. */
  private meinHeld(): TowerDef | null {
    if (this.opts.tutorial) return null;
    const alt = this.opts.save?.state.towers.find((t) => this.c.tower.get(t.typ)?.held);
    return this.c.tower.get(alt?.typ ?? profile.held) ?? null;
  }

  /** Fähigkeit eines stehenden Turms oder Helden. */
  private faehigkeitVon(id: number, nr: number): AbilityDef | null {
    const t = this.towerById.get(id), def = t && this.c.tower.get(t.typ);
    return !def ? null : def.held ? (def.held.faehigkeiten[nr] ?? null) : (turmFaehigkeit(def, t.levels) ?? def.faehigkeiten[0] ?? null);
  }

  /** Gleiche Fähigkeiten teilen sich einen Knopf; ein Turm kann je Pfad eine andere haben. */
  private faehigkeitKey(t: TowerView, nr: number): string {
    const def = this.c.tower.get(t.typ);
    return def && !def.held && def.faehigkeiten.length > 1 ? `${t.typ}:${nr}:${(turmFaehigkeit(def, t.levels) ?? def.faehigkeiten[0]).id}` : `${t.typ}:${nr}`;
  }

  private ability(id: number, nr = 0): void {
    const t = this.towerById.get(id);
    if (this.coop && t && t.owner !== this.me) { this.ov.toast(fehler("faehigkeitBesitzer")); return; }
    const kann = this.faehigkeitVon(id, nr);
    if (t && kann && (t.held ? !!kann.zielpunkt : t.abilityPoint)) {
      const w = kann.wirkung as { radius?: number; streuung?: number; ziel?: string };
      if (w.ziel === "turm") { this.startAim(id, "ability", 0.6, fill(TP.turmWaehlen, { name: kann.name }), nr, true); return; }
      this.startAim(id, "ability", Number(w.radius ?? w.streuung ?? 1.2), fill(TP.zielpunkt, { name: kann.name }), nr);
      return;
    }
    this.send({ c: "ability", p: this.me, id, ...(nr ? { nr } : {}) });
  }

  private setTarget(id: number, mode: TargetMode): void {
    if (mode === "manuell") {
      const t = this.towerById.get(id);
      const def = t && this.c.tower.get(t.typ);
      if (!t || !def) return;
      this.startAim(id, "manuell", Math.max(0.6, werteVon(def, t.levels, t.lage).flaeche || 0.8), fill(TP.zielWaehlen, { name: def.name }));
      return;
    }
    this.send({ c: "target", p: this.me, id, mode });
    this.tut?.signal("target");
  }

  private startAim(id: number, kind: "ability" | "manuell" | "kraft" | "aktion", r: number, text: string, nr = 0, turm = false): void {
    if (this.place) this.cancelPlace();
    this.aiming = { id, kind, r, nr, turm };
    this.aimHint.replaceChildren(h("span", { text }), ...(kind === "kraft" ? [button("btn aim-weg", TK.abbrechen, () => { this.stopAim(); }, TK.abbrechen)] : []));
    this.aimHint.hidden = false;
    this.root.classList.add("aiming");
    this.root.classList.toggle("zielt", kind === "manuell");
    this.zielMenue.hidden = kind !== "manuell";
    if (kind === "manuell") {
      // Die rote Marke steht dort, wohin der Turm gerade zielt
      const t = this.towerById.get(id);
      if (t) this.aim = { x: t.aimAt?.[0] ?? t.x, y: t.aimAt?.[1] ?? t.y, tower: t, r, fest: true };
      this.blaseZuBeimZielen();
    } else if (this.mouse.x >= 0) this.moveAim(this.mouse.x, this.mouse.y);
  }

  private stopAim(): void {
    const kraft = this.aiming?.kind === "kraft";
    this.aiming = null;
    this.aim = null;
    this.kraftGeist = null;
    if (kraft) this.kraefte?.fertig();
    this.aimHint.hidden = true;
    this.zielMenue.hidden = true;
    this.root.classList.remove("aiming", "zielt");
  }
  private blaseZuBeimZielen(): void { this.bubble.hide(); this.infoBlase.zu(); this.kamera(); }

  /** Rote Taste im Zielmenü: Der Turm zielt ab jetzt auf die Marke. */
  private setzeZiel(): void {
    const a = this.aiming, p = this.aim;
    this.stopAim();
    if (!a || !p) return;
    this.send({ c: "target", p: this.me, id: a.id, mode: "manuell", x: p.x, y: p.y });
    this.tut?.signal("target");
    haptik("setzen");
    const R = this.renderer;
    R.fx.ring(p.x * CELL, p.y * CELL, "#FF3B30", 70, 0.4, 7);
  }

  private moveAim(clientX: number, clientY: number): void {
    const a = this.aiming;
    if (a?.kraft) { this.moveKraft(a.kraft, clientX, clientY); return; }
    if (a?.kind === "aktion") { const [x, y] = this.renderer.toCells(clientX, clientY); this.aim = { x, y, r: a.r }; return; }
    const t = a && this.towerById.get(a.id);
    if (!a || !t) { this.aim = null; return; }
    let [x, y] = this.renderer.toCells(clientX, clientY);
    const d = Math.hypot(x - t.x, y - t.y);
    if (a.turm) {
      // Nächster Turm unter dem Finger
      const z = this.towers.map((o) => ({ o, d: Math.hypot(o.x - x, o.y - y) - o.r })).sort((p, q) => p.d - q.d)[0];
      this.aim = z && z.d < 0.35 ? { x: z.o.x, y: z.o.y, tower: { ...t, range: 99 }, r: z.o.r * 1.25 } : { x, y, tower: { ...t, range: 99 }, r: 0.3, leer: true };
      return;
    }
    if (a.kind === "ability" && d > t.range && t.range < 30) { x = t.x + ((x - t.x) / d) * t.range; y = t.y + ((y - t.y) / d) * t.range; }
    if (a.kind === "manuell") { x = Math.max(0.3, Math.min(FIELD_W - 0.3, x)); y = Math.max(0.3, Math.min(FIELD_H - 0.3, y)); }
    this.aim = { x, y, tower: t, r: a.r, fest: a.kind === "manuell" };
  }

  private commitAim(clientX: number, clientY: number): void {
    const a = this.aiming;
    if (!a) return;
    this.moveAim(clientX, clientY);
    if (a.kraft) { this.stelleKraftAuf(a.kraft); return; }
    const p = this.aim;
    if (a.aktion) { this.stopAim(); if (p) void this.send({ c: "aktion", p: this.me, id: a.aktion, x: p.x, y: p.y }); return; }
    if (a.turm && p?.leer) { this.ov.toast(fehler("turmWaehlen")); audio.play("ui_fehler"); return; }
    this.stopAim();
    if (p) this.send({ c: "ability", p: this.me, id: a.id, x: p.x, y: p.y, ...(a.nr ? { nr: a.nr } : {}) });
  }

  // ---------------- Kräfte ----------------

  private setzeKraft(k: KraftDef, x?: number, y?: number): void {
    void this.link.send({ c: "kraft", p: this.me, kraft: k.id, ...(x === undefined ? {} : { x, y }) }).then((r) => { if (!r.ok) { this.ov.toast(r.text); audio.play("ui_fehler"); this.kraefte?.schuetteln(k.id); } });
  }

  private waehleKraftPlatz(k: KraftDef): void {
    this.cancelPlace(); this.deselect(); this.closeObstacle();
    this.startAim(-1, "kraft", 0, `${k.name}: ${{ weg: TK.setzenWeg, wasser: TK.setzenWasser, see: TK.setzenSee, land: TK.setzenLand, keins: "" }[k.ziel]}`);
    this.aiming!.kraft = k;
    this.bubble.hide(); this.bar.setActive(null);
  }

  /** Geist der Kraft unter Finger oder Maus: Fallen rasten auf dem Weg ein, alles andere steht frei. */
  private moveKraft(k: KraftDef, clientX: number, clientY: number): void {
    if (this.overBar(clientX, clientY)) { this.kraftGeist = null; return; }
    let [x, y] = this.renderer.toCells(clientX, clientY);
    const S = this.snap, w = k.ziel === "weg" ? wegpunkt(this.map, x, y) : null;
    if (w) { x = w.x; y = w.y; } else if (k.ziel !== "weg") { x = genau(x); y = genau(y); }
    const da: Blocker[] = [...this.towers.map((t) => ({ x: t.x, y: t.y, r: t.r })), ...objektBlocker(S?.hud.objekte ?? [])];
    this.kraftGrund = kraftPlatz(this.map, k, x, y, da, new Set(S?.hud.removed ?? [])) ?? (k.ziel !== "weg" && this.bereiche && fremderBereich(this.bereiche, x, y) >= 0 ? "bereich" : null);
    this.kraftGeist = { kraft: k, x, y, ok: !this.kraftGrund, radius: this.stand.kraftWerte(k.id, k.werte).radius ?? 0 };
  }
  private kraftGrund: PlaceReason | null = null;

  private stelleKraftAuf(k: KraftDef): void {
    const g = this.kraftGeist;
    if (!g) return;
    if (!g.ok) { this.ov.toast(TEXTS.platzieren.lang[this.kraftGrund ?? "rand"]); audio.play("ui_fehler"); return; }
    this.stopAim();
    haptik("setzen");
    this.setzeKraft(k, g.x, g.y);
  }

  /** Eine Kraft wirkt: Bild auf der Karte, Meldung, und beim eigenen Einsatz ist sie aus dem Lager verbraucht. */
  private kraftEreignis(ev: Extract<GameEvent, { k: "kraft" }>, now: number): void {
    const k = kraftDef(ev.kraft);
    if (!k) return;
    const R = this.renderer, mein = ev.owner === this.me;
    R.kraft.onKraft(k.id, ev.x, ev.y, ev.dauer, now, this.speed);
    if (k.id === "sturm" && !R.fx.reduceMotion) R.shake(5, 1.4);
    if (k.id === "boost") for (const t of this.towers) if (t.owner === ev.owner && !t.support) { R.fx.ring(t.x * CELL, t.y * CELL - 12, "#FFB02E", 44, 0.45, 6); R.fx.sparks(t.x * CELL, t.y * CELL - 20, 5, "#FFE27A", 0, -50, 150); }
    if (k.ziel !== "keins") { R.fx.dust(ev.x * CELL, ev.y * CELL, 8, "#E9DCC0", 34); R.fx.ring(ev.x * CELL, ev.y * CELL, "#FFFFFF", 50, 0.35, 5); }
    if (k.id === "geld" && mein) setTimeout(() => { this.flug(16, 8.6, ev.owner, false, 5); }, 1300);
    if (k.id === "boost" || k.id === "zeit") this.laufend = [...this.laufend.filter((l) => l.kraft !== k), { kraft: k, bis: this.uhr() + ev.dauer }];
    if (mein && !this.mode.sandkasten) profile.verbraucheKraft(k.id);
    const wer = mein ? null : this.owners?.get(ev.owner)?.name;
    if (k.ziel === "keins") this.ov.banner(k.name + "!", wer ? fill(TK.andere, { spieler: wer, name: k.name }) : "", "small good");
    else if (wer) this.ov.toast(fill(TK.andere, { spieler: wer, name: k.name }), 2200, { icon: k.icon });
    if (mein) haptik("faehigkeit");
  }

  // ---------------- Auswahl ----------------

  private select(id: number): void {
    const v = this.towerById.get(id);
    if (!v) return;
    this.closeObstacle();
    this.bubble.hide();
    this.selected = id;
    this.infoBlase.zu();
    this.panel.show(v, this.panelSeite(v), this.kerne);
    this.root.classList.toggle("panel-links", this.panelSeite(v) === "left");
    this.root.classList.toggle("panel-rechts", this.panelSeite(v) === "right");
    this.root.classList.add("panel-offen");
    this.kamera();
  }
  deselect(): void {
    if (this.aiming && this.aiming.kind === "manuell") this.stopAim();
    this.selected = null;
    this.panel.hide();
    this.root.classList.remove("panel-links", "panel-rechts", "panel-offen");
    if (this.auf) this.kamera();
  }

  private openObstacle(id: string): void {
    this.deselect();
    this.selectedObstacle = id;
    this.renderObstacleTip();
  }
  private closeObstacle(): void { this.selectedObstacle = null; this.obstacleTip.hidden = true; }

  private renderObstacleTip(): void {
    const o = this.map.def.hindernisse.find((x) => x.id === this.selectedObstacle);
    if (!o || this.snap?.hud.removed.includes(o.id)) { this.closeObstacle(); return; }
    const price = Math.max(5, Math.round((o.preis * this.mode.kostenFaktor) / 5) * 5);
    const busy = this.snap?.hud.clearing.some((x) => x.id === o.id);
    this.obstacleTip.innerHTML = "";
    this.obstacleTip.append(
      h("b", { text: o.name }),
      h("span", { text: busy ? "Wird weggeräumt …" : o.runde ? fill(TEXTS.ui.hindernis.runde, { n: o.runde }) : "Blockiert einen Bauplatz." }),
    );
    if (!busy && !o.runde) {
      const b = button("obst-btn" + (this.kerne < price ? " poor" : ""), `<span>Wegräumen</span>${icon("banane")}<b>${fmtInt(price)}</b>`, () => { this.send({ c: "clear", p: this.me, obstacle: o.id }).then((r) => { if (r.ok) this.closeObstacle(); }); }, "Hindernis wegräumen");
      this.obstacleTip.append(b);
    }
    this.obstacleTip.hidden = false;
    const [cx, cy] = this.renderer.toClient(o.position[0], o.position[1] - o.radius - 0.2);
    const r = this.obstacleTip.getBoundingClientRect();
    this.obstacleTip.style.left = Math.max(8, Math.min(window.innerWidth - r.width - 8, cx - r.width / 2)) + "px";
    this.obstacleTip.style.top = Math.max(8, cy - r.height - 8) + "px";
  }

  // ---------------- Eingabe ----------------

  private overBar(x: number, y: number): boolean {
    const r = this.bar.el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  private beginPlace(def: TowerDef, ev: PointerEvent): void {
    this.deselect();
    this.closeObstacle();
    if (this.place && this.place.def.id === def.id && (this.place.state === "tap" || this.place.state === "schwebt")) { this.cancelPlace(); return; }
    this.ghost = null;
    this.place = { def, pointerId: ev.pointerId, state: "pending", touch: ev.pointerType !== "mouse", sx: ev.clientX, sy: ev.clientY, multi: false };
    this.placing = true;
    this.root.classList.add("setzt"); this.bubble.hide();
    this.bar.setActive(def.id);
    this.panel.lastPointer = ev.pointerType;
    // Gedrückthalten auf Touch zeigt die Kurzinfo
    if (ev.pointerType !== "mouse" && ev.currentTarget) {
      const target = ev.currentTarget as HTMLElement | null;
      const id = ev.pointerId;
      setTimeout(() => { if (this.place && this.place.pointerId === id && this.place.state === "pending") { this.place.gehalten = true; if (target) this.bar.showTip(def, target); } }, 350);
    }
  }

  /** Laufende Meldung „Tipp aufs Feld …“; verschwindet, sobald das Setzen vorbei ist. */
  private setzHinweis = "";

  private cancelPlace(): void {
    this.place = null;
    if (this.setzHinweis) { this.ov.toastWeg(this.setzHinweis); this.setzHinweis = ""; }
    this.placing = false;
    this.root.classList.remove("setzt");
    this.ghost = null;
    this.bar.setAbbruch(false);
    this.bar.setActive(null);
    this.bar.hideTip();
  }

  private ghostAt(clientX: number, clientY: number, touch: boolean): [number, number] {
    const [x, y] = this.renderer.toCells(clientX, clientY);
    // Touch: Geist 60 Einheiten über dem Finger
    return [genau(x), genau(touch ? y - 60 / CELL : y)];
  }

  private updateGhost(x: number, y: number): void {
    const p = this.place;
    if (!p) { this.ghost = null; return; }
    const blockers: Blocker[] = [...this.towers.map((t) => ({ x: t.x, y: t.y, r: t.r })), ...objektBlocker(this.snap?.hud.objekte ?? [])];
    for (const w of this.wishes) if (!w.until) blockers.push({ x: w.x, y: w.y, r: FOOTPRINT[w.def.fussabdruck] });
    let reason: PlaceReason | null = this.map.checkPlacement(p.def, x, y, blockers, new Set(this.snap?.hud.removed || []));
    if (this.bar.isFull(p.def)) reason = "max";
    if (this.bereiche && fremderBereich(this.bereiche, x, y) >= 0) reason = "bereich";
    const F = this.renderer.sichtfeld;
    if (!reason && (x < F.x0 + 0.3 || x > F.x1 - 0.3 || y < F.y0 + 0.3 || y > F.y1 - 0.3)) reason = "rand";
    if (!reason && this.kerne < this.preis(p.def, x, y)) reason = "kerne";
    this.geistGrund = reason;
    this.ghost = { def: p.def, x, y, ok: !reason };
    // Meldungen weichen auf die andere Bildhälfte aus; in der Mitte bleibt es, wie es ist, damit nichts hin und her springt
    const hoehe = (y - F.y0) / (F.y1 - F.y0);
    if (hoehe < 0.45 || hoehe > 0.6) this.root.classList.toggle("geist-oben", hoehe < 0.5);
  }

  private pointerDown(e: PointerEvent): void {
    this.panel.lastPointer = e.pointerType;
    if (this.ov.modalOpen) return;
    const t = e.target as HTMLElement;
    if (t.closest(UEBER_DEM_FELD)) return;
    this.hud.closePreview();
    this.infoBlase.zu();
    // Koop: Alt+Klick oder Mittelklick setzt einen Marker (12.3)
    if (this.coop && !this.place && !this.aiming && (e.button === 1 || (e.button === 0 && e.altKey))) { e.preventDefault(); this.openPing(e.clientX, e.clientY); return; }
    if (this.aiming) { if (e.button === 2) this.stopAim(); else { this.fieldDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; if (this.aiming.kind !== "manuell") this.moveAim(e.clientX, e.clientY); } return; }
    if (e.button === 2) { if (this.place) this.cancelPlace(); else this.deselect(); return; }
    if (this.place?.state === "schwebt") {
      // Zurechtschieben: irgendwo auf dem Bild; ein zweiter Finger ändert nichts. Die Maus ist genau genug und führt den Turm direkt.
      if (this.place.unten) return;
      if (e.pointerType === "mouse" || !this.ghost) this.place.state = "tap";
      else {
        Object.assign(this.place, { pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, touch: true, unten: { t: performance.now(), weit: 0, von: [this.ghost.x, this.ghost.y] } });
        return;
      }
    }
    if (this.place && this.place.state === "tap") {
      // Tippen-Modus: Finger zeigt Geist, Loslassen setzt
      this.place.pointerId = e.pointerId;
      this.place.touch = e.pointerType !== "mouse";
      this.place.multi = e.shiftKey;
      this.place.sx = e.clientX; this.place.sy = e.clientY; this.place.unten = { t: performance.now(), weit: 0 };
      const [gx, gy] = this.ghostAt(e.clientX, e.clientY, this.place.touch);
      this.updateGhost(gx, gy);
      return;
    }
    // Banane und Geldsack haben Vorrang vor der Turmauswahl; im Platzieren-Modus wird nichts eingesammelt (4.3)
    const ernte = !this.place && this.sammelTipp(e.clientX, e.clientY);
    this.fieldDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), ernte };
    if (ernte) return;
    if (e.pointerType !== "mouse") {
      // Koop: langes Drücken auf freie Fläche öffnet das Ping-Menü
      clearTimeout(this.pingTimer);
      if (this.coop) {
        const pid = e.pointerId;
        this.pingTimer = window.setTimeout(() => {
          const d = this.fieldDown;
          if (!d || d.id !== pid || d.moved || this.tipId !== null) return;
          if (this.towerAt(d.x, d.y) || this.obstacleAt(d.x, d.y)) return;
          this.pressUsed = pid;
          haptik(12);
          this.openPing(d.x, d.y);
        }, 600);
      }
      // Langes Drücken (ab 0,35 s) auf einen Ballon zeigt seine Info
      clearTimeout(this.pressTimer);
      const id = e.pointerId;
      this.pressTimer = window.setTimeout(() => {
        const d = this.fieldDown;
        if (!d || d.id !== id || d.moved) return;
        const hit = this.enemyAt(d.x, d.y);
        if (hit === null) return;
        this.pressUsed = id;
        this.tipId = hit;
        this.tipHover = false;
        this.tipUntil = Infinity;
        haptik(8);
      }, 350);
    }
  }

  /** Ballon unter einem Bildschirmpunkt (Id) oder null. Großzügige Trefferfläche um den Körper. */
  private enemyAt(clientX: number, clientY: number): number | null {
    const s = this.snap;
    if (!s) return null;
    const [x, y] = this.renderer.toCells(clientX, clientY);
    let best: number | null = null, bd = Infinity;
    for (let i = 0; i < s.enN; i++) {
      const o = i * EN_STRIDE;
      const u = this.c.unitList[s.en[o + 1]];
      if (!u) continue;
      const size = gegnerGroesse(u);
      const ex = s.en[o + 2], ey = s.en[o + 3] - this.renderer.liftOf(u.index) / CELL;
      const d = Math.hypot(x - ex, y - ey);
      if (d < Math.max(0.5, (size * 1.05) / CELL) && d < bd) { bd = d; best = s.en[o]; }
    }
    return best;
  }

  /** Blase zum gewählten Ballon nachführen; verschwindet, wenn er weg ist oder die Zeit abläuft. */
  private updateEnemyTip(s: Snapshot): void {
    if (this.tipId === null) { if (this.enemyTip.visible) this.enemyTip.hide(); return; }
    if (this.ov.modalOpen || performance.now() > this.tipUntil) { this.tipId = null; this.enemyTip.hide(); return; }
    if (this.tipHover) {
      // Maus steht still, Ballon schwebt weiter: Blase nur, solange er unter dem Zeiger ist
      const hit = this.enemyAt(this.mouse.x, this.mouse.y);
      if (hit === null) { this.tipId = null; this.tipHover = false; this.enemyTip.hide(); return; }
      this.tipId = hit;
    }
    for (let i = 0; i < s.enN; i++) {
      const o = i * EN_STRIDE;
      if (s.en[o] !== this.tipId) continue;
      const u = this.c.unitList[s.en[o + 1]];
      const size = gegnerGroesse(u);
      const [cx, cy] = this.renderer.toClient(s.en[o + 2], s.en[o + 3] - (this.renderer.liftOf(u.index) + size * 0.95) / CELL);
      const hpMax = Math.max(s.en[o + 6], this.huelle(u, (s.en[o + 5] & EF.fort) !== 0));
      const [rx, uy] = this.renderer.toClient(s.en[o + 2] + size * (u.kind === "ballon" ? 0.4 : 0.6) / CELL, s.en[o + 3] + (size * 0.5 - this.renderer.liftOf(u.index)) / CELL);
      this.enemyTip.show({ unit: u, hp: s.en[o + 6], hpMax, flags: s.en[o + 5], runde: s.hud.round }, cx, cy, uy, rx - cx);
      return;
    }
    this.tipId = null;
    this.enemyTip.hide();
  }

  private hover(e: PointerEvent): void {
    if (e.pointerType !== "mouse" || this.ov.modalOpen) return;
    const t = e.target as HTMLElement | null;
    const onField = !!t && !!t.closest(".stage, .hud, .overlays") && !t.closest(UEBER_DEM_FELD);
    const hit = onField ? this.enemyAt(e.clientX, e.clientY) : null;
    this.root.classList.toggle("greift", onField && this.overHarvest(e.clientX, e.clientY));
    if (hit !== null) { this.tipId = hit; this.tipHover = true; this.tipUntil = Infinity; }
    else if (this.tipHover) { this.tipId = null; this.tipHover = false; this.enemyTip.hide(); }
  }

  /** Maus über einer Banane oder einem Geldsack: Hand-Zeiger. */
  private overHarvest(clientX: number, clientY: number): boolean {
    const s = this.snap;
    if (!s || (!s.pickups.length && !s.saecke.length)) return false;
    const [x, y] = this.renderer.toCells(clientX, clientY), m = this.mass();
    return !!sackBei(s.saecke, (id) => this.towerById.get(id), x, y, m, this.saeckeGeholt) || !!bananeBei(s.pickups, x, y, m, this.uhr(), this.geholt);
  }

  private pm = (e: PointerEvent) => {
    this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    const fd = this.fieldDown;
    if (fd && fd.id === e.pointerId && Math.hypot(e.clientX - fd.x, e.clientY - fd.y) > 12) fd.moved = true;
    if (fd && fd.id === e.pointerId && !this.place && !this.aiming) this.wischWeg(fd, e);
    // Eigenes Ziel: Die Marke folgt dem Finger nur, solange er auf dem Feld liegt
    if (this.aiming) { if (this.aiming.kind !== "manuell" || (fd && fd.id === e.pointerId)) this.moveAim(e.clientX, e.clientY); return; }
    const p = this.place;
    if (!p) { this.hover(e); return; }
    if (p.state === "pending" && e.pointerId === p.pointerId) {
      if (settings.value.steuerung.platzieren === "ziehen" && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 8) { p.state = "drag"; this.bar.hideTip(); }
      else return;
    }
    if (p.unten && e.pointerId === p.pointerId) p.unten.weit = Math.max(p.unten.weit, Math.hypot(e.clientX - p.sx, e.clientY - p.sy));
    if (p.state === "schwebt") {
      const von = p.unten?.von;
      if (!von || e.pointerId !== p.pointerId) return;
      const [x0, y0] = this.renderer.toCells(p.sx, p.sy), [x1, y1] = this.renderer.toCells(e.clientX, e.clientY), [x, y] = verschoben(von, x1 - x0, y1 - y0, this.renderer.sichtfeld);
      this.updateGhost(genau(x), genau(y));
      return;
    }
    if (p.state === "drag" && e.pointerId !== p.pointerId) return;
    if (p.state === "tap" && p.touch && e.pointerId !== p.pointerId) return;
    if (p.state === "tap" && e.pointerType === "touch" && e.buttons === 0) return;
    const ueber = this.overBar(e.clientX, e.clientY);
    if (p.state === "drag") { if (!ueber) p.raus = true; this.bar.setAbbruch(ueber && !!p.raus); }
    if (ueber) { this.ghost = null; return; }
    const [gx, gy] = this.ghostAt(e.clientX, e.clientY, p.state === "drag" ? p.touch : e.pointerType !== "mouse");
    this.updateGhost(gx, gy);
  };

  private pu = (e: PointerEvent) => {
    const p = this.place;
    if (p && e.pointerId === p.pointerId) {
      if (p.state === "pending") {
        // Gedrückt gehalten: Es ging nur um die Kurzinfo. Zu teuer: Kachel schüttelt, nichts wird gewählt (5.5).
        if (p.gehalten) { this.cancelPlace(); return; }
        if (this.kerne < this.preis(p.def)) { this.zuTeuer(p.def); this.cancelPlace(); return; }
        // Kurz getippt: Tippen-Modus (Maus: Geist folgt, Klick setzt)
        p.state = "tap";
        this.bar.hideTip();
        this.setzHinweis = p.def.name + (p.touch ? ": Tipp aufs Feld, um den Turm zu setzen." : ": Klick aufs Feld setzt den Turm. Rechtsklick oder Esc bricht ab.");
        this.ov.toast(this.setzHinweis, 2200);
        return;
      }
      const unten = p.unten;
      p.unten = undefined;
      if (p.state === "schwebt" && !unten) return;
      if (p.state !== "schwebt" && this.overBar(e.clientX, e.clientY)) { this.cancelPlace(); return; }
      // Aufs rote X gezogen: weg damit
      if (p.state === "drag" && this.hud.aufAbbruch(e.clientX, e.clientY)) { this.cancelPlace(); return; }
      // Kurzer Tipp mit dem Finger: genau dorthin, nicht darüber
      const tipp = p.touch && !!unten && istTipp(performance.now() - unten.t, unten.weit);
      if (tipp) { const [tx, ty] = this.ghostAt(e.clientX, e.clientY, false); this.updateGhost(tx, ty); }
      const g = this.ghost;
      if (!g) { if (p.state === "drag") this.cancelPlace(); return; }
      if (!g.ok) {
        const grund = this.geistGrund ?? "rand";
        if (grund === "kerne") this.hud.denied();
        // Zu teuer oder Höchstzahl: Zurechtschieben hilft nicht
        const zurecht = p.touch && grund !== "kerne" && grund !== "max" && grund !== "held";
        if (tipp || p.state !== "schwebt" || p.gemeldet !== grund) {
          audio.play("ui_fehler");
          // Eine Meldung löst die andere ab; steht der Turm oder ist abgebrochen, verschwindet sie
          const sagt = grund === "kerne" ? fehler("kerneFehlen", { n: this.preis(p.def, g.x, g.y) - this.kerne }) : zurecht && !p.gemeldet ? fill(TEXTS.ui.partie.schieben, { grund: GHOST_TEXT[grund] }) : grund === "max" || grund === "bereich" ? TEXTS.platzieren.lang[grund] : GHOST_TEXT[grund];
          this.ov.toastWeg(this.setzHinweis);
          this.setzHinweis = sagt;
          this.ov.toast(sagt, zurecht && !p.gemeldet ? 3600 : undefined);
          if (zurecht) p.gemeldet = grund;
        }
        if (p.state === "drag" && (grund === "kerne" || grund === "max" || grund === "held")) { this.cancelPlace(); return; }
        // Der Turm bleibt stehen: Mit dem Finger schiebt man ihn zurecht, der Maus folgt er weiter
        p.state = p.touch ? "schwebt" : "tap";
        this.bar.setAbbruch(false);
        return;
      }
      const keep = p.state === "tap" && (e.shiftKey || p.multi);
      this.placeTower(g.def, g.x, g.y);
      if (keep) { this.ghost = null; this.updateGhost(g.x, g.y); }
      else this.cancelPlace();
      return;
    }
    const d = this.fieldDown;
    if (d && d.id === e.pointerId) { clearTimeout(this.pressTimer); clearTimeout(this.pingTimer); }
    if (this.pressUsed === e.pointerId) {
      // Langes Drücken hat die Ballon-Info geöffnet: kein Antippen, Blase bleibt noch kurz stehen
      this.pressUsed = -1;
      this.fieldDown = null;
      this.tipUntil = performance.now() + 2500;
      return;
    }
    if (d && d.id === e.pointerId) {
      this.fieldDown = null;
      if (d.schwebt) { if (d.ernte) this.tippVerbraucht = true; return; }
      if (this.tipId !== null && !this.tipHover) { this.tipId = null; this.enemyTip.hide(); }
      if (this.aiming?.kind === "manuell") { this.moveAim(e.clientX, e.clientY); return; }
      // Kräfte darf man auch ziehen: Loslassen stellt sie auf
      if (this.aiming?.kind === "kraft") { if (!this.overBar(e.clientX, e.clientY)) this.commitAim(e.clientX, e.clientY); return; }
      if (d.ernte || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
      if (this.aiming) { this.commitAim(e.clientX, e.clientY); return; }
      this.tapField(e.clientX, e.clientY);
    }
  };

  private pc = (e: PointerEvent) => {
    clearTimeout(this.pressTimer);
    clearTimeout(this.pingTimer);
    if (this.pressUsed === e.pointerId) { this.pressUsed = -1; this.tipUntil = performance.now() + 2500; }
    if (this.place && this.place.pointerId === e.pointerId) { if (this.place.state === "pending" || this.place.state === "drag") this.cancelPlace(); else this.place.unten = undefined; }
    if (this.fieldDown && this.fieldDown.id === e.pointerId) this.fieldDown = null;
  };

  /** Turm unter einem Bildschirmpunkt (großzügige Trefferfläche, auch der Körper oberhalb des Fußpunkts). */
  private towerAt(clientX: number, clientY: number): TowerView | null {
    const [x, y] = this.renderer.toCells(clientX, clientY);
    let best: TowerView | null = null, bd = Infinity;
    for (const t of this.towers) {
      const fl = this.renderer.figuren.flieger.von(t.id); // Flugzeug und Hubschrauber lassen sich auch in der Luft antippen
      const d = Math.min(Math.hypot(x - t.x, y - t.y), Math.hypot(x - t.x, y - (t.y - t.r * 1.2)), fl ? Math.hypot(x - fl.x / CELL, y - fl.y / CELL + 1.1) : 9);
      if (d < Math.max(0.55, t.r + 0.2) && d < bd) { bd = d; best = t; }
    }
    return best;
  }

  /** Hindernis unter einem Bildschirmpunkt (Id) oder null. */
  private obstacleAt(clientX: number, clientY: number): string | null {
    const [x, y] = this.renderer.toCells(clientX, clientY);
    const removed = new Set(this.snap?.hud.removed || []);
    for (const o of this.map.def.hindernisse) {
      if (removed.has(o.id)) continue;
      if (Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + 0.15 || Math.hypot(x - o.position[0], y - (o.position[1] - o.radius * 0.6)) < o.radius) return o.id;
    }
    return null;
  }

  /** Roter Knopf der Presse unter dem Finger? Auf kleinen Bildschirmen ist die Trefferfläche größer als der Knopf. */
  private amPresseKnopf(clientX: number, clientY: number): boolean {
    const d = this.map.def.presse; if (!d) return false;
    const [x, y] = this.renderer.toClient(d.knopf[0], d.knopf[1]), [x2] = this.renderer.toClient(d.knopf[0] + 0.95, d.knopf[1]);
    return Math.hypot(clientX - x, clientY - y) <= Math.max(26, x2 - x);
  }

  private tapField(clientX: number, clientY: number): void {
    if (this.amPresseKnopf(clientX, clientY)) { void this.send({ c: "presse", p: this.me }); return; }
    const best = this.towerAt(clientX, clientY);
    if (best) { if (this.selected === best.id) this.deselect(); else this.select(best.id); return; }
    const ob = this.obstacleAt(clientX, clientY);
    if (ob) { if (this.selectedObstacle === ob) this.closeObstacle(); else this.openObstacle(ob); return; }
    this.deselect();
    this.closeObstacle();
  }

  private key(e: KeyboardEvent): void {
    if (e.repeat && e.key !== "Tab") return;
    const tgt = e.target as HTMLElement | null;
    if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA")) return;
    if (this.results) return; // Statistik-Bildschirm hat eigene Tasten
    const k = e.key;
    if (k === "F11") { e.preventDefault(); void toggleFullscreen(); return; }
    if (this.ov.modalOpen) {
      if (k === "Escape" || k === "p" || k === "P") { e.preventDefault(); if (!this.ended) this.ov.escape(() => this.resume()); }
      return;
    }
    if (k === "Enter" && this.hintCard.visible) { e.preventDefault(); this.hintCard.close(); return; }
    if (k === "Escape" && this.sand?.offen) { e.preventDefault(); this.sand.zeige(false); return; }
    if (k === "Escape" && (this.pingMenu?.open || this.coopBar?.popOpen)) { e.preventDefault(); this.pingMenu?.close(); this.coopBar?.closePop(); return; }
    const sel = this.selected !== null ? this.towerById.get(this.selected) : undefined;
    if (k === "Enter" && this.aiming?.kind === "manuell") { e.preventDefault(); this.setzeZiel(); return; }
    switch (k) {
      case " ": e.preventDefault(); this.startOrSpeed(); return;
      case "Escape":
        e.preventDefault();
        if (this.infoBlase.offen) this.infoBlase.zu();
        else if (this.aiming) this.stopAim();
        else if (this.place) this.cancelPlace();
        else if (this.kraefte?.offen) this.kraefte.zeige(false);
        else if (this.selected !== null || this.selectedObstacle) { this.deselect(); this.closeObstacle(); }
        else this.openPause();
        return;
      case "p": case "P": this.openPause(); return;
      case "h": case "H": this.openUpgrades(); return;
      case "k": case "K": this.kraefte?.zeige(!this.kraefte.offen); return;
      case "f": case "F": this.cycleSpeed(); return;
      case "a": case "A": this.toggleAuto(); return;
      case "[": this.bar.cycleCategory(-1); return;
      case "]": this.bar.cycleCategory(1); return;
      case "Tab":
        if (sel) {
          e.preventDefault();
          const ms = sel.targetModes.length > 1 ? sel.targetModes.filter((m) => m !== "manuell") : sel.targetModes;
          if (ms.length) {
            const i = Math.max(0, ms.indexOf(sel.target));
            this.setTarget(sel.id, ms[(i + (e.shiftKey ? ms.length - 1 : 1)) % ms.length]);
          }
        }
        return;
      case "v": case "V": if (sel) this.ability(sel.id); return;
      case "b": case "B": if (sel?.held) this.ability(sel.id, 1); return;
      case "Delete": case "Backspace": if (sel) { e.preventDefault(); this.panel.trySell(); } return;
    }
    const lower = k.toLowerCase();
    const zi = ["z", "x", "c"].indexOf(lower);
    if (zi >= 0 && sel) { const p = (["A", "B", "C"] as PathId[])[zi]; this.panel.tryUpgrade(p, sel.levels[p] + 1); return; }
    const ti = ["q", "w", "e", "r", "t", "y", "u", "i"].indexOf(lower);
    if (ti >= 0 || lower === "g") {
      const def = ti >= 0 ? this.bar.visible[ti] : this.bar.held;
      const da = def?.held && this.bar.isFull(def) && this.towers.find((t) => t.held && t.owner === this.me);
      if (da) { this.select(da.id); return; }
      if (def && this.bar.isFull(def)) { this.bar.schuetteln(def.id); this.towerLimit(); return; }
      if (def && this.kerne < this.preis(def)) { this.zuTeuer(def); return; }
      if (def) {
        this.deselect();
        this.place = { def, pointerId: -1, state: "tap", touch: false, sx: 0, sy: 0, multi: false };
        this.placing = true;
        this.root.classList.add("setzt"); this.bubble.hide();
        this.bar.setActive(def.id);
        if (this.mouse.x >= 0 && !this.overBar(this.mouse.x, this.mouse.y)) { const [gx, gy] = this.ghostAt(this.mouse.x, this.mouse.y, false); this.updateGhost(gx, gy); }
      }
      return;
    }
    if (k >= "1" && k <= "9") this.abilityGroup(Number(k) - 1);
  }

  // ---------------- Pause, Info, Ende ----------------

  /** Solo: Simulation anhalten. Koop: nur der Host und nur auf eigenen Wunsch (`user`), dann ruht das Spiel für alle (12.2). */
  private setPaused(on: boolean, user = false): void {
    if (this.coop) { if (user && this.coop.isHost && this.link.paused !== on) this.link.setPaused(on); return; }
    this.paused = on;
    this.link.setPaused(on);
  }

  openPause(): void {
    if (this.ended || this.ov.modalOpen) return;
    this.userPaused = true;
    this.setPaused(true, true);
    this.pauseMenu();
  }

  /** Pause-Knopf im HUD: Solo umschalten; im Koop öffnet er das Menü (der Host hebt eine Pause damit auch wieder auf). */
  private pauseButton(): void {
    if (!this.coop) { if (this.paused) this.resume(); else this.openPause(); return; }
    if (this.coop.isHost && this.link.paused) this.resume();
    else this.openPause();
  }

  /** Pause-Menü (13.1 Nr. 6). */
  private pauseMenu(): void {
    const r = this.snap?.hud;
    const P = TEXTS.ui.pause;
    const n = Math.max(1, r?.round ?? 1), text = this.mode.sandkasten ? fill(P.sandkasten, { modus: this.map.def.name }) : !r ? this.name : r.rounds ? fill(P.zeile, { n, max: r.rounds, modus: this.name }) : fill(this.mode.boss ? P.zeileBoss : P.zeileFrei, { n, modus: this.name });
    if (this.coop) {
      const host = this.coop.isHost;
      this.zeigePause({
        titel: host ? P.titel : P.menue, zeile: text, satz: host ? P.ruht : P.laeuft,
        seite: [
          ...(host ? [{ art: "flagge", wort: P.aufgeben, rot: true, on: () => this.confirm("Für alle aufgeben?", "Die Partie endet sofort für alle Mitspieler und zählt als verloren. Danach geht es zur Statistik.", "Ja, aufgeben", "flagge", () => { this.ov.closeModal(); this.coop?.msg({ t: "giveup" }); }) } as const] : []),
        ],
        unten: [{ art: "tuer", wort: P.verlassen, on: () => this.confirm("Raum verlassen?", "Deine Türme bleiben stehen und werden herrenlos; der Host kann sie übernehmen. Zurück geht es nur mit einem neuen Raum.", "Ja, verlassen", "tuer", () => this.exit("home")) }],
      });
      return;
    }
    // 16.2: Gespeichert wird nur in der Bauphase. Wer mitten in der Runde geht, fängt diese Runde neu an.
    const tut = !!this.opts.tutorial;
    const leave = tut ? TEXTS.tutorial.pauseVerlassen
      : this.snap?.hud.phase === "kampf"
        ? "Die laufende Runde wird zurückgesetzt. Beim Fortsetzen beginnt sie von vorn, mit deinem Stand vom Rundenstart."
        : "Dein Spielstand ist gespeichert. Unter „Spielen“ trägt diese Karte ein Zeichen, dort geht es weiter.";
    // Tutorial: kein Spielstand, also auch keiner zum Löschen; „Neu starten“ beginnt das Tutorial von vorn (main.ts)
    const restart = tut ? TEXTS.tutorial.pauseNeustart : "Die Partie beginnt von vorn. Der Spielstand dieser Karte wird überschrieben.";
    const quit = tut ? TEXTS.tutorial.pauseAufgeben : "Die Partie endet sofort, zählt als verloren und der Spielstand wird gelöscht.";
    this.zeigePause({
      titel: P.titel, zeile: text, satz: tut ? P.ohneStand : "",
      seite: [
        { art: "karte", wort: P.karten, on: () => this.confirm("Zur Kartenwahl?", leave, "Zur Kartenwahl", "karte", () => this.exit("maps")) },
        ...(this.mode.sandkasten ? [] : [{ art: "flagge", wort: P.aufgeben, rot: true, on: () => this.confirm("Aufgeben?", quit, "Ja, aufgeben", "flagge", () => this.giveUp()) } as const]),
      ],
      unten: [
        { art: "haus", wort: P.hauptseite, on: () => this.confirm("Zum Hauptmenü?", leave, "Zum Hauptmenü", "haus", () => this.exit("home")) },
        { art: "neustart", wort: P.neustart, on: () => this.confirm("Neu starten?", restart, "Ja, neu starten", "neustart", () => {
          if (!tut) deleteSave(store, this.opts.mapId, this.artId);
          this.exit("restart");
        }) },
      ],
    });
  }

  /** Gemeinsamer Teil des Pausenfensters: Einstellungen, Auto-Start der Partie, „Weiter“. */
  private zeigePause(o: Pick<PauseOpts, "titel" | "zeile" | "satz" | "seite" | "unten">): void {
    const P = TEXTS.ui.pause, weiter = () => this.resume(), gast = !!this.coop && !this.coop.isHost;
    const setze = (an: boolean) => { settings.set("spiel.autoStart", an); this.send({ c: "auto", p: this.me, on: an }); };
    this.ov.custom(pausenfenster({
      ...o, weiter, auto: gast || this.opts.tutorial ? null : { an: !!this.snap?.hud.autoStart, setze },
      seite: [{ art: "zahnrad", wort: P.einstellungen, on: () => this.openSettings() }, ...o.seite],
    }), weiter);
  }

  private confirm(title: string, text: string, yes: string, ic: string, act: () => void): void {
    const back = () => this.pauseMenu();
    this.ov.menu(title, text, [
      { label: yes, icon: ic, cls: "danger", on: act },
      { label: "Zurück", icon: "weiter", on: back },
    ], "", back);
  }

  private openSettings(): void {
    const back = () => this.pauseMenu();
    this.ov.custom(settingsView(back, { inGame: true }), back);
  }

  private giveUp(): void {
    this.ov.closeModal();
    this.ended = true;
    void this.finish("aufgegeben");
  }

  /** Entwicklermenü (11.6): Befehl an die Simulation, Antwort als kurzer Text. */
  /** Nur Entwicklermenü/Tests: Bildschirmpunkt des Ballons mit den meisten Schichten (für die Info-Blase). */
  debugEnemyPoint(): [number, number] | null {
    const s = this.snap;
    if (!s || !s.enN) return null;
    let best = -1, bd = -1;
    for (let i = 0; i < s.enN; i++) {
      const o = i * EN_STRIDE, x = s.en[o + 2];
      const u = this.c.unitList[s.en[o + 1]];
      const d = u.kinder.length * 100 + u.huelleHp * 10 + (x > 2 && x < 30 ? 5 : 0);
      if (d > bd) { bd = d; best = i; }
    }
    const o = best * EN_STRIDE;
    return this.renderer.toClient(s.en[o + 2], s.en[o + 3] - this.renderer.liftOf(s.en[o + 1]) / CELL);
  }

  /** Nur Entwicklermenü/Tests: Bananen und Geldsäcke mit Bildschirmpunkt (reife: 0 frisch, 1 überreif, 2 faul). */
  debugErnte(): { bananen: { id: number; x: number; y: number; kiste: boolean; reife: number; markt: boolean }[]; saecke: { tower: number; x: number; y: number; n: number }[]; pxZelle: number } {
    const s = this.snap, u = this.uhr(), ab = this.c.bananen.ueberreifAb;
    return {
      bananen: (s?.pickups ?? []).filter((p) => !this.geholt.has(p.id)).map((p) => { const [x, y] = this.renderer.toClient(p.x, p.y); return { id: p.id, x, y, kiste: p.kiste, reife: reife(p, u, ab), markt: p.holen !== undefined }; }),
      saecke: (s?.saecke ?? []).flatMap((q) => { const t = this.towerById.get(q.tower); if (!t) return []; const [x, y] = this.renderer.toClient(...sackOrt(t)); return [{ tower: q.tower, x, y, n: q.n }]; }),
      pxZelle: CELL * this.renderer.ppu,
    };
  }

  async debug(op: "kerne" | "runde" | "boss", n?: number): Promise<string> {
    if (this.coop) return "Im Koop nicht verfügbar.";
    const r = await this.link.send({ c: "debug", p: ME, op, n });
    return r.ok ? "Erledigt." : r.text;
  }

  /** „Upgrades“ in der Leiste: Upgrade-Baum des gewählten Affen über der ruhenden Partie; Freigeschaltetes gilt sofort. */
  private openUpgrades(): void {
    if (this.ended || this.ov.modalOpen) return;
    const typ = this.place?.def.id ?? (this.selected !== null ? this.towerById.get(this.selected)?.typ : undefined) ?? this.bar.active ?? undefined;
    this.cancelPlace();
    this.userPaused = !this.coop;
    this.setPaused(true);
    const back = () => { baum.dispose(); this.resume(); const v = this.selected !== null ? this.towerById.get(this.selected) : undefined; if (v) this.panel.refresh(v, this.kerne); };
    const baum = new BaumScreen(this.ov.el, this.c, back, typ);
    this.ov.custom(baum.el, () => {}); // ESC behandelt der Baum selbst
  }

  /** Spielstand ließ sich nicht laden: löschen und neu anbieten. */
  private restoreFailed(): void {
    deleteSave(store, this.opts.mapId, this.artId);
    this.ended = true;
    this.ov.closeModal();
    this.ov.menu("Spielstand beschädigt", "Dieser Spielstand ließ sich nicht laden und wurde gelöscht. Starte die Karte neu, dann geht es sofort weiter.", [
      { label: "Neu starten", icon: "neustart", cls: "primary", on: () => this.exit("restart") },
      { label: "Hauptmenü", icon: "haus", on: () => this.exit("home") },
    ], "lose", () => {});
  }

  /** Partieende (16.2/16.3): Spielstand löschen, Bericht holen, XP verbuchen, Statistik zeigen. */
  private async finish(end: MatchEnd): Promise<void> {
    if (this.finishing || this.disposed) return;
    this.finishing = true;
    this.setPaused(true);
    this.sound.finish(end === "sieg" ? "sieg" : "niederlage");
    const solo = !this.coop && !this.opts.tutorial;
    // Der Stand vom Anfang der verlorenen Runde bleibt im Speicher, falls sie wiederholt wird
    this.letzter = solo && end === "niederlage" ? readSave(store, this.opts.mapId, this.artId) : null;
    if (solo) deleteSave(store, this.opts.mapId, this.artId);
    let rep: MatchReport;
    try { rep = await this.link.report(); } catch { rep = null as never; }
    if (this.disposed) return;
    if (!rep) { this.endScreen(end === "sieg", end === "aufgegeben"); return; }
    for (const id of Object.keys(rep.stats.begegnet)) this.seen.add(id);
    // Wiederholte Runde: Was bis dahin geschah, steht schon in der Gesamtstatistik
    const alt = this.bezahlt ? this.opts.save?.state.stats : null;
    profile.see(this.seen);
    const eigene = affenBilanz(rep.tuerme.filter((t) => t.placer === this.me), this.affenVorher);
    const leistung = { gebaut: Object.fromEntries(Object.entries(eigene.gebaut).map(([id, n]) => [id, /^H/.test(id) ? Math.min(1, n) : n])), affen: eigene.werte };
    const summary: MatchSummary = {
      mapId: this.opts.mapId,
      modus: this.mode.id,
      art: this.artId,
      makellos: !this.opts.save,
      kartenSchwierigkeit: this.map.def.schwierigkeit,
      ergebnis: end,
      runden: Math.max(0, rep.geschafft - Math.max(rep.startRunde - 1, this.bezahlt)),
      erreicht: end === "sieg" ? rep.geschafft : rep.runde,
      dauer: this.playTime - (alt ? this.vorher : 0),
      huellen: rep.stats.huellen - (alt?.huellen ?? 0),
      ...leistung,
      zaehe: (rep.stats.zaehe ?? 0) - (alt?.zaehe ?? 0),
      meiste: rep.stats.meiste,
      gebautGesamt: Object.values(rep.stats.gebaut).reduce((s, n) => s + n, 0),
      gesendet: rep.stats.beitrag[this.me]?.gesendet ?? 0,
      bosseBesiegt: rep.stats.bossZeiten.slice(alt?.bossZeiten.length ?? 0).map((b) => b.unit).filter((u) => this.c.boss.has(u)),
      spieler: this.opts.coop ? Math.max(1, this.opts.coop.info.players.length) : 1,
    };
    const reward = this.frei
      ? profile.recordFreispiel({ mapId: summary.mapId, modus: summary.modus, art: summary.art, kartenSchwierigkeit: summary.kartenSchwierigkeit, spieler: summary.spieler, runden: Math.max(0, rep.geschafft - Math.max(this.mode.freiAb ?? 0, this.bezahlt)), erreicht: rep.runde, dauer: this.playTime - this.vorher, huellen: rep.stats.huellen - this.schichtenVorher, zaehe: (rep.stats.zaehe ?? 0) - this.zaeheVorher, ...leistung, affengeld: this.freiGeld, rekordNeu: this.rekordNeu })
      : profile.recordMatch(summary);
    reward.affengeld += this.extraGeld;
    if (this.letzter) this.letzter = { ...this.letzter, bezahlt: Math.max(this.bezahlt, rep.geschafft), vorab: this.vorab + (rep.stats.affengeld ?? 0) - (this.letzter.state.stats.affengeld ?? 0), ...(this.frei ? { gezaehlt: { dauer: this.letzter.dauer, huellen: this.letzter.state.stats.huellen } } : {}) };
    this.ov.closeModal();
    const view = new ResultsView(this.c, {
      report: rep, end, reward, bossNeu: this.bossNeu, turmXp: this.turmXp, mapName: this.map.def.name, modeName: this.name, playTime: this.playTime,
      enemyIcon: (id) => this.hud.enemyIcon(id),
      ...(solo && end === "sieg" && !this.mode.boss ? { freispiel: () => void this.freispiel(rep) } : {}),
      ...(this.letzter ? { wiederholen: () => this.exit("wiederholen") } : {}),
      restart: () => this.exit("restart"), maps: () => this.exit("maps"), home: () => this.exit("home"),
      coop: this.coop ? { me: this.me, host: this.coop.isHost, look: (id) => this.owners?.get(id), lobby: () => this.exit("lobby") } : null,
    });
    this.root.append(view.el);
    this.results = view;
    this.ov.ueberAllem = true;
  }

  /** Stand vom Anfang der verlorenen Runde („Letzte Runde wiederholen“). */
  letzter: SaveFile | null = null;

  /** Nach dem Sieg ohne letzte Runde weiterspielen. Medaille, XP und Affengeld sind schon verbucht. */
  private async freispiel(rep: MatchReport): Promise<void> {
    if (!this.finishing || this.frei) return;
    this.frei = true;
    this.vorher = this.playTime;
    this.affenVorher = affenBilanz(rep.tuerme);
    this.schichtenVorher = rep.stats.huellen; this.zaeheVorher = rep.stats.zaehe ?? 0;
    this.bezahlt = this.vorab = this.extraGeld = 0;
    // Zuerst der Zustand, dann der Befehl: Der Worker speichert den neuen Stand sofort
    this.ended = this.finishing = false;
    const r = await this.link.send({ c: "freispiel", p: this.me });
    if (this.disposed) return;
    if (!r.ok) { this.ended = this.finishing = true; this.frei = false; this.ov.toast(r.text); return; }
    this.mode = freispielModus(this.mode);
    this.turmXp = {};
    this.results?.dispose();
    this.results = null;
    this.ov.ueberAllem = false;
    this.sound.weiter();
    this.freiInfo();
  }

  /** Beginn des freien Spiels: Hinweis auf die neuen Regeln, erst danach geht es weiter. */
  private freiInfo(): void {
    const F = TP.frei, los = () => this.resume();
    this.userPaused = true;
    const karte = this.ov.menu(F.titel, F.text, [{ label: F.okay, cls: "primary", on: los }], "frei-card", los);
    karte.prepend(h("div", { class: "frei-bild", attrs: { "aria-hidden": "true" }, html: ["gruen", "blau", "rot"].map((id) => `<img src="${this.hud.enemyIcon(id)}" alt="">`).join("") }));
  }

  resume(): void {
    this.ov.closeModal();
    const t = performance.now() / 1000, B = this.bereiche;
    if (!B) this.ranka.start(t);
    // Geteilte Karte: Sobald die Kartenregeln weg sind, steht ein paar Sekunden lang da, wem was gehört. Ranka spricht erst danach (frameCoop).
    else if (B.bis === Infinity) { B.bis = t + 7; this.ov.toast(TEXTS.ui.koop.bereichStart, 3500); }
    this.userPaused = false;
    if (!this.root.classList.contains("portrait")) this.setPaused(false, true);
  }

  /** Info-Taste neben dem Rundenband: Karteneffekt als Blase, das Spiel läuft weiter. */
  private showInfo(anker: HTMLElement): void {
    if (this.infoBlase.offen) { this.infoBlase.zu(); return; }
    const m = this.map.def;
    this.infoBlase.zeige(anker.getBoundingClientRect(), "unten", [...blasenText(m.name, m.besonderheit, [], icon("info")), h("p", { class: "bs-text leise", text: m.beschreibung })], 9000);
  }

  /** Box mit Kartenname, Beschreibung und Besonderheit (Regeln). */
  /** Tutorial (17.1): Ziele für das Spotlight, Zustand, Geschenk, Belohnung. */
  private makeTutorial(): TutorialView {
    const mine = () => {
      const sel = this.selected !== null ? this.towerById.get(this.selected) : undefined;
      return sel && sel.owner === this.me ? sel : this.towers.find((t) => t.owner === this.me);
    };
    const el = (sel: string) => {
      const e = this.root.querySelector(sel) as HTMLElement | null;
      return e && e.offsetParent !== null ? e.getBoundingClientRect() : null;
    };
    const circle = (cx: number, cy: number, rCells: number) => {
      const [x, y] = this.renderer.toClient(cx, cy);
      const [x2] = this.renderer.toClient(cx + rCells, cy);
      const r = Math.max(24, x2 - x);
      return new DOMRect(x - r, y - r, r * 2, r * 2);
    };
    const rectOf = (t: Exclude<TutTarget, null>): DOMRect | null => {
      switch (t) {
        case "herz": { const [hx, hy] = zielOrt(this.map.def); return circle(hx, hy - 0.9, 1.9); }
        case "bar": return el('.bb-item[data-turm="T01"]') ?? el(".bb-item");
        case "go": return el(".go-btn");
        case "kerne": return el(".pill-kerne");
        case "paths": return el(".tpanel .tp-paths");
        case "targets": return el(".tpanel .tp-targets");
        case "speed": {
          const a = el(".go-btn"), b = el(".auto-btn");
          if (!a || !b) return a ?? b;
          const l = Math.min(a.left, b.left), tp = Math.min(a.top, b.top);
          return new DOMRect(l, tp, Math.max(a.right, b.right) - l, Math.max(a.bottom, b.bottom) - tp);
        }
        case "abil": return el(".abil-bar .abil") ?? el(".tpanel .tp-abil");
        case "tower": { const m = mine(); return m ? circle(m.x, m.y - 0.5, m.r + 0.55) : null; }
      }
    };
    return new TutorialView({
      rectOf,
      ctx: () => {
        const sel = this.selected !== null ? this.towerById.get(this.selected) : undefined;
        return {
          phase: this.snap?.hud.phase ?? "bau",
          selected: !!sel && sel.owner === this.me,
          enemies: this.snap?.hud.enemies ?? 0,
          abilityReady: this.towers.some((t) => t.owner === this.me && t.abilityUnlocked),
        };
      },
      grantAbility: () => { const m = mine(); if (m) void this.send({ c: "geschenk", p: this.me, id: m.id }); },
      finish: () => {
        const r = profile.finishTutorial();
        if (!r) return "";
        const auf = r.schritte[r.schritte.length - 1];
        if (auf) levelUpKlein(this.stage, { titel: fill(TEXTS.ui.ergebnis.level, { n: auf.level }), level: auf.level, meister: 0, unlocks: r.schritte.flatMap((s) => s.unlocks) });
        return auf ? `Level ${auf.level}` : "";
      },
      skip: () => profile.setTutorialDone(),
      avoid: () => el(".tpanel"),
      // Mit Level 2 darf man sich gleich den zweiten Affen aussuchen; so lange ruht die Partie
      closed: () => {
        if (!profile.offeneWahlen.length || this.ended) return;
        const lief = !this.paused;
        this.setPaused(true);
        void waehleAffen(this.c, this.root, calm).then(() => { if (this.disposed) return; this.bar.refreshBadges(); if (lief && !this.ended) this.setPaused(false); });
      },
      touch: matchMedia("(pointer: coarse)").matches,
    });
  }

  private showRules(first: boolean): void {
    const m = this.map.def, art = this.artId === this.mode.id ? undefined : spielart(this.artId);
    const diff = this.c.mapDifficulty.get(m.schwierigkeit);
    const body = h("div", { class: "rules" },
      h("div", { class: "rules-tags" }, h("span", { class: "ms-diff " + ({ anfaenger: "d1", mittel: "d2", fortgeschritten: "d3", experte: "d4" } as const)[m.schwierigkeit], text: diff?.name || "" }), h("span", { class: "ms-theme", text: m.thema })),
      h("p", { class: "rules-desc", text: m.beschreibung }),
      h("div", { class: "rules-paar" }, art ? h("div", { class: "rules-box rules-art" }, h("img", { attrs: { src: art.tag ? kalender(art.tag) : modusBild(art.bild), alt: "" } }), h("div", {}, h("b", { text: art.motto ? `${this.name}: ${art.motto}` : this.name }), h("p", { text: art.text }))) : null,
      h("div", { class: "rules-box" }, h("b", { html: icon("info") + "<span>Besonderheit</span>" }), h("p", { text: m.besonderheit }))),
    );
    this.ov.menu(m.name, body, [
      { label: first ? "Los geht's" : "Weiter", icon: "weiter", cls: "primary", on: () => this.resume() },
      ...(first || this.coop ? [] : [{ label: "Kartenwahl", icon: "menue", on: () => this.exit("maps") }]),
    ], "rules-card" + (art ? " mit-art" : ""));
  }

  private endScreen(win: boolean, gaveUp = false): void {
    const hud = this.snap?.hud;
    const r = hud?.round ?? 0;
    const title = TEXTS.ui.ergebnis.titel[win ? "sieg" : gaveUp ? "aufgegeben" : this.map.def.herzbaum ? "niederlage" : "niederlageRand"];
    const text = win
      ? sprueche("sieg", !!this.map.def.herzbaum)[0]
      : gaveUp
        ? `Manchmal braucht der Dschungel einen neuen Plan. Erreicht: Runde ${r}.`
        : `Knapp daneben. Erreicht: Runde ${r}. Nächster Versuch?`;
    this.setPaused(true);
    const btns = this.coop
      ? [
        ...(this.coop.isHost ? [{ label: "Nochmal", icon: "neustart", cls: "primary", on: () => this.exit("restart") }] : []),
        { label: "Lobby", icon: "zusammen", on: () => this.exit("lobby") },
        { label: "Hauptmenü", icon: "haus", on: () => this.exit("home") },
      ]
      : [
        { label: "Nochmal", icon: "neustart", cls: "primary", on: () => this.exit("restart") },
        { label: "Kartenwahl", icon: "menue", on: () => this.exit("maps") },
        { label: "Hauptmenü", icon: "haus", on: () => this.exit("home") },
      ];
    this.ov.menu(title, text, btns, win ? "win" : "lose", () => {});
  }

  dispose(): void {
    this.disposed = true;
    this.sound.dispose();
    this.results?.dispose();
    clearTimeout(this.pressTimer);
    clearTimeout(this.pingTimer);
    for (const off of this.coopOff) off();
    this.coopBar?.dispose();
    this.pingMenu?.dispose();
    this.unsubSettings();
    cancelAnimationFrame(this.raf);
    this.perf?.dispose();
    this.link.dispose();
    this.bar.dispose();
    window.removeEventListener("pointermove", this.pm);
    window.removeEventListener("pointerup", this.pu);
    window.removeEventListener("pointercancel", this.pc);
    window.removeEventListener("keydown", this.onKey);
    this.waechter.dispose();
    this.panel.dispose();
    this.infoBlase.dispose();
    document.removeEventListener("visibilitychange", this.onVis);
    this.root.remove();
  }
}


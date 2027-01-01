// Ton einer Partie: übersetzt Spielereignisse in Klänge (14.3), führt Umweltschleifen nach Karte und
// Kartenregel, steuert die Musik (Intensität, Bau/Kampf, Boss, Quintfall) und spielt die Stinger.
import type { Content } from "@sim/content";
import { FIELD_W } from "@sim/map";
import type { GameEvent } from "@sim/game";
import { ERNTE } from "@sim/plantage";
import { DR_STRIDE, EF, EN_STRIDE, TW_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import { DAMAGE_TYPES, type MapDef } from "@sim/types";
import { audio, music } from "./index";
import type { LoopHandle, PlayOpts } from "./engine";
import { intensityTarget } from "./mix";
import { upgradeSound } from "./sfx";
import { ABPRALL_TURM_SEC, abprallParam } from "./ballonSfx";
import { SERIE_MAX, SERIE_PAUSE } from "./bananenSfx";

/** Grundpegel der Umwelt je Kartenstil (Schleife → Pegel 0–1). */
const THEME_BEDS: Record<string, Record<string, number>> = {
  dschungel: { wind: 0.25 }, dorf: { wind: 0.2 }, lagune: { wasser: 1 }, tempel: { wind: 0.3 }, vulkan: { lava: 1, dampf: 0.6 },
  moor: { wasser: 0.6 }, zahnrad: { dampf: 0.8 }, schnee: { wind: 0.9 }, wueste: { wind: 0.6 }, orbit: {}, hoehle: { wasser: 0.35 },
  mangrove: { wasser: 0.8 }, nachtmarkt: {}, schrott: { wind: 0.3 }, krone: { wind: 0.5 }, klippe: { wind: 0.7, wasser: 0.5 }, hauptwerk: { dampf: 0.5 },
};

/** Was eine aktive Kartenregel zusätzlich klingen lässt. */
const EFFECT_BEDS: Record<string, Record<string, number>> = {
  regen: { regen: 1 }, schneesturm: { sturm: 1 }, sturmwellen: { sturm: 0.8, gezeiten: 1 }, gezeiten: { gezeiten: 1 },
  lavafluss: { lava: 1.6 }, magnetkran: { magnetkran: 1 }, laternen: { laterne: 1 }, hitzewelle: { wind: 0.4 }, nebel: {},
};

/** Klang-Angaben eines Ballons, Luftschiffs oder Bosses (enemies.json „klang“). */
interface UnitSound { klasse: number; abprall: number }

/** Schleifen, die frame() selbst führt (nicht die Umwelt). */
const FRAME_LOOPS = new Set(["laser", "drohnen", "luftschiff"]);
/** Klang der eingesetzten Kräfte: aufstellen klingt nach Setzen, dazu die Eigenart der Kraft. */
const KRAFT_TON: Record<string, string[]> = {
  sturm: ["faehigkeit_T06"], boost: ["faehigkeit_T25"], ernte: ["faehigkeit_T28"], zeit: ["frost", "faehigkeit_T15"], geld: ["banane_gold", "markt_kasse"], bauer: ["turm_setzen", "banane_plopp"],
  ponton: ["turm_setzen", "welle"], see: ["turm_setzen", "welle"], naegel: ["turm_setzen", "turm_T02"], kleber: ["turm_setzen", "turm_T18"], mine: ["turm_setzen", "kreisel"], roboter: ["turm_setzen", "ui_bereit"], tarnfalle: ["turm_setzen", "tarn"],
};
/** Klang der Boss-Kniffe, die in die Umgebung wirken. */
const BOSS_PULS: Record<string, string> = { vortex: "windboe", blastapopoulos: "kernschmelze", lych: "seelensog", phayze: "seelensog" };

export interface GameAudioOptions {
  map: MapDef;
  content: Content;
  me: string;
  coop: boolean;
}

export class GameAudio {
  private loops = new Map<string, LoopHandle>();
  private levels = new Map<string, number>();
  private effectState = new Map<string, number>();
  private abilT = new Map<number, number>();
  private hidden = new Set<number>();
  private sound = new Map<string, UnitSound>();
  /** Gegner-ID → Typ (aus den Zustandsbildern), damit Abprallen das Material kennt. */
  private idUnit = new Map<number, string>();
  /** Turm → Zeit des letzten Abprallens (höchstens eines je 120 ms und Turm). */
  private bounceT = new Map<number, number>();
  private lastCountdown = -1;
  private auraT = 2;
  private envT = 3;
  private paused = false;
  private disposed = false;
  private bossId = 0;
  /** Verdienen (Teil 3): Zeit seit dem letzten Marimba-Ton und Stufe in der laufenden Serie. */
  private earnT = 9;
  private earnStep = 0;
  /** Ernte-Serie (Teil 3): Jede Banane kurz nach der vorigen klingt einen Schritt höher. */
  private ernteT = 9;
  private ernteStep = -1;
  /** Ernten im laufenden Zustandsbild (für den Versatz). */
  private ernteBild = 0;

  constructor(private o: GameAudioOptions) {
    for (const e of [...o.content.enemies, ...o.content.bosses]) this.sound.set(e.id, { klasse: e.klang?.klasse ?? 1, abprall: abprallParam(e.klang?.material, o.content.units.get(e.id)!.kind) });
    music.play(o.map.id);
    audio.onReady(() => { if (!this.disposed) this.updateBeds(); });
  }

  /** Eigene Bananen verdient: kleiner Marimba-Ton, höchstens zwei je Sekunde, in einer Serie Schritt für Schritt höher. */
  private earned(): void {
    if (this.earnT < 0.5) return;
    this.earnStep = this.earnT < 1.6 ? Math.min(4, this.earnStep + 1) : 0;
    this.earnT = 0;
    audio.play("ui_bananen", { param: this.earnStep, gain: 0.45 });
  }

  /** Bananen eingesammelt: von Hand (Marimba-Serie, Goldglocke) oder über den Markt (leise Kasse). */
  private geerntet(ev: Extract<GameEvent, { k: "ernte" }>): void {
    const fremd = this.o.coop && ev.owner !== this.o.me && ev.by !== this.o.me;
    const o = this.at(ev.x, { foreign: fremd });
    if (ev.art !== ERNTE.tippen) { audio.play("markt_kasse", o); return; }
    if (fremd) { audio.play("banane_ernte", { ...o, param: 0, gain: 0.6 }); return; }
    this.ernteStep = this.ernteT < SERIE_PAUSE ? Math.min(SERIE_MAX, this.ernteStep + 1) : 0;
    this.ernteT = 0;
    // Ein Wisch bringt mehrere Bananen in einem Zustandsbild: leicht versetzt, damit die Serie hörbar bleibt
    const delay = Math.min(0.3, this.ernteBild++ * 0.05);
    audio.play("banane_ernte", { ...o, param: this.ernteStep, delay });
    if (ev.kiste) audio.play("banane_gold", { ...o, delay });
  }

  private at(x: number, more: PlayOpts = {}): PlayOpts {
    return { x, width: FIELD_W, ...more };
  }

  private towerOpts(t: TowerView | undefined, more: PlayOpts = {}): PlayOpts {
    return t ? this.at(t.x, { foreign: this.o.coop && t.owner !== this.o.me, ...more }) : more;
  }

  /** Ein Spielereignis hörbar machen. towers = Türme vor diesem Zustandsbild (für verkaufte Türme). */
  event(ev: GameEvent, towers: Map<number, TowerView>, now: Map<number, TowerView>): void {
    const tw = (id: number) => towers.get(id) || now.get(id);
    switch (ev.k) {
      case "pop": {
        // Körper-Tonhöhe nach Güteklasse (D-Moll-Pentatonik); die Variante wechselt mit jeder Schicht
        const k = this.sound.get(ev.unit)?.klasse ?? 1;
        audio.play(`platzen_${((ev.id + k) % 3) + 1}`, this.at(ev.x, { param: k }));
        if (ev.next) this.idUnit.set(ev.id, ev.next);
        if (ev.owner === this.o.me && ev.kerne > 0) this.earned();
        break;
      }
      case "kill": audio.play("letzte_schicht", this.at(ev.x)); this.idUnit.delete(ev.id); break;
      case "leak": audio.play("landung"); audio.play("durchbruch", { delay: 0.06 }); break;
      case "immun": this.bounce(ev.id, ev.x, ev.y, towers); break;
      case "schildBruch": audio.play("grosse_explosion", this.at(ev.x)); audio.play("zersplittern", this.at(ev.x, { delay: 0.05 })); break;
      case "bossPuls": audio.play(BOSS_PULS[ev.unit] ?? "panzerwechsel", this.at(ev.x)); break;
      case "affengeld": audio.play("banane_gold"); break;
      case "heal": audio.play("nachwachsen", this.at(ev.x)); break;
      case "freeze": audio.play("frost", this.at(ev.x)); break;
      case "shatter": audio.play("zersplittern", this.at(ev.x)); break;
      case "rust": audio.play("rost", this.at(ev.x)); break;
      case "push": audio.play("stoss", this.at(ev.x)); break;
      case "drop": audio.play("abwurf", this.at(ev.x)); break;
      case "phase": audio.play("boss_totenkopf"); music.bossPhase(); break;
      case "bossIn": {
        const u = this.o.content.units.get(ev.unit);
        if (u?.kind === "boss") { this.bossId = ev.id; audio.play("boss_auftritt"); }
        else audio.play("luftschiff_horn");
        break;
      }
      case "bossDown": {
        const u = this.o.content.units.get(ev.unit);
        audio.play(u?.kind === "boss" ? "boss_tod" : "luftschiff_tod", this.at(ev.x));
        if (ev.id === this.bossId) this.bossId = 0;
        break;
      }
      case "bossWarn": audio.play("karte_warnung"); break;
      case "stun": audio.play("turm_betaeubt", this.towerOpts(tw(ev.tower))); break;
      case "stunBlocked": audio.play("turm_schutz", this.towerOpts(tw(ev.tower))); break;
      case "shot": {
        const t = tw(ev.tower);
        if (t) audio.play(`turm_${t.typ}`, this.towerOpts(t));
        break;
      }
      case "arcs": audio.play("blitzbogen", this.towerOpts(tw(ev.tower))); break;
      case "pulse": if (ev.x !== undefined) audio.play("einschlag", this.at(ev.x, { param: DAMAGE_TYPES.indexOf(ev.art) })); break;
      case "boom": audio.play("explosion", this.at(ev.x, { param: Math.max(0.6, Math.min(1.6, ev.r / 1.5)) })); break;
      case "blast": audio.play("grosse_explosion", this.at(ev.x)); break;
      case "kreisel": audio.play("kreisel", this.towerOpts(tw(ev.tower))); break;
      case "zoneGone": audio.play("zone_weg", this.at(ev.x)); break;
      case "place": {
        const o = this.at(ev.x, { foreign: this.o.coop && ev.owner !== this.o.me });
        audio.play("turm_setzen", o);
        // der eigene Klang des Turms als kleine Unterschrift
        audio.play(`turm_${ev.typ}`, { ...o, delay: 0.25, gain: 0.7 });
        if (ev.owner === this.o.me) audio.play("ui_kauf");
        break;
      }
      case "upgrade": {
        const t = tw(ev.tower);
        const def = t ? this.o.content.tower.get(t.typ) : undefined;
        const up = def?.pfade[ev.path][ev.stufe - 1];
        // Klang aus towers.json („up_t01a3“): Turm und Pfad färben die Tonhöhe, die Stufe die Tonfolge
        const snd = up ? upgradeSound(up.sound) : null;
        audio.play(snd?.sfx ?? "turm_upgrade", this.towerOpts(t, { param: snd?.stage ?? ev.stufe, pitch: snd?.pitch ?? 1 }));
        if (!t || t.owner === this.o.me) audio.play("ui_kauf");
        break;
      }
      case "sell": {
        audio.play("turm_verkauf", this.at(ev.x, { foreign: this.o.coop && ev.owner !== this.o.me }));
        if (ev.owner === this.o.me) audio.play("ui_verkauf");
        break;
      }
      case "ability": {
        const t = tw(ev.tower);
        // Die zweite Fähigkeit eines Helden klingt eine Quarte höher
        if (t) audio.play(`faehigkeit_${t.typ}`, this.towerOpts(t, ev.nr ? { pitch: 4 / 3 } : {}));
        break;
      }
      case "heldStufe": {
        const t = tw(ev.tower);
        if (t) audio.play("turm_upgrade", this.towerOpts(t, { param: Math.ceil(ev.stufe / 2) }));
        break;
      }
      case "clearStart": audio.play("hindernis_start"); break;
      case "cleared": {
        const ob = this.o.map.hindernisse.find((x) => x.id === ev.obstacle);
        audio.play("hindernis_weg", ob ? this.at(ob.position[0]) : {});
        break;
      }
      case "kraft": {
        const o = this.at(ev.x, { foreign: this.o.coop && ev.owner !== this.o.me });
        (KRAFT_TON[ev.kraft] ?? ["turm_setzen"]).forEach((id, i) => audio.play(id, { ...o, delay: i * 0.18 }));
        break;
      }
      case "ernteZahlt": if (ev.owner === this.o.me) audio.play("bank_auszahlung"); break;
      case "roboter": audio.play("ui_bereit", this.at(ev.x, { gain: 0.6 })); break;
      case "schild": audio.play("turm_schutz"); break;
      case "roundStart": audio.play("runde_start"); break;
      case "roundEnd": audio.play("runde_ende"); break;
      case "portal": audio.play("portal", this.at(ev.x)); break;
      case "kran": audio.play("kran", this.at(ev.x)); break;
      case "presse": audio.play("presse", this.at(ev.x)); break;
      case "karte": this.mapEffect(ev.typ, ev.state); break;
      case "banane": audio.play("banane_plopp", this.towerOpts(tw(ev.tower), { param: ev.kiste })); break;
      case "ernte": this.geerntet(ev); break;
      case "reife":
        if (ev.stufe === 1) audio.play("banane_ueberreif", this.towerOpts(tw(ev.tower)));
        else if (ev.stufe === 3) audio.play("banane_faul", this.towerOpts(tw(ev.tower)));
        break;
      case "sack": if (ev.owner === this.o.me) audio.play("sack_bereit", this.at(ev.x)); break;
      case "bank": if (ev.owner === this.o.me || ev.by === this.o.me) audio.play("bank_auszahlung", this.at(ev.x, { gain: ev.auto ? 0.6 : 1 })); break;
      case "transfer": if (ev.to === this.o.me || ev.from === this.o.me) audio.play("kerne_senden"); break;
      case "adopt": audio.play("turm_uebernehmen", this.towerOpts(tw(ev.tower))); break;
      default: break;
    }
  }

  /** Abprallen mit Materialfarbe, höchstens einmal je 120 ms und Turm (der nächste Turm, der die Stelle erreicht). */
  private bounce(id: number, x: number, y: number, towers: Map<number, TowerView>): void {
    let best = 0, bd = Infinity;
    for (const t of towers.values()) {
      const d = Math.hypot(t.x - x, t.y - y);
      if (d <= (t.support ? t.aura : t.range) + 0.8 && d < bd) { bd = d; best = t.id; }
    }
    const now = audio.now;
    const last = this.bounceT.get(best);
    if (last !== undefined && now - last < ABPRALL_TURM_SEC) return;
    const s = this.sound.get(this.idUnit.get(id) ?? "");
    if (audio.play("abprallen", this.at(x, { param: s?.abprall ?? 0 }))) this.bounceT.set(best, now);
  }

  private mapEffect(typ: string, state: number): void {
    const before = this.effectState.get(typ) ?? 0;
    this.effectState.set(typ, state);
    if (state === 1 && before !== 1) audio.play("karte_warnung");
    if (typ === "leuchtturm" && state === 2 && before !== 2) audio.play("leuchtturm");
    if (typ === "schneesturm" && state === 2 && before !== 2) audio.play("windboe");
    if (typ === "sturmwellen" && state === 2 && before !== 2) audio.play("donner");
    if (typ === "lavafluss" && state === 2 && before !== 2) audio.play("lava_blubb", { gain: 1.4 });
    this.updateBeds();
  }

  private bedTargets(): Map<string, number> {
    const want = new Map<string, number>();
    const add = (m: Record<string, number> | undefined, k = 1) => { for (const [id, v] of Object.entries(m || {})) want.set(id, Math.max(want.get(id) ?? 0, v * k)); };
    add(THEME_BEDS[this.o.map.stil]);
    if (this.o.map.wasser.length && !want.has("wasser")) want.set("wasser", 0.4);
    for (const e of this.o.map.karteneffekte) {
      // Laternen leuchten immer; andere Regeln klingen in der Warnung leise, aktiv voll
      const st = e.typ === "laternen" ? 2 : this.effectState.get(e.typ) ?? 0;
      if (st === 2) add(EFFECT_BEDS[e.typ]);
      else if (st === 1) add(EFFECT_BEDS[e.typ], 0.35);
    }
    return want;
  }

  private updateBeds(): void {
    if (!audio.ready || this.disposed) return;
    const want = this.bedTargets();
    for (const [id, lv] of want) this.setLoop(id, this.paused ? lv * 0.3 : lv, 1.2);
    for (const id of this.loops.keys()) if (!want.has(id) && !FRAME_LOOPS.has(id)) this.setLoop(id, 0, 1.2);
  }

  private setLoop(id: string, level: number, time = 0.3): void {
    let l = this.loops.get(id);
    if (!l) {
      if (level <= 0.001) return;
      l = audio.loop(id) || undefined;
      if (!l) return;
      this.loops.set(id, l);
    }
    if (this.levels.get(id) === level) return;
    this.levels.set(id, level);
    l.set(level, time);
  }

  /** Jedes Zustandsbild: Fähigkeits-Ende, Tarnung, Strahlen, Drohnen, Auren, Countdown, Musik. */
  frame(s: Snapshot, towers: Map<number, TowerView>, dt: number): void {
    this.earnT += dt;
    this.ernteT += dt;
    this.ernteBild = 0;
    if (this.disposed) return;
    const hud = s.hud;
    // Fähigkeit endet: abilityT fällt auf 0
    for (let i = 0; i < s.twN; i++) {
      const o = i * TW_STRIDE, id = s.tw[o], at = s.tw[o + 4];
      const before = this.abilT.get(id) ?? 0;
      if (before > 0 && at <= 0) { const t = towers.get(id); if (t) audio.play(`faehigkeit_ende_${t.typ}`, this.towerOpts(t)); }
      this.abilT.set(id, at);
    }
    // Tarn-Flimmern: ein getarnter Ballon taucht auf
    const seen = new Set<number>();
    const units = this.o.content.unitList;
    for (let i = 0; i < s.enN; i++) {
      const o = i * EN_STRIDE, id = s.en[o], fl = s.en[o + 5];
      const u = units[s.en[o + 1]];
      if (u) this.idUnit.set(id, u.id);
      if (fl & (EF.hidden | EF.camo)) {
        seen.add(id);
        if (!this.hidden.has(id)) audio.play("tarn", this.at(s.en[o + 2]));
      }
    }
    this.hidden = seen;
    if (this.idUnit.size > 4000) this.idUnit.clear();
    // Luftschiffe und Bosse brummen, solange einer fliegt
    this.setLoop("luftschiff", this.paused || !hud.boss ? 0 : hud.boss.kind === "boss" ? 1 : 0.8, 0.6);
    // Strahlen summen, solange es sie gibt; Flugzeuge und Hubschrauber (Art 1–4) brummen, Tiere und Wachkanonen nicht
    this.setLoop("laser", this.paused ? 0 : Math.min(1, s.bmN * 0.5), 0.12);
    let drones = 0;
    for (let i = 0; i < s.drN; i++) { const art = s.dr[i * DR_STRIDE + 4] % 100; if (art >= 1 && art <= 4) drones++; }
    this.setLoop("drohnen", this.paused || hud.phase !== "kampf" ? 0 : Math.min(1, drones * 0.25), 0.3);
    if (!this.paused && hud.phase === "kampf") {
      // Helfer ohne Waffe (Affendorf) melden sich ab und zu mit ihrem Klang
      this.auraT -= dt;
      if (this.auraT <= 0) {
        this.auraT = 3.5 + Math.random() * 2;
        const auras = [...towers.values()].filter((t) => t.support);
        if (auras.length) { const t = auras[Math.floor(Math.random() * auras.length)]; audio.play(`turm_${t.typ}`, this.towerOpts(t, { gain: 0.6 })); }
      }
      // Umwelt: Lava blubbert, Dampf zischt, Laternen knistern
      this.envT -= dt;
      if (this.envT <= 0) {
        this.envT = 2.5 + Math.random() * 3;
        const b = this.bedTargets();
        if (b.has("lava")) audio.play("lava_blubb", { x: Math.random() * FIELD_W, width: FIELD_W });
        if (b.has("dampf") && Math.random() < 0.5) audio.play("dampf_zisch", { x: Math.random() * FIELD_W, width: FIELD_W });
        if (b.has("laterne")) audio.play("laterne_knistern", { x: Math.random() * FIELD_W, width: FIELD_W });
        if (b.has("gezeiten") && Math.random() < 0.4) audio.play("welle");
      }
    }
    // Countdown bis zum automatischen Rundenstart (letzte 3 Sekunden)
    if (hud.phase === "bau" && hud.autoStart && hud.autoStartT > 0) {
      const sec = Math.ceil(hud.autoStartT);
      if (sec <= 3 && sec !== this.lastCountdown) { this.lastCountdown = sec; audio.play("countdown", { param: sec === 1 ? 1 : 0 }); }
    } else this.lastCountdown = -1;
    // Musik
    const boss = !!hud.boss && hud.boss.kind === "boss";
    const mode = hud.phase === "kampf" ? "kampf" : "bau";
    if (hud.phase === "bau" || hud.phase === "kampf") {
      music.setGame({ mode, boss, intensity: intensityTarget({ round: hud.round, rounds: hud.rounds, alive: hud.enemies, phase: hud.phase, boss }) });
    }
  }

  setPaused(p: boolean): void {
    if (p === this.paused) return;
    this.paused = p;
    music.setPaused(p);
    this.updateBeds();
  }

  /** Ende der Partie: Stinger statt Kartenmusik. */
  finish(kind: "sieg" | "niederlage"): void {
    music.stinger(kind);
    this.stopLoops();
  }

  /** Freispiel nach dem Sieg: wieder die Kartenmusik. */
  weiter(): void { music.play(this.o.map.id); }

  private stopLoops(): void {
    for (const l of this.loops.values()) l.stop();
    this.loops.clear();
    this.levels.clear();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    music.setPaused(false);
    this.stopLoops();
  }
}

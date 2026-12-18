// Ton einer Partie: übersetzt Spielereignisse in Klänge (14.3), führt Umweltschleifen nach Karte und
// Kartenregel, steuert die Musik (Intensität, Bau/Kampf, Boss, Quintfall) und spielt die Stinger.
import type { Content } from "@sim/content";
import { FIELD_W } from "@sim/map";
import type { GameEvent } from "@sim/game";
import { DR_STRIDE, EF, EN_STRIDE, TW_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import { DAMAGE_TYPES, type MapDef } from "@sim/types";
import { audio, music } from "./index";
import type { LoopHandle, PlayOpts } from "./engine";
import { intensityTarget } from "./mix";
import { upgradeSound } from "./sfx";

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

function lum(hex: string): number {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(hex);
  if (!m) return 0.5;
  return (0.3 * parseInt(m[1], 16) + 0.59 * parseInt(m[2], 16) + 0.11 * parseInt(m[3], 16)) / 255;
}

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
  private hullPitch = new Map<string, number>();
  private lastCountdown = -1;
  private auraT = 2;
  private envT = 3;
  private paused = false;
  private disposed = false;
  private bossId = 0;

  constructor(private o: GameAudioOptions) {
    for (const e of o.content.enemies) this.hullPitch.set(e.id, 0.72 + lum(e.optik.farbe) * 0.7);
    for (const g of o.content.guardians) this.hullPitch.set(g.id, 0.6 + lum(g.optik.farbe) * 0.4);
    for (const b of o.content.bosses) this.hullPitch.set(b.id, 0.5 + lum(b.optik.farbe) * 0.3);
    music.play(o.map.id);
    audio.onReady(() => { if (!this.disposed) this.updateBeds(); });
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
        const p = this.hullPitch.get(ev.unit) ?? 1;
        audio.play(`huelle_${(ev.id % 3) + 1}`, this.at(ev.x, { pitch: p * (0.97 + (ev.id % 7) * 0.01) }));
        break;
      }
      case "kill": audio.play("zerstoeren", this.at(ev.x)); break;
      case "leak": audio.play("durchbruch"); break;
      case "immun": audio.play("immun", this.at(ev.x)); break;
      case "shield": audio.play("schild", this.at(ev.x)); break;
      case "heal": audio.play("heilung", this.at(ev.x)); break;
      case "freeze": audio.play("frost", this.at(ev.x)); break;
      case "shatter": audio.play("zersplittern", this.at(ev.x)); break;
      case "rust": audio.play("rost", this.at(ev.x)); break;
      case "push": audio.play("stoss", this.at(ev.x)); break;
      case "jump": audio.play("sprung", this.at(ev.x)); break;
      case "deflect": audio.play("abgelenkt", this.at(ev.x)); break;
      case "immunWechsel": audio.play("panzerwechsel", this.at(ev.x)); break;
      case "kokon": audio.play("kokon", this.at(ev.x)); break;
      case "drop": audio.play("abwurf", this.at(ev.x)); break;
      case "phase": audio.play("phasenwechsel"); music.bossPhase(); break;
      case "bossIn": {
        const u = this.o.content.units.get(ev.unit);
        if (u?.kind === "boss") { this.bossId = ev.id; audio.play("boss_intro"); }
        else audio.play("boss_warnung");
        break;
      }
      case "bossDown": audio.play("boss_tod", this.at(ev.x)); if (ev.id === this.bossId) this.bossId = 0; break;
      case "kernschmelze": audio.play("kernschmelze", this.at(ev.x)); break;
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
        if (t) audio.play(`faehigkeit_${t.typ}`, this.towerOpts(t));
        break;
      }
      case "clearStart": audio.play("hindernis_start"); break;
      case "cleared": {
        const ob = this.o.map.hindernisse.find((x) => x.id === ev.obstacle);
        audio.play("hindernis_weg", ob ? this.at(ob.position[0]) : {});
        break;
      }
      case "roundStart": audio.play("runde_start"); break;
      case "roundEnd": audio.play("runde_ende"); break;
      case "portal": audio.play("portal", this.at(ev.x)); break;
      case "kran": audio.play("kran", this.at(ev.x)); break;
      case "karte": this.mapEffect(ev.typ, ev.state); break;
      case "transfer": if (ev.to === this.o.me || ev.from === this.o.me) audio.play("kerne_senden"); break;
      case "adopt": audio.play("turm_uebernehmen", this.towerOpts(tw(ev.tower))); break;
      default: break;
    }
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
    for (const id of this.loops.keys()) if (!want.has(id) && id !== "laser" && id !== "drohnen") this.setLoop(id, 0, 1.2);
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
    if (this.disposed) return;
    const hud = s.hud;
    // Fähigkeit endet: abilityT fällt auf 0
    for (let i = 0; i < s.twN; i++) {
      const o = i * TW_STRIDE, id = s.tw[o], at = s.tw[o + 4];
      const before = this.abilT.get(id) ?? 0;
      if (before > 0 && at <= 0) { const t = towers.get(id); if (t) audio.play(`faehigkeit_ende_${t.typ}`, this.towerOpts(t)); }
      this.abilT.set(id, at);
    }
    // Tarn-Flimmern: ein getarnter Rostling taucht auf
    const seen = new Set<number>();
    for (let i = 0; i < s.enN; i++) {
      const o = i * EN_STRIDE, id = s.en[o], fl = s.en[o + 5];
      if (fl & (EF.hidden | EF.camo)) {
        seen.add(id);
        if (!this.hidden.has(id)) audio.play("tarn", this.at(s.en[o + 2]));
      }
    }
    this.hidden = seen;
    // Strahlen und Drohnen summen, solange es sie gibt
    this.setLoop("laser", this.paused ? 0 : Math.min(1, s.bmN * 0.5), 0.12);
    let drones = 0;
    for (let i = 0; i < s.drN; i++) if (s.dr[i * DR_STRIDE] >= 0) drones++;
    this.setLoop("drohnen", this.paused || hud.phase !== "kampf" ? 0 : Math.min(1, drones * 0.25), 0.3);
    if (!this.paused && hud.phase === "kampf") {
      // Auren (Radar, Herzbaum-Pfleger, Signalfeuer) melden sich ab und zu mit ihrem Klang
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

// Audio-Engine (14.1): ein AudioContext, Busse (Musik, Effekte, Oberfläche) → Kompressor → Limiter → Ausgang.
// Entsperren bei der ersten Geste, Anhalten im Hintergrund, Stimmen- und Ratengrenze, Panorama, Ducking.
import { Synth } from "./synth";
import {
  DUCK_DB, DUCK_SEC, FOREIGN_DB, MUSIC_DB, MUSIC_LOWPASS, POP_WINDOW, PRIO, RateLimiter, VoicePool, dbToGain, panFor, pitchJitter, volumeGain,
} from "./mix";
import { LOOPS, SFX } from "./sfx";
import { LOOP_TRIM_DB, SFX_TRIM_DB } from "./levels";

export interface TonSettings { gesamt: number; musik: number; effekte: number; oberflaeche: number; hintergrundStumm: boolean }

export interface PlayOpts {
  /** x-Position auf dem Feld (Zellen) für das Panorama. */
  x?: number;
  /** Breite des Felds (Zellen). */
  width?: number;
  /** Koop: Klang eines fremden Turms (−3 dB). */
  foreign?: boolean;
  gain?: number;
  /** fester Tonhöhen-Faktor (statt Zufall). */
  pitch?: number;
  param?: number;
  delay?: number;
}

export interface LoopHandle { set(level: number, time?: number): void; stop(): void }

type Ctx = BaseAudioContext & { suspend?: () => Promise<void>; resume?: () => Promise<void>; state?: AudioContextState };

export class AudioEngine {
  ctx: Ctx | null = null;
  synth: Synth | null = null;
  /** Eingang des Musikbusses (Musik-Spieler hängt hier an). */
  musicIn: GainNode | null = null;
  private master: GainNode | null = null;
  private fade: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private buses: Record<"musik" | "effekte" | "ui", GainNode> | null = null;
  private pool = new VoicePool();
  private rate = new RateLimiter();
  /** Eigene Grenzen je Gruppe (Platzer: 6 je 40 ms). */
  private gates = new Map<string, RateLimiter>();
  /** Gesammelte Überläufe (Ziel-Klang → Anzahl und mittlere Position), nachgereicht nach einem Fenster. */
  private spill = new Map<string, { n: number; xs: number; nx: number; width: number; retry: boolean }>();
  private spillTimer: ReturnType<typeof setTimeout> | null = null;
  private rnd = Math.random;
  private ton: TonSettings = { gesamt: 80, musik: 70, effekte: 80, oberflaeche: 70, hintergrundStumm: true };
  private readyFns: (() => void)[] = [];
  private suspendTimer: ReturnType<typeof setTimeout> | null = null;
  private loops = new Set<{ stop: () => void }>();
  /** Zähler für Tests und die Fortschrittsseite. */
  stats = { played: 0, limited: 0, dropped: 0, lastGain: 0, merged: 0 };

  get ready(): boolean { return !!this.ctx && !!this.synth; }
  get now(): number { return this.ctx?.currentTime ?? 0; }

  /** Ruft fn auf, sobald Audio bereitsteht (sofort, wenn schon entsperrt). */
  onReady(fn: () => void): void {
    if (this.ready) fn(); else this.readyFns.push(fn);
  }

  /** Baut den Signalfluss auf einem Kontext auf (im Browser über unlock(); in Tests mit einem Ersatz-Kontext). */
  attach(ctx: BaseAudioContext, rnd: () => number = Math.random): void {
    this.ctx = ctx as Ctx;
    this.rnd = rnd;
    const s = (this.synth = new Synth(ctx));
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.2;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
    this.fade = s.gain(1, ctx.destination);
    this.master = s.gain(volumeGain(this.ton.gesamt), this.fade);
    comp.connect(lim).connect(this.master);
    // Hall: prozedurale Impulsantwort, alle Busse schicken etwas hinein
    const rev = ctx.createConvolver();
    rev.buffer = s.impulse(2.2, 2.4);
    const revOut = s.gain(0.8, comp);
    rev.connect(revOut);
    const bus = (send: number) => { const g = s.gain(1, comp); g.connect(s.gain(send, rev)); return g; };
    this.buses = { musik: bus(0.22), effekte: bus(0.1), ui: bus(0.04) };
    // Musik: Ducking → Tiefpass 9 kHz → Musikbus (−6 dB unter den Effekten)
    const lp = s.filter("lowpass", MUSIC_LOWPASS, 0.5, this.buses.musik);
    this.duckGain = s.gain(1, lp);
    this.musicIn = s.gain(1, this.duckGain);
    this.applyVolumes();
    const fns = this.readyFns;
    this.readyFns = [];
    // Ein fehlerhafter Wartender darf die übrigen nicht blockieren; der Fehler bleibt sichtbar
    for (const fn of fns) try { fn(); } catch (err) { setTimeout(() => { throw err; }, 0); }
  }

  /** Erste Geste: Kontext anlegen bzw. fortsetzen. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = (window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
      if (!Ctor) return;
      let c: AudioContext;
      try { c = new Ctor({ latencyHint: "interactive" }); } catch { return; } // kein Audio möglich: Spiel läuft stumm
      this.attach(c);
    }
    if (this.ctx?.state === "suspended" && !(document.hidden && this.ton.hintergrundStumm)) void this.ctx.resume?.();
  }

  setVolumes(ton: TonSettings): void {
    this.ton = { ...ton };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.buses || !this.master || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(volumeGain(this.ton.gesamt), t, 0.03);
    this.buses.musik.gain.setTargetAtTime(volumeGain(this.ton.musik) * dbToGain(MUSIC_DB), t, 0.03);
    this.buses.effekte.gain.setTargetAtTime(volumeGain(this.ton.effekte), t, 0.03);
    this.buses.ui.gain.setTargetAtTime(volumeGain(this.ton.oberflaeche), t, 0.03);
  }

  /** Spielt einen Klang aus dem Katalog. false = gesperrt, unbekannt, zu oft oder alle Stimmen wichtiger. */
  play(id: string, o: PlayOpts = {}): boolean {
    const def = SFX[id];
    if (!def || !this.ctx || !this.synth || !this.buses) return false;
    if (this.ctx.state === "suspended" && !(this.ctx instanceof OfflineCtxMarker)) return false;
    const now = this.ctx.currentTime;
    const key = def.group ?? id;
    const r = (def.rate ? this.gate(key, def.rate) : this.rate).take(key, now);
    if (!r.ok) {
      this.stats.limited++;
      if (def.overflow) this.spillInto(def.overflow, o);
      return false;
    }
    const adm = this.pool.admit(key, def.prio, now, def.dur);
    if (!adm.voice) { this.stats.dropped++; return false; }
    const ctx = this.ctx;
    const vg = ctx.createGain();
    vg.gain.value = (def.gain ?? 1) * dbToGain(SFX_TRIM_DB[id] ?? 0) * (o.gain ?? 1) * (def.overflow ? 1 : RateLimiter.boost(r.merged)) * (o.foreign ? dbToGain(FOREIGN_DB) : 1);
    this.stats.lastGain = vg.gain.value;
    let tail: AudioNode = vg;
    if (!def.center && o.x !== undefined && typeof ctx.createStereoPanner === "function") {
      const pn = ctx.createStereoPanner();
      pn.pan.value = panFor(o.x, o.width ?? 1);
      vg.connect(pn);
      tail = pn;
    }
    tail.connect(this.buses[def.bus]);
    const pitch = o.pitch ?? (def.exact ? 1 : pitchJitter(this.rnd()));
    const start = now + 0.005 + Math.max(0, o.delay ?? 0);
    let end: number;
    try {
      end = def.fn(this.synth, vg, start, { pitch, param: o.param ?? 0, r: this.rnd });
    } catch {
      vg.disconnect();
      return false;
    }
    adm.voice.end = end;
    adm.voice.stop = () => { vg.gain.setTargetAtTime(0, ctx.currentTime, 0.012); };
    const life = Math.max(0.1, end - now) + 0.4;
    setTimeout(() => { try { vg.disconnect(); if (tail !== vg) tail.disconnect(); } catch { /* schon getrennt */ } }, life * 1000);
    if (def.duck) this.duck();
    this.stats.played++;
    return true;
  }

  private gate(key: string, rate: { max: number; window: number }): RateLimiter {
    let g = this.gates.get(key);
    if (!g) { g = new RateLimiter(rate.max, rate.window); this.gates.set(key, g); }
    return g;
  }

  /** Ein Klang über der Grenze: zählen und nach einem Fenster als Sammelklang nachreichen (Knattern). */
  private spillInto(target: string, o: PlayOpts, n = 1, retry = false): void {
    let sp = this.spill.get(target);
    if (!sp) { sp = { n: 0, xs: 0, nx: 0, width: o.width ?? 1, retry }; this.spill.set(target, sp); }
    sp.n += n;
    if (o.x !== undefined) { sp.xs += o.x * n; sp.nx += n; sp.width = o.width ?? sp.width; }
    if (!this.spillTimer) this.spillTimer = setTimeout(() => this.flushSpill(), POP_WINDOW * 1000);
  }

  private flushSpill(): void {
    this.spillTimer = null;
    const all = [...this.spill];
    this.spill.clear();
    for (const [id, sp] of all) {
      const o: PlayOpts = { x: sp.nx ? sp.xs / sp.nx : undefined, width: sp.width, param: sp.n };
      if (this.play(id, o)) this.stats.merged += sp.n;
      // einmal nachholen, falls der Sammelklang selbst gerade an seiner Grenze lag
      else if (!sp.retry) this.spillInto(id, o, sp.n, true);
    }
  }

  /** Musik für 1,5 s um 6 dB absenken (Boss-Intro, Level-Up). */
  duck(sec = DUCK_SEC, db = DUCK_DB): void {
    if (!this.duckGain || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.duckGain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.setTargetAtTime(dbToGain(db), t, 0.06);
    g.setTargetAtTime(1, t + sec, 0.3);
  }

  /** Umweltschleife starten (Pegel 0–1 per set()). */
  loop(id: string, bus: "effekte" | "ui" = "effekte"): LoopHandle | null {
    const def = LOOPS[id];
    if (!def || !this.ctx || !this.synth || !this.buses) return null;
    const ctx = this.ctx;
    const g = this.synth.gain(0.0001, this.buses[bus]);
    const trim = dbToGain(LOOP_TRIM_DB[id] ?? 0);
    let stopFn: (() => void) | null = def.make(this.synth, g);
    const entry = {
      stop: () => {
        if (!stopFn) return;
        const t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.2);
        const fn = stopFn;
        stopFn = null;
        setTimeout(() => { fn(); try { g.disconnect(); } catch { /* schon getrennt */ } }, 1200);
        this.loops.delete(entry);
      },
    };
    this.loops.add(entry);
    return {
      set: (level, time = 0.4) => {
        if (!stopFn) return;
        const t = ctx.currentTime;
        g.gain.setTargetAtTime(Math.max(0.0001, Math.min(1, level)) * def.gain * trim, t, time);
      },
      stop: entry.stop,
    };
  }

  stopAll(): void {
    this.pool.clear();
    for (const l of [...this.loops]) l.stop();
  }

  /** Tab verlassen: anhalten (falls eingestellt), zurück: sanft fortsetzen. */
  visibility(hidden: boolean): void {
    const ctx = this.ctx;
    if (!ctx || !this.fade) return;
    const t = ctx.currentTime;
    if (hidden) {
      if (!this.ton.hintergrundStumm) return;
      this.fade.gain.cancelScheduledValues(t);
      this.fade.gain.setTargetAtTime(0, t, 0.04);
      this.suspendTimer = setTimeout(() => { if (document.hidden) void ctx.suspend?.(); }, 220);
    } else {
      if (this.suspendTimer) clearTimeout(this.suspendTimer);
      const up = () => {
        const n = ctx.currentTime;
        this.fade!.gain.cancelScheduledValues(n);
        this.fade!.gain.setValueAtTime(0.0001, n);
        this.fade!.gain.setTargetAtTime(1, n, 0.25);
      };
      if (ctx.state === "suspended") void ctx.resume?.().then(up); else up();
    }
  }

  /** Für Tests: Grenzen zurücksetzen. */
  resetLimits(): void {
    this.pool = new VoicePool();
    this.rate = new RateLimiter();
    this.gates.clear();
    this.spill.clear();
    if (this.spillTimer) clearTimeout(this.spillTimer);
    this.spillTimer = null;
  }
  /** Laufende Stimmen einer Gruppe (Tests, Leistungsanzeige). */
  voicesOf(group: string): number { return this.pool.active(this.now).filter((v) => v.key === group).length; }
  get voices(): number { return this.pool.active(this.now).length; }
}

/** Kennzeichnet OfflineAudioContext (Prüfungen rendern, obwohl „suspended“). */
const OfflineCtxMarker: { new (...a: never[]): object } = (typeof OfflineAudioContext !== "undefined" ? OfflineAudioContext : class {}) as never;

export const audio = new AudioEngine();

export { PRIO };

// Musik-Spieler (14.4): plant die Noten des Generators taktweise voraus, blendet die sechs Ebenen nach
// Intensität und Spielphase, spielt Fills, Boss-Variante, Quintfall und die Sieg-/Niederlagen-Stinger.
import songsFile from "@data/music.json";
import {
  BARS, BED_SPECIALS, LAYERS, STEPS, bpmOf, composeLoop, fillBar, keyOf, stingerNotes, type LayerId, type NoteEv, type SongDef, type Variant,
} from "./compose";
import { BEDS, INSTRUMENTS } from "./instruments";
import { dbToGain, layerLevels, smoothIntensity, type MusicMode } from "./mix";
import { fifthDown } from "./theory";
import { SONG_TRIM_DB } from "./levels";
import type { AudioEngine } from "./engine";

export const SONGS: SongDef[] = (songsFile as unknown as { stuecke: SongDef[] }).stuecke;
export const MENU_SONG = "MENU";

/** Grundmischung der Ebenen (vor Intensität). */
const LAYER_MIX: Record<LayerId, number> = { bass: 0.9, pad: 0.7, rhythmus: 0.8, arpeggio: 0.5, melodie: 0.75, spezial: 0.6 };
const MENU_INTENSITY = 0.75;

export function playNotes(e: AudioEngine, notes: NoteEv[], out: (l: LayerId) => AudioNode, t0: number, stepDur: number, swing = 0): void {
  const s = e.synth!;
  for (const n of notes) {
    const inst = INSTRUMENTS[n.instr];
    if (!inst) continue;
    const t = t0 + n.step * stepDur + (n.step % 4 === 2 ? swing * stepDur : 0);
    inst(s, out(n.layer), t, n.midi, n.len * stepDur, n.vel);
  }
}

/** Ein laufendes Stück (exportiert für Pegelprüfungen im OfflineAudioContext). */
export class Track {
  readonly gain: GainNode;
  readonly layer: Record<LayerId, GainNode>;
  bar = 0;
  loop = 0;
  nextBarAt: number;
  variant: Variant = { boss: false, shift: 0 };
  pending: Variant | null = null;
  fillNext = false;
  afterFill = false;
  fills = 0;
  private bed: { stop: (t?: number) => void } | null = null;
  private bedLfo: OscillatorNode | null = null;
  stopped = false;

  constructor(private e: AudioEngine, readonly song: SongDef, fadeIn: number) {
    const s = e.synth!;
    const now = e.now;
    this.gain = s.gain(0.0001, e.musicIn!);
    this.gain.gain.setTargetAtTime(dbToGain(SONG_TRIM_DB[song.id] ?? 0), now, Math.max(0.05, fadeIn / 3));
    this.layer = {} as Record<LayerId, GainNode>;
    for (const l of LAYERS) this.layer[l] = s.gain(0.0001, this.gain);
    this.nextBarAt = now + 0.08;
    const kl = song.instrumente.spezial;
    if ((BED_SPECIALS as readonly string[]).includes(kl)) {
      const b = BEDS[kl];
      const bed = s.bed(this.layer.spezial, { type: b.type, f: b.f, q: b.q, rate: b.rate });
      bed.gain.gain.value = b.gain;
      const o = s.ctx.createOscillator();
      o.frequency.value = 0.11;
      const og = s.gain(b.f * b.wobble);
      o.connect(og).connect(bed.filter.frequency);
      o.start();
      this.bed = bed;
      this.bedLfo = o;
    }
  }

  get stepDur(): number { return 60 / bpmOf(this.song, this.variant) / 4; }

  /** Plant alle Takte, die innerhalb des Vorlaufs beginnen. */
  schedule(now: number, ahead: number): void {
    if (this.stopped) return;
    if (this.nextBarAt < now - 0.1) this.nextBarAt = now + 0.05; // nach einer Pause nicht nachholen
    while (this.nextBarAt < now + ahead) this.scheduleBar(this.nextBarAt);
  }

  private scheduleBar(t0: number): void {
    if (this.pending) { this.variant = this.pending; this.pending = null; }
    const bars = composeLoop(this.song, this.loop, this.variant);
    const bar = bars[this.bar];
    let notes = bar.notes;
    if (this.fillNext) {
      notes = notes.filter((n) => n.layer !== "rhythmus").concat(fillBar(this.song, this.fills++));
      this.fillNext = false;
      this.afterFill = true;
    } else if (this.afterFill) {
      notes = notes.concat([{ layer: "rhythmus", instr: "becken", step: 0, len: 1, midi: 0, vel: 0.45 }]);
      this.afterFill = false;
    }
    const sd = this.stepDur;
    playNotes(this.e, notes, (l) => this.layer[l], t0, sd, this.song.swing);
    this.nextBarAt = t0 + STEPS * sd;
    if (++this.bar >= bars.length) { this.bar = 0; this.loop++; }
  }

  setLevels(levels: Record<LayerId, number>, now: number, tau = 0.5): void {
    for (const l of LAYERS) this.layer[l].gain.setTargetAtTime(Math.max(0.0001, levels[l] * LAYER_MIX[l]), now, tau);
  }

  stop(fade: number): void {
    if (this.stopped) return;
    this.stopped = true;
    const now = this.e.now;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(Math.max(0.0001, this.gain.gain.value), now);
    this.gain.gain.setTargetAtTime(0.0001, now, Math.max(0.03, fade / 4));
    this.bed?.stop(now + fade);
    this.bedLfo?.stop(now + fade + 0.5);
    setTimeout(() => { try { this.gain.disconnect(); } catch { /* schon getrennt */ } }, (fade + 3) * 1000);
  }
}

export interface GameMusicState { mode: "bau" | "kampf"; intensity: number; boss: boolean }

export class MusicPlayer {
  private track: Track | null = null;
  private wanted: string | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private mode: MusicMode = "menu";
  private pendingMode: { mode: MusicMode; at: number } | null = null;
  private intensity = 0.3;
  private target = 0.3;
  private lastTick = 0;
  private boss = false;
  private pausedLow = false;
  private byId = new Map(SONGS.map((s) => [s.id, s]));
  private stingerTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private e: AudioEngine) {}

  get current(): string | null { return this.track?.song.id ?? null; }
  get variant(): Variant | null { return this.track ? { ...(this.track.pending ?? this.track.variant) } : null; }
  /** Laufendes (oder bestelltes) Stück mit Titel und Weg durch seine 32 Takte, für das Pausenfenster. */
  get jetzt(): { titel: string; teil: number } | null {
    const s = this.track?.song ?? (this.wanted ? this.byId.get(this.wanted) : undefined);
    return s ? { titel: s.titel, teil: this.track ? this.track.bar / BARS : 0 } : null;
  }
  get modeNow(): MusicMode { return this.mode; }
  get intensityNow(): number { return this.intensity; }

  /** Stück wählen (Karten-ID oder MENU). Läuft es schon, passiert nichts. */
  play(id: string, fade = 1.2): void {
    if (this.stingerTimer) { clearTimeout(this.stingerTimer); this.stingerTimer = null; }
    this.wanted = id;
    if (id === MENU_SONG) { this.mode = "menu"; this.pendingMode = null; this.boss = false; this.target = this.intensity = MENU_INTENSITY; }
    else if (this.mode === "menu") { this.mode = "bau"; this.target = this.intensity = 0.2; }
    this.e.onReady(() => this.start());
  }

  private start(): void {
    const id = this.wanted;
    if (!id || !this.e.ready) return;
    if (this.track && this.track.song.id === id && !this.track.stopped) return;
    const song = this.byId.get(id);
    if (!song) return;
    this.track?.stop(1.2);
    this.track = new Track(this.e, song, this.track ? 1.2 : 0.6);
    this.track.setLevels(layerLevels(this.intensity, this.mode), this.e.now, 0.05);
    if (!this.timer) this.timer = setInterval(() => this.tick(), 60);
    this.tick();
  }

  stop(fade = 1): void {
    this.wanted = null;
    this.track?.stop(fade);
    this.track = null;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  /** Spielzustand (jedes Bild): Bau/Kampf, Intensität, Boss. */
  setGame(st: GameMusicState): void {
    const t = this.track;
    this.target = st.intensity;
    const effective = this.pendingMode?.mode ?? this.mode;
    if (this.mode !== "menu" && st.mode !== effective && t) {
      // Übergang: ein Takt Fill, danach gelten die neuen Pegel
      t.fillNext = true;
      this.pendingMode = { mode: st.mode, at: t.nextBarAt + STEPS * t.stepDur };
    }
    if (st.boss !== this.boss && t) {
      this.boss = st.boss;
      t.pending = { boss: st.boss, shift: st.boss ? (t.pending ?? t.variant).shift : 0 };
    }
  }

  /** Boss-Phasenwechsel: harmonische Veränderung per Quintfall (ab dem nächsten Takt). */
  bossPhase(): void {
    const t = this.track;
    if (!t) return;
    const v = t.pending ?? t.variant;
    t.pending = { boss: v.boss, shift: fifthDown(v.shift) };
  }

  /** Pausenmenü: Musik leiser, aber nicht weg. */
  setPaused(p: boolean): void {
    this.pausedLow = p;
    this.tick();
  }

  /** Sieg- oder Niederlagen-Stinger; danach (optional) leise Menümusik. */
  stinger(kind: "sieg" | "niederlage", then: string | null = MENU_SONG): void {
    const song = this.track?.song ?? this.byId.get(MENU_SONG)!;
    const root = keyOf(song, { boss: false, shift: 0 }).root;
    this.stop(0.5);
    this.e.onReady(() => {
      const s = this.e.synth!;
      const out = s.gain(dbToGain(SONG_TRIM_DB["STINGER_" + kind] ?? 0), this.e.musicIn!);
      const sd = 60 / 100 / 4;
      playNotes(this.e, stingerNotes(kind, root), () => out, this.e.now + 0.25, sd);
      setTimeout(() => { try { out.disconnect(); } catch { /* schon getrennt */ } }, 8000);
    });
    if (then) this.stingerTimer = setTimeout(() => { this.stingerTimer = null; this.play(then, 3); }, 4200);
  }

  private tick(): void {
    const t = this.track;
    if (!t || !this.e.ready) return;
    const now = this.e.now;
    const dt = this.lastTick ? Math.min(1, now - this.lastTick) : 0;
    this.lastTick = now;
    if (this.pendingMode && now >= this.pendingMode.at) { this.mode = this.pendingMode.mode; this.pendingMode = null; }
    if (this.mode !== "menu") this.intensity = smoothIntensity(this.intensity, this.target, dt);
    const lv = layerLevels(this.intensity, this.mode);
    if (this.pausedLow) for (const k of LAYERS) lv[k] *= k === "bass" || k === "pad" ? 0.55 : 0.25;
    t.setLevels(lv, now);
    t.schedule(now, typeof document !== "undefined" && document.hidden ? 1.6 : 0.35);
  }
}

// Klangbausteine (14.2), alle selbst erzeugt: Oszillatoren mit Hüllkurve, gefiltertes Rauschen, FM,
// Karplus-Strong, prozeduraler Hall, leichter Bitcrusher. Keine Samples, keine geladenen Klänge.
import { Rng } from "@sim/rng";

const FLOOR = 0.0001;

// ---------------------------------------------------------------- reine Puffer-Rechnungen

/** Karplus-Strong: gezupfte Saite aus einem kurzen Rauschstoß und einer gedämpften Verzögerungsschleife. */
export function karplusStrong(sr: number, freq: number, seconds: number, damp = 0.996, bright = 0.5, seed = 1): Float32Array {
  const n = Math.max(2, Math.round(sr / Math.max(20, freq)));
  const len = Math.max(n + 2, Math.floor(sr * seconds));
  const out = new Float32Array(len);
  const rng = new Rng(seed);
  // Anregung: Rauschen, je nach Helligkeit vorgeglättet
  let prev = 0;
  for (let i = 0; i < n; i++) { const w = rng.next() * 2 - 1; prev = prev + (w - prev) * (0.25 + bright * 0.75); out[i] = prev; }
  for (let i = n; i < len; i++) {
    const a = out[i - n], b = out[i - n + 1] ?? a;
    out[i] = damp * (bright * a + (1 - bright) * 0.5 * (a + b));
  }
  // weich ausblenden, damit das Pufferende nicht knackt
  const fade = Math.min(len, Math.floor(sr * 0.02));
  for (let i = 0; i < fade; i++) out[len - 1 - i] *= i / fade;
  let peak = 0;
  for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(out[i]));
  if (peak > 0) for (let i = 0; i < len; i++) out[i] /= peak;
  return out;
}

/** Hall-Impulsantwort: abklingendes, leicht gefiltertes Stereo-Rauschen mit frühen Reflexionen. */
export function reverbIR(sr: number, seconds: number, decay: number, seed = 7): [Float32Array, Float32Array] {
  const len = Math.max(1, Math.floor(sr * seconds));
  const rng = new Rng(seed);
  const ch: [Float32Array, Float32Array] = [new Float32Array(len), new Float32Array(len)];
  for (const c of ch) {
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.pow(1 - i / len, decay) * Math.exp(-t * 1.5);
      lp += ((rng.next() * 2 - 1) - lp) * (0.55 - 0.35 * (i / len)); // wird mit der Zeit dunkler
      c[i] = lp * env;
    }
    for (let k = 0; k < 6; k++) { const at = Math.floor(sr * (0.007 + rng.next() * 0.05)); if (at < len) c[at] += (rng.next() < 0.5 ? -1 : 1) * (0.5 - k * 0.06); }
  }
  return ch;
}

/** Treppenkurve für den Bitcrusher (nur leicht: viele Stufen). */
export function crushCurve(levels: number, n = 1024): Float32Array {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.round(x * levels) / levels; }
  return c;
}

/** Weiche Sättigung (für den „leicht verzerrten“ Bass). */
export function softClipCurve(amount: number, n = 1024): Float32Array {
  const c = new Float32Array(n);
  const k = Math.max(0.01, amount);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); }
  return c;
}

// ---------------------------------------------------------------- Web-Audio-Bausteine

export interface Env { a?: number; d?: number; s?: number; r?: number; peak?: number; hold?: number }

export type Wave = OscillatorType;

/** Werkzeugkasten auf einem AudioContext. Alle Zeiten in Sekunden der Kontext-Uhr. */
export class Synth {
  private noiseBuf: AudioBuffer | null = null;
  private plucks = new Map<string, AudioBuffer>();
  private curves = new Map<string, Float32Array>();
  constructor(readonly ctx: BaseAudioContext) {}

  get sr(): number { return this.ctx.sampleRate; }

  /** ADSR auf einen Parameter. Liefert das Ende der Hüllkurve. */
  env(p: AudioParam, t: number, dur: number, e: Env = {}): number {
    const a = e.a ?? 0.005, d = e.d ?? 0.1, s = e.s ?? 0, r = e.r ?? 0.08, peak = e.peak ?? 1;
    const hold = Math.max(0, e.hold ?? dur - a - d);
    p.cancelScheduledValues(t);
    p.setValueAtTime(FLOOR, t);
    p.exponentialRampToValueAtTime(Math.max(FLOOR, peak), t + a);
    const sus = Math.max(FLOOR, peak * s);
    p.exponentialRampToValueAtTime(sus, t + a + d);
    const rel = t + a + d + (s > 0 ? hold : 0);
    if (s > 0) p.setValueAtTime(sus, rel);
    p.exponentialRampToValueAtTime(FLOOR, rel + r);
    return rel + r;
  }

  gain(v = 1, out?: AudioNode): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = v;
    if (out) g.connect(out);
    return g;
  }

  filter(type: BiquadFilterType, f: number, q = 0.7, out?: AudioNode): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = Math.min(this.sr * 0.45, Math.max(10, f));
    b.Q.value = q;
    if (out) b.connect(out);
    return b;
  }

  /** Oszillator mit Hüllkurve und optionalem Tonhöhenverlauf. */
  tone(out: AudioNode, t: number, o: { wave?: Wave; f: number; f2?: number; glide?: number; dur: number; detune?: number } & Env): number {
    const osc = this.ctx.createOscillator();
    osc.type = o.wave ?? "sine";
    osc.frequency.setValueAtTime(clampF(o.f, this.sr), t);
    if (o.f2 !== undefined) osc.frequency.exponentialRampToValueAtTime(clampF(o.f2, this.sr), t + (o.glide ?? o.dur));
    if (o.detune) osc.detune.value = o.detune;
    const g = this.ctx.createGain();
    const end = this.env(g.gain, t, o.dur, o);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(end + 0.02);
    return end;
  }

  noise(): AudioBuffer {
    if (!this.noiseBuf) {
      const len = Math.floor(this.sr * 2);
      const b = this.ctx.createBuffer(1, len, this.sr);
      const d = b.getChannelData(0);
      const rng = new Rng(4242);
      for (let i = 0; i < len; i++) d[i] = rng.next() * 2 - 1;
      this.noiseBuf = b;
    }
    return this.noiseBuf;
  }

  /** Gefiltertes Rauschen mit Hüllkurve und optionalem Filterverlauf. */
  hiss(out: AudioNode, t: number, o: { type?: BiquadFilterType; f: number; f2?: number; q?: number; dur: number; rate?: number } & Env): number {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise();
    src.loop = true;
    src.playbackRate.value = o.rate ?? 1;
    const flt = this.filter(o.type ?? "bandpass", o.f, o.q ?? 1);
    if (o.f2 !== undefined) flt.frequency.exponentialRampToValueAtTime(clampF(o.f2, this.sr), t + o.dur);
    const g = this.ctx.createGain();
    const end = this.env(g.gain, t, o.dur, o);
    src.connect(flt).connect(g).connect(out);
    src.start(t, (t * 0.37) % 1.5);
    src.stop(end + 0.02);
    return end;
  }

  /** Einfache FM (Metall, Glocken): Träger, Modulator mit abklingendem Index. */
  fm(out: AudioNode, t: number, o: { f: number; ratio: number; index: number; index2?: number; dur: number; wave?: Wave } & Env): number {
    const car = this.ctx.createOscillator();
    const mod = this.ctx.createOscillator();
    car.type = o.wave ?? "sine";
    car.frequency.setValueAtTime(clampF(o.f, this.sr), t);
    mod.frequency.setValueAtTime(clampF(o.f * o.ratio, this.sr), t);
    const mg = this.ctx.createGain();
    mg.gain.setValueAtTime(o.f * o.index, t);
    mg.gain.exponentialRampToValueAtTime(Math.max(FLOOR, o.f * (o.index2 ?? o.index * 0.1)), t + o.dur);
    mod.connect(mg).connect(car.frequency);
    const g = this.ctx.createGain();
    const end = this.env(g.gain, t, o.dur, o);
    car.connect(g).connect(out);
    car.start(t); mod.start(t);
    car.stop(end + 0.02); mod.stop(end + 0.02);
    return end;
  }

  pluckBuffer(freq: number, seconds: number, damp: number, bright: number): AudioBuffer {
    const key = `${Math.round(freq * 4)}|${damp}|${bright}|${seconds}`;
    let b = this.plucks.get(key);
    if (!b) {
      const data = karplusStrong(this.sr, freq, seconds, damp, bright, Math.round(freq * 13));
      b = this.ctx.createBuffer(1, data.length, this.sr);
      b.getChannelData(0).set(data);
      if (this.plucks.size > 240) this.plucks.clear();
      this.plucks.set(key, b);
    }
    return b;
  }

  /** Gezupft (Karplus-Strong). */
  pluck(out: AudioNode, t: number, o: { f: number; dur: number; damp?: number; bright?: number; peak?: number; bend?: number }): number {
    const len = Math.min(2.5, Math.max(0.15, o.dur));
    const src = this.ctx.createBufferSource();
    src.buffer = this.pluckBuffer(o.f, len, o.damp ?? 0.995, o.bright ?? 0.5);
    if (o.bend) { src.playbackRate.setValueAtTime(1 + o.bend, t); src.playbackRate.exponentialRampToValueAtTime(1, t + 0.06); }
    const g = this.gain(o.peak ?? 0.8, out);
    src.connect(g);
    src.start(t);
    src.stop(t + len);
    return t + len;
  }

  curve(kind: "crush" | "clip", amount: number): Float32Array {
    const key = kind + amount;
    let c = this.curves.get(key);
    if (!c) { c = kind === "crush" ? crushCurve(amount) : softClipCurve(amount); this.curves.set(key, c); }
    return c;
  }

  shaper(kind: "crush" | "clip", amount: number, out: AudioNode): WaveShaperNode {
    const w = this.ctx.createWaveShaper();
    w.curve = this.curve(kind, amount) as Float32Array<ArrayBuffer>;
    w.connect(out);
    return w;
  }

  impulse(seconds: number, decay: number, seed = 7): AudioBuffer {
    const [l, r] = reverbIR(this.sr, seconds, decay, seed);
    const b = this.ctx.createBuffer(2, l.length, this.sr);
    b.getChannelData(0).set(l);
    b.getChannelData(1).set(r);
    return b;
  }

  /** Schleife aus Rauschen (für Regen, Wind, Wellen …): Quelle → Filter → Pegel. Stoppen über die Rückgabe. */
  bed(out: AudioNode, o: { type: BiquadFilterType; f: number; q?: number; rate?: number }): { gain: GainNode; filter: BiquadFilterNode; stop: (t?: number) => void } {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise();
    src.loop = true;
    src.playbackRate.value = o.rate ?? 1;
    const filter = this.filter(o.type, o.f, o.q ?? 0.8);
    const gain = this.gain(FLOOR);
    src.connect(filter).connect(gain).connect(out);
    const t0 = this.ctx.currentTime;
    src.start(t0, Math.random() * 1.5);
    let stopped = false;
    return {
      gain, filter,
      stop: (t = this.ctx.currentTime) => {
        if (stopped) return;
        stopped = true;
        gain.gain.cancelScheduledValues(t);
        gain.gain.setTargetAtTime(FLOOR, t, 0.15);
        src.stop(t + 1);
      },
    };
  }
}

function clampF(f: number, sr: number): number {
  return Math.min(sr * 0.45, Math.max(8, Number.isFinite(f) ? f : 440));
}

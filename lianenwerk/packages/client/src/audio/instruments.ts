// Instrumente der Musik (14.4), gebaut aus den Klangbausteinen. Namen stehen in data/music.json.
import { midiToFreq } from "./theory";
import type { Synth } from "./synth";

/** Spielt eine Note: Start t, Dauer dur (s), Anschlag vel (0–1). Liefert das Ende. */
export type Instrument = (s: Synth, out: AudioNode, t: number, midi: number, dur: number, vel: number) => number;

const f = midiToFreq;

// ---------------------------------------------------------------- gestimmte Instrumente

const marimba: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m);
  s.tone(out, t, { f: fr, dur: 0.6, a: 0.002, d: 0.55, peak: 0.55 * v });
  s.tone(out, t, { f: fr * 4, dur: 0.1, a: 0.001, d: 0.08, peak: 0.12 * v });
  return s.hiss(out, t, { type: "bandpass", f: fr * 6, q: 2, dur: 0.02, a: 0.001, d: 0.02, peak: 0.06 * v }) + 0.6;
};

const kalimba: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m);
  s.fm(out, t, { f: fr, ratio: 7, index: 1.4, index2: 0.02, dur: 0.9, a: 0.002, d: 0.85, peak: 0.42 * v });
  return s.tone(out, t, { f: fr * 2.01, dur: 0.25, a: 0.002, d: 0.22, peak: 0.06 * v });
};

const floete: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const len = Math.max(0.12, d);
  const vib = s.ctx.createOscillator();
  vib.frequency.value = 5.2;
  const vg = s.gain(0);
  vg.gain.setValueAtTime(0, t);
  vg.gain.linearRampToValueAtTime(fr * 0.006, t + Math.min(0.4, len));
  const osc = s.ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.value = fr;
  vib.connect(vg).connect(osc.frequency);
  const g = s.ctx.createGain();
  const end = s.env(g.gain, t, len, { a: 0.06, d: 0.08, s: 0.8, r: 0.12, peak: 0.36 * v });
  osc.connect(g).connect(out);
  osc.start(t); vib.start(t); osc.stop(end + 0.02); vib.stop(end + 0.02);
  // Atemrauschen
  s.hiss(out, t, { type: "bandpass", f: fr * 2, q: 3, dur: len, a: 0.04, d: 0.1, s: 0.4, r: 0.1, peak: 0.05 * v });
  return end;
};

const zupf: Instrument = (s, out, t, m, d, v) => s.pluck(out, t, { f: f(m), dur: Math.max(0.6, d * 1.5), damp: 0.996, bright: 0.45, peak: 0.6 * v });
const oud: Instrument = (s, out, t, m, d, v) => s.pluck(out, t, { f: f(m), dur: Math.max(0.5, d * 1.3), damp: 0.993, bright: 0.65, peak: 0.6 * v, bend: 0.03 });
const pizz: Instrument = (s, out, t, m, _d, v) => s.pluck(out, t, { f: f(m), dur: 0.3, damp: 0.985, bright: 0.3, peak: 0.6 * v });

const glockenspiel: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m);
  s.tone(out, t, { f: fr, dur: 1.2, a: 0.001, d: 1.1, peak: 0.3 * v });
  s.tone(out, t, { f: fr * 2.76, dur: 0.5, a: 0.001, d: 0.4, peak: 0.1 * v });
  return s.tone(out, t, { f: fr * 5.4, dur: 0.2, a: 0.001, d: 0.15, peak: 0.05 * v });
};

const gloeckchen: Instrument = (s, out, t, m, _d, v) => s.fm(out, t, { f: f(m), ratio: 3.5, index: 2, index2: 0.05, dur: 0.8, a: 0.001, d: 0.75, peak: 0.2 * v });

const vibraphon: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const trem = s.ctx.createOscillator();
  trem.frequency.value = 5.5;
  const tg = s.gain(0.25);
  const g = s.gain(1, out);
  trem.connect(tg).connect(g.gain);
  const len = Math.max(0.8, d + 0.6);
  s.tone(g, t, { f: fr, dur: len, a: 0.002, d: len, peak: 0.34 * v });
  s.tone(g, t, { f: fr * 4, dur: 0.3, a: 0.001, d: 0.25, peak: 0.05 * v });
  trem.start(t); trem.stop(t + len + 0.1);
  return t + len;
};

const steeldrum: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m);
  s.tone(out, t, { f: fr, dur: 0.7, a: 0.003, d: 0.65, peak: 0.36 * v });
  s.tone(out, t, { f: fr * 2, dur: 0.4, a: 0.003, d: 0.35, peak: 0.16 * v });
  s.tone(out, t, { f: fr * 3.02, dur: 0.25, a: 0.003, d: 0.2, peak: 0.08 * v });
  return s.fm(out, t, { f: fr, ratio: 1.5, index: 0.8, index2: 0.01, dur: 0.3, a: 0.002, d: 0.25, peak: 0.08 * v });
};

const glasharfe: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const len = Math.max(0.6, d);
  s.tone(out, t, { f: fr, dur: len, a: 0.18, d: 0.2, s: 0.7, r: 0.8, peak: 0.24 * v });
  s.tone(out, t, { f: fr * 1.003, dur: len, a: 0.22, d: 0.2, s: 0.6, r: 0.8, peak: 0.16 * v });
  return s.tone(out, t, { f: fr * 3, dur: len, a: 0.25, d: 0.3, s: 0.3, r: 0.6, peak: 0.04 * v });
};

const akkordeon: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const len = Math.max(0.15, d);
  const bp = s.filter("bandpass", fr * 3, 0.9, out);
  s.tone(bp, t, { wave: "sawtooth", f: fr, dur: len, a: 0.04, d: 0.08, s: 0.85, r: 0.08, peak: 0.3 * v });
  s.tone(bp, t, { wave: "square", f: fr, detune: 14, dur: len, a: 0.04, d: 0.08, s: 0.85, r: 0.08, peak: 0.16 * v });
  return s.tone(bp, t, { wave: "sawtooth", f: fr * 2, detune: -10, dur: len, a: 0.05, d: 0.08, s: 0.7, r: 0.08, peak: 0.1 * v });
};

const synthArp: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", fr * 6, 4, out);
  lp.frequency.setValueAtTime(fr * 8, t);
  lp.frequency.exponentialRampToValueAtTime(fr * 1.5, t + 0.18);
  return s.tone(lp, t, { wave: "square", f: fr, dur: Math.min(0.3, d), a: 0.002, d: 0.2, peak: 0.16 * v });
};

const synthLead: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const len = Math.max(0.12, d);
  const lp = s.filter("lowpass", Math.min(4500, fr * 5), 1.5, out);
  s.tone(lp, t, { wave: "sawtooth", f: fr, dur: len, a: 0.02, d: 0.1, s: 0.7, r: 0.1, peak: 0.16 * v });
  return s.tone(lp, t, { wave: "square", f: fr * 0.5, detune: 6, dur: len, a: 0.02, d: 0.1, s: 0.6, r: 0.1, peak: 0.07 * v });
};

const blech: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const len = Math.max(0.15, d);
  const lp = s.filter("lowpass", fr * 2, 1.2, out);
  lp.frequency.setValueAtTime(fr * 1.2, t);
  lp.frequency.exponentialRampToValueAtTime(Math.min(6000, fr * 6), t + 0.08);
  lp.frequency.exponentialRampToValueAtTime(fr * 3, t + len);
  s.tone(lp, t, { wave: "sawtooth", f: fr, dur: len, a: 0.04, d: 0.1, s: 0.8, r: 0.12, peak: 0.22 * v });
  return s.tone(lp, t, { wave: "sawtooth", f: fr, detune: 9, dur: len, a: 0.05, d: 0.1, s: 0.8, r: 0.12, peak: 0.14 * v });
};

const metallFm: Instrument = (s, out, t, m, _d, v) => s.fm(out, t, { f: f(m), ratio: 1.41, index: 2.5, index2: 0.1, dur: 0.5, a: 0.001, d: 0.45, peak: 0.22 * v });

// ---------------------------------------------------------------- Flächen

function padVoices(s: Synth, out: AudioNode, t: number, m: number, d: number, v: number, o: { wave: OscillatorType; cut: number; a: number; r: number; det: number; gain: number }): number {
  const fr = f(m);
  const len = Math.max(0.5, d);
  const lp = s.filter("lowpass", o.cut, 0.5, out);
  let end = t;
  for (const det of [-o.det, o.det]) end = s.tone(lp, t, { wave: o.wave, f: fr, detune: det, dur: len, a: o.a, d: 0.3, s: 0.8, r: o.r, peak: o.gain * v });
  return end;
}

const padWarm: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m, d, v, { wave: "sawtooth", cut: 1100, a: 0.4, r: 0.8, det: 8, gain: 0.07 });
const padWeit: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m, d, v, { wave: "triangle", cut: 2200, a: 0.8, r: 1.4, det: 6, gain: 0.12 });
const padBrumm: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m - 12, d, v, { wave: "sawtooth", cut: 420, a: 0.5, r: 1, det: 5, gain: 0.1 });
const padGlas: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m + 12, d, v, { wave: "sine", cut: 5000, a: 1, r: 1.6, det: 4, gain: 0.08 });
const padHoch: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m + 12, d, v, { wave: "triangle", cut: 3000, a: 0.6, r: 1.2, det: 7, gain: 0.06 });
const padHeld: Instrument = (s, out, t, m, d, v) => padVoices(s, out, t, m, d, v, { wave: "sawtooth", cut: 1800, a: 0.25, r: 0.9, det: 10, gain: 0.07 });

// ---------------------------------------------------------------- Bässe

const weichbass: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", 600, 0.7, out);
  s.tone(lp, t, { wave: "triangle", f: fr, dur: Math.max(0.15, d), a: 0.01, d: 0.15, s: 0.7, r: 0.12, peak: 0.55 * v });
  return s.tone(lp, t, { f: fr, dur: Math.max(0.15, d), a: 0.01, d: 0.15, s: 0.7, r: 0.12, peak: 0.4 * v });
};

const pizzbass: Instrument = (s, out, t, m, _d, v) => s.pluck(out, t, { f: f(m), dur: 0.5, damp: 0.99, bright: 0.2, peak: 0.9 * v });

const synthbass: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", 900, 5, out);
  lp.frequency.setValueAtTime(1400, t);
  lp.frequency.exponentialRampToValueAtTime(180, t + 0.2);
  s.tone(lp, t, { wave: "sawtooth", f: fr, dur: Math.max(0.1, Math.min(d, 0.4)), a: 0.003, d: 0.15, s: 0.5, r: 0.06, peak: 0.42 * v });
  return s.tone(out, t, { f: fr, dur: Math.max(0.1, Math.min(d, 0.4)), a: 0.003, d: 0.15, s: 0.6, r: 0.06, peak: 0.3 * v });
};

const pulsbass: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", 700, 2, out);
  return s.tone(lp, t, { wave: "square", f: fr, dur: Math.max(0.08, Math.min(d, 0.22)), a: 0.003, d: 0.12, s: 0.4, r: 0.05, peak: 0.3 * v });
};

const zerrbass: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", 1100, 1, out);
  const sh = s.shaper("clip", 2.5, lp);
  return s.tone(sh, t, { wave: "sawtooth", f: fr, dur: Math.max(0.1, Math.min(d, 0.35)), a: 0.004, d: 0.12, s: 0.6, r: 0.06, peak: 0.45 * v });
};

const blubberbass: Instrument = (s, out, t, m, d, v) => {
  const fr = f(m);
  const lp = s.filter("lowpass", 300, 9, out);
  lp.frequency.setValueAtTime(220, t);
  lp.frequency.exponentialRampToValueAtTime(900, t + 0.06);
  lp.frequency.exponentialRampToValueAtTime(160, t + 0.3);
  return s.tone(lp, t, { wave: "sawtooth", f: fr, dur: Math.max(0.2, Math.min(d, 0.6)), a: 0.01, d: 0.2, s: 0.6, r: 0.1, peak: 0.5 * v });
};

const bassmarimba: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m);
  s.tone(out, t, { f: fr, dur: 0.7, a: 0.003, d: 0.65, peak: 0.7 * v });
  return s.tone(out, t, { f: fr * 4, dur: 0.08, a: 0.001, d: 0.07, peak: 0.1 * v });
};

const ostinato: Instrument = (s, out, t, m, _d, v) => {
  const lp = s.filter("lowpass", 600, 3, out);
  return s.tone(lp, t, { wave: "sawtooth", f: f(m), dur: 0.12, a: 0.002, d: 0.1, peak: 0.3 * v });
};

// ---------------------------------------------------------------- Schlagzeug

const kick: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { f: 125, f2: 42, glide: 0.12, dur: 0.3, a: 0.002, d: 0.28, peak: 0.9 * v });
const snare: Instrument = (s, out, t, _m, _d, v) => {
  s.tone(out, t, { wave: "triangle", f: 190, f2: 150, dur: 0.1, a: 0.001, d: 0.09, peak: 0.25 * v });
  return s.hiss(out, t, { type: "bandpass", f: 2400, q: 0.7, dur: 0.16, a: 0.001, d: 0.15, peak: 0.4 * v });
};
const clap: Instrument = (s, out, t, _m, _d, v) => {
  for (const k of [0, 0.011, 0.022]) s.hiss(out, t + k, { type: "bandpass", f: 1300, q: 1.2, dur: 0.02, a: 0.001, d: 0.02, peak: 0.35 * v });
  return s.hiss(out, t + 0.03, { type: "bandpass", f: 1200, q: 1, dur: 0.14, a: 0.001, d: 0.13, peak: 0.3 * v });
};
const hat: Instrument = (s, out, t, _m, _d, v) => s.hiss(out, t, { type: "highpass", f: 7000, q: 0.7, dur: 0.05, a: 0.001, d: 0.045, peak: 0.22 * v });
const shaker: Instrument = (s, out, t, _m, _d, v) => s.hiss(out, t, { type: "bandpass", f: 5200, q: 1.4, dur: 0.07, a: 0.018, d: 0.05, peak: 0.2 * v });
const holzblock: Instrument = (s, out, t, _m, _d, v) => {
  s.tone(out, t, { f: 820, dur: 0.06, a: 0.001, d: 0.055, peak: 0.32 * v });
  return s.tone(out, t, { f: 1640 * 1.02, dur: 0.03, a: 0.001, d: 0.025, peak: 0.1 * v });
};
const bongo: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { f: 420, f2: 340, glide: 0.06, dur: 0.16, a: 0.001, d: 0.15, peak: 0.42 * v });
const bongoTief: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { f: 260, f2: 200, glide: 0.08, dur: 0.22, a: 0.001, d: 0.2, peak: 0.5 * v });
const handtrommel: Instrument = (s, out, t, _m, _d, v) => {
  s.tone(out, t, { f: 330, f2: 250, glide: 0.08, dur: 0.2, a: 0.001, d: 0.18, peak: 0.4 * v });
  return s.hiss(out, t, { type: "bandpass", f: 900, q: 1.5, dur: 0.04, a: 0.001, d: 0.035, peak: 0.12 * v });
};
const taiko: Instrument = (s, out, t, _m, _d, v) => {
  s.tone(out, t, { f: 90, f2: 55, glide: 0.25, dur: 0.6, a: 0.003, d: 0.55, peak: 0.85 * v });
  return s.hiss(out, t, { type: "lowpass", f: 500, q: 0.7, dur: 0.12, a: 0.002, d: 0.1, peak: 0.25 * v });
};
const darbukaDum: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { f: 120, f2: 85, glide: 0.15, dur: 0.35, a: 0.002, d: 0.32, peak: 0.7 * v });
const darbukaTek: Instrument = (s, out, t, _m, _d, v) => {
  s.hiss(out, t, { type: "bandpass", f: 3200, q: 2, dur: 0.04, a: 0.001, d: 0.035, peak: 0.3 * v });
  return s.tone(out, t, { f: 700, dur: 0.04, a: 0.001, d: 0.035, peak: 0.12 * v });
};
const metall: Instrument = (s, out, t, _m, _d, v) => {
  s.fm(out, t, { f: 310, ratio: 2.71, index: 3, index2: 0.2, dur: 0.25, a: 0.001, d: 0.22, peak: 0.2 * v });
  return s.hiss(out, t, { type: "bandpass", f: 2600, q: 6, dur: 0.12, a: 0.001, d: 0.1, peak: 0.18 * v });
};
const ticken: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { wave: "square", f: 3100, dur: 0.012, a: 0.0005, d: 0.01, peak: 0.08 * v });
const zahnradPerc: Instrument = (s, out, t, _m, _d, v) => {
  let end = t;
  for (let i = 0; i < 3; i++) end = s.tone(out, t + i * 0.018, { wave: "square", f: 1900 - i * 200, dur: 0.01, a: 0.0005, d: 0.008, peak: 0.07 * v });
  return end;
};
const pauke: Instrument = (s, out, t, _m, _d, v) => {
  s.tone(out, t, { f: 98, f2: 92, glide: 0.4, dur: 0.9, a: 0.004, d: 0.85, peak: 0.6 * v });
  return s.hiss(out, t, { type: "lowpass", f: 300, q: 0.7, dur: 0.25, a: 0.004, d: 0.2, peak: 0.15 * v });
};
const tom: Instrument = (s, out, t, m, _d, v) => {
  const fr = m > 0 ? f(m) : 140;
  return s.tone(out, t, { f: fr * 1.3, f2: fr, glide: 0.08, dur: 0.22, a: 0.001, d: 0.2, peak: 0.5 * v });
};
const becken: Instrument = (s, out, t, _m, _d, v) => s.hiss(out, t, { type: "highpass", f: 5200, q: 0.5, dur: 1.2, a: 0.002, d: 1.1, peak: 0.16 * v });
const schrott: Instrument = (s, out, t, _m, _d, v) => {
  s.fm(out, t, { f: 180, ratio: 3.17, index: 4, index2: 0.3, dur: 0.3, a: 0.001, d: 0.28, peak: 0.24 * v });
  return s.hiss(out, t, { type: "bandpass", f: 1500, q: 3, dur: 0.1, a: 0.001, d: 0.09, peak: 0.2 * v });
};
const schrottHat: Instrument = (s, out, t, _m, _d, v) => s.fm(out, t, { f: 3300, ratio: 1.37, index: 3, index2: 0.5, dur: 0.05, a: 0.0005, d: 0.045, peak: 0.08 * v });
const tropfenPerc: Instrument = (s, out, t, _m, _d, v) => s.tone(out, t, { f: 900, f2: 1900, glide: 0.05, dur: 0.08, a: 0.001, d: 0.07, peak: 0.2 * v });

// ---------------------------------------------------------------- Spezial-Klänge (Ebene 6)

const blaetter: Instrument = (s, out, t, m, _d, v) => {
  s.hiss(out, t, { type: "bandpass", f: 3500, q: 0.8, dur: 0.35, a: 0.1, d: 0.25, peak: 0.08 * v });
  return s.tone(out, t + 0.05, { f: f(m), dur: 0.5, a: 0.002, d: 0.45, peak: 0.1 * v });
};
const voegel: Instrument = (s, out, t, m, _d, v) => {
  const fr = f(m) * 1.5;
  let end = t;
  for (let i = 0; i < 2; i++) end = s.tone(out, t + i * 0.11, { f: fr, f2: fr * 1.35, glide: 0.06, dur: 0.08, a: 0.005, d: 0.07, peak: 0.08 * v });
  return end;
};
const wasserlauf: Instrument = (s, out, t, m, _d, v) => s.tone(out, t, { f: f(m) * 0.5, f2: f(m), glide: 0.07, dur: 0.12, a: 0.004, d: 0.1, peak: 0.12 * v });
const zahnradSp: Instrument = (s, out, t, _m, _d, v) => zahnradPerc(s, out, t, 0, 0, v * 1.4);
const blasen: Instrument = (s, out, t, m, _d, v) => s.tone(out, t, { f: f(m) * 0.4, f2: f(m) * 0.9, glide: 0.09, dur: 0.12, a: 0.005, d: 0.1, peak: 0.14 * v });
const funken: Instrument = (s, out, t, _m, _d, v) => {
  let end = t;
  for (let i = 0; i < 4; i++) end = s.hiss(out, t + i * 0.025 + (i % 2) * 0.01, { type: "highpass", f: 4000, q: 0.7, dur: 0.012, a: 0.0005, d: 0.01, peak: 0.12 * v });
  return end;
};
const metallSp: Instrument = (s, out, t, m, _d, v) => s.fm(out, t, { f: f(m) * 0.5, ratio: 2.23, index: 3, index2: 0.1, dur: 0.6, a: 0.002, d: 0.55, peak: 0.1 * v });
const froesche: Instrument = (s, out, t, m, _d, v) => {
  const fr = Math.max(80, f(m) / 8);
  let end = t;
  for (let i = 0; i < 2; i++) end = s.tone(out, t + i * 0.12, { wave: "triangle", f: fr, f2: fr * 1.6, glide: 0.08, dur: 0.1, a: 0.01, d: 0.08, peak: 0.25 * v });
  return end;
};
const dampf: Instrument = (s, out, t, _m, _d, v) => s.hiss(out, t, { type: "highpass", f: 2500, f2: 5000, q: 0.5, dur: 0.6, a: 0.05, d: 0.5, peak: 0.08 * v });
const sand: Instrument = (s, out, t, _m, _d, v) => s.hiss(out, t, { type: "bandpass", f: 6000, f2: 3000, q: 1.5, dur: 0.8, a: 0.3, d: 0.5, peak: 0.05 * v });
const sterne: Instrument = (s, out, t, m, _d, v) => s.fm(out, t, { f: f(m), ratio: 5.01, index: 1.2, index2: 0.02, dur: 1, a: 0.002, d: 0.95, peak: 0.08 * v });
const tropfen: Instrument = (s, out, t, m, _d, v) => s.tone(out, t, { f: f(m), f2: f(m) * 1.6, glide: 0.04, dur: 0.18, a: 0.001, d: 0.16, peak: 0.14 * v });
const glitzer: Instrument = (s, out, t, m, _d, v) => {
  let end = t;
  for (let i = 0; i < 3; i++) end = s.tone(out, t + i * 0.06, { f: f(m) * [1, 1.5, 2][i], dur: 0.3, a: 0.001, d: 0.28, peak: 0.06 * v });
  return end;
};
const laternen: Instrument = (s, out, t, m, _d, v) => s.fm(out, t, { f: f(m), ratio: 2.5, index: 1, index2: 0.02, dur: 1.2, a: 0.003, d: 1.1, peak: 0.08 * v });
const kalimbaTupfer: Instrument = (s, out, t, m, d, v) => kalimba(s, out, t, m - 12, d, v * 0.6);
const funkenTechnik: Instrument = (s, out, t, m, d, v) => funken(s, out, t, m, d, v);

export const INSTRUMENTS: Record<string, Instrument> = {
  marimba, kalimba, floete, zupf, oud, pizz, glockenspiel, gloeckchen, vibraphon, steeldrum, glasharfe, akkordeon,
  synth_arp: synthArp, synth_lead: synthLead, blech, metall_fm: metallFm,
  pad_warm: padWarm, pad_weit: padWeit, pad_brumm: padBrumm, pad_glas: padGlas, pad_hoch: padHoch, pad_held: padHeld,
  weichbass, pizzbass, synthbass, pulsbass, zerrbass, blubberbass, bassmarimba, ostinato,
  kick, snare, clap, hat, shaker, holzblock, bongo, bongo_tief: bongoTief, handtrommel, taiko, darbuka_dum: darbukaDum,
  darbuka_tek: darbukaTek, metall, ticken, zahnrad_perk: zahnradPerc, pauke, tom, becken, schrott, schrott_hat: schrottHat, tropfen_perk: tropfenPerc,
  blaetter, voegel, wasserlauf, zahnrad: zahnradSp, blasen, funken: funkenTechnik, metallklang: metallSp, froesche, dampf, sand,
  sterne, tropfen, glitzer, laternen, kalimba_tupfer: kalimbaTupfer,
};

/** Welche Instrumente auf welche Ebene passen (Prüfung von music.json). */
export const INSTRUMENT_ROLES = {
  melodie: ["marimba", "kalimba", "floete", "zupf", "oud", "pizz", "glockenspiel", "gloeckchen", "vibraphon", "steeldrum", "glasharfe", "akkordeon", "synth_arp", "synth_lead", "blech", "metall_fm"],
  pad: ["pad_warm", "pad_weit", "pad_brumm", "pad_glas", "pad_hoch", "pad_held"],
  bass: ["weichbass", "pizzbass", "synthbass", "pulsbass", "zerrbass", "blubberbass", "bassmarimba"],
  rhythmus: ["kick", "snare", "clap", "hat", "shaker", "holzblock", "bongo", "bongo_tief", "handtrommel", "taiko", "darbuka_dum", "darbuka_tek", "metall", "ticken", "zahnrad_perk", "pauke", "tom", "becken", "schrott", "schrott_hat", "tropfen_perk"],
  spezial: ["blaetter", "voegel", "wasserlauf", "zahnrad", "blasen", "funken", "metallklang", "froesche", "dampf", "sand", "sterne", "tropfen", "glitzer", "laternen", "kalimba_tupfer", "regen", "wind", "wellen"],
} as const;

/** Klangflächen der Spezial-Ebene (laufen als Schleife statt als Noten). */
export const BEDS: Record<string, { type: BiquadFilterType; f: number; q: number; rate: number; gain: number; wobble: number }> = {
  regen: { type: "bandpass", f: 2600, q: 0.6, rate: 1, gain: 0.06, wobble: 0.15 },
  wind: { type: "bandpass", f: 700, q: 1.2, rate: 0.6, gain: 0.07, wobble: 0.5 },
  wellen: { type: "lowpass", f: 900, q: 0.7, rate: 0.8, gain: 0.08, wobble: 0.7 },
};

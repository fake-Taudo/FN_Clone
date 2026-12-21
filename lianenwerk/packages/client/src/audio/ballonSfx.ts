// Klang der Ballons, Wächter-Zeppeline und Luftschiffe (Ballon-Umbau Kapitel 6). Alles aus eigener Synthese:
// Platzer in drei Teilen auf der D-Moll-Pentatonik, Knattern statt Stimmenflut, Abprallen mit Materialfarbe,
// Sonderklänge der Spezial-Ballons, Brummen, Signalhorn und Luftablassen der Zeppeline, Horn, Knarren und
// Akkord der Luftschiffe, „Flupp“ bei der Landung am Herzbaum.
import { POP_VOICES, POP_WINDOW, PRIO } from "./mix";
import type { SfxDef } from "./sfx";
import type { Synth } from "./synth";

type Fn = SfxDef["fn"];
const fx = (dur: number, fn: Fn, more: Partial<SfxDef> = {}): SfxDef => ({ bus: "effekte", prio: PRIO.normal, dur, fn, ...more });

/**
 * Körper-Tonhöhe je Güteklasse 1–8: D-Moll-Pentatonik (D F G A C), von F3 aufsteigend bis A4.
 * Acht Stufen einer Pentatonik umspannen mehr als eine Oktave; die Ränder liegen deshalb knapp außerhalb
 * von 180–420 Hz (F3 −3 %, A4 +5 %). Die Kaskade eines vielschichtigen Ballons steigt so Ton für Ton ab.
 */
export const PLATZ_TOENE = [174.61, 196.0, 220.0, 261.63, 293.66, 349.23, 392.0, 440.0];
/** Zufallsabweichung der Platz-Tonhöhe (±2 %). */
export const PLATZ_JITTER = 0.02;
/** Abfall der Körper-Tonhöhe (35 % in 60 ms). */
export const PLATZ_FALL = 0.35;
export const PLATZ_FALL_SEC = 0.06;

export function platzTon(klasse: number): number {
  const k = Math.max(1, Math.min(8, Math.round(Number.isFinite(klasse) ? klasse : 1)));
  return PLATZ_TOENE[k - 1];
}

/** Abprall-Klänge nach Material (Kapitel 6). Reihenfolge = param des Klangs „abprallen“. */
export const ABPRALL_ARTEN = ["gummi", "stahl", "polster", "kachel", "glasur", "schlacke"] as const;
export type AbprallArt = (typeof ABPRALL_ARTEN)[number];
/** Material aus enemies.json → Abprall-Klang. Glühdraht und Panzer sind Metall wie der Käfig, Geflecht ist weich wie Polster. */
export const MATERIAL_KLANG: Record<string, AbprallArt> = {
  gummi: "gummi", kaefig: "stahl", gluehdraht: "stahl", panzer: "stahl", stahl: "stahl",
  polster: "polster", flecht: "polster", kachel: "kachel", glasur: "glasur", schlacke: "schlacke",
};
/** Höchstens ein Abprallen je Turm in diesem Abstand (s). */
export const ABPRALL_TURM_SEC = 0.12;

export function abprallParam(material: string | undefined, kind: "rostling" | "waechter" | "boss" = "rostling"): number {
  // Basis-Ballons sind Gummi; Zeppeline und Luftschiffe haben eine Metallhaut
  const art = material ? MATERIAL_KLANG[material] : kind === "rostling" ? "gummi" : "stahl";
  return Math.max(0, ABPRALL_ARTEN.indexOf(art ?? "gummi"));
}

const FLOOR = 0.0001;

// ---------------------------------------------------------------- Platzer

/**
 * Drei Varianten eines Platzers: (1) Anschlag, Rauschstoß 3–8 ms durch ein Bandfilter um 1,5–4 kHz,
 * (2) Körper, kurzer Ton mit fallender Tonhöhe, (3) Fetzen, 20 ms hohes Rascheln.
 * param = Güteklasse 1–8, die Zufallsabweichung (±2 %) steckt im Klang selbst.
 */
interface PopShape { band: number; q: number; hit: number; wave: OscillatorType; shred: number; partial: number }
const POP: PopShape[] = [
  { band: 2300, q: 1.4, hit: 0.005, wave: "sine", shred: 6200, partial: 0 },
  { band: 3400, q: 1.1, hit: 0.004, wave: "triangle", shred: 7400, partial: 2.01 },
  { band: 1700, q: 1.8, hit: 0.007, wave: "sine", shred: 5200, partial: 1.5 },
];

function pop(v: PopShape): Fn {
  return (s, o, t, p) => {
    const j = 1 + (p.r() * 2 - 1) * PLATZ_JITTER;
    const f0 = platzTon(p.param || 1) * j * p.pitch;
    // (1) Anschlag
    s.hiss(o, t, { type: "bandpass", f: v.band * j, q: v.q, dur: v.hit, a: 0.0005, d: v.hit - 0.0005, r: 0.003, peak: 0.34 });
    // (2) Körper: fällt in 60 ms um 35 %
    let end = s.tone(o, t + 0.001, { wave: v.wave, f: f0, f2: f0 * (1 - PLATZ_FALL), glide: PLATZ_FALL_SEC, dur: 0.075, a: 0.002, d: 0.072, r: 0.004, peak: 0.42 });
    if (v.partial) s.tone(o, t + 0.001, { f: f0 * v.partial, f2: f0 * v.partial * (1 - PLATZ_FALL), glide: PLATZ_FALL_SEC, dur: 0.04, a: 0.001, d: 0.038, r: 0.004, peak: 0.1 });
    // (3) Fetzen
    end = Math.max(end, s.hiss(o, t + 0.006, { type: "highpass", f: v.shred * j, q: 0.7, dur: 0.02, a: 0.002, d: 0.018, r: 0.003, peak: 0.12, rate: 1.4 }));
    return end;
  };
}

/** Knattern: so viele winzige Rauschstöße wie zusammengefasste Platzer (höchstens 16), verteilt auf ~50 ms. */
const knattern: Fn = (s, o, t, p) => {
  const n = Math.max(2, Math.min(16, Math.round(p.param || 2)));
  const src = s.ctx.createBufferSource();
  src.buffer = s.noise();
  src.loop = true;
  const bp = s.filter("bandpass", 2600, 0.9);
  const g = s.gain(FLOOR);
  src.connect(bp).connect(g).connect(o);
  const span = 0.03 + n * 0.0015;
  const peak = 0.5 / Math.sqrt(n / 2);
  g.gain.setValueAtTime(FLOOR, t);
  for (let i = 0; i < n; i++) {
    const tc = t + (i / n) * span + p.r() * (span / n) * 0.8;
    g.gain.setValueAtTime(FLOOR, tc);
    g.gain.linearRampToValueAtTime(peak * (0.6 + p.r() * 0.4), tc + 0.0008);
    g.gain.exponentialRampToValueAtTime(FLOOR, tc + 0.004 + p.r() * 0.003);
  }
  bp.frequency.setValueAtTime(3600, t);
  bp.frequency.exponentialRampToValueAtTime(1600, t + span + 0.01);
  const end = t + span + 0.015;
  src.start(t, (t * 0.37) % 1.5);
  src.stop(end + 0.02);
  // ein dumpfer Körper, damit das Knattern nach vielen Ballons klingt und nicht nach Funken
  s.tone(o, t, { wave: "triangle", f: 240 * p.pitch, f2: 150 * p.pitch, glide: span, dur: span, a: 0.003, d: span - 0.003, r: 0.004, peak: 0.12 });
  return end;
};

/** Letzte Schicht: weicher Beutel-Plonk und eine fallende Banane (kurzer Marimba-Ton). */
const BANANE_TOENE = [587.33, 698.46, 783.99, 880.0];
const letzteSchicht: Fn = (s, o, t, p) => {
  // Beutel: gedämpfter, tiefer Plonk mit kurzem Stoffrauschen
  const lp = s.filter("lowpass", 900, 0.8, o);
  s.tone(lp, t, { f: 175 * p.pitch, f2: 95 * p.pitch, glide: 0.08, dur: 0.11, a: 0.002, d: 0.105, peak: 0.55 });
  s.hiss(lp, t, { type: "lowpass", f: 1100, f2: 350, q: 0.7, dur: 0.07, a: 0.003, d: 0.065, peak: 0.16 });
  // Banane: Marimba-Ton mit Oberton und Schlägelgeräusch, sinkt beim Fallen leicht ab
  const fr = BANANE_TOENE[Math.floor(p.r() * BANANE_TOENE.length)] * p.pitch;
  const tb = t + 0.055;
  const end = s.tone(o, tb, { f: fr, f2: fr * 0.94, glide: 0.25, dur: 0.32, a: 0.002, d: 0.31, peak: 0.3 });
  s.tone(o, tb, { f: fr * 4, dur: 0.06, a: 0.001, d: 0.05, peak: 0.06 });
  s.hiss(o, tb, { type: "bandpass", f: fr * 6, q: 2, dur: 0.015, a: 0.001, d: 0.014, peak: 0.04 });
  return end;
};

// ---------------------------------------------------------------- Abprallen

const ABPRALL: Record<AbprallArt, Fn> = {
  // Gummi „Boing“: federnder Ton, der hoch- und wieder zurückschwingt
  gummi: (s, o, t, p) => {
    const g = s.gain(1, o);
    const wob = s.ctx.createOscillator();
    wob.frequency.value = 22;
    const wg = s.gain(18);
    wob.connect(wg);
    const osc = s.ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(150 * p.pitch, t);
    osc.frequency.exponentialRampToValueAtTime(330 * p.pitch, t + 0.035);
    osc.frequency.exponentialRampToValueAtTime(210 * p.pitch, t + 0.16);
    wg.connect(osc.frequency);
    const env = s.gain(FLOOR);
    const end = s.env(env.gain, t, 0.17, { a: 0.003, d: 0.165, peak: 0.34 });
    osc.connect(env).connect(g);
    osc.start(t); wob.start(t);
    osc.stop(end + 0.02); wob.stop(end + 0.02);
    return end;
  },
  // Stahl/Käfig „Tink“: heller, kurzer Glockenton
  stahl: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 5000, q: 0.7, dur: 0.006, a: 0.0005, d: 0.005, peak: 0.08 });
    return s.fm(o, t, { f: 2350 * p.pitch, ratio: 3.53, index: 1.1, index2: 0.05, dur: 0.14, a: 0.001, d: 0.135, peak: 0.16 });
  },
  // Polster „Fump“: dumpfer, weicher Schlag
  polster: (s, o, t, p) => {
    const lp = s.filter("lowpass", 500, 0.7, o);
    s.hiss(lp, t, { type: "lowpass", f: 700, f2: 220, q: 0.7, dur: 0.1, a: 0.006, d: 0.09, peak: 0.4 });
    return s.tone(lp, t, { f: 120 * p.pitch, f2: 70 * p.pitch, glide: 0.08, dur: 0.11, a: 0.004, d: 0.1, peak: 0.4 });
  },
  // Kachel „Tsch“: trockener, heller Schlag mit Rauschen
  kachel: (s, o, t, p) => {
    s.tone(o, t, { wave: "square", f: 1900 * p.pitch, dur: 0.008, a: 0.0005, d: 0.007, peak: 0.05 });
    return s.hiss(o, t, { type: "bandpass", f: 5200 * p.pitch, f2: 3800 * p.pitch, q: 1.1, dur: 0.08, a: 0.001, d: 0.078, peak: 0.24 });
  },
  // Glasur „Klirr“: mehrere schnelle, glasige Töne
  glasur: (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 4; i++) end = s.fm(o, t + i * 0.022 + p.r() * 0.008, { f: (3000 + p.r() * 2200) * p.pitch, ratio: 1.41, index: 0.9, dur: 0.11, a: 0.001, d: 0.1, peak: 0.07 });
    s.hiss(o, t, { type: "highpass", f: 6000, q: 0.6, dur: 0.05, a: 0.001, d: 0.048, peak: 0.07 });
    return end;
  },
  // Schlacke „Klock“: hohler Stein-/Holzton
  schlacke: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 820 * p.pitch, q: 6, dur: 0.05, a: 0.0008, d: 0.048, peak: 0.5 });
    return s.tone(o, t, { wave: "triangle", f: 410 * p.pitch, f2: 370 * p.pitch, glide: 0.05, dur: 0.07, a: 0.001, d: 0.068, peak: 0.32 });
  },
};

const abprallen: Fn = (s, o, t, p) => {
  const art = ABPRALL_ARTEN[Math.max(0, Math.min(ABPRALL_ARTEN.length - 1, Math.round(p.param)))];
  return ABPRALL[art](s, o, t, p);
};

// ---------------------------------------------------------------- Sonderklänge

/** Schirm aufspannen „Fup“: Stoff schnellt auf. */
const schirmAuf: Fn = (s, o, t, p) => {
  s.hiss(o, t, { type: "bandpass", f: 320 * p.pitch, f2: 2200 * p.pitch, q: 1.6, dur: 0.09, a: 0.01, d: 0.08, peak: 0.3 });
  return s.tone(o, t + 0.06, { f: 160 * p.pitch, f2: 120 * p.pitch, glide: 0.05, dur: 0.06, a: 0.002, d: 0.058, peak: 0.22 });
};

/** Flicken „Pap“ plus kleines Pling. */
const flicken: Fn = (s, o, t, p) => {
  const lp = s.filter("lowpass", 1400, 0.8, o);
  s.hiss(lp, t, { type: "lowpass", f: 1600, q: 0.7, dur: 0.03, a: 0.001, d: 0.028, peak: 0.22 });
  s.tone(lp, t, { f: 260 * p.pitch, f2: 200 * p.pitch, glide: 0.03, dur: 0.035, a: 0.001, d: 0.033, peak: 0.22 });
  return s.tone(o, t + 0.055, { f: 1760 * p.pitch, dur: 0.16, a: 0.002, d: 0.155, peak: 0.07 });
};

/** Sprung: Düsenzischen, 0,25 s. */
const sprung: Fn = (s, o, t, p) => {
  s.tone(o, t, { wave: "triangle", f: 160 * p.pitch, f2: 90 * p.pitch, glide: 0.06, dur: 0.06, a: 0.002, d: 0.058, peak: 0.16 });
  return s.hiss(o, t, { type: "bandpass", f: 1700 * p.pitch, f2: 4200 * p.pitch, q: 1.3, dur: 0.25, a: 0.012, d: 0.236, peak: 0.26 });
};

/** Köder: Blinkpiepen. */
const koeder: Fn = (s, o, t, p) => {
  const bp = s.filter("bandpass", 1500, 3, o);
  s.tone(bp, t, { wave: "square", f: 1318.5 * p.pitch, dur: 0.045, a: 0.002, d: 0.01, s: 0.8, r: 0.01, peak: 0.12 });
  return s.tone(bp, t + 0.09, { wave: "square", f: 1318.5 * p.pitch, dur: 0.045, a: 0.002, d: 0.01, s: 0.8, r: 0.01, peak: 0.12 });
};

/** Ein Flieger taucht auf: leises Windpfeifen. */
const fliegerWind: Fn = (s, o, t, p) => {
  const bp = s.filter("bandpass", 900 * p.pitch, 9, o);
  bp.frequency.setValueAtTime(800 * p.pitch, t);
  bp.frequency.exponentialRampToValueAtTime(1450 * p.pitch, t + 0.3);
  bp.frequency.exponentialRampToValueAtTime(1050 * p.pitch, t + 0.65);
  return s.hiss(bp, t, { type: "highpass", f: 300, q: 0.5, dur: 0.7, a: 0.25, d: 0.45, peak: 0.6 });
};

// ---------------------------------------------------------------- Zeppeline und Luftschiffe

/** Signalhorn mit zwei Tönen (Wächter-Zeppelin taucht auf). */
const zeppelinHorn: Fn = (s, o, t) => {
  let end = t;
  [[293.66, 0, 0.42], [220.0, 0.48, 0.62]].forEach(([f, dt, len]) => {
    const bp = s.filter("bandpass", 850, 1.6, o);
    for (const det of [-6, 5]) s.tone(bp, t + dt, { wave: "sawtooth", f, detune: det, dur: len, a: 0.04, d: 0.08, s: 0.75, r: 0.12, peak: 0.22 });
    end = s.tone(bp, t + dt, { wave: "square", f: f / 2, dur: len, a: 0.05, d: 0.08, s: 0.6, r: 0.12, peak: 0.1 });
  });
  return end;
};

/** Wächter-Zeppelin weg: 1,2 s Luftablassen mit fallendem Filter und ein Glitzern. */
const zeppelinTod: Fn = (s, o, t, p) => {
  s.hiss(o, t, { type: "bandpass", f: 3200, f2: 240, q: 1.4, dur: 1.2, a: 0.02, d: 0.12, s: 0.75, r: 0.25, peak: 0.42 });
  s.tone(s.filter("lowpass", 1200, 0.8, o), t, { wave: "triangle", f: 520 * p.pitch, f2: 140 * p.pitch, glide: 1.1, dur: 1.1, a: 0.05, d: 0.2, s: 0.5, r: 0.2, peak: 0.08 });
  s.tone(o, t, { f: 70, f2: 45, glide: 0.4, dur: 0.4, a: 0.003, d: 0.39, peak: 0.3 });
  let end = t + 1.2;
  const glitzer = [1174.66, 1396.91, 1567.98, 1760.0, 2093.0, 2349.32];
  for (let i = 0; i < 6; i++) end = Math.max(end, s.tone(o, t + 0.35 + i * 0.12 + p.r() * 0.03, { f: glitzer[(i * 2 + Math.floor(p.r() * 2)) % glitzer.length], dur: 0.3, a: 0.001, d: 0.29, peak: 0.06 }));
  return end;
};

/** Luftschiff taucht auf: tiefes Horn (zwei Töne, Filter öffnet sich) und Trommel. */
const luftschiffIntro: Fn = (s, o, t) => {
  const lp = s.filter("lowpass", 300, 1.2, o);
  lp.frequency.setValueAtTime(220, t);
  lp.frequency.exponentialRampToValueAtTime(1300, t + 1.0);
  lp.frequency.exponentialRampToValueAtTime(500, t + 2.3);
  for (const det of [-8, 0, 8]) {
    s.tone(lp, t, { wave: "sawtooth", f: 73.42, detune: det, dur: 1.0, a: 0.25, d: 0.2, s: 0.8, r: 0.15, peak: 0.16 });
    s.tone(lp, t + 1.05, { wave: "sawtooth", f: 55.0, detune: det, dur: 1.3, a: 0.12, d: 0.2, s: 0.8, r: 0.4, peak: 0.17 });
  }
  // Trommel: tiefer Kessel mit Fell-Rauschen, Muster lang – kurz kurz – lang
  let end = t + 2.6;
  for (const [dt, k] of [[0.05, 1], [0.6, 0.7], [0.78, 0.7], [1.05, 1], [1.7, 0.8]] as const) {
    s.tone(o, t + dt, { f: 92, f2: 48, glide: 0.18, dur: 0.32, a: 0.002, d: 0.31, peak: 0.6 * k });
    end = Math.max(end, s.hiss(o, t + dt, { type: "lowpass", f: 900, q: 0.8, dur: 0.08, a: 0.001, d: 0.078, peak: 0.16 * k }));
  }
  return end;
};

/** Phasenwechsel eines Luftschiffs: Metallknarren und Dampfzischen. */
const luftschiffPhase: Fn = (s, o, t, p) => {
  // Knarren: Sägezahn durch ein enges Bandfilter, dessen Grundton unruhig absinkt
  const bp = s.filter("bandpass", 650, 7, o);
  const osc = s.ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(95 * p.pitch, t);
  let tt = t;
  for (let i = 0; i < 9; i++) {
    tt += 0.05 + p.r() * 0.04;
    osc.frequency.linearRampToValueAtTime((95 - i * 4 + (p.r() - 0.5) * 22) * p.pitch, tt);
  }
  const g = s.gain(FLOOR);
  const end1 = s.env(g.gain, t, 0.75, { a: 0.03, d: 0.1, s: 0.7, r: 0.15, peak: 0.5 });
  osc.connect(g).connect(bp);
  osc.start(t); osc.stop(end1 + 0.02);
  s.fm(o, t + 0.02, { f: 180 * p.pitch, ratio: 1.41, index: 2.4, index2: 0.3, dur: 0.6, a: 0.01, d: 0.59, peak: 0.12 });
  // Dampf
  const end2 = s.hiss(o, t + 0.35, { type: "highpass", f: 3200, f2: 5200, q: 0.6, dur: 0.85, a: 0.04, d: 0.2, s: 0.6, r: 0.3, peak: 0.18 });
  return Math.max(end1, end2);
};

/** Luftschiff besiegt: langes Zischen und ein weiter Akkord (D-Moll mit None, über drei Oktaven). */
const luftschiffTod: Fn = (s, o, t, p) => {
  s.hiss(o, t, { type: "lowpass", f: 5200, f2: 260, q: 0.8, dur: 2.6, a: 0.02, d: 0.3, s: 0.7, r: 0.6, peak: 0.36 });
  s.tone(o, t, { f: 80, f2: 32, glide: 1, dur: 1.1, a: 0.003, d: 1.09, peak: 0.55 });
  let end = t + 2.6;
  const chord = [73.42, 110.0, 174.61, 220.0, 329.63, 440.0];
  chord.forEach((f, i) => {
    const lp = s.filter("lowpass", 1800, 0.7, o);
    end = Math.max(end, s.tone(lp, t + 0.25 + i * 0.05, { wave: i < 2 ? "sawtooth" : "triangle", f: f * p.pitch, detune: (i % 2 ? 4 : -4), dur: 2.4, a: 0.35, d: 0.4, s: 0.7, r: 0.9, peak: i < 2 ? 0.08 : 0.07 }));
  });
  return end;
};

/** Landung am Herzbaum: weiches „Flupp“. */
const landung: Fn = (s, o, t, p) => {
  const lp = s.filter("lowpass", 800, 0.7, o);
  s.hiss(lp, t, { type: "lowpass", f: 1500, f2: 300, q: 0.7, dur: 0.14, a: 0.01, d: 0.13, peak: 0.3 });
  return s.tone(lp, t + 0.01, { f: 230 * p.pitch, f2: 105 * p.pitch, glide: 0.12, dur: 0.14, a: 0.006, d: 0.134, peak: 0.42 });
};

export const BALLON_SFX: Record<string, SfxDef> = {
  // Platzer: eigene Stimmengrenze (6 je 40 ms), was darüber liegt, wird zum Knattern
  platzen_1: fx(0.085, pop(POP[0]), { prio: PRIO.leise, group: "platzen", rate: { max: POP_VOICES, window: POP_WINDOW }, overflow: "knattern", exact: true }),
  platzen_2: fx(0.085, pop(POP[1]), { prio: PRIO.leise, group: "platzen", rate: { max: POP_VOICES, window: POP_WINDOW }, overflow: "knattern", exact: true }),
  platzen_3: fx(0.085, pop(POP[2]), { prio: PRIO.leise, group: "platzen", rate: { max: POP_VOICES, window: POP_WINDOW }, overflow: "knattern", exact: true }),
  knattern: fx(0.06, knattern, { prio: PRIO.leise, group: "knattern", rate: { max: 2, window: POP_WINDOW } }),
  letzte_schicht: fx(0.4, letzteSchicht, { group: "letzte_schicht" }),
  abprallen: fx(0.18, abprallen, { prio: PRIO.leise, group: "abprallen", rate: { max: 3, window: 0.12 } }),
  schirm_auf: fx(0.13, schirmAuf, { prio: PRIO.leise, group: "schirm_auf" }),
  flicken: fx(0.22, flicken, { prio: PRIO.leise, group: "flicken" }),
  sprung: fx(0.26, sprung, { group: "sprung" }),
  koeder: fx(0.15, koeder, { prio: PRIO.leise, group: "koeder" }),
  flieger_wind: fx(0.7, fliegerWind, { prio: PRIO.leise, group: "flieger_wind", rate: { max: 2, window: 1 } }),
  zeppelin_horn: fx(1.2, zeppelinHorn, { prio: PRIO.top, center: true, exact: true }),
  zeppelin_tod: fx(1.6, zeppelinTod, { prio: PRIO.top }),
  luftschiff_intro: fx(2.7, luftschiffIntro, { prio: PRIO.top, duck: true, center: true, exact: true }),
  luftschiff_phase: fx(1.3, luftschiffPhase, { prio: PRIO.top, center: true }),
  luftschiff_tod: fx(3.4, luftschiffTod, { prio: PRIO.top, center: true, exact: true }),
  landung: fx(0.16, landung, { prio: PRIO.wichtig, group: "landung", center: true }),
};

/** Brummen der Zeppeline: Sägezahn 62 Hz plus Sub-Sinus, Propellerschlag als Amplitudenmodulation mit 10 Hz. */
export function zeppelinLoop(s: Synth, out: AudioNode): () => void {
  const lp = s.filter("lowpass", 260, 0.9, out);
  const am = s.gain(0.6, lp);
  const lfo = s.ctx.createOscillator();
  lfo.frequency.value = 10;
  const depth = s.gain(0.4);
  lfo.connect(depth).connect(am.gain);
  const oscs: OscillatorNode[] = [];
  for (const [type, f, det, lv] of [["sawtooth", 62, -7, 0.5], ["sawtooth", 62, 7, 0.5], ["sine", 31, 0, 0.9]] as const) {
    const o = s.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = det;
    o.connect(s.gain(lv, am));
    oscs.push(o);
  }
  for (const o of [...oscs, lfo]) o.start();
  return () => { const t = s.ctx.currentTime + 0.5; for (const o of [...oscs, lfo]) o.stop(t); };
}

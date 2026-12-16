// Effektkatalog (14.3): Oberfläche, Türme, Gegner, Umwelt, Meta. Jeder Klang ist eine kleine Rechenvorschrift.
import { PRIO } from "./mix";
import type { Synth } from "./synth";

export interface SfxParams {
  /** Tonhöhen-Faktor (Zufall ±4 %, bei Hüllen nach Farbe). */
  pitch: number;
  /** Freier Wert: Upgrade-Stufe, Größe einer Explosion, Index einer Schadensart … */
  param: number;
  r: () => number;
}

export interface SfxDef {
  bus: "effekte" | "ui";
  prio: number;
  /** Ungefähre Dauer (für die Stimmenverwaltung, bevor der Klang läuft). */
  dur: number;
  gain?: number;
  /** Gemeinsame Ratengrenze für ähnliche Klänge. */
  group?: string;
  /** Ohne Zufallstonhöhe (Melodien, Fanfaren). */
  exact?: boolean;
  /** Ohne Panorama (Oberfläche, Meta). */
  center?: boolean;
  /** Dämpft die Musik (Boss-Intro, Level-Up). */
  duck?: boolean;
  fn: (s: Synth, out: AudioNode, t: number, p: SfxParams) => number;
}

type Fn = SfxDef["fn"];
const ui = (dur: number, fn: Fn, more: Partial<SfxDef> = {}): SfxDef => ({ bus: "ui", prio: PRIO.ui, dur, center: true, fn, ...more });
const fx = (dur: number, fn: Fn, more: Partial<SfxDef> = {}): SfxDef => ({ bus: "effekte", prio: PRIO.normal, dur, fn, ...more });

/** Pentatonische Reihe für Glitzer, Münzen und Fanfaren (Frequenzverhältnisse, nichts Vorgegebenes). */
const PENTA = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4];

// ---------------------------------------------------------------- Oberfläche

const UI: Record<string, SfxDef> = {
  ui_klick: ui(0.06, (s, o, t, p) => {
    s.tone(o, t, { f: 1250 * p.pitch, f2: 900 * p.pitch, glide: 0.03, dur: 0.04, a: 0.001, d: 0.035, peak: 0.22 });
    return s.tone(o, t, { wave: "triangle", f: 620 * p.pitch, dur: 0.05, a: 0.001, d: 0.045, peak: 0.12 });
  }, { group: "ui_klick" }),
  ui_hover: ui(0.04, (s, o, t, p) => s.tone(o, t, { f: 1900 * p.pitch, dur: 0.03, a: 0.002, d: 0.025, peak: 0.045 }), { prio: PRIO.leise, group: "ui_hover" }),
  ui_bestaetigen: ui(0.2, (s, o, t, p) => {
    s.tone(o, t, { wave: "triangle", f: 660 * p.pitch, dur: 0.08, a: 0.002, d: 0.07, peak: 0.25 });
    return s.tone(o, t + 0.07, { wave: "triangle", f: 990 * p.pitch, dur: 0.14, a: 0.002, d: 0.13, peak: 0.25 });
  }),
  ui_abbrechen: ui(0.2, (s, o, t, p) => {
    s.tone(o, t, { wave: "triangle", f: 700 * p.pitch, dur: 0.08, a: 0.002, d: 0.07, peak: 0.2 });
    return s.tone(o, t + 0.07, { wave: "triangle", f: 470 * p.pitch, dur: 0.12, a: 0.002, d: 0.11, peak: 0.2 });
  }),
  // sanftes „Buh“: tiefer, weicher Ton, der etwas absinkt
  ui_fehler: ui(0.32, (s, o, t, p) => {
    const lp = s.filter("lowpass", 900, 0.7, o);
    s.tone(lp, t, { wave: "triangle", f: 230 * p.pitch, f2: 170 * p.pitch, glide: 0.28, dur: 0.3, a: 0.03, d: 0.1, s: 0.6, r: 0.1, peak: 0.4 });
    return s.tone(lp, t, { wave: "sine", f: 115 * p.pitch, f2: 88 * p.pitch, glide: 0.28, dur: 0.3, a: 0.03, d: 0.1, s: 0.6, r: 0.1, peak: 0.25 });
  }, { group: "ui_fehler" }),
  // Münzklimpern
  ui_kauf: ui(0.3, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = s.fm(o, t + i * 0.045 + p.r() * 0.01, { f: (2100 + p.r() * 900) * p.pitch, ratio: 2.4, index: 1.5, index2: 0.05, dur: 0.16, a: 0.001, d: 0.15, peak: 0.12 });
    return end;
  }, { group: "ui_kauf" }),
  // Münzfluss rückwärts: anschwellend, fallend
  ui_verkauf: ui(0.4, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 5; i++) end = s.tone(o, t + i * 0.05, { f: (3000 - i * 330) * p.pitch, dur: 0.09, a: 0.06, d: 0.02, peak: 0.08 });
    return end;
  }, { group: "ui_kauf" }),
  ui_auf: ui(0.2, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 400, f2: 1600, q: 1.2, dur: 0.16, a: 0.04, d: 0.12, peak: 0.1 });
    return s.tone(o, t, { f: 480 * p.pitch, f2: 760 * p.pitch, glide: 0.12, dur: 0.15, a: 0.01, d: 0.13, peak: 0.12 });
  }, { group: "ui_menue" }),
  ui_zu: ui(0.2, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1600, f2: 420, q: 1.2, dur: 0.14, a: 0.02, d: 0.12, peak: 0.08 });
    return s.tone(o, t, { f: 720 * p.pitch, f2: 460 * p.pitch, glide: 0.1, dur: 0.13, a: 0.01, d: 0.12, peak: 0.1 });
  }, { group: "ui_menue" }),
  ui_tab: ui(0.06, (s, o, t, p) => {
    s.tone(o, t, { f: 1000 * p.pitch, dur: 0.04, a: 0.001, d: 0.035, peak: 0.18 });
    return s.tone(o, t, { f: 2010 * p.pitch, dur: 0.02, a: 0.001, d: 0.018, peak: 0.05 });
  }, { group: "ui_klick" }),
  ui_levelup: ui(1.8, (s, o, t) => {
    const base = 523.25;
    const steps = [1, 5 / 4, 3 / 2, 2];
    steps.forEach((k, i) => {
      const lp = s.filter("lowpass", 2400, 1, o);
      s.tone(lp, t + i * 0.11, { wave: "sawtooth", f: base * k, dur: 0.14, a: 0.01, d: 0.12, peak: 0.12 });
      s.tone(o, t + i * 0.11, { f: base * k * 2, dur: 0.4, a: 0.001, d: 0.38, peak: 0.1 });
    });
    let end = t;
    for (const k of [1, 5 / 4, 3 / 2, 2]) {
      const lp = s.filter("lowpass", 2000, 0.8, o);
      end = s.tone(lp, t + 0.46, { wave: "sawtooth", f: base * k, detune: (k * 7) % 9 - 4, dur: 0.9, a: 0.03, d: 0.2, s: 0.7, r: 0.5, peak: 0.07 });
    }
    s.hiss(o, t + 0.46, { type: "highpass", f: 6000, q: 0.5, dur: 1, a: 0.01, d: 0.9, peak: 0.05 });
    return end;
  }, { prio: PRIO.top, exact: true, duck: true }),
  ui_freischaltung: ui(0.9, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 8; i++) end = s.tone(o, t + i * 0.07, { f: 1046 * PENTA[(i * 3 + Math.floor(p.r() * 3)) % PENTA.length], dur: 0.3, a: 0.001, d: 0.28, peak: 0.07 });
    s.hiss(o, t, { type: "highpass", f: 7000, q: 0.5, dur: 0.7, a: 0.2, d: 0.5, peak: 0.04 });
    return end;
  }, { exact: true }),
  ui_lautstaerke: ui(0.12, (s, o, t) => s.tone(o, t, { wave: "triangle", f: 880, dur: 0.1, a: 0.004, d: 0.09, peak: 0.25 }), { exact: true, group: "ui_lautstaerke" }),
};

// ---------------------------------------------------------------- Türme: 27 eigene Schuss- und Aktionsklänge

const TOWER_SHOT: Record<string, Fn> = {
  // Schleuder-„Fwip“
  T01: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 600 * p.pitch, f2: 2600 * p.pitch, q: 2, dur: 0.1, a: 0.005, d: 0.09, peak: 0.22 });
    return s.tone(o, t, { wave: "triangle", f: 320 * p.pitch, f2: 170 * p.pitch, glide: 0.08, dur: 0.1, a: 0.002, d: 0.09, peak: 0.12 });
  },
  // Dorn-„Tsch“
  T02: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 3200 * p.pitch, q: 0.8, dur: 0.07, a: 0.001, d: 0.065, peak: 0.22 });
    return s.tone(o, t, { f: 1800 * p.pitch, dur: 0.02, a: 0.001, d: 0.015, peak: 0.08 });
  },
  // Kette-„Klirr-Whoosh“
  T03: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 500, f2: 1800, q: 1.4, dur: 0.22, a: 0.04, d: 0.18, peak: 0.18 });
    let end = t;
    for (let i = 0; i < 4; i++) end = s.fm(o, t + 0.05 + i * 0.03, { f: (2400 + p.r() * 1400) * p.pitch, ratio: 1.41, index: 2, dur: 0.08, a: 0.001, d: 0.07, peak: 0.06 });
    return end;
  },
  // Trommel-„Dum“
  T04: (s, o, t, p) => {
    s.tone(o, t, { f: 95 * p.pitch, f2: 52 * p.pitch, glide: 0.2, dur: 0.4, a: 0.002, d: 0.38, peak: 0.6 });
    return s.hiss(o, t, { type: "lowpass", f: 400, q: 0.7, dur: 0.1, a: 0.001, d: 0.09, peak: 0.25 });
  },
  // Funken-Zisch
  T05: (s, o, t, p) => {
    const lp = s.filter("bandpass", 2200, 1.2, o);
    s.fm(lp, t, { wave: "sawtooth", f: 140 * p.pitch, ratio: 7.3, index: 9, index2: 2, dur: 0.12, a: 0.001, d: 0.11, peak: 0.16 });
    return s.hiss(o, t, { type: "highpass", f: 4500, q: 0.6, dur: 0.08, a: 0.001, d: 0.075, peak: 0.12 });
  },
  // Laser-Gibbon: kurzer Lichtblitz (der Strahl selbst summt als Schleife)
  T06: (s, o, t, p) => s.tone(o, t, { wave: "square", f: 1600 * p.pitch, f2: 700 * p.pitch, glide: 0.12, dur: 0.14, a: 0.002, d: 0.13, peak: 0.08 }),
  // Tesla-Knistern mit Brummen
  T07: (s, o, t, p) => {
    s.tone(s.filter("lowpass", 600, 2, o), t, { wave: "sawtooth", f: 100 * p.pitch, dur: 0.25, a: 0.005, d: 0.24, peak: 0.25 });
    let end = t;
    for (let i = 0; i < 5; i++) end = s.hiss(o, t + i * 0.03 + p.r() * 0.02, { type: "highpass", f: 3500, q: 0.7, dur: 0.02, a: 0.001, d: 0.018, peak: 0.14 });
    return end;
  },
  // Drohnen: kleiner Zischer mit Rotor-Ton
  T08: (s, o, t, p) => {
    s.tone(o, t, { wave: "square", f: 2200 * p.pitch, f2: 1400 * p.pitch, glide: 0.05, dur: 0.06, a: 0.001, d: 0.055, peak: 0.05 });
    return s.hiss(o, t, { type: "bandpass", f: 3000, q: 2, dur: 0.05, a: 0.001, d: 0.045, peak: 0.08 });
  },
  // Hacker: digitales Zirpen durch den Bitcrusher
  T09: (s, o, t, p) => {
    const cr = s.shaper("crush", 6, o);
    let end = t;
    for (let i = 0; i < 4; i++) end = s.tone(cr, t + i * 0.035, { wave: "square", f: [880, 1320, 990, 1760][i] * p.pitch, dur: 0.03, a: 0.001, d: 0.028, peak: 0.12 });
    return end;
  },
  // Radar: Sonar-Ping
  T10: (s, o, t, p) => {
    s.tone(o, t, { f: 1250 * p.pitch, dur: 0.6, a: 0.003, d: 0.58, peak: 0.12 });
    return s.tone(o, t + 0.18, { f: 1250 * p.pitch, dur: 0.4, a: 0.003, d: 0.38, peak: 0.04 });
  },
  // Raketenstart
  T11: (s, o, t, p) => {
    s.hiss(o, t, { type: "lowpass", f: 300, f2: 2500, q: 1, dur: 0.35, a: 0.01, d: 0.33, peak: 0.25 });
    return s.tone(o, t, { wave: "sawtooth", f: 90 * p.pitch, f2: 260 * p.pitch, glide: 0.3, dur: 0.3, a: 0.01, d: 0.28, peak: 0.06 });
  },
  // Mine ablegen: „Klonk“
  T12: (s, o, t, p) => {
    s.fm(o, t, { f: 260 * p.pitch, ratio: 1.6, index: 1.5, dur: 0.18, a: 0.001, d: 0.17, peak: 0.2 });
    return s.tone(o, t, { f: 120 * p.pitch, dur: 0.1, a: 0.001, d: 0.09, peak: 0.25 });
  },
  // Mörser-„Thoomp“
  T13: (s, o, t, p) => {
    s.tone(o, t, { f: 160 * p.pitch, f2: 60 * p.pitch, glide: 0.12, dur: 0.3, a: 0.002, d: 0.28, peak: 0.55 });
    return s.hiss(o, t, { type: "lowpass", f: 800, f2: 200, q: 0.7, dur: 0.25, a: 0.002, d: 0.24, peak: 0.2 });
  },
  // Feuerwerk: Pfeifen nach oben
  T14: (s, o, t, p) => {
    s.tone(o, t, { f: 700 * p.pitch, f2: 2300 * p.pitch, glide: 0.35, dur: 0.38, a: 0.02, d: 0.36, peak: 0.08 });
    return s.hiss(o, t, { type: "highpass", f: 3000, q: 0.7, dur: 0.3, a: 0.02, d: 0.28, peak: 0.07 });
  },
  // Frost: kristallines Schimmern
  T15: (s, o, t, p) => {
    s.fm(o, t, { f: 2600 * p.pitch, ratio: 1.5, index: 0.8, dur: 0.3, a: 0.003, d: 0.28, peak: 0.08 });
    return s.hiss(o, t, { type: "highpass", f: 6000, q: 0.5, dur: 0.25, a: 0.01, d: 0.24, peak: 0.1 });
  },
  // Flammenstoß
  T16: (s, o, t, p) => s.hiss(o, t, { type: "lowpass", f: 900 * p.pitch, f2: 400, q: 1.5, dur: 0.28, a: 0.03, d: 0.25, peak: 0.3, rate: 0.7 }),
  // Säure-Gluckern
  T17: (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + i * 0.06, { f: (300 + i * 90) * p.pitch, f2: (700 + i * 140) * p.pitch, glide: 0.05, dur: 0.06, a: 0.003, d: 0.055, peak: 0.12 });
    return end;
  },
  // Harz-Klatsch
  T18: (s, o, t, p) => {
    s.hiss(o, t, { type: "lowpass", f: 700, q: 2, dur: 0.12, a: 0.004, d: 0.11, peak: 0.25 });
    return s.tone(o, t, { f: 300 * p.pitch, f2: 110 * p.pitch, glide: 0.1, dur: 0.12, a: 0.003, d: 0.11, peak: 0.2 });
  },
  // Scharfschütze: scharfer Knall
  T19: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 2000, q: 0.5, dur: 0.06, a: 0.0005, d: 0.055, peak: 0.4 });
    return s.tone(o, t, { f: 150 * p.pitch, f2: 70 * p.pitch, glide: 0.1, dur: 0.15, a: 0.001, d: 0.14, peak: 0.3 });
  },
  // Armbrust: Sehnen-Schnappen
  T20: (s, o, t, p) => {
    s.pluck(o, t, { f: 98 * p.pitch, dur: 0.25, damp: 0.98, bright: 0.7, peak: 0.45 });
    return s.hiss(o, t, { type: "bandpass", f: 1500, q: 2, dur: 0.03, a: 0.001, d: 0.028, peak: 0.15 });
  },
  // Sägeblatt: „Zing“
  T21: (s, o, t, p) => s.fm(o, t, { f: 1400 * p.pitch, ratio: 2.01, index: 1.2, index2: 0.4, dur: 0.25, a: 0.004, d: 0.24, peak: 0.1 }),
  // Lianen-Peitsche mit Holzklang
  T22: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 900, f2: 2600, q: 1.5, dur: 0.12, a: 0.02, d: 0.1, peak: 0.16 });
    return s.tone(o, t + 0.08, { f: 520 * p.pitch, dur: 0.12, a: 0.001, d: 0.11, peak: 0.16 });
  },
  // Sporen-Puff
  T23: (s, o, t, p) => {
    s.hiss(o, t, { type: "lowpass", f: 1200, q: 0.6, dur: 0.25, a: 0.06, d: 0.18, peak: 0.16 });
    return s.tone(o, t + 0.05, { f: 1568 * p.pitch, dur: 0.2, a: 0.002, d: 0.18, peak: 0.04 });
  },
  // Herzbaum-Pfleger: warmes Glockenspiel
  T24: (s, o, t, p) => {
    s.tone(o, t, { f: 784 * p.pitch, dur: 0.6, a: 0.003, d: 0.58, peak: 0.08 });
    return s.tone(o, t + 0.12, { f: 1175 * p.pitch, dur: 0.6, a: 0.003, d: 0.58, peak: 0.06 });
  },
  // Signalfeuer: Knistern + tiefer Ruf
  T25: (s, o, t, p) => {
    for (let i = 0; i < 4; i++) s.hiss(o, t + p.r() * 0.3, { type: "bandpass", f: 1800 + p.r() * 1500, q: 2, dur: 0.02, a: 0.001, d: 0.018, peak: 0.1 });
    return s.tone(s.filter("lowpass", 700, 1, o), t, { wave: "sawtooth", f: 147 * p.pitch, dur: 0.5, a: 0.08, d: 0.2, s: 0.5, r: 0.2, peak: 0.08 });
  },
  // Harpune: „Schunk“ und ein Spritzer
  T26: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1200, f2: 500, q: 1.5, dur: 0.15, a: 0.005, d: 0.14, peak: 0.2 });
    return s.tone(o, t + 0.1, { f: 400 * p.pitch, f2: 900 * p.pitch, glide: 0.05, dur: 0.08, a: 0.002, d: 0.075, peak: 0.08 });
  },
  // Torpedo: tiefes „Blubb“ mit Motor
  T27: (s, o, t, p) => {
    s.tone(o, t, { f: 110 * p.pitch, f2: 70 * p.pitch, glide: 0.2, dur: 0.3, a: 0.005, d: 0.28, peak: 0.4 });
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + 0.05 + i * 0.05, { f: (240 + i * 60) * p.pitch, f2: (500 + i * 80) * p.pitch, glide: 0.04, dur: 0.05, a: 0.003, d: 0.045, peak: 0.08 });
    return end;
  },
};

export const TOWER_IDS = Object.keys(TOWER_SHOT);

/** Grundton der Fähigkeit je Turm (Index), damit jede anders klingt. */
function towerPitch(i: number): number {
  return 220 * Math.pow(2, ((i * 5) % 12) / 12);
}

const TOWERS: Record<string, SfxDef> = {};
TOWER_IDS.forEach((id, i) => {
  TOWERS[`turm_${id}`] = fx(0.6, TOWER_SHOT[id], { group: `turm_${id}`, gain: 0.9 });
  // Fähigkeit Anfang: Kraft-Anstieg + dreimal der eigene Klang
  TOWERS[`faehigkeit_${id}`] = fx(1.1, (s, o, t, p) => {
    const f0 = towerPitch(i) * p.pitch;
    const lp = s.filter("lowpass", 400, 4, o);
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + 0.45);
    s.tone(lp, t, { wave: "sawtooth", f: f0, f2: f0 * 2, glide: 0.45, dur: 0.5, a: 0.02, d: 0.45, peak: 0.16 });
    let end = t;
    for (let k = 0; k < 3; k++) end = Math.max(end, TOWER_SHOT[id](s, o, t + 0.4 + k * 0.12, { ...p, pitch: p.pitch * (1 + k * 0.12) }));
    return end;
  }, { prio: PRIO.wichtig, group: "faehigkeit" });
  // Fähigkeit Ende: absinkender Ton + leiser Nachklang
  TOWERS[`faehigkeit_ende_${id}`] = fx(0.6, (s, o, t, p) => {
    const f0 = towerPitch(i) * 2 * p.pitch;
    s.tone(o, t, { wave: "triangle", f: f0, f2: f0 / 2, glide: 0.4, dur: 0.45, a: 0.01, d: 0.44, peak: 0.12 });
    return s.tone(o, t + 0.1, { f: f0 * 1.5, dur: 0.4, a: 0.002, d: 0.38, peak: 0.04 });
  }, { group: "faehigkeit" });
});

Object.assign(TOWERS, {
  // Platzieren: Plumps + Staub
  turm_setzen: fx(0.4, (s, o, t, p) => {
    s.tone(o, t, { f: 170 * p.pitch, f2: 70 * p.pitch, glide: 0.1, dur: 0.2, a: 0.002, d: 0.18, peak: 0.55 });
    return s.hiss(o, t + 0.02, { type: "lowpass", f: 1800, f2: 500, q: 0.6, dur: 0.3, a: 0.02, d: 0.28, peak: 0.15 });
  }, { prio: PRIO.wichtig, group: "turm_setzen" }),
  // Upgrade: steigende Töne je Stufe (1–5), Stufe 5 mit Fanfare
  turm_upgrade: fx(1.2, (s, o, t, p) => {
    const n = Math.max(1, Math.min(5, Math.round(p.param)));
    const base = 392 * p.pitch;
    let end = t;
    for (let i = 0; i < n; i++) end = s.tone(o, t + i * 0.07, { wave: "triangle", f: base * PENTA[i * 2], dur: 0.16, a: 0.002, d: 0.15, peak: 0.2 });
    if (n >= 5) {
      for (const k of [2, 5 / 2, 3, 4]) end = s.tone(s.filter("lowpass", 2600, 0.8, o), t + 0.4, { wave: "sawtooth", f: base * k, dur: 0.6, a: 0.02, d: 0.2, s: 0.6, r: 0.35, peak: 0.05 });
      s.hiss(o, t + 0.4, { type: "highpass", f: 6500, q: 0.5, dur: 0.7, a: 0.01, d: 0.6, peak: 0.05 });
    }
    return end;
  }, { prio: PRIO.wichtig, group: "turm_upgrade", exact: true }),
  turm_verkauf: fx(0.4, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1800, f2: 300, q: 1, dur: 0.25, a: 0.01, d: 0.24, peak: 0.16 });
    return s.tone(o, t + 0.15, { f: 240 * p.pitch, dur: 0.12, a: 0.001, d: 0.11, peak: 0.25 });
  }, { prio: PRIO.wichtig }),
  turm_betaeubt: fx(0.5, (s, o, t, p) => {
    const lp = s.filter("lowpass", 1500, 3, o);
    return s.tone(lp, t, { wave: "sawtooth", f: 220 * p.pitch, f2: 70 * p.pitch, glide: 0.4, dur: 0.45, a: 0.005, d: 0.44, peak: 0.2 });
  }, { group: "turm_betaeubt" }),
  turm_schutz: fx(0.3, (s, o, t, p) => s.fm(o, t, { f: 880 * p.pitch, ratio: 2, index: 1, dur: 0.25, a: 0.002, d: 0.24, peak: 0.12 }), { group: "turm_betaeubt" }),
  turm_uebernehmen: fx(0.5, (s, o, t, p) => {
    s.tone(o, t, { f: 660 * p.pitch, dur: 0.2, a: 0.002, d: 0.19, peak: 0.14 });
    return s.tone(o, t + 0.1, { f: 880 * p.pitch, dur: 0.3, a: 0.002, d: 0.28, peak: 0.14 });
  }),
  kerne_senden: fx(0.5, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 4; i++) end = s.fm(o, t + i * 0.06, { f: 1600 * PENTA[i] * p.pitch, ratio: 2.4, index: 1.2, dur: 0.15, a: 0.001, d: 0.14, peak: 0.08 });
    return end;
  }, { center: true }),
});

// ---------------------------------------------------------------- Gegner

const HULL: Fn[] = [
  (s, o, t, p) => {
    s.tone(o, t, { f: 950 * p.pitch, f2: 320 * p.pitch, glide: 0.05, dur: 0.06, a: 0.001, d: 0.055, peak: 0.16 });
    return s.hiss(o, t, { type: "bandpass", f: 2500 * p.pitch, q: 1.5, dur: 0.025, a: 0.001, d: 0.02, peak: 0.1 });
  },
  (s, o, t, p) => s.fm(o, t, { f: 1300 * p.pitch, ratio: 1.73, index: 1.6, dur: 0.07, a: 0.001, d: 0.065, peak: 0.1 }),
  (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1800 * p.pitch, q: 3, dur: 0.04, a: 0.001, d: 0.035, peak: 0.16 });
    return s.tone(o, t, { wave: "triangle", f: 620 * p.pitch, dur: 0.05, a: 0.001, d: 0.045, peak: 0.08 });
  },
];

const ENEMY: Record<string, SfxDef> = {
  huelle_1: fx(0.08, HULL[0], { prio: PRIO.leise, group: "huelle", gain: 0.7 }),
  huelle_2: fx(0.08, HULL[1], { prio: PRIO.leise, group: "huelle", gain: 0.7 }),
  huelle_3: fx(0.08, HULL[2], { prio: PRIO.leise, group: "huelle", gain: 0.7 }),
  // Zerstören: Pop + klappernde Zahnräder
  zerstoeren: fx(0.3, (s, o, t, p) => {
    s.tone(o, t, { f: 700 * p.pitch, f2: 180 * p.pitch, glide: 0.07, dur: 0.08, a: 0.001, d: 0.075, peak: 0.25 });
    let end = t;
    for (let i = 0; i < 4; i++) end = s.tone(o, t + 0.04 + i * 0.03, { wave: "square", f: (2100 - i * 260) * p.pitch, dur: 0.012, a: 0.0005, d: 0.01, peak: 0.06 });
    return end;
  }, { group: "zerstoeren" }),
  // Durchbruch: der Herzbaum ächzt
  durchbruch: fx(0.7, (s, o, t, p) => {
    const lp = s.filter("lowpass", 700, 1.5, o);
    s.tone(lp, t, { wave: "sawtooth", f: 185 * p.pitch, f2: 95 * p.pitch, glide: 0.55, dur: 0.6, a: 0.02, d: 0.58, peak: 0.3 });
    s.tone(lp, t, { wave: "sawtooth", f: 196 * p.pitch, f2: 101 * p.pitch, glide: 0.55, dur: 0.6, a: 0.02, d: 0.58, peak: 0.2 });
    return s.hiss(o, t, { type: "lowpass", f: 500, q: 0.7, dur: 0.3, a: 0.01, d: 0.28, peak: 0.2 });
  }, { prio: PRIO.top, group: "durchbruch", center: true }),
  tarn: fx(0.5, (s, o, t, p) => {
    const g = s.gain(1, o);
    const lfo = s.ctx.createOscillator();
    lfo.frequency.value = 18;
    const lg = s.gain(0.8);
    lfo.connect(lg).connect(g.gain);
    lfo.start(t); lfo.stop(t + 0.5);
    return s.tone(g, t, { f: 2900 * p.pitch, dur: 0.45, a: 0.08, d: 0.37, peak: 0.05 });
  }, { prio: PRIO.leise, group: "tarn" }),
  schild: fx(0.5, (s, o, t, p) => s.fm(o, t, { f: 330 * p.pitch, ratio: 2, index: 0.6, dur: 0.45, a: 0.08, d: 0.37, peak: 0.12 }), { group: "schild" }),
  heilung: fx(0.3, (s, o, t, p) => {
    s.tone(o, t, { f: 1320 * p.pitch, dur: 0.25, a: 0.002, d: 0.24, peak: 0.08 });
    return s.tone(o, t + 0.05, { f: 1980 * p.pitch, dur: 0.22, a: 0.002, d: 0.2, peak: 0.05 });
  }, { prio: PRIO.leise, group: "heilung" }),
  sprung: fx(0.3, (s, o, t, p) => s.tone(o, t, { wave: "triangle", f: 190 * p.pitch, f2: 520 * p.pitch, glide: 0.12, dur: 0.22, a: 0.004, d: 0.21, peak: 0.16 }), { group: "sprung" }),
  boss_intro: fx(2.6, (s, o, t, p) => {
    const lp = s.filter("lowpass", 500, 1, o);
    lp.frequency.setValueAtTime(250, t);
    lp.frequency.exponentialRampToValueAtTime(1400, t + 1.8);
    for (const det of [-9, 0, 9]) s.tone(lp, t, { wave: "sawtooth", f: 55 * p.pitch, detune: det, dur: 2.2, a: 0.5, d: 0.3, s: 0.8, r: 0.5, peak: 0.16 });
    for (let i = 0; i < 3; i++) s.tone(o, t + 0.2 + i * 0.45, { f: 85, f2: 50, glide: 0.25, dur: 0.5, a: 0.003, d: 0.48, peak: 0.6 });
    return s.hiss(o, t, { type: "bandpass", f: 300, f2: 3000, q: 1, dur: 2.2, a: 1.6, d: 0.5, peak: 0.1 });
  }, { prio: PRIO.top, duck: true, center: true, exact: true }),
  phasenwechsel: fx(1.4, (s, o, t, p) => {
    s.fm(o, t, { f: 98 * p.pitch, ratio: 1.4, index: 3, index2: 0.2, dur: 1.3, a: 0.003, d: 1.28, peak: 0.25 });
    return s.tone(s.filter("lowpass", 2000, 2, o), t, { wave: "sawtooth", f: 400, f2: 1400, glide: 0.5, dur: 0.6, a: 0.05, d: 0.55, peak: 0.08 });
  }, { prio: PRIO.top, center: true }),
  boss_tod: fx(2.4, (s, o, t, p) => {
    s.tone(o, t, { f: 120 * p.pitch, f2: 28, glide: 1.2, dur: 1.4, a: 0.003, d: 1.38, peak: 0.8 });
    s.hiss(o, t, { type: "lowpass", f: 2400, f2: 150, q: 0.7, dur: 1.8, a: 0.003, d: 1.78, peak: 0.45 });
    let end = t;
    for (let i = 0; i < 10; i++) end = s.tone(o, t + 0.3 + i * 0.09 + p.r() * 0.04, { wave: "square", f: (2400 - i * 160) * p.pitch, dur: 0.015, a: 0.0005, d: 0.013, peak: 0.07 });
    s.fm(o, t + 0.1, { f: 196, ratio: 1.4, index: 2, index2: 0.1, dur: 2, a: 0.003, d: 1.98, peak: 0.15 });
    return Math.max(end, t + 2.1);
  }, { prio: PRIO.top, center: true, exact: true }),
  // Immun-Ping: dumpfer „Tink“
  immun: fx(0.15, (s, o, t, p) => s.fm(s.filter("lowpass", 1400, 0.7, o), t, { f: 520 * p.pitch, ratio: 2.7, index: 1, dur: 0.12, a: 0.001, d: 0.115, peak: 0.16 }), { prio: PRIO.leise, group: "immun" }),
  frost: fx(0.4, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 5; i++) end = s.hiss(o, t + i * 0.04 + p.r() * 0.02, { type: "highpass", f: 5000, q: 1, dur: 0.02, a: 0.001, d: 0.018, peak: 0.08 });
    s.fm(o, t, { f: 3100 * p.pitch, ratio: 1.5, index: 0.7, dur: 0.3, a: 0.004, d: 0.29, peak: 0.05 });
    return end;
  }, { group: "frost" }),
  zersplittern: fx(0.5, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 6; i++) end = s.fm(o, t + i * 0.025, { f: (2600 + p.r() * 2200) * p.pitch, ratio: 1.41, index: 1.4, dur: 0.12, a: 0.001, d: 0.11, peak: 0.06 });
    s.hiss(o, t, { type: "highpass", f: 3500, q: 0.6, dur: 0.25, a: 0.001, d: 0.24, peak: 0.12 });
    return end;
  }, { group: "frost" }),
  rost: fx(0.5, (s, o, t, p) => s.hiss(o, t, { type: "bandpass", f: 3000 * p.pitch, q: 2, dur: 0.45, a: 0.02, d: 0.42, peak: 0.12, rate: 0.6 }), { group: "rost" }),
  stoss: fx(0.3, (s, o, t, p) => s.hiss(o, t, { type: "lowpass", f: 700 * p.pitch, f2: 250, q: 1, dur: 0.22, a: 0.03, d: 0.18, peak: 0.18 }), { group: "stoss" }),
  abgelenkt: fx(0.3, (s, o, t, p) => s.fm(o, t, { f: 2600 * p.pitch, ratio: 1.33, index: 1.2, dur: 0.25, a: 0.001, d: 0.24, peak: 0.08 }), { group: "abgelenkt" }),
  panzerwechsel: fx(0.6, (s, o, t, p) => {
    s.tone(o, t, { wave: "triangle", f: 330 * p.pitch, f2: 440 * p.pitch, glide: 0.3, dur: 0.5, a: 0.02, d: 0.48, peak: 0.12 });
    return s.tone(o, t, { wave: "triangle", f: 466 * p.pitch, f2: 622 * p.pitch, glide: 0.3, dur: 0.5, a: 0.02, d: 0.48, peak: 0.1 });
  }, { prio: PRIO.wichtig, group: "panzerwechsel" }),
  kokon: fx(0.7, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 900, f2: 300, q: 2, dur: 0.6, a: 0.3, d: 0.3, peak: 0.14 });
    return s.tone(o, t + 0.5, { f: 110 * p.pitch, f2: 60, glide: 0.1, dur: 0.15, a: 0.002, d: 0.14, peak: 0.3 });
  }, { prio: PRIO.wichtig }),
  abwurf: fx(0.3, (s, o, t, p) => {
    s.tone(o, t, { f: 140 * p.pitch, f2: 70, glide: 0.1, dur: 0.18, a: 0.002, d: 0.17, peak: 0.4 });
    return s.fm(o, t, { f: 400 * p.pitch, ratio: 2.3, index: 1.5, dur: 0.15, a: 0.001, d: 0.14, peak: 0.07 });
  }, { group: "abwurf" }),
  explosion: fx(0.6, (s, o, t, p) => {
    const k = Math.max(0.6, Math.min(1.6, p.param || 1));
    s.tone(o, t, { f: 110 * p.pitch / k, f2: 38, glide: 0.25 * k, dur: 0.35 * k, a: 0.002, d: 0.33 * k, peak: 0.45 });
    return s.hiss(o, t, { type: "lowpass", f: 2400 / k, f2: 300, q: 0.7, dur: 0.4 * k, a: 0.002, d: 0.38 * k, peak: 0.3 });
  }, { group: "explosion" }),
  grosse_explosion: fx(1.2, (s, o, t, p) => {
    s.tone(o, t, { f: 90 * p.pitch, f2: 30, glide: 0.6, dur: 0.9, a: 0.002, d: 0.88, peak: 0.7 });
    return s.hiss(o, t, { type: "lowpass", f: 3000, f2: 200, q: 0.7, dur: 1.1, a: 0.002, d: 1.08, peak: 0.4 });
  }, { prio: PRIO.wichtig, group: "grosse_explosion" }),
  einschlag: fx(0.25, (s, o, t, p) => {
    // param = Schadensart-Index: Stich, Wucht, Energie, Hitze, Frost, Säure, Explosion, Natur
    const art = Math.round(p.param);
    if (art === 2) return s.hiss(o, t, { type: "highpass", f: 4000, q: 0.7, dur: 0.08, a: 0.001, d: 0.075, peak: 0.1 });
    if (art === 4) return s.fm(o, t, { f: 2800 * p.pitch, ratio: 1.5, index: 0.6, dur: 0.15, a: 0.002, d: 0.14, peak: 0.06 });
    if (art === 3) return s.hiss(o, t, { type: "lowpass", f: 1200, q: 1, dur: 0.15, a: 0.01, d: 0.14, peak: 0.12 });
    if (art === 5) return s.tone(o, t, { f: 500 * p.pitch, f2: 900 * p.pitch, glide: 0.05, dur: 0.07, a: 0.003, d: 0.065, peak: 0.08 });
    if (art === 7) return s.hiss(o, t, { type: "bandpass", f: 1400, q: 1, dur: 0.12, a: 0.02, d: 0.1, peak: 0.08 });
    return s.tone(o, t, { f: 240 * p.pitch, f2: 120, glide: 0.08, dur: 0.12, a: 0.001, d: 0.11, peak: 0.2 });
  }, { prio: PRIO.leise, group: "einschlag" }),
  blitzbogen: fx(0.15, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = s.hiss(o, t + i * 0.02, { type: "highpass", f: 3800 * p.pitch, q: 1, dur: 0.015, a: 0.0005, d: 0.013, peak: 0.08 });
    return end;
  }, { prio: PRIO.leise, group: "blitzbogen" }),
  kreisel: fx(0.6, (s, o, t, p) => s.fm(o, t, { f: 700 * p.pitch, ratio: 2.01, index: 1.5, dur: 0.55, a: 0.05, d: 0.5, peak: 0.1 }), { prio: PRIO.wichtig }),
  zone_weg: fx(0.3, (s, o, t) => s.hiss(o, t, { type: "lowpass", f: 900, q: 0.6, dur: 0.2, a: 0.03, d: 0.17, peak: 0.08 }), { prio: PRIO.leise, group: "zone_weg" }),
  hindernis_start: fx(0.6, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + i * 0.16, { f: 330 * p.pitch, f2: 200, glide: 0.05, dur: 0.07, a: 0.001, d: 0.065, peak: 0.25 });
    return end;
  }),
  hindernis_weg: fx(0.8, (s, o, t, p) => {
    s.tone(o, t, { f: 150 * p.pitch, f2: 55, glide: 0.2, dur: 0.35, a: 0.003, d: 0.34, peak: 0.45 });
    return s.hiss(o, t + 0.05, { type: "bandpass", f: 3200, q: 0.8, dur: 0.6, a: 0.05, d: 0.55, peak: 0.12 });
  }, { prio: PRIO.wichtig }),
  kernschmelze: fx(1.4, (s, o, t, p) => {
    s.tone(o, t, { f: 80 * p.pitch, f2: 25, glide: 0.9, dur: 1.1, a: 0.002, d: 1.08, peak: 0.8 });
    return s.hiss(o, t, { type: "lowpass", f: 4000, f2: 200, q: 0.8, dur: 1.2, a: 0.002, d: 1.18, peak: 0.5 });
  }, { prio: PRIO.top }),
};

// ---------------------------------------------------------------- Umwelt (einmalig) und Meta

const WORLD: Record<string, SfxDef> = {
  portal: fx(0.8, (s, o, t, p) => {
    const lp = s.filter("bandpass", 600, 4, o);
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(2500, t + 0.35);
    lp.frequency.exponentialRampToValueAtTime(400, t + 0.7);
    s.hiss(lp, t, { type: "allpass", f: 1000, dur: 0.7, a: 0.1, d: 0.6, peak: 0.4 });
    return s.tone(o, t, { wave: "triangle", f: 300 * p.pitch, f2: 900 * p.pitch, glide: 0.3, dur: 0.6, a: 0.05, d: 0.55, peak: 0.06 });
  }, { group: "portal" }),
  kran: fx(1, (s, o, t, p) => {
    s.fm(o, t, { f: 180 * p.pitch, ratio: 2.3, index: 3, index2: 0.2, dur: 0.6, a: 0.001, d: 0.58, peak: 0.3 });
    return s.tone(s.filter("lowpass", 500, 2, o), t, { wave: "sawtooth", f: 100, dur: 0.9, a: 0.1, d: 0.3, s: 0.6, r: 0.3, peak: 0.12 });
  }, { prio: PRIO.wichtig }),
  // Leuchtturm-Dröhnen
  leuchtturm: fx(2.6, (s, o, t) => {
    const lp = s.filter("lowpass", 380, 1, o);
    for (const det of [-6, 6]) s.tone(lp, t, { wave: "sawtooth", f: 73.4, detune: det, dur: 2.2, a: 0.25, d: 0.3, s: 0.8, r: 0.4, peak: 0.25 });
    return t + 2.6;
  }, { prio: PRIO.wichtig, center: true, exact: true }),
  lava_blubb: fx(0.3, (s, o, t, p) => s.tone(o, t, { f: 70 * p.pitch, f2: 160 * p.pitch, glide: 0.1, dur: 0.2, a: 0.01, d: 0.19, peak: 0.3 }), { prio: PRIO.leise, group: "lava_blubb" }),
  dampf_zisch: fx(0.7, (s, o, t) => s.hiss(o, t, { type: "highpass", f: 3000, f2: 6000, q: 0.5, dur: 0.6, a: 0.05, d: 0.55, peak: 0.12 }), { prio: PRIO.leise, group: "dampf_zisch" }),
  donner: fx(2, (s, o, t) => {
    s.hiss(o, t, { type: "lowpass", f: 700, f2: 120, q: 0.7, dur: 1.8, a: 0.04, d: 1.75, peak: 0.35, rate: 0.5 });
    return s.tone(o, t, { f: 55, f2: 35, glide: 1, dur: 1.2, a: 0.05, d: 1.15, peak: 0.25 });
  }, { prio: PRIO.wichtig, center: true }),
  windboe: fx(1.6, (s, o, t) => s.hiss(o, t, { type: "bandpass", f: 400, f2: 1400, q: 1.5, dur: 1.4, a: 0.6, d: 0.8, peak: 0.18 }), { prio: PRIO.leise, center: true, group: "windboe" }),
  welle: fx(2.2, (s, o, t) => s.hiss(o, t, { type: "lowpass", f: 300, f2: 1600, q: 0.8, dur: 2, a: 1, d: 1, peak: 0.25 }), { prio: PRIO.leise, center: true, group: "welle" }),
  laterne_knistern: fx(0.3, (s, o, t, p) => s.hiss(o, t, { type: "bandpass", f: 2500 + p.r() * 1500, q: 3, dur: 0.03, a: 0.001, d: 0.028, peak: 0.06 }), { prio: PRIO.leise, group: "laterne" }),
  // Meta
  runde_start: fx(2.6, (s, o, t, p) => {
    s.fm(o, t, { f: 196 * p.pitch, ratio: 1.4, index: 2.2, index2: 0.05, dur: 2.4, a: 0.003, d: 2.38, peak: 0.3 });
    return s.tone(o, t, { f: 98 * p.pitch, dur: 2, a: 0.004, d: 1.98, peak: 0.25 });
  }, { prio: PRIO.wichtig, center: true, exact: true }),
  runde_ende: fx(0.8, (s, o, t) => {
    let end = t;
    [1, 5 / 4, 3 / 2, 2].forEach((k, i) => { end = s.tone(o, t + i * 0.09, { wave: "triangle", f: 784 * k, dur: 0.25, a: 0.002, d: 0.24, peak: 0.12 }); });
    return end;
  }, { prio: PRIO.wichtig, center: true, exact: true }),
  boss_warnung: fx(1.6, (s, o, t) => {
    let end = t;
    for (let i = 0; i < 3; i++) {
      const bp = s.filter("bandpass", 900, 2, o);
      s.tone(bp, t + i * 0.5, { wave: "square", f: 466, dur: 0.22, a: 0.01, d: 0.05, s: 0.8, r: 0.05, peak: 0.2 });
      end = s.tone(bp, t + i * 0.5 + 0.24, { wave: "square", f: 349, dur: 0.22, a: 0.01, d: 0.05, s: 0.8, r: 0.05, peak: 0.2 });
    }
    return end;
  }, { prio: PRIO.top, center: true, exact: true }),
  countdown: fx(0.1, (s, o, t, p) => s.tone(o, t, { f: p.param > 0 ? 1320 : 880, dur: 0.07, a: 0.001, d: 0.065, peak: 0.2 }), { prio: PRIO.wichtig, center: true, exact: true, group: "countdown" }),
  karte_warnung: fx(0.7, (s, o, t) => {
    s.tone(o, t, { wave: "triangle", f: 622, dur: 0.18, a: 0.01, d: 0.17, peak: 0.16 });
    return s.tone(o, t + 0.22, { wave: "triangle", f: 622, dur: 0.18, a: 0.01, d: 0.17, peak: 0.16 });
  }, { prio: PRIO.wichtig, center: true, exact: true }),
};

export const SFX: Record<string, SfxDef> = { ...UI, ...TOWERS, ...ENEMY, ...WORLD };

/**
 * Laufende Umweltklänge (Schleifen). Pegel steuert das Spiel (Kartenregel aktiv, Thema der Karte).
 * Jede Schleife baut ihre Knoten an `out` und gibt eine Stopp-Funktion zurück.
 */
export interface LoopDef { gain: number; make: (s: Synth, out: AudioNode) => () => void }

function lfo(s: Synth, rate: number, depth: number, target: AudioParam): OscillatorNode {
  const o = s.ctx.createOscillator();
  o.frequency.value = rate;
  const g = s.gain(depth);
  o.connect(g).connect(target);
  o.start();
  return o;
}

function noiseLoop(type: BiquadFilterType, f: number, q: number, rate: number, wobble: [number, number] | null): LoopDef["make"] {
  return (s, out) => {
    const b = s.bed(out, { type, f, q, rate });
    b.gain.gain.value = 1;
    const l = wobble ? lfo(s, wobble[0], wobble[1], b.filter.frequency) : null;
    return () => { b.stop(); l?.stop(s.ctx.currentTime + 1); };
  };
}

export const LOOPS: Record<string, LoopDef> = {
  regen: { gain: 0.1, make: noiseLoop("bandpass", 2800, 0.5, 1, [0.2, 300]) },
  wind: { gain: 0.08, make: noiseLoop("bandpass", 600, 1.4, 0.6, [0.13, 250]) },
  sturm: { gain: 0.14, make: noiseLoop("bandpass", 900, 1, 0.8, [0.31, 500]) },
  wasser: { gain: 0.05, make: noiseLoop("lowpass", 700, 0.7, 0.7, [0.09, 150]) },
  gezeiten: { gain: 0.1, make: noiseLoop("lowpass", 500, 0.7, 0.8, [0.07, 350]) },
  lava: { gain: 0.08, make: noiseLoop("lowpass", 220, 1.5, 0.4, [0.17, 80]) },
  dampf: { gain: 0.03, make: noiseLoop("highpass", 4500, 0.5, 1, [0.11, 1200]) },
  laterne: {
    gain: 0.025,
    make: (s, out) => {
      const lp = s.filter("lowpass", 400, 1, out);
      const o = s.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 120;
      o.connect(lp);
      o.start();
      return () => o.stop(s.ctx.currentTime + 0.5);
    },
  },
  magnetkran: {
    gain: 0.06,
    make: (s, out) => {
      const lp = s.filter("lowpass", 700, 3, out);
      const o = s.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 100;
      o.connect(lp);
      o.start();
      const l = lfo(s, 4, 250, lp.frequency);
      return () => { o.stop(s.ctx.currentTime + 0.5); l.stop(s.ctx.currentTime + 0.5); };
    },
  },
  // Laser-Gibbon: Summen, solange ein Strahl brennt
  laser: {
    gain: 0.05,
    make: (s, out) => {
      const bp = s.filter("bandpass", 1500, 3, out);
      const o = s.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 220;
      const o2 = s.ctx.createOscillator();
      o2.type = "square";
      o2.frequency.value = 331;
      o.connect(bp); o2.connect(bp);
      o.start(); o2.start();
      const l = lfo(s, 7, 400, bp.frequency);
      return () => { const t = s.ctx.currentTime + 0.3; o.stop(t); o2.stop(t); l.stop(t); };
    },
  },
  // Drohnen-Schwarm: Rotorsummen
  drohnen: {
    gain: 0.035,
    make: (s, out) => {
      const bp = s.filter("bandpass", 900, 2, out);
      const o = s.ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 180;
      o.connect(bp);
      o.start();
      const l = lfo(s, 23, 0.5, o.detune);
      return () => { const t = s.ctx.currentTime + 0.3; o.stop(t); l.stop(t); };
    },
  },
};

/** Upgrade-Klang aus towers.json („up_t01a3“): Turm, Pfad und Stufe. */
export function upgradeSound(id: string): { sfx: string; stage: number; pitch: number } | null {
  const m = /^up_t(\d\d)([abc])([1-5])$/.exec(id);
  if (!m) return null;
  const path = m[2] === "a" ? 1 : m[2] === "b" ? 9 / 8 : 5 / 4;
  return { sfx: "turm_upgrade", stage: Number(m[3]), pitch: path * Math.pow(2, ((Number(m[1]) * 2) % 7) / 24) };
}

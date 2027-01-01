// Effektkatalog (14.3): Oberfläche, Türme, Gegner, Umwelt, Meta. Jeder Klang ist eine kleine Rechenvorschrift.
import { PRIO } from "./mix";
import type { Synth } from "./synth";
import { BALLON_SFX, luftschiffLoop } from "./ballonSfx";
import { BANANEN_SFX, PENTA, marimba } from "./bananenSfx";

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
  /** Eigene Ratengrenze statt 6 je Sekunde (Platzer: 6 je 40 ms). */
  rate?: { max: number; window: number };
  /** Was über der Grenze liegt, wird gesammelt und als dieser Klang nachgereicht (param = Anzahl). */
  overflow?: string;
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
  // Gesperrt: dumpfes, trockenes „Tock“ wie auf Holz
  ui_gesperrt: ui(0.14, (s, o, t, p) => {
    const lp = s.filter("lowpass", 1100, 0.8, o);
    s.hiss(lp, t, { type: "bandpass", f: 480, q: 2, dur: 0.03, a: 0.001, d: 0.028, peak: 0.22 });
    return s.tone(lp, t, { wave: "triangle", f: 190 * p.pitch, f2: 140 * p.pitch, glide: 0.05, dur: 0.12, a: 0.001, d: 0.11, peak: 0.42 });
  }, { group: "ui_fehler" }),
  // Fähigkeit wieder bereit: zarte Glocke, zwei Teiltöne, lang ausklingend
  ui_bereit: ui(0.8, (s, o, t, p) => {
    s.tone(o, t, { f: 1174.66 * p.pitch, dur: 0.7, a: 0.002, d: 0.68, peak: 0.11 });
    s.tone(o, t, { f: 1174.66 * 2.76 * p.pitch, dur: 0.25, a: 0.001, d: 0.24, peak: 0.03 });
    return s.tone(o, t + 0.09, { f: 1760 * p.pitch, dur: 0.65, a: 0.002, d: 0.63, peak: 0.07 });
  }, { prio: PRIO.leise, group: "ui_bereit" }),
  // Kaufen: Marimba-Glissando aufwärts (vier schnelle Schläge in der Pentatonik)
  ui_kauf: ui(0.45, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 4; i++) end = marimba(s, o, t + i * 0.042, 523.25 * PENTA[i + 2] * p.pitch, 0.2 + i * 0.02, i === 3 ? 0.34 : 0.2);
    return end;
  }, { group: "ui_kauf" }),
  // Verkaufen: dasselbe Glissando abwärts, etwas tiefer
  ui_verkauf: ui(0.5, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 5; i++) end = marimba(s, o, t + i * 0.045, 392 * PENTA[6 - i] * p.pitch, 0.2 - i * 0.012, i === 4 ? 0.38 : 0.2);
    return end;
  }, { group: "ui_kauf" }),
  // Verdienen: kleiner Marimba-Ton. param = Stufe in der Serie (0–4), jede Stufe einen Pentatonik-Schritt höher.
  ui_bananen: ui(0.3, (s, o, t, p) => marimba(s, o, t, 659.25 * PENTA[Math.max(0, Math.min(6, Math.round(p.param)))] * p.pitch, 0.22, 0.26), { group: "ui_bananen" }),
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
  // Wurfpfeilaffe: „Fwip“ des Wurfpfeils
  T01: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 600 * p.pitch, f2: 2600 * p.pitch, q: 2, dur: 0.1, a: 0.005, d: 0.09, peak: 0.22 });
    return s.tone(o, t, { wave: "triangle", f: 320 * p.pitch, f2: 170 * p.pitch, glide: 0.08, dur: 0.1, a: 0.002, d: 0.09, peak: 0.12 });
  },
  // Reißnagelwerfer: helles „Tsch“
  T02: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 3200 * p.pitch, q: 0.8, dur: 0.07, a: 0.001, d: 0.065, peak: 0.22 });
    return s.tone(o, t, { f: 1800 * p.pitch, dur: 0.02, a: 0.001, d: 0.015, peak: 0.08 });
  },
  // Bumerangaffe: Flattern, das dreimal vorbeizieht
  T03: (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) end = s.hiss(o, t + i * 0.075, { type: "bandpass", f: (700 + i * 260) * p.pitch, f2: (1500 + i * 200) * p.pitch, q: 2.4, dur: 0.07, a: 0.02, d: 0.05, peak: 0.24 - i * 0.05 });
    s.tone(o, t, { wave: "triangle", f: 240 * p.pitch, f2: 380 * p.pitch, glide: 0.2, dur: 0.22, a: 0.01, d: 0.2, peak: 0.07 });
    return end;
  },
  // Biestzähmer: Knochenwurf, hohles Klackern
  T04: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 500, f2: 1300, q: 1.4, dur: 0.1, a: 0.015, d: 0.085, peak: 0.16 });
    s.tone(o, t + 0.05, { wave: "triangle", f: 760 * p.pitch, f2: 640 * p.pitch, glide: 0.03, dur: 0.07, a: 0.001, d: 0.065, peak: 0.26 });
    return s.tone(o, t + 0.12, { wave: "triangle", f: 940 * p.pitch, f2: 800 * p.pitch, glide: 0.03, dur: 0.06, a: 0.001, d: 0.055, peak: 0.16 });
  },
  // Affenpionier: Druckluftnagler, „Pft-Tack“
  T05: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 4200, f2: 1800, q: 0.9, dur: 0.07, a: 0.002, d: 0.065, peak: 0.24 });
    s.tone(o, t + 0.045, { wave: "square", f: 210 * p.pitch, f2: 120 * p.pitch, glide: 0.03, dur: 0.05, a: 0.001, d: 0.045, peak: 0.14 });
    return s.fm(o, t + 0.05, { f: 1900 * p.pitch, ratio: 1.41, index: 1.4, dur: 0.06, a: 0.001, d: 0.055, peak: 0.07 });
  },
  // Superaffe: kurzer heller Strahl, leise, weil er sehr schnell schießt
  T06: (s, o, t, p) => s.tone(o, t, { wave: "square", f: 1600 * p.pitch, f2: 700 * p.pitch, glide: 0.12, dur: 0.14, a: 0.002, d: 0.13, peak: 0.08 }),
  // Himmelswächter: Lichtspeer, Akkord mit Windhauch
  T07: (s, o, t, p) => {
    for (const k of [1, 1.5, 2.25]) s.tone(o, t, { wave: "triangle", f: 520 * k * p.pitch, f2: 780 * k * p.pitch, glide: 0.09, dur: 0.26, a: 0.004, d: 0.25, peak: 0.1 / k });
    return s.hiss(o, t, { type: "bandpass", f: 1800, f2: 5200, q: 0.8, dur: 0.22, a: 0.03, d: 0.19, peak: 0.09 });
  },
  // Hubschrauberpilot: zwei Pfeile unter Rotorschlag
  T08: (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 2; i++) {
      s.tone(o, t + i * 0.06, { f: 105 * p.pitch, f2: 70 * p.pitch, glide: 0.04, dur: 0.055, a: 0.003, d: 0.05, peak: 0.22 });
      end = s.hiss(o, t + i * 0.06, { type: "bandpass", f: 2300 * p.pitch, f2: 3400, q: 1.8, dur: 0.045, a: 0.002, d: 0.04, peak: 0.15 });
    }
    return end;
  },
  // Ballonverschrotter: Schlürfen, dann knirscht das Mahlwerk
  T09: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 260, f2: 1500, q: 3, dur: 0.24, a: 0.12, d: 0.11, peak: 0.3 });
    s.tone(o, t, { wave: "sawtooth", f: 82 * p.pitch, f2: 124 * p.pitch, glide: 0.22, dur: 0.34, a: 0.05, d: 0.28, peak: 0.08 });
    let end = t;
    for (let i = 0; i < 4; i++) end = s.hiss(o, t + 0.21 + i * 0.035, { type: "bandpass", f: 700 + p.r() * 500, q: 3, dur: 0.028, a: 0.001, d: 0.026, peak: 0.24 });
    return end;
  },
  // Affenfliegerass: Pfeilsalve im Vorbeiflug, Motor fällt ab
  T10: (s, o, t, p) => {
    const lp = s.filter("lowpass", 1100, 1.5, o);
    s.tone(lp, t, { wave: "sawtooth", f: 176 * p.pitch, f2: 118 * p.pitch, glide: 0.32, dur: 0.36, a: 0.04, d: 0.31, peak: 0.16 });
    let end = t;
    for (let i = 0; i < 5; i++) end = s.hiss(o, t + i * 0.028, { type: "highpass", f: 2600 + i * 260, q: 0.8, dur: 0.024, a: 0.001, d: 0.022, peak: 0.1 });
    return Math.max(end, t + 0.36);
  },
  // Pfeilschussschütze: ratterndes „Brrt“
  T11: (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 3; i++) {
      s.tone(o, t + i * 0.032, { wave: "square", f: 330 * p.pitch, f2: 210 * p.pitch, glide: 0.02, dur: 0.026, a: 0.001, d: 0.024, peak: 0.13 });
      end = s.hiss(o, t + i * 0.032, { type: "bandpass", f: 1500 * p.pitch, q: 1.2, dur: 0.024, a: 0.001, d: 0.022, peak: 0.2 });
    }
    return end;
  },
  // Nagelfabrik: „Klonk“ beim Auswerfen
  T12: (s, o, t, p) => {
    s.fm(o, t, { f: 260 * p.pitch, ratio: 1.6, index: 1.5, dur: 0.18, a: 0.001, d: 0.17, peak: 0.2 });
    return s.tone(o, t, { f: 120 * p.pitch, dur: 0.1, a: 0.001, d: 0.09, peak: 0.25 });
  },
  // Mörseraffe: „Thoomp“
  T13: (s, o, t, p) => {
    s.tone(o, t, { f: 160 * p.pitch, f2: 60 * p.pitch, glide: 0.12, dur: 0.3, a: 0.002, d: 0.28, peak: 0.55 });
    return s.hiss(o, t, { type: "lowpass", f: 800, f2: 200, q: 0.7, dur: 0.25, a: 0.002, d: 0.24, peak: 0.2 });
  },
  // Zaubereraffe: magischer Funke, Glöckchen steigen auf
  T14: (s, o, t, p) => {
    s.fm(o, t, { f: 620 * p.pitch, ratio: 2.76, index: 2.4, index2: 0.3, dur: 0.2, a: 0.002, d: 0.19, peak: 0.13 });
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + 0.05 + i * 0.045, { f: 1046.5 * PENTA[i + 1] * p.pitch, dur: 0.15, a: 0.001, d: 0.145, peak: 0.07 });
    return end;
  },
  // Eisaffe: kristallines Schimmern
  T15: (s, o, t, p) => {
    s.fm(o, t, { f: 2600 * p.pitch, ratio: 1.5, index: 0.8, dur: 0.3, a: 0.003, d: 0.28, peak: 0.08 });
    return s.hiss(o, t, { type: "highpass", f: 6000, q: 0.5, dur: 0.25, a: 0.01, d: 0.24, peak: 0.1 });
  },
  // Ninja-Affe: Wurfstern, „Schwing“ mit klarem Metallton
  T16: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 5200, q: 0.9, dur: 0.05, a: 0.004, d: 0.045, peak: 0.16 });
    return s.fm(o, t + 0.012, { f: 3100 * p.pitch, ratio: 1.19, index: 1.1, index2: 0.2, dur: 0.17, a: 0.001, d: 0.165, peak: 0.09 });
  },
  // Alchemist: Glasflasche klirrt, dann gluckert es
  T17: (s, o, t, p) => {
    s.fm(o, t, { f: 2300 * p.pitch, ratio: 2.4, index: 0.9, dur: 0.09, a: 0.001, d: 0.085, peak: 0.08 });
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + 0.05 + i * 0.06, { f: (300 + i * 90) * p.pitch, f2: (700 + i * 140) * p.pitch, glide: 0.05, dur: 0.06, a: 0.003, d: 0.055, peak: 0.13 });
    return end;
  },
  // Klebstoffschütze: nasses „Schplotsch“
  T18: (s, o, t, p) => {
    s.hiss(o, t, { type: "lowpass", f: 700, q: 2, dur: 0.12, a: 0.004, d: 0.11, peak: 0.25 });
    return s.tone(o, t, { f: 300 * p.pitch, f2: 110 * p.pitch, glide: 0.1, dur: 0.12, a: 0.003, d: 0.11, peak: 0.2 });
  },
  // Scharfschützenaffe: scharfer Knall
  T19: (s, o, t, p) => {
    s.hiss(o, t, { type: "highpass", f: 2000, q: 0.5, dur: 0.06, a: 0.0005, d: 0.055, peak: 0.4 });
    return s.tone(o, t, { f: 150 * p.pitch, f2: 70 * p.pitch, glide: 0.1, dur: 0.15, a: 0.001, d: 0.14, peak: 0.3 });
  },
  // Desperado: trockener Revolverschuss mit Spannhahn
  T20: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1300 * p.pitch, f2: 500, q: 0.6, dur: 0.11, a: 0.0005, d: 0.105, peak: 0.42 });
    s.tone(o, t, { wave: "triangle", f: 260 * p.pitch, f2: 95 * p.pitch, glide: 0.06, dur: 0.1, a: 0.001, d: 0.095, peak: 0.3 });
    return s.tone(o, t + 0.13, { wave: "square", f: 1450 * p.pitch, dur: 0.018, a: 0.001, d: 0.016, peak: 0.07 });
  },
  // Bombenwerfer: rundes „Plomp“ aus dem Rohr, Lunte zischt
  T21: (s, o, t, p) => {
    s.tone(o, t, { f: 210 * p.pitch, f2: 88 * p.pitch, glide: 0.07, dur: 0.2, a: 0.002, d: 0.19, peak: 0.5 });
    s.tone(o, t, { wave: "triangle", f: 430 * p.pitch, f2: 190 * p.pitch, glide: 0.05, dur: 0.09, a: 0.001, d: 0.085, peak: 0.18 });
    return s.hiss(o, t + 0.05, { type: "highpass", f: 5000, q: 0.6, dur: 0.24, a: 0.03, d: 0.2, peak: 0.05 });
  },
  // Druide: Dornen im Blätterwind mit Holzton
  T22: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 900, f2: 2600, q: 1.5, dur: 0.12, a: 0.02, d: 0.1, peak: 0.16 });
    return s.tone(o, t + 0.08, { f: 520 * p.pitch, dur: 0.12, a: 0.001, d: 0.11, peak: 0.16 });
  },
  // Meeraffe: Dreizack, Wellenrauschen mit gesungenem Ton
  T23: (s, o, t, p) => {
    s.hiss(o, t, { type: "lowpass", f: 500, f2: 1700, q: 0.8, dur: 0.26, a: 0.07, d: 0.18, peak: 0.2 });
    s.tone(o, t + 0.02, { f: 587 * p.pitch, f2: 880 * p.pitch, glide: 0.14, dur: 0.3, a: 0.04, d: 0.25, peak: 0.13 });
    return s.tone(o, t + 0.16, { f: 1320 * p.pitch, f2: 1980 * p.pitch, glide: 0.04, dur: 0.06, a: 0.003, d: 0.055, peak: 0.05 });
  },
  // Affendorf (schießt nicht): zwei Handtrommeln
  T25: (s, o, t, p) => {
    s.tone(o, t, { f: 196 * p.pitch, f2: 150 * p.pitch, glide: 0.06, dur: 0.2, a: 0.001, d: 0.19, peak: 0.38 });
    s.hiss(o, t, { type: "bandpass", f: 900, q: 1.5, dur: 0.03, a: 0.001, d: 0.028, peak: 0.14 });
    s.tone(o, t + 0.17, { f: 294 * p.pitch, f2: 236 * p.pitch, glide: 0.05, dur: 0.16, a: 0.001, d: 0.155, peak: 0.3 });
    return s.tone(o, t + 0.26, { f: 294 * p.pitch, f2: 236 * p.pitch, glide: 0.05, dur: 0.16, a: 0.001, d: 0.155, peak: 0.24 });
  },
  // Freibeuteraffe: Pfeile von Deck, dazu Holzknarren und Gischt
  T26: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1000, f2: 2200, q: 1.6, dur: 0.08, a: 0.004, d: 0.075, peak: 0.2 });
    s.fm(o, t + 0.02, { f: 170 * p.pitch, ratio: 0.51, index: 2.6, index2: 0.6, dur: 0.16, a: 0.01, d: 0.15, peak: 0.17 });
    return s.hiss(o, t + 0.1, { type: "highpass", f: 2600, q: 0.6, dur: 0.18, a: 0.05, d: 0.13, peak: 0.07 });
  },
  // Affen-U-Boot: tiefes „Blubb“ unter Wasser
  T27: (s, o, t, p) => {
    s.tone(o, t, { f: 110 * p.pitch, f2: 70 * p.pitch, glide: 0.2, dur: 0.3, a: 0.005, d: 0.28, peak: 0.4 });
    let end = t;
    for (let i = 0; i < 3; i++) end = s.tone(o, t + 0.05 + i * 0.05, { f: (240 + i * 60) * p.pitch, f2: (500 + i * 80) * p.pitch, glide: 0.04, dur: 0.05, a: 0.003, d: 0.045, peak: 0.08 });
    return end;
  },
  // Bananenplantage (schießt nicht): Blätterrascheln, dann „Plopp“ auf Holz
  T28: (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 2400, f2: 1300, q: 1.2, dur: 0.16, a: 0.03, d: 0.12, peak: 0.1 });
    s.tone(o, t + 0.1, { f: 620 * p.pitch, f2: 390 * p.pitch, glide: 0.03, dur: 0.12, a: 0.001, d: 0.11, peak: 0.34 });
    return s.tone(o, t + 0.1, { wave: "triangle", f: 1480 * p.pitch, dur: 0.05, a: 0.001, d: 0.045, peak: 0.1 });
  },
};

export const TOWER_IDS = Object.keys(TOWER_SHOT);

/** Helden: eigene Schussklänge, etwas voller als die Türme. */
const HELD_SHOT: Record<string, Fn> = {
  // Ambra: warmer Glockenton mit Funkeln
  H01: (s, o, t, p) => {
    s.tone(o, t, { wave: "triangle", f: 740 * p.pitch, f2: 988 * p.pitch, glide: 0.05, dur: 0.2, a: 0.002, d: 0.19, peak: 0.22 });
    return s.tone(o, t + 0.03, { f: 1976 * p.pitch, dur: 0.16, a: 0.002, d: 0.155, peak: 0.07 });
  },
  // Bronja: Stahlfaust auf Boden, dumpf mit kurzem Klirren
  H02: (s, o, t, p) => {
    s.tone(o, t, { f: 130 * p.pitch, f2: 48 * p.pitch, glide: 0.09, dur: 0.24, a: 0.001, d: 0.23, peak: 0.5 });
    s.hiss(o, t, { type: "lowpass", f: 1400, f2: 300, q: 0.7, dur: 0.12, a: 0.001, d: 0.115, peak: 0.2 });
    return s.tone(o, t + 0.01, { wave: "square", f: 1180 * p.pitch, dur: 0.09, a: 0.001, d: 0.085, peak: 0.035 });
  },
  // Lunis: leiser, gläserner Nachtton, der nach oben schwebt
  H03: (s, o, t, p) => {
    s.tone(o, t, { f: 523 * p.pitch, f2: 698 * p.pitch, glide: 0.16, dur: 0.3, a: 0.02, d: 0.27, peak: 0.2 });
    return s.tone(o, t + 0.05, { f: 1397 * p.pitch, dur: 0.3, a: 0.01, d: 0.28, peak: 0.06 });
  },
};
export const HELD_IDS = Object.keys(HELD_SHOT);
const SCHUSS: Record<string, Fn> = { ...TOWER_SHOT, ...HELD_SHOT };

/** Grundton der Fähigkeit je Turm (Index), damit jede anders klingt. */
function towerPitch(i: number): number {
  return 220 * Math.pow(2, ((i * 5) % 12) / 12);
}

const TOWERS: Record<string, SfxDef> = {};
[...TOWER_IDS, ...HELD_IDS].forEach((id, i) => {
  TOWERS[`turm_${id}`] = fx(0.6, SCHUSS[id], { group: `turm_${id}`, gain: 0.9 });
  // Fähigkeit Anfang: Kraft-Anstieg + dreimal der eigene Klang
  TOWERS[`faehigkeit_${id}`] = fx(1.1, (s, o, t, p) => {
    const f0 = towerPitch(i) * p.pitch;
    const lp = s.filter("lowpass", 400, 4, o);
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(4000, t + 0.45);
    s.tone(lp, t, { wave: "sawtooth", f: f0, f2: f0 * 2, glide: 0.45, dur: 0.5, a: 0.02, d: 0.45, peak: 0.16 });
    let end = t;
    for (let k = 0; k < 3; k++) end = Math.max(end, SCHUSS[id](s, o, t + 0.4 + k * 0.12, { ...p, pitch: p.pitch * (1 + k * 0.12) }));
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
  // Bananen senden: Marimba-Dreiklang aufwärts, der letzte Ton klingt aus
  kerne_senden: fx(0.6, (s, o, t, p) => {
    let end = t;
    for (let i = 0; i < 4; i++) end = marimba(s, o, t + i * 0.06, 587.33 * PENTA[i * 2 % 7] * p.pitch, 0.18, i === 3 ? 0.45 : 0.22);
    return end;
  }, { center: true }),
});

// ---------------------------------------------------------------- Gegner

const ENEMY: Record<string, SfxDef> = {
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
  panzerwechsel: fx(0.6, (s, o, t, p) => {
    s.tone(o, t, { wave: "triangle", f: 330 * p.pitch, f2: 440 * p.pitch, glide: 0.3, dur: 0.5, a: 0.02, d: 0.48, peak: 0.12 });
    return s.tone(o, t, { wave: "triangle", f: 466 * p.pitch, f2: 622 * p.pitch, glide: 0.3, dur: 0.5, a: 0.02, d: 0.48, peak: 0.1 });
  }, { prio: PRIO.wichtig, group: "panzerwechsel" }),
  seelensog: fx(0.7, (s, o, t, p) => {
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
  /** Schrottpresse: Zischen, dumpfer Schlag mit Blech, dann fährt sie brummend hoch. */
  presse: fx(1.7, (s, o, t, p) => {
    s.hiss(o, t, { type: "bandpass", f: 1800, f2: 500, q: 1.2, dur: 0.3, a: 0.01, d: 0.28, peak: 0.16 });
    s.tone(o, t + 0.33, { f: 96 * p.pitch, f2: 32, glide: 0.25, dur: 0.5, a: 0.002, d: 0.48, peak: 0.7 });
    s.fm(o, t + 0.34, { f: 410 * p.pitch, ratio: 2.76, index: 3, dur: 0.4, a: 0.001, d: 0.38, peak: 0.14 });
    return s.tone(o, t + 0.85, { f: 70 * p.pitch, f2: 120, glide: 0.7, dur: 0.75, a: 0.1, d: 0.6, peak: 0.12 });
  }, { prio: PRIO.wichtig }),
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
  countdown: fx(0.1, (s, o, t, p) => s.tone(o, t, { f: p.param > 0 ? 1320 : 880, dur: 0.07, a: 0.001, d: 0.065, peak: 0.2 }), { prio: PRIO.wichtig, center: true, exact: true, group: "countdown" }),
  karte_warnung: fx(0.7, (s, o, t) => {
    s.tone(o, t, { wave: "triangle", f: 622, dur: 0.18, a: 0.01, d: 0.17, peak: 0.16 });
    return s.tone(o, t + 0.22, { wave: "triangle", f: 622, dur: 0.18, a: 0.01, d: 0.17, peak: 0.16 });
  }, { prio: PRIO.wichtig, center: true, exact: true }),
};

export const SFX: Record<string, SfxDef> = { ...UI, ...TOWERS, ...ENEMY, ...BALLON_SFX, ...BANANEN_SFX, ...WORLD };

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
  // Luftschiffe und Bosse: Brummen mit Propellerschlag, solange einer fliegt
  luftschiff: { gain: 0.09, make: luftschiffLoop },
  // Flugzeuge und Hubschrauber: Motorsummen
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

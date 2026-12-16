// Musiktheorie für den Generator (14.4): Tonnamen, Tonleitern, Akkorde. Rein rechnerisch, ohne Web Audio.

export type ModeName =
  | "dur" | "moll" | "dorisch" | "phrygisch" | "lydisch" | "mixolydisch" | "moll_harmonisch" | "dur_penta" | "moll_penta";

/** Halbtonschritte über dem Grundton. */
export const MODES: Record<ModeName, readonly number[]> = {
  dur: [0, 2, 4, 5, 7, 9, 11],
  moll: [0, 2, 3, 5, 7, 8, 10],
  dorisch: [0, 2, 3, 5, 7, 9, 10],
  phrygisch: [0, 1, 3, 5, 7, 8, 10],
  lydisch: [0, 2, 4, 6, 7, 9, 11],
  mixolydisch: [0, 2, 4, 5, 7, 9, 10],
  moll_harmonisch: [0, 2, 3, 5, 7, 8, 11],
  dur_penta: [0, 2, 4, 7, 9],
  moll_penta: [0, 3, 5, 7, 10],
};

/** Boss-Variante (14.4): Moll-Charakter, die Terz sinkt. Modi, die schon Moll sind, bleiben. */
export const BOSS_MODE: Record<ModeName, ModeName> = {
  dur: "moll", lydisch: "dorisch", mixolydisch: "dorisch", dur_penta: "moll_penta",
  moll: "moll", dorisch: "dorisch", phrygisch: "phrygisch", moll_harmonisch: "moll_harmonisch", moll_penta: "moll_penta",
};

const PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11, H: 11 };

/** Tonklasse (0–11) aus einem Namen wie „C“, „F#“, „Bb“, „Eb“. */
export function pitchClass(name: string): number {
  const m = /^([A-H])([#b]?)/.exec(name);
  if (!m) throw new Error(`Unbekannter Ton „${name}“`);
  const base = PC[m[1]];
  return (base + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12) % 12;
}

export interface Chord {
  symbol: string;
  root: number;
  /** Halbtöne über dem Grundton (0 zuerst). */
  tones: number[];
}

/** Akkordsymbol: Dur „C“, Moll „Am“, Septakkord „B7“, große Septime „Cmaj7“, lydische Färbung „Bb(lyd)“ (übermäßige Quarte). */
export function parseChord(sym: string): Chord {
  const m = /^([A-H][#b]?)(m(?!aj))?(maj7|7)?(\(lyd\))?$/.exec(sym.trim());
  if (!m) throw new Error(`Unbekannter Akkord „${sym}“`);
  const root = pitchClass(m[1]);
  const tones = [0, m[2] ? 3 : 4, 7];
  if (m[3] === "7") tones.push(10);
  if (m[3] === "maj7") tones.push(11);
  if (m[4]) tones.push(6);
  return { symbol: sym, root, tones };
}

export function chordPcs(c: Chord): number[] {
  return c.tones.map((t) => (c.root + t) % 12);
}

/** Alle Töne der Tonleiter zwischen lo und hi (MIDI, inklusive), aufsteigend. */
export function scaleNotes(root: number, mode: ModeName, lo: number, hi: number): number[] {
  const pcs = new Set(MODES[mode].map((i) => (root + i) % 12));
  const out: number[] = [];
  for (let n = lo; n <= hi; n++) if (pcs.has(((n % 12) + 12) % 12)) out.push(n);
  return out;
}

export function inScale(pc: number, root: number, mode: ModeName): boolean {
  return MODES[mode].some((i) => (root + i) % 12 === ((pc % 12) + 12) % 12);
}

/**
 * Akkord an eine andere Tonleiter anpassen (Boss-Variante): Jeder leitereigene Ton bleibt,
 * ein fremder Ton rutscht einen Halbton nach unten (so wird aus der großen Terz die kleine).
 */
export function fitChord(c: Chord, root: number, mode: ModeName): Chord {
  const tones = c.tones.map((t) => {
    const pc = (c.root + t) % 12;
    if (inScale(pc, root, mode)) return t;
    if (inScale(pc - 1, root, mode)) return t - 1;
    if (inScale(pc + 1, root, mode)) return t + 1;
    return t;
  });
  return { symbol: c.symbol + "*", root: c.root, tones };
}

export function transposeChord(c: Chord, semis: number): Chord {
  return { symbol: c.symbol, root: (((c.root + semis) % 12) + 12) % 12, tones: c.tones.slice() };
}

export function midiToFreq(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

/** Quintfall (14.4, Phasenwechsel): eine Quinte abwärts, in den Bereich −6 … +5 Halbtöne gefaltet. */
export function fifthDown(shift: number): number {
  let s = shift - 7;
  while (s < -6) s += 12;
  while (s > 5) s -= 12;
  return s;
}

/** Tonname einer MIDI-Note (nur für Tests und Anzeigen). */
export function noteName(m: number): string {
  const n = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"][((m % 12) + 12) % 12];
  return n + (Math.floor(m / 12) - 1);
}

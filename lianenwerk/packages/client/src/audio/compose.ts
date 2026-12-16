// Musikgenerator (14.4): regelbasiert, geseedet pro Karte und Durchlauf. Liefert Noten, spielt nichts ab.
// Keine Melodie stammt aus einer Vorlage: Alles entsteht hier aus Tonleiter, Akkordfolge und Regeln.
import { Rng, hashSeed } from "@sim/rng";
import {
  BOSS_MODE, MODES, chordPcs, fitChord, parseChord, pitchClass, scaleNotes, transposeChord, type Chord, type ModeName,
} from "./theory";

export type LayerId = "bass" | "pad" | "rhythmus" | "melodie" | "arpeggio" | "spezial";
/** Reihenfolge = Einblend-Reihenfolge der Ebenen. */
export const LAYERS: readonly LayerId[] = ["bass", "pad", "rhythmus", "arpeggio", "melodie", "spezial"];
export type ArpPattern = "auf" | "ab" | "aufab" | "gebrochen" | "ostinato";

export interface SongDef {
  id: string;
  titel: string;
  /** Karte, zu der das Stück gehört (null = Menü). */
  karte: string | null;
  bpm: number;
  grundton: string;
  modus: ModeName;
  /** Je Akkord ein Takt, die Folge wiederholt sich. */
  akkorde: string[];
  instrumente: { bass: string; pad: string; melodie: string; arpeggio: string; spezial: string };
  /** Schlagzeug: Stimme → 16 Schritte („x“ laut, „o“ leise, „.“ nichts). */
  rhythmus: Record<string, string>;
  /** Basslinie über 16 Schritte: 1 Grundton, 3 Terz, 5 Quinte, 8 Oktave, - halten, . Pause. */
  bassMuster: string;
  arpeggio: { muster: ArpPattern; teilung: 8 | 16; oktave: number };
  melodie: { oktave: number; dichte: number };
  spezialDichte: number;
  /** Verzögerung der Achtel-Offbeats (Anteil eines Sechzehntels). */
  swing: number;
  stimmung: string;
  seed: number;
}

export interface NoteEv {
  layer: LayerId;
  instr: string;
  /** Sechzehntel im Takt (0–15). */
  step: number;
  /** Länge in Sechzehnteln. */
  len: number;
  midi: number;
  vel: number;
}

export type Section = "A" | "A2" | "B" | "A3";
export const SECTIONS: readonly Section[] = ["A", "A2", "B", "A3"];
export const BARS = 32;
export const STEPS = 16;

export interface Bar { index: number; section: Section; chord: Chord; notes: NoteEv[] }

/** Spielart: Boss-Variante und Verschiebung durch Quintfälle (Phasenwechsel). */
export interface Variant { boss: boolean; shift: number }
export const NORMAL: Variant = { boss: false, shift: 0 };

export interface Key { root: number; mode: ModeName }

/** Klangflächen ohne Noten (laufen als Schleife auf der Spezial-Ebene). */
export const BED_SPECIALS = ["regen", "wind", "wellen"] as const;

export function keyOf(song: SongDef, v: Variant): Key {
  return { root: (pitchClass(song.grundton) + v.shift + 120) % 12, mode: v.boss ? BOSS_MODE[song.modus] : song.modus };
}

export function bpmOf(song: SongDef, v: Variant): number {
  return song.bpm + (v.boss ? 6 : 0);
}

/** Akkord eines Takts: A-Teile spielen die Folge, der B-Teil beginnt zwei Akkorde später (Kontrast). */
export function chordAt(song: SongDef, v: Variant, bar: number): Chord {
  const list = song.akkorde;
  const sec = Math.floor(bar / 8) % 4;
  let idx = bar % list.length;
  if (sec === 2) idx = (idx + 2) % list.length;
  let c = transposeChord(parseChord(list[idx]), v.shift);
  if (v.boss) { const k = keyOf(song, v); c = fitChord(c, k.root, k.mode); }
  return c;
}

// ---------------------------------------------------------------- Melodie

interface Slot { step: number; len: number; rest: boolean }

/** Rhythmus-Bausteine je Viertel (in Sechzehnteln; negativ = Pause). */
const CELLS: { d: number[]; w: (dichte: number) => number }[] = [
  { d: [4], w: (k) => 1.25 - k },
  { d: [2, 2], w: (k) => 0.55 + k },
  { d: [3, 1], w: (k) => 0.35 + k * 0.5 },
  { d: [1, 1, 2], w: (k) => k * 0.7 },
  { d: [2, 1, 1], w: (k) => k * 0.6 },
  { d: [-2, 2], w: () => 0.35 },
  { d: [-4], w: () => 0.22 },
];

function cellsToSlots(beats: number[][]): Slot[] {
  const out: Slot[] = [];
  let s = 0;
  for (const cell of beats) for (const d of cell) { out.push({ step: s, len: Math.abs(d), rest: d < 0 }); s += Math.abs(d); }
  return out;
}

/** Erster Takt einer Phrase: vier Viertel aus Bausteinen, beginnt nie mit einer Pause. */
function openingRhythm(rng: Rng, dichte: number): Slot[] {
  const beats: number[][] = [];
  for (let b = 0; b < 4; b++) {
    const pool = b === 0 ? CELLS.filter((c) => c.d[0] > 0) : CELLS;
    beats.push(rng.weighted(pool, (c) => c.w(dichte))!.d);
  }
  return cellsToSlots(beats);
}

/** Zweiter Takt einer Phrase: zwei Viertel Bewegung, Landeton auf Zählzeit 3, Zählzeit 4 ist Luft. */
function closingRhythm(rng: Rng, dichte: number): Slot[] {
  const beats: number[][] = [];
  for (let b = 0; b < 2; b++) beats.push(rng.weighted(CELLS.filter((c) => c.d[0] > 0), (c) => c.w(dichte))!.d);
  beats.push(rng.chance(0.55) ? [4] : [2, -2]);
  beats.push([-4]);
  return cellsToSlots(beats);
}

/** Regel-Rahmen der Melodie: Tonvorrat (Leiter) und Lage. */
interface Ladder { notes: number[]; tonic: number; lo: number; hi: number }

function ladderFor(key: Key, oktave: number, lift = 0): Ladder {
  // Grundtöne ab F# eine Oktave tiefer, damit keine Karte schrill wird
  const center = 12 * (oktave + 1) + key.root - (key.root > 5 ? 12 : 0);
  // Tonvorrat etwas weiter als die Lage, damit das Motiv nie an den Rand stößt
  const notes = scaleNotes(key.root, key.mode, center - 14, center + 21);
  const tonic = notes.indexOf(center);
  const n = MODES[key.mode].length;
  return { notes, tonic, lo: Math.max(0, tonic - Math.round(n * 0.45) + lift), hi: Math.min(notes.length - 1, tonic + Math.round(n * 1.15) + lift) };
}

function pcOf(m: number): number { return ((m % 12) + 12) % 12; }

/** Nächste Stufe der Leiter, deren Ton im Akkord liegt (bei Gleichstand in Laufrichtung). */
function nearestIn(l: Ladder, d: number, pcs: number[], dir = 0): number {
  for (let k = 0; k < l.notes.length; k++) {
    const order = dir >= 0 ? [d + k, d - k] : [d - k, d + k];
    for (const x of order) if (x >= l.lo && x <= l.hi && pcs.includes(pcOf(l.notes[x]))) return x;
  }
  return Math.max(l.lo, Math.min(l.hi, d));
}

export interface MelodyNote { bar: number; step: number; len: number; deg: number; midi: number }

/** Bewegt sich von d aus: bevorzugt Schritte, selten Sprünge, nach einem Sprung Gegenbewegung. */
function walk(rng: Rng, l: Ladder, d: number, dir: number, prev: { leap: number; reps: number }): number {
  let delta: number;
  if (Math.abs(prev.leap) >= 2) delta = -Math.sign(prev.leap);
  else {
    const r = rng.next();
    if (r < 0.62) delta = dir;
    else if (r < 0.74 && prev.reps < 1) delta = 0;
    else if (r < 0.93) delta = 2 * (rng.chance(0.7) ? dir : -dir);
    else delta = rng.int(3, 4) * dir;
  }
  let next = d + delta;
  if (next > l.hi || next < l.lo) { delta = -delta; next = d + delta; }
  next = Math.max(l.lo, Math.min(l.hi, next));
  prev.leap = next - d;
  prev.reps = next === d ? prev.reps + 1 : 0;
  return next;
}

/** Ein Motiv: Rhythmus + Stufenabstände des ersten Takts. Pro Karte fest, damit es alle 8 Takte wiederkehrt. */
interface Motif { rhythm: Slot[]; steps: number[] }

/** Startstufe des Motivs: Akkordton nahe target, von dem aus das ganze Motiv in der Lage bleibt. */
function motifStart(l: Ladder, target: number, pcs: number[], steps: number[]): number {
  let c = 0, cmin = 0, cmax = 0;
  for (let i = 1; i < steps.length; i++) { c += steps[i]; cmin = Math.min(cmin, c); cmax = Math.max(cmax, c); }
  const a = l.lo - cmin, b = l.hi - cmax;
  if (a > b) return nearestIn(l, target, pcs);
  let best = Math.max(a, Math.min(b, target));
  for (let k = 0; k < l.notes.length; k++) {
    const hit = [target - k, target + k].find((x) => x >= a && x <= b && pcs.includes(pcOf(l.notes[x])));
    if (hit !== undefined) { best = hit; break; }
  }
  return best;
}

function makeMotif(rng: Rng, dichte: number): Motif {
  const rhythm = openingRhythm(rng, Math.min(1, dichte + 0.15));
  const steps: number[] = [];
  const prev = { leap: 0, reps: 0 };
  let d = 0;
  const dir = rng.chance(0.6) ? 1 : -1;
  const wide: Ladder = { notes: Array.from({ length: 40 }, (_, i) => i), tonic: 20, lo: 16, hi: 25 };
  for (const s of rhythm) if (!s.rest) { const n = walk(rng, wide, 20 + d, s.step < 8 ? dir : -dir, prev) - 20; steps.push(n - d); d = n; }
  steps[0] = 0;
  return { rhythm, steps };
}

/**
 * Melodie eines Durchlaufs (32 Takte, 4 Abschnitte à 4 Phrasen aus Frage und Antwort).
 * Motiv: pro Karte geseedet. Alle anderen Phrasen: pro Karte und Durchlauf geseedet (leichte Variation).
 */
export function melodyLine(song: SongDef, loop: number, v: Variant): MelodyNote[] {
  const key = keyOf(song, v);
  const dichte = song.melodie.dichte;
  const motif = makeMotif(new Rng(hashSeed(song.seed, "motiv")), dichte);
  const out: MelodyNote[] = [];
  // A und A'' teilen sich die Phrasen (A'' variiert die zweite Hälfte), A' und B bekommen eigene.
  const phraseSeed = (sec: number, ph: number) => hashSeed(song.seed, "phrase", loop, sec === 3 && ph < 2 ? 0 : sec, ph);
  for (let sec = 0; sec < 4; sec++) {
    const l = ladderFor(key, song.melodie.oktave, sec === 2 ? 2 : 0);
    let d = l.tonic + (sec === 2 ? 2 : 0);
    for (let ph = 0; ph < 4; ph++) {
      const rng = new Rng(phraseSeed(sec, ph));
      const bar0 = sec * 8 + ph * 2;
      const question = ph % 2 === 0;
      // Antworten wiederholen den Rhythmus ihrer Frage (Ruf und Antwort)
      const callRng = new Rng(phraseSeed(sec, ph - (question ? 0 : 1)));
      const open = ph <= 1 ? motif.rhythm : openingRhythm(callRng, dichte);
      const close = closingRhythm(rng, dichte);
      const dir0 = rng.chance(0.65) ? 1 : -1;
      const prev = { leap: 0, reps: 0 };
      for (let half = 0; half < 2; half++) {
        const bar = bar0 + half;
        const pcs = chordPcs(chordAt(song, v, bar));
        const slots = half === 0 ? open : close;
        const notes = slots.filter((s) => !s.rest);
        notes.forEach((s, i) => {
          const last = half === 1 && i === notes.length - 1;
          if (half === 0 && ph === 0) {
            // Motiv: erster Ton auf einem Akkordton nahe der Mitte, dann die festen Abstände
            d = i === 0 ? motifStart(l, l.tonic + (sec === 2 ? 2 : 0), pcs, motif.steps) : Math.max(0, Math.min(l.notes.length - 1, d + motif.steps[i]));
          } else if (half === 0 && i === 0 && ph > 0) {
            d = nearestIn(l, d + (rng.chance(0.5) ? 1 : -1), pcs);
          } else if (last) {
            // Frage endet offen (Sekunde oder Quinte), Antwort geschlossen (Grundton bzw. Akkordgrundton)
            const tonicPc = key.root;
            const open2 = [(key.root + 2) % 12, (key.root + 7) % 12].filter((p) => MODES[key.mode].some((x) => (key.root + x) % 12 === p));
            const target = question ? (open2.length ? open2 : pcs.slice(1)) : (pcs.includes(tonicPc) ? [tonicPc] : [pcs[0]]);
            d = nearestIn(l, d, target, -1);
          } else {
            d = walk(rng, l, d, s.step < 8 === (half === 0) ? dir0 : -dir0, prev);
            if (s.step % 8 === 0) d = nearestIn(l, d, pcs, Math.sign(prev.leap));
          }
          out.push({ bar, step: s.step, len: s.len, deg: d, midi: l.notes[d] });
        });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- Begleitung

function voiceChord(c: Chord, lo: number, prev: number[] | null): number[] {
  const pcs = chordPcs(c).slice(0, 4);
  const cands: number[][] = [];
  for (let inv = 0; inv < pcs.length; inv++) {
    const v: number[] = [];
    let n = lo;
    for (let k = 0; k < pcs.length; k++) {
      const pc = pcs[(inv + k) % pcs.length];
      while (pcOf(n) !== pc) n++;
      v.push(n);
      n++;
    }
    cands.push(v);
  }
  if (!prev) return cands[0];
  const cost = (v: number[]) => v.reduce((s, n, i) => s + Math.abs(n - (prev[i] ?? prev[prev.length - 1])), 0);
  return cands.reduce((a, b) => (cost(b) < cost(a) ? b : a));
}

function bassRoot(c: Chord): number {
  let r = 36 + c.root;
  if (r > 45) r -= 12;
  return r;
}

const BASS_OFF: Record<string, (c: Chord) => number> = {
  "1": () => 0, "3": (c) => c.tones[1], "5": (c) => c.tones[2], "8": () => 12,
};

function bassBar(song: SongDef, c: Chord, v: Variant): NoteEv[] {
  const pat = song.bassMuster;
  const root = bassRoot(c);
  const out: NoteEv[] = [];
  for (let s = 0; s < STEPS; s++) {
    const ch = pat[s];
    if (ch === "-" && out.length) { out[out.length - 1].len++; continue; }
    const off = BASS_OFF[ch];
    if (!off) continue;
    out.push({ layer: "bass", instr: song.instrumente.bass, step: s, len: 1, midi: root + off(c), vel: s % 4 === 0 ? 0.9 : 0.7 });
  }
  // Länge bis zum nächsten Ton (höchstens eine halbe Note)
  for (let i = 0; i < out.length; i++) {
    const nx = i + 1 < out.length ? out[i + 1].step : STEPS;
    if (out[i].len === 1) out[i].len = Math.min(8, nx - out[i].step);
  }
  if (v.boss) {
    // Boss: zusätzlicher Bass-Ostinato in Achteln (Grundton/Oktave im Wechsel)
    for (let s = 0; s < STEPS; s += 2) out.push({ layer: "bass", instr: "ostinato", step: s, len: 1, midi: root + (s % 4 === 0 ? 0 : 12), vel: 0.45 });
  }
  return out;
}

function arpBar(song: SongDef, c: Chord, sec: number): NoteEv[] {
  const a = song.arpeggio;
  // Grundton nahe der Mitte der Oktave (kein Springen zwischen den Akkorden)
  let base = 12 * (a.oktave + 1) - 5;
  while (pcOf(base) !== c.root) base++;
  const t = c.tones.map((x) => base + x);
  if (t.length < 4) t.push(base + 12);
  const orders: Record<ArpPattern, number[]> = {
    auf: [0, 1, 2, 3], ab: [3, 2, 1, 0], aufab: [0, 1, 2, 3, 2, 1], gebrochen: [0, 2, 1, 3], ostinato: [0, 2, 3, 2, 1, 2, 3, 2],
  };
  let order = orders[a.muster];
  if (sec === 2) order = order.slice().reverse();
  const n = a.teilung, len = STEPS / n;
  const out: NoteEv[] = [];
  for (let i = 0; i < n; i++) {
    const step = i * len;
    out.push({ layer: "arpeggio", instr: song.instrumente.arpeggio, step, len, midi: t[order[i % order.length]], vel: step % 4 === 0 ? 0.62 : 0.48 });
  }
  return out;
}

const SNARES = ["snare", "clap", "darbuka_tek", "handtrommel", "bongo", "holzblock", "schrott", "metall", "taiko", "pauke"];

function drumBar(song: SongDef, bar: number, rng: Rng, v: Variant): NoteEv[] {
  const out: NoteEv[] = [];
  const sec = Math.floor(bar / 8);
  for (const [voice, pat] of Object.entries(song.rhythmus)) {
    for (let s = 0; s < STEPS; s++) {
      const ch = pat[s];
      if (ch === "x" || ch === "o") out.push({ layer: "rhythmus", instr: voice, step: s, len: 1, midi: 0, vel: ch === "x" ? 0.9 : 0.5 });
      else if (sec === 2 && (voice === "hat" || voice === "shaker") && rng.chance(0.18)) out.push({ layer: "rhythmus", instr: voice, step: s, len: 1, midi: 0, vel: 0.32 });
    }
  }
  // Ende jedes Abschnitts: kleiner Auftakt auf der letzten Zählzeit
  if (bar % 8 === 7) {
    const voice = SNARES.find((x) => x in song.rhythmus) || "tom";
    for (let s = 12; s < 16; s++) if (rng.chance(0.75)) out.push({ layer: "rhythmus", instr: voice, step: s, len: 1, midi: 0, vel: 0.4 + (s - 12) * 0.1 });
  }
  if (v.boss) {
    // Boss: mehr Perkussion (Viertel-Kick, Toms, Becken alle 4 Takte)
    for (let s = 0; s < STEPS; s += 4) if (!out.some((n) => n.instr === "kick" && n.step === s)) out.push({ layer: "rhythmus", instr: "kick", step: s, len: 1, midi: 0, vel: 0.75 });
    for (const s of [6, 14]) out.push({ layer: "rhythmus", instr: "tom", step: s, len: 1, midi: 45 + (s === 6 ? 3 : 0), vel: 0.5 });
    if (bar % 4 === 0) out.push({ layer: "rhythmus", instr: "becken", step: 0, len: 1, midi: 0, vel: 0.5 });
  }
  return out;
}

function specialBar(song: SongDef, key: Key, rng: Rng): NoteEv[] {
  const kl = song.instrumente.spezial;
  if ((BED_SPECIALS as readonly string[]).includes(kl)) return [];
  const out: NoteEv[] = [];
  const pool = scaleNotes(key.root, key.mode, 79, 96);
  const n = rng.chance(song.spezialDichte) ? (rng.chance(0.3) ? 2 : 1) : 0;
  for (let i = 0; i < n; i++) out.push({ layer: "spezial", instr: kl, step: rng.int(0, 7) * 2, len: 2, midi: rng.pick(pool), vel: rng.range(0.4, 0.7) });
  return out;
}

const loopCache = new Map<string, Bar[]>();

/** Ein ganzer Durchlauf (32 Takte, alle sechs Ebenen). Gleiches Stück + Durchlauf + Variante = gleiche Noten. */
export function composeLoop(song: SongDef, loop: number, v: Variant = NORMAL): Bar[] {
  const ck = `${song.id}|${song.seed}|${loop}|${v.boss ? 1 : 0}|${v.shift}`;
  const hit = loopCache.get(ck);
  if (hit) return hit;
  const key = keyOf(song, v);
  const mel = melodyLine(song, loop, v);
  const bars: Bar[] = [];
  let pad: number[] | null = null;
  for (let b = 0; b < BARS; b++) {
    const sec = Math.floor(b / 8);
    const c = chordAt(song, v, b);
    const rng = new Rng(hashSeed(song.seed, "takt", loop, b, v.boss ? 1 : 0));
    pad = voiceChord(c, 52, pad);
    const notes: NoteEv[] = [
      ...bassBar(song, c, v),
      ...pad.map((m): NoteEv => ({ layer: "pad", instr: song.instrumente.pad, step: 0, len: STEPS, midi: m, vel: 0.42 })),
      ...drumBar(song, b, rng, v),
      ...arpBar(song, c, sec),
      ...mel.filter((m) => m.bar === b).map((m): NoteEv => ({ layer: "melodie", instr: song.instrumente.melodie, step: m.step, len: m.len, midi: m.midi, vel: m.step % 4 === 0 ? 0.78 : 0.62 })),
      ...specialBar(song, key, rng),
    ];
    bars.push({ index: b, section: SECTIONS[sec], chord: c, notes });
  }
  if (loopCache.size > 64) loopCache.clear();
  loopCache.set(ck, bars);
  return bars;
}

/** Übergang Bau ↔ Kampf (14.4): ein Takt Fill, der den Rhythmus dieses Takts ersetzt. */
export function fillBar(song: SongDef, seed: number): NoteEv[] {
  const rng = new Rng(hashSeed(song.seed, "fill", seed));
  const voice = SNARES.find((x) => x in song.rhythmus) || "snare";
  const out: NoteEv[] = [
    { layer: "rhythmus", instr: "kick", step: 0, len: 1, midi: 0, vel: 0.85 },
    { layer: "rhythmus", instr: voice, step: 4, len: 1, midi: 0, vel: 0.55 },
    { layer: "rhythmus", instr: "kick", step: 8, len: 1, midi: 0, vel: 0.6 },
  ];
  for (let s = 8; s < 16; s++) {
    if (s > 8 && rng.chance(0.15)) continue;
    out.push({ layer: "rhythmus", instr: "tom", step: s, len: 1, midi: 52 - Math.floor((s - 8) / 2) * 3, vel: 0.4 + (s - 8) * 0.07 });
  }
  return out;
}

/** Sieg- und Niederlagen-Stinger: kurz und aus Regeln (Dreiklang hinauf bzw. Mollschritte hinab). */
export function stingerNotes(kind: "sieg" | "niederlage", root: number): NoteEv[] {
  const base = 60 + root;
  if (kind === "sieg") {
    const up = [0, 4, 7, 12, 16];
    return [
      ...up.map((x, i): NoteEv => ({ layer: "melodie", instr: "glockenspiel", step: i * 2, len: 2, midi: base + x, vel: 0.6 + i * 0.06 })),
      ...up.slice(0, 4).map((x, i): NoteEv => ({ layer: "arpeggio", instr: "marimba", step: i * 2, len: 2, midi: base - 12 + x, vel: 0.55 })),
      ...[0, 4, 7, 12].map((x): NoteEv => ({ layer: "pad", instr: "pad_held", step: 10, len: 14, midi: base - 12 + x, vel: 0.5 })),
      { layer: "bass", instr: "weichbass", step: 10, len: 12, midi: base - 24, vel: 0.85 },
      { layer: "rhythmus", instr: "becken", step: 10, len: 1, midi: 0, vel: 0.55 },
    ];
  }
  const down = [7, 3, 2, 0];
  return [
    ...down.map((x, i): NoteEv => ({ layer: "melodie", instr: "vibraphon", step: i * 4, len: 4, midi: base + x, vel: 0.62 - i * 0.05 })),
    ...[0, 3, 7].map((x): NoteEv => ({ layer: "pad", instr: "pad_weit", step: 12, len: 16, midi: base - 12 + x, vel: 0.45 })),
    { layer: "bass", instr: "weichbass", step: 12, len: 14, midi: base - 24, vel: 0.8 },
  ];
}

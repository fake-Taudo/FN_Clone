// Phase 8: Ton und Musik. Theorie, Generator-Regeln (Motiv, Schritte, Pausen, Frage/Antwort), Mischregeln
// (Stimmen- und Ratengrenze, Panorama, Ebenen), Engine und Musik-Spieler mit einem Ersatz-AudioContext.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import songsFile from "../data/music.json";
import { loadContent } from "@sim/data";
import type { GameEvent } from "@sim/game";
import { readAll } from "../tools/lib/dataFiles";
import { checkMusic } from "../tools/lib/music";
import {
  BARS, LAYERS, STEPS, bpmOf, chordAt, composeLoop, fillBar, keyOf, melodyLine, stingerNotes, type SongDef,
} from "../packages/client/src/audio/compose";
import { BOSS_MODE, MODES, chordPcs, fifthDown, fitChord, inScale, parseChord, pitchClass, scaleNotes } from "../packages/client/src/audio/theory";
import {
  LAYER_THRESHOLDS, MAX_LOUD_LAYERS, MAX_VOICES, PRIO, RateLimiter, TRIM_LIMIT_DB, VoicePool, intensityTarget, layerLevels, panFor, pitchJitter,
  sfxPeakTarget, smoothIntensity, trimFor, volumeGain,
} from "../packages/client/src/audio/mix";
import { LOOP_TRIM_DB, SFX_TRIM_DB, SONG_TRIM_DB } from "../packages/client/src/audio/levels";
import { crushCurve, karplusStrong, reverbIR, softClipCurve, Synth } from "../packages/client/src/audio/synth";
import { INSTRUMENTS, INSTRUMENT_ROLES } from "../packages/client/src/audio/instruments";
import { LOOPS, SFX, TOWER_IDS, upgradeSound } from "../packages/client/src/audio/sfx";
import { AudioEngine } from "../packages/client/src/audio/engine";
import { MusicPlayer, SONGS } from "../packages/client/src/audio/music";
import { audio, music } from "../packages/client/src/audio";
import { GameAudio } from "../packages/client/src/audio/gameAudio";
import { FakeContext, asCtx } from "./fakeAudio";

const songs = (songsFile as unknown as { stuecke: SongDef[] }).stuecke;
const c = loadContent();
const MAPS = songs.filter((s) => s.karte);
const NORMAL = { boss: false, shift: 0 };

describe("Musiktheorie", () => {
  it("Töne, Akkorde und Tonleitern", () => {
    expect(pitchClass("C")).toBe(0);
    expect(pitchClass("F#")).toBe(6);
    expect(pitchClass("Bb")).toBe(10);
    expect(pitchClass("G#")).toBe(8);
    expect(parseChord("Am").tones).toEqual([0, 3, 7]);
    expect(parseChord("B7").tones).toEqual([0, 4, 7, 10]);
    expect(chordPcs(parseChord("Bb(lyd)"))).toEqual([10, 2, 5, 4]);
    expect(scaleNotes(0, "dur_penta", 60, 72)).toEqual([60, 62, 64, 67, 69, 72]);
    expect(() => parseChord("Hx")).toThrow();
  });
  it("Boss-Variante: Moll-Charakter (die große Terz sinkt), Quintfall faltet in −6 … +5", () => {
    const boss = fitChord(parseChord("C"), 0, BOSS_MODE.dur);
    expect(boss.tones).toEqual([0, 3, 7]);
    for (const m of Object.keys(MODES) as (keyof typeof MODES)[]) expect(MODES[BOSS_MODE[m]].includes(3)).toBe(true);
    expect(fifthDown(0)).toBe(5);
    expect(fifthDown(5)).toBe(-2);
    let s = 0;
    for (let i = 0; i < 12; i++) { s = fifthDown(s); expect(s).toBeGreaterThanOrEqual(-6); expect(s).toBeLessThanOrEqual(5); }
    expect(s).toBe(0); // zwölf Quintfälle schließen den Kreis
  });
});

describe("Musikdaten", () => {
  it("music.json: 20 Kartenstücke + Menü, passend zu den Karten, gültig", () => {
    const d = readAll();
    expect(MAPS.length).toBe(20);
    expect(songs.some((s) => s.id === "MENU" && s.bpm === 88 && s.grundton === "C" && s.modus === "dur")).toBe(true);
    expect(checkMusic(d.music as never, d.maps)).toEqual([]);
    // Fehler werden erkannt
    const bad = structuredClone(d.music) as { stuecke: SongDef[] };
    bad.stuecke[0].bpm += 3;
    bad.stuecke[1].instrumente.melodie = "tuba";
    bad.stuecke[2].seed = bad.stuecke[3].seed;
    const errs = checkMusic(bad, d.maps);
    expect(errs.some((e) => e.includes("BPM"))).toBe(true);
    expect(errs.some((e) => e.includes("tuba"))).toBe(true);
    expect(errs.some((e) => e.includes("Seed"))).toBe(true);
  });
  it("keine eingetippten Melodien: die Daten enthalten nur Regeln, keine Notenfolgen", () => {
    const keys = new Set<string>();
    const walk = (o: unknown) => { if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { keys.add(k); walk(v); } };
    walk(songsFile);
    for (const k of ["melodien", "noten", "notes", "melody", "thema"]) expect(keys.has(k)).toBe(false);
    for (const s of songs) for (const v of Object.values(s)) if (Array.isArray(v)) expect(v.every((x) => typeof x === "string")).toBe(true);
    // ein anderer Seed ergibt eine andere Melodie: sie stammt aus dem Generator
    const s = songs[0];
    const a = melodyLine(s, 0, NORMAL).map((n) => n.midi).join();
    const b = melodyLine({ ...s, seed: s.seed + 1 }, 0, NORMAL).map((n) => n.midi).join();
    expect(a).not.toBe(b);
  });
  it("jedes Instrument und jede Rhythmus-Stimme hat eine Klangvorschrift", () => {
    for (const list of Object.values(INSTRUMENT_ROLES)) for (const id of list) if (!["regen", "wind", "wellen"].includes(id)) expect(INSTRUMENTS[id], id).toBeTypeOf("function");
    for (const s of songs) for (const v of Object.keys(s.rhythmus)) expect(INSTRUMENTS[v], v).toBeTypeOf("function");
  });
});

describe("Musikgenerator", () => {
  it("deterministisch: gleiches Stück, Durchlauf und Variante = gleiche Noten", () => {
    for (const s of songs) {
      const a = JSON.stringify(composeLoop({ ...s }, 2, NORMAL));
      const b = JSON.stringify(composeLoop({ ...s, id: s.id + "_kopie" }, 2, NORMAL).map((x) => x));
      expect(a).toBe(b);
    }
  });
  it("32 Takte in 4 Abschnitten (A, A', B, A''), alle 6 Ebenen klingen", () => {
    for (const s of songs) {
      const bars = composeLoop(s, 0);
      expect(bars.length).toBe(BARS);
      expect(bars.map((b) => b.section).join("")).toBe("A".repeat(8) + "A2".repeat(8) + "B".repeat(8) + "A3".repeat(8));
      const layers = new Set(bars.flatMap((b) => b.notes.map((n) => n.layer)));
      const bed = ["regen", "wind", "wellen"].includes(s.instrumente.spezial);
      for (const l of LAYERS) if (!(l === "spezial" && bed)) expect(layers.has(l), `${s.id} ${l}`).toBe(true);
      for (const b of bars) for (const n of b.notes) { expect(n.step).toBeGreaterThanOrEqual(0); expect(n.step).toBeLessThan(STEPS); expect(n.len).toBeGreaterThan(0); }
    }
  });
  it("Melodie: Schritte bevorzugt, Sprünge selten, alle Töne in der Tonleiter", () => {
    for (const s of songs) {
      const k = keyOf(s, NORMAL);
      const mel = melodyLine(s, 0, NORMAL);
      let step = 0, leap = 0;
      for (let i = 1; i < mel.length; i++) { const d = Math.abs(mel[i].deg - mel[i - 1].deg); if (d <= 1) step++; if (d >= 3) leap++; }
      expect(step / (mel.length - 1), s.id).toBeGreaterThan(0.6);
      expect(leap / (mel.length - 1), s.id).toBeLessThan(0.15);
      for (const n of mel) expect(inScale(n.midi % 12, k.root, k.mode), `${s.id} ${n.midi}`).toBe(true);
      const span = Math.max(...mel.map((n) => n.midi)) - Math.min(...mel.map((n) => n.midi));
      expect(span, s.id).toBeLessThanOrEqual(24);
    }
  });
  it("Motiv alle 8 Takte, Frage/Antwort, Pausen für Luft, starke Zählzeiten auf Akkordtönen", () => {
    for (const s of songs) {
      const mel = melodyLine(s, 0, NORMAL);
      const shape = (bar: number) => {
        const ns = mel.filter((n) => n.bar === bar);
        return ns.map((n, i) => `${n.step}:${n.len}:${i ? n.deg - ns[i - 1].deg : 0}`).join(" ");
      };
      // Rhythmus und Abstände des ersten Takts kehren in jedem Abschnitt wieder (im B-Teil höher)
      for (const b of [8, 16, 24]) expect(shape(b), `${s.id} Takt ${b}`).toBe(shape(0));
      // Antwort übernimmt den Rhythmus der Frage
      const rh = (bar: number) => mel.filter((n) => n.bar === bar).map((n) => `${n.step}:${n.len}`).join(" ");
      for (const q of [0, 4, 8, 12, 16, 20, 24, 28]) expect(rh(q + 2), `${s.id} Antwort ${q + 2}`).toBe(rh(q));
      // Zweiter Takt jeder Phrase: die letzte Zählzeit ist frei
      for (let bar = 1; bar < BARS; bar += 2) for (const n of mel.filter((x) => x.bar === bar)) expect(n.step + n.len, `${s.id} Takt ${bar}`).toBeLessThanOrEqual(12);
      // Antworten enden geschlossen (Grundton oder Akkordgrundton)
      const k = keyOf(s, NORMAL);
      for (const bar of [3, 7, 11, 15, 19, 23, 27, 31]) {
        const last = mel.filter((n) => n.bar === bar).pop()!;
        const ch = chordAt(s, NORMAL, bar);
        expect([k.root, ch.root], `${s.id} Takt ${bar}`).toContain(last.midi % 12);
      }
      // Starke Zählzeiten außerhalb des Motivs liegen fast immer auf Akkordtönen
      let strong = 0, hit = 0;
      for (const n of mel) {
        if (n.bar % 8 === 0 || n.step % 8 !== 0) continue;
        strong++;
        if (chordPcs(chordAt(s, NORMAL, n.bar)).includes(n.midi % 12)) hit++;
      }
      expect(hit / strong, s.id).toBeGreaterThan(0.8);
    }
  });
  it("jede Karte hat eigene Melodien; spätere Durchläufe variieren, das Motiv bleibt", () => {
    const sig = new Set(songs.map((s) => melodyLine(s, 0, NORMAL).slice(0, 24).map((n, i, a) => (i ? n.deg - a[i - 1].deg : 0) + ":" + n.len).join(",")));
    expect(sig.size).toBe(songs.length);
    for (const s of songs) {
      const a = melodyLine(s, 0, NORMAL), b = melodyLine(s, 1, NORMAL);
      const bar0 = (m: typeof a) => m.filter((n) => n.bar === 0).map((n) => n.midi).join();
      expect(bar0(b)).toBe(bar0(a));
      expect(b.map((n) => n.midi).join()).not.toBe(a.map((n) => n.midi).join());
    }
  });
  it("Boss-Variante: +6 BPM, Moll, Bass-Ostinato, mehr Perkussion; Quintfall verschiebt die Harmonie", () => {
    for (const s of songs) {
      const boss = { boss: true, shift: 0 };
      expect(bpmOf(s, boss)).toBe(s.bpm + 6);
      const k = keyOf(s, boss);
      const bars = composeLoop(s, 0, boss);
      for (const b of bars) for (const n of b.notes) if (n.layer === "pad" || n.layer === "melodie") expect(inScale(n.midi % 12, k.root, k.mode), `${s.id} ${n.layer}`).toBe(true);
      expect(bars[0].notes.some((n) => n.instr === "ostinato")).toBe(true);
      const drums = (v: typeof boss) => composeLoop(s, 0, v).reduce((a, b) => a + b.notes.filter((n) => n.layer === "rhythmus").length, 0);
      expect(drums(boss)).toBeGreaterThan(drums({ boss: false, shift: 0 }));
      const shifted = { boss: true, shift: fifthDown(0) };
      expect((chordAt(s, shifted, 0).root - chordAt(s, boss, 0).root + 12) % 12).toBe(5);
    }
  });
  it("Fill und Stinger", () => {
    const f = fillBar(songs[0], 1);
    expect(f.every((n) => n.layer === "rhythmus" && n.step < 16)).toBe(true);
    expect(f.filter((n) => n.instr === "tom").length).toBeGreaterThanOrEqual(5);
    const win = stingerNotes("sieg", 0).filter((n) => n.layer === "melodie");
    const lose = stingerNotes("niederlage", 0).filter((n) => n.layer === "melodie");
    expect(win.map((n) => n.midi)).toEqual(win.map((n) => n.midi).slice().sort((a, b) => a - b));
    expect(lose.map((n) => n.midi)).toEqual(lose.map((n) => n.midi).slice().sort((a, b) => b - a));
  });
});

describe("Mischregeln", () => {
  it("Lautstärke-Kurve, Panorama ±0,6, Tonhöhe ±4 %", () => {
    expect(volumeGain(0)).toBe(0);
    expect(volumeGain(100)).toBe(1);
    expect(volumeGain(50)).toBeCloseTo(0.25);
    for (let v = 0; v < 100; v += 5) expect(volumeGain(v + 5)).toBeGreaterThan(volumeGain(v));
    expect(panFor(0, 32)).toBeCloseTo(-0.6);
    expect(panFor(32, 32)).toBeCloseTo(0.6);
    expect(panFor(16, 32)).toBeCloseTo(0);
    expect(panFor(99, 32)).toBe(0.6);
    expect(pitchJitter(0)).toBeCloseTo(0.96);
    expect(pitchJitter(0.9999)).toBeLessThanOrEqual(1.04);
  });
  it("höchstens 6 Auslösungen pro Klang und Sekunde, der Rest wird zusammengefasst", () => {
    const r = new RateLimiter();
    const ok = Array.from({ length: 20 }, (_, i) => r.take("pop", i * 0.01).ok).filter(Boolean).length;
    expect(ok).toBe(6);
    expect(r.take("anders", 0.2).ok).toBe(true);
    const later = r.take("pop", 1.05);
    expect(later.ok).toBe(true);
    expect(later.merged).toBe(14);
    expect(RateLimiter.boost(14)).toBeCloseTo(Math.pow(10, 4 / 20));
  });
  it("höchstens 24 Stimmen; wichtige Klänge verdrängen unwichtige, nie umgekehrt", () => {
    const p = new VoicePool();
    for (let i = 0; i < 30; i++) p.admit("huelle", PRIO.leise, i * 0.001, 5);
    expect(p.active(0.1).length).toBe(MAX_VOICES);
    const boss = p.admit("boss", PRIO.top, 0.1, 2);
    expect(boss.voice).not.toBeNull();
    expect(boss.stolen?.prio).toBe(PRIO.leise);
    expect(p.active(0.1).length).toBe(MAX_VOICES);
    const q = new VoicePool();
    for (let i = 0; i < 24; i++) q.admit("wichtig", PRIO.top, 0, 5);
    expect(q.admit("huelle", PRIO.leise, 0.1, 1).voice).toBeNull();
    expect(q.active(6).length).toBe(0);
  });
  it("Ebenen: gestaffelt nach Intensität, Bauphase halbiert Rhythmus und Melodie, höchstens 5 laut", () => {
    expect(LAYER_THRESHOLDS).toEqual({ bass: 0, pad: 0, rhythmus: 0.15, arpeggio: 0.35, melodie: 0.5, spezial: 0.7 });
    const low = layerLevels(0, "kampf");
    expect(low.bass).toBe(1); expect(low.pad).toBe(1); expect(low.rhythmus).toBe(0); expect(low.melodie).toBe(0);
    const mid = layerLevels(0.6, "kampf");
    expect(mid.melodie).toBeGreaterThan(0.9); expect(mid.spezial).toBe(0);
    const full = layerLevels(1, "kampf");
    expect(Object.values(full).filter((g) => g > 0.5).length).toBe(MAX_LOUD_LAYERS);
    const bau = layerLevels(1, "bau");
    expect(bau.rhythmus).toBeCloseTo(0.5); expect(bau.melodie).toBeCloseTo(0.5); expect(bau.bass).toBe(1);
    for (let i = 0; i <= 10; i++) expect(Object.values(layerLevels(i / 10, "kampf")).filter((g) => g > 0.5).length).toBeLessThanOrEqual(5);
  });
  it("Intensität aus Rundenfortschritt und lebenden Rostlingen, Boss mindestens 0,85, weich nachgeführt", () => {
    const base = { round: 5, rounds: 40, alive: 0, phase: "bau", boss: false };
    const a = intensityTarget(base);
    const b = intensityTarget({ ...base, phase: "kampf", alive: 12 });
    const late = intensityTarget({ ...base, round: 38, phase: "kampf", alive: 12 });
    expect(b).toBeGreaterThan(a);
    expect(late).toBeGreaterThan(b);
    expect(intensityTarget({ ...base, boss: true })).toBeGreaterThanOrEqual(0.85);
    expect(late).toBeLessThanOrEqual(1);
    let x = 0;
    for (let i = 0; i < 10; i++) x = smoothIntensity(x, 1, 0.1);
    expect(x).toBeGreaterThan(0.4);
    expect(x).toBeLessThan(0.9);
  });
});

describe("Klangbausteine", () => {
  it("Karplus-Strong klingt ab, Hall ist stereo und abklingend, Kurven bleiben in ±1", () => {
    const k = karplusStrong(8000, 220, 1, 0.995, 0.5, 3);
    const rms = (a: Float32Array, from: number, to: number) => Math.sqrt(a.slice(from, to).reduce((s, v) => s + v * v, 0) / (to - from));
    expect(rms(k, 0, 800)).toBeGreaterThan(rms(k, 7000, 7900) * 2);
    expect(Math.max(...k.map(Math.abs))).toBeCloseTo(1);
    const [l, r] = reverbIR(8000, 1, 2, 7);
    expect(l.length).toBe(8000);
    expect(l.join()).not.toBe(r.join());
    expect(rms(l, 0, 1000)).toBeGreaterThan(rms(l, 7000, 8000) * 3);
    for (const curve of [crushCurve(6), softClipCurve(2.5)]) for (const v of curve) expect(Math.abs(v)).toBeLessThanOrEqual(1);
    expect(new Set(crushCurve(6)).size).toBeLessThanOrEqual(13);
  });
  it("jedes Instrument und jeder Effekt läuft ohne Web-Audio-Fehler", () => {
    const f = new FakeContext();
    const s = new Synth(asCtx(f));
    const out = s.gain(1, asCtx(f).destination);
    for (const [id, inst] of Object.entries(INSTRUMENTS)) {
      for (const m of [36, 60, 84]) {
        const end = inst(s, out, 1, m, 0.4, 0.8);
        expect(end, id).toBeGreaterThan(1);
        expect(end, id).toBeLessThan(5);
      }
    }
    const p = { pitch: 1.03, param: 3, r: () => 0.5 };
    for (const [id, def] of Object.entries(SFX)) {
      const end = def.fn(s, out, 2, p);
      expect(Number.isFinite(end), id).toBe(true);
      expect(end - 2, id).toBeGreaterThan(0);
      expect(end - 2, id).toBeLessThan(def.dur + 1.5);
    }
    for (const [id, l] of Object.entries(LOOPS)) { const stop = l.make(s, out); expect(stop, id).toBeTypeOf("function"); stop(); }
  });
});

describe("Effektkatalog", () => {
  it("vollständig: UI, 27 Türme (Schuss, Fähigkeit Anfang/Ende), Upgrade 1–5, Gegner, Umwelt, Meta", () => {
    const need = [
      "ui_klick", "ui_hover", "ui_bestaetigen", "ui_abbrechen", "ui_fehler", "ui_kauf", "ui_verkauf", "ui_auf", "ui_zu", "ui_tab", "ui_levelup", "ui_freischaltung",
      "turm_setzen", "turm_upgrade", "turm_verkauf",
      "huelle_1", "huelle_2", "huelle_3", "zerstoeren", "durchbruch", "tarn", "schild", "heilung", "sprung", "boss_intro", "phasenwechsel", "boss_tod", "immun",
      "portal", "leuchtturm", "kran", "lava_blubb", "dampf_zisch",
      "runde_start", "runde_ende", "boss_warnung", "countdown",
    ];
    for (const id of need) expect(SFX[id], id).toBeDefined();
    for (const id of ["regen", "wind", "lava", "wasser", "dampf", "laterne", "sturm", "gezeiten", "magnetkran"]) expect(LOOPS[id], id).toBeDefined();
    expect(TOWER_IDS).toEqual(c.towers.map((t) => t.id));
    for (const t of c.towers) for (const k of [`turm_${t.id}`, `faehigkeit_${t.id}`, `faehigkeit_ende_${t.id}`]) expect(SFX[k], k).toBeDefined();
    // 405 Upgrade-Klänge aus towers.json lösen auf: Stufe = Position im Pfad
    let n = 0;
    for (const t of c.towers) for (const p of ["A", "B", "C"] as const) t.pfade[p].forEach((u, i) => { const r = upgradeSound(u.sound); expect(r?.stage, u.id).toBe(i + 1); n++; });
    expect(n).toBe(405);
    // wichtige Klänge haben Vorrang
    for (const id of ["boss_intro", "ui_levelup", "durchbruch"]) expect(SFX[id].prio).toBe(PRIO.top);
    expect(SFX.boss_intro.duck && SFX.ui_levelup.duck).toBe(true);
  });
  it("jeder im Code genannte Klang existiert", () => {
    const SRC = join(__dirname, "../packages/client/src");
    const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith(".ts") ? [p] : []; });
    const missing: string[] = [];
    for (const f of files(SRC)) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/(?:audio\.play|probe:)\s*\(?\s*"([a-z0-9_]+)"/g)) if (!SFX[m[1]]) missing.push(`${m[1]} in ${f}`);
      for (const m of src.matchAll(/audio\.loop\("([a-z_]+)"/g)) if (!LOOPS[m[1]]) missing.push(`Schleife ${m[1]} in ${f}`);
      for (const m of src.matchAll(/setLoop\("([a-z_]+)"/g)) if (!LOOPS[m[1]]) missing.push(`Schleife ${m[1]} in ${f}`);
    }
    expect(missing).toEqual([]);
  });
  it("Pegelausgleich deckt jeden Klang, jede Schleife, jedes Stück und beide Stinger ab (npm run audio:pegel)", () => {
    const same = (t: Record<string, number>, ids: string[]) => {
      expect(Object.keys(t).sort()).toEqual([...ids].sort());
      for (const [k, v] of Object.entries(t)) {
        expect(Number.isFinite(v), k).toBe(true);
        expect(v, k).toBeGreaterThanOrEqual(TRIM_LIMIT_DB.min);
        expect(v, k).toBeLessThanOrEqual(TRIM_LIMIT_DB.max);
      }
    };
    same(SFX_TRIM_DB, Object.keys(SFX));
    same(LOOP_TRIM_DB, Object.keys(LOOPS));
    same(SONG_TRIM_DB, [...SONGS.map((s) => s.id), "STINGER_sieg", "STINGER_niederlage"]);
    // Ziele: häufige Klänge leiser als seltene, wichtige
    expect(sfxPeakTarget("huelle_1", SFX.huelle_1.prio)).toBeLessThan(sfxPeakTarget("turm_T01", SFX.turm_T01.prio));
    expect(sfxPeakTarget("turm_T01", SFX.turm_T01.prio)).toBeLessThan(sfxPeakTarget("boss_intro", SFX.boss_intro.prio));
    expect(trimFor(-10, -16.3)).toBe(6.5);
    expect(trimFor(-10, -200)).toBe(TRIM_LIMIT_DB.max);
    expect(trimFor(-10, Number.NaN)).toBe(0);
  });
});

describe("Audio-Engine", () => {
  let f: FakeContext;
  let e: AudioEngine;
  beforeAll(() => { vi.useFakeTimers(); });
  afterAll(() => { vi.useRealTimers(); });
  const fresh = (sr = 8000) => { f = new FakeContext(); f.sampleRate = sr; e = new AudioEngine(); e.attach(asCtx(f), () => 0.5); f.currentTime = 1; };

  it("Signalfluss: Busse → Kompressor → Limiter → Ausgang, Musik mit Tiefpass 9 kHz und −6 dB", () => {
    fresh(44100);
    expect(e.ready).toBe(true);
    expect(f.counts.comp).toBe(2);
    expect(f.counts.convolver).toBe(1);
    const reach = FakeContext.reach(e.musicIn as never);
    expect([...reach].some((n) => n.kind === "biquad" && (n as never as { frequency: { value: number } }).frequency.value === 9000)).toBe(true);
    expect(reach.has(f.destination)).toBe(true);
    e.setVolumes({ gesamt: 100, musik: 100, effekte: 100, oberflaeche: 100, hintergrundStumm: true });
    const gains = [...reach].filter((n) => n.kind === "gain").map((n) => (n as never as { gain: { value: number } }).gain.value);
    expect(gains.some((g) => Math.abs(g - 0.5012) < 0.001)).toBe(true);
  });
  it("Ratengrenze und Stimmengrenze im laufenden Betrieb", () => {
    fresh();
    let ok = 0;
    for (let i = 0; i < 30; i++) if (e.play("huelle_1", { x: 3, width: 32 })) ok++;
    expect(ok).toBe(6);
    for (const id of Object.keys(SFX)) e.play(id, { x: 10, width: 32, param: 2 });
    expect(e.voices).toBeLessThanOrEqual(MAX_VOICES);
    expect(e.play("boss_intro")).toBe(true);
    expect(e.play("ui_levelup")).toBe(true);
    expect(e.stats.dropped).toBeGreaterThan(0);
  });
  it("fremde Türme −3 dB, Ducking −6 dB für 1,5 s", () => {
    fresh();
    e.play("turm_T01", { x: 4, width: 32 });
    const own = e.stats.lastGain;
    e.resetLimits();
    e.play("turm_T01", { x: 4, width: 32, foreign: true });
    expect(e.stats.lastGain / own).toBeCloseTo(Math.pow(10, -3 / 20), 4);
    e.duck();
    // Ducking liegt vor dem Tiefpass: das erste Ziel hinter dem Musik-Eingang
    const dg = (e.musicIn as never as { outputs: { gain: { events: [string, number, number][] } }[] }).outputs[0];
    const ev = dg.gain.events.filter((x) => x[0] === "target");
    expect(ev[0][1]).toBeCloseTo(0.501, 2);
    expect(ev[1][1]).toBe(1);
    expect(ev[1][2] - ev[0][2]).toBeCloseTo(1.5);
  });
  it("Hintergrund: stumm und angehalten, danach sanft zurück; ohne Einstellung läuft der Ton weiter", async () => {
    fresh();
    e.setVolumes({ gesamt: 80, musik: 70, effekte: 80, oberflaeche: 70, hintergrundStumm: true });
    const g = globalThis as unknown as { document?: { hidden: boolean } };
    g.document = { hidden: true };
    e.visibility(true);
    vi.advanceTimersByTime(300);
    expect(f.state).toBe("suspended");
    g.document.hidden = false;
    e.visibility(false);
    await Promise.resolve(); await Promise.resolve();
    expect(f.state).toBe("running");
    fresh();
    e.setVolumes({ gesamt: 80, musik: 70, effekte: 80, oberflaeche: 70, hintergrundStumm: false });
    g.document.hidden = true;
    e.visibility(true);
    vi.advanceTimersByTime(300);
    expect(f.state).toBe("running");
    delete g.document;
  });
});

describe("Musik-Spieler", () => {
  beforeAll(() => { vi.useFakeTimers(); });
  afterAll(() => { vi.useRealTimers(); });

  it("plant Takte voraus, blendet Ebenen nach Intensität, Fill beim Wechsel Bau ↔ Kampf, Boss und Quintfall", () => {
    const f = new FakeContext();
    const e = new AudioEngine();
    e.attach(asCtx(f), () => 0.5);
    const m = new MusicPlayer(e);
    m.play("M07");
    expect(m.current).toBe("M07");
    const run = (sec: number) => { for (let t = 0; t < sec; t += 0.06) { f.currentTime += 0.06; vi.advanceTimersByTime(60); } };
    run(1);
    const startsBefore = f.starts.length;
    expect(startsBefore).toBeGreaterThan(20);
    m.setGame({ mode: "bau", intensity: 0.2, boss: false });
    run(4);
    m.setGame({ mode: "kampf", intensity: 0.9, boss: false });
    run(8);
    expect(m.modeNow).toBe("kampf");
    expect(m.intensityNow).toBeGreaterThan(0.6);
    m.setGame({ mode: "kampf", intensity: 0.9, boss: true });
    run(3);
    expect(m.variant?.boss).toBe(true);
    m.bossPhase();
    run(3);
    expect(m.variant?.shift).toBe(5);
    m.setGame({ mode: "kampf", intensity: 0.9, boss: false });
    run(3);
    expect(m.variant).toEqual({ boss: false, shift: 0 });
    m.stinger("sieg", null);
    expect(m.current).toBeNull();
    run(1);
    m.stop();
  });
  it("alle 21 Stücke spielen ohne Fehler an", () => {
    const f = new FakeContext();
    const e = new AudioEngine();
    e.attach(asCtx(f), () => 0.5);
    const m = new MusicPlayer(e);
    for (const s of SONGS) {
      m.play(s.id, 0.1);
      for (let t = 0; t < 3; t += 0.06) { f.currentTime += 0.06; vi.advanceTimersByTime(60); }
      expect(m.current).toBe(s.id);
    }
    m.stop();
    expect(f.starts.length).toBeGreaterThan(500);
  });
});

describe("Ton einer Partie", () => {
  beforeAll(() => { vi.useFakeTimers(); });
  afterAll(() => { music.stop(); vi.useRealTimers(); });

  it("jedes klingende Spielereignis erzeugt einen Klang", () => {
    const f = new FakeContext();
    audio.attach(asCtx(f), () => 0.3);
    f.currentTime = 1;
    const map = c.maps.find((m) => m.id === "M19")!;
    const ga = new GameAudio({ map, content: c, me: "p1", coop: true });
    const tw = { id: 7, typ: "T05", x: 5, y: 5, owner: "p2", support: false } as never;
    const towers = new Map([[7, tw]]);
    const unit = c.enemies[3].id;
    const boss = c.bosses[0].id;
    const evs: GameEvent[] = [
      { k: "pop", id: 1, unit, next: null, x: 3, y: 3, kerne: 1, owner: "p1" }, { k: "kill", id: 1, unit, x: 3, y: 3 }, { k: "leak", id: 2, unit, leben: 1 },
      { k: "immun", id: 3, x: 1, y: 1, art: "frost" }, { k: "shield", id: 3, x: 1, y: 1 }, { k: "heal", id: 3, x: 1, y: 1 }, { k: "freeze", id: 3, x: 1, y: 1 },
      { k: "shatter", id: 3, x: 1, y: 1, tower: 7 }, { k: "rust", id: 3, x: 1, y: 1 }, { k: "push", id: 3, x: 1, y: 1, weite: 1 }, { k: "jump", id: 3, x: 1, y: 1 },
      { k: "deflect", id: 3, x: 1, y: 1 }, { k: "immunWechsel", id: 3, x: 1, y: 1, art: "hitze" }, { k: "kokon", id: 3, x: 1, y: 1 }, { k: "drop", id: 3, unit, x: 1, y: 1, n: 2 },
      { k: "phase", id: 9, unit: boss, phase: 2, name: "Zorn", x: 1, y: 1 }, { k: "bossIn", id: 9, unit: boss }, { k: "bossDown", id: 9, unit: boss, x: 1, y: 1 },
      { k: "kernschmelze", x: 1, y: 1, r: 2 }, { k: "stun", tower: 7, dauer: 1, cause: "x", from: 3 }, { k: "stunBlocked", tower: 7 }, { k: "shot", tower: 7, angle: 0 },
      { k: "arcs", tower: 7, art: "energie", pts: [] }, { k: "pulse", tower: 7, r: 1, art: "frost", x: 2, y: 2 }, { k: "boom", x: 2, y: 2, r: 1.5, art: "explosion" },
      { k: "blast", tower: 7, x: 2, y: 2, r: 3, art: "explosion" }, { k: "kreisel", tower: 7, n: 3, r: 2, dauer: 4 }, { k: "zoneGone", x: 1, y: 1 },
      { k: "place", tower: 8, typ: "T01", x: 1, y: 1, owner: "p1" }, { k: "upgrade", tower: 7, path: "B", stufe: 5 }, { k: "sell", tower: 7, typ: "T05", x: 5, y: 5, kerne: 50, owner: "p1" },
      { k: "ability", tower: 7, name: "Gewitterfront", x: 5, y: 5 }, { k: "clearStart", obstacle: map.hindernisse[0].id }, { k: "cleared", obstacle: map.hindernisse[0].id },
      { k: "roundStart", round: 3 }, { k: "roundEnd", round: 3, heal: 0 }, { k: "portal", id: 3, x: 1, y: 1, x2: 2, y2: 2 }, { k: "kran", id: 3, x: 1, y: 1 },
      { k: "karte", typ: "leuchtturm", state: 2 }, { k: "transfer", from: "p2", to: "p1", n: 50 }, { k: "adopt", tower: 7, owner: "p1" },
    ];
    for (const ev of evs) {
      audio.resetLimits();
      const before = audio.stats.played;
      ga.event(ev, towers, towers);
      expect(audio.stats.played, ev.k).toBeGreaterThan(before);
      f.currentTime += 0.5;
    }
    ga.dispose();
  });
});

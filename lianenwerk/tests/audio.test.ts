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
import { HELD_IDS, LOOPS, SFX, TOWER_IDS, upgradeSound } from "../packages/client/src/audio/sfx";
import { AudioEngine } from "../packages/client/src/audio/engine";
import { MusicPlayer, SONGS } from "../packages/client/src/audio/music";
import { audio, music } from "../packages/client/src/audio";
import { GameAudio } from "../packages/client/src/audio/gameAudio";
import {
  ABPRALL_ARTEN, ABPRALL_TURM_SEC, MATERIAL_KLANG, PLATZ_FALL, PLATZ_FALL_SEC, PLATZ_JITTER, PLATZ_TOENE, abprallParam, platzTon,
} from "../packages/client/src/audio/ballonSfx";
import { POP_VOICES, POP_WINDOW } from "../packages/client/src/audio/mix";
import { EF, EN_STRIDE } from "@sim/snapshot";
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
  it("vollständig: UI, 28 Türme und 3 Helden (Schuss, Fähigkeit Anfang/Ende), Upgrade 1–5, Gegner, Umwelt, Meta", () => {
    const need = [
      "ui_klick", "ui_hover", "ui_bestaetigen", "ui_abbrechen", "ui_fehler", "ui_kauf", "ui_verkauf", "ui_auf", "ui_zu", "ui_tab", "ui_levelup", "ui_freischaltung",
      "turm_setzen", "turm_upgrade", "turm_verkauf",
      "platzen_1", "platzen_2", "platzen_3", "knattern", "letzte_schicht", "abprallen", "landung", "durchbruch", "tarn", "schirm_auf", "flicken", "sprung", "koeder", "flieger_wind",
      "zeppelin_horn", "zeppelin_tod", "luftschiff_intro", "luftschiff_phase", "luftschiff_tod",
      "portal", "leuchtturm", "kran", "lava_blubb", "dampf_zisch",
      "runde_start", "runde_ende", "countdown",
    ];
    for (const id of need) expect(SFX[id], id).toBeDefined();
    for (const id of ["regen", "wind", "lava", "wasser", "dampf", "laterne", "sturm", "gezeiten", "magnetkran", "zeppelin"]) expect(LOOPS[id], id).toBeDefined();
    expect(TOWER_IDS).toEqual(c.towers.map((t) => t.id));
    expect(HELD_IDS).toEqual(c.helden.map((t) => t.id));
    for (const t of [...c.towers, ...c.helden]) for (const k of [`turm_${t.id}`, `faehigkeit_${t.id}`, `faehigkeit_ende_${t.id}`]) expect(SFX[k], k).toBeDefined();
    // 420 Upgrade-Klänge aus towers.json lösen auf: Stufe = Position im Pfad
    let n = 0;
    for (const t of c.towers) for (const p of ["A", "B", "C"] as const) t.pfade[p].forEach((u, i) => { const r = upgradeSound(u.sound); expect(r?.stage, u.id).toBe(i + 1); n++; });
    expect(n).toBe(420);
    // wichtige Klänge haben Vorrang
    for (const id of ["luftschiff_intro", "ui_levelup", "durchbruch"]) expect(SFX[id].prio).toBe(PRIO.top);
    expect(SFX.luftschiff_intro.duck && SFX.ui_levelup.duck).toBe(true);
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
    expect(sfxPeakTarget("platzen_1", SFX.platzen_1.prio)).toBeLessThan(sfxPeakTarget("turm_T01", SFX.turm_T01.prio));
    expect(sfxPeakTarget("knattern", SFX.knattern.prio)).toBeLessThan(sfxPeakTarget("platzen_1", SFX.platzen_1.prio));
    expect(sfxPeakTarget("turm_T01", SFX.turm_T01.prio)).toBeLessThan(sfxPeakTarget("luftschiff_intro", SFX.luftschiff_intro.prio));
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
    for (let i = 0; i < 30; i++) if (e.play("einschlag", { x: 3, width: 32 })) ok++;
    expect(ok).toBe(6);
    for (const id of Object.keys(SFX)) e.play(id, { x: 10, width: 32, param: 2 });
    expect(e.voices).toBeLessThanOrEqual(MAX_VOICES);
    expect(e.play("luftschiff_intro")).toBe(true);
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


describe("Klang der Ballons (Ballon-Umbau, Kapitel 6)", () => {
  beforeAll(() => { vi.useFakeTimers(); });
  afterAll(() => { music.stop(); vi.useRealTimers(); });
  const D_MOLL_PENTA = new Set([2, 5, 7, 9, 0]); // D F G A C
  const pc = (hz: number) => ((Math.round(12 * Math.log2(hz / 440)) % 12) + 12 + 9) % 12;

  it("Platz-Tonhöhe: Güteklasse 1–8 steigt auf der D-Moll-Pentatonik, ±2 % Zufall", () => {
    expect(PLATZ_TOENE.length).toBe(8);
    for (let i = 1; i < 8; i++) expect(PLATZ_TOENE[i]).toBeGreaterThan(PLATZ_TOENE[i - 1]);
    for (const f of PLATZ_TOENE) {
      expect(D_MOLL_PENTA.has(pc(f)), String(f)).toBe(true);
      // 180–420 Hz; acht Pentatonik-Stufen reichen knapp darüber hinaus (höchstens 5 %)
      expect(f).toBeGreaterThan(180 * 0.95);
      expect(f).toBeLessThan(420 * 1.05);
    }
    expect(platzTon(0)).toBe(PLATZ_TOENE[0]);
    expect(platzTon(99)).toBe(PLATZ_TOENE[7]);
    expect(PLATZ_JITTER).toBe(0.02);
    // jede Klasse der Daten hat einen Ton
    for (const e of c.enemies) expect(e.klang?.klasse, e.id).toBeGreaterThanOrEqual(1);
  });

  it("ein Platzer hat drei Teile: Anschlag (Bandfilter 1,5–4 kHz, 3–8 ms), fallender Körper, Fetzen (20 ms)", () => {
    for (const id of ["platzen_1", "platzen_2", "platzen_3"]) {
      for (const k of [1, 4, 8]) {
        const f = new FakeContext();
        f.sampleRate = 44100;
        const made: { kind: string; node: never }[] = [];
        for (const m of ["createOscillator", "createBufferSource"] as const) {
          const orig = f[m].bind(f);
          (f as never as Record<string, () => unknown>)[m] = () => { const n = orig(); made.push({ kind: m, node: n as never }); return n; };
        }
        const out = f.createGain();
        const end = SFX[id].fn(new Synth(asCtx(f)), out as never, 0.1, { pitch: 1, param: k, r: () => 0.5 });
        expect(end - 0.1, id).toBeLessThan(0.09);
        const noise = made.filter((m) => m.kind === "createBufferSource").map((m) => m.node as never as { outputs: { type: string; frequency: { value: number } }[] });
        expect(noise.length, id).toBe(2);
        const [hit, shred] = noise.map((n) => n.outputs[0]);
        expect(hit.type).toBe("bandpass");
        expect(hit.frequency.value).toBeGreaterThanOrEqual(1500);
        expect(hit.frequency.value).toBeLessThanOrEqual(4000);
        expect(shred.type).toBe("highpass");
        const env = (n: unknown) => ((n as { outputs: { outputs: { gain: { events: [string, number, number][] } }[] }[] }).outputs[0].outputs[0].gain.events);
        const len = (ev: [string, number, number][]) => ev.filter((x) => x[0] === "exp")[1][2] - ev[0][2];
        expect(len(env(noise[0]))).toBeGreaterThanOrEqual(0.003);
        expect(len(env(noise[0]))).toBeLessThanOrEqual(0.008);
        expect(len(env(noise[1]))).toBeCloseTo(0.02, 3);
        const body = made.find((m) => m.kind === "createOscillator")!.node as never as { frequency: { events: [string, number, number][] } };
        const [set, ramp] = body.frequency.events;
        expect(set[1]).toBeCloseTo(platzTon(k), 3);
        expect(ramp[0]).toBe("exp");
        expect(ramp[1] / set[1]).toBeCloseTo(1 - PLATZ_FALL, 3);
        expect(ramp[2] - set[2]).toBeCloseTo(PLATZ_FALL_SEC, 3);
      }
    }
  });

  it("Klang-Test: 1000 Platzer in einer Sekunde erzeugen höchstens die erlaubte Zahl gleichzeitiger Stimmen", () => {
    const f = new FakeContext();
    const e = new AudioEngine();
    e.attach(asCtx(f), () => 0.5);
    const kn = vi.spyOn(SFX.knattern, "fn");
    const starts: number[] = [];
    let maxPop = 0, maxAll = 0;
    for (let i = 0; i < 1100; i++) {
      f.currentTime = 1 + i / 1000;
      if (i < 1000 && e.play(`platzen_${(i % 3) + 1}`, { x: (i * 7) % 32, width: 32, param: (i % 8) + 1 })) starts.push(f.currentTime);
      maxPop = Math.max(maxPop, e.voicesOf("platzen"));
      maxAll = Math.max(maxAll, e.voices);
      vi.advanceTimersByTime(1);
    }
    // höchstens 6 neue Platz-Stimmen in jedem 40-ms-Fenster
    for (const t0 of starts) expect(starts.filter((t) => t >= t0 && t < t0 + POP_WINDOW - 1e-6).length).toBeLessThanOrEqual(POP_VOICES);
    expect(starts.length).toBeLessThanOrEqual(Math.ceil(1 / POP_WINDOW) * POP_VOICES + POP_VOICES);
    expect(starts.length).toBeGreaterThan(100);
    // gleichzeitig: ein Platzer klingt < 90 ms, also höchstens drei Fenster voll; insgesamt nie mehr als 24
    expect(maxPop).toBeLessThanOrEqual(POP_VOICES * Math.ceil(0.09 / POP_WINDOW));
    expect(maxAll).toBeLessThanOrEqual(MAX_VOICES);
    // nichts geht verloren: der Rest wird zum Knattern mit Dichte nach Anzahl
    expect(kn).toHaveBeenCalled();
    expect(starts.length + e.stats.merged).toBe(1000);
    const dens = kn.mock.calls.map((a) => a[3].param);
    expect(Math.max(...dens)).toBeGreaterThan(POP_VOICES);
    kn.mockRestore();
  });

  it("Abprallen klingt nach Material, höchstens einmal je 120 ms und Turm", () => {
    // jedes Material der Daten hat einen Abprall-Klang, die sechs Arten sind verschieden
    for (const e of c.enemies) if (e.klang?.material) expect(MATERIAL_KLANG[e.klang.material], e.id).toBeDefined();
    expect(new Set(ABPRALL_ARTEN).size).toBe(6);
    expect(abprallParam(undefined)).toBe(ABPRALL_ARTEN.indexOf("gummi"));
    expect(abprallParam(undefined, "boss")).toBe(ABPRALL_ARTEN.indexOf("stahl"));
    expect(abprallParam("polster")).toBe(ABPRALL_ARTEN.indexOf("polster"));
    const f = new FakeContext();
    audio.attach(asCtx(f), () => 0.3);
    audio.resetLimits();
    f.currentTime = 1;
    const map = c.maps.find((m) => m.id === "M19")!;
    const ga = new GameAudio({ map, content: c, me: "p1", coop: false });
    const tower = (id: number, x: number) => ({ id, typ: "T01", x, y: 5, owner: "p1", support: false, range: 3, aura: 0 }) as never;
    const towers = new Map([[1, tower(1, 5)], [2, tower(2, 20)]]);
    const spy = vi.spyOn(SFX.abprallen, "fn");
    // das Zustandsbild verrät Typ und Material: R13 Polster
    const snap = (rows: number[][], boss: unknown = null) => {
      const en = new Float32Array(rows.length * EN_STRIDE);
      rows.forEach((r, i) => r.forEach((v, j) => (en[i * EN_STRIDE + j] = v)));
      return { tw: new Float32Array(0), twN: 0, en, enN: rows.length, bmN: 0, dr: new Float32Array(0), drN: 0,
        hud: { phase: "kampf", boss, autoStart: false, autoStartT: 0, round: 5, rounds: 40, enemies: rows.length } } as never;
    };
    ga.frame(snap([[11, c.unitIndex.get("R13")!, 5.5, 5, 0, 0, 1]]), towers, 0.016);
    const hit = (id: number, x: number) => ga.event({ k: "immun", id, x, y: 5, art: "stich" }, towers, towers);
    hit(11, 5.5);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy.mock.calls[0][3].param).toBe(ABPRALL_ARTEN.indexOf("polster"));
    f.currentTime += ABPRALL_TURM_SEC * 0.5;
    hit(11, 5.5);
    expect(spy).toHaveBeenCalledTimes(1); // derselbe Turm: gedrosselt
    hit(12, 20.5);
    expect(spy).toHaveBeenCalledTimes(2); // anderer Turm: klingt
    expect(spy.mock.calls[1][3].param).toBe(ABPRALL_ARTEN.indexOf("gummi"));
    f.currentTime += ABPRALL_TURM_SEC;
    hit(11, 5.5);
    expect(spy).toHaveBeenCalledTimes(3);
    spy.mockRestore();
    ga.dispose();
  });

  it("Plantage: Serie steigt bis fünf Stufen, Pause setzt zurück, Goldglocke, Markt-Kasse, Reife, Sack und Bank", () => {
    const f = new FakeContext();
    audio.attach(asCtx(f), () => 0.3);
    f.currentTime = 1;
    const map = c.maps.find((m) => m.id === "M01")!;
    const ga = new GameAudio({ map, content: c, me: "p1", coop: true });
    const none = new Map();
    const leer = { tw: new Float32Array(0), twN: 0, en: new Float32Array(0), enN: 0, bmN: 0, dr: new Float32Array(0), drN: 0,
      hud: { phase: "kampf", boss: null, autoStart: false, autoStartT: 0, round: 5, rounds: 40, enemies: 0 } } as never;
    const mitgehoert = (ids: string[], tu: () => void) => {
      audio.resetLimits();
      const sp = ids.map((id) => vi.spyOn(SFX[id], "fn"));
      tu();
      const n = sp.map((x) => x.mock.calls.map((a) => a[3].param));
      for (const x of sp) x.mockRestore();
      f.currentTime += 0.5;
      return n;
    };
    const ernte = (more: object = {}) => ga.event({ k: "ernte", id: 1, tower: 1, x: 5, y: 5, wert: 20, golden: 0, art: 0, owner: "p1", by: "p1", ...more }, none, none);
    // acht Bananen in einer Serie, jede in einem eigenen Zustandsbild
    const [serie] = mitgehoert(["banane_ernte"], () => { for (let i = 0; i < 8; i++) { ga.frame(leer, none, 0.2); ernte(); } });
    expect(serie).toEqual([0, 1, 2, 3, 4, 5, 5, 5]);
    // nach einer Pause wieder von vorn, die goldene mit Glocke
    const [neu, gold] = mitgehoert(["banane_ernte", "banane_gold"], () => { ga.frame(leer, none, 2); ernte({ golden: 1 }); });
    expect(neu).toEqual([0]);
    expect(gold).toHaveLength(1);
    // Markt und fremde Ernten unterbrechen oder treiben die eigene Serie nicht
    const [hand, markt] = mitgehoert(["banane_ernte", "markt_kasse"], () => { ernte({ art: 1 }); ernte({ owner: "p2", by: "p3" }); ga.frame(leer, none, 0.2); ernte(); });
    expect(markt).toHaveLength(1);
    expect(hand).toEqual([0, 1]);
    const ev = { tower: 1, x: 5, y: 5 };
    const [plopp, tick, blubb, sack, bank] = mitgehoert(["banane_plopp", "banane_ueberreif", "banane_faul", "sack_bereit", "bank_auszahlung"], () => {
      ga.event({ k: "banane", id: 2, wert: 20, golden: 1, ...ev }, none, none);
      for (const stufe of [1, 2, 3]) ga.event({ k: "reife", id: 2, stufe, ...ev }, none, none);
      ga.event({ k: "sack", n: 55, owner: "p1", ...ev }, none, none);
      ga.event({ k: "sack", n: 55, owner: "p2", ...ev }, none, none);
      ga.event({ k: "bank", n: 55, auto: 0, owner: "p1", by: "p1", ...ev }, none, none);
    });
    expect(plopp).toEqual([1]);
    expect([tick.length, blubb.length, sack.length, bank.length]).toEqual([1, 1, 1, 1]);
    ga.dispose();
  });

  it("Ereignisse: Platzer nach Güteklasse, letzte Schicht, Landung, Sonderklänge, Zeppelin-Brummen und Windpfeifen", () => {
    const f = new FakeContext();
    audio.attach(asCtx(f), () => 0.3);
    f.currentTime = 1;
    const map = c.maps.find((m) => m.id === "M19")!;
    const ga = new GameAudio({ map, content: c, me: "p1", coop: false });
    const none = new Map();
    const heard = (ev: GameEvent, ...ids: string[]) => {
      audio.resetLimits();
      const spies = ids.map((id) => vi.spyOn(SFX[id], "fn"));
      ga.event(ev, none, none);
      for (const [i, sp] of spies.entries()) { expect(sp, `${ev.k} → ${ids[i]}`).toHaveBeenCalled(); sp.mockRestore(); }
      f.currentTime += 0.5;
    };
    const pops = ["platzen_1", "platzen_2", "platzen_3"].map((id) => vi.spyOn(SFX[id], "fn"));
    for (const e of c.enemies.slice(0, 8)) {
      audio.resetLimits();
      ga.event({ k: "pop", id: 40, unit: e.id, next: null, x: 3, y: 3, kerne: 1, owner: "p1" }, none, none);
    }
    const params = pops.flatMap((sp) => sp.mock.calls.map((a) => a[3].param)).sort((a, b) => a - b);
    expect(params).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    // die Variante wechselt mit jeder Schicht einer Kaskade
    expect(pops.filter((sp) => sp.mock.calls.length > 0).length).toBe(3);
    for (const sp of pops) sp.mockRestore();
    const unit = c.enemies[3].id, guard = c.guardians[0].id, boss = c.bosses[0].id;
    heard({ k: "kill", id: 1, unit, x: 3, y: 3 }, "letzte_schicht");
    heard({ k: "leak", id: 2, unit, leben: 1 }, "landung");
    heard({ k: "shield", id: 3, x: 1, y: 1 }, "schirm_auf");
    heard({ k: "heal", id: 3, x: 1, y: 1 }, "flicken");
    heard({ k: "jump", id: 3, x: 1, y: 1 }, "sprung");
    heard({ k: "deflect", id: 3, x: 1, y: 1 }, "koeder");
    heard({ k: "bossIn", id: 8, unit: guard }, "zeppelin_horn");
    heard({ k: "bossDown", id: 8, unit: guard, x: 1, y: 1 }, "zeppelin_tod");
    heard({ k: "bossIn", id: 9, unit: boss }, "luftschiff_intro");
    heard({ k: "phase", id: 9, unit: boss, phase: 1, name: "Zorn", x: 1, y: 1 }, "luftschiff_phase");
    heard({ k: "bossDown", id: 9, unit: boss, x: 1, y: 1 }, "luftschiff_tod");
    // Landung: „Flupp“ plus der vorhandene Herzbaum-Schmerz (leicht versetzt)
    audio.resetLimits();
    const pain = vi.spyOn(SFX.durchbruch, "fn");
    ga.event({ k: "leak", id: 2, unit, leben: 1 }, none, none);
    expect(pain).toHaveBeenCalled();
    pain.mockRestore();
    // Zustandsbilder: ein Flieger taucht auf (einmal Windpfeifen), ein Zeppelin brummt, solange er fliegt
    const snap = (rows: number[][], boss: unknown = null) => {
      const en = new Float32Array(rows.length * EN_STRIDE);
      rows.forEach((r, i) => r.forEach((v, j) => (en[i * EN_STRIDE + j] = v)));
      return { tw: new Float32Array(0), twN: 0, en, enN: rows.length, bmN: 0, dr: new Float32Array(0), drN: 0,
        hud: { phase: "kampf", boss, autoStart: false, autoStartT: 0, round: 5, rounds: 40, enemies: rows.length } } as never;
    };
    const wind = vi.spyOn(SFX.flieger_wind, "fn");
    const flyer = [21, c.unitIndex.get("R17")!, 4, 4, 0, EF.flying, 1];
    ga.frame(snap([flyer]), none, 0.016);
    ga.frame(snap([flyer]), none, 0.016);
    expect(wind).toHaveBeenCalledTimes(1);
    wind.mockRestore();
    const priv = ga as never as { loops: Map<string, unknown>; levels: Map<string, number> };
    ga.frame(snap([[22, c.unitIndex.get(guard)!, 4, 4, 0, EF.flying, 1]], { id: 22, unit: guard, kind: "waechter" }), none, 0.016);
    expect(priv.loops.has("zeppelin")).toBe(true);
    expect(priv.levels.get("zeppelin")).toBeGreaterThan(0);
    ga.frame(snap([]), none, 0.016);
    expect(priv.levels.get("zeppelin")).toBe(0);
    ga.dispose();
  });
});

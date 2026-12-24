// Pegelausgleich (14.4 „Lautheit“): rendert jeden Effekt, jede Umweltschleife, jedes Stück und beide Stinger
// im OfflineAudioContext von Chromium, misst Spitzenpegel bzw. Kurzzeit-Effektivwert und vergleicht mit den
// Zielpegeln aus packages/client/src/audio/mix.ts. Danach ein Stresstest über die ganze Kette (Busse, Hall,
// Kompressor, Limiter): Kampfmusik im Boss-Modus plus 120 Effekte in 3 s dürfen nie übersteuern.
// Zuletzt die Unterscheidbarkeit der 27 Turmklänge und 3 Heldenklänge (19.2): Merkmalsvektoren aus Spektrum und Hüllkurve,
// jeder Klang muss trotz Zufallsvariation näher an sich selbst liegen als an jedem anderen Turm.
//
// Aufruf: npm run audio:pegel             prüfen (Fehler, wenn eine Korrektur um mehr als 1 dB abweicht)
//         npm run audio:pegel -- --write  Korrekturen neu messen und nach audio/levels.ts schreiben
//                                         (Werte innerhalb der Toleranz von 1 dB bleiben stehen)
//         … -- --write --nur banane,T28   nur Effekte messen, deren Name eines der Wörter enthält (Sekunden statt einer Minute)
// Braucht Chromium über Playwright (in der Entwicklungsumgebung vorinstalliert, kein Teil des Builds).
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import {
  LOOP_RMS_OVERRIDE_DB, LOOP_RMS_TARGET_DB, SONG_RMS_OVERRIDE_DB, SONG_RMS_TARGET_DB, sfxPeakTarget, trimFor,
} from "../packages/client/src/audio/mix";
import { LOOP_TRIM_DB, SFX_TRIM_DB, SONG_TRIM_DB } from "../packages/client/src/audio/levels";

const root = fileURLToPath(new URL("..", import.meta.url));
const levelsFile = fileURLToPath(new URL("../packages/client/src/audio/levels.ts", import.meta.url));
const write = process.argv.includes("--write");
const nurAt = process.argv.indexOf("--nur");
/** Nur diese Effekte messen (leer = alles). */
const nur = nurAt > 0 ? (process.argv[nurAt + 1] ?? "").split(",").filter(Boolean) : [];

interface Measured { id: string; prio?: number; peak: number; rms: number; nan: number }
interface Result { sfx: Measured[]; loops: Measured[]; songs: Measured[]; stress: { played: number; peak: number; rms: number; nan: number } }

/** Läuft im Browser: misst roh (vor Bussen und Hall), damit die Korrektur linear ist. */
async function measureInPage(): Promise<Result> {
  const imp = (p: string) => import(/* @vite-ignore */ p);
  const { Synth } = await imp("/src/audio/synth.ts");
  const { SFX, LOOPS } = await imp("/src/audio/sfx.ts");
  const { Track, SONGS, playNotes } = await imp("/src/audio/music.ts");
  const { layerLevels } = await imp("/src/audio/mix.ts");
  const { stingerNotes, keyOf } = await imp("/src/audio/compose.ts");
  const { AudioEngine } = await imp("/src/audio/engine.ts");
  const SR = 44100;
  let seed = 11;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const db = (x: number) => (x > 0 ? 20 * Math.log10(x) : -200);
  const measure = (buf: AudioBuffer, from = 0) => {
    let peak = 0, nan = 0, best = 0;
    const W = Math.round(SR * 0.4);
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      let acc = 0;
      const i0 = Math.round(from * SR);
      for (let i = i0; i < d.length; i++) {
        const v = d[i];
        if (!Number.isFinite(v)) { nan++; continue; }
        const a = Math.abs(v);
        if (a > peak) peak = a;
        acc += v * v;
        const j = i - W;
        if (j >= i0 && Number.isFinite(d[j])) acc -= d[j] * d[j];
        if (i % 256 === 0) best = Math.max(best, Math.sqrt(Math.max(0, acc) / W));
      }
    }
    return { peak: db(peak), rms: db(best), nan };
  };
  const out: Result = { sfx: [], loops: [], songs: [], stress: { played: 0, peak: 0, rms: 0, nan: 0 } };
  const nur = (window as unknown as { __nur?: string[] }).__nur ?? [];
  for (const id of Object.keys(SFX)) {
    if (nur.length && !nur.some((n) => id.includes(n))) continue;
    const def = SFX[id];
    let best = { peak: -200, rms: -200, nan: 0 };
    for (const param of [0, 1, 3, 5]) {
      const ctx = new OfflineAudioContext(2, Math.round(SR * (def.dur + 0.8)), SR);
      const s = new Synth(ctx);
      const g = ctx.createGain();
      g.gain.value = def.gain ?? 1;
      g.connect(ctx.destination);
      def.fn(s, g, 0.01, { pitch: 1, param, r: rnd });
      const m = measure(await ctx.startRendering());
      if (m.peak > best.peak) best = m;
      best.nan += m.nan;
    }
    out.sfx.push({ id, prio: def.prio, ...best });
  }
  if (nur.length) return out;
  for (const id of Object.keys(LOOPS)) {
    const ctx = new OfflineAudioContext(2, SR * 4, SR);
    const s = new Synth(ctx);
    const g = ctx.createGain();
    g.gain.value = LOOPS[id].gain;
    g.connect(ctx.destination);
    LOOPS[id].make(s, g);
    out.loops.push({ id, ...measure(await ctx.startRendering(), 0.6) });
  }
  const fakeEngine = (ctx: BaseAudioContext) => {
    const s = new Synth(ctx);
    const musicIn = s.gain(1, ctx.destination);
    return { synth: s, musicIn, now: 0 };
  };
  for (const song of SONGS) {
    const ctx = new OfflineAudioContext(2, SR * 12, SR);
    const e = fakeEngine(ctx);
    const t = new Track(e, song, 0.1);
    t.setLevels(layerLevels(song.id === "MENU" ? 0.75 : 0.9, song.id === "MENU" ? "menu" : "kampf"), 0, 0.05);
    t.schedule(0, 11.5);
    out.songs.push({ id: song.id, ...measure(await ctx.startRendering(), 1) });
  }
  for (const kind of ["sieg", "niederlage"]) {
    const ctx = new OfflineAudioContext(2, SR * 4, SR);
    const e = fakeEngine(ctx);
    playNotes(e, stingerNotes(kind, keyOf(SONGS[0], { boss: false, shift: 0 }).root), () => e.musicIn, 0.05, 60 / 100 / 4);
    out.songs.push({ id: "STINGER_" + kind, ...measure(await ctx.startRendering()) });
  }
  {
    // Ganze Kette mit allen Reglern auf 100 %: Kampfmusik (Boss) + 120 Effekte in 3 s
    const ctx = new OfflineAudioContext(2, SR * 5, SR);
    const e = new AudioEngine();
    e.attach(ctx, rnd);
    e.setVolumes({ gesamt: 100, musik: 100, effekte: 100, oberflaeche: 100, hintergrundStumm: true });
    const song = SONGS.find((x: { id: string }) => x.id === "M20");
    const t = new Track(e, song, 0.1);
    t.variant = { boss: true, shift: 0 };
    t.setLevels(layerLevels(1, "kampf"), 0, 0.05);
    t.schedule(0, 4.5);
    const ids = ["turm_T05", "turm_T12", "turm_T22", "platzen_1", "platzen_2", "knattern", "letzte_schicht", "abprallen", "explosion", "grosse_explosion", "einschlag", "blitzbogen", "durchbruch", "luftschiff_intro", "faehigkeit_T13"];
    let played = 0;
    for (let i = 0; i < 120; i++) if (e.play(ids[i % ids.length], { x: (i * 7) % 32, width: 32, delay: (i / 120) * 3 })) played++;
    out.stress = { played, ...measure(await ctx.startRendering(), 0.2) };
  }
  return out;
}

interface Voice { id: string; v: number[] }

/**
 * Läuft im Browser: rendert jeden Turmklang (`turm_T01` … `turm_T28`) fünfmal mit der Zufallsvariation des
 * Spiels (Tonhöhe ±4 %, Zufallsquelle) und beschreibt jede Aufnahme durch einen Merkmalsvektor:
 * Spektralprofil in 24 Bändern (80 Hz – 16 kHz), Lautstärkeverlauf der ersten 0,6 s in 20 Stücken und
 * Verlauf des Klangschwerpunkts in 8 Stücken. Alle Werte liegen etwa zwischen 0 und 1.
 */
async function towerVoicesInPage(): Promise<Voice[]> {
  const imp = (p: string) => import(/* @vite-ignore */ p);
  const { Synth } = await imp("/src/audio/synth.ts");
  const { SFX } = await imp("/src/audio/sfx.ts");
  const { pitchJitter } = await imp("/src/audio/mix.ts");
  const SR = 44100, N = 1024, HOP = 256, BANDS = 24, ENV = 20, CEN = 8;
  let seed = 23;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const edges = Array.from({ length: BANDS + 1 }, (_, i) => 80 * Math.pow(16000 / 80, i / BANDS));
  const binOf = (f: number) => Math.min(N / 2, Math.round((f * N) / SR));
  const fft = (re: Float64Array, im: Float64Array) => {
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const a = (-2 * Math.PI) / len;
      for (let i = 0; i < N; i += len) {
        for (let k = 0; k < len / 2; k++) {
          const wr = Math.cos(a * k), wi = Math.sin(a * k);
          const xr = re[i + k + len / 2] * wr - im[i + k + len / 2] * wi;
          const xi = re[i + k + len / 2] * wi + im[i + k + len / 2] * wr;
          re[i + k + len / 2] = re[i + k] - xr; im[i + k + len / 2] = im[i + k] - xi;
          re[i + k] += xr; im[i + k] += xi;
        }
      }
    }
  };
  const ids = Object.keys(SFX).filter((id) => /^turm_[TH]\d\d$/.test(id)).sort();
  const out: Voice[] = [];
  for (const id of ids) {
    const def = SFX[id];
    for (let k = 0; k < 5; k++) {
      const len = Math.round(SR * (Math.max(def.dur, 0.6) + 0.3));
      const ctx = new OfflineAudioContext(1, len, SR);
      const g = ctx.createGain();
      g.connect(ctx.destination);
      def.fn(new Synth(ctx), g, 0.01, { pitch: pitchJitter(k / 4), param: 0, r: rnd });
      const d = (await ctx.startRendering()).getChannelData(0);
      const frames: { band: number[]; rms: number; cen: number }[] = [];
      for (let s = 0; s + N <= d.length; s += HOP) {
        const re = new Float64Array(N), im = new Float64Array(N);
        let e = 0;
        for (let i = 0; i < N; i++) { re[i] = d[s + i] * hann[i]; e += d[s + i] * d[s + i]; }
        fft(re, im);
        const band: number[] = [];
        let num = 0, den = 0;
        for (let b = 0; b < BANDS; b++) {
          let p = 0;
          for (let i = binOf(edges[b]); i < Math.max(binOf(edges[b]) + 1, binOf(edges[b + 1])); i++) p += re[i] * re[i] + im[i] * im[i];
          band.push(p);
          num += p * b; den += p;
        }
        frames.push({ band, rms: Math.sqrt(e / N), cen: den > 0 ? num / den / (BANDS - 1) : 0 });
      }
      const db = (x: number, ref: number) => Math.max(-60, 10 * Math.log10(Math.max(x, 1e-30) / ref)) / 60 + 1;
      const tot = new Array(BANDS).fill(0);
      for (const f of frames) for (let b = 0; b < BANDS; b++) tot[b] += f.band[b];
      const maxBand = Math.max(...tot);
      const maxRms = Math.max(...frames.map((f) => f.rms));
      const per = Math.max(1, Math.floor((0.6 * SR) / HOP / ENV));
      const env = Array.from({ length: ENV }, (_, i) => {
        const part = frames.slice(i * per, (i + 1) * per);
        return db(part.reduce((a, f) => a + f.rms * f.rms, 0) / Math.max(1, part.length), maxRms * maxRms);
      });
      // Schwerpunkt nur über den hörbaren Teil (bis 40 dB unter der lautesten Stelle)
      const loud = frames.filter((f) => f.rms > maxRms * 0.01);
      const cen = Array.from({ length: CEN }, (_, i) => {
        const part = loud.slice(Math.floor((i * loud.length) / CEN), Math.max(Math.floor((i * loud.length) / CEN) + 1, Math.floor(((i + 1) * loud.length) / CEN)));
        const w = part.reduce((a, f) => a + f.rms, 0);
        return w > 0 ? part.reduce((a, f) => a + f.cen * f.rms, 0) / w : 0;
      });
      out.push({ id, v: [...tot.map((x) => db(x, maxBand)), ...env, ...cen] });
    }
  }
  return out;
}

/**
 * Unterscheidbarkeit (Abnahme 19.2 „27 Turmklänge unterscheidbar“): Jede Aufnahme muss der eigenen
 * Zufallsvariation näher liegen als jeder Aufnahme eines anderen Turms. Gibt die knappsten Fälle zurück.
 */
function checkTowerVoices(voices: Voice[]): { towers: number; worst: { id: string; other: string; ratio: number }[] } {
  const dist = (a: number[], b: number[]) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
  const ids = [...new Set(voices.map((x) => x.id))];
  const res = ids.map((id) => {
    const own = voices.filter((x) => x.id === id);
    let ownMax = 0;
    for (const a of own) for (const b of own) ownMax = Math.max(ownMax, dist(a.v, b.v));
    let best = { other: "", d: Infinity };
    for (const a of own) for (const b of voices) if (b.id !== id) { const d = dist(a.v, b.v); if (d < best.d) best = { other: b.id, d }; }
    return { id, other: best.other, ratio: best.d / Math.max(ownMax, 1e-9) };
  });
  return { towers: ids.length, worst: res.sort((a, b) => a.ratio - b.ratio).slice(0, 5) };
}

function tableSrc(name: string, t: Record<string, number>): string {
  const keys = Object.keys(t).sort();
  const rows = keys.map((k) => `  ${/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) ? k : JSON.stringify(k)}: ${t[k]},`);
  return `export const ${name}: Record<string, number> = {\n${rows.join("\n")}\n};\n`;
}

async function main(): Promise<void> {
  const req = createRequire(import.meta.url);
  // Playwright liegt außerhalb des Projekts (vorinstalliert); nur die benutzten Teile typisieren
  interface Page {
    on(ev: "pageerror", fn: (e: Error) => void): void;
    addInitScript(s: { content: string }): Promise<void>;
    goto(url: string): Promise<unknown>;
    waitForSelector(sel: string, o?: { timeout: number }): Promise<unknown>;
    evaluate<T>(fn: () => Promise<T>): Promise<T>;
  }
  const { chromium } = req("playwright") as { chromium: { launch(): Promise<{ newPage(): Promise<Page>; close(): Promise<void> }> } };
  const server = await createServer({ configFile: `${root}packages/client/vite.config.ts`, server: { port: 5190, strictPort: false }, logLevel: "error" });
  await server.listen();
  const url = server.resolvedUrls?.local[0] ?? "http://localhost:5190/";
  const browser = await chromium.launch();
  let failed = false;
  try {
    const page = await browser.newPage();
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(e.message));
    // tsx/esbuild kann Hilfsaufrufe (__name) in die übergebene Funktion einfügen
    await page.addInitScript({ content: `window.__name = (f) => f; new MutationObserver(() => document.querySelector(".start-knopf")?.click()).observe(document, { childList: true, subtree: true }); window.__nur = ${JSON.stringify(nur)};` });
    await page.goto(url);
    await page.waitForSelector(".main-menu", { timeout: 30000 });
    const res = await page.evaluate(measureInPage);
    if (errs.length) { console.error("Fehler im Browser:\n" + errs.join("\n")); failed = true; }

    const sfxTrim: Record<string, number> = {};
    const loopTrim: Record<string, number> = {};
    const songTrim: Record<string, number> = {};
    const problems: string[] = [];
    for (const m of res.sfx) {
      if (m.nan) problems.push(`${m.id}: ${m.nan} ungültige Werte`);
      if (m.peak < -90) problems.push(`${m.id}: stumm (${m.peak.toFixed(1)} dB)`);
      sfxTrim[m.id] = trimFor(sfxPeakTarget(m.id, m.prio ?? 1), m.peak);
    }
    for (const m of res.loops) {
      if (m.nan) problems.push(`Schleife ${m.id}: ungültige Werte`);
      loopTrim[m.id] = trimFor(LOOP_RMS_OVERRIDE_DB[m.id] ?? LOOP_RMS_TARGET_DB, m.rms);
    }
    for (const m of res.songs) {
      if (m.nan) problems.push(`Stück ${m.id}: ungültige Werte`);
      // gemessen mit der aktuellen Korrektur → auf roh zurückrechnen
      const raw = m.rms - (SONG_TRIM_DB[m.id] ?? 0);
      songTrim[m.id] = trimFor(SONG_RMS_OVERRIDE_DB[m.id] ?? SONG_RMS_TARGET_DB, m.id.startsWith("STINGER_") ? m.rms : raw);
    }
    if (nur.length) {
      for (const m of res.sfx) console.log(`  ${m.id}: Spitze ${m.peak.toFixed(1)} dB, Korrektur ${SFX_TRIM_DB[m.id] ?? "–"} → ${sfxTrim[m.id]} dB`);
      if (write) { writeTables(sfxTrim, {}, {}, false); console.log("geschrieben:", levelsFile.replace(root, "")); }
      if (problems.length) { failed = true; console.error(problems.join("\n")); }
      return;
    }
    const spread = (a: number[]) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
    console.log(`Effekte: ${res.sfx.length}, Schleifen: ${res.loops.length}, Stücke/Stinger: ${res.songs.length}`);
    console.log(`roh – Effekt-Spitzen ${Math.min(...res.sfx.map((m) => m.peak)).toFixed(1)} … ${Math.max(...res.sfx.map((m) => m.peak)).toFixed(1)} dB, Musik-Streuung ${spread(res.songs.filter((m) => !m.id.startsWith("STINGER")).map((m) => m.rms - (SONG_TRIM_DB[m.id] ?? 0))).toFixed(1)} dB`);
    console.log(`Stresstest (ganze Kette, alle Regler 100 %): ${res.stress.played} Klänge, Spitze ${res.stress.peak.toFixed(2)} dBFS, Effektivwert ${res.stress.rms.toFixed(1)} dB`);
    if (res.stress.nan) problems.push("Stresstest: ungültige Werte");

    const tv = checkTowerVoices(await page.evaluate(towerVoicesInPage));
    console.log(`Turmklänge: ${tv.towers} geprüft, je 5 Varianten. Knappste Fälle (Abstand zum nächsten fremden Klang / Streuung der eigenen Varianten):`);
    for (const w of tv.worst) console.log(`  ${w.id} ↔ ${w.other}: ${w.ratio.toFixed(2)}`);
    if (tv.towers !== 31) problems.push(`Turmklänge: ${tv.towers} statt 31`);
    for (const w of tv.worst) if (w.ratio <= 1) problems.push(`${w.id} ist von ${w.other} nicht sicher zu unterscheiden (${w.ratio.toFixed(2)})`);

    if (write) {
      writeTables(sfxTrim, loopTrim, songTrim, true);
      console.log("geschrieben:", levelsFile.replace(root, ""));
    } else {
      const off = (have: Record<string, number>, want: Record<string, number>, what: string) => {
        for (const k of Object.keys(want)) if (Math.abs((have[k] ?? 0) - want[k]) > 1) problems.push(`${what} ${k}: Korrektur ${have[k] ?? 0} dB, gemessen nötig ${want[k]} dB`);
        for (const k of Object.keys(have)) if (!(k in want)) problems.push(`${what} ${k}: Korrektur für unbekannten Klang`);
      };
      off(SFX_TRIM_DB, sfxTrim, "Effekt");
      off(LOOP_TRIM_DB, loopTrim, "Schleife");
      off(SONG_TRIM_DB, songTrim, "Stück");
      if (res.stress.peak > -0.1) problems.push(`Stresstest übersteuert: ${res.stress.peak.toFixed(2)} dBFS`);
    }
    if (problems.length) {
      failed = true;
      console.error(`${problems.length} Abweichungen:\n  ` + problems.slice(0, 40).join("\n  ") + (write ? "" : "\n→ npm run audio:pegel -- --write"));
    } else if (!write) console.log("Pegel in Ordnung.");
  } finally {
    await browser.close();
    await server.close();
  }
  process.exitCode = failed ? 1 : 0;
}

/** Schreibt levels.ts. Alte Werte bleiben, solange sie höchstens 1 dB daneben liegen (Messrauschen); `alles` entfernt unbekannte Klänge. */
function writeTables(sfx: Record<string, number>, loops: Record<string, number>, songs: Record<string, number>, alles: boolean): void {
  const mix = (alt: Record<string, number>, neu: Record<string, number>) => {
    const out: Record<string, number> = alles ? {} : { ...alt };
    for (const [k, v] of Object.entries(neu)) out[k] = k in alt && Math.abs(alt[k] - v) <= 1 ? alt[k] : v;
    return out;
  };
  writeFileSync(levelsFile, readHeader() + tableSrc("SFX_TRIM_DB", mix(SFX_TRIM_DB, sfx)) + tableSrc("LOOP_TRIM_DB", mix(LOOP_TRIM_DB, loops)) + tableSrc("SONG_TRIM_DB", mix(SONG_TRIM_DB, songs)));
}

function readHeader(): string {
  return [
    "// Pegelausgleich (wird von tools/audio-levels.ts geschrieben, nicht von Hand pflegen).",
    "// Jeder Klang, jede Schleife und jedes Stück wird im OfflineAudioContext gerendert und auf die Zielpegel",
    "// aus mix.ts gebracht (Effekte: Spitzenpegel, Schleifen und Musik: Kurzzeit-Effektivwert), Werte in dB.",
    "// Nach Änderungen an Klangrezepten: npm run audio:pegel -- --write",
    "",
  ].join("\n");
}

main().then(() => process.exit(), (e) => { console.error(e); process.exit(1); });

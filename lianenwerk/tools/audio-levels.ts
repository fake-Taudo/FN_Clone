// Pegelausgleich (14.4 „Lautheit“): rendert jeden Effekt, jede Umweltschleife, jedes Stück und beide Stinger
// im OfflineAudioContext von Chromium, misst Spitzenpegel bzw. Kurzzeit-Effektivwert und vergleicht mit den
// Zielpegeln aus packages/client/src/audio/mix.ts. Danach ein Stresstest über die ganze Kette (Busse, Hall,
// Kompressor, Limiter): Kampfmusik im Boss-Modus plus 120 Effekte in 3 s dürfen nie übersteuern.
//
// Aufruf: npm run audio:pegel             prüfen (Fehler, wenn eine Korrektur um mehr als 1 dB abweicht)
//         npm run audio:pegel -- --write  Korrekturen neu messen und nach audio/levels.ts schreiben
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
  for (const id of Object.keys(SFX)) {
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
    const ids = ["turm_T05", "turm_T12", "turm_T22", "huelle_1", "huelle_2", "zerstoeren", "explosion", "grosse_explosion", "einschlag", "blitzbogen", "durchbruch", "boss_intro", "faehigkeit_T13"];
    let played = 0;
    for (let i = 0; i < 120; i++) if (e.play(ids[i % ids.length], { x: (i * 7) % 32, width: 32, delay: (i / 120) * 3 })) played++;
    out.stress = { played, ...measure(await ctx.startRendering(), 0.2) };
  }
  return out;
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
    await page.addInitScript({ content: "window.__name = (f) => f;" });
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
    const spread = (a: number[]) => (a.length ? Math.max(...a) - Math.min(...a) : 0);
    console.log(`Effekte: ${res.sfx.length}, Schleifen: ${res.loops.length}, Stücke/Stinger: ${res.songs.length}`);
    console.log(`roh – Effekt-Spitzen ${Math.min(...res.sfx.map((m) => m.peak)).toFixed(1)} … ${Math.max(...res.sfx.map((m) => m.peak)).toFixed(1)} dB, Musik-Streuung ${spread(res.songs.filter((m) => !m.id.startsWith("STINGER")).map((m) => m.rms - (SONG_TRIM_DB[m.id] ?? 0))).toFixed(1)} dB`);
    console.log(`Stresstest (ganze Kette, alle Regler 100 %): ${res.stress.played} Klänge, Spitze ${res.stress.peak.toFixed(2)} dBFS, Effektivwert ${res.stress.rms.toFixed(1)} dB`);
    if (res.stress.nan) problems.push("Stresstest: ungültige Werte");

    if (write) {
      const src = readHeader() + tableSrc("SFX_TRIM_DB", sfxTrim) + tableSrc("LOOP_TRIM_DB", loopTrim) + tableSrc("SONG_TRIM_DB", songTrim);
      writeFileSync(levelsFile, src);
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
  process.exit(failed ? 1 : 0);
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

main().catch((e) => { console.error(e); process.exit(1); });

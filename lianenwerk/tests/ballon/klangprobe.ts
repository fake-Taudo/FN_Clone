// Ballon-Umbau Phase 6: Hörprobe und Klang-Analyse. Rendert in Chromium (OfflineAudioContext) eine Folge aller
// neuen Gegnerklänge mit den Pegelkorrekturen des Spiels, schreibt sie als WAV, zeichnet ein Spektrogramm mit
// Beschriftung und prüft an echten Aufnahmen, dass die Platzer tonal sind und mit der Güteklasse steigen.
//
// Aufruf: npx tsx tests/ballon/klangprobe.ts [--out docs/ballon-screens/phase-6]
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));
const outArg = process.argv.indexOf("--out");
const outDir = join(root, outArg > 0 ? process.argv[outArg + 1] : "docs/ballon-screens/phase-6");

interface Seg { t: number; label: string }
interface ProbeResult { sr: number; samples: number[]; segs: Seg[]; pops: { k: number; f0: number; peak: number }[]; burst: { pops: number; knattern: number; merged: number } }

/** Läuft im Browser. */
async function probeInPage(): Promise<ProbeResult> {
  const imp = (p: string) => import(/* @vite-ignore */ p);
  const { Synth } = await imp("/src/audio/synth.ts");
  const { SFX, LOOPS } = await imp("/src/audio/sfx.ts");
  const { SFX_TRIM_DB, LOOP_TRIM_DB } = await imp("/src/audio/levels.ts");
  const { POP_VOICES, POP_WINDOW, RateLimiter } = await imp("/src/audio/mix.ts");
  const { platzTon } = await imp("/src/audio/ballonSfx.ts");
  const SR = 22050, LEN = 23;
  let seed = 5;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ctx = new OfflineAudioContext(1, SR * LEN, SR);
  const s = new Synth(ctx);
  const segs: Seg[] = [];
  const play = (id: string, t: number, param = 0) => {
    const def = SFX[id];
    const g = ctx.createGain();
    g.gain.value = (def.gain ?? 1) * Math.pow(10, (SFX_TRIM_DB[id] ?? 0) / 20);
    g.connect(ctx.destination);
    def.fn(s, g, t, { pitch: def.exact ? 1 : 1 + (rnd() * 2 - 1) * 0.04, param, r: rnd });
  };
  const mark = (t: number, label: string) => segs.push({ t, label });
  // 1) Kaskade eines Karmesin-Ballons: Klasse 8 → 1, dann die letzte Schicht
  mark(0.2, "Kaskade 8→1");
  for (let k = 8; k >= 1; k--) play(`platzen_${((40 + k) % 3) + 1}`, 0.2 + (8 - k) * 0.11, k);
  play("letzte_schicht", 0.2 + 8 * 0.11);
  mark(1.15, "letzte Schicht");
  // 2) Sturm: 200 Platzer in 0,5 s → 6 Stimmen je 40 ms, der Rest als Knattern
  mark(2.0, "200 Platzer / 0,5 s");
  const gate = new RateLimiter(POP_VOICES, POP_WINDOW);
  let pops = 0, knattern = 0, merged = 0, held = 0, flushAt = -1;
  for (let i = 0; i < 200; i++) {
    const t = 2.0 + i * 0.0025;
    if (flushAt >= 0 && t >= flushAt) { play("knattern", flushAt, held); knattern++; merged += held; held = 0; flushAt = -1; }
    if (gate.take("p", t).ok) { play(`platzen_${(i % 3) + 1}`, t, (i % 8) + 1); pops++; }
    else { held++; if (flushAt < 0) flushAt = t + POP_WINDOW; }
  }
  if (held) { play("knattern", flushAt, held); knattern++; merged += held; }
  // 3) Abprallen je Material
  const arts = ["Gummi", "Stahl", "Polster", "Kachel", "Glasur", "Schlacke"];
  arts.forEach((a, i) => { play("abprallen", 3.2 + i * 0.3, i); mark(3.2 + i * 0.3, a); });
  // 4) Sonderklänge
  ([["tarn", "Tarnung"], ["schirm_auf", "Schirm"], ["flicken", "Flicken"], ["sprung", "Sprung"], ["koeder", "Köder"], ["flieger_wind", "Flieger"]] as const)
    .forEach(([id, label], i) => { play(id, 5.3 + i * 0.6, 0); mark(5.3 + i * 0.6, label); });
  // 5) Wächter-Zeppelin: Signalhorn, Brummen mit Propellerschlag, Luftablassen
  mark(9.0, "Zeppelin: Horn");
  play("zeppelin_horn", 9.0);
  {
    const lg = ctx.createGain();
    const lv = LOOPS.zeppelin.gain * Math.pow(10, (LOOP_TRIM_DB.zeppelin ?? 0) / 20);
    lg.gain.value = 0.0001;
    lg.gain.setValueAtTime(0.0001, 9.0);
    lg.gain.exponentialRampToValueAtTime(lv, 10.0);
    lg.gain.setValueAtTime(lv, 11.4);
    lg.gain.exponentialRampToValueAtTime(0.0001, 12.0);
    lg.connect(ctx.destination);
    // die Schleife läuft bis zum Ende der Aufnahme; ihr Pegel ist vorher und nachher stumm
    LOOPS.zeppelin.make(s, lg);
  }
  mark(10.2, "Brummen");
  play("zeppelin_tod", 11.4);
  mark(11.4, "Luftablassen");
  // 6) Luftschiff: Horn und Trommel, Knarren und Dampf, Zischen und Akkord
  play("luftschiff_intro", 13.3); mark(13.3, "Luftschiff: Horn + Trommel");
  play("luftschiff_phase", 16.2); mark(16.2, "Phase");
  play("luftschiff_tod", 17.8); mark(17.8, "Tod: Zischen + Akkord");
  // 7) Landung am Herzbaum
  play("landung", 21.6); play("durchbruch", 21.66); mark(21.6, "Landung");
  const buf = await ctx.startRendering();
  const data = buf.getChannelData(0);

  // Analyse: jeder Platzer einzeln (ohne Zufall), Spektralspitze des Körpers in den ersten 12 ms nach dem Anschlag
  const popsOut: ProbeResult["pops"] = [];
  for (let k = 1; k <= 8; k++) {
    const SRA = 44100;
    const c2 = new OfflineAudioContext(1, Math.round(SRA * 0.12), SRA);
    const s2 = new Synth(c2);
    SFX.platzen_1.fn(s2, c2.destination, 0.01, { pitch: 1, param: k, r: () => 0.5 });
    const d = (await c2.startRendering()).getChannelData(0);
    const N = 16384, i0 = Math.round(0.0125 * SRA), W = Math.round(0.016 * SRA);
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < W; i++) re[i] = d[i0 + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / W));
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const a = (-2 * Math.PI) / len;
      for (let i = 0; i < N; i += len) for (let j = 0; j < len / 2; j++) {
        const wr = Math.cos(a * j), wi = Math.sin(a * j);
        const xr = re[i + j + len / 2] * wr - im[i + j + len / 2] * wi, xi = re[i + j + len / 2] * wi + im[i + j + len / 2] * wr;
        re[i + j + len / 2] = re[i + j] - xr; im[i + j + len / 2] = im[i + j] - xi;
        re[i + j] += xr; im[i + j] += xi;
      }
    }
    let best = 0, bf = 0;
    for (let i = Math.floor((100 * N) / SRA); i < (700 * N) / SRA; i++) {
      const m = re[i] * re[i] + im[i] * im[i];
      if (m > best) { best = m; bf = (i * SRA) / N; }
    }
    popsOut.push({ k, f0: platzTon(k), peak: bf });
  }
  // Hörprobe auf −1 dBFS
  let pk = 0;
  for (const v of data) pk = Math.max(pk, Math.abs(v));
  const g = pk > 0 ? Math.pow(10, -1 / 20) / pk : 1;
  return { sr: SR, samples: Array.from(data, (v) => v * g), segs, pops: popsOut, burst: { pops, knattern, merged } };
}

/** Läuft im Browser: Spektrogramm mit Zeitachse und Beschriftung. */
function drawInPage(arg: { sr: number; samples: number[]; segs: Seg[] }): void {
  const { sr, samples, segs } = arg;
  const N = 1024, HOP = 128, H = 360, TOP = 64, PX = 80;
  const dur = samples.length / sr;
  const W = Math.round(dur * PX);
  document.body.innerHTML = "";
  document.body.style.margin = "0";
  document.body.style.background = "#1E2B22";
  const cv = document.createElement("canvas");
  cv.id = "spek";
  cv.width = W + 70; cv.height = H + TOP + 34;
  document.body.appendChild(cv);
  const c = cv.getContext("2d")!;
  c.fillStyle = "#1E2B22"; c.fillRect(0, 0, cv.width, cv.height);
  const fLo = 50, fHi = sr / 2;
  const img = c.createImageData(W, H);
  const hann = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  const col = (v: number): [number, number, number] => {
    // dunkles Moos → Grün → Gelb → Creme
    const st: [number, number, number, number][] = [[0, 22, 34, 26], [0.35, 40, 110, 70], [0.65, 150, 200, 70], [0.85, 245, 205, 70], [1, 255, 246, 229]];
    for (let i = 1; i < st.length; i++) if (v <= st[i][0]) {
      const a = st[i - 1], b = st[i], k = (v - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
    return [255, 246, 229];
  };
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let x = 0; x < W; x++) {
    const center = Math.round(((x + 0.5) / W) * samples.length);
    for (let i = 0; i < N; i++) { const j = center - N / 2 + i; re[i] = (samples[j] ?? 0) * hann[i]; im[i] = 0; }
    for (let i = 1, j = 0; i < N; i++) {
      let b = N >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let len = 2; len <= N; len <<= 1) {
      const a = (-2 * Math.PI) / len;
      for (let i = 0; i < N; i += len) for (let j = 0; j < len / 2; j++) {
        const wr = Math.cos(a * j), wi = Math.sin(a * j);
        const xr = re[i + j + len / 2] * wr - im[i + j + len / 2] * wi, xi = re[i + j + len / 2] * wi + im[i + j + len / 2] * wr;
        re[i + j + len / 2] = re[i + j] - xr; im[i + j + len / 2] = im[i + j] - xi;
        re[i + j] += xr; im[i + j] += xi;
      }
    }
    for (let y = 0; y < H; y++) {
      const f = fLo * Math.pow(fHi / fLo, 1 - y / H);
      const bin = Math.min(N / 2 - 1, Math.max(1, Math.round((f * N) / sr)));
      const m = Math.sqrt(re[bin] * re[bin] + im[bin] * im[bin]) / (N / 4);
      const db = 20 * Math.log10(m + 1e-9);
      const v = Math.max(0, Math.min(1, (db + 80) / 72));
      const [r, g, b] = col(v);
      const o = (y * W + x) * 4;
      img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
    }
  }
  c.putImageData(img, 60, TOP);
  c.font = "12px system-ui, sans-serif";
  c.fillStyle = "#FFF6E5";
  c.textBaseline = "middle";
  for (const f of [100, 200, 440, 1000, 2000, 4000, 8000]) {
    const y = TOP + H * (1 - Math.log(f / fLo) / Math.log(fHi / fLo));
    c.fillText(f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`, 4, y);
    c.fillStyle = "rgba(255,246,229,0.18)"; c.fillRect(60, y, W, 1); c.fillStyle = "#FFF6E5";
  }
  for (let t = 0; t <= dur; t += 1) { const x = 60 + t * PX; c.fillRect(x, TOP + H, 1, 6); c.fillText(`${t}s`, x - 6, TOP + H + 16); }
  c.textBaseline = "alphabetic";
  let row = 0, lastX = -1e9;
  for (const sg of segs) {
    const x = 60 + sg.t * PX;
    row = x - lastX < 90 ? (row + 1) % 3 : 0;
    lastX = x;
    c.fillStyle = "rgba(255,246,229,0.55)"; c.fillRect(x, TOP - 4 - (2 - row) * 0, 1, H + 4);
    c.fillStyle = "#FFF6E5"; c.fillText(sg.label, x + 3, 18 + row * 16);
  }
}

function wav(sr: number, samples: number[]): Buffer {
  const b = Buffer.alloc(44 + samples.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write("WAVE", 8);
  b.write("fmt ", 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  return b;
}

async function main(): Promise<void> {
  const req = createRequire(import.meta.url);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { chromium } = req("playwright") as any;
  const server = await createServer({ configFile: `${root}packages/client/vite.config.ts`, server: { port: 5191, strictPort: false }, logLevel: "error" });
  await server.listen();
  const url = server.resolvedUrls?.local[0] ?? "http://localhost:5191/";
  const browser = await chromium.launch();
  let fail = 0;
  try {
    const page = await browser.newPage({ viewport: { width: 2000, height: 520 } });
    const errs: string[] = [];
    page.on("pageerror", (e: Error) => errs.push(e.message));
    await page.addInitScript({ content: "window.__name = (f) => f; new MutationObserver(() => document.querySelector(\".start-knopf\")?.click()).observe(document, { childList: true, subtree: true });" });
    await page.goto(url);
    await page.waitForSelector(".main-menu", { timeout: 30000 });
    const r: ProbeResult = await page.evaluate(probeInPage);
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "hoerprobe.wav"), wav(r.sr, r.samples));
    await page.evaluate(drawInPage, { sr: r.sr, samples: r.samples, segs: r.segs });
    await page.locator("#spek").screenshot({ path: join(outDir, "klang-spektrogramm.png") });
    console.log("Platzer (Klasse → Ton, gemessene Spitze des Körpers):");
    let prev = 0;
    for (const p of r.pops) {
      const ratio = p.peak / p.f0;
      const ok = p.peak > prev && ratio > 0.72 && ratio < 1.04;
      if (!ok) fail++;
      prev = p.peak;
      console.log(`  ${ok ? "✓" : "✗"} Klasse ${p.k}: ${p.f0.toFixed(1)} Hz → ${p.peak.toFixed(1)} Hz (${(ratio * 100).toFixed(0)} %)`);
    }
    const b = r.burst;
    console.log(`Sturm 200 Platzer / 0,5 s: ${b.pops} eigene Stimmen, ${b.knattern}× Knattern mit zusammen ${b.merged} Platzern`);
    if (b.pops + b.merged !== 200 || b.pops > 6 * Math.ceil(0.5 / 0.04) + 6) fail++;
    if (errs.length) { console.log("Seitenfehler:", errs); fail++; }
    console.log(`geschrieben: ${join(outDir, "hoerprobe.wav")}, ${join(outDir, "klang-spektrogramm.png")}`);
  } finally {
    await browser.close();
    await server.close();
  }
  if (fail) { console.log(`✗ Klangprobe: ${fail} Fehler`); process.exit(1); }
  console.log("✓ Klangprobe in Ordnung");
}

void main();

// Audio: alles per WebAudio synthetisiert – keine Dateien. Startet erst nach der ersten Interaktion.
// Musik ist ein kleiner Sequenzer mit eigenem Stil pro Welt (Tempo, Tonleiter, Instrumente) und Intensitätsebenen.
const AUDIO = { ctx: null, master: null, mus: null, fx: null, rev: null, noise: null, last: {}, song: null, songKey: '', step: 0, nextT: 0, timer: 0, inten: 0, boost: 0, boss: false, voices: 0 };

function audioInit() {
  if (AUDIO.ctx) { if (AUDIO.ctx.state === 'suspended' && !document.hidden) AUDIO.ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  let c;
  try { c = new AC(); } catch (e) { return; }
  AUDIO.ctx = c;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
  comp.connect(c.destination);
  AUDIO.master = c.createGain(); AUDIO.master.gain.value = 0.9; AUDIO.master.connect(comp);
  AUDIO.mus = c.createGain(); AUDIO.mus.connect(AUDIO.master);
  AUDIO.fx = c.createGain(); AUDIO.fx.connect(AUDIO.master);
  // kleiner Hall aus generierter Impulsantwort
  const len = Math.floor(c.sampleRate * 1.4), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  AUDIO.rev = c.createConvolver(); AUDIO.rev.buffer = ir;
  const rg = c.createGain(); rg.gain.value = 0.22; AUDIO.rev.connect(rg); rg.connect(AUDIO.master);
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  AUDIO.noise = nb;
  applyVolumes();
  AUDIO.timer = setInterval(musicTick, 25);
  if (AUDIO.songKey) { const k = AUDIO.songKey; AUDIO.songKey = ''; playMusic(k); }
}
function applyVolumes() {
  if (!AUDIO.ctx) return;
  const t = AUDIO.ctx.currentTime;
  AUDIO.mus.gain.setTargetAtTime(SETTINGS.musicOn ? SETTINGS.music * 0.42 : 0, t, 0.08);
  AUDIO.fx.gain.setTargetAtTime(SETTINGS.sfxOn ? SETTINGS.sfx * 0.9 : 0, t, 0.05);
}
document.addEventListener('visibilitychange', () => {
  if (!AUDIO.ctx) return;
  if (document.hidden) AUDIO.ctx.suspend().catch(() => {}); else AUDIO.ctx.resume().catch(() => {});
});

// ---------- Bausteine ----------
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function voice(dest, t, dur, o) {
  const c = AUDIO.ctx;
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = o.type || 'sine';
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slide || dur));
  if (o.det) osc.detune.value = o.det;
  const a = o.a != null ? o.a : 0.005, v = o.v != null ? o.v : 0.3;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = osc;
  if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + dur); f.Q.value = o.q || 1; node.connect(f); node = f; }
  if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibD || 8; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur + 0.05); }
  node.connect(g); g.connect(dest);
  if (o.rev) { const s = c.createGain(); s.gain.value = o.rev; g.connect(s); s.connect(AUDIO.rev); }
  osc.start(t); osc.stop(t + dur + 0.05);
}
function noiseHit(dest, t, dur, o) {
  const c = AUDIO.ctx;
  const src = c.createBufferSource(); src.buffer = AUDIO.noise;
  src.playbackRate.value = o.rate || 1;
  const f = c.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); f.Q.value = o.q || 1;
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  const g = c.createGain(); const v = o.v != null ? o.v : 0.3;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.a || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest);
  if (o.rev) { const s = c.createGain(); s.gain.value = o.rev; g.connect(s); s.connect(AUDIO.rev); }
  src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
}

// ---------- Soundeffekte ----------
const SFX = {
  click: (d, t) => { voice(d, t, 0.06, { type: 'triangle', f: 900, f2: 1400, v: 0.25 }); },
  pick: (d, t) => { voice(d, t, 0.09, { type: 'triangle', f: 660, f2: 990, v: 0.25 }); voice(d, t + 0.04, 0.08, { type: 'sine', f: 1320, v: 0.12 }); },
  tick: (d, t) => { voice(d, t, 0.03, { type: 'square', f: 1800, v: 0.05 }); },
  hover: (d, t) => { voice(d, t, 0.03, { type: 'sine', f: 1500, v: 0.06 }); },
  error: (d, t) => { voice(d, t, 0.09, { type: 'square', f: 180, v: 0.12, lp: 900 }); voice(d, t + 0.11, 0.12, { type: 'square', f: 150, v: 0.12, lp: 900 }); },
  plant: (d, t) => { voice(d, t, 0.14, { type: 'sine', f: 210, f2: 70, v: 0.5 }); noiseHit(d, t, 0.08, { f: 700, q: 0.8, v: 0.25 }); voice(d, t + 0.06, 0.15, { type: 'triangle', f: 520, f2: 780, v: 0.12 }); },
  fuse: (d, t) => { noiseHit(d, t, 0.5, { ft: 'highpass', f: 3000, v: 0.12 }); voice(d, t, 0.2, { type: 'triangle', f: 400, f2: 800, v: 0.15 }); },
  dig: (d, t) => { noiseHit(d, t, 0.16, { f: 500, f2: 200, q: 1.2, v: 0.35 }); voice(d, t, 0.1, { type: 'sine', f: 160, f2: 80, v: 0.3 }); },
  shoot: (d, t) => { voice(d, t, 0.08, { type: 'sine', f: 520 * (0.92 + Math.random() * 0.16), f2: 240, v: 0.22 }); noiseHit(d, t, 0.03, { f: 2500, v: 0.08 }); },
  shootIce: (d, t) => { voice(d, t, 0.1, { type: 'triangle', f: 1100, f2: 700, v: 0.16 }); voice(d, t + 0.02, 0.12, { type: 'sine', f: 2200, v: 0.06, rev: 0.4 }); },
  spore: (d, t) => { voice(d, t, 0.07, { type: 'square', f: 700, f2: 300, v: 0.08, lp: 1800 }); },
  needle: (d, t) => { voice(d, t, 0.06, { type: 'sawtooth', f: 1400, f2: 600, v: 0.07, lp: 3000 }); },
  lob: (d, t) => { voice(d, t, 0.18, { type: 'sine', f: 300, f2: 600, v: 0.2 }); noiseHit(d, t, 0.1, { f: 900, v: 0.1 }); },
  throw: (d, t) => { noiseHit(d, t, 0.18, { f: 800, f2: 2400, q: 2, v: 0.18 }); },
  hit: (d, t) => { noiseHit(d, t, 0.07, { ft: 'lowpass', f: 1200 * (0.8 + Math.random() * 0.4), v: 0.32 }); voice(d, t, 0.07, { type: 'sine', f: 220, f2: 90, v: 0.2 }); },
  hitMetal: (d, t) => { voice(d, t, 0.12, { type: 'square', f: 1250, v: 0.06, lp: 4000 }); voice(d, t, 0.18, { type: 'triangle', f: 1870, v: 0.06, rev: 0.3 }); noiseHit(d, t, 0.05, { f: 4000, v: 0.12 }); },
  clang: (d, t) => { voice(d, t, 0.3, { type: 'square', f: 620, v: 0.08, lp: 3000 }); voice(d, t, 0.4, { type: 'triangle', f: 931, v: 0.1, rev: 0.4 }); noiseHit(d, t, 0.08, { f: 3000, v: 0.2 }); },
  rip: (d, t) => { noiseHit(d, t, 0.22, { f: 2000, f2: 600, q: 3, v: 0.3 }); },
  pop: (d, t) => { voice(d, t, 0.08, { type: 'sine', f: 900, f2: 200, v: 0.3 }); noiseHit(d, t, 0.04, { ft: 'highpass', f: 2000, v: 0.2 }); },
  poof: (d, t) => { noiseHit(d, t, 0.25, { f: 600, f2: 2000, v: 0.2 }); },
  die: (d, t) => { voice(d, t, 0.28, { type: 'sine', f: 380 * (0.9 + Math.random() * 0.2), f2: 90, v: 0.28 }); noiseHit(d, t, 0.15, { ft: 'lowpass', f: 900, v: 0.2 }); },
  splat: (d, t) => { noiseHit(d, t, 0.2, { ft: 'lowpass', f: 1400, f2: 300, v: 0.4 }); voice(d, t, 0.2, { type: 'sine', f: 300, f2: 60, v: 0.3 }); },
  boing: (d, t) => { voice(d, t, 0.35, { type: 'sine', f: 180, f2: 620, slide: 0.25, v: 0.3, vib: 18, vibD: 30 }); },
  yeet: (d, t) => { voice(d, t, 0.4, { type: 'square', f: 400, f2: 1200, v: 0.08, lp: 2000 }); noiseHit(d, t, 0.3, { f: 1000, f2: 3000, v: 0.15 }); },
  gulp: (d, t) => { voice(d, t, 0.12, { type: 'sine', f: 300, f2: 120, v: 0.35 }); voice(d, t + 0.12, 0.14, { type: 'sine', f: 220, f2: 90, v: 0.3 }); },
  squash: (d, t) => { noiseHit(d, t, 0.15, { ft: 'lowpass', f: 900, v: 0.35 }); voice(d, t, 0.12, { type: 'sine', f: 160, f2: 60, v: 0.3 }); },
  munch: (d, t) => { noiseHit(d, t, 0.07, { f: 450 + Math.random() * 200, q: 2, v: 0.22 }); },
  chomp: (d, t) => { voice(d, t, 0.08, { type: 'square', f: 160, f2: 90, v: 0.2, lp: 1200 }); noiseHit(d, t, 0.1, { f: 600, v: 0.3 }); voice(d, t + 0.14, 0.1, { type: 'square', f: 140, f2: 80, v: 0.18, lp: 1200 }); },
  explode: (d, t) => { noiseHit(d, t, 0.9, { ft: 'lowpass', f: 2400, f2: 90, v: 0.8, rev: 0.4 }); voice(d, t, 0.7, { type: 'sine', f: 120, f2: 30, v: 0.7 }); voice(d, t, 0.3, { type: 'square', f: 80, f2: 40, v: 0.15, lp: 500 }); },
  explodeSmall: (d, t) => { noiseHit(d, t, 0.5, { ft: 'lowpass', f: 1800, f2: 120, v: 0.5 }); voice(d, t, 0.4, { type: 'sine', f: 140, f2: 40, v: 0.5 }); },
  fire: (d, t) => { noiseHit(d, t, 1.0, { f: 800, f2: 300, q: 0.7, v: 0.5, a: 0.05, rev: 0.3 }); voice(d, t, 0.6, { type: 'sawtooth', f: 90, f2: 50, v: 0.12, lp: 400 }); },
  gas: (d, t) => { noiseHit(d, t, 0.7, { f: 400, f2: 1200, q: 0.8, v: 0.25, a: 0.08 }); voice(d, t, 0.5, { type: 'sine', f: 200, f2: 160, v: 0.15, vib: 7, vibD: 20 }); },
  timestop: (d, t) => { for (let i = 0; i < 4; i++) voice(d, t + i * 0.12, 0.3, { type: 'triangle', f: 1500 - i * 220, v: 0.14, rev: 0.6 }); voice(d, t, 1.0, { type: 'sine', f: 300, f2: 80, v: 0.2 }); },
  sting: (d, t) => { voice(d, t, 0.05, { type: 'sawtooth', f: 1600, f2: 900, v: 0.05, lp: 3500 }); },
  zap: (d, t) => { noiseHit(d, t, 0.25, { ft: 'highpass', f: 2500, v: 0.35 }); voice(d, t, 0.2, { type: 'square', f: 90, f2: 40, v: 0.2, lp: 2000, vib: 40, vibD: 60 }); },
  thunder: (d, t) => { noiseHit(d, t, 1.2, { ft: 'lowpass', f: 1600, f2: 80, v: 0.7, rev: 0.6 }); noiseHit(d, t, 0.15, { ft: 'highpass', f: 3000, v: 0.4 }); },
  magnet: (d, t) => { voice(d, t, 0.4, { type: 'sine', f: 300, f2: 1200, v: 0.2, vib: 20, vibD: 40 }); },
  vine: (d, t) => { noiseHit(d, t, 0.3, { f: 300, f2: 900, q: 2, v: 0.2 }); voice(d, t, 0.25, { type: 'triangle', f: 200, f2: 400, v: 0.12 }); },
  whoosh: (d, t) => { noiseHit(d, t, 0.5, { f: 300, f2: 2500, q: 1.5, v: 0.35, a: 0.05 }); },
  gust: (d, t) => { noiseHit(d, t, 1.4, { f: 500, f2: 1600, q: 0.6, v: 0.25, a: 0.3 }); },
  armed: (d, t) => { voice(d, t, 0.06, { type: 'square', f: 1200, v: 0.08 }); voice(d, t + 0.09, 0.06, { type: 'square', f: 1600, v: 0.08 }); },
  ping: (d, t) => { voice(d, t, 0.35, { type: 'triangle', f: 1760, v: 0.15, rev: 0.6 }); voice(d, t, 0.25, { type: 'sine', f: 2640, v: 0.06 }); },
  frog: (d, t) => { voice(d, t, 0.08, { type: 'square', f: 320, f2: 240, v: 0.12, lp: 1500 }); voice(d, t + 0.12, 0.12, { type: 'square', f: 260, f2: 200, v: 0.12, lp: 1500 }); },
  magic: (d, t) => { for (let i = 0; i < 5; i++) voice(d, t + i * 0.05, 0.2, { type: 'sine', f: mtof(84 + [0, 4, 7, 11, 14][i]), v: 0.08, rev: 0.6 }); },
  thud: (d, t) => { voice(d, t, 0.2, { type: 'sine', f: 120, f2: 45, v: 0.5 }); noiseHit(d, t, 0.1, { ft: 'lowpass', f: 600, v: 0.3 }); },
  splash: (d, t) => { noiseHit(d, t, 0.5, { ft: 'lowpass', f: 3000, f2: 400, v: 0.4 }); for (let i = 0; i < 3; i++) voice(d, t + 0.08 + i * 0.07, 0.06, { type: 'sine', f: 600 + Math.random() * 600, f2: 1200, v: 0.08 }); },
  skid: (d, t) => { noiseHit(d, t, 0.5, { f: 2500, q: 6, v: 0.25 }); },
  crash: (d, t) => { noiseHit(d, t, 0.6, { ft: 'lowpass', f: 3000, f2: 200, v: 0.5 }); voice(d, t, 0.4, { type: 'square', f: 200, f2: 60, v: 0.12, lp: 900 }); SFX.clang(d, t + 0.05); },
  smash: (d, t) => { voice(d, t, 0.5, { type: 'sine', f: 90, f2: 30, v: 0.8 }); noiseHit(d, t, 0.4, { ft: 'lowpass', f: 900, f2: 100, v: 0.6 }); },
  disco: (d, t) => { for (const [i, m] of [[0, 60], [1, 64], [2, 67], [3, 72]]) voice(d, t + i * 0.06, 0.25, { type: 'square', f: mtof(m + 12), v: 0.05, lp: 3000 }); },
  rumble: (d, t) => { noiseHit(d, t, 1.0, { ft: 'lowpass', f: 300, v: 0.4, a: 0.2 }); },
  sizzle: (d, t) => { noiseHit(d, t, 0.8, { ft: 'highpass', f: 3500, v: 0.18, a: 0.02 }); },
  mower: (d, t) => { voice(d, t, 1.3, { type: 'sawtooth', f: 70, f2: 110, v: 0.18, lp: 700, vib: 30, vibD: 12 }); voice(d, t, 1.3, { type: 'square', f: 140, f2: 220, v: 0.05, lp: 900 }); },
  sun: (d, t) => { voice(d, t, 0.12, { type: 'triangle', f: 880, v: 0.18 }); voice(d, t + 0.06, 0.18, { type: 'triangle', f: 1320, v: 0.16, rev: 0.4 }); },
  sunSpawn: (d, t) => { voice(d, t, 0.25, { type: 'sine', f: 1200, f2: 1800, v: 0.07, rev: 0.6 }); },
  coin: (d, t) => { voice(d, t, 0.08, { type: 'square', f: 1320, v: 0.08, lp: 5000 }); voice(d, t + 0.07, 0.25, { type: 'square', f: 1760, v: 0.08, lp: 5000, rev: 0.3 }); },
  buy: (d, t) => { SFX.coin(d, t); [0, 4, 7, 12].forEach((m, i) => voice(d, t + 0.1 + i * 0.06, 0.2, { type: 'triangle', f: mtof(72 + m), v: 0.12 })); },
  unlock: (d, t) => { [0, 4, 7, 12, 16].forEach((m, i) => voice(d, t + i * 0.07, 0.4, { type: 'triangle', f: mtof(72 + m), v: 0.14, rev: 0.5 })); },
  horn: (d, t) => { voice(d, t, 0.5, { type: 'sawtooth', f: mtof(55), v: 0.15, lp: 1400, a: 0.05 }); voice(d, t + 0.25, 0.7, { type: 'sawtooth', f: mtof(60), v: 0.15, lp: 1400, a: 0.05, rev: 0.3 }); },
  alarm: (d, t) => { for (let i = 0; i < 3; i++) voice(d, t + i * 0.42, 0.38, { type: 'sawtooth', f: mtof(57), f2: mtof(64), slide: 0.3, v: 0.16, lp: 1800, a: 0.03, rev: 0.3 }); },
  winHit: (d, t) => { voice(d, t, 0.6, { type: 'sine', f: 200, f2: 60, v: 0.5 }); },
  win: (d, t) => { [[0, 72], [0.12, 76], [0.24, 79], [0.36, 84], [0.6, 79], [0.72, 84]].forEach(([dt, m]) => { voice(d, t + dt, 0.35, { type: 'square', f: mtof(m), v: 0.08, lp: 3000, rev: 0.3 }); voice(d, t + dt, 0.35, { type: 'triangle', f: mtof(m - 12), v: 0.12 }); }); },
  lose: (d, t) => { [[0, 67], [0.35, 66], [0.7, 65], [1.05, 64]].forEach(([dt, m], i) => voice(d, t + dt, i === 3 ? 1.0 : 0.38, { type: 'sawtooth', f: mtof(m - 12), f2: i === 3 ? mtof(m - 13) : null, v: 0.16, lp: 1100, vib: i === 3 ? 6 : 0, vibD: 10 })); },
  star: (d, t) => { voice(d, t, 0.3, { type: 'triangle', f: 1320, f2: 1760, v: 0.15, rev: 0.5 }); },
  boss: (d, t) => { voice(d, t, 1.6, { type: 'sawtooth', f: 55, f2: 40, v: 0.3, lp: 500, a: 0.1 }); noiseHit(d, t, 1.2, { ft: 'lowpass', f: 400, v: 0.4, a: 0.2, rev: 0.5 }); voice(d, t, 1.4, { type: 'square', f: 82, f2: 60, v: 0.1, lp: 300 }); },
  roar: (d, t) => { voice(d, t, 0.8, { type: 'sawtooth', f: 90, f2: 60, v: 0.22, lp: 700, vib: 12, vibD: 10 }); noiseHit(d, t, 0.6, { f: 400, q: 0.8, v: 0.3 }); },
  bossDie: (d, t) => { SFX.explode(d, t); SFX.explode(d, t + 0.4); [0, 4, 7, 12].forEach((m, i) => voice(d, t + 0.9 + i * 0.1, 0.5, { type: 'triangle', f: mtof(72 + m), v: 0.15, rev: 0.5 })); },
  warn: (d, t) => { voice(d, t, 0.1, { type: 'square', f: 880, v: 0.06 }); voice(d, t + 0.15, 0.1, { type: 'square', f: 880, v: 0.06 }); },
  charge: (d, t) => { voice(d, t, 1.6, { type: 'sawtooth', f: 200, f2: 1600, slide: 1.6, v: 0.08, lp: 2500 }); },
  laser: (d, t) => { voice(d, t, 0.6, { type: 'sawtooth', f: 1400, f2: 200, v: 0.18, lp: 4000 }); noiseHit(d, t, 0.5, { ft: 'lowpass', f: 2000, f2: 200, v: 0.4 }); },
  rocket: (d, t) => { noiseHit(d, t, 0.6, { f: 1200, f2: 300, q: 1, v: 0.3 }); },
  repair: (d, t) => { for (let i = 0; i < 4; i++) voice(d, t + i * 0.12, 0.06, { type: 'square', f: 900, v: 0.05 }); },
  freeze: (d, t) => { noiseHit(d, t, 0.4, { ft: 'highpass', f: 5000, v: 0.2 }); voice(d, t, 0.4, { type: 'triangle', f: 1800, f2: 2600, v: 0.08, rev: 0.6 }); },
  angry: (d, t) => { voice(d, t, 0.25, { type: 'sawtooth', f: 200, f2: 320, v: 0.15, lp: 1500, vib: 25, vibD: 20 }); },
};
function sfx(name, vol = 1) {
  if (!AUDIO.ctx || RT.demo || !SETTINGS.sfxOn) return;
  const f = SFX[name];
  if (!f) return;
  const c = AUDIO.ctx, now = c.currentTime;
  const gap = name === 'hit' || name === 'munch' || name === 'shoot' || name === 'sting' ? 0.045 : 0.03;
  if (now - (AUDIO.last[name] || 0) < gap) return;
  AUDIO.last[name] = now;
  try {
    let dest = AUDIO.fx;
    if (vol !== 1) { dest = c.createGain(); dest.gain.value = vol; dest.connect(AUDIO.fx); }
    f(dest, now + 0.005);
  } catch (e) { /* Audio darf nie das Spiel stören */ }
}

// ---------- Musik ----------
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  mixo: [0, 2, 4, 5, 7, 9, 10], phrygdom: [0, 1, 4, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11],
};
const SONGS = {
  menu: { bpm: 100, root: 60, scale: 'major', prog: [0, 5, 3, 4], lead: 'pluck', bass: 'round', swing: 0.12, drums: 0.5, seed: 11 },
  map: { bpm: 96, root: 62, scale: 'major', prog: [0, 3, 4, 3], lead: 'bell', bass: 'round', swing: 0.15, drums: 0.3, seed: 5 },
  garden: { bpm: 116, root: 62, scale: 'major', prog: [0, 4, 5, 3], lead: 'pluck', bass: 'bouncy', swing: 0.08, drums: 1, seed: 21 },
  night: { bpm: 92, root: 57, scale: 'dorian', prog: [0, 6, 5, 4], lead: 'bell', bass: 'round', swing: 0.18, drums: 0.7, seed: 33 },
  pond: { bpm: 104, root: 65, scale: 'lydian', prog: [0, 1, 0, 4], lead: 'marimba', bass: 'round', swing: 0.1, drums: 0.8, seed: 41 },
  roof: { bpm: 122, root: 64, scale: 'mixo', prog: [0, 6, 3, 0], lead: 'square', bass: 'funky', swing: 0.14, drums: 1, seed: 52 },
  frost: { bpm: 98, root: 67, scale: 'major', prog: [0, 3, 5, 4], lead: 'bell', bass: 'round', swing: 0.05, drums: 0.7, seed: 63, penta: true },
  desert: { bpm: 106, root: 62, scale: 'phrygdom', prog: [0, 1, 0, 6], lead: 'reed', bass: 'bouncy', swing: 0.1, drums: 0.9, seed: 74 },
  volcano: { bpm: 134, root: 57, scale: 'harm', prog: [0, 5, 3, 4], lead: 'saw', bass: 'drive', swing: 0, drums: 1.2, seed: 85 },
};
function buildSong(key) {
  const st = SONGS[key] || SONGS.menu;
  const rng = makeRng(st.seed * 7919 + 3);
  const sc = SCALES[st.scale];
  const deg = (d, oct = 0) => st.root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
  // Melodie: 8 Takte à 16 Schritte, aus Motiven gebaut (A A' B A'')
  const rhythms = [[0, 4, 6, 8, 12], [0, 3, 6, 8, 10, 12], [0, 2, 4, 8, 11, 12, 14], [0, 6, 8, 12, 14], [0, 4, 8, 10, 12]];
  const motif = () => { const r = rng.pick(rhythms); let d = rng.int(0, 4); return r.map(s => { d += rng.pick([-2, -1, 1, 1, 2, 0]); if (st.penta && (d % 7 === 3 || d % 7 === 6)) d++; return { s, d, len: rng.pick([1, 2, 2, 3]) }; }); };
  const A = motif(), B = motif(), C = motif();
  const vary = m => m.map(n => ({ s: n.s, d: n.d + (rng() < 0.3 ? rng.pick([-1, 1, 2]) : 0), len: n.len }));
  const bars = [A, vary(A), B, vary(A), C, vary(C), B, vary(B)];
  return { key, st, deg, bars, stepDur: 60 / st.bpm / 4 };
}
function playMusic(key) {
  if (AUDIO.songKey === key) return;
  AUDIO.songKey = key;
  AUDIO.boss = false; AUDIO.boost = 0;
  if (!AUDIO.ctx) return;
  AUDIO.song = buildSong(key);
  AUDIO.step = 0;
  AUDIO.nextT = AUDIO.ctx.currentTime + 0.12;
}
function stopMusic() { AUDIO.song = null; AUDIO.songKey = ''; }
function musicIntensity(v) { AUDIO.inten = clamp(v, 0, 1); }
function musicBoost(v) { AUDIO.boost = Math.min(1, AUDIO.boost + v); }
function musicBoss(on) { AUDIO.boss = on; }
function musicTick() {
  const c = AUDIO.ctx, song = AUDIO.song;
  if (!c || !song || c.state !== 'running') return;
  AUDIO.boost = Math.max(0, AUDIO.boost - 0.0009);
  while (AUDIO.nextT < c.currentTime + 0.14) {
    try { playStep(song, AUDIO.step, AUDIO.nextT); } catch (e) { /* */ }
    const sw = (AUDIO.step % 2 === 0 ? 1 + song.st.swing : 1 - song.st.swing);
    AUDIO.nextT += song.stepDur * sw;
    AUDIO.step++;
  }
}
function playStep(song, step, t) {
  const d = AUDIO.mus, st = song.st;
  const s = step % 16, bar = Math.floor(step / 16) % 8;
  const chordDeg = st.prog[bar % 4];
  const I = clamp(AUDIO.inten + AUDIO.boost + (AUDIO.boss ? 0.5 : 0), 0, 1.5);
  const beat = song.stepDur;
  // Pad: Akkord am Taktanfang
  if (s === 0) {
    for (const k of [0, 2, 4]) voice(d, t, beat * 15, { type: 'sawtooth', f: mtof(song.deg(chordDeg + k, -1)), v: 0.022, a: 0.25, lp: 900, lp2: 600, det: k * 4, rev: 0.5 });
  }
  // Bass
  const bassHits = { round: [0, 8, 10], bouncy: [0, 6, 8, 14], funky: [0, 3, 6, 8, 11, 14], drive: [0, 2, 4, 6, 8, 10, 12, 14] }[st.bass];
  if (bassHits.includes(s)) {
    const off = st.bass === 'bouncy' && (s === 6 || s === 14) ? 7 : st.bass === 'funky' && s === 11 ? 4 : 0;
    voice(d, t, beat * (st.bass === 'drive' ? 1.6 : 2.6), { type: st.bass === 'drive' ? 'sawtooth' : 'triangle', f: mtof(song.deg(chordDeg, -2) + off), v: 0.2, lp: st.bass === 'drive' ? 700 : 1200, a: 0.01 });
  }
  // Melodie
  const notes = song.bars[bar];
  for (const n of notes) {
    if (n.s !== s) continue;
    const m = song.deg(n.d + (I > 0.9 && bar % 2 ? 7 : 0), 0);
    const dur = beat * (n.len * 1.6 + 0.4);
    const L = st.lead;
    if (L === 'pluck') voice(d, t, dur, { type: 'triangle', f: mtof(m), v: 0.13, lp: 3200, lp2: 900, rev: 0.25 });
    else if (L === 'bell') { voice(d, t, dur * 1.8, { type: 'sine', f: mtof(m + 12), v: 0.1, rev: 0.6 }); voice(d, t, dur, { type: 'sine', f: mtof(m + 24) * 1.003, v: 0.025 }); }
    else if (L === 'marimba') { voice(d, t, beat * 2.2, { type: 'sine', f: mtof(m), v: 0.16, a: 0.002 }); voice(d, t, beat * 0.8, { type: 'sine', f: mtof(m) * 4, v: 0.03 }); }
    else if (L === 'square') voice(d, t, dur, { type: 'square', f: mtof(m), v: 0.05, lp: 2200, lp2: 800 });
    else if (L === 'reed') voice(d, t, dur, { type: 'sawtooth', f: mtof(m), v: 0.06, lp: 1600, vib: 5.5, vibD: 6, a: 0.03, rev: 0.3 });
    else voice(d, t, dur, { type: 'sawtooth', f: mtof(m), v: 0.06, lp: 2600, lp2: 1000, det: 7 });
  }
  // Gegenstimme bei hoher Intensität
  if (I > 0.75 && (s === 2 || s === 10)) voice(d, t, beat * 2, { type: 'triangle', f: mtof(song.deg(chordDeg + 4, 1)), v: 0.05 });
  // Schlagzeug
  const dr = st.drums * (I > 0.2 ? 1 : 0.5);
  if (dr > 0.3) {
    if (s === 0 || s === 8 || (I > 0.6 && s === 10)) { voice(d, t, 0.18, { type: 'sine', f: 150, f2: 45, slide: 0.12, v: 0.45 * Math.min(1, dr) }); }
    if ((s === 4 || s === 12) && I > 0.15) noiseHit(d, t, 0.14, { f: 1800, q: 0.7, v: 0.12 * Math.min(1, dr), rev: 0.2 });
    if (s % 2 === 0 && I > 0.35) noiseHit(d, t, 0.04, { ft: 'highpass', f: 7000, v: 0.05 });
    if (I > 0.95 && s % 2 === 1) noiseHit(d, t, 0.03, { ft: 'highpass', f: 8000, v: 0.03 });
    if (AUDIO.boss && (s === 6 || s === 14)) voice(d, t, 0.15, { type: 'sine', f: 120, f2: 50, v: 0.3 });
  }
}

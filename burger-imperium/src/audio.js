// =============================================================================
// audio.js – Soundeffekte per Web Audio API (keine Audiodateien).
// Ton startet erst nach der ersten Eingabe. Lautstärke und Tonhöhe variieren
// leicht. Optionale sanfte Musikschleife mit eigenem Schalter.
// =============================================================================
import { rand } from './anim.js';

export class GameAudio {
  constructor() {
    this.ctx = null; this.master = null; this.sfxGain = null; this.musicGain = null;
    this.enabled = true; this.musicOn = false;
    this.chain = 0; this.chainT = 0;
    this.noiseBuf = null;
    this.nextNote = 0; this.step = 0;
    this.last = {};
  }
  // iOS: AudioContext muss in einer echten Nutzergeste (touchend/click) entstehen
  // und mit resume() gestartet werden. Ein stiller Puffer schaltet den Ausgang frei.
  unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* egal */ }
    if (this.ctx) {
      if (this.ctx.state !== 'running') { this.ctx.resume().catch(() => {}); this.blip(); }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.ctx.resume && this.ctx.resume().catch(() => {});
    this.blip();
    if (!this.unlockBound) {
      this.unlockBound = true;
      const again = () => { if (this.ctx && this.ctx.state !== 'running') this.unlock(); };
      for (const ev of ['touchend', 'click', 'pointerup', 'keydown']) window.addEventListener(ev, again, { passive: true });
    }
    this.master = this.ctx.createGain(); this.master.gain.value = 0.8; this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = this.enabled ? 0.55 : 0; this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = this.musicOn ? 0.18 : 0; this.musicGain.connect(this.master);
    const len = this.ctx.sampleRate * 1;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.nextNote = this.ctx.currentTime + 0.1;
  }
  blip() {
    try { const b = this.ctx.createBuffer(1, 1, 22050); const src = this.ctx.createBufferSource(); src.buffer = b; src.connect(this.ctx.destination); src.start(0); } catch (e) { /* egal */ }
  }
  running() { return !!(this.ctx && this.ctx.state === 'running'); }
  setEnabled(on) { this.enabled = on; if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(on ? 0.55 : 0, this.ctx.currentTime, 0.05); }
  setMusic(on) { this.musicOn = on; if (this.musicGain) { this.musicGain.gain.setTargetAtTime(on ? 0.18 : 0, this.ctx.currentTime, 0.3); if (on) this.nextNote = Math.max(this.nextNote, this.ctx.currentTime + 0.05); } }
  ok() { return this.ctx && this.enabled && this.ctx.state === 'running'; }
  // Drosselung, damit sich gleiche Sounds nicht stapeln
  gate(name, min = 0.04) { const t = performance.now() / 1000; if (this.last[name] && t - this.last[name] < min) return false; this.last[name] = t; return true; }

  tone(type, f0, f1, dur, vol = 0.3, attack = 0.005, when = 0, dest) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  noise(dur, vol, freq, q = 1, type = 'bandpass', when = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  v(x = 1) { return x * rand(0.88, 1.08); }
  p(x = 1) { return x * rand(0.95, 1.05); }

  pop(pitch = 1) { if (!this.ok() || !this.gate('pop', 0.03)) return; this.tone('sine', this.p(520 * pitch), this.p(980 * pitch), 0.09, this.v(0.22)); }
  pick(i = 0) { if (!this.ok() || !this.gate('pick', 0.03)) return; this.tone('triangle', this.p(600 + i * 60), this.p(900 + i * 60), 0.07, this.v(0.16)); }
  drop(i = 0) { if (!this.ok() || !this.gate('drop', 0.03)) return; this.tone('triangle', this.p(760 - i * 30), this.p(480 - i * 30), 0.08, this.v(0.16)); }
  coin() {
    if (!this.ok() || !this.gate('coin', 0.035)) return;
    const f = 1200 * Math.pow(2, Math.min(this.chain, 14) / 14);
    this.chain++; this.chainT = 0.6;
    this.tone('square', this.p(f), this.p(f * 1.5), 0.07, this.v(0.07));
    this.tone('sine', this.p(f * 2), this.p(f * 2), 0.12, this.v(0.08), 0.002, 0.03);
  }
  ding() { if (!this.ok() || !this.gate('ding', 0.08)) return; this.tone('sine', this.p(1567), 1567, 0.5, this.v(0.2)); this.tone('sine', this.p(2349), 2349, 0.35, this.v(0.08), 0.002, 0.01); }
  click() { if (!this.ok() || !this.gate('click', 0.02)) return; this.tone('triangle', this.p(900), this.p(700), 0.04, this.v(0.14)); }
  error() { if (!this.ok() || !this.gate('err', 0.15)) return; this.tone('square', 220, 160, 0.14, 0.07); this.tone('square', 200, 140, 0.14, 0.06, 0.005, 0.1); }
  sizzle() { if (!this.ok() || !this.gate('sizzle', 0.35)) return; this.noise(0.35, this.v(0.05), 5200, 0.7, 'highpass'); }
  whoosh() { if (!this.ok() || !this.gate('whoosh', 0.1)) return; this.noise(0.28, this.v(0.12), 900, 0.8); }
  honk() { if (!this.ok()) return; this.tone('square', 392, 392, 0.14, 0.09); this.tone('square', 494, 494, 0.14, 0.06); this.tone('square', 392, 392, 0.16, 0.09, 0.005, 0.2); this.tone('square', 494, 494, 0.16, 0.06, 0.005, 0.2); }
  pay(i = 0) { if (!this.ok() || !this.gate('pay', 0.03)) return; this.tone('triangle', this.p(880 + i * 40), this.p(1320 + i * 40), 0.08, this.v(0.12)); }
  build() {
    if (!this.ok()) return;
    this.noise(0.18, 0.12, 300, 0.8, 'lowpass');
    [523, 659, 784, 1047].forEach((f, i) => this.tone('triangle', f, f, 0.18, 0.16, 0.005, 0.06 + i * 0.07));
  }
  levelup() {
    if (!this.ok()) return;
    [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone('square', f, f, 0.16, 0.07, 0.005, i * 0.09); this.tone('sine', f * 2, f * 2, 0.22, 0.06, 0.005, i * 0.09); });
    this.noise(0.6, 0.05, 6000, 0.5, 'highpass', 0.35);
  }
  confetti() { if (!this.ok()) return; for (let i = 0; i < 6; i++) this.noise(0.05, 0.05, rand(3000, 7000), 2, 'bandpass', i * 0.04); }
  thump() { if (!this.ok() || !this.gate('thump', 0.05)) return; this.tone('sine', this.p(180), this.p(70), 0.14, this.v(0.25)); }
  reject() { if (!this.ok() || !this.gate('rej', 0.2)) return; this.tone('sawtooth', 300, 200, 0.18, 0.04); }
  happy() { if (!this.ok() || !this.gate('happy', 0.15)) return; this.tone('sine', this.p(880), this.p(1320), 0.12, this.v(0.1)); }

  update(dt) {
    if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.chain = 0; }
    if (!this.ctx || !this.musicOn || this.ctx.state !== 'running') return;
    // Kleine generierte Musikschleife (Pentatonik, 8 Takte)
    const bpm = 104, spb = 60 / bpm / 2;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const prog = [0, 5, 3, 4];
    while (this.nextNote < this.ctx.currentTime + 0.25) {
      const s = this.step;
      const bar = Math.floor(s / 8) % 8, beat = s % 8;
      const root = 220 * Math.pow(2, [0, 5, -3, -2][prog.length && bar % 4] / 12);
      const when = this.nextNote - this.ctx.currentTime;
      if (beat % 4 === 0) this.tone('triangle', root / 2, root / 2, spb * 3.5, 0.35, 0.01, when, this.musicGain);
      if (beat % 2 === 1) this.tone('triangle', root, root, spb * 0.9, 0.12, 0.01, when, this.musicGain);
      const seed = (bar * 31 + beat * 17) % 13;
      if ((seed % 3 !== 0) && beat !== 7) {
        const n = scale[(seed + bar) % scale.length];
        this.tone('sine', root * 2 * Math.pow(2, n / 12), null, spb * 1.6, 0.13, 0.01, when, this.musicGain);
      }
      this.nextNote += spb; this.step++;
    }
  }
}

// =============================================================================
// anim.js – Easing, Tweens, Timelines, Federn, Objekt-Pools, Partikel, Popups
// =============================================================================

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
// Frame-unabhängiges Annähern (Halbwertszeit-artig). tau = Zeitkonstante in s
export const approach = (cur, target, dt, tau) => cur + (target - cur) * (1 - Math.exp(-dt / Math.max(1e-4, tau)));

export const Ease = {
  linear: t => t,
  inQuad: t => t * t,
  outQuad: t => 1 - (1 - t) * (1 - t),
  inCubic: t => t * t * t,
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inOutCubic: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: t => 1 - Math.pow(1 - t, 5),
  outBack: (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
  inBack: (t, s = 1.70158) => (s + 1) * t * t * t - s * t * t,
  outElastic: t => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
  },
  // Pop mit Overshoot: 0 -> 1.2 -> 1
  pop: t => {
    if (t < 0.6) return Ease.outCubic(t / 0.6) * 1.2;
    return 1.2 - 0.2 * Ease.inOutCubic((t - 0.6) / 0.4);
  },
  // Hin und zurück (0 -> 1 -> 0)
  pulse: t => Math.sin(Math.PI * clamp(t, 0, 1)),
};

// ---------------------------------------------------------------------------
// Tweens: animiert Zahlen-Eigenschaften eines Objekts
// ---------------------------------------------------------------------------
export class Tweens {
  constructor() { this.list = []; }
  to(obj, props, dur, ease = Ease.outCubic, opts = {}) {
    const from = {};
    for (const k in props) from[k] = obj[k];
    const tw = { obj, from, to: props, dur: Math.max(0.0001, dur), t: -(opts.delay || 0), ease, onDone: opts.onDone, onUpdate: opts.onUpdate, dead: false };
    // Laufende Tweens auf dieselben Eigenschaften ersetzen (keine Sprünge)
    for (const o of this.list) {
      if (o.obj === obj && !o.dead) {
        for (const k in props) if (k in o.to) { delete o.to[k]; }
      }
    }
    this.list.push(tw);
    return tw;
  }
  cancel(obj) { for (const o of this.list) if (o.obj === obj) o.dead = true; }
  update(dt) {
    for (let i = 0; i < this.list.length; i++) {
      const tw = this.list[i];
      if (tw.dead) continue;
      tw.t += dt;
      if (tw.t < 0) continue;
      const p = clamp(tw.t / tw.dur, 0, 1);
      const e = tw.ease(p);
      for (const k in tw.to) tw.obj[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      if (tw.onUpdate) tw.onUpdate(e);
      if (p >= 1) { tw.dead = true; if (tw.onDone) tw.onDone(); }
    }
    if (this.list.length > 64) this.list = this.list.filter(t => !t.dead);
  }
}

// Timeline: Abfolge von Schritten { at, dur, fn(t) } oder { at, call }
export class Timeline {
  constructor(steps, opts = {}) {
    this.steps = steps; this.t = 0; this.done = false; this.onDone = opts.onDone;
    this.length = steps.reduce((m, s) => Math.max(m, (s.at || 0) + (s.dur || 0)), 0);
  }
  update(dt) {
    if (this.done) return;
    const prev = this.t;
    this.t += dt;
    for (const s of this.steps) {
      const at = s.at || 0;
      if (s.call) { if (prev < at && this.t >= at) s.call(); continue; }
      if (this.t >= at && (prev < at + s.dur || !s._fin)) {
        const p = clamp((this.t - at) / s.dur, 0, 1);
        s.fn((s.ease || Ease.linear)(p), p);
        if (p >= 1) s._fin = true;
      }
    }
    if (this.t >= this.length) { this.done = true; if (this.onDone) this.onDone(); }
  }
  finish() { this.update(this.length - this.t + 0.001); }
}

// ---------------------------------------------------------------------------
// Feder (gedämpft) für Kamera und UI
// ---------------------------------------------------------------------------
export class Spring {
  constructor(value = 0, stiffness = 120, damping = 18) {
    this.value = value; this.target = value; this.v = 0; this.k = stiffness; this.d = damping;
  }
  update(dt) {
    // Halbimplizites Euler, stabil bei 60 Hz
    const a = this.k * (this.target - this.value) - this.d * this.v;
    this.v += a * dt;
    this.value += this.v * dt;
    return this.value;
  }
  snap(v) { this.value = this.target = v; this.v = 0; }
  kick(v) { this.v += v; }
}

// ---------------------------------------------------------------------------
// Objekt-Pool (keine Allokationen im Spielbetrieb)
// ---------------------------------------------------------------------------
export class Pool {
  constructor(factory, size) {
    this.items = []; this.factory = factory;
    for (let i = 0; i < size; i++) { const o = factory(); o.alive = false; this.items.push(o); }
  }
  get() {
    for (let i = 0; i < this.items.length; i++) if (!this.items[i].alive) { this.items[i].alive = true; return this.items[i]; }
    return null; // Obergrenze erreicht
  }
  each(fn) { for (let i = 0; i < this.items.length; i++) if (this.items[i].alive) fn(this.items[i]); }
  count() { let n = 0; for (const o of this.items) if (o.alive) n++; return n; }
  clear() { for (const o of this.items) o.alive = false; }
}

// ---------------------------------------------------------------------------
// Partikel (Welt-Raum: x, y = Boden, z = Höhe; oder Bildschirm-Raum)
// ---------------------------------------------------------------------------
export class Particles {
  constructor(max) {
    this.max = max;
    this.limit = max;
    this.pool = new Pool(() => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, life: 0, t: 0, size: 4, color: '#fff', kind: 'dust', rot: 0, vr: 0, screen: false, drag: 0 }), max);
  }
  setQuality(q) { this.limit = Math.max(20, Math.floor(this.max * q)); }
  spawn(kind, x, y, z, o = {}) {
    if (this.pool.count() >= this.limit) return null;
    const p = this.pool.get();
    if (!p) return null;
    p.kind = kind; p.x = x; p.y = y; p.z = z || 0;
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0; p.g = o.g || 0;
    p.life = o.life || 0.6; p.t = 0; p.size = o.size || 4; p.color = o.color || '#fff';
    p.rot = o.rot || 0; p.vr = o.vr || 0; p.screen = !!o.screen; p.drag = o.drag || 0;
    return p;
  }
  update(dt) {
    this.pool.each(p => {
      p.t += dt;
      if (p.t >= p.life) { p.alive = false; return; }
      if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; }
      p.vz -= p.g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (!p.screen && p.z < 0 && p.g > 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; }
      p.rot += p.vr * dt;
    });
  }
  // Hilfen für typische Effekte
  dust(x, y, n = 4, dir = 0) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn('dust', x + rand(-6, 6), y + rand(-3, 3), 2, { vx: Math.cos(a) * rand(15, 40) - dir * 30, vy: Math.sin(a) * rand(8, 20), vz: rand(10, 30), life: rand(0.35, 0.55), size: rand(4, 7), color: 'rgba(255,255,255,0.85)', drag: 3 });
    }
  }
  steam(x, y, z) {
    this.spawn('steam', x + rand(-10, 10), y + rand(-4, 4), z, { vz: rand(25, 45), vx: rand(-6, 6), life: rand(0.8, 1.3), size: rand(5, 9), color: 'rgba(255,255,255,0.7)', drag: 0.8 });
  }
  confetti(x, y, z, n = 26, colors) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(60, 170);
      this.spawn('confetti', x, y, z, { vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.6, vz: rand(160, 320), g: 520, life: rand(1.0, 1.6), size: rand(5, 8), color: pick(colors), rot: rand(0, 6), vr: rand(-12, 12), drag: 1.2 });
    }
  }
  sparkle(x, y, z, n = 6, color = '#FFD60A') {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn('spark', x, y, z, { vx: Math.cos(a) * rand(30, 80), vy: Math.sin(a) * rand(20, 50), vz: rand(30, 90), life: rand(0.4, 0.7), size: rand(4, 7), color, drag: 3 });
    }
  }
  screenConfetti(w, h, n, colors) {
    for (let i = 0; i < n; i++) {
      this.spawn('confetti', rand(0, w), rand(-60, -10), 0, { screen: true, vx: rand(-60, 60), vy: rand(80, 260), g: -300, life: rand(1.8, 2.8), size: rand(7, 12), color: pick(colors), rot: rand(0, 6), vr: rand(-10, 10), drag: 0.6 });
    }
  }
}

// ---------------------------------------------------------------------------
// Popups ("+12" mit Münze) – Welt-Raum
// ---------------------------------------------------------------------------
export class Popups {
  constructor(max = 40) {
    this.pool = new Pool(() => ({ x: 0, y: 0, z: 0, text: '', color: '#fff', t: 0, life: 0.7, icon: null, big: false }), max);
  }
  add(x, y, z, text, o = {}) {
    const p = this.pool.get();
    if (!p) return;
    p.x = x; p.y = y; p.z = z; p.text = text; p.color = o.color || '#FFD60A'; p.t = 0; p.life = o.life || 0.7; p.icon = o.icon || null; p.big = !!o.big;
  }
  update(dt) { this.pool.each(p => { p.t += dt; if (p.t >= p.life) p.alive = false; }); }
}

// ---------------------------------------------------------------------------
// Fliegende Münzen (Bildschirm-Raum) zur Geld-Anzeige
// ---------------------------------------------------------------------------
export class CoinFlyers {
  constructor(max = 60) {
    this.pool = new Pool(() => ({ sx: 0, sy: 0, cx: 0, cy: 0, t: 0, dur: 0.5, delay: 0, onArrive: null, size: 14 }), max);
    this.target = { x: 40, y: 30 };
  }
  add(sx, sy, delay, onArrive) {
    const c = this.pool.get();
    if (!c) { if (onArrive) onArrive(); return; }
    c.sx = sx; c.sy = sy; c.t = 0; c.dur = rand(0.45, 0.62); c.delay = delay || 0; c.onArrive = onArrive;
    c.cx = sx + rand(-80, 80); c.cy = Math.min(sy, this.target.y) - rand(40, 120);
  }
  update(dt) {
    this.pool.each(c => {
      if (c.delay > 0) { c.delay -= dt; return; }
      c.t += dt;
      if (c.t >= c.dur) { c.alive = false; if (c.onArrive) c.onArrive(); }
    });
  }
  pos(c) {
    const t = Ease.inOutCubic(clamp(c.t / c.dur, 0, 1));
    const u = 1 - t;
    return {
      x: u * u * c.sx + 2 * u * t * c.cx + t * t * this.target.x,
      y: u * u * c.sy + 2 * u * t * c.cy + t * t * this.target.y,
      s: 1 - 0.35 * t,
    };
  }
}

// Bogen zwischen zwei Weltpunkten (für fliegende Gegenstände)
export function arcPoint(a, b, t, height = 36) {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t) + Math.sin(Math.PI * t) * height,
  };
}

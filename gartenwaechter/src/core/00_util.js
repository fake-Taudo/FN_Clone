// Kleine Helfer: Mathe, Zufall (deterministisch), Easing, Pools.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// Deterministischer Zufall (mulberry32), damit Wellen und Simulator reproduzierbar sind.
function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const r = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.chance = p => r() < p;
  r.weighted = (items, wf) => {
    let sum = 0;
    for (const it of items) sum += wf(it);
    let x = r() * sum;
    for (const it of items) { x -= wf(it); if (x <= 0) return it; }
    return items[items.length - 1];
  };
  r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
  return r;
}
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// Easing
const Ease = {
  outBack: (t, s = 1.70158) => { t -= 1; return t * t * ((s + 1) * t + s) + 1; },
  outCubic: t => 1 - Math.pow(1 - t, 3),
  inCubic: t => t * t * t,
  inOutCubic: t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
  outQuad: t => 1 - (1 - t) * (1 - t),
  outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1,
  // Pop 0 -> 1.2 -> 1
  pop: t => t <= 0 ? 0 : t >= 1 ? 1 : t < 0.6 ? Ease.outCubic(t / 0.6) * 1.2 : 1.2 - 0.2 * Ease.inOutSine((t - 0.6) / 0.4),
};

// Einfacher Objekt-Pool: vermeidet Garbage-Spitzen bei Partikeln/Projektilen.
class Pool {
  constructor(make, size = 64) { this.make = make; this.free = []; for (let i = 0; i < size; i++) this.free.push(make()); }
  get() { return this.free.length ? this.free.pop() : this.make(); }
  put(o) { this.free.push(o); }
}

// In-place-Filter ohne neues Array; ruft onRemove für entfernte Elemente.
function compact(arr, keep, onRemove) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) {
    const o = arr[i];
    if (keep(o)) arr[j++] = o; else if (onRemove) onRemove(o);
  }
  arr.length = j;
}
const fmtInt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

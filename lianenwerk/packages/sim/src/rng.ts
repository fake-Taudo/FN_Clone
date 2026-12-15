// Geseedeter Zufall. Die Simulation benutzt NIE Math.random().

/** Schneller 32-Bit-Generator (mulberry32). Liefert Zahlen in [0, 1). */
export class Rng {
  private s: number;
  constructor(seed: number) { this.s = seed >>> 0; }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number { return a + (b - a) * this.next(); }
  int(a: number, b: number): number { return a + Math.floor(this.next() * (b - a + 1)); }
  chance(p: number): boolean { return this.next() < p; }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.next() * list.length)]; }
  weighted<T>(list: readonly T[], weight: (x: T) => number): T | undefined {
    let sum = 0;
    for (const x of list) sum += Math.max(0, weight(x));
    if (sum <= 0) return undefined;
    let r = this.next() * sum;
    for (const x of list) { r -= Math.max(0, weight(x)); if (r < 0) return x; }
    return list[list.length - 1];
  }
  get state(): number { return this.s; }
  set state(v: number) { this.s = v >>> 0; }
}

/** Stabiler 32-Bit-Hash (FNV-1a) aus beliebig vielen Teilen. */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5;
  const s = parts.join("|");
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

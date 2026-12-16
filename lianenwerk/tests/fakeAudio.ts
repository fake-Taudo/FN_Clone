// Ersatz für Web Audio in Node: baut den Graphen nach und wirft bei Fehlern, die echte Browser auch werfen
// (exponentielle Rampe auf 0, nicht endliche Werte, doppelt gestartete Quellen, Puffer ohne Länge).
/* eslint-disable @typescript-eslint/no-explicit-any */

function chk(...v: number[]): void {
  for (const x of v) if (!Number.isFinite(x)) throw new TypeError(`nicht endlicher Wert ${x}`);
}

export class FakeParam {
  events: [string, number, number][] = [];
  constructor(public value = 0) {}
  setValueAtTime(v: number, t: number) { chk(v, t); if (t < 0) throw new RangeError("negative Zeit"); this.events.push(["set", v, t]); this.value = v; return this; }
  linearRampToValueAtTime(v: number, t: number) { chk(v, t); this.events.push(["lin", v, t]); this.value = v; return this; }
  exponentialRampToValueAtTime(v: number, t: number) {
    chk(v, t);
    if (!(v > 0) && !(v < 0)) throw new RangeError("exponentialRamp braucht einen Wert ungleich 0");
    this.events.push(["exp", v, t]); this.value = v; return this;
  }
  setTargetAtTime(v: number, t: number, tau: number) { chk(v, t, tau); if (!(tau > 0)) throw new RangeError("Zeitkonstante muss > 0 sein"); this.events.push(["target", v, t]); this.value = v; return this; }
  cancelScheduledValues(t: number) { chk(t); this.events.push(["cancel", 0, t]); return this; }
}

export class FakeNode {
  outputs: (FakeNode | FakeParam)[] = [];
  constructor(public ctx: FakeContext, public kind: string) { ctx.counts[kind] = (ctx.counts[kind] || 0) + 1; }
  connect<T extends FakeNode | FakeParam>(n: T): T {
    if (!n) throw new TypeError("connect ohne Ziel");
    this.outputs.push(n);
    return n;
  }
  disconnect() { this.outputs = []; }
}

class FakeGain extends FakeNode { gain = new FakeParam(1); }
class FakeSource extends FakeNode {
  started = false;
  startAt = 0;
  start(t = 0, off = 0) { chk(t, off); if (this.started) throw new Error("Quelle zweimal gestartet"); this.started = true; this.startAt = t; this.ctx.starts.push(t); }
  stop(t = 0) { chk(t); if (!this.started) throw new Error("stop vor start"); }
}
class FakeOsc extends FakeSource { type = "sine"; frequency = new FakeParam(440); detune = new FakeParam(0); }
class FakeBufSrc extends FakeSource { buffer: FakeBuffer | null = null; loop = false; playbackRate = new FakeParam(1); }
class FakeBiquad extends FakeNode { type = "lowpass"; frequency = new FakeParam(350); Q = new FakeParam(1); gain = new FakeParam(0); }
class FakeShaper extends FakeNode { curve: Float32Array | null = null; oversample = "none"; }
class FakeConvolver extends FakeNode { buffer: FakeBuffer | null = null; normalize = true; }
class FakeComp extends FakeNode { threshold = new FakeParam(-24); knee = new FakeParam(30); ratio = new FakeParam(12); attack = new FakeParam(0.003); release = new FakeParam(0.25); reduction = 0; }
class FakePanner extends FakeNode { pan = new FakeParam(0); }

export class FakeBuffer {
  data: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    if (!(length > 0)) throw new RangeError("Puffer ohne Länge");
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  getChannelData(i: number) { return this.data[i]; }
}

export class FakeContext {
  sampleRate = 8000;
  currentTime = 0;
  state: "running" | "suspended" = "running";
  counts: Record<string, number> = {};
  starts: number[] = [];
  destination = new FakeNode(this, "destination");
  createGain() { return new FakeGain(this, "gain"); }
  createOscillator() { return new FakeOsc(this, "osc"); }
  createBufferSource() { return new FakeBufSrc(this, "buffer"); }
  createBiquadFilter() { return new FakeBiquad(this, "biquad"); }
  createWaveShaper() { return new FakeShaper(this, "shaper"); }
  createConvolver() { return new FakeConvolver(this, "convolver"); }
  createDynamicsCompressor() { return new FakeComp(this, "comp"); }
  createStereoPanner() { return new FakePanner(this, "panner"); }
  createBuffer(ch: number, len: number, sr: number) { return new FakeBuffer(ch, len, sr); }
  suspend() { this.state = "suspended"; return Promise.resolve(); }
  resume() { this.state = "running"; return Promise.resolve(); }
  /** Alle Knoten, die (direkt oder indirekt) an `n` hängen. */
  static reach(n: FakeNode, seen = new Set<FakeNode>()): Set<FakeNode> {
    for (const o of n.outputs) if (o instanceof FakeNode && !seen.has(o)) { seen.add(o); FakeContext.reach(o, seen); }
    return seen;
  }
}

export const asCtx = (f: FakeContext): BaseAudioContext => f as any;

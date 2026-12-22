// Kleine Binär-Werkzeuge für das Koop-Netz: Varints, Zickzack, Fließkomma, Texte.
// Zahlen werden arithmetisch (nicht mit Bit-Operatoren) kodiert, damit auch Werte über 2^31 sicher sind.

const enc = new TextEncoder();
const dec = new TextDecoder();

export class ByteWriter {
  buf: Uint8Array;
  n = 0;
  private dv: DataView;

  constructor(size = 1024) {
    this.buf = new Uint8Array(size);
    this.dv = new DataView(this.buf.buffer);
  }

  private room(k: number): void {
    if (this.n + k <= this.buf.length) return;
    let size = this.buf.length * 2;
    while (size < this.n + k) size *= 2;
    const nb = new Uint8Array(size);
    nb.set(this.buf.subarray(0, this.n));
    this.buf = nb;
    this.dv = new DataView(nb.buffer);
  }

  u8(v: number): void { this.room(1); this.buf[this.n++] = v & 255; }

  /** Vorzeichenlose ganze Zahl (7 Bit je Byte). */
  uv(v: number): void {
    let x = Math.max(0, Math.floor(v));
    if (this.n + 8 > this.buf.length) this.room(8);
    if (x < 128) { this.buf[this.n++] = x; return; }
    while (x >= 128) { this.buf[this.n++] = (x % 128) + 128; x = Math.floor(x / 128); }
    this.buf[this.n++] = x;
  }

  /** Ganze Zahl mit Vorzeichen (Zickzack). */
  iv(v: number): void { const x = Math.round(v); this.uv(x < 0 ? -x * 2 - 1 : x * 2); }

  /** Kommazahl mit zwei Nachkommastellen (Koordinaten in Zellen, Beträge). */
  c(v: number): void { this.iv(Number.isFinite(v) ? v * 100 : 0); }

  f32(v: number): void { this.room(4); this.dv.setFloat32(this.n, v, true); this.n += 4; }

  str(s: string): void {
    const b = enc.encode(s);
    this.uv(b.length);
    this.room(b.length);
    this.buf.set(b, this.n);
    this.n += b.length;
  }

  bytes(): Uint8Array { return this.buf.slice(0, this.n); }
  reset(): void { this.n = 0; }
}

export class ByteReader {
  i = 0;
  private dv: DataView;
  constructor(readonly buf: Uint8Array) { this.dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength); }

  get done(): boolean { return this.i >= this.buf.length; }

  private need(k: number): void { if (this.i + k > this.buf.length) throw new RangeError("Paket zu kurz"); }

  u8(): number { this.need(1); return this.buf[this.i++]; }

  uv(): number {
    let x = 0, mul = 1;
    for (let k = 0; k < 9; k++) {
      const b = this.u8();
      x += (b % 128) * mul;
      if (b < 128) return x;
      mul *= 128;
    }
    throw new RangeError("Varint zu lang");
  }

  iv(): number { const z = this.uv(); return z % 2 ? -(z + 1) / 2 : z / 2; }
  c(): number { return this.iv() / 100; }
  f32(): number { this.need(4); const v = this.dv.getFloat32(this.i, true); this.i += 4; return v; }

  str(): string {
    const len = this.uv();
    this.need(len);
    const s = dec.decode(this.buf.subarray(this.i, this.i + len));
    this.i += len;
    return s;
  }
}

/** Wie der Empfänger eine Kommazahl sieht (für Vergleiche auf Server und in Tests). */
export function q2(v: number): number { return Math.round((Number.isFinite(v) ? v : 0) * 100) / 100; }

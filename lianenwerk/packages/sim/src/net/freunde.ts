// Freunde ohne Konto: Jedes Gerät hat ein Geheimnis, daraus folgt der Freundschaftscode. Der Server speichert nichts;
// jedes Gerät schickt beim Verbinden seine eigene Liste, und der Server gleicht die Listen der Geräte ab, die gerade da sind.
import { CODE_CHARS } from "./protocol";

export const FREUND_LAENGE = 10;
/** Grenzen der Listen, die ein Gerät schicken darf. */
export const FREUNDE_MAX = 60, OFFEN_MAX = 20, ZU_MAX = 200;
/** So lange gilt eine Einladung in einen Raum (Sekunden). */
export const EINLADUNG_SEKUNDEN = 180;

/** Was Freunde voneinander sehen. */
export interface FreundKarte { name: string; /** Held (Bild) */ bild: string; stufe: number; medaillen: number; siege: number }
/** Wo jemand gerade ist. */
export type FreundOrt = "menue" | "spiel" | "koop";
export type FreundStatus = FreundOrt | "versteckt" | "offline";

/** Vollständiger Stand eines Geräts; wird bei jeder Änderung neu geschickt. */
export interface FreundStand {
  geheim: string;
  karte: FreundKarte;
  ort: FreundOrt;
  /** Raum, in dem dieses Gerät gerade wartet (für „Beitreten“ bei Freunden). */
  raum: string | null;
  /** Dürfen Freunde sehen, dass dieses Gerät da ist? */
  sichtbar: boolean;
  /** Nimmt dieses Gerät Anfragen an? */
  anfragen: boolean;
  freunde: string[];
  /** Eigene Anfragen ohne Antwort. */
  offen: string[];
  /** Abgelehnte Codes: Von dort kommt nichts mehr. */
  zu: string[];
}

/** Antwort des Servers: alles, was dieses Gerät gerade wissen darf. */
export interface FreundBild {
  freunde: { code: string; status: FreundStatus; karte?: FreundKarte; raum?: string }[];
  /** Anfragen von Geräten, die gerade da sind. */
  anfragen: { code: string; karte: FreundKarte }[];
  /** Eigene Anfragen, die angenommen wurden. */
  neu: { code: string; karte: FreundKarte }[];
  /** Freundschaften und Anfragen, die es auf der anderen Seite nicht mehr gibt. */
  weg: string[];
}

export interface Einladung { von: string; name: string; bild: string; raum: string; karte: string; art: string }

/** Eingabe säubern: groß, ohne Leer- und Trennzeichen; versteht auch ganze Links mit ?freund=…. */
export function freundCode(eingabe: string): string {
  const s = String(eingabe || "").trim(), m = /[?&]freund=([A-Za-z0-9-]+)/.exec(s);
  return (m ? m[1] : s).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, FREUND_LAENGE);
}
export const istFreundCode = (s: unknown): s is string => typeof s === "string" && s.length === FREUND_LAENGE && [...s].every((ch) => CODE_CHARS.includes(ch));
/** Anzeige in zwei Hälften: K7M2Q-DXR4B. */
export const zeigeFreundCode = (s: string): string => (s.length > 5 ? `${s.slice(0, 5)}-${s.slice(5)}` : s);

export const istGeheim = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f]{32}$/.test(s);
/** Code zu einem Geheimnis. Nur wer das Geheimnis hat, kann sich unter dem Code anmelden. */
export function codeZu(geheim: string): string {
  const b = sha256("lianenwerk-freund:" + geheim);
  let s = "", rest = 0, bits = 0, i = 0;
  while (s.length < FREUND_LAENGE) {
    if (bits < 5) { rest = ((rest << 8) | b[i++]) & 0xffff; bits += 8; }
    bits -= 5;
    s += CODE_CHARS[(rest >> bits) & 31];
  }
  return s;
}

const K = new Uint32Array(64), START = new Uint32Array(8);
{
  // Konstanten aus den Nachkommastellen der Wurzeln der ersten Primzahlen
  let n = 0;
  for (let p = 2; n < 64; p++) {
    let prim = true;
    for (let t = 2; t * t <= p; t++) if (p % t === 0) { prim = false; break; }
    if (!prim) continue;
    const teil = (w: number) => ((w - Math.floor(w)) * 4294967296) >>> 0;
    if (n < 8) START[n] = teil(Math.sqrt(p));
    K[n++] = teil(Math.cbrt(p));
  }
}
/** SHA-256 in reinem JavaScript: Der Browser bietet sein eigenes nur auf gesicherten Seiten an. */
export function sha256(text: string): Uint8Array {
  const roh = new TextEncoder().encode(text), n = ((roh.length + 72) >> 6) << 6, d = new Uint8Array(n), v = new DataView(d.buffer);
  d.set(roh); d[roh.length] = 0x80; v.setUint32(n - 4, roh.length * 8);
  const H = START.slice(), w = new Uint32Array(64), r = (x: number, k: number) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = v.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const a = w[i - 15], b = w[i - 2];
      w[i] = w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10));
    }
    let [a, b, c, e, f, g, h, k] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      k = h; h = g; g = f; f = (e + t1) >>> 0; e = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    [a, b, c, e, f, g, h, k].forEach((x, i) => { H[i] = H[i] + x; });
  }
  const aus = new Uint8Array(32), av = new DataView(aus.buffer);
  H.forEach((x, i) => av.setUint32(i * 4, x));
  return aus;
}

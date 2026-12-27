// Geteilte Karte im Koop: Jeder baut nur in seinem Teil. Die Teile sind immer gleich groß, egal ob zu zweit, zu dritt oder zu viert.
import { FIELD_H, FIELD_W } from "./map";

/** ganz = alle dürfen überall bauen. */
export const TEILUNGEN = ["ganz", "waagerecht", "senkrecht", "schraeg", "viertel"] as const;
export type Teilung = (typeof TEILUNGEN)[number];

export const istTeilung = (s: unknown): s is Teilung => TEILUNGEN.includes(s as Teilung);

/** Teilungen, die es für so viele Spieler gibt („Viertel“ nur zu viert). */
export const teilungenFuer = (n: number): Teilung[] => TEILUNGEN.filter((t) => t !== "viertel" || n === 4);

/** Gewählte Teilung auf die Spielerzahl abgestimmt: allein gibt es keine, Viertel werden zu zweit oder zu dritt zu Streifen. */
export const teilungFuer = (t: Teilung | undefined, n: number): Teilung => (!t || n < 2 ? "ganz" : t === "viertel" && n !== 4 ? "senkrecht" : t);

/** Strecke entlang des Randes (0–4, im Uhrzeigersinn ab oben links) in der Richtung von der Kartenmitte zu diesem Punkt. */
function rand(x: number, y: number): number {
  const u = x / FIELD_W - 0.5, v = y / FIELD_H - 0.5, m = Math.max(Math.abs(u), Math.abs(v)) || 1, a = u / m / 2 + 0.5, b = v / m / 2 + 0.5;
  if (b <= 0 && a < 1) return a;
  if (a >= 1 && b < 1) return 1 + b;
  return b >= 1 && a > 0 ? 3 - a : 4 - b;
}
/** Schräge Teilung zu dritt: Die Grenzen laufen wie ein Y, mit einer Linie von der Mitte nach oben. */
const beginn = (n: number): number => (n === 3 ? 0.5 : 0);

/** Nummer des Bereichs (0 bis n − 1) an dieser Stelle, −1 = gehört allen. `n` = Zahl der Spieler beim Start. */
export function bereichVon(teilung: Teilung | undefined, n: number, x: number, y: number): number {
  const t = teilungFuer(teilung, n), k = (i: number) => Math.max(0, Math.min(n - 1, Math.floor(i)));
  if (t === "ganz") return -1;
  if (t === "waagerecht") return k((y / FIELD_H) * n);
  if (t === "senkrecht") return k((x / FIELD_W) * n);
  if (t === "viertel") return (y < FIELD_H / 2 ? 0 : 2) + (x < FIELD_W / 2 ? 0 : 1);
  return k((((rand(x, y) - beginn(n) + 4) % 4) / 4) * n);
}

/** Grenzlinien in Feldern: [x1, y1, x2, y2]. */
export function grenzen(teilung: Teilung | undefined, n: number): [number, number, number, number][] {
  const t = teilungFuer(teilung, n), W = FIELD_W, H = FIELD_H, i = Array.from({ length: Math.max(0, n - 1) }, (_, j) => (j + 1) / n);
  if (t === "ganz") return [];
  if (t === "waagerecht") return i.map((a) => [0, a * H, W, a * H]);
  if (t === "senkrecht") return i.map((a) => [a * W, 0, a * W, H]);
  if (t === "viertel") return [[W / 2, 0, W / 2, H], [0, H / 2, W, H / 2]];
  if (n === 2) return [[0, 0, W, H]];
  return Array.from({ length: n }, (_, j) => {
    const s = (beginn(n) + (j * 4) / n) % 4, [a, b] = s <= 1 ? [s, 0] : s <= 2 ? [1, s - 1] : s <= 3 ? [3 - s, 1] : [0, 4 - s];
    return [W / 2, H / 2, a * W, b * H];
  });
}

/** Schwerpunkt eines Bereichs (für die Marke des Spielers). */
export function bereichMitte(teilung: Teilung | undefined, n: number, nr: number): [number, number] {
  let sx = 0, sy = 0, z = 0;
  for (let y = 0.5; y < FIELD_H; y++) for (let x = 0.5; x < FIELD_W; x++) if (bereichVon(teilung, n, x, y) === nr) { sx += x; sy += y; z++; }
  return z ? [sx / z, sy / z] : [FIELD_W / 2, FIELD_H / 2];
}

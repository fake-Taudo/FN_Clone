// Malkasten für den Homescreen: weiche Farbverläufe statt dicker Kontur, dazu Licht- und Schattenkanten und Blattwerk.
// Alle Zeichnungen in diesem Ordner nutzen dieselben Szenen-Einheiten (sichtbarer Bereich etwa 2200 × 954, Boden ab y = 395).
import { bild, dunkler, heller, kennung, mische } from "../stil";

export { bild, dunkler, heller, mische };
/** Fester Zufall: gleiche Kulisse bei jedem Start. */
export function wuerfel(n: number): () => number { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
export const v = (t: string, s: string): string => `<g transform="${t}">${s}</g>`;
export const z = (n: number): string => String(Math.round(n * 10) / 10);

/** Richtung des Verlaufs: nach unten, nach rechts, schräg nach rechts unten, schräg nach links unten. */
export type Richtung = "u" | "r" | "sr" | "sl";
const ACHSE: Record<Richtung, string> = { u: 'x2="0" y2="1"', r: 'x2="1" y2="0"', sr: 'x2="1" y2="1"', sl: 'x1="1" x2="0" y2="1"' };
/** „#A,#B@.4,#C/.5“: Stufen, wahlweise mit Stelle (@) und Deckkraft (/). Eine einzelne Farbe bleibt eine Farbe. */
export function farbe(f: string, r: Richtung = "u"): [def: string, wert: string] {
  const t = f.split(",");
  if (t.length < 2) return ["", f];
  const id = kennung();
  return [`<linearGradient id="${id}" ${ACHSE[r]}>${t.map((s, i) => { const [c, o] = s.split("@")[0].split("/"), an = s.includes("@") ? s.split("@")[1] : z(i / (t.length - 1)) === "0" ? "0" : String(i / (t.length - 1)); return `<stop offset="${an}" stop-color="${c}"${o ? ` stop-opacity="${o}"` : ""}/>`; }).join("")}</linearGradient>`, `url(#${id})`];
}
export interface MalOpt {
  r?: Richtung;
  /** Auf die Form beschnitten. */
  innen?: string;
  /** Kante aus Licht oder Schatten: Farbe und Versatz; die Kante liegt auf der Gegenseite des Versatzes. */
  licht?: [string, number, number]; schatten?: [string, number, number];
  /** Kontur. */
  k?: number; kontur?: string;
}
/** Eine gemalte Form. */
export function m(d: string, f: string, o: MalOpt = {}): string {
  const [def, w] = farbe(f, o.r);
  const kante = (e?: [string, number, number]) => (e ? `<path d="M-9000-9000H9000V9000H-9000Z${d}" fill="${e[0]}" fill-rule="evenodd" transform="translate(${e[1]} ${e[2]})"/>` : "");
  const in_ = kante(o.schatten) + kante(o.licht) + (o.innen ?? "");
  let s = def + `<path d="${d}" fill="${w}"/>`;
  if (in_) { const id = kennung(); s += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${in_}</g>`; }
  return s + (o.k ? `<path d="${d}" fill="none" stroke="${o.kontur ?? "#3A2416"}" stroke-width="${o.k}"/>` : "");
}
export const strich = (d: string, w: number, f: string, o = 1): string => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
export const oval = (x: number, y: number, rx: number, ry: number, f: string, o = 1, dreh = 0): string => `<ellipse cx="${z(x)}" cy="${z(y)}" rx="${z(rx)}" ry="${z(ry)}" fill="${f}"${o < 1 ? ` opacity="${o}"` : ""}${dreh ? ` transform="rotate(${z(dreh)} ${z(x)} ${z(y)})"` : ""}/>`;
/** Weicher Fleck ohne Rand (Licht oder Schatten). */
export function fleck(x: number, y: number, rx: number, ry: number, f: string, o = 0.5): string {
  const id = kennung();
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${f}" stop-opacity="${o}"/><stop offset=".5" stop-color="${f}" stop-opacity="${z(o * 6) === "0" ? 0 : o * 0.6}"/><stop offset="1" stop-color="${f}" stop-opacity="0"/></radialGradient><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/>`;
}
/** Punktliste „x,y x,y …“ als Vieleck. */
export const eck = (p: string): string => "M" + p.trim().split(/\s+/).map((q) => q.replace(",", " ")).join("L") + "Z";
/** Punktliste als weiche, geschlossene oder offene Kurve durch alle Punkte. */
export function kurve(p: string | [number, number][], zu = true, spannung = 0.17): string {
  const q = typeof p === "string" ? p.trim().split(/\s+/).map((s) => s.split(",").map(Number) as [number, number]) : p, n = q.length;
  const an = (i: number) => (zu ? q[(i + n) % n] : q[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${z(q[0][0])} ${z(q[0][1])}`;
  for (let i = 0; i < (zu ? n : n - 1); i++) {
    const a = an(i - 1), b = an(i), c = an(i + 1), e = an(i + 2);
    d += `C${z(b[0] + (c[0] - a[0]) * spannung)} ${z(b[1] + (c[1] - a[1]) * spannung)} ${z(c[0] - (e[0] - b[0]) * spannung)} ${z(c[1] - (e[1] - b[1]) * spannung)} ${z(c[0])} ${z(c[1])}`;
  }
  return d + (zu ? "Z" : "");
}
/** Gedrehte Ellipse als Pfadstück. */
export function ei(x: number, y: number, rx: number, ry: number, dreh: number): string {
  const a = (dreh * Math.PI) / 180, dx = Math.cos(a) * rx, dy = Math.sin(a) * rx;
  return `M${z(x - dx)} ${z(y - dy)}A${z(rx)} ${z(ry)} ${z(dreh)} 1 1 ${z(x + dx)} ${z(y + dy)}A${z(rx)} ${z(ry)} ${z(dreh)} 1 1 ${z(x - dx)} ${z(y - dy)}Z`;
}
/** Gefingertes Blatt: fünf runde Finger um eine Spitze herum, `a` = Richtung in Grad. */
export function finger(x: number, y: number, r: number, a: number, n = 5, spreiz = 34): string {
  let d = "";
  for (let i = 0; i < n; i++) { const w = a + (i - (n - 1) / 2) * spreiz, l = r * (1 - Math.abs(i - (n - 1) / 2) * 0.13), b = (w * Math.PI) / 180; d += ei(x + Math.cos(b) * l * 0.55, y + Math.sin(b) * l * 0.55, l * 0.5, r * 0.19, w); }
  return d;
}
/** Buschsilhouette: Fläche unter der Linie, der Rand aus gefingerten Blättern. */
export function busch(p: string, unten: number, r: number, saat: number, dichte = 1): string {
  const q = p.trim().split(/\s+/).map((s) => s.split(",").map(Number) as [number, number]), w = wuerfel(saat);
  let d = `M${q[0][0]} ${unten}` + q.map(([x, y]) => `L${x} ${y}`).join("") + `L${q[q.length - 1][0]} ${unten}Z`;
  for (let i = 0; i < q.length - 1; i++) {
    const [ax, ay] = q[i], [bx, by] = q[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round((l / (r * 0.95)) * dichte)), nx = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI - 90;
    for (let k = 0; k < n; k++) { const t = (k + 0.2 + w() * 0.6) / n; d += finger(ax + (bx - ax) * t, ay + (by - ay) * t, r * (0.75 + w() * 0.5), nx + (w() - 0.5) * 46); }
  }
  return d;
}
/** Fensterblatt mit Kerben. */
export function fensterblatt(x: number, y: number, l: number, dreh: number, f: string): string {
  let d = "M0 0";
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const t = (i + 0.6) / 6.4; d += ei(l * t + l * 0.07, s * l * 0.2 * Math.sin(Math.PI * (0.18 + t * 0.78)) * 1.1, l * 0.25 * Math.sin(Math.PI * (0.2 + t * 0.72)), l * 0.058, s * 58); }
  return v(`translate(${x} ${y}) rotate(${dreh})`, `<path d="${d}M0 -3Q${l * 0.5} ${-l * 0.09} ${l} 0Q${l * 0.5} ${l * 0.09} 0 3Z" fill="${f}"/>`);
}
/** Fächerpflanze: lange Blätter aus einem Punkt. */
export const faecher = (x: number, y: number, l: number, f: string, n = 9, von = -172, bis = -8): string =>
  `<path d="${Array.from({ length: n }, (_, i) => { const a = von + ((bis - von) * i) / (n - 1), b = (a * Math.PI) / 180, k = l * (0.82 + 0.18 * Math.sin((i * 2.4) % 3)); return ei(x + Math.cos(b) * k * 0.5, y + Math.sin(b) * k * 0.5, k * 0.52, l * 0.075, a); }).join("")}" fill="${f}"/>`;
/** Grasbüschel mit spitzen, gebogenen Halmen; Fuß bei (x, y). */
export function gras(x: number, y: number, h: number, f = "#C6DC4C", n = 4, saat = 3): string {
  const w = wuerfel(saat + Math.round(x)); let d = "";
  for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1) - 0.5, bx = x + t * h * 0.5, l = h * (0.65 + w() * 0.45), nx = t * h * 1.3 + (w() - 0.5) * h * 0.3, b = h * 0.09; d += `M${z(bx - b)} ${z(y)}Q${z(bx - b * 0.5 + nx * 0.2)} ${z(y - l * 0.6)} ${z(bx + nx)} ${z(y - l)}Q${z(bx + b * 1.5 + nx * 0.4)} ${z(y - l * 0.45)} ${z(bx + b)} ${z(y)}Z`; }
  return `<path d="${d}" fill="${f}"/>`;
}

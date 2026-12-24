// Bausteine der Upgrade-Symbole (100 × 100): Ballons, Ziele, Bewegungsstriche, Figurenausschnitte.
import { FIGUREN_NEU } from "./figuren";
import { wurfpfeil } from "./figuren/bau";
import { armbrustform, bolzenform } from "./figuren/t01";
import { nagel } from "./figuren/t12";
import { KONTUR_KALT, dunkler, glanz, glied, heller, kreis, teil, zahnkranz } from "./stil";
import { g, kalt, linie, strich, zacken } from "./symboleUpgrades";

export type S3 = [number, number, number];
/** Gespannte Armbrust mit Bolzen und Sehne. */
export const bogen = (st: number): string => { const h = st >= 5 ? 70 : st >= 4 ? 62 : 56; return armbrustform(st) + linie(`M62 ${-h}L-22 -4L62 ${h}`, "#F6EFD8", 4, KONTUR_KALT, 3.5) + g("translate(18 -4)", bolzenform(st)); };
/** Teile einer Figur als Symbol: (x, y) der Figur liegt in der Mitte, `k` ist die Vergrößerung. */
export const aus = (id: string, [A, B, C]: S3, nur: string[] | null, x: number, y: number, k: number): string =>
  g(`translate(50 50) scale(${k}) translate(${-x} ${-y})`, FIGUREN_NEU[id]({ A, B, C }).teile.filter((t) => !nur || nur.includes(t.id)).map((t) => t.svg).join(""));
export const gesicht = (id: string, l: S3, k = 0.46, y = 116): string => aus(id, l, ["kopf"], 157, y, k);

export const berge = (farbe = "#4E9A4B"): string => teil("M4 78L24 48L37 64L56 34L78 62L85 55L97 78C92 92 74 98 50 98C26 98 10 92 4 78Z", farbe, { s: 6, h: 4, innen: `<path d="M45 52L56 32L69 51L61 57L55 49L50 58ZM15 62L24 47L33 60L25 65Z" fill="#fff"/>` });
export const eile = (n: number, farbe = "#fff"): string => strich(["M4 60L22 42", "M14 84L36 62", "M38 96L56 78", "M2 80L10 72", "M28 98L36 90"].slice(0, n).join(""), 6, farbe);
export const pfeil = (x: number, y: number, k: number, dreh = -45, o: Parameters<typeof wurfpfeil>[0] = {}): string => g(`translate(${x} ${y}) rotate(${dreh})`, wurfpfeil({ spitze: "#E6ECF8", ...o, k }));
/** Grauwerk-Ballon um (0,0), 64 breit; mit Tarnflecken. */
export const ballon = (farbe: string, tarn = true): string => teil("M0-40C24-40 34-22 33-6C31 14 14 28 4 36L10 46H-10L-4 36C-14 28-31 14-33-6C-34-22-24-40 0-40Z", farbe, {
  s: 8, h: 5, innen: (tarn ? `<path d="M-34-16C-20-30-14-12-4-20C4-28-6-36-16-40H-40ZM8-2C18-14 34-10 36 2C36 14 20 18 12 12C6 8 2 4 8-2ZM-22 10C-12 4-4 14-8 24C-14 30-24 24-26 18Z" fill="${dunkler(farbe, 0.42)}"/>` : "") + glanz(13, -22, 7, 5, -30, 0.95) });
export const visier = (farbe: string, r = 38): string => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${KONTUR_KALT}" stroke-width="16"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${farbe}" stroke-width="6"/>` + linie("M50 2V20M50 80V98M2 50H20M80 50H98", farbe, 5, KONTUR_KALT, 5);
/** Vier Stacheln in alle Richtungen (Krähenfuß). */
export const dorn = (h: number, farbe: string, b: number): string => teil(`M${-b} 2Q${-b * 0.62} ${-h * 0.42} 0 ${-h}Q${b * 0.62} ${-h * 0.42} ${b} 2Z`, farbe, { ...kalt, s: b * 0.55, h: 3, k: 6 });
export const kraehenfuss = (farbe: string, k = 1): string => g(`scale(${k})`, [-118, 118, 180].map((d) => g(`rotate(${d})`, dorn(d === 180 ? 38 : 54, dunkler(farbe, 0.1), 17))).join("") + dorn(58, farbe, 18) + teil(kreis(0, 0, 15), heller(farbe, 0.35), { ...kalt, s: 4, h: 3, k: 5.5 }));
export const haufen = (farbe: string, k = 1, n = 5): string => g(`translate(50 84) scale(${k})`, [[-30, -4, -24, 0.86], [28, -4, 22, 0.86], [0, -8, 0, 1.12], [-15, 4, -10, 0.94], [15, 5, 10, 0.9], [-36, 6, -34, 0.66], [36, 7, 32, 0.66]].slice(0, n).map(([x, y, d, s]) => g(`translate(${x} ${y}) rotate(${d}) scale(${s})`, nagel(62, farbe, 13))).join(""));
export const rad = (x: number, y: number, r: number, farbe: string): string => teil(zahnkranz(x, y, r, r * 0.76, 9), farbe, { ...kalt, s: r * 0.24, h: r * 0.14 }) + teil(kreis(x, y, r * 0.34), "#2B3350", { ...kalt, s: 0, h: 0, k: 6 });
/** Pfeil des U-Boots um (0,0), Spitze rechts. */
export const torpedo = (spitze: string, haken = false, k = 1): string => g(`scale(${k})`, teil("M-28-8L-50-23L-43 0L-50 23L-28 8Z", "#E2413F", { s: 3, h: 2 }) + teil("M-36-13H6C26-13 34-7 38 0C34 7 26 13 6 13H-36Z", "#8FA3BF", { ...kalt, s: 6, h: 3, innen: strich("M-18-16V16", 5, KONTUR_KALT) })
  + (haken ? linie("M-2-13L-14-29M14-12L2-28M-2 13L-14 29M14 12L2 28", "#E6ECF8", 4, KONTUR_KALT, 4.5) : "") + teil("M20-14L56 0L20 14Q30 0 20-14Z", spitze, { ...kalt, s: 4, h: 3 }));
export const strahlenzeichen = (r: number, farbe: string, grund: string): string => teil(kreis(0, 0, r), farbe, { ...kalt, s: r * 0.2, h: r * 0.12 }) + [0, 120, 240].map((d) => `<path d="M${-r * 0.13} ${-r * 0.24}L${-r * 0.42} ${-r * 0.74}A${r * 0.85} ${r * 0.85} 0 0 1 ${r * 0.42} ${-r * 0.74}L${r * 0.13} ${-r * 0.24}Z" fill="${grund}" transform="rotate(${d})"/>`).join("") + `<circle r="${r * 0.17}" fill="${grund}"/>`;
export const knall = (x: number, y: number, r: number): string => teil(zacken(x, y, r, r * 0.6, 9), "#FF8A1E", { s: r * 0.2, h: 3 }) + `<path d="${zacken(x, y, r * 0.6, r * 0.36, 9)}" fill="#FFE27A"/>`;
export const sehrohr = (glas: string): string => glied("M36 98V34Q36 22 50 22H58", "#A3B1C9", 17, { ...kalt }) + teil(kreis(66, 24, 20), "#6E7D99", { ...kalt, s: 6, h: 4 }) + teil(kreis(70, 24, 12), glas, { ...kalt, s: 3, h: 0, k: 5, innen: glanz(75, 18, 5, 3.5) });
export const wasser = (y = 80): string => teil(`M4 ${y}C14 ${y - 8} 22 ${y + 6} 34 ${y}C46 ${y - 7} 54 ${y + 6} 66 ${y}C78 ${y - 7} 86 ${y + 5} 96 ${y}C90 ${y + 14} 74 ${y + 20} 50 ${y + 20}C26 ${y + 20} 10 ${y + 14} 4 ${y}Z`, "#7FD0FF", { ...kalt, s: 0, h: 4, k: 6 });

/** Leim läuft von oben über einen Ballon. */
export const leimballon = (ballonfarbe: string, leim: string, k = 1): string => g(`scale(${k})`, ballon(ballonfarbe, false) + teil("M-34-10C-34-30-20-44 0-44C20-44 35-30 35-10C32 0 24-2 23 8C22 16 14 15 13 6C12-2 4-2 3 8C2 22-8 22-9 8C-10-4-18-4-19 4C-20 12-30 8-34-10Z", leim, { s: 6, h: 4, innen: glanz(14, -28, 8, 5, 24, 0.95) }));
/** Spritzer mit runden Armen. */
export const spritzer = (r: number, farbe: string, n = 9): string => { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2, q = r * (i % 3 === 0 ? 1.08 : i % 3 === 1 ? 0.86 : 0.98); d += `${i ? "Q" : "M"}${i ? `${(Math.cos(a - 0.35) * r * 0.5).toFixed(1)} ${(Math.sin(a - 0.35) * r * 0.5).toFixed(1)} ` : ""}${(Math.cos(a - 0.13) * q).toFixed(1)} ${(Math.sin(a - 0.13) * q).toFixed(1)}A${r * 0.14} ${r * 0.14} 0 0 1 ${(Math.cos(a + 0.13) * q).toFixed(1)} ${(Math.sin(a + 0.13) * q).toFixed(1)}`; void b; } return teil(d + "Z", farbe, { s: r * 0.16, h: 4 }); };
export const muenze = (x: number, y: number, r: number): string => teil(kreis(x, y, r), "#FFC531", { s: r * 0.25, h: 3, k: 5.5, innen: `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="#C98A14" stroke-width="3.5"/>` });
export const ziel = (r: number, a: string, b: string): string => [1, 0.7, 0.38].map((k, i) => (i ? `<circle r="${r * k}" fill="${i % 2 ? b : a}"/>` : teil(kreis(0, 0, r), a, { ...kalt, s: r * 0.16, h: 3 }))).join("");


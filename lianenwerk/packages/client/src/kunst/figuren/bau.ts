// Baukasten der Turm-Figuren. Eine Figur besteht aus Teilen mit Drehpunkten: Die Karte zeigt alle Teile in Ruhelage,
// das Spielfeld (feldfigur.ts) bewegt sie einzeln. Maße: Rahmen "-12 -22 356 364", Boden bei y = 326, Mitte bei x = 155,
// Blick nach rechts. Stil: braunes Fell, orangebraunes Gesicht, große weiße Augen, blockige Brauen, dicke Kontur.
import { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, glied, heller, kennung, kreis, mische, platte, teil, zahnkranz } from "../stil";

/** Ein bewegliches Teil. `um` ist der Drehpunkt, `an` das Teil, an dem es hängt. */
export interface Teil { id: string; svg: string; um?: [number, number]; an?: string }
/** Auslenkung eines Teils: Drehung in Grad, Verschiebung, Streckung, Deckkraft. */
export interface Lage { r?: number; x?: number; y?: number; sx?: number; sy?: number; a?: number }
/** Woran sich die Bewegung richtet. `ziel`: Winkel zum Ballon in Grad (−90 oben, 90 unten), schon auf „Blick rechts“ gespiegelt. */
export interface Takt { t: number; alter: number; ziel: number; takt: number; nr: number; wach: number; ruhig: boolean; aktiv: number; tauch: number }
export type Bewegung = (p: Takt) => Record<string, Lage>;
/** Hier verlässt das Geschoss die Figur. `blitz` bestimmt das Mündungsfeuer. */
export interface Muendung { an: string; x: number; y: number; blitz?: Blitz; farbe?: string; k?: number }
export type Blitz = "feuer" | "plasma" | "staub" | "funken" | "blasen" | "strahl";
export interface Figur { teile: Teil[]; bewegung: Bewegung; muendung?: Muendung[]; /** Verschiebung auf Karten, damit nichts am Bildrand abgeschnitten wird. */ karte?: string; /** Schwebehöhe: hebt den Schatten nicht mit an. */ schwebt?: boolean; ohneSchatten?: boolean }
/** Gekaufte Stufen je Pfad. */
export interface Stufen { A: number; B: number; C: number }

export const FELL = "#8D4D24", HELL = "#D08A45", PUPILLE = "#3A1B0C";
export const STAHL = "#A9B6CB", DUNKEL = "#4A5268", HOLZ = "#B5773A", GOLD = "#FFC531";
export const kalt = { kontur: KONTUR_KALT };
export const g = (t: string, s: string): string => `<g transform="${t}">${s}</g>`;
export const strich = (d: string, w = 5, farbe: string = KONTUR, o = 1): string => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ""}/>`;
/** Weicher Lichtschein (ohne Kontur). */
export function schein(x: number, y: number, r: number, farbe: string, o = 0.5): string {
  const id = kennung();
  return `<radialGradient id="${id}"><stop offset="0" stop-color="${farbe}" stop-opacity="${Math.min(1, o * 1.5)}"/><stop offset=".55" stop-color="${farbe}" stop-opacity="${o * 0.8}"/><stop offset="1" stop-color="${farbe}" stop-opacity="0"/></radialGradient><circle cx="${x}" cy="${y}" r="${r * 1.15}" fill="url(#${id})"/>`;
}

// ---------- Kopf ----------

export type Miene = "grimmig" | "wach" | "froh" | "keck" | "ruf" | "streng" | "zaehne";
export interface KopfOpt {
  fell?: string; hell?: string; miene?: Miene; dreh?: number; schopf?: boolean; ohren?: boolean;
  /** Hinter dem Schädel, auf dem Schädel hinter dem Gesicht, über allem. */
  hinten?: string; haube?: string; vorn?: string;
  /** Auf dem Gesicht, hinter den Augen (Augenmaske, Tuch, Bemalung). */
  gesicht?: string;
  /** Statt der gemalten Augen (Brille, Visier, Leuchtaugen). */
  augen?: string; braue?: string | null; mund?: boolean; pupille?: string;
}
const SCHAEDEL = "M-6-84C52-90 92-52 92 0C92 46 62 78 4 80C-56 80-92 48-92 2C-92-46-58-80-6-84Z";
export const MASKE = "M14-34C-2-60-50-58-62-26C-70-4-64 12-54 22C-60 52-28 74 12 75C52 74 76 54 70 26C82 14 86-8 78-28C66-56 28-56 14-34Z";
/** Haube, die den Schädel oben und hinten bedeckt (Kapuze, Helm); das Gesicht bleibt frei. */
export const HAUBE = "M-6-90C56-96 98-54 98 0C98 18 92 32 84 44C90 14 92-18 78-36C64-58 30-58 14-38C-4-60-50-60-64-30C-74-4-66 16-56 24C-60 44-54 58-42 72C-78 62-98 34-98 2C-98-50-62-86-6-90Z";

function ohr(x: number, y: number, r: number, fell: string, hell: string): string {
  return teil(kreis(x, y, r, r * 1.06), fell, { s: 5, h: 3 }) + `<ellipse cx="${x + (x < 0 ? 2 : -2)}" cy="${y + 2}" rx="${r * 0.52}" ry="${r * 0.6}" fill="${dunkler(hell, 0.2)}"/>`;
}
function auge(x: number, y: number, rx: number, ry: number, m: Miene, links: boolean, haut: string, pupille: string): string {
  const px = x + 6, py = y + (m === "ruf" ? -3 : 3);
  const lid = m === "grimmig" || m === "zaehne" ? (links ? `M${x - 36} ${y - 44}H${x + 36}V${y - 6}L${x - 36} ${y - 29}Z` : `M${x - 36} ${y - 44}H${x + 36}V${y - 29}L${x - 36} ${y - 6}Z`)
    : m === "keck" ? (links ? `M${x - 36} ${y - 44}H${x + 36}V${y - 22}L${x - 36} ${y - 26}Z` : `M${x - 36} ${y - 44}H${x + 36}V${y - 8}L${x - 36} ${y - 2}Z`)
    : m === "streng" ? `M${x - 36} ${y - 44}H${x + 36}V${y - 13}H${x - 36}Z` : "";
  return teil(kreis(x, y, rx, ry), "#FFFFFF", { s: 4, h: 0, dunkel: "#D8DCEB", k: 5.5, innen: `<ellipse cx="${px}" cy="${py}" rx="9.5" ry="12.5" fill="${pupille}"/><circle cx="${px + 3}" cy="${py - 5}" r="3.6" fill="#fff"/>` + (lid ? `<path d="${lid}" fill="${haut}" stroke="${KONTUR}" stroke-width="4.5"/>` : "") });
}
/** Blockige Braue, leicht schräg. */
const braue = (x: number, y: number, dreh: number, farbe: string, l = 25) => `<path d="M${-l}-6L${l - 3}-9L${l} 5L${-l + 4} 9Z" fill="${farbe}" stroke="${farbe}" stroke-width="3" transform="translate(${x} ${y}) rotate(${dreh})"/>`;
const MUND: Record<Miene, string> = {
  grimmig: strich("M-4 54Q14 46 34 51", 5.5),
  keck: strich("M-8 50Q16 62 44 42", 5.5) + strich("M41 36q7 3 6 10", 4),
  wach: strich("M-4 50Q16 60 38 47", 5.5),
  streng: strich("M-2 54H34", 5.5),
  froh: teil("M-12 42Q16 50 44 37Q46 66 16 68Q-10 66-12 42Z", "#7E1F2B", { s: 0, h: 0, k: 5, innen: `<path d="M-4 66Q16 50 38 58V80H-4Z" fill="#EE7480"/><path d="M-10 40Q16 50 43 36L40 45Q16 55-7 49Z" fill="#fff"/>` }),
  ruf: teil("M0 44Q16 36 32 43Q38 66 16 68Q-4 66 0 44Z", "#7E1F2B", { s: 0, h: 0, k: 5, innen: `<path d="M0 66Q16 54 34 62V80H0Z" fill="#EE7480"/>` }),
  zaehne: teil("M-12 42Q16 34 46 40Q48 58 16 62Q-12 60-12 42Z", "#FFFFFF", { s: 0, h: 0, k: 5, innen: strich("M2 34V66M16 32V66M30 34V66M-14 51H50", 3) }),
};
/** Haarwirbel: drei nach rechts geschwungene Strähnen. */
const schopfform = (fell: string) => teil("M-30-74C-44-92-40-108-26-120C-22-108-12-100-2-98C-2-114 10-128 30-132C28-120 32-112 42-106C52-112 62-112 72-106C60-100 54-88 34-72Z", fell, { s: 6, h: 4 });

/** Kopf um (0,0), etwa 184 breit. */
export function kopf(o: KopfOpt = {}): string {
  const fell = o.fell ?? FELL, hell = o.hell ?? HELL, m = o.miene ?? "wach", br = o.braue === undefined ? mische(fell, "#1E0A05", 0.62) : o.braue;
  const w = m === "grimmig" || m === "zaehne" ? 13 : m === "keck" ? 5 : m === "ruf" ? -12 : m === "froh" ? -6 : 0, hoch = m === "ruf" || m === "froh" ? -52 : m === "wach" ? -47 : -42;
  return `<g transform="rotate(${o.dreh ?? 0})">${o.hinten ?? ""}${o.ohren === false ? "" : ohr(92, 16, 23, fell, hell) + ohr(-92, 18, 27, fell, hell)}${o.schopf === false ? "" : schopfform(fell)}`
    + teil(SCHAEDEL, fell, { s: 11, h: 4.5 }) + (o.haube ?? "")
    + `<path d="${MASKE}" fill="${hell}"/><path d="M-54 22C-60 52-28 74 12 75C52 74 76 54 70 26C60 50 34 60 8 58C-20 57-44 44-54 22Z" fill="${dunkler(hell, 0.16)}"/>`
    + (o.gesicht ?? "") + (o.augen ?? auge(-22, -5, 27, 32, m, true, dunkler(hell, 0.1), o.pupille ?? PUPILLE) + auge(45, -6, 25, 31, m, false, dunkler(hell, 0.1), o.pupille ?? PUPILLE)
      + (br === null ? "" : braue(-28, hoch, w, br) + braue(50, m === "keck" ? hoch + 8 : hoch - 1, -w, br, 23)))
    + `<path d="M8 31h.1M20 31h.1" stroke="${mische(hell, KONTUR, 0.8)}" stroke-width="6"/>` + (o.mund === false ? "" : MUND[m]) + (o.vorn ?? "") + `</g>`;
}

// ---------- Körper ----------

export const RUMPF = "M116 206C126 194 176 194 186 206C200 230 200 268 188 286C172 298 130 298 114 286C102 268 102 230 116 206Z";
/** Rumpf mit hellem Bauch, Mitte (151,246). `kleid` liegt auf den Rumpf beschnitten. */
export const rumpf = (o: { fell?: string; hell?: string; kleid?: string; bauch?: boolean } = {}): string => {
  const hell = o.hell ?? HELL;
  return teil(RUMPF, o.fell ?? FELL, { s: 8, h: 3, innen: (o.bauch === false ? "" : `<ellipse cx="157" cy="254" rx="25" ry="33" fill="${hell}"/>${strich("M158 262v5", 4, dunkler(hell, 0.45))}`) + (o.kleid ?? "") });
};
/** Arm oder Bein: Linie im Fell mit heller Hand am Ende (die Hand kommt dazu). */
export const arm = (d: string, fell = FELL, w = 19): string => glied(d, fell, w);
/** Geschlossene Hand um (0,0): umfasst etwas. */
export const faust = (x: number, y: number, dreh = 0, hell = HELL, k = 1): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M-15-10C-10-18 8-19 15-13C21-8 20 10 14 15C6 20-10 19-15 13C-20 6-20-4-15-10Z", hell, { s: 4, h: 2, k: 6 }) + strich("M2-3h14M2 6h13", 3.5, dunkler(hell, 0.5)));
/** Offene Hand, Finger nach rechts. */
export const handOffen = (x: number, y: number, dreh = 0, hell = HELL): string => g(`translate(${x} ${y}) rotate(${dreh})`, teil("M-14-9C-8-16 0-15 4-12L24-19C31-19 32-11 26-8L14-5L31-4C37-1 35 7 29 7L14 5L25 12C28 18 21 22 16 19L2 13C-6 17-14 14-16 6Z", hell, { s: 4, h: 2, k: 5.5 }));
export const fuss = (x: number, y: number, dreh = 0, hell = HELL): string => g(`translate(${x} ${y}) rotate(${dreh})`, teil("M-18 9C-23-8-8-15 5-12C22-11 36-3 36 6C36 12 31 13 25 13H-9C-15 13-17 12-18 9Z", hell, { s: 4, h: 2, k: 6 }) + strich("M23 0q4 3 3 8M13-2q5 3 4 10", 3.5, dunkler(hell, 0.5)));
/** Schwanz mit einem Rankenblatt um die Spitze. */
export const schwanz = (fell = FELL, wickel: string | null = "#6CBF2E"): string => {
  const d = "M122 276C84 296 46 288 36 258C30 238 44 224 58 232";
  return glied(d, fell, 14) + (wickel ? strich("M37 262C31 242 42 228 54 231", 29, KONTUR) + strich("M37 262C31 242 42 228 54 231", 17, wickel) + strich("M34 254l14-5M38 242l12 5", 4, dunkler(wickel)) : "");
};
/** Zwei stehende Beine mit Füßen. */
export const beine = (fell = FELL, hell = HELL): string => arm("M130 280C122 296 116 304 112 312", fell, 23) + fuss(106, 316, 0, hell) + arm("M172 280C180 296 186 304 190 312", fell, 23) + fuss(190, 316, 0, hell);
/** Hautfarbene und Fell-Teile in Anzugfarbe: beide Beine mit Stiefeln. */
export const stiefelbeine = (anzug: string, stiefel: string): string => glied("M130 280C122 296 116 302 112 308", anzug, 24) + schuh(108, 314, stiefel) + glied("M172 280C180 296 186 302 190 308", anzug, 24) + schuh(190, 314, stiefel);
export const schuh = (x: number, y: number, farbe: string): string => g(`translate(${x} ${y})`, teil("M-19-16H9L12-8C26-8 36 0 36 12H-19C-22 2-22-8-19-16Z", farbe, { s: 5, h: 3, k: 6, innen: strich("M-24-8H16", 5, heller(farbe, 0.3)) }));

// ---------- Kleinteile für die ersten Stufen ----------

/** Armband um (x, y). */
export const band = (x: number, y: number, dreh: number, farbe: string, b = 17): string => g(`translate(${x} ${y}) rotate(${dreh})`, teil(platte(-b, -8, b * 2, 16, 6), farbe, { s: 3, h: 2.5, k: 5 }));
/** Schutzbrille auf der Stirn (Kopfkoordinaten). */
export const stirnbrille = (glas: string, rahmen = "#6B4326", y = -62): string => strich(`M-90-20Q-70-46-40 ${y + 2}L56 ${y - 2}Q78-46 92-18`, 18) + strich(`M-90-20Q-70-46-40 ${y + 2}L56 ${y - 2}Q78-46 92-18`, 8, rahmen)
  + [[-20, y, 25], [40, y - 3, 23]].map(([x, yy, r]) => teil(kreis(x, yy, r), "#C9923F", { s: 4, h: 3 }) + teil(kreis(x, yy, r - 9), glas, { s: 4, h: 0, k: 4, innen: strich(`M${x - 8} ${yy + 6}L${x + 7} ${yy - 9}`, 5, "#fff", 0.85) })).join("");
/** Stirnband mit flatternden Enden links. */
export const stirnband = (farbe: string): { hinten: string; vorn: string } => ({
  hinten: teil("M-84-34C-108-44-124-34-136-18C-122-20-116-12-126 4C-108 2-96-8-86-18Z", farbe, { s: 4, h: 3 }),
  vorn: teil("M-91-18C-80-56-46-68-2-68C46-68 80-56 91-20L90-4C78-40 44-50-2-50C-46-50-78-38-91 0Z", farbe, { s: 4, h: 3 }),
});
/** Wurfpfeil um (0,0), Spitze nach rechts, etwa 86 lang. */
export function wurfpfeil(o: { spitze?: string; flosse?: string; rumpf?: string; k?: number } = {}): string {
  const r = o.rumpf ?? "#4B4F5C", f = o.flosse ?? "#FFB81E";
  return g(`scale(${o.k ?? 1})`, teil("M-22-5L-44-20C-50-10-46-2-38 0C-46 2-50 10-44 20L-22 5Z", f, { s: 3, h: 3, k: 6, innen: strich("M-50 0H-20", 3.5, dunkler(f)) })
    + teil("M-30 0C-26-13-6-17 16-10L18 0L16 10C-6 17-26 13-30 0Z", r, { ...kalt, s: 5, h: 3, k: 6, innen: strich("M-14-16V16M0-16V16", 3, dunkler(r, 0.4)) })
    + teil("M15-10L46 0L15 10Q20 0 15-10Z", o.spitze ?? "#C9D2E2", { ...kalt, s: 4, h: 3, k: 6 }));
}
export { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, glied, heller, kreis, mische, platte, teil, zahnkranz };

// ---------- Bewegungen ----------

export const klemm = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
/** Weiche Kurve 0..1. */
export const weich = (x: number) => { const k = klemm(x, 0, 1); return k * k * (3 - 2 * k); };
/** Rückstoß: springt beim Schuss auf 1 und klingt in `d` Sekunden aus. */
export const stoss = (alter: number, d = 0.18) => (alter < 0 || alter > d ? 0 : (1 - alter / d) ** 2);
/** Atmen und Schwanzwedeln, für alle Figuren gleich. */
export const ruhe = (p: Takt): Record<string, Lage> => ({
  schwanz: { r: Math.sin(p.t * 2.1) * 7 }, kopf: { r: Math.sin(p.t * 1.3) * 1.6, y: Math.sin(p.t * 2.4) * 1.6 },
  koerper: { sy: 1 + Math.sin(p.t * 2.4) * 0.012 },
});

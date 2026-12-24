// Gemeinsames der Zauberer-Affen: Energiekugeln, Roben, Kapuzen, Leuchtaugen, Flammenflügel und die Bewegung beim Zaubern.
import { flammenform, zacken } from "../symboleUpgrades";
import { HAUBE, KONTUR_KALT, dunkler, funkel, g, glanz, kalt, klemm, kreis, ruhe, schein, stoss, strich, teil, weich, type Bewegung, type Lage, type Takt } from "./bau";

/** Energiekugel um (0,0): Schein, Zackenkranz, weißer Kern. */
export const kugel = (r: number, farbe: string, o: { zacken?: number; kern?: string; hof?: number } = {}): string => schein(0, 0, r * 2.3, farbe, o.hof ?? 0.6)
  + `<path d="${zacken(0, 0, r * 1.45, r * 0.95, o.zacken ?? 8)}" fill="${farbe}"/><circle r="${r * 0.98}" fill="${farbe}"/><circle r="${r * 0.7}" fill="${o.kern ?? "#FFFFFF"}"/>`;
/** Feuerball um (0,0): Kugel mit Flammen nach oben. */
export const feuerball = (k: number, aussen = "#FF6A1E", innen = "#FFD23C"): string => schein(0, 0, 62 * k, aussen, 0.55) + g(`translate(0 ${-6 * k}) scale(${k})`, flammenform(aussen, innen));
/** Funken und Sterne um eine Stelle. */
export const funkeln = (liste: [number, number, number][], farbe = "#FFFFFF"): string => liste.map(([x, y, r]) => funkel(x, y, r, farbe)).join("");
/** Bodenlange Robe über Rumpf und Beinen mit Saum und Mittelstreifen. */
export function robe(farbe: string, saum: string, o: { lang?: boolean; mitte?: string; zier?: string; kalt?: boolean } = {}): string {
  const u = o.lang ? 318 : 298, d = `M112 204C96 234 ${o.lang ? 76 : 88} 270 ${o.lang ? 72 : 85} ${u - 6}C104 ${u + 7} 200 ${u + 7} ${o.lang ? 232 : 219} ${u - 6}C${o.lang ? 228 : 215} 268 206 234 190 204C176 193 126 193 112 204Z`;
  return teil(d, farbe, { ...(o.kalt ? kalt : {}), s: 10, h: 4, innen: strich("M118 226Q104 262 102 300M186 226Q200 262 204 300", 4, dunkler(farbe, 0.42)) + strich(`M60 ${u - 8}Q152 ${u + 12} 244 ${u - 8}`, 13, saum)
    + (o.mitte ? `<path d="M140 190H166L172 ${u + 20}H134Z" fill="${o.mitte}"/>` + strich(`M140 190L134 ${u + 20}M166 190L172 ${u + 20}`, 4, dunkler(o.mitte, 0.4)) : strich(`M150 196V${u}M162 196V${u}`, 5, saum)) + (o.zier ?? "") });
}
/** Kapuze über dem Kopf (für `haube`), Spitze hinten. */
export const kapuze = (farbe: string, saum: string, zier = ""): string => teil(HAUBE, farbe, { ...kalt, s: 10, h: 5, innen: strich("M90 40C90 8 88-16 76-34C64-56 30-56 14-36C-4-58-48-58-62-28C-72-4-64 16-54 26", 13, saum) + zier });
/** Leuchtende Augen ohne Pupille. */
export const glutaugen = (farbe: string, kern = "#FFFFFF"): string => ([[-22, 1], [45, -1]] as const).map(([x, s]) => { const d = s < 0 ? `M${x - 27} 8Q${x + 4} -4 ${x + 25} -24Q${x + 31} 12 ${x + 4} 22Q${x - 20} 24 ${x - 27} 8Z` : `M${x + 27} 8Q${x - 4} -4 ${x - 27} -24Q${x - 33} 12 ${x - 4} 22Q${x + 20} 24 ${x + 27} 8Z`; return schein(x, 2, 40, farbe, 0.5) + teil(d, farbe, { ...kalt, s: 4, h: 0, k: 5, innen: `<ellipse cx="${x}" cy="8" rx="13" ry="7" fill="${kern}"/>` }); }).join("");
/** Schattengesicht unter Kapuzen. */
export const schatten = (farbe: string): string => `<path d="M14-34C-2-60-50-58-62-26C-70-4-64 12-54 22C-60 52-28 74 12 75C52 74 76 54 70 26C82 14 86-8 78-28C66-56 28-56 14-34Z" fill="${farbe}"/>`;
/** Flügel aus Flammen hinter dem Rücken; Ansatz bei (0,0), nach links gespreizt. */
export function flammenfluegel(k: number, a = "#FF5A1E", b = "#FFB52E", c = "#FFE98A"): string {
  const d = "M6 10C-20 0-34-26-36-52C-58-60-80-84-86-118C-104-104-116-78-112-52C-130-46-140-24-134 0C-150 10-152 34-140 52C-120 44-104 46-92 56C-70 40-30 40 6 34Z";
  return g(`scale(${k})`, schein(-66, -20, 96, a, 0.35) + teil(d, a, { s: 9, h: 5, k: 6.5 / k }) + `<path d="M0 20C-34 12-52-14-56-36C-74-46-84-62-88-84C-98-68-100-48-92-32C-110-28-118-10-112 6C-122 14-126 26-120 38C-98 30-60 34 0 28Z" fill="${b}"/><path d="M-10 24C-42 18-62 0-70-18C-82-10-88 2-82 14C-92 18-96 24-92 30C-70 26-40 28-10 26Z" fill="${c}"/>`);
}
/** Schwebender Kristallsplitter um (0,0), Spitze oben. */
export const splitter = (farbe: string, k = 1): string => g(`scale(${k})`, teil("M0-34L13-8L8 24L-6 28L-14-6Z", farbe, { ...kalt, s: 6, h: 3, k: 5.5 / k, innen: strich("M-2 22L2-8L0-32M2-8L-13-5", 3, "#fff", 0.75) }));
/** Mondsichel um (0,0). */
export const mond = (farbe: string, k = 1): string => g(`scale(${k})`, `<path d="M8-18C-10-18-20-4-16 9C-12 22 6 24 15 14C2 14-6 4-2-6C0-12 4-16 8-18Z" fill="${farbe}"/>`);
/** Totenkopf-Zeichen um (0,0), etwa 60 breit. */
export const schaedel = (k: number, farbe = "#F1ECD8", augen = "#8CF03C"): string => g(`scale(${k})`, teil("M0-32C22-32 34-16 32 2C31 12 24 16 20 18L18 32H-18L-20 18C-24 16-31 12-32 2C-34-16-22-32 0-32Z", farbe, { ...kalt, s: 7, h: 4, k: 6 / k, innen: strich("M-7 22V34M7 22V34", 4, KONTUR_KALT) }) + `<ellipse cx="-13" cy="0" rx="9" ry="10" fill="${KONTUR_KALT}"/><ellipse cx="14" cy="0" rx="9" ry="10" fill="${KONTUR_KALT}"/><circle cx="-12" cy="1" r="4.500" fill="${augen}"/><circle cx="15" cy="1" r="4.500" fill="${augen}"/><path d="M-3 14L1 7L5 14Z" fill="${KONTUR_KALT}"/>`);

/** Drehpunkt der zaubernden Hände. */
export const BRUST: [number, number] = [160, 232];
/** Zaubern: Die Hände stoßen zum Ziel, die Kugel fliegt los und wächst neu. `schwebt`: Höhe des Schwebens. */
export const zaubern = (o: { stoss?: number; schwebt?: number; dreht?: number; extra?: (p: Takt, r: number, z: number) => Record<string, Lage> } = {}): Bewegung => (p) => {
  const q = ruhe(p), z = klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * 4, r = stoss(p.alter, 0.3), voll = weich(klemm(p.alter / Math.max(0.14, Math.min(0.9, p.takt * 0.85)), 0, 1)), a = (z * Math.PI) / 180, h = o.stoss ?? 24;
  const y = o.schwebt ? Math.sin(p.t * 2.2) * o.schwebt - o.schwebt : 0, puls = 1 + Math.sin(p.t * 5) * 0.05;
  return { ...q, haende: { r: z * 0.75 - (1 - r) * p.wach * 6, x: Math.cos(a) * r * h, y: Math.sin(a) * r * h }, kugel: { r: o.dreht ? p.t * o.dreht : 0, sx: (0.25 + 0.75 * voll) * puls, sy: (0.25 + 0.75 * voll) * puls, a: p.alter < 0.05 ? 0 : 1 },
    koerper: { ...q.koerper, r: r * 5 - (1 - voll) * 1.5, y }, beine: { y }, kopf: { r: (q.kopf.r ?? 0) + z * 0.13 - r * 3, y: q.kopf.y }, umhang: { r: Math.sin(p.t * 2.4) * 3 + r * 9 }, schwanz: { r: (q.schwanz.r ?? 0) - r * 12 }, ...(o.extra?.(p, r, z) ?? {}) };
};
export { glanz, kreis };

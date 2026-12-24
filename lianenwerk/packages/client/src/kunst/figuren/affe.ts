// Fertige Affen aus dem Baukasten: Körper mit Kleidung, Zweihandwaffen und die üblichen Bewegungen (Zielen, Werfen).
import {
  FELL, HELL, arm, beine, band, dunkler, faust, g, glied, handOffen, heller, klemm, kopf, ruhe, rumpf, schuh, schwanz, stiefelbeine, stoss, strich, teil, weich,
  type Bewegung, type KopfOpt, type Lage, type Takt, type Teil,
} from "./bau";

export interface AffeOpt {
  kopf: KopfOpt; fell?: string; hell?: string;
  /** Farbe von Ärmeln, Hose und Rumpf; ohne Angabe sieht man das Fell. */
  anzug?: string; stiefel?: string;
  /** Auf den Rumpf beschnitten (Westen, Gurte). */
  kleid?: string; bauch?: boolean;
  schwanz?: string | null; schwanzFell?: string;
  umhang?: string; ruecken?: string; davor?: string;
  /** Kopf verschieben oder verkleinern (breite Hüte, große Helme). */
  kx?: number; ky?: number; kk?: number;
}
/** Körper, Beine, Schwanz und Kopf. Arme und Waffen kommen als eigene Teile dazu. */
export function affe(o: AffeOpt): Teil[] {
  const fell = o.fell ?? FELL, hell = o.hell ?? HELL;
  return [
    ...(o.umhang ? [{ id: "umhang", an: "koerper", um: [150, 206] as [number, number], svg: o.umhang }] : []),
    { id: "schwanz", an: "koerper", um: [122, 278], svg: schwanz(o.schwanzFell ?? o.anzug ?? fell, o.schwanz === undefined ? null : o.schwanz) },
    ...(o.ruecken ? [{ id: "ruecken", an: "koerper", svg: o.ruecken }] : []),
    { id: "beine", svg: o.anzug ? (o.stiefel ? stiefelbeine(o.anzug, o.stiefel) : beine(o.anzug, hell)) : o.stiefel ? stiefelbeine(fell, o.stiefel) : beine(fell, hell) },
    { id: "koerper", um: [152, 306], svg: "" },
    { id: "rumpf", an: "koerper", svg: rumpf({ fell: o.anzug ?? fell, hell, kleid: o.kleid, bauch: o.bauch ?? !o.anzug }) + (o.davor ?? "") },
    { id: "kopf", an: "koerper", um: [156, 196], svg: g(`translate(${o.kx ?? 157} ${o.ky ?? 115}) scale(${o.kk ?? 0.98})`, kopf({ fell, hell, ...o.kopf })) },
  ];
}
/** Fügt Teile direkt vor dem Teil `vor` ein. */
export function vor(teile: Teil[], id: string, ...neu: Teil[]): Teil[] {
  const i = teile.findIndex((t) => t.id === id);
  return [...teile.slice(0, i), ...neu, ...teile.slice(i)];
}

export interface Aermel { farbe?: string; hell?: string; band?: string; w?: number }
/** Beide Arme an einer Waffe (Drehpunkt 160,232): hintere Hand bei (hx,hy), vordere bei (vx,vy). */
export function haende(o: Aermel & { hx?: number; hy?: number; vx?: number; vy?: number; handschuh?: string } = {}): string {
  const { hx = 172, hy = 250, vx = 240, vy = 243, farbe = FELL, w = 18 } = o, hand = o.handschuh ?? o.hell ?? HELL;
  return arm(`M118 226C124 250 ${(118 + hx) / 2} ${hy + 8} ${hx - 6} ${hy + 2}`, farbe, w) + (o.band ? band((118 + hx) / 2 + 2, hy + 3, 96, o.band, 13) : "") + faust(hx, hy, -8, hand)
    + arm(`M184 222C${184 + (vx - 184) * 0.4} ${vy + 4} ${vx - 20} ${vy + 7} ${vx - 4} ${vy + 3}`, farbe, w) + faust(vx, vy, -10, hand);
}
/** Waffe in beiden Händen; dreht sich um die Brust zum Ziel. */
export function zweihand(waffe: string, arme: string): Teil[] {
  return [{ id: "waffe", an: "koerper", um: [160, 232], svg: waffe }, { id: "haende", an: "waffe", um: [160, 232], svg: arme }];
}
/** Bewegung für Schützen: Die Waffe folgt dem Ziel, der Rückstoß läuft durch Körper und Kopf. */
export const zielen = (o: { rueck?: number; dauer?: number; ruhe?: number; extra?: (p: Takt, z: number, r: number) => Record<string, Lage> } = {}): Bewegung => (p) => {
  const q = ruhe(p), z = klemm(p.ziel, -62, 62) * p.wach + (1 - p.wach) * (o.ruhe ?? 14), r = stoss(p.alter, o.dauer ?? 0.2), a = (z * Math.PI) / 180, h = o.rueck ?? 12;
  return { ...q, waffe: { r: z - r * h * 0.35, x: -Math.cos(a) * r * h, y: -Math.sin(a) * r * h }, koerper: { ...q.koerper, r: -r * h * 0.3 }, kopf: { r: (q.kopf.r ?? 0) + z * 0.14 - r * h * 0.25, y: q.kopf.y },
    umhang: { r: Math.sin(p.t * 2.6) * 3 - r * 8 }, schwanz: { r: (q.schwanz.r ?? 0) + r * 10 }, ...(o.extra?.(p, z, r) ?? {}) };
};
/** Wurfarm hinten (Drehpunkt 122,222), Gegenstand in der Hand bei (42,150), vorderer Arm. Bewegung: `wurf` aus t01. */
export function werferarme(gegenstand: string, o: Aermel & { arm?: string; hand?: string; armVorn?: string } = {}): { hinten: Teil[]; vorn: Teil[] } {
  const farbe = o.farbe ?? FELL, hell = o.hell ?? HELL;
  return {
    hinten: [{ id: "armV", an: "koerper", um: [178, 222], svg: (o.armVorn ?? arm("M178 222C200 232 220 230 238 222", farbe) + (o.band ? band(222, 228, 74, o.band, 14) : "") + handOffen(250, 217, -18, hell)) }],
    vorn: [
      { id: "wurfarm", an: "koerper", um: [122, 222], svg: o.arm ?? arm("M122 222C90 226 62 208 50 172", farbe) + (o.band ? band(60, 196, -26, o.band, 14) : "") },
      { id: "pfeil", an: "wurfarm", um: [42, 150], svg: gegenstand },
      { id: "hand", an: "wurfarm", svg: o.hand ?? faust(43, 154, -34, hell) },
    ],
  };
}
/** Umhang hinter dem Körper. */
export const umhangform = (farbe: string, zier = ""): string => teil("M114 204C86 238 70 278 72 310C90 300 104 302 112 312C126 300 150 298 164 304L178 208Z", farbe, { s: 9, h: 4, innen: strich("M108 236Q94 268 94 300M136 240Q126 272 126 300", 4, dunkler(farbe, 0.4)) + zier });
/** Halstuch über den Schultern. */
export const halstuch = (farbe: string): string => teil("M104 206C124 224 178 224 198 204C200 220 190 230 176 230C168 246 158 256 150 262C140 252 130 240 126 230C110 230 102 218 104 206Z", farbe, { s: 6, h: 3, innen: strich("M126 230Q150 238 176 230", 4, dunkler(farbe, 0.4)) });
/** Gürtel mit Schnalle (für `kleid`). */
export const guertel = (farbe: string, schnalle = "#FFC531", y = 276): string => `<path d="M90 ${y - 8}Q152 ${y + 8} 214 ${y - 8}V${y + 8}Q152 ${y + 24} 90 ${y + 8}Z" fill="${farbe}"/><rect x="142" y="${y - 6}" width="24" height="18" rx="4" fill="${schnalle}" stroke="#2C1407" stroke-width="4"/>`;
/** Mantel oder Weste, vorn offen (für `kleid`). */
export const weste = (farbe: string): string => `<path d="M90 190H138C128 220 128 262 134 304H90ZM214 190H172C186 220 188 262 182 304H214Z" fill="${farbe}"/>` + strich("M138 196C128 224 128 262 134 300M172 196C186 224 188 262 182 300", 5, dunkler(farbe, 0.45));
/** Brustpanzer (für `kleid`). */
export const panzer = (farbe: string, licht?: string): string => `<path d="M90 190H214V270Q152 288 90 270Z" fill="${farbe}"/>` + strich("M96 270Q152 288 208 270M152 204V276", 5, dunkler(farbe, 0.45)) + strich("M112 214Q152 230 192 214", 4, heller(farbe, 0.4)) + (licht ? `<circle cx="152" cy="242" r="13" fill="${licht}" stroke="#1B2036" stroke-width="5"/><circle cx="156" cy="238" r="4" fill="#fff"/>` : "");
/** Schulterplatten über den Armen. */
export const schulter = (x: number, y: number, farbe: string, dreh = 0): string => g(`translate(${x} ${y}) rotate(${dreh})`, teil("M-24 8C-24-16-8-24 6-22C20-20 26-6 24 10C10 16-12 16-24 8Z", farbe, { s: 5, h: 4, kontur: "#1B2036" }));
export { glied, klemm, schuh, stoss, weich };

// Anordnung des Titelbilds für jeden Bildschirm. Der START-Knopf bekommt zuerst seinen Platz am unteren Rand, darüber steht die
// Unterzeile, und erst der Rest gehört dem Schriftzug und den Affen: So überdeckt START nie etwas (tests/titelbild.test.ts).
// Bühnenmaße in Einheiten: x von der Mitte, y von der Unterkante des Schriftzugs nach oben (negativ).
import type { Stufen } from "../kunst/figuren/bau";

/** Figur: Gesichtsmitte x, y, Größe; `links`: schaut nach links; `schwebt`: fliegt frei und wippt stärker. */
export interface Platz { id: string; st: Stufen; x: number; y: number; m: number; links: boolean; schwebt: boolean }
/** Vorderer Ballon: Mitte und Breite in Bildpunkten. */
export interface BallonPlatz { art: string; mods: number; weich: number; x: number; y: number; b: number; seite: number }
export interface Kasten { x: number; y: number; b: number; h: number }
export interface Lage {
  form: "flach" | "quer" | "hoch"; b: number; h: number;
  /** Bildpunkte je Einheit und Ort des Ursprungs. */
  e: number; ox: number; oy: number;
  figuren: Platz[]; /** Schriftzug in Einheiten: Mitte x, Unterkante y, Breite. */ logo: [number, number, number]; /** Mitte x, Oberkante y, Breite. */ schiff: [number, number, number];
  /** Flugbahn des Doppeldeckers: Höhe und Spannweite in Einheiten. */ flug: [number, number];
  ballons: BallonPlatz[]; wort: { y: number; px: number }; unter: { y: number; px: number }; knopf: Kasten;
}
export interface Rand { l: number; t: number; r: number; b: number }

type P = [id: string, pfad: "A" | "B" | "C" | "", x: number, y: number, m: number, schwebt?: 1];
const figur = ([id, pfad, x, y, m, schwebt]: P): Platz => ({ id, st: { A: pfad === "A" ? 5 : pfad === "B" ? 2 : 0, B: pfad === "B" ? 5 : pfad === "A" ? 2 : 0, C: pfad === "C" ? 5 : 0 }, x, y, m, links: x < 0, schwebt: !!schwebt });

interface Form { hoehe: number; breite: number; figuren: P[]; logo: [number, number, number]; schiff: [number, number, number]; flug: [number, number] }
/** Reihenfolge = von hinten nach vorn. */
const QUER: Form = {
  hoehe: 742, breite: 1290, logo: [0, 0, 620], schiff: [0, -858, 430], flug: [-655, 190],
  figuren: [
    ["T06", "C", -470, -628, 0.62, 1], ["T08", "A", 492, -596, 0.6, 1],
    ["T07", "B", -150, -560, 0.62], ["T14", "B", 160, -560, 0.64], ["T06", "A", 0, -486, 0.94],
    ["T13", "A", -398, -500, 0.72], ["T18", "C", 392, -500, 0.76],
    ["T16", "B", -540, -400, 0.76], ["T11", "A", 512, -392, 0.78],
    ["T19", "B", -258, -432, 0.9], ["T22", "B", 262, -430, 0.88],
    ["T04", "B", -586, -250, 0.76], ["T03", "A", 584, -246, 0.76],
    ["H02", "", -388, -318, 0.86], ["H03", "", 392, -316, 0.86],
    ["T01", "C", -530, -98, 0.86], ["T15", "C", 524, -98, 0.88],
    ["ranka", "", -360, -150, 0.94], ["H01", "", 366, -150, 0.94],
  ],
};
/** Handy quer: flacher und breiter. */
const FLACH: Form = {
  hoehe: 668, breite: 1500, logo: [0, 0, 600], schiff: [0, -782, 400], flug: [-560, 190],
  figuren: [
    ["T06", "C", -560, -560, 0.62, 1], ["T08", "A", 590, -536, 0.62, 1],
    ["T07", "B", -146, -520, 0.6], ["T14", "B", 156, -520, 0.62], ["T06", "A", 0, -462, 0.9],
    ["T13", "A", -424, -470, 0.72], ["T18", "C", 420, -468, 0.76],
    ["T16", "B", -590, -372, 0.78], ["T11", "A", 566, -366, 0.8],
    ["T19", "B", -272, -412, 0.88], ["T22", "B", 274, -410, 0.86],
    ["T04", "B", -672, -210, 0.76], ["T03", "A", 672, -208, 0.76],
    ["H02", "", -418, -296, 0.88], ["H03", "", 420, -294, 0.88],
    ["T01", "C", -556, -82, 0.86], ["T15", "C", 552, -82, 0.88],
    ["ranka", "", -378, -130, 0.94], ["H01", "", 384, -130, 0.94],
  ],
};
/** Hochkant: Der Schriftzug füllt die Breite, die Affen türmen sich darüber. */
const HOCH: Form = {
  hoehe: 1236, breite: 900, logo: [0, 0, 790], schiff: [0, -1378, 470], flug: [-1130, 210],
  figuren: [
    ["T06", "C", -306, -1060, 0.62, 1], ["T08", "A", 292, -1036, 0.62, 1],
    ["T07", "B", -142, -950, 0.66], ["T14", "B", 160, -950, 0.68], ["T13", "A", -338, -902, 0.74], ["T18", "C", 338, -902, 0.78],
    ["T06", "A", 0, -836, 0.98], ["T20", "B", 6, -604, 0.9],
    ["T16", "B", -384, -760, 0.8], ["T11", "A", 370, -756, 0.82],
    ["T19", "B", -214, -770, 0.94], ["T22", "B", 220, -768, 0.92],
    ["T04", "B", -398, -590, 0.76], ["T03", "A", 394, -586, 0.76],
    ["H02", "", -252, -618, 0.92], ["H03", "", 256, -616, 0.92],
    ["T01", "C", -346, -466, 0.84], ["T15", "C", 342, -466, 0.86],
    ["ranka", "", -138, -506, 0.96], ["H01", "", 146, -506, 0.96],
  ],
};

/** Vordere Ballons: Seite (−1 links, 1 rechts), Mitte vom Rand in vmin, y in % der Höhe, Breite in vmin, Art, Unschärfe, Zusätze (1 Camo, 2 Regrow, 4 Fortified). */
type B = [seite: -1 | 1, x: number, y: number, breite: number, art: string, weich: number, mods?: number];
const BREIT: B[] = [
  [-1, 2, 13, 18, "lila", 3], [-1, 1, 33, 17, "keramik", 3], [-1, 9, 50, 21, "gelb", 2], [-1, -2, 56, 22, "regenbogen", 3],
  [1, 14, 2, 24, "blau", 3], [1, 3, 24, 19, "lila", 3, 2], [1, 9, 47, 19, "regenbogen", 2], [1, -3, 40, 24, "weiss", 4],
  [-1, 17, 78, 29, "blau", 2], [1, 13, 69, 27, "rot", 1], [-1, 34, 92, 24, "pink", 3, 2], [1, 33, 86, 21, "gelb", 3], [1, -1, 84, 26, "gruen", 4],
  [-1, 4, 97, 40, "gruen", 4], [-1, 43, 104, 31, "rot", 2], [1, 26, 101, 40, "blau", 3], [-1, 62, 108, 17, "keramik", 3], [1, 52, 106, 20, "zebra", 2], [1, 3, 108, 30, "lila", 4],
];
/** iPad: seitlich ist weniger Platz, dafür unten mehr. */
const ENG: B[] = [
  [-1, 0, 9, 17, "lila", 3], [-1, 0, 30, 15, "keramik", 3], [-1, -3, 46, 18, "regenbogen", 3], [1, 14, -1, 20, "blau", 3], [1, -1, 24, 17, "gelb", 3], [1, -3, 44, 20, "weiss", 4],
  [-1, 2, 66, 19, "gelb", 2], [1, 2, 64, 19, "rot", 1], [-1, 12, 82, 23, "blau", 2], [1, 11, 81, 23, "regenbogen", 2], [1, -3, 82, 22, "gruen", 4],
  [-1, 0, 97, 32, "gruen", 4], [-1, 27, 97, 24, "rot", 2], [1, 26, 97, 26, "blau", 3], [-1, 42, 104, 15, "keramik", 3], [1, 41, 104, 17, "zebra", 2], [1, 3, 104, 25, "lila", 3, 2],
];
const UNTEN: B[] = [
  [-1, 2, 5, 22, "lila", 3], [-1, 0, 16, 17, "gelb", 2], [1, 17, 0, 26, "blau", 3], [1, -1, 17, 20, "regenbogen", 3], [-1, -4, 36, 18, "keramik", 3], [1, -4, 38, 19, "weiss", 4], [-1, -3, 50, 15, "blau", 3], [1, -3, 51, 15, "pink", 3],
  [-1, -3, 63, 19, "regenbogen", 3], [1, -3, 63, 19, "rot", 2], [-1, 3, 82, 24, "blau", 1], [1, 3, 81, 24, "gelb", 1, 2], [-1, 1, 94, 36, "gruen", 4], [1, 1, 94, 36, "lila", 3],
  [-1, 25, 98.5, 24, "rot", 2], [1, 26, 98.5, 24, "zebra", 2], [-1, 44, 101, 16, "keramik", 3], [1, 42, 102, 18, "blau", 3],
];

const klemm = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Rechnet die Anordnung für einen Bildschirm von b × h Punkten mit sicheren Rändern (Notch, Home-Balken). */
export function titelLage(b: number, h: number, rand: Rand): Lage {
  const q = b / h, form: Lage["form"] = q < 1.05 ? "hoch" : q > 1.85 ? "flach" : "quer", f = form === "hoch" ? HOCH : form === "flach" ? FLACH : QUER, hoch = form === "hoch";
  // 1. START: immer groß genug zum Tippen, mit Luft nach unten
  const kh = hoch ? klemm(Math.min(h * 0.082, b * 0.17), 60, 118) : klemm(h * 0.116, 52, 112), kb = kh * 2.75, unten = Math.max(hoch ? h * 0.05 : h * 0.036, rand.b * (hoch ? 1.4 : 0.6) + 6), ky = h - unten - kh;
  // 2. Unterzeile in zwei Zeilen darüber
  const upx = klemm(Math.min(h * (hoch ? 0.03 : 0.04), b * 0.052), 14, 44), uh = upx * 2.06, luft = Math.max(6, h * 0.014), uy = ky - luft - uh;
  // 3. Schriftzug und Affen bekommen den Rest
  const oben = rand.t * 0.5 + h * 0.012, y1 = uy - luft * 0.4, platz = y1 - oben, breit = b - (hoch ? 0 : (rand.l + rand.r) * 0.5), e = Math.min(platz / f.hoehe, (breit * (hoch ? 1.02 : 1)) / f.breite);
  // Hochformat: Unter dem Schriftzug stehen noch Figuren; bleibt Höhe übrig, wandert alles ein Stück nach oben
  const frei = platz - f.hoehe * e, oy = y1 - frei * (hoch ? 0.26 : 0.3);
  const wpx = klemm(42 * e * (hoch ? 1.15 : 1), 17, 64), vmin = Math.min(b, h) / 100;
  const liste = hoch ? UNTEN : q < 1.7 ? ENG : BREIT;
  const knopf: Kasten = { x: b / 2 - kb / 2, y: ky, b: kb, h: kh };
  const ballons = liste.map(([seite, x, y, br, art, weich, mods = 0]): BallonPlatz => {
    const g = br * vmin, by = (y / 100) * h; let bx = seite < 0 ? x * vmin : b - x * vmin;
    // Neben den Affen bleiben die Ballons am Rand, damit kein Gesicht verschwindet
    const seitlich = (b - f.breite * e) / 2 + g * 0.14 - g / 2; if (!hoch && by < oy - g * 0.1) bx = seite < 0 ? Math.max(-g * 0.06, Math.min(bx, seitlich)) : Math.min(b + g * 0.06, Math.max(bx, b - seitlich));
    // Reicht ein Ballon in die Nähe von START, rückt er zur Seite
    const nah = kb / 2 + g / 2 + 10; if (by - g * 0.62 < ky + kh + 8 && by + g * 0.7 > ky - 8 && Math.abs(bx - b / 2) < nah) bx = b / 2 + seite * nah;
    return { art, mods, weich, seite, b: g, x: bx, y: by };
  });
  // 4. Links und rechts von START füllt je eine Figur die Lücke bis zu den Ballons
  const figuren = f.figuren.map(figur);
  if (!hoch) for (const [seite, id, pfad] of [[-1, "T21", "B"], [1, "T28", "A"]] as const) {
    const innen = Math.max(0, ...ballons.filter((q) => q.seite === seite && q.y + q.b * 0.6 > ky + kh * 0.3 && q.y - q.b * 0.5 < ky + kh * 0.6).map((q) => (seite < 0 ? q.x + q.b / 2 : b - q.x + q.b / 2))), raum = knopf.x - 16 - innen + kh * 0.3, m = Math.min(0.72, raum / (330 * e), (kh * 1.5) / (330 * e)), mx = knopf.x - 16 - 165 * m * e;
    if (m > 0.22) figuren.push(figur([id, pfad, (seite * (b / 2 - mx)) / e + (seite < 0 ? 16 : 10) * m, (ky + kh * 0.5 - oy) / e - 42 * m, m]));
  }
  return { form, b, h, e, ox: b / 2, oy, figuren, logo: f.logo, schiff: f.schiff, flug: f.flug, ballons, wort: { y: oy - (f.hoehe - 6) * e, px: wpx }, unter: { y: uy, px: upx }, knopf };
}

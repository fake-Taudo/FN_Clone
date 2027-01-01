// Anordnung des Titelbilds für jeden Bildschirm. Der START-Knopf bekommt zuerst seinen Platz am unteren Rand, darüber steht die
// Unterzeile, und erst der Rest gehört dem Schriftzug und den Affen: So überdeckt START nie etwas (tests/titelbild.test.ts).
// Bühnenmaße in Einheiten: x von der Mitte, y von der Unterkante des Schriftzugs nach oben (negativ).
import type { Stufen } from "../kunst/figuren/bau";

/** Figur: Gesichtsmitte x, y, Größe; `links`: schaut nach links; `schwebt`: fliegt frei; `vorn`: steht vor dem Schriftzug; `z`: Tiefe. */
export interface Platz { id: string; st: Stufen; x: number; y: number; m: number; links: boolean; schwebt: boolean; vorn: boolean; z: number }
/** Vorderer Ballon: Mitte und Breite in Bildpunkten. */
export interface BallonPlatz { art: string; mods: number; weich: number; x: number; y: number; b: number; seite: number; z: number }
export interface Kasten { x: number; y: number; b: number; h: number }
export interface Lage {
  form: "flach" | "quer" | "hoch"; b: number; h: number;
  /** Bildpunkte je Einheit und Ort des Ursprungs. */
  e: number; ox: number; oy: number;
  figuren: Platz[]; /** Schriftzug in Einheiten: Mitte x, Unterkante y, Breite. */ logo: [number, number, number]; /** Mitte x, Oberkante y, Breite. */ schiff: [number, number, number];
  ballons: BallonPlatz[]; wort: { y: number; px: number }; unter: { y: number; px: number; zeilen: number }; knopf: Kasten;
}
export interface Rand { l: number; t: number; r: number; b: number }

type P = [id: string, pfad: "A" | "B" | "C" | "", x: number, y: number, m: number, art?: 1 | 2];
const klemm = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** Tiefe in Einheiten zu einem Achthundertstel der kurzen Bildschirmseite: Große Figuren stehen nah, kleine weit hinten. `art` 1 schwebt, 2 steht vor dem Schriftzug. */
const figur = ([id, pfad, x, y, m, art]: P): Platz => ({
  id, st: { A: pfad === "A" ? 5 : pfad === "B" ? 2 : 0, B: pfad === "B" ? 5 : pfad === "A" ? 2 : 0, C: pfad === "C" ? 5 : 0 }, x, y, m, links: x < 0, schwebt: art === 1, vorn: art === 2, z: art === 2 ? 46 : klemm((m - 1.2) * 460, -330, -16),
});

interface Form { hoehe: number; breite: number; figuren: P[]; logo: [number, number, number]; schiff: [number, number, number] }
/** Reihenfolge = von hinten nach vorn. In der Mitte stehen die Großen, nach außen und hinten werden sie kleiner. */
const QUER: Form = {
  hoehe: 792, breite: 1300, logo: [0, 0, 790], schiff: [0, -930, 330],
  figuren: [
    ["T06", "C", -520, -690, 0.5, 1], ["T08", "A", 530, -676, 0.52, 1],
    ["T07", "B", -338, -676, 0.56], ["T14", "B", 342, -676, 0.58],
    ["T13", "A", -446, -588, 0.6], ["T18", "C", 452, -584, 0.64],
    ["T16", "B", -560, -500, 0.58], ["T11", "A", 560, -494, 0.6],
    ["T04", "B", -576, -344, 0.6], ["T03", "A", 576, -338, 0.6],
    ["H02", "", -436, -430, 0.84], ["H03", "", 444, -428, 0.84],
    ["T19", "B", -236, -536, 1.04], ["T22", "B", 242, -540, 1.02],
    ["T06", "A", 0, -566, 1.3],
    ["T01", "C", -576, -164, 0.64], ["T15", "C", 578, -164, 0.66],
    ["ranka", "", -454, -200, 0.98, 2], ["H01", "", 460, -200, 0.98, 2],
  ],
};
/** Handy quer: flacher und breiter. */
const FLACH: Form = {
  hoehe: 706, breite: 1540, logo: [0, 0, 830], schiff: [0, -850, 300],
  figuren: [
    ["T06", "C", -640, -590, 0.52, 1], ["T08", "A", 650, -570, 0.54, 1],
    ["T07", "B", -326, -606, 0.54], ["T14", "B", 332, -606, 0.56],
    ["T13", "A", -446, -540, 0.64], ["T18", "C", 452, -536, 0.68],
    ["T16", "B", -598, -420, 0.6], ["T11", "A", 594, -416, 0.62],
    ["T04", "B", -700, -256, 0.58], ["T03", "A", 700, -252, 0.58],
    ["H02", "", -480, -384, 0.9], ["H03", "", 486, -382, 0.9],
    ["T19", "B", -214, -528, 0.92], ["T22", "B", 218, -534, 0.9],
    ["T06", "A", 0, -548, 1.08],
    ["T01", "C", -640, -130, 0.68], ["T15", "C", 642, -130, 0.7],
    ["ranka", "", -494, -180, 1.04, 2], ["H01", "", 500, -180, 1.04, 2],
  ],
};
/** Hochkant: Der Schriftzug füllt die Breite, die Affen türmen sich darüber. */
const HOCH: Form = {
  hoehe: 1290, breite: 900, logo: [0, 0, 890], schiff: [0, -1444, 360],
  figuren: [
    ["T06", "C", -322, -1130, 0.5, 1], ["T08", "A", 318, -1110, 0.52, 1],
    ["T07", "B", -176, -1076, 0.56], ["T14", "B", 184, -1076, 0.58],
    ["T13", "A", -344, -968, 0.6], ["T18", "C", 346, -964, 0.64],
    ["T16", "B", -392, -820, 0.6], ["T11", "A", 388, -814, 0.62],
    ["T04", "B", -394, -660, 0.6], ["T03", "A", 394, -656, 0.6],
    ["T19", "B", -228, -872, 0.96], ["T22", "B", 234, -870, 0.94],
    ["T06", "A", 0, -930, 1.24],
    ["T01", "C", -372, -528, 0.62], ["T15", "C", 372, -528, 0.64], ["T20", "B", 4, -672, 0.84],
    ["H02", "", -268, -664, 0.92], ["H03", "", 274, -662, 0.92],
    ["ranka", "", -150, -592, 1.1], ["H01", "", 158, -592, 1.1],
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
  [-1, 0, 97, 32, "gruen", 4], [-1, 27, 97, 24, "rot", 2], [1, 26, 97, 26, "blau", 3], [-1, 31, 108, 17, "keramik", 3], [1, 34, 109, 19, "zebra", 2], [1, 3, 104, 25, "lila", 3, 2],
];
const UNTEN: B[] = [
  [-1, 2, 5, 22, "lila", 3], [-1, 0, 16, 17, "gelb", 2], [1, 17, 0, 26, "blau", 3], [1, -1, 17, 20, "regenbogen", 3], [-1, -4, 36, 18, "keramik", 3], [1, -4, 38, 19, "weiss", 4], [-1, -3, 50, 15, "blau", 3], [1, -3, 51, 15, "pink", 3],
  [-1, -3, 63, 19, "regenbogen", 3], [1, -3, 63, 19, "rot", 2], [-1, 3, 82, 24, "blau", 1], [1, 3, 81, 24, "gelb", 1, 2], [-1, 1, 94, 36, "gruen", 4], [1, 1, 94, 36, "lila", 3],
  [-1, 25, 98.5, 24, "rot", 2], [1, 26, 98.5, 24, "zebra", 2], [-1, 44, 101, 16, "keramik", 3], [1, 42, 102, 18, "blau", 3],
];

/** Rechnet die Anordnung für einen Bildschirm von b × h Punkten mit sicheren Rändern (Notch, Home-Balken). */
export function titelLage(b: number, h: number, rand: Rand): Lage {
  const q = b / h, form: Lage["form"] = q < 1.05 ? "hoch" : q > 1.85 ? "flach" : "quer", f = form === "hoch" ? HOCH : form === "flach" ? FLACH : QUER, hoch = form === "hoch";
  // 1. START: immer groß genug zum Tippen, mit Luft nach unten
  const kh = hoch ? klemm(Math.min(h * 0.082, b * 0.17), 60, 118) : klemm(h * 0.116, 52, 112), kb = kh * 2.75, unten = Math.max(hoch ? h * 0.05 : h * 0.036, rand.b * (hoch ? 1.4 : 0.6) + 6), ky = h - unten - kh;
  // 2. Unterzeile darüber, nur im Hochformat in zwei Zeilen: So bleibt mehr Platz für den Schriftzug
  const zeilen = hoch ? 2 : 1, upx = klemm(Math.min(h * (hoch ? 0.03 : 0.037), b * 0.052), 14, 44), uh = upx * 1.03 * zeilen, luft = Math.max(6, h * 0.014), uy = ky - luft - uh;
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
    const nah = kb / 2 + g / 2 + 10 + vmin * 2.2; if (by - g * 0.62 < ky + kh + 8 && by + g * 0.7 > ky - 8 && Math.abs(bx - b / 2) < nah) bx = b / 2 + seite * nah;
    return { art, mods, weich, seite, b: g, x: bx, y: by, z: 70 + weich * 50 };
  });
  // 4. Links und rechts von START füllt je eine Figur die Lücke bis zu den Ballons
  const figuren = f.figuren.map(figur);
  if (!hoch) for (const [seite, id, pfad] of [[-1, "T21", "B"], [1, "T28", "A"]] as const) {
    const innen = Math.max(0, ...ballons.filter((q) => q.seite === seite && q.y + q.b * 0.6 > ky + kh * 0.3 && q.y - q.b * 0.5 < ky + kh * 0.6).map((q) => (seite < 0 ? q.x + q.b / 2 : b - q.x + q.b / 2))), raum = knopf.x - 16 - innen + kh * 0.12, m = Math.min(0.72, raum / (330 * e), (kh * 1.5) / (330 * e)), mx = knopf.x - 16 - 165 * m * e;
    if (m > 0.22) figuren.push(figur([id, pfad, (seite * (b / 2 - mx)) / e + (seite < 0 ? 16 : 10) * m, (ky + kh * 0.5 - oy) / e - 42 * m, m]));
  }
  return { form, b, h, e, ox: b / 2, oy, figuren, logo: f.logo, schiff: f.schiff, ballons, wort: { y: oy - (f.hoehe - 6) * e, px: wpx }, unter: { y: uy, px: upx, zeilen }, knopf };
}

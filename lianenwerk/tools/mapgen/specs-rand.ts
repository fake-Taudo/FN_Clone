// Karten, deren Weg aus dem Bild hinausführt (ohne Herzbaum). Die Punkte stehen in Bildpunkten der Vorlagen (2532 × 1170)
// und werden hier in Zellen umgerechnet: 65 Bildpunkte sind eine Zelle, die Bildmitte liegt in der Feldmitte.
import type { MapSpec } from "./lib";
import type { Vec } from "../../packages/sim/src/types";
import { blob, glatt, strasse } from "./shapes";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Bildpunkt → Zelle; `sx` zieht das Bild etwas in die Breite (unser Feld ist breiter als die Vorlage). */
export const ort = (sx = 1) => (x: number, y: number): Vec => [r2(16 + ((x - 1102) / 65) * sx), r2(y / 65)];
const M = ort(1.08), B = ort(1.06);

// ---------- Heiße Quellen: ein großes Becken in der Mitte, fünf kleine ringsum, alle Steinringe berühren sich ----------
export const QUELLE_MITTE: Vec = [16.06, 9.58];
const RING = 3.5, KLEIN = 2.68;
/** Winkel der fünf kleinen Becken (Grad, im Uhrzeigersinn ab rechts). */
const LAGE = { links: 196.5, oben: 270.6, rechts: 344.5, rechtsUnten: 54.5, linksUnten: 126 };
const grad = (a: number) => (a * Math.PI) / 180;
const becken = (a: number): Vec => [QUELLE_MITTE[0] + Math.cos(grad(a)) * (RING + KLEIN), QUELLE_MITTE[1] + Math.sin(grad(a)) * (RING + KLEIN)];
/** Kreisbogen von Winkel a nach b (Grad); `b` < `a` läuft gegen den Uhrzeigersinn. */
function bogen([cx, cy]: Vec, r: number, a: number, b: number): Vec[] {
  const n = Math.max(2, Math.round(Math.abs(b - a) / 20)), out: Vec[] = [];
  for (let i = 0; i <= n; i++) { const w = grad(a + ((b - a) * i) / n); out.push([r2(cx + Math.cos(w) * r), r2(cy + Math.sin(w) * r)]); }
  return out;
}
/**
 * Die Ballons laufen wie über Zahnräder: um die Mitte gegen, um die kleinen Becken im Uhrzeigersinn. Reihenfolge nach der
 * Zeichnung des Auftraggebers: links, rechts unten, rechts, oben, links unten, dann fast ganz um die Mitte und links hinaus.
 * Die Kreuzungen sind gewollt: Ballons verschiedener Strecken laufen durcheinander.
 */
function quellenWeg(): Vec[] {
  const folge = [LAGE.links, LAGE.rechtsUnten, LAGE.rechts, LAGE.oben, LAGE.linksUnten, LAGE.links], L = becken(LAGE.links), out: Vec[] = [];
  // vom Berühr-Punkt aus gesehen liegt die Mitte in Richtung a + 180
  const rein = [[-1.2, 6.1], [1.6, 6.15], [4.4, 6.1], [6.2, 5.75]] as Vec[], raus = [[6.9, 5.3], [5.6, 4.15], [3.4, 3.75], [1, 3.7], [-1.2, 3.7]] as Vec[];
  out.push(...rein, ...bogen(L, KLEIN, 236, LAGE.links + 180 - 14));
  let von = LAGE.links;
  for (let i = 1; i < folge.length; i++) {
    const nach = folge[i], bis = nach > von ? nach - 360 : nach;
    out.push(...bogen(QUELLE_MITTE, RING, von - 11, bis + 11));
    if (i < folge.length - 1) out.push(...bogen(becken(nach), KLEIN, nach + 180 + 14, nach + 180 + 346));
    von = nach;
  }
  out.push(...bogen(L, KLEIN, LAGE.links - 180 + 14, 186), ...raus);
  return out;
}

export const SPECS_RAND: MapSpec[] = [
  // ---------------------------------------------------------------- M22
  {
    id: "M22", fassung: 2, name: "Mühlenbucht", thema: "Meeresbucht", stil: "muehle", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein Steinweg schlängelt sich unter der alten Windmühle hindurch und an drei Holzhäusern vorbei bis hinaus aus der Bucht.",
    rankaSatz: "Vor dem großen Haus liegt der Weg gleich auf drei Seiten. Da gehört ein Turm hin!",
    besonderheit: "Die Ballons ziehen unter der Mühle hindurch und laufen rechts aus dem Bild. Im Meer ist Platz für Boote.",
    palette: { boden: "#A9CC2C", bodenDunkel: "#6F9F1F", moos: "#CFE04A", weg: "#BFC3BC", wegRand: "#77766E", akzent: "#F2A33A", erde: "#8A6A42", wasser: "#2F8FD8", wasserTief: "#1D5FA8", sand: "#F2C64B" },
    wege: [{ id: "w1", punkte: strasse([M(575, 1250), M(575, 590), M(890, 590), M(890, 430), M(660, 430), M(660, 250), M(1028, 250), M(1028, 878), M(1445, 878), M(1445, 692), M(1235, 692), M(1235, 448), M(1705, 448), M(1705, 240), M(1440, 240), M(1440, 583), [33.2, 8.97]], 1.1) }],
    wasser: [glatt([[-1, 12.6], [0.3, 11.8], [1.6, 10.3], [2.9, 8.5], [3.8, 6.8], [4.5, 5.2], [5.4, 3.9], [6.6, 3.05], [8.2, 2.6], [10.2, 2.42], [12.4, 2.35], [14, 2.0], [15.4, 1.2], [17.4, 0.95], [19, 0.7], [20.4, 0.35], [21.3, -0.1], [21.9, -0.6], [22.2, -1], [-1, -1]], 1)],
    sperrflaechen: [
      { art: "bauwerk", punkte: [M(1092, 120), M(1288, 120), M(1282, 330), M(1246, 400), M(1096, 400)] },
      { art: "bauwerk", punkte: [M(1484, 300), M(1664, 300), M(1650, 408), M(1498, 408)] },
      { art: "bauwerk", punkte: [M(1552, 735), M(1790, 665), M(1822, 800), M(1605, 905)] },
      { art: "bauwerk", punkte: blob(...M(770, 745), 1.9, 1.35, 14, 1, 0.03) },
      { art: "dickicht", punkte: [[22.6, -1], [23, 0.9], [25, 1.9], [27.6, 2.2], [29.6, 3], [30.6, 4.6], [33, 5.2], [33, -1]] },
      { art: "dickicht", punkte: [[-1, 14.2], [1.4, 14.4], [3.4, 14.5], [5.1, 15.2], [6.1, 16.8], [6.2, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 12], [30.8, 12], [29, 12.9], [27.8, 14.2], [25.4, 15.4], [24.2, 16.8], [23.8, 19], [33, 19]] },
    ],
    dekoFix: [
      { typ: "windmuehle", position: M(770, 812), groesse: 3.2, kollision: false },
      { typ: "gasthaus", position: M(1190, 400), groesse: 3, kollision: false },
      { typ: "huettchen", position: M(1573, 408), groesse: 2.3, kollision: false },
      { typ: "scheune", position: M(1685, 860), groesse: 3, kollision: false },
    ],
    hindernisse: [
      { typ: "holzkiste", name: "Holzkiste", preis: [300, 450], radius: 0.62, anzahl: 2, orte: [M(1512, 678), M(1598, 655)] },
      { typ: "moosstein", name: "Findling", preis: [350, 450], radius: 0.62, anzahl: 2, orte: [M(1340, 570), M(1118, 620)] },
      { typ: "baumstumpf", name: "Baumstumpf", preis: [100, 250], radius: 0.58, anzahl: 4 },
    ],
    stark: 0,
    deko: [],
    effekte: [],
    musik: { bpm: 102, skala: "D-Dur-Pentatonik", akkorde: ["D", "Bm", "G", "A"], instrumente: ["floete", "zupfgitarre", "bass", "shaker"], stimmung: "frisch, sonnig" },
  },
  // ---------------------------------------------------------------- M26
  {
    id: "M26", fassung: 2, name: "Bonbontal", thema: "Süßigkeitenland", stil: "bonbon", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Eine rosa Zuckerstraße windet sich in zwei Schleifen dreimal über das Schokoladenbett am Kekshaus.",
    rankaSatz: "Zwischen zwei Bögen der Zuckerstraße trifft dein Turm die Ballons oben und unten!",
    besonderheit: "Die Ballons laufen rechts oben aus dem Bild. Auf der Schokolade kann nichts stehen, sie ist noch warm.",
    palette: { boden: "#0E7A56", bodenDunkel: "#06503C", moos: "#2FA56B", weg: "#FBC4DC", wegRand: "#EC8AA4", akzent: "#FFB53A", erde: "#7A3C1C", schoko: "#5A2A14", keks: "#F4A64E" },
    wege: [{ id: "w1", punkte: [
      B(752, 1250), B(720, 1165), B(655, 1110), B(560, 1080), B(470, 1060), B(400, 1010), B(378, 945), B(404, 885), B(470, 858), B(545, 880), B(612, 926), B(690, 952), B(790, 938), B(890, 896), B(985, 856), B(1090, 838), B(1195, 850), B(1310, 898), B(1440, 962), B(1550, 1010), B(1660, 1036), B(1756, 1022), B(1806, 965), B(1782, 890),
      // rechte Schleife, im Uhrzeigersinn
      B(1712, 842), B(1620, 800), B(1572, 738), B(1584, 668), B(1642, 626), B(1716, 634), B(1766, 688), B(1766, 764), B(1712, 812), B(1620, 818), B(1520, 790),
      B(1420, 728), B(1330, 664), B(1250, 606), B(1165, 560), B(1070, 546), B(970, 554), B(870, 586), B(770, 632), B(670, 676), B(570, 712), B(480, 726), B(410, 694), B(384, 632), B(412, 568), B(480, 532),
      // linke Schleife, gegen den Uhrzeigersinn
      B(575, 516), B(652, 478), B(692, 410), B(676, 338), B(614, 300), B(538, 306), B(482, 358), B(478, 436), B(528, 496), B(620, 522), B(710, 516),
      B(800, 480), B(880, 416), B(960, 350), B(1040, 312), B(1130, 300), B(1220, 322), B(1310, 372), B(1410, 436), B(1510, 484), B(1606, 508), B(1688, 490), B(1716, 434), B(1686, 376), B(1634, 322), B(1612, 258), B(1650, 214), B(1716, 212), B(1776, 256), B(1828, 322), B(1900, 372), [33.2, 6.1],
    ] }],
    sperrflaechen: [
      { art: "kluft", punkte: glatt([B(946, -60), B(946, 130), B(950, 268), B(1020, 232), B(1120, 218), B(1214, 236), B(1292, 282), B(1292, 100), B(1292, -60)], 1) },
      { art: "kluft", punkte: glatt([B(925, 480), B(970, 418), B(1040, 388), B(1130, 380), B(1220, 404), B(1286, 452), B(1290, 548), B(1210, 498), B(1120, 470), B(1010, 470)], 1) },
      { art: "kluft", punkte: glatt([B(926, 660), B(1010, 628), B(1096, 624), B(1180, 654), B(1262, 714), B(1290, 752), B(1286, 812), B(1200, 772), B(1100, 758), B(1000, 768), B(934, 800)], 1) },
      { art: "kluft", punkte: glatt([B(914, 978), B(990, 934), B(1090, 918), B(1190, 930), B(1276, 966), B(1256, 1060), B(1262, 1260), B(906, 1260), B(916, 1100)], 1) },
      { art: "bauwerk", punkte: [B(1246, 20), B(1486, 20), B(1506, 210), B(1478, 262), B(1284, 274)] },
      { art: "bauwerk", punkte: [B(1170, 36), B(1246, 36), B(1262, 250), B(1176, 250)] },
      { art: "dickicht", punkte: [[-1, -1], [7.6, -1], [7.3, 1.1], [5.2, 2.2], [3.6, 3.2], [2.4, 4.6], [-1, 5]] },
      { art: "dickicht", punkte: [[7.6, -1], [11.6, -1], [11.4, 0.7], [9.2, 1.2], [7.3, 1.1]] },
      { art: "dickicht", punkte: [[23.8, -1], [24, 0.6], [26, 1.3], [27.6, 2.1], [29, 3], [30.4, 3.9], [33, 4.1], [33, -1]] },
      { art: "dickicht", punkte: [[-1, 12.6], [1, 13], [2.4, 14.6], [3.8, 16], [5.6, 17], [6.6, 17.6], [6.8, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 12.6], [31, 13], [30, 14.6], [28.6, 16.2], [26, 17.2], [25.4, 19], [33, 19]] },
    ],
    dekoFix: [{ typ: "kekshaus", position: B(1385, 272), groesse: 3.6, kollision: false }],
    hindernisse: [
      { typ: "drehbonbon", name: "Zuckerkringel", preis: [250, 400], radius: 0.6, anzahl: 4, orte: [B(795, 244), B(781, 792), B(1428, 1036), B(1556, 596)] },
      { typ: "lolli", name: "Riesenlutscher", preis: [350, 500], radius: 0.6, anzahl: 4, orte: [B(1604, 406), B(655, 604), B(1480, 880), B(706, 1040)] },
      { typ: "schokostueck", name: "Schokoladenstück", preis: [100, 250], radius: 0.58, anzahl: 4, orte: [B(420, 200), B(1422, 566), B(846, 712), B(1346, 1124)] },
    ],
    stark: 0,
    deko: [],
    effekte: [],
    musik: { bpm: 116, skala: "F-Dur", akkorde: ["F", "Dm", "Bb", "C"], instrumente: ["gloeckchen", "vibraphon", "bass", "klatscher"], stimmung: "süß, hüpfend" },
  },
  // ---------------------------------------------------------------- M31
  {
    id: "M31", fassung: 2, name: "Heiße Quellen", thema: "Thermalquellen", stil: "quellen", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Sechs dampfende Becken, sechs Steinringe: Die Ballons wandern wie über Zahnräder von Ring zu Ring.",
    rankaSatz: "Auf dem großen Becken in der Mitte erreicht ein Boot fast jeden Ring!",
    besonderheit: "Die Ballons kommen links oben zwischen den Felsen hervor und verschwinden dort wieder. In allen Becken ist Platz für Boote.",
    palette: { boden: "#9A8459", bodenDunkel: "#6E5A3A", moos: "#8DB83A", weg: "#DCCFAE", wegRand: "#8B734C", akzent: "#7FE8B4", erde: "#7A6238", wasser: "#63D3A2", wasserTief: "#3FA98E" },
    pfeile: { zahl: 17, strecke: 33 },
    wege: [{ id: "w1", punkte: quellenWeg() }],
    wasser: [blob(...QUELLE_MITTE, RING - 0.66, RING - 0.66, 28, 1, 0), ...Object.values(LAGE).map((a) => blob(...becken(a), KLEIN - 0.62, KLEIN - 0.62, 24, 1, 0))],
    sperrflaechen: [
      { art: "bauwerk", punkte: [[-1, 2], [4, 1.9], [5.1, 3], [4.9, 7.2], [3.6, 8.2], [-1, 8.4]] },
      { art: "bauwerk", punkte: [[24.2, 1.4], [26.6, 1], [33, 1.6], [33, 6.4], [28.4, 6.3], [25, 5]] },
      { art: "bauwerk", punkte: [[24.6, 14.6], [27.6, 14], [30, 15.2], [30.4, 19], [23.6, 19], [23.4, 16.4]] },
      { art: "bauwerk", punkte: [[6, 16.6], [7.8, 15.9], [8.6, 16.8], [8.8, 19], [5, 19]] },
      { art: "bauwerk", punkte: [[10.2, -1], [10.6, 1.3], [12.6, 1.5], [13.2, -1]] },
      { art: "dickicht", punkte: [[-1, -1], [7.4, -1], [6.8, 0.9], [4, 1.9], [-1, 2]] },
      { art: "dickicht", punkte: [[20.6, -1], [21.4, 0.7], [24.2, 1.4], [33, 1.6], [33, -1]] },
      { art: "dickicht", punkte: [[-1, 11.8], [2, 12.2], [4, 13.6], [5.4, 15.4], [5.6, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 10.8], [30.4, 11.2], [28.6, 12.6], [28, 14.1], [30, 15.2], [30.4, 19], [33, 19]] },
    ],
    dekoFix: [
      { typ: "basalt", position: [2.6, 7.3], groesse: 3.4, kollision: false, variante: 0 },
    ],
    hindernisse: [
      { typ: "ammonit", name: "Ammonit", preis: [300, 450], radius: 0.64, anzahl: 3, orte: [[8.6, 12], [26, 9.6], [20.3, 3.3]] },
      { typ: "basaltstein", name: "Basaltblock", preis: [300, 400], radius: 0.66, anzahl: 3, orte: [[12, 3.4], [22.4, 12.1], [15.9, 15.4]] },
      { typ: "farnbusch", name: "Farnbusch", preis: [100, 250], radius: 0.6, anzahl: 3 },
    ],
    stark: 0,
    deko: [],
    effekte: [],
    musik: { bpm: 94, skala: "A-Dorisch", akkorde: ["Am", "D", "Em", "G"], instrumente: ["marimba", "klangschale", "bass", "shaker"], stimmung: "warm, dampfend" },
  },
];

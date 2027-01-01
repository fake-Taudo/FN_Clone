// Karten nach Vorlage, zweiter Teil (M21, M23–M25, M27–M30, M32). Die Punkte stehen in Bildpunkten der Vorlagen
// (2532 × 1170) und werden mit `ort` in Zellen umgerechnet; Kreise und Straßen sind von Hand in Zellen geglättet.
import type { MapSpec } from "./lib";
import type { Vec } from "../../packages/sim/src/types";
import { blob, glatt, rect, strasse } from "./shapes";
import { ort } from "./specs-rand";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Ellipsenbogen von Winkel a nach b (Grad, im Uhrzeigersinn steigend). */
function bogen(cx: number, cy: number, rx: number, ry: number, a: number, b: number): Vec[] {
  const n = Math.max(2, Math.round(Math.abs(b - a) / 20)), out: Vec[] = [];
  for (let i = 0; i <= n; i++) { const w = ((a + ((b - a) * i) / n) * Math.PI) / 180; out.push([r2(cx + Math.cos(w) * rx), r2(cy + Math.sin(w) * ry)]); }
  return out;
}
/** Gerade mit dichten Stützpunkten, damit der geglättete Weg gerade bleibt. */
function gerade(a: Vec, b: Vec): Vec[] {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.6)), out: Vec[] = [];
  for (let i = 0; i <= n; i++) out.push([r2(a[0] + ((b[0] - a[0]) * i) / n), r2(a[1] + ((b[1] - a[1]) * i) / n)]);
  return out;
}
/** Ring als Fläche: außen herum, durch einen Schlitz nach innen und zurück (die Mitte bleibt frei). */
const ring = (cx: number, cy: number, aussen: number, innen: number): Vec[] => [...bogen(cx, cy, aussen, aussen, 0, 360), ...bogen(cx, cy, innen, innen, 360, 0)];

const H = ort(1.08), S = ort(1.1), T = ort(1.1), L = ort(1.06), E = ort(1.08), W = ort(1.06), K = ort(1.06), Q = ort(1.06);
/** Die Vorlage der Herbstschleifen zeigt nur das Feld: 226 Bildpunkte weiter links als die anderen. */
const HB = (x: number, y: number): Vec => H(x + 226, y);

/** Ufer der Lotusinsel (im Uhrzeigersinn ab der rechten Seite). */
const INSEL: Vec[] = [
  L(1835, 540), L(1842, 620), L(1838, 690), L(1800, 790), L(1750, 870), L(1712, 950), L(1665, 1005), L(1600, 1018), L(1562, 985), L(1572, 935), L(1596, 870), L(1576, 818), L(1530, 797), L(1478, 818), L(1420, 880), L(1375, 935), L(1325, 980), L(1270, 1000), L(1200, 1035), L(1130, 1044), L(1075, 1020), L(1072, 980), L(1130, 940), L(1195, 890), L(1218, 810), L(1216, 740), L(1180, 670), L(1110, 635), L(1030, 635), L(950, 665), L(880, 715), L(836, 780), L(828, 860), L(810, 930), L(750, 965), L(690, 968), L(620, 940), L(580, 880), L(530, 800), L(485, 710), L(445, 640), L(430, 570),
  L(440, 500), L(500, 440), L(538, 380), L(542, 310), L(575, 250), L(650, 216), L(800, 198), L(900, 165), L(1000, 144), L(1100, 150), L(1190, 198), L(1260, 262), L(1330, 314), L(1420, 342), L(1480, 322), L(1498, 270), L(1484, 210), L(1440, 168), L(1448, 138), L(1500, 130), L(1572, 146), L(1620, 190), L(1648, 260), L(1672, 340), L(1740, 405), L(1802, 445),
];
/** Strömung um die Insel: die Ballons schwimmen im hellen Wasser immer am Strand entlang, im Uhrzeigersinn. */
const UMRUNDUNG: Vec[] = [
  [33.2, 11.1], [31.4, 11.05], [30.1, 11], L(1900, 738), L(1858, 800), L(1812, 872), L(1772, 950), L(1722, 1030), L(1650, 1070), L(1575, 1068), L(1516, 1030), L(1508, 965), L(1530, 900), L(1522, 862), L(1478, 888), L(1422, 958), L(1362, 1020), L(1286, 1052), L(1215, 1086), L(1130, 1096), L(1050, 1068), L(1018, 1005), L(1040, 945), L(1095, 900), L(1146, 850), L(1160, 790), L(1152, 730), L(1108, 694), L(1040, 692), L(972, 716), L(912, 762), L(886, 820), L(880, 890), L(855, 965), L(790, 1014), L(690, 1022), L(590, 990), L(530, 915), L(478, 826), L(430, 740), L(392, 660), L(376, 570), L(390, 480), L(446, 404), L(484, 352), L(490, 288), L(534, 214), L(640, 166), L(790, 146), L(890, 114), L(1000, 92), L(1112, 98), L(1220, 152), L(1296, 220), L(1352, 262), L(1414, 288), L(1440, 268), L(1424, 232), L(1386, 190), L(1386, 128), L(1432, 84), L(1500, 76), L(1596, 94), L(1668, 156), L(1702, 244), L(1724, 312), L(1778, 358), L(1846, 396), L(1910, 436), [30.4, 7.05], [31.6, 7.05], [33.2, 7.05],
];

/** Tannenhof: Reihen zwischen den Gassen. */
const GASSE = [3.1, 7.45, 11.8, 16.15, 20.5, 24.85, 29.2].map((x) => r2(x));
const reihe = (i: number) => r2((GASSE[i] + GASSE[i + 1]) / 2);
const OBEN = [6.75, 9.15, 11.5, 13.75], UNTEN = [7.45, 9.9, 12.35, 15];
/** Bäume: Art, Reihe, Platz in der Reihe, Runde, in der sie gefällt werden. */
const BAEUME: [string, number, number, number][] = [
  ["tanneblau", 0, 0, 7], ["tannenpaar", 0, 1, 13], ["tannelila", 0, 2, 19], ["tannenpaar", 0, 3, 1],
  ["tanneblau", 1, 0, 2], ["tannenpaar", 1, 1, 20], ["tannelila", 1, 2, 14], ["tannegruen", 1, 3, 8],
  ["tannelila", 2, 0, 9], ["tanneorange", 2, 1, 15], ["tanneblau", 2, 2, 21], ["tannenpaar", 2, 3, 3],
  ["tannelila", 3, 0, 4], ["tannegruen", 3, 1, 22], ["tannenpaar", 3, 2, 16], ["tanneorange", 3, 3, 10],
  ["tannenpaar", 4, 0, 11], ["tanneblau", 4, 1, 17], ["tannelila", 4, 2, 23], ["tanneorange", 4, 3, 5],
  ["tannenpaar", 5, 0, 6], ["tanneorange", 5, 1, 24], ["tannegruen", 5, 2, 18], ["tanneblau", 5, 3, 12],
];
const baeume = [...new Set(BAEUME.map((b) => b[0]))].map((typ) => {
  const l = BAEUME.filter((b) => b[0] === typ);
  return { typ, name: typ === "tannenpaar" ? "Zwei Tannen" : "Bunte Tanne", preis: [0, 0] as [number, number], radius: 0.95, anzahl: l.length, orte: l.map(([, r, p]): Vec => [reihe(r), (r % 2 ? UNTEN : OBEN)[p]]), runden: l.map((b) => b[3]) };
});

export const SPECS_RAND2: MapSpec[] = [
  // ---------------------------------------------------------------- M21
  {
    id: "M21", fassung: 2, name: "Herbstschleifen", thema: "Herbstwald", stil: "schleifen", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein goldener Waldweg dreht drei Runden: unten rechts, um den Teich und oben links, bevor er unten hinausführt.",
    rankaSatz: "In der Mitte jeder Schleife trifft ein Turm die Ballons einmal rundherum!",
    besonderheit: "Jede Schleife umschließt einen Bauplatz. Im Teich ist Platz für ein Boot.",
    palette: { boden: "#C8702A", bodenDunkel: "#9A4618", moos: "#E0A030", weg: "#D8B45A", wegRand: "#A8742C", akzent: "#FFC53A", erde: "#7A3C14", wasser: "#57C9B8", wasserTief: "#2F9A8C" },
    pfeile: { zahl: 5, strecke: 12 },
    wege: [{ id: "w1", punkte: [
      ...gerade([-1.2, 14.92], [20.7, 14.92]), [21.8, 14.78], [22.65, 14.25], [23.18, 13.35], ...bogen(20.5, 11.5, 2.78, 2.2, 14, -318), [23.35, 12.5], [23.9, 11.5],
      ...gerade([24.04, 10.3], [24.04, 6.9]), [23.92, 5.8], [23.5, 4.75], ...bogen(20.35, 5.4, 2.85, 2.2, -34, -366), [23.05, 4.15], [22.45, 3], [21.5, 2.25],
      ...gerade([20.2, 2.02], [12.3, 2.02]), [11.15, 2.25], [10.3, 2.95], ...bogen(12.6, 5.5, 2.75, 2.2, 207, -126), [10.05, 3.75], [9.15, 4.6], [8.68, 5.8], ...gerade([8.59, 7.2], [8.59, 19.2]),
    ] }],
    wasser: [blob(20.35, 5.42, 1.8, 1.3, 14, 1, 0.045)],
    sperrflaechen: [
      { art: "dickicht", punkte: [[-1, -1], HB(420, -60), HB(330, 40), HB(250, 130), HB(150, 220), HB(90, 330), HB(70, 430), [-1, 6.8]] },
      { art: "dickicht", punkte: [[-1, 8], HB(40, 560), HB(130, 640), HB(140, 740), HB(110, 830), HB(20, 860), [-1, 13.4]] },
      { art: "dickicht", punkte: [[-1, 16.2], HB(60, 1040), HB(180, 1060), HB(210, 1170), HB(220, 1240), [-1, 19]] },
      { art: "dickicht", punkte: [HB(1390, -60), HB(1400, 50), HB(1500, 130), HB(1590, 210), HB(1620, 330), HB(1580, 440), HB(1620, 540), HB(1590, 650), HB(1640, 760), HB(1560, 850), HB(1500, 950), HB(1400, 1020), HB(1340, 1110), HB(1330, 1240), [33, 19], [33, -1]] },
    ],
    hindernisse: [
      { typ: "laubhaufen", name: "Laubhaufen", preis: [150, 300], radius: 0.66, anzahl: 3, orte: [[12.6, 5.5], [20.5, 11.5], [5.2, 11.6]] },
      { typ: "moosstein", name: "Findling", preis: [300, 450], radius: 0.64, anzahl: 2, orte: [[16.3, 6.2], [26.2, 8.4]] },
      { typ: "baumstumpf", name: "Baumstumpf", preis: [100, 250], radius: 0.6, anzahl: 3 },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 98, skala: "G-Dur", akkorde: ["G", "Em", "C", "D"], instrumente: ["zupfgitarre", "floete", "bass", "shaker"], stimmung: "golden, gemütlich" },
  },
  // ---------------------------------------------------------------- M23
  {
    id: "M23", fassung: 2, name: "Schrottplatz", thema: "Autofriedhof", stil: "autohof", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Zwischen Autobergen und Holzkisten hindurch, zweimal unter der großen Presse und einmal um den ganzen Platz.",
    rankaSatz: "Drück den roten Knopf, wenn möglichst viele Ballons unter der Presse sind!",
    besonderheit: "Der rote Knopf lässt die Presse fallen: Sie zerquetscht alle Ballons darunter, einmal in jeder Runde.",
    palette: { boden: "#9C4F2E", bodenDunkel: "#6E3420", moos: "#B0B43A", weg: "#C98A68", wegRand: "#8A4A30", akzent: "#F4B92A", erde: "#7A3A22", teer: "#7E6C64" },
    pfeile: { zahl: 4, strecke: 11 },
    presse: { position: [16.68, 5.08], breite: 5.2, tiefe: 1.7, knopf: [20.55, 3.55], schaden: 400 },
    wege: [{ id: "w1", punkte: [
      ...gerade([4.63, -1.2], [4.63, 11.2]), [4.85, 12.2], [5.6, 12.78], ...gerade([6.7, 12.88], [10.2, 12.88]), [11.3, 12.6], [11.92, 11.7], ...gerade([12.05, 10.6], [12.05, 7.9]), [12.3, 6.95], [13.17, 6.55], [14.04, 6.95], ...gerade([14.29, 7.9], [14.29, 10.9]), [14.15, 11.9], [13.75, 12.75], [13.6, 13.5], [14.05, 14.15],
      ...gerade([15, 14.4], [22.4, 14.4]), [23.5, 14.05], [24.05, 13.05], ...gerade([24.1, 12], [24.1, 7.2]), [23.85, 6], [23.05, 5.25],
      ...gerade([21.9, 5.08], [10.6, 5.08]), ...bogen(9.3, 3.2, 2.35, 1.88, 96, 378), [11.95, 4.6], ...gerade([12.9, 5.08], [22.4, 5.08]), ...bogen(24.7, 3.2, 2.35, 1.88, 96, -248), [24.9, 5.2], [26.1, 5.5], [27, 6.2],
      ...gerade([27.3, 7.3], [27.3, 14]), [27.1, 15.2], [26.3, 16], ...gerade([25.1, 16.23], [-1.2, 16.23]),
    ] }],
    sperrflaechen: [
      { art: "bauwerk", punkte: [S(506, 392), S(694, 392), S(698, 778), S(506, 778)] },
      { art: "bauwerk", punkte: [[15.4, 6.35], [18.75, 6.35], [18.75, 9.3], [15.5, 9.3]] },
      { art: "bauwerk", punkte: [[18.45, 9.3], [22.9, 9.3], [23.1, 12.9], [18.3, 12.9]] },
      { art: "bauwerk", punkte: [[13.2, 1], [20.3, 1], [20.3, 4.1], [13.2, 4.1]] },
      { art: "dickicht", punkte: [[-1, -1], [2.5, -1], [2.5, 15.1], [1.4, 15.3], [-1, 15.3]] },
      { art: "dickicht", punkte: [[-1, 17.15], [30, 17.15], [30, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, -1], [29.5, -1], [29.5, 19], [33, 19]] },
    ],
    hindernisse: [
      { typ: "schrottkiste", name: "Große Holzkiste", preis: [250, 450], radius: 0.9, anzahl: 4, orte: [[10.35, 7.1], [10.35, 9.35], [20.05, 7.5], [16.3, 12.4]] },
      { typ: "reifenstapel", name: "Alte Reifen", preis: [100, 250], radius: 0.72, anzahl: 3, orte: [[24.7, 3.2], [22.3, 7.2], [8.1, 14.5]] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 108, skala: "E-Blues", akkorde: ["E7", "A7", "E7", "B7"], instrumente: ["banjo", "bass", "blech", "klatscher"], stimmung: "staubig, kernig" },
  },
  // ---------------------------------------------------------------- M24
  {
    id: "M24", fassung: 2, name: "Strandbad", thema: "Ferienstrand", stil: "strandbad", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein roter Ziegelweg führt am Schwimmbecken vorbei, einmal um den ganzen Strand und oben rechts wieder hinaus.",
    rankaSatz: "Oben rechts laufen die Ballons dreimal vorbei. Dort lohnt sich jeder Turm!",
    besonderheit: "Im Schwimmbecken ist Platz für Boote. Liegen, Tisch und Sandburg kannst du wegräumen.",
    palette: { boden: "#E8B565", bodenDunkel: "#C98F45", moos: "#F4CF88", weg: "#C9502E", wegRand: "#5E4750", akzent: "#FF8A5A", erde: "#8A5A3A", wasser: "#45CFC4", wasserTief: "#2AA8A8", stein: "#6A5660" },
    pfeile: { zahl: 4, strecke: 10 },
    wege: [{ id: "w1", punkte: strasse([[-1.2, 2.15], [26.27, 2.15], [26.27, 5.2], [23.15, 5.2], [23.15, 2.15], [26.27, 2.15], [26.27, 8.5], [17.85, 8.5], [17.85, 2.15], [5.83, 2.15], [5.83, 13.85], [26.27, 13.85], [26.27, 2.15], [33.2, 2.15]], 0.4) }],
    wasser: [
      [[19.02, 3.2], [22, 3.2], [22, 6.25], [25.15, 6.25], [25.15, 7.4], [19.02, 7.4]],
      glatt([H(1230, 1240), H(1290, 1150), H(1420, 1112), H(1560, 1086), H(1700, 1094), H(1850, 1074), H(1990, 1100), [33, 17.1], [33, 19]], 1),
    ],
    sperrflaechen: [
      { art: "dickicht", punkte: [[-1, -1], [33, -1], [33, 0.9], [-1, 0.9]] },
      { art: "dickicht", punkte: [[-1, 11.9], [1.4, 11.6], [3.2, 12.2], [4, 13.5], [4, 15], [3, 16], [1, 16.4], [-1, 16.6]] },
    ],
    dekoFix: [
      { typ: "sonnenschirm", position: [29.1, 7.9], groesse: 1.45, kollision: true, variante: 0 },
      { typ: "sonnenschirm", position: [29.1, 13.3], groesse: 1.45, kollision: true, variante: 0 },
    ],
    hindernisse: [
      { typ: "sonnenliege", name: "Sonnenliege", preis: [200, 300], radius: 0.95, anzahl: 2, orte: [[9.7, 8], [14.1, 8]] },
      { typ: "strandtisch", name: "Tisch mit Bananen", preis: [350, 450], radius: 0.95, anzahl: 1, orte: [[11.9, 8.15]] },
      { typ: "sandburg", name: "Sandburg", preis: [100, 200], radius: 0.95, anzahl: 1, orte: [[13.7, 16.5]] },
      { typ: "strandball", name: "Wasserball", preis: [100, 150], radius: 0.55, anzahl: 2, orte: [[24.72, 3.68], [28.9, 4]] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 112, skala: "C-Dur", akkorde: ["C", "Am", "F", "G"], instrumente: ["marimba", "ukulele", "bass", "shaker"], stimmung: "sonnig, faul" },
  },
  // ---------------------------------------------------------------- M25
  {
    id: "M25", fassung: 2, name: "Tannenhof", thema: "Verschneiter Hof", stil: "tannenhof", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "In langen Schlangen geht es durch die Baumreihen. Jede Runde wird eine Tanne gefällt, und ein Bauplatz wird frei.",
    rankaSatz: "Die Zahl auf dem Schild sagt dir, wann dort Platz wird. Plane voraus!",
    besonderheit: "24 Tannen tragen Schilder mit einer Runde. Ist sie erreicht, verschwindet der Baum, und du kannst dort bauen.",
    palette: { boden: "#DCEAF6", bodenDunkel: "#A9C4DC", moos: "#7FB83A", weg: "#BFD3E0", wegRand: "#FFFFFF", akzent: "#E8453A", erde: "#6A3A22", schnee: "#F4FAFF" },
    pfeile: { zahl: 4, strecke: 10 },
    wege: [{ id: "w1", punkte: strasse([[-1.2, 5.5], [GASSE[0], 5.5], [GASSE[0], 15.5], [GASSE[1], 15.5], [GASSE[1], 5.5], [GASSE[2], 5.5], [GASSE[2], 15.5], [GASSE[3], 15.5], [GASSE[3], 5.5], [GASSE[4], 5.5], [GASSE[4], 15.5], [GASSE[5], 15.5], [GASSE[5], 5.5], [GASSE[6], 5.5], [GASSE[6], 15.5], [33.2, 15.5]], 0.5) }],
    sperrflaechen: [
      { art: "dickicht", punkte: [[-1, -1], [7.6, -1], [7.4, 2.2], [6.8, 3.6], [-1, 3.7]] },
      { art: "dickicht", punkte: [[24.4, -1], [33, -1], [33, 3.7], [25, 3.6], [24.5, 2.2]] },
      { art: "bauwerk", punkte: [[9.2, -1], [22.8, -1], [22.8, 1.1], [9.2, 1.1]] },
      { art: "dickicht", punkte: [[-1, 7], [1.7, 7], [1.7, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[30.8, 3.6], [33, 3.6], [33, 14.2], [30.8, 14.2]] },
    ],
    hindernisse: baeume,
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 104, skala: "D-Dur", akkorde: ["D", "G", "Bm", "A"], instrumente: ["glockenspiel", "akkordeon", "bass", "schellen"], stimmung: "frostig, fröhlich" },
  },
  // ---------------------------------------------------------------- M27
  {
    id: "M27", fassung: 2, name: "Lotusinsel", thema: "Insel der Lotusblüten", stil: "lotus", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Die Ballons schwimmen im leuchtenden Wasser einmal rund um die Insel mit der alten Tempelruine.",
    rankaSatz: "In den Buchten kommen die Ballons ganz nah an die Inselmitte heran!",
    besonderheit: "Die Ballons schwimmen im Wasser. Draußen auf dem Meer können Boote stehen, auf der Insel alle anderen.",
    palette: { boden: "#8DB82E", bodenDunkel: "#5E8A1E", moos: "#B8D84A", weg: "#9CF4F0", wegRand: "#2BC8D0", akzent: "#FF9FB0", erde: "#8A6A3A", wasser: "#1D8FB8", wasserTief: "#0E5A8C", sand: "#F0CC78" },
    pfeile: { zahl: 4, strecke: 12 },
    wege: [{ id: "w1", punkte: UMRUNDUNG }],
    wasser: [rect(-1, -1, 33, 19), glatt(INSEL, 1), blob(...L(290, 610), 0.95, 1.5, 12, 3, 0.1), blob(...L(655, 1118), 1.5, 0.72, 12, 1, 0.1), blob(...L(1640, 1142), 1.35, 0.4, 12, 2, 0.1)],
    sperrflaechen: [{ art: "bauwerk", punkte: [L(976, 284), L(1236, 284), L(1236, 520), L(1130, 530), L(980, 524)] }],
    dekoFix: [
      { typ: "lotusbusch", position: [6.5, 7.3], groesse: 1.4, kollision: true, variante: 0 },
      { typ: "lotusbusch", position: [13.4, 3.4], groesse: 1.3, kollision: true, variante: 1 },
      { typ: "lotusbusch", position: [8.2, 13.2], groesse: 1.35, kollision: true, variante: 2 },
      { typ: "lotusbusch", position: [20.2, 11.2], groesse: 1.3, kollision: true, variante: 1 },
      { typ: "lotusbusch", position: [25.9, 11.6], groesse: 1.25, kollision: true, variante: 0 },
    ],
    hindernisse: [
      { typ: "findling", name: "Grauer Findling", preis: [300, 450], radius: 0.72, anzahl: 4, orte: [[11.2, 3.9], [26.2, 7.2], [19.4, 13.5], [23.8, 9.6]] },
      { typ: "bootswrack", name: "Bootswrack", preis: [350, 500], radius: 0.95, anzahl: 1, orte: [[25.4, 9.2]] },
      { typ: "schatztruhe", name: "Alte Schatztruhe", preis: [200, 250], radius: 0.7, anzahl: 1, orte: [[8.4, 4.8]] },
      { typ: "tempelstein", name: "Tempelstein", preis: [100, 250], radius: 0.64, anzahl: 3, orte: [[12, 6.9], [20.2, 6], [23.1, 3.9]] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 88, skala: "E-Pentatonik", akkorde: ["E", "C#m", "A", "B"], instrumente: ["koto", "floete", "bass", "klangschale"], stimmung: "ruhig, schwebend" },
  },
  // ---------------------------------------------------------------- M28
  {
    id: "M28", fassung: 2, name: "Schlittschuhsee", thema: "Zugefrorener See", stil: "eislauf", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Die Ballons gleiten in weiten Bögen über das Eis: um das Eisloch herum und einmal um die Fischerhütten.",
    rankaSatz: "Zwischen Eisloch und Hütten kreuzen sich die Bahnen. Da lohnt sich ein Turm!",
    besonderheit: "Im großen Eisloch ist Platz für Boote. Auf dem Eis kann jeder Affe stehen.",
    palette: { boden: "#43B4E8", bodenDunkel: "#1D82CC", moos: "#DDEFFB", weg: "#BDF0FA", wegRand: "#EAFBFF", akzent: "#E8453A", erde: "#6A3A22", wasser: "#0E5AA8", wasserTief: "#0A3F80", schnee: "#EAF4FF" },
    pfeile: { zahl: 4, strecke: 11 },
    wege: [{ id: "w1", punkte: [[-1.2, 0.2], [0.5, 1], E(262, 185), E(310, 285), E(390, 368), E(490, 410), E(590, 402), E(662, 348), E(684, 272), E(655, 205), E(590, 178), E(510, 192), E(450, 245), E(418, 325), E(408, 425), E(420, 545), E(460, 662), E(525, 762), E(612, 838), E(712, 880), E(822, 890), E(932, 876), E(1042, 842), E(1152, 784), E(1252, 694), E(1332, 578), E(1388, 446), E(1398, 322), E(1356, 215), E(1280, 146), E(1180, 117), E(1080, 130), E(984, 184), E(898, 274), E(832, 384), E(798, 505), E(794, 622), E(824, 728), E(890, 824), E(982, 904), E(1092, 966), E(1210, 1000), E(1332, 998), E(1452, 966), E(1572, 906), E(1682, 816), E(1766, 702), E(1800, 590), E(1784, 490), E(1722, 438), E(1640, 436), E(1560, 478), E(1500, 560), E(1470, 660), E(1470, 762), E(1510, 852), E(1592, 918), E(1702, 958), E(1830, 984), [31.2, 15.5], [33.2, 15.7]] }],
    wasser: [[E(1096, 196), E(1160, 190), E(1232, 198), E(1290, 246), E(1338, 302), E(1322, 356), E(1326, 410), E(1290, 470), E(1290, 540), E(1256, 628), E(1200, 656), E(1150, 700), E(1058, 716), E(962, 696), E(918, 640), E(866, 556), E(872, 480), E(888, 404), E(944, 350), E(952, 296), E(1018, 240)]],
    sperrflaechen: [
      { art: "bauwerk", punkte: [E(1545, 540), E(1640, 500), E(1742, 510), E(1752, 620), E(1710, 740), E(1620, 830), E(1540, 800)] },
      { art: "dickicht", punkte: [E(1290, -60), E(1320, 90), E(1420, 130), E(1470, 230), E(1570, 260), E(1660, 330), E(1800, 380), E(1870, 470), E(1900, 640), E(1930, 780), [33, 12.6], [33, -1]] },
      { art: "dickicht", punkte: [[-1, 5.6], E(250, 440), E(270, 560), E(350, 660), E(440, 770), E(520, 880), E(620, 960), E(720, 1060), E(850, 1130), E(860, 1240), [-1, 19]] },
    ],
    hindernisse: [
      { typ: "schneewehe", name: "Schneewehe", preis: [100, 250], radius: 0.72, anzahl: 4, orte: [E(570, 300), E(560, 680), E(690, 560), E(1380, 820)] },
      { typ: "eisscholle", name: "Eisblock", preis: [300, 450], radius: 0.66, anzahl: 3, orte: [E(700, 740), E(1400, 660), E(1090, 1085)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 110, skala: "A-Dur", akkorde: ["A", "F#m", "D", "E"], instrumente: ["celesta", "streicher", "bass", "schellen"], stimmung: "gleitend, klar" },
  },
  // ---------------------------------------------------------------- M29
  {
    id: "M29", fassung: 2, name: "Winterpark", thema: "Stadtpark im Schnee", stil: "winterpark", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Unter dem Schnee schimmern Ziegelwege: vier kleine Schleifen, eine für jede Ecke, rund um den Springbrunnen.",
    rankaSatz: "Jede Ecke hat eine eigene Schleife. Ein Turm in der Mitte trifft sie viermal!",
    besonderheit: "Der Springbrunnen in der Mitte hat Platz für Boote. Bänke und Pflanzkübel kannst du wegräumen.",
    palette: { boden: "#F2F4FC", bodenDunkel: "#B9BFE6", moos: "#FFFFFF", weg: "#D9785E", wegRand: "#B8BEE4", akzent: "#FFE07A", erde: "#8A4636", wasser: "#6F98BE", wasserTief: "#557EA8", schnee: "#FFFFFF" },
    pfeile: { zahl: 4, strecke: 10 },
    wege: [{ id: "w1", punkte: strasse([[15, -1.2], [15, 5.5], [6.5, 5.5], [6.5, 2.75], [9.85, 2.75], [9.85, 15.25], [6.5, 15.25], [6.5, 12.35], [25.5, 12.35], [25.5, 15.25], [22.15, 15.25], [22.15, 2.75], [25.5, 2.75], [25.5, 5.5], [17, 5.5], [17, -1.2]], 0.6) }],
    wasser: [blob(16, 8.95, 1.75, 1.75, 24, 1, 0)],
    sperrflaechen: [
      { art: "bauwerk", punkte: ring(16, 8.95, 2.3, 1.72) },
      { art: "dickicht", punkte: [[-1, -1], [12.4, -1], [12.3, 1.2], [1.5, 1.2], [1.4, 16.9], [33, 16.9], [33, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[19.4, -1], [33, -1], [33, 16.9], [30.6, 16.9], [30.5, 1.2], [19.5, 1.2]] },
    ],
    dekoFix: [
      ...[[4.7, 1.55], [12.4, 1.55], [19.6, 1.55], [27.3, 1.55], [4.7, 17], [12.1, 17], [19.9, 17], [27.3, 17]].map(([x, y]) => ({ typ: "parklaterne", position: [x, y] as Vec, groesse: 0.7, kollision: true, variante: y > 9 ? 1 : 0 })),
      ...[[2.3, 4.2], [2.3, 9], [2.3, 13.9], [29.7, 4.2], [29.7, 9], [29.7, 13.9]].map(([x, y]) => ({ typ: "parklaterne", position: [x, y] as Vec, groesse: 0.7, kollision: true, variante: x < 9 ? 2 : 3 })),
    ],
    hindernisse: [
      { typ: "parkbank", name: "Parkbank", preis: [300, 400], radius: 0.95, anzahl: 2, orte: [[4.3, 8.8], [27.7, 8.8]] },
      { typ: "pflanzkuebel", name: "Pflanzkübel", preis: [100, 250], radius: 0.6, anzahl: 4, orte: [[4.3, 6.9], [27.7, 6.9], [4.3, 10.8], [27.7, 10.8]] },
      { typ: "schneewehe", name: "Schneehaufen", preis: [150, 250], radius: 0.64, anzahl: 2, orte: [[12.6, 3.7], [19.4, 3.7]] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 92, skala: "F-Dur", akkorde: ["F", "Dm", "Gm", "C"], instrumente: ["klavier", "celesta", "bass", "schellen"], stimmung: "still, glitzernd" },
  },
  // ---------------------------------------------------------------- M30
  {
    id: "M30", fassung: 2, name: "Kürbisnacht", thema: "Spukendes Kürbisfeld", stil: "kuerbis", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Der Weg malt ein grinsendes Kürbisgesicht: einmal außen herum, dann im Zickzack über Ober- und Unterlippe.",
    rankaSatz: "Zwischen den Lippen läuft der Weg hin und wieder zurück. Dort trifft ein Turm doppelt!",
    besonderheit: "Die Augen leuchten: In beiden grünen Tümpeln ist Platz für Boote.",
    palette: { boden: "#3A2530", bodenDunkel: "#1F141C", moos: "#6E6A1E", weg: "#A8543C", wegRand: "#5A2E30", akzent: "#7CFF2E", erde: "#4A2A20", wasser: "#4BE61E", wasserTief: "#2A9A14" },
    pfeile: { zahl: 4, strecke: 11 },
    wege: [{ id: "w1", punkte: [[15.05, -1.2], [15.05, 0.4], K(1038, 84), K(985, 118), K(890, 150), K(780, 190), K(690, 244), K(616, 318), K(570, 400), K(540, 500), K(534, 604), K(548, 700), K(586, 798), K(640, 890), K(712, 968), K(800, 1022), K(900, 1054), K(1010, 1070), K(1120, 1076), K(1240, 1066), K(1360, 1040), K(1470, 1000), K(1572, 936), K(1640, 846), K(1680, 750), K(1696, 650), K(1690, 560), K(1650, 512), K(1580, 530), K(1500, 566), K(1424, 600), K(1392, 664), K(1362, 730), K(1318, 742), K(1278, 700), K(1222, 668), K(1140, 662), K(1050, 662), K(976, 680), K(936, 730), K(890, 762), K(846, 720), K(820, 650), K(780, 598), K(722, 570), K(680, 592), K(684, 660), K(716, 738), K(780, 812), K(846, 872), K(906, 902), K(954, 866), K(996, 806), K(1040, 792), K(1068, 850), K(1092, 916), K(1132, 930), K(1160, 872), K(1186, 808), K(1222, 806), K(1254, 864), K(1304, 902), K(1368, 880), K(1436, 826), K(1492, 752), K(1526, 670), K(1540, 590), K(1590, 530), K(1664, 480), K(1672, 400), K(1634, 326), K(1560, 254), K(1464, 196), K(1360, 152), K(1262, 118), K(1196, 84), [17.05, 0.4], [17.05, -1.2]] }],
    wasser: [
      glatt([K(800, 372), K(842, 330), K(880, 336), K(950, 390), K(1030, 444), K(1042, 470), K(1000, 480), K(900, 476), K(810, 462), K(780, 430)], 1),
      glatt([K(1190, 462), K(1230, 432), K(1290, 392), K(1340, 336), K(1390, 318), K(1430, 340), K(1458, 420), K(1440, 452), K(1340, 470), K(1230, 480)], 1),
    ],
    sperrflaechen: [
      { art: "dickicht", punkte: [[-1, -1], K(560, -60), K(500, 50), K(400, 90), K(300, 170), K(262, 300), [-1, 5]] },
      { art: "dickicht", punkte: [[-1, 11.4], K(280, 770), K(310, 850), K(290, 920), K(330, 980), K(400, 1040), K(470, 1130), K(480, 1240), [-1, 19]] },
      { art: "dickicht", punkte: [[33, 5.6], K(1940, 380), K(1900, 470), K(1880, 620), K(1890, 760), K(1940, 840), K(1950, 980), K(1920, 1060), K(1940, 1240), [33, 19]] },
      { art: "dickicht", punkte: [K(1560, -60), K(1580, 30), K(1700, 40), [33, 1.2], [33, -1]] },
    ],
    dekoFix: [
      { typ: "hexenkessel", position: K(1812, 318), groesse: 2.2, kollision: true },
      { typ: "kahlbaum", position: [11.3, 1.3], groesse: 1.2, kollision: true, variante: 0 },
      { typ: "kahlbaum", position: [20.3, 1.1], groesse: 1.2, kollision: true, variante: 1 },
    ],
    hindernisse: [
      { typ: "leuchtkuerbis", name: "Leuchtkürbis", preis: [250, 450], radius: 0.7, anzahl: 4, orte: [K(1112, 764), K(1000, 966), [24.4, 10.7], K(1110, 540)] },
      { typ: "kahlstamm", name: "Kahler Stamm", preis: [100, 250], radius: 0.64, anzahl: 3 },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 96, skala: "D-Moll harmonisch", akkorde: ["Dm", "Gm", "A7", "Dm"], instrumente: ["cembalo", "theremin", "bass", "holzblock"], stimmung: "schaurig, schmunzelnd" },
  },
  // ---------------------------------------------------------------- M32
  {
    id: "M32", fassung: 2, name: "Kubismus", thema: "Gemaltes Pflaster", stil: "kubismus", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Schnurgerade Linien kreuzen sich auf buntem Pflaster und zeichnen Dreiecke. Am Ende geht es am Becken entlang hinaus.",
    rankaSatz: "In der Mitte kreuzen sich die Linien sechsmal. Wer dort baut, trifft fast alles!",
    besonderheit: "Im blauen Dreieck und im großen Becken ist Platz für Boote.",
    palette: { boden: "#8FC42E", bodenDunkel: "#5E9420", moos: "#FFE52E", weg: "#5E6456", wegRand: "#3E4438", akzent: "#FF6A1A", erde: "#6A4A2A", wasser: "#2E8FF0", wasserTief: "#1560C8", gelb: "#FFE62E", orange: "#FF6412" },
    pfeile: { zahl: 4, strecke: 11 }, wegBreite: 0.4,
    wege: [{ id: "w1", punkte: strasse([[-1.2, 1.55], Q(226, 195), Q(1262, 838), Q(1310, 578), Q(600, 805), Q(465, 545), Q(1644, 318), Q(1622, 622), Q(1135, 88), Q(785, 690), Q(1258, 1078), Q(1936, 676), Q(1428, 760), [33.2, 14.3]], 0.35) }],
    wasser: [[Q(1146, 168), Q(1325, 346), Q(1013, 406)], [Q(1310, 1126), Q(1700, 886), [33, 15.75], [33, 19], [20.6, 19], Q(1310, 1240)]],
    sperrflaechen: [],
    hindernisse: [
      { typ: "farbwuerfel", name: "Bunter Würfel", preis: [250, 450], radius: 0.72, anzahl: 4, orte: [Q(1185, 530), Q(600, 640), Q(1440, 620), Q(1120, 860)] },
      { typ: "farbeimer", name: "Farbeimer", preis: [100, 250], radius: 0.58, anzahl: 4, orte: [Q(700, 250), Q(420, 860), Q(1780, 420), Q(1300, 930)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 120, skala: "C-Lydisch", akkorde: ["C", "D", "Em", "G"], instrumente: ["xylophon", "kontrabass", "klarinette", "klatscher"], stimmung: "eckig, verspielt" },
  },
];

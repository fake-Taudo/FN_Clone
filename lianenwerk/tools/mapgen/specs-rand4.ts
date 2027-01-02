// Karten nach Vorlage, vierter Teil (M36–M39): Skipiste unter einem Sessellift, Saftfabrik mit Rohren, Goldgräberlager
// mit Rundweg und Heckengarten. Die Punkte stehen wieder in Bildpunkten der Vorlagen (2532 × 1170).
import type { MapSpec } from "./lib";
import type { Vec } from "../../packages/sim/src/types";
import { blob, glatt, rect, strasse } from "./shapes";
import { ort } from "./specs-rand";

const S = ort(1.06), J = ort(1.06), G = ort(1.06), H = ort(1.08);
const liste = (f: (x: number, y: number) => Vec, p: [number, number][]): Vec[] => p.map(([x, y]) => f(x, y));

// ---------------------------------------------------------------- Saftfabrik: Kessel in der Mitte rechts
const KESSEL: [number, number] = [1302, 733];
/** Ring um den Saftkessel in acht Stücken (das Becken selbst bleibt frei für Boote). */
const RING: Vec[][] = Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4, b = a + Math.PI / 4, p = (w: number, rx: number, ry: number) => J(KESSEL[0] + Math.cos(w) * rx, KESSEL[1] + Math.sin(w) * ry), m = (a + b) / 2;
  return [p(a, 126, 104), p(m, 126, 104), p(b, 126, 104), p(b, 160, 142), p(m, 160, 142), p(a, 160, 142)];
});

export const SPECS_RAND4: MapSpec[] = [
  // ---------------------------------------------------------------- M36
  {
    id: "M36", fassung: 2, name: "Sesselbahn", thema: "Skipiste", stil: "sesselbahn", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Eine vereiste Spur schlängelt sich den Hang hinab, läuft unter dem Sessellift wieder hinauf und rechts ins Tal.",
    rankaSatz: "In der Mitte laufen sie unter dem Lift schnurgerade. Da trifft man viele auf einmal!",
    besonderheit: "Über der Spur in der Mitte fährt ein Sessellift. Die Ballons laufen unter den Stationen hindurch.",
    palette: { boden: "#E6EAEC", bodenDunkel: "#A9B4CC", moos: "#FFFFFF", weg: "#C4D3DE", wegRand: "#8F9DBC", akzent: "#E23A4E", erde: "#9AA6BE", wasser: "#8FC4E8", wasserTief: "#4A86C0" },
    pfeile: { zahl: 4, strecke: 10 }, wegBreite: 1,
    wege: [{
      id: "w1",
      punkte: liste(S, [
        [985, -80], [925, -20], [885, 55], [840, 102], [785, 158], [735, 212], [690, 262], [635, 312], [575, 362], [520, 410], [490, 462], [502, 506], [556, 532], [640, 550], [720, 578], [800, 602], [870, 620], [930, 648],
        [938, 684], [900, 722], [840, 752], [770, 784], [700, 826], [645, 868], [638, 912], [690, 948], [770, 988], [860, 1030], [940, 1064], [1012, 1096], [1066, 1108], [1098, 1086], [1104, 1040], [1104, 960], [1104, 860], [1104, 760], [1104, 660],
        [1104, 560], [1104, 460], [1104, 360], [1104, 260], [1104, 160], [1106, 92], [1128, 50], [1172, 46], [1225, 74], [1310, 130], [1425, 194], [1515, 246], [1610, 296], [1690, 340], [1738, 392], [1732, 446], [1650, 510], [1560, 556], [1470, 602],
        [1380, 648], [1306, 694], [1290, 738], [1336, 780], [1400, 812], [1460, 846], [1520, 880], [1578, 914], [1640, 950], [1700, 986], [1780, 1026], [1860, 1072], [1950, 1136], [2020, 1200], [2060, 1250],
      ]),
    }],
    wasser: [],
    sperrflaechen: [
      { art: "bauwerk", punkte: [S(962, 452), S(1244, 452), S(1244, 632), S(962, 632)] },
      { art: "bauwerk", punkte: [S(990, -80), S(1218, -80), S(1218, 72), S(990, 72)] },
      { art: "bauwerk", punkte: [S(962, 1102), S(1244, 1102), S(1244, 1260), S(962, 1260)] },
      { art: "dickicht", punkte: [[-1, -1], [5.4, -1], [4.9, 1], [3.9, 2.7], [1.8, 3.9], [-1, 4.3]] },
      { art: "dickicht", punkte: [[-1, 19], [-1, 14.5], [1.2, 14.7], [3.2, 15.5], [5, 16.1], [6.4, 17.2], [6.9, 19]] },
      { art: "dickicht", punkte: [[24.2, -1], [24.6, 0.7], [26.2, 1.5], [27.9, 2.7], [30, 3.6], [33, 3.7], [33, -1]] },
      { art: "dickicht", punkte: [[33, 9.3], [30.9, 9.9], [29.6, 11.3], [29.3, 12.9], [30.5, 14.3], [33, 14.9]] },
    ],
    hindernisse: [
      { typ: "schneekanone", name: "Schneekanone", preis: [350, 500], radius: 0.86, anzahl: 2, orte: [S(1425, 420), S(1600, 716)] },
      { typ: "skistaender", name: "Skiständer", preis: [200, 300], radius: 0.8, anzahl: 3, orte: [S(790, 400), S(860, 890), S(330, 640)] },
      { typ: "schneehaufen", name: "Schneehaufen", preis: [100, 150], radius: 0.7, anzahl: 3, orte: [S(700, 684), S(1330, 1010), S(1850, 600)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 118, skala: "D-Dur", akkorde: ["D", "G", "Bm", "A"], instrumente: ["glockenspiel", "akkordeon", "bass", "trommel"], stimmung: "frisch, schwungvoll" },
  },
  // ---------------------------------------------------------------- M37
  {
    id: "M37", fassung: 2, name: "Saftfabrik", thema: "Fabrikhalle", stil: "saftfabrik", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Auf dicken Saftrohren geht es kreuz und quer durch die Halle, dann über den Warnstreifen hinaus ins hohe Gras.",
    rankaSatz: "An zwei Stellen liegen die Rohre dicht nebeneinander. Dort triffst du sie doppelt!",
    besonderheit: "Im großen Saftkessel ist Platz für Boote. Kleine Flieger tragen Orangen vom Baum zur Presse.",
    palette: { boden: "#B9B4BE", bodenDunkel: "#7C7686", moos: "#7FC43A", weg: "#8C8794", wegRand: "#4F4A58", akzent: "#FFA928", erde: "#3E7A1E", wasser: "#FF9E2E", wasserTief: "#E8741A" },
    pfeile: { zahl: 4, strecke: 10 }, wegBreite: 0.86,
    wege: [{
      id: "w1",
      punkte: liste(J, [
        [70, 562], [160, 562], [240, 562], [310, 560], [378, 540], [432, 496], [470, 442], [498, 398], [540, 354], [592, 332], [645, 326], [700, 334], [744, 362], [774, 404], [786, 452], [786, 500], [770, 548], [736, 588],
        [690, 612], [640, 622], [580, 634], [528, 660], [484, 702], [458, 752], [452, 804], [464, 854], [494, 904], [540, 948], [590, 974], [645, 984], [720, 985], [800, 985], [848, 984], [874, 970], [876, 942], [850, 926], [800, 924],
        [720, 922], [660, 920], [604, 904], [556, 870], [524, 824], [514, 772], [524, 726], [560, 692], [610, 678], [660, 672], [724, 656], [784, 618], [822, 566], [838, 508], [842, 462], [864, 416], [906, 386], [956, 376], [1006, 376],
        [1056, 394], [1096, 432], [1118, 482], [1142, 540], [1186, 580], [1244, 598], [1306, 602], [1372, 610], [1428, 640], [1466, 690], [1482, 748], [1470, 806], [1434, 858], [1384, 896], [1320, 912], [1240, 914], [1160, 914],
        [1104, 916], [1078, 934], [1080, 964], [1110, 982], [1180, 983], [1260, 983], [1340, 983], [1420, 982], [1480, 976], [1540, 960], [1596, 934], [1636, 888], [1656, 830], [1658, 770], [1652, 708], [1642, 646], [1638, 586], [1648, 526],
        [1680, 474], [1728, 442], [1784, 434], [1838, 458], [1874, 502], [1892, 560], [1892, 622], [1882, 684], [1876, 746], [1880, 806], [1896, 862], [1930, 910], [1984, 938], [2060, 946], [2160, 946],
      ]),
    }],
    wasser: [Array.from({ length: 20 }, (_, i) => J(KESSEL[0] + Math.cos((i * Math.PI) / 10) * 121, KESSEL[1] + Math.sin((i * Math.PI) / 10) * 99))],
    sperrflaechen: [
      // Wand, Tafel und Werktisch
      { art: "bauwerk", punkte: [[-1, -1], [J(1232, 0)[0], -1], J(1228, 30), J(1120, 14), J(960, 14), J(872, 44), J(840, 110), J(834, 236), J(570, 262), J(548, 300), J(420, 372), J(356, 420), J(300, 392), J(226, 420), [-1, 6.6]] },
      { art: "bauwerk", punkte: blob(...J(1284, 222), 1.36, 1.42, 14, 1, 0.02) },
      { art: "bauwerk", punkte: blob(...J(1532, 150), 2.7, 2.35, 16, 2, 0.05) },
      { art: "bauwerk", punkte: [[J(1742, 0)[0], -1], J(1756, 160), J(1784, 320), J(1850, 392), [33, 6.15], [33, -1]] },
      { art: "bauwerk", punkte: blob(...J(338, 972), 1.96, 2.4, 16, 1, 0.01) },
      { art: "bauwerk", punkte: blob(...J(150, 752), 1.7, 1.75, 14, 1, 0.01) },
      { art: "bauwerk", punkte: [[-1, 16.95], [J(1420, 0)[0], 16.95], [J(1400, 0)[0], 19], [-1, 19]] },
      ...RING.map((punkte) => ({ art: "bauwerk" as const, punkte })),
      { art: "dickicht", punkte: [[33, 8.1], [30.2, 8.5], [29.7, 9.9], [29.9, 11.6], [30.8, 12.8], [33, 13.2]] },
      { art: "dickicht", punkte: [[33, 15.7], [30.6, 15.5], [28.6, 15.9], [27.3, 17], [27, 19], [33, 19]] },
    ],
    hindernisse: [
      { typ: "saftpumpe", name: "Saftpumpe", preis: [350, 500], radius: 0.84, anzahl: 2, orte: [J(636, 474), J(990, 528)] },
      { typ: "saftfass", name: "Saftfass", preis: [200, 300], radius: 0.7, anzahl: 3, orte: [J(672, 790), J(960, 800), J(1560, 470)] },
      { typ: "orangenkiste", name: "Orangenkiste", preis: [100, 150], radius: 0.66, anzahl: 3, orte: [J(1766, 640), J(1740, 1010), J(1240, 410)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 126, skala: "F-Dur", akkorde: ["F", "Dm", "Bb", "C"], instrumente: ["marimba", "synthbass", "pumpe", "vibraphon"], stimmung: "blubbernd, fleißig" },
  },
  // ---------------------------------------------------------------- M38
  {
    id: "M38", fassung: 2, name: "Goldgräberlager", thema: "Goldgräberlager", stil: "goldlager", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein Trampelpfad führt einmal im Kreis um das Goldfeld. Links liegt ein Flussbett mit Zelt, Feuer und Bretterbrücken.",
    rankaSatz: "Am linken Bogen laufen sie zweimal vorbei. Da lohnt sich jeder Affe doppelt!",
    besonderheit: "Den linken Bogen laufen alle Ballons zweimal. In den drei Becken im Flussbett ist Platz für Boote.",
    palette: { boden: "#DC8A6A", bodenDunkel: "#A85A40", moos: "#E8A482", weg: "#E6AE96", wegRand: "#B9664C", akzent: "#FFC928", erde: "#6A3824", wasser: "#7FAE9A", wasserTief: "#4E8274" },
    pfeile: { zahl: 4, strecke: 9 }, wegBreite: 0.84,
    wege: [{
      id: "w1",
      punkte: liste(G, [
        [886, -90], [887, -30], [890, 40], [898, 110], [914, 180], [934, 248], [940, 312], [920, 374], [888, 440], [864, 508], [853, 580], [860, 652], [884, 720], [924, 784], [984, 830], [1060, 856], [1140, 866], [1220, 864], [1300, 848],
        [1374, 814], [1434, 762], [1474, 692], [1492, 616], [1490, 536], [1468, 460], [1426, 394], [1366, 340], [1290, 304], [1210, 292], [1130, 296], [1052, 318], [984, 356], [926, 408], [888, 466], [862, 530], [853, 600], [864, 672], [888, 734],
        [916, 796], [940, 862], [952, 930], [948, 1000], [934, 1068], [916, 1140], [904, 1200], [898, 1260],
      ]),
    }],
    wasser: [
      glatt(liste(G, [[640, -70], [638, 40], [650, 130], [668, 214], [704, 246], [742, 224], [758, 150], [768, 60], [770, -70]]), 1),
      glatt(liste(G, [[626, 540], [668, 520], [716, 528], [746, 570], [748, 640], [752, 710], [744, 770], [706, 798], [664, 788], [632, 744], [616, 672], [614, 596]]), 1),
      glatt(liste(G, [[640, 1240], [636, 1150], [646, 1060], [664, 980], [700, 950], [742, 966], [764, 1030], [772, 1110], [766, 1180], [764, 1240]]), 1),
    ],
    sperrflaechen: [
      // Zelt und Feuerstelle
      { art: "bauwerk", punkte: [[-1, -1], [G(560, 0)[0], -1], G(580, 60), G(592, 200), G(540, 300), G(440, 352), G(350, 368), G(246, 342), [-1, 5.4]] },
      { art: "bauwerk", punkte: blob(...G(304, 410), 1.1, 0.96, 12, 1, 0.03) },
      // Steinufer des Flussbetts (an den Brücken offen)
      { art: "bauwerk", punkte: liste(G, [[604, -70], [640, -70], [636, 60], [652, 150], [664, 236], [620, 262], [600, 170]]) },
      { art: "bauwerk", punkte: liste(G, [[770, -70], [822, -70], [824, 120], [828, 262], [744, 262], [748, 214], [762, 140], [768, 50]]) },
      { art: "bauwerk", punkte: liste(G, [[556, 512], [660, 510], [618, 560], [608, 640], [624, 740], [660, 800], [590, 812], [556, 700], [546, 600]]) },
      { art: "bauwerk", punkte: liste(G, [[724, 510], [770, 520], [786, 620], [806, 720], [812, 806], [720, 806], [754, 772], [760, 700], [752, 620], [750, 560]]) },
      { art: "bauwerk", punkte: liste(G, [[590, 940], [690, 938], [656, 980], [640, 1060], [630, 1150], [632, 1240], [574, 1240], [580, 1100]]) },
      { art: "bauwerk", punkte: liste(G, [[716, 938], [822, 938], [818, 1060], [810, 1160], [814, 1240], [772, 1240], [780, 1140], [772, 1040], [752, 966]]) },
      // Felshang mit Goldkristallen
      { art: "bauwerk", punkte: [...liste(G, [[1414, 1250], [1436, 1164], [1540, 1084], [1626, 1040], [1672, 960], [1730, 890], [1826, 812], [1908, 742], [1950, 686]]), [33, 9.9], [33, 19.4]] },
    ],
    hindernisse: [
      { typ: "goldader", name: "Goldader", preis: [300, 500], radius: 0.94, anzahl: 5, orte: [G(1024, 470), G(1366, 682), G(1236, 176), G(1066, 962), G(440, 644)] },
      { typ: "goldlore", name: "Volle Lore", preis: [200, 250], radius: 0.82, anzahl: 2, orte: [G(1180, 600), G(1690, 660)] },
      { typ: "laternenkiste", name: "Kiste mit Laterne", preis: [100, 100], radius: 0.7, anzahl: 1, orte: [G(1744, 226)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 106, skala: "D-Dorisch", akkorde: ["Dm", "G", "C", "Dm"], instrumente: ["banjo", "mundharmonika", "bass", "holzblock"], stimmung: "staubig, abenteuerlich" },
  },
  // ---------------------------------------------------------------- M39
  {
    id: "M39", fassung: 2, name: "Heckengarten", thema: "Schlossgarten", stil: "heckengarten", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein Kiesweg steigt Stufe für Stufe durch den Garten und wieder hinab, vorbei an drei Hecken und einem steinernen Affen.",
    rankaSatz: "Zwischen zwei langen Wegen läuft links und rechts einer vorbei. Genau da gehörst du hin!",
    besonderheit: "Der Garten ist links und rechts gleich gebaut. Auf den Hecken und am Denkmal ist kein Platz für Affen.",
    palette: { boden: "#6FB02E", bodenDunkel: "#3E7E22", moos: "#9CD044", weg: "#D9C39A", wegRand: "#A98E62", akzent: "#F06AA8", erde: "#8A7048", wasser: "#3FA0D8", wasserTief: "#1E6AA0" },
    pfeile: { zahl: 4, strecke: 9 }, wegBreite: 0.92,
    wege: [{
      id: "w1",
      punkte: strasse([
        [-1.2, H(0, 664)[1]], H(323, 664), H(323, 548), H(465, 548), H(465, 745), H(619, 745), H(619, 406), H(752, 406), H(752, 850), H(896, 850), H(896, 263), H(1029, 263), H(1029, 966), H(1184, 966), H(1184, 263), H(1314, 263),
        H(1314, 850), H(1458, 850), H(1458, 406), H(1591, 406), H(1591, 745), H(1745, 745), H(1745, 548), H(1890, 548), H(1890, 664), [33.2, H(0, 664)[1]],
      ], 0.34),
    }],
    wasser: [],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(-1, -1, 33, 1.2) },
      { art: "bauwerk", punkte: rect(-1, 16.85, 33, 19) },
      { art: "bauwerk", punkte: rect(-1, 1.2, H(292, 0)[0], 9.66) },
      { art: "bauwerk", punkte: rect(-1, 10.78, H(292, 0)[0], 16.85) },
      { art: "bauwerk", punkte: rect(H(1920, 0)[0], 1.2, 33, 9.66) },
      { art: "bauwerk", punkte: rect(H(1920, 0)[0], 10.78, 33, 16.85) },
      { art: "bauwerk", punkte: rect(H(778, 0)[0], H(0, 222)[1], H(866, 0)[0], H(0, 816)[1]) },
      { art: "bauwerk", punkte: rect(H(1062, 0)[0], H(0, 222)[1], H(1151, 0)[0], H(0, 914)[1]) },
      { art: "bauwerk", punkte: rect(H(1344, 0)[0], H(0, 222)[1], H(1432, 0)[0], H(0, 816)[1]) },
    ],
    hindernisse: [
      { typ: "steinbank", name: "Steinbank", preis: [250, 400], radius: 0.66, anzahl: 2, orte: [H(542, 590), H(1668, 590)] },
      { typ: "blumenkuebel", name: "Blumenkübel", preis: [150, 200], radius: 0.56, anzahl: 2, orte: [H(686, 560), H(1524, 560)] },
      { typ: "buchskugel", name: "Buchskugel", preis: [100, 150], radius: 0.78, anzahl: 4, orte: [H(380, 160), H(1833, 160), H(380, 1000), H(1833, 1000)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 94, skala: "G-Dur", akkorde: ["G", "Em", "C", "D"], instrumente: ["cembalo", "floete", "zupf", "glockenspiel"], stimmung: "höfisch, sonnig" },
  },
];

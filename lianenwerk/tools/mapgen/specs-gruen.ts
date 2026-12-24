// Karten im neuen Look, Gruppe „gruen“. Wasser und Grün: Bachlauf, Regenwald, Lagune, Mangroven.
import type { MapSpec } from "./lib";
import { bach, blob, glatt, rect } from "./shapes";

export const SPECS_GRUEN: MapSpec[] = [
  // ---------------------------------------------------------------- M03
  {
    id: "M03", fassung: 2, name: "Bachlauf", thema: "Wiese + Bach", stil: "bach", schwierigkeit: "anfaenger", level: 2,
    beschreibung: "Ein blauer Bach plätschert über die Wiese und füllt in der Mitte einen Teich. Der Steinweg kreist darum und überquert ihn dreimal auf Holzbrücken.",
    rankaSatz: "Im Teich stehen meine Boots-Freunde. Wasser-Türme sind hier Gold wert!",
    besonderheit: "Teich und Bach gehören den Wasser-Türmen (Affen-U-Boot, Freibeuteraffe, Meeraffe). Über die drei Brücken führt nur der Weg der Ballons.",
    palette: { boden: "#8FCB2C", bodenDunkel: "#5B9A1E", moos: "#B9E04A", weg: "#C4C4B6", wegRand: "#6B6257", akzent: "#F59A23", erde: "#7A6248", wasser: "#2FA8E8", wasserTief: "#1668B8", holz: "#A2622F" },
    herzbaum: [4.2, 10.7],
    wege: [
      { id: "w1", ueberWasser: { art: "bruecke" }, punkte: [[5.6, -1.2], [5.6, 1.4], [6.9, 3.7], [9.6, 3.9], [12.4, 2.6], [16, 1.9], [20.4, 2.1], [24.4, 3.9], [26.6, 7.4], [26.6, 11.2], [25, 14], [21.6, 15.7], [16.6, 16.3], [11.4, 16], [8.5, 15], [8.3, 13.7], [10.4, 13.3], [14.2, 13.8], [18, 13.6], [21, 12], [22.9, 9.4], [22.6, 6.7], [20.2, 4.8], [16.8, 4.4], [14.2, 5], [14, 6.4], [16.6, 6.9], [18.9, 8], [18.6, 10], [16.4, 11.1], [12.8, 11.1], [8.8, 10.5], [4.2, 10.7]] },
    ],
    wasser: [bach([[1.4, -1.4, 2.1], [2, 1.4, 1.9], [3.3, 4.2, 1.8], [5.9, 6.3, 1.8], [8.7, 7.3, 2.3], [11.7, 8.3, 3.7], [14.3, 9, 2.9], [16.8, 9, 1.9], [19, 9.6, 1.6], [22, 11.3, 1.6], [25.6, 13.4, 1.7], [28.6, 15.5, 1.9], [31.4, 18, 2.1], [33, 19.6, 2.2]], 2)],
    sperrflaechen: [
      { art: "dickicht", punkte: [[7.4, -1], [8.2, 0.8], [10.6, 1.2], [12.4, 0.2], [13, -1]] },
      { art: "dickicht", punkte: [[-1, 1.6], [0.4, 3.4], [1.2, 5.6], [2.4, 7.4], [1.2, 9], [-1, 9.6]] },
      { art: "dickicht", punkte: [[-1, 13.8], [1.6, 13.6], [3.6, 14.6], [5, 16.4], [6, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[27, -1], [27.6, 1.2], [29.4, 3], [29.8, 5.6], [30.8, 8], [33, 8.6], [33, -1]] },
    ],
    hindernisse: [
      { typ: "moosstein", name: "Bachstein", preis: [200, 400], radius: 0.55, anzahl: 4 },
      { typ: "stamm", name: "Umgestürzter Stamm", preis: [150, 150], radius: 0.65, anzahl: 3 },
    ],
    stark: 3,
    deko: [],
    effekte: [],
    musik: { bpm: 104, skala: "D-Dorisch", akkorde: ["Dm", "G", "Dm", "C"], instrumente: ["floete", "kalimba", "holzblock", "bongo"], stimmung: "abenteuerlich, fließend" },
  },
  // ---------------------------------------------------------------- M05
  {
    id: "M05", fassung: 2, name: "Regenwald-Terrassen", thema: "Dschungel", stil: "dschungel", schwierigkeit: "mittel", level: 6,
    beschreibung: "Drei Terrassenebenen im Nebelwald. Zwei Wege kommen von oben und kreuzen sich einmal auf einer Überführung.",
    rankaSatz: "Wenn es regnet, rutschen die Ballons. Und Feuer geht aus, denk dran!",
    besonderheit: "Regen: Alle 90 s regnet es 12 s lang. Ballons sind dann 5 % langsamer, Brennen erlischt sofort.",
    palette: { boden: "#1B7F4C", bodenDunkel: "#0F5C37", moos: "#4FA84A", weg: "#CDB48A", wegRand: "#8E7550", akzent: "#B072E8", erde: "#7A5A3A", nebel: "#EAF4F0" },
    herzbaum: [16, 14.4],
    wege: [
      { id: "w1", abschnitte: [{ von: [25.6, 5.2], bis: [26.9, 8.6], art: "bruecke" }], punkte: [[-1.2, 2.9], [4.5, 2.9], [8, 4.4], [11.5, 3.3], [15.5, 2.8], [19.5, 3.3], [23, 3.5], [25.6, 5.2], [26.9, 8.6], [27.4, 11.8], [25.6, 14.4], [21.5, 15.4], [16, 14.4]] },
      { id: "w2", punkte: [[33.2, 6.8], [28.5, 6.9], [24.5, 7.6], [21, 7.3], [17.5, 8.6], [13.5, 7.8], [10, 8], [6.8, 8.8], [4.6, 11.2], [5.4, 14], [9.5, 15.3], [16, 14.4]] },
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: [[27.8, -1], [27.6, 2.4], [28.4, 4.6], [30.4, 5.3], [33, 5.2], [33, -1]] },
      { art: "dickicht", punkte: [[-1, -1], [5.4, -1], [4.4, 0.6], [2, 1.2], [-1, 1.4]] },
      { art: "dickicht", punkte: [[-1, 11.8], [1.2, 12.4], [2.2, 14.6], [3.8, 16.4], [6.6, 17.4], [7.4, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 9.2], [30.8, 9.8], [30, 12.6], [28.4, 15.6], [26, 17.2], [25, 19], [33, 19]] },
    ],
    dekoFix: [
      { typ: "wasserfall", position: [30.2, 2.6], groesse: 5, kollision: false },
      { typ: "palme", position: [2.3, 6.8], groesse: 2.1, kollision: true, variante: 0 }, { typ: "palme", position: [9.4, 12.2], groesse: 2.2, kollision: true, variante: 1 }, { typ: "palme", position: [23.6, 12.2], groesse: 2.1, kollision: true, variante: 5 },
    ],
    hindernisse: [
      { typ: "wurzelknoten", name: "Wurzelknoten", preis: [500, 700], radius: 0.85, anzahl: 2 },
      { typ: "fels", name: "Nebelfels", preis: [300, 450], radius: 0.75, anzahl: 3 },
      { typ: "stumpf", name: "Baumstumpf", preis: [150, 250], radius: 0.6, anzahl: 3 },
    ],
    stark: 3,
    deko: [],
    effekte: [{ typ: "regen", zyklus: 90, dauer: 12, warnung: 3, tempo: -0.05 }],
    musik: { bpm: 112, skala: "E-Moll natürlich", akkorde: ["Em", "C", "D", "Bm"], instrumente: ["kalimba", "regenrauschen", "pad", "bass"], stimmung: "verhangen, warm" },
  },
  // ---------------------------------------------------------------- M06
  {
    id: "M06", fassung: 2, name: "Algen-Lagune", thema: "Lagune", stil: "lagune", schwierigkeit: "mittel", level: 8,
    beschreibung: "Eine türkise Lagune mit Inselchen und Stegen. Der Weg läuft über Holzstege durch das Wasser und teilt sich an einer Insel.",
    rankaSatz: "Die Strömung schiebt die Ballons über die Stege. Bau auf den Inseln!",
    besonderheit: "Strömung: Auf den Stegen sind Ballons 10 % schneller. Bunte Pfeile zeigen die Strömung. Eine Weiche teilt den Weg.",
    palette: { boden: "#E8D9A8", bodenDunkel: "#CDB97E", moos: "#9BD36A", weg: "#C79B5C", wegRand: "#8B5A2B", akzent: "#FF8A7A", erde: "#C9A56B", wasser: "#19D3C5", wasserTief: "#3DA9FC", holz: "#B07A45" },
    herzbaum: [5.4, 13.6],
    wege: [
      { id: "w1", ueberWasser: { art: "steg", tempo: 0.1 }, weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 4], [3.5, 4.2], [6.6, 5.6], [9, 7.6], [11, 8], [12.6, 10.6], [15.6, 11.6], [18.6, 10.6], [20, 8], [22.6, 6.4], [25.6, 6.6], [27.2, 8.8], [26.6, 11.8], [24, 13.6], [19.5, 14.4], [14.5, 14.6], [10, 14.3], [5.4, 13.6]] },
      { id: "w2", ueberWasser: { art: "steg", tempo: 0.1 }, muendetIn: { weg: "w1" }, punkte: [[11, 8], [12.6, 5.4], [15.6, 4.4], [18.6, 5.4], [20, 8]] },
    ],
    wasser: [
      glatt([[5.4, 1.1], [10, 0.5], [16, 0.9], [23, 0.4], [29.2, 1.3], [31.2, 4.6], [30.4, 9], [31.2, 13], [29.6, 16.7], [24, 17.6], [17, 17], [10.5, 17.5], [7.5, 16], [7.4, 13], [5.1, 10.2], [5.5, 6]], 3),
      glatt(blob(15.6, 8, 2.75, 2.35, 9, 2, 0.12), 2), glatt(blob(22.8, 10.3, 2.5, 1.85, 9, 4, 0.12), 2), glatt(blob(9.5, 11.3, 1.55, 1.25, 8, 1, 0.12), 2), glatt(blob(28.2, 3.7, 1.6, 1.25, 8, 6, 0.12), 2),
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(0.6, 7.4, 4.1, 10.7) },
      { art: "bauwerk", punkte: rect(21.2, 1.3, 25.4, 4.5) },
      { art: "dickicht", punkte: [[-1, -1], [5.4, -1], [4, 0.8], [2.2, 1.8], [-1, 2.2]] },
      { art: "dickicht", punkte: [[-1, 15.4], [1.4, 15.9], [3, 17.2], [3.8, 19], [-1, 19]] },
    ],
    dekoFix: [{ typ: "strandhuette", position: [2.35, 9.1], groesse: 3.4, kollision: false }, { typ: "wrack", position: [23.3, 2.9], groesse: 4, kollision: false }, { typ: "palme", position: [28.3, 3.9], groesse: 2, kollision: true, variante: 1 }, { typ: "palme", position: [22, 10.8], groesse: 1.9, kollision: true, variante: 3 }],
    hindernisse: [
      { typ: "muschelfels", name: "Muschelfels", preis: [450, 600], radius: 0.75, anzahl: 2 },
      { typ: "algenklumpen", name: "Algenklumpen", preis: [150, 250], radius: 0.65, anzahl: 2 },
      { typ: "tonne", name: "Treibtonne", preis: [200, 300], radius: 0.55, anzahl: 2 },
    ],
    stark: 2,
    deko: [],
    effekte: [],
    musik: { bpm: 98, skala: "F-Lydisch", akkorde: ["F", "G", "Am", "Bb"], instrumente: ["steeldrum", "vibraphon", "bass", "shaker"], stimmung: "sonnig, schwebend" },
  },
  // ---------------------------------------------------------------- M15
  {
    id: "M15", fassung: 2, name: "Mangroven-Delta", thema: "Dschungel + Wasser", stil: "mangrove", schwierigkeit: "fortgeschritten", level: 33,
    beschreibung: "Ein Delta mit drei Wasserarmen und einem Mangrovenwald auf Stelzen. Drei Wege kommen über Stege aus dem Wald.",
    rankaSatz: "Bei Flut waten die Ballons über die Stege. Genau dann zuschlagen!",
    besonderheit: "Gezeiten: Alle 60 s steigt das Wasser (12 s Wechsel). Bei Flut stehen die Stege 20 s unter Wasser und Ballons darauf sind 20 % langsamer. Flieger stört das nicht.",
    palette: { boden: "#5FA866", bodenDunkel: "#1B7F4C", moos: "#8BD450", weg: "#B98A5A", wegRand: "#7A4F2A", akzent: "#FF9E7A", erde: "#A9714B", wasser: "#3DA9FC", wasserTief: "#1F6FB8", holz: "#8B5A2B", abend: "#FFB38A" },
    herzbaum: [28, 9.6],
    wege: [
      { id: "w1", ueberWasser: { art: "steg" }, weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 4], [3.2, 4], [6.4, 4.6], [9.4, 3.8], [12.4, 4.6], [14.2, 7], [16.4, 8.6], [19.4, 8.6], [21.8, 8.2], [24.6, 7.4], [26.6, 5], [29.2, 5.6], [29.8, 8.2], [28, 9.6]] },
      { id: "w2", ueberWasser: { art: "steg" }, muendetIn: { weg: "w1" }, punkte: [[12.4, 4.6], [15.6, 3.4], [19, 3.6], [22, 4.6], [24.6, 7.4]] },
      { id: "w3", ueberWasser: { art: "steg" }, muendetIn: { weg: "w1" }, weichen: [{ ziele: ["w3", "w4"] }], punkte: [[-1.2, 14], [3.2, 14.2], [6.4, 13.4], [9.4, 14.4], [12.2, 13.6], [14, 11.4], [16.4, 8.6]] },
      { id: "w4", ueberWasser: { art: "steg" }, muendetIn: { weg: "w5" }, punkte: [[9.4, 14.4], [12, 16], [16.8, 14.6]] },
      { id: "w5", ueberWasser: { art: "steg" }, muendetIn: { weg: "w3" }, punkte: [[29.4, 19.2], [28.8, 16.2], [25.8, 15], [22.6, 15.6], [19.4, 15.8], [16.8, 14.6], [15.6, 12.6], [14, 11.4]] },
    ],
    wasser: [
      glatt([[5.01, -0.75], [4.81, 0.92], [4.93, 2.65], [5.16, 4.35], [5.35, 6.01], [5.56, 7.63], [5.86, 9.13], [6.11, 10.59], [6.07, 12.09], [5.71, 13.63], [5.32, 15.22], [5.19, 16.92], [5.3, 18.59], [7.31, 18.64], [7.55, 17.1], [7.69, 15.57], [7.77, 13.95], [8.11, 12.3], [8.36, 10.59], [8.11, 8.86], [7.71, 7.22], [7.54, 5.58], [7.33, 4.04], [7, 2.57], [7.01, 1.08], [7.4, -0.45]], 1),
      glatt([[12.28, -0.55], [12.52, 1.11], [12.91, 2.77], [13.12, 4.35], [13.09, 5.83], [12.99, 7.24], [12.82, 8.76], [12.48, 10.38], [12.07, 12.07], [11.86, 13.84], [12.09, 15.57], [12.56, 17.17], [12.85, 18.75], [14.88, 18.45], [14.53, 16.84], [14.4, 15.22], [14.29, 13.74], [14.15, 12.3], [14.41, 10.81], [15.01, 9.28], [15.34, 7.57], [15.27, 5.81], [15.21, 4.07], [15.07, 2.39], [14.69, 0.87], [14.47, -0.67]], 1),
      glatt([[20.53, -0.38], [20.99, 1.18], [21.22, 2.73], [21.22, 4.25], [21.18, 5.74], [21.17, 7.26], [21.05, 8.86], [20.74, 10.48], [20.42, 12.15], [20.39, 13.86], [20.7, 15.55], [21.07, 17.18], [21.29, 18.81], [23.53, 18.36], [23.16, 16.79], [22.72, 15.28], [22.67, 13.77], [22.85, 12.28], [22.86, 10.74], [22.97, 9.14], [23.38, 7.53], [23.62, 5.84], [23.42, 4.14], [23.22, 2.45], [23.13, 0.78], [22.78, -0.83]], 1),
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(8.7, 7.1, 12, 10.5) },
      { art: "dickicht", punkte: [[-1, -1], [4.8, -1], [3.8, 1], [1.6, 1.9], [-1, 2.2]] },
      { art: "dickicht", punkte: [[-1, 16], [2, 16.2], [4.4, 17.4], [5, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[23.8, -1], [25.6, 1], [28, 1.8], [30, 3.2], [33, 3.6], [33, -1]] },
      { art: "dickicht", punkte: [[33, 11.6], [31, 12], [30.6, 14.6], [31.2, 17], [31.4, 19], [33, 19]] },
    ],
    dekoFix: [{ typ: "stelzenhaus", position: [10.35, 8.8], groesse: 3.4, kollision: false }, { typ: "mangrovenbaum", position: [3.2, 9.6], groesse: 2.2, kollision: true, variante: 0 }, { typ: "mangrovenbaum", position: [18.6, 1.7], groesse: 2, kollision: true, variante: 2 }, { typ: "mangrovenbaum", position: [25.4, 12.4], groesse: 2.2, kollision: true, variante: 4 }],
    hindernisse: [
      { typ: "boot", name: "Gestrandetes Boot", preis: [1000, 1200], radius: 0.85, anzahl: 2 },
      { typ: "wurzelgeflecht", name: "Wurzelgeflecht", preis: [400, 650], radius: 0.7, anzahl: 4 },
      { typ: "netz", name: "Fischernetz", preis: [200, 300], radius: 0.6, anzahl: 4 },
    ],
    stark: 2,
    deko: [],
    effekte: [{ typ: "gezeiten", zyklus: 60, wechsel: 12, flut: 20, tempo: -0.2 }],
    musik: { bpm: 100, skala: "G-Dur", akkorde: ["G", "Em", "Am", "D"], instrumente: ["steeldrum", "kalimba", "bassmarimba", "bongo"], stimmung: "sommerlich" },
  },
];

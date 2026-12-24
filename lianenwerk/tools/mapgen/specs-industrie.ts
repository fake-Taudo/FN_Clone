// Karten im neuen Look, Gruppe „industrie“. Grauwerk: Vulkanwerk, Zahnradstadt, Schrottfriedhof, Hauptwerk.
import type { MapSpec } from "./lib";
import { bach, band, blob, glatt, rect, strasse, wave } from "./shapes";

export const SPECS_INDUSTRIE: MapSpec[] = [
  // ---------------------------------------------------------------- M08
  {
    id: "M08", fassung: 2, name: "Vulkanwerk", thema: "Vulkan", stil: "vulkan", schwierigkeit: "fortgeschritten", level: 13,
    beschreibung: "Eine Grauwerk-Füllstation im Krater eines Vulkans: Lava, Stahlstege und heiße Gasleitungen. Zwei Wege treffen sich vor dem Lavakanal.",
    rankaSatz: "Wenn die Warnlampe blinkt, fließt gleich Lava über den Steg. Heiß, heiß, heiß!",
    besonderheit: "Lavafluss: Alle 60 s fließt 8 s lang Lava über den markierten Wegabschnitt (Warnung 3 s vorher). Ballons darauf erleiden alle 0,5 s 1 Hitzeschaden, Hitze-Immune nicht. Lavabecken sind unbebaubar.",
    palette: { boden: "#3B3D52", bodenDunkel: "#2B2D42", moos: "#5A5C72", weg: "#8D99AE", wegRand: "#5C6B8A", akzent: "#FF6B35", erde: "#4A3A3A", lava: "#FF6B35", glut: "#FFC93C", rauch: "#9AA0AD" },
    herzbaum: [22, 14.4],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], abschnitte: [{ von: [14.8, 13.2], bis: [16.4, 7.4], art: "lava" }], punkte: [[-1.2, 6.2], [4, 6.4], [7.4, 8], [8.6, 11], [11.2, 13], [14.8, 13.2], [16.6, 10.6], [16.4, 7.4], [14.2, 4.6], [16.6, 2.8], [21, 3], [23.6, 5.6], [26.4, 7], [28.4, 9.8], [27.6, 13], [25, 14.8], [22, 14.4]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[16.4, 7.4], [19.6, 8.8], [22.8, 8.6], [23.6, 5.6]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[6.6, 19.2], [7.6, 16.2], [11.6, 15.8], [15.4, 15.6], [17.8, 13.6], [16.6, 10.6]] },
    ],
    sperrflaechen: [
      { art: "lava", punkte: [[6.2, 13.2], [5.44, 13.85], [4.88, 14.37], [4.02, 14.55], [3.07, 14.88], [1.88, 14.77], [1.9, 13.79], [1.8, 13.2], [1.48, 12.46], [2.14, 11.87], [3.04, 11.43], [4.05, 11.76], [4.62, 12.27], [5.87, 12.41]] },
      { art: "lava", punkte: [[11.08, 2.4], [10.69, 2.89], [10.04, 3.3], [9, 3.81], [8.05, 3.22], [7.34, 2.88], [6.68, 2.4], [6.88, 1.79], [7.84, 1.4], [9, 1.61], [10.25, 1.32], [11.15, 1.78]] },
      { art: "lava", punkte: [[22.47, 11.6], [22.5, 12.15], [22.15, 12.81], [21.2, 12.51], [20.51, 12.48], [19.87, 12.16], [19.47, 11.6], [19.9, 11.05], [20.65, 10.9], [21.2, 10.31], [22.01, 10.57], [22.47, 11.06]] },
      { art: "lava", punkte: [[30.31, 2.6], [30.3, 3.21], [29.25, 3.3], [28.6, 3.55], [27.8, 3.47], [26.95, 3.2], [27.11, 2.6], [27.53, 2.21], [27.65, 1.57], [28.6, 1.55], [29.4, 1.74], [29.72, 2.2]] },
    ],
    hindernisse: [
      { typ: "rohr", name: "Rohrbündel", preis: [800, 1000], radius: 0.85, anzahl: 2 },
      { typ: "stahlfass", name: "Stahlfass", preis: [400, 600], radius: 0.6, anzahl: 3 },
      { typ: "schlacke", name: "Schlackehaufen", preis: [250, 400], radius: 0.7, anzahl: 3 },
    ],
    stark: 3,
    deko: [],
    effekte: [{ typ: "lavafluss", zyklus: 60, dauer: 8, warnung: 3, schaden: 1, intervall: 0.5 }],
    musik: { bpm: 124, skala: "C-Phrygisch", akkorde: ["Cm", "Db", "Bb", "Cm"], instrumente: ["brummen", "industrie-perkussion", "metall"], stimmung: "bedrohlich, aber spielerisch" },
  },
  // ---------------------------------------------------------------- M10
  {
    id: "M10", fassung: 2, name: "Zahnradstadt", thema: "Industrie", stil: "zahnrad", schwierigkeit: "fortgeschritten", level: 18,
    beschreibung: "Eine Stadt aus riesigen Zahnrädern, Förderbändern und Dampfrohren. Grauwerks Ballons treiben auf den Förderbändern durch die Gassen.",
    rankaSatz: "Grüne Pfeile machen die Ballons schneller, rote bremsen sie. Bau an die roten!",
    besonderheit: "Förderbänder: Auf Abschnitten mit grünen Pfeilen sind Ballons 30 % schneller, auf roten 30 % langsamer. Zwei Eingänge, eine Weiche.",
    palette: { boden: "#7C8AA6", bodenDunkel: "#5C6B8A", moos: "#9AA6BE", weg: "#C9CED8", wegRand: "#4A5670", akzent: "#F2C14E", erde: "#6B5A4A", messing: "#F2C14E", kupfer: "#E0863C", dampf: "#F4F6FA" },
    herzbaum: [18.6, 14.6],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], abschnitte: [{ von: [0.2, 4.4], bis: [5, 4.4], art: "laufband", tempo: 0.3 }, { von: [14.6, 12.4], bis: [18, 11.8], art: "laufband", tempo: -0.3 }, { von: [20.6, 3.2], bis: [24.6, 3], art: "laufband", tempo: 0.3 }, { von: [28.6, 12.4], bis: [26, 14.8], art: "laufband", tempo: -0.3 }], punkte: [[-1.2, 4.4], [5, 4.4], [9.4, 4.2], [12.6, 3.2], [15.2, 4.8], [14, 7.6], [10.8, 8.4], [11.2, 11.2], [14.6, 12.4], [18, 11.8], [19.6, 9], [18.6, 5.8], [20.6, 3.2], [24.6, 3], [27.4, 5.4], [29, 8.6], [28.6, 12.4], [26, 14.8], [22, 15], [18.6, 14.6]] },
      { id: "w2", muendetIn: { weg: "w1" }, abschnitte: [{ von: [21, 9.6], bis: [25, 9], art: "laufband", tempo: -0.3 }], punkte: [[19.6, 9], [22.6, 9.8], [25.6, 9], [27.4, 5.4]] },
      { id: "w3", muendetIn: { weg: "w1" }, abschnitte: [{ von: [4.8, 17], bis: [7.6, 14.4], art: "laufband", tempo: 0.3 }], punkte: [[4.6, 19.2], [5, 16], [7.6, 14.4], [11.2, 11.2]] },
    ],
    sperrflaechen: [
    ],
    hindernisse: [
      { typ: "zahnrad", name: "Riesenzahnrad", preis: [1000, 1200], radius: 0.9, anzahl: 2 },
      { typ: "kessel", name: "Dampfkessel", preis: [500, 800], radius: 0.8, anzahl: 3 },
      { typ: "kiste", name: "Frachtkiste", preis: [300, 450], radius: 0.6, anzahl: 4 },
    ],
    stark: 3,
    deko: [],
    effekte: [],
    musik: { bpm: 120, skala: "G-Mixolydisch", akkorde: ["G", "F", "C", "G"], instrumente: ["ticken", "marimba", "pizzikato", "zahnradklick"], stimmung: "maschinell, fröhlich" },
  },
  // ---------------------------------------------------------------- M17
  {
    id: "M17", fassung: 2, name: "Schrottfriedhof", thema: "Schrott", stil: "schrott", schwierigkeit: "experte", level: 39,
    beschreibung: "Hier landen abgestürzte Ballons: Fetzen, Gondeln und verbogene Ankermasten. Viel Gerümpel, wenig Platz, und mittendrin ein alter Magnetkran.",
    rankaSatz: "Die besten Plätze liegen unter teurem Schrott. Zieht der Kran, staut sich alles!",
    besonderheit: "Magnetkran: Alle 70 s zieht der Kran 8 s lang alle Ballons in Radius 2 um 1,5 Zellen zurück (Warnung 3 s vorher, Bosse nur halb so weit). 4 teure Fetzenhaufen blockieren die besten Bauplätze.",
    palette: { boden: "#5A4E4A", bodenDunkel: "#2B2D42", moos: "#7A6A5E", weg: "#8D99AE", wegRand: "#4A5266", akzent: "#F2C14E", erde: "#3D3533", rost: "#C8553D", stahl: "#8D99AE", oel: "#2B2D42" },
    herzbaum: [16, 9.4],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 3.4], [3.4, 3.4], [5.6, 4.8], [5, 7.6], [2.8, 9], [2.8, 11.8], [4.6, 14], [7.6, 14.2], [9.2, 11.8], [8.6, 8.8], [9.4, 5.6], [11.6, 3.6], [14.2, 4.2], [14.6, 6.8], [12.8, 9], [13.4, 11.6], [15.6, 12.4], [16, 9.4]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[2.8, 9], [6.2, 10.4], [9.2, 11.8]] },
      { id: "w3", punkte: [[33.2, 14.6], [28.6, 14.6], [26.4, 13.2], [27, 10.4], [29.2, 9], [29.2, 6.2], [27.4, 4], [24.4, 3.8], [22.6, 6.4], [23.4, 9.4], [22.6, 12.4], [20.4, 14.4], [17.8, 14], [17.6, 11.4], [16, 9.4]] },
    ],
    sperrflaechen: [
    ],
    hindernisse: [
      { typ: "schrottberg", name: "Fetzenhaufen", preis: [1200, 2500], radius: 0.9, anzahl: 4 },
      { typ: "motorblock", name: "Propellermotor", preis: [500, 800], radius: 0.7, anzahl: 4 },
      { typ: "reifen", name: "Ballastsäcke", preis: [250, 400], radius: 0.6, anzahl: 3 },
      { typ: "oelfass", name: "Gasfass", preis: [150, 200], radius: 0.55, anzahl: 3 },
    ],
    stark: 4,
    deko: [],
    effekte: [{ typ: "magnetkran", zyklus: 70, dauer: 8, warnung: 3, position: [11.2, 8.6], radius: 2, zurueck: 1.5 }],
    musik: { bpm: 126, skala: "H-Moll", akkorde: ["Bm", "G", "A", "Bm"], instrumente: ["metallschlag", "bass", "schrott-hihat"], stimmung: "dreckig, aber nicht düster" },
  },
  // ---------------------------------------------------------------- M20
  {
    id: "M20", fassung: 2, name: "Das Grauwerk-Hauptwerk", thema: "Finale", stil: "hauptwerk", schwierigkeit: "experte", level: 48,
    beschreibung: "Die Ballonwerft von Grauwerk: Füllhallen, Gasleitungen, Ankermasten und rote Warnlichter. Hier startet die größte Flotte.",
    rankaSatz: "Das Hauptwerk! Wird ein Boss wütend, heulen die Sirenen. Gemeinsam schaffen wir das!",
    besonderheit: "Förderbänder: markierte Abschnitte machen Ballons 30 % schneller oder langsamer. Ein Portalpaar wirft Ballons quer durch die Halle. Alarm: Bei jedem Boss-Phasenwechsel sind alle Ballons 6 s lang 10 % schneller.",
    palette: { boden: "#5E6678", bodenDunkel: "#3B4152", moos: "#6E778A", weg: "#8D99AE", wegRand: "#4A5266", akzent: "#FF4D4F", erde: "#343A4A", alarm: "#FF4D4F", messing: "#F2C14E", neon: "#19D3C5" },
    herzbaum: [16.4, 9.4],
    wege: [
      { id: "w1", muendetIn: { weg: "w2", portal: true }, weichen: [{ ziele: ["w1", "w6"] }], abschnitte: [{ von: [0, 3.4], bis: [4.6, 3.4], art: "laufband", tempo: 0.3 }], punkte: [[-1.2, 3.4], [4.6, 3.4], [8.6, 3.6], [11.4, 5.2], [10.6, 8], [7.4, 8.6], [4.6, 9.6], [3.4, 12.2], [5.4, 14.4], [8.6, 14.2]] },
      { id: "w6", muendetIn: { weg: "w5" }, punkte: [[10.6, 8], [12.8, 10.4], [13.2, 13.4], [12.4, 16.6]] },
      { id: "w2", abschnitte: [{ von: [23.6, 9.6], bis: [21, 11.2], art: "laufband", tempo: -0.3 }], punkte: [[27.4, 15.4], [28.6, 12.4], [26.8, 10], [23.6, 9.6], [21, 11.2], [18.6, 10.6], [16.4, 9.4]] },
      { id: "w3", weichen: [{ ziele: ["w3", "w4"] }], abschnitte: [{ von: [23.4, 3.4], bis: [26.6, 3.4], art: "laufband", tempo: 0.3 }], punkte: [[14, -1.2], [14.2, 2.2], [17.2, 3.2], [20.4, 2.6], [23.4, 3.4], [26.6, 3.4], [28.6, 5.6], [27.4, 7.8], [24, 7], [21, 6.2], [18.6, 7.4], [16.4, 9.4]] },
      { id: "w4", muendetIn: { weg: "w2" }, punkte: [[28.6, 5.6], [29.8, 8.6], [28.6, 12.4]] },
      { id: "w5", muendetIn: { weg: "w2" }, abschnitte: [{ von: [15.6, 16], bis: [20.6, 16.4], art: "laufband", tempo: -0.3 }], punkte: [[12, 19.2], [12.4, 16.6], [15.6, 16], [20.6, 16.4], [23.8, 15.8], [25, 13.2], [26.8, 10]] },
    ],
    sperrflaechen: [
    ],
    hindernisse: [
      { typ: "tresor", name: "Grauwerk-Tresor", preis: [2000, 2500], radius: 0.9, anzahl: 2 },
      { typ: "maschinenblock", name: "Gasbehälter", preis: [900, 1400], radius: 0.85, anzahl: 4 },
      { typ: "rohr", name: "Rohrbündel", preis: [500, 800], radius: 0.7, anzahl: 4 },
      { typ: "kiste", name: "Ersatzteilkiste", preis: [400, 450], radius: 0.6, anzahl: 4 },
    ],
    stark: 3,
    deko: [],
    effekte: [{ typ: "alarm", dauer: 6, tempo: 0.1 }],
    musik: { bpm: 132, skala: "E-Moll (harmonisch)", akkorde: ["Em", "C", "D", "B7"], instrumente: ["synthbass", "marimba", "metallperkussion", "pad"], stimmung: "treibend, heroisch" },
  },
];

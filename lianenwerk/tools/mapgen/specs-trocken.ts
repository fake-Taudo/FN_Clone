// Karten im neuen Look, Gruppe „trocken“. Sand, Stein, Schnee: Wüstenstraße, Tempel, Schneegipfel, Sturmklippen.
import type { MapSpec } from "./lib";
import { blob, glatt, rect } from "./shapes";

export const SPECS_TROCKEN: MapSpec[] = [
  // ---------------------------------------------------------------- M12
  {
    id: "M12", fassung: 2, name: "Wüstenstraße", thema: "Wüste", stil: "wueste", schwierigkeit: "fortgeschritten", level: 24,
    beschreibung: "Eine alte Landstraße führt über einen Hügel und in weitem Bogen um das Wasserloch. Am Rand versinkt ein Luftschiff von Grauwerk im Sand.",
    rankaSatz: "Im Treibsand stecken die Ballons fest. Und bei Hitze machen meine Affen Pause!",
    besonderheit: "Treibsand: Auf 3 Abschnitten ist die Straße verweht, dort sind Ballons 30 % langsamer. Hitzewelle: Alle 80 s feuern alle Türme 8 s lang 10 % langsamer (Warnung vorher). Zwei Wasserlöcher für Wasser-Türme.",
    palette: { boden: "#E8C98F", bodenDunkel: "#D2A86A", moos: "#F3DCA6", weg: "#F6E2B4", wegRand: "#C08A4E", akzent: "#D9703C", erde: "#B07A45", wasser: "#3DA9FC", wasserTief: "#1F78C8", himmel: "#FFE8B0" },
    herzbaum: [15.4, 3.9],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], abschnitte: [{ von: [7, 4.3], bis: [11, 4.4], art: "treibsand", tempo: -0.3 }, { von: [18.4, 13.8], bis: [22, 14.8], art: "treibsand", tempo: -0.3 }, { von: [27.4, 3.7], bis: [23.8, 3], art: "treibsand", tempo: -0.3 }], punkte: [[-1.2, 9.4], [3.4, 9.4], [5.3, 8.6], [5.8, 6.2], [7, 4.3], [9, 3.7], [11, 4.4], [11.8, 6.6], [12.4, 8.7], [14, 9.5], [16.2, 9.7], [17.4, 11.4], [18.4, 13.8], [20.2, 14.8], [22, 14.8], [23.8, 13.8], [24.7, 11.6], [25.1, 9.4], [27.4, 8.5], [28.6, 6.2], [27.4, 3.7], [23.8, 3], [20.4, 3.6], [17.8, 4.3], [15.4, 3.9]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[16.2, 9.7], [18.8, 8.5], [22, 8.4], [25.1, 9.4]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[7.8, 19.2], [8, 16.2], [9.2, 13.4], [11.6, 11.2], [14, 9.5]] },
    ],
    wasser: [glatt(blob(21.1, 11.7, 2.5, 1.85, 12)), glatt(blob(5.3, 12.7, 2.4, 1.6, 7))],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(26.2, 11.4, 31.8, 15.6) },
      { art: "dickicht", punkte: [[-1, -1], [5.4, -1], [4.6, 1.2], [3, 3], [1.4, 4.4], [-1, 5]] },
      { art: "dickicht", punkte: [[-1, 16.4], [2.4, 16.6], [4.6, 17.6], [5, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[11.8, 19], [12.6, 17], [15.6, 16.5], [18.4, 17.3], [19, 19]] },
      { art: "dickicht", punkte: [[30, -1], [30.4, 1], [31.4, 2.6], [33, 3], [33, -1]] },
    ],
    dekoFix: [{ typ: "luftschiffwrack", position: [28.7, 13.6], groesse: 5.4, kollision: false }],
    hindernisse: [
      { typ: "wrack", name: "Wüstenwrack", preis: [800, 1000], radius: 0.85, anzahl: 2 },
      { typ: "sandstein", name: "Sandsteinblock", preis: [400, 600], radius: 0.75, anzahl: 3 },
      { typ: "kaktus", name: "Kaktus", preis: [250, 300], radius: 0.55, anzahl: 3 },
    ],
    stark: 2,
    deko: [],
    effekte: [{ typ: "hitzewelle", zyklus: 80, dauer: 8, warnung: 3, rate: -0.1 }],
    musik: { bpm: 104, skala: "D-Phrygisch", akkorde: ["Dm", "Eb", "Dm", "A"], instrumente: ["oud", "darbuka", "floete"], stimmung: "warm, tänzerisch" },
  },
  // ---------------------------------------------------------------- M07
  {
    id: "M07", fassung: 2, name: "Tempel der Kabel", thema: "Ruine + Technik", stil: "tempel", schwierigkeit: "mittel", level: 10,
    beschreibung: "Eine uralte Tempelanlage, in die die Kolonie Kabel und Leuchtadern gelegt hat. Der Weg läuft einmal um den Tempel, zwei Weichen kürzen ab.",
    rankaSatz: "Stell Türme auf die türkisen Platten. Die alten Kabel geben ordentlich Saft!",
    besonderheit: "6 Leuchtplatten: Türme darauf feuern 10 % schneller. Zwei Weichen schicken jeden zweiten Ballon auf eine Abkürzung.",
    palette: { boden: "#7E8C78", bodenDunkel: "#5E6B5A", moos: "#7DBA5A", weg: "#B8BEC8", wegRand: "#8D99AE", akzent: "#19D3C5", erde: "#6B6455", gold: "#F2C14E", stein: "#8D99AE" },
    herzbaum: [16, 11.2],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }, { ziele: ["w1", "w3"] }], punkte: [[-1.2, 3.4], [5, 3], [12, 2.8], [19, 2.8], [23.6, 3], [27.4, 4], [28.8, 7.4], [28.8, 11], [27.4, 14], [23.6, 15], [17, 15.3], [10.6, 15], [6.2, 14.4], [4.2, 11.6], [4.4, 8], [6.8, 6.2], [10, 6.8], [12.4, 9], [14, 10.8], [16, 11.2]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[23.6, 3], [24.8, 6.6], [24.8, 11.4], [23.6, 15]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[10.6, 15], [11.2, 12.2], [12.4, 9]] },
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(12.7, 4, 19.3, 7.5) },
      { art: "dickicht", punkte: [[-1, -1], [4, -1], [2.8, 0.8], [1, 1.6], [-1, 1.8]] },
      { art: "dickicht", punkte: [[-1, 12.4], [1, 12.8], [2.2, 14.8], [4, 16.6], [6.4, 17.4], [7, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 13.4], [30.8, 14], [29.6, 16], [27, 17.2], [26.4, 19], [33, 19]] },
      { art: "dickicht", punkte: [[28.6, -1], [29.4, 1.4], [31, 3], [33, 3.6], [33, -1]] },
    ],
    dekoFix: [{ typ: "tempel", position: [16, 5.7], groesse: 5, kollision: false }],
    hindernisse: [
      { typ: "steinkopf", name: "Steinkopf", preis: [700, 900], radius: 0.85, anzahl: 2 },
      { typ: "saeule", name: "Umgestürzte Säule", preis: [350, 500], radius: 0.75, anzahl: 4 },
      { typ: "wurzelgeflecht", name: "Wurzelgeflecht", preis: [200, 300], radius: 0.65, anzahl: 4 },
    ],
    stark: 3,
    deko: [],
    platten: { art: "leuchtplatte", anzahl: 6, radius: 0.65 },
    effekte: [],
    musik: { bpm: 118, skala: "D-Moll harmonisch", akkorde: ["Dm", "Bb", "A", "Dm"], instrumente: ["synth-bass", "marimba", "taiko"], stimmung: "geheimnisvoll, treibend" },
  },
  // ---------------------------------------------------------------- M11
  {
    id: "M11", fassung: 2, name: "Schneegipfel-Observatorium", thema: "Gebirge", stil: "schnee", schwierigkeit: "fortgeschritten", level: 21,
    beschreibung: "Ein Observatorium auf einem verschneiten Gipfel mit Kuppeln, Teleskopen und Eisplatten. Der Weg schlängelt sich den Hang hinauf.",
    rankaSatz: "Auf dem Eis rutschen die Ballons schneller. Im Schneesturm sieht keiner weit!",
    besonderheit: "Eis: Auf glatten Abschnitten sind Ballons 15 % schneller. Schneesturm: Alle 70 s für 8 s sind Ballons 10 % langsamer, Türme haben 10 % weniger Reichweite.",
    palette: { boden: "#EAF4FF", bodenDunkel: "#B8D4F0", moos: "#FFFFFF", weg: "#C9D6E6", wegRand: "#8FA6C2", akzent: "#F2C14E", erde: "#6E7C99", eis: "#B8E1FF", nacht: "#1E2A4A" },
    herzbaum: [19.6, 14],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], abschnitte: [{ von: [5, 15.2], bis: [9.4, 14.2], art: "eis", tempo: 0.15 }, { von: [18.4, 10.2], bis: [22, 9.6], art: "eis", tempo: 0.15 }, { von: [28.4, 11], bis: [26.4, 14], art: "eis", tempo: 0.15 }], punkte: [[-1.2, 15], [5, 15.2], [9.4, 14.2], [10.6, 11.2], [8, 9.2], [4.8, 8.8], [3.8, 5.8], [6.4, 3.4], [11, 3.4], [14.6, 5], [15.4, 8.4], [18.4, 10.2], [22, 9.6], [24.6, 6.8], [27.4, 7.6], [28.4, 11], [26.4, 14], [22.6, 14.8], [19.6, 14]] },
      { id: "w2", muendetIn: { weg: "w1" }, abschnitte: [{ von: [18, 3], bis: [22, 2.9], art: "eis", tempo: 0.15 }], punkte: [[14.6, 5], [18, 3], [22, 2.9], [24.6, 6.8]] },
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(26.8, 0.4, 31.7, 4.9) },
      { art: "bauwerk", punkte: rect(28.2, 13.6, 31.8, 16.7) },
      { art: "dickicht", punkte: [[-1, -1], [4.4, -1], [3.4, 1], [1.4, 2.2], [0.8, 4.6], [-1, 5]] },
      { art: "dickicht", punkte: [[8.6, 19], [9.6, 17], [12.4, 16.6], [15.6, 17.4], [16.4, 19]] },
      { art: "dickicht", punkte: [[-1, 9.6], [0.8, 10], [1.4, 11.8], [0.6, 12.6], [-1, 12.8]] },
    ],
    dekoFix: [{ typ: "sternwarte", position: [29.2, 3], groesse: 5, kollision: false }, { typ: "berghuette", position: [30, 15.3], groesse: 3.6, kollision: false }],
    hindernisse: [
      { typ: "teleskop", name: "Altes Teleskop", preis: [800, 1000], radius: 0.8, anzahl: 2 },
      { typ: "eisblock", name: "Eisblock", preis: [400, 600], radius: 0.7, anzahl: 3 },
      { typ: "schneehaufen", name: "Schneehaufen", preis: [250, 350], radius: 0.65, anzahl: 3 },
    ],
    stark: 2,
    deko: [],
    effekte: [{ typ: "schneesturm", zyklus: 70, dauer: 8, warnung: 3, tempo: -0.1, reichweite: -0.1 }],
    musik: { bpm: 92, skala: "E-Dur-Pentatonik", akkorde: ["E", "C#m", "A", "B"], instrumente: ["glockenspiel", "pad", "bass"], stimmung: "klar, weit" },
  },
  // ---------------------------------------------------------------- M19
  {
    id: "M19", fassung: 2, name: "Sturmklippen-Leuchtturm", thema: "Küste", stil: "klippe", schwierigkeit: "experte", level: 45,
    beschreibung: "Klippen über der tosenden See und ein Leuchtturm mit rotierendem Licht. Die Wege laufen auf Stegen an der Felskante entlang.",
    rankaSatz: "Der Leuchtturm-Strahl findet jeden getarnten Ballon. Aber Achtung bei Brandung!",
    besonderheit: "Leuchtturm: Alle 20 s deckt der Strahl 3 s lang alle getarnten Ballons auf. Sturmwellen: Alle 60 s feuern Wasser-Türme 6 s lang 15 % langsamer (Warnung vorher).",
    palette: { boden: "#7A8796", bodenDunkel: "#5C6B8A", moos: "#9DB08A", weg: "#B9A27E", wegRand: "#6E5A40", akzent: "#FF4D4F", erde: "#4E5A6E", wasser: "#3DA9FC", wasserTief: "#245C9E", gischt: "#F2F7FF", holz: "#8B6A45" },
    herzbaum: [6.6, 9.6],
    wege: [
      { id: "w1", ueberWasser: { art: "steg" }, weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 4.2], [3.6, 4.2], [7.2, 5.2], [10.6, 4.6], [13.4, 6], [12.8, 9], [14, 11.8], [17.4, 11.4], [18.4, 8.6], [20.6, 6.2], [23.6, 6.6], [25.6, 9.2], [24.6, 12.4], [21.4, 13.8], [17.6, 14.2], [14, 14.6], [10.6, 14.2], [7, 14.8], [3.8, 13.8], [2.6, 11.4], [3.6, 9.4], [6.6, 9.6]] },
      { id: "w2", ueberWasser: { art: "steg" }, muendetIn: { weg: "w1" }, punkte: [[13.4, 6], [17, 5.4], [20.6, 6.2]] },
      { id: "w3", ueberWasser: { art: "steg" }, muendetIn: { weg: "w1" }, punkte: [[16.4, -1.2], [16.8, 2.2], [20, 2.8], [23.6, 2.4], [27, 3.6], [28.4, 6.4], [27.8, 9.6], [25.6, 9.2]] },
    ],
    wasser: [
      [[-0.6, 18.6], [-0.6, 15.4], [3, 15.2], [6.4, 15.8], [9.6, 16.2], [12.6, 15.6], [15.6, 16.2], [18.6, 15.6], [21.6, 15.2], [24.6, 14.6], [26.8, 13.2], [28.2, 11.2], [29.6, 9.2], [30.2, 6.6], [30.4, 3.8], [31.4, 1.8], [32.6, 1.2], [32.6, 18.6]],
      [[15.41, 9.6], [15.39, 10.4], [14.41, 10.51], [13.8, 10.84], [13.05, 10.73], [12.25, 10.38], [12.41, 9.6], [12.79, 9.1], [12.91, 8.26], [13.8, 8.24], [14.55, 8.48], [14.85, 9.08]],
      [[22.76, 10.2], [22.71, 10.77], [22.22, 11.26], [21.4, 11.68], [20.76, 11.03], [20.15, 10.74], [19.56, 10.2], [19.94, 9.57], [20.62, 9.18], [21.4, 9.28], [22.36, 8.95], [22.92, 9.54]],
      [[30.18, 14.4], [30.04, 14.95], [29.41, 15.14], [28.9, 15.41], [28.27, 15.31], [27.8, 14.93], [27.78, 14.4], [27.96, 13.95], [28.21, 13.41], [28.9, 13.41], [29.47, 13.57], [29.87, 13.93]],
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(18.6, 15.9, 22.8, 18) },
      { art: "dickicht", punkte: [[-1, -1], [5, -1], [4, 0.8], [1.6, 1.8], [-1, 2]] },
      { art: "dickicht", punkte: [[-1, 6.4], [0.6, 6.8], [1, 9.6], [0.4, 12], [-1, 12.6]] },
      { art: "dickicht", punkte: [[7.4, -1], [8.2, 0.8], [10.8, 1.6], [13.2, 0.8], [13.8, -1]] },
    ],
    dekoFix: [{ typ: "leuchtturm", position: [28.9, 14.4], groesse: 1.6, kollision: true }, { typ: "wrack", position: [20.6, 16.8], groesse: 4, kollision: false }],
    hindernisse: [
      { typ: "felsen", name: "Klippenfels", preis: [1200, 1600], radius: 0.85, anzahl: 2 },
      { typ: "fischernetz", name: "Fischernetz", preis: [500, 800], radius: 0.65, anzahl: 4 },
      { typ: "treibfass", name: "Treibgutfass", preis: [300, 400], radius: 0.55, anzahl: 5 },
    ],
    stark: 2,
    deko: [],
    effekte: [{ typ: "leuchtturm", zyklus: 20, dauer: 3, position: [28.9, 14.4] }, { typ: "sturmwellen", zyklus: 60, dauer: 6, warnung: 3, rate: -0.15 }],
    musik: { bpm: 118, skala: "D-Dorisch", akkorde: ["Dm", "G", "Bb", "C"], instrumente: ["akkordeon", "pauke", "bass"], stimmung: "seefahrerisch, dramatisch" },
  },
];

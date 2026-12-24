// Karten im neuen Look, Gruppe „besonders“. Besondere Orte: Raumstation, Höhle, Nachtmarkt, Kronendach.
import type { MapSpec } from "./lib";
import { bach, band, blob, glatt, rect, strasse, wave } from "./shapes";

export const SPECS_BESONDERS: MapSpec[] = [
  // ---------------------------------------------------------------- M13
  {
    id: "M13", fassung: 2, name: "Orbit-Dock", thema: "Raumstation", stil: "orbit", schwierigkeit: "fortgeschritten", level: 27,
    beschreibung: "Eine Raumstation, an der Grauwerk seine Höhenballons andockt: Docking-Arme, Schwerelosigkeit und Portale. Wer durch ein Portal schwebt, taucht am anderen Ende wieder auf.",
    rankaSatz: "Die Portale springen quer über die Station. Stell Flächentürme an die Ausgänge!",
    besonderheit: "Portale: Ballons betreten ein Eingangsportal und erscheinen 0,4 s später am Ausgangsportal, über 20 Zellen weiter. Dazwischen sind sie unsichtbar. Im All kann man nicht bauen.",
    palette: { boden: "#3A2F6B", bodenDunkel: "#241B4B", moos: "#4B3E86", weg: "#8C83B8", wegRand: "#19D3C5", akzent: "#E05297", erde: "#2D2456", neon: "#19D3C5", magenta: "#E05297" },
    herzbaum: [15.2, 9],
    wege: [
      { id: "w1", muendetIn: { weg: "w2", portal: true }, punkte: [[-1.2, 3.4], [5.4, 3.2], [10, 3.6], [12.4, 5.8], [11, 8.1], [7.6, 8.1], [5.4, 6.6]] },
      { id: "w2", punkte: [[28.2, 15.4], [28.8, 12.2], [26.4, 10.8], [23, 11.6], [20.6, 13.6], [17.4, 12.6], [15.2, 9]] },
      { id: "w3", muendetIn: { weg: "w4", portal: true }, punkte: [[-1.2, 15], [5.4, 15.2], [10, 14.8], [12.4, 12.6], [11, 10.3], [7.6, 10.3], [5.6, 12]] },
      { id: "w4", punkte: [[28.2, 2.6], [28.8, 5.8], [26.4, 7.2], [23, 6.4], [20.6, 4.4], [17.4, 5.4], [15.2, 9]] },
    ],
    sperrflaechen: [
      { art: "leere", punkte: [[-0.5, 8.9], [4.2, 8.9], [4.2, 9.5], [-0.5, 9.5]] },
      { art: "leere", punkte: [[19.53, 1.2], [18.65, 1.68], [17.53, 2.03], [16, 2.15], [14.16, 2.2], [13.34, 1.68], [13.13, 1.2], [13.1, 0.68], [14.33, 0.29], [16, 0.15], [17.36, 0.46], [18.88, 0.68]] },
      { art: "leere", punkte: [[19.1, 16.9], [18.6, 17.37], [17.55, 17.74], [16, 18.06], [14.52, 17.7], [13.43, 17.36], [12.7, 16.9], [13.06, 16.37], [14.35, 16.01], [16, 16.06], [17.72, 15.97], [18.97, 16.36]] },
      { art: "leere", punkte: [[32.08, 9], [32.01, 9.6], [31.6, 10.19], [30.8, 10.08], [30.13, 9.99], [29.57, 9.61], [29.28, 9], [29.59, 8.4], [30.2, 8.11], [30.8, 7.68], [31.53, 7.91], [31.99, 8.41]] },
    ],
    hindernisse: [
      { typ: "solarsegel", name: "Solarsegel", preis: [1200, 1500], radius: 0.85, anzahl: 2 },
      { typ: "container", name: "Frachtcontainer", preis: [600, 900], radius: 0.75, anzahl: 3 },
      { typ: "antenne", name: "Antennenmast", preis: [400, 500], radius: 0.6, anzahl: 3 },
    ],
    stark: 3,
    deko: [],
    effekte: [],
    musik: { bpm: 128, skala: "A-Moll mit Quinte-Bass", akkorde: ["Am", "F", "G", "Em"], instrumente: ["arpeggiator", "pulsbass", "hihat"], stimmung: "schwebend, schnell" },
  },
  // ---------------------------------------------------------------- M14
  {
    id: "M14", fassung: 2, name: "Kristallhöhlen", thema: "Höhle", stil: "hoehle", schwierigkeit: "fortgeschritten", level: 30,
    beschreibung: "Eine Höhle mit leuchtenden Kristallen in vielen Farben. Zwei Wege treffen sich im Dunkeln und teilen sich wieder.",
    rankaSatz: "Die Kristallplatten bündeln das Licht: Türme darauf sehen weiter!",
    besonderheit: "8 Kristallplatten: Türme darauf erhalten +1,0 Reichweite. Die Höhle ist dunkel, Reichweitenkreise leuchten hell. Zwei Weichen.",
    palette: { boden: "#1F2E52", bodenDunkel: "#14213D", moos: "#2B3D66", weg: "#4C5C86", wegRand: "#0E1830", akzent: "#19D3C5", erde: "#1A2440", kristall: "#19D3C5", violett: "#9B5DE5", rosa: "#FF5C8A" },
    herzbaum: [27.4, 8.4],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }, { ziele: ["w1", "w4"] }], punkte: [[-1.2, 4.6], [5, 4.6], [8.6, 6], [9.4, 9], [7.8, 12], [9, 15], [12.6, 15.4], [15, 13], [17.6, 11.2], [20.6, 11.8], [23.4, 13.8], [26.6, 14], [28.6, 11.4], [27.4, 8.4]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[9.4, 9], [12.6, 9.4], [15, 13]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[24, -1.2], [23.6, 2.6], [20.4, 3.6], [17.4, 2.8], [14.6, 4], [14.4, 7], [16.4, 8.8], [17.6, 11.2]] },
      { id: "w4", punkte: [[23.4, 13.8], [24.4, 10.6], [27.4, 8.4]] },
    ],
    sperrflaechen: [
    ],
    hindernisse: [
      { typ: "kristall", name: "Kristallgruppe", preis: [900, 1100], radius: 0.85, anzahl: 2 },
      { typ: "stalagmit", name: "Stalagmit", preis: [450, 650], radius: 0.65, anzahl: 4 },
      { typ: "felsbrocken", name: "Felsbrocken", preis: [250, 350], radius: 0.7, anzahl: 3 },
    ],
    stark: 2,
    deko: [],
    platten: { art: "kristallplatte", anzahl: 8, radius: 0.65 },
    effekte: [],
    musik: { bpm: 86, skala: "Eb-Lydisch", akkorde: ["Eb", "F", "Gm", "Bb"], instrumente: ["glasharfe", "tropfen", "hallsynth"], stimmung: "funkelnd, ruhig" },
  },
  // ---------------------------------------------------------------- M16
  {
    id: "M16", fassung: 2, name: "Nachtmarkt der Lichter", thema: "Nachtbasar", stil: "nachtmarkt", schwierigkeit: "fortgeschritten", level: 36,
    beschreibung: "Ein nächtlicher Basar mit Laternen, Marktständen und Seidenbändern. Der Weg windet sich durch schmale Gassen.",
    rankaSatz: "Im Laternenlicht kann sich kein Ballon verstecken. Bau neben die Laternen!",
    besonderheit: "6 Laternen (Radius 2,5): Türme im Lichtkreis erkennen Tarnung, Ballons im Lichtkreis sind nie getarnt. Zwei Weichen kürzen durch Seitengassen ab.",
    palette: { boden: "#2A3760", bodenDunkel: "#1E2A4A", moos: "#34457A", weg: "#6E6A8A", wegRand: "#3B3A5C", akzent: "#FFC93C", erde: "#24305A", rot: "#FF4D4F", gold: "#FFC93C", seide: "#9B5DE5" },
    herzbaum: [18.6, 15.2],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }, { ziele: ["w1", "w3"] }], punkte: [[-1.2, 3.4], [6, 3.4], [13, 3.2], [20, 3.4], [25.4, 3.4], [27.8, 4.4], [28.4, 6.4], [26.6, 7.6], [20, 7.8], [13, 7.6], [7.6, 7.8], [5, 8.6], [4.4, 10.8], [6.6, 12], [13, 12], [20, 11.8], [25.4, 12], [27.6, 13.2], [27.4, 15], [24.6, 15.4], [18.6, 15.2]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[20, 3.4], [21.4, 5.6], [20, 7.8]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[9.6, 7.7], [10.4, 9.8], [9.6, 12]] },
    ],
    sperrflaechen: [
    ],
    hindernisse: [
      { typ: "marktstand", name: "Verlassener Marktstand", preis: [700, 900], radius: 0.85, anzahl: 3 },
      { typ: "lampion", name: "Lampionständer", preis: [300, 450], radius: 0.55, anzahl: 4 },
      { typ: "fass", name: "Gewürzfass", preis: [150, 250], radius: 0.55, anzahl: 5 },
    ],
    stark: 2,
    deko: [],
    laternen: { anzahl: 6, radius: 2.5 },
    effekte: [{ typ: "laternen", radius: 2.5, positionen: [] }],
    musik: { bpm: 110, skala: "Gis-Moll-Pentatonik", akkorde: ["G#m", "E", "B", "F#"], instrumente: ["zupfsaite", "gloeckchen", "handtrommel"], stimmung: "festlich, geheimnisvoll" },
  },
  // ---------------------------------------------------------------- M18
  {
    id: "M18", fassung: 2, name: "Kronendach-Netzwerk", thema: "Dschungel-Baumhäuser", stil: "krone", schwierigkeit: "experte", level: 42,
    beschreibung: "Baumhäuser, Hängebrücken und Seilbahnen in der Krone des Herzwalds. Zwischen den Baumkronen klaffen tiefe Lücken.",
    rankaSatz: "In der Seilbahn hängen Ballons in der Luft. Da helfen nur Türme mit Blick nach oben!",
    besonderheit: "2 Seilbahn-Abschnitte: Ballons in der Gondel zählen als fliegend, Boden-Effekte wirken dort nicht. In den Lücken zwischen den Kronen kann man nicht bauen.",
    palette: { boden: "#3E9A55", bodenDunkel: "#1B7F4C", moos: "#7CC46A", weg: "#C99A66", wegRand: "#A9714B", akzent: "#FFE08A", erde: "#6B4A2E", holz: "#A9714B", sonne: "#FFE08A", himmel: "#7FDBDA" },
    herzbaum: [27.4, 13.4],
    wege: [
      { id: "w1", ueberSperre: { art: "bruecke" }, weichen: [{ ziele: ["w1", "w2"] }], abschnitte: [{ von: [18.8, 4.2], bis: [24.2, 4.2], art: "seilbahn" }, { von: [18.6, 13.2], bis: [24, 13.2], art: "seilbahn" }], punkte: [[-1.2, 4.2], [4, 4.2], [8, 3.8], [12, 4.4], [15.6, 4.2], [18.8, 4.2], [24.2, 4.2], [27.2, 4.4], [28.6, 6.6], [27, 8.8], [23.6, 9], [20, 8.6], [16.4, 9], [13, 8.8], [11.6, 10.6], [13, 12.8], [15.8, 13.2], [18.6, 13.2], [24, 13.2], [27.4, 13.4]] },
      { id: "w2", ueberSperre: { art: "bruecke" }, muendetIn: { weg: "w1" }, punkte: [[15.6, 4.2], [16.4, 6.6], [16.4, 9]] },
      { id: "w3", ueberSperre: { art: "bruecke" }, muendetIn: { weg: "w1" }, weichen: [{ ziele: ["w3", "w4"] }], punkte: [[16.4, 19.2], [16, 16.4], [12.4, 16.2], [8.6, 16], [5.2, 15.4], [3.6, 12.8], [5.6, 10.6], [8.6, 10.8], [11.6, 10.6]] },
      { id: "w4", ueberSperre: { art: "bruecke" }, muendetIn: { weg: "w1" }, punkte: [[8.6, 16], [10.6, 13.8], [13, 12.8]] },
    ],
    sperrflaechen: [
      { art: "kluft", punkte: [[9.31, -0.69], [9.08, 1.25], [9.07, 3.23], [9.16, 5.18], [9.27, 7.14], [9.38, 9.06], [9.51, 10.94], [9.56, 12.82], [9.4, 14.7], [9.06, 16.58], [8.7, 18.48], [10.08, 18.7], [10.29, 16.77], [10.62, 14.85], [10.88, 12.89], [10.85, 10.92], [10.67, 8.97], [10.58, 7.02], [10.46, 5.11], [10.3, 3.23], [10.38, 1.36], [10.7, -0.53]] },
      { art: "kluft", punkte: [[19.56, -0.61], [19.67, 1.4], [20.02, 3.44], [20.35, 5.4], [20.55, 7.26], [20.7, 9], [20.74, 10.77], [20.52, 12.66], [20.11, 14.63], [19.84, 16.7], [20.03, 18.72], [22.76, 18.5], [22.67, 16.68], [22.59, 14.9], [22.87, 13.03], [23.37, 11.06], [23.47, 8.98], [23.11, 6.91], [22.82, 4.91], [22.59, 3.02], [22.25, 1.26], [22.15, -0.57]] },
    ],
    hindernisse: [
      { typ: "baumhaus", name: "Altes Baumhaus", preis: [1200, 1500], radius: 0.9, anzahl: 2 },
      { typ: "kistenstapel", name: "Kistenstapel", preis: [400, 700], radius: 0.65, anzahl: 5 },
      { typ: "seilrolle", name: "Seilrolle", preis: [300, 450], radius: 0.55, anzahl: 5 },
    ],
    stark: 2,
    deko: [],
    effekte: [],
    musik: { bpm: 114, skala: "C-Lydisch", akkorde: ["C", "D", "Em", "G"], instrumente: ["floete", "pizzikato", "bongo", "pad"], stimmung: "luftig, abenteuerlich" },
  },
];

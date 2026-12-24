// Karten im neuen Look: eigene Szenen mit Blickfängen, die fest stehen (Grundriss als Sperrfläche „bauwerk“), dichtem
// Bewuchs am Rand („dickicht“) und kleinen Hindernissen, die sich räumen lassen.
import type { MapSpec } from "./lib";
import type { Vec } from "../../packages/sim/src/types";
import { blob, rect, strasse } from "./shapes";

/** Haus der Westernstadt: Mitte, Breite und Höhe; der Grundriss sperrt den Bauplatz. */
const HAEUSER: { typ: string; x: number; y: number }[] = [
  { typ: "laden", x: 8.5, y: 4.75 }, { typ: "saloon", x: 14.7, y: 2.95 }, { typ: "bank", x: 20.9, y: 4.75 },
  { typ: "hotel", x: 8.5, y: 13.35 }, { typ: "stall", x: 14.7, y: 14.75 }, { typ: "sheriff", x: 20.9, y: 13.35 },
];

export const SPECS_NEU: MapSpec[] = [
  // ---------------------------------------------------------------- M01
  {
    id: "M01", fassung: 2, name: "Steinweg-Wiese", thema: "Wiese", stil: "wiese", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein Weg aus großen Steinplatten schlängelt sich in zwei Schleifen über die Blumenwiese. Ideal zum Lernen.",
    rankaSatz: "Wo sich der Weg kreuzt, trifft dein Turm die Ballons gleich zweimal!",
    besonderheit: "Keine. Im ersten Spiel gibt Ranka hier Tipps.",
    palette: { boden: "#97CC2B", bodenDunkel: "#5E9A1E", moos: "#B9E04A", weg: "#BFC2B6", wegRand: "#6B6257", akzent: "#FFC93C", erde: "#7A6248" },
    herzbaum: [17.2, 15.3],
    wege: [{ id: "w1", punkte: strasse([[-1.2, 7], [16, 7], [16, 2.9], [10, 2.9], [10, 15.1], [4.8, 15.1], [4.8, 10.6], [20.6, 10.6], [20.6, 3.4], [25.8, 3.4], [25.8, 15.2], [17.2, 15.2]], 1.25) }],
    sperrflaechen: [
      { art: "dickicht", punkte: [[-1, -1], [5.4, -1], [5, 1], [3.2, 2.2], [1.8, 4], [-1, 5]] },
      { art: "dickicht", punkte: [[-1, 12.2], [1.2, 12.8], [2, 14.8], [3, 16.8], [5, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[28.2, -1], [28.8, 1.4], [30.2, 2.6], [30.6, 5], [33, 5.6], [33, -1]] },
      { art: "dickicht", punkte: [[33, 11.2], [31, 12], [30, 13.8], [28.4, 15.4], [27.4, 16.8], [27, 19], [33, 19]] },
    ],
    hindernisse: [
      { typ: "moosstein", name: "Moosstein", preis: [400, 400], radius: 0.8, anzahl: 2 },
      { typ: "baumstumpf", name: "Baumstumpf", preis: [100, 300], radius: 0.62, anzahl: 6 },
    ],
    stark: 2,
    deko: [],
    effekte: [],
    musik: { bpm: 96, skala: "C-Dur-Pentatonik", akkorde: ["C", "Am", "F", "G"], instrumente: ["marimba", "kalimba", "bass", "shaker"], stimmung: "freundlich, verspielt" },
  },
  // ---------------------------------------------------------------- M02
  {
    id: "M02", fassung: 2, name: "Riesenstumpf", thema: "Herbstwald", stil: "herbst", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein Steinweg windet sich in zwei weiten Bögen um den größten Baumstumpf im Herbstwald.",
    rankaSatz: "Neben dem alten Stumpf triffst du die Ballons gleich auf zwei Bögen!",
    besonderheit: "Der Weg läuft in zwei Bögen um den Stumpf. In der Mitte ist viel Platz, zwischen den Bögen wenig.",
    palette: { boden: "#A6D233", bodenDunkel: "#6E9E22", moos: "#C6E653", weg: "#BDC1BC", wegRand: "#5E5A50", akzent: "#F59A23", erde: "#9A6A35", bluete: "#FFD23F" },
    herzbaum: [29, 7.3],
    wege: [{ id: "w1", punkte: [[9.2, -1.2], [9.9, 2], [10.2, 5], [9.4, 8.2], [10, 11], [12.8, 13.1], [17, 13.6], [20.8, 12.2], [23.2, 9.9], [25.2, 9.3], [26.6, 10.6], [25.8, 13], [22.2, 15.4], [15.6, 16.3], [9, 15.4], [5, 12.4], [3.9, 8.4], [5.6, 4.4], [9.6, 2.2], [15.2, 1.8], [20, 2.9], [23.2, 5.2], [25.8, 6.9], [29, 7.3]] }],
    sperrflaechen: [
      { art: "bauwerk", punkte: blob(15.8, 8.1, 3.15, 2.45, 18, 2, 0.05) },
      { art: "dickicht", punkte: [[-1, -1], [5.2, -1], [4.4, 1.2], [2.6, 3], [1.4, 5.6], [-1, 6.4]] },
      { art: "dickicht", punkte: [[-1, 11.6], [1.4, 12.6], [2.8, 14.6], [5, 16.8], [7.4, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[24, -1], [25, 1.4], [27.6, 2.4], [30.2, 3.4], [33, 3.6], [33, -1]] },
      { art: "dickicht", punkte: [[33, 11.6], [30.4, 12.2], [28.6, 14], [26.4, 16], [24.6, 19], [33, 19]] },
    ],
    dekoFix: [{ typ: "riesenstumpf", position: [15.8, 8.1], groesse: 3, kollision: false }],
    hindernisse: [
      { typ: "stamm", name: "Baumstamm", preis: [300, 500], radius: 0.85, anzahl: 3 },
      { typ: "pilzkreis", name: "Pilzgruppe", preis: [120, 250], radius: 0.6, anzahl: 5 },
    ],
    stark: 2,
    deko: [],
    effekte: [],
    musik: { bpm: 100, skala: "G-Dur-Pentatonik", akkorde: ["G", "Em", "C", "D"], instrumente: ["zupfgitarre", "floete", "gloeckchen", "bass"], stimmung: "hell, zuversichtlich" },
  },
  // ---------------------------------------------------------------- M04
  {
    id: "M04", fassung: 2, name: "Kaktusstadt", thema: "Westernstadt", stil: "western", schwierigkeit: "anfaenger", level: 4,
    beschreibung: "Eine kleine Stadt mitten im Sand. Die Hauptstraße führt mitten hindurch, dann oben zurück und unten wieder vor.",
    rankaSatz: "Bau an der Hauptstraße! Dort kommen die Ballons gleich mehrmals vorbei.",
    besonderheit: "Die Ballons kommen dreimal durch die Stadt: Mitte, oben, unten. Die Häuser stehen fest, der Wassertank trägt Boote.",
    palette: { boden: "#E3A857", bodenDunkel: "#B77A35", moos: "#C9B75A", weg: "#5E5550", wegRand: "#8A6B48", akzent: "#F2C14E", erde: "#9A6233", wasser: "#2E8C86", wasserTief: "#1C5F63" },
    herzbaum: [28.8, 15.9],
    wege: [
      { id: "w1", punkte: strasse([[-1.2, 9], [24, 9], [24, 2.1], [17.8, 2.1], [17.8, 6], [11.6, 6], [11.6, 2.1], [5.4, 2.1], [5.4, 16], [11.6, 16], [11.6, 12], [17.8, 12], [17.8, 16], [28.8, 16]], 1.1) },
    ],
    wasser: [blob(27.4, 8, 1.85, 1.6, 16, 1, 0)],
    sperrflaechen: [
      ...HAEUSER.map((h) => ({ art: "bauwerk" as const, punkte: rect(h.x - 1.95, h.y - 1.65, h.x + 1.95, h.y + 1.65) })),
      { art: "bauwerk", punkte: rect(1.0, 2.0, 4.1, 6.4) },
      { art: "bauwerk", punkte: rect(0.5, 11.4, 4.0, 15.4) },
      { art: "bauwerk", punkte: rect(26.8, 1.6, 30.9, 5.4) },
    ],
    dekoFix: [
      ...HAEUSER.map((h) => ({ typ: h.typ, position: [h.x, h.y] as Vec, groesse: 3.9, kollision: false })),
      { typ: "windrad", position: [2.4, 4.6], groesse: 3, kollision: false },
      { typ: "unterstand", position: [2.3, 13.4], groesse: 3.4, kollision: false },
      { typ: "wasserturm", position: [28.4, 3.5], groesse: 3, kollision: false },
      { typ: "tank", position: [27.4, 8], groesse: 3.7, kollision: false },
    ],
    hindernisse: [
      { typ: "faesser", name: "Fässerstapel", preis: [350, 500], radius: 0.75, anzahl: 2 },
      { typ: "heuballen", name: "Heuballen", preis: [150, 300], radius: 0.65, anzahl: 2 },
      { typ: "holzkiste", name: "Holzkiste", preis: [100, 200], radius: 0.55, anzahl: 3 },
    ],
    stark: 2,
    deko: [],
    effekte: [],
    musik: { bpm: 108, skala: "A-Moll-Pentatonik", akkorde: ["Am", "F", "C", "Em"], instrumente: ["marimba", "pizzikato-bass", "handclaps", "kalimba"], stimmung: "geschäftig, gemütlich" },
  },
  // ---------------------------------------------------------------- M09
  {
    id: "M09", fassung: 2, name: "Mondsee", thema: "Nachtwald", stil: "nachtwald", schwierigkeit: "fortgeschritten", level: 15,
    beschreibung: "Ein Waldpfad führt über die Brücke am leuchtenden See. In der Hütte brennt noch Licht, und zwischen den Tannen blinzelt es.",
    rankaSatz: "Wenn der Nebel kommt, sehen die Türme nicht so weit. Bau lieber ein Stück näher!",
    besonderheit: "Nebelbänke: Alle 50 s zieht 10 s lang Nebel von links herein (Warnung vorher). Alle Türme haben dann 20 % weniger Reichweite.",
    palette: { boden: "#12694F", bodenDunkel: "#0B4038", moos: "#1D8A62", weg: "#7A5E33", wegRand: "#4A3A22", akzent: "#5FF0DC", erde: "#3B2D1C", wasser: "#12A79B", wasserTief: "#0A6E72", nebel: "#BFE9E2", holz: "#6B4634" },
    herzbaum: [4.6, 14.6],
    wege: [
      { id: "w1", ueberWasser: { art: "steg" }, weichen: [{ ziele: ["w1", "w2"] }],
        punkte: [[5.4, -1.2], [6.6, 1.8], [9.2, 3], [12, 2.2], [14.8, 3], [17.6, 1.9], [21, 2.2], [23.6, 4], [23.8, 6.6], [21.6, 8], [18.6, 8.2], [15, 8.2], [11.4, 8.2], [8.6, 8.6], [7.6, 10.4], [9, 12.2], [12.4, 12.9], [15.8, 12.7], [19.4, 12.2], [22.8, 13], [24, 15], [21.8, 16.4], [17.4, 16.2], [12.8, 16.3], [8.6, 15.7], [4.6, 14.6]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[15.8, 12.7], [16.8, 13.6], [16, 15], [14.2, 15.9], [12.8, 16.3]] },
    ],
    wasser: [blob(15.2, 7.6, 5.1, 3.5, 18, 5, 0.06)],
    sperrflaechen: [
      { art: "bauwerk", punkte: [[24.8, 8], [29.6, 8], [30.6, 9.4], [30.6, 12.6], [28.8, 13.4], [24.8, 12.4]] },
      { art: "bauwerk", punkte: rect(18.9, 13.4, 22, 15.2) },
      { art: "dickicht", punkte: [[-1, -1], [3.6, -1], [4.2, 1.6], [4.6, 4.4], [4.2, 7.4], [3.4, 9.8], [2.6, 11.8], [-1, 12.2]] },
      { art: "dickicht", punkte: [[25.4, -1], [25.8, 1.6], [27, 3.6], [27.4, 6.2], [30.4, 7.4], [33, 7.4], [33, -1]] },
      { art: "dickicht", punkte: [[33, 13.6], [29.8, 14.2], [27.4, 15.4], [26.4, 19], [33, 19]] },
    ],
    dekoFix: [
      { typ: "huette", position: [27.6, 10.7], groesse: 4, kollision: false },
      { typ: "altesauto", position: [20.4, 14.3], groesse: 2.6, kollision: false },
      { typ: "kahlbaum", position: [6.4, 6.6], groesse: 1.9, kollision: true, variante: 1 },
      { typ: "kahlbaum", position: [22.6, 10.6], groesse: 1.6, kollision: true, variante: 2 },
    ],
    hindernisse: [
      { typ: "kahlstamm", name: "Hohler Stamm", preis: [600, 800], radius: 0.8, anzahl: 2 },
      { typ: "mondstein", name: "Mondstein", preis: [300, 450], radius: 0.65, anzahl: 3 },
      { typ: "axtstumpf", name: "Stumpf mit Axt", preis: [200, 250], radius: 0.55, anzahl: 2 },
    ],
    stark: 3,
    deko: [],
    effekte: [{ typ: "nebel", zyklus: 50, dauer: 10, warnung: 3, reichweite: -0.2 }],
    musik: { bpm: 90, skala: "A-Äolisch", akkorde: ["Am", "Em", "F", "G"], instrumente: ["pad", "kalimba", "blubberbass", "floete"], stimmung: "neblig, sanft unheimlich" },
  },
];

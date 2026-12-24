// Die 20 Karten (Kapitel 10.2/10.3) als kompakte Beschreibungen.
import type { MapSpec } from "./lib";
import { band, blob, rect, wave } from "./shapes";
import { SPECS_B } from "./specs-b";
import { SPECS_NEU } from "./specs-neu";
import { SPECS_GRUEN } from "./specs-gruen";
import { SPECS_TROCKEN } from "./specs-trocken";
import { SPECS_INDUSTRIE } from "./specs-industrie";
import { SPECS_BESONDERS } from "./specs-besonders";
import { SPECS_C } from "./specs-c";

const JUNGLE_DECO: MapSpec["deko"] = [
  { typ: "baum", anzahl: 9, groesse: [1.0, 1.35], kollision: true, wo: "rand" },
  { typ: "busch", anzahl: 6, groesse: [0.7, 1.0], kollision: false, wo: "frei" },
  { typ: "farn", anzahl: 7, groesse: [0.5, 0.8], kollision: false, wo: "frei" },
  { typ: "blume", anzahl: 9, groesse: [0.35, 0.5], kollision: false, wo: "frei" },
  { typ: "stein", anzahl: 3, groesse: [0.6, 0.9], kollision: true, wo: "fern" },
  { typ: "pilz", anzahl: 4, groesse: [0.35, 0.5], kollision: false, wo: "nahWeg" },
];

export const SPECS: MapSpec[] = [
  // ---------------------------------------------------------------- M01
  {
    id: "M01", name: "Wurzelpfad", thema: "Dschungel", stil: "dschungel", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Ein einfacher, breiter Weg in sanften Kurven durch ein Blätterdach. Ideal zum Lernen.",
    rankaSatz: "Hier habe ich meine erste Schleuder gebaut. Die Kurven sind deine Freunde!",
    besonderheit: "Keine. Im ersten Spiel gibt Ranka hier Tipps.",
    palette: { boden: "#2FBF71", bodenDunkel: "#1B7F4C", moos: "#8BD450", weg: "#E8C98F", wegRand: "#C79B5C", akzent: "#E0863C", erde: "#A9714B" },
    herzbaum: [26.6, 9.6],
    wege: [{ id: "w1", punkte: [[-1.2, 4.0], [6, 4.0], [13, 4.0], [19, 4.0], [21.4, 4.8], [22.4, 6.3], [21.4, 7.8], [19, 8.6], [13, 8.6], [10.2, 8.6], [7.8, 9.4], [6.8, 10.9], [7.8, 12.4], [10.2, 13.2], [16, 13.2], [21.6, 13.2], [24.8, 12.2], [26.6, 9.6]] }],
    hindernisse: [
      { typ: "wurzelknoten", name: "Wurzelknoten", preis: [400, 400], radius: 0.85, anzahl: 2 },
      { typ: "stumpf", name: "Baumstumpf", preis: [100, 300], radius: 0.62, anzahl: 6 },
    ],
    stark: 2,
    deko: JUNGLE_DECO,
    effekte: [],
    musik: { bpm: 96, skala: "C-Dur-Pentatonik", akkorde: ["C", "Am", "F", "G"], instrumente: ["marimba", "kalimba", "bass", "shaker"], stimmung: "freundlich, verspielt" },
  },
  // ---------------------------------------------------------------- M02
  {
    id: "M02", name: "Lichtung der Setzlinge", thema: "Dschungel", stil: "dschungel", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Der Weg windet sich in einer Spirale um eine große, helle Lichtung nach innen. Mittendrin wartet der Herzbaum.",
    rankaSatz: "Alle Wege führen zur Mitte. Bau außen, solange du Platz hast!",
    besonderheit: "Der Herzbaum steht in der Mitte: Alle Rostlinge kommen von außen. Außen ist viel Platz, innen wenig.",
    palette: { boden: "#8BD450", bodenDunkel: "#4FA84A", moos: "#C6EC7A", weg: "#D9A877", wegRand: "#A9714B", akzent: "#FF5C8A", erde: "#A9714B", bluete: "#FFD23F" },
    herzbaum: [14.4, 8.9],
    wege: [{ id: "w1", punkte: [[-1.2, 12.8], [3, 13.8], [7, 14.3], [14, 14.4], [20.5, 14.2], [24.2, 12.6], [25.2, 9], [24, 5.6], [20.2, 4.1], [14, 3.9], [9, 4.3], [6.4, 6.3], [6.2, 9.4], [8.4, 10.9], [13, 11.1], [17.6, 11], [20.4, 9.6], [20.4, 7.5], [18.2, 6.9], [15.8, 7.5], [14.4, 8.9]] }],
    hindernisse: [
      { typ: "fels", name: "Moosfels", preis: [300, 500], radius: 0.8, anzahl: 3 },
      { typ: "busch", name: "Beerenbusch", preis: [120, 250], radius: 0.65, anzahl: 5 },
    ],
    stark: 2,
    deko: [
      { typ: "setzling", anzahl: 7, groesse: [0.6, 0.8], kollision: true, wo: "frei" },
      { typ: "blume", anzahl: 16, groesse: [0.35, 0.55], kollision: false, wo: "frei" },
      { typ: "baum", anzahl: 9, groesse: [1.0, 1.3], kollision: true, wo: "rand" },
      { typ: "farn", anzahl: 5, groesse: [0.5, 0.8], kollision: false, wo: "frei" },
      { typ: "pilz", anzahl: 4, groesse: [0.35, 0.5], kollision: false, wo: "nahWeg" },
    ],
    effekte: [],
    musik: { bpm: 100, skala: "G-Dur-Pentatonik", akkorde: ["G", "Em", "C", "D"], instrumente: ["zupfgitarre", "floete", "gloeckchen", "bass"], stimmung: "hell, zuversichtlich" },
  },
  // ---------------------------------------------------------------- M03
  {
    id: "M03", name: "Hängebrücken-Schlucht", thema: "Dschungel + Fluss", stil: "dschungel", schwierigkeit: "anfaenger", level: 2,
    beschreibung: "Ein Fluss teilt das Tal. Der Weg überquert ihn zweimal auf schwankenden Hängebrücken.",
    rankaSatz: "Im Fluss stehen meine Kanu-Freunde. Wasser-Türme sind hier Gold wert!",
    besonderheit: "Der Fluss gehört den Wasser-Türmen (Kanu-Harpunier, Torpedo-Taucher). Über die Brücken führt nur der Weg der Rostlinge.",
    palette: { boden: "#2FBF71", bodenDunkel: "#1B7F4C", moos: "#8BD450", weg: "#E8C98F", wegRand: "#C79B5C", akzent: "#A9714B", erde: "#A9714B", wasser: "#3DA9FC", wasserTief: "#1F6FB8", holz: "#A9714B" },
    herzbaum: [4.8, 7.4],
    wege: [{
      id: "w1", ueberWasser: { art: "bruecke" },
      punkte: [[-1.2, 2.6], [3.6, 2.6], [6.6, 4.4], [9.6, 4.2], [12.2, 5.4], [13.4, 7.4], [16, 8.0], [20, 8.0], [24.6, 7.8], [27.6, 8.4], [28.8, 10.0], [27.6, 11.6], [24.6, 12.2], [20, 12.4], [16, 12.6], [12.4, 12.4], [8.6, 12.6], [5.2, 13.0], [2.8, 11.6], [2.6, 9.0], [4.8, 7.4]],
    }],
    wasser: [band(wave([16.2, -0.6], [15.6, 18.6], 12, 0.9, 1.2, 0.4), 2.7, 3, 0.12)],
    hindernisse: [
      { typ: "fels", name: "Flussfels", preis: [200, 400], radius: 0.75, anzahl: 4 },
      { typ: "baumstamm", name: "Umgestürzter Stamm", preis: [150, 150], radius: 0.7, anzahl: 3 },
    ],
    stark: 2,
    deko: [
      ...JUNGLE_DECO.slice(0, 5),
      { typ: "schilf", anzahl: 8, groesse: [0.5, 0.8], kollision: false, wo: "wasser" },
      { typ: "seerose", anzahl: 5, groesse: [0.4, 0.6], kollision: false, wo: "wasser" },
    ],
    effekte: [],
    musik: { bpm: 104, skala: "D-Dorisch", akkorde: ["Dm", "G", "Dm", "C"], instrumente: ["floete", "kalimba", "holzblock", "bongo"], stimmung: "abenteuerlich, fließend" },
  },
  // ---------------------------------------------------------------- M04
  {
    id: "M04", name: "Lianenwerk-Hof", thema: "Dschungel-Dorf", stil: "dorf", schwierigkeit: "anfaenger", level: 4,
    beschreibung: "Das Dorf der Kolonie mit Werkstätten, Seilbahn-Masten und Lagerhallen aus Bambus und Kupfer. Hinter dem Tor teilt sich der Weg um die große Werkhalle.",
    rankaSatz: "Willkommen zu Hause! Pass auf die Weiche auf, die Rostlinge nehmen beide Wege.",
    besonderheit: "Eine Weiche: Die Rostlinge nehmen abwechselnd den oberen und den unteren Weg. Die Seilbahn im Hintergrund fährt nur zur Zierde.",
    palette: { boden: "#7FCB5B", bodenDunkel: "#1B7F4C", moos: "#B5DD6A", weg: "#E3C18A", wegRand: "#B98A4E", akzent: "#E0863C", erde: "#A9714B", bambus: "#F2C14E", ader: "#19D3C5" },
    herzbaum: [17.6, 14.3],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 3.8], [4, 4], [6.6, 6.4], [6.6, 10.4], [8.4, 13], [11, 12.6], [12, 8.4], [13.6, 12], [18, 13.0], [22.4, 12], [24, 8.4], [27, 9.6], [28.2, 13], [26.2, 15.4], [21, 15.6], [17.6, 14.3]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[12, 8.4], [13.6, 4.8], [18, 3.4], [22.4, 4.8], [24, 8.4]] },
    ],
    hindernisse: [
      { typ: "werkbank", name: "Werkbank", preis: [500, 500], radius: 0.85, anzahl: 2 },
      { typ: "kiste", name: "Werkzeugkiste", preis: [100, 300], radius: 0.6, anzahl: 5 },
      { typ: "fass", name: "Kupferfass", preis: [150, 350], radius: 0.55, anzahl: 3 },
    ],
    stark: 2,
    deko: [
      { typ: "huette", anzahl: 4, groesse: [1.4, 1.8], kollision: true, wo: "rand" },
      { typ: "palme", anzahl: 6, groesse: [1.0, 1.3], kollision: true, wo: "rand" },
      { typ: "zaun", anzahl: 5, groesse: [0.8, 1.1], kollision: false, wo: "nahWeg" },
      { typ: "blume", anzahl: 8, groesse: [0.35, 0.5], kollision: false, wo: "frei" },
      { typ: "busch", anzahl: 4, groesse: [0.6, 0.9], kollision: false, wo: "frei" },
      { typ: "fackel", anzahl: 5, groesse: [0.5, 0.6], kollision: false, wo: "nahWeg" },
    ],
    dekoFix: [
      { typ: "werkhalle", position: [18, 8.4], groesse: 2.4, kollision: true },
      { typ: "seilbahnmast", position: [1.6, 2.0], groesse: 1.0, kollision: true },
      { typ: "seilbahnmast", position: [11, 2.0], groesse: 1.0, kollision: true },
      { typ: "seilbahnmast", position: [21.5, 2.0], groesse: 1.0, kollision: true },
      { typ: "seilbahnmast", position: [30.6, 2.0], groesse: 1.0, kollision: true },
    ],
    effekte: [],
    musik: { bpm: 108, skala: "A-Moll-Pentatonik", akkorde: ["Am", "F", "C", "Em"], instrumente: ["marimba", "pizzikato-bass", "handclaps", "kalimba"], stimmung: "geschäftig, gemütlich" },
  },
  // ---------------------------------------------------------------- M05
  {
    id: "M05", name: "Regenwald-Terrassen", thema: "Dschungel", stil: "dschungel", schwierigkeit: "mittel", level: 6,
    beschreibung: "Drei Terrassenebenen im Nebelwald. Zwei Wege kommen von oben und kreuzen sich einmal auf einer Überführung.",
    rankaSatz: "Wenn es regnet, rutschen die Rostlinge. Und Feuer geht aus, denk dran!",
    besonderheit: "Regen: Alle 90 s regnet es 12 s lang. Rostlinge sind dann 5 % langsamer, Brennen erlischt sofort.",
    palette: { boden: "#1B7F4C", bodenDunkel: "#0F5C37", moos: "#4FA84A", weg: "#CDB48A", wegRand: "#8E7550", akzent: "#B072E8", erde: "#7A5A3A", nebel: "#EAF4F0" },
    herzbaum: [16, 14.4],
    wege: [
      { id: "w1", abschnitte: [{ von: [25.6, 5.2], bis: [26.9, 8.6], art: "bruecke" }], punkte: [[-1.2, 2.9], [4.5, 2.9], [8, 4.4], [11.5, 3.3], [15.5, 2.8], [19.5, 3.3], [23, 3.5], [25.6, 5.2], [26.9, 8.6], [27.4, 11.8], [25.6, 14.4], [21.5, 15.4], [16, 14.4]] },
      { id: "w2", punkte: [[33.2, 6.8], [28.5, 6.9], [24.5, 7.6], [21, 7.3], [17.5, 8.6], [13.5, 7.8], [10, 8], [6.8, 8.8], [4.6, 11.2], [5.4, 14], [9.5, 15.3], [16, 14.4]] },
    ],
    hindernisse: [
      { typ: "wurzelknoten", name: "Wurzelknoten", preis: [500, 700], radius: 0.85, anzahl: 2 },
      { typ: "fels", name: "Nebelfels", preis: [300, 450], radius: 0.75, anzahl: 3 },
      { typ: "stumpf", name: "Baumstumpf", preis: [150, 250], radius: 0.6, anzahl: 3 },
    ],
    stark: 3,
    deko: [
      { typ: "baum", anzahl: 8, groesse: [1.0, 1.4], kollision: true, wo: "rand" },
      { typ: "orchidee", anzahl: 9, groesse: [0.4, 0.6], kollision: false, wo: "frei" },
      { typ: "farn", anzahl: 10, groesse: [0.5, 0.9], kollision: false, wo: "frei" },
      { typ: "terrasse", anzahl: 5, groesse: [1.6, 2.2], kollision: false, wo: "fern" },
      { typ: "stein", anzahl: 3, groesse: [0.6, 0.9], kollision: true, wo: "fern" },
    ],
    effekte: [{ typ: "regen", zyklus: 90, dauer: 12, warnung: 3, tempo: -0.05 }],
    musik: { bpm: 112, skala: "E-Moll natürlich", akkorde: ["Em", "C", "D", "Bm"], instrumente: ["kalimba", "regenrauschen", "pad", "bass"], stimmung: "verhangen, warm" },
  },
  // ---------------------------------------------------------------- M06
  {
    id: "M06", name: "Algen-Lagune", thema: "Lagune", stil: "lagune", schwierigkeit: "mittel", level: 8,
    beschreibung: "Eine türkise Lagune mit Inselchen und Stegen. Der Weg läuft über Holzstege durch das Wasser und teilt sich an einer Insel.",
    rankaSatz: "Die Strömung schiebt die Rostlinge über die Stege. Bau auf den Inseln!",
    besonderheit: "Strömung: Auf den Stegen sind Rostlinge 10 % schneller. Bunte Pfeile zeigen die Strömung. Eine Weiche teilt den Weg.",
    palette: { boden: "#E8D9A8", bodenDunkel: "#CDB97E", moos: "#9BD36A", weg: "#C79B5C", wegRand: "#8B5A2B", akzent: "#FF8A7A", erde: "#C9A56B", wasser: "#19D3C5", wasserTief: "#3DA9FC", holz: "#B07A45" },
    herzbaum: [5.4, 13.6],
    wege: [
      { id: "w1", ueberWasser: { art: "steg", tempo: 0.1 }, weichen: [{ ziele: ["w1", "w2"] }], punkte: [[-1.2, 4], [3.5, 4.2], [6.6, 5.6], [9, 7.6], [11, 8], [12.6, 10.6], [15.6, 11.6], [18.6, 10.6], [20, 8], [22.6, 6.4], [25.6, 6.6], [27.2, 8.8], [26.6, 11.8], [24, 13.6], [19.5, 14.4], [14.5, 14.6], [10, 14.3], [5.4, 13.6]] },
      { id: "w2", ueberWasser: { art: "steg", tempo: 0.1 }, muendetIn: { weg: "w1" }, punkte: [[11, 8], [12.6, 5.4], [15.6, 4.4], [18.6, 5.4], [20, 8]] },
    ],
    wasser: [
      [[6.2, 1.6], [12, 1.0], [20, 1.2], [27, 1.6], [29.8, 4.5], [30.2, 10], [29.4, 16.6], [22, 17.2], [14, 17.1], [8.4, 16.4], [7.6, 12.2], [5.6, 9.8], [5.2, 6]],
      blob(15.6, 8, 2.2, 1.7, 12, 2),
      blob(22.6, 10.4, 2.2, 1.6, 12, 5),
      blob(13.6, 15.8, 1.6, 0.8, 10, 7),
      blob(26.6, 3.6, 1.3, 0.9, 10, 9),
    ],
    hindernisse: [
      { typ: "muschelfels", name: "Muschelfels", preis: [450, 600], radius: 0.75, anzahl: 2 },
      { typ: "algenklumpen", name: "Algenklumpen", preis: [150, 250], radius: 0.65, anzahl: 2 },
      { typ: "tonne", name: "Treibtonne", preis: [200, 300], radius: 0.55, anzahl: 2 },
    ],
    stark: 2,
    deko: [
      { typ: "palme", anzahl: 9, groesse: [1.0, 1.3], kollision: true, wo: "rand" },
      { typ: "koralle", anzahl: 9, groesse: [0.5, 0.8], kollision: false, wo: "wasser" },
      { typ: "seerose", anzahl: 6, groesse: [0.4, 0.6], kollision: false, wo: "wasser" },
      { typ: "muschel", anzahl: 6, groesse: [0.3, 0.45], kollision: false, wo: "frei" },
      { typ: "busch", anzahl: 4, groesse: [0.6, 0.8], kollision: false, wo: "frei" },
    ],
    effekte: [],
    musik: { bpm: 98, skala: "F-Lydisch", akkorde: ["F", "G", "Am", "Bb"], instrumente: ["steeldrum", "vibraphon", "bass", "shaker"], stimmung: "sonnig, schwebend" },
  },
  // ---------------------------------------------------------------- M07
  {
    id: "M07", name: "Tempel der Kabel", thema: "Ruine + Technik", stil: "tempel", schwierigkeit: "mittel", level: 10,
    beschreibung: "Eine uralte Tempelanlage, in die die Kolonie Kabel und Leuchtadern gelegt hat. Der Weg läuft einmal um den Tempel, zwei Weichen kürzen ab.",
    rankaSatz: "Stell Türme auf die türkisen Platten. Die alten Kabel geben ordentlich Saft!",
    besonderheit: "6 Leuchtplatten: Türme darauf feuern 10 % schneller. Zwei Weichen schicken jeden zweiten Rostling auf eine Abkürzung.",
    palette: { boden: "#7E8C78", bodenDunkel: "#5E6B5A", moos: "#7DBA5A", weg: "#B8BEC8", wegRand: "#8D99AE", akzent: "#19D3C5", erde: "#6B6455", gold: "#F2C14E", stein: "#8D99AE" },
    herzbaum: [16, 9.6],
    wege: [
      { id: "w1", weichen: [{ ziele: ["w1", "w2"] }, { ziele: ["w1", "w3"] }], punkte: [[-1.2, 3.4], [5, 3], [12, 2.8], [19, 2.8], [23.6, 3], [27.4, 4], [28.8, 7.4], [28.8, 11], [27.4, 14], [23.6, 15], [17, 15.3], [10.6, 15], [6.2, 14.4], [4.2, 11.6], [4.4, 8], [6.8, 6.2], [10, 6.8], [12.6, 9], [16, 9.6]] },
      { id: "w2", muendetIn: { weg: "w1" }, punkte: [[23.6, 3], [24.8, 6.6], [24.8, 11.4], [23.6, 15]] },
      { id: "w3", muendetIn: { weg: "w1" }, punkte: [[10.6, 15], [11.4, 12.4], [12.6, 9]] },
    ],
    hindernisse: [
      { typ: "steinkopf", name: "Steinkopf", preis: [700, 900], radius: 0.85, anzahl: 2 },
      { typ: "saeule", name: "Umgestürzte Säule", preis: [350, 500], radius: 0.75, anzahl: 4 },
      { typ: "wurzelgeflecht", name: "Wurzelgeflecht", preis: [200, 300], radius: 0.65, anzahl: 4 },
    ],
    stark: 3,
    deko: [
      { typ: "saeulenrest", anzahl: 6, groesse: [0.7, 1.0], kollision: true, wo: "fern" },
      { typ: "statue", anzahl: 3, groesse: [1.0, 1.3], kollision: true, wo: "rand" },
      { typ: "farn", anzahl: 8, groesse: [0.5, 0.8], kollision: false, wo: "frei" },
      { typ: "kabel", anzahl: 7, groesse: [0.8, 1.4], kollision: false, wo: "frei" },
      { typ: "baum", anzahl: 5, groesse: [1.0, 1.3], kollision: true, wo: "rand" },
    ],
    dekoFix: [{ typ: "tempel", position: [16, 6.6], groesse: 2.6, kollision: true }],
    platten: { art: "leuchtplatte", anzahl: 6, radius: 0.65 },
    effekte: [],
    musik: { bpm: 118, skala: "D-Moll harmonisch", akkorde: ["Dm", "Bb", "A", "Dm"], instrumente: ["synth-bass", "marimba", "taiko"], stimmung: "geheimnisvoll, treibend" },
  },
  ...SPECS_B,
  ...SPECS_C,
];

/** Karten im neuen, detailreichen Look (eigene Szenen) lösen die alten Beschreibungen ab. */
for (const neu of [...SPECS_NEU, ...SPECS_GRUEN, ...SPECS_TROCKEN, ...SPECS_INDUSTRIE, ...SPECS_BESONDERS]) SPECS[SPECS.findIndex((s) => s.id === neu.id)] = neu;

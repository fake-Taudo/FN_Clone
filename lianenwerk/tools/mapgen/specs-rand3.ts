// Karten nach Vorlage, dritter Teil (M33–M35): Laufbahn mit vier Kreisen, Waldwege mit hohlen Baumstämmen und eine
// Wüstenstraße mit Wendeplatz. Die Punkte stehen wie in specs-rand2.ts in Bildpunkten der Vorlagen (2532 × 1170).
import type { MapSpec } from "./lib";
import type { Vec } from "../../packages/sim/src/types";
import { glatt, rect, strasse } from "./shapes";
import { ort } from "./specs-rand";

const r2 = (v: number) => Math.round(v * 100) / 100;
/** Ellipsenbogen von Winkel a nach b (Grad, im Uhrzeigersinn steigend). */
function bogen([cx, cy]: Vec, rx: number, ry: number, a: number, b: number): Vec[] {
  const n = Math.max(2, Math.round(Math.abs(b - a) / 15)), out: Vec[] = [];
  for (let i = 0; i <= n; i++) { const w = ((a + ((b - a) * i) / n) * Math.PI) / 180; out.push([r2(cx + Math.cos(w) * rx), r2(cy + Math.sin(w) * ry)]); }
  return out;
}
/** Hängt Wegstücke aneinander; der gemeinsame Punkt zweier Stücke bleibt nur einmal stehen. */
const kette = (...teile: Vec[][]): Vec[] => { const out: Vec[] = []; for (const t of teile) for (const p of t) { const l = out[out.length - 1]; if (!l || Math.hypot(l[0] - p[0], l[1] - p[1]) > 0.12) out.push(p); } return out; };

const F = ort(1.04), L = ort(1.06), W = ort(1.08);

// ---------------------------------------------------------------- Laufbahn: vier Kreise, die sich berühren
const LINKS = F(829, 0)[0], RECHTS = F(1327, 0)[0], OBEN = 363 / 65, UNTEN = 807 / 65;
const RX = (RECHTS - LINKS) / 2, RY = (UNTEN - OBEN) / 2;
const kreis = (x: number, y: number, a: number, b: number) => bogen([x, y], RX, RY, a, b);
const EIN = F(1245, 0)[0], AUS = F(1422, 0)[0];
/** Winkel, an dem eine senkrechte Linie bei `x` oben auf den rechten Kreis trifft. */
const winkel = (x: number) => 270 + (Math.asin((x - RECHTS) / RX) * 180) / Math.PI;
const rand = (x: number) => r2(OBEN - RY * Math.cos(Math.asin((x - RECHTS) / RX)));
/** Jeder Kreis einmal ganz herum: an den Berührungspunkten wechseln die Ballons die Drehrichtung. */
const RUNDEN = kette(
  [[EIN, -1.2], [EIN, 0.4], [EIN, 1.1], [EIN, r2(rand(EIN) - 0.55)], [EIN, r2(rand(EIN) - 0.2)]],
  kreis(RECHTS, OBEN, winkel(EIN) - 5, 90), kreis(RECHTS, UNTEN, 270, 540), kreis(LINKS, UNTEN, 0, -90), kreis(LINKS, OBEN, 90, 450),
  kreis(LINKS, UNTEN, -90, -360), kreis(RECHTS, UNTEN, 180, 270), kreis(RECHTS, OBEN, 90, winkel(AUS) + 5 - 360),
  [[AUS, r2(rand(AUS) - 0.2)], [AUS, r2(rand(AUS) - 0.55)], [AUS, 1.1], [AUS, 0.4], [AUS, -1.2]],
);
const BECKEN: [number, number] = [172 / 65 * 1.04, 130 / 65];

// ---------------------------------------------------------------- Straßenende: Mittellinie und zwei Spuren
const MITTE: Vec[] = [
  [-1.4, W(0, 581)[1]], [0, W(0, 581)[1]], W(300, 581), W(400, 581), W(455, 579), W(502, 556), W(522, 512), W(538, 458), W(566, 400), W(606, 360), W(662, 334), W(727, 326), W(792, 338), W(846, 374),
  W(880, 424), W(902, 484), W(920, 536), W(948, 570), W(1000, 580), W(1080, 580), W(1160, 580), W(1216, 583), W(1256, 602), W(1278, 642), W(1292, 694), W(1320, 748), W(1364, 796), W(1420, 824),
  W(1480, 832), W(1540, 820), W(1594, 786), W(1630, 734), W(1648, 680), W(1664, 626), W(1696, 590), W(1746, 581), W(1800, 581), W(1838, 581),
];
/** Dichte, glatte Mittellinie (Catmull-Rom), damit beide Spuren überall gleich weit daneben liegen. */
function dicht(p: Vec[], je = 6): Vec[] {
  const out: Vec[] = [], at = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < je; k++) {
    const t = k / je, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as Vec);
  }
  out.push(p[p.length - 1]);
  return out;
}
const SPUR = 0.385;
/** Spur neben der Mittellinie: `o` < 0 liegt in Fahrtrichtung links. Punkte etwa alle 0,7 Zellen. */
function spur(o: number): Vec[] {
  const q = dicht(MITTE), out: Vec[] = [];
  q.forEach((p, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const n: Vec = [r2(p[0] - ((b[1] - a[1]) / l) * o), r2(p[1] + ((b[0] - a[0]) / l) * o)], v = out[out.length - 1];
    if (!v || Math.hypot(v[0] - n[0], v[1] - n[1]) > 0.66 || i === q.length - 1) out.push(n);
  });
  return out;
}
const WENDE = W(1838, 581);

export const SPECS_RAND3: MapSpec[] = [
  // ---------------------------------------------------------------- M33
  {
    id: "M33", fassung: 2, name: "Laufbahn", thema: "Sportplatz", stil: "laufbahn", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Vier weiße Kreise auf roter Tartanbahn: Die Ballons drehen jede Runde einmal und laufen oben wieder hinaus.",
    rankaSatz: "Wo sich zwei Kreise berühren, kommen sie zweimal vorbei. Da gehört ein Affe hin!",
    besonderheit: "In den zwei halbrunden Becken ist Platz für Boote. Die Uhr am Rand zählt deine Zeit auf der Bahn.",
    palette: { boden: "#E2562A", bodenDunkel: "#A83418", moos: "#FF8A4A", weg: "#F6D3BE", wegRand: "#C4492A", akzent: "#FFC02E", erde: "#8E2E14", wasser: "#2FD8D6", wasserTief: "#149AA4" },
    pfeile: { zahl: 4, strecke: 9 }, wegBreite: 0.54,
    wege: [{ id: "w1", punkte: RUNDEN }],
    wasser: [
      [...bogen(F(824, 317), BECKEN[0], BECKEN[1], 180, 360)],
      [...bogen(F(1325, 853), BECKEN[0], BECKEN[1], 0, 180)],
    ],
    sperrflaechen: [
      { art: "bauwerk", punkte: [F(617, 320), F(1031, 320), F(1031, 357), F(617, 357)] },
      { art: "bauwerk", punkte: [F(1118, 811), F(1532, 811), F(1532, 850), F(1118, 850)] },
      { art: "bauwerk", punkte: [F(1766, 700), F(1828, 606), F(1976, 760), F(1912, 850)] },
    ],
    hindernisse: [
      { typ: "huerde", name: "Hürde", preis: [300, 450], radius: 0.82, anzahl: 3, orte: [F(828, 480), F(1325, 700), F(505, 300)] },
      { typ: "ballnetz", name: "Ballnetz", preis: [200, 300], radius: 0.72, anzahl: 2, orte: [F(1650, 590), F(505, 840)] },
      { typ: "huetchen", name: "Hütchen", preis: [100, 200], radius: 0.6, anzahl: 3, orte: [F(1640, 250), F(1660, 1000), F(480, 560)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 122, skala: "G-Dur", akkorde: ["G", "C", "Em", "D"], instrumente: ["blech", "vibraphon", "bass", "trommel"], stimmung: "sportlich, heiter" },
  },
  // ---------------------------------------------------------------- M34
  {
    id: "M34", fassung: 2, name: "Hohle Stämme", thema: "Regenwald", stil: "hohlstamm", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Lehmwege teilen den Wald in Beete. Sechs hohle Baumstämme liegen quer, und die Ballons laufen mitten hindurch.",
    rankaSatz: "Im Baumstamm trifft sie keiner! Stell deine Affen lieber an die Wege dazwischen.",
    besonderheit: "Sechs hohle Baumstämme: Darin sind die Ballons versteckt und lassen sich nicht treffen.",
    palette: { boden: "#6E4A1A", bodenDunkel: "#3A220E", moos: "#B8A01E", weg: "#9A4424", wegRand: "#5E2A16", akzent: "#E8D84A", erde: "#4E2C12", wasser: "#4FC2A8", wasserTief: "#2A8E80" },
    pfeile: { zahl: 4, strecke: 9 }, wegBreite: 0.8,
    wege: [{
      id: "w1",
      punkte: strasse([[-1.2, 3.58], L(636, 233), L(636, 952), L(957, 952), L(957, 207), L(1232, 207), L(1232, 952), L(1545, 952), L(1545, 233), L(1722, 233), L(1722, 444), L(458, 444), L(458, 684), L(1735, 684), L(1735, 857), [-1.2, 857 / 65]], 0.62),
      abschnitte: [
        { von: L(700, 952), bis: L(900, 952), art: "tunnel" }, { von: L(1000, 207), bis: L(1190, 207), art: "tunnel" }, { von: L(1292, 952), bis: L(1492, 952), art: "tunnel" },
        { von: L(1672, 233), bis: L(1722, 350), art: "tunnel" }, { von: L(524, 444), bis: L(458, 562), art: "tunnel" }, { von: L(1680, 684), bis: L(1735, 752), art: "tunnel" },
      ],
    }],
    wasser: [[L(1010, 484), L(1050, 478), L(1093, 477), L(1136, 478), L(1176, 484), L(1192, 498), L(1196, 535), L(1197, 569), L(1196, 604), L(1192, 640), L(1176, 654), L(1136, 660), L(1093, 661), L(1050, 660), L(1010, 654), L(994, 640), L(990, 604), L(989, 569), L(990, 535), L(994, 498)]],
    sperrflaechen: [
      { art: "bauwerk", punkte: rect(L(668, 0)[0], 13.2, L(930, 0)[0], 16.1) },
      { art: "bauwerk", punkte: rect(L(974, 0)[0], 1.55, L(1216, 0)[0], 4.5) },
      { art: "bauwerk", punkte: rect(L(1262, 0)[0], 13.2, L(1524, 0)[0], 16.1) },
      { art: "bauwerk", punkte: rect(L(1630, 0)[0], 3.3, L(1818, 0)[0], 6.75) },
      { art: "bauwerk", punkte: rect(L(354, 0)[0], 6.25, L(566, 0)[0], 10.1) },
      { art: "bauwerk", punkte: rect(L(1642, 0)[0], 10.2, L(1830, 0)[0], 12.9) },
      { art: "dickicht", punkte: [[-1, 4.7], [0.6, 4.9], [1.7, 6.2], [1.2, 7.6], [1.5, 9.2], [2.1, 10.6], [1.4, 12.1], [-1, 12.4]] },
      { art: "dickicht", punkte: [[-1, 14.4], [1.6, 14.7], [3.4, 15.8], [4.6, 17], [5.2, 19], [-1, 19]] },
      { art: "dickicht", punkte: [[33, 5.3], [31, 5.9], [29.6, 7.6], [30, 9], [30.6, 10.2], [33, 10.6]] },
      { art: "dickicht", punkte: [[33, 13.4], [30.4, 13.8], [28.8, 15.2], [26.6, 16.2], [25.6, 17.2], [25, 19], [33, 19]] },
      { art: "dickicht", punkte: [[-1, -1], [-1, 1.5], [1.6, 1.3], [3.6, 1.5], [5, 0.7], [5.8, -1]] },
      { art: "dickicht", punkte: [[26.4, -1], [26.8, 0.8], [28.4, 1.5], [30.2, 1.9], [33, 2.2], [33, -1]] },
    ],
    hindernisse: [
      { typ: "moosfels", name: "Moosstein", preis: [300, 450], radius: 0.78, anzahl: 3, orte: [L(800, 565), L(1388, 772), L(800, 320)] },
      { typ: "riesenpilz", name: "Riesenpilz", preis: [200, 350], radius: 0.7, anzahl: 3, orte: [L(1388, 565), L(800, 772), L(1095, 925)] },
      { typ: "waldfarn", name: "Waldfarn", preis: [100, 150], radius: 0.64, anzahl: 2, orte: [L(1380, 330), L(520, 772)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 90, skala: "A-Moll", akkorde: ["Am", "F", "G", "Em"], instrumente: ["marimba", "floete", "bass", "regenstab"], stimmung: "feucht, geheimnisvoll" },
  },
  // ---------------------------------------------------------------- M35
  {
    id: "M35", fassung: 2, name: "Straßenende", thema: "Wüste", stil: "strassenende", schwierigkeit: "anfaenger", level: 1,
    beschreibung: "Eine Straße mitten im Nichts hört einfach auf: Die Ballons fahren bis ans Ende, wenden und kommen zurück.",
    rankaSatz: "Alles kommt zweimal vorbei, erst hin, dann zurück. Am Ende der Straße wenden sie!",
    besonderheit: "Hin auf der einen Spur, zurück auf der anderen. Im Wasserloch ist Platz für Boote.",
    palette: { boden: "#E0A850", bodenDunkel: "#A8662A", moos: "#F2C878", weg: "#5C4A42", wegRand: "#3E302A", akzent: "#E8C02A", erde: "#8A4E1E", wasser: "#2F8C78", wasserTief: "#2A5050" },
    pfeile: { zahl: 4, strecke: 11 }, wegBreite: 0.8,
    wege: [{ id: "w1", punkte: kette(spur(-SPUR), bogen(WENDE, SPUR, SPUR, -60, 60), spur(SPUR).reverse()) }],
    wasser: [glatt([W(1475, 452), W(1562, 470), W(1606, 528), W(1612, 610), W(1592, 694), W(1548, 756), W(1475, 786), W(1408, 764), W(1362, 702), W(1338, 606), W(1344, 524), W(1396, 466)], 1)],
    sperrflaechen: [],
    hindernisse: [
      { typ: "saguaro", name: "Großer Kaktus", preis: [300, 500], radius: 0.8, anzahl: 4, orte: [W(508, 262), W(1732, 318), W(1160, 176), W(500, 1084)] },
      { typ: "saeulenkaktus", name: "Säulenkaktus", preis: [200, 250], radius: 0.56, anzahl: 2, orte: [W(1562, 246), W(1186, 716)] },
      { typ: "reifenstapel", name: "Reifenstapel", preis: [100, 150], radius: 0.7, anzahl: 2, orte: [W(724, 540), W(1850, 716)] },
    ],
    stark: 0, deko: [], effekte: [],
    musik: { bpm: 100, skala: "E-Mixolydisch", akkorde: ["E", "D", "A", "E"], instrumente: ["gitarre", "wind", "bass", "shaker"], stimmung: "weit, heiß, gelassen" },
  },
];

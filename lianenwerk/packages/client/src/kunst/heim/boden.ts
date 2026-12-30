// Boden des Homescreens: Platz mit Steinen, zwei Wiesen, Strand und Meer. Eine einzige Ebene ab y = 395; die Szene schert
// sie beim Bewegen, dadurch verhält sie sich wie eine echte liegende Fläche.
import { bild, eck, fleck, gras, kurve, m, oval, strich, wuerfel, z } from "./mal";

const LINKS = "446,470 520,462 600,444 700,400 800,380 900,384 985,392 1008,408 1004,428 962,448 918,462 886,482 862,512 842,548 838,584 850,612 858,632 846,656 812,676 760,689 700,694 630,688 560,666 500,634 440,592 408,562 380,540";
const RECHTS = "1250,388 1300,384 1400,390 1560,420 1700,440 1790,452 1808,500 1800,560 1764,602 1700,634 1640,664 1580,684 1510,694 1440,688 1386,668 1358,640 1356,618 1372,592 1378,560 1374,530 1352,502 1316,478 1270,456 1240,432 1232,412";

/** Unregelmäßiger, flacher Pflasterstein mit Schattenkante. */
function stein(x: number, y: number, rx: number, ry: number, f: string, w: () => number): string {
  const p = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, k = 0.9 + w() * 0.16; return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k] as [number, number]; });
  const d = kurve(p);
  return `<path d="${d}" fill="#7D7358" opacity=".22" transform="translate(0 ${z(ry * 0.2)})"/><path d="${d}" fill="${f}"/>`;
}
/** Gruppe grauer Platten unter Truhe und Affen. */
const platten = (l: [number, number, number, number][]): string => l.map(([x, y, a, b]) => oval(x, y + 5, a, b, "#6F6A5C", 0.55)).join("") + l.map(([x, y, a, b], i) => m(kurve([[x - a, y], [x - a * 0.6, y - b * 0.85], [x + a * 0.1, y - b], [x + a * 0.75, y - b * 0.7], [x + a, y + b * 0.1], [x + a * 0.6, y + b * 0.85], [x - a * 0.1, y + b], [x - a * 0.72, y + b * 0.72]]), i % 2 ? "#A39C8E,#8C8578" : "#ABA598,#928B7E", { licht: ["#C2BCAE", 0, 3] })).join("");
/** Kiesel mit türkisem Fuß. */
export const kiesel = (x: number, y: number, b: number, h: number): string => oval(x + 4, y - 1, b * 0.56, h * 0.16, "#8E7A46", 0.35) + m(`M${x - b / 2} ${y - h * 0.2}C${x - b * 0.5} ${y - h * 0.72} ${x - b * 0.26} ${y - h} ${x} ${y - h}C${x + b * 0.3} ${y - h} ${x + b * 0.5} ${y - h * 0.7} ${x + b / 2} ${y - h * 0.24}C${x + b * 0.46} ${y + h * 0.03} ${x - b * 0.46} ${y + h * 0.05} ${x - b / 2} ${y - h * 0.2}Z`, "#9AA596,#87968A@.42,#5F857D@.62,#33706C@.86,#2C6466", { innen: `<path d="M${x - b * 0.5} ${y - h * 0.44}Q${x} ${y - h * 0.26} ${x + b * 0.5} ${y - h * 0.5}V${y - h * 0.3}Q${x} ${y - h * 0.08} ${x - b * 0.5} ${y - h * 0.26}Z" fill="#4C7F79" opacity=".55"/>` });

/** Lichtflecken auf dem Wasser. */
function glitzer(saat: number, n: number): string {
  const w = wuerfel(saat + 77); let s = "";
  for (let i = 0; i < n; i++) { const x = -280 + w() * 2760, t = w() ** 1.6, mitte = Math.abs(x - 1100) < 620 ? 960 + 60 * (1 - Math.abs(x - 1100) / 620) : 890, y = mitte + 26 + t * 460, b = 26 + t * 70; s += `<path d="M${z(x)} ${z(y)}Q${z(x + b * 0.5)} ${z(y - 5 - t * 5)} ${z(x + b)} ${z(y)}Q${z(x + b * 0.5)} ${z(y + 2)} ${z(x)} ${z(y)}Z" fill="${w() > 0.5 ? "#BFF3EE" : "#A5EBE8"}" opacity="${z(0.35 + w() * 0.4)}"/>`; }
  return s;
}
export function boden(): string {
  const w = wuerfel(41);
  // Platz: hinten klein und dunkel, vorn groß und hell
  const ton = ["#C9C0A4", "#BDB496", "#D3CBB2", "#B2A98C"]; let steine = "";
  for (let r = 0; r < 13; r++) {
    const k = r / 12, y = 408 + 250 * k ** 1.12, g = 20 + 40 * k, links = 860 + (k < 0.4 ? 110 * (0.4 - k) : 0) - 14, rechts = 1390 - (k > 0.75 ? (k - 0.75) * 120 : 0) + (k < 0.3 ? -100 * (0.3 - k) * 3 : 0);
    for (let x = links + w() * 40; x < rechts; x += g * (2.1 + w() * 1.6)) if (w() > 0.3) steine += stein(x + g, y + (w() - 0.5) * 12, g * (0.72 + w() * 0.42), g * (0.24 + w() * 0.1), ton[Math.floor(w() * 4)], w);
  }
  const vorn = ([[1090, 640, 62, 16, "#EAE3CC"], [1290, 638, 48, 19, "#EDE5D6"], [1330, 650, 34, 12, "#E7DFCC"], [1250, 662, 40, 16, "#EFE8D2"], [1296, 664, 30, 16, "#C9C1AE"], [950, 672, 32, 12, "#EFE9D6"], [990, 684, 30, 14, "#CFC9B4"], [1084, 684, 58, 20, "#DDD6BE"], [1156, 684, 22, 9, "#FAF4E0"], [1204, 680, 34, 16, "#D3CCB6"], [1020, 655, 40, 14, "#E2DBC4"], [906, 660, 24, 9, "#EFE9D6"], [1180, 650, 44, 15, "#CFC8B2"]] as [number, number, number, number, string][]).map(([x, y, a, b, f]) => stein(x, y, a, b, f, w)).join("");
  const platz = "880,395 1000,392 1250,392 1300,420 1420,500 1410,620 1350,668 1290,684 1210,698 1100,706 1010,700 940,690 880,672 830,640 820,560 860,460";
  const wiese = (p: string) => { const d = kurve(p); return `<path d="${d}" fill="#7E9A35" transform="translate(0 9)"/>` + m(d, "#9DB944,#A8C148@.35,#AECA48@.72,#A6C545"); };
  const rand = (p: string) => m(kurve(p), "#B7D34A/0,#B7D34A/0@.5,#B9D64C@.82,#A0BE46", { innen: `<path d="${kurve(p)}" fill="none" stroke="#8CAB3F" stroke-width="26" opacity=".55"/><path d="${kurve(p)}" fill="none" stroke="#C3DD54" stroke-width="7" opacity=".85" transform="translate(0 -9)"/>` });
  const halme = (l: [number, number, number][]) => l.map(([x, y, h], i) => gras(x, y, h, i % 3 ? "#C5DE50" : "#B3D148", 4, i + 2)).join("");
  const sandflecken = ([[90, 640, 200, 26], [420, 640, 180, 30], [330, 730, 190, 18], [560, 716, 130, 14], [1720, 712, 170, 22], [1900, 668, 120, 18], [2120, 724, 260, 26], [2080, 640, 120, 16], [1560, 752, 160, 12], [-300, 700, 300, 40], [2600, 690, 320, 40]] as const).map(([x, y, a, b]) => oval(x, y, a, b, "#EAC983", 0.75)).join("");
  const hellflecken = ([[414, 654, 20, 8], [396, 682, 16, 8], [622, 716, 14, 7], [580, 716, 8, 4], [1690, 680, 15, 8], [1728, 678, 10, 5], [1594, 722, 14, 8], [1540, 742, 12, 6], [1350, 714, 20, 9], [1320, 734, 14, 6], [600, 744, 16, 5], [250, 706, 13, 6], [60, 716, 18, 7], [1960, 742, 18, 7], [2140, 690, 13, 6], [1880, 640, 18, 9]] as const).map(([x, y, a, b]) => oval(x, y, a, b, "#FBE9B4")).join("");
  // Meer: Schaumkante, dann in Stufen tiefer
  const ufer = "-900,760 -500,778 -100,790 60,798 200,814 330,850 480,884 640,914 780,946 940,976 1100,984 1270,972 1420,936 1540,892 1650,846 1780,794 1920,772 2100,760 2400,752 2700,768 3100,744";
  const welle = (dy: number, k: number, f: string) => `<path d="${kurve(ufer.split(" ").map((q) => { const [x, y] = q.split(",").map(Number); return [x, y + dy + Math.sin(x * 0.011 + k * 2) * 7 * k] as [number, number]; }), false)}V1900H-900Z" fill="${f}"/>`;
  return bild("-300 380 2800 1520", m(eck("-900,470 3100,470 3100,1100 -900,1100"), "#E9C783,#F0CF8C@.25,#F3D694@.45,#F4D998")
    + fleck(1100, 780, 560, 140, "#FFEDB4", 0.75) + sandflecken + hellflecken
    + `<path d="M-900 742Q-300 760 60 742Q300 772 520 834Q760 900 1000 930Q1240 940 1400 890Q1600 800 1800 736Q2000 706 2300 710Q2700 720 3100 700V1000H-900Z" fill="#E6C47E" opacity=".45"/>`
    + `<path d="M860 395H1262L1420 500V680H820V520Z" fill="#A59A74" opacity="0"/>` + m(kurve(platz), "#9F936C,#A89C78@.18,#B7AB8D@.45,#C4BA9F@.75,#D2CAB0") + `<g opacity=".78">${steine}</g>` + vorn
    + fleck(1105, 640, 190, 34, "#6B5E45", 0.55)
    + wiese(LINKS) + rand(LINKS) + wiese(RECHTS) + rand(RECHTS)
    // Schatten der Bauten
    + fleck(880, 460, 130, 22, "#5E7A2A", 0.6) + fleck(765, 540, 120, 26, "#5E7A2A", 0.6) + fleck(1330, 452, 90, 18, "#55712A", 0.65) + fleck(1460, 548, 130, 24, "#5E7A2A", 0.6) + fleck(1740, 590, 60, 12, "#4F6B26", 0.75) + fleck(640, 548, 46, 12, "#5E7A2A", 0.6) + fleck(1630, 542, 46, 12, "#5E7A2A", 0.6)
    + platten([[660, 618, 24, 14], [806, 596, 18, 10], [682, 636, 30, 18], [752, 650, 48, 20], [786, 636, 36, 15], [812, 626, 24, 10], [726, 620, 60, 22], [706, 660, 34, 12], [650, 634, 18, 9], [790, 658, 26, 10], [818, 608, 18, 8]])
    + platten([[1430, 608, 24, 12], [1560, 556, 36, 13], [1610, 596, 34, 17], [1572, 624, 46, 18], [1520, 634, 52, 22], [1470, 626, 30, 12], [1500, 600, 66, 24], [1590, 640, 26, 10], [1450, 580, 26, 12], [1612, 566, 26, 11], [1486, 652, 30, 11], [1546, 652, 34, 12], [1432, 634, 20, 9]])
    + halme([[520, 520, 30], [570, 560, 34], [608, 572, 28], [474, 478, 26], [850, 536, 46], [838, 590, 54], [856, 630, 48], [824, 652, 40], [886, 520, 40], [990, 420, 54], [1002, 410, 44], [966, 446, 40], [560, 470, 34], [618, 452, 42], [530, 466, 26]])
    + halme([[1244, 430, 38], [1256, 398, 40], [1280, 462, 28], [1306, 482, 34], [1322, 490, 28], [1376, 536, 38], [1382, 505, 32], [1412, 604, 50], [1420, 636, 40], [1392, 632, 38], [1590, 446, 40], [1614, 452, 52], [1632, 446, 38], [1688, 530, 30], [1700, 548, 24], [1660, 640, 22], [1760, 480, 26]])
    + kiesel(536, 702, 72, 62) + kiesel(858, 672, 50, 32) + kiesel(1622, 696, 66, 38) + kiesel(1668, 660, 34, 20)
    + `<path d="${kurve(ufer.split(" ").map((q) => q.split(",").map(Number) as [number, number]), false)}V1900H-900Z" fill="#D9B670" opacity=".6" transform="translate(0 -12)"/>`
    + welle(0, 0, "#D6F8F3") + welle(16, 0.6, "#B4F0EA") + welle(44, 1, "#8FE6DB") + welle(84, 1.4, "#6FD6D8") + welle(150, 1.7, "#5AC4D4") + welle(260, 2, "#45B0C8") + welle(430, 2.2, "#349CBA") + glitzer(0, 46));
}

/** Schaumsaum und Glitzern; ein eigenes Bild, das sacht vor- und zurückgleitet. */
export function schaum(): string {
  const p = "-900,764 -500,782 -100,794 60,802 200,818 330,854 480,888 640,918 780,950 940,980 1100,988 1270,976 1420,940 1540,896 1650,850 1780,798 1920,776 2100,764 2400,756 2700,772 3100,748";
  return bild("-300 730 2800 700", strich(kurve(p, false), 9, "#FFFFFF", 0.85) + strich(kurve(p.split(" ").map((q) => { const [x, y] = q.split(",").map(Number); return [x, y + 24 + Math.sin(x * 0.02) * 6] as [number, number]; }), false), 5, "#EFFFFC", 0.6) + glitzer(1, 60));
}

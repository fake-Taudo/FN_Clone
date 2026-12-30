// Bauten des Homescreens: Uhrenhaus, zwei Strohdachhütten, Windmühle, Affenbrunnen. Jeder Bau besteht aus mehreren Bildern
// in eigener Tiefe (hinten, vorn), damit er sich beim Bewegen räumlich verhält.
import { bild, dunkler, eck, ei, fleck, gras, heller, kurve, m, oval, strich, v, wuerfel, z } from "./mal";

type Punkt = [number, number];
/** Ein rundes Dachblatt vom Ansatz zur Spitze. */
function dachblatt(a: Punkt, b: Punkt, breit: number, f: string, o: { spitze?: string; rippe?: boolean } = {}): string {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, p = (t: number, s: number): Punkt => [a[0] + dx * t + nx * breit * s, a[1] + dy * t + ny * breit * s];
  const q = (pt: Punkt) => `${z(pt[0])} ${z(pt[1])}`;
  const d = `M${q(p(0, 0.34))}C${q(p(0.3, 0.44))} ${q(p(0.55, 0.62))} ${q(p(0.78, 0.52))}C${q(p(0.94, 0.42))} ${q(p(1.01, 0.2))} ${q(p(1, 0))}C${q(p(1.01, -0.2))} ${q(p(0.94, -0.42))} ${q(p(0.78, -0.52))}C${q(p(0.55, -0.62))} ${q(p(0.3, -0.44))} ${q(p(0, -0.34))}Z`;
  const dunkel = o.spitze ?? dunkler(f, 0.24);
  return m(d, f, { schatten: [dunkler(f, 0.16), nx * breit * 0.1, ny * breit * 0.1], licht: [heller(f, 0.22), -nx * breit * 0.07, -ny * breit * 0.07],
    innen: `<path d="M${q(p(0.8, 0.7))}Q${q(p(0.9, 0))} ${q(p(0.8, -0.7))}L${q(p(1.1, -0.7))}L${q(p(1.1, 0.7))}Z" fill="${dunkel}" opacity=".55"/>` + (o.rippe === false ? "" : strich(`M${q(p(0.5, 0.05))}L${q(p(0.93, 0))}`, breit * 0.045, dunkler(f, 0.34), 0.7)) }) + strich(d, 1.4, dunkler(f, 0.42), 0.55);
}
/** Strohdach mit Schopf, grünem Seil und zwei Reihen großer Blätter. Mitte (0,0) = Mitte des Seils. */
function strohdach(o: { b?: number; tief?: number; schraeg?: number } = {}): { hinten: string; vorn: string } {
  const b = o.b ?? 1, tief = o.tief ?? 0, sch = o.schraeg ?? 0;
  // Schürze: lange Blätter vom Seil bis zur Traufe, Spitzen auf einer Ellipse; von den Seiten zur Mitte gezeichnet
  const kranz = (n: number, rx: number, ry: number, cy: number, ax: number, ay: number, breit: number, f: (t: number) => string) => [...Array(n).keys()].map((i) => (i + 0.5) / n).sort((p, q) => Math.abs(q - 0.5) - Math.abs(p - 0.5)).map((t) => { const w = Math.PI * (1.04 - t * 1.08), x = Math.cos(w), y = Math.sin(w); return dachblatt([x * ax + sch * 0.2, ay + y * 10], [x * rx + sch, cy + y * ry + (Math.round(t * n) % 2 ? 0 : 5)], breit * (0.46 + y * 0.58), f(t)); }).join("");
  const licht = (t: number) => (t < 0.2 ? "#E58534" : t < 0.42 ? "#EF9440" : t < 0.72 ? "#F09642" : "#E8893A");
  const vorn = `<path d="M${-100 * b} 62Q0 ${110 + tief} ${104 * b} 54L${92 * b} 84Q0 ${124 + tief} ${-88 * b} 88Z" fill="#5A2E12" opacity=".55"/>`
    + kranz(12, 128 * b, 46 + tief, 62, 40 * b, 8, 52, (t) => dunkler(licht(t), 0.2)) + kranz(11, 140 * b, 38 + tief, 58, 44 * b, 0, 60, licht)
    + kranz(7, 70 * b, 22, 24, 46 * b, -4, 40, (t) => (t < 0.3 ? "#F09A46" : "#F5A850")) + fleck(-16, 34, 80, 26, "#FFCE84", 0.45);
  // Schopf hinter und vor dem Seil
  const schopf = [[-68, -62, 25, "#EE8E3E"], [58, -66, 25, "#E98A3A"], [-42, -84, 30, "#F0913C"], [34, -90, 29, "#EE8E3C"], [-5, -100, 32, "#F2953F"]].map(([x, y, w, f]) => dachblatt([(x as number) * 0.5 * b, 0], [(x as number) * b, y as number], w as number, f as string, { spitze: heller(f as string, 0.12) })).join("")
    + [[-58, -36, 24], [52, -42, 24], [-34, -52, 28], [26, -58, 28], [-4, -50, 30]].map(([x, y, w]) => dachblatt([x * 0.7 * b, 6], [x * b, y], w, "#F6AC58", { spitze: "#FFC987" })).join("");
  // Gedrehtes Seil
  const seil = `<path d="M${-54 * b}-14Q0 4 ${54 * b}-22V${14}Q0 34 ${-52 * b} 16Z" fill="#6E9A2C"/>` + [-40, -14, 13, 38].map((x, i) => m(kurve([[x * b - 20, -13 + i * -1], [x * b - 4, -16 - i], [x * b + 16, -3 - i * 1.5], [x * b + 20, 13 - i * 2], [x * b + 6, 18 - i], [x * b - 14, 6 - i]]), "#C6E052,#A3C940@.5,#7DAF30", { schatten: ["#6F9E2C", -3, -5], licht: ["#DDF07E", 2, 5] })).join("");
  return { hinten: schopf, vorn: vorn + seil };
}

// ---------- Uhrenhaus ----------
const bretter = (p: [number, number, number, number][], f: string, w = 3) => p.map(([a, b, c, d]) => strich(`M${a} ${b}L${c} ${d}`, w, f, 0.6)).join("");
export function uhrenhaus(): string {
  return bild("728 118 260 340",
    // Seitenwand und Vorderwand
    m(eck("766,240 806,244 812,440 786,440 780,330"), "#A8551F,#8C4418", { r: "u", innen: bretter([[760, 290, 812, 296], [760, 336, 812, 344], [760, 384, 812, 394]], "#5F2C0E") })
    + m(eck("800,250 876,150 942,216 940,440 808,440"), "#A34F1B,#C8782F@.3,#D0823A@.62,#B4642A", { innen: `<path d="M800 250L876 150L942 216V250L878 186L800 280Z" fill="#7A3512" opacity=".7"/>` + bretter([[800, 262, 942, 244], [800, 292, 942, 270], [800, 322, 942, 300], [800, 352, 942, 330], [866, 280, 868, 296], [912, 252, 913, 272]], "#7A3813", 3.5) })
    // Rechte Dachseite: Unterseite und Brett
    + m(eck("878,136 890,140 962,234 948,246 872,160"), "#8A4A18") + m(eck("880,132 890,132 970,226 958,243 950,240 874,152"), "#E3A245,#C98830@.5,#A96C22", { licht: ["#F7C770", -2, 5] })
    // Linke Dachfläche
    + m(eck("738,236 806,147 880,131 800,252 796,254"), "#F2B558,#E6A145@.5,#DB9238", { r: "sr", innen: bretter([[826, 142, 752, 240], [846, 138, 768, 244], [864, 134, 782, 248]], "#B5701F", 3) + strich("M738 236L806 147L880 131", 7, "#F9CD7D", 0.9) })
    + m(eck("737,234 800,248 798,258 740,245"), "#C07F2B,#A5661F") + m(eck("880,131 890,140 806,262 794,252"), "#F8C871,#E7A340@.6,#CB862C", { r: "sr", licht: ["#FFE0A0", 3, 3] })
    + m(eck("880,150 892,164 868,164"), "#7A3512")
    // Uhr
    + `<ellipse cx="889" cy="216" rx="55" ry="55" fill="#7A3512" opacity=".45"/>` + m(ei(885, 208, 54, 54, 0), "#FBCB5E,#F5B63E@.5,#E39A28", { licht: ["#FFE08E", -2, 5], schatten: ["#CE8420", 2, -5] })
    + m(ei(886, 210, 36, 36, 0), "#E2CF9E,#F3E7C8@.5,#F8EFD8", { innen: `<path d="M846 170H930V206Q890 190 852 214Z" fill="#CFBB86" opacity=".6"/>` }) + strich(ei(886, 210, 36, 36, 0), 4, "#D08B22")
    + `<path d="M855 232L866 211L872 219Q888 214 896 199L889 192L914 180L912 205L903 201Q892 222 876 227L879 232Z" fill="#8A6A48" stroke="#6F5236" stroke-width="2"/>`);
}
/** Vorbau mit Tür, Pfosten und Stufen (steht näher am Betrachter). */
export function uhrenvorbau(): string {
  return bild("796 246 244 230", fleck(910, 458, 90, 14, "#4F6B26", 0.6)
    + gras(1000, 440, 52, "#A9C84A", 5, 3) + gras(984, 446, 40, "#8FB042", 5, 4)
    + m(eck("830,340 893,276 980,330 966,436 858,440"), "#7A3410,#8E4015@.4,#A8551F")
    + m(eck("836,332 858,334 878,436 862,440"), "#B4622A,#8E4418", { innen: bretter([[830, 366, 880, 370], [836, 398, 884, 402]], "#5F2C0E", 2.5) })
    // Tür: grüner, schiefer Rahmen, dunkle Öffnung
    + m(eck("842,326 936,311 942,320 926,404 866,404"), "#C5DF4E,#A2C93E@.5,#83AE32", { r: "sr", licht: ["#DDF07E", 3, 5], schatten: ["#6E962A", -4, -2] }) + m(eck("866,341 916,335 912,402 883,402"), "#4A2F16,#5E3F20@.6,#3A2410", { innen: `<path d="M866 341L876 340L892 402H883Z" fill="#2C1909"/><path d="M904 336H916L912 402H902Z" fill="#7A5630" opacity=".6"/>` })
    // Pfosten
    + m(eck("952,322 984,332 970,434 952,428"), "#F7A04A,#E98A34@.6,#C96F24", { r: "r", innen: strich("M976 330L962 432", 4, "#C46A20", 0.7) })
    // Stufen
    + m(eck("880,401 960,404 964,414 884,412"), "#F3BB62,#D9943A") + m(eck("884,412 962,414 962,422 886,422"), "#8E5418") + m(eck("882,420 962,422 960,434 886,434"), "#EFB358,#CF8932") + m(eck("886,434 958,434 958,442 888,444"), "#8E5418") + m(eck("880,442 958,440 954,454 888,464 880,454"), "#EFB358,#D08A34@.6,#A5641F", { licht: ["#FFD88E", 0, 4] })
    // Giebel
    + m(eck("893,262 900,274 822,356 808,346"), "#F1B14F,#DB9738@.5,#B97A28", { r: "sl", licht: ["#FFDC94", 2, 4], schatten: ["#A5691F", -4, -3] }) + m(eck("893,262 1016,324 1004,344 888,280"), "#E9A545,#C98A30@.5,#A96F22", { r: "sr", licht: ["#FFD78C", -1, 5], schatten: ["#94601D", 1, -5] }));
}

// ---------- Hütten ----------
/** Linke Hütte: dunkler Eingang, grüner Bambus; Truhe steht davor. */
export function huetteLinks(): string {
  const d = strohdach({ tief: 4 });
  return bild("618 250 300 300", fleck(762, 530, 112, 18, "#4F6B26", 0.55)
    + m(eck("680,440 850,440 846,498 836,500 832,456 800,534 690,520"), "#54361F,#6E4A2E@.5,#5A3A22", { innen: `<path d="M700 452H800V530H710Z" fill="#3E2614" opacity=".55"/>` + strich("M716 452L722 526M742 452V530M770 452L768 532", 4, "#7F5733", 0.7) })
    + m(eck("742,456 760,456 758,480 746,480"), "#5F9130") + m(eck("806,450 836,446 830,528 806,534 800,500"), "#9ACB3C,#79AF33@.5,#5E8F2A", { r: "r", innen: strich("M818 448L812 532", 5, "#C2E35A", 0.7) + strich("M800 484L836 478M800 508L834 503", 3, "#5E8F2A") })
    + m(eck("834,440 850,440 846,496 838,500"), "#7A5233,#573820", { r: "r" })
    + gras(842, 512, 34, "#B3D148", 4, 2) + v("translate(764 366)", d.hinten + d.vorn));
}
export function huetteRechts(): string {
  const d = strohdach({ b: 0.98, tief: 0, schraeg: -8 });
  return bild("1296 230 310 330", fleck(1460, 540, 116, 18, "#4F6B26", 0.55)
    + m(eck("1366,424 1382,424 1390,486 1378,490 1370,470"), "#7A5233,#5A3A22", { r: "r", innen: strich("M1376 424L1384 488", 3, "#A5764A", 0.7) })
    + m(eck("1394,430 1560,430 1548,530 1400,530"), "#3E2817,#5A3B24@.5,#6A4830", { innen: strich("M1420 430L1424 530M1454 430V530M1490 430V530M1524 430L1520 530", 4, "#7F5733", 0.45) })
    + m(eck("1548,428 1564,428 1556,500 1546,500"), "#7A5233,#573820", { r: "r" })
    + v("translate(1462 344)", d.hinten + d.vorn));
}

// ---------- Windmühle ----------
export const NABE = [1316, 233] as const;
export function muehle(): string {
  const bl = (n: number, rx: number, ry: number, cy: number, ax: number, ay: number, b: number, f: string) => [...Array(n).keys()].map((i) => (i + 0.5) / n).sort((p, q) => Math.abs(q - 0.5) - Math.abs(p - 0.5)).map((t) => { const w = Math.PI * (1 - t); return dachblatt([1344 + Math.cos(w) * ax, ay], [1344 + Math.cos(w) * rx, cy + Math.sin(w) * ry], b, t < 0.3 ? dunkler(f, 0.06) : f); }).join("");
  const fuss = (x: number, y: number, k: number) => v(`translate(${x} ${y}) scale(${k})`, m(eck("-12,-56 14,-56 20,0 -20,0"), "#9AA8B6,#7F8F9C@.5,#667684", { r: "sr", innen: strich("M-24-38Q0-34 24-40M-24-18Q0-12 24-20", 3, "#566674") + strich("M-4-56L-6 0", 9, "#B4C0CA", 0.35) }));
  const bein = (p: string) => m(eck(p), "#F09A45,#DD812F@.6,#B9651F", { r: "r" });
  return bild("1246 20 190 440", oval(1330, 452, 80, 10, "#4F6B26", 0.4)
    // Beine, Leiter und Streben
    + bein("1356,288 1376,288 1392,400 1378,400") + fuss(1386, 446, 0.92)
    + strich("M1312 320H1368M1310 346H1372M1306 372H1378", 9, "#C97428") + strich("M1312 317H1368M1310 343H1372M1306 369H1378", 3, "#F2A652") + strich("M1330 300V400M1356 300V400", 7, "#B4642A")
    + bein("1302,288 1322,288 1312,396 1290,396") + fuss(1294, 448, 1)
    // Trommel und Plattform
    + m(eck("1288,236 1400,236 1396,290 1292,290"), "#8E4A18,#C06A26@.25,#C87430@.6,#9A4F1B", { r: "r", innen: bretter([[1306, 232, 1308, 292], [1326, 232, 1327, 292], [1348, 232, 1348, 292], [1370, 232, 1369, 292], [1386, 232, 1384, 292]], "#6B3410", 3) + `<path d="M1280 236H1404V250Q1344 262 1284 250Z" fill="#6B3410" opacity=".45"/>` })
    + m(kurve("1274,276 1300,284 1344,288 1390,283 1412,274 1408,292 1392,300 1344,306 1294,301 1278,292"), "#F0AB58,#D98B3A@.6,#A96222", { licht: ["#FFD08A", 0, 4] })
    // Dach: ausgestellte Schürze und hoher Schopf
    + bl(9, 86, 22, 218, 40, 184, 36, "#E98F3E") + bl(7, 66, 14, 206, 38, 182, 34, "#F2A24C")
    + m("M1300 192Q1344 206 1390 190L1402 118H1286Z", "#D97F32") + bl(6, 56, -78, 128, 40, 192, 34, "#EC9341") + bl(5, 44, -46, 138, 38, 194, 32, "#F5AE5C")
    + strich("M1302 186Q1344 202 1388 184", 9, "#A9571E") + strich("M1302 184Q1344 200 1388 182", 4, "#E08B3C"));
}
/** Vier Flügel, Drehpunkt in der Mitte (Nabe). 400 × 400. */
export function fluegel(): string {
  const f = (i: number) => v(`rotate(${-33 + i * 90})`, m("M40 9H152V34L128 35L124 38L96 36L92 33L40 35Z", "#FFF3D6,#F6E6C2@.5,#E6D2A4", { innen: strich("M70 0V44M100 0V44M128 0V44", 2.5, "#D9BE8A", 0.8) + `<path d="M40 9H152V15H40Z" fill="#CDB07C" opacity=".6"/>` + (i === 1 ? strich("M84 22L94 30M94 21L86 31M88 19V33", 2, "#C98B6A") : "") })
    + m("M-4-9H166V44H152V9H-4Z", "#D07A30,#B9641F@.4,#8E4714", { licht: ["#E9A05A", 0, 4] }));
  return bild("-200 -200 400 400", [0, 1, 2, 3].map(f).join("") + m(ei(0, 0, 18, 18, 0), "#C98A48,#A5672C", { licht: ["#E9B878", -1, 4] }) + m(ei(0, 0, 9, 9, 0), "#6F4520,#8E5C2E"));
}

// ---------- Brunnen ----------
const FUGE = "#8B7A73";
/** Hinterer Beckenrand und Wasserfläche. */
export function beckenHinten(): string {
  return bild("960 510 300 90", m(ei(1106, 556, 140, 40, 0), "#D9C8B8,#BBA699", { innen: strich("M1200 520L1190 548M1226 536L1206 556M1240 556L1212 562M1000 528L1020 548M984 544L1010 556", 3, FUGE, 0.7) }) + m(ei(1106, 556, 104, 26, 0), "#8FDDF2,#B7F0FB@.5,#D6FBFF"));
}
/** Affenstatue auf ihrem Sockel. */
export function statue(): string {
  const h = "#E9DBB6,#D9C8A0@.45,#C2B08C", s = "#B9A890", d = "#94836F";
  const hand = (n: 1 | -1) => v(`translate(1105 0) scale(${n} 1)`, m(kurve("22,398 40,408 52,428 60,420 56,410 60,402 66,408 70,402 74,412 72,424 60,442 46,440 30,424"), "#D8C8A8,#B9A68A", { schatten: [s, -3, -3] }) + strich("M58 414L62 420M66 410L67 418", 2, d));
  const auge = (n: 1 | -1) => { const p = kurve([[4, 326], [12, 320], [30, 320], [44, 330], [48, 346], [42, 360], [26, 364], [10, 356], [4, 342]].map(([x, y]) => [1105 + n * x, y] as [number, number])); return m(p, "#C6B48F,#D2C19C@.5,#DBCBA8", { schatten: ["#AE9C79", 0, 5] }) + strich(p, 2.4, "#A08E6E", 0.8) + strich(kurve([[8, 350], [22, 358], [38, 352], [46, 342]].map(([x, y]) => [1105 + n * x, y] as [number, number]), false), 3, "#8F7D60") + strich(kurve([[4, 318], [18, 306], [36, 310]].map(([x, y]) => [1105 + n * x, y] as [number, number]), false), 3.5, "#B9A782", 0.9); };
  return bild("1020 256 170 310",
    // Sockel
    m(eck("1064,540 1148,540 1152,556 1058,556"), "#A08F7D,#85766A") + m(eck("1072,484 1140,484 1144,542 1068,542"), "#B9A998,#A39286@.6,#8F7F74", { innen: strich("M1066 512H1146M1106 512V542M1080 484Q1092 500 1110 492Q1128 488 1140 500", 2.6, FUGE) + `<path d="M1078 518H1100V534H1078ZM1112 518H1134V534H1112Z" fill="none" stroke="${FUGE}" stroke-width="2.200"/><ellipse cx="1106" cy="500" rx="18" ry="10" fill="#C9BAA8"/><path d="M1068 508H1144V514H1068Z" fill="#D9CBB6"/>` })
    + [1, -1].map((n) => v(`translate(1106 0) scale(${n} 1)`, m(kurve("36,488 50,486 58,496 56,510 60,524 50,532 38,530"), "#C6B6A4,#9C8C80", { schatten: ["#8A7A6E", -3, -3] }) + strich("M42 500Q50 496 52 504Q50 512 42 508M40 520H54", 2.2, FUGE))).join("")
    + m(eck("1050,462 1160,462 1144,488 1068,488"), "#A99884,#C2B29C@.5,#A28F7C", { innen: strich("M1076 462L1084 488M1096 462L1098 488M1118 462L1116 488M1140 462L1132 488", 2.4, FUGE) }) + m(eck("1044,454 1166,454 1164,466 1048,466"), "#EFE3C6,#CDBD9E")
    // Körper
    + m(kurve("1080,444 1072,436 1084,424 1078,402 1094,396 1116,396 1132,402 1126,424 1138,436 1130,446 1106,452"), "#C9B897,#BBA88C@.5,#A7957F", { innen: `<path d="M1090 402Q1106 424 1120 402L1118 440Q1106 448 1094 440Z" fill="#D9C8A8" opacity=".8"/>` + strich("M1084 426Q1106 440 1128 426", 2.4, d) }) + m(kurve("1066,446 1072,434 1088,434 1098,446 1090,456 1070,456"), "#D6C6A6,#B3A188") + m(kurve("1114,446 1124,434 1140,434 1146,446 1142,456 1122,456"), "#D6C6A6,#B3A188") + hand(1) + hand(-1)
    // Kopf
    + m(kurve("1030,366 1040,354 1056,354 1066,372 1062,390 1048,394 1034,384"), "#DCCCA8,#B9A88A") + oval(1048, 373, 8, 10, "#9C8A72") + m(kurve("1180,366 1170,354 1154,354 1144,372 1148,390 1162,394 1176,384"), "#D3C3A0,#AE9D80") + oval(1163, 373, 8, 10, "#93826B")
    + m("M1105 268C1130 268 1150 276 1164 292C1178 308 1180 326 1177 342C1174 360 1160 368 1152 380C1140 396 1124 400 1105 400C1086 400 1070 396 1058 380C1050 368 1036 360 1033 342C1030 326 1032 308 1046 292C1060 276 1080 268 1105 268Z", h, { licht: ["#F8EFD6", -2, 5], schatten: ["#A8966F", 3, -5], innen: strich("M1062 280L1076 306M1150 280L1134 306M1034 339H1052M1158 339H1178", 4, "#A3916F") + strich("M1064 280L1078 306M1152 280L1136 306", 1.5, "#F3E7C8") })
    + m("M1105 314C1112 300 1132 296 1146 306C1162 318 1164 342 1157 356C1152 364 1144 366 1138 368C1142 380 1132 390 1106 390C1080 390 1068 380 1072 368C1066 366 1058 364 1053 356C1046 342 1048 318 1064 306C1078 296 1098 300 1105 314Z", "#F8EDCF,#EFE0BC@.5,#DCCBA4", { schatten: ["#C6B48C", 2, -4] })
    + auge(-1) + auge(1) + strich("M1096 372Q1105 364 1116 369", 3.4, "#7F6E57") + strich("M1101 354L1105 358L1110 354", 2.4, "#A08E6E"));
}
/** Zwei Wasserstrahlen; ein eigenes Bild, damit sie sich bewegen können. */
export const strahlen = (): string => bild("1000 494 210 80", [1, -1].map((n) => v(`translate(1106 0) scale(${n} 1)`, m("M54 504C72 500 82 516 86 536C88 548 92 552 98 556L58 560C62 540 62 524 52 516Z", "#7FCDEE/.95,#A9E6F8/.95@.5,#E4FCFF", { innen: strich("M62 508Q74 520 76 552M70 508Q84 526 86 552", 4, "#E9FCFF", 0.85) }))).join(""));
/** Gischt und Wellenringe auf der Wasserfläche. */
export const gischt = (): string => bild("996 530 220 60", [1034, 1178].map((x) => oval(x, 558, 26, 7, "#FFFFFF", 0.85) + oval(x - 12, 553, 9, 6, "#FFFFFF") + oval(x + 10, 552, 10, 6, "#FFFFFF") + strich(ei(x, 560, 36, 11, 0), 2.5, "#FFFFFF", 0.7)).join("") + strich("M1070 572Q1106 580 1140 572M1086 566H1128", 3, "#FFFFFF", 0.7));
/** Vorderer Beckenrand aus Bruchsteinen. */
export function beckenVorn(): string {
  const oben = "M966 556C972 580 1036 588 1106 588C1176 588 1240 580 1246 556", w = wuerfel(17);
  void w;
  return bild("950 540 312 112", oval(1106, 636, 146, 12, "#5E5443", 0.4) + m(`${oben}L1250 598C1246 628 1180 642 1106 642C1032 642 966 628 962 598Z`, "#D3C0B1,#C6B2A5@.4,#B09B90@.75,#94827A", { innen:
      strich("M966 604Q1000 620 1020 608Q1060 604 1086 612Q1110 622 1140 610Q1170 602 1196 602Q1220 596 1246 584", 5, FUGE) + strich("M1012 578Q1010 594 1020 608M1064 586Q1052 600 1060 608M1176 584Q1184 594 1180 606M1208 578Q1204 590 1214 600M1228 566Q1222 580 1234 590M986 566Q990 580 982 592", 4, FUGE)
      + strich("M1000 616L996 634M1044 608Q1050 622 1040 640M1088 612Q1100 626 1088 642M1140 610Q1130 624 1140 640M1174 604Q1172 620 1180 634M1206 602Q1200 614 1210 626M1230 590L1232 610", 3.6, FUGE)
      + strich("M1026 592Q1040 596 1056 592M1072 594Q1120 600 1168 592M1012 620Q1026 624 1036 618M1102 622Q1116 628 1128 618", 5, "#E6D8CA", 0.8) })
    + m("M966 556C972 580 1036 588 1106 588C1176 588 1240 580 1246 556C1238 570 1176 577 1106 577C1036 577 974 570 966 556Z", "#EBDED0,#D6C5B6"));
}

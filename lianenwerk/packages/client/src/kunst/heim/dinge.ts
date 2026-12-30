// Gegenstände des Homescreens: Felsen mit Moos, Palisaden, Palmen, Truhe, Schild, Feuerschale, Schwert und Helm.
import { bild, dunkler, eck, ei, fleck, gras, heller, kurve, m, oval, strich, v, wuerfel, z } from "./mal";

const FELS = "#94A192,#8A998B@.2,#6E887C@.4,#4A7871@.6,#2F6664@.8,#275254";
/** Rundlicher Felsbrocken mit weichen Schichten. */
function brocken(d: string, x: number, y0: number, b: number, h: number, f = FELS): string {
  const band = (t: number, dick: number, c: string, o: number) => `<path d="M${x - b * 0.7} ${z(y0 + h * t)}Q${x - b * 0.1} ${z(y0 + h * (t + 0.1))} ${x + b * 0.7} ${z(y0 + h * (t - 0.03))}V${z(y0 + h * (t + dick))}Q${x} ${z(y0 + h * (t + dick + 0.12))} ${x - b * 0.7} ${z(y0 + h * (t + dick + 0.02))}Z" fill="${c}" opacity="${o}"/>`;
  return m(d, f, { schatten: ["#24504F", -b * 0.03, -h * 0.015], innen: band(0.3, 0.12, "#A8B2A2", 0.32) + band(0.5, 0.1, "#3F716B", 0.35) + band(0.7, 0.09, "#2A5F5D", 0.4) + fleck(x - b * 0.16, y0 + h * 0.16, b * 0.3, h * 0.2, "#C3CBBB", 0.55) });
}
/** Moosdecke: runde Oberkante, ausgefranste Unterkante. */
function moos(oben: string, unten: string, saat: number): string {
  const w = wuerfel(saat), o = oben.split(" ").map((q) => q.split(",").map(Number) as [number, number]), u = unten.split(" ").map((q) => q.split(",").map(Number) as [number, number]);
  const zack: [number, number][] = [];
  for (let i = 0; i < u.length - 1; i++) { const [ax, ay] = u[i], [bx, by] = u[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 13)); for (let k = 0; k < n; k++) { const t = k / n; zack.push([ax + (bx - ax) * t, ay + (by - ay) * t + (k % 2 ? 5 + w() * 9 : -3 - w() * 3)]); } }
  zack.push(u[u.length - 1]);
  const oc = kurve(o, false), d = oc + zack.map(([x, y], i) => { const [px, py] = i ? zack[i - 1] : [x, y]; return `Q${z((px + x) / 2 + 3)} ${z(Math.max(py, y) + 4)} ${z(x)} ${z(y)}`; }).join("") + "Z";
  return `<path d="${d}" fill="#3F5F45" opacity=".5" transform="translate(0 9)"/>` + m(d, "#9DB43A,#93AB37@.4,#7F9A34@.75,#6F8B31", { licht: ["#B4C94A", 0, 7], innen: strich(oc, 60, "#A6BC3E", 0.35) + Array.from({ length: 26 }, () => { const a = o[Math.floor(w() * o.length)]; return gras(a[0] + (w() - 0.5) * 60, a[1] + 40 + w() * 60, 14, "#B2C848", 3, 5); }).join("") });
}

/** Felsen am linken Rand. */
export const felsLinks = (): string => bild("-300 40 770 610", fleck(300, 596, 260, 24, "#7A6A3A", 0.5)
  + brocken(kurve("-900,200 -400,170 0,300 180,330 300,360 400,382 440,410 454,450 452,490 440,520 400,534 350,540 330,580 240,604 160,590 60,586 0,574 -300,590 -900,600"), 160, 330, 760, 260)
  + fleck(110, 420, 90, 60, "#A9B4A4", 0.28)
  + brocken(kurve("204,560 200,500 214,452 242,424 280,416 312,428 334,466 344,510 342,560 320,594 270,602 226,594"), 272, 416, 146, 186)
  + strich("M250 498Q290 506 330 496", 4, "#5D7A70", 0.6)
  + brocken(kurve("388,584 386,562 396,551 410,552 420,566 421,580 408,586"), 404, 550, 36, 36)
  + moos("-900,60 -600,70 -300,100 -120,150 0,186 50,194 90,224 130,250 206,266 244,292 264,320 300,318 336,334 362,364 392,366 420,386 440,404", "440,404 410,402 384,414 356,428 330,424 302,412 272,386 238,352 200,362 150,352 80,376 0,376 -200,360 -900,330", 4)
  + brocken(kurve("276,612 278,576 296,548 324,534 350,534 376,550 392,584 396,610 380,628 330,636 290,630"), 336, 534, 122, 102, "#9AA596,#8B998C@.45,#5F857D@.62,#33706C@.82,#2A6163"));

/** Felsen am rechten Rand. */
export const felsRechts = (): string => bild("1740 -40 760 660", fleck(1940, 602, 240, 22, "#7A6A3A", 0.5)
  + brocken(kurve("3100,250 2600,220 2200,340 2050,350 1960,360 1880,384 1800,392 1770,418 1756,460 1758,500 1790,520 1860,530 1890,590 1980,604 2060,590 2130,586 2200,570 2600,590 3100,600"), 2050, 330, 760, 266)
  + brocken(kurve("2050,440 2110,410 2180,420 2230,470 2240,560 2140,586 2050,570"), 2140, 412, 180, 176)
  + brocken(kurve("1866,560 1862,510 1874,460 1898,426 1932,414 1966,428 1988,462 1998,510 1996,560 1976,594 1930,602 1886,592"), 1930, 414, 136, 188)
  + strich("M1896 482h.1M1912 508Q1950 500 1988 510", 4, "#5D7A70", 0.6)
  + moos("1778,394 1800,374 1846,364 1872,336 1918,320 1950,318 1974,292 2012,264 2060,258 2098,262 2116,226 2150,194 2200,176 2300,150 2500,110 2800,60 3100,20", "3100,330 2500,366 2200,372 2150,376 2110,360 2060,376 2000,358 1968,352 1936,390 1902,402 1870,430 1836,424 1808,408 1778,402", 8));

/** Palisade: runde, angespitzte Stämme, vorn die helle Schnittfläche. Punkte: x, Oberkante, Unterkante, Neigung. */
function palisade(p: [number, number, number, number][], saat: number): string {
  const w = wuerfel(saat); let s = "";
  for (let i = 0; i < p.length - 1; i++) {
    const [ax, ao, au, an] = p[i], [bx, bo, bu, bn] = p[i + 1], n = Math.round((bx - ax) / 19);
    for (let k = 0; k < n; k++) {
      const t = k / n, x = ax + (bx - ax) * t, o = ao + (bo - ao) * t + (w() - 0.5) * 26 - 8, u = au + (bu - au) * t, ne = an + (bn - an) * t, b = 25 + w() * 5, f = ["#9A5F33", "#A5683A", "#8E552D"][Math.floor(w() * 3)], sp = o + 42 + w() * 12;
      const l0 = x + ne, r0 = x + ne + b;
      s += m(`M${z(x)} ${z(u)}L${z(l0)} ${z(sp)}L${z(l0 + b * 0.5)} ${z(o)}L${z(r0)} ${z(sp)}L${z(x + b)} ${z(u)}Z`, `${f},${f}@.45,${dunkler(f, 0.3)}`, { licht: [heller(f, 0.22), -2.5, 0], schatten: [dunkler(f, 0.32), -5, 0], innen: m(`M${z(l0 - 2)} ${z(sp + 2)}L${z(l0 + b * 0.5)} ${z(o - 2)}L${z(r0 + 2)} ${z(sp)}Q${z(l0 + b * 0.62)} ${z(sp + 9)} ${z(l0 - 2)} ${z(sp + 2)}Z`, "#F0BC78,#DE9A52") });
    }
  }
  return s;
}
export const zaunLinks = (): string => bild("400 300 320 200", palisade([[446, 346, 474, -18], [500, 330, 462, -8], [560, 344, 456, 0], [630, 326, 436, 4], [700, 356, 408, 10]], 6) + [[460, 474, 26], [500, 466, 22], [548, 462, 30], [596, 450, 26], [640, 436, 22]].map(([x, y, h], i) => gras(x, y + 4, h, i % 2 ? "#A9C74A" : "#8FB042", 5, i + 1)).join("") + `<path d="${ei(486, 470, 26, 9, -4) + ei(540, 464, 30, 10, -4) + ei(600, 450, 30, 11, -14)}" fill="#8DAE40"/>`);
export const zaunRechts = (): string => bild("1530 300 290 170", palisade([[1548, 334, 408, -4], [1610, 320, 436, -2], [1660, 346, 446, 2], [1720, 330, 450, 8], [1772, 344, 440, 16]], 11) + [[1600, 440, 26], [1640, 448, 30], [1690, 452, 24], [1740, 452, 26], [1772, 444, 20]].map(([x, y, h], i) => gras(x, y + 4, h, i % 2 ? "#A9C74A" : "#8FB042", 5, i + 1)).join("") + `<path d="${ei(1620, 446, 28, 10, 6) + ei(1690, 454, 34, 10, 2) + ei(1756, 450, 26, 9, -4)}" fill="#8DAE40"/>`);

/** Bananenpalmen-Wedel: breites Blatt mit heller Mittelrippe und eingerissenem Rand. */
function wedel(l: number, dreh: number, bieg: number, hell: boolean, saat: number): string {
  const w = wuerfel(saat), n = 12, mitte = (t: number): [number, number] => [l * t * (1 - 0.08 * Math.abs(bieg) * t), l * 0.62 * bieg * t * t], breite = (t: number) => l * 0.205 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9) ** 0.82);
  const oben: string[] = [], unten: string[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = mitte(t), b = breite(t); oben.push(`${z(x)} ${z(y - b)}`); if (i && i < n && w() > 0.62) oben.push(`${z(x + l * 0.018)} ${z(y - b * 0.45)}`, `${z(x + l * 0.035)} ${z(y - b * 0.96)}`); unten.push(`${z(x)} ${z(y + b)}`); if (i && i < n && w() > 0.62) unten.push(`${z(x + l * 0.018)} ${z(y + b * 0.4)}`, `${z(x + l * 0.035)} ${z(y + b * 0.96)}`); }
  const [ex, ey] = mitte(1), rippe = `M0 0Q${z(l * 0.5)} ${z(l * 0.02 * bieg)} ${z(ex)} ${z(ey)}`;
  return v(`rotate(${dreh})`, m(`M${oben.join("L")}L${unten.reverse().join("L")}Z`, hell ? "#8DB949,#A9CC50@.45,#D3E566" : "#7FAE46,#97C04C@.5,#C2DB5C", { r: "r", innen: `<path d="${rippe}V${z(l)}H0Z" fill="#5F9A3E" opacity=".28"/>` + strich(rippe, l * 0.028, "#DDF07C", 0.95) }));
}
/** Palme: gebogener Stamm mit Ringen und fünf bis sechs Wedeln. `k` = Wedellänge. */
function palmstamm(ax: number, ay: number, qx: number, qy: number, ex: number, ey: number, dick: number): string {
  const n = 9, pt = (t: number): [number, number] => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * qx + t * t * ex, (1 - t) ** 2 * ay + 2 * t * (1 - t) * qy + t * t * ey], l: [number, number][] = [], r: [number, number][] = [];
  let ringe = "";
  for (let i = 0; i <= n; i++) { const t = i / n, [x, y] = pt(t), [x2, y2] = pt(Math.min(1, t + 0.01)), [x1, y1] = pt(Math.max(0, t - 0.01)), a = Math.atan2(y2 - y1, x2 - x1), b = dick * (1.15 - 0.55 * t) * (i === 0 ? 1.25 : 1), nx = -Math.sin(a) * b, ny = Math.cos(a) * b; l.push([x + nx, y + ny]); r.unshift([x - nx, y - ny]); if (i && i < n) ringe += `M${z(x + nx)} ${z(y + ny)}Q${z(x + Math.cos(a) * -7)} ${z(y + Math.sin(a) * -7)} ${z(x - nx)} ${z(y - ny)}`; }
  const fuss = Array.from({ length: 6 }, (_, i) => `L${z(r[r.length - 1][0] + ((l[0][0] - r[r.length - 1][0]) * (i + 0.5)) / 6)} ${z(ay + (i % 2 ? 2 : 13))}`).join("");
  return m(kurve(l, false) + "L" + kurve(r, false).slice(1) + fuss + "Z", "#A5713A,#B57F45@.4,#8E5B2C", { r: "r", innen: strich(ringe, 3.5, "#7A4A22", 0.65) + strich(ringe, 2, "#CF9C5C", 0.6).replace("<path", '<path transform="translate(0 3)"') });
}
export const palmeLinksStamm = (): string => bild("570 330 110 240", palmstamm(646, 548, 580, 470, 602, 350, 18));
export const palmeLinksKrone = (): string => bild("430 130 390 330", v("translate(624 292) scale(1.24)", wedel(118, 196, -0.5, false, 3) + wedel(126, -12, 0.3, false, 5) + wedel(112, -118, 0.55, true, 7) + wedel(138, 164, -0.4, true, 9) + wedel(134, 116, -0.35, true, 13) + wedel(140, 34, 0.4, true, 15) + oval(0, 0, 12, 9, "#A9CC50")));
export const palmeRechtsStamm = (): string => bild("1590 290 130 260", palmstamm(1632, 536, 1720, 440, 1668, 300, 18));
export const palmeRechtsKrone = (): string => bild("1470 130 410 320", v("translate(1664 280) scale(1.24)", wedel(120, -10, 0.35, false, 21) + wedel(120, -168, -0.3, false, 23) + wedel(126, -56, 0.5, true, 25) + wedel(130, 142, -0.4, true, 27) + wedel(132, 26, 0.35, true, 29) + wedel(116, 74, 0.2, true, 31) + wedel(124, 178, -0.2, true, 35) + oval(0, 0, 12, 9, "#A9CC50")));
export const palmeHinten = (): string => bild("1380 110 300 290", palmstamm(1590, 400, 1572, 300, 1530, 246, 8) + v("translate(1524 238) scale(1.2)", wedel(92, 176, -0.35, false, 41) + wedel(96, 12, 0.3, false, 43) + wedel(88, -66, 0.4, true, 45) + wedel(98, -18, 0.6, true, 47) + wedel(78, 128, -0.35, true, 49) + wedel(86, 44, 0.3, true, 51)));

// ---------- Truhe ----------
const HOLZ = "#7A4524", KANTE = "#C97F2C", GOLD = "#F2B83A", KT = "#3B1D0B";
const niete = (x: number, y: number, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFE59A"/><circle cx="${x + 0.7}" cy="${y + 0.9}" r="${r * 0.6}" fill="#D7962B"/>`;
/** Offene Truhe in Schrägsicht: Deckel mit Dicke, dunkles Inneres, Vorder- und linke Seitenwand. */
export function truhe(o: { voll?: boolean; auf?: boolean } = {}): string {
  const d = (p: string, f: string, k = 3, innen = "") => m(eck(p), f, { k, kontur: KT, innen });
  const bretter = (x0: number, y0: number, x1: number, y1: number, n: number, h: number) => Array.from({ length: n }, (_, i) => strich(`M${x0} ${z(y0 + h * (i + 1))}L${x1} ${z(y1 + h * (i + 1))}`, 3, "#4F2A12")).join("");
  const kasten = d("664,566 696,586 698,640 668,618", "#5B3016", 3, strich("M664 584L700 606M664 600L700 624", 3, "#3D1E0C")) + d("696,586 800,568 803,624 698,640", `#8A5029,${HOLZ}@.5,#673718`, 3, bretter(696, 586, 803, 568, 3, 15));
  const rahmen = d("664,564 676,572 680,626 668,618", KANTE) + d("690,582 712,579 714,637 698,640", "#D98C34,#B96E22") + d("782,571 801,567 804,624 786,627", "#D98C34,#B96E22") + d("697,628 803,612 804,625 698,641", "#D08430,#A9621F") + d("667,608 699,629 699,641 668,619", "#A9621F") + niete(704, 592) + niete(705, 630) + niete(791, 580) + niete(793, 616);
  const oben = d("664,564 756,552 800,567 696,586", "#4A230E,#2A1006", 3, o.voll ? "" : m(eck("690,570 752,560 780,568 700,580"), "#5B2C12,#2A1006")) + strich("M664 564L696 586L800 567", 5, "#E29A3E");
  const deckel = o.auf === false
    ? d("664,566 660,530 676,506 700,500 790,492 806,520 800,568 696,586", `#93582D,${HOLZ}`, 3, bretter(664, 512, 806, 494, 4, 16)) + d("690,582 684,530 700,500 718,498 706,530 712,580", GOLD) + d("782,570 784,522 774,494 790,492 806,520 801,567", GOLD) + v("translate(746 574)", m(kurve("-16,-14 0,-20 16,-14 14,8 0,18 -14,8"), "#FFD65A,#E59A22", { k: 3, kontur: KT }) + `<circle cy="-2" r="4.500" fill="${KT}"/><path d="M0 0V9" stroke="${KT}" stroke-width="4"/>`)
    : d("652,506 662,496 690,500 684,540 664,574 658,566", "#6B3A1B,#4A260F", 3) + d("684,508 776,486 796,502 798,524 684,546", `#8E5630,${HOLZ}@.6,#5E3216`, 3, bretter(684, 512, 798, 490, 3, 11)) + d("676,548 794,528 772,556 666,572", "#8A5029,#5E3216", 3, bretter(670, 552, 790, 530, 1, 9))
      + d("654,500 676,494 690,524 678,548 666,576 656,572 668,540 662,518", "#F6C455,#D88E28") + d("768,482 784,480 799,506 798,528 778,558 766,558 784,528 780,504", "#F6C455,#D88E28") + d("676,540 798,520 798,530 678,551", "#E9A63A,#C07A22") + niete(684, 526) + niete(789, 512) + niete(674, 502, 2.4) + niete(776, 488, 2.4)
      // Schloss: zwei dunkle Öffnungen, wie ein staunendes Gesicht
      + v("translate(735 508)", m(kurve("-20,-6 -16,-16 0,-20 16,-16 24,2 22,16 8,20 0,22 -10,20 -22,18 -24,6"), "#FFE07A,#F4BE3C@.5,#D98F24", { k: 3, kontur: KT }) + oval(-6, 10, 7, 8, KT) + oval(12, 8, 6.5, 7.5, KT));
  const schatz = o.voll ? [[704, 574, 13], [730, 566, 14], [758, 562, 13], [716, 562, 12], [744, 554, 12], [776, 566, 11], [700, 564, 9], [764, 552, 9]].map(([x, y, r]) => m(ei(x, y, r, r * 0.8, -8), "#FFE46A,#F0A91E", { k: 2.5, kontur: "#8A5410", innen: oval(x, y - 1, r * 0.55, r * 0.42, "#FFF3A0", 0.8) })).join("") : "";
  return bild("640 462 180 192", (o.auf === false ? "" : deckel) + kasten + oben + schatz + rahmen + (o.auf === false ? deckel : ""));
}

// ---------- Schild, Feuer, Schwert, Helm ----------
export function schild(): string {
  const kn = "#4A2A12";
  return bild("1690 436 116 166", oval(1750, 588, 40, 8, "#3F5A20", 0.55) + m(eck("1737,540 1757,540 1758,588 1739,588"), "#B9743A,#8A4E22", { r: "r", k: 3, kontur: kn, innen: strich("M1746 548L1748 584", 2.5, "#7A4319") })
    + m(kurve("1772,456 1788,456 1794,470 1793,528 1786,540 1772,540", true, 0.08), "#E8A24A,#B96F26", { r: "r", k: 3.5, kontur: kn, innen: strich("M1780 462V536", 3, "#9A5A1F") })
    + m(eck("1708,456 1718,450 1776,456 1778,464 1776,538 1744,552 1712,534 1706,526"), "#E9A64E,#D08732", { k: 3.5, kontur: kn, licht: ["#F6C77A", 0, 4] })
    + m(eck("1722,454 1764,458 1764,526 1743,538 1722,524"), "#2F63BE,#244E9E@.6,#1C3F86", { r: "sr", k: 2.5, kontur: "#17305F" })
    + m(eck("1742,476 1761,488 1760,512 1742,524 1724,511 1724,487"), "#F9D877,#E5A93A", { k: 2.5, kontur: "#8A5A18" })
    + `<circle cx="1742" cy="500" r="14" fill="none" stroke="#6B2C96" stroke-width="5"/>` + m("M1732 492L1735 488L1738 494L1742 486L1746 494L1749 488L1752 492V502C1750 510 1746 513 1742 514C1738 513 1734 510 1732 502Z", "#FFE07A,#F0AE2E", { k: 2, kontur: "#8A5A18" }));
}
/** Steinschale; das Feuer ist ein eigenes Bild und flackert. */
export const schale = (): string => bild("1748 560 130 100", oval(1808, 652, 54, 8, "#8E7A46", 0.5) + m(kurve("1766,632 1776,614 1800,606 1830,612 1842,632 1836,650 1800,656 1772,650"), "#93A193,#6F877C@.5,#3F6B66") + m(eck("1776,586 1840,584 1832,606 1816,616 1796,616 1784,606"), "#A7A49E,#7C7A76", { r: "r", innen: strich("M1794 588L1800 614M1812 588V616M1828 586L1822 612", 2.5, "#66645F") }) + m(ei(1818, 580, 49, 14, 0), "#B8B6B0,#8E8C87") + m(ei(1818, 577, 42, 9, 0), "#6A5B4A,#8A6B3E"));
export const feuer = (): string => bild("1770 494 96 100", fleck(1818, 550, 48, 48, "#FFD85A", 0.8) + m("M1794 578C1784 556 1796 540 1794 520C1802 526 1806 532 1808 536C1814 522 1824 516 1828 500C1838 510 1840 518 1838 530C1846 528 1852 534 1856 546C1860 566 1850 584 1828 586C1810 588 1798 586 1794 578Z", "#FFE45A,#FFC93A@.6,#FF9E2C") + m("M1804 578C1798 562 1808 552 1810 540C1816 546 1820 542 1826 530C1836 542 1846 556 1840 572C1834 586 1810 588 1804 578Z", "#FFFDB0,#FFEE6A"));
export const schwertHelm = (): string => bild("1700 600 190 104", oval(1766, 692, 40, 5, "#A98C4C", 0.45) + oval(1846, 698, 40, 6, "#8E7A46", 0.55)
  + m(eck("1738,650 1752,646 1778,672 1798,698 1770,684 1746,664"), "#E3EBF2,#A9BACB@.6,#7D92A8", { r: "sr", k: 2.5, kontur: "#4D6074", innen: strich("M1746 654L1794 696", 3, "#F6FBFF", 0.9) })
  + m(eck("1728,656 1754,634 1758,640 1734,662"), "#F6CB55,#D7962B", { k: 2.5, kontur: "#7A4A12" }) + m(eck("1720,634 1728,628 1744,644 1736,652"), "#5A5F73,#3B4052", { k: 2.5, kontur: "#23283A" }) + `<circle cx="1721" cy="629" r="5.500" fill="#F2BC45" stroke="#7A4A12" stroke-width="2"/>`
  + m(kurve("1826,612 1838,606 1852,614 1858,634 1858,652 1840,646 1830,632"), "#E0563A,#B83324", { k: 2.5, kontur: "#6E1A12", innen: strich("M1836 610L1844 640M1846 612L1853 642", 2.5, "#9A2A1C") })
  + m(eck("1834,626 1862,650 1871,662 1866,700 1850,700 1848,672 1816,668 1814,694 1798,692 1800,662"), "#F6BE4E,#DB9330@.6,#B8731F", { r: "sr", k: 3, kontur: "#6B3D0F", licht: ["#FFE08A", -2, 4] })
  + m(eck("1816,668 1828,660 1834,674 1840,662 1849,672 1850,692 1814,692"), "#5A3210,#3A1D08", { k: 2.5, kontur: "#6B3D0F" }));

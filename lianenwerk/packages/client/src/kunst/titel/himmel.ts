// Kulisse des Titelbilds in fünf Tiefen: Himmel mit Lichtstrahlen, blaue Dschungelberge, Waldrand, Wiese und ganz vorn verwischtes
// Blattwerk. Jede Schicht ist ein eigenes Bild, die Bühne (render/titelBuehne.ts) stellt sie unterschiedlich weit weg.
import { kennung } from "../stil";
import { busch, ei, faecher, fensterblatt, fleck, gras, kurve, m, oval, strich, v, wuerfel, z } from "../heim/mal";

const weich = (id: string, n: number) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const svg = (b: number, h: number, s: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${b} ${h}">${s}</svg>`;
export interface Kulisse { b: number; h: number; svg: () => string }

/** Haufenwolke mit flachem Fuß: oben weiß, unten blauer Schatten. */
function wolke(x: number, y: number, k: number, spiegel = 1): string {
  const d = "M-168 44C-214 44-222-8-172-16C-176-66-112-90-74-62C-50-124 52-124 74-60C108-92 168-66 160-20C214-16 214 42 166 44C60 52-60 52-168 44Z";
  return v(`translate(${x} ${y}) scale(${k * spiegel} ${k})`, m(d, "#FFFFFF,#FFFFFF@.5,#D5F1FF", { schatten: ["#BFE6FA", 0, -12], licht: ["#FFFFFF", 0, 9], innen: `<path d="M-120 20C-96-14-40-8-26 14C0-16 66-14 78 18C110 2 140 10 148 28L150 60H-130Z" fill="#CDEBFB" opacity=".65"/>` }));
}
function himmel(): string {
  const a = kennung(), b = kennung(), c = kennung(), f = kennung();
  const strahlen = Array.from({ length: 18 }, (_, i) => { const w = (i / 18) * 6.283 + 0.1, d = i % 3 ? 0.062 : 0.1, p = (r: number, q: number) => `${z(800 + Math.cos(q) * r)} ${z(560 + Math.sin(q) * r)}`; return `M${p(60, w)}L${p(1300, w - d)}L${p(1300, w + d)}Z`; }).join("");
  return svg(1600, 1000, `<defs>${weich(f, 5)}<linearGradient id="${a}" x2="0" y2="1"><stop stop-color="#0A9BE6"/><stop offset=".3" stop-color="#35BFF6"/><stop offset=".58" stop-color="#9BE7FD"/><stop offset=".8" stop-color="#E9FBFF"/><stop offset="1" stop-color="#FFF7D6"/></linearGradient>`
    + `<radialGradient id="${b}" gradientUnits="userSpaceOnUse" cx="800" cy="560" r="980"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></radialGradient>`
    + `<radialGradient id="${c}"><stop stop-color="#FFFDF0"/><stop offset=".4" stop-color="#FFF6CF" stop-opacity=".8"/><stop offset="1" stop-color="#FFF6CF" stop-opacity="0"/></radialGradient></defs>`
    + `<path d="M0 0H1600V1000H0Z" fill="url(#${a})"/><g filter="url(#${f})"><path d="${strahlen}" fill="url(#${b})"/></g><ellipse cx="800" cy="540" rx="560" ry="420" fill="url(#${c})"/>`
    + wolke(300, 200, 1.05) + wolke(1290, 170, 1.12, -1) + wolke(560, 360, 0.62, -1) + wolke(1060, 340, 0.66) + wolke(120, 430, 0.84, -1) + wolke(1480, 410, 0.88) + wolke(790, 110, 0.5));
}

/** Ferne Palme als Schattenriss. */
const fernpalme = (x: number, y: number, h: number, n: number, f: string) => strich(`M${x} ${y}Q${x + n * 0.1} ${y - h * 0.6} ${x + n} ${y - h}`, h * 0.055, f) + faecher(x + n, y - h, h * 0.42, f, 8, -205, 25);
/** Tafelberge mit Wasserfall, davor zwei Reihen Dschungel; nach vorn dunkler und grüner. Unten offen, dort steht die Wiese. */
function ferne(): string {
  const d = kennung(), fall = (x: number, y: number, h: number, b: number) => m(`M${x} ${y}h${b}c4 ${h * 0.4} 8 ${h * 0.8} 12 ${h}h${-b - 22}c4-${h * 0.3} 8-${h * 0.7} 10-${h}Z`, "#FFFFFF,#E8FBFF") + strich(`M${x + b * 0.3} ${y + 8}V${y + h * 0.9}M${x + b * 0.7} ${y + 20}V${y + h * 0.8}`, 4, "#A8E2F2") + fleck(x + b / 2, y + h, b * 2.4, 34, "#FFFFFF", 0.95);
  return svg(1800, 700, `<defs>${weich(d, 2.2)}</defs><g filter="url(#${d})">`
    + m("M-20 700V250C40 236 70 176 90 100C130 74 260 70 330 92C352 160 372 230 420 262C500 300 560 350 620 420V700Z", "#8FDCEC,#A9E8F0@.5,#CFF5F2", { schatten: ["#78CDE2", -46, 0], licht: ["#BDF0F8", 0, 14] })
    + m("M1820 700V230C1760 214 1736 150 1716 62C1660 40 1530 44 1470 70C1450 150 1424 214 1380 250C1310 290 1250 340 1180 420V700Z", "#8FDCEC,#A9E8F0@.5,#CFF5F2", { schatten: ["#78CDE2", 46, 0], licht: ["#BDF0F8", 0, 14] })
    + fall(214, 84, 290, 40) + fall(1560, 58, 300, 46)
    + m("M-20 700V400Q200 300 420 380T860 470T1300 390T1820 380V700Z", "#74CFC6,#9CE3CF@.5,#C9F2DA") + "</g>"
    + fernpalme(150, 420, 210, 24, "#5FBDB4") + fernpalme(470, 440, 170, -18, "#6AC4B8") + fernpalme(1360, 440, 190, 20, "#6AC4B8") + fernpalme(1660, 410, 220, -26, "#5FBDB4") + fernpalme(300, 440, 130, 12, "#6AC4B8") + fernpalme(1530, 440, 140, -10, "#6AC4B8")
    + m(busch("-40,370 120,392 260,410 420,440 560,470 720,500 900,510 1080,500 1240,468 1390,440 1540,412 1680,392 1840,366", 720, 40, 7), "#3FAF7C,#57BF6E@.3,#9ADB6A", { licht: ["#7ED79A", 0, 7] })
    + m(busch("-40,440 100,462 240,486 380,520 540,550 720,568 900,574 1080,568 1260,550 1420,520 1560,486 1700,462 1840,436", 720, 46, 19), "#259046,#46AB3E@.35,#A5DB4E", { licht: ["#59C25A", 0, 7] }));
}

/** Blätter an einer hängenden Liane. */
function liane(x: number, y: number, l: number, bauch: number, f: string, blattf: string, saat: number): string {
  const w = wuerfel(saat); let d = "";
  for (let i = 1; i < l / 42; i++) { const t = i / (l / 42), px = x + bauch * Math.sin(t * Math.PI), py = y + l * t, s = i % 2 ? 1 : -1, r = 13 + w() * 7; d += ei(px + s * r * 0.9, py + 4, r, r * 0.46, s * (28 + w() * 24)); }
  return strich(`M${x} ${y}Q${x + bauch * 2} ${y + l / 2} ${x} ${y + l}`, 7, f) + `<path d="${d}" fill="${blattf}"/>`;
}
/** Waldrand: dicker Stamm mit Kletterpflanze, Blätterdach, Büsche am Fuß. 620 × 1000, links; rechts gespiegelt. */
function wald(rechts: boolean): string {
  const n = rechts ? 40 : 0, dach = (p: string, r: number, s: number, f: string, l: string, dy = 8) => v("translate(0 1000) scale(1 -1)", m(busch(p, 1060, r, s + n), f, { licht: [l, 0, -dy] }));
  const s = dach("-40,560 60,570 150,600 240,640 320,690 400,750 470,810 540,880 600,960 640,1030", 52, 5, "#2F8E3A,#1F7A3C", "#4DAE48")
    + m("M86 1010C96 800 60 640 92 460C104 380 70 260 40 120L190 100C190 240 214 340 196 470C176 640 214 820 262 1010Z", "#8A5630,#A56B3A@.45,#6B3F22", { r: "r", schatten: ["#5A3319", -30, 0], licht: ["#C98D52", 9, 0], innen: strich("M118 980C124 800 96 640 122 470M170 960C160 800 140 660 160 500M140 420C150 320 120 240 110 150", 7, "#5F3719", 0.6) })
    + strich("M70 900C130 850 210 850 222 800M84 690C130 640 190 640 196 580M100 470C140 420 190 420 198 370", 13, "#3F8F2B") + `<path d="${ei(104, 870, 26, 12, 30) + ei(190, 826, 26, 12, -30) + ei(112, 662, 24, 11, 30) + ei(176, 616, 24, 11, -30) + ei(126, 444, 22, 10, 30) + ei(186, 392, 22, 10, -30)}" fill="#7CC93A"/>`
    + liane(300, 180, 330, 22, "#2C7A2E", "#6CBF3A", 3 + n) + liane(410, 120, 220, -16, "#2C7A2E", "#7CCB3E", 9 + n)
    + dach("-40,690 50,694 130,716 210,750 290,800 360,856 420,920 470,1010", 50, 15, "#5FB53A,#379A38", "#9ADB4A", 10)
    + dach("-40,800 40,806 110,826 180,864 240,910 290,970 320,1040", 46, 25, "#9AD943,#63B935", "#C9F065", 10)
    + m(busch("-40,760 60,770 150,800 230,840 310,890 380,950 420,1010", 1060, 48, 31 + n), "#3BA03C,#2C8A3A", { licht: ["#6CC848", 0, 8] })
    + m(busch("-40,850 50,862 130,890 210,930 270,980 300,1020", 1060, 46, 45 + n), "#8AD040,#4FAE38", { licht: ["#BDEB5C", 0, 8] });
  return svg(620, 1000, rechts ? v("translate(620 0) scale(-1 1)", s) : s);
}

/** Wiese als Bühne: helle Kante, Blumen, Steine, in der Mitte ein sonniger Fleck für START. */
function wiese(): string {
  const w = wuerfel(77), kante = "M-20 96C260 40 560 14 900 12C1240 14 1540 40 1820 96V520H-20Z"; let blumen = "", halme = "";
  for (let i = 0; i < 46; i++) { const x = 20 + i * 39 + w() * 18, t = Math.abs(x - 900) / 900, y = 20 + t * t * 74; halme += gras(x, y + 6, 24 + w() * 16, i % 3 ? "#8ED63A" : "#C2EE58", 4, i); }
  for (let i = 0; i < 26; i++) { const x = w() * 1800, y = 110 + w() * 300, k = 0.7 + y / 420, f = ["#FFFFFF", "#FFE14D", "#FF8FC4"][i % 3]; if (Math.abs(x - 900) < 300) continue; blumen += v(`translate(${z(x)} ${z(y)}) scale(${z(k)} ${z(k * 0.8)})`, `<path d="${[0, 72, 144, 216, 288].map((a) => ei(Math.cos((a * Math.PI) / 180) * 9, Math.sin((a * Math.PI) / 180) * 9, 8, 5.5, a)).join("")}" fill="${f}"/>` + oval(0, 0, 5, 5, f === "#FFE14D" ? "#F08A1E" : "#FFC531")); }
  const stein = (x: number, y: number, k: number) => v(`translate(${x} ${y}) scale(${k})`, oval(6, 16, 46, 12, "#2F7A22", 0.5) + m("M-40 14C-46-14-20-34 8-32C36-30 48-8 40 14C20 24-24 24-40 14Z", "#D9DCE6,#A9AFC2@.6,#7C829A", { licht: ["#FFFFFF", 0, 5], schatten: ["#6B7190", -8, -4] }));
  return svg(1800, 520, halme + m(kante, "#C9F25A,#8FDB3C@.14,#55B830@.5,#2B8A2E", { licht: ["#EDFF9C", 0, 9], innen: fleck(900, 150, 560, 150, "#F4FF9E", 0.85) + fleck(260, 330, 420, 130, "#2F8F2C", 0.55) + fleck(1540, 330, 420, 130, "#2F8F2C", 0.55) + strich("M-20 210C300 140 600 130 900 128C1200 130 1500 140 1820 210", 16, "#A9E64A", 0.35) })
    + Array.from({ length: 22 }, (_, i) => gras(40 + i * 82 + w() * 40, 170 + w() * 260, 30 + w() * 22, i % 2 ? "#A5E246" : "#6CC435", 5, i + 60)).join("") + blumen + stein(330, 250, 1) + stein(1470, 236, 1.1) + stein(150, 300, 0.7) + stein(1650, 320, 0.8));
}

/** Ganz vorn in den oberen Ecken: große dunkle Blätter und Lianen, leicht verwischt. 640 × 560, links; rechts gespiegelt. */
function ranken(rechts: boolean): string {
  const f = kennung(), n = rechts ? 30 : 0;
  const s = `<defs>${weich(f, 4)}</defs><g filter="url(#${f})">` + liane(250, -20, 300, 18, "#15521F", "#2F8A2C", 2 + n) + liane(120, -20, 430, -14, "#15521F", "#277A2A", 6 + n)
    + fensterblatt(-30, 40, 300, 62, "#1F6E2A") + fensterblatt(40, -40, 340, 24, "#1A6128") + fensterblatt(-30, -30, 330, 42, "#2F8F31") + fensterblatt(120, -50, 260, 10, "#37A035") + "</g>";
  return svg(640, 560, rechts ? v("translate(640 0) scale(-1 1)", s) : s);
}

/** Alle Schichten; `0` links, `1` rechts. */
export const KULISSEN = {
  himmel: { b: 1600, h: 1000, svg: himmel }, ferne: { b: 1800, h: 700, svg: ferne }, wiese: { b: 1800, h: 520, svg: wiese },
  wald0: { b: 620, h: 1000, svg: () => wald(false) }, wald1: { b: 620, h: 1000, svg: () => wald(true) },
  ranken0: { b: 640, h: 560, svg: () => ranken(false) }, ranken1: { b: 640, h: 560, svg: () => ranken(true) },
} satisfies Record<string, Kulisse>;

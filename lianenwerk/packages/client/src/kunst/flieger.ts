// Zeichnungen für den Vorspann: der grüne Doppeldecker von der Seite und in drei Ansichten für den Sturzflug, dazu Hügelkette,
// Büsche, Wölkchen und kleine Ballons. vite.config.ts setzt den Anfang schon beim Bauen in index.html ein (`vorspannbild`).
import { bild, dunkler, heller, kennung } from "./stil";

const GRUEN = "#75AC00", HELL = "#96D100", TIEF = "#5A8800", RAND = "#24541F", GELB = "#FFE600", LEDER = "#733517", LEDER2 = "#A04E1C", GRAU = "#C9C9C9";
type Flaeche = [d: string, farbe: string];
/** Flächen mit einer gemeinsamen dicken Kontur außen herum, innen ohne Linien. */
const koerper = (rand: string, b: number, ...f: Flaeche[]) => `<g stroke="${rand}" stroke-width="${b}" stroke-linejoin="round" fill="${rand}">${f.map(([d]) => `<path d="${d}"/>`).join("")}</g>` + f.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join("");
const flaechen = (...f: Flaeche[]) => f.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join("");
const nieten = (farbe: string, ...p: [number, number][]) => p.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${farbe}"/>`).join("");
const spiegel = (x: number, s: string) => s + `<g transform="translate(${2 * x} 0) scale(-1 1)">${s}</g>`;

/** Seitenansicht, fliegt nach rechts. 450 × 350; die Luftschraube dreht sich bei 426 / 198. */
export function flieger(): string {
  const R = "#22291A", o = 13;
  return bild("-8 -8 466 356",
    koerper(R, o, ["M4 98L74 106C110 112 150 116 178 122L172 150C140 150 100 148 70 146L6 142Z", "#B5080B"]) + flaechen(["M4 122L74 128C110 132 150 136 174 138L172 150C140 150 100 148 70 146L6 142Z", "#8C0407"])
    + koerper(R, o, ["M266 88H376L380 134H262Z", GRUEN]) + flaechen(["M266 88H376L378 104H264Z", HELL])
    // Pilot mit Lederhaube und Schutzbrille
    + koerper(R, o, ["M150 68C152 34 178 10 212 6L250 2L268 20L272 58L262 110L250 132H190L158 108Z", LEDER], ["M236 12L262 0L280 26L270 48L252 42Z", "#F7A81B"], ["M258 60C274 66 276 92 264 110L244 116L248 66Z", "#F3E3C8"])
    + flaechen(["M150 68C152 34 178 10 212 6L250 2L244 30C206 30 176 46 160 84Z", "#8A4420"], ["M190 66L240 58L246 100L212 112L188 98Z", LEDER2], ["M200 74L232 68L236 94L212 102L198 92Z", "#BE6426"], ["M250 14L262 8L272 28L264 38L254 34Z", "#1C6FB4"], ["M254 16L261 12L266 21L257 26Z", "#8FD2FF"])
    + `<path d="M262 66V84" stroke="#22120A" stroke-width="9" stroke-linecap="round"/>`
    + koerper(R, 9, ["M184 124L262 118V146H184Z", "#fff"])
    // Rumpf, Leitwerk, blaue Nase
    + koerper(R, o, ["M80 178C66 130 74 78 100 70C126 66 140 100 152 140L160 176Z", TIEF], ["M74 172C116 164 156 146 192 136H338C378 146 406 172 406 198C406 226 378 246 344 252C262 256 194 238 148 218C108 206 78 198 74 188Z", GRUEN])
    + flaechen(["M74 172C116 164 156 146 192 136H338C356 140 372 148 384 158C300 150 180 168 76 186Z", HELL], ["M92 84C112 76 124 100 134 132L140 160C120 164 106 160 98 150C88 128 84 102 92 84Z", "#6E9E08"], ["M338 136C378 146 406 172 406 198C406 226 378 246 344 252C356 214 356 172 338 136Z", "#1F93E8"], ["M338 136C378 146 400 166 404 186C384 170 364 164 349 166Z", "#5CC0FF"])
    + koerper(R, 9, ["M66 172L146 184L142 200L70 194Z", TIEF])
    // Streben und untere Tragfläche
    + koerper(R, o, ["M252 238H370L366 296H258Z", GRUEN]) + flaechen(["M252 238H370L369 254H253Z", HELL]) + nieten(TIEF, [272, 270], [352, 270])
    + koerper("#8E8200", 4, ["M276 116H290V230H276Z", GELB], ["M326 116H342V230H326Z", GELB]) + flaechen(["M276 116H282V230H276Z", "#FFF7A0"], ["M326 116H333V230H326Z", "#FFF7A0"])
    + koerper(R, 11, ["M402 176L424 170L442 184V212L424 226L402 220Z", "#8E9298"]) + flaechen(["M402 176L424 170L442 184V194L404 196Z", GRAU]));
}
/** Luftschraube zur Seitenansicht: ein senkrechtes Blatt. 40 × 290. */
export const schraube = (): string => bild("-6 -6 52 302", koerper("#22291A", 11, ["M12 4H28L30 140L28 286H12L10 140Z", "#E3E5E8"]) + flaechen(["M20 4H28L30 140L28 286H20Z", "#B4B8BE"]));

/** Luftschraube zu den Ansichten von hinten: ein Blatt mit zwei Enden. */
export const schraubeHinten = (): string => bild("-210 -210 420 420", koerper(RAND, 22, ["M-22-190H22L36-150L20 0L36 150L22 190H-22L-36 150L-20 0L-36-150Z", "#DADADA"]) + flaechen(["M-10-176H16L26-146L12 0H-6L-22-146ZM-6 0H12L26 146L16 176H-10L-22 146Z", "#8F8F8F"]));

/** Sturzflug 1: schräg von unten, das Leitwerk ist ganz nah. 800 × 560, Mitte 400. */
export const sturzNah = (): string => bild("0 0 800 560",
  koerper(RAND, 30, ["M70 214L720 206L738 236L690 326H112L56 244Z", TIEF], ["M22 430L780 426V462L726 532H78L20 466Z", GRUEN], ["M308 40H492L520 240L498 440H302L280 240Z", GRUEN])
  + flaechen(["M70 214L720 206L738 236H62Z", HELL], ["M92 254H704L672 312H122Z", TIEF], ["M22 430L780 426V446H22Z", HELL], ["M40 456H764L722 520H82Z", GRUEN])
  + `<path d="M262 452V530M540 452V530M284 226V322M520 226V322" stroke="${RAND}" stroke-width="7"/>` + nieten("#2F5E10", [246, 468], [278, 468], [524, 468], [556, 468], [246, 516], [278, 516], [524, 516], [556, 516])
  + spiegel(400, koerper("#8E8200", 5, ["M150 276L184 272L200 436H152Z", GELB], ["M190 316L206 318L214 436H198Z", "#F2CF00"]) + flaechen(["M156 278L166 277L172 436H158Z", "#FFF9A8"]))
  + flaechen(["M400 60C470 90 512 190 514 262C512 340 500 400 486 444H314C300 400 288 340 286 262C288 190 330 90 400 60Z", GRUEN], ["M376 170Q400 158 424 170L478 444H322Z", HELL])
  + koerper(RAND, 30, ["M112 60C170 6 300-10 400 24C500-10 630 6 688 60C640 134 500 158 400 110C300 158 160 134 112 60Z", TIEF]) + flaechen(["M112 60C170 6 300-10 400 24C500-10 630 6 688 60C600 30 500 30 400 62C300 30 200 30 112 60Z", HELL], ["M372 0H428L440 200Q400 176 360 200Z", GRUEN]));

const haube = (x: number, y: number) => `<g transform="translate(${x} ${y})">` + koerper("#4A200C", 8, ["M-158-18L-128-28L-122-66L-92-112L-40-146H34L92-118L122-76L130-36L158-30L150 52L118 60H-116L-148 52Z", LEDER])
  + flaechen(["M-122-66L-92-112L-40-146H34L92-118L122-76L104-86C60-116-60-116-104-78Z", "#8A4522"], ["M-122-58C-60-40 60-40 122-62L128-28C70-4-70-4-126-26Z", "#542A12"], ["M-158-18L-128-28L-116 60L-148 52Z", LEDER2], ["M130-36L158-30L150 52L118 60Z", LEDER2]) + `<path d="M0-146V60" stroke="#4A200C" stroke-width="7"/><path d="M-7-146V60" stroke="#A85A2C" stroke-width="4"/></g>`;

/** Sturzflug 2: von hinten, man sieht die Lederhaube. 640 × 540, Mitte 320. */
export const sturzHinten = (): string => bild("0 0 640 540",
  haube(320, 196) + flaechen(["M250 270L262 246H376L386 270Z", "#fff"])
  + koerper(RAND, 26, ["M40 300L596 290V322L566 358H66L40 326Z", TIEF], ["M36 478L616 466V486L588 522H60L36 494Z", GRUEN], ["M320 284C380 300 416 356 414 392C412 430 400 456 388 474H254C240 456 228 430 226 392C224 356 260 300 320 284Z", GRUEN], ["M136 290C180 266 270 266 320 282C370 266 460 266 504 290C450 330 370 326 320 308C270 326 190 330 136 290Z", TIEF])
  + flaechen(["M40 300L596 290V308L42 318Z", HELL], ["M58 326L584 316L558 348H72Z", TIEF], ["M36 478L616 466V480L36 492Z", HELL], ["M320 284C380 300 416 356 414 392C412 430 400 456 388 474H254C240 456 228 430 226 392C224 356 260 300 320 284Z", GRUEN], ["M300 346Q320 336 342 346L378 474H264Z", HELL])
  + `<path d="M216 324V350M424 320V346M226 488V520M432 484V516" stroke="${RAND}" stroke-width="6"/>` + nieten("#2F5E10", [212, 500], [240, 500], [418, 496], [446, 496])
  + spiegel(320, koerper("#8E8200", 5, ["M122 326H146L156 350L154 476H118Z", GELB]) + flaechen(["M126 328H134L136 476H124Z", "#FFF9A8"]))
  + flaechen(["M136 290C180 266 270 266 320 282C370 266 460 266 504 290C450 330 370 326 320 308C270 326 190 330 136 290Z", TIEF], ["M136 290C180 266 270 266 320 282C370 266 460 266 504 290C450 296 370 292 320 298C270 292 190 296 136 290Z", HELL])
  + koerper(RAND, 8, ["M312 128H326L332 292H314Z", HELL]) + koerper("#6A0406", 5, ["M262 96L274 94L286 270L276 268L262 180Z", "#E20A0E"]));

/** Sturzflug 3: hochgezogen, von oben mit Kokarden. 560 × 460, Mitte 280. */
export const sturzOben = (): string => bild("0 0 560 460",
  koerper(RAND, 24, ["M250 180H310L304 420H256Z", GRUEN], ["M170 392C210 370 350 370 390 392C360 432 200 432 170 392Z", GRUEN], ["M40 212H520V244L500 270H60L40 244Z", TIEF], ["M20 60L540 60V150L520 172H40L20 150Z", GRUEN])
  + flaechen(["M170 392C210 370 350 370 390 392C340 386 220 386 170 392Z", HELL], ["M40 212H520V226H40Z", HELL], ["M20 60L540 60V80H20Z", HELL], ["M274 200H290L288 400H274Z", HELL])
  + spiegel(280, koerper("#8E8200", 4, ["M104 164H126V222H104Z", GELB]) + `<circle cx="106" cy="116" r="50" fill="#1499F5"/><circle cx="106" cy="116" r="32" fill="#F10B0E"/>`)
  + spiegel(280, koerper("#7A4408", 6, ["M176 78L252 40L262 64L190 104Z", "#FFA60F"])) + `<g transform="translate(280 178) scale(.82 .9)">` + haubeOben() + `</g>`
  + koerper("#6A0406", 5, ["M286 250L304 250L316 352L300 356Z", "#E20A0E"]));
function haubeOben(): string {
  return koerper("#4A200C", 9, ["M-128 10L-104-6L-92-70L-46-112H46L92-70L104-6L128 10L120 70L84 88H-84L-120 70Z", LEDER]) + flaechen(["M-92-70L-46-112H46L92-70L70-74C30-94-30-94-70-74Z", "#8A4522"], ["M-128 10L-104-6L-96 84L-120 70ZM128 10L104-6L96 84L120 70Z", LEDER2]) + `<path d="M-4-110C-10-50 6-10-2 86" stroke="#4A200C" stroke-width="7" fill="none"/>`;
}

/** Hügelkette am Horizont, nahtlos wiederholbar. 1480 × 170. */
export function huegelkette(vorn: boolean): string {
  const buckel = (x: number, b: number, h: number, f: string) => `<path d="M${x - b} 172Q${x - b * 0.42} ${172 - h * 1.02} ${x} ${172 - h}Q${x + b * 0.42} ${172 - h * 1.02} ${x + b} 172Z" fill="${f}"/>`;
  const l: [number, number, number][] = vorn ? [[364, 136, 128], [1046, 104, 86], [1510, 120, 96], [30, 120, 96], [760, 90, 46]] : [[176, 92, 116], [496, 96, 70], [866, 84, 62], [1196, 92, 110], [1330, 100, 60], [650, 80, 84]];
  return bild("0 0 1480 170", l.map(([x, b, h], i) => buckel(x, b, h, vorn ? "#52D2E6" : i % 2 ? "#6BD6E6" : "#77E2F2")).join(""));
}
/** Unscharfe Büsche ganz vorn. 1480 × 130. */
export function buschreihe(): string {
  const f = kennung(), b = (x: number, y: number, r: number, c: string) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.62}" fill="${c}"/>`;
  return bild("0 0 1480 130", `<filter id="${f}" x="-5%" y="-40%" width="110%" height="180%"><feGaussianBlur stdDeviation="8"/></filter><g filter="url(#${f})">` + [0, 90, 180, 300, 390, 1120, 1190, 1280, 1380, 1470].map((x, i) => b(x, 112 - (i % 3) * 12, 74, i % 2 ? "#2E5E12" : "#3A7418") + b(x + 24, 124 - (i % 3) * 12, 46, "#4E9A22")).join("") + `</g>`);
}
/** Kleiner Ballon mit Glanz. 100 × 130. */
export const kleinballon = (farbe: string): string => bild("-4 -4 108 138", koerper(dunkler(farbe, 0.45), 7, ["M42 110H58L64 124H36Z", dunkler(farbe, 0.15)], ["M50 4C80 4 98 28 96 56C94 86 72 106 54 114H46C28 106 6 86 4 56C2 28 20 4 50 4Z", farbe]) + flaechen(["M50 4C80 4 98 28 96 56C94 86 72 106 54 114C74 92 84 40 44 5Z", dunkler(farbe, 0.16)]) + `<ellipse cx="32" cy="34" rx="11" ry="17" fill="${heller(farbe, 0.75)}" transform="rotate(24 32 34)"/>`);
export const PENGSTERN = bild("-60 -60 120 120", `<path d="M0-54L14-20L52-26L26 4L46 40L8 26L-14 54L-18 20L-54 10L-22-8L-30-44Z" fill="#fff" stroke="#7F9FAE" stroke-width="4" stroke-linejoin="round"/>`);
const puff = (): string => bild("0 0 40 40", `<path d="M20 3L25 10L34 8L32 17L38 24L29 27L27 37L19 31L10 36L9 26L2 20L10 15L11 6Z" fill="#fff"/>`);

/** Wölkchenband, das langsam nach links zieht. 1600 × 500. */
const wolkenband = (): string => bild("0 0 1600 500", ([[180, 120, 1], [620, 330, 0.7], [980, 90, 0.8], [1360, 280, 1.1]] as const).map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M-120 26C-150 26-150-8-118-10C-112-44-62-50-46-24C-26-60 34-54 40-18C74-36 112-14 100 10C122 14 118 32 96 32H-108Z" fill="#fff" opacity=".34"/>`).join(""));

const adresse = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
/** Inhalt von #boot: Himmel, Flieger und „Lädt…“. Das Aussehen steht in index.html, damit es vor allen anderen Dateien gilt. */
export const vorspannbild = (wort: string): string =>
  `<div class="vs-wolken" aria-hidden="true" style="background-image:url('${adresse(wolkenband())}')"></div><div class="vs-flug"><p class="vs-schritt">${wort}</p><span class="vs-puffs" aria-hidden="true">${`<img src="${adresse(puff())}" alt="">`.repeat(3)}</span>`
  + `<span class="vs-flieger" aria-hidden="true"><img src="${adresse(flieger())}" alt=""><img class="vs-schraube" src="${adresse(schraube())}" alt=""></span></div><p class="vs-zeile" aria-hidden="true"></p><span class="vs-balken" aria-hidden="true"><i></i></span>`;

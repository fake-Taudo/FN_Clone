// Upgrade-Symbole der Militär-Türme (100 × 100): ein Gegenstand je Upgrade, passend zu Waffe und Fahrzeug der Figur.
import { schein, wurfpfeil } from "./figuren/bau";
import { ananas, fliegerbombe } from "./figuren/t10";
import { granate } from "./figuren/t13";
import { nachtsicht } from "./figuren/t19";
import { deckflugzeug } from "./figuren/t26";
import { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, kreis, platte, teil, zahnkranz } from "./stil";
import { aus, ballon, berge, eile, gesicht, knall, muenze, pfeil, visier, wasser } from "./symbolTeile";
import { flammenform, g, kalt, linie, strich, zacken } from "./symboleUpgrades";

/** Zeppelin um (0,0), Bug rechts, etwa 88 lang. */
export const zeppelin = (farbe: string, zier = "", k = 1): string => g(`scale(${k})`, teil("M-30-8L-50-26L-44-2L-50 24L-30 8Z", dunkler(farbe, 0.2), { ...kalt, s: 4, h: 3 }) + teil(platte(-14, 20, 30, 15, 5), dunkler(farbe, 0.35), { ...kalt, s: 3, h: 3 }) + teil("M-42 0C-30-24 4-30 28-20C40-14 46-6 46 0C46 6 40 14 28 20C4 30-30 24-42 0Z", farbe, { ...kalt, s: 11, h: 5, innen: zier + glanz(20, -12, 10, 4, 14, 0.8) }));
const ringe = strich("M-16-34Q-8 0-16 34M10-34Q20 0 10 34", 7, "#fff");
const stern = (x: number, y: number, r: number, farbe = "#FFE45C"): string => teil(zacken(x, y, r, r * 0.45, 5), farbe, { s: 2, h: 2, k: 4.2 });
const blitz = (x: number, y: number, k = 1, farbe = "#FFE45C", dreh = 0): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M4-26L-16 4H-3L-9 27L16-7H3L12-26Z", farbe, { ...kalt, s: 4, h: 3, k: 5.5 }));
/** Gewehrkugel um (0,0), Spitze rechts. */
const kugel = (farbe = "#FFC531", k = 1, spitze?: string): string => g(`scale(${k})`, teil("M-32-14H2C22-13 36-5 40 0C36 5 22 13 2 14H-32Q-38 0-32-14Z", farbe, { s: 7, h: 4, innen: (spitze ? `<path d="M6-20H50V20H6Q14 0 6-20Z" fill="${spitze}"/>` : "") + strich("M-20-18V18", 5, dunkler(farbe, 0.35)) + glanz(8, -6, 10, 3, 6, 0.8) }));
/** Kiste mit Fallschirm; `was` steht auf der Kiste. */
const fallkiste = (a: string, b: string, was: string): string => strich("M20 34L40 60M42 36L46 60M58 36L54 60M80 34L60 60", 4) + teil("M10 36C12 8 88 8 90 36C82 28 72 28 66 36C58 28 42 28 34 36C28 28 18 28 10 36Z", a, { s: 8, h: 5, innen: `<path d="M34 40C34 20 44 8 50 8C56 8 66 20 66 40Z" fill="${b}"/>` }) + teil(platte(28, 58, 44, 38, 4), "#B5773A", { s: 8, h: 5, innen: strich("M28 68H72M28 84H72", 4, "#6B4326") }) + was;
const geldsack = (k = 1): string => g(`scale(${k})`, teil("M-14-24C-24-34-20-40-12-38C-6-42 6-42 12-38C20-40 24-34 14-24C36-8 40 34 26 38C10 44-12 44-26 38C-40 34-36-8-14-24Z", "#E0B070", { s: 10, h: 6 }) + strich("M-17-24H17", 8, "#8A5630") + bananenbild(0, 12, 0.92));
const bananenbild = (x: number, y: number, k: number): string => g(`translate(${x} ${y}) scale(${k})`, teil("M-22-12C-18 10 2 24 24 16C28 14 28 8 24 7C10 7-4-2-10-17C-14-22-23-20-22-12Z", "#FFD23C", { s: 5, h: 3, k: 5 }));
const pfeilRund = (x: number, y: number, r: number, von: number, bis: number, farbe = "#fff", w = 8): string => { const p = (a: number, q = r) => `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`, l = bis - von > Math.PI ? 1 : 0, t = bis + 0.05; return linie(`M${p(von)}A${r} ${r} 0 ${l} 1 ${p(bis)}`, farbe, w, KONTUR_KALT, 6) + teil(`M${p(t - 0.05, r - w * 1.7)}L${p(t - 0.05, r + w * 1.7)}L${p(t + (w * 2) / r)}Z`, farbe, { ...kalt, s: 0, h: 0, k: 5 }); };
const kanonenkugel = (x: number, y: number, r: number, f: string): string => teil(kreis(x, y, r), f, { ...kalt, s: r * 0.36, h: r * 0.24, k: 5.5 });
const rahmen = (farbe: string): string => linie("M8 28V8H28M72 8H92V28M92 72V92H72M28 92H8V72", farbe, 7, KONTUR_KALT, 5);
const triebwerk = (f: string): string => g("translate(56 46) rotate(-38)", g("translate(-44 0) rotate(-90) scale(.72)", flammenform()) + teil("M-34-15L-20-20H26C40-16 46-6 46 0C46 6 40 16 26 20H-20L-34 15Z", f, { ...kalt, s: 9, h: 5, innen: strich("M-14-24V24M8-24V24", 5, dunkler(f, 0.4)) }) + teil(platte(-42, -15, 14, 30, 4), "#FFC531", { ...kalt, s: 4, h: 3 }));
const kampfpfeil = (x: number, y: number, k: number, d: number, f: string): string => g(`translate(${x} ${y}) rotate(${d})`, wurfpfeil({ flosse: f, spitze: "#E6ECF8", k }));

export const MILITAER_SYMBOLE: Record<string, () => string> = {
  // ---------- Scharfschützenaffe ----------
  t19a1: () => [[34, 40, "#E2322B"], [66, 40, "#2F7FE0"], [50, 62, "#6CBF2E"]].map(([x, y, f]) => g(`translate(${x} ${y}) scale(.52)`, ballon(f as string, false))).join("") + visier("#FF4A3C", 38),
  t19a2: () => g("translate(50 50) scale(.88)", ballon("#F4F7FF", false) + `<path d="M-33-8C-20 0 18-2 33-10L32 2C16 10-20 8-31 3Z" fill="#E2322B"/><path d="M-31 6C-16 14 18 12 31 5L25 16C12 20-12 20-24 16Z" fill="#2F7FE0"/><path d="M-32-18C-16-12 16-12 32-20L27-30C12-26-14-26-27-28Z" fill="#1B2036"/>`) + visier("#FF4A3C", 38),
  t19a3: () => g("translate(50 50) scale(.9)", ballon("#B5773A", false) + strich("M-20-28Q-10-10-22 8M2-38Q10-14 0 14M20-26Q14-6 22 6", 4.5, "#6B4326")) + visier("#FFC531", 38),
  t19a4: () => g("translate(50 58) rotate(-8)", zeppelin("#3E8ED0", ringe)) + stern(20, 22, 13) + stern(50, 13, 11) + stern(80, 22, 13),
  t19a5: () => schein(50, 50, 56, "#FFC531", 0.9) + g("translate(50 54) rotate(-8)", zeppelin("#D9302B", strich("M-16-34Q-8 0-16 34M10-34Q20 0 10 34", 7, "#1B2036"), 1.02)) + blitz(24, 26, 0.86, "#FFE45C", 12) + blitz(78, 78, 0.86, "#FFE45C", 12),
  t19b1: () => g("translate(48 62) scale(.6)", nachtsicht(false)) + teil("M26 26L50 10L74 26V40H26Z", "#3A4152", { ...kalt, s: 6, h: 4 }) + funkel(82, 22, 9),
  t19b2: () => teil(zacken(50, 50, 48, 24, 8), "#FF7A1E", { s: 8, h: 5 }) + `<path d="${zacken(50, 50, 28, 15, 8)}" fill="#FFE27A"/>` + [[14, 22], [86, 24], [82, 82], [18, 80]].map(([x, y], i) => g(`translate(${x} ${y}) rotate(${i * 90 + 45})`, teil("M-9-6L10 0L-9 7L-4 0Z", "#8B94A8", { ...kalt, s: 3, h: 2, k: 4.5 }))).join(""),
  t19b3: () => [[22, 30], [74, 26], [60, 74]].map(([x, y]) => g(`translate(${x} ${y}) scale(.5)`, ballon("#E2322B", false))).join("") + linie("M4 78L24 48L52 54L72 44L66 62", "#FFE45C", 6, KONTUR, 5) + g("translate(88 84) rotate(40) scale(.44)", kugel()),
  t19b4: () => fallkiste("#6CBF2E", "#F6EFD8", bananenbild(50, 78, 0.8)),
  t19b5: () => schein(50, 50, 56, "#FFD75A", 0.9) + gesicht("T19", [0, 5, 0], 0.4, 106),
  t19c1: () => eile(4) + g("translate(62 38) rotate(-45)", kugel("#FFC531", 1)),
  t19c2: () => eile(5) + g("translate(46 36) rotate(-45)", kugel("#FFC531", 0.84)) + g("translate(72 58) rotate(-45)", kugel("#FFC531", 0.84)),
  t19c3: () => [[32, 52, -10], [68, 46, 8]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-15-34H15L20 32Q0 42-14 34Z", "#5F8E3A", { ...kalt, s: 8, h: 4, innen: strich("M-16-14H20M-15 4H20M-14 20H20", 4, "#33501E") }) + g("translate(0 -40) rotate(-90) scale(.42)", kugel("#FFC531", 1, "#C4702A")))).join(""),
  t19c4: () => Array.from({ length: 5 }, (_, i) => g(`translate(${24 + i * 14} ${28 + Math.abs(i - 2) * 3}) rotate(-90) scale(.5)`, kugel("#FFC531", 1, "#C4702A"))).join("") + teil("M12 44H88L84 92Q50 98 16 92Z", "#5F8E3A", { ...kalt, s: 10, h: 6, innen: strich("M12 58H88", 5, "#33501E") + stern(50, 76, 12, "#F6EFD8") }),
  t19c5: () => schein(50, 50, 56, "#FFC531", 0.9) + aus("T19", [0, 0, 5], ["waffe"], 236, 226, 0.52) + funkel(18, 22, 11) + funkel(84, 80, 11),
  // ---------- Freibeuteraffe ----------
  t26a1: () => eile(4) + pfeil(60, 40, 0.94, -45, { flosse: "#1E2230", rumpf: "#33405C" }),
  t26a2: () => pfeil(40, 58, 0.86, -45, { flosse: "#33405C" }) + pfeil(62, 36, 0.86, -45, { flosse: "#33405C" }),
  t26a3: () => aus("T26", [3, 0, 0], ["hinten", "bauch", "geschuetz"], 162, 214, 0.32) + wasser(82),
  t26a4: () => g("translate(50 24)", deckflugzeug("#59627F", "#E5312B", 0.62)) + aus("T26", [4, 0, 0], ["hinten", "bauch"], 160, 226, 0.31) + wasser(84),
  t26a5: () => schein(50, 50, 56, "#FFC531", 0.9) + g("translate(28 22)", deckflugzeug("#26304F", "#FFC531", 0.5)) + g("translate(72 18)", deckflugzeug("#26304F", "#FFC531", 0.5)) + aus("T26", [5, 0, 0], ["hinten", "bauch"], 160, 226, 0.31) + wasser(84),
  t26b1: () => [[28, 30], [66, 24], [48, 52], [80, 60], [24, 74]].map(([x, y]) => kanonenkugel(x, y, 15, "#B23BB4")).join(""),
  t26b2: () => schein(62, 38, 40, "#FF6A1E", 0.8) + g("translate(38 62) rotate(-135) scale(.98)", flammenform()) + kanonenkugel(62, 38, 23, "#8E2FA8"),
  t26b3: () => g("translate(48 50) rotate(-24)", teil("M-34-18H26L30-14V14L26 18H-34Q-46 0-34-18Z", "#2B2D35", { ...kalt, s: 11, h: 5, innen: strich("M-8-24V24", 6, "#59627F") }) + teil(platte(24, -23, 13, 46, 5), "#4A5268", { ...kalt, s: 4, h: 3 })) + teil(kreis(40, 74, 20), "#8A5630", { s: 6, h: 4 }) + strich("M40 56V92M22 74H58M27 61L53 87M53 61L27 87", 5, KONTUR) + teil(kreis(40, 74, 7), "#D9A05A", { s: 2, h: 2, k: 5 }),
  t26b4: () => strich("M16 6V98", 14, KONTUR) + strich("M16 6V98", 5, "#B5773A") + teil("M20 12C40 4 60 22 92 12C86 32 88 50 94 66C66 76 44 56 20 66Z", "#1E2230", { ...kalt, s: 8, h: 5, innen: schaedelbild(54, 38, 0.86) }),
  t26b5: () => schein(50, 50, 56, "#FFC531", 0.8) + strich("M12 6V98", 13, KONTUR) + strich("M12 6V98", 5, "#B5773A") + teil("M16 8C34 0 50 16 78 8C74 22 74 34 80 46C56 54 38 38 16 46Z", "#1F7A4A", { ...kalt, s: 7, h: 4, innen: schaedelbild(46, 27, 0.6, "#FFC531") }) + strich("M34 46V98", 13, KONTUR) + strich("M34 46V98", 5, "#B5773A") + teil("M38 50C56 42 70 58 96 50C92 64 92 76 98 88C74 96 58 80 38 88Z", "#8E1F2B", { ...kalt, s: 7, h: 4, innen: schaedelbild(68, 69, 0.6) }),
  t26c1: () => berge() + strich("M8 60Q18 26 44 22", 5) + pfeil(70, 28, 0.64, -20, { flosse: "#33405C" }),
  t26c2: () => strich("M50 98V60", 18, KONTUR) + strich("M50 98V60", 8, "#8A5630") + strich("M50 40V6", 10, KONTUR) + teil("M50 4L86 14L50 26Z", "#FFC531", { s: 4, h: 3 }) + teil("M16 44H84L74 78H26Z", "#A8662E", { s: 10, h: 5, innen: strich("M18 56H82M22 68H78", 5, "#6B3A1C") }) + teil(platte(10, 38, 80, 12, 5), "#C98A4A", { s: 4, h: 3 }),
  t26c3: () => g("translate(50 52) scale(1.12)", geldsack()),
  t26c4: () => teil(platte(12, 30, 76, 62, 5), "#C98A4A", { s: 12, h: 6, innen: strich("M12 48H88M12 74H88M34 30V92M66 30V92", 5, "#7A4A22") }) + teil(kreis(50, 61, 21), "#F6EFD8", { s: 5, h: 3, innen: bananenbild(50, 62, 0.7) }) + muenze(24, 24, 13) + muenze(48, 18, 13) + muenze(74, 24, 13),
  t26c5: () => schein(50, 50, 56, "#FFC531", 0.8) + teil("M8 40L78 30L94 42V84L78 94L8 84Z", "#D9302B", { ...kalt, s: 12, h: 6, innen: strich("M22 34V90M36 32V92M50 30V92M64 28V94", 5, "#8E1F22") }) + [[22, 32], [44, 27], [66, 24], [34, 16], [56, 11]].map(([x, y]) => muenze(x, y, 13)).join("") + muenze(18, 88, 12),
  // ---------- Affenfliegerass ----------
  t10a1: () => eile(4) + pfeil(60, 40, 0.94, -45, { flosse: "#5FA62C" }),
  t10a2: () => Array.from({ length: 8 }, (_, i) => { const a = i * 45 + 22; return g(`rotate(${a} 50 50) translate(78 50)`, wurfpfeil({ flosse: "#5FA62C", spitze: "#E6ECF8", k: 0.48 })); }).join("") + teil(kreis(50, 50, 9), "#FFC531", { s: 3, h: 3, k: 5 }),
  t10a3: () => aus("T10", [3, 0, 0], null, 162, 208, 0.31),
  t10a4: () => Array.from({ length: 7 }, (_, i) => g(`rotate(${100 + i * 28} 56 34) translate(98 34)`, wurfpfeil({ flosse: "#E5312B", spitze: "#E6ECF8", k: 0.42 }))).join("") + g("rotate(-46 50 40)", aus("T10", [4, 0, 0], null, 190, 200, 0.26)),
  t10a5: () => schein(50, 50, 56, "#FF7A1E", 0.9) + g("rotate(-46 50 50)", aus("T10", [5, 0, 0], ["strahl", "bauch", "kanzel"], 180, 204, 0.34)),
  t10b1: () => g("translate(50 56) rotate(10)", ananas(0.94)),
  t10b2: () => g("translate(50 50) scale(.72)", ballon("#7BA64A")) + visier("#8CF03C", 38),
  t10b3: () => [[28, 24], [70, 30], [36, 66], [78, 74]].map(([x, y], i) => g(`translate(${x} ${y}) rotate(78) scale(${i ? 0.58 : 0.54})`, fliegerbombe("#59627F", "#E5312B"))).join(""),
  t10b4: () => `<ellipse cx="50" cy="84" rx="40" ry="12" fill="none" stroke="${KONTUR_KALT}" stroke-width="13"/><ellipse cx="50" cy="84" rx="40" ry="12" fill="none" stroke="#FF4A3C" stroke-width="6"/>` + linie("M50 72V98M6 84H22M78 84H94", "#FF4A3C", 5, KONTUR_KALT, 4) + g("translate(50 38) rotate(90)", fliegerbombe("#5B6B4A", "#8CF03C", 0.94, teil(kreis(2, 0, 13), "#F2C230", { ...kalt, s: 0, h: 0, k: 4, innen: [0, 120, 240].map((r) => `<path d="M2 0L-4-12A14 14 0 0 1 8-12Z" fill="#1B2036" transform="rotate(${r} 2 0)"/>`).join("") }))),
  t10b5: () => teil(zacken(50, 50, 54, 35, 12), "#FF4A2A", { s: 6, h: 4 }) + `<path d="${zacken(50, 50, 42, 28, 12)}" fill="#FFC21E"/>` + g("translate(50 48) rotate(66)", fliegerbombe("#8E1F2B", "#FFC531", 1, strich("M-6-30V30", 9, "#FFC531"))),
  t10c1: () => pfeil(48, 54, 1.02, -45, { flosse: "#E2322B" }) + funkel(80, 22, 13) + funkel(24, 26, 8) + funkel(82, 66, 8),
  t10c2: () => pfeilRund(50, 50, 40, 0.5, 5.4, "#FFE45C", 7) + aus("T10", [0, 0, 2], ["schal", "leitwerk", "unten", "bauch", "pilot", "oben", "prop-a", "nabe-a"], 168, 164, 0.21),
  t10c3: () => `<path d="M8 88C12 40 40 84 48 48" fill="none" stroke="${KONTUR}" stroke-width="14" stroke-linecap="round"/><path d="M8 88C12 40 40 84 48 48" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="11 9"/>` + g("translate(76 24) scale(.52)", ballon("#E2322B", false)) + pfeil(52, 44, 0.6, -40, { flosse: "#4F9BFF" }),
  t10c4: () => aus("T10", [0, 0, 4], null, 156, 200, 0.31),
  t10c5: () => schein(50, 50, 56, "#5FC8F5", 0.9) + aus("T10", [0, 0, 5], null, 158, 204, 0.31),
  // ---------- Hubschrauberpilot ----------
  t08a1: () => [[30, 24], [40, 44], [30, 64], [40, 84]].map(([x, y]) => g(`translate(${x + 14} ${y - 2})`, wurfpfeil({ flosse: "#E2322B", spitze: "#E6ECF8", k: 0.62 }))).join(""),
  t08a2: () => schein(18, 40, 30, "#FF4A3C", 0.7) + schein(84, 40, 30, "#4F9BFF", 0.7) + aus("T08", [0, 0, 0], ["heck", "mast", "pilot", "kanone", "schale", "blatt1-h", "nabe-h"], 160, 172, 0.3) + teil(kreis(16, 20, 9), "#FF4A3C", { ...kalt, s: 2, h: 2, k: 5 }) + teil(kreis(84, 20, 9), "#4F9BFF", { ...kalt, s: 2, h: 2, k: 5 }),
  t08a3: () => g("translate(38 62) rotate(-16) scale(.78)", `<g>${ballon("#E2322B", false)}</g>`) + strich("M0 42L88 74", 16, "#7FCBF0") + g("translate(50 34)", teil("M-6-5L-50-14L-54 0L-40 9L-6 5ZM6-5L50 6L52 20L36 22L6 5Z", "#E6ECF8", { ...kalt, s: 4, h: 3 }) + teil(kreis(0, 0, 11), "#59627F", { ...kalt, s: 3, h: 3 })) + eile(2),
  t08a4: () => aus("T08", [4, 0, 0], ["heck", "heck-a", "mast", "kanone", "bauch", "raketen", "blatt1-h", "nabe-h"], 160, 178, 0.3),
  t08a5: () => schein(50, 50, 56, "#FFB02E", 0.95) + aus("T08", [5, 0, 0], ["heck", "heck-a", "mast", "kanone", "bauch", "raketen", "blatt1-h", "nabe-h"], 160, 178, 0.3),
  t08b1: () => triebwerk("#2EA43E"),
  t08b2: () => g("translate(50 50) scale(.78)", ballon("#7BA64A")) + rahmen("#FF4A3C"),
  t08b3: () => g("translate(54 44) scale(.8)", ballon("#E2322B", false)) + linie("M4 26H26C38 26 38 12 28 12M2 50H34C48 50 48 66 36 66M10 76H60C76 76 76 94 62 93", "#CFF0FF", 6, KONTUR_KALT, 5),
  t08b4: () => aus("T08", [0, 4, 0], null, 152, 172, 0.31),
  t08b5: () => schein(50, 50, 56, "#5FC8F5", 0.9) + g("translate(48 56) scale(.4)", marinekopf()),
  t08c1: () => eile(4) + kampfpfeil(60, 40, 0.94, -45, "#2F9E7A"),
  t08c2: () => eile(5, "#FFE45C") + kampfpfeil(46, 40, 0.74, -45, "#2F9E7A") + kampfpfeil(70, 58, 0.74, -45, "#2F9E7A"),
  t08c3: () => g("translate(60 46)", zeppelin("#3E8ED0", ringe, 0.86)) + linie("M2 40H12M2 56H16M2 72H12", "#fff", 7, KONTUR_KALT, 5) + stern(38, 84, 11) + stern(62, 88, 9) + stern(86, 80, 11),
  t08c4: () => Array.from({ length: 4 }, (_, i) => strich(`M${i * 22 + 10} 88L${i * 22 + 28} 12`, 9, i % 2 ? "#7FCBF0" : "#5AAEDC")).join("") + [[50, 26, 0.17], [28, 64, 0.17], [74, 70, 0.17]].map(([x, y, k]) => g(`translate(${x - 50} ${y - 50})`, aus("T08", [0, 0, 4], ["heck", "mast", "kanone", "bauch", "raketen", "blatt1-h", "nabe-h"], 160, 180, k))).join(""),
  t08c5: () => schein(50, 50, 56, "#FFC531", 0.95) + aus("T08", [0, 0, 5], ["heck", "heck-a", "mast", "kanone", "bauch", "raketen", "blatt1-h", "nabe-h"], 160, 178, 0.3),
  // ---------- Mörseraffe ----------
  t13a1: () => [[46, 17], [34, 12], [20, 8]].map(([rx, ry]) => `<ellipse cx="50" cy="80" rx="${rx}" ry="${ry}" fill="none" stroke="${KONTUR}" stroke-width="10"/><ellipse cx="50" cy="80" rx="${rx}" ry="${ry}" fill="none" stroke="#FFE45C" stroke-width="4.5"/>`).join("") + g("translate(50 38) rotate(90)", granate("#79C02E", "#F6C82E")),
  t13a2: () => teil(zacken(50, 50, 52, 32, 11), "#FF8A1E", { s: 6, h: 4 }) + `<path d="${zacken(50, 50, 38, 25, 11)}" fill="#FFE45C"/><path d="${zacken(50, 50, 28, 19, 9)}" fill="#7FCBF0"/>` + g("translate(50 48) scale(.62)", ballon("#E2322B", false)),
  t13a3: () => `<ellipse cx="50" cy="52" rx="45" ry="17" fill="none" stroke="${KONTUR}" stroke-width="13"/><ellipse cx="50" cy="52" rx="45" ry="17" fill="none" stroke="#FFE45C" stroke-width="6"/>` + g("translate(50 52) scale(.86)", ballon("#E2322B", false)) + strich("M6 56C16 72 84 72 94 56", 13, KONTUR) + strich("M6 56C16 72 84 72 94 56", 6, "#FFE45C") + stern(18, 20, 12) + stern(82, 20, 12),
  t13a4: () => teil(zacken(50, 52, 54, 34, 13), "#E2322B", { s: 6, h: 4 }) + `<path d="${zacken(50, 52, 42, 28, 13)}" fill="#FF9B1E"/><path d="${zacken(50, 52, 29, 19, 11)}" fill="#FFF3C0"/>` + [[16, 18, "#2F7FE0", 20], [84, 16, "#6CBF2E", -30], [88, 82, "#E24BE0", 60], [14, 84, "#FFC531", 110]].map(([x, y, f, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-11-8C-2-14 8-8 12 2C6 2 4 10-4 11C-4 4-12 2-11-8Z", f as string, { s: 4, h: 3, k: 5 }))).join(""),
  t13a5: () => schein(50, 50, 56, "#FF5B1E", 0.95) + aus("T13", [5, 0, 0], ["rohr", "platte"], 106, 200, 0.33) + knall(60, 13, 15),
  t13b1: () => g("translate(50 52) rotate(-52)", granate("#79C02E", "#F6C82E", { streif: 1 })) + pfeilRund(50, 50, 42, 3.5, 5.5),
  t13b2: () => g("translate(50 50) rotate(-52) scale(.92)", granate("#79C02E", "#F6C82E", { streif: 1 })) + pfeilRund(50, 50, 42, 3.4, 5.4, "#FFE45C") + pfeilRund(50, 50, 42, 0.3, 2.2, "#FFE45C"),
  t13b3: () => teil(zacken(50, 50, 50, 36, 12), "#FFE45C", { s: 5, h: 4 }) + g("translate(50 51) rotate(-52)", granate("#8B94A8", "#59627F")),
  t13b4: () => aus("T13", [0, 4, 0], ["l1", "l2", "l3", "platte"], 98, 222, 0.42),
  t13b5: () => schein(50, 50, 56, "#FFC531", 0.95) + [[24, 24, 0.5], [58, 16, 0.42], [82, 34, 0.42]].map(([x, y, k]) => g(`translate(${x} ${y}) rotate(105) scale(${k})`, granate("#B4442A", "#FFC531"))).join("") + knall(28, 78, 20) + knall(70, 80, 24),
  t13c1: () => teil(kreis(50, 50, 45), "#33394A", { ...kalt, s: 9, h: 6 }) + teil(kreis(50, 50, 33), "#8FDDF7", { ...kalt, s: 7, h: 0, k: 6, innen: glanz(64, 34, 11, 6, 30, 0.8) }) + linie("M50 20V42M50 58V80M20 50H42M58 50H80", "#FF3B30", 5, KONTUR_KALT, 3.5) + teil(kreis(50, 50, 4.5), "#FF3B30", { ...kalt, s: 0, h: 0, k: 3 }),
  t13c2: () => schein(54, 46, 46, "#FF6A1E", 0.8) + g("translate(28 72) rotate(-135) scale(1.02)", flammenform()) + g("translate(58 42) rotate(-45) scale(.92)", granate("#D9302B", "#FFC531")),
  t13c3: () => schein(26, 22, 26, "#FFE45C", 0.9) + schein(80, 26, 24, "#FFE45C", 0.9) + g("translate(50 56) scale(.86)", ballon("#7BA64A")) + stern(24, 22, 15, "#FFF3C0") + stern(80, 26, 13, "#FFF3C0"),
  t13c4: () => [[16, 22, 200], [84, 20, 320], [90, 72, 20], [14, 78, 160], [50, 92, 90]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-12-8L12 0L-10 8L-4 0Z", "#6E7A3E", { ...kalt, s: 3, h: 2, k: 5 }))).join("") + kanonenkugel(50, 48, 29, "#7B8A96") + strich("M34 40L48 48L42 64M58 32L56 46L70 52", 5, "#FF9B3C"),
  t13c5: () => schein(50, 50, 56, "#FF5B1E", 0.95) + [[18, 0.72], [50, 1.12], [82, 0.72]].map(([x, k]) => g(`translate(${x} 66) scale(${k})`, flammenform("#FF3C1E"))).join("") + g("translate(50 30) rotate(90) scale(.6)", granate("#A8331C", "#FFC531")),
  // ---------- Pfeilschussschütze ----------
  t11a1: () => [22, 50, 78].map((y) => strich(`M4 ${y}H22`, 6) + g(`translate(62 ${y})`, wurfpfeil({ flosse: "#5FA62C", spitze: "#E6ECF8", k: 0.7 }))).join(""),
  t11a2: () => g("translate(50 50) scale(.9)", ballon("#E2322B", false)) + blitz(18, 30, 0.72, "#7FE3FF", 10) + blitz(82, 32, 0.72, "#7FE3FF", -10) + blitz(24, 78, 0.6, "#7FE3FF", 30) + blitz(80, 76, 0.6, "#7FE3FF", -20),
  t11a3: () => schein(74, 26, 34, "#FF3A2F", 0.8) + strich("M46 54L98 2", 24, KONTUR_KALT) + strich("M46 54L98 2", 14, "#FF3A2F") + strich("M46 54L98 2", 5, "#FFE3DC") + aus("T11", [3, 0, 0], ["waffe"], 214, 232, 0.36).replace("<g transform=\"", '<g transform="translate(-10 14) rotate(-45 50 50) '),
  t11a4: () => schein(78, 24, 30, "#FF3AA8", 0.8) + strich("M50 50L98 2", 22, "#FF3AA8") + strich("M50 50L98 2", 9, "#FFE3F6") + aus("T11", [4, 0, 0], ["waffe"], 214, 232, 0.36).replace("<g transform=\"", '<g transform="translate(-10 14) rotate(-45 50 50) '),
  t11a5: () => schein(50, 50, 56, "#FF8A1E", 0.95) + strich("M46 54L104-4", 34, "#FF8A1E") + strich("M46 54L104-4", 20, "#FFE45C") + strich("M46 54L104-4", 8, "#fff") + aus("T11", [5, 0, 0], ["waffe"], 214, 232, 0.36).replace("<g transform=\"", '<g transform="translate(-10 14) rotate(-45 50 50) '),
  t11b1: () => g("translate(50 50) scale(.78)", ballon("#7BA64A")) + rahmen("#FFE45C"),
  t11b2: () => [[24, 26], [54, 18], [80, 32], [36, 52], [66, 56], [24, 80], [54, 86]].map(([x, y]) => kampfpfeil(x, y, 0.46, -30, "#5FA62C")).join(""),
  t11b3: () => aus("T11", [0, 3, 0], ["waffe"], 226, 232, 0.6).replace("<g transform=\"", '<g transform="rotate(-30 50 50) '),
  t11b4: () => [[-34, 0.5], [-11, 0.56], [12, 0.56], [35, 0.5]].map(([d, k]) => g(`translate(12 84) rotate(${d - 46}) translate(58 0) scale(${k})`, g("translate(-40 0) rotate(-90) scale(.5)", flammenform()) + kegelrakete("#A24BFF", "#E6ECF8"))).join(""),
  t11b5: () => schein(50, 50, 56, "#8CF03C", 0.9) + g("translate(36 40) rotate(-45) scale(.88)", g("translate(-42 0) rotate(-90) scale(.6)", flammenform()) + kegelrakete("#8CF03C", "#5B2A8E")) + g("translate(66 66) rotate(-45) scale(.88)", g("translate(-42 0) rotate(-90) scale(.6)", flammenform()) + kegelrakete("#8CF03C", "#5B2A8E")),
  t11c1: () => strich("M50 60L22 96M50 60L78 96M50 60V98", 15, KONTUR_KALT) + strich("M50 60L22 96M50 60L78 96M50 60V98", 6, "#8B94A8") + teil(zahnkranz(50, 54, 19, 14, 9), "#8B94A8", { ...kalt, s: 5, h: 3 }) + pfeilRund(50, 44, 36, 3.3, 6),
  t11c2: () => knall(76, 26, 22) + pfeil(46, 56, 1.04, -45, { flosse: "#2F7FE0", rumpf: "#33405C" }),
  t11c3: () => [[78, 14], [90, 34], [66, 30], [84, 56], [60, 10]].map(([x, y]) => kanonenkugel(x, y, 8.5, "#8E99A8")).join("") + g("translate(34 66) rotate(-45)", teil(platte(-30, -20, 56, 40, 8), "#5F8E3A", { ...kalt, s: 10, h: 5, innen: strich("M-12-24V24", 6, "#33501E") }) + teil(platte(20, -25, 14, 50, 5), "#8B94A8", { ...kalt, s: 4, h: 3 })),
  t11c4: () => aus("T11", [0, 0, 4], null, 162, 206, 0.32),
  t11c5: () => schein(50, 50, 56, "#5FC8F5", 0.95) + aus("T11", [0, 0, 5], null, 162, 206, 0.32),
};
function schaedelbild(x: number, y: number, k: number, f = "#F6F2E6"): string {
  return g(`translate(${x} ${y}) scale(${k})`, teil("M-22-6C-26-26-12-32 0-32C12-32 26-26 22-6C20 0 16 2 12 4V14H-12V4C-16 2-20 0-22-6Z", f, { s: 0, h: 0, k: 4 }) + `<circle cx="-9" cy="-10" r="6.5" fill="#1B2036"/><circle cx="10" cy="-10" r="6.5" fill="#1B2036"/>` + strich("M-4 6V14M5 6V14", 3.5, "#1B2036") + linie("M-24 18L24 32M24 18L-24 32", f, 5, "#1B2036", 3));
}
function kegelrakete(spitze: string, rumpf: string): string {
  return teil("M-26-10L-46-26L-40 0L-46 26L-26 10Z", spitze, { ...kalt, s: 4, h: 3 }) + teil("M-36-14H14C32-14 44-6 50 0C44 6 32 14 14 14H-36Z", rumpf, { ...kalt, s: 8, h: 4, innen: `<path d="M18-18H56V18H18Z" fill="${spitze}"/>` + strich("M-14-16V16", 6, spitze) });
}
function marinekopf(): string {
  return aus("T08", [0, 5, 0], ["marine"], 66, 196, 2.6).replace("translate(50 50)", "translate(0 0)");
}

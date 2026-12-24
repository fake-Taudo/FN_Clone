// Upgrade-Symbole der Zauberer (100 × 100): ein Gegenstand je Upgrade, passend zu Zauber und Figur.
import { schein, stirnbrille } from "./figuren/bau";
import { feder, windpfeil, wurfbogen } from "./figuren/t07";
import { buch, geist, phoenix } from "./figuren/t14";
import { kristall } from "./figuren/t15";
import { blendgranate, klebebombe, wurfstern } from "./figuren/t16";
import { kolben, monster } from "./figuren/t17";
import { blitzball, dorn, ranke, wirbel } from "./figuren/t22";
import { dreizack, notenzeichen } from "./figuren/t23";
import { figurSvg } from "./figuren/index";
import { feuerball, kugel, schaedel, splitter } from "./figuren/zauberei";
import { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, heller, kreis, platte, teil } from "./stil";
import { aus, ballon, berge, eile, gesicht, knall, kraehenfuss, leimballon, muenze, spritzer } from "./symbolTeile";
import { blattform, flammenform, g, kalt, linie, schneestern, strich, tropfenform, zacken } from "./symboleUpgrades";

const gold = schein(50, 50, 56, "#FFC531", 0.9);
const blitz = (x: number, y: number, k = 1, farbe = "#FFE45C", dreh = 0): string => g(`translate(${x} ${y}) rotate(${dreh}) scale(${k})`, teil("M4-26L-16 4H-3L-9 27L16-7H3L12-26Z", farbe, { ...kalt, s: 4, h: 3, k: 5.5 }));
/** Energiekugel mit Schweif von unten links. */
const magie = (x: number, y: number, r: number, farbe: string): string => teil(`M${x - r * 0.9} ${y - r * 0.6}C${x - r * 1.9} ${y - r * 0.1} ${x - r * 2.2} ${y + r * 0.6} ${x - r * 2.9} ${y + r * 1.3}C${x - r * 2} ${y + r * 1.1} ${x - r * 2} ${y + r * 1.6} ${x - r * 2.2} ${y + r * 2.4}C${x - r * 1.2} ${y + r * 2} ${x - r * 0.4} ${y + r * 1.8} ${x + r * 0.6} ${y + r * 0.9}Z`, farbe, { ...kalt, s: 6, h: 4 }) + teil(kreis(x, y, r), farbe, { ...kalt, s: r * 0.2, h: 4, innen: `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#fff"/>` });
const stern = (x: number, y: number, k: number, d = 0, farbe = "#DCE6F6", lang = false): string => g(`translate(${x} ${y}) rotate(${d})`, wurfstern(farbe, { k, lang }));
const welle = (r: number, farbe: string): string => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${KONTUR_KALT}" stroke-width="12"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${farbe}" stroke-width="5"/>`;
const goldballon = (rest: string): string => ballon(rest, false) + `<clipPath id="gb${rest.slice(1)}"><path d="M-40-50H40V2C24 12 14-4 2 6C-8 14-20 0-40 8Z"/></clipPath><g clip-path="url(#gb${rest.slice(1)})">${ballon("#FFD23C", false)}</g>` + strich("M-32 7C-20 0-8 14 2 6C14-4 22 10 32 2", 5, KONTUR);
/** Pfeil der Himmelswächter mit Spitze nach oben rechts. */
const flug = (x: number, y: number, k: number, l: [number, number, number], d = -45): string => g(`translate(${x} ${y}) rotate(${d})`, windpfeil({ A: l[0], B: l[1], C: l[2] }, k));
const bogenbild = (l: [number, number, number], k = 0.44): string => g(`translate(54 50) scale(${k})`, strich("M-32-108L-26 0L-32 108", 6, KONTUR_KALT) + wurfbogen({ A: l[0], B: l[1], C: l[2] }) + g("translate(-4 0)", windpfeil({ A: l[0], B: l[1], C: l[2] }, 1.05)));
const windbogen = (d: string, farbe = "#DFFFF6"): string => linie(d, farbe, 6, KONTUR_KALT, 5);

export const ZAUBERER_SYMBOLE: Record<string, () => string> = {
  // ---------- Zaubereraffe ----------
  t14a1: () => linie("M8 40C10 8 58 2 74 26", "#fff", 6, KONTUR_KALT, 5) + teil("M64 28L84 12L88 40Z", "#FFFFFF", { ...kalt, s: 4, h: 0, k: 5.5 }) + magie(62, 60, 19, "#C23BFF"),
  t14a2: () => g("translate(36 60) scale(.86)", ballon("#C9302B", false)) + g("translate(72 28) rotate(-90)", magie(0, 0, 15, "#C23BFF")) + teil(zacken(50, 46, 20, 9, 8), "#FFFFFF", { ...kalt, s: 3, h: 0, k: 5 }),
  t14a3: () => g("translate(50 66) scale(.82)", buch("#7A3BC9", "#E08BFF")) + g("translate(50 32)", kugel(17, "#C23BFF", { zacken: 10 })) + funkel(16, 26, 8) + funkel(84, 30, 9),
  t14a4: () => [[-34, 22, 62, 0.8], [-6, 40, 46, 0.92], [20, 60, 34, 0.8]].map(([d, x, y, k]) => g(`translate(${x + 12} ${y - 6}) rotate(${d})`, splitter(d > 0 ? "#C9A8FF" : "#9FE8FF", k * 1.24))).join("") + g("translate(66 72) scale(.6)", ballon("#E2322B", false)) + knall(56, 60, 12),
  t14a5: () => gold + gesicht("T14", [5, 0, 0], 0.37, 116),
  t14b1: () => g("translate(56 48) rotate(-138)", g("translate(0 -6) scale(1.02)", flammenform())) + `<circle cx="62" cy="42" r="15" fill="#FFF3C0"/>`,
  t14b2: () => [[24, 60, 0.72], [76, 58, 0.76], [50, 44, 1.02], [36, 74, 0.5], [66, 76, 0.5]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, flammenform())).join("") + linie("M8 92H92", "#6B3E20", 7),
  t14b3: () => teil("M10 34C18 14 40 8 58 16L78 10L74 26C84 32 88 42 84 50L62 48C58 60 46 66 34 62C18 60 8 48 10 34Z", "#D9402B", { s: 10, h: 5, innen: strich("M60 40H86", 4, KONTUR) }) + teil(kreis(56, 30, 7), "#FFE27A", { s: 2, h: 0, k: 4.5, innen: `<ellipse cx="57" cy="30" rx="2" ry="6" fill="#2C1407"/>` }) + g("translate(72 72) rotate(132) scale(.8)", flammenform()) + teil("M20 18L8 2L32 10Z", "#FFE9B8", { s: 3, h: 2, k: 5 }),
  t14b4: () => schein(50, 50, 52, "#FF6A1E", 0.6) + g("translate(-4 -14) scale(.35)", figurSvg(phoenix(false))),
  t14b5: () => gold + g("translate(-6 -18) scale(.37)", figurSvg(phoenix(true))) + funkel(16, 82, 9) + funkel(86, 80, 9),
  t14c1: () => magie(62, 40, 24, "#8E3BFF") + funkel(20, 22, 10) + funkel(34, 12, 6) + funkel(88, 78, 8),
  t14c2: () => teil(kreis(50, 50, 42), "#B79BE8", { ...kalt, s: 8, h: 5 }) + teil(kreis(50, 50, 31), "#6B2FB8", { ...kalt, s: 6, h: 0, k: 5 }) + g("translate(50 50) scale(.6)", ballon("#4F9A4B")),
  t14c3: () => strich("M50 2V12M12 14L20 22M88 14L80 22M2 50H12M98 50H88M16 88L24 80M84 88L76 80", 6) + g("translate(50 50) scale(.96)", ballon("#4F9A4B") + `<clipPath id="schimmer"><path d="M-44-50H44V-2H-44Z"/></clipPath><g clip-path="url(#schimmer)">${ballon("#E2322B", false)}</g>`) + linie("M12 48H88", "#FFFFFF", 6, KONTUR_KALT, 4.5),
  t14c4: () => g("translate(50 58) scale(.9)", ballon("#8CD04A", false)) + g("translate(50 36) scale(.92)", schaedel(1)),
  t14c5: () => gold + gesicht("T14", [0, 0, 5], 0.4, 118),
  // ---------- Ninja-Affe ----------
  t16a1: () => eile(5) + stern(62, 40, 0.94, 18, "#59627F"),
  t16a2: () => stern(50, 50, 1.02, 12, "#DCE6F6", true) + funkel(18, 22, 10) + funkel(84, 80, 11),
  t16a3: () => eile(2) + stern(33, 34, 0.66, 10, "#DCE6F6", true) + stern(64, 62, 0.76, 32, "#DCE6F6", true),
  t16a4: () => ([[50, 18, 0], [82, 42, 24], [70, 80, 48], [30, 80, 12], [18, 42, 36]] as const).map(([x, y, d]) => stern(x, y, 0.42, d, "#DCE6F6", true)).join("") + funkel(50, 52, 14),
  t16a5: () => gold + gesicht("T16", [5, 0, 0], 0.42, 110),
  t16b1: () => g("translate(54 58) scale(.98)", ballon("#E2322B", false)) + linie("M26 34C10 34 8 12 24 10C38 8 42 26 30 28C22 28 22 20 27 19", "#fff", 5, KONTUR_KALT, 4) + linie("M84 24C72 24 72 8 82 8C92 8 92 20 84 18", "#fff", 4, KONTUR_KALT, 4),
  t16b2: () => g("translate(38 60) scale(.88)", ballon("#4F9A4B")) + linie("M14 74L60 46", "#fff", 5, KONTUR_KALT, 4) + stern(70, 32, 0.7, 14, "#59627F"),
  t16b3: () => g("translate(50 50) rotate(-24)", teil("M-28-34H28V34H-28Z", "#F6E7C0", { s: 8, h: 4, innen: strich("M-14-18H14M-14-4H16M-14 10H8", 5, "#B08A4A") + `<circle cx="12" cy="20" r="7" fill="#C9302B"/>` }) + [-1, 1].map((s) => g(`translate(0 ${s * 38})`, teil(platte(-36, -9, 72, 18, 8), "#C9302B", { s: 5, h: 3 }) + teil(platte(-44, -5, 10, 10, 3), "#8A4A22", { s: 2, h: 2, k: 4.5 }) + teil(platte(34, -5, 10, 10, 3), "#8A4A22", { s: 2, h: 2, k: 4.5 }))).join("")),
  t16b4: () => [[32, 40, "#2F7FE0", 0.72], [66, 38, "#E2322B", 0.9]].map(([x, y, f, k]) => g(`translate(${x} ${y}) scale(${k})`, ballon(f as string, false))).join("") + linie("M6 84C22 70 34 96 50 82C66 70 78 94 94 80", "#fff", 7, KONTUR_KALT, 4.5),
  t16b5: () => gold + gesicht("T16", [0, 5, 0], 0.41, 116),
  t16c1: () => linie("M8 26C40 4 90 14 84 44C78 66 40 60 30 78", "#fff", 6, KONTUR_KALT, 4.5) + stern(52, 60, 0.86, 16, "#5FE3FF"),
  t16c2: () => [[26, 34, 0.54], [74, 32, 0.54], [50, 68, 0.68]].map(([x, y, k]) => g(`translate(${x} ${y})`, kraehenfuss("#9FB0CC", k))).join(""),
  t16c3: () => strich("M50 2V14M10 18L20 28M90 18L80 28M2 56H14M98 56H86M16 92L26 82M84 92L74 82", 6) + g("translate(50 58)", blendgranate(1.02)),
  t16c4: () => g("translate(50 54) scale(1.04)", ballon("#E2322B", false)) + g("translate(38 44) rotate(-20)", klebebombe(0.62)) + g("translate(68 62) rotate(14)", klebebombe(0.5)),
  t16c5: () => gold + g("translate(50 50)", klebebombe(1.12, "#8E1F22", "#FFE27A", "#FFC531")) + funkel(16, 18, 10) + funkel(86, 84, 10),
  // ---------- Alchemist ----------
  t17a1: () => strich("M8 30L18 38M92 30L82 38M50 2V10", 6) + g("translate(50 60) rotate(8)", kolben("#E5312B", { k: 0.94 })),
  t17a2: () => g("translate(38 66) scale(.6)", tropfenform("#8CF03C")) + g("translate(58 40) rotate(-45)", teil("M-36-8H8V8H-36Z", "#59627F", { ...kalt, s: 4, h: 3 }) + teil("M6-17L44 0L6 17Q14 0 6-17Z", "#7BE33A", { ...kalt, s: 5, h: 4 }) + teil("M-30-8L-48-20L-40 0L-48 20L-30 8Z", "#FFC531", { s: 3, h: 2, k: 5.5 })),
  t17a3: () => g("translate(50 58) rotate(-8)", kolben("#FF7A1E", { form: "holz", k: 0.98 })) + funkel(16, 24, 9) + funkel(86, 26, 11),
  t17a4: () => strich("M50 2V10M10 16L20 26M90 16L80 26M4 52H14M96 52H86", 6) + g("translate(50 60)", kolben("#FF4A1E", { form: "holz", k: 0.98, schein: "#FF7A1E" })) + g("translate(82 80) scale(.34)", flammenform()) + g("translate(18 82) scale(.3)", flammenform()),
  t17a5: () => gold + g("translate(50 58)", kolben("#8CF03C", { form: "holz", k: 1.04, kork: "#FFC531" })) + linie("M22 88C36 98 64 98 78 88", "#8CF03C", 5, KONTUR, 4.5),
  t17b1: () => g("translate(50 58)", spritzer(38, "#A03BE0", 9)) + g("translate(46 42) scale(.62)", tropfenform("#C77BFF")) + funkel(82, 20, 8),
  t17b2: () => g("translate(50 52)", ballon("#4A5470", false) + strich("M-20-30L-4-10L-18 8L2 30M22-28L10-8L26 6", 5, "#1B2036")) + g("translate(26 28) scale(.42)", schneestern(44)) + g("translate(76 74) scale(.46)", schneestern(44)),
  t17b3: () => g("translate(54 58) rotate(20)", kolben("#7A5BFF", { form: "spitz", k: 0.92 })) + g("translate(24 24) rotate(-30) scale(.46)", flammenform("#5FC8F5", "#DFF6FF")) + knall(78, 80, 15),
  t17b4: () => teil("M22 92C20 66 28 48 44 42L70 50C74 66 68 82 62 94Z", "#6B3AA8", { s: 10, h: 5 }) + g("translate(52 36)", teil("M-30 12C-36-10-22-30 2-30C26-30 38-12 32 8C28 24 8 30-8 28C-20 26-28 22-30 12Z", "#4FC0B0", { s: 9, h: 5, innen: `<circle cx="-8" cy="-4" r="5" fill="#2F8F84"/><circle cx="10" cy="8" r="4" fill="#2F8F84"/>` }) + [[-22, -22, -120], [2, -30, -90], [26, -20, -50]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-6-8L18 0L-6 8Z", "#FFF3D8", { s: 2, h: 0, k: 5 }))).join("")),
  t17b5: () => gold + g("translate(4 -2) scale(.31)", figurSvg(monster())),
  t17c1: () => eile(3) + g("translate(38 62) rotate(-24)", kolben("#E5312B", { k: 0.68 })) + g("translate(72 38) rotate(18)", kolben("#E5312B", { k: 0.62 })),
  t17c2: () => teil("M6 62C4 46 20 44 28 48C30 32 52 30 58 42C72 34 92 42 90 58C100 66 94 82 80 80C70 92 50 92 42 84C28 92 4 82 6 62Z", "#E5312B", { s: 9, h: 5, innen: glanz(66, 50, 9, 5) + glanz(26, 58, 6, 4) }) + [[34, 22, 9], [60, 16, 7], [78, 28, 6]].map(([x, y, r]) => teil(kreis(x, y, r), "#E5312B", { s: 3, h: 3, k: 5 })).join(""),
  t17c3: () => g("translate(50 52)", goldballon("#4A5470")) + funkel(16, 20, 11) + funkel(88, 30, 9) + funkel(82, 84, 8),
  t17c4: () => g("translate(42 48) scale(.96)", goldballon("#E2322B")) + muenze(78, 78, 15) + muenze(22, 86, 10) + funkel(82, 18, 10),
  t17c5: () => gold + g("translate(32 34) scale(.84)", ballon("#5FA8E8", false)) + linie("M54 56L66 66", "#fff", 6, KONTUR_KALT, 4.5) + teil("M60 74L78 76L74 58Z", "#fff", { ...kalt, s: 2, h: 0, k: 5 }) + g("translate(84 84) scale(.32)", ballon("#E2322B", false)) + g("translate(78 26) scale(.4)", kolben("#E5312B", { kork: "#FFC531" })),
  // ---------- Druide ----------
  t22a1: () => eile(3) + g("translate(58 34) rotate(-40)", dorn("#4A2A1A", 0.92)) + g("translate(56 76) rotate(-24)", dorn("#4A2A1A", 0.68)),
  t22a2: () => blitz(34, 38, 1.1, "#F08BFF", 14) + blitz(68, 54, 1.32, "#FF9BF6", -8) + funkel(18, 78, 9),
  t22a3: () => g("translate(50 52)", wirbel(0.98)) + windbogen("M6 60C18 72 30 72 36 64", "#fff") + windbogen("M94 40C86 52 76 54 70 48", "#fff"),
  t22a4: () => g("translate(50 50)", blitzball(33)) + funkel(14, 16, 8) + funkel(88, 84, 8),
  t22a5: () => gold + g("translate(50 54)", wirbel(0.98, "#C9A8FF", "#6B3AC9")) + blitz(18, 66, 0.72, "#FFF3A0", 10) + blitz(84, 64, 0.72, "#FFF3A0", -10),
  t22b1: () => [[24, 26, -30], [58, 18, -22], [84, 38, -30], [30, 58, -26], [66, 60, -30], [22, 86, -20], [60, 90, -24]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, dorn("#8A4A22", 0.46))).join(""),
  t22b2: () => teil("M50 86C20 66 12 48 16 34C20 18 42 16 50 32C58 16 80 18 84 34C88 48 80 66 50 86Z", "#B8342A", { s: 9, h: 5, innen: strich("M36 30Q30 50 44 60M66 34Q72 50 58 66", 5, "#7A1C1A") }) + [[18, 24, -50], [84, 26, 46], [20, 70, -130]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil(platte(-10, -14, 20, 28, 6), "#7BBF3A", { s: 5, h: 3 }) + teil(kreis(0, -13, 10, 5), "#D9F0A0", { s: 2, h: 0, k: 4.5 }))).join(""),
  t22b3: () => ranke("M10 92C30 60 12 40 34 26C56 12 82 26 74 48C68 66 46 56 52 42M92 92C84 74 60 82 64 96", 11, "#6B4A26", [[20, 58, -70, 0.42], [58, 18, 20, 0.44], [82, 60, 70, 0.42]]) + strich("M26 66l-10-4M24 34l-8-8M68 22l6-10M80 40l10-2M46 40l-8 6", 5, KONTUR),
  t22b4: () => teil("M42 94C46 78 44 68 40 58H62C58 70 58 80 64 94Z", "#8A5630", { s: 6, h: 4 }) + teil("M16 56C2 48 6 28 22 26C24 8 50 4 58 14C76 8 92 22 86 38C98 48 88 64 74 62C64 70 34 72 16 56Z", "#5FB83A", { s: 11, h: 6 }) + [[28, 42], [52, 28], [72, 44], [48, 54]].map(([x, y]) => teil(kreis(x, y, 8.5), "#FFC531", { s: 3, h: 3, k: 4.5 })).join(""),
  t22b5: () => gold + gesicht("T22", [0, 5, 0], 0.42, 120),
  t22c1: () => berge("#5FB83A") + g("translate(30 30) rotate(-28)", dorn("#8A4A22", 0.6)) + g("translate(70 24) rotate(-28)", dorn("#8A4A22", 0.5)),
  t22c2: () => gesicht("T22", [0, 0, 2], 0.43, 120),
  t22c3: () => gesicht("T22", [0, 0, 3], 0.43, 120),
  t22c4: () => gesicht("T22", [0, 0, 4], 0.43, 116),
  t22c5: () => gold + gesicht("T22", [0, 0, 5], 0.39, 118),
  // ---------- Meeraffe ----------
  t23a1: () => linie("M14 26C34 4 70 6 86 24M14 74C34 96 70 94 86 76", "#fff", 6, KONTUR_KALT, 4.5) + teil("M78 32L96 34L92 14Z", "#fff", { ...kalt, s: 2, h: 0, k: 5 }) + g("translate(48 50) scale(.5)", dreizack({ A: 0, B: 1, C: 0 })),
  t23a2: () => eile(5) + g("translate(56 44) rotate(-45) scale(.56)", dreizack({ A: 0, B: 1, C: 0 })),
  t23a3: () => [[-1, 14, 40], [1, 86, 40]].map(([s, x]) => g(`translate(${x} 60) scale(${s} 1)`, linie("M-26 6C-6 20 14 14 10-10C8-28-8-30-10-16", "#7BD8C8", 9, KONTUR_KALT, 5) + linie("M-30 20C-10 36 14 36 20 22", "#5B4A9E", 9, KONTUR_KALT, 5))).join("") + teil("M16 56C14 34 30 20 50 20C70 20 86 34 84 56C82 76 66 84 50 84C34 84 18 76 16 56Z", "#3A2B66", { ...kalt, s: 11, h: 5 }) + teil("M26 52Q40 42 46 60Q32 68 26 52Z", "#fff", { ...kalt, s: 0, h: 0, k: 4.5 }) + teil("M74 52Q60 42 54 60Q68 68 74 52Z", "#fff", { ...kalt, s: 0, h: 0, k: 4.5 }),
  t23a4: () => g("translate(50 52) scale(.98)", leimballon("#59627F", "#1B2036")) + linie("M8 84C10 60 26 66 22 48M92 84C90 60 74 66 78 48", "#7BD8C8", 7, KONTUR_KALT, 5),
  t23a5: () => gold + gesicht("T23", [5, 0, 0], 0.41, 114),
  t23b1: () => g("translate(42 58) rotate(-45) scale(.56)", dreizack({ A: 0, B: 1, C: 0 })) + funkel(20, 22, 11) + funkel(84, 80, 11) + funkel(38, 12, 7),
  t23b2: () => g("translate(20 26) scale(.46)", schneestern(44)) + g("translate(80 78) scale(.52)", schneestern(44)) + g("translate(42 58) rotate(-45) scale(.56)", dreizack({ A: 0, B: 2, C: 0 })),
  t23b3: () => strich("M4 30H40M10 50H30M4 70H40", 6) + g("translate(45 50) scale(.48)", dreizack({ A: 0, B: 3, C: 0 })),
  t23b4: () => strich("M4 66L34 36M20 90L50 60M44 96L62 78", 7, "#DFF6FF") + [[62, 30, 24], [82, 62, 15], [40, 62, 12]].map(([x, y, r]) => teil(kreis(x, y, r), "#A8E8FF", { ...kalt, s: r * 0.3, h: 5, innen: strich(`M${x - r * 0.5} ${y + r * 0.3}L${x - r * 0.1} ${y - r * 0.2}L${x + r * 0.4} ${y + r * 0.2}`, 4, "#fff") + glanz(x + r * 0.3, y - r * 0.45, r * 0.24, r * 0.16) })).join(""),
  t23b5: () => gold + gesicht("T23", [0, 5, 0], 0.4, 118),
  t23c1: () => g("translate(52 34) scale(.72)", ballon("#4F9A4B")) + linie("M30 74A24 24 0 0 1 70 74M18 60A40 40 0 0 1 82 60", "#6BFF9A", 5, KONTUR_KALT, 4) + teil("M36 96C36 78 64 78 64 96Z", "#45D0DA", { s: 4, h: 3 }),
  t23c2: () => gesicht("T23", [0, 0, 2], 0.33, 92) + [[18, 72], [50, 84], [82, 72]].map(([x, y]) => teil(kreis(x, y, 13), "#2EA84A", { s: 4, h: 3, k: 5, innen: strich(`M${x - 6} ${y + 5}V${y - 1}M${x} ${y + 5}V${y - 5}M${x + 6} ${y + 5}V${y - 9}`, 4) })).join(""),
  t23c3: () => g("translate(50 50) scale(.88)", ballon("#E2322B", false)) + linie("M6 66C26 88 74 82 92 50", "#fff", 5, KONTUR_KALT, 4) + g("translate(22 28)", notenzeichen("#FF9BE8", 0.56)) + g("translate(80 34)", notenzeichen("#FFE27A", 0.56)) + g("translate(66 82)", notenzeichen("#FF9BE8", 0.46)),
  t23c4: () => welle(43, "#FF9BE8") + g("translate(50 50) scale(.76)", ballon("#5F7FC9", false) + strich("M-22-26L-6-8L-20 8L-2 28M20-28L8-10L24 4", 5, "#1B2036")) + g("translate(18 24)", notenzeichen("#FFE27A", 0.5)) + g("translate(82 78)", notenzeichen("#FFE27A", 0.5)),
  t23c5: () => gold + gesicht("T23", [0, 0, 5], 0.37, 112) + g("translate(16 76)", notenzeichen("#FFC531", 0.52)) + g("translate(86 76)", notenzeichen("#FFC531", 0.52)),
  // ---------- Himmelswächter ----------
  t07a1: () => berge("#5FB8A8") + flug(56, 32, 0.6, [1, 0, 0], -32) + windbogen("M6 26C18 14 30 18 32 28"),
  t07a2: () => g("translate(52 50) scale(.84)", ballon("#8E6A4A")) + windbogen("M6 34C28 18 70 20 92 38") + windbogen("M8 66C30 78 70 80 94 62"),
  t07a3: () => [[28, 52, -112], [72, 52, -68], [50, 46, -90]].map(([x, y, d]) => flug(x, y, 0.7, [3, 0, 0], d)).join(""),
  t07a4: () => g("translate(50 50) scale(.72)", ballon("#5F7FC9", false)) + windbogen("M88 26C70 4 28 6 14 36C4 64 26 92 56 90") + windbogen("M66 82C88 74 96 50 86 34") + g("translate(88 84) rotate(40)", feder("#7FF0DC", 0.44)),
  t07a5: () => gold + gesicht("T07", [5, 0, 0], 0.36, 116),
  t07b1: () => blitz(24, 64, 0.8, "#FFE45C", 20) + flug(56, 44, 0.76, [0, 3, 0]) + strich("M10 34L22 24M70 90L82 78", 6),
  t07b2: () => bogenbild([0, 3, 0]) + blitz(16, 28, 0.62, "#FFE45C", 10),
  t07b3: () => g("translate(50 58) scale(.82)", ballon("#8E4A3A", false)) + `<ellipse cx="50" cy="22" rx="36" ry="11" fill="none" stroke="${KONTUR_KALT}" stroke-width="11"/><ellipse cx="50" cy="22" rx="36" ry="11" fill="none" stroke="#FFE45C" stroke-width="4.500"/>` + [[18, 18], [52, 32], [82, 16]].map(([x, y]) => teil(zacken(x, y, 12, 5.4, 5), "#FFE45C", { s: 2, h: 2, k: 4.2 })).join("") + blitz(84, 66, 0.62, "#FFE45C", -12) + blitz(16, 66, 0.62, "#FFE45C", 12),
  t07b4: () => teil(zacken(50, 50, 48, 32, 12), "#FFC531", { s: 7, h: 5 }) + teil(kreis(50, 50, 26), "#FF7A1E", { s: 6, h: 4, k: 5.5 }) + blitz(50, 50, 0.92, "#FFF6C8", 8),
  t07b5: () => gold + gesicht("T07", [0, 5, 0], 0.36, 116),
  t07c1: () => g("translate(46 58) scale(.9)", ballon("#E2322B", false) + strich("M-24-24L-8-8L-20 10M6-34L2-14L20-2L8 16L16 28", 5, KONTUR_KALT)) + flug(70, 30, 0.56, [0, 0, 1], 135),
  t07c2: () => g("translate(34 66) scale(.72)", ballon("#E2322B", false)) + flug(62, 38, 0.8, [0, 0, 3], 135) + g("translate(20 20) scale(.38)", schneestern(44)) + g("translate(82 82) scale(.38)", schneestern(44)),
  t07c3: () => [[24, 28, -24, 0.52], [70, 24, 18, 0.56], [46, 66, 4, 0.7]].map(([x, y, d, k]) => g(`translate(${x} ${y}) rotate(${d}) scale(${k})`, ballon("#8FDDF7", false) + strich("M-20-20L-4-8L-18 8M8-28L4-10L20 2", 5, "#fff"))).join("") + linie("M34 36L56 32M62 40L54 50M32 44L40 52", "#fff", 4, KONTUR_KALT, 4),
  t07c4: () => g("translate(50 46) scale(.84)", ballon("#C9302B", false)) + [[14, 98, -22, 44], [34, 100, -8, 58], [54, 100, 4, 50], [72, 100, 14, 60], [90, 98, 26, 42]].map(([x, y, d, h]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(h, 12, "#A8E8FF"))).join(""),
  t07c5: () => gold + gesicht("T07", [0, 0, 5], 0.36, 116),
};
export { blattform, dunkler, feuerball, geist, heller, stirnbrille };

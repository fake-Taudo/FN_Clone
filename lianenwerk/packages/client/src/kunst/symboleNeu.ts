// Upgrade-Symbole der umgestellten Türme (100 × 100): ein Gegenstand je Upgrade, passend zu Waffe und Kopf der Figur.
import { FIGUREN_NEU } from "./figuren";
import { schein, wurfpfeil } from "./figuren/bau";
import { armbrustform, bolzenform, stachelkugel } from "./figuren/t01";
import { kanone, klinge } from "./figuren/t06";
import { nagel, nagelball } from "./figuren/t12";
import { rakete, rohr } from "./figuren/t27";
import { KONTUR_KALT, dunkler, funkel, glanz, glied, heller, kreis, platte, teil, zahnkranz } from "./stil";
import { flammenform, g, kalt, linie, saegeform, strich, zacken } from "./symboleUpgrades";

type S3 = [number, number, number];
/** Gespannte Armbrust mit Bolzen und Sehne. */
const bogen = (st: number): string => { const h = st >= 5 ? 70 : st >= 4 ? 62 : 56; return armbrustform(st) + linie(`M62 ${-h}L-22 -4L62 ${h}`, "#F6EFD8", 4, KONTUR_KALT, 3.5) + g("translate(18 -4)", bolzenform(st)); };
/** Teile einer Figur als Symbol: (x, y) der Figur liegt in der Mitte, `k` ist die Vergrößerung. */
const aus = (id: string, [A, B, C]: S3, nur: string[] | null, x: number, y: number, k: number): string =>
  g(`translate(50 50) scale(${k}) translate(${-x} ${-y})`, FIGUREN_NEU[id]({ A, B, C }).teile.filter((t) => !nur || nur.includes(t.id)).map((t) => t.svg).join(""));
const gesicht = (id: string, l: S3, k = 0.46, y = 116): string => aus(id, l, ["kopf"], 157, y, k);

const berge = (farbe = "#4E9A4B"): string => teil("M4 78L24 48L37 64L56 34L78 62L85 55L97 78C92 92 74 98 50 98C26 98 10 92 4 78Z", farbe, { s: 6, h: 4, innen: `<path d="M45 52L56 32L69 51L61 57L55 49L50 58ZM15 62L24 47L33 60L25 65Z" fill="#fff"/>` });
const eile = (n: number, farbe = "#fff"): string => strich(["M4 60L22 42", "M14 84L36 62", "M38 96L56 78", "M2 80L10 72", "M28 98L36 90"].slice(0, n).join(""), 6, farbe);
const pfeil = (x: number, y: number, k: number, dreh = -45, o: Parameters<typeof wurfpfeil>[0] = {}): string => g(`translate(${x} ${y}) rotate(${dreh})`, wurfpfeil({ spitze: "#E6ECF8", ...o, k }));
/** Grauwerk-Ballon um (0,0), 64 breit; mit Tarnflecken. */
const ballon = (farbe: string, tarn = true): string => teil("M0-40C24-40 34-22 33-6C31 14 14 28 4 36L10 46H-10L-4 36C-14 28-31 14-33-6C-34-22-24-40 0-40Z", farbe, {
  s: 8, h: 5, innen: (tarn ? `<path d="M-34-16C-20-30-14-12-4-20C4-28-6-36-16-40H-40ZM8-2C18-14 34-10 36 2C36 14 20 18 12 12C6 8 2 4 8-2ZM-22 10C-12 4-4 14-8 24C-14 30-24 24-26 18Z" fill="${dunkler(farbe, 0.42)}"/>` : "") + glanz(13, -22, 7, 5, -30, 0.95) });
const visier = (farbe: string, r = 38): string => `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${KONTUR_KALT}" stroke-width="16"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${farbe}" stroke-width="6"/>` + linie("M50 2V20M50 80V98M2 50H20M80 50H98", farbe, 5, KONTUR_KALT, 5);
/** Vier Stacheln in alle Richtungen (Krähenfuß). */
const dorn = (h: number, farbe: string, b: number): string => teil(`M${-b} 2Q${-b * 0.62} ${-h * 0.42} 0 ${-h}Q${b * 0.62} ${-h * 0.42} ${b} 2Z`, farbe, { ...kalt, s: b * 0.55, h: 3, k: 6 });
const kraehenfuss = (farbe: string, k = 1): string => g(`scale(${k})`, [-118, 118, 180].map((d) => g(`rotate(${d})`, dorn(d === 180 ? 38 : 54, dunkler(farbe, 0.1), 17))).join("") + dorn(58, farbe, 18) + teil(kreis(0, 0, 15), heller(farbe, 0.35), { ...kalt, s: 4, h: 3, k: 5.5 }));
const haufen = (farbe: string, k = 1, n = 5): string => g(`translate(50 84) scale(${k})`, [[-30, -4, -24, 0.86], [28, -4, 22, 0.86], [0, -8, 0, 1.12], [-15, 4, -10, 0.94], [15, 5, 10, 0.9], [-36, 6, -34, 0.66], [36, 7, 32, 0.66]].slice(0, n).map(([x, y, d, s]) => g(`translate(${x} ${y}) rotate(${d}) scale(${s})`, nagel(62, farbe, 13))).join(""));
const rad = (x: number, y: number, r: number, farbe: string): string => teil(zahnkranz(x, y, r, r * 0.76, 9), farbe, { ...kalt, s: r * 0.24, h: r * 0.14 }) + teil(kreis(x, y, r * 0.34), "#2B3350", { ...kalt, s: 0, h: 0, k: 6 });
/** Pfeil des U-Boots um (0,0), Spitze rechts. */
const torpedo = (spitze: string, haken = false, k = 1): string => g(`scale(${k})`, teil("M-28-8L-50-23L-43 0L-50 23L-28 8Z", "#E2413F", { s: 3, h: 2 }) + teil("M-36-13H6C26-13 34-7 38 0C34 7 26 13 6 13H-36Z", "#8FA3BF", { ...kalt, s: 6, h: 3, innen: strich("M-18-16V16", 5, KONTUR_KALT) })
  + (haken ? linie("M-2-13L-14-29M14-12L2-28M-2 13L-14 29M14 12L2 28", "#E6ECF8", 4, KONTUR_KALT, 4.5) : "") + teil("M20-14L56 0L20 14Q30 0 20-14Z", spitze, { ...kalt, s: 4, h: 3 }));
const strahlenzeichen = (r: number, farbe: string, grund: string): string => teil(kreis(0, 0, r), farbe, { ...kalt, s: r * 0.2, h: r * 0.12 }) + [0, 120, 240].map((d) => `<path d="M${-r * 0.13} ${-r * 0.24}L${-r * 0.42} ${-r * 0.74}A${r * 0.85} ${r * 0.85} 0 0 1 ${r * 0.42} ${-r * 0.74}L${r * 0.13} ${-r * 0.24}Z" fill="${grund}" transform="rotate(${d})"/>`).join("") + `<circle r="${r * 0.17}" fill="${grund}"/>`;
const knall = (x: number, y: number, r: number): string => teil(zacken(x, y, r, r * 0.6, 9), "#FF8A1E", { s: r * 0.2, h: 3 }) + `<path d="${zacken(x, y, r * 0.6, r * 0.36, 9)}" fill="#FFE27A"/>`;
const sehrohr = (glas: string): string => glied("M36 98V34Q36 22 50 22H58", "#A3B1C9", 17, { ...kalt }) + teil(kreis(66, 24, 20), "#6E7D99", { ...kalt, s: 6, h: 4 }) + teil(kreis(70, 24, 12), glas, { ...kalt, s: 3, h: 0, k: 5, innen: glanz(75, 18, 5, 3.5) });
const wasser = (y = 80): string => teil(`M4 ${y}C14 ${y - 8} 22 ${y + 6} 34 ${y}C46 ${y - 7} 54 ${y + 6} 66 ${y}C78 ${y - 7} 86 ${y + 5} 96 ${y}C90 ${y + 14} 74 ${y + 20} 50 ${y + 20}C26 ${y + 20} 10 ${y + 14} 4 ${y}Z`, "#7FD0FF", { ...kalt, s: 0, h: 4, k: 6 });

export const NEUE_SYMBOLE: Record<string, () => string> = {
  // ---------- Wurfpfeilaffe ----------
  t01a1: () => pfeil(48, 54, 1.12) + funkel(82, 74, 11) + funkel(22, 26, 9),
  t01a2: () => pfeil(36, 46, 1) + pfeil(62, 66, 1) + funkel(80, 22, 13) + funkel(18, 84, 9) + funkel(92, 54, 8),
  t01a3: () => strich("M6 62Q10 84 28 94M4 40Q4 48 5 52", 6) + g("translate(54 48)", stachelkugel(28, 3)),
  t01a4: () => g("translate(50 50)", stachelkugel(30, 4)),
  t01a5: () => g("translate(50 50)", schein(0, 0, 56, "#FF8A1E", 0.7) + stachelkugel(33, 5)),
  t01b1: () => eile(3) + pfeil(60, 42, 1),
  t01b2: () => eile(5, "#FFE45C") + pfeil(44, 34, 0.86) + pfeil(72, 58, 0.86),
  t01b3: () => pfeil(36, 34, 0.86, -62, { flosse: "#E0352F" }) + pfeil(66, 66, 0.86, -28, { flosse: "#E0352F" }) + pfeil(54, 46, 1.02, -45, { flosse: "#E0352F" }),
  t01b4: () => gesicht("T01", [0, 4, 0]),
  t01b5: () => schein(50, 50, 56, "#FF5CF0", 0.7) + gesicht("T01", [0, 5, 0]),
  t01c1: () => berge() + strich("M8 60Q26 22 52 18", 5) + pfeil(66, 26, 0.84, -8),
  t01c2: () => g("translate(50 50) scale(.72)", ballon("#7BA64A")) + visier("#7CFF6B"),
  t01c3: () => g("translate(44 56) rotate(-45) scale(.6)", bogen(3)),
  t01c4: () => g("translate(44 56) rotate(-45) scale(.6)", bogen(4)) + funkel(84, 82, 9),
  t01c5: () => schein(50, 50, 54, "#FFD75A", 0.65) + g("translate(43 57) rotate(-45) scale(.6)", bogen(5)) + funkel(86, 82, 10) + funkel(16, 24, 8),
  // ---------- Affen-U-Boot ----------
  t27a1: () => strich("M84 6Q98 22 86 44M98 0Q116 24 98 52", 5) + sehrohr("#7FE3FF") + wasser(84),
  t27a2: () => g("translate(24 40) rotate(-12) scale(.5)", ballon("#7BA64A")) + g("translate(8 0)", sehrohr("#8EF26A")) + wasser(84),
  t27a3: () => g("translate(50 54) rotate(24) scale(.4) translate(-168 -258)", FIGUREN_NEU.T27({ A: 3, B: 0, C: 0 }).teile.filter((t) => ["rumpf", "heck", "schraube", "sehrohr"].includes(t.id)).map((t) => t.svg).join("")) + [[18, 24, 7], [32, 10, 5], [10, 44, 4.5], [84, 24, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D7F2FF" opacity=".55" stroke="#fff" stroke-width="3"/>`).join(""),
  t27a4: () => teil(platte(12, 10, 76, 80, 13), "#E6EAD8", { ...kalt, s: 8, h: 5 }) + g("translate(50 50)", strahlenzeichen(30, "#9BE83C", "#26301A")),
  t27a5: () => teil(zacken(50, 50, 54, 40, 12), "#D8F23C", { s: 5, h: 3 }) + g("translate(50 50)", strahlenzeichen(35, "#EAFF4A", "#26301A")) + funkel(88, 16, 10),
  t27b1: () => g("translate(46 54) rotate(-45)", torpedo("#E6ECF8", true)) + funkel(84, 78, 8),
  t27b2: () => schein(76, 24, 30, "#FF7A1E", 0.9) + g("translate(78 24) rotate(45) scale(.46)", flammenform()) + g("translate(44 56) rotate(-45)", torpedo("#FF8A2A")),
  t27b3: () => g("translate(48 52) rotate(-52)", rakete(0.68, "#EEF2FB", "#E2413F")) + strich("M8 70L18 60M22 92L30 80", 6),
  t27b4: () => knall(74, 26, 28) + g("translate(42 60) rotate(-45)", rakete(0.68, "#EEF2FB", "#E2413F")),
  t27b5: () => [[22, 62, 0.46], [78, 62, 0.46], [50, 50, 0.62]].map(([x, y, k]) => g(`translate(${x} ${y + 26 * k}) scale(${k * 0.6})`, flammenform()) + g(`translate(${x} ${y - 8}) rotate(-90)`, rakete(k, "#6B4A66", "#FF5B3C"))).join(""),
  t27c1: () => g("translate(20 74) rotate(-35)", g("translate(0 -17)", rohr(76, 12, "#8FA3BF", "#C5CFE2")) + g("translate(4 17)", rohr(76, 12, "#8FA3BF", "#C5CFE2"))) + teil(kreis(22, 74, 21), "#59627F", { ...kalt, s: 6, h: 4 }),
  t27c2: () => knall(38, 62, 30) + [[-78, 40, 24], [-42, 68, 34], [-8, 80, 64]].map(([d, x, y]) => g(`translate(${x} ${y}) rotate(${d})`, torpedo("#E6ECF8", false, 0.44))).join(""),
  t27c3: () => g("translate(26 66) rotate(-30)", [-21, 21, 0].map((y) => g(`translate(0 ${y})`, rohr(70, 9.5, "#8FA3BF", "#FFC531"))).join("")) + teil("M-4 84C-8 52 12 36 34 38C56 42 62 62 54 90Z", "#6F86AE", { ...kalt, s: 8, h: 5, innen: strich("M0 78H56", 6, "#FFC531") }),
  t27c4: () => teil("M56 6L92 24V96L56 78Z", "#7C879C", { ...kalt, s: 7, h: 4 }) + knall(70, 46, 19) + g("translate(46 52) rotate(-14)", torpedo("#4F9BFF", false, 0.86)) + strich("M4 38H18M0 54H10M6 74H20", 5),
  t27c5: () => aus("T27", [0, 0, 5], ["kapitaen"], 173, 122, 0.62),
  // ---------- Superaffe ----------
  t06a1: () => gesicht("T06", [1, 0, 0]),
  t06a2: () => schein(50, 50, 56, "#C04BFF", 0.6) + gesicht("T06", [2, 0, 0]),
  t06a3: () => aus("T06", [3, 0, 0], ["rad", "kopf"], 156, 122, 0.4),
  t06a4: () => aus("T06", [4, 0, 0], null, 156, 160, 0.33),
  t06a5: () => aus("T06", [5, 0, 0], null, 156, 160, 0.33),
  t06b1: () => berge("#3E8F8A") + strich("M6 56Q30 12 58 16M10 72Q28 40 44 34", 5) + pfeil(70, 24, 0.82, 10, { flosse: "#E2413F" }),
  t06b2: () => teil(kreis(48, 54, 38), "#2F9BEE", { s: 10, h: 6, innen: `<path d="M20 30C34 16 50 22 48 34C46 44 34 42 32 52C28 58 16 54 10 46ZM58 44C72 38 88 46 86 62C80 74 70 84 62 78C56 70 64 62 56 58C50 54 50 48 58 44ZM24 72C34 68 42 76 38 88C28 88 22 82 24 72Z" fill="#6CBF2E"/>` }) + strich("M4 78Q-2 40 34 14", 5) + pfeil(74, 20, 0.8, 8, { flosse: "#E2413F" }),
  t06b3: () => g("translate(34 34) rotate(-24) scale(.72)", kanone(3)) + g("translate(40 72) rotate(-24) scale(.72)", kanone(3)),
  t06b4: () => gesicht("T06", [0, 4, 0], 0.47, 118),
  t06b5: () => schein(50, 50, 56, "#FF3C2A", 0.7) + gesicht("T06", [0, 5, 0], 0.42, 108),
  t06c1: () => g("translate(68 40) rotate(14) scale(.86)", ballon("#E2413F", false)) + strich("M44 18L34 10M40 36H28M46 6L42-2", 5) + teil("M8 66C2 44 20 34 40 40C54 38 64 48 62 62C62 76 50 82 38 80L24 92L4 78Z", "#2F9BEE", { s: 8, h: 5, innen: strich("M40 40C34 50 40 58 52 58", 5, dunkler("#2F9BEE", 0.45)) + glanz(30, 50, 9, 5, -20) }) + teil("M2 76L26 96L16 106L-8 88Z", "#fff", { ...kalt, s: 4, h: 0 }),
  t06c2: () => g("translate(50 50) scale(1.02)", ballon("#7BA64A")) + teil("M12 34Q50 22 88 34V54Q50 44 12 54Z", "#4FE06A", { ...kalt, s: 5, h: 4, innen: strich("M20 40Q50 30 80 40", 4, "#fff", 0.8) }),
  t06c3: () => strich("M6 74Q14 92 34 94M4 52Q4 60 6 64", 6, "#C5CFE2") + g("translate(54 48) rotate(-24)", klinge(3, 1.16)),
  t06c4: () => strich("M4 70Q12 92 36 96M10 34Q2 46 3 56M66 96Q82 92 90 80", 6) + g("translate(50 46) rotate(-24)", klinge(4, 1.24)) + funkel(84, 20, 10),
  t06c5: () => schein(50, 50, 56, "#8E4BFF", 0.8) + gesicht("T06", [0, 0, 5], 0.4, 104),
  // ---------- Nagelfabrik ----------
  t12a1: () => haufen("#A3B1C9", 1, 7),
  t12a2: () => schein(50, 60, 52, "#FF6A2A", 0.75) + haufen("#F2662B", 1, 5) + g("translate(24 26) scale(.34)", flammenform()) + g("translate(80 24) scale(.3)", flammenform()),
  t12a3: () => g("translate(28 66)", nagelball(18, 3)) + g("translate(72 66)", nagelball(18, 3)) + g("translate(50 36)", nagelball(23, 3)),
  t12a4: () => knall(50, 50, 50) + g("translate(50 51)", nagelball(26, 4)),
  t12a5: () => schein(50, 50, 58, "#FF5A1E", 0.9) + g("translate(50 50)", nagelball(34, 5)),
  t12b1: () => rad(54, 50, 36, "#D99A3C") + strich("M4 62Q8 82 24 92M4 40Q3 48 4 52", 6),
  t12b2: () => rad(36, 64, 30, "#D99A3C") + rad(72, 32, 25, "#A9B6CB") + strich("M4 26Q10 14 22 10M96 62Q94 78 82 88", 6, "#FFE45C"),
  t12b3: () => teil("M104 20C76 12 44 20 34 48C44 76 76 84 104 76Z", "#2F7FE0", { s: 10, h: 6, innen: `<path d="M74 6H88V90H74Z" fill="#fff" opacity=".85"/>` + glanz(60, 30, 12, 5, -12) }) + knall(38, 48, 27) + strich("M4 78Q12 92 28 94M2 22Q8 10 20 6", 6) + g("translate(26 50)", saegeform(21, "#E6ECF8")),
  t12b4: () => [[82, 7], [69, 13], [54, 20], [38, 27], [20, 35]].map(([y, r]) => teil(kreis(50 + Math.sin(y) * 3, y, r, r * 0.34 + 3), y % 2 ? "#BFEFFF" : "#7FDBFF", { ...kalt, s: 5, h: 3, k: 5.5 })).join("") + [[16, 26, -58], [88, 30, 60], [22, 56, -74], [80, 60, 70], [50, 14, 6], [34, 80, -96], [68, 84, 100]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d}) scale(.6)`, nagel(38, "#E6ECF8", 12))).join(""),
  t12b5: () => teil("M12 40H88L104 92H-4Z", "#8E5FC4", { s: 6, h: 4, innen: strich("M16 46H84L98 86H2Z", 4, "#FFE27A") }) + [[26, 52], [50, 52], [74, 52], [18, 78], [39, 78], [61, 78], [82, 78]].map(([x, y]) => g(`translate(${x} ${y}) scale(${y > 60 ? 0.74 : 0.6})`, nagel(46, "#FFC531", 13))).join(""),
  t12c1: () => berge() + strich("M10 46Q24 12 52 12", 5) + g("translate(68 34) rotate(18) scale(.62)", nagel(46, "#A3B1C9", 13)) + g("translate(84 46) rotate(44) scale(.56)", nagel(46, "#A3B1C9", 13)) + g("translate(54 46) rotate(-10) scale(.56)", nagel(46, "#A3B1C9", 13)),
  t12c2: () => g("translate(50 48) scale(.62) translate(-50 -50)", haufen("#A3B1C9", 1, 5)) + visier("#7CFF6B", 40),
  t12c3: () => g("translate(50 56)", kraehenfuss("#9ADBFF", 0.9)),
  t12c4: () => g("translate(50 57)", kraehenfuss("#FF8A2A", 0.92)) + strich("M14 22L22 30M86 22L78 30", 6, "#FFE27A"),
  t12c5: () => schein(50, 52, 56, "#FFD75A", 0.85) + g("translate(50 58)", kraehenfuss("#FFC531", 0.98)) + funkel(84, 22, 11) + funkel(16, 26, 8),
};

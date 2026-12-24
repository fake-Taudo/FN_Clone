// Upgrade-Symbole der Unterstützung (100 × 100): Plantage, Dorf, Pionier, Biestzähmer und Verschrotter.
import { schein } from "./figuren/bau";
import { banane, bretter, kiste, muenze, sack, staude, strohdach } from "./figuren/hof";
import { falle, nagelpistole, schluessel, wachkanone } from "./figuren/t05";
import { trichter, walze } from "./figuren/t09";
import { ballistabolzen, trommel } from "./figuren/t25";
import { markise, sparschwein } from "./figuren/t28";
import { ECHSEN, FISCHE, VOEGEL, echsenkopf, fisch, vogelkopf } from "./figuren/tiere";
import { figurSvg } from "./figuren/index";
import { KONTUR, KONTUR_KALT, funkel, glanz, kreis, platte, teil } from "./stil";
import { aus, ballon, berge, eile, knall, rad, ziel } from "./symbolTeile";
import { zeppelin } from "./symboleMilitaer";
import { blattform, flammenform, g, kalt, linie, schneestern, strich, zacken } from "./symboleUpgrades";

const gold = schein(50, 50, 56, "#FFC531", 0.9);
const bei = (x: number, y: number, k: number, s: string, d = 0): string => g(`translate(${x} ${y})${d ? ` rotate(${d})` : ""} scale(${k})`, s);
const blitz = (x: number, y: number, k = 1, farbe = "#FFE45C", dreh = 0): string => bei(x, y, k, teil("M4-26L-16 4H-3L-9 27L16-7H3L12-26Z", farbe, { ...kalt, s: 4, h: 3, k: 5.5 }), dreh);
const plus = (x: number, y: number, k = 1): string => bei(x, y, k, teil("M-5-15H5V-5H15V5H5V15H-5V5H-15V-5H-5Z", "#8CF04A", { s: 3, h: 2, k: 5 }));
/** Pfeil im Kreis: von..bis im Bogenmaß, Spitze am Ende. */
const kreislauf = (r: number, von: number, bis: number, farbe = "#fff", w = 7): string => {
  const p = (a: number, q = r) => `${(50 + Math.cos(a) * q).toFixed(1)} ${(50 + Math.sin(a) * q).toFixed(1)}`, gr = bis - von > Math.PI ? 1 : 0;
  return linie(`M${p(von)}A${r} ${r} 0 ${gr} 1 ${p(bis)}`, farbe, w, KONTUR, 5) + teil(`M${p(bis - 0.12, r + 14)}L${p(bis + 0.42)}L${p(bis - 0.12, r - 14)}Z`, farbe, { s: 2, h: 0, k: 5 });
};
const ringe = (x: number, y: number, r: number[], farbe = "#fff"): string => r.map((q) => `<ellipse cx="${x}" cy="${y}" rx="${q}" ry="${(q * 0.5).toFixed(1)}" fill="none" stroke="${KONTUR}" stroke-width="10"/><ellipse cx="${x}" cy="${y}" rx="${q}" ry="${(q * 0.5).toFixed(1)}" fill="none" stroke="${farbe}" stroke-width="4.5"/>`).join("");
const huette = (x: number, y: number, k: number, wand = "#C98A45", dach = "#D9A13E", bund = "#4FA62E"): string => bei(x, y, k, bretter(-32, -4, 64, 44, wand, { n: 4 }) + teil("M-12 40V12Q-12 2 0 2Q12 2 12 12V40Z", "#4A2A16", { s: 0, h: 0, k: 5 }) + g("translate(0 -56)", strohdach(48, 54, dach, bund)));
/** Preisschild mit Zeichen. */
const preis = (x: number, y: number, k: number, d: number, farbe: string): string => bei(x, y, k, teil("M-26-40L0-58L26-40V36Q26 44 18 44H-18Q-26 44-26 36Z", farbe, { s: 8, h: 5, k: 6 / k }) + `<circle cy="-36" r="6.5" fill="${KONTUR}"/><circle cx="-10" cy="-10" r="7" fill="none" stroke="#fff" stroke-width="6"/><circle cx="10" cy="20" r="7" fill="none" stroke="#fff" stroke-width="6"/>` + strich("M14-16L-14 26", 6.5), d);
const nagel = (x: number, y: number, k: number, d: number, farbe = "#DCE4F2"): string => bei(x, y, k, teil("M-30-6H18L40 0L18 6H-30Z", farbe, { ...kalt, s: 3, h: 2, k: 5.5 / k }) + teil(platte(-40, -16, 12, 32, 4), farbe, { ...kalt, s: 3, h: 2, k: 5.5 / k }), d);
const schaum = (l: [number, number, number][]): string => l.map(([x, y, r]) => teil(kreis(x, y, r), "#F4FBFF", { ...kalt, s: r * 0.34, h: 0, k: 5, dunkel: "#BFE3F6" }) + glanz(x - r * 0.3, y - r * 0.35, r * 0.26, r * 0.18)).join("");
const fischbild = (nr: number, x: number, y: number, k: number): string => { const f = fisch(FISCHE[nr]); return bei(x, y, k, g("translate(-155 -226)", figurSvg({ ...f, karte: undefined, teile: f.teile.filter((t) => t.id !== "aura") }))); };
const echsenbild = (nr: number, x: number, y: number, k: number): string => { const q = echsenkopf(ECHSEN[nr]), f = ECHSEN[nr].farbe; return bei(x, y, k, teil("M-36 0C-50 30-60 60-84 92H10C14 60 0 40-6 26Z", f, { s: 10, h: 0, k: 6 / k }) + g("rotate(16)", q.kiefer) + q.schaedel); };
const vogelbild = (nr: number, x: number, y: number, k: number): string => bei(x, y, k, (VOEGEL[nr].art === "kondor" ? "" : teil("M-44 18C-58 44-66 60-70 86H48C48 62 40 40 30 22Z", VOEGEL[nr].farbe, { s: 10, h: 0, k: 6 / k })) + vogelkopf(VOEGEL[nr]));
/** Windstreifen, die in eine Öffnung laufen. */
const sog = (d: string, farbe = "#fff"): string => linie(d, farbe, 5, KONTUR_KALT, 4);
const faust = (x: number, y: number, d: number, k = 1): string => bei(x, y, k, teil(platte(-14, 10, 28, 34, 6), "#D99A1E", { s: 5, h: 0 }) + teil("M-22-14C-24-26-8-30-4-24C2-32 14-30 16-22C26-22 28-8 24 4C22 16 12 20 0 20C-14 20-24 10-22-14Z", "#FFC531", { s: 7, h: 4, innen: strich("M-6-26V-8M8-26V-8M-22-6H10Q16-4 12 4H-4", 4, "#9A6210") }), d);
const triebwerk = (glut: string, kern: string): string => bei(50, 50, 1, g("translate(-46 0) rotate(-90) scale(.86)", flammenform(glut, kern)) + teil("M-26-16L-12-24H28C42-20 48-8 48 0C48 8 42 20 28 24H-12L-26 16Z", "#E3CFA6", { s: 9, h: 5, innen: strich("M-2-28V28M16-28V28", 5, "#9A7B4A") }) + teil(kreis(40, 0, 9, 20), KONTUR_KALT, { ...kalt, s: 0, h: 0, k: 5 }), -38);
const schrott = (x: number, y: number, k: number): string => bei(x, y, k, teil(platte(-32, -30, 64, 60, 7), "#8B9BB5", { ...kalt, s: 9, h: 6, innen: strich("M-32-10L4 6L-8 30M10-30L30 4M4 6L32 16", 5, "#59627F") + `<circle cx="-14" cy="12" r="9" fill="#E2413F"/><path d="M2-26L18-20L8-8Z" fill="#7DEB3C"/><circle cx="20" cy="-2" r="7" fill="#FFC531"/>` }));
/** Kopf des Agenten: Sonnenbrille, Anzug und Knopf im Ohr. */
const agent = teil("M14 100C16 76 32 68 50 68C70 68 86 76 88 100Z", "#23273A", { ...kalt, s: 8, h: 5 }) + teil("M40 70L50 100L60 70Z", "#F4F8FF", { ...kalt, s: 0, h: 0, k: 4.5 }) + teil("M46 74H54L57 98H43Z", "#E2413F", { s: 2, h: 0, k: 4 })
  + [20, 82].map((x) => teil(kreis(x, 42, 11, 13), "#8A5630", { s: 4, h: 2 })).join("") + teil(kreis(51, 40, 31, 33), "#8A5630", { s: 9, h: 5, innen: `<ellipse cx="54" cy="52" rx="25" ry="21" fill="#D9A066"/>` }) + teil("M24 32H80L76 46Q66 54 56 44H50Q40 54 28 46Z", "#1B1E2E", { ...kalt, s: 0, h: 0, k: 5, innen: strich("M32 36L40 44M62 36L70 44", 4, "#6FA8FF") }) + strich("M44 62Q54 66 64 60", 4.5, KONTUR) + linie("M20 46Q14 60 22 72", "#DCE4F2", 3, KONTUR_KALT, 3);
/** Hände, die etwas halten (von unten). */
const haende = [-1, 1].map((s) => g(`translate(50 78) scale(${s} 1)`, teil("M4 22C6 6 14 2 22-2C26-14 40-18 44-10C46 0 40 14 32 22Z", "#D9A066", { s: 6, h: 3, innen: strich("M24-2L30 6M32-8L38 0", 3.5, "#8A5630") }))).join("");
const doppel = (f: string): string => g("translate(44 60) rotate(-40)", nagelpistole("#E2413F", { k: 0.72, nagel: f })) + g("translate(56 60) scale(-1 1) rotate(-40)", nagelpistole("#FFC531", { k: 0.72, nagel: f }));

export const HILFE_SYMBOLE: Record<string, () => string> = {
  // ---------- Bananenplantage ----------
  t28a1: () => bei(24, 44, 1.06, blattform("#3F9A2E"), -58) + bei(76, 44, 1.06, blattform("#55B93F"), 58) + bei(50, 92, 0.6, blattform("#3F9A2E"), 180) + bei(50, 26, 1.02, staude(1)),
  t28a2: () => bei(24, 16, 0.86, staude(1)) + bei(76, 16, 0.86, staude(1)) + bei(50, 44, 0.94, staude(1)),
  t28a3: () => [[16, 78, 0.8, -14], [84, 78, 0.8, 10], [32, 60, 0.92, -26], [68, 60, 0.92, 22], [50, 82, 0.98, 0], [50, 40, 0.94, -6], [36, 82, 0.8, 16], [64, 82, 0.8, -12], [50, 62, 0.94, 8]].map(([x, y, k, d]) => banane(x, y, k * 1.14, d)).join("") + funkel(84, 26, 9),
  t28a4: () => kiste(30, 38, 0.56) + kiste(72, 38, 0.56) + kiste(27, 80, 0.62) + kiste(74, 80, 0.62),
  t28a5: () => gold + [[26, 0.86], [76, 0.86], [51, 1.06]].map(([x, k]) => bei(x, 60, k, banane(-8, -34, 0.6, -20) + banane(8, -35, 0.6, 14) + banane(0, -42, 0.56) + teil("M-22-28H22V26Q22 36 0 36Q-22 36-22 26Z", "#B7C2D6", { ...kalt, s: 8, h: 5, innen: strich("M-26-10H26M-26 14H26", 5, "#6C7893") }) + teil(kreis(0, 2, 8), "#FFC531", { ...kalt, s: 2, h: 2, k: 4 }))).join(""),
  t28b1: () => `<circle cx="50" cy="52" r="36" fill="none" stroke="${KONTUR}" stroke-width="15"/><circle cx="50" cy="52" r="36" fill="none" stroke="#fff" stroke-width="6"/>` + bei(50, 30, 0.9, staude(1, "#9BD83A")) + plus(16, 22, 0.86) + plus(86, 28, 0.76) + plus(82, 84, 0.7),
  t28b2: () => bei(38, 18, 1.44, staude(1, "#A8DB3A")) + muenze(72, 68, 25),
  t28b3: () => bei(50, 88, 0.94, sparschwein(1)) + muenze(48, 20, 15),
  t28b4: () => teil(kreis(48, 60, 34), "#F4F8FF", { ...kalt, s: 9, h: 5, innen: strich("M12 60H84M48 24V96M48 24C26 40 26 80 48 96C70 80 70 40 48 24", 4.5, "#A9C4E6") }) + teil("M20 96H78L72 84H26Z", "#59627F", { ...kalt, s: 4, h: 3 }) + muenze(62, 32, 25) + blitz(18, 26, 0.9),
  t28b5: () => gold + haende + muenze(50, 42, 31) + blitz(86, 22, 0.86) + funkel(14, 24, 9),
  t28c1: () => bei(50, 50, 1, ziel(42, "#F4F8FF", "#5FC8F5")) + banane(48, 50, 1.4, -8) + strich("M12 14L22 24M88 14L78 24M12 86L22 76M88 86L78 76", 6),
  t28c2: () => kreislauf(38, -2.7, -0.6, "#8CF04A") + kreislauf(38, 0.5, 2.6, "#8CF04A") + bei(50, 50, 1, teil("M-11 4V-18C-10-32 10-32 11-18V4Z", "#FFF3C4", { s: 4, h: 3, k: 5 }) + teil("M-13-2C-22-4-30 4-30 14C-22 14-17 12-13 8C-12 22-6 30 0 32C6 30 12 22 13 8C17 12 22 14 30 14C30 4 22-4 13-2L6 8L0-2L-6 8Z", "#FFC83A", { s: 5, h: 3, k: 5 })),
  t28c3: () => teil(platte(16, 34, 68, 58, 5), "#C98A45", { s: 9, h: 5 }) + teil(platte(24, 40, 52, 26, 4), "#5A3418", { s: 0, h: 0, k: 5 }) + bei(38, 44, 0.56, staude(1)) + bei(60, 44, 0.56, staude(1)) + markise(4, 8, 92, 30) + muenze(50, 80, 13),
  t28c4: () => kiste(34, 48, 0.72) + kiste(66, 40, 0.66) + sack(26, 96, 0.62) + sack(74, 96, 0.66, "#E8B87A") + muenze(50, 86, 13),
  t28c5: () => gold + teil("M8 38L50 6L92 38Z", "#C9CEDA", { ...kalt, s: 7, h: 5 }) + teil(platte(14, 36, 72, 11, 3), "#EEF2FB", { ...kalt, s: 3, h: 3 }) + [24, 42, 60, 76].map((x) => teil(platte(x - 6, 46, 12, 36, 3), "#DDE3EE", { ...kalt, s: 4, h: 0, k: 5 })).join("") + teil(platte(6, 80, 88, 14, 4), "#B9C2D2", { ...kalt, s: 4, h: 4 }) + muenze(50, 27, 10) + muenze(18, 88, 10) + muenze(50, 90, 11) + muenze(82, 88, 10),
  // ---------- Affendorf ----------
  t25a1: () => ringe(50, 72, [44, 30]) + huette(50, 56, 0.6),
  t25a2: () => trommel(30, 70, 0.94, "#B5662A") + trommel(70, 78, 1.06, "#D2502F") + strich("M12 18L22 26M30 6L34 18M66 10L62 22M88 16L78 26", 6),
  t25a3: () => teil("M16 14H78Q86 14 86 24V78H24Q14 78 16 66Z", "#FFF4DC", { s: 7, h: 4, innen: strich("M28 32H74M28 44H70M28 56H58", 5, "#C9A45E") }) + teil("M16 14C4 14 4 34 16 34ZM86 78C98 78 98 58 86 58Z", "#E9D09A", { s: 4, h: 0, k: 5 }) + teil("M62 74L56 100L68 90L80 100L74 74Z", "#2F6FD0", { ...kalt, s: 4, h: 0, k: 5 }) + teil(zacken(68, 68, 19, 15, 10), "#E2413F", { s: 4, h: 3, k: 5 }) + `<circle cx="68" cy="68" r="7" fill="#FFC531"/>`,
  t25a4: () => teil("M22 48V72C34 86 66 86 78 72V48Z", "#2B3044", { ...kalt, s: 7, h: 0 }) + teil("M4 40L50 16L96 40L50 64Z", "#3A4058", { ...kalt, s: 7, h: 5 }) + linie("M50 40L82 50V74", "#FFC531", 4.5, KONTUR, 4.5) + teil("M74 74H90L92 94H72Z", "#FFC531", { s: 4, h: 3, k: 5 }),
  t25a5: () => gold + g("translate(42 58) rotate(-42)", linie("M0-46C32-34 32 34 0 46", "#C98A45", 9) + linie("M0-46L-24 0L0 46", "#F6EFD8", 3, KONTUR, 4) + teil(platte(-44, -10, 80, 20, 6), "#8A5630", { s: 6, h: 4 }) + g("scale(.78) translate(10 0)", ballistabolzen())),
  t25b1: () => bei(50, 50, 1.02, ballon("#FF8AB5", false)) + linie("M52 12L42 30L56 42L44 62L52 74", "#FFFFFF", 6, KONTUR, 5) + strich("M12 30L22 36M88 30L78 36M10 62L22 60M90 62L78 60", 6),
  t25b2: () => teil(kreis(50, 50, 42), "#1F6B2E", { ...kalt, s: 8, h: 5, innen: `<path d="M50 50L50 6A44 44 0 0 1 88 28Z" fill="#8CF04A" opacity=".7"/>` + strich("M8 50H92M50 8V92", 3, "#5FBF4A") + `<circle cx="50" cy="50" r="27" fill="none" stroke="#5FBF4A" stroke-width="3"/>` }) + bei(62, 60, 0.6, ballon("#4F9A4B")) + `<circle cx="32" cy="34" r="5" fill="#D8FFB0"/>`,
  t25b3: () => agent,
  t25b4: () => teil("M50 4L92 16V50C92 74 74 90 50 98C26 90 8 74 8 50V16Z", "#5E8A3A", { ...kalt, s: 9, h: 6, innen: `<path d="M8 20C24 14 30 30 20 38C10 44 4 34 0 30ZM60 8C74 6 90 16 84 28C74 34 60 24 60 8ZM30 70C44 62 58 74 50 86C40 96 26 84 30 70ZM70 54C82 48 96 56 88 68C78 74 66 66 70 54Z" fill="#3F6326"/>` }) + faust(50, 28, 0, 0.8) + faust(30, 64, -22, 0.76) + faust(70, 64, 22, 0.76),
  t25b5: () => gold + ringe(50, 84, [44]) + teil("M50 2L88 14V46C88 68 72 82 50 90C28 82 12 68 12 46V14Z", "#2F6FD0", { ...kalt, s: 9, h: 6, innen: `<path d="M50-4V96H100V-4Z" fill="#4F9BFF"/>` }) + huette(50, 48, 0.5, "#E8C08A", "#FFC531", "#E2413F") + blitz(16, 20, 0.8) + blitz(86, 20, 0.8),
  t25c1: () => preis(50, 54, 0.98, 14, "#E2413F"),
  t25c2: () => teil(zacken(50, 52, 47, 33, 10), "#FFC531", { s: 6, h: 0 }) + preis(34, 56, 0.72, -16, "#3FA62E") + preis(66, 56, 0.72, 16, "#E2413F"),
  t25c3: () => teil(zacken(50, 48, 40, 29, 12), "#FF9A2E", { s: 6, h: 4 }) + teil(kreis(50, 48, 23), "#FFD23C", { s: 6, h: 4 }) + [[14, 84], [38, 90], [62, 90], [86, 84]].map(([x, y]) => muenze(x, y, 12)).join(""),
  t25c4: () => ringe(50, 82, [44, 28], "#FFE27A") + aus("T01", [0, 0, 0], null, 150, 186, 0.27),
  t25c5: () => gold + huette(50, 54, 0.64, "#FFE0A0", "#FFC531", "#E2413F") + kiste(18, 82, 0.44) + kiste(82, 82, 0.44) + muenze(50, 90, 11),
  // ---------- Affenpionier ----------
  t05a1: () => bei(38, 80, 0.8, wachkanone(8)),
  t05a2: () => bei(24, 50, 0.48, wachkanone(8)) + bei(70, 54, 0.48, wachkanone(8)) + bei(42, 94, 0.56, wachkanone(8)),
  t05a3: () => rad(34, 36, 29, "#FFC531") + rad(74, 52, 22, "#5FD3FF") + rad(44, 78, 20, "#C77BFF"),
  t05a4: () => [[22, 44, 10], [70, 44, 11], [22, 92, 9], [66, 92, 12]].map(([x, y, a]) => bei(x, y, 0.46, wachkanone(a))).join(""),
  t05a5: () => gold + bei(32, 82, 0.68, wachkanone(13)) + blitz(16, 22, 0.74, "#A8FF7A") + funkel(84, 80, 9),
  t05b1: () => g("translate(0 6)", berge()) + eile(2) + nagel(62, 28, 0.76, -24),
  t05b2: () => bei(54, 46, 0.82, zeppelin("#4FA9E8")) + nagel(26, 74, 0.6, -42) + nagel(52, 82, 0.6, -64) + nagel(18, 40, 0.5, -20),
  t05b3: () => bei(50, 46, 0.98, ballon("#4F9A4B")) + schaum([[20, 74, 15], [80, 74, 15], [36, 84, 14], [64, 84, 15], [50, 76, 13], [16, 52, 9], [84, 52, 10], [50, 92, 9]]),
  t05b4: () => bei(42, 56, 0.62, schluessel(1), 34) + blitz(74, 34, 1.24) + blitz(22, 22, 0.7),
  t05b5: () => gold + strich("M50 4V14M14 18L22 26M86 18L78 26M4 54H14M96 54H86", 6) + bei(42, 58, 0.62, schluessel(1, "#5FD3FF"), 34) + blitz(72, 40, 1.4, "#8FE3FF") + blitz(20, 80, 0.72, "#8FE3FF"),
  t05c1: () => bei(66, 34, 0.76, ballon("#8FDDF7", false)) + bei(66, 32, 0.6, schneestern(28)) + nagel(34, 62, 0.98, -36) + teil(zacken(60, 42, 13, 6, 8), "#FFFFFF", { ...kalt, s: 2, h: 0, k: 4.5 }) + nagel(62, 86, 0.6, -22),
  t05c2: () => bei(58, 44, 0.94, ballon("#E2322B", false)) + linie("M4 90L74 34", "#EEF2FB", 6, KONTUR_KALT, 5) + strich("M6 88L16 80", 3, KONTUR_KALT) + teil(zacken(70, 36, 12, 6, 8), "#FFE27A", { s: 2, h: 0, k: 4.5 }),
  t05c3: () => doppel("#DCE4F2"),
  t05c4: () => bei(48, 60, 0.86, falle(false)) + blitz(82, 24, 0.94) + bei(14, 24, 0.44, ballon("#E2322B", false)),
  t05c5: () => gold + bei(50, 60, 0.9, falle(true)) + bei(18, 18, 0.42, zeppelin("#4FA9E8")) + blitz(84, 22, 0.94, "#A8FF7A"),
  // ---------- Biestzähmer ----------
  t04a1: () => fischbild(21, 50, 52, 0.38),
  t04a2: () => fischbild(22, 50, 54, 0.36),
  t04a3: () => fischbild(23, 50, 57, 0.32),
  t04a4: () => fischbild(24, 50, 58, 0.32),
  t04a5: () => gold + fischbild(25, 50, 58, 0.32),
  t04b1: () => echsenbild(31, 42, 50, 0.55),
  t04b2: () => echsenbild(32, 42, 50, 0.55),
  t04b3: () => echsenbild(33, 42, 50, 0.55),
  t04b4: () => echsenbild(34, 42, 52, 0.55) + blitz(12, 16, 0.76),
  t04b5: () => gold + echsenbild(35, 42, 52, 0.57) + blitz(10, 18, 0.76),
  t04c1: () => vogelbild(41, 47, 48, 0.64),
  t04c2: () => vogelbild(42, 50, 54, 0.6),
  t04c3: () => vogelbild(43, 47, 48, 0.64),
  t04c4: () => vogelbild(44, 48, 48, 0.72),
  t04c5: () => gold + vogelbild(45, 48, 60, 0.54),
  // ---------- Ballonverschrotter ----------
  t09a1: () => sog("M8 22H40M2 44H28M8 66H36") + bei(62, 46, 0.98, ballon("#E2322B", false)),
  t09a2: () => sog("M4 16Q30 20 52 40M4 90Q30 82 52 62") + bei(26, 50, 0.72, ballon("#C77BFF", false) + `<clipPath id="bunt"><path d="M-40-20H40V-6H-40ZM-40 8H40V22H-40Z"/></clipPath><g clip-path="url(#bunt)">${ballon("#FFD23C", false)}</g>`, 80) + bei(74, 51, 0.42, g("scale(-1 1)", trichter({ A: 2, B: 0, C: 0 }))),
  t09a3: () => sog("M4 20H30M2 82H34") + bei(54, 50, 0.92, zeppelin("#D9824A", `<path d="M-14-14L4-18L6-2L-10 0Z" fill="#8FC24A"/><path d="M14 4L30 0L28 12L16 16Z" fill="#5FA9E8"/>` + strich("M-14-14L4-18L6-2L-10 0Z", 2.5, KONTUR))),
  t09a4: () => schein(50, 50, 50, "#C77BFF", 0.7) + linie("M50 50C62 42 72 56 62 68C48 82 22 72 22 48C22 18 58 6 80 26", "#C77BFF", 7, KONTUR_KALT, 5) + bei(66, 30, 0.64, zeppelin("#6BC23A")) + teil(kreis(50, 54, 12), "#F4F8FF", { ...kalt, s: 4, h: 0, k: 5 }),
  t09a5: () => gold + bei(38, 52, 0.62, trichter({ A: 5, B: 0, C: 0 })) + sog("M96 20Q88 34 84 44M98 80Q90 68 84 60", "#8CF04A"),
  t09b1: () => bei(42, 42, 0.62, trichter({ A: 0, B: 1, C: 0 })) + linie("M20 88H80", "#fff", 6, KONTUR_KALT, 5) + teil("M10 88L26 76V100Z", "#fff", { ...kalt, s: 0, h: 0, k: 5 }) + teil("M90 88L74 76V100Z", "#fff", { ...kalt, s: 0, h: 0, k: 5 }),
  t09b2: () => bei(32, 34, 1, walze(23, "#A3B1C9")) + bei(74, 44, 1, walze(18, "#C5CFE2")) + bei(46, 76, 1, walze(19, "#8B9BB5")),
  t09b3: () => bei(50, 46, 1.04, ballon("#8E1F22", false)) + teil("M18 48C24 60 32 48 38 58V78Q38 86 33 86Q28 86 28 78V70Q20 66 18 48ZM62 58C68 48 76 60 82 48C82 64 76 68 74 74V88Q74 96 69 96Q64 96 64 88V66Z", "#5E1216", { s: 3, h: 3, k: 5 }) + knall(50, 34, 11),
  t09b4: () => schrott(48, 50, 1.02) + nagel(84, 22, 0.42, -40) + teil("M12 14L26 10L22 24Z", "#7DEB3C", { ...kalt, s: 2, h: 2, k: 4.5 }) + teil("M80 80L94 84L82 94Z", "#FFC531", { ...kalt, s: 2, h: 2, k: 4.5 }) + teil("M8 84L20 78L22 92Z", "#E2413F", { ...kalt, s: 2, h: 2, k: 4.5 }) + blitz(84, 52, 0.7),
  t09b5: () => gold + bei(36, 44, 0.58, trichter({ A: 0, B: 5, C: 0 })) + schein(80, 74, 26, "#FF7A1E", 0.9) + teil(kreis(78, 74, 18), "#D9380F", { s: 5, h: 4, innen: strich("M62 70L76 74L72 92M82 56L80 70L96 76", 4.5, "#FFD23C") }) + blitz(18, 88, 0.66),
  t09c1: () => berge() + bei(28, 28, 0.44, ballon("#E2322B", false)) + bei(54, 20, 0.44, ballon("#2F7FE0", false)) + sog("M66 22C88 14 98 32 86 44C78 50 70 42 78 36"),
  t09c2: () => `<ellipse cx="50" cy="52" rx="42" ry="28" fill="none" stroke="${KONTUR_KALT}" stroke-width="13" transform="rotate(-18 50 52)"/><ellipse cx="50" cy="52" rx="42" ry="28" fill="none" stroke="#fff" stroke-width="5" transform="rotate(-18 50 52)"/>` + bei(22, 56, 0.6, ballon("#E2322B", false)) + bei(58, 24, 0.6, ballon("#2F7FE0", false)) + bei(74, 68, 0.6, ballon("#FFC531", false)),
  t09c3: () => triebwerk("#2F7FE0", "#BFEFFF"),
  t09c4: () => triebwerk("#8E3BFF", "#F3D0FF"),
  t09c5: () => gold + bei(50, 52, 1, walze(35, "#E2413F", "#FF4A3A")) + strich("M8 14L18 22M92 14L82 22M8 90L18 82M92 90L82 82", 6, "#FFE27A"),
};

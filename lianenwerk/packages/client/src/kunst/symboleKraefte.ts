// Symbole der Kräfte (100 × 100): im Laden, auf der Karte und im Zweig Kraftwissen.
import { banane, kiste, muenze } from "./figuren/hof";
import { faust, kopf, schein } from "./figuren/bau";
import { geldscheine } from "./modusbilder";
import { KONTUR, KONTUR_KALT, funkel, glanz, kreis, platte, teil } from "./stil";
import { g, kalt, linie, strich, zacken } from "./symboleUpgrades";
import { kraehenfuss, spritzer } from "./symbolTeile";

const bei = (x: number, y: number, k: number, s: string, d = 0): string => g(`translate(${x} ${y})${d ? ` rotate(${d})` : ""} scale(${k})`, s);
/** Planschbecken mit Wasser; `ente` setzt eine Gummiente hinein. */
export const becken = (ente = true): string => teil("M6 50C6 34 26 26 50 26C74 26 94 34 94 50V66C94 84 74 92 50 92C26 92 6 84 6 66Z", "#3FA9F5", { s: 9, h: 5, innen: strich("M4 62C10 80 34 84 50 84C66 84 90 80 96 62", 7, "#FFD34D") })
  + teil("M16 49C16 38 32 33 50 33C68 33 84 38 84 49C84 60 68 66 50 66C32 66 16 60 16 49Z", "#7FDCFF", { s: 0, h: 0, k: 5, innen: `<path d="M16 49C16 38 32 33 50 33C68 33 84 38 84 49C76 42 66 40 50 40C34 40 24 42 16 49Z" fill="#2E86D4"/>` + strich("M26 54q7-5 14 0M56 58q7-5 14 0M60 47q6-4 12 0", 4, "#E9FBFF") })
  + (ente ? bei(48, 38, 1, teil("M-20 6C-24-4-14-8-6-4C-2-6 0-8-2-14C-4-26 16-28 17-15C18-6 14-2 16 4C16 14 6 17-2 17C-12 17-18 14-20 6Z", "#FFD21F", { s: 5, h: 3, k: 5 }) + teil("M16-16L27-12L16-8Z", "#FF8A1E", { s: 0, h: 0, k: 4 }) + `<circle cx="9" cy="-17" r="2.800" fill="${KONTUR}"/>`) : "");
/** Floß aus Baumstämmen auf dem Wasser. */
export const floss = (): string => `<ellipse cx="50" cy="66" rx="48" ry="26" fill="#5CC4F2" stroke="${KONTUR_KALT}" stroke-width="5"/>` + strich("M10 74q8-6 16 0M72 82q8-6 16 0M30 86q7-5 14 0", 4, "#E9FBFF")
  + [0, 1, 2, 3].map((i) => bei(50, 28 + i * 13, 1, teil(platte(-40, -7, 80, 15, 7), i % 2 ? "#B9773A" : "#C98945", { s: 5, h: 3, k: 5 }) + teil(kreis(37, 0.5, 6, 7), "#F0C98A", { s: 0, h: 0, k: 4 }) + strich("M-28 1H-10M4-1H20", 3, "#7A4A20"))).join("")
  + [27, 70].map((x) => linie(`M${x} 20V74`, "#F2DEB2", 6, KONTUR, 4)).join("");
/** Leere Klebeplatte. */
export const klebeplatte = (): string => teil("M50 20L94 42V56L50 80L6 56V42Z", "#8794AC", { ...kalt, s: 8, h: 0 }) + teil("M50 14L94 40L50 66L6 40Z", "#C3CDDF", { ...kalt, s: 4, h: 4 })
  + bei(50, 40, 1, g("scale(1 .62)", spritzer(34, "#FFC91F", 9)) + glanz(8, -9, 8, 4, -18, 0.95) + glanz(-14, 3, 5, 2.500, -18, 0.8)) + strich("M30 58Q30 72 34 80M66 58Q66 66 63 72", 9, KONTUR) + strich("M30 56Q30 72 34 79M66 56Q66 66 63 71", 5, "#FFC91F");
/** Glühende Nägel auf einem Haufen. */
export const nagelhaufen = (): string => [[50, 30, 0.42], [25, 52, 0.42], [75, 50, 0.42], [50, 60, 0.46], [28, 78, 0.42], [73, 79, 0.42]].map(([x, y, k], i) => bei(x, y, k, kraehenfuss(i % 2 ? "#E2532E" : "#C23B26"), i * 37)).join("") + funkel(80, 22, 9, "#FFD9A0") + funkel(16, 28, 6, "#FFD9A0");
/** Stachelige Mine mit rotem Auge. */
export const stachelmine = (): string => [0, 45, 90, 135, 180, 225, 270, 315].map((a) => g(`translate(50 52) rotate(${a})`, teil("M-8-28L0-48L8-28Z", "#B9C6DA", { ...kalt, s: 3, h: 2, k: 5 }))).join("") + teil(kreis(50, 52, 31), "#39435E", { ...kalt, s: 9, h: 5, innen: strich("M22 62Q50 78 78 62", 4, "#59658A") }) + teil(kreis(50, 50, 13), "#FF3B2F", { ...kalt, s: 4, h: 0, k: 5, innen: `<circle cx="50" cy="50" r="5.500" fill="#FFD25C"/>` }) + glanz(64, 36, 7, 4, 40, 0.8);
/** Kleiner Radarkasten mit Knöpfen. */
export const tarnkasten = (): string => linie("M50 34V14", "#A3B1C9", 5, KONTUR_KALT, 4) + strich("M32 18Q50 2 68 18", 11, KONTUR_KALT) + strich("M32 18Q50 2 68 18", 5, "#7DF26B") + teil(platte(12, 34, 76, 54, 12), "#5FA63A", { s: 9, h: 5 }) + teil(platte(22, 43, 38, 34, 6), "#123A24", { s: 0, h: 0, k: 5, innen: `<circle cx="41" cy="60" r="13" fill="none" stroke="#3FD06B" stroke-width="3"/><path d="M41 60L52 49A15 15 0 0 1 56 62Z" fill="#7DF26B" opacity=".8"/><circle cx="34" cy="55" r="3" fill="#FFE45C"/>` })
  + teil(kreis(74, 51, 7.500), "#FF4A3D", { s: 2, h: 2, k: 4.5 }) + teil(kreis(74, 70, 7.500), "#8CF04A", { s: 2, h: 2, k: 4.5 });
/** Roboter mit Hand auf dem Knopf. */
export const roboter = (): string => linie("M50 22V10", "#A3B1C9", 5, KONTUR_KALT, 4) + teil(kreis(50, 9, 6.500), "#FF4A3D", { s: 2, h: 2, k: 4.5 }) + teil(platte(17, 20, 66, 46, 14), "#C9D4E8", { ...kalt, s: 8, h: 5 }) + teil(platte(26, 30, 48, 25, 10), "#132B44", { ...kalt, s: 0, h: 0, k: 5, innen: `<circle cx="40" cy="42" r="6.500" fill="#5FF0FF"/><circle cx="60" cy="42" r="6.500" fill="#5FF0FF"/>` })
  + teil(platte(26, 70, 48, 24, 8), "#8FA0BD", { ...kalt, s: 6, h: 3 }) + teil(kreis(50, 81, 7.500), "#FFC531", { s: 2, h: 2, k: 4.5 }) + [10, 90].map((x) => teil(kreis(x, 44, 8, 11), "#7E90B0", { ...kalt, s: 3, h: 2, k: 5 })).join("");
/** Bananenbauer: Strohhut und Halm. */
export const bauernkopf = (): string => kopf({ miene: "froh", schopf: false, vorn: teil("M-128-34C-96-62-60-60-46-66C-46-122 40-128 50-72C78-68 108-58 130-40C98-26 50-34 0-34C-50-34-96-24-128-34Z", "#F2CB5E", { s: 11, h: 6, innen: strich("M-48-64Q0-48 52-70", 13, "#D9452E") + strich("M-108-40Q-60-52-46-54M60-58Q88-54 110-44M-20-104Q0-112 24-104", 5, "#B98A2A") }) + strich("M30 56L84 78", 11) + strich("M30 56L84 78", 5, "#E8C64E") });
/** Zwei Pfeile im Kreis. */
const bogenlinie = (x: number, y: number, r: number, farbe: string): string => [0, 180].map((a) => g(`translate(${x} ${y}) rotate(${a})`, linie(`M${r * 0.94} ${r * 0.34}A${r} ${r} 0 0 1 ${-r * 0.5} ${r * 0.87}`, farbe, 6, KONTUR_KALT, 4) + teil(`M${-r * 0.36} ${r * 0.62}L${-r * 0.86} ${r * 0.66}L${-r * 0.56} ${r * 1.12}Z`, farbe, { ...kalt, s: 0, h: 0, k: 4 }))).join("");
const heldin = (k = 1): string => g(`scale(${k})`, teil("M-20 50C-70 60-110 96-124 140C-60 128 20 124 60 96Z", "#D9352B", { s: 12, h: 5 }) + kopf({ fell: "#3E7FE0", hell: "#F2C48C", miene: "grimmig", schopf: false, haube: teil("M-92-14C-88-60-52-88-4-88C52-88 90-52 92-6L74-22C40-50-20-52-62-30Z", "#2558B8", { s: 8, h: 4 }) + teil("M-6-88L10-52L26-84Z", "#FFC531", { s: 4, h: 3 }) }));

const S: Record<string, () => string> = {
  k_sturm: () => schein(52, 48, 54, "#FFE27A", 0.9) + strich("M4 58L30 44M2 80L34 62M20 96L46 76", 6) + bei(27, 27, 0.2, heldin()) + bei(82, 26, 0.2, heldin()) + bei(57, 56, 0.4, heldin()),
  k_boost: () => schein(50, 50, 54, "#FFB02E", 0.9) + `<path d="${zacken(50, 50, 49, 37, 12)}" fill="#FF7A2B" stroke="${KONTUR}" stroke-width="5"/>` + bei(49, 45, 0.37, kopf({ miene: "zaehne" })) + bei(21, 80, 1.05, faust(0, 0, -20)) + bei(80, 80, 1.05, faust(0, 0, 20)),
  k_ernte: () => schein(50, 46, 52, "#FFE27A", 0.9) + bei(49, 41, 0.36, kopf({ miene: "froh" })) + muenze(20, 80, 15) + muenze(80, 80, 15) + muenze(50, 85, 17) + funkel(16, 22, 10) + funkel(86, 26, 8),
  k_zeit: () => bogenlinie(50, 54, 45, "#5FD8FF") + teil(platte(42, 2, 16, 15, 4), "#A3B1C9", { ...kalt, s: 3, h: 2, k: 5 }) + teil(kreis(50, 55, 34), "#3E86E8", { s: 8, h: 5 }) + teil(kreis(50, 55, 24), "#F4FBFF", { s: 4, h: 0, k: 5, dunkel: "#C4DDF2" }) + strich("M50 34v5M50 71v5M29 55h5M66 55h5", 4, KONTUR) + strich("M50 40V55L62 62", 6, KONTUR) + `<circle cx="50" cy="55" r="4" fill="${KONTUR}"/>`,
  k_geld: () => linie("M22 34L34 62M78 34L66 62", "#F2DEB2", 3, KONTUR, 3) + teil("M10 36C12 10 34 2 50 2C66 2 88 10 90 36Q80 28 70 36Q60 28 50 36Q40 28 30 36Q20 28 10 36Z", "#FF7A2B", { s: 7, h: 4, innen: `<path d="M34 36C34 18 42 6 50 2C58 6 66 18 66 36Q58 28 50 36Q42 28 34 36Z" fill="#FFE8B0"/>` }) + bei(50, 78, 0.78, kiste(0, 0, 1, { voll: true })) + muenze(80, 88, 9),
  k_bauer: () => bei(48, 54, 0.4, bauernkopf()) + banane(84, 84, 0.62, -20),
  k_ponton: floss,
  k_naegel: nagelhaufen,
  k_kleber: klebeplatte,
  k_mine: stachelmine,
  k_roboter: roboter,
  k_tarnfalle: tarnkasten,
  k_see: () => becken(),
  schein: () => g("translate(-1 14) scale(.78)", geldscheine()),
  k_vorrat: () => bei(44, 58, 0.9, teil("M-42-14H42L34 34H-34Z", "#8A6A4A", { s: 8, h: 4, k: 6 }) + teil(platte(-46, -24, 92, 14, 5), "#A98256", { s: 4, h: 3, k: 6 }) + [-22, 0, 22].map((x, i) => bei(x, -30 - (i % 2) * 6, 0.42, kraehenfuss("#C9D4E8"), i * 40)).join("")) + bei(82, 78, 0.8, teil(kreis(0, 0, 18), "#5BC236", { s: 5, h: 3, k: 6 }) + strich("M-9 0H9M0-9V9", 6)),
};
export const KRAFT_SYMBOLE = S;

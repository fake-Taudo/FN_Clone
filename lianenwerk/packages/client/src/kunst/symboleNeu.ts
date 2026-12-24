// Upgrade-Symbole der umgestellten Türme (100 × 100): ein Gegenstand je Upgrade, passend zu Waffe und Kopf der Figur.
import { FIGUREN_NEU } from "./figuren";
import { schein, wurfpfeil } from "./figuren/bau";
import { armbrustform, bolzenform, stachelkugel } from "./figuren/t01";
import { blatt, reissnagel } from "./figuren/t02";
import { bumerang, gleve } from "./figuren/t03";
import { kanone, klinge } from "./figuren/t06";
import { nagel, nagelball } from "./figuren/t12";
import { kristall, cryo } from "./figuren/t15";
import { klecks } from "./figuren/t18";
import { flinte, gewehr, hut, revolver } from "./figuren/t20";
import { bombe, bombrakete, kleinbombe } from "./figuren/t21";
import { rakete, rohr } from "./figuren/t27";
import { KONTUR_KALT, dunkler, funkel, glanz, glied, heller, kreis, platte, teil, zahnkranz } from "./stil";
import { flammenform, g, kalt, linie, saegeform, schneestern, strich, tropfenform, zacken } from "./symboleUpgrades";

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

/** Leim läuft von oben über einen Ballon. */
const leimballon = (ballonfarbe: string, leim: string, k = 1): string => g(`scale(${k})`, ballon(ballonfarbe, false) + teil("M-34-10C-34-30-20-44 0-44C20-44 35-30 35-10C32 0 24-2 23 8C22 16 14 15 13 6C12-2 4-2 3 8C2 22-8 22-9 8C-10-4-18-4-19 4C-20 12-30 8-34-10Z", leim, { s: 6, h: 4, innen: glanz(14, -28, 8, 5, 24, 0.95) }));
/** Spritzer mit runden Armen. */
const spritzer = (r: number, farbe: string, n = 9): string => { let d = ""; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2, q = r * (i % 3 === 0 ? 1.08 : i % 3 === 1 ? 0.86 : 0.98); d += `${i ? "Q" : "M"}${i ? `${(Math.cos(a - 0.35) * r * 0.5).toFixed(1)} ${(Math.sin(a - 0.35) * r * 0.5).toFixed(1)} ` : ""}${(Math.cos(a - 0.13) * q).toFixed(1)} ${(Math.sin(a - 0.13) * q).toFixed(1)}A${r * 0.14} ${r * 0.14} 0 0 1 ${(Math.cos(a + 0.13) * q).toFixed(1)} ${(Math.sin(a + 0.13) * q).toFixed(1)}`; void b; } return teil(d + "Z", farbe, { s: r * 0.16, h: 4 }); };
const muenze = (x: number, y: number, r: number): string => teil(kreis(x, y, r), "#FFC531", { s: r * 0.25, h: 3, k: 5.5, innen: `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="none" stroke="#C98A14" stroke-width="3.5"/>` });
const ziel = (r: number, a: string, b: string): string => [1, 0.7, 0.38].map((k, i) => (i ? `<circle r="${r * k}" fill="${i % 2 ? b : a}"/>` : teil(kreis(0, 0, r), a, { ...kalt, s: r * 0.16, h: 3 }))).join("");

export const NEUE_SYMBOLE: Record<string, () => string> = {
  // ---------- Bumerangaffe ----------
  t03a1: () => g("translate(48 54) rotate(-40)", bumerang("#B5662A", { k: 0.96, kante: "#fff" })) + funkel(80, 20, 14) + funkel(20, 84, 8),
  t03a2: () => strich("M8 40Q14 14 40 8M92 60Q86 86 60 92", 6) + g("translate(50 50) rotate(12)", gleve(3, 0.8)),
  t03a3: () => strich("M-4 18L74 14L22 46L58 72", 8) + g("translate(66 72)", gleve(3, 0.62)),
  t03a4: () => g("translate(50 50)", gleve(4, 0.8)) + funkel(16, 20, 12) + funkel(86, 78, 13) + funkel(82, 16, 8) + funkel(20, 84, 9),
  t03a5: () => schein(50, 50, 56, "#FFD75A", 0.7) + gesicht("T03", [5, 0, 0], 0.42, 104),
  t03b1: () => eile(3) + g("translate(62 40) rotate(-40)", bumerang("#B5662A", { k: 0.76 })),
  t03b2: () => strich("M4 92Q4 44 44 22", 13) + strich("M22 98Q22 66 48 48", 8) + g("translate(66 56) rotate(-30)", bumerang("#B5662A", { k: 0.78 })),
  t03b3: () => aus("T03", [0, 3, 0], ["wurfarm", "hand"], 74, 192, 0.76),
  t03b4: () => schein(56, 56, 46, "#6BFF5A", 0.7) + aus("T03", [0, 4, 0], ["wurfarm", "hand"], 80, 190, 0.7) + g("translate(24 30) rotate(-40)", bumerang("#59627F", { streifen: "#6BFF5A", k: 0.52, kalt: true })),
  t03b5: () => schein(50, 50, 56, "#6BFF5A", 0.7) + gesicht("T03", [0, 5, 0]),
  t03c1: () => berge() + strich("M8 58Q20 22 46 18", 5) + g("translate(70 30) rotate(-34)", bumerang("#B5662A", { k: 0.62 })),
  t03c2: () => g("translate(46 56) rotate(-40)", bumerang("#FF6A1E", { k: 0.92, glut: true })),
  t03c3: () => strich("M6 20L48 38M20 4L56 30", 6) + g("translate(54 56) rotate(-128)", bumerang("#D9302B", { streifen: "#FFD23C", k: 0.96 })),
  t03c4: () => strich("M4 14L44 34M18 0L52 26", 6) + g("translate(54 56) rotate(-128)", bumerang("#8B94A8", { streifen: "#FFD23C", k: 1.02, kalt: true, kante: "#E2322B" })) + funkel(84, 24, 9),
  t03c5: () => schein(50, 50, 56, "#FF8A1E", 0.7) + g("translate(48 54) rotate(-40)", bumerang("#3A3340", { streifen: "#FF8A1E", k: 1.08, kalt: true, kante: "#FFE27A" })) + funkel(84, 80, 10),
  // ---------- Bombenwerfer ----------
  t21a1: () => g("translate(46 60)", bombe(30)),
  t21a2: () => strich("M8 92L20 78M92 92L80 78M50 100V88", 6) + teil("M32 30C30 8 70 8 68 30H56C56 20 44 20 44 30Z", "#59627F", { ...kalt, s: 4, h: 3 }) + teil("M26 30H74L90 80C90 88 10 88 10 80Z", "#3A4058", { ...kalt, s: 9, h: 5 }) + strich("M34 56C36 48 48 50 46 58C45 63 36 66 34 71H47M55 58L67 70M67 58L55 70", 6.5, "#FFE27A"),
  t21a3: () => schein(48, 58, 50, "#FF8A1E", 0.6) + g("translate(46 58)", bombe(35, "#FF6A1E")),
  t21a4: () => g("translate(50 52) rotate(20)", ballon("#C9302B", false)) + strich("M10 64C10 40 90 30 92 52C92 72 30 84 10 64", 6) + [[14, 44, 11], [84, 74, 11], [74, 18, 8]].map(([x, y, r]) => teil(zacken(x, y, r, r * 0.45, 5), "#FFE45C", { s: 2, h: 2, k: 4 })).join(""),
  t21a5: () => teil(zacken(50, 50, 54, 34, 11), "#FF4A2A", { s: 7, h: 4 }) + `<path d="${zacken(50, 50, 40, 26, 11)}" fill="#FFC21E"/>` + g("translate(47 56) scale(.82)", bombe(30, "#2E2A38", { band: "#FFC531" })),
  t21b1: () => g("translate(62 48) scale(.86)", bombe(30)) + linie("M10 60L24 74L10 88M32 60L46 74L32 88", "#fff", 8, KONTUR_KALT, 5),
  t21b2: () => g("translate(48 52) rotate(-45)", g("translate(-48 0) rotate(-90) scale(.5)", flammenform()) + bombrakete(2, 0.86)),
  t21b3: () => g("translate(46 54) rotate(-38)", bombrakete(3, 1)),
  t21b4: () => g("translate(46 54) rotate(-38)", bombrakete(4, 1)) + funkel(78, 26, 13),
  t21b5: () => schein(50, 50, 56, "#FF5B3C", 0.8) + g("translate(46 54) rotate(-38)", g("translate(-52 0) rotate(-90) scale(.6)", flammenform()) + bombrakete(5, 1)),
  t21c1: () => berge() + strich("M8 60Q18 26 44 22", 5) + g("translate(68 34) scale(.7)", bombe(28)),
  t21c2: () => knall(50, 50, 32) + [[18, 24, 0], [50, 8, 40], [82, 26, 80], [92, 62, 120], [66, 90, 160], [30, 90, 200], [8, 58, 250]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil("M-12-6L4-13L13 2L2 12L-10 8Z", "#3A4058", { ...kalt, s: 3, h: 3, k: 5 }))).join(""),
  t21c3: () => knall(50, 50, 24) + Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return g(`translate(${(50 + Math.cos(a) * 37).toFixed(1)} ${(50 + Math.sin(a) * 37).toFixed(1)})`, kleinbombe(11)); }).join(""),
  t21c4: () => [[28, 40], [72, 28], [62, 74]].map(([x, y]) => knall(x, y, 25) + Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * Math.PI * 2 + x; return g(`translate(${(x + Math.cos(a) * 20).toFixed(1)} ${(y + Math.sin(a) * 20).toFixed(1)})`, kleinbombe(6.5, "#8E2A2A")); }).join("")).join(""),
  t21c5: () => schein(50, 50, 56, "#FFE45C", 0.7) + g("translate(46 58)", bombe(32, "#4A3A8C")) + teil("M50 36L34 62H46L40 84L64 54H50L58 36Z", "#FFE45C", { ...kalt, s: 3, h: 3, k: 5 }),
  // ---------- Reißnagelwerfer ----------
  t02a1: () => eile(3) + g("translate(58 46) rotate(-45)", reissnagel("#8B94A8", "#8B94A8", 1.02)),
  t02a2: () => eile(5, "#FFE45C") + g("translate(60 44) rotate(-45)", reissnagel("#8B94A8", "#8B94A8", 1.02)),
  t02a3: () => schein(56, 46, 44, "#FF6A1E", 0.8) + g("translate(30 66) rotate(-135) scale(.62)", flammenform()) + g("translate(58 44) rotate(-45)", reissnagel("#FF7A35", "#E2412F", 1.06)),
  t02a4: () => Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return g(`translate(${(50 + Math.cos(a) * 33).toFixed(1)} ${(50 + Math.sin(a) * 33).toFixed(1)}) rotate(${(i / 8) * 360 + 90}) scale(.42)`, flammenform()); }).join(""),
  t02a5: () => schein(56, 58, 50, "#FF3C1E", 0.8) + g("translate(30 30) rotate(-45) scale(.95)", flammenform("#FF3C1E")) + g("translate(62 64)", teil(kreis(0, 0, 27), "#5A3A34", { s: 7, h: 4, innen: strich("M-28-6L-10-8L-4-28M10-28L14-8L28 0M-20 20L-4 10L12 26", 5, "#FF8A1E") })),
  t02b1: () => berge() + strich("M8 60Q18 26 44 22", 5) + g("translate(68 30) rotate(-14)", reissnagel("#8B94A8", "#8B94A8", 0.72)),
  t02b2: () => teil("M4 92C4 60 24 42 50 42C76 42 96 60 96 92Z", "#2F9BEE", { s: 8, h: 5, innen: `<path d="M18 74C28 54 44 60 40 72C36 84 26 80 22 96L10 98ZM58 52C74 48 92 64 90 84C80 92 74 78 66 78C58 74 66 64 58 52Z" fill="#6CBF2E"/>` }) + strich("M6 48Q20 14 48 14", 5) + g("translate(72 24) rotate(-10)", reissnagel("#8B94A8", "#8B94A8", 0.72)),
  t02b3: () => strich("M4 66Q8 88 28 96M2 44Q2 50 4 56", 6) + g("translate(54 48)", blatt(3, 38)),
  t02b4: () => strich("M20 60Q34 20 74 22", 5) + g("translate(28 28)", blatt(4, 22)) + g("translate(74 34)", blatt(4, 24)) + g("translate(48 72)", blatt(4, 28)),
  t02b5: () => schein(50, 50, 56, "#FF6A1E", 0.8) + g("translate(20 50) rotate(-90) scale(.6)", flammenform()) + g("translate(82 50) rotate(90) scale(.6)", flammenform()) + g("translate(50 50)", blatt(5, 38)),
  t02c1: () => strich("M8 8L28 30M30 2L42 22M2 30L18 44", 6) + g("translate(66 36) rotate(20)", reissnagel("#8B94A8", "#8B94A8", 0.8)) + g("translate(38 66) rotate(70)", reissnagel("#8B94A8", "#8B94A8", 0.8)),
  t02c2: () => strich("M8 8L26 26", 7) + [[72, 24, 12], [62, 60, 45], [24, 72, 78]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, reissnagel("#8B94A8", "#8B94A8", 0.74))).join(""),
  t02c3: () => strich("M6 6L20 20", 8) + [[76, 20, 8], [70, 48, 32], [48, 70, 58], [20, 76, 82]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, reissnagel("#C9B4FF", "#9A55E8", 0.68))).join(""),
  t02c4: () => schein(50, 50, 40, "#8FE3FF", 0.9) + Array.from({ length: 8 }, (_, i) => g(`rotate(${i * 45} 50 50) translate(77 50)`, reissnagel("#8FE3FF", "#2F7FE0", 0.54))).join(""),
  t02c5: () => schein(50, 50, 54, "#FF5CE0", 0.9) + Array.from({ length: 12 }, (_, i) => g(`rotate(${i * 30} 50 50) translate(${i % 2 ? 76 : 82} 50)`, reissnagel(i % 2 ? "#FFE27A" : "#FF9BF6", i % 2 ? "#FFC531" : "#C22BB0", i % 2 ? 0.44 : 0.52))).join(""),
  // ---------- Eisaffe ----------
  t15a1: () => g("translate(50 46)", ballon("#C9302B", false)) + teil("M12 44C6 66 20 92 46 94C54 90 50 82 44 80C52 74 42 66 34 70C36 60 24 58 26 46C22 40 14 40 12 44Z", "#A8E6FF", { ...kalt, s: 6, h: 4 }) + funkel(82, 78, 9),
  t15a2: () => strich("M4 30L20 38M96 30L80 38M6 78L20 68M94 78L80 68", 6) + g("translate(50 48) scale(1.05)", ballon("#C9302B", false)) + teil("M14 50C22 40 32 58 44 50C54 42 64 60 86 46C88 60 76 72 66 66C56 62 48 74 38 66C28 70 16 64 14 50Z", "#A8E6FF", { ...kalt, s: 6, h: 4 }),
  t15a3: () => g("translate(50 50)", Array.from({ length: 10 }, (_, i) => g(`rotate(${i * 36})`, kristall(i % 2 ? 34 : 48, 9, i % 2 ? "#6FC4FF" : "#BFEFFF"))).join("") + teil(kreis(0, 0, 9), "#fff", { ...kalt, s: 3, h: 0, k: 4.5 })),
  t15a4: () => g("translate(50 52)", ballon("#C9302B", false)) + teil("M12 34C16 6 84 6 88 34L74 40L64 30L54 46L44 32L32 44L24 32Z", "#8FDDF7", { ...kalt, s: 7, h: 4 }) + strich("M50 48L42 60L56 66L46 82", 6),
  t15a5: () => schein(50, 50, 56, "#8A7BFF", 0.8) + gesicht("T15", [5, 0, 0], 0.4, 98),
  t15b1: () => g("translate(50 42)", ballon("#C9302B", false)) + teil("M8 52L30 60L50 50L72 60L92 50V90C92 96 8 96 8 90Z", "#A8E6FF", { ...kalt, s: 8, h: 5, innen: strich("M24 72L34 84M66 70L58 86", 4) }),
  t15b2: () => teil("M22 10L74 6L92 34L88 84L50 96L12 82L8 36Z", "#A8E6FF", { ...kalt, s: 9, h: 6, innen: g("translate(50 54) scale(.8)", ballon("#C9302B", false)) + `<path d="M8 36L36 26L74 6M36 26L32 92M36 26L92 34" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>` }) + funkel(84, 20, 10),
  t15b3: () => g("translate(54 50) scale(.9)", ballon("#C9302B", false)) + linie("M2 28H60C76 28 76 8 62 10M2 50H74C92 50 92 30 78 32M2 72H56C72 72 72 92 58 90", "#fff", 6, KONTUR_KALT, 4.5) + g("translate(86 76)", schneestern(12)),
  t15b4: () => g("translate(50 48)", ballon("#C9302B", false)) + teil("M12 34C10 14 34 2 52 6C74 4 92 20 86 40C78 30 66 40 56 32C44 40 24 30 12 34Z", "#fff", { ...kalt, s: 7, h: 0, dunkel: "#BFD8F0" }) + teil("M4 80C4 68 18 64 26 70C32 58 50 58 56 68C66 60 82 64 84 74C96 74 98 88 90 94H12C6 92 4 88 4 80Z", "#fff", { ...kalt, s: 7, h: 0, dunkel: "#BFD8F0" }),
  t15b5: () => schein(50, 50, 56, "#5CE1FF", 0.85) + gesicht("T15", [0, 5, 0]),
  t15c1: () => `<circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="14 10"/>` + g("translate(50 50) scale(.62)", ballon("#C9302B", false)) + [0, 90, 180, 270].map((d) => g(`rotate(${d} 50 50) translate(50 18)`, kristall(20, 8))).join(""),
  t15c2: () => strich("M16 62A38 38 0 0 1 72 18M84 38A38 38 0 0 1 28 82", 9) + `<path d="M66 4L86 22L62 32ZM34 96L14 78L38 68Z" fill="#fff"/>` + g("translate(50 50) scale(.62)", ballon("#A8E6FF", false)),
  t15c3: () => [[34, 36, 1], [72, 30, 0.6], [66, 72, 0.86], [22, 78, 0.56]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, Array.from({ length: 7 }, (_, i) => g(`rotate(${i * 51.4}) translate(0-12)`, kristall(18, 9, "#6FC4FF"))).join("") + teil(kreis(0, 0, 17), "#A8E6FF", { ...kalt, s: 5, h: 3, k: 5, innen: glanz(5, -6, 5, 4) }))).join(""),
  t15c4: () => [[18, 88, -20, 40, 12], [82, 88, 20, 42, 12], [32, 92, -10, 60, 14], [68, 92, 10, 56, 14], [50, 94, 0, 86, 18]].map(([x, y, d, h, b]) => g(`translate(${x} ${y}) rotate(${d})`, kristall(h, b))).join(""),
  t15c5: () => schein(50, 50, 56, "#6FA8FF", 0.8) + g("translate(42 60) rotate(-45) scale(.56)", cryo(5)),
  // ---------- Klebstoffschütze ----------
  t18a1: () => g("translate(50 48) scale(1.05)", leimballon("#C9302B", "#FFC21E")),
  t18a2: () => g("translate(50 58) scale(.94)", leimballon("#C9302B", "#C3E63C")) + strich("M34 20Q26 12 34 2M52 14Q44 6 52-6M70 20Q62 12 70 2", 6),
  t18a3: () => [[34, 52, -20], [66, 50, 18]].map(([x, y, d]) => g(`translate(${x} ${y}) rotate(${d})`, teil(platte(-14, -36, 28, 72, 13), "#E9FFE0", { ...kalt, s: 0, h: 0, innen: `<path d="M-20-6Q0-14 20-6V40H-20Z" fill="#7BE03C"/><circle cx="4" cy="14" r="4" fill="#fff" opacity=".8"/>` + glanz(-6, -10, 3.5, 18, 0, 0.8) }) + teil(platte(-11, 30, 22, 13, 4), "#59627F", { ...kalt, s: 3, h: 2, k: 5 }))).join(""),
  t18a4: () => g("translate(50 42)", ballon("#C9302B", false)) + teil("M4 78C14 70 14 54 24 60C32 66 34 50 44 56C52 62 58 46 68 56C76 64 80 54 88 66C94 74 98 82 94 90C70 98 28 98 6 90Z", "#7BE03C", { s: 7, h: 5, innen: glanz(34, 74, 8, 5) }),
  t18a5: () => schein(50, 50, 56, "#5BFF2E", 0.8) + gesicht("T18", [5, 0, 0], 0.44),
  t18b1: () => g("translate(66 42) scale(.72)", leimballon("#2F7FE0", "#FFC21E")) + g("translate(36 58) scale(.86)", leimballon("#C9302B", "#FFC21E")),
  t18b2: () => g("translate(50 50)", spritzer(48, "#FFC21E")) + [[28, 46], [72, 44], [50, 68]].map(([x, y]) => g(`translate(${x} ${y}) scale(.44)`, ballon("#C9302B", false))).join(""),
  t18b3: () => g("translate(68 34) rotate(-40)", spritzer(32, "#FFB01E", 8)) + g("translate(34 66) rotate(-45)", teil(platte(-34, -13, 40, 26, 7), "#59627F", { ...kalt, s: 6, h: 4 }) + teil(platte(2, -18, 14, 36, 5), "#A3B1C9", { ...kalt, s: 4, h: 3 })) + [[92, 60, 6], [54, 10, 5]].map(([x, y, r]) => teil(kreis(x, y, r), "#FFB01E", { s: 2, h: 2, k: 4.5 })).join(""),
  t18b4: () => g("translate(50 50) rotate(20)", spritzer(50, "#FF9B1E", 10)) + [[50, 50, 0.5], [26, 28, 0.38], [76, 28, 0.38], [24, 74, 0.38], [76, 74, 0.38]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, leimballon("#C9302B", "#FFE27A"))).join(""),
  t18b5: () => schein(50, 50, 56, "#FF9B1E", 0.8) + gesicht("T18", [0, 5, 0]),
  t18c1: () => teil("M10 92C14 82 86 82 92 92C80 100 22 100 10 92Z", "#FFC21E", { s: 0, h: 3 }) + teil("M20 26H80L74 88C74 94 26 94 26 88Z", "#C5CFE2", { ...kalt, s: 8, h: 5 }) + teil("M18 22C18 10 82 10 82 22C82 34 76 32 74 44C72 54 64 52 63 42C62 34 54 36 53 50C52 66 40 66 40 50C40 38 34 36 32 44C30 52 24 50 22 40C20 32 18 30 18 22Z", "#FFC21E", { s: 6, h: 4 }) + `<ellipse cx="50" cy="21" rx="25" ry="6" fill="#D99412"/>`,
  t18c2: () => g("translate(34 40) rotate(-14) scale(.82)", ballon("#C9302B", false)) + g("translate(70 62) rotate(14) scale(.82)", ballon("#2F7FE0", false)) + teil(zacken(52, 52, 26, 13, 8), "#FFC21E", { s: 5, h: 4 }),
  t18c3: () => teil("M8 56C8 34 32 24 56 24C80 24 96 40 96 56C96 74 78 86 54 86C28 86 8 76 8 56Z", "#4F9BE0", { ...kalt, s: 9, h: 5, innen: `<path d="M50 60C70 52 92 58 96 70L80 90H40C34 78 38 66 50 60Z" fill="#fff"/>` }) + teil("M10 40C10 18 34 8 54 10C78 8 94 24 90 44C86 54 78 48 76 40C70 44 74 60 66 62C56 62 60 44 52 42C44 46 48 66 38 66C28 64 34 46 28 42C22 44 20 54 14 52C10 50 10 46 10 40Z", "#D94BE0", { s: 6, h: 4, innen: glanz(58, 20, 10, 5, 0, 0.9) }),
  t18c4: () => teil("M6 88C10 74 40 78 52 68C70 76 98 78 94 90C80 100 18 100 6 88Z", "#D94BE0", { s: 5, h: 4 }) + g("translate(56 40) rotate(24) scale(1)", leimballon("#C9302B", "#D94BE0")),
  t18c5: () => schein(50, 50, 56, "#FF6BE8", 0.8) + gesicht("T18", [0, 0, 5]),
  // ---------- Desperado ----------
  t20a1: () => strich("M6 44Q14 22 34 12M6 66Q22 34 52 22", 6) + g("translate(28 74) rotate(-28) scale(.92)", revolver(0)),
  t20a2: () => g("translate(50 50) scale(.54)", ballon("#C9302B", false)) + Array.from({ length: 6 }, (_, i) => g(`rotate(${i * 60} 50 50) translate(50 12)`, teil("M-8 14L0-4L8 14Q0 8-8 14Z", "#FFE45C", { s: 2, h: 2, k: 5 }).replace(/^/, '<g transform="rotate(180 0 6)">') + "</g>")).join(""),
  t20a3: () => g("translate(50 50) rotate(-14)", teil(kreis(0, 0, 42), "#8B94A8", { ...kalt, s: 10, h: 6 }) + Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return teil(kreis(Math.cos(a) * 25, Math.sin(a) * 25, 9.5), i === 4 ? "#FFC531" : "#2B3350", { ...kalt, s: 3, h: 0, k: 4.5 }); }).join("") + teil(kreis(0, 0, 8), "#DDE4F0", { ...kalt, s: 2, h: 2, k: 4.5 })),
  t20a4: () => g("translate(38 42) rotate(-24) scale(.7)", revolver(4)) + g("translate(22 80) rotate(-24) scale(.7)", revolver(4)),
  t20a5: () => schein(50, 50, 56, "#FF8A1E", 0.9) + gesicht("T20", [5, 0, 0], 0.37, 84),
  t20b1: () => g("translate(50 50) scale(.68)", ballon("#7BA64A")) + visier("#FFE45C", 40),
  t20b2: () => g("translate(48 52)", ziel(42, "#E2322B", "#fff")) + g("translate(68 34) rotate(135)", pfeil(0, 0, 0.86, 0, { flosse: "#E2322B" })) + strich("M84 62L94 66M76 76L84 84", 5),
  t20b3: () => visier("#E6ECF8", 38) + g("translate(42 58) rotate(-45) scale(.62)", gewehr(3)),
  t20b4: () => teil(zacken(50, 50, 40, 19, 6), "#E6ECF8", { ...kalt, s: 7, h: 4 }) + `<circle cx="50" cy="50" r="11" fill="#FFC531" stroke="${KONTUR_KALT}" stroke-width="4.5"/>` + muenze(16, 20, 13) + muenze(86, 18, 12) + muenze(84, 84, 14) + muenze(16, 82, 12),
  t20b5: () => schein(50, 50, 56, "#FFD75A", 0.9) + g("translate(42 58) rotate(-45) scale(.66)", gewehr(5)) + funkel(84, 78, 11),
  t20c1: () => teil(kreis(50, 50, 45), "#FFB52E", { s: 0, h: 5, k: 6, innen: `<path d="M-4 74Q26 62 50 72T104 68V110H-4Z" fill="#B5562E"/>` }) + g("translate(50 56) scale(.27)", hut("#3A2A5C", "#C77BFF") + `<path d="M-60-36C-70 30-40 60 0 62C44 60 70 30 62-36Z" fill="#2B1B3D"/><path d="M-96 150C-90 90-50 66 0 66C50 66 92 90 98 150Z" fill="#3A2A5C"/>`),
  t20c2: () => `<circle cx="50" cy="50" r="42" fill="none" stroke="#fff" stroke-width="6" stroke-dasharray="30 14"/>` + [[36, 40, "#2F7FE0"], [66, 40, "#7BA64A"], [50, 58, "#C9302B"]].map(([x, y, f]) => g(`translate(${x} ${y}) scale(.6)`, ballon(f as string, false))).join(""),
  t20c3: () => knall(80, 24, 22) + g("translate(38 62) rotate(-45) scale(.66)", flinte(3)),
  t20c4: () => [[84, 16, 19], [92, 40, 11], [62, 8, 11]].map(([x, y, r]) => knall(x, y, r)).join("") + g("translate(36 64) rotate(-45) scale(.66)", flinte(4)),
  t20c5: () => schein(50, 50, 56, "#A24BFF", 0.9) + gesicht("T20", [0, 0, 5], 0.37, 100),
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

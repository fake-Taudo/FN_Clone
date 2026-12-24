// Geschosse der Turm-Figuren: je Turm, Ausbau und Sorte ein eigenes Bild (Spitze nach rechts, Mitte bei 0,0) samt Schweif.
import { SCHUSS } from "@sim/optik";
import { nagelball, nagelfarbe } from "./t12";
import { bolzenform, pfeilfarben, stachelkugel } from "./t01";
import { klinge } from "./t06";
import { rakete } from "./t27";
import { bumerang, bumerangfarbe, gleve } from "./t03";
import { blatt, reissnagel } from "./t02";
import { knochen } from "./t04";
import { ballistabolzen } from "./t25";
import { kristall } from "./t15";
import { kleberfarbe, klecks } from "./t18";
import { bombe, bombrakete, kleinbombe } from "./t21";
import { ananas, fliegerbombe } from "./t10";
import { granate } from "./t13";
import { windpfeil } from "./t07";
import { geist } from "./t14";
import { blendgranate, wurfstern } from "./t16";
import { kolben } from "./t17";
import { blitzball, dorn, wirbel } from "./t22";
import { dreizack } from "./t23";
import { feuerball, kugel, schaedel, splitter } from "./zauberei";
import { flammenform, schneestern } from "../symboleUpgrades";
import { KONTUR_KALT, dunkler, g, glied, heller, kalt, kreis, platte, schein, strich, teil, wurfpfeil, type Stufen } from "./bau";

/** `r`: halbe Kantenlänge des Bilds in Zeichen-Einheiten, `k`: Weltpunkte je Einheit, `dreh`: Umdrehungen in rad/s. */
export interface Schuss { key: string; svg: () => string; r: number; k: number; dreh?: number; spur?: { farbe: string; l: number; b: number; o?: number }; /** Dreht sich in der Luft zur Flugbahn (Raketen). */ bahn?: boolean; feuer?: boolean; /** Bleibt aufrecht und wiegt sich nur (Wirbelstürme, Geister); schaut nach links, wenn es nach links fliegt. */ fest?: boolean }

/** Lichtgeschoss: farbige Hülle, heller Kern. */
const strahl = (l: number, b: number, huelle: string, kern = "#FFFFFF"): string => schein(0, 0, l * 1.1, huelle, 0.42)
  + `<path d="M${-l} 0Q${-l * 0.3} ${-b} ${l * 0.55} ${-b * 0.86}Q${l} ${-b * 0.4} ${l} 0Q${l} ${b * 0.4} ${l * 0.55} ${b * 0.86}Q${-l * 0.3} ${b} ${-l} 0Z" fill="${huelle}"/><path d="M${-l * 0.5} 0Q0 ${-b * 0.56} ${l * 0.6} ${-b * 0.44}Q${l * 0.84} 0 ${l * 0.6} ${b * 0.44}Q0 ${b * 0.56} ${-l * 0.5} 0Z" fill="${kern}"/>`;
const zelle = (r: number, huelle: string): string => schein(0, 0, r * 1.9, huelle, 0.5) + teil(kreis(0, 0, r), huelle, { s: r * 0.25, h: r * 0.2, k: 5 }) + `<circle cx="${r * 0.12}" cy="${-r * 0.1}" r="${r * 0.48}" fill="#fff" opacity=".92"/>`;

/** Torpedopfeil des U-Boots: runder Körper, Leitwerk, je Ausbau andere Spitze. */
function torpedo(l: Stufen, klein = false): string {
  const rumpf = l.C >= 5 ? "#24386E" : l.C >= 4 ? "#39455F" : "#8FA3BF", heck = l.C >= 5 ? "#FFC531" : l.C >= 4 ? "#4F9BFF" : l.B >= 2 ? "#FF8A2A" : "#E2413F", spitze = l.B >= 2 ? "#FF8A2A" : l.C >= 5 ? "#FFE27A" : "#E6ECF8";
  return (l.B >= 2 ? schein(34, 0, 26, "#FF8A2A", 0.55) : "") + teil("M-26-7L-46-20L-40 0L-46 20L-26 7Z", heck, { s: 3, h: 2, k: 5.5 })
    + (klein ? "" : teil("M-34-11H8C26-11 34-6 38 0C34 6 26 11 8 11H-34Z", rumpf, { ...kalt, s: 5, h: 3, k: 6, innen: strich("M-16-14V14", 4, KONTUR_KALT) })) + (klein ? glied("M-30 0H20", rumpf, 8, { ...kalt, k: 5 }) : "")
    + teil(klein ? "M16-9L42 0L16 9Z" : "M22-11L52 0L22 11Q30 0 22-11Z", spitze, { ...kalt, s: 3, h: 2, k: 5.5 })
    + (l.B >= 1 && !klein ? strich("M2-11L-8-22M14-10L4-21M2 11L-8 22M14 10L4 21", 7, KONTUR_KALT) + strich("M2-11L-8-22M14-10L4-21M2 11L-8 22M14 10L4 21", 2.5, "#E6ECF8") : "");
}

/** Kleine Rakete der Flieger und Werfer: schlanker Körper, Leitwerk, bunte Spitze. */
const kleinrakete = (rumpf: string, spitze: string): string => teil("M-22-8L-42-22L-36 0L-42 22L-22 8Z", spitze, { ...kalt, s: 3, h: 2, k: 5.5 }) + teil("M-32-12H16C32-12 42-6 48 0C42 6 32 12 16 12H-32Z", rumpf, { ...kalt, s: 6, h: 3, k: 6, innen: `<path d="M18-16H54V16H18Z" fill="${spitze}"/>` + strich("M-12-14V14", 5, spitze) });
/** Nagel mit flachem Kopf, Spitze nach rechts. */
const nagel = (farbe: string, k = 1): string => g(`scale(${k})`, teil("M-30-5H16L36 0L16 5H-30Z", farbe, { ...kalt, s: 3, h: 2, k: 5 / k }) + teil("M-38-14H-28V14H-38Z", farbe, { ...kalt, s: 3, h: 2, k: 5 / k }));
/** Leuchtspur-Kugel aus Maschinenwaffen. */
const patrone = (farbe: string, k = 1): string => g(`scale(${k})`, teil("M-20-8H6C18-8 26-3 28 0C26 3 18 8 6 8H-20Z", farbe, { ...kalt, s: 3, h: 3, k: 5 }));
const raketenschuss = (key: string, rumpf: string, spitze: string, k: number): Schuss => ({ key, svg: () => kleinrakete(rumpf, spitze), r: 58, k, feuer: true });
const pfeilschuss = (key: string, o: Parameters<typeof wurfpfeil>[0], k: number, spur: string, licht?: string): Schuss => ({ key, svg: () => (licht ? schein(18, 0, 38, licht, 0.5) : "") + wurfpfeil(o), r: 56, k, spur: { farbe: spur, l: 26, b: 4, o: 0.6 } });

const bauplan: Record<string, (l: Stufen, sorte: number) => Schuss> = {
  T14(l, sorte) {
    const { A, B, C } = l;
    if (sorte === SCHUSS.himmel) { const f = C >= 5 ? "#C77BFF" : "#A6F06A"; return { key: "t14g" + C, svg: () => geist(f), r: 78, k: C >= 5 ? 0.4 : 0.32, fest: true }; }
    if (sorte === SCHUSS.waffe2) return { key: "t14f", svg: () => g("rotate(-90)", feuerball(0.86)), r: 74, k: 0.42, spur: { farbe: "#FF9B3C", l: 34, b: 14 } };
    if (sorte === SCHUSS.waffe3 || sorte === SCHUSS.begleiter) { const h = sorte === SCHUSS.begleiter ? B >= 5 : B >= 4; return { key: `t14d${sorte}${h ? 1 : 0}`, svg: () => g("rotate(90) translate(0 -4)", flammenform(h ? "#FF3A1E" : "#FF7A1E", h ? "#FFF3C0" : "#FFD23C")) + schein(0, 0, 40, "#FF7A1E", 0.4), r: 56, k: h ? 0.36 : 0.29, spur: { farbe: "#FFB46A", l: 22, b: 9, o: 0.6 } }; }
    const f = A >= 5 ? "#9A4BFF" : A >= 4 ? "#4FB8FF" : C >= 5 ? "#A02BFF" : C >= 4 ? "#7BE33A" : C >= 3 ? "#FF7AF0" : B >= 3 ? "#FF7A1E" : C >= 1 ? "#8E3BFF" : "#E03BF0", r = A >= 5 ? 26 : A >= 3 ? 21 : A >= 2 || C >= 1 ? 18 : 15;
    return { key: `t14m${f}${r}`, svg: () => kugel(r, f, { zacken: A >= 3 ? 10 : 8 }) + (A >= 4 ? g("rotate(90) translate(0 4)", splitter("#DFF6FF", 1)) : C >= 4 ? g("scale(.4)", schaedel(1)) : ""), r: r * 2.7 + 6, k: 0.36, dreh: C >= 4 || A >= 4 ? undefined : 8, spur: { farbe: f, l: 26 + A * 4, b: 10, o: 0.7 } };
  },
  T16(l, sorte) {
    const { A, B, C } = l;
    if (sorte === SCHUSS.waffe3) return { key: "t16b" + (C >= 5 ? 5 : 3), svg: () => blendgranate(C >= 5 ? 1.2 : 1), r: 52, k: 0.3, dreh: 9 };
    const f = A >= 5 ? "#FFE27A" : A >= 2 ? "#DCE6F6" : B >= 5 ? "#E0393A" : B >= 4 ? "#B79BE8" : C >= 1 ? "#5FB8FF" : "#59627F", s = A >= 5 ? "#FFB52E" : B >= 5 ? "#FF3A3A" : C >= 1 && A < 2 ? "#3F8CFF" : undefined;
    return { key: `t16s${f}${s ? 1 : 0}`, svg: () => wurfstern(f, { schein: s, lang: A >= 2, kern: A >= 5 ? "#E0232B" : undefined }), r: s ? 72 : 56, k: A >= 5 ? 0.34 : 0.28, dreh: 24, spur: { farbe: A >= 5 ? "#FFE27A" : "#FFFFFF", l: 26, b: 7, o: 0.6 } };
  },
  T17(l, sorte) {
    const { A, B, C } = l;
    if (sorte === SCHUSS.waffe2) return { key: "t17g", svg: () => kolben("#FFC531", { form: "spitz", schein: "#FFC531", kork: "#FFC531" }), r: 72, k: 0.3, dreh: 10 };
    if (sorte === SCHUSS.waffe3) return { key: "t17r", svg: () => kolben("#FF4FC0", { schein: "#FF4FC0", k: 1.1, kork: "#FFC531" }), r: 76, k: 0.36, dreh: 9 };
    const f = A >= 5 ? "#8CF03C" : A >= 3 ? "#FF7A1E" : B >= 4 ? "#FF4FC0" : B >= 3 ? "#7A5BFF" : B === 2 ? "#5FC8F5" : B === 1 ? "#A03BE0" : "#E5312B";
    return { key: `t17k${f}${A >= 1 ? 1 : 0}`, svg: () => kolben(f, { schein: B >= 3 || A >= 4 ? f : undefined }), r: 66, k: A >= 1 ? 0.32 : 0.27, dreh: 11 };
  },
  T22(l, sorte) {
    const { A, B, C } = l;
    if (sorte === SCHUSS.waffe3) return { key: "t22w" + (A >= 5 ? 5 : 3), svg: () => (A >= 5 ? schein(0, 0, 76, "#C77BFF", 0.5) : "") + wirbel(1, A >= 5 ? "#C9A8FF" : "#E9E2FA", A >= 5 ? "#6B3AC9" : "#8E7BC9"), r: 80, k: A >= 5 ? 1.05 : 0.66, fest: true };
    if (sorte === SCHUSS.waffe4) return { key: "t22k" + (A >= 5 ? 5 : 4), svg: () => blitzball(30, A >= 5 ? "#9A4BFF" : "#E84BD8"), r: 76, k: A >= 5 ? 0.56 : 0.44, dreh: 5, spur: { farbe: "#F08BFF", l: 26, b: 16, o: 0.5 } };
    const f = C >= 5 ? "#FF3A1E" : C >= 3 ? "#C9302B" : B >= 5 ? "#4FA82E" : B >= 3 ? "#5B7A2A" : A >= 1 ? "#4A2A1A" : "#8A4A22";
    return { key: "t22d" + f, svg: () => (C >= 3 ? schein(8, 0, 46, "#FF5A2A", C >= 5 ? 0.6 : 0.4) : "") + dorn(f), r: 54, k: C >= 5 ? 0.36 : A >= 1 ? 0.31 : 0.26, spur: { farbe: C >= 3 ? "#FF9B6A" : "#FFFFFF", l: 16, b: 4, o: 0.5 } };
  },
  T23(l, sorte) {
    if (sorte !== SCHUSS.normal) return { key: "t23s", svg: () => schein(0, 0, 46, "#8FE3FF", 0.6) + teil(kreis(0, 0, 21), "#DFF6FF", { ...kalt, s: 6, h: 4, k: 5 }) + g("scale(.36)", schneestern(40)), r: 56, k: 0.36, dreh: 6, spur: { farbe: "#DFF6FF", l: 26, b: 9, o: 0.7 } };
    const st = l.B >= 5 ? 5 : l.B >= 3 ? 3 : l.B >= 2 ? 2 : l.B >= 1 ? 1 : 0, a = l.A >= 5 ? 5 : l.A >= 3 ? 3 : 0, c = l.C >= 3 ? 3 : 0;
    return { key: `t23d${st}${a}${c}`, svg: () => g("translate(-22 0)", dreizack({ A: a, B: st, C: c }, 0.92)), r: 136, k: st >= 5 ? 0.34 : st >= 3 ? 0.3 : 0.24, spur: { farbe: st >= 2 ? "#BFF0FF" : a ? "#D9B8FF" : "#FFFFFF", l: 34, b: 7, o: 0.6 } };
  },
  T07(l, sorte) {
    const { A, B, C } = l, s = Math.max(A, B, C), k = `${A >= 3 ? A : Math.min(A, 1)}${B >= 3 ? 3 : B}${C >= 3 ? 3 : C}`, f = B >= 2 ? "#FFE23C" : C >= 2 ? "#8FE3FF" : A >= 2 ? "#7FF0DC" : "#FFFFFF";
    if (sorte === SCHUSS.splitter) return { key: "t07s" + k, svg: () => windpfeil(l, 0.8), r: 66, k: 0.24, spur: { farbe: f, l: 20, b: 4, o: 0.6 } };
    return { key: "t07p" + k, svg: () => windpfeil(l), r: 78, k: 0.32 + (s >= 5 ? 0.06 : 0), spur: { farbe: f, l: 34, b: 6, o: s >= 3 ? 0.8 : 0.55 } };
  },
  T19() { return { key: "t19s", svg: () => teil("M-14-7L16 0L-14 7L-7 0Z", "#FFE27A", { ...kalt, s: 3, h: 2, k: 4.5 }), r: 26, k: 0.34, spur: { farbe: "#FFE9A8", l: 18, b: 4 } }; },
  T26(l, sorte) {
    if (sorte === SCHUSS.rakete) return raketenschuss("t26r" + l.A, l.A >= 5 ? "#33405F" : "#E6ECF8", l.A >= 5 ? "#FFC531" : "#E5312B", 0.26);
    if (sorte === SCHUSS.begleiter) return { key: "t26f" + l.A, svg: () => patrone(l.A >= 5 ? "#FFC531" : "#E6ECF8"), r: 34, k: 0.24, spur: { farbe: l.A >= 5 ? "#FFE27A" : "#FFFFFF", l: 22, b: 4 } };
    if (sorte === SCHUSS.waffe2) { const heiss = l.B >= 2; return { key: "t26t" + (l.B >= 5 ? 5 : heiss ? 2 : 1), svg: () => (heiss ? schein(0, 0, 36, "#FF6A1E", 0.6) : "") + teil(kreis(0, 0, 17), l.B >= 5 ? "#FFC531" : heiss ? "#FF6A3A" : "#B23BB4", { s: 6, h: 5, k: 5.5 }), r: 40, k: 0.24, spur: { farbe: heiss ? "#FFA25A" : "#E58AD0", l: 14, b: 6 } }; }
    if (sorte === SCHUSS.waffe3) return { key: "t26k" + l.B, svg: () => (l.B >= 5 ? schein(0, 0, 54, "#FFC531", 0.5) : "") + teil(kreis(0, 0, 25), l.B >= 5 ? "#26422F" : "#2B2D35", { ...kalt, s: 9, h: 7 }), r: 56, k: 0.3 + (l.B - 3) * 0.03, spur: { farbe: l.B >= 5 ? "#FFE27A" : "#C9CEDA", l: 26, b: 12, o: 0.65 } };
    if (l.A >= 3) return { key: "t26g" + (l.A >= 5 ? 5 : 3), svg: () => patrone(l.A >= 5 ? "#FFC531" : "#E6ECF8", 1.15), r: 38, k: 0.28, spur: { farbe: l.A >= 5 ? "#FFE27A" : "#FFFFFF", l: 26, b: 5 } };
    return pfeilschuss("t26w" + (l.A >= 1 ? 1 : 0) + (l.C >= 3 ? 1 : 0), { flosse: l.C >= 3 ? "#FFC531" : l.A >= 1 ? "#4F9BFF" : "#33405C", spitze: "#DCE6F6", rumpf: "#8A5630" }, 0.36, "#FFFFFF");
  },
  T10(l, sorte) {
    const ab = (key: string, svg: () => string, r: number, k: number): Schuss => ({ key, svg, r, k, bahn: true });
    if (sorte === SCHUSS.rakete) return raketenschuss("t10r" + l.A, l.A >= 5 ? "#F6EFD8" : "#E6ECF8", l.A >= 5 ? "#E5312B" : "#5FA62C", l.A >= 4 ? 0.32 : 0.28);
    if (sorte === SCHUSS.waffe3) return ab("t10a", () => ananas(), 76, 0.22);
    if (sorte === SCHUSS.waffe4) return ab("t10b" + l.B, () => fliegerbombe(l.B >= 5 ? "#8E1F2B" : l.B >= 4 ? "#5B6B4A" : "#59627F", l.B >= 5 ? "#FFC531" : "#E5312B"), 66, l.B >= 5 ? 0.32 : 0.25);
    if (sorte === SCHUSS.waffe2) return ab("t10g" + l.C, () => fliegerbombe(l.C >= 5 ? "#C5CFE2" : "#4FA82E", l.C >= 5 ? "#3E6EA8" : "#2E5E16"), 66, l.C >= 5 ? 0.3 : 0.25);
    if (l.A >= 5) return pfeilschuss("t10A5", { flosse: "#E5312B", spitze: "#FFE27A", rumpf: "#7A1424" }, 0.34, "#FF9B6A", "#FF7A1E");
    if (l.A >= 4) return pfeilschuss("t10A4", { flosse: "#E5312B", spitze: "#E6ECF8", rumpf: "#2B2F3D" }, 0.32, "#FFB4AA");
    if (l.C >= 5) return { key: "t10C5", svg: () => patrone("#FFC531", 1.2), r: 40, k: 0.3, spur: { farbe: "#FFE9A8", l: 30, b: 5 } };
    if (l.C >= 3) return pfeilschuss("t10C" + l.C, { flosse: l.C >= 4 ? "#E5312B" : "#4F9BFF", spitze: "#FFE27A", rumpf: l.C >= 4 ? "#2B2F3D" : "#2F5FA8" }, 0.31, l.C >= 4 ? "#FFB4AA" : "#BFE0FF", l.C >= 4 ? "#FF4A3C" : "#5FC8F5");
    return pfeilschuss("t10w" + (l.C >= 1 ? 1 : 0), { flosse: l.C >= 1 ? "#E5312B" : "#4C9A2A", spitze: l.C >= 1 ? "#FFFFFF" : "#DCE6F6" }, 0.3, "#FFFFFF");
  },
  T08(l, sorte) {
    if (sorte === SCHUSS.rakete) return raketenschuss("t08r" + (l.C >= 5 ? "c" : l.A), l.A >= 5 ? "#F6EFD8" : "#8E99A8", l.A >= 5 || l.C >= 5 ? "#FFC531" : "#E5312B", 0.27);
    if (sorte === SCHUSS.begleiter) { const m = l.B >= 5, f = m ? "#FFD23C" : l.C >= 5 ? "#FFC531" : "#9FDFFF"; return { key: `t08b${m ? "m" : l.C}`, svg: () => patrone(f, m ? 0.9 : 1), r: 34, k: m ? 0.3 : 0.24, spur: { farbe: f, l: m ? 34 : 22, b: 4 } }; }
    if (l.A >= 5) return { key: "t08A5", svg: () => strahl(52, 16, "#FFB01E", "#FFFBE0"), r: 68, k: 0.32, spur: { farbe: "#FFE27A", l: 34, b: 7 } };
    if (l.A >= 4) return { key: "t08A4", svg: () => patrone("#FF8A5A", 1.05), r: 36, k: 0.29, spur: { farbe: "#FFB48A", l: 28, b: 5 } };
    if (l.C >= 4) return { key: "t08C" + l.C, svg: () => patrone(l.C >= 5 ? "#FFC531" : "#9FDFFF", 1.1), r: 38, k: 0.29, spur: { farbe: l.C >= 5 ? "#FFE27A" : "#CFF0FF", l: 28, b: 5 } };
    return pfeilschuss(`t08w${l.C >= 1 ? 1 : 0}${l.B >= 4 ? 4 : l.A >= 3 ? 3 : 0}`, { flosse: l.B >= 4 ? "#F2C230" : l.A >= 3 ? "#E8892A" : "#2EA43E", spitze: l.C >= 1 ? "#FFFFFF" : "#DCE6F6" }, 0.3, "#FFFFFF");
  },
  T13(l) {
    const st = Math.max(l.A, l.B, l.C) >= 3 ? (l.A >= 3 ? "A" + l.A : l.B >= 3 ? "B" + l.B : "C" + l.C) : "";
    const [f, b, k] = l.A >= 3 ? [["#F6C82E", "#59B02E", 0.36], ["#F6C82E", "#59B02E", 0.46], ["#3A3340", "#FF7A1E", 0.56]][l.A - 3] as [string, string, number] : l.B >= 3 ? [["#7B8496", "#FFC531", 0.32], ["#F6C82E", "#59627F", 0.3], ["#B4442A", "#FFC531", 0.32]][l.B - 3] as [string, string, number] : l.C >= 3 ? [["#59A85A", "#FFF3C0", 0.32], ["#7B8A96", "#FF7A35", 0.33], ["#A8331C", "#FFC531", 0.36]][l.C - 3] as [string, string, number] : [l.C >= 2 ? "#C4442A" : "#79C02E", "#F6C82E", l.A >= 1 ? 0.32 : 0.28];
    const heiss = l.C === 2 || l.C >= 4 || l.A >= 5;
    return { key: `t13${st || "w" + (l.A ? 1 : 0) + (l.C >= 2 ? 1 : 0)}`, svg: () => (heiss ? schein(0, 0, 60, "#FF7A1E", 0.5) : "") + granate(f, b), r: 64, k, bahn: true, feuer: heiss };
  },
  T11(l, sorte) {
    if (sorte === SCHUSS.rakete || l.B >= 3) { const st = Math.max(3, l.B); return raketenschuss("t11r" + st + (sorte === SCHUSS.rakete ? "s" : ""), st >= 5 ? "#5B2A8E" : "#E6ECF8", st >= 5 ? "#8CF03C" : st >= 4 ? "#A24BFF" : "#4FA82E", st >= 5 ? (sorte === SCHUSS.rakete ? 0.36 : 0.46) : 0.28); }
    if (l.A >= 3) return { key: "t11l", svg: () => strahl(56, 12, "#FF3A2F", "#FFE3DC"), r: 70, k: 0.34, spur: { farbe: "#FF7A6A", l: 34, b: 6 } };
    if (l.C >= 3) return { key: "t11k" + l.C, svg: () => (l.C >= 5 ? schein(0, 0, 38, "#5FC8F5", 0.6) : "") + teil(kreis(0, 0, l.C >= 5 ? 17 : 14), l.C >= 4 ? "#DCE6F6" : "#8E99A8", { ...kalt, s: 5, h: 4, k: 5 }), r: 40, k: l.C >= 5 ? 0.3 : 0.26, spur: { farbe: l.C >= 4 ? "#9FDFFF" : "#FFE9A8", l: 22, b: 7 } };
    return pfeilschuss(`t11w${l.A >= 2 ? 1 : 0}${l.C >= 2 ? 1 : 0}`, { flosse: l.C >= 2 ? "#4F9BFF" : "#5FA62C", spitze: l.A >= 2 ? "#FF6A5A" : "#DCE6F6" }, l.C >= 2 ? 0.34 : 0.28, l.A >= 2 ? "#FF9B8E" : "#FFFFFF", l.A >= 2 ? "#FF4A3C" : undefined);
  },
  T01(l, sorte) {
    if (sorte === SCHUSS.super) return { key: "t01s", svg: () => wurfpfeil({ flosse: "#3F8CFF", spitze: "#F1F6FF", rumpf: "#2E4A8C" }), r: 56, k: 0.26, spur: { farbe: "#8EC1FF", l: 22, b: 4 } };
    if (sorte === SCHUSS.plasma) return { key: "t01p", svg: () => strahl(44, 17, "#E24BE0", "#FFE3FD"), r: 62, k: 0.32, spur: { farbe: "#F08BF0", l: 26, b: 6 } };
    if (sorte === SCHUSS.kugel) return { key: "t01k", svg: () => stachelkugel(20, 5), r: 40, k: 0.32, dreh: 14, spur: { farbe: "#FFB46A", l: 16, b: 5 } };
    if (l.A >= 3) { const r = [27, 34, 43][l.A - 3]; return { key: "t01A" + l.A, svg: () => (l.A >= 5 ? schein(0, 0, 62, "#FF8A1E", 0.4) : "") + stachelkugel(r, l.A), r: r * 1.75 + 4, k: 0.34, dreh: 9, spur: { farbe: l.A >= 5 ? "#FFB46A" : "#E9DCC0", l: 22 + l.A * 2, b: r * 0.4 } }; }
    if (l.C >= 3) return { key: "t01C" + l.C, svg: () => (l.C >= 5 ? schein(20, 0, 46, "#FFD75A", 0.5) : "") + bolzenform(l.C), r: 74, k: 0.33 + (l.C - 3) * 0.02, spur: { farbe: l.C >= 5 ? "#FFE28A" : l.C >= 4 ? "#CF9BFF" : "#FFFFFF", l: 30 + l.C * 4, b: 4 } };
    const f = pfeilfarben(l);
    return { key: `t01w${l.B >= 5 ? 5 : l.B >= 4 ? 4 : l.B >= 3 ? 3 : 0}${l.A ? 1 : 0}`, svg: () => (l.B >= 5 ? schein(20, 0, 40, "#FF5CF0", 0.5) : "") + wurfpfeil(f), r: 56, k: 0.36, spur: { farbe: l.B >= 5 ? "#F5A3F2" : "#FFFFFF", l: l.B >= 1 ? 26 : 16, b: 4, o: 0.55 } };
  },
  T04(l) {
    const gold = Math.max(l.A, l.B, l.C) >= 5;
    return { key: "t04k" + (gold ? 5 : 0), svg: () => (gold ? schein(0, 0, 50, "#FFD75A", 0.5) : "") + knochen(1, gold ? "#FFD75A" : "#F6EBD0"), r: 58, k: 0.3, dreh: 15, spur: { farbe: "#FFFFFF", l: 16, b: 6, o: 0.5 } };
  },
  T05(l, sorte) {
    if (sorte === SCHUSS.rakete) return { key: "t05r", svg: () => schein(0, 0, 40, "#FF7A1E", 0.5) + kleinbombe(22, "#7A1E1A"), r: 44, k: 0.36, dreh: 8, spur: { farbe: "#FFB46A", l: 20, b: 9 } };
    if (sorte === SCHUSS.kugel) return { key: "t05f", svg: () => schein(0, 0, 40, "#7FD6FF", 0.6) + g("scale(.62)", schneestern()) , r: 46, k: 0.4, dreh: 7, spur: { farbe: "#CFF3FF", l: 22, b: 9 } };
    if (sorte === SCHUSS.plasma) { const f = l.A >= 5 ? "#5FE03A" : "#FF4FD0"; return { key: "t05p" + f, svg: () => strahl(40, 15, f), r: 58, k: l.A >= 5 ? 0.42 : 0.32, spur: { farbe: f, l: 26, b: 8 } }; }
    if (sorte === SCHUSS.begleiter) { const gross = l.A >= 4; return { key: "t05b" + (gross ? 1 : 0), svg: () => nagel(gross ? "#59627F" : "#DCE4F2", gross ? 1.5 : 0.95), r: 62, k: 0.28, spur: { farbe: "#FFFFFF", l: 18, b: 4, o: 0.55 } }; }
    const f = l.C >= 5 ? "#7CFF6B" : l.B >= 5 ? "#5FD3FF" : l.C >= 2 ? "#FF6A4A" : "#DCE4F2", glut = l.C >= 2 || l.B >= 5, dick = l.C >= 1 ? 1.25 : 1;
    return { key: `t05n${f}${dick}`, svg: () => (glut ? schein(12, 0, 38, f, 0.55) : "") + nagel(f, dick), r: 60, k: 0.3, spur: { farbe: glut ? f : "#FFFFFF", l: 20, b: 5, o: 0.6 } };
  },
  T09(l, sorte) {
    if (sorte === SCHUSS.waffe3) return { key: "t09g", svg: () => schein(0, 0, 92, "#FF7A1E", 0.7) + teil(kreis(0, 0, 50), "#D9380F", { s: 12, h: 7, innen: strich("M-40-14L-8 0L-20 34M10-44L4-10L40 6M2 48L14 20", 9, "#FFD23C") + strich("M-40-14L-8 0L-20 34M10-44L4-10L40 6M2 48L14 20", 3.5, "#FFFBE0") }), r: 96, k: 0.6, dreh: 6, spur: { farbe: "#FF9B3C", l: 60, b: 40 } };
    return { key: "t09s", svg: () => teil(platte(-22, -20, 44, 40, 5), "#8B9BB5", { ...kalt, s: 7, h: 5, innen: strich("M-22-6L4 4L-6 22M8-20L22 2", 5, "#59627F") }) + teil(kreis(14, -12, 11), "#FFC531", { ...kalt, s: 3, h: 2, k: 5 }) + teil("M-26 6L-38 16L-20 24L-14 10Z", "#E2413F", { ...kalt, s: 3, h: 2, k: 5 }), r: 48, k: 0.34, dreh: 13, spur: { farbe: "#C9D2E4", l: 22, b: 10, o: 0.55 } };
  },
  T25() { return { key: "t25b", svg: () => schein(40, 0, 60, "#FFD75A", 0.5) + ballistabolzen(), r: 120, k: 0.36, spur: { farbe: "#FFE27A", l: 46, b: 9 } }; },
  T06(l) {
    if (l.A >= 5) return { key: "t06A5", svg: () => strahl(66, 25, "#FF7A1E", "#FFF3C0"), r: 82, k: 0.42, spur: { farbe: "#FF9B3C", l: 44, b: 11 } };
    if (l.A >= 4) return { key: "t06A4", svg: () => strahl(62, 21, "#FFC02E", "#FFFBE0"), r: 78, k: 0.38, spur: { farbe: "#FFE27A", l: 38, b: 9 } };
    if (l.A >= 3) return { key: "t06A3", svg: () => strahl(54, 15, "#FFC02E", "#FFFBE0"), r: 68, k: 0.34, spur: { farbe: "#FFE27A", l: 28, b: 6 } };
    if (l.A >= 2) return { key: "t06A2", svg: () => strahl(46, 18, "#C04BFF", "#FFE9FF"), r: 60, k: 0.31, spur: { farbe: "#D99BFF", l: 24, b: 6 } };
    if (l.A >= 1) return { key: "t06A1", svg: () => strahl(52, 10, "#FF2F2F", "#FFE3DC"), r: 64, k: 0.3, spur: { farbe: "#FF7A6A", l: 22, b: 4 } };
    if (l.B >= 3) { const f = l.B >= 5 ? "#FF4A32" : l.B >= 4 ? "#7DEB3C" : "#A86BFF"; return { key: "t06B" + l.B, svg: () => (l.B >= 4 ? strahl(44, 21, f) : zelle(20, f)), r: 58, k: l.B >= 4 ? 0.36 : 0.3, spur: { farbe: f, l: 24, b: 6 } }; }
    if (l.C >= 3) return { key: "t06C" + l.C, svg: () => (l.C >= 5 ? schein(0, 0, 52, "#C04BFF", 0.5) : "") + klinge(l.C, 1), r: 56, k: 0.32 + (l.C - 3) * 0.03, dreh: 26, spur: { farbe: l.C >= 5 ? "#C77BFF" : l.C >= 4 ? "#E6ECFF" : "#7C84A6", l: 24, b: 7 } };
    return { key: "t06w", svg: () => wurfpfeil({ flosse: "#E2413F", spitze: "#F1F6FF", rumpf: "#2E4A8C" }), r: 56, k: 0.26, spur: { farbe: "#FFFFFF", l: 24, b: 4, o: 0.5 } };
  },
  T27(l, sorte) {
    if (sorte === SCHUSS.rakete) return { key: "t27r" + l.B, svg: () => rakete(1, l.B >= 5 ? "#6B4A66" : "#EEF2FB", l.B >= 5 ? "#FF5B3C" : "#E2413F"), r: 88, k: l.B >= 5 ? 0.32 : l.B >= 4 ? 0.34 : 0.27, bahn: true, feuer: true };
    if (sorte === SCHUSS.splitter) return { key: "t27s", svg: () => torpedo({ A: 0, B: 0, C: l.C }, true), r: 54, k: 0.22, spur: { farbe: "#FFFFFF", l: 12, b: 3, o: 0.5 } };
    const b = Math.min(2, l.B), c = l.C >= 5 ? 5 : l.C >= 4 ? 4 : 0;
    return { key: `t27w${b}${c}`, svg: () => torpedo({ A: 0, B: b, C: c }), r: 60, k: 0.32, spur: { farbe: b >= 2 ? "#FFC08A" : "#D7F2FF", l: 20, b: 5 } };
  },
  T03(l) {
    if (l.A >= 3) return { key: "t03g" + l.A, svg: () => gleve(l.A), r: 62, k: [0.25, 0.28, 0.32][l.A - 3], dreh: 22, spur: { farbe: l.A >= 5 ? "#FFE27A" : l.A >= 4 ? "#FFF3C8" : "#FFD08A", l: 26, b: 8 } };
    if (l.C >= 3) return { key: "t03k" + l.C, svg: () => bumerang(l.C >= 5 ? "#3A3340" : l.C >= 4 ? "#8B94A8" : "#D9302B", { streifen: l.C >= 5 ? "#FF8A1E" : "#FFD23C", kalt: l.C >= 4, kante: l.C >= 5 ? "#FFE27A" : undefined }), r: 60, k: [0.4, 0.45, 0.52][l.C - 3], dreh: 17, spur: { farbe: l.C >= 5 ? "#FF9B3C" : "#FFFFFF", l: 26, b: 12, o: 0.6 } };
    if (l.B >= 3) return { key: "t03b" + l.B, svg: () => (l.B >= 5 ? schein(0, 0, 58, "#6BFF5A", 0.5) : "") + bumerang(l.B >= 5 ? "#2C3B46" : "#59627F", { streifen: "#6BFF5A", kalt: true }), r: 60, k: 0.32, dreh: 26, spur: { farbe: "#9DFF8E", l: 24, b: 9 } };
    if (l.A >= 2) return { key: "t03g2", svg: () => gleve(3), r: 58, k: 0.24, dreh: 20, spur: { farbe: "#FFE0A8", l: 18, b: 7, o: 0.6 } };
    return { key: "t03w" + (l.C >= 2 ? 1 : 0), svg: () => bumerang("#A65A24", { glut: l.C >= 2 }), r: 62, k: l.C >= 1 ? 0.33 : 0.28, dreh: 16, spur: { farbe: bumerangfarbe(l), l: 18, b: 7, o: 0.6 } };
  },
  T02(l, sorte) {
    if (sorte === SCHUSS.himmel) return { key: "t02m", svg: () => schein(0, 0, 120, "#FF7A1E", 0.6) + g("translate(-62 0) rotate(-90) scale(1.3)", flammenform()) + teil("M-34-26C-22-46 8-50 30-34C50-20 54 10 38 30C20 48-14 48-32 30C-48 14-46-10-34-26Z", "#6B3A2A", { s: 9, h: 5, innen: strich("M-20-8L2 4L-6 26M10-30L20-8L38-4", 7, "#FFB52E") }), r: 124, k: 0.46, spur: { farbe: "#FF8A1E", l: 90, b: 40, o: 0.9 } };
    if (l.B >= 3) return { key: "t02b" + l.B, svg: () => blatt(l.B), r: 58, k: [0.27, 0.3, 0.36][l.B - 3], dreh: 24, spur: { farbe: l.B >= 5 ? "#FFE27A" : "#FFFFFF", l: 18, b: 8, o: 0.6 } };
    const heiss = l.A >= 3, farbe = heiss ? "#FF8A2A" : l.C >= 5 ? "#C77BFF" : l.C >= 3 ? "#D9A8FF" : "#DCE6F6";
    return { key: `t02w${heiss ? 1 : 0}${l.C >= 5 ? 5 : l.C >= 3 ? 3 : 0}`, svg: () => (heiss ? schein(0, 0, 40, "#FF7A1E", 0.55) : "") + reissnagel(farbe, heiss ? "#FFD23C" : farbe, 1.2), r: 52, k: 0.3, spur: { farbe: heiss ? "#FFB46A" : "#FFFFFF", l: 14, b: 4, o: 0.6 } };
  },
  T15(l, sorte) {
    if (sorte === SCHUSS.splitter) { const f = l.A >= 5 ? "#C9A8FF" : l.A >= 4 ? "#7FD0FF" : "#A8E8FF"; return { key: "t15s" + l.A, svg: () => g("rotate(90) translate(0 26)", kristall(56, 13, f)), r: 40, k: 0.3, spur: { farbe: "#DDF6FF", l: 14, b: 5 } }; }
    const st = Math.max(3, l.C);
    return { key: "t15c" + st, svg: () => schein(0, 0, 58, "#8FE3FF", 0.6) + (st >= 4 ? g("rotate(90) translate(0 34)", g("translate(-14 6)", kristall(48, 11, "#8FDDF7")) + g("translate(14 6)", kristall(48, 11, "#8FDDF7")) + kristall(st >= 5 ? 92 : 76, 17, st >= 5 ? "#D8F6FF" : "#A8E8FF")) : teil(kreis(0, 0, 27), "#D8F6FF", { ...kalt, s: 8, h: 6, innen: strich("M-12-6L8 8M-10 10L10-10", 4, "#7FC8EE") })), r: 66, k: st >= 5 ? 0.42 : 0.34, dreh: st >= 4 ? undefined : 9, spur: { farbe: "#BDEBFF", l: 26, b: 12 } };
  },
  T18(l) {
    const f = kleberfarbe(l), dick = l.C >= 5 ? 1.3 : l.B >= 1 ? 1.15 : 1;
    return { key: `t18${f}${dick}`, svg: () => (l.A >= 3 || l.C >= 3 ? schein(0, 0, 44, f, 0.45) : "") + klecks(f, 21), r: 54, k: 0.32 * dick, spur: { farbe: f, l: 20, b: 8, o: 0.7 } };
  },
  T20(l, sorte) {
    if (sorte === SCHUSS.waffe2) { const st = l.C, f = st >= 5 ? "#FF9B3C" : st >= 4 ? "#FF6A2A" : "#FFE27A"; return { key: "t20s" + st, svg: () => schein(0, 0, 34, f, 0.6) + teil(kreis(0, 0, st >= 5 ? 15 : 11), st >= 4 ? "#FFD23C" : "#E6ECF8", { s: 4, h: 3, k: 5 }), r: 40, k: 0.3, spur: { farbe: f, l: 20, b: 6 } }; }
    const st = l.A, f = st >= 5 ? "#FF7A1E" : st >= 3 ? "#FFC531" : l.C >= 5 ? "#C98BFF" : "#FFF3C0";
    return { key: `t20k${st >= 5 ? 5 : st >= 3 ? 3 : 0}${l.C >= 5 ? 5 : 0}`, svg: () => (st >= 5 ? schein(0, 0, 40, "#FF7A1E", 0.6) : "") + teil("M-20-10H4C18-9 26-4 28 0C26 4 18 9 4 10H-20Z", st >= 5 ? "#FFB52E" : "#E8B64A", { s: 4, h: 3, k: 5, innen: strich("M-8-12V12", 5, "#B8791A") }), r: 44, k: st >= 3 ? 0.3 : 0.26, spur: { farbe: f, l: st >= 5 ? 40 : 30, b: st >= 5 ? 9 : 6 } };
  },
  T21(l, sorte) {
    if (sorte === SCHUSS.splitter && l.C >= 3) return { key: "t21k" + (l.C >= 5 ? 5 : 3), svg: () => kleinbombe(17, l.C >= 5 ? "#8E1F22" : "#3A4058"), r: 34, k: 0.36, dreh: 7 };
    if (sorte === SCHUSS.splitter) return { key: "t21s", svg: () => teil("M-16-6L18 0L-16 8L-8 1Z", "#DCE6F6", { ...kalt, s: 3, h: 2, k: 4.5 }), r: 28, k: 0.32, spur: { farbe: "#FFFFFF", l: 12, b: 4, o: 0.6 } };
    if (l.B >= 2) return { key: "t21r" + l.B, svg: () => bombrakete(l.B), r: 92, k: [0.24, 0.29, 0.32, 0.38][l.B - 2], feuer: true };
    const r = l.A >= 5 ? 40 : l.A >= 4 ? 37 : l.A >= 3 ? 34 : l.A >= 1 ? 28 : 24, c = l.A >= 5 ? "#5B2A8E" : l.A >= 4 ? "#8E1F22" : l.C >= 5 ? "#8E1F22" : "#3A4058";
    return { key: `t21b${r}${c}${l.C >= 3 ? 1 : 0}`, svg: () => (l.A >= 5 ? schein(0, 0, 66, "#C77BFF", 0.45) : "") + bombe(r, c, { band: l.A >= 5 ? "#FFC531" : l.A >= 4 ? "#FFC531" : l.C >= 3 ? "#FF8A1E" : undefined }), r: r * 1.9, k: 0.34, dreh: 5, spur: { farbe: "#C9CEDA", l: 22, b: r * 0.4, o: 0.6 } };
  },
};
/** Geschoss eines umgestellten Turms, sonst null. */
/** Laser eines Monsters: gleich, wer sich verwandelt hat. */
const monsterlaser: Schuss = { key: "monster", svg: () => strahl(46, 18, "#5FE02E", "#F2FFD0"), r: 64, k: 0.34, spur: { farbe: "#A6F06A", l: 28, b: 11, o: 0.7 } };
export function schuss(id: string, l: Stufen, sorte: number): Schuss | null { return sorte === SCHUSS.monster ? monsterlaser : (bauplan[id]?.(l, sorte) ?? null); }

// ---------- Nagelhaufen auf dem Weg ----------

/** Ausbau, dessen Farben zu einer Haufen-Art gehören (HAUFEN in entities.ts). */
const HAUFEN_STUFEN: Stufen[] = [{ A: 0, B: 0, C: 0 }, { A: 2, B: 0, C: 0 }, { A: 3, B: 0, C: 0 }, { A: 4, B: 0, C: 0 }, { A: 5, B: 0, C: 0 }, { A: 0, B: 0, C: 3 }, { A: 0, B: 0, C: 4 }, { A: 0, B: 0, C: 5 }, { A: 0, B: 3, C: 0 }, { A: 0, B: 4, C: 0 }, { A: 0, B: 5, C: 0 }];
/** Plätze der Nägel im Haufen, von hinten nach vorn: x, y, Neigung, Größe. */
const PLATZ: [number, number, number, number][] = [[-22, -8, -20, 0.95], [22, -8, 20, 0.95], [0, -14, 0, 1.1], [-38, 10, -36, 0.86], [38, 10, 36, 0.86], [-14, 14, -14, 1], [16, 14, 14, 1], [1, 22, 2, 0.94]];
/** Nagel im Haufen: klein auf dem Weg zu sehen, darum helle Lichtseite und dünne Kontur. */
const wegnagel = (h: number, farbe: string, b: number): string => {
  const d = `M${-b} 3Q${-b * 0.55} ${-h * 0.5} 0 ${-h}Q${b * 0.55} ${-h * 0.5} ${b} 3Q0 ${b * 0.7} ${-b} 3Z`;
  return `<path d="${d}" fill="${farbe}"/><path d="M0 ${-h}Q${b * 0.55} ${-h * 0.5} ${b} 3Q${b * 0.4} ${b * 0.55} ${b * 0.15} ${b * 0.5}Z" fill="${dunkler(farbe, 0.28)}"/><path d="M${-b * 0.5} ${-1}Q${-b * 0.3} ${-h * 0.42} ${-b * 0.05} ${-h * 0.72}" fill="none" stroke="${heller(farbe, 0.7)}" stroke-width="${b * 0.34}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${KONTUR_KALT}" stroke-width="3.6"/>`;
};
/** Vier Füllstände: 3 (voll) bis 0 (fast leer). */
export const HAUFEN_VOLL = 3;
export function haufenbild(art: number, voll: number): Schuss {
  const l = HAUFEN_STUFEN[art] ?? HAUFEN_STUFEN[0], n = [2, 4, 6, 8][voll];
  if (l.A >= 3) {
    const r = l.A >= 5 ? 33 : 24, plaetze = l.A >= 5 ? [[0, 0]] : [[-24, 4], [24, 6], [0, -14]].slice(0, Math.max(1, Math.ceil((n / 10) * 3)));
    return { key: `haufen${art}.${voll}`, r: 66, k: 0.32, svg: () => (l.A >= 4 ? schein(0, 0, 62, "#FF6A2A", 0.35) : "") + `<ellipse cy="${r * 0.9}" rx="${l.A >= 5 ? 40 : 46}" ry="13" fill="#1A1208" opacity=".3"/>` + plaetze.map(([x, y]) => g(`translate(${x} ${y})`, nagelball(l.A >= 5 ? r : r * 0.82, l.A))).join("") };
  }
  const messer = l.B >= 3, farbe = messer ? (l.B >= 5 ? "#FFE27A" : l.B >= 4 ? "#8FE3FF" : "#DCE6F6") : l.A >= 2 ? "#FF7A35" : l.C >= 3 ? nagelfarbe(l) : "#B9C5DA", gross = l.C >= 5 ? 1.24 : l.C >= 4 ? 1.12 : 1;
  const zacke = (h: number) => (messer ? teil(`M-11 2L-14 ${-h * 0.62}L4 ${-h}L11 2Z`, farbe, { ...kalt, s: 4, h: 2, k: 3.8, innen: strich(`M-6-2L0 ${-h * 0.8}`, 3, "#fff", 0.8) }) : wegnagel(h, farbe, l.C >= 4 ? 13 : 11.5));
  const plaetze = PLATZ.slice(0, n).sort((a, b) => a[1] - b[1]);
  return { key: `haufen${art}.${voll}`, r: 66, k: 0.32 * gross, svg: () => (l.A >= 2 ? schein(0, 0, 58, "#FF6A2A", 0.3) : l.C >= 5 ? schein(0, 0, 58, "#FFD75A", 0.35) : "") + `<ellipse cy="18" rx="50" ry="16" fill="#1A1208" opacity=".26"/>` + plaetze.map(([x, y, d, k]) => g(`translate(${x} ${y + 8}) rotate(${d}) scale(${k})`, zacke(46))).join("") };
}

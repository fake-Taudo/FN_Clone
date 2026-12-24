// Geschosse der Turm-Figuren: je Turm, Ausbau und Sorte ein eigenes Bild (Spitze nach rechts, Mitte bei 0,0) samt Schweif.
import { SCHUSS } from "@sim/optik";
import { nagelball, nagelfarbe } from "./t12";
import { bolzenform, pfeilfarben, stachelkugel } from "./t01";
import { klinge } from "./t06";
import { rakete } from "./t27";
import { bumerang, bumerangfarbe, gleve } from "./t03";
import { blatt, reissnagel } from "./t02";
import { kristall } from "./t15";
import { kleberfarbe, klecks } from "./t18";
import { bombe, bombrakete, kleinbombe } from "./t21";
import { flammenform } from "../symboleUpgrades";
import { KONTUR_KALT, dunkler, g, glied, heller, kalt, kreis, schein, strich, teil, wurfpfeil, type Stufen } from "./bau";

/** `r`: halbe Kantenlänge des Bilds in Zeichen-Einheiten, `k`: Weltpunkte je Einheit, `dreh`: Umdrehungen in rad/s. */
export interface Schuss { key: string; svg: () => string; r: number; k: number; dreh?: number; spur?: { farbe: string; l: number; b: number; o?: number }; /** Dreht sich in der Luft zur Flugbahn (Raketen). */ bahn?: boolean; feuer?: boolean }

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

const bauplan: Record<string, (l: Stufen, sorte: number) => Schuss> = {
  T01(l, sorte) {
    if (sorte === SCHUSS.super) return { key: "t01s", svg: () => wurfpfeil({ flosse: "#3F8CFF", spitze: "#F1F6FF", rumpf: "#2E4A8C" }), r: 56, k: 0.26, spur: { farbe: "#8EC1FF", l: 22, b: 4 } };
    if (sorte === SCHUSS.plasma) return { key: "t01p", svg: () => strahl(44, 17, "#E24BE0", "#FFE3FD"), r: 62, k: 0.32, spur: { farbe: "#F08BF0", l: 26, b: 6 } };
    if (sorte === SCHUSS.kugel) return { key: "t01k", svg: () => stachelkugel(20, 5), r: 40, k: 0.32, dreh: 14, spur: { farbe: "#FFB46A", l: 16, b: 5 } };
    if (l.A >= 3) { const r = [27, 34, 43][l.A - 3]; return { key: "t01A" + l.A, svg: () => (l.A >= 5 ? schein(0, 0, 62, "#FF8A1E", 0.4) : "") + stachelkugel(r, l.A), r: r * 1.75 + 4, k: 0.34, dreh: 9, spur: { farbe: l.A >= 5 ? "#FFB46A" : "#E9DCC0", l: 22 + l.A * 2, b: r * 0.4 } }; }
    if (l.C >= 3) return { key: "t01C" + l.C, svg: () => (l.C >= 5 ? schein(20, 0, 46, "#FFD75A", 0.5) : "") + bolzenform(l.C), r: 74, k: 0.33 + (l.C - 3) * 0.02, spur: { farbe: l.C >= 5 ? "#FFE28A" : l.C >= 4 ? "#CF9BFF" : "#FFFFFF", l: 30 + l.C * 4, b: 4 } };
    const f = pfeilfarben(l);
    return { key: `t01w${l.B >= 5 ? 5 : l.B >= 4 ? 4 : l.B >= 3 ? 3 : 0}${l.A ? 1 : 0}`, svg: () => (l.B >= 5 ? schein(20, 0, 40, "#FF5CF0", 0.5) : "") + wurfpfeil(f), r: 56, k: 0.36, spur: { farbe: l.B >= 5 ? "#F5A3F2" : "#FFFFFF", l: l.B >= 1 ? 26 : 16, b: 4, o: 0.55 } };
  },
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
export function schuss(id: string, l: Stufen, sorte: number): Schuss | null { return bauplan[id]?.(l, sorte) ?? null; }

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

// T12 Nagelfabrik: weiße Kuppel auf vier Füßen, wirft Nagelhaufen auf den Weg. Oben Kugeln und Minen, Mitte Zahnräder
// und Turbine, unten haltbare Nägel.
import { glanz, zahnkranz } from "../stil";
import { zacken } from "../symboleUpgrades";
import {
  KONTUR_KALT, STAHL, dunkler, g, kalt, klemm, kreis, schein, stoss, strich, teil, weich,
  type Blitz, type Figur, type Stufen, type Teil,
} from "./bau";

/** Ein Nagel, Spitze oben, Fuß bei (0,0). */
export const nagel = (h: number, farbe: string, b = 9): string => teil(`M${-b} 0Q${-b * 0.5} ${-h * 0.5} 0 ${-h}Q${b * 0.5} ${-h * 0.5} ${b} 0Z`, farbe, { ...kalt, s: b * 0.5, h: 2, k: 5 }) + teil(`M${-b * 1.6} 0C${-b * 1.6} ${-b * 0.8} ${b * 1.6} ${-b * 0.8} ${b * 1.6} 0C${b * 1.6} ${b} ${-b * 1.6} ${b} ${-b * 1.6} 0Z`, farbe, { ...kalt, s: 2, h: 2, k: 5 });
/** Farbe der Nägel im Ausbau. */
export function nagelfarbe(l: Stufen): string {
  if (l.A >= 2) return "#F2662B";
  if (l.C >= 5) return "#FFC531";
  if (l.C >= 4) return "#FF9A2E";
  if (l.C >= 3) return "#3D9BE8";
  return "#8E9AB0";
}
/** Stachelkugel der oberen Reihe um (0,0). */
export function nagelball(r: number, st: number): string {
  const f = st >= 5 ? "#2B1E2E" : st >= 4 ? "#7E1F1F" : "#6B3A1C", d = st >= 5 ? "#FF6A2A" : "#FFB43C";
  return teil(zacken(0, 0, r * 1.36, r * 0.86, 9), d, { s: 5, h: 4, k: 5.5 }) + teil(kreis(0, 0, r * 0.86), f, { s: 6, h: 4, k: 5.5 })
    + (st >= 4 ? `<path d="M${-r * 0.42} ${-r * 0.1}a${r * 0.42} ${r * 0.42} 0 1 1 ${r * 0.84} 0q0 ${r * 0.22}-${r * 0.2} ${r * 0.28}v${r * 0.22}h-${r * 0.44}v-${r * 0.22}q-${r * 0.2}-${r * 0.06}-${r * 0.2}-${r * 0.28}Z" fill="#F4ECD8"/><circle cx="${-r * 0.17}" cy="${-r * 0.08}" r="${r * 0.12}" fill="${f}"/><circle cx="${r * 0.17}" cy="${-r * 0.08}" r="${r * 0.12}" fill="${f}"/>` : `<circle r="${r * 0.3}" fill="${d}"/>` + glanz(r * 0.08, -r * 0.1, r * 0.1, r * 0.07));
}

interface Lack { kuppel: string; schatten?: string; fuss: string; ring: string; zeichen: string }
const lack = (l: Stufen): Lack => l.A >= 5 ? { kuppel: "#3A2C40", fuss: "#FF6A2A", ring: "#FF8A3C", zeichen: "#FF8A3C" } : l.A >= 4 ? { kuppel: "#C23A2E", fuss: "#4A3036", ring: "#FFB43C", zeichen: "#FFF0D0" } : l.A >= 3 ? { kuppel: "#A8683A", fuss: "#5E3A22", ring: "#FFB43C", zeichen: "#FFE3A8" }
  : l.B >= 5 ? { kuppel: "#E9A625", fuss: "#5B3A78", ring: "#FFF0A8", zeichen: "#5B3A78" } : l.B >= 4 ? { kuppel: "#2F4E86", fuss: "#5FD3FF", ring: "#5FD3FF", zeichen: "#BFEFFF" } : l.B >= 3 ? { kuppel: "#5C7FB5", fuss: "#33405C", ring: "#C9D2E2", zeichen: "#F2F6FF" }
  : l.C >= 5 ? { kuppel: "#FFF4D6", schatten: "#E8CF92", fuss: "#FFC531", ring: "#FFC531", zeichen: "#E08A1C" } : l.C >= 4 ? { kuppel: "#4C5470", fuss: "#FF9A2E", ring: "#FF9A2E", zeichen: "#FFD29A" } : l.C >= 3 ? { kuppel: "#DCE9FA", schatten: "#A9C0E2", fuss: "#3D9BE8", ring: "#3D9BE8", zeichen: "#2468B0" }
  : { kuppel: "#EEF1F8", schatten: "#C2CADC", fuss: "#FFC531", ring: "#8E9AB0", zeichen: "#2B2F45" };

export function nagelfabrik(l: Stufen): Figur {
  const f = lack(l), st = Math.max(l.A, l.B, l.C), nf = nagelfarbe(l), glut = l.A >= 2, stark = st >= 4;
  const fuss = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, teil("M-30 26C-38-4-22-30 4-30C28-30 38-6 32 26Z", f.fuss, { s: 9, h: 5, innen: strich("M-18 24C-20 0-10-14 4-18", 5, dunkler(f.fuss, 0.3), 0.7) }));
  const kuppelform = "M50 268C54 206 84 158 116 146H200C232 158 262 206 266 268C266 288 214 302 158 302C102 302 50 288 50 268Z";
  // Zeichen: drei Nägel als Blatt
  const zeichen = `<circle cx="138" cy="238" r="35" fill="none" stroke="${f.zeichen}" stroke-width="7"/>` + [-34, 0, 34].map((r) => `<path d="M-5 16Q-3-8 0-26Q3-8 5 16Z" fill="${f.zeichen}" transform="translate(138 246) rotate(${r})"/>`).join("");
  const schlitze = strich("M226 208L238 200M232 226L245 218M236 244L249 237", 9, KONTUR_KALT) + (l.B >= 4 || l.A >= 4 ? strich("M226 208L238 200M232 226L245 218M236 244L249 237", 4, f.ring) : "");
  const rad = (x: number, y: number, r: number, farbe: string) => teil(zahnkranz(x, y, r, r * 0.76, 10), farbe, { ...kalt, s: 5, h: 4, k: 5.5 }) + teil(kreis(x, y, r * 0.34), dunkler(farbe, 0.4), { ...kalt, s: 0, h: 0, k: 5 });
  // Turbine (Mitte ab 3): Messerkranz um die Öffnung
  const messer = l.B >= 3 ? Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return teil(`M0-9L34-4L40 8L0 9Z`, l.B >= 5 ? "#FFF0A8" : l.B >= 4 ? "#9BE6FF" : "#DCE6F6", { ...kalt, s: 3, h: 2, k: 4.5 }).replace(/^/, `<g transform="translate(158 146) scale(1 .42) rotate(${((a * 180) / Math.PI).toFixed(1)}) translate(66 0)">`) + "</g>"; }).join("") : "";
  const oeffnung = teil(kreis(158, 146, 56, 25), glut || l.A >= 3 ? "#5A1E14" : "#2B2F45", { ...kalt, s: 0, h: 0, k: 6 }) + (glut ? `<ellipse cx="158" cy="152" rx="44" ry="16" fill="#FF7A2A"/><ellipse cx="158" cy="154" rx="28" ry="9" fill="#FFD75A"/>` : l.B >= 4 ? `<ellipse cx="158" cy="151" rx="42" ry="15" fill="#5FD3FF" opacity=".8"/>` : "");
  const lippe = `<path d="M96 146a62 29 0 0 1 124 0a62 29 0 0 1-124 0Z" fill="none" stroke="${KONTUR_KALT}" stroke-width="20"/><path d="M96 146a62 29 0 0 1 124 0a62 29 0 0 1-124 0Z" fill="none" stroke="${f.ring}" stroke-width="9"/>` + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + 0.3; return `<path d="M${(158 + Math.cos(a) * 56).toFixed(1)} ${(146 + Math.sin(a) * 25).toFixed(1)}L${(158 + Math.cos(a) * 66).toFixed(1)} ${(146 + Math.sin(a) * 31).toFixed(1)}" stroke="${dunkler(f.ring, 0.4)}" stroke-width="4"/>`; }).join("");
  // Was oben herausschaut: ein paar Nägel, mehr mit „Größere Haufen“; Kugeln in der oberen Reihe
  const viele = l.A >= 1 ? 7 : 4;
  const vorrat = l.A >= 3 ? [[128, 128, 0.8], [190, 130, 0.8], [158, 112, 1.05]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, nagelball(l.A >= 5 ? 34 : 29, l.A))).join("")
    : Array.from({ length: viele }, (_, i) => { const q = i / (viele - 1) - 0.5; return g(`translate(${158 + q * 78} ${146 + (i % 2 ? 6 : -4)}) rotate(${q * 46})`, nagel(l.C >= 3 ? 58 : 48, nf, l.C >= 4 ? 13 : 11)); }).join("");
  const ziel = l.C >= 2 ? teil(kreis(208, 180, 17), "#2B2F45", { ...kalt, s: 0, h: 0, k: 5.5 }) + strich("M200 172v5M216 172v5M200 188v-5M216 188v-5M203 180h10M208 175v10", 3, "#7CFF6B") : "";
  const antenne = l.C >= 1 ? strich("M70 206L40 160", 12) + strich("M70 206L40 160", 4, STAHL) + teil(kreis(38, 156, 9), l.C >= 2 ? "#7CFF6B" : "#FFC531", { s: 2, h: 2, k: 5 }) : "";
  const teile: Teil[] = [
    ...(stark ? [{ id: "glut", um: [158, 200] as [number, number], svg: schein(158, 190, 160, l.A >= 4 ? "#FF7A2A" : l.B >= 5 ? "#FFE46B" : l.B >= 4 ? "#5FD3FF" : "#FFC76B", 0.3) }] : []),
    { id: "fuesseH", svg: fuss(74, 268, 0.8) + fuss(244, 266, 0.8) },
    { id: "kuppel", um: [158, 304], svg: "" },
    { id: "antenne", an: "kuppel", um: [70, 206], svg: antenne },
    ...(l.B >= 1 ? [{ id: "radL", an: "kuppel", um: [62, 222] as [number, number], svg: rad(62, 222, l.B >= 3 ? 34 : 27, l.B >= 5 ? "#FFF0A8" : l.B >= 4 ? "#5FD3FF" : "#D99A3C") }] : []),
    ...(l.B >= 2 ? [{ id: "radR", an: "kuppel", um: [258, 226] as [number, number], svg: rad(258, 226, l.B >= 3 ? 32 : 24, l.B >= 5 ? "#FFF0A8" : l.B >= 4 ? "#5FD3FF" : "#A9B6CB") }] : []),
    { id: "mantel", an: "kuppel", svg: teil(kuppelform, f.kuppel, { ...kalt, s: 16, h: 7, dunkel: f.schatten, innen: strich("M54 262C96 288 220 288 262 262", 5, f.schatten ?? dunkler(f.kuppel, 0.4)) + (stark ? strich("M62 250C100 274 216 274 254 250", 6, f.ring) : "") + strich("M206 164Q236 196 244 236", 9, "#FFFFFF", 0.35) }) + zeichen + schlitze + ziel },
    { id: "messer", an: "kuppel", um: [158, 146], svg: messer },
    { id: "schlund", an: "kuppel", um: [158, 146], svg: oeffnung },
    { id: "vorrat", an: "kuppel", um: [158, 158], svg: vorrat },
    { id: "lippe", an: "kuppel", um: [158, 146], svg: `<clipPath id="lp${st}${l.A}${l.B}${l.C}"><path d="M70 146H246V200H70Z"/></clipPath><g clip-path="url(#lp${st}${l.A}${l.B}${l.C})">${lippe}</g>` },
    { id: "fuesse", svg: fuss(98, 294, 1) + fuss(214, 292, 1) },
  ];
  // Hinterer Rand der Öffnung liegt hinter dem Vorrat
  teile.splice(teile.findIndex((t) => t.id === "schlund"), 0, { id: "rand", an: "kuppel", um: [158, 146], svg: lippe });
  const blitz: Blitz = glut ? "feuer" : l.B >= 4 ? "funken" : "staub";
  return { teile, muendung: [{ an: "kuppel", x: 158, y: 118, blitz, farbe: l.B >= 5 ? "#FFE46B" : l.B >= 4 ? "#9BE6FF" : "#FFFFFF", k: 1 }], bewegung: (p) => {
    // Stauchen, strecken, Nägel springen heraus; Räder und Turbine drehen schneller, solange gearbeitet wird
    const a = p.alter, druck = a < 0.09 ? a / 0.09 : a < 0.34 ? 1 - weich((a - 0.09) / 0.25) : 0, puls = Math.sin(p.t * 5) * 0.008 * (0.4 + p.wach), k = stoss(a, 0.3), dreh = p.t * (40 + p.wach * 130);
    const leer = klemm((a - 0.12) / klemm(p.takt * 0.5, 0.15, 0.6), 0, 1);
    return { kuppel: { sy: 1 + puls + druck * 0.12 - (a > 0.3 && a < 0.45 ? 0.03 : 0), sx: 1 - puls - druck * 0.07 }, vorrat: { y: a < 0.1 ? -30 * (a / 0.1) : 22 * (1 - weich(leer)), a: a >= 0.1 && leer < 0.12 ? 0 : 1 }, radL: { r: dreh }, radR: { r: -dreh * 1.15 }, messer: { sx: 1 + k * 0.08, sy: 1 + k * 0.08, y: -k * 6 }, lippe: { sx: 1 + k * 0.05, sy: 1 + k * 0.1 }, rand: { sx: 1 + k * 0.05, sy: 1 + k * 0.1 }, schlund: { sx: 1 + k * 0.05, sy: 1 + k * 0.1 }, antenne: { r: Math.sin(p.t * 2) * 5 + k * 12 }, glut: { a: 0.7 + Math.sin(p.t * 3) * 0.3 } };
  } };
}

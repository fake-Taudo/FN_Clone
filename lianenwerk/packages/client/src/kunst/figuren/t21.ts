// T21 Bombenwerfer: rollende Kanone. Ab Stufe 3: oben riesige Kugeln, Mitte Raketenwerfer, unten Streubomben-Rohre.
import { DUNKEL, GOLD, KONTUR_KALT, STAHL, dunkler, funkel, g, glanz, heller, kalt, klemm, kreis, platte, schein, stoss, strich, teil, weich, zahnkranz, type Figur, type Stufen, type Teil } from "./bau";
import { flammenform, zacken } from "../symboleUpgrades";

/** Bombe um (0,0) mit Lunte. */
export function bombe(r: number, farbe = "#3A4058", o: { lunte?: boolean; band?: string } = {}): string {
  return (o.lunte === false ? "" : strich(`M${r * 0.42} ${-r * 0.8}Q${r * 0.6} ${-r * 1.5} ${r * 1.15} ${-r * 1.42}`, 10, KONTUR_KALT) + strich(`M${r * 0.42} ${-r * 0.8}Q${r * 0.6} ${-r * 1.5} ${r * 1.15} ${-r * 1.42}`, 4, "#D9B27A") + `<path d="${zacken(r * 1.2, -r * 1.42, r * 0.46, r * 0.2, 7)}" fill="#FFE27A" stroke="#FF8A1E" stroke-width="3"/>`
      + g(`translate(${r * 0.4} ${-r * 0.88}) rotate(24)`, teil(platte(-r * 0.3, -r * 0.2, r * 0.6, r * 0.36, 3), "#59627F", { ...kalt, s: 2, h: 2, k: 4.5 })))
    + teil(kreis(0, 0, r), farbe, { ...kalt, s: r * 0.24, h: r * 0.12, innen: (o.band ? strich(`M${-r} ${r * 0.1}Q0 ${r * 0.45} ${r} ${r * 0.1}`, r * 0.26, o.band) : "") + glanz(r * 0.34, -r * 0.42, r * 0.22, r * 0.14, 30, 0.9) });
}
/** Schwere Rakete, Spitze rechts, um (0,0), etwa 110 lang. */
export function bombrakete(st: number, k = 1): string {
  const f = st >= 5 ? "#8E1F2B" : st >= 4 ? "#343A52" : st >= 3 ? "#FFC21E" : "#E2413F", fl = st >= 5 ? GOLD : st >= 4 ? "#E2413F" : st >= 3 ? "#E08A12" : "#8E2A2A";
  return g(`scale(${k})`, teil("M-34-10L-62-34L-48 0L-62 34L-34 10Z", fl, { ...kalt, s: 4, h: 3 }) + teil("M-46-15C-20-28 24-26 56 0C24 26-20 28-46 15C-50 6-50-6-46-15Z", f, { ...kalt, s: 7, h: 4, innen: st >= 3 ? "" : strich("M14-30V30", 9, "#F6EFD8") })
    + (st === 3 ? teil("M50-4C34 2 20 6 4 4C10 18 26 20 40 12Z", "#fff", { ...kalt, s: 0, h: 0, k: 4, innen: strich("M12 2l5 8l5-7l5 8l5-8l5 6", 3, KONTUR_KALT) }) + teil(kreis(20, -9, 8), "#fff", { ...kalt, s: 0, h: 0, k: 4, innen: `<circle cx="23" cy="-8" r="3.4" fill="#1B2036"/>` }) + strich("M10-20L30-14", 5, KONTUR_KALT)
      : st >= 4 ? strich("M-30-26V26M-14-28V28", 5, fl) + teil(kreis(22, -4, 9), "#FF5B4A", { ...kalt, s: 3, h: 0, k: 4.5, innen: glanz(25, -7, 3, 2) }) : ""));
}
/** Raketenspitze, die aus dem Rohr schaut (Ansatz bei 0,0). */
const nase = (st: number, k: number): string => g(`scale(${k})`, teil("M-4-29C28-27 52-12 66 0C52 12 28 27-4 29C-12 14-12-14-4-29Z", st >= 5 ? "#C9302B" : st >= 4 ? "#4A5273" : st >= 3 ? "#FFD23C" : "#E2413F", { ...kalt, s: 7, h: 4 })
  + (st === 3 ? teil("M58 3C42 7 26 9 8 8C14 24 32 24 46 14Z", "#fff", { ...kalt, s: 0, h: 0, k: 4, innen: strich("M12 6l6 9l6-8l6 9l6-9l6 7", 3.4, KONTUR_KALT) }) + teil(kreis(26, -8, 9), "#fff", { ...kalt, s: 0, h: 0, k: 4, innen: `<circle cx="29" cy="-7" r="4" fill="#1B2036"/>` }) + strich("M12-21L38-15", 6, KONTUR_KALT) : st >= 4 ? strich("M8-32V32", 6, st >= 5 ? GOLD : "#E2413F") + glanz(30, -10, 10, 4, 20, 0.7) : strich("M12-32V32", 9, "#F6EFD8")));
/** Kleine Splitterbombe (Streubomben). */
export const kleinbombe = (r = 17, farbe = "#3A4058"): string => bombe(r, farbe, { lunte: false, band: "#FF8A1E" });

const holzrad = (x: number, y: number, r: number, holz: string, eisen: string): string => teil(kreis(0, 0, r), holz, { s: 7, h: 4, innen: [0, 60, 120].map((a) => g(`rotate(${a})`, strich(`M${-r} 0H${r}`, 7, dunkler(holz, 0.42)))).join("") }).replace(/^/, `<g transform="translate(${x} ${y})">`) + `<circle r="${r * 0.76}" fill="none" stroke="${dunkler(holz, 0.42)}" stroke-width="5"/>` + teil(kreis(0, 0, r * 0.3), eisen, { ...kalt, s: 4, h: 3, k: 5 }) + "</g>";
const eisenrad = (x: number, y: number, r: number, f: string, licht: string): string => g(`translate(${x} ${y})`, teil(zahnkranz(0, 0, r + 4, r - 3, 14), dunkler(f, 0.35), { ...kalt, s: 6, h: 3 }) + teil(kreis(0, 0, r * 0.66), f, { ...kalt, s: 5, h: 4, k: 5 }) + teil(kreis(0, 0, r * 0.26), licht, { ...kalt, s: 3, h: 2, k: 4.5 }));

export function bombenwerfer(l: Stufen): Figur {
  const { A, B, C } = l, hart = Math.max(A, B, C);
  const eisen = A >= 5 ? "#2E2A38" : A >= 4 ? "#C9302B" : A >= 3 ? "#4B5A92" : B >= 5 ? "#8E1F2B" : B >= 4 ? "#343A52" : B >= 3 ? "#FFC21E" : C >= 5 ? "#4A3A8C" : C >= 4 ? "#B4442A" : C >= 3 ? "#5B6B4A" : "#47508A";
  const ring = A >= 5 ? GOLD : A >= 4 ? "#F6EFD8" : A >= 3 ? "#FF8A1E" : B >= 5 ? GOLD : B >= 4 ? "#E2413F" : B >= 3 ? "#59627F" : C >= 5 ? "#FFE45C" : C >= 4 ? "#FFC21E" : C >= 3 ? "#FF8A1E" : A >= 1 ? "#E0A03A" : "#5C66A6";
  const dick = A >= 5 ? 1.42 : A >= 4 ? 1.32 : A >= 3 ? 1.24 : A >= 1 ? 1.08 : 1, lang = C === 1 || C === 2 ? 16 : 0;
  let rohr: string, muendungX: number;
  if (B >= 3 && A < 3 && C < 3) { // Startrohr
    muendungX = 116;
    rohr = teil("M-84-26L-112-52L-104 0L-112 52L-84 26Z", dunkler(eisen, 0.2), { ...kalt, s: 6, h: 4 }) + teil("M-86-40H84C92-20 92 20 84 40H-86C-94 20-94-20-86-40Z", eisen, { ...kalt, s: 9, h: 5, innen: (B === 3 ? strich("M-40-46V46M-20-46V46", 8, "#E08A12") : strich("M-60-46V46", 12, ring) + strich("M-30 0H60", B >= 5 ? 9 : 6, ring)) })
      + teil("M78-48H100C108-24 108 24 100 48H78C70 24 70-24 78-48Z", ring, { ...kalt, s: 6, h: 4 }) + teil(kreis(98, 0, 11, 38), "#14121C", { ...kalt, s: 0, h: 0, k: 5 }) + teil(platte(-30, -62, 60, 22, 8), DUNKEL, { ...kalt, s: 5, h: 3 }) + teil(kreis(30, -51, 13), B >= 4 ? "#FF5B4A" : "#7FE3FF", { ...kalt, s: 4, h: 0, k: 5, innen: glanz(34, -56, 4, 3) });
  } else if (C >= 3 && A < 3) { // Rohrbündel
    muendungX = 100;
    const m = C >= 5 ? [[0, 0], [-34, 0], [34, 0], [-17, 27], [17, 27], [-17, -27], [17, -27]] : C >= 4 ? [[-22, 14], [22, 14], [0, -22]] : [[-22, 0], [22, 0]];
    rohr = teil("M-64-50C-100-42-108 34-72 54C-40 66 20 60 66 58L70-60C26-62-32-60-64-50Z", eisen, { ...kalt, s: 10, h: 5, innen: strich("M-40-70V70M-18-70V70", 7, ring) + (C >= 5 ? `<path d="M8-34L-10 4H4L-6 36L32-8H16L30-34Z" fill="${ring}" stroke="${KONTUR_KALT}" stroke-width="4"/>` : C >= 4 ? [0, 1, 2].map((i) => teil(kreis(12 + (i % 2) * 24, -26 + i * 26, 9), "#2B1B1B", { ...kalt, s: 3, h: 2, k: 4 })).join("") : glanz(18, -36, 24, 7, 4, 0.4)) })
      + teil("M62-66C82-72 104-68 108-56C118-26 118 24 108 54C102 66 80 66 62 60C54 30 54-34 62-66Z", ring, { ...kalt, s: 7, h: 4 }) + m.map(([y, x]) => teil(kreis(92 + x * 0.36, y * 1.02, C >= 5 ? 6.5 : 10, C >= 5 ? 13 : 19), "#14121C", { ...kalt, s: 0, h: 0, k: 4.5 })).join("");
  } else {
    muendungX = 112 + lang;
    rohr = teil(`M-62-44C-98-36-106 28-70 47C-40 58 20 44 ${74 + lang} 36L${78 + lang}-40C30-46-30-54-62-44Z`, eisen, { ...kalt, s: 10, h: 5, innen: (A >= 4 ? strich("M-30-62V62", 12, ring) + `<path d="${zacken(20, -3, 25, 11, 5)}" fill="${ring}" stroke="${KONTUR_KALT}" stroke-width="4"/>` : A >= 3 ? strich("M-34-62V62M20-62V62", 11, ring) : A >= 2 ? strich("M-30-62V62", 10, ring) : "") + (B >= 1 ? strich("M-8-16L8-2L-8 14M14-16L30-2L14 14", 8, "#F1F6FF") : "") + (C >= 2 ? [[-40, -24], [-14, -30], [14, -28], [42, -24], [-40, 26], [14, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#C9D2E2" stroke="${KONTUR_KALT}" stroke-width="3.5"/>`).join("") : "") + glanz(-20, -32, 34, 7, 2, 0.4) })
      + teil(`M${68 + lang}-52C${84 + lang}-59 ${102 + lang}-54 ${107 + lang}-46C${116 + lang}-20 ${116 + lang} 18 ${107 + lang} 44C${100 + lang} 52 ${82 + lang} 54 ${68 + lang} 48C${61 + lang} 20 ${61 + lang}-24 ${68 + lang}-52Z`, ring, { ...kalt, s: 6, h: 4 }) + teil(kreis(99 + lang, -1, 11, 37), "#14121C", { ...kalt, s: 0, h: 0, k: 5 })
      + teil(kreis(-92, 2, 14), eisen, { ...kalt, s: 4, h: 3 });
    rohr = g(`scale(${dick})`, rohr); muendungX *= dick;
  }
  const lager = B >= 2 && A < 3 && C < 3, py = A >= 3 && B < 3 && C < 3 ? 206 : 216, r = 44, technik = hart >= 4 || B >= 3;
  const rad = (x: number, y: number, q: number) => (technik ? eisenrad(x, y, q, A >= 5 ? "#59506B" : STAHL, ring) : holzrad(x, y, q, "#9A6232", "#5C66A6"));
  const teile: Teil[] = [
    { id: "radH", um: [206, 284], svg: rad(206, 286, r * 0.86) },
    { id: "lafette", svg: teil("M76 300C70 284 86 268 104 262L132 230H186L214 268C224 276 222 292 214 298Z", technik ? DUNKEL : "#7A4A28", { ...(technik ? kalt : {}), s: 8, h: 4, innen: technik ? strich("M86 288H216", 6, ring) : strich("M90 286H214", 4, "#4A2A16") }) },
    { id: "rohr", um: [150, py], svg: g(`translate(150 ${py})`, rohr) },
    ...(lager ? [{ id: "ladung", an: "rohr", um: [150 + muendungX - 14, py] as [number, number], svg: g(`translate(${150 + muendungX - (B >= 3 ? 18 : 13)} ${py - 1})`, nase(B, B >= 5 ? 1.3 : B >= 3 ? 1.16 : 0.96)) }] : []),
    ...(A >= 3 && B < 3 && C < 3 ? [{ id: "ladung", an: "rohr", um: [150 + muendungX - 16, py] as [number, number], svg: g(`translate(${150 + muendungX - 14} ${py - 1}) scale(${dick})`, `<g transform="scale(.42 1)">${bombe(33, A >= 5 ? "#FF4A2A" : A >= 4 ? "#3A4058" : "#FF7A1E", { lunte: false })}</g>`) }] : []),
    { id: "lunte", an: "rohr", um: [104, py - 40], svg: lager && B >= 3 ? "" : strich(`M${106 - (dick - 1) * 60} ${py - 42 * dick}q-8-22 8-30`, 11, KONTUR_KALT) + strich(`M${106 - (dick - 1) * 60} ${py - 42 * dick}q-8-22 8-30`, 5, "#D9B27A") },
    { id: "glut", an: "rohr", um: [114, py - 74], svg: lager && B >= 3 ? "" : schein(114 - (dick - 1) * 60, py - 42 * dick - 32, 20, "#FFC531", 0.8) + `<path d="${zacken(114 - (dick - 1) * 60, py - 42 * dick - 32, 15, 6, 7)}" fill="#FFF1A8" stroke="#FF8A1E" stroke-width="3.5"/>` },
    { id: "rad1", um: [112, 284], svg: rad(112, 282, r) },
    ...(hart >= 5 ? [{ id: "aura", svg: A >= 5 ? funkel(60, 60, 13, "#FFE27A") + funkel(286, 82, 10, "#FFE27A") : C >= 5 ? funkel(52, 92, 12, "#FFE45C") + funkel(268, 64, 14, "#FFE45C") : g("translate(38 218) rotate(-90) scale(.55)", flammenform()) }] : []),
  ];
  return { teile, karte: A >= 3 ? `translate(${A >= 4 ? -4 : -14} -8) scale(${A >= 4 ? 0.96 : 1.02})` : `translate(${B >= 3 ? -20 : -36} ${B >= 3 ? -20 : -56}) scale(${B >= 3 ? 1.02 : 1.16})`, muendung: [{ an: "rohr", x: 150 + muendungX + 10, y: py, blitz: C >= 5 ? "plasma" : "feuer", farbe: C >= 5 ? "#FFE45C" : undefined, k: 0.9 + hart * 0.12 }], bewegung: (p) => {
    const z = klemm(p.ziel, -58, 34) * p.wach - (1 - p.wach) * 12, a = (z * Math.PI) / 180, rs = stoss(p.alter, 0.34), k = klemm(p.alter / klemm(p.takt * 0.8, 0.2, 1), 0, 1), da = weich((k - 0.45) / 0.4);
    const roll = -rs * 9 + (p.alter < 0.6 ? Math.sin(p.alter * 14) * (1 - p.alter / 0.6) * 1.5 : 0);
    return { rohr: { r: z - rs * 9, x: roll - Math.cos(a) * rs * 20, y: -Math.sin(a) * rs * 20, sx: 1 - rs * 0.1, sy: 1 + rs * 0.09 }, lafette: { x: roll, r: -rs * 2 }, rad1: { x: roll, r: roll * 4 }, radH: { x: roll, r: roll * 4 }, ladung: { a: da > 0.02 ? 1 : 0, sx: 0.4 + 0.6 * da, sy: 0.4 + 0.6 * da, x: -16 * (1 - da) },
      glut: { sx: 0.8 + 0.3 * Math.abs(Math.sin(p.t * 9)) + rs * 0.6, sy: 0.8 + 0.3 * Math.abs(Math.cos(p.t * 8)) + rs * 0.6, r: p.t * 90, a: 0.35 + p.wach * 0.65 }, aura: { a: 0.7 + 0.3 * Math.sin(p.t * 4) } };
  } };
}
export { heller };

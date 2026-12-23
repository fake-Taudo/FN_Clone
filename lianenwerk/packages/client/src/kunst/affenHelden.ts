// Helden 2 und 3. Held 1 (Löwenäffchen) steht in affen.ts.
import { fuss, hand, kopf, rumpf } from "./affenbau";
import { KONTUR, KONTUR_KALT, dunkler, funkel, glanz, glied, kreis, platte, teil } from "./stil";
import { g, linie, strich, zacken } from "./symboleUpgrades";

const kalt = { kontur: KONTUR_KALT }, GOLD = "#FFC83A";

export const HELDENKOEPFE: Record<string, () => string> = {
  // Gorilla-Schmiedin: silbergraues Fell, Schweißerstreifen, geflochtener Zopf, Messing-Stirnband
  H02: () => kopf({ fell: "#6E7690", haut: "#C79A86", miene: "froh", iris: "#F0762B", braue: "#3B3F55", dreh: -3, schopf: false,
    hinten: [[-96, 30], [-106, 58], [-104, 86]].map(([x, y], i) => teil(kreis(x, y, 20 - i * 2), "#4F566E", { s: 5, h: 4 })).join("") + teil(platte(-116, 98, 22, 14, 5), GOLD, { s: 2, h: 2, k: 5 }),
    gesicht: strich("M-46 14L-30 18M-48 26L-34 28", 5, "#8C5A48"),
    vorn: teil("M-86-18C-90-66-60-104 2-106C64-104 94-66 88-20C76-40 60-52 40-58C16-50-14-50-40-58C-58-50-74-38-86-18Z", "#4F566E", { s: 9, h: 6, innen: strich("M-30-100Q-40-80-40-60M4-104V-56M38-98Q44-78 42-60", 4.5, dunkler("#4F566E")) }) + linie("M-86-26Q-40-60 4-60Q54-60 88-28", "#E0762B", 11) + teil("M-16-78H26L32-56L5-36L-22-56Z", GOLD, { s: 5, h: 4, k: 6, innen: strich("M-4-62L4-52L16-68", 5, KONTUR) }) }),
  // Nachtaffe: riesige Augen, Sternenkapuze, weiße Brauen
  H03: () => kopf({ fell: "#7C78B8", haut: "#EADFF5", miene: "froh", iris: "#F5A623", augen: 1.24, braue: "#FFFFFF", dreh: 3, schopf: false, ohren: false,
    hinten: teil(kreis(0, -4, 106, 102), "#1C2450", { s: 0, h: 0 }),
    vorn: teil(`M-108-6C-108-70-60-108 8-122C28-140 54-136 60-118C44-122 40-112 44-104C86-88 108-50 108-6C108 56 60 98 0 98C-60 98-108 56-108-6ZM90 18a80 72 0 1 0-160 0a80 72 0 1 0 160 0Z`, "#33408C", { ...kalt, s: 11, h: 6, innen: [[-78, -44, 9], [-40, -86, 7], [70, -66, 8], [-94, 20, 6], [96, 34, 6]].map(([x, y, r]) => `<path d="${zacken(x, y, r, r * 0.45, 5)}" fill="#FFE27A"/>`).join("") + `<path d="M90 18a80 72 0 1 1-160 0a80 72 0 1 1 160 0Z" fill="none" stroke="#FFD75A" stroke-width="13"/>` }) + teil("M4-104A18 18 0 1 0 26-84A14 14 0 1 1 4-104Z", "#FFE27A", { s: 3, h: 0, k: 5 }) }),
};

export const HELDENFIGUREN: Record<string, () => string> = {
  H02: () => {
    const f = "#6E7690", haut = "#C79A86", eisen = "#A3B1C9";
    const faust = (x: number, y: number, s: number, d: number) => g(`translate(${x} ${y}) rotate(${d}) scale(${s} 1)`, teil(platte(-26, 14, 50, 30, 8), "#E0762B", { s: 5, h: 4 }) + teil("M-38-20Q-40-40-20-44Q0-52 20-44Q42-40 40-14V6Q38 26 16 28H-16Q-38 24-38 4Z", eisen, { ...kalt, s: 9, h: 6, innen: strich("M-14-52V-14M8-54V-14M28-50V-14", 5, KONTUR_KALT) }) + teil(platte(-44, -14, 50, 24, 11), "#C5CFE2", { ...kalt, s: 4, h: 3 }) + `<circle cx="20" cy="8" r="6" fill="#FFB52E" stroke="${KONTUR_KALT}" stroke-width="4"/>`);
    return glied("M116 228C82 236 66 252 60 262", f, 27) + glied("M122 286C112 298 106 306 102 314", f, 28) + fuss(98, 321, 0, haut) + glied("M180 286C190 298 196 306 200 314", f, 28) + fuss(202, 321, 0, haut)
      + g("translate(150 0) scale(1.2 1) translate(-150 0)", rumpf(f, `<path d="M104 214Q150 230 196 214L206 330H94Z" fill="#8A4A2A" stroke="${KONTUR}" stroke-width="5.500"/><path d="M104 214Q112 220 122 222L114 330H94Z" fill="${dunkler("#8A4A2A")}"/><path d="M96 270Q150 284 206 268" fill="none" stroke="${KONTUR}" stroke-width="18"/><path d="M96 270Q150 284 206 268" fill="none" stroke="${GOLD}" stroke-width="8"/>`))
      + g("translate(148 124) scale(.94)", HELDENKOEPFE.H02()) + glied("M188 228C218 236 238 228 252 212", f, 27) + faust(272, 176, 1, 18) + faust(52, 284, -1, 8)
      + strich("M314 130L326 118M318 160L334 156M292 114L296 100", 6, "#FFF066");
  },
  H03: () => {
    const f = "#7C78B8", haut = "#EADFF5", nacht = "#33408C";
    const laterne = g("translate(18 0)", glied("M250 330L262 122", "#5A4A7A", 11) + linie("M262 122Q262 88 290 92", "#5A4A7A", 7) + `<circle cx="292" cy="142" r="50" fill="#FFE27A" opacity=".3"/>` + linie("M291 94V108", "#C5CFE2", 3, KONTUR_KALT, 4) + teil("M300 110A34 34 0 1 0 322 160A27 27 0 1 1 300 110Z", "#FFE27A", { s: 6, h: 4, innen: glanz(272, 128, 5, 9, 20, 0.9) }));
    return teil("M112 210C70 236 42 288 30 328Q62 312 84 324Q112 308 148 318Q184 308 214 324Q236 312 262 322C250 282 226 236 190 210Z", nacht, { ...kalt, s: 9, h: 5, innen: [[74, 290, 8], [104, 262, 6], [224, 292, 7], [60, 312, 5]].map(([x, y, r]) => `<path d="${zacken(x, y, r, r * 0.45, 5)}" fill="#FFE27A"/>`).join("") })
      + glied("M130 288C126 300 122 306 118 314", f, 22) + fuss(114, 321, 0, haut) + glied("M172 288C178 300 182 306 186 314", f, 22) + fuss(188, 321, 0, haut)
      + rumpf(f, `<path d="M90 190H214V320H90Z" fill="#5A6BD0"/><path d="M90 190H120V320H90Z" fill="${dunkler("#5A6BD0")}"/><path d="M92 272Q150 286 210 270" fill="none" stroke="${KONTUR}" stroke-width="17"/><path d="M92 272Q150 286 210 270" fill="none" stroke="${GOLD}" stroke-width="8"/>`)
      + laterne + g("translate(144 128) scale(.92)", HELDENKOEPFE.H03()) + glied("M184 232C214 248 244 246 268 232", f, 20) + hand(278, 226, -84, haut) + glied("M120 230C92 236 76 226 68 208", f, 20) + hand(64, 198, -100, haut, -1)
      + `<path d="${zacken(52, 158, 20, 9, 5)}" fill="#FFF3B0" stroke="${KONTUR}" stroke-width="5"/>` + funkel(84, 146, 9) + funkel(28, 184, 8);
  },
};

// Bauteile der neuen Oberfläche: Holzring-Knöpfe, Level-Stern, Titelband. Alles als SVG, damit es in jeder Größe scharf bleibt.
import { affenKopf } from "./affen";
import { KONTUR, bild, dunkler, glanz, heller, kreis, teil } from "./stil";
import { symbolInhalt } from "./symbole";
import { wissensknopf } from "./wissensbild";

const HOLZ = "#D9A25C";
/** Leicht unrunder Holzring, wie geschnitzt. */
const RING = "M100 7C152 5 191 44 192 98C194 152 154 193 101 193C48 194 8 154 8 101C7 46 46 9 100 7Z";
const INNEN = "M100 25C142 24 174 56 175 99C176 143 143 175 101 175C58 176 25 143 25 101C24 57 57 26 100 25Z";

/** Runder Knopf: Holzring, farbige Scheibe, Bild ragt oben über den Rand. */
export function rundknopf(inhalt: string, farbe: string, o: { box?: string; frei?: boolean } = {}): string {
  const scheibe = teil(INNEN, farbe, { s: 10, h: 0, k: 5, dunkel: dunkler(farbe, 0.32), innen: `<ellipse cx="100" cy="52" rx="66" ry="34" fill="#fff" opacity=".2"/>` });
  return bild(o.box ?? "-4 -14 208 216", `<path d="${RING}" fill="#1D0E05" opacity=".28" transform="translate(0 9)"/>`
    + teil(RING, HOLZ, { s: 9, h: 6, k: 6, innen: `<path d="M20 60Q60 16 116 18M16 124Q30 176 92 186M184 130Q172 164 140 180" fill="none" stroke="${dunkler(HOLZ, 0.22)}" stroke-width="4"/>` }) + scheibe
    + (o.frei === false ? inhalt : `<clipPath id="rk"><path d="M-40-60H240V104H175C176 143 143 175 101 175C58 176 25 143 25 104H-40Z"/></clipPath><g clip-path="url(#rk)">${inhalt}</g><path d="M174 104C174 145 143 175 101 175C58 176 26 144 26 104" fill="none" stroke="${KONTUR}" stroke-width="5"/>`));
}
const g = (t: string, s: string) => `<g transform="${t}">${s}</g>`;
export const KNOPF = {
  affen: () => rundknopf(g("translate(98 100) scale(.84)", affenKopf("T01")), "#2F97EA"),
  helden: () => rundknopf(g("translate(100 100) scale(.76)", affenKopf("H01")), "#2F97EA"),
  zusammen: () => rundknopf(g("translate(142 92) scale(.55)", affenKopf("T16")) + g("translate(66 104) scale(.64)", affenKopf("T05")), "#2F97EA"),
  kraefte: () => rundknopf(g("translate(100 100) scale(1.42) translate(-50 -50)", symbolInhalt("k_sturm")), "#2F97EA"),
  wissen: () => wissensknopf(),
  spielen: () => rundknopf(g("translate(106 100) scale(1.02) translate(-50 -50)", symbolInhalt("spielen")), "#43B02A", { frei: false }),
  einstellungen: () => rundknopf(g("translate(100 100) scale(1.5) translate(-50 -50)", symbolInhalt("zahnradgrau")), "#2F97EA"),
  profil: () => rundknopf(g("translate(100 96) scale(1.3) translate(-50 -50)", symbolInhalt("pokal")), "#2F97EA"),
  info: () => rundknopf(`<path d="M100 92V144" stroke="${KONTUR}" stroke-width="38"/><circle cx="100" cy="56" r="19" fill="${KONTUR}"/><path d="M100 92V144" stroke="#fff" stroke-width="23"/><circle cx="100" cy="56" r="12" fill="#fff"/>`, "#2F97EA", { frei: false }),
};
/** „Held wechseln“ mit dem Gesicht des gewählten Helden. */
export const heldKnopf = (id: string): string => rundknopf(g("translate(100 100) scale(.8)", affenKopf(id)), "#2F97EA");
export type KnopfName = keyof typeof KNOPF;

/** Level-Stern: rundliche Zacken, blaue Mitte für die Zahl. 140 × 136. */
export function stern(): string {
  const p: string[] = [];
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * Math.PI * 2) / 5, b = a + Math.PI / 5, sp = (r: number, w: number) => `${(70 + Math.cos(w) * r).toFixed(1)} ${(72 + Math.sin(w) * r).toFixed(1)}`; p.push(`${i ? "L" : "M"}${sp(57, a - 0.13)}Q${sp(70, a)} ${sp(57, a + 0.13)}L${sp(39, b - 0.1)}Q${sp(36, b)} ${sp(39, b + 0.1)}`); }
  return bild("0 0 140 140", teil(p.join("") + "Z", "#FFC928", { s: 9, h: 6, k: 7, dunkel: "#F09A12" }) + glanz(70, 20, 5, 9, 0, 0.8) + teil(kreis(70, 74, 27), "#2F97EA", { s: 6, h: 0, k: 5.5 }));
}

/** Titelband mit gefalteten Enden. 700 × 170, wird waagerecht gestreckt eingesetzt. */
export function titelband(farbe = "#FF7A1F"): string {
  const enden = teil("M8 26Q70 14 150 22V104Q80 98 34 118Q44 90 40 72Q30 46 8 26Z", dunkler(farbe, 0.12), { s: 6, h: 4 }) + teil("M692 26Q630 14 550 22V104Q620 98 666 118Q656 90 660 72Q670 46 692 26Z", dunkler(farbe, 0.12), { s: 6, h: 4 });
  return bild("0 0 700 170", enden + `<path d="M84 40L150 22V104L98 132Z" fill="${dunkler(farbe, 0.55)}" stroke="${KONTUR}" stroke-width="6.500"/><path d="M616 40L550 22V104L602 132Z" fill="${dunkler(farbe, 0.55)}" stroke="${KONTUR}" stroke-width="6.500"/>`
    + teil("M84 38Q350 68 616 38L602 134Q350 166 98 134Z", farbe, { s: 0, h: 6, innen: `<path d="M84 122Q350 152 616 122V170H84Z" fill="${dunkler(farbe, 0.16)}"/><path d="M96 52Q350 82 604 52" fill="none" stroke="${heller(farbe, 0.4)}" stroke-width="6"/>` }));
}

// Bauteile der neuen Oberfläche: Holzring-Knöpfe, Level-Stern, Titelband. Alles als SVG, damit es in jeder Größe scharf bleibt.
import { affenKopf } from "./affen";
import { KONTUR, bild, dunkler, glanz, heller, kreis, teil } from "./stil";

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
/** „Held wechseln“ mit dem Gesicht des gewählten Helden. */
export const heldKnopf = (id: string): string => rundknopf(g("translate(100 100) scale(.8)", affenKopf(id)), "#2F97EA");

/** Level-Stern: rundliche Zacken, blaue Mitte für die Zahl. 140 × 136. */
export function stern(): string {
  const p: string[] = [], q = (r: number, w: number) => `${(70 + Math.cos(w) * r).toFixed(1)} ${(74 + Math.sin(w) * r).toFixed(1)}`;
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 - 0.1 + (i * Math.PI * 2) / 5, b = a + Math.PI / 5; p.push(`${i ? "L" : "M"}${q(56, a - 0.24)}Q${q(76, a)} ${q(56, a + 0.24)}L${q(43, b - 0.1)}Q${q(39, b)} ${q(43, b + 0.1)}`); }
  const klecks = "M70 46C80 43 88 48 91 54C99 57 100 68 97 76C98 87 90 95 81 96C72 101 60 99 54 94C45 91 41 81 43 72C41 62 48 54 55 52C59 47 65 45 70 46Z";
  return bild("-4 0 148 144", teil(p.join("") + "Z", "#FFC83A", { s: 8, h: 7, k: 6.5, kontur: "#8A4210", dunkel: "#F29A2A", hell: "#FFF0A0" }) + `<path d="M58 21Q64 8 74 15" fill="none" stroke="#FFFBE0" stroke-width="7"/><path d="M24 60Q34 56 46 54" fill="none" stroke="#FFF6C8" stroke-width="5" opacity=".8"/>` + `<path d="${klecks}" fill="#6FD6F2"/><path d="M52 62C58 52 74 48 84 54" fill="none" stroke="#C8F4FF" stroke-width="5" opacity=".9"/><path d="M48 80C54 92 74 97 88 88" fill="none" stroke="#35A6D8" stroke-width="6" opacity=".7"/>`);
}

/** Titelband mit gefalteten Enden. 700 × 170, wird waagerecht gestreckt eingesetzt. */
export function titelband(farbe = "#FF7A1F"): string {
  const enden = teil("M8 26Q70 14 150 22V104Q80 98 34 118Q44 90 40 72Q30 46 8 26Z", dunkler(farbe, 0.12), { s: 6, h: 4 }) + teil("M692 26Q630 14 550 22V104Q620 98 666 118Q656 90 660 72Q670 46 692 26Z", dunkler(farbe, 0.12), { s: 6, h: 4 });
  return bild("0 0 700 170", enden + `<path d="M84 40L150 22V104L98 132Z" fill="${dunkler(farbe, 0.55)}" stroke="${KONTUR}" stroke-width="6.500"/><path d="M616 40L550 22V104L602 132Z" fill="${dunkler(farbe, 0.55)}" stroke="${KONTUR}" stroke-width="6.500"/>`
    + teil("M84 38Q350 68 616 38L602 134Q350 166 98 134Z", farbe, { s: 0, h: 6, innen: `<path d="M84 122Q350 152 616 122V170H84Z" fill="${dunkler(farbe, 0.16)}"/><path d="M96 52Q350 82 604 52" fill="none" stroke="${heller(farbe, 0.4)}" stroke-width="6"/>` }));
}

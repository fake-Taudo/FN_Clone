// Das rote Luftschiff (BFB) von vorn, wie es über dem Titel auftaucht: Rumpf mit dunklen Bändern, cremefarbener Ring, dunkle
// Bugkappe, zwei Motorgondeln. Die Propeller malt die Bühne als helle Scheiben (`PROPELLER`, gemessen ab der oberen linken Ecke). 760 × 530.
import { bild, dunkler, glanz, kreis, teil } from "../stil";

export const SCHIFF = { b: 760, h: 530 };
/** Naben der Propeller und ihr Radius. */
export const PROPELLER: [number, number, number][] = [[118, 320, 78], [642, 320, 78]];
const K = "#3A0A0C", ROT = "#E0302A";

export function titelSchiff(): string {
  const flosse = (w: number) => `<g transform="rotate(${w} 380 190)">` + teil("M330 40L352-150Q380-168 408-150L430 40Z", "#B01E1C", { s: 10, h: 5, k: 9, kontur: K }) + `<path d="M380-128V30" stroke="${K}" stroke-opacity=".5" stroke-width="6"/></g>`;
  const naht = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.26; return `<path d="M${(380 + Math.cos(a) * 70).toFixed(0)} ${(236 + Math.sin(a) * 58).toFixed(0)}Q${(380 + Math.cos(a) * 150).toFixed(0)} ${(212 + Math.sin(a) * 130).toFixed(0)} ${(380 + Math.cos(a) * 212).toFixed(0)} ${(190 + Math.sin(a) * 206).toFixed(0)}" fill="none" stroke="${dunkler(ROT, 0.42)}" stroke-width="5" opacity=".7"/>`; }).join("");
  const ring = (cy: number, rx: number, ry: number, f: string, b: number, o = 1) => `<ellipse cx="380" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="${f}" stroke-width="${b}" opacity="${o}"/>`;
  const gondel = (n: number) => `<g transform="translate(380 0) scale(${n} 1)"><path d="M150 210L258 244" stroke="${K}" stroke-width="30"/><path d="M150 207L258 241" stroke="#C9CFD8" stroke-width="16"/>` + teil(kreis(262, 250, 62, 58), "#9E1D1C", { s: 14, h: 7, k: 9, kontur: K }) + teil(kreis(262, 250, 44, 41), "#F2EEE4", { s: 7, h: 0, k: 6, kontur: K }) + teil(kreis(262, 250, 30, 28), "#4A4F5E", { s: 7, h: 3, k: 5, kontur: K }) + "</g>";
  return bild("0 -70 760 530", flosse(-52) + flosse(52) + flosse(-128) + flosse(128) + gondel(-1) + gondel(1)
    + teil(kreis(380, 190, 206, 200), ROT, { s: 34, h: 14, k: 11, kontur: K, dunkel: "#8E1216", hell: "#FF6A58", innen: ring(200, 176, 168, "#8E1216", 34, 0.75) + naht + ring(222, 116, 100, "#8E1216", 26, 0.75) + ring(228, 92, 78, "#F6DFA0", 15) })
    + teil(kreis(380, 236, 70, 58), "#3A3E4C", { s: 16, h: 7, k: 8, kontur: K }) + glanz(356, 212, 22, 11, -20, 0.7) + glanz(292, 74, 56, 24, -32, 0.6)
    + teil("M330 376H430L418 424H342Z", "#4A4F5E", { s: 9, h: 5, k: 8, kontur: K, innen: `<path d="M340 392H420" stroke="#FFE27A" stroke-width="12" stroke-dasharray="14 10"/>` }));
}

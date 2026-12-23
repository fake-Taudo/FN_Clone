// Ladebild: goldene Münze mit dem Herzbaum; das Herz liegt als zweites Bild darüber, damit es schlagen kann.
// vite.config.ts setzt beide Bilder schon beim Bauen in index.html ein (`ladebild`), also steht die Münze vor dem Programm da.
import { bild, funkel, glanz, kreis, teil } from "./stil";

const BOX = "-124 -124 248 248", RAND = "#8A4300", GOLD = "#FFB20A", TIEF = "#EE8A00";
const HERZ = "M0 27C-35 2 -33 -31 -13 -31Q-4 -31 0 -20Q4 -31 13 -31C33 -31 35 2 0 27Z";

export function muenze(): string {
  const o = { k: 4, kontur: RAND, dunkel: TIEF, hell: "#FFE24A" };
  // Vier Blätter ragen schräg unter dem Rand hervor
  const blatt = [-45, 45, 135, 225].map((g) => `<g transform="rotate(${g})">` + teil("M70 -20Q104 -24 124 0Q104 24 70 20Z", "#FFA40A", { ...o, s: 5, h: 3 }) + `<path d="M84 0H112" stroke="${RAND}" stroke-width="3"/></g>`).join("");
  // Krone des Herzbaums: ein geschlossener Umriss aus Blattbüscheln
  const krone = "M-20 36C-40 44 -56 32 -52 16C-68 6 -64 -18 -48 -22C-48 -42 -28 -52 -14 -44C-4 -60 22 -58 28 -42C46 -44 58 -26 50 -12C66 -2 60 22 46 24C44 40 26 44 16 34Q0 44 -20 36Z";
  return bild(BOX, `<path d="M4-103C62-104 105-58 104 2C103 60 60 105 0 104C-60 103 -106 58 -104-2C-102-60 -56-104 4-103Z" fill="#FFE91F"/>` + blatt
    + teil(kreis(0, 0, 91), GOLD, { ...o, s: 9, h: 5, k: 5 })
    + `<g fill="none" stroke-linecap="butt"><circle r="77" stroke="#F59600" stroke-width="13"/><circle r="77" stroke="#FFD631" stroke-width="13" stroke-dasharray="13 47.500" stroke-dashoffset="6.500"/></g>`
    + teil(kreis(0, 0, 67), "#FFD02A", { ...o, s: 0, h: 4 })
    // Stamm mit Ästen und Wurzeln
    + teil("M-34 62C-18 58 -12 48 -12 34L-30 14L-20 6L-4 22H4L20 6L30 14L12 34C12 48 18 58 34 62Q0 70 -34 62Z", "#C96A08", { ...o, s: 4, h: 2.5, k: 3.5, dunkel: "#A04C00", hell: "#F09A30" })
    + `<g transform="translate(0 -8) scale(1 .96)">` + teil(krone, "#F39A12", { ...o, s: 8, h: 4, k: 4, dunkel: "#DB7500", hell: "#FFCB45", innen: [[-40, -6, -30], [-30, -30, 20], [6, -44, 60], [36, -22, 110], [46, 8, 150], [30, 26, 200], [-34, 22, -80]].map(([x, y, g]) => `<path transform="translate(${x} ${y}) rotate(${g})" d="M-9 0Q0 -9 10 0Q0 9 -9 0Z" fill="#FFCB45"/>`).join("") }) + `</g>`
    + `<path d="${HERZ}" fill="#9A4400" stroke="#9A4400" stroke-width="9"/>`
    + `<path d="M72-52A89 89 0 0 1 88-6" fill="none" stroke="#fff" stroke-width="7"/><path d="M58-68L62-64" stroke="#fff" stroke-width="7"/>` + funkel(-62, -62, 9, "#FFF6B0"));
}

/** Das schlagende Herz, gleiche Bildfläche wie die Münze; Mittelpunkt bei 50 % / 49 %. */
export const muenzherz = (): string => bild(BOX, teil(HERZ, "#FF4F8B", { s: 6, h: 3, k: 4, kontur: "#7A1238", hell: "#FF9CC0" }) + glanz(13, -19, 5, 4, 30, 0.95));

const adresse = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
/** Inhalt jedes Ladebildschirms. Das Aussehen steht in index.html, damit es vor allen anderen Dateien gilt. */
export const ladebild = (wort: string): string =>
  `<div class="lade-muenze" aria-hidden="true"><img src="${adresse(muenze())}" alt=""><img class="lade-herz" src="${adresse(muenzherz())}" alt=""></div><p class="lade-wort">${wort}</p>`;

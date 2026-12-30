// Ladebild: goldenes Ritzel mit vier Zacken. Der Ring dreht sich ruckweise weiter, das schlafende Affengesicht bleibt stehen;
// darum sind es zwei Bilder. vite.config.ts setzt sie schon beim Bauen in index.html ein (`ladebild`), also steht das Ritzel
// vor dem Programm da.
import { bild, kreis, teil } from "./stil";

const BOX = "-128 -128 256 256", RAND = "#A34B06", GOLD = "#FFB20A", TIEF = "#F59600", HELL = "#FFE73A";
const o = { k: 4, kontur: RAND, dunkel: TIEF, hell: HELL };
const dreh = (g: number, s: string) => `<g transform="rotate(${g})">${s}</g>`;

/** Der drehende Teil: gelbe, leicht unrunde Glutscheibe, vier Zacken, Reif mit hellen Feldern, weißer Glanzstrich. */
export function ritzel(): string {
  const zacke = teil("M72-30C90-25 98-16 121-4Q126 0 121 4C98 16 90 25 72 30Z", GOLD, { ...o, s: 6, h: 5 }) + `<path d="M86-7L97-4V5L86 8Z" fill="#FFCF2E"/><path d="M86-7L97-4V5L86 8" fill="none" stroke="#F08C00" stroke-width="2.5"/>`;
  return bild(BOX, `<path d="M8-105C52-106 92-76 101-34C110 8 100 58 66 86C32 112-22 114-60 90C-98 66-112 18-100-28C-90-72-42-104 8-105Z" fill="#FFE91F"/>` + [0, 90, 180, 270].map((g) => dreh(g, zacke)).join("")
    + teil(kreis(0, 0, 93), GOLD, { ...o, s: 8, h: 6, k: 4.5 })
    + `<circle r="72" fill="none" stroke="#F59600" stroke-width="3"/>` + teil(kreis(0, 0, 70), "#FFBE14", { ...o, s: 0, h: 0, k: 0 })
    // Heller Reif: Lücken, dazwischen helle Felder und feine Speichen
    + `<g fill="none" stroke-linecap="butt"><circle r="60" stroke="#F59600" stroke-width="13"/>` + [45, 135, 225, 315].map((g) => dreh(g, `<path d="M52-10L68-13V13L52 10Z" fill="#FFD631"/>`)).join("") + [0, 90, 180, 270].map((g) => dreh(g, `<path d="M52 0H68" stroke="#FFD631" stroke-width="4"/><path d="M66-34A74 74 0 0 1 74 0" stroke="#FFDA3E" stroke-width="3" opacity=".7"/>`)).join("") + `</g>`
    + teil(kreis(0, 0, 52), "#FFC61C", { ...o, s: 0, h: 0, k: 0 })
    + `<path d="M22-83C46-78 64-62 74-42C62-56 44-68 20-74Q16-80 22-83Z" fill="#fff"/><path d="M40-80C58-70 70-56 78-36" fill="none" stroke="#FFF6C0" stroke-width="3" opacity=".8"/>`);
}

/** Das schlafende Gesicht; bewegt sich nicht. */
export function schlafaffe(): string {
  const ohr = (n: 1 | -1) => `<g transform="scale(${n} 1)">` + teil("M46 6L68 8Q76 12 74 24L70 42Q66 50 56 50L44 46Z", "#FFB714", { ...o, s: 5, h: 3.5 }) + `<path d="M56 20L65 22L62 38L55 40Z" fill="#F59600"/></g>`;
  const lid = (n: 1 | -1) => `<g transform="scale(${n} 1)"><path d="M6-14C4-32 14-40 28-38C44-36 48-20 44-4C40 8 26 10 16 8C8 6 7-4 6-14Z" fill="#EE7D0E"/><path d="M8-8C12-34 38-38 45-10C38-2 18-2 8-8Z" fill="#E56C08"/><path d="M9-3Q26 5 43-3" fill="none" stroke="#9A3E04" stroke-width="4"/></g>`;
  return bild(BOX, ohr(1) + ohr(-1)
    + teil("M0-58C30-58 52-38 53-8C54 6 50 18 48 28C46 42 36 54 20 55H-20C-36 54-46 42-48 28C-50 18-54 6-53-8C-52-38-30-58 0-58Z", "#FFC21A", { ...o, s: 7, h: 6 })
    + teil("M0-24C6-38 24-42 36-34C50-24 50 4 40 18C34 26 28 28 26 32C26 42 20 46 12 46H-12C-20 46-26 42-26 32C-28 28-34 26-40 18C-50 4-50-24-36-34C-24-42-6-38 0-24Z", "#F9A01B", { ...o, s: 5, h: 4, k: 0, dunkel: "#EE8A10", hell: "#FFBE3C" })
    + lid(1) + lid(-1) + `<path d="M-26 32C-26 42-20 46-12 46H12C20 46 26 42 26 32C20 24 14 20 0 20C-14 20-20 24-26 32Z" fill="#F08C12"/><path d="M-11 31Q0 22 11 31" fill="none" stroke="#9A3E04" stroke-width="4"/><path d="M-22-50Q0-58 24-49" fill="none" stroke="#FFF3A0" stroke-width="4" opacity=".9"/>`);
}

const adresse = (svg: string) => "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg).replace(/'/g, "%27");
/** Inhalt jedes Ladebildschirms. Das Aussehen steht in index.html, damit es vor allen anderen Dateien gilt. */
export const ladebild = (wort: string): string =>
  `<div class="lade-muenze" aria-hidden="true"><span class="lade-ritzel"><img src="${adresse(ritzel())}" alt=""></span><img class="lade-gesicht" src="${adresse(schlafaffe())}" alt=""></div><p class="lade-wort">${wort}</p>`;

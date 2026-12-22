// Ranka, die Orang-Ingenieurin (Kapitel 2): orange-rötliches Fell, Schweißerbrille auf der Stirn, Kabelzöpfe.
// Porträt als SVG für Ladebildschirme, Sprechblasen und Endbildschirme; eigene Gestaltung aus einfachen Formen.

/** ruhig: kleines Porträt · jubel: Arme hoch, lacht (Sieg, Level-Up) · trost: Hand am Herzen, sanfter Blick (Niederlage). */
export type RankaStimmung = "ruhig" | "jubel" | "trost";

const INK = "#2B2D42", FELL = "#D9622B", FELL_DUNKEL = "#C8552B", HAUT = "#F4B183", KABEL = "#1B7F8C", STECKER = "#E0863C";

const zoepfe = `<path d="M24 52 C10 64 20 80 12 96" fill="none" stroke="${KABEL}" stroke-width="7"/>
    <path d="M96 52 C110 64 100 80 108 96" fill="none" stroke="${KABEL}" stroke-width="7"/>
    <rect x="5" y="92" width="14" height="10" rx="3" fill="${STECKER}"/>
    <rect x="101" y="92" width="14" height="10" rx="3" fill="${STECKER}"/>`;
const kopf = `<path d="M40 22 L46 8 L52 20 L60 6 L66 20 L74 9 L80 23" fill="${FELL_DUNKEL}"/>
    <ellipse cx="60" cy="60" rx="40" ry="38" fill="${FELL}"/>
    <ellipse cx="60" cy="70" rx="27" ry="25" fill="${HAUT}"/>
    <path d="M22 40 Q60 26 98 40" fill="none" stroke-width="7"/>
    <circle cx="45" cy="36" r="11" fill="#19D3C5"/>
    <circle cx="75" cy="36" r="11" fill="#19D3C5"/>
    <circle cx="45" cy="36" r="11" fill="none" stroke="#F2C14E" stroke-width="3"/>
    <circle cx="75" cy="36" r="11" fill="none" stroke="#F2C14E" stroke-width="3"/>`;
const glanz = `<circle cx="41" cy="32" r="3.2" fill="#fff"/><circle cx="71" cy="32" r="3.2" fill="#fff"/>`;
const augen = `<ellipse cx="49" cy="62" rx="4.5" ry="5.5" fill="${INK}" stroke="none"/>
    <ellipse cx="71" cy="62" rx="4.5" ry="5.5" fill="${INK}" stroke="none"/>`;
const augenLicht = `<circle cx="50.5" cy="60" r="1.6" fill="#fff"/><circle cx="72.5" cy="60" r="1.6" fill="#fff"/>`;
const nase = `<path d="M56 74 Q60 77 64 74" fill="none" stroke-width="3"/>`;

/** Latzhose mit Schraubenschlüssel in der Tasche. */
const rumpf = `<path d="M30 152 C28 118 40 98 60 98 C80 98 92 118 90 152 Z" fill="${FELL}"/>
    <path d="M40 152 L40 124 Q60 131 80 124 L80 152 Z" fill="${KABEL}"/>
    <path d="M42 125 L36 105 M78 125 L84 105" fill="none" stroke-width="6"/>
    <circle cx="43" cy="127" r="3" fill="#F2C14E" stroke-width="2.4"/><circle cx="77" cy="127" r="3" fill="#F2C14E" stroke-width="2.4"/>
    <path d="M52 137 h16 v11 h-16 Z" fill="#23A0B0" stroke-width="3"/>`;

/** Arm: dicke Linie mit Kontur, am Ende die Hand. */
const arm = (d: string, hx: number, hy: number) =>
  `<path d="${d}" fill="none" stroke-width="21"/><path d="${d}" fill="none" stroke="${FELL}" stroke-width="13"/><circle cx="${hx}" cy="${hy}" r="10" fill="${HAUT}"/>`;

const rahmen = (box: string, innen: string, oben: string, cls = "") =>
  `<svg viewBox="${box}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"${cls ? ` class="${cls}"` : ""}>
  <g stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${innen}</g>${oben}</svg>`;

export function rankaSvg(stimmung: RankaStimmung = "ruhig"): string {
  if (stimmung === "jubel") {
    return rahmen("-26 -30 172 182", `<g class="ranka-arm-l">${arm("M34 122 C6 112 -6 84 -8 34", -8, 22)}</g><g class="ranka-arm-r">${arm("M86 122 C114 112 126 84 128 34", 128, 22)}</g>
    ${rumpf}<g class="ranka-kopf">${zoepfe}${kopf}
    <path d="M43 64 Q49 55 55 64" fill="none" stroke-width="4"/><path d="M65 64 Q71 55 77 64" fill="none" stroke-width="4"/>${nase}
    <path d="M45 80 Q60 84 75 80 Q73 97 60 97 Q47 97 45 80 Z" fill="#8E2A3A"/><path d="M52 93 Q60 87 68 93 Q64 96.5 60 96.5 Q56 96.5 52 93 Z" fill="#FF7E93" stroke="none"/></g>`,
    `<g class="ranka-kopf">${glanz}<ellipse cx="39" cy="74" rx="5" ry="3.2" fill="#FF7E5F" opacity=".45"/><ellipse cx="81" cy="74" rx="5" ry="3.2" fill="#FF7E5F" opacity=".45"/></g>`, "ranka-jubel");
  }
  if (stimmung === "trost") {
    return rahmen("-12 -6 144 158", `<g>${arm("M35 118 C14 122 10 142 34 146", 40, 146)}</g>${rumpf}<g class="ranka-kopf">${zoepfe}${kopf}${augen}
    <path d="M41 56 Q46 50 54 49" fill="none" stroke-width="3.4"/><path d="M66 49 Q74 50 79 56" fill="none" stroke-width="3.4"/>${nase}
    <path d="M51 86 Q60 91 69 86" fill="none" stroke-width="3.5"/></g>${arm("M87 118 C110 126 100 142 70 124", 64, 119)}`,
    `<g class="ranka-kopf">${glanz}${augenLicht}</g>`, "ranka-trost");
  }
  return rahmen("0 0 120 120", `${zoepfe}${kopf}${augen}${nase}<path d="M48 84 Q60 93 72 84" fill="none" stroke-width="3.5"/>`, glanz + augenLicht);
}

// Zeichnungen der Upgrade-Seite: runde Kieselscheiben mit Kerbe (blau frei, rot als Nächstes, grau noch zu), goldene Sonnen
// für Stufe 5, das schlafende Affengesicht für noch unbekannte Upgrades und die große Bildkarte mit Strahlen und Rankenmuster.
import { KONTUR, bild, dunkler, glanz, heller, mische } from "./stil";
import { symbolInhalt } from "./symbole";

/** frei: gehört dir · offen: als Nächstes, XP reichen · teuer: als Nächstes, XP fehlen · zu: erst später dran. */
export type ScheibenArt = "frei" | "offen" | "teuer" | "zu";

/** Kiesel mit Kerbe oben links, um 60/60. */
const KIESEL = "M27 19C38 9 56 4 75 8C97 13 113 32 114 56C115 82 99 107 73 113C46 119 18 105 8 79C2 62 5 45 13 32L23 37L21 25Z";
/** Sonne mit vier Hörnern in den Ecken. */
const HORN = "M43 14C49 9 53 2 52-10C62-4 72 3 78 14Z";
const SONNE = `M60 8A52 52 0 1 0 60.1 8Z`;
const hoerner = (farbe: string, k: number) => ["", "translate(120 0) scale(-1 1) ", "translate(0 120) scale(1 -1) ", "translate(120 120) scale(-1 -1) "].map((t) => `<path transform="${t}rotate(45 60 60)" d="${HORN}" fill="${farbe}"${k ? ` stroke="${KONTUR}" stroke-width="${k}" stroke-linejoin="round"` : ""}/>`).join("");

/** Schlafendes Affengesicht um 60/60, etwa 74 hoch. */
export function schlafgesicht(farbe: string): string {
  const t = dunkler(farbe, 0.42), tt = dunkler(farbe, 0.62), hell = heller(farbe, 0.35);
  return `<g stroke-linecap="round" stroke-linejoin="round"><path d="M27 60C14 56 12 76 25 79M93 60C106 56 108 76 95 79" fill="${farbe}" stroke="${t}" stroke-width="4.500"/><path d="M60 25C84 25 97 42 96 62C95 84 80 97 60 97C40 97 25 84 24 62C23 42 36 25 60 25Z" fill="${mische(farbe, t, 0.28)}" stroke="${t}" stroke-width="4.500"/>`
    + `<path d="M31 53C31 40 55 38 57 52C58 66 53 72 44 72C35 72 31 65 31 53ZM89 53C89 40 65 38 63 52C62 66 67 72 76 72C85 72 89 65 89 53Z" fill="${mische(farbe, t, 0.62)}"/><path d="M34 57Q44 63 55 57M65 57Q76 63 86 57" fill="none" stroke="${tt}" stroke-width="5"/>`
    + `<path d="M56 75Q60 72 64 75M49 87Q60 79 71 87" fill="none" stroke="${tt}" stroke-width="4.500"/><path d="M36 36Q46 29 58 29" fill="none" stroke="${hell}" stroke-width="4" opacity=".7"/></g>`;
}

const FARBE = { frei: "#1C9BF6", offen: "#E8402A", teuer: "#E8402A", zu: "#6E6A5C" }, GOLD = "#FDB528";
const inhalt = (name: string, k = 0.86) => `<g transform="translate(60 60) scale(${k}) translate(-50 -50)">${symbolInhalt(name)}</g>`;

/** Scheibe eines Upgrades (144 × 144 mit Rand für Hörner und Glanz); `fuenf`: Stufe 5 als Sonne, `gewaehlt`: weißer Ring mit Schein. */
export function scheibe(name: string, art: ScheibenArt, gewaehlt = false, fuenf = false): string {
  const zu = art === "zu", f = fuenf ? (zu ? FARBE.zu : GOLD) : FARBE[art], schlaf = zu || (fuenf && art !== "frei"), rand = dunkler(f, 0.55);
  const schein = gewaehlt ? `<radialGradient id="g"><stop offset=".72" stop-color="#FFF6A0"/><stop offset="1" stop-color="#FFE24A" stop-opacity="0"/></radialGradient><circle cx="60" cy="60" r="78" fill="url(#g)"/><circle cx="60" cy="60" r="${fuenf ? 64 : 61}" fill="#fff"/>` : "";
  const verlauf = `<linearGradient id="v" x1="0" y1="0" x2=".35" y2="1"><stop stop-color="${heller(f, zu ? 0.18 : 0.3)}"/><stop offset=".45" stop-color="${f}"/><stop offset="1" stop-color="${dunkler(f, 0.2)}"/></linearGradient>`;
  const grund = fuenf
    ? hoerner(f, 6) + `<path d="${SONNE}" fill="url(#v)" stroke="${KONTUR}" stroke-width="3.500"/>${hoerner(f, 0)}<path d="${SONNE}" fill="url(#v)"/><circle cx="60" cy="60" r="45" fill="none" stroke="${rand}" stroke-width="3" opacity=".45"/><path d="M18 42A46 46 0 0 1 60 14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${zu ? 0.25 : 0.75}"/>`
    : `<path d="${KIESEL}" fill="url(#v)" stroke="${dunkler(f, 0.62)}" stroke-width="4" stroke-linejoin="round"/><path d="M30 24C42 13 60 9 76 13C64 13 44 17 30 32C22 41 15 52 12 64C11 50 15 38 23 41Z" fill="#fff" opacity="${zu ? 0.16 : 0.42}"/><path d="M110 62C109 84 94 104 72 108C48 113 25 101 14 82" fill="none" stroke="${dunkler(f, 0.4)}" stroke-width="4" opacity=".45"/>`;
  return bild("-12 -12 144 144", verlauf + schein + `<g transform="translate(0 4)" opacity=".3">${fuenf ? hoerner("#03102A", 0) + `<path d="${SONNE}" fill="#03102A"/>` : `<path d="${KIESEL}" fill="#03102A"/>`}</g>` + grund + (schlaf ? schlafgesicht(f) : inhalt(name)));
}

/** Große Bildkarte: zwei Tafeln mit Einschnitt in der Mitte, Lichtkegel, Rankenmuster in den Ecken, davor das Upgrade (240 × 280). */
export function bildkarte(name: string, art: ScheibenArt, fuenf: boolean): string {
  const zu = art === "zu", schlaf = zu || (fuenf && art !== "frei"), f = zu ? "#77725F" : fuenf ? "#FFAE12" : "#1E90EE", rahmen = zu ? "#A29B84" : fuenf ? "#FFDB3A" : "#8AD4FF", tief = dunkler(f, 0.34), licht = zu ? "#A8A28E" : fuenf ? "#FFD84A" : "#6FC6FF";
  const oben = "M16 4H224Q236 4 236 16V126L206 140H34L4 126V16Q4 4 16 4Z", unten = "M34 140H206L236 154V264Q236 276 224 276H16Q4 276 4 264V154Z";
  const muster = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="none" stroke="${tief}" stroke-width="8" opacity=".38"><path d="M-30 0L0-30L30 0L0 30ZM-14 0L0-14L14 0L4 10"/></g>`;
  const tafel = (d: string) => `<path d="${d}" fill="${f}" stroke="${KONTUR}" stroke-width="7" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${rahmen}" stroke-width="9" stroke-linejoin="round" transform="translate(4.500 5.300) scale(.9625)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 280">${tafel(oben)}${tafel(unten)}<clipPath id="k"><path d="M14 14H226V122L202 134V146L226 158V266H14V158L38 146V134L14 122Z"/></clipPath><g clip-path="url(#k)"><path d="M96 0H144L132 140L144 280H96L108 140ZM36 0H64L112 140L64 280H36L104 140ZM204 0H176L128 140L176 280H204L136 140Z" fill="${licht}" opacity=".55"/>${muster(52, 50, 0)}${muster(188, 50, 90)}${muster(52, 230, 180)}${muster(188, 230, 270)}<radialGradient id="s"><stop stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="120" cy="136" r="104" fill="url(#s)" opacity="${zu ? 0.25 : 0.7}"/></g>`
    + `<g transform="translate(120 136) scale(${schlaf ? 1.5 : 1.62}) translate(-60 -60)">${schlaf ? (fuenf ? `<g>${hoerner(f, 5)}<path d="${SONNE}" fill="${f}" stroke="${KONTUR}" stroke-width="3"/>${hoerner(f, 0)}<path d="${SONNE}" fill="${f}"/></g>` : `<path d="${KIESEL}" fill="${f}" stroke="${KONTUR}" stroke-width="3"/>`) + schlafgesicht(f) : inhalt(name, 0.96)}</g>${schlaf ? "" : glanz(40, 26, 12, 5, -20, 0.6)}</svg>`;
}

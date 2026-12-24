// Illustrierte Icons (100 × 100): kleine Gegenstände mit dicker Kontur, Schatten- und Lichtkante. Lesbar ab 28 px.
import { KONTUR, KONTUR_KALT, bild, dunkler, funkel, glanz, glied, heller, kreis, platte, teil, zahnkranz } from "./stil";
import { MENUE_SYMBOLE } from "./symboleMenue";
import { UPGRADE_SYMBOLE } from "./symboleUpgrades";
import { MILITAER_SYMBOLE } from "./symboleMilitaer";
import { NEUE_SYMBOLE } from "./symboleNeu";
import { ZAUBERER_SYMBOLE } from "./symboleZauberer";
import { HILFE_SYMBOLE } from "./symboleHilfe";

const STAHL = "#A3B1C9", HOLZ = "#C98743", GOLD = "#FFC83A", MESSING = "#E0A03A";
const kalt = { kontur: KONTUR_KALT };
const g = (t: string, s: string) => `<g transform="${t}">${s}</g>`;
/** Schwungstriche hinter schnellen Dingen. */
const schwung = (d: string, w = 6, farbe = "#fff") => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${w}"/>`;

/** Glatter, spitzer Kiesel. */
const kieselstein = (farbe = "#9FAEC4") => teil("M-34 12C-30-14-2-26 38-30C34 2 20 24-8 28C-24 30-36 24-34 12Z", farbe, { s: 8, h: 5, kontur: KONTUR_KALT, innen: `<path d="M-6-4Q12-16 28-20" fill="none" stroke="#fff" stroke-width="5" opacity=".85"/><path d="M-20 14l8-6M-4 18l6-4" stroke="${dunkler(farbe, 0.5)}" stroke-width="4"/>` });
const kugel = (r: number, farbe = "#7C8AA6") => teil(kreis(0, 0, r), farbe, { s: r * 0.26, h: r * 0.14, kontur: KONTUR_KALT, innen: glanz(r * 0.3, -r * 0.42, r * 0.24, r * 0.15, -35, 0.95) });

const S: Record<string, () => string> = {
  // ---------- Schleuder-Späher ----------
  kiesel: () => schwung("M8 74L26 60M14 90L34 72M34 94L46 82") + g("translate(52 50)", kieselstein()) + funkel(80, 66, 12) + funkel(66, 84, 7) + funkel(24, 34, 8),
  fernrohr: () => g("translate(50 52) rotate(-32)", teil(platte(-44, -11, 26, 22, 5), "#8A5328") + teil(platte(-22, -15, 30, 30, 6), MESSING, { innen: `<path d="M-12-20V20M0-20V20" stroke="${dunkler(MESSING)}" stroke-width="4"/>` }) + teil("M6-19L36-25Q42 0 36 25L6 19Z", "#B06A32", { innen: `<path d="M14-24V24" stroke="${GOLD}" stroke-width="7"/>` }) + `<ellipse cx="37" cy="0" rx="9" ry="25" fill="#BDF3FF" stroke="${KONTUR}" stroke-width="6.500"/><path d="M34-12l6 18" stroke="#fff" stroke-width="5"/>`) + funkel(84, 72, 10) + funkel(18, 26, 8),
  kugel: () => schwung("M8 82L30 64M8 62L22 52M30 94L46 80") + g("translate(56 46)", kugel(32, "#6F7D9B") + `<path d="M-20 12a24 24 0 0 0 30 12" fill="none" stroke="${GOLD}" stroke-width="6"/>`) + funkel(86, 82, 9),
  pfeile: () => { // Doppelschleuder: zwei Kiesel aus einer Gabel
    const gabel = teil("M38 94L41 66C26 60 17 46 18 27Q26 20 34 27C34 40 41 48 50 49C59 48 66 40 66 27Q74 20 82 27C83 46 74 60 59 66L62 94Q50 101 38 94Z", HOLZ, { innen: `<path d="M47 92V62M26 34q3 15 14 23" fill="none" stroke="${dunkler(HOLZ)}" stroke-width="4"/>` });
    return `<path d="M26 30L50 40L74 30" fill="none" stroke="${KONTUR}" stroke-width="13"/><path d="M26 30L50 40L74 30" fill="none" stroke="#E2503C" stroke-width="5.500"/>` + gabel + g("translate(34 14) scale(.42) rotate(-12)", kieselstein("#B9C6DA")) + g("translate(70 14) scale(.42) rotate(-12)", kieselstein("#B9C6DA"));
  },
  krone: () => g("translate(50 52)", `<path d="M0-46L10-20L38-30L26-4L46 10L22 16L24 44L0 28L-24 44L-22 16L-46 10L-26-4L-38-30L-10-20Z" fill="#fff" opacity=".55"/>`) + teil("M14 74L10 32L30 48L50 20L70 48L90 32L86 74Q50 86 14 74Z", GOLD, { s: 8, h: 5, innen: `<path d="M12 66Q50 78 88 66" fill="none" stroke="${dunkler(GOLD, 0.25)}" stroke-width="5"/>` }) + [[10, 30], [50, 18], [90, 30]].map(([x, y]) => teil(kreis(x, y, 6.5), "#FFE58A", { s: 3, h: 0, k: 5.5 })).join("") + teil("M50 48L60 58L50 70L40 58Z", "#E2413F", { s: 3, h: 2, k: 5 }) + `<circle cx="28" cy="62" r="4.500" fill="#4FD5C2" stroke="${KONTUR}" stroke-width="3.500"/><circle cx="72" cy="62" r="4.500" fill="#4FD5C2" stroke="${KONTUR}" stroke-width="3.500"/>`,
  feder: () => { // Gummiband-Spanner: gespanntes rotes Band zwischen zwei Holzpflöcken
    const pflock = (x: number) => teil(platte(x - 9, 16, 18, 68, 7), HOLZ, { innen: `<path d="M${x - 2} 24v50" stroke="${dunkler(HOLZ)}" stroke-width="4"/>` });
    const b = "M20 34Q50 44 80 34M20 66Q50 56 80 66";
    return pflock(20) + pflock(80) + `<path d="${b}" fill="none" stroke="${KONTUR}" stroke-width="19"/><path d="${b}" fill="none" stroke="#E2503C" stroke-width="8"/><path d="M26 34Q50 42 74 33" fill="none" stroke="#FFB49E" stroke-width="3"/>` + `<path d="M50 6v14M34 9l5 11M66 9l-5 11M50 94V80M34 91l5-11M66 91l-5-11" stroke="#fff" stroke-width="5.500"/>`;
  },
  uhr: () => schwung("M4 40H16M2 54H12M6 68H18", 6) + g("translate(56 54)", teil(platte(-7, -50, 14, 14, 4), STAHL, { ...kalt, s: 3, h: 2, k: 5.5 }) + g("rotate(38)", teil(platte(-6, -48, 12, 12, 4), STAHL, { ...kalt, s: 3, h: 2, k: 5.5 })) + teil(kreis(0, 0, 36), GOLD, { s: 8, h: 5 }) + teil(kreis(0, 0, 25), "#FFF8E4", { s: 4, h: 0, k: 5, dunkel: "#E3D2B0" }) + `<path d="M0 0V-25A25 25 0 0 1 22 12Z" fill="#6FD35B"/><path d="M0-16V0L13 8" fill="none" stroke="${KONTUR}" stroke-width="6"/><circle r="4.500" fill="${KONTUR}"/>`),
  trommel: () => g("translate(50 52)", teil(kreis(0, 0, 40), "#B9773A", { s: 8, h: 5 }) + Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 2; return teil(kreis(Math.cos(a) * 24, Math.sin(a) * 24, 9.5), i === 0 ? "#3A1D0C" : "#A9B7CE", { s: i ? 3 : 0, h: i ? 2 : 0, k: 5, kontur: i ? KONTUR_KALT : KONTUR }); }).join("") + teil(kreis(0, 0, 8), GOLD, { s: 3, h: 2, k: 5 })) + schwung("M88 22Q97 38 94 54M12 78Q3 62 6 46", 6),
  motor: () => schwung("M4 26H34M10 44H28M4 62H34M12 80H30", 6.5) + [24, 50, 76].map((y, i) => g(`translate(${62 + (i % 2) * 8} ${y}) scale(.6) rotate(26)`, kieselstein(i === 1 ? "#FFB347" : "#B9C6DA"))).join(""),
  zahnrad: () => g("translate(46 52)", teil(zahnkranz(0, 0, 38, 28, 9), MESSING, { s: 7, h: 5 }) + teil(kreis(0, 0, 14), "#8A5328", { s: 4, h: 0, k: 5.5 })) + glied("M46 52L80 28", STAHL, 9, { kontur: KONTUR_KALT }) + glied("M80 28V10", "#B0642C", 11),
  brille: () => `<path d="M4 50Q10 34 26 40M96 50Q90 34 74 40" fill="none" stroke="${KONTUR}" stroke-width="16"/><path d="M4 50Q10 34 26 40M96 50Q90 34 74 40" fill="none" stroke="#2D9A50" stroke-width="6.500"/>` + teil(platte(42, 44, 16, 14, 4), MESSING, { s: 3, h: 2, k: 5.5 }) + [28, 72].map((x) => teil(kreis(x, 52, 23), MESSING, { s: 5, h: 4 }) + teil(kreis(x, 52, 14), "#5FE0C4", { s: 5, h: 0, k: 5, dunkel: "#1F9C93", innen: `<path d="M${x - 14} 58L${x + 4} 38L${x + 11} 43L${x - 7} 65Z" fill="#fff" opacity=".8"/>` })).join("") + funkel(88, 22, 10) + funkel(14, 82, 8),
  auge: () => g("translate(50 50)", teil(kreis(0, 0, 38), "#51607E", { ...kalt, s: 7, h: 5 }) + teil(kreis(0, 0, 27), "#7C1230", { s: 0, h: 0, k: 5.5, kontur: KONTUR_KALT, innen: `<circle r="21" fill="#D21F3C"/><circle r="13" fill="#FF6A3D"/><circle r="6.500" fill="#FFE48A"/>` + glanz(9, -13, 8, 5, -35, 0.9) }) + `<path d="M0-44V-34M0 44V34M-44 0H-34M44 0H34" stroke="#fff" stroke-width="6"/>`),
  ziel: () => g("translate(48 54)", teil(kreis(0, 0, 38), "#F4F7FF", { s: 7, h: 0, dunkel: "#C6CFE4" }) + `<circle r="27" fill="#E2413F"/><circle r="16.500" fill="#fff"/><circle r="7.500" fill="#E2413F"/><circle r="38" fill="none" stroke="${KONTUR}" stroke-width="6.500"/>`) + g("translate(70 32) scale(.62)", kieselstein("#FFD34D")) + schwung("M92 10L84 18", 6),
  netz: () => { const p: [number, number][] = [[50, 18], [84, 40], [72, 82], [28, 82], [16, 40]]; const l = p.map(([x, y]) => `M50 52L${x} ${y}`).join("") + `M${p.map((q) => q.join(" ")).join("L")}Z`;
    return `<path d="${l}" fill="none" stroke="${KONTUR_KALT}" stroke-width="12"/><path d="${l}" fill="none" stroke="#6FE3F5" stroke-width="5"/>` + p.map(([x, y]) => teil(kreis(x, y, 10), "#FF7A4A", { s: 3, h: 2.5, k: 5.5 })).join("") + teil(kreis(50, 52, 14), GOLD, { s: 4, h: 3 }); },
  schuessel: () => teil("M34 94L46 66H60L70 94Z", STAHL, { ...kalt, s: 5, h: 3 }) + g("translate(48 46) rotate(-38)", teil("M-40-6C-36 26 36 26 40-6Z", "#E9EEF8", { ...kalt, s: 7, h: 0, dunkel: "#A8B5CE" }) + `<ellipse cy="-6" rx="40" ry="11" fill="#C9D4E8" stroke="${KONTUR_KALT}" stroke-width="6"/><path d="M0-6V-30" stroke="${KONTUR_KALT}" stroke-width="7"/>` + teil(kreis(0, -34, 7.5), "#E2413F", { s: 2, h: 2, k: 5 })) + schwung("M70 14Q82 18 86 30M76 2Q94 8 99 26", 6),
  // ---------- Menü und Anzeige ----------
  zahnradgrau: () => g("translate(50 50)", teil(zahnkranz(0, 0, 44, 32, 8, 0.2), "#C3D2EA", { ...kalt, s: 8, h: 5 }) + teil(kreis(0, 0, 15), "#2F9BEF", { ...kalt, s: 5, h: 0 })),
  buch: () => teil("M18 16L70 8Q78 8 80 16L88 78Q88 84 82 86L30 95Q20 96 18 86L10 26Q10 18 18 16Z", "#7B4FC9", { s: 8, h: 5, innen: `<path d="M22 14L32 96" stroke="${dunkler("#7B4FC9")}" stroke-width="8"/>` }) + `<path d="M30 94L84 85" stroke="${KONTUR}" stroke-width="16"/><path d="M31 93L83 84.500" stroke="#FFF4DA" stroke-width="7"/>` + g("translate(55 46) rotate(-8)", teil(zahnkranz(0, 0, 21, 15, 7), GOLD, { s: 4, h: 3, k: 5 }) + `<path d="M0 8C-10-2-6-10 0-12C6-10 10-2 0 8Z" fill="#4FA33A" stroke="${KONTUR}" stroke-width="3.500"/>`),
  info: () => teil(kreis(50, 50, 40), "#2F9BEF", { s: 8, h: 5 }) + `<path d="M50 46V72" stroke="${KONTUR}" stroke-width="21"/><circle cx="50" cy="27" r="9.500" fill="${KONTUR}"/><path d="M50 46V72" stroke="#fff" stroke-width="11"/><circle cx="50" cy="27" r="6" fill="#fff"/>`,
  pokal: () => `<path d="M24 24H8Q8 50 32 52M76 24H92Q92 50 68 52" fill="none" stroke="${KONTUR}" stroke-width="17"/><path d="M24 24H8Q8 50 32 52M76 24H92Q92 50 68 52" fill="none" stroke="${GOLD}" stroke-width="6.500"/>` + teil("M40 58H60L64 78H36Z", dunkler(GOLD, 0.16), { s: 4, h: 0 }) + teil(platte(26, 76, 48, 16, 5), "#8A5328") + teil("M20 12H80C82 44 70 64 50 64C30 64 18 44 20 12Z", GOLD, { s: 8, h: 5, innen: `<path d="M66 20Q68 40 58 52" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/>` }) + g("translate(48 35) scale(.8)", `<path d="M0 14C-16-2-10-16 0-20C10-16 16-2 0 14Z" fill="#4FA33A" stroke="${KONTUR}" stroke-width="5"/>`),
  herz: () => teil("M50 90C14 66 6 46 8 32C10 14 36 6 50 28C64 6 90 14 92 32C94 46 86 66 50 90Z", "#F0423F", { s: 9, h: 5, innen: glanz(72, 28, 9, 6, 30, 0.9) }),
  banane: () => { const b = "M76 6L90 10L87 26C98 60 68 96 26 94C12 93 4 84 8 74C38 74 58 54 60 26C64 18 72 14 76 6Z"; return teil(b, "#FFD21F", { s: 9, h: 5, dunkel: "#E59A12", innen: `<path d="M76 30C78 58 54 80 18 84" fill="none" stroke="#D98B10" stroke-width="4"/><path d="M70 34C68 54 50 70 30 74" fill="none" stroke="#FFF3A0" stroke-width="6"/><path d="M70 0L96 8L88 20L70 17Z" fill="#7A4A1E"/><path d="M0 70L15 74L16 90L2 92Z" fill="#7A4A1E"/>` }); },
  blitz: () => teil("M58 4L16 56H44L34 96L84 38H54Z", "#FFFFFF", { s: 6, h: 0, dunkel: "#FFE2A0" }),
  spielen: () => teil("M24 14Q24 4 34 9L86 43Q94 50 86 57L34 91Q24 96 24 86Z", "#FFFFFF", { s: 7, h: 0, dunkel: "#CFE6C2" }),
  vor: () => [6, 48].map((x) => teil(`M${x} 20Q${x} 10 ${x + 9} 15L${x + 43} 44Q${x + 49} 50 ${x + 43} 56L${x + 9} 85Q${x} 90 ${x} 80Z`, "#FFFFFF", { s: 6, h: 0, dunkel: "#CFE6C2" })).join(""),
  zurueck: () => teil("M44 14V32H62Q88 34 88 60Q88 84 62 86H48V68H60Q70 68 70 60Q70 51 60 51H44V70L10 42Z", "#FFFFFF", { s: 5, h: 0, dunkel: "#BFE0FF", kontur: "#123A66" }),
  schloss: () => `<path d="M28 48V34a22 22 0 0 1 44 0V48" fill="none" stroke="${KONTUR_KALT}" stroke-width="24"/><path d="M28 48V34a22 22 0 0 1 44 0V48" fill="none" stroke="#C5CEDF" stroke-width="11"/>` + teil("M14 52Q14 44 24 44H76Q86 44 86 52V66C86 86 70 95 50 95C30 95 14 86 14 66Z", GOLD, { s: 8, h: 5 }) + `<path d="M50 74V82" stroke="${KONTUR}" stroke-width="8"/><circle cx="50" cy="66" r="8" fill="${KONTUR}"/>`,
  schichten: () => { const p = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 - 0.3, r = i % 2 ? 21 : 46; return `${i ? "L" : "M"}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`; }).join("") + "Z"; return teil(p, "#FFFFFF", { s: 5, h: 0, dunkel: "#FFD9A8" }); },
  haken: () => `<path d="M16 52L40 76L86 24" fill="none" stroke="${KONTUR}" stroke-width="30"/><path d="M16 52L40 76L86 24" fill="none" stroke="#6BD63A" stroke-width="16"/><path d="M20 50L41 71L84 22" fill="none" stroke="#C9F59A" stroke-width="4"/>`,
  schliessen: () => `<path d="M22 22L78 78M78 22L22 78" stroke="${KONTUR}" stroke-width="30"/><path d="M22 22L78 78M78 22L22 78" stroke="#fff" stroke-width="16"/>`,
  ...UPGRADE_SYMBOLE,
  ...NEUE_SYMBOLE, ...MILITAER_SYMBOLE, ...ZAUBERER_SYMBOLE, ...HILFE_SYMBOLE,
  ...MENUE_SYMBOLE,
};

export const hatSymbol = (name: string): boolean => name in S;
export const SYMBOLE = Object.keys(S);
/** Zeichnung ohne Rahmen, 100 × 100 (für zusammengesetzte Bilder). */
export const symbolInhalt = (name: string): string => (S[name] ?? S.info)();
export const symbol = (name: string): string => bild("-2 -2 104 104", (S[name] ?? S.info)());

/** Scheibe hinter Upgrade-Icons: weiche Zahnradblüte. Farbe je Zustand. */
export type ScheibenArt = "frei" | "offen" | "teuer" | "zu" | "meister";
const SCHEIBE: Record<ScheibenArt, string> = { frei: "#2C8DEB", offen: "#3FA62E", teuer: "#F0562B", zu: "#5E6B66", meister: "#A8946B" };
function bluete(r: number, tiefe: number, n = 8): string {
  const p: string[] = [];
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, b = a + Math.PI / n, m = (a + b) / 2, rr = i % 2 ? r - tiefe : r, rn = i % 2 ? r : r - tiefe; if (!i) p.push(`M${(60 + Math.cos(a) * rr).toFixed(1)} ${(60 + Math.sin(a) * rr).toFixed(1)}`); p.push(`Q${(60 + Math.cos(m) * r * 1.005).toFixed(1)} ${(60 + Math.sin(m) * r * 1.005).toFixed(1)} ${(60 + Math.cos(b) * rn).toFixed(1)} ${(60 + Math.sin(b) * rn).toFixed(1)}`); }
  return p.join("") + "Z";
}
/** Upgrade-Icon auf seiner Scheibe (120 × 120). Gesperrtes ist entsättigt, Stufe 5 sitzt auf einer Steinblüte. */
export function scheibe(name: string, art: ScheibenArt, gewaehlt = false): string {
  const f = SCHEIBE[art], d = bluete(54, 6), zu = art === "zu" || art === "meister";
  const licht = zu ? "" : `<path d="M60 60L30-10H90ZM60 60L130 30V90ZM60 60L30 130H90ZM60 60L-10 30V90Z" fill="#fff" opacity=".13"/>`;
  return bild("-4 -4 128 128", (gewaehlt ? `<path d="${d}" fill="none" stroke="#FFE45C" stroke-width="20" opacity=".55"/><path d="${d}" fill="none" stroke="#fff" stroke-width="14"/>` : "")
    + teil(d, f, { s: 7, h: 5, k: gewaehlt ? 0 : 6, kontur: zu ? "#2A302E" : KONTUR, dunkel: dunkler(f, 0.35), hell: heller(f, 0.4), innen: licht })
    + (art === "meister" ? `<path d="${bluete(43, 4)}" fill="none" stroke="${dunkler(f, 0.35)}" stroke-width="4"/>` : "")
    + `<g transform="translate(60 60) scale(.78) translate(-50 -50)"${zu ? ` filter="url(#zu)" opacity="${art === "meister" ? ".62" : ".8"}"` : ""}>${(S[name] ?? S.info)()}</g>`
    + (zu ? `<filter id="zu"><feColorMatrix type="matrix" values=".30 .45 .12 0 0 .30 .45 .12 0 0 .28 .42 .14 0 0 0 0 0 1 0"/></filter>` : ""));
}

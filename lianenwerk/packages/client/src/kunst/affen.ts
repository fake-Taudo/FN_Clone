// Große Affen-Illustrationen (Panel, Upgrade-Baum, Menüknöpfe). Eigene Figur: birnenförmiger Kopf, herzförmige helle
// Gesichtsmaske, farbige Iris, Blattschopf und Ringelschwanz. Blick nach rechts, Licht von oben rechts.
import { KONTUR, KONTUR_KALT, bild, dunkler, glanz, glied, heller, kreis, mische, platte, teil } from "./stil";

export type Miene = "entschlossen" | "froh" | "frech" | "stolz";
export interface KopfOpt {
  fell: string; haut?: string; iris?: string; miene?: Miene; dreh?: number;
  /** Blattschopf oben; aus, wenn ein Hut sitzt. */
  schopf?: boolean;
  /** Vor dem Schädel, hinter dem Gesicht (Mähne) · auf dem Kopf (Brille, Helm). */
  hinten?: string; vorn?: string; ohren?: boolean;
  /** Schatten, den Helm oder Hut auf das Gesicht wirft. */
  schatten?: string;
}
const HAUT = "#F8D3A2";
const SCHAEDEL = "M-2-80C52-82 86-44 86 6C86 52 50 80 0 80C-50 80-86 52-86 6C-86-44-54-78-2-80Z";
const MASKE = "M10-30C-2-58-50-58-60-20C-66 6-56 20-42 28C-50 60-18 76 12 76C44 76 72 60 64 28C76 20 82 4 76-20C68-58 22-58 10-30Z";

function ohr(x: number, y: number, r: number, fell: string, haut: string): string {
  return teil(kreis(x, y, r, r * 1.08), fell, { s: 5, h: 3 }) + `<ellipse cx="${x + 1}" cy="${y + 2}" rx="${r * 0.56}" ry="${r * 0.62}" fill="${dunkler(haut, 0.24)}"/><path d="M${x - r * 0.2} ${y - r * 0.28}q${r * 0.5} ${r * 0.1} ${r * 0.3} ${r * 0.75}" fill="none" stroke="${dunkler(haut, 0.5)}" stroke-width="3.5"/>`;
}

function auge(x: number, y: number, rx: number, ry: number, iris: string, miene: Miene, links: boolean, fell: string): string {
  const px = x + 5, py = y + (miene === "stolz" ? -1 : 2), zu = miene === "frech" && !links;
  if (zu) return `<path d="M${x - 19} ${y + 4}Q${x} ${y - 17} ${x + 19} ${y + 2}" fill="none" stroke="${KONTUR}" stroke-width="7.5"/><path d="M${x + 15} ${y - 2}l9-6M${x + 11} ${y - 8}l5-9" stroke="${KONTUR}" stroke-width="4.500"/>`;
  const lid = miene === "entschlossen" || miene === "frech"
    ? (links ? `M${x - 32} ${y - 40}H${x + 32}V${y - 3}L${x - 32} ${y - 27}Z` : `M${x - 32} ${y - 40}H${x + 32}V${y - 27}L${x - 32} ${y - 3}Z`)
    : miene === "stolz" ? `M${x - 32} ${y - 40}H${x + 32}V${y - 12}Q${x} ${y - 20} ${x - 32} ${y - 12}Z` : "";
  const auf = `<circle cx="${px}" cy="${py}" r="14" fill="${iris}"/><path d="M${px - 14} ${py}a14 14 0 0 1 28 0a14 9 0 0 0-28 0Z" fill="${dunkler(iris, 0.42)}"/><circle cx="${px}" cy="${py}" r="14" fill="none" stroke="${KONTUR}" stroke-width="3"/><ellipse cx="${px}" cy="${py}" rx="7" ry="8" fill="${KONTUR}"/><circle cx="${px + 5}" cy="${py - 6}" r="4.700" fill="#fff"/><circle cx="${px - 5}" cy="${py + 6}" r="2.300" fill="#fff" opacity=".8"/>`;
  return teil(kreis(x, y, rx, ry), "#FFFFFF", { s: 5, h: 0, dunkel: "#CFD8EE", k: 5.5, innen: auf + (lid ? `<path d="${lid}" fill="${mische(fell, HAUT, 0.35)}" stroke="${KONTUR}" stroke-width="5"/>` : "") });
}

function braue(x: number, y: number, dreh: number, farbe: string): string {
  return `<path d="M-21 3Q-3-12 21-5Q24 3 17 6Q-2-1-17 9Q-24 9-21 3Z" fill="${farbe}" transform="translate(${x} ${y}) rotate(${dreh})"/>`;
}

const MUND: Record<Miene, string> = {
  entschlossen: `<path d="M-12 50Q14 62 42 44" fill="none" stroke="${KONTUR}" stroke-width="6"/><path d="M39 38q8 3 7 11" fill="none" stroke="${KONTUR}" stroke-width="4.500"/>`,
  froh: "", frech: "",
  stolz: `<path d="M-10 48Q14 66 40 46" fill="none" stroke="${KONTUR}" stroke-width="6"/><path d="M-15 44q3 6 6 7M44 42q-2 6-6 7" fill="none" stroke="${KONTUR}" stroke-width="4.500"/>`,
};
const LACHEN = teil("M-16 40Q14 50 46 36Q47 66 17 69Q-13 68-16 40Z", "#8B2230", { s: 0, h: 0, k: 5.5, innen: `<path d="M-6 66Q14 48 38 60V80H-6Z" fill="#F2727F"/><path d="M-14 38Q14 50 46 35L43 45Q15 57-11 48Z" fill="#fff"/>` });

/** Kopf um (0,0), etwa 172 breit. */
export function kopf(o: KopfOpt): string {
  const haut = o.haut ?? HAUT, m = o.miene ?? "froh", brauenfarbe = dunkler(o.fell, 0.55);
  const schopf = o.schopf === false ? "" : teil("M-20-70C-44-84-48-108-36-124C-22-116-10-104-6-88C-8-108 4-128 22-134C30-116 26-98 14-84C24-96 40-102 54-98C50-82 36-70 18-66Z", o.fell, { s: 5, h: 4, innen: `<path d="M-34-116Q-18-96-10-74M20-126Q10-100 6-76M50-94Q32-86 16-70" fill="none" stroke="${dunkler(o.fell)}" stroke-width="4"/>` });
  const zorn = m === "entschlossen" ? 14 : m === "frech" ? 8 : m === "stolz" ? -2 : -8;
  return `<g transform="rotate(${o.dreh ?? 0})">${o.hinten ?? ""}${o.ohren === false ? "" : ohr(84, 0, 21, o.fell, haut) + ohr(-86, 6, 27, o.fell, haut)}${schopf}`
    + teil(SCHAEDEL, o.fell, { s: 11, h: 5 })
    + teil(MASKE, haut, { s: 6, h: 0, k: 0, dunkel: mische(haut, "#C8683A", 0.34), innen: (o.schatten ? `<path d="${o.schatten}" fill="${mische(haut, "#C8683A", 0.4)}"/>` : "") + `<ellipse cx="-38" cy="36" rx="13" ry="9" fill="#F08A6A" opacity=".55"/><ellipse cx="66" cy="32" rx="10" ry="8" fill="#F08A6A" opacity=".5"/>` })
    + `<path d="${MASKE}" fill="none" stroke="${dunkler(o.fell, 0.4)}" stroke-width="3"/>`
    + auge(-20, -8, 24, 28, o.iris ?? "#6FA83A", m, true, o.fell) + auge(42, -9, 22, 27, o.iris ?? "#6FA83A", m, false, o.fell)
    + braue(-24, m === "froh" ? -50 : -44, zorn, brauenfarbe) + braue(46, m === "froh" ? -50 : m === "frech" ? -34 : -44, -zorn, brauenfarbe)
    + `<path d="M7 25Q14 19 24 24Q22 32 15 32Q8 32 7 25Z" fill="${dunkler(haut, 0.72)}"/>` + (MUND[m] || LACHEN)
    + (o.vorn ?? "") + `</g>`;
}

/** Hand: Handfläche mit drei Fingern, Daumen oben. */
export function hand(x: number, y: number, dreh: number, haut = HAUT, spiegel = 1): string {
  return `<g transform="translate(${x} ${y}) rotate(${dreh}) scale(1 ${spiegel})">` + teil("M-15-9C-8-20 6-20 13-15C24-17 29-11 26-5C31-2 31 5 26 8C25 16 16 18 8 16C-2 20-14 14-15 6Z", haut, { s: 4, h: 2, k: 6 })
    + `<path d="M12-5h13M12 6h12" stroke="${dunkler(haut, 0.5)}" stroke-width="3.500" fill="none"/></g>`;
}
/** Fuß mit Zehen, Blick nach rechts. */
export function fuss(x: number, y: number, dreh = 0, haut = HAUT): string {
  return `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil("M-19 10C-24-8-8-16 6-13C24-12 38-4 38 6C38 13 32 14 26 14H-10C-16 14-18 13-19 10Z", haut, { s: 4, h: 2, k: 6 }) + `<path d="M24 0q5 3 4 9M14-2q5 3 4 10" stroke="${dunkler(haut, 0.5)}" stroke-width="3.500" fill="none"/></g>`;
}
/** Ringelschwanz: Grundfarbe mit dunklen Ringen und hellem Ende. */
export function schwanz(d: string, fell: string, ringe: string): string {
  return glied(d, fell, 15) + `<path d="${d}" fill="none" stroke="${dunkler(fell, 0.42)}" stroke-width="15" stroke-linecap="butt" stroke-dasharray="${ringe}"/>`;
}

/** Rumpf mit Bauch, Mitte (150,250). `kleid` liegt auf den Rumpf beschnitten. */
export function rumpf(fell: string, kleid = ""): string {
  return teil("M112 214C122 200 178 198 190 214C202 236 202 276 188 292C172 304 128 304 112 292C98 274 100 236 112 214Z", fell, { s: 8, h: 3, innen: `<ellipse cx="156" cy="258" rx="28" ry="36" fill="${HAUT}"/>${kleid}` });
}

// ---------- Kopfbedeckungen ----------

/** Schutzbrille auf der Stirn. */
const stirnbrille = (glas: string, rahmen: string, y = -66) =>
  `<path d="M-83-14Q-80-52-40 ${y + 4}L56 ${y - 2}Q82-44 85-10" fill="none" stroke="${KONTUR}" stroke-width="18"/><path d="M-83-14Q-80-52-40 ${y + 4}L56 ${y - 2}Q82-44 85-10" fill="none" stroke="${rahmen}" stroke-width="8"/>`
  + [[-22, y, 25], [36, y - 4, 23]].map(([x, yy, r]) => teil(kreis(x, yy, r), "#C98A3C", { s: 4, h: 3 }) + teil(kreis(x, yy, r - 9), glas, { s: 4, h: 0, k: 4.5, dunkel: dunkler(glas, 0.35), innen: `<path d="M${x - 14} ${yy + 6}L${x + 6} ${yy - 14}L${x + 13} ${yy - 8}L${x - 7} ${yy + 13}Z" fill="#fff" opacity=".75"/>` })).join("");

// ---------- Köpfe (auch einzeln für runde Knöpfe) ----------

const koepfe: Record<string, () => string> = {
  T01: () => {
    const f = "#B0642C";
    return kopf({ fell: f, miene: "entschlossen", iris: "#4FA33A", dreh: -5, vorn: stirnbrille("#5FE0C4", "#2D9A50") });
  },
  T02: () => {
    const f = "#9A5B34", lila = "#8E4FC4", dorn = "#C58BF2";
    const stachel = (x: number, y: number, w: number, dreh: number, farbe = dorn, l = 58) => `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil(`M${-w} 0Q${-w * 0.5} ${-l * 0.5} 0 ${-l}Q${w * 0.5} ${-l * 0.5} ${w} 0Z`, farbe, { s: 4, h: 3, k: 6, innen: `<path d="M${-w} 0L0-14L${w} 0Z" fill="${dunkler(farbe, 0.45)}"/>` }) + `</g>`;
    const helm = stachel(-60, -40, 13, -62) + stachel(74, -40, 12, 58) + stachel(-34, -68, 14, -32) + stachel(48, -70, 13, 28) + stachel(6, -78, 16, -3, dorn, 66)
      + teil("M-88-6C-92-60-52-92 2-92C56-92 94-58 88-8C80-26 62-38 40-42C20-46-16-46-38-40C-62-34-80-22-88-6Z", lila, { s: 8, h: 5, innen: `<path d="M-78-24Q-40-66 6-64Q56-66 80-26" fill="none" stroke="${dunkler(lila)}" stroke-width="5"/><path d="M-50-72Q-20-88 14-86" fill="none" stroke="#fff" opacity=".45" stroke-width="7"/>` });
    return kopf({ fell: f, miene: "frech", iris: "#9B5BD6", dreh: 5, schopf: false, schatten: "M-80-60H90V-26Q10-46-66-14Z", vorn: helm });
  },
  T05: () => {
    const f = "#A9683A", gelb = "#FFC928";
    const helm = `<g transform="translate(0 -13)">` + teil("M-84-22C-86-74-46-98 2-98C52-98 90-72 86-24Z", gelb, { s: 9, h: 6, innen: `<path d="M-16-100Q-26-60-22-20M24-100Q34-60 30-20" fill="none" stroke="${dunkler(gelb, 0.22)}" stroke-width="6"/><path d="M-62-52Q-50-78-28-86" fill="none" stroke="#fff" stroke-width="8" opacity=".8"/>` })
      + teil("M-94-20C-40-38 50-38 98-22C106-14 98-4 88-6C40-20-40-18-84-4C-98-4-102-14-94-20Z", gelb, { s: 4, h: 3 })
      + teil(platte(-6, -78, 44, 40, 12), "#7C8BA3", { s: 4, h: 3, kontur: KONTUR_KALT }) + teil(kreis(17, -58, 14), "#FFF6B8", { s: 0, h: 0, k: 5, innen: `<circle cx="17" cy="-58" r="8" fill="#fff"/>` }) + `</g>`;
    return kopf({ fell: f, miene: "froh", iris: "#2F9FD0", dreh: -5, schopf: false, schatten: "M-80-60H90V-26Q10-44-70-20Z", vorn: helm });
  },
  H01: () => {
    const f = "#D9752A", maehne = "#FFB52E";
    const zacken = Array.from({ length: 17 }, (_, i) => { const a = (i / 17) * Math.PI * 2 - Math.PI / 2, b = a + Math.PI / 17, u = Math.sin(a) > 0.35 ? 0.86 : 1, r = (120 + (i % 2) * 14) * u; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r * 0.96).toFixed(1)}Q${(Math.cos(b) * 104).toFixed(1)} ${(Math.sin(b) * 100).toFixed(1)} ${(Math.cos(b + 0.04) * 94).toFixed(1)} ${(Math.sin(b + 0.04) * 90).toFixed(1)}`; }).join("") + "Z";
    const mitte = Array.from({ length: 17 }, (_, i) => { const a = (i / 17) * Math.PI * 2 - Math.PI / 2; return `M${(Math.cos(a) * 88).toFixed(1)} ${(Math.sin(a) * 86).toFixed(1)}L${(Math.cos(a) * 112).toFixed(1)} ${(Math.sin(a) * 107).toFixed(1)}`; }).join("");
    const reif = `<path d="M-82-26Q-40-58 4-58Q54-58 84-28" fill="none" stroke="${KONTUR}" stroke-width="21"/><path d="M-82-26Q-40-58 4-58Q54-58 84-28" fill="none" stroke="#F6D25A" stroke-width="9"/>` + teil("M8-80L26-60L8-36L-10-60Z", "#3FD0A2", { s: 4, h: 3, k: 6, innen: glanz(13, -65, 5, 3, -40) });
    return kopf({ fell: f, miene: "stolz", iris: "#E08A1C", dreh: -3, schopf: false, ohren: false, hinten: teil(zacken, maehne, { s: 10, h: 6, innen: `<path d="${mitte}" stroke="${dunkler(maehne, 0.28)}" stroke-width="6"/>` }), vorn: reif });
  },
  ranka: () => {
    const f = "#E2672B", kabel = "#1D93A3";
    const zopf = (s: 1 | -1) => glied(s < 0 ? "M-74 22C-112 40-90 76-116 104" : "M80 20C112 40 92 74 112 102", kabel, 13) + `<g transform="translate(${s < 0 ? -118 : 114} 110) rotate(${s < 0 ? 24 : -20})">` + teil(platte(-13, -8, 26, 24, 5), "#F0953C", { s: 4, h: 2, k: 5.5 }) + `<path d="M-6 18v9M6 18v9" stroke="${KONTUR}" stroke-width="6"/></g>`;
    return kopf({ fell: f, miene: "froh", iris: "#2C9C8C", dreh: 3, hinten: zopf(-1) + zopf(1), vorn: stirnbrille("#4FE3D2", "#8A5328") });
  },
};
/** Kopf um (0,0), etwa 190 breit. */
export const affenKopf = (id: string): string => koepfe[id]();

/** T01 Schleuder-Späher: spannt eine große Astgabel-Schleuder. */
function spaeher(): string {
  const f = "#B0642C", weste = "#35B25C";
  const holz = "#C98743";
  const gabel = teil("M262 246L268 196C252 186 244 166 247 142Q256 134 264 142C263 160 270 170 281 172C292 170 298 160 299 144Q308 136 315 145C315 170 305 188 290 197L283 248Q271 256 262 246Z", holz, { s: 5, h: 3, innen: `<path d="M273 240l5-42M255 150q2 22 18 32M306 152q-3 20-17 30" fill="none" stroke="${dunkler(holz)}" stroke-width="3.500"/>` });
  const band = (d: string) => `<path d="${d}" fill="none" stroke="${KONTUR}" stroke-width="13"/><path d="${d}" fill="none" stroke="#E2503C" stroke-width="5.500"/>`;
  return schwanz("M118 282C78 300 34 288 32 248C30 220 58 212 64 232", f, "0 18 9 15 9 15 9 15 9 15 9 400")
    + band("M304 150L132 216")
    + glied("M176 226C200 236 226 232 258 222", f, 20)
    + glied("M128 286C114 300 104 306 98 318", f, 24) + fuss(94, 322, 4) + glied("M176 286C190 298 198 304 204 314", f, 24) + fuss(206, 319, -4)
    + rumpf(f, `<path d="M90 190H134Q126 250 132 310H90ZM214 190H178Q188 250 180 310H214Z" fill="${weste}"/><path d="M90 190H112Q104 250 110 310H90Z" fill="${dunkler(weste)}"/><path d="M134 196Q126 250 132 306M178 196Q188 250 180 306" fill="none" stroke="${KONTUR}" stroke-width="5"/><path d="M96 278Q150 292 206 276" fill="none" stroke="${KONTUR}" stroke-width="19"/><path d="M96 278Q150 292 206 276" fill="none" stroke="#7B4A22" stroke-width="9"/>`)
    + teil(platte(166, 266, 34, 30, 8), "#C07A3A", { s: 4, h: 2, k: 5.5, innen: `<path d="M164 278h40" stroke="${KONTUR}" stroke-width="4.500"/>` }) + `<circle cx="183" cy="279" r="4" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3"/>`
    + gabel + hand(268, 222, -86, HAUT)
    + `<g transform="translate(158 122)">` + koepfe.T01() + `</g>`
    + band("M256 148L130 212")
    + glied("M118 228C92 236 84 220 108 212", f, 20)
    + teil(kreis(140, 210, 13), "#9AA7B8", { s: 4, h: 3, k: 5, kontur: KONTUR_KALT }) + hand(120, 212, -8);
}

/** T02 Dornenwerfer: Helm aus Dornenranken, ein Fächer Dornen zwischen den Fingern. */
function dornenwerfer(): string {
  const f = "#9A5B34", lila = "#8E4FC4";
  const stachel = (x: number, y: number, w: number, dreh: number, farbe: string, l: number) => `<g transform="translate(${x} ${y}) rotate(${dreh})">` + teil(`M${-w} 0Q${-w * 0.5} ${-l * 0.5} 0 ${-l}Q${w * 0.5} ${-l * 0.5} ${w} 0Z`, farbe, { s: 4, h: 3, k: 6, innen: `<path d="M${-w} 0L0-14L${w} 0Z" fill="${dunkler(farbe, 0.45)}"/>` }) + `</g>`;
  const wurf = [-66, -38, -10].map((a, i) => stachel(44 + i * 9, 86 - i * 3, 9, a + 8, "#7FD447", 56)).join("");
  return schwanz("M118 284C74 296 40 276 50 244C58 220 84 230 78 248", f, "0 18 9 15 9 15 9 15 9 400")
    + glied("M124 228C92 214 66 178 58 118", f, 20)
    + glied("M126 286C112 300 100 306 92 316", f, 24) + fuss(88, 321, 6) + glied("M178 284C196 292 208 300 216 308", f, 24) + fuss(220, 313, -10)
    + rumpf(f, `<path d="M90 190H214V246Q152 232 90 252Z" fill="${lila}"/><path d="M90 190H116V246H90Z" fill="${dunkler(lila)}"/><path d="M90 252Q152 232 214 246" fill="none" stroke="${KONTUR}" stroke-width="5.500"/><path d="M96 284Q150 296 206 282" fill="none" stroke="${KONTUR}" stroke-width="17"/><path d="M96 284Q150 296 206 282" fill="none" stroke="#5BA83A" stroke-width="8"/>`)
    + wurf + hand(58, 102, -84, HAUT, -1)
    + `<g transform="translate(176 128) scale(.96)">` + koepfe.T02() + `</g>`
    + glied("M182 226C214 224 236 216 262 206", f, 20) + hand(274, 202, -14);
}

/** T05 Funken-Ingenieur: Grubenhelm mit Lampe, Funkenspule in der Hand. */
function funkeningenieur(): string {
  const f = "#A9683A", blau = "#23B3AE";
  const zacke = (x: number, y: number, k: number, dreh: number) => `<path d="M0-26L-15 5H-3L-9 27L15-6H3L10-26Z" fill="#FFF066" stroke="${KONTUR}" stroke-width="5" transform="translate(${x} ${y}) rotate(${dreh}) scale(${k})"/>`;
  const spule = `<circle cx="278" cy="140" r="46" fill="#8FF3FF" opacity=".32"/><circle cx="278" cy="140" r="33" fill="#D8FCFF" opacity=".5"/>`
    + `<g transform="translate(8 -8)">` + glied("M262 246L270 196", "#7A4A28", 15) + teil(platte(250, 168, 42, 34, 8), "#8E9DB5", { s: 5, h: 3, kontur: KONTUR_KALT }) + [176, 186, 195].map((y) => `<path d="M250 ${y}h42" stroke="#D9822B" stroke-width="5.500"/>`).join("") + `<path d="${platte(250, 168, 42, 34, 8)}" fill="none" stroke="${KONTUR_KALT}" stroke-width="6"/>`
    + teil(kreis(271, 148, 19), "#57DCF2", { s: 5, h: 0, k: 5.5, kontur: KONTUR_KALT, innen: glanz(277, 140, 7, 4.5, -30, 0.95) }) + zacke(262, 104, 0.66, -22) + zacke(296, 106, 0.7, 30) + zacke(306, 146, 0.6, 78) + `</g>`;
  return schwanz("M118 282C76 290 44 270 40 236C38 212 64 206 68 226", f, "0 18 9 15 9 15 9 15 9 400")
    + glied("M126 228C98 238 88 262 104 276", f, 20)
    + glied("M128 288C124 300 118 306 114 314", f, 24) + fuss(110, 321, 0) + glied("M174 288C180 300 184 306 188 314", f, 24) + fuss(190, 321, 0)
    + rumpf(f, `<path d="M90 236H214V320H90Z" fill="${blau}"/><path d="M90 236H122V320H90Z" fill="${dunkler(blau)}"/><path d="M90 236H214" stroke="${KONTUR}" stroke-width="5.500"/><path d="M116 190L122 240M186 190L184 240" stroke="${KONTUR}" stroke-width="18"/><path d="M116 190L122 240M186 190L184 240" stroke="${blau}" stroke-width="8"/>`)
    + teil(platte(132, 256, 42, 28, 6), heller(blau, 0.22), { s: 4, h: 0, k: 5 }) + `<circle cx="122" cy="243" r="5" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3.500"/><circle cx="184" cy="243" r="5" fill="#FFD75A" stroke="${KONTUR}" stroke-width="3.500"/>`
    + `<g transform="translate(142 128) scale(.94)">` + koepfe.T05() + `</g>`
    + spule + glied("M182 230C206 246 232 246 256 232", f, 20) + hand(266, 226, -80) + hand(108, 278, 40, HAUT, -1);
}

/** Held 1, Entwurf: Löwenäffchen mit goldener Mähne, rotem Tuch und Bernsteinstab. */
function heldLoewe(): string {
  const f = "#D9752A", rot = "#D8373F";
  const stab = `<g transform="translate(24 0)">` + glied("M246 330L262 92", "#8A5328", 13) + `<circle cx="263" cy="72" r="40" fill="#FFD23C" opacity=".35"/>` + teil("M263 34C284 48 290 74 278 96Q263 106 249 96C236 74 244 48 263 34Z", "#FFB01F", { s: 7, h: 4, innen: `<path d="M263 48Q274 66 268 90" fill="none" stroke="#FFF1A8" stroke-width="6"/>` + glanz(271, 56, 5, 9, -20) })
    + teil("M240 104Q236 84 226 78Q250 74 256 100ZM286 104Q292 86 300 80Q278 74 272 100Z", "#5DBB45", { s: 3, h: 2, k: 5.5 }) + `</g>`;
  return teil("M112 214C74 236 44 280 34 322Q66 306 84 318Q100 300 128 306L172 222Z", rot, { s: 8, h: 4, innen: `<path d="M106 232Q74 268 62 306M122 244Q100 276 96 304" fill="none" stroke="${dunkler(rot)}" stroke-width="5"/>` })
    + glied("M128 288C120 300 114 306 110 314", f, 24) + fuss(106, 321, 0) + glied("M176 288C186 298 192 306 196 314", f, 24) + fuss(198, 321, 0)
    + rumpf(f, `<path d="M90 252Q152 236 214 252V320H90Z" fill="#7A4524"/><path d="M90 252Q152 236 214 252" fill="none" stroke="${KONTUR}" stroke-width="5.500"/><path d="M96 262Q150 250 206 262" fill="none" stroke="#F6D25A" stroke-width="7"/>`)
    + stab
    + `<g transform="translate(144 130) scale(.94)">` + koepfe.H01() + `</g>`
    + teil("M92 212Q150 246 208 210Q216 230 200 240Q150 262 102 242Q86 230 92 212Z", rot, { s: 5, h: 3 })
    + glied("M184 236C210 252 240 248 266 234", f, 20) + hand(277, 226, -84) + glied("M116 232C92 246 92 268 116 274", f, 20) + hand(122, 274, 8, HAUT, -1);
}

/** Ranka, die Ingenieurin: Kabelzöpfe, Schweißerbrille, Schraubenschlüssel. Steht im Dorf und spricht in den Blasen. */
function ranka(): string {
  const f = "#E2672B", kabel = "#1D93A3";
  const schluessel = `<g transform="translate(268 196) rotate(24)">` + teil("M-8 60V-10C-24-18-28-40-16-54L-6-44V-28H8V-44L18-54C30-40 26-18 10-10V60Q1 68-8 60Z", "#A9B6CB", { s: 5, h: 4, kontur: KONTUR_KALT }) + `</g>`;
  return glied("M126 228C96 236 86 258 108 270", f, 21)
    + glied("M128 288C124 300 118 306 114 314", f, 24) + fuss(110, 321, 0) + glied("M174 288C180 300 184 306 188 314", f, 24) + fuss(190, 321, 0)
    + rumpf(f, `<path d="M90 240H214V320H90Z" fill="${kabel}"/><path d="M90 240H122V320H90Z" fill="${dunkler(kabel)}"/><path d="M90 240H214" stroke="${KONTUR}" stroke-width="5.500"/><path d="M116 190L124 244M186 190L182 244" stroke="${KONTUR}" stroke-width="18"/><path d="M116 190L124 244M186 190L182 244" stroke="${kabel}" stroke-width="8"/>`)
    + teil(platte(132, 258, 42, 28, 6), heller(kabel, 0.2), { s: 4, h: 0, k: 5 })
    + `<g transform="translate(152 126)">` + koepfe.ranka() + `</g>`
    + schluessel + glied("M182 230C206 250 230 250 254 236", f, 21) + hand(262, 230, -66) + hand(114, 272, 10, HAUT, -1);
}

const FIGUREN: Record<string, () => string> = { T01: spaeher, T02: dornenwerfer, T05: funkeningenieur, H01: heldLoewe, ranka };
/** Gibt es zu diesem Turm oder Helden schon eine Illustration im neuen Stil? */
export const hatAffenbild = (id: string): boolean => id in FIGUREN;
/** Ganze Figur, 340 × 350. */
export const affenbild = (id: string): string => bild("-8 -18 340 360", FIGUREN[id]());
/** Brustbild für runde Menüknöpfe. */
export const affenbrust = (id: string): string => bild("40 0 240 240", FIGUREN[id]());

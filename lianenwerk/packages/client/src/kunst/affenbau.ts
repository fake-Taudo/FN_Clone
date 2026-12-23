// Baukasten für die Affen: Kopf, Hände, Füße, Rumpf, Schwanz. Eigene Figur: birnenförmiger Kopf, herzförmige helle
// Gesichtsmaske, farbige Iris, Blattschopf und Ringelschwanz. Blick nach rechts, Licht von oben rechts.
import { KONTUR, dunkler, glied, kreis, mische, teil } from "./stil";

export type Miene = "entschlossen" | "froh" | "frech" | "stolz" | "jubel" | "trost";
export interface KopfOpt {
  fell: string; haut?: string; iris?: string; miene?: Miene; dreh?: number;
  /** Blattschopf oben; aus, wenn ein Hut sitzt. */
  schopf?: boolean;
  /** Vor dem Schädel, hinter dem Gesicht (Mähne) · auf dem Kopf (Brille, Helm). */
  hinten?: string; vorn?: string; ohren?: boolean;
  /** Vergrößerung der Augen (Nachtaffe). */
  augen?: number; braue?: string;
  /** Über dem Gesicht, unter Hut und Brille (Bemalung, Narbe, Bart). */
  gesicht?: string;
  /** Schatten, den Helm oder Hut auf das Gesicht wirft. */
  schatten?: string;
}
export const HAUT = "#F8D3A2";
const SCHAEDEL = "M-2-80C52-82 86-44 86 6C86 52 50 80 0 80C-50 80-86 52-86 6C-86-44-54-78-2-80Z";
const MASKE = "M10-30C-2-58-50-58-60-20C-66 6-56 20-42 28C-50 60-18 76 12 76C44 76 72 60 64 28C76 20 82 4 76-20C68-58 22-58 10-30Z";

function ohr(x: number, y: number, r: number, fell: string, haut: string): string {
  return teil(kreis(x, y, r, r * 1.08), fell, { s: 5, h: 3 }) + `<ellipse cx="${x + 1}" cy="${y + 2}" rx="${r * 0.56}" ry="${r * 0.62}" fill="${dunkler(haut, 0.24)}"/><path d="M${x - r * 0.2} ${y - r * 0.28}q${r * 0.5} ${r * 0.1} ${r * 0.3} ${r * 0.75}" fill="none" stroke="${dunkler(haut, 0.5)}" stroke-width="3.5"/>`;
}

function auge(x: number, y: number, rx: number, ry: number, iris: string, miene: Miene, links: boolean, fell: string): string {
  if (miene === "jubel") return `<path d="M${x - 20} ${y + 9}Q${x} ${y - 26} ${x + 20} ${y + 8}" fill="none" stroke="${KONTUR}" stroke-width="8.5"/>`;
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
  froh: "", frech: "", jubel: "",
  trost: `<path d="M-6 52Q14 60 34 50" fill="none" stroke="${KONTUR}" stroke-width="6"/>`,
  stolz: `<path d="M-10 48Q14 66 40 46" fill="none" stroke="${KONTUR}" stroke-width="6"/><path d="M-15 44q3 6 6 7M44 42q-2 6-6 7" fill="none" stroke="${KONTUR}" stroke-width="4.500"/>`,
};
const LACHEN = teil("M-16 40Q14 50 46 36Q47 66 17 69Q-13 68-16 40Z", "#8B2230", { s: 0, h: 0, k: 5.5, innen: `<path d="M-6 66Q14 48 38 60V80H-6Z" fill="#F2727F"/><path d="M-14 38Q14 50 46 35L43 45Q15 57-11 48Z" fill="#fff"/>` });

/** Kopf um (0,0), etwa 172 breit. */
export function kopf(o: KopfOpt): string {
  const haut = o.haut ?? HAUT, m = o.miene ?? "froh", brauenfarbe = o.braue ?? dunkler(o.fell, 0.55), a = o.augen ?? 1;
  const schopf = o.schopf === false ? "" : teil("M-20-70C-44-84-48-108-36-124C-22-116-10-104-6-88C-8-108 4-128 22-134C30-116 26-98 14-84C24-96 40-102 54-98C50-82 36-70 18-66Z", o.fell, { s: 5, h: 4, innen: `<path d="M-34-116Q-18-96-10-74M20-126Q10-100 6-76M50-94Q32-86 16-70" fill="none" stroke="${dunkler(o.fell)}" stroke-width="4"/>` });
  const zorn = m === "entschlossen" ? 14 : m === "frech" ? 8 : m === "stolz" ? -2 : m === "trost" ? -20 : -8, hoch = m === "froh" || m === "jubel" || m === "trost";
  return `<g transform="rotate(${o.dreh ?? 0})">${o.hinten ?? ""}${o.ohren === false ? "" : ohr(84, 0, 21, o.fell, haut) + ohr(-86, 6, 27, o.fell, haut)}${schopf}`
    + teil(SCHAEDEL, o.fell, { s: 11, h: 5 })
    + teil(MASKE, haut, { s: 6, h: 0, k: 0, dunkel: mische(haut, "#C8683A", 0.34), innen: (o.schatten ? `<path d="${o.schatten}" fill="${mische(haut, "#C8683A", 0.4)}"/>` : "") + `<ellipse cx="-38" cy="36" rx="13" ry="9" fill="#F08A6A" opacity=".55"/><ellipse cx="66" cy="32" rx="10" ry="8" fill="#F08A6A" opacity=".5"/>` })
    + `<path d="${MASKE}" fill="none" stroke="${dunkler(o.fell, 0.4)}" stroke-width="3"/>`
    + auge(-20, -8, 24 * a, 28 * a, o.iris ?? "#6FA83A", m, true, o.fell) + auge(42, -9, 22 * a, 27 * a, o.iris ?? "#6FA83A", m, false, o.fell)
    + braue(-24, hoch ? -50 : -44, zorn, brauenfarbe) + braue(46, hoch ? -50 : m === "frech" ? -34 : -44, -zorn, brauenfarbe)
    + `<path d="M7 25Q14 19 24 24Q22 32 15 32Q8 32 7 25Z" fill="${dunkler(haut, 0.72)}"/>` + (MUND[m] || LACHEN)
    + (o.gesicht ?? "") + (o.vorn ?? "") + `</g>`;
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
export const stirnbrille = (glas: string, rahmen: string, y = -66) =>
  `<path d="M-83-14Q-80-52-40 ${y + 4}L56 ${y - 2}Q82-44 85-10" fill="none" stroke="${KONTUR}" stroke-width="18"/><path d="M-83-14Q-80-52-40 ${y + 4}L56 ${y - 2}Q82-44 85-10" fill="none" stroke="${rahmen}" stroke-width="8"/>`
  + [[-22, y, 25], [36, y - 4, 23]].map(([x, yy, r]) => teil(kreis(x, yy, r), "#C98A3C", { s: 4, h: 3 }) + teil(kreis(x, yy, r - 9), glas, { s: 4, h: 0, k: 4.5, dunkel: dunkler(glas, 0.35), innen: `<path d="M${x - 14} ${yy + 6}L${x + 6} ${yy - 14}L${x + 13} ${yy - 8}L${x - 7} ${yy + 13}Z" fill="#fff" opacity=".75"/>` })).join("");

// Zeichenstil der Illustrationen (Affen, Icons, Dorf): dicke warme Kontur, Schattenkante unten links, Lichtkante oben rechts,
// Glanzpunkte. Alles entsteht als SVG-Text und wird als Bild eingebunden: immer scharf, keine Bilddateien.

/** Konturfarbe der Illustrationen: sehr dunkles, warmes Braun. */
export const KONTUR = "#2C1407";
/** Kontur für Metall und Technik. */
export const KONTUR_KALT = "#1B2036";

const zahl = (hex: string): [number, number, number] => {
  const h = hex.length === 4 ? "#" + [...hex.slice(1)].map((c) => c + c).join("") : hex;
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
/** Zwei Farben mischen (k = Anteil der zweiten). */
export function mische(a: string, b: string, k: number): string {
  const x = zahl(a), y = zahl(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join("");
}
export const dunkler = (f: string, k = 0.3) => mische(f, "#3B0F2E", k);
export const heller = (f: string, k = 0.45) => mische(f, "#FFF6CF", k);

let nr = 0;
/** Eindeutige Kennung für Ausschnitte und Verläufe innerhalb eines Bildes. */
export const kennung = (): string => "k" + (nr++).toString(36);

export interface TeilOpt {
  /** Breite der Schattenkante (unten links) und der Lichtkante (oben rechts). */
  s?: number; h?: number;
  /** Konturbreite; 0 = ohne Kontur. */
  k?: number;
  /** Zusätzliches Innenleben, auf die Form beschnitten. */
  innen?: string;
  dunkel?: string; hell?: string; kontur?: string;
}

/** Eine Form mit Kontur, Schatten- und Lichtkante. */
export function teil(d: string, farbe: string, o: TeilOpt = {}): string {
  const s = o.s ?? 7, h = o.h ?? 3.5, k = o.k ?? 6.5, id = kennung();
  const dunkel = o.dunkel ?? dunkler(farbe), hell = o.hell ?? heller(farbe);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${h ? hell : farbe}"/>`
    + (h ? `<path d="${d}" fill="${farbe}" transform="translate(${-h} ${h})"/><path d="${d}" fill="${farbe}" transform="translate(${-h * 0.2} ${h * 1.6})"/>` : "")
    + (s ? `<path d="M-4000-4000H6000V6000H-4000Z${d}" fill="${dunkel}" fill-rule="evenodd" transform="translate(${s} ${-s})"/>` : "")
    + (o.innen ?? "") + `</g>`
    + (k ? `<path d="${d}" fill="none" stroke="${o.kontur ?? KONTUR}" stroke-width="${k}"/>` : "");
}

/** Arm, Bein oder Schwanz: dicke Linie mit Kontur, Schattenseite und Lichtstrich. */
export function glied(d: string, farbe: string, w: number, o: { k?: number; kontur?: string; licht?: boolean } = {}): string {
  const k = o.k ?? 6.5;
  return `<g fill="none"><path d="${d}" stroke="${o.kontur ?? KONTUR}" stroke-width="${w + k * 2}"/><path d="${d}" stroke="${farbe}" stroke-width="${w}"/>`
    + `<path d="${d}" stroke="${dunkler(farbe)}" stroke-width="${w * 0.34}" transform="translate(${-w * 0.16} ${w * 0.27})"/>`
    + (o.licht === false ? "" : `<path d="${d}" stroke="${heller(farbe, 0.32)}" stroke-width="${w * 0.17}" transform="translate(${w * 0.12} ${-w * 0.27})"/>`) + `</g>`;
}

/** Kreis und Ellipse als Pfad (für teil). */
export const kreis = (x: number, y: number, r: number, ry = r) => `M${x - r} ${y}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`;
/** Abgerundetes Rechteck als Pfad. */
export const platte = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
/** Weicher Glanzfleck. */
export const glanz = (x: number, y: number, rx: number, ry: number, dreh = 0, o = 0.75) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${dreh} ${x} ${y})"/>`;
/** Vierzackiger Funkelstern. */
export const funkel = (x: number, y: number, r: number, farbe = "#fff") =>
  `<path d="M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z" fill="${farbe}"/>`;

/** Zahnrad als Pfad (z Zähne mit runden Ecken). */
export function zahnkranz(x: number, y: number, aussen: number, innen: number, z: number, dreh = 0): string {
  const p: string[] = [], schritt = (Math.PI * 2) / z;
  const pt = (r: number, a: number) => `${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  for (let i = 0; i < z; i++) {
    const a = dreh + i * schritt;
    p.push(`${i ? "L" : "M"}${pt(innen, a - schritt * 0.3)}L${pt(aussen * 0.97, a - schritt * 0.2)}Q${pt(aussen * 1.02, a - schritt * 0.16)} ${pt(aussen, a - schritt * 0.1)}L${pt(aussen, a + schritt * 0.1)}Q${pt(aussen * 1.02, a + schritt * 0.16)} ${pt(aussen * 0.97, a + schritt * 0.2)}L${pt(innen, a + schritt * 0.3)}Q${pt(innen * 0.985, a + schritt * 0.5)} ${pt(innen, a + schritt * 0.7)}`);
  }
  return p.join("") + "Z";
}

/** Fertiges SVG; alle Linien rund. */
export const bild = (box: string, inhalt: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><g stroke-linecap="round" stroke-linejoin="round">${inhalt}</g></svg>`;

const adressen = new Map<string, string>();
/** Bildadresse für <img> und CSS. Gleicher Schlüssel, gleiches Bild. */
export function bildAdresse(schluessel: string, svg: () => string): string {
  let u = adressen.get(schluessel);
  if (!u) adressen.set(schluessel, (u = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg())));
  return u;
}

const fertige = new Map<string, HTMLImageElement>();
/** Bilder schon vorher fertig machen und behalten. Safari macht das sonst erst, wenn das Fenster schon offen ist. */
export function bilderVorab(adressen: string[]): Promise<unknown> {
  return Promise.all(adressen.filter((a) => !fertige.has(a)).map((a) => {
    const b = new Image();
    fertige.set(a, b);
    b.src = a;
    return b.decode().catch(() => {});
  }));
}
/** Zeigt `el` erst, wenn seine Bilder fertig sind, höchstens nach `ms`; Einblendungen beginnen dann von vorn. */
export async function mitBildern(el: HTMLElement, ms = 600): Promise<void> {
  const bilder = [...el.querySelectorAll("img")];
  if (!bilder.length) return;
  el.classList.add("bilder-warten");
  await Promise.race([Promise.all(bilder.map((b) => b.decode().catch(() => {}))), new Promise((r) => setTimeout(r, ms))]);
  el.classList.remove("bilder-warten");
}

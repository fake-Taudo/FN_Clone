// Fertig gemalte Geschosse und Nagelhaufen: jedes Bild wird einmal aus seiner Zeichnung in ein Canvas übertragen.
import { bild, bildAdresse } from "./stil";
import { schuss, type Schuss } from "./figuren/schuesse";
import { schussTeile } from "@sim/optik";

export interface Fertigschuss { s: Schuss; cv: HTMLCanvasElement }
/** Bildpunkte je Weltpunkt: reicht für den größten Zoom auf dem Tablet. */
const FEIN = 2.6;
const fertig = new Map<string, Fertigschuss>(), laedt = new Set<string>(), nachLook = new Map<number, Schuss | null>();

/** Holt das Bild; solange es lädt, null. */
export function schussbild(s: Schuss): Fertigschuss | null {
  const da = fertig.get(s.key);
  if (da || laedt.has(s.key) || typeof Image === "undefined") return da ?? null;
  laedt.add(s.key);
  const px = Math.ceil(s.r * 2 * s.k * FEIN), im = new Image();
  im.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = px;
    cv.getContext("2d")!.drawImage(im, 0, 0, px, px);
    fertig.set(s.key, { s, cv });
    laedt.delete(s.key);
  };
  im.src = bildAdresse("schuss:" + s.key, () => bild(`${-s.r} ${-s.r} ${s.r * 2} ${s.r * 2}`, s.svg()).replace("<svg ", `<svg width="${px}" height="${px}" `));
  return null;
}
/** Geschoss zu einer Optik-Kennzahl (sim/optik.ts); null, wenn der Turm noch die alten Geschosse hat. */
export function schussVon(look: number): Schuss | null {
  let s = nachLook.get(look);
  if (s === undefined) { const t = schussTeile(look); s = schuss(t.id, t.l, t.sorte); nachLook.set(look, s); }
  return s;
}

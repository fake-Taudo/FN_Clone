// Affen auf dem Spielfeld: je Ausbau einmal in ein Canvas gemalt, danach nur noch kopiert.
import { BILDMASS, affenbild, ausbauKey, hatAffenbild, type Ausbau } from "./affen";
import { bildAdresse } from "./stil";

const GROSS = 320, HOCH = Math.round((GROSS * BILDMASS.h) / BILDMASS.b);
/** So viele fertige Bilder bleiben im Speicher (je etwa 0,4 MB). */
const HOECHSTENS = 90;
const fertig = new Map<string, HTMLCanvasElement>();
const laedt = new Set<string>();
/** Zuletzt gezeigtes Bild je Turm: überbrückt das Laden der nächsten Ausbaustufe. */
const zuletzt = new Map<string, HTMLCanvasElement>();

/** Bild des Affen im gewünschten Ausbau. Solange es lädt: das letzte Bild dieses Turms oder null. */
export function feldbild(id: string, a?: Ausbau): HTMLCanvasElement | null {
  const key = ausbauKey(id, a), da = fertig.get(key);
  if (da) return da;
  if (typeof Image === "undefined" || !hatAffenbild(id)) return null;
  if (!laedt.has(key)) {
    laedt.add(key);
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement("canvas");
      cv.width = GROSS; cv.height = HOCH;
      const c = cv.getContext("2d")!;
      // heller Rand, damit sich die Figur von Wiese und Weg abhebt
      c.shadowColor = "rgba(255,255,255,.95)"; c.shadowBlur = 5;
      c.drawImage(im, 5, 5, GROSS - 10, HOCH - 10);
      c.shadowBlur = 0; c.shadowColor = "transparent";
      c.drawImage(im, 5, 5, GROSS - 10, HOCH - 10);
      if (fertig.size >= HOECHSTENS) fertig.delete(fertig.keys().next().value!);
      fertig.set(key, cv); zuletzt.set(id, cv); laedt.delete(key);
    };
    im.src = bildAdresse(key, () => affenbild(id, a));
  }
  return zuletzt.get(id) ?? null;
}

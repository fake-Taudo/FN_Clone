// Neue Affen auf dem Spielfeld: einmal in ein Canvas gemalt, danach nur noch kopiert (schneller als die alte Strichfigur).
import { affenbild, hatAffenbild } from "./affen";
import { bildAdresse } from "./stil";

const GROSS = 320;
const fertig = new Map<string, HTMLCanvasElement | null>();

/** Bild des Affen oder null, solange es noch lädt oder der Turm noch die alte Figur hat. */
export function feldbild(id: string): HTMLCanvasElement | null {
  const da = fertig.get(id);
  if (da !== undefined) return da;
  fertig.set(id, null);
  if (!hatAffenbild(id) || typeof Image === "undefined") return null;
  const im = new Image();
  im.onload = () => {
    const cv = document.createElement("canvas");
    cv.width = GROSS; cv.height = Math.round((GROSS * 360) / 340);
    const c = cv.getContext("2d")!;
    // heller Rand, damit sich die Figur von Wiese und Weg abhebt
    c.shadowColor = "rgba(255,255,255,.95)"; c.shadowBlur = 5;
    c.drawImage(im, 5, 5, cv.width - 10, cv.height - 10);
    c.shadowBlur = 0; c.shadowColor = "transparent";
    c.drawImage(im, 5, 5, cv.width - 10, cv.height - 10);
    fertig.set(id, cv);
  };
  im.src = bildAdresse("affe:" + id, () => affenbild(id));
  return null;
}

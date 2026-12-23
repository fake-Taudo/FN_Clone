// Zeichnet die Symbole der Oberfläche auf Canvas, damit Spielgrafik und Oberfläche dieselben tragen
// (Teil 2, 4.2: Immunitäts-Abzeichen „dieselben Icons wie in der UI“). Je Symbol wird das Bild einmal geladen.
import { hasIcon, iconUrl } from "../ui/icons";
import type { Ctx } from "./art";

const bilder = new Map<string, HTMLImageElement>();

/** Zeichnet ein Symbol zentriert bei (x, y) mit der Kantenlänge `size`. false, solange es lädt oder fehlt. */
export function drawIcon(c: Ctx, name: string, x: number, y: number, size: number): boolean {
  if (typeof Image === "undefined" || !hasIcon(name)) return false;
  let im = bilder.get(name);
  if (!im) { im = new Image(96, 96); im.src = iconUrl(name); bilder.set(name, im); }
  if (!im.complete || !im.naturalWidth) return false;
  c.drawImage(im, x - size / 2, y - size / 2, size, size);
  return true;
}

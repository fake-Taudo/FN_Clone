// Ranka, die Orang-Ingenieurin (Kapitel 2): orange-rötliches Fell, Schweißerbrille auf der Stirn, Kabelzöpfe.
// Porträt für Ladebildschirme und Sprechblasen, ganze Figur für die Endbildschirme. Gezeichnet in kunst/affen.ts.
import { rankaJubel, rankaPortrait, rankaTrost } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";

/** ruhig: kleines Porträt · jubel: Arme hoch, lacht (Sieg, Level-Up) · trost: Hand am Herzen, sanfter Blick (Niederlage). */
export type RankaStimmung = "ruhig" | "jubel" | "trost";

export function rankaSvg(stimmung: RankaStimmung = "ruhig"): string {
  if (stimmung === "ruhig") return `<img src="${bildAdresse("ranka", rankaPortrait)}" alt="" aria-hidden="true" draggable="false">`;
  // eingebettet statt als Bild: Arme und Kopf bewegen sich per CSS
  return (stimmung === "jubel" ? rankaJubel() : rankaTrost()).replace("<svg ", `<svg class="ranka-${stimmung}" aria-hidden="true" `);
}

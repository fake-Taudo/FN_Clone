// Die vier Affengruppen mit Farbe und Abzeichen. Affenmenü, Bauleiste und Upgrade-Baum nutzen dieselben.
import type { TowerDef } from "@sim/types";
import { affenKopf } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";
import { rundknopf } from "../kunst/teile";

export type Gruppe = TowerDef["kategorie"];
export const GRUPPEN: readonly Gruppe[] = ["Primär", "Militär", "Zauberer", "Unterstützung"];

/** CSS-Klasse (gr-…) setzt die Farben --gr, --gr-hell und --gr-tief, siehe gruppen.css; `kopf` ist das Gesicht auf dem Abzeichen. */
const ART: Record<Gruppe, { klasse: string; farbe: string; kopf: string; k: number; x: number; y: number }> = {
  Primär: { klasse: "gr-primaer", farbe: "#2F9BEE", kopf: "T01", k: 0.72, x: 99, y: 106 },
  Militär: { klasse: "gr-militaer", farbe: "#4FB52C", kopf: "T19", k: 0.7, x: 100, y: 108 },
  Zauberer: { klasse: "gr-zauberer", farbe: "#9A55E8", kopf: "T14", k: 0.66, x: 100, y: 108 },
  Unterstützung: { klasse: "gr-hilfe", farbe: "#F58A2C", kopf: "T05", k: 0.7, x: 100, y: 108 },
};

export const gruppenKlasse = (def: Pick<TowerDef, "kategorie" | "held">): string => (def.held ? "gr-held" : ART[def.kategorie].klasse);
export const gruppenKlasseVon = (g: Gruppe): string => ART[g].klasse;
/** Schlüssel der Gruppe in den Texten, z. B. „primaer“. */
export const gruppenWort = (g: Gruppe): "primaer" | "militaer" | "zauberer" | "hilfe" => ART[g].klasse.slice(3) as never;
/** Rundes Holzring-Abzeichen mit einem Affen der Gruppe. */
export function gruppenBild(g: Gruppe): string {
  const a = ART[g];
  return bildAdresse("gruppe:" + g, () => rundknopf(`<g transform="translate(${a.x} ${a.y}) scale(${a.k})">${affenKopf(a.kopf)}</g>`, a.farbe));
}
/** Türme nach Gruppe, darin in der festen Reihenfolge des Affenmenüs (`rang`). */
export const nachGruppen = (tuerme: readonly TowerDef[], rang: (id: string) => number): TowerDef[] =>
  tuerme.slice().sort((a, b) => GRUPPEN.indexOf(a.kategorie) - GRUPPEN.indexOf(b.kategorie) || rang(a.id) - rang(b.id) || a.id.localeCompare(b.id));

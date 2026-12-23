// Die vier Affengruppen mit Farbe und Abzeichen. Affenmenü, Bauleiste, Werkbuch und Upgrade-Baum nutzen dieselben.
import type { TowerDef } from "@sim/types";
import { affenKopf } from "../kunst/affen";
import { bildAdresse } from "../kunst/stil";
import { rundknopf } from "../kunst/teile";

export type Gruppe = TowerDef["kategorie"];
export const GRUPPEN: readonly Gruppe[] = ["Primär", "Militär", "Zauberer", "Unterstützung"];

/** CSS-Klasse (gr-…) setzt die Farben --gr, --gr-hell und --gr-tief, siehe gruppen.css; `kopf` ist das Gesicht auf dem Abzeichen. */
const ART: Record<Gruppe, { klasse: string; farbe: string; kopf: string; k: number; x: number; y: number }> = {
  Primär: { klasse: "gr-primaer", farbe: "#2F9BEE", kopf: "T01", k: 0.72, x: 99, y: 106 },
  Militär: { klasse: "gr-militaer", farbe: "#4FB52C", kopf: "T12", k: 0.74, x: 100, y: 112 },
  Zauberer: { klasse: "gr-zauberer", farbe: "#9A55E8", kopf: "T22", k: 0.66, x: 100, y: 108 },
  Unterstützung: { klasse: "gr-hilfe", farbe: "#F58A2C", kopf: "T28", k: 0.64, x: 100, y: 116 },
};

export const gruppenKlasse = (def: Pick<TowerDef, "kategorie" | "held">): string => (def.held ? "gr-held" : ART[def.kategorie].klasse);
export const gruppenKlasseVon = (g: Gruppe): string => ART[g].klasse;
/** Rundes Holzring-Abzeichen mit einem Affen der Gruppe. */
export function gruppenBild(g: Gruppe): string {
  const a = ART[g];
  return bildAdresse("gruppe:" + g, () => rundknopf(`<g transform="translate(${a.x} ${a.y}) scale(${a.k})">${affenKopf(a.kopf)}</g>`, a.farbe));
}
/** Türme nach Gruppe, darin nach dem Level, ab dem sie frei werden. */
export const nachGruppen = (tuerme: readonly TowerDef[], level: (id: string) => number): TowerDef[] =>
  tuerme.slice().sort((a, b) => GRUPPEN.indexOf(a.kategorie) - GRUPPEN.indexOf(b.kategorie) || level(a.id) - level(b.id) || a.id.localeCompare(b.id));

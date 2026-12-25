// Spielarten (BTD6-Modi) je Karte und Schwierigkeit: Freischalt-Kette, Medaillen, Affengeld und die Freischaltung der Karten.
// Reine Funktionen auf der Liste der gewonnenen Spielarten je Karte; Daten in data/spielarten.json.
import datei from "@data/spielarten.json";
import type { MapDef, MapDifficultyDef, ModeDef } from "./types";

export type MedaillenStufe = "bronze" | "silber" | "gold" | "schaedel" | "rot";
export interface SpielartDef {
  id: string;
  /** Schwierigkeit, zu der die Spielart gehört. Die Standard-Spielart trägt dieselbe Id wie sie. */
  stufe: ModeDef["id"];
  name: string;
  bild: string;
  /** Diese Spielart muss auf derselben Karte gewonnen sein. */
  braucht: string | null;
  runden: [number, number];
  /** Fehlt beim Sandkasten. */
  medaille: MedaillenStufe | null;
  text: string;
}
interface Datei {
  siegeFuerKarten: Record<MapDifficultyDef["id"], number>;
  affengeld: { wiederholung: number } & Record<MedaillenStufe, number[]>;
  arten: SpielartDef[];
}
const D = datei as unknown as Datei;
export const SPIELARTEN: readonly SpielartDef[] = D.arten;
export const spielart = (id: string): SpielartDef | undefined => D.arten.find((a) => a.id === id);
export const KARTENSTUFEN: MapDifficultyDef["id"][] = ["anfaenger", "mittel", "fortgeschritten", "experte"];

/** Gewonnene Spielarten je Karte. */
export type Siege = Readonly<Record<string, readonly string[]>>;

/** Ist die Spielart auf einer Karte mit diesen Siegen offen? */
export const artOffen = (a: SpielartDef, gewonnen: readonly string[]): boolean => !a.braucht || gewonnen.includes(a.braucht);

/** Auf so vielen verschiedenen Karten wurde schon gewonnen. */
export const siegeKarten = (s: Siege): number => Object.values(s).filter((l) => l.length > 0).length;
/** Siege auf verschiedenen Karten, ab denen eine Kartenstufe aufgeht. */
export const siegeNoetig = (stufe: MapDifficultyDef["id"]): number => D.siegeFuerKarten[stufe];

export type KartenStand = "offen" | "bereit" | "zu";
/** „bereit“: genug Siege, die Karte wird mit einem Tipp freigeschaltet. */
export function kartenStand(m: MapDef, s: Siege, frei: readonly string[]): KartenStand {
  if (m.schwierigkeit === "anfaenger" || frei.includes(m.id)) return "offen";
  return siegeKarten(s) >= siegeNoetig(m.schwierigkeit) ? "bereit" : "zu";
}

/** Affengeld für einen Sieg; wer die Spielart auf der Karte schon gewonnen hat, bekommt nur noch einen Teil. */
export function affengeldFuer(a: SpielartDef, stufe: MapDifficultyDef["id"], schonGewonnen: boolean): number {
  if (!a.medaille) return 0;
  const voll = D.affengeld[a.medaille][KARTENSTUFEN.indexOf(stufe)] ?? 0;
  return schonGewonnen ? Math.round(voll * D.affengeld.wiederholung) : voll;
}

export type Rahmen = "holz" | "bronze" | "silber" | "gold" | "schwarz";
/** Rahmen des Kartenbilds: alle Medaillen von Leicht, von Leicht und Mittel, alle bis Unplatzbar, wirklich alle. */
export function kartenRahmen(gewonnen: readonly string[]): Rahmen {
  const alle = (...st: MedaillenStufe[]) => D.arten.every((a) => !a.medaille || !st.includes(a.medaille) || gewonnen.includes(a.id));
  if (!alle("bronze")) return "holz";
  if (!alle("silber")) return "bronze";
  if (!alle("gold", "schaedel")) return "silber";
  return alle("rot") ? "schwarz" : "gold";
}

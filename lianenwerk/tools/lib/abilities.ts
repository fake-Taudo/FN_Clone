// Fähigkeiten-Übersicht (Kapitel 9.2): wird aus towers.json erzeugt, damit es nur eine Quelle gibt.
// Fähigkeiten-Leiste, Tutorial-Tabelle und Upgrade-Seite lesen data/abilities.json.
import type { AbilityDef, PathId, TowersFile } from "../../packages/sim/src/types";

export type Zielart = "sofort" | "Zielpunkt" | "Auswahl";

export interface AbilityEntry {
  id: string;
  turm: string;
  /** Pfad und Stufe, ab der sie frei ist (ohne Pfad: jeder). */
  pfad?: PathId;
  ab: number;
  name: string;
  /** Kurzbeschreibung der Wirkung (deutsch). */
  wirkung: string;
  /** Art der Wirkung in der Simulation. */
  typ: string;
  /** Wirkdauer in Sekunden (0 = sofort). */
  dauer: number;
  abklingzeit: number;
  zielart: Zielart;
  icon: string;
  soundId: string;
}

export interface AbilitiesFile { faehigkeiten: AbilityEntry[] }

/** sofort: wirkt rund um den Turm; Zielpunkt: Spieler tippt auf die Karte; Auswahl: trifft das aktuell gewählte Ziel des Turms. */
export function zielartOf(a: AbilityDef): Zielart {
  if (a.zielpunkt) return "Zielpunkt";
  if (a.wirkung.ziel === "ziel" || a.wirkung.typ === "naechsterSchuss") return "Auswahl";
  return "sofort";
}

export function buildAbilities(towers: TowersFile): AbilitiesFile {
  return {
    faehigkeiten: towers.tuerme.flatMap((t) => t.faehigkeiten.map((f) => ({
      id: f.id,
      turm: t.id,
      ...(f.pfad ? { pfad: f.pfad } : {}),
      ab: f.ab,
      name: f.name,
      wirkung: f.text,
      typ: f.wirkung.typ,
      dauer: f.dauer,
      abklingzeit: f.abklingzeit,
      zielart: zielartOf(f),
      icon: f.icon ?? "",
      soundId: f.sound ?? "",
    }))),
  };
}

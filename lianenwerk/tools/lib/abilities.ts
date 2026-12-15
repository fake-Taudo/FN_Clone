// Fähigkeiten-Übersicht (Kapitel 9.2): wird aus towers.json erzeugt, damit es nur eine Quelle gibt.
// Fähigkeiten-Leiste, Tutorial-Tabelle und Werkbuch lesen data/abilities.json.
import type { TowersFile } from "../../packages/sim/src/types";

export type Zielart = "sofort" | "Zielpunkt" | "Auswahl";

export interface AbilityEntry {
  id: string;
  turm: string;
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
export function zielartOf(a: TowersFile["tuerme"][number]["aktiv"]): Zielart {
  if (a.zielpunkt) return "Zielpunkt";
  if (a.wirkung.ziel === "ziel" || a.wirkung.typ === "naechsterSchuss") return "Auswahl";
  return "sofort";
}

export function buildAbilities(towers: TowersFile): AbilitiesFile {
  return {
    faehigkeiten: towers.tuerme.map((t) => ({
      id: t.aktiv.id,
      turm: t.id,
      name: t.aktiv.name,
      wirkung: t.aktiv.text,
      typ: t.aktiv.wirkung.typ,
      dauer: t.aktiv.dauer,
      abklingzeit: t.aktiv.abklingzeit,
      zielart: zielartOf(t.aktiv),
      icon: t.aktiv.icon ?? "",
      soundId: t.aktiv.sound ?? "",
    })),
  };
}

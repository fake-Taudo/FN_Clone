// Karte eines Affen: groß auf der Farbe seiner Gruppe, oben der Name, unten eine Zeile. Affenmenü, Auswahl beim Aufstieg
// und Geschenkbox zeigen dieselbe Karte (Gestaltung in gruppen.css).
import type { TowerDef } from "@sim/types";
import { button, h } from "./dom";
import { gruppenKlasse } from "./gruppen";
import { turmFigur } from "./sprites";

export interface KartenWunsch {
  /** Inhalt der unteren Zeile (HTML). */
  fuss?: string;
  /** Gesperrt: grau mit Schatten statt Farbe. */
  zu?: boolean;
  label: string;
  /** Platz in der Reihe, für das Hereinkommen nacheinander. */
  i?: number;
  tun: (karte: HTMLButtonElement) => void;
}

export function affenKarte(def: TowerDef, o: KartenWunsch): HTMLButtonElement {
  const b = button("af-karte " + gruppenKlasse(def) + (o.zu ? " zu" : ""), "", () => o.tun(b), o.label);
  b.style.setProperty("--i", String(o.i ?? 0));
  b.dataset.turm = def.id;
  b.append(h("span", { class: "af-bild" }, turmFigur(def), h("span", { class: "af-fuss", html: o.fuss ?? "" })), h("b", { class: "af-name", text: def.name }));
  return b;
}

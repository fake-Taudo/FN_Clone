// Ansagen zu Kartenereignissen (10.3): Warnung vorher, Beginn, Ende. Kurz und kindgerecht, ohne Zahlen –
// die genauen Werte stehen in der Besonderheit der Karte (Info-Knopf). Texte: data/texts.de.json.
import type { MapEffectType } from "@sim/types";
import { TEXTS } from "@sim/texts";

export interface MapEventText { warn?: string; warnSub?: string; on?: string; onSub?: string; end?: string; bad?: boolean }

export const MAP_EVENT_TEXT = TEXTS.karteneffekte as Partial<Record<MapEffectType, MapEventText>>;

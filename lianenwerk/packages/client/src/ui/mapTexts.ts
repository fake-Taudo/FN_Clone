// Ansagen zu Kartenereignissen (10.3): Warnung vorher, Beginn, Ende. Kurz und kindgerecht, ohne Zahlen –
// die genauen Werte stehen in der Besonderheit der Karte (Info-Knopf).
import type { MapEffectType } from "@sim/types";

export interface MapEventText { warn?: string; warnSub?: string; on?: string; onSub?: string; end?: string; bad?: boolean }

export const MAP_EVENT_TEXT: Partial<Record<MapEffectType, MapEventText>> = {
  regen: { warn: "Regen zieht auf", warnSub: "Gleich wird es nass.", on: "Regen!", onSub: "Rostlinge rutschen, Feuer geht aus.", end: "Der Regen hört auf." },
  nebel: { warn: "Nebel zieht auf", warnSub: "Gleich sehen die Türme weniger weit.", on: "Nebel!", onSub: "Alle Türme haben weniger Reichweite.", end: "Der Nebel lichtet sich." },
  schneesturm: { warn: "Schneesturm naht", warnSub: "Gleich wird es ungemütlich.", on: "Schneesturm!", onSub: "Rostlinge sind langsamer, Türme sehen weniger weit.", end: "Der Schneesturm legt sich." },
  hitzewelle: { warn: "Hitze steigt", warnSub: "Gleich wird es heiß.", on: "Hitzewelle!", onSub: "Alle Türme feuern langsamer.", end: "Die Hitze lässt nach." },
  sturmwellen: { warn: "Sturm kommt auf", warnSub: "Gleich schlagen die Wellen hoch.", on: "Sturmwellen!", onSub: "Wasser-Türme feuern langsamer.", end: "Das Meer beruhigt sich." },
  lavafluss: { warn: "Lava brodelt!", warnSub: "Gleich fließt Lava über den Weg.", on: "Lavafluss!", onSub: "Rostlinge auf der Rinne nehmen Hitzeschaden.", bad: false, end: "Die Lava kühlt ab." },
  gezeiten: { warn: "Die Flut steigt", warnSub: "Die Stege laufen voll.", on: "Flut!", onSub: "Rostlinge auf den Stegen sind langsamer.", bad: false, end: "Ebbe: Die Stege werden wieder trocken." },
  magnetkran: { warn: "Der Kran schwenkt ein", warnSub: "Gleich senkt sich der Magnet.", on: "Magnetkran!", onSub: "Er zieht Rostlinge unter sich zurück.", bad: false },
  leuchtturm: { on: "Leuchtfeuer!", onSub: "Getarnte Rostlinge werden sichtbar.", bad: false },
  alarm: { on: "Alarm!", onSub: "Alle Rostlinge sind kurz schneller." },
};

// Affenwissen in der laufenden Partie: Werte und Preise in Panel, Leiste und Geist rechnen damit wie der Spielkern.
import { computeStats, type Levels, type TowerStats } from "@sim/towerStats";
import type { TowerDef } from "@sim/types";
import { OHNE_WISSEN, type WissenStand } from "@sim/wissen";

let stand: WissenStand = OHNE_WISSEN;
export const partieStand = (): WissenStand => stand;
export function setzePartieStand(s: WissenStand | null): void { stand = s ?? OHNE_WISSEN; }
/** Werte eines eigenen Turms mit dem Wissen dieser Partie; fremde Türme (`eigen` falsch) ohne. */
export const werteVon = (def: TowerDef, l: Levels, lage = "", eigen = true): TowerStats => computeStats(def, l, eigen ? stand.effekte(def, l, lage) : []);

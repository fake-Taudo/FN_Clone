// Lädt die JSON-Daten (Vite und Node/Vitest können JSON direkt importieren).
import balance from "@data/balance.json";
import enemies from "@data/enemies.json";
import modes from "@data/modes.json";
import towers from "@data/towers.json";
import M01 from "@data/maps/M01.json";
import { buildContent, type Content } from "./content";
import type { BalanceFile, EnemiesFile, MapDef, ModesFile, TowersFile } from "./types";

let cached: Content | null = null;

export function loadContent(): Content {
  if (!cached) {
    cached = buildContent({
      balance: balance as unknown as BalanceFile,
      enemies: enemies as unknown as EnemiesFile,
      modes: modes as unknown as ModesFile,
      towers: towers as unknown as TowersFile,
      maps: [M01 as unknown as MapDef],
    });
  }
  return cached;
}

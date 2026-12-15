// Lädt die JSON-Daten (Vite und Node/Vitest können JSON direkt importieren).
import balance from "@data/balance.json";
import enemies from "@data/enemies.json";
import modes from "@data/modes.json";
import towers from "@data/towers.json";
import { buildContent, type Content } from "./content";
import { ALL_MAPS } from "./maps";
import type { BalanceFile, EnemiesFile, ModesFile, TowersFile } from "./types";

let cached: Content | null = null;

export function loadContent(): Content {
  if (!cached) {
    cached = buildContent({
      balance: balance as unknown as BalanceFile,
      enemies: enemies as unknown as EnemiesFile,
      modes: modes as unknown as ModesFile,
      towers: towers as unknown as TowersFile,
      maps: ALL_MAPS,
    });
  }
  return cached;
}

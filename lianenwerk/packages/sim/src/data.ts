// Lädt die JSON-Daten (Vite und Node/Vitest können JSON direkt importieren).
import balance from "@data/balance.json";
import bananen from "@data/bananen.json";
import enemies from "@data/enemies.json";
import heroes from "@data/heroes.json";
import modes from "@data/modes.json";
import progression from "@data/progression.json";
import towers from "@data/towers.json";
import { buildContent, type Content } from "./content";
import { ALL_MAPS } from "./maps";
import { unlockTable, type Unlock } from "./progression";
import type { BalanceFile, BananenFile, EnemiesFile, HeroesFile, ModesFile, ProgressionFile, TowersFile } from "./types";

let cached: Content | null = null;
let unlocks: Unlock[] | null = null;

export function loadContent(): Content {
  if (!cached) {
    cached = buildContent({
      balance: balance as unknown as BalanceFile,
      bananen: bananen as unknown as BananenFile,
      enemies: enemies as unknown as EnemiesFile,
      modes: modes as unknown as ModesFile,
      towers: towers as unknown as TowersFile,
      maps: ALL_MAPS,
      helden: heroes as unknown as HeroesFile,
    });
  }
  return cached;
}

/** Fortschrittsdaten (Kapitel 11). */
export const PROGRESSION = progression as unknown as ProgressionFile;

/** Freischaltungen aller Türme, Karten und Modi, nach Level sortiert. */
export function loadUnlocks(): Unlock[] {
  if (!unlocks) unlocks = unlockTable(PROGRESSION, ALL_MAPS);
  return unlocks;
}

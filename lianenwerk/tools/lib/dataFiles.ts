// Liest alle Datendateien direkt von der Platte (für Validatoren, Simulator und Tests).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildContent, type Content } from "../../packages/sim/src/content";
import type { SpielartDef } from "../../packages/sim/src/spielarten";
import type { WissenAktion, WissenErfolg, WissenZweig } from "../../packages/sim/src/wissen";
import type { KraftDef } from "../../packages/sim/src/kraefte";
import type { BildDef, PostDef } from "../../packages/sim/src/belohnungen";
import type { BalanceFile, BananenFile, EnemiesFile, HeroesFile, MapDef, ModesFile, ProgressionFile, TowersFile } from "../../packages/sim/src/types";

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "data");

export function readJson<T = unknown>(rel: string): T {
  return JSON.parse(readFileSync(join(DATA_DIR, rel), "utf8")) as T;
}

export function mapFiles(): string[] {
  return readdirSync(join(DATA_DIR, "maps")).filter((f) => /^M\d\d\.json$/.test(f)).sort();
}

export interface RawData {
  towers: TowersFile;
  /** Helden mit Stufen und Fähigkeiten. */
  heroes: HeroesFile;
  enemies: EnemiesFile;
  runden: Record<"normal" | "alternativ", (string | number)[][][]>;
  modes: ModesFile;
  /** Spielarten je Karte und Schwierigkeit. */
  spielarten: { arten: SpielartDef[]; tagesaufgabe: { karten: string[]; regeln: { name: string; runden: [number, number] }[] } };
  balance: BalanceFile;
  /** Regeln für Bananen am Boden (Teil 3). */
  bananen: BananenFile;
  texts: unknown;
  progression: ProgressionFile;
  /** Namensfilter für Koop (12.3). */
  blocklist: unknown;
  /** Fähigkeiten-Übersicht (aus towers.json erzeugt, fehlt sie, meldet die Validierung das). */
  abilities?: unknown;
  /** Musik je Karte (14.4). */
  music: unknown;
  /** Affenwissen: sechs Zweige, Erfolge mit Punkten, gemeinsame Fähigkeiten. */
  wissen: { erfolge: WissenErfolg[]; aktionen: WissenAktion[]; zweige: WissenZweig[] };
  /** Kräfte im Laden. */
  kraefte: { kraefte: KraftDef[] };
  /** Truhe, Post, Bilder und Banner. */
  belohnungen: { kraefte: string[]; post: PostDef[]; avatare: BildDef[]; banner: BildDef[] };
  maps: MapDef[];
}

export function readAll(): RawData {
  return {
    towers: readJson("towers.json"),
    heroes: readJson("heroes.json"),
    enemies: readJson("enemies.json"),
    runden: readJson("runden.json"),
    modes: readJson("modes.json"),
    spielarten: readJson("spielarten.json"),
    balance: readJson("balance.json"),
    bananen: readJson("bananen.json"),
    texts: readJson("texts.de.json"),
    progression: readJson("progression.json"),
    blocklist: readJson("blocklist.json"),
    abilities: existsSync(join(DATA_DIR, "abilities.json")) ? readJson("abilities.json") : undefined,
    music: readJson("music.json"),
    wissen: readJson("wissen.json"),
    kraefte: readJson("kraefte.json"),
    belohnungen: readJson("belohnungen.json"),
    maps: mapFiles().map((f) => readJson<MapDef>(join("maps", f))),
  };
}

export function contentFromDisk(): Content {
  const d = readAll();
  return buildContent({ balance: d.balance, bananen: d.bananen, enemies: d.enemies, modes: d.modes, towers: d.towers, maps: d.maps, helden: d.heroes });
}

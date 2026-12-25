// Inhalte für den Simulator. Mit BAL_OVERRIDE (JSON) lassen sich Datenwerte probeweise ändern,
// ohne die Dateien anzufassen, z. B. BAL_OVERRIDE='{"hp":{"B1":450},"balance":{"kerneProGp":0.6}}'.
// Gefundene Werte werden danach in data/*.json übernommen (8.6: Daten anpassen, nicht Code).
import balance from "../../data/balance.json";
import bananen from "../../data/bananen.json";
import enemies from "../../data/enemies.json";
import heroes from "../../data/heroes.json";
import modes from "../../data/modes.json";
import towers from "../../data/towers.json";
import { buildContent, type Content } from "../../packages/sim/src/content";
import { ALL_MAPS } from "../../packages/sim/src/maps";
import type { BalanceFile, BananenFile, EnemiesFile, HeroesFile, ModesFile, TowersFile } from "../../packages/sim/src/types";

export interface Override {
  /** Hüllen-HP je Wächter-, Boss- oder Rostling-ID. */
  hp?: Record<string, number>;
  /** Flache Felder oder Unterobjekte von balance.json (werden zusammengeführt). */
  balance?: Record<string, unknown>;
  /** Felder je Modus-ID. */
  modes?: Record<string, Record<string, unknown>>;
  /** Felder je Kartenschwierigkeit (anfaenger, mittel, …). */
  diff?: Record<string, Record<string, unknown>>;
  /** Phasengrenzen („ab“) je Boss, z. B. {"B1": [1, 0.85, 0.4, 0.15]}. */
  phases?: Record<string, number[]>;
}

function merge(dst: Record<string, unknown>, src: Record<string, unknown>): void {
  for (const [k, v] of Object.entries(src)) {
    if (v && typeof v === "object" && !Array.isArray(v) && dst[k] && typeof dst[k] === "object") merge(dst[k] as Record<string, unknown>, v as Record<string, unknown>);
    else dst[k] = v;
  }
}

export function currentOverride(): Override | null {
  const raw = process.env.BAL_OVERRIDE;
  return raw ? (JSON.parse(raw) as Override) : null;
}

export function loadBalanceContent(o: Override | null = currentOverride()): Content {
  const b = structuredClone(balance) as unknown as Record<string, unknown>;
  const e = structuredClone(enemies) as unknown as EnemiesFile;
  const m = structuredClone(modes) as unknown as ModesFile;
  if (o?.balance) merge(b, o.balance);
  if (o?.hp) for (const list of [e.rostlinge, e.waechter, e.bosse] as { id: string; huelleHp: number }[][]) for (const u of list) if (o.hp[u.id] !== undefined) u.huelleHp = o.hp[u.id];
  if (o?.phases) for (const b of e.bosse) if (o.phases[b.id]) b.phasen.forEach((ph, i) => { if (o.phases![b.id][i] !== undefined) ph.ab = o.phases![b.id][i]; });
  if (o?.modes) for (const md of m.modi) if (o.modes[md.id]) Object.assign(md, o.modes[md.id]);
  if (o?.diff) for (const d of m.kartenSchwierigkeit) if (o.diff[d.id]) Object.assign(d, o.diff[d.id]);
  return buildContent({ balance: b as unknown as BalanceFile, bananen: bananen as unknown as BananenFile, enemies: e, modes: m, towers: towers as unknown as TowersFile, helden: heroes as unknown as HeroesFile, maps: ALL_MAPS });
}

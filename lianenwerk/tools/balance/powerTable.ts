// Tabelle der gemessenen Turmkraft (towerBench), zwischengespeichert je Datenstand.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadContent } from "../../packages/sim/src/data";
import { allLevelCombos, benchHash, type BenchResult } from "./towerBench";
import { setPowerTable, type PowerTable } from "./power";
import { runPool, type Job } from "./pool";

export const ROOT = fileURLToPath(new URL("../..", import.meta.url)).replace(/\/$/, "");
export const CACHE_DIR = ROOT + "/tools/balance/.cache";
/** Rohergebnisse der Partien (nicht im Repo). */
export const RESULTS = CACHE_DIR + "/ergebnisse.json";

function file(hash: string): string { return `${CACHE_DIR}/kraft-${hash}.json`; }

/** Lädt die Tabelle zum aktuellen Datenstand, falls vorhanden, und gibt sie an die Bots weiter. */
export function loadPowerTable(): PowerTable | null {
  const f = file(benchHash(ROOT));
  if (!existsSync(f)) return null;
  const t = JSON.parse(readFileSync(f, "utf8")) as PowerTable;
  setPowerTable(t);
  return t;
}

/** Misst alle Türme in allen erlaubten Ausbaustufen (falls noch nicht im Cache). */
export async function ensurePowerTable(workers?: number, log = (s: string) => console.log(s)): Promise<PowerTable> {
  const have = loadPowerTable();
  if (have) return have;
  const c = loadContent();
  const jobs: Job[] = [];
  for (const t of c.towers) if (t.kategorie !== "Wirtschaft") for (const combo of allLevelCombos()) jobs.push({ t: "bench", tower: t.id, combo });
  log(`Messe Turmkraft: ${jobs.length} Ausbaustände …`);
  const res = await runPool<BenchResult>(jobs, workers, (_, done, total) => { if (done % 300 === 0) log(`  ${done}/${total}`); });
  const table: PowerTable = {};
  for (const r of res) (table[r.tower] ||= {})[r.combo] = { dps: Math.round(r.dps * 1000) / 1000, s: Math.round(r.strom * 1000) / 1000, z: Math.round(r.zaeh * 1000) / 1000, len: r.len };
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(file(benchHash(ROOT)), JSON.stringify(table));
  setPowerTable(table);
  return table;
}

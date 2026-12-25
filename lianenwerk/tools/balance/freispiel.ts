// Misst das freie Spiel: Bot A mit Held „Ambra“ gewinnt eine Karte und spielt weiter, bis der Herzbaum fällt.
// Schreibt docs/balance/freispiel.json (geschaffte Runden nach dem Sieg je Schwierigkeit und Kartenstufe).
//
//   npm run balance:frei          # je 4 Partien
//   npm run balance:frei -- 8     # je 8 Partien
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadBalanceContent } from "./content";
import { botLevel, type MatchResult } from "./match";
import { defaultWorkers, runPool, type Job } from "./pool";
import { ensurePowerTable } from "./powerTable";

const DATEI = fileURLToPath(new URL("../../docs/balance/freispiel.json", import.meta.url)), HOECHSTENS = 120;
const n = Number(process.argv[2] ?? 4), c = loadBalanceContent();
await ensurePowerTable(defaultWorkers());
const jobs: (Job & { t: "match" })[] = [], wo: string[] = [];
for (const modeId of ["leicht", "mittel", "schwer"]) for (const klasse of ["anfaenger", "mittel"]) {
  const maps = c.maps.filter((m) => m.schwierigkeit === klasse);
  for (let i = 0; i < n; i++) {
    const mapId = maps[i % maps.length].id;
    jobs.push({ t: "match", spec: { mapId, modeId, bot: "A", seed: 1000 + i * 7919, level: botLevel(c, mapId, modeId, 15), held: "H01", frei: HOECHSTENS } });
    wo.push(`${modeId} · ${klasse}`);
  }
}
const res = await runPool<MatchResult>(jobs, defaultWorkers());
const zeilen = [...new Set(wo)].map((w) => {
  const r = res.filter((_, i) => wo[i] === w), s = r.filter((x) => x.win);
  return { wo: w, partien: r.length, siege: s.length, runden: s.map((x) => x.freiRunden!).sort((a, b) => a - b), sekunden: Math.max(...r.map((x) => Math.round(x.ms / 1000))) };
});
for (const z of zeilen) console.log(`${z.wo.padEnd(20)} ${z.siege}/${z.partien} Siege, danach noch ${z.runden.join(" ")} Runden  (längste Rechnung ${z.sekunden} s)`);
writeFileSync(DATEI, JSON.stringify(zeilen.map(({ sekunden: _, ...z }) => z), null, 1) + "\n");

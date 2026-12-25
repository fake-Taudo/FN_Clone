// Misst die Sonderarten: Bot A mit Held „Ambra“ spielt jede auf Anfängerkarten und mittleren Karten. Schreibt docs/balance/spielarten.json, daraus baut
// `npm run balance -- --report-only` die Tabelle im Bericht.
//
//   npm run balance:arten                          # alle Arten, je 6 Partien (etwa 6 Minuten)
//   npm run balance:arten -- halb,unplatzbar 12    # nur diese, je 12 Partien; andere Zeilen bleiben stehen
//   npm run balance:arten -- "halb@budgetFaktor=0.7;platzFaktor=0.9" 6   # Variante ausprobieren, wird nur gedruckt
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SPIELARTEN, spielart } from "../../packages/sim/src/spielarten";
import { loadBalanceContent } from "./content";
import { botLevel, type MatchResult } from "./match";
import { defaultWorkers, runPool, type Job } from "./pool";
import { ensurePowerTable } from "./powerTable";

const DATEI = fileURLToPath(new URL("../../docs/balance/spielarten.json", import.meta.url));
const KLASSEN = ["anfaenger", "mittel"] as const, LEVEL_PLUS = 15;
export interface ArtMessung { art: string; klasse: string; partien: number; siege: number; runden: number[] }

const [liste, laeufe = "6"] = process.argv.slice(2), n = Number(laeufe);
const arten = liste ? liste.split(",") : SPIELARTEN.filter((a) => a.medaille && a.regeln).map((a) => a.id);
const c = loadBalanceContent();
await ensurePowerTable(defaultWorkers());
const jobs: (Job & { t: "match" })[] = [], wo: { art: string; klasse: string }[] = [];
for (const eintrag of arten) {
  const [art, werte] = eintrag.split("@"), modeId = spielart(art)?.stufe;
  if (!modeId) throw new Error(`Unbekannte Spielart: ${art}`);
  const regeln = werte ? Object.fromEntries(werte.split(";").map((w) => { const [k, v] = w.split("="); return [k, Number(v)]; })) : undefined;
  for (const klasse of KLASSEN) {
    const maps = c.maps.filter((m) => m.schwierigkeit === klasse);
    for (let i = 0; i < n; i++) {
      const mapId = maps[i % maps.length].id;
      jobs.push({ t: "match", spec: { mapId, modeId, artId: art, regeln, bot: "A", seed: 1000 + i * 7919, level: botLevel(c, mapId, modeId, LEVEL_PLUS), held: "H01" } });
      wo.push({ art: eintrag, klasse });
    }
  }
}
const res = await runPool<MatchResult>(jobs, defaultWorkers()), neu: ArtMessung[] = [];
for (const art of arten) for (const klasse of KLASSEN) {
  const r = res.filter((_, i) => wo[i].art === art && wo[i].klasse === klasse);
  neu.push({ art, klasse, partien: r.length, siege: r.filter((x) => x.win).length, runden: r.map((x) => x.round).sort((a, b) => a - b) });
  console.log(`${art.padEnd(14)} ${klasse.padEnd(10)} ${neu.at(-1)!.siege}/${r.length}  (${neu.at(-1)!.runden.join(" ")})`);
}
const fest = neu.filter((x) => !x.art.includes("@"));
if (fest.length) {
  const alt = existsSync(DATEI) ? (JSON.parse(readFileSync(DATEI, "utf8")) as ArtMessung[]).filter((x) => !fest.some((f) => f.art === x.art && f.klasse === x.klasse)) : [];
  const nr = (x: ArtMessung) => SPIELARTEN.findIndex((a) => a.id === x.art) * 10 + KLASSEN.indexOf(x.klasse as (typeof KLASSEN)[number]);
  writeFileSync(DATEI, JSON.stringify([...alt, ...fest].sort((a, b) => nr(a) - nr(b)), null, 1) + "\n");
}

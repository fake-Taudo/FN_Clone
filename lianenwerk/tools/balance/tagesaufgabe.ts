// Misst die Regeln der Koop-Tagesaufgabe: Bot A mit Held „Ambra“ spielt jede Regel auf mehreren Karten des Kalenders.
// Schreibt docs/balance/tagesaufgabe.json (eine Zeile je Regel).
//
//   npm run balance:tag             # alle Regeln, je 4 Partien
//   npm run balance:tag -- 0,3 8    # nur diese Regeln (Zeile der Ausgabe, ab 0), je 8 Partien
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spielart, tagesId } from "../../packages/sim/src/spielarten";
import { loadBalanceContent } from "./content";
import { botLevel, type MatchResult } from "./match";
import { defaultWorkers, runPool, type Job } from "./pool";
import { ensurePowerTable } from "./powerTable";

const DATEI = fileURLToPath(new URL("../../docs/balance/tagesaufgabe.json", import.meta.url));
interface Zeile { regel: string; partien: { karte: string; sieg: boolean; runde: number }[] }

const [liste, laeufe = "4"] = process.argv.slice(2), je = Number(laeufe), c = loadBalanceContent();
await ensurePowerTable(defaultWorkers());
// Ein Jahr Kalender; je Regel die ersten Tage, die auf verschiedene Karten fallen
const tage = new Map<string, string[]>(), start = Date.UTC(2026, 0, 1, 12);
for (let i = 0; i < 366; i++) {
  const id = tagesId(start + i * 864e5), a = spielart(id)!, l = tage.get(a.motto!) ?? tage.set(a.motto!, []).get(a.motto!)!;
  if (l.length < je) l.push(id);
}
const regeln = [...tage.keys()].filter((_, i) => !liste || liste.split(",").includes(String(i)));
const jobs: (Job & { t: "match" })[] = regeln.flatMap((r) => tage.get(r)!.map((id, i) => {
  const a = spielart(id)!;
  return { t: "match" as const, spec: { mapId: a.karte!, modeId: a.stufe, artId: id, bot: "A" as const, seed: 1000 + i * 7919, level: botLevel(c, a.karte!, a.stufe, 15), held: "H01" } };
}));
const res = await runPool<MatchResult>(jobs, defaultWorkers());
const neu = regeln.map((regel): Zeile => ({ regel, partien: res.filter((_, i) => spielart(jobs[i].spec.artId!)!.motto === regel).map((x, i) => ({ karte: spielart(tage.get(regel)![i])!.karte!, sieg: x.win, runde: x.round })) }));
for (const z of neu) console.log(z.regel.padEnd(22), `${z.partien.filter((p) => p.sieg).length}/${z.partien.length}`, z.partien.map((p) => `${p.karte}:${p.runde}`).join(" "));
const alt = existsSync(DATEI) ? (JSON.parse(readFileSync(DATEI, "utf8")) as Zeile[]).filter((x) => !neu.some((n) => n.regel === x.regel)) : [];
writeFileSync(DATEI, JSON.stringify([...alt, ...neu], null, 1) + "\n");

// Balance-Simulator (8.6): spielt Läufe je Modus × Kartenklasse mit den Bots und speichert die Rohergebnisse.
//
//   npm run balance                      # Bot A, 100 Läufe je Zelle, dazu B und C mit je 20, Bericht schreiben
//   npm run balance -- --runs 20 --bots A --modes mittel --classes anfaenger
//   npm run balance -- --report-only     # nur BALANCE_REPORT.md aus den letzten Ergebnissen neu schreiben
//
// Ergebnisse: tools/balance/.cache/ergebnisse.json (nicht im Repo). Bericht: BALANCE_REPORT.md und docs/balance/*.svg.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadBalanceContent } from "./content";
import { botLevel, type MatchResult, type MatchSpec } from "./match";
import { runPool, defaultWorkers, type Job } from "./pool";
import { CACHE_DIR, RESULTS, ensurePowerTable } from "./powerTable";
import type { BotKind } from "./bots";

import { CLASSES, MODES, writeReport } from "./report";


function arg(name: string, def: string): string {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : def;
}
const flag = (name: string) => process.argv.includes("--" + name);

async function main() {
  const c = loadBalanceContent();
  if (flag("report-only")) {
    const res = JSON.parse(readFileSync(RESULTS, "utf8")) as MatchResult[];
    writeReport(c, res);
    console.log("Bericht geschrieben.");
    return;
  }
  const workers = Number(arg("workers", String(defaultWorkers())));
  const runsA = Number(arg("runs", "100"));
  const runsOther = Number(arg("runs-bc", String(Math.max(4, Math.round(runsA / 5)))));
  const bots = arg("bots", "A,B,C").split(",") as BotKind[];
  const modes = arg("modes", MODES.join(",")).split(",");
  const classes = arg("classes", CLASSES.join(",")).split(",");
  const mapsOnly = arg("maps", "") ? arg("maps", "").split(",") : null;
  const seedBase = Number(arg("seed", "1000"));
  const levelPlus = Number(arg("level-plus", "4"));

  await ensurePowerTable(workers);

  const jobs: Job[] = [];
  for (const bot of bots) {
    const runs = bot === "A" ? runsA : runsOther;
    for (const mode of modes) for (const cls of classes) {
      const maps = c.maps.filter((m) => m.schwierigkeit === cls && (!mapsOnly || mapsOnly.includes(m.id))).map((m) => m.id);
      if (!maps.length) continue;
      for (let k = 0; k < runs; k++) {
        const mapId = maps[k % maps.length];
        const spec: MatchSpec = { mapId, modeId: mode, bot, seed: seedBase + k * 7919 + (bot.charCodeAt(0) << 16), level: botLevel(c, mapId, mode, levelPlus) };
        jobs.push({ t: "match", spec });
      }
    }
  }
  // lange Läufe zuerst verteilen (schwer vor leicht), damit am Ende keine Kerne warten
  jobs.sort((a, b) => (a.t === "match" && b.t === "match" ? MODES.indexOf(b.spec.modeId as never) - MODES.indexOf(a.spec.modeId as never) : 0));
  console.log(`${jobs.length} Partien auf ${workers} Prozessen …`);
  const t0 = Date.now();
  const res = await runPool<MatchResult>(jobs, workers, (r, done, total) => {
    if (done % 25 === 0 || done === total) console.log(`  ${done}/${total}  (${Math.round((Date.now() - t0) / 1000)} s)`);
  });
  mkdirSync(CACHE_DIR, { recursive: true });
  // Ergebnisse anderer Zellen aus früheren Läufen behalten, gleiche Zellen ersetzen
  let all: MatchResult[] = [];
  if (existsSync(RESULTS) && !flag("fresh")) {
    const key = (r: MatchResult) => `${r.bot}|${r.modeId}|${c.map.get(r.mapId)!.schwierigkeit}`;
    const now = new Set(res.map(key));
    all = (JSON.parse(readFileSync(RESULTS, "utf8")) as MatchResult[]).filter((r) => !now.has(key(r)));
  }
  all.push(...res);
  writeFileSync(RESULTS, JSON.stringify(all));
  printTable(c, res);
  if (!flag("no-report")) writeReport(c, all);
}

function printTable(c: ReturnType<typeof loadBalanceContent>, res: MatchResult[]) {
  const bots = [...new Set(res.map((r) => r.bot))];
  for (const bot of bots) {
    console.log(`\nBot ${bot}: Siegquote (Läufe, Ø erreichte Runde)`);
    for (const mode of MODES) {
      const cells = CLASSES.map((cls) => {
        const rs = res.filter((r) => r.bot === bot && r.modeId === mode && c.map.get(r.mapId)!.schwierigkeit === cls);
        if (!rs.length) return "      –      ";
        const w = rs.filter((r) => r.win).length / rs.length;
        const avg = rs.reduce((s, r) => s + r.round, 0) / rs.length;
        return `${String(Math.round(w * 100)).padStart(3)} % (${rs.length}, R${avg.toFixed(0)})`;
      });
      console.log(`  ${mode.padEnd(7)} ${cells.join("  ")}`);
    }
    // Wo gehen die Leben verloren? Boss- und Wächterrunden gegen den Rest (Ø je Partie)
    for (const mode of MODES) {
      const md = c.mode.get(mode)!;
      const special = new Set([...md.waechter, ...md.bosse]);
      const rs = res.filter((r) => r.bot === bot && r.modeId === mode);
      if (!rs.length) continue;
      const per = new Map<number, number>();
      let rest = 0;
      for (const r of rs) {
        let prev = md.leben;
        r.lives.forEach((l, i) => { const loss = prev - l; prev = l; if (special.has(i + 1)) per.set(i + 1, (per.get(i + 1) || 0) + loss); else rest += loss; });
      }
      const parts = [...special].sort((a, b) => a - b).map((k) => `R${k}: ${((per.get(k) || 0) / rs.length).toFixed(0)}`);
      console.log(`  ${mode.padEnd(7)} Lebensverlust Ø  ${parts.join("  ")}  übrige Runden: ${(rest / rs.length).toFixed(0)}`);
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });

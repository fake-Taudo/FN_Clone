// Balance-Simulator (8.6): spielt Läufe je Modus × Kartenklasse mit den Bots und speichert die Rohergebnisse.
//
//   npm run balance                      # Bot A, 100 Läufe je Zelle, dazu B und C mit je 20, Bericht schreiben
//   npm run balance -- --runs 20 --bots A --modes mittel --classes anfaenger
//   npm run balance -- --plantage --bots A,D   # Teil 3: dieselben Partien mit Bananenplantagen, Vergleich mit den Läufen ohne
//   npm run balance -- --report-only     # nur BALANCE_REPORT.md aus den letzten Ergebnissen neu schreiben
//
// Bricht ein Lauf ab, macht derselbe Aufruf dort weiter: Fertige Partien liegen bis zum Ende in .cache/teil-<Prüfsumme>.jsonl.
// Ergebnisse: tools/balance/.cache/ergebnisse.json (nicht im Repo). Bericht: BALANCE_REPORT.md und docs/balance/*.svg.
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { loadBalanceContent } from "./content";
import { botLevel, type MatchResult, type MatchSpec } from "./match";
import { runPool, defaultWorkers, type Job } from "./pool";
import { CACHE_DIR, RESULTS, ensurePowerTable } from "./powerTable";
import type { BotKind } from "./bots";

import { CLASSES, MODES, luftschiffRunden, writeReport } from "./report";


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
  const plantage = flag("plantage");
  const levelPlus = Number(arg("level-plus", "4"));

  await ensurePowerTable(workers);

  const jobs: Job[] = [];
  for (const bot of bots) {
    const runs = bot === "A" || plantage ? runsA : runsOther;
    for (const mode of modes) for (const cls of classes) {
      const maps = c.maps.filter((m) => m.schwierigkeit === cls && (!mapsOnly || mapsOnly.includes(m.id))).map((m) => m.id);
      if (!maps.length) continue;
      for (let k = 0; k < runs; k++) {
        const mapId = maps[k % maps.length];
        // Mit Plantage dieselben Startwerte wie Bot A ohne: So lassen sich die Partien einzeln vergleichen
        const spec: MatchSpec = { mapId, modeId: mode, bot, seed: seedBase + k * 7919 + ((plantage ? "A" : bot).charCodeAt(0) << 16), level: botLevel(c, mapId, mode, levelPlus), ...(plantage ? { plantage } : {}) };
        jobs.push({ t: "match", spec });
      }
    }
  }
  // lange Läufe zuerst verteilen (schwer vor leicht), damit am Ende keine Kerne warten
  jobs.sort((a, b) => (a.t === "match" && b.t === "match" ? MODES.indexOf(b.spec.modeId as never) - MODES.indexOf(a.spec.modeId as never) : 0));
  // Prüfsumme über alle Daten: Nach einer Datenänderung zählen alte Teilergebnisse nicht mehr
  mkdirSync(CACHE_DIR, { recursive: true });
  const TEIL = `${CACHE_DIR}/teil-${createHash("sha1").update(JSON.stringify([c.towers, c.bananen, c.enemies, c.bosses, c.modes, [...c.mapDifficulty], c.maps, c.balance])).digest("hex").slice(0, 12)}.jsonl`;
  const spiel = (r: MatchSpec) => `${r.bot}|${r.plantage ? "P" : "-"}|${r.modeId}|${r.mapId}|${r.seed}|${r.level}`;
  const fertig = new Map<string, MatchResult>();
  if (existsSync(TEIL) && !flag("fresh")) for (const z of readFileSync(TEIL, "utf8").split("\n")) if (z.endsWith("}")) { const r = JSON.parse(z) as MatchResult; fertig.set(spiel(r), r); }
  const schon = jobs.flatMap((j) => (j.t === "match" && fertig.has(spiel(j.spec)) ? [fertig.get(spiel(j.spec))!] : []));
  const offen = jobs.filter((j) => j.t !== "match" || !fertig.has(spiel(j.spec)));
  console.log(`${offen.length} Partien auf ${workers} Prozessen …${schon.length ? ` (${schon.length} aus dem abgebrochenen Lauf)` : ""}`);
  const t0 = Date.now();
  const neu = await runPool<MatchResult>(offen, workers, (r, done, total) => {
    appendFileSync(TEIL, JSON.stringify(r) + "\n");
    if (done % 25 === 0 || done === total) console.log(`  ${done}/${total}  (${Math.round((Date.now() - t0) / 1000)} s)`);
  });
  const res = [...schon, ...neu];
  // Ergebnisse anderer Zellen aus früheren Läufen behalten, gleiche Zellen ersetzen
  let all: MatchResult[] = [];
  if (existsSync(RESULTS) && !flag("fresh")) {
    const key = (r: MatchResult) => `${r.bot}|${r.plantage ? "P" : "-"}|${r.modeId}|${c.map.get(r.mapId)!.schwierigkeit}`;
    const now = new Set(res.map(key));
    all = (JSON.parse(readFileSync(RESULTS, "utf8")) as MatchResult[]).filter((r) => !now.has(key(r)));
  }
  all.push(...res);
  writeFileSync(RESULTS, JSON.stringify(all));
  rmSync(TEIL, { force: true });
  if (plantage) printPlantage(c, res, all);
  else printTable(c, res);
  if (!flag("no-report")) writeReport(c, all);
}

/** Teil 3: Partien mit Plantage gegen dieselben Partien von Bot A ohne. */
function printPlantage(c: ReturnType<typeof loadBalanceContent>, res: MatchResult[], all: MatchResult[]) {
  const basis = new Map(all.filter((r) => r.bot === "A" && !r.plantage).map((r) => [`${r.mapId}|${r.modeId}|${r.seed}`, r]));
  const mittel = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
  for (const bot of [...new Set(res.map((r) => r.bot))]) {
    console.log(`\nBot ${bot} mit Plantage gegen Bot A ohne (gleiche Karten und Startwerte)`);
    for (const mode of MODES) for (const cls of CLASSES) {
      const rs = res.filter((r) => r.bot === bot && r.modeId === mode && c.map.get(r.mapId)!.schwierigkeit === cls);
      const paare = rs.map((r) => [r, basis.get(`${r.mapId}|${r.modeId}|${r.seed}`)!] as const).filter((x) => x[1]);
      if (!paare.length) continue;
      const q = (l: MatchResult[]) => 100 * mittel(l.map((r) => (r.win ? 1 : 0)));
      const mit = q(paare.map((x) => x[0])), ohne = q(paare.map((x) => x[1]));
      const bis = Math.min(60, c.mode.get(mode)!.runden);
      const lang = paare.filter(([a, b]) => a.earned.length >= bis && b.earned.length >= bis);
      const plus = 100 * (mittel(lang.map(([a]) => a.earned[bis - 1])) / mittel(lang.map(([, b]) => b.earned[bis - 1])) - 1);
      const farmen = rs.map((r) => r.farm!);
      console.log(`  ${mode.padEnd(7)} ${cls.padEnd(16)} ${mit.toFixed(0).padStart(3)} % statt ${ohne.toFixed(0).padStart(3)} % (${(mit - ohne >= 0 ? "+" : "") + (mit - ohne).toFixed(0)}, ${paare.length})  R${mittel(rs.map((r) => r.round)).toFixed(0)}/${mittel(paare.map((x) => x[1].round)).toFixed(0)}  Plantagen Ø ${mittel(farmen.map((f) => f.gebaut.length)).toFixed(1)}, erste R${mittel(farmen.filter((f) => f.gebaut.length).map((f) => f.gebaut[0])).toFixed(0)}  Verdienst bis R${bis} ${plus >= 0 ? "+" : ""}${plus.toFixed(0)} %  Ausbau ${top(farmen.flatMap((f) => f.ausbau))}`);
    }
    const alle = res.filter((r) => r.bot === bot);
    const p = alle.map((r) => [r, basis.get(`${r.mapId}|${r.modeId}|${r.seed}`)!] as const).filter((x) => x[1]);
    console.log(`  gesamt: gewonnen nur mit Plantage ${p.filter(([a, b]) => a.win && !b.win).length}, nur ohne ${p.filter(([a, b]) => !a.win && b.win).length} von ${p.length}`);
  }
}

function top(l: string[]): string {
  const n = new Map<string, number>();
  for (const x of l) n.set(x, (n.get(x) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k}×${v}`).join(" ");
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
    // Wo gehen die Leben verloren? Runden mit neuen Luftschiffen gegen den Rest (Ø je Partie)
    for (const mode of MODES) {
      const md = c.mode.get(mode)!;
      const special = new Set(luftschiffRunden(c, md));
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

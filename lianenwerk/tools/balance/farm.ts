// Plantagen-Tabelle (Teil 3, Kapitel 7): Pfade × Kaufrunde × Modus, gespeichert für den Balance-Bericht.
//
//   npx tsx tools/balance/farm.ts            # alle Modi, 3 Partien je Feld
//   npx tsx tools/balance/farm.ts --kurz     # nur Mittel, eine Partie je Feld (zum Abstimmen der Daten)
//   npx tsx tools/balance/farm.ts --pruefen  # Zielwerte aus Kapitel 7: Ertrag und Amortisation neu gemessen, der Rest aus dem Bericht
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadBalanceContent } from "./content";
import type { FarmResult, FarmSpec } from "./farmTest";
import type { MatchResult } from "./match";
import { MESSWERTE, ZEICHEN, datenSumme, plantageWerte, readMesswerte, zielwerte } from "./plantageReport";
import { runPool, type Job } from "./pool";
import { CACHE_DIR, RESULTS, ensurePowerTable } from "./powerTable";

export const FARM_RESULTS = CACHE_DIR + "/plantage.json";
/** Vollausbau je Pfad mit seinem besten Nebenpfad. */
export const AUSBAU = [["A", "B"], ["B", "A"], ["C", "B"]] as const;
export const KAUFRUNDEN = [4, 10, 20, 36] as const;

/** Misst Ertrag und Amortisation mit den aktuellen Daten nach und vergleicht mit dem Bericht. Code 1 bei verfehltem oder veraltetem Wert; begründete Abweichungen („!“) sind erlaubt (Kapitel 8, Punkt 10). */
async function pruefen() {
  const c = loadBalanceContent(), m = readMesswerte();
  if (!m) { console.log(`✗ ${MESSWERTE} fehlt: erst npm run balance`); process.exit(1); }
  await ensurePowerTable();
  const jobs: Job[] = m.partien.flatMap((p) => AUSBAU.flatMap(([main, second]) => [
    ...[KAUFRUNDEN[0], KAUFRUNDEN[3]].map((kauf): FarmSpec => ({ ...p, modeId: "mittel", main, second, kauf, ausbau: "sofort", quote: 1 })),
    { ...p, modeId: "mittel", main, second, kauf: KAUFRUNDEN[0], ausbau: "selbst", quote: 1 } as FarmSpec,
  ])).map((spec) => ({ t: "farm", spec }));
  const neu = plantageWerte(c, [], await runPool<FarmResult>(jobs));
  const w = { ...m.werte, pfade: neu.pfade, abstand: neu.abstand, dreiAnteil: neu.dreiAnteil };
  const frisch = datenSumme(c) === m.daten, ziele = zielwerte(c, w);
  console.log(`${frisch ? "✓" : "✗"} Bericht gehört zu den aktuellen Plantagen-Daten${frisch ? "" : " (npm run balance neu laufen lassen)"}`);
  for (const z of ziele) console.log(`${ZEICHEN[z.stand]} ${z.nr}. ${z.text.replace(/\*\*/g, "")}${z.stand === "begründet" ? " → begründet in BALANCE_REPORT.md" : ""}`);
  process.exit(frisch && ziele.every((z) => z.stand !== "verfehlt") ? 0 : 1);
}

async function main() {
  if (process.argv.includes("--pruefen")) return pruefen();
  const kurz = process.argv.includes("--kurz");
  const c = loadBalanceContent();
  await ensurePowerTable();
  // Gewonnene Partien von Bot A auf Mittel-Karten: Nur sie reichen bis zur letzten Runde
  const siege = (JSON.parse(readFileSync(RESULTS, "utf8")) as MatchResult[]).filter((r) => r.bot === "A" && r.win && !r.plantage && c.map.get(r.mapId)!.schwierigkeit === "mittel");
  const jobs: Job[] = [];
  for (const modeId of kurz ? ["mittel"] : ["leicht", "mittel", "schwer"]) {
    const alle = siege.filter((r) => r.modeId === modeId);
    const karten = [...new Set(alle.map((r) => r.mapId))];
    const partien = Array.from({ length: kurz ? 1 : 3 }, (_, i) => alle.filter((r) => r.mapId === karten[i % karten.length])[Math.floor(i / karten.length)]).filter(Boolean);
    for (const p of partien) for (const [main, second] of AUSBAU) for (const kauf of KAUFRUNDEN) for (const ausbau of kurz ? (["sofort"] as const) : (["sofort", "selbst"] as const)) {
      if (ausbau === "selbst" && kauf !== KAUFRUNDEN[0]) continue;
      const spec: FarmSpec = { mapId: p.mapId, modeId, seed: p.seed, main, second, kauf, ausbau, quote: 1 };
      jobs.push({ t: "farm", spec });
    }
  }
  const t0 = Date.now();
  const res = await runPool<FarmResult>(jobs);
  mkdirSync(CACHE_DIR, { recursive: true });
  if (!kurz) writeFileSync(FARM_RESULTS, JSON.stringify(res));
  const mittel = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN);
  for (const modeId of [...new Set(res.map((r) => r.modeId))]) for (const ausbau of ["sofort", "selbst"] as const) for (const kauf of KAUFRUNDEN) {
    const rs = res.filter((r) => r.modeId === modeId && r.kauf === kauf && r.ausbau === ausbau);
    if (!rs.length) continue;
    console.log(`${modeId} · Kauf R${kauf} · ${ausbau}`);
    for (const [main, second] of AUSBAU) {
      const q = rs.filter((r) => r.main === main);
      const von = Math.max(20, kauf);
      const band = mittel(q.flatMap((r) => r.ertrag.slice(von - 1, 60)));
      const spitze = mittel(q.map((r) => Math.max(...r.ertrag)));
      const kosten = mittel(q.map((r) => r.ausgaben.reduce((a, b) => a + b, 0)));
      const netto = mittel(q.map((r) => r.ertrag.reduce((a, b) => a + b, 0) - r.ausgaben.reduce((a, b) => a + b, 0)));
      const bot = mittel(q.map((r) => r.bot.reduce((a, b) => a + b, 0)));
      console.log(`  ${main}5${second}2  Kosten ${kosten.toFixed(0)}  Ø R${von}–60 ${band.toFixed(0)}  Spitze ${spitze.toFixed(0)}  bezahlt R${q.map((r) => r.bezahlt || "–").join("/")}  voll R${q.map((r) => r.voll || "–").join("/")}  netto ${netto.toFixed(0)} (${((100 * netto) / bot).toFixed(0)} % vom Verdienst)  Sek R20–60 ${mittel(q.flatMap((r) => r.sek.slice(19, 60))).toFixed(0)}`);
    }
  }
  console.log(`${jobs.length} Partien in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

if (process.argv[1]?.endsWith("farm.ts")) main().catch((e) => { console.error(e); process.exit(1); });

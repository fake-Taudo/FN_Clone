// Fingerabdruck der Simulation (Teil 2, Kapitel 10 Punkt 3): feste Partien mit festen Seeds, Bots aus dem
// Balance-Simulator. Verglichen werden alle Zahlen (Leben, Bananen/Kerne, Verdienst je Runde, Ausgaben) und ein
// Hash über alle Ereignisse jedes Ticks. Anzeigetexte (Namen, Meldungen) fließen bewusst NICHT ein: Teil 2 darf
// Namen ändern, aber keine Regel. Ergebnis muss bit-identisch zur Basis (baseline-sim.json) sein.
//
//   npx tsx tests/ballon/fingerprint.ts            → vergleicht mit tests/ballon/baseline-sim.json
//   npx tsx tests/ballon/fingerprint.ts --write    → schreibt die Basis neu (nur auf dem Ausgangsstand!)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Game } from "../../packages/sim/src/game";
import { loadContent } from "../../packages/sim/src/data";
import { makeBot, type BotKind } from "../../tools/balance/bots";
import { botLevel, runMatch, towersForLevel } from "../../tools/balance/match";
import { setPowerTable, type PowerTable } from "../../tools/balance/power";

const HERE = dirname(fileURLToPath(import.meta.url));
const BASE = process.env.FINGERPRINT_FILE || join(HERE, "baseline-sim.json");
// Eingefrorene Turmkraft-Tabelle der Bots (aus dem Ausgangsstand), damit der Vergleich nur die Simulation prüft
// und nicht vom Cache des Balance-Simulators abhängt (dessen Schlüssel ändert sich mit jedem Byte der Daten).
setPowerTable(JSON.parse(readFileSync(join(HERE, "kraft-basis.json"), "utf8")) as PowerTable);

/** Partien für die Zahlen (runMatch wie im Balance-Simulator). */
export const MATCHES: { mapId: string; modeId: string; bot: BotKind; seed: number }[] = [
  { mapId: "M01", modeId: "leicht", bot: "A", seed: 101 },
  { mapId: "M05", modeId: "mittel", bot: "A", seed: 205 },
  { mapId: "M08", modeId: "leicht", bot: "B", seed: 308 },
  { mapId: "M10", modeId: "schwer", bot: "A", seed: 410 },
  { mapId: "M13", modeId: "mittel", bot: "B", seed: 513 },
  { mapId: "M15", modeId: "mittel", bot: "A", seed: 615 },
  { mapId: "M17", modeId: "schwer", bot: "A", seed: 717 },
  { mapId: "M20", modeId: "mittel", bot: "C", seed: 820 },
];

/** Partien mit Ereignis-Hash pro Tick (strengster Vergleich). */
export const TRACES: { mapId: string; modeId: string; bot: BotKind; seed: number; maxRounds: number }[] = [
  { mapId: "M04", modeId: "mittel", bot: "A", seed: 4242, maxRounds: 30 },
  { mapId: "M19", modeId: "schwer", bot: "A", seed: 1919, maxRounds: 22 },
];

const DROP = new Set(["name", "text", "grund"]);

function fnv(h: number, s: string): number {
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

/** Spielt eine Partie Tick für Tick und hasht alle Ereignisse (ohne Anzeigetexte). */
export function trace(spec: (typeof TRACES)[number]): { ticks: number; events: number; hash: string; round: number; lives: number; kerne: number } {
  const c = loadContent();
  const g = new Game(c, { mapId: spec.mapId, modeId: spec.modeId, runSeed: spec.seed, players: [{ id: "bot", name: "Bot", farbe: "#2FBF71" }] });
  const bot = makeBot(spec.bot, g, "bot", towersForLevel(botLevel(c, spec.mapId, spec.modeId)), spec.seed ^ 0x5bd1e995);
  let h = 2166136261, ticks = 0, events = 0, rt = 0;
  const rep = (k: string, v: unknown) => (DROP.has(k) && typeof v === "string" ? undefined : v);
  while ((g.phase === "bau" || g.phase === "kampf") && g.round <= spec.maxRounds) {
    if (g.phase === "bau") { bot.act(false); g.command({ c: "start", p: "bot" }); rt = 0; }
    g.tick(); ticks++; rt++;
    for (const ev of g.events) { h = fnv(h, JSON.stringify(ev, rep)); events++; }
    g.events.length = 0;
    if (g.phase === "kampf" && rt % 30 === 0) bot.act(true);
    if (rt > 60 * 60 * 6) break;
  }
  return { ticks, events, hash: h.toString(16).padStart(8, "0"), round: g.round, lives: g.lives, kerne: g.players[0].kerne };
}

export function fingerprint(): { matches: unknown[]; traces: unknown[] } {
  const c = loadContent();
  const matches = MATCHES.map((m) => {
    const r = runMatch(c, { ...m, level: botLevel(c, m.mapId, m.modeId) });
    const { ms: _ms, msBot: _mb, ...rest } = r;
    return rest;
  });
  const traces = TRACES.map((t) => ({ ...t, ...trace(t) }));
  return { matches, traces };
}

function diff(a: unknown, b: unknown, path: string, out: string[]): void {
  if (out.length > 20) return;
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { out.push(`${path}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); return; }
  if (a && typeof a === "object") {
    const ka = Object.keys(a as object), kb = Object.keys(b as object);
    for (const k of new Set([...ka, ...kb])) diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`, out);
    return;
  }
  if (a !== b) out.push(`${path}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
}

if (process.argv[1] && process.argv[1].endsWith("fingerprint.ts")) {
  const t0 = Date.now();
  const fp = fingerprint();
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (process.argv.includes("--write")) {
    writeFileSync(BASE, JSON.stringify(fp, null, 1) + "\n");
    console.log(`Basis geschrieben: ${BASE} (${fp.matches.length} Partien, ${fp.traces.length} Ereignis-Spuren, ${secs} s)`);
  } else {
    if (!existsSync(BASE)) { console.error("Keine Basis vorhanden: " + BASE); process.exit(2); }
    const base = JSON.parse(readFileSync(BASE, "utf8"));
    const out: string[] = [];
    diff(base, JSON.parse(JSON.stringify(fp)), "fp", out);
    if (out.length) { console.error("✗ Sim-Fingerabdruck weicht ab:\n  " + out.join("\n  ")); process.exit(1); }
    const ev = (fp.traces as { events: number; hash: string }[]).map((t) => `${t.events} Ereignisse #${t.hash}`).join(", ");
    console.log(`✓ Sim bit-identisch: ${fp.matches.length} Partien, Spuren ${ev} (${secs} s)`);
  }
}

// Regressionstest Teil 3 (Regel 0.3, Kapitel 8 Punkt 1): Sim-Läufe ohne Bananenplantage sind bit-identisch zum
// Ausgangsstand („main“ = origin/claude/keen-davinci-svrfqe). Benutzt den Sim-Fingerabdruck aus Teil 2:
// 8 Partien des Balance-Simulators, 2 Ereignisspuren Tick für Tick und eine Koop-Partie mit 4 Spielern.
// Die Basis (tests/ballon/baseline-sim.json) wurde am 2026-12-24 mit allen 20 gemalten Karten neu erzeugt (mit den alten Kartendateien ist sie bit-identisch zur vorigen); Namen fließen
// nicht in den Fingerabdruck ein. Neu schreiben (nur nach gewollten Regeländerungen): fingerprint.ts --write.
//
//   npx tsx tests/bananen/regression.ts
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { fingerprint } from "../ballon/fingerprint";

const BASE = join(dirname(fileURLToPath(import.meta.url)), "..", "ballon", "baseline-sim.json");

function diff(a: unknown, b: unknown, path: string, out: string[]): void {
  if (out.length > 20) return;
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) { out.push(`${path}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`); return; }
  if (a && typeof a === "object") {
    for (const k of new Set([...Object.keys(a as object), ...Object.keys(b as object)])) diff((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`, out);
    return;
  }
  if (a !== b) out.push(`${path}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
}

const t0 = Date.now();
if (!existsSync(BASE)) { console.error("Keine Basis: " + BASE); process.exit(2); }
const fp = JSON.parse(JSON.stringify(fingerprint()));
const out: string[] = [];
diff(JSON.parse(readFileSync(BASE, "utf8")), fp, "fp", out);
const secs = ((Date.now() - t0) / 1000).toFixed(1);
if (out.length) { console.error("✗ Regression: Sim ohne Plantage weicht vom Ausgangsstand ab:\n  " + out.join("\n  ")); process.exit(1); }
const ev = (fp.traces as { events: number; hash: string }[]).map((t) => `${t.events} #${t.hash}`).join(", ");
const kp = (fp.koop as { events: number; hash: string }[]).map((t) => `${t.events} #${t.hash}`).join(", ");
console.log(`✓ Regression ohne T28 bit-identisch: ${fp.matches.length} Partien, Spuren ${ev}, Koop ${kp} (${secs} s)`);

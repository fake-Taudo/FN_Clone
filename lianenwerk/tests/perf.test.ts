// Performance-Pflichttests (19.1): 1500 Entitäten unter 8 ms pro Tick; 80 Runden bei ×3 ohne Speicherwachstum über 20 %.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { heavyFight } from "../tools/perf/last";
import { content } from "./helpers";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

describe("Performance (19.1)", () => {
  it("1500 Entitäten: Sim-Tick im Mittel und im 95. Perzentil unter 8 ms", () => {
    const r = heavyFight(content, 240, 1500);
    expect(r.entities).toBeGreaterThanOrEqual(1500);
    expect(r.avgMs).toBeLessThan(8);
    expect(r.p95Ms).toBeLessThan(8);
  }, 60_000);

  it("Dauerlauf 80 Runden (Schwer) bei ×3 mit Snapshots: Heap wächst um weniger als 20 %", () => {
    // eigener Prozess mit --expose-gc, damit der Heap nach einer Speicherbereinigung gemessen wird
    const out = execFileSync(process.execPath, ["--expose-gc", "--import", "tsx", "tools/perf/dauerlauf.ts", "3"], { cwd: ROOT, encoding: "utf8", timeout: 240_000 });
    const r = JSON.parse(out.trim().split("\n").pop()!);
    expect(r.gcExposed).toBe(true);
    expect(r.rounds).toBe(80);
    expect(r.phase).toBe("sieg");
    expect(r.growth).toBeLessThan(0.2);
  }, 300_000);
});

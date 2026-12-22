// Arbeitsprozess des Balance-Simulators: misst Türme oder spielt Partien, je nach Auftrag.
import { loadBalanceContent } from "./content";
import { runFarmTest } from "./farmTest";
import { runMatch } from "./match";
import { benchTower } from "./towerBench";
import { loadPowerTable } from "./powerTable";
import type { Job } from "./pool";

const c = loadBalanceContent();
loadPowerTable();

process.on("message", (m: { t?: "quit"; i: number; job: Job }) => {
  if (m.t === "quit") { process.exit(0); }
  try {
    const r = m.job.t === "bench" ? benchTower(c, m.job.tower, m.job.combo) : m.job.t === "farm" ? runFarmTest(c, m.job.spec) : runMatch(c, m.job.spec);
    process.send!({ i: m.i, r });
  } catch (e) {
    process.send!({ i: m.i, err: e instanceof Error ? e.stack || e.message : String(e) });
  }
});

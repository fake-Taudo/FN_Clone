// Verteilt Aufträge auf mehrere Node-Prozesse (je Kern einer). Jeder Prozess lädt die Inhalte einmal.
import { fork, type ChildProcess } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const WORKER = fileURLToPath(new URL("./worker.ts", import.meta.url));

export type Job =
  | { t: "bench"; tower: string; combo: [number, number, number] }
  | { t: "match"; spec: import("./match").MatchSpec }
  | { t: "farm"; spec: import("./farmTest").FarmSpec };

export function defaultWorkers(): number { return Math.max(1, availableParallelism()); }

export async function runPool<R>(jobs: Job[], workers = defaultWorkers(), onResult?: (r: R, done: number, total: number) => void): Promise<R[]> {
  const results: R[] = new Array(jobs.length);
  let next = 0, done = 0;
  const n = Math.min(workers, jobs.length);
  if (!n) return results;
  await new Promise<void>((resolve, reject) => {
    const kids: ChildProcess[] = [];
    const feed = (kid: ChildProcess) => {
      if (next >= jobs.length) { kid.send({ t: "quit" }); return; }
      const i = next++;
      kid.send({ i, job: jobs[i] });
    };
    for (let k = 0; k < n; k++) {
      const kid = fork(WORKER, [], { execArgv: ["--import", "tsx"], stdio: ["ignore", "inherit", "inherit", "ipc"] });
      kids.push(kid);
      kid.on("message", (m: { i: number; r?: R; err?: string }) => {
        if (m.err) { for (const x of kids) x.kill(); reject(new Error(`Auftrag ${m.i}: ${m.err}`)); return; }
        results[m.i] = m.r as R;
        done++;
        onResult?.(m.r as R, done, jobs.length);
        if (done === jobs.length) { for (const x of kids) x.send({ t: "quit" }); resolve(); return; }
        feed(kid);
      });
      kid.on("error", reject);
      feed(kid);
    }
  });
  return results;
}

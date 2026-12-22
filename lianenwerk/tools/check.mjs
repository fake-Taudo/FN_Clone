// npm run check: Typen, Daten, Karten und alle Tests.
// 1. Typen, Daten, Karten und die Funktionstests hängen nicht voneinander ab und laufen gleichzeitig.
// 2. Die Tests, die Rechenzeit messen (Sim-Tick, Koop-Last), laufen danach allein. Neben anderen Prozessen
//    würden sie die Auslastung der Maschine messen statt das Spiel.
// Ende mit Fehlercode, sobald ein Teil scheitert.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const vitest = join(root, "node_modules", "vitest", "vitest.mjs");
const npm = (name) => ({ name, cmd: "npm", args: ["run", "--silent", name] });
const ZEIT = "Performance|Last-Test";
const teile = [
  [npm("typecheck"), npm("validate"), npm("validate:maps"), { name: "test", cmd: process.execPath, args: [vitest, "run", "--exclude", "tests/perf.test.ts", "-t", "^(?!.*Last-Test)"] }],
  [{ name: "test (Rechenzeit)", cmd: process.execPath, args: [vitest, "run", "tests/perf.test.ts", "tests/coopnet.test.ts", "-t", ZEIT, "--no-file-parallelism"] }],
];

const run = (p) => new Promise((done) => {
  const t0 = Date.now();
  let out = "";
  const c = spawn(p.cmd, p.args, { cwd: root });
  c.stdout.on("data", (d) => { out += d; });
  c.stderr.on("data", (d) => { out += d; });
  c.on("close", (code) => done({ name: p.name, code, out, s: (Date.now() - t0) / 1000 }));
});

const bad = [];
for (const stufe of teile) for (const r of await Promise.all(stufe.map(run))) {
  console.log(`\n── ${r.name} (${r.s.toFixed(1)} s) ${r.code ? "✗ FEHLER" : "✓"}\n${r.out.trim()}`);
  if (r.code) bad.push(r.name);
}
console.log(bad.length ? `\ncheck: ${bad.join(", ")} fehlgeschlagen` : "\ncheck: alles grün");
process.exit(bad.length ? 1 : 0);

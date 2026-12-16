// Baut den Koop-Server zu einer einzigen Datei (dist-server/server.cjs). Daten und ws sind eingebunden,
// zur Laufzeit braucht der Render-Dienst also nur Node.
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const r = (p) => fileURLToPath(new URL(p, import.meta.url));
const pkg = JSON.parse(readFileSync(r("../package.json"), "utf8"));

await build({
  entryPoints: [r("../packages/server/src/index.ts")],
  outfile: r("../dist-server/server.cjs"),
  bundle: true,
  platform: "node",
  target: "node20",
  format: "cjs",
  sourcemap: true,
  alias: { "@sim": r("../packages/sim/src"), "@data": r("../data") },
  // Optionale Beschleuniger von ws: fehlen sie, nimmt ws reines JavaScript
  external: ["bufferutil", "utf-8-validate"],
  define: { "process.env.LIANENWERK_VERSION": JSON.stringify(pkg.version) },
  logLevel: "info",
});

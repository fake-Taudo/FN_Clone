// Code-Garantie (Teil 2 Regel 0.2, Anhang A): Simulation, Netzprotokoll und Server laufen exakt wie vorher.
// Verglichen wird der Laufzeit-Code: Jede Datei wird mit esbuild übersetzt (Typen und Kommentare fallen weg), dann
// werden Zeichenketten geleert. Was übrig bleibt, muss mit dem Ausgangsstand übereinstimmen. Erlaubt sind also nur
// neue Typen, Kommentare und Texte (Fehlermeldungen, Schnell-Chat-Sätze), keine Regel, kein Feld im Protokoll.
//
//   npx tsx tests/ballon/code-unchanged.ts [--base <git-ref>]
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const REPO = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: ROOT, encoding: "utf8" }).trim();
const PREFIX = relative(REPO, ROOT);
const i = process.argv.indexOf("--base");
export const BASE_REF = i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : process.env.BASE_REF || "origin/claude/keen-davinci-svrfqe";
/** Laufzeit-Code, der bit-identisch bleiben muss. */
export const DIRS = ["packages/sim/src", "packages/server/src"];

function walk(dir: string, out: string[]): void {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (n.endsWith(".ts")) out.push(relative(ROOT, p));
  }
}

function baseText(path: string): string | null {
  try {
    return execFileSync("git", ["show", `${BASE_REF}:${PREFIX ? PREFIX + "/" : ""}${path}`], { cwd: REPO, encoding: "utf8", maxBuffer: 32 << 20 });
  } catch {
    return null;
  }
}

/** Übersetzt TypeScript und leert alle Zeichenketten (auch die Textteile von Vorlagen, nicht deren Ausdrücke). */
export function runtimeShape(src: string): string {
  const js = transformSync(src, { loader: "ts", format: "esm", target: "es2022", legalComments: "none" }).code;
  let out = "", k = 0;
  while (k < js.length) {
    const ch = js[k];
    if (ch === '"' || ch === "'") {
      let j = k + 1;
      while (j < js.length && js[j] !== ch) j += js[j] === "\\" ? 2 : 1;
      out += '""'; k = j + 1; continue;
    }
    if (ch === "`") {
      // Vorlage: Text leeren, ${…} behalten (einfache Klammerzählung reicht für unseren Code)
      let j = k + 1; out += "`";
      while (j < js.length && js[j] !== "`") {
        if (js[j] === "\\") { j += 2; continue; }
        if (js[j] === "$" && js[j + 1] === "{") {
          let depth = 1, e = j + 2;
          while (e < js.length && depth) { if (js[e] === "{") depth++; else if (js[e] === "}") depth--; e++; }
          out += "${" + runtimeShapeExpr(js.slice(j + 2, e - 1)) + "}"; j = e; continue;
        }
        j++;
      }
      out += "`"; k = j + 1; continue;
    }
    out += ch; k++;
  }
  return out;
}
function runtimeShapeExpr(s: string): string { return s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""'); }

export function codeUnchanged(): { files: number; changedText: string[]; problems: string[] } {
  const files: string[] = [];
  for (const d of DIRS) walk(join(ROOT, d), files);
  const problems: string[] = [], changedText: string[] = [];
  let n = 0;
  for (const f of files) {
    const base = baseText(f);
    const now = readFileSync(join(ROOT, f), "utf8");
    if (base === null) { problems.push(`${f}: neue Datei`); continue; }
    n++;
    if (base === now) continue;
    if (runtimeShape(base) === runtimeShape(now)) changedText.push(f);
    else problems.push(`${f}: Laufzeit-Code geändert`);
  }
  return { files: n, changedText, problems };
}

if (process.argv[1]?.endsWith("code-unchanged.ts")) {
  const r = codeUnchanged();
  if (r.problems.length) {
    console.error(`✗ Code-Garantie gegen ${BASE_REF}:\n  ` + r.problems.join("\n  "));
    process.exit(1);
  }
  console.log(`✓ Code-Garantie gegen ${BASE_REF}: ${r.files} Dateien in Sim, Protokoll und Server, Laufzeit-Code gleich` +
    (r.changedText.length ? ` (nur Typen, Kommentare oder Texte geändert: ${r.changedText.join(", ")})` : ""));
}

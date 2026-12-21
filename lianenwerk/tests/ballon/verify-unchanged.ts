// verify-unchanged (Teil 2, Regel 0.2 und Kapitel 10 Punkt 1): Alle Zahlen, IDs und Verweise der Gegnerdaten sind
// identisch mit dem Ausgangsstand. Abweichen dürfen nur Anzeigename, Beschreibung, Optik (Farbe, Form, Muster,
// Größe) und Klang. Für alle übrigen Datendateien gilt: Struktur, Zahlen und Wahrheitswerte gleich (Texte frei).
//
//   npx tsx tests/ballon/verify-unchanged.ts [--base <git-ref>] [--strict-files enemies]
//
// Basis: BASE_REF oder --base, Standard origin/claude/keen-davinci-svrfqe (= Live-Stand, entspricht „main“).
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const REPO = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: ROOT, encoding: "utf8" }).trim();
const PREFIX = relative(REPO, ROOT);

function arg(name: string, def: string): string {
  const i = process.argv.indexOf("--" + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}
export const BASE_REF = arg("base", process.env.BASE_REF || "origin/claude/keen-davinci-svrfqe");

/** Felder der Gegnerdaten, die Teil 2 ändern darf (reine Darstellung). */
/** Kennung: ein Wort ohne Leerzeichen, beginnt klein. Sichtbare Einzelwörter beginnen groß oder sind Wörter wie „ja“. */
const IDENT = /^[a-z][A-Za-z0-9_.:\/-]*$/;
const FREE_ENEMY = new Set(["name", "text", "warnung", "optik", "klang", "konter"]);
/** Gegner-Datei: nur Teil-2-Felder frei, alles andere streng. Teil 3 ändert keine Gegnerdaten. */
const STRICT = new Set(["data/enemies.json"]);

function baseFile(path: string): unknown | null {
  try {
    return JSON.parse(execFileSync("git", ["show", `${BASE_REF}:${PREFIX ? PREFIX + "/" : ""}${path}`], { cwd: REPO, encoding: "utf8", maxBuffer: 64 << 20 }));
  } catch {
    return null;
  }
}

/**
 * Reine Anzeige-Datei: Hier dürfen Textlisten wachsen (z. B. mehr Ladetipps) und neue Einträge mit Anzeige-Kennungen
 * (Icon-Namen) dazukommen, solange sie keine Zahlen oder Schalter enthalten. Die Simulation liest die Datei nicht.
 */
const DISPLAY = new Set(["data/texts.de.json"]);

/** Enthält der Teilbaum weder Zahlen noch Wahrheitswerte? */
function noNumbers(v: unknown): boolean {
  if (typeof v === "string") return true;
  if (Array.isArray(v)) return v.every(noNumbers);
  if (v && typeof v === "object") return Object.values(v).every(noNumbers);
  return false;
}

/** Enthält der Teilbaum nur Texte (keine Zahlen, Schalter oder Kennungen)? */
function textOnly(v: unknown): boolean {
  if (typeof v === "string") return !IDENT.test(v);
  if (Array.isArray(v)) return v.every(textOnly);
  if (v && typeof v === "object") return Object.values(v).every(textOnly);
  return false;
}

function cmp(a: unknown, b: unknown, path: string, out: string[], strict: boolean, display = false): void {
  if (out.length > 40) return;
  if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || (a === null) !== (b === null)) {
    out.push(`${path}: Typ ${JSON.stringify(a)?.slice(0, 60)} → ${JSON.stringify(b)?.slice(0, 60)}`);
    return;
  }
  if (Array.isArray(a)) {
    const bb = b as unknown[];
    if (a.length !== bb.length && !(display && a.every((x) => typeof x === "string") && bb.every((x) => typeof x === "string"))) out.push(`${path}: Länge ${a.length} → ${bb.length}`);
    for (let i = 0; i < Math.min(a.length, bb.length); i++) cmp(a[i], bb[i], `${path}[${i}]`, out, strict, display);
    return;
  }
  if (a && typeof a === "object") {
    const A = a as Record<string, unknown>, B = b as Record<string, unknown>;
    for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) {
      if (k.startsWith("_")) continue;
      if (strict && FREE_ENEMY.has(k)) continue;
      // Neue reine Textabschnitte (z. B. Glossar in texts.de.json) sind erlaubt, neue Zahlen oder Schalter nicht
      if (!(k in A)) { if (strict || !(textOnly(B[k]) || (display && noNumbers(B[k])))) out.push(`${path}.${k}: neu`); continue; }
      if (!(k in B)) { if (!(display && noNumbers(A[k]))) out.push(`${path}.${k}: entfernt`); continue; }
      cmp(A[k], B[k], `${path}.${k}`, out, strict, display);
    }
    return;
  }
  // Texte in anderen Dateien sind frei, Kennungen nicht (ein Wort, klein beginnend, z. B. „ignoriertAblenker“, „rostlingkopf“)
  if (typeof a === "string" && !strict && !(IDENT.test(a) || IDENT.test(String(b)))) return;
  if (a !== b) out.push(`${path}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
}

export function verifyUnchanged(): { files: number; problems: string[] } {
  const files = readdirSync(join(ROOT, "data")).filter((f) => f.endsWith(".json")).map((f) => "data/" + f);
  files.push(...readdirSync(join(ROOT, "data", "maps")).filter((f) => f.endsWith(".json")).map((f) => "data/maps/" + f));
  const problems: string[] = [];
  let n = 0;
  for (const f of files) {
    const base = baseFile(f);
    if (base === null) continue; // neue Datei (z. B. data/bananen.json in Teil 3)
    const now = JSON.parse(readFileSync(join(ROOT, f), "utf8"));
    const out: string[] = [];
    cmp(base, now, f, out, STRICT.has(f), DISPLAY.has(f));
    problems.push(...out);
    n++;
  }
  return { files: n, problems };
}

if (process.argv[1]?.endsWith("verify-unchanged.ts")) {
  const r = verifyUnchanged();
  if (r.problems.length) {
    console.error(`✗ verify-unchanged gegen ${BASE_REF}: ${r.problems.length} Abweichung(en)\n  ` + r.problems.slice(0, 40).join("\n  "));
    process.exit(1);
  }
  console.log(`✓ verify-unchanged gegen ${BASE_REF}: ${r.files} Datendateien, alle Zahlen, IDs und Verweise gleich`);
}

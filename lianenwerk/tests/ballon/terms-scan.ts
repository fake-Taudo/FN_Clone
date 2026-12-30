// Begriffe-Scan (Teil 2 Kapitel 7 und 10 Punkt 2, Teil 3 Kapitel 8 Punkt 7): Kein sichtbarer Text enthält einen
// Altbegriff. Geprüft werden alle Zeichenketten der Datendateien, die String-Literale im Code von Client, Server
// und Simulation, die HTML-Seiten und das README. Kommentare, Schlüssel und interne IDs zählen nicht.
//
//   npx tsx tests/ballon/terms-scan.ts [--set ballon|bananen|alle] [--report]
//
// Ausnahmen (Änderungsprotokoll, Hinweis „früher …“ im README) stehen in tests/ballon/terms-ausnahmen.json.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");

const B = "(?<![A-Za-zÄÖÜäöüß])"; // Wortanfang (Frost ≠ Rost)
/** Altbegriffe aus Teil 2 (Gegner) – verboten in sichtbarem Text. */
export const BALLON_TERMS: [string, RegExp][] = [
  // auch in Zusammensetzungen („Bodenrostlinge“); reine Kennungen wie „rostling“ fallen oben heraus
  ["Rostling", /[Rr]ostling/],
  ["Rost…", new RegExp(B + "[Rr]ost(?!ock)")],
  ["Roboter", /(?<!Technik)Roboter/i], // Der Technikroboter ist eine Kraft der Affen
  ["Maschine", /Maschine/i],
  ["Hülle", /Hülle|Hüllen/],
  ["abschälen", /abschäl|abgeschält/i],
  ["Durchbruch", /Durchbr[uü]ch/i],
  ["Walze", /Walze/i],
  ["Rostopedia", /Rostopedia/i],
  ["Altname", new RegExp(B + "(" + [
    "Schraubling", "Kupferspule", "Zahnling", "Rollbot", "Pendler", "Doppelzahn", "Blitzläufer", "Isolator", "Hitzeschild", "Frostmantel",
    "Stahlkäfer", "Polsterbot", "Schlackeblock", "Säureglasur", "Rankenpanzer", "Quadro-Drohne", "Rotor-Wächter", "Reparatur-Drohne",
    "Aegis-Bot", "Chamäleon-Emitter", "Ablenker", "Hüpfbot", "Schwarmmutter", "Walzenpanzer", "Titan-Walze", "Schaltmeister", "Rostabwurf",
  ].join("|") + ")")],
  ["Altmodifikator", /Regenerier|Gedämpft|Dämpfung/],
];
/** Altbegriffe aus Teil 3 (Währung). */
export const BANANEN_TERMS: [string, RegExp][] = [
  ["Kerne", new RegExp(B + "Kern(e|en)?(?![a-zäöüß])")],
  ["Kern…", new RegExp(B + "Kern(e)?-")],
  ["Palmkern", /Palmkern/i],
  ["Münze", /Münze/i],
];
/** Nur zur Durchsicht ausgeben (Technik der Affen, kein Gegnerbegriff): */
export const REVIEW_TERMS: [string, RegExp][] = [["Drohne", /Drohne/], ["Panzer", /Panzer/], ["Bot", new RegExp(B + "Bot(?![a-zäöüß])")]];

interface Hit { file: string; line: number; term: string; text: string }

function walk(dir: string, out: string[], ext: RegExp): void {
  for (const n of readdirSync(dir)) {
    if (n === "node_modules" || n === "dist" || n.startsWith(".")) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out, ext);
    else if (ext.test(n)) out.push(p);
  }
}

function jsonStrings(v: unknown, out: string[]): void {
  if (typeof v === "string") out.push(v);
  else if (Array.isArray(v)) v.forEach((x) => jsonStrings(x, out));
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!k.startsWith("_")) jsonStrings(x, out);
}

/** String-Literale einer Codezeile (ohne Kommentare). */
function literals(line: string): string[] {
  const code = line.replace(/^\s*(\/\/|\*|\/\*).*$/, "").replace(/\s\/\/\s.*$/, "");
  const out: string[] = [];
  const re = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  let m: RegExpExecArray | null;
  // In Vorlagen zählt nur der Text, nicht der Code in ${…} (z. B. wb.rostlinge.length)
  while ((m = re.exec(code))) out.push(m[1] ?? m[2] ?? (m[3] ?? "").replace(/\$\{[^}]*\}/g, "…"));
  return out;
}

export function scan(terms: [string, RegExp][]): Hit[] {
  const ex = existsSync(join(HERE, "terms-ausnahmen.json")) ? (JSON.parse(readFileSync(join(HERE, "terms-ausnahmen.json"), "utf8")) as { datei: string; enthaelt: string }[]) : [];
  const hits: Hit[] = [];
  const check = (file: string, line: number, text: string) => {
    if (/^[a-z0-9_.:\-/]+$/.test(text)) return; // interne ID oder Schlüssel (z. B. „rostlinge“, „durchbruch“)
    for (const [term, re] of terms) {
      if (!re.test(text)) continue;
      if (ex.some((e) => file === e.datei && text.includes(e.enthaelt))) continue;
      hits.push({ file, line, term, text: text.length > 110 ? text.slice(0, 110) + "…" : text });
    }
  };
  // 1) Daten
  const data: string[] = [];
  walk(join(ROOT, "data"), data, /\.json$/);
  for (const f of data) {
    if (f.includes("/schemas/") || f.endsWith("blocklist.json")) continue;
    const strs: string[] = [];
    jsonStrings(JSON.parse(readFileSync(f, "utf8")), strs);
    for (const s of strs) check(relative(ROOT, f), 0, s);
  }
  // 2) Code: String-Literale
  const code: string[] = [];
  for (const d of ["packages/client/src", "packages/server/src", "packages/sim/src"]) walk(join(ROOT, d), code, /\.ts$/);
  for (const f of code) {
    readFileSync(f, "utf8").split("\n").forEach((ln, i) => { for (const s of literals(ln)) check(relative(ROOT, f), i + 1, s); });
  }
  // 3) HTML und Texte für Menschen
  for (const f of ["packages/client/index.html", "README.md"]) {
    if (!existsSync(join(ROOT, f))) continue;
    readFileSync(join(ROOT, f), "utf8").split("\n").forEach((ln, i) => check(f, i + 1, ln));
  }
  const pub: string[] = [];
  // public/ ist Build-Ausgabe (gitignored); statische Dateien des Clients liegen in packages/client/public
  if (existsSync(join(ROOT, "packages/client/public"))) walk(join(ROOT, "packages/client/public"), pub, /\.(html|json|webmanifest|txt)$/);
  for (const f of pub) readFileSync(f, "utf8").split("\n").forEach((ln, i) => check(relative(ROOT, f), i + 1, ln));
  return hits;
}

if (process.argv[1]?.endsWith("terms-scan.ts")) {
  const i = process.argv.indexOf("--set");
  const set = i >= 0 ? process.argv[i + 1] : "ballon";
  const terms = set === "bananen" ? BANANEN_TERMS : set === "alle" ? [...BALLON_TERMS, ...BANANEN_TERMS] : BALLON_TERMS;
  const hits = scan(terms);
  if (process.argv.includes("--report")) {
    const by = new Map<string, number>();
    for (const h of hits) by.set(h.term, (by.get(h.term) || 0) + 1);
    const files = new Map<string, number>();
    for (const h of hits) files.set(h.file, (files.get(h.file) || 0) + 1);
    console.log("Treffer je Begriff:", Object.fromEntries(by));
    console.log("Treffer je Datei:", Object.fromEntries([...files].sort((a, b) => b[1] - a[1])));
    const rv = scan(REVIEW_TERMS);
    console.log(`Zur Durchsicht (Affen-Technik, erlaubt): ${rv.length} Treffer (${[...new Set(rv.map((h) => h.term))].join(", ")})`);
  }
  if (hits.length) {
    console.error(`✗ Begriffe-Scan (${set}): ${hits.length} Treffer`);
    for (const h of hits.slice(0, process.argv.includes("--all") ? 9999 : 30)) console.error(`  ${h.file}${h.line ? ":" + h.line : ""} [${h.term}] ${h.text}`);
    process.exit(1);
  }
  console.log(`✓ Begriffe-Scan (${set}): kein Altbegriff in sichtbarem Text`);
}

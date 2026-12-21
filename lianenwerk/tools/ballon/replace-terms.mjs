#!/usr/bin/env node
// Teil 2, Phase 1: ersetzt Altbegriffe in allen sichtbaren Datentexten (Glossar Kapitel 3).
// Nur Zeichenketten mit Leerzeichen oder Großbuchstaben (IDs wie „rostlingkopf“ bleiben). Idempotent.
// Ausgabe: geänderte Texte mit Wörtern, die nach Robotern klingen, zur Durchsicht.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { isIdent, rewriteStrings } from "./lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const RULES = [
  [/Hüllen zerstört/g, "Schichten geplatzt"],
  [/[Zz]erstörte Hüllen/g, (m) => (m[0] === "Z" ? "Geplatzte Schichten" : "geplatzte Schichten")],
  [/Hülle-HP/g, "Schicht-HP"],
  [/Walzenkönigs/g, "Eisenwals"],
  [/Walzenkönig/g, "Eisenwal"],
  [/Rostlingen/g, "Ballons"],
  [/Rostlinge/g, "Ballons"],
  [/Rostlings/g, "Ballons"],
  [/Rostling/g, "Ballon"],
  [/rostlingen/g, "ballons"],
  [/Hüllen/g, "Schichten"],
  [/Hülle/g, "Schicht"],
  [/Durchbrüche/g, "Landungen"],
  [/Durchbruch/g, "Landung"],
  [/Rostfraß/g, "Lochfraß"],
  [/Rostopedia/g, "Ballonkunde"],
];
const REVIEW = /roll|fahr|Rad\b|Räder|Raupe|Motor|Metall|Schrott|repar|Blech|Schraub|Stahl|Rost|rostig|Maschin|Roboter|Walze|Panzer|Drohne|Bot\b|Kern/;
const changed = [];

function fix(v, path) {
  if (isIdent(v)) return v;
  let s = v;
  for (const [re, to] of RULES) s = s.replace(re, to);
  if (s !== v) changed.push([path, s]);
  return s;
}

const files = readdirSync(join(ROOT, "data")).filter((f) => f.endsWith(".json") && f !== "blocklist.json").map((f) => "data/" + f);
files.push(...readdirSync(join(ROOT, "data", "maps")).filter((f) => f.endsWith(".json")).map((f) => "data/maps/" + f));
for (const f of files) {
  const raw = readFileSync(join(ROOT, f), "utf8");
  const out = rewriteStrings(raw, (s) => fix(s, f));
  if (out !== raw) writeFileSync(join(ROOT, f), out);
}
const rev = changed.filter(([, s]) => REVIEW.test(s));
console.log(`${changed.length} Texte geändert, ${rev.length} zur Durchsicht:`);
if (process.argv.includes("--review")) for (const [p, s] of rev) console.log(`  ${p}: ${s}`);

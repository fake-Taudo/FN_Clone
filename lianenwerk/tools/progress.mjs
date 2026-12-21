#!/usr/bin/env node
// Pflegt progress.json (Quelle der Fortschrittsseite auf Render).
//
//   node tools/progress.mjs log "Text" [commit]     Protokolleintrag hinzufügen
//   node tools/progress.mjs phase <nr> offen|aktiv|fertig
//   node tools/progress.mjs task <phase> <nr|Text> [ja|nein]   Aufgabe abhaken (Nummer ab 1)
//   node tools/progress.mjs zahl <id> <ist>            Inhaltszähler setzen (z. B. tuerme 3)
//   node tools/progress.mjs tests <gruen> <gesamt>     Testergebnis setzen
//   node tools/progress.mjs ziel <nr> [ja|nein] ["Hinweis"]   Punkt der Ziellinie abhaken, optional mit Hinweis ("" entfernt ihn)
//   node tools/progress.mjs zeigen                     Kurzübersicht ausgeben
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "progress.json");
const p = JSON.parse(readFileSync(file, "utf8"));
const [cmd, ...args] = process.argv.slice(2);
const now = new Date().toISOString();
const yes = (v) => v === undefined || /^(ja|j|yes|y|1|true)$/i.test(v);
const fail = (msg) => { console.error("Fehler: " + msg); process.exit(1); };
const phase = (nr) => p.phasen.find((x) => x.id === Number(nr)) || fail("Phase " + nr + " gibt es nicht.");

switch (cmd) {
  case "log": {
    if (!args[0]) fail("Text fehlt.");
    const e = { zeit: now, text: args[0] };
    if (args[1]) e.commit = args[1];
    p.protokoll.push(e);
    break;
  }
  case "phase": {
    const ph = phase(args[0]);
    if (!["offen", "aktiv", "fertig"].includes(args[1])) fail("Status muss offen, aktiv oder fertig sein.");
    ph.status = args[1];
    if (args[1] === "fertig") ph.aufgaben.forEach((t) => (t.erledigt = true));
    break;
  }
  case "task": {
    const ph = phase(args[0]);
    const key = args[1];
    const t = /^\d+$/.test(key) ? ph.aufgaben[Number(key) - 1] : ph.aufgaben.find((x) => x.text.toLowerCase().includes(String(key).toLowerCase()));
    if (!t) fail("Aufgabe " + key + " nicht gefunden.");
    t.erledigt = yes(args[2]);
    break;
  }
  case "zahl": {
    const c = p.inhalte.find((x) => x.id === args[0]) || fail("Zähler " + args[0] + " gibt es nicht.");
    c.ist = Number(args[1]);
    break;
  }
  case "tests": {
    p.tests = { gruen: Number(args[0]), gesamt: Number(args[1]), stand: now };
    break;
  }
  case "ziel": {
    const d = p.ziellinie[Number(args[0]) - 1] || fail("Punkt " + args[0] + " gibt es nicht.");
    d.erledigt = yes(args[1]);
    if (args[2] !== undefined) { if (args[2]) d.hinweis = args[2]; else delete d.hinweis; }
    break;
  }
  case "zeigen":
  case undefined: {
    for (const ph of p.phasen) {
      const ok = ph.aufgaben.filter((t) => t.erledigt).length;
      console.log(`${String(ph.id).padStart(2)} ${ph.status.padEnd(6)} ${ph.name} (${ok}/${ph.aufgaben.length})`);
    }
    console.log("Inhalte: " + p.inhalte.map((c) => `${c.name} ${c.ist}/${c.soll}`).join(", "));
    console.log(`Tests: ${p.tests.gruen}/${p.tests.gesamt}`);
    process.exit(0);
  }
  default:
    fail("Unbekannter Befehl " + cmd);
}

p.aktualisiert = now;
writeFileSync(file, JSON.stringify(p, null, 2) + "\n");
console.log("progress.json aktualisiert (" + cmd + ").");

#!/usr/bin/env node
// Gesamtprüfung der Bananenplantage (Teil 3, Kapitel 8): alle elf Punkte in einem Lauf, mit Zahlen.
//
//    1  Regression: Läufe ohne T28 bit-identisch zum Ausgangsstand           tests/bananen/regression.ts
//    2  Einheitentests der Plantage                                          tests/plantage.test.ts, tests/ernte.test.ts
//    3  Tempo ×1 und ×3 liefern dieselben Zustände je Tick                   tests/plantage.test.ts
//    4  Netzwerk und Koop                                                    tests/plantage-netz.test.ts, tests/coopnet.test.ts
//    5  Speichern, alter Spielstand                                          tests/plantage-netz.test.ts, tests/save.test.ts
//    6  Höchstzahl 3 (Solo und Koop)                                         tests/plantage.test.ts, bedienung.mjs
//    7  Währungs-Scan                                                        tests/ballon/terms-scan.ts --set bananen
//    8  Tippflächen und Bedienung mit Touch                                  tests/bananen/bedienung.mjs
//    9  Zähler 27 Türme / 405 Upgrades                                       Daten und tests/data.test.ts
//   10  Balance-Zielwerte                                                    tools/balance/farm.ts --pruefen
//   11  Keine Konsolenfehler (Spieltest) und Leistung mit 3 Plantagen        tools/ui/spieltest.mjs, leistung.mjs
//   12  Screenshots                                                          tests/bananen/screens.mjs
//
//   node tests/bananen/run-all.mjs                 alles (baut den Client neu)
//   node tests/bananen/run-all.mjs --ohne-bilder   ohne neue Screenshots
//
// Was nicht voneinander abhängt, läuft gleichzeitig. Was Rechenzeit misst (Leistung, Sim-Tick, Koop-Last), läuft am Ende allein.
// Ergebnis: Tabelle in der Konsole und docs/bananen-screens/run-all.json. Code 1, wenn ein Punkt rot ist.
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TMP = join(tmpdir(), "lianenwerk-bananen");
mkdirSync(TMP, { recursive: true });
const ohneBilder = process.argv.includes("--ohne-bilder");
const VITEST = join(ROOT, "node_modules", "vitest", "vitest.mjs");

const run = (cmd, args) => new Promise((fertig) => {
  const t0 = Date.now();
  let out = "";
  const c = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, FORCE_COLOR: "0" } });
  c.stdout.on("data", (d) => { out += d; });
  c.stderr.on("data", (d) => { out += d; });
  c.on("close", (code) => fertig({ code: code ?? 1, out, secs: (Date.now() - t0) / 1000 }));
});
const node = (script, ...a) => run(process.execPath, [script, ...a]);
const tsx = (script, ...a) => run(process.execPath, ["--import", "tsx", script, ...a]);
const zeilen = (out, re) => out.split("\n").map((l) => l.trim()).filter((l) => re.test(l));
const letzte = (out, re = /^[✓✗]/) => zeilen(out, re).pop()?.slice(0, 300) ?? "";

const ergebnisse = [];
function melde(nr, name, ok, detail, r) {
  ergebnisse.push({ nr, name, ok, detail, sekunden: r ? Math.round(r.secs) : undefined });
  if (!ok && r) console.log(`── Punkt ${nr}, Ausgabe (Ende) ──\n${r.out.trim().split("\n").slice(-25).join("\n")}\n`);
}

/** Vitest mit JSON-Bericht; `faelle(re)` zählt grüne und alle Tests, deren voller Name passt. */
async function tests(name, args) {
  const json = join(TMP, name + ".json");
  const r = await run(process.execPath, [VITEST, "run", "--reporter=default", "--reporter=json", `--outputFile.json=${json}`, ...args]);
  let alle = [];
  try { alle = JSON.parse(readFileSync(json, "utf8")).testResults.flatMap((f) => f.assertionResults.map((a) => ({ ...a, datei: f.name }))); } catch { /* unten rot */ }
  alle = alle.filter((a) => a.status !== "pending" && a.status !== "skipped");
  return { r, alle, faelle: (re, datei = /./) => { const l = alle.filter((a) => re.test(a.fullName) && datei.test(a.datei)); return { gut: l.filter((a) => a.status === "passed").length, n: l.length, rot: l.filter((a) => a.status === "failed").map((a) => a.fullName) }; } };
}

const T0 = Date.now();
const bau = await run("npm", ["run", "--silent", "build:client"]);
if (bau.code) { console.log(bau.out); process.exit(1); }

// Stufe 1: rechnet, aber misst keine Zeit
const [regression, v, scan, typen, daten, texte] = await Promise.all([
  tsx("tests/bananen/regression.ts"),
  tests("alle", ["--exclude", "tests/perf.test.ts", "-t", "^(?!.*Last-Test)"]),
  tsx("tests/ballon/terms-scan.ts", "--set", "alle"),
  run("npm", ["run", "--silent", "typecheck"]), run("npm", ["run", "--silent", "validate"]), run("npm", ["run", "--silent", "upgrade-texte"]),
]);
// Stufe 2: Browser, je eigener Port
const [bedienung, spieltest, balance] = await Promise.all([
  node("tests/bananen/bedienung.mjs", "--port", "4189"),
  node("tools/ui/spieltest.mjs", "--port", "4185", "--out", "docs/spieltest"),
  tsx("tools/balance/farm.ts", "--pruefen"),
]);
const bilder = ohneBilder ? null : await node("tests/bananen/screens.mjs", "--out", "nachher", "--port", "4187");
// Stufe 3: misst Rechenzeit, läuft allein
const zeit = await tests("zeit", ["tests/perf.test.ts", "tests/coopnet.test.ts", "-t", "Performance|Last-Test", "--no-file-parallelism"]);
const leistung = await node("tests/bananen/leistung.mjs", "--port", "4198");

const punkt = (nr, name, l, r) => melde(nr, name, l.every((x) => x.n > 0 && x.gut === x.n), `${l.reduce((a, x) => a + x.gut, 0)}/${l.reduce((a, x) => a + x.n, 0)} Tests grün${l.flatMap((x) => x.rot).map((x) => "; rot: " + x).join("")}`, r);
melde(1, "Regression ohne T28 bit-identisch", regression.code === 0, letzte(regression.out) || letzte(regression.out, /./), regression);
punkt(2, "Einheitentests der Plantage", [v.faelle(/^(?!.*(jedes Tempo|4\. Plantage|Ticks pro Bild))/, /plantage\.test/), v.faelle(/./, /ernte\.test/)], v.r);
punkt(3, "Tempo ×1 und ×3 gleich", [v.faelle(/Ticks pro Bild/)], v.r);
punkt(4, "Netzwerk und Koop", [v.faelle(/Koop/, /plantage-netz/), v.faelle(/./, /coopnet\.test|server\.test|netcodec\.test/)], v.r);
punkt(5, "Speichern, alter Spielstand lädt", [v.faelle(/Speichern/, /plantage-netz/), v.faelle(/./, /save\.test|compat\.test/)], v.r);
punkt(6, "Höchstens 3 Plantagen je Spieler", [v.faelle(/4\. Plantage/)], v.r);
melde(7, "Währungs-Scan", scan.code === 0, letzte(scan.out) || letzte(scan.out, /./), scan);
// Die Schlusszeile („✓ Spieltest: …“) ist eine Zusammenfassung und keine eigene Prüfung
const bz = (out) => `${zeilen(out, /^✓(?! (Spieltest|Bedienung):)/).length} Prüfungen grün, ${zeilen(out, /^✗/).length} rot`;
melde(8, "Tippflächen ≥ 48 × 48 px, Bedienung mit Touch", bedienung.code === 0, `${bz(bedienung.out)} · ${letzte(bedienung.out, /48/)}`, bedienung);
const t = JSON.parse(readFileSync(join(ROOT, "data", "towers.json"), "utf8")).tuerme, up = t.reduce((a, x) => a + ["A", "B", "C"].reduce((s, p) => s + x.pfade[p].length, 0), 0);
const zaehler = v.faelle(/27 Türme/);
melde(9, "Zähler 27 Türme / 405 Upgrades", t.length === 27 && up === 405 && zaehler.n > 0 && zaehler.gut === zaehler.n && !typen.code && !daten.code && !texte.code, `${t.length} Türme, ${up} Upgrades; ${zaehler.gut}/${zaehler.n} Tests dazu grün; Typen, Daten, Upgrade-Texte ${typen.code || daten.code || texte.code ? "ROT" : "grün"}`, typen.code ? typen : daten.code ? daten : texte.code ? texte : v.r);
melde(10, "Balance-Zielwerte", balance.code === 0, zeilen(balance.out, /^[✓✗!]/).join("\n"), balance);
const zt = zeit.faelle(/./);
melde(11, "Keine Konsolenfehler, Leistung mit 3 Plantagen", spieltest.code === 0 && leistung.code === 0 && zt.n > 0 && zt.gut === zt.n, `Spieltest: ${bz(spieltest.out)}\n${letzte(leistung.out)}\nRechenzeit-Tests: ${zt.gut}/${zt.n} grün · ${zeilen(zeit.r.out, /Server-Tick Mittel|Rechnen/).pop() ?? ""}`, spieltest.code ? spieltest : leistung.code ? leistung : zeit.r);
if (bilder) melde(12, "Screenshots", bilder.code === 0, letzte(bilder.out, /Screenshots in/), bilder);
const alle = v.faelle(/./);
melde(0, "Alle Unit-Tests", alle.n > 0 && alle.gut === alle.n && v.r.code === 0, `${alle.gut}/${alle.n} grün, dazu ${zt.gut}/${zt.n} mit Zeitmessung${alle.rot.map((x) => "; rot: " + x).join("")}`, v.r);

ergebnisse.sort((a, b) => a.nr - b.nr);
for (const e of ergebnisse) console.log(`${e.ok ? "✓" : "✗"} ${String(e.nr).padStart(2)}  ${e.name}${e.sekunden !== undefined ? ` (${e.sekunden} s)` : ""}\n        ${String(e.detail).split("\n").join("\n        ")}`);
const rot = ergebnisse.filter((e) => !e.ok), sek = Math.round((Date.now() - T0) / 1000);
writeFileSync(join(ROOT, "docs", "bananen-screens", "run-all.json"), JSON.stringify({ datum: new Date().toISOString(), sekunden: sek, ergebnisse }, null, 1) + "\n");
console.log(`\n${rot.length ? "✗" : "✓"} Gesamtprüfung Teil 3: ${ergebnisse.length - rot.length} grün, ${rot.length} rot (${sek} s) → docs/bananen-screens/run-all.json`);
process.exit(rot.length ? 1 : 0);

// Upgrade-Texte (17.3): Jeder Text endet mit der Zahlenänderung in Klammern, z. B. „(Reichweite 3,2 → 3,7)“.
// Die Klammer wird aus den Upgrade-Effekten berechnet (towerStats.upgradeNote), damit Text und Werte nie auseinanderlaufen.
// Aufruf: npm run upgrade-texte            → prüft
//         npm run upgrade-texte -- --write → trägt die Klammern in data/towers.json ein
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { upgradeBaseText, upgradeNote } from "../packages/sim/src/towerStats";
import type { PathId, TowerDef } from "../packages/sim/src/types";

/** Höchstlänge des eigenen Satzes vor der Klammer. */
export const BASE_MAX = 90;

/** Erwarteter Text eines Upgrades: eigener Satz plus berechnete Klammer. */
export function wantedUpgradeText(def: TowerDef, p: PathId, stufe: number): string {
  return upgradeBaseText(def.pfade[p][stufe - 1].text) + " " + upgradeNote(def, p, stufe);
}

/** Alle Upgrades, deren Text nicht zur berechneten Klammer passt. */
export function upgradeTextMismatches(towers: { tuerme: TowerDef[] }): { id: string; ist: string; soll: string }[] {
  const out: { id: string; ist: string; soll: string }[] = [];
  for (const t of towers.tuerme) for (const p of ["A", "B", "C"] as PathId[]) t.pfade[p].forEach((u, i) => {
    const soll = wantedUpgradeText(t, p, i + 1);
    if (u.text !== soll) out.push({ id: u.id, ist: u.text, soll });
    else if (upgradeBaseText(u.text).length > BASE_MAX) out.push({ id: u.id, ist: u.text, soll: `eigener Satz höchstens ${BASE_MAX} Zeichen` });
  });
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const file = join(fileURLToPath(new URL("../data", import.meta.url)), "towers.json");
  let raw = readFileSync(file, "utf8");
  const bad = upgradeTextMismatches(JSON.parse(raw));
  if (!process.argv.includes("--write")) {
    if (bad.length) {
      console.error(`Upgrade-Texte: ${bad.length} ohne passende Zahlenänderung (npm run upgrade-texte -- --write)`);
      for (const b of bad.slice(0, 10)) console.error(`  ✗ ${b.id}: ${b.ist}\n    → ${b.soll}`);
      process.exit(1);
    }
    console.log(`Upgrade-Texte: alle ${(JSON.parse(raw) as { tuerme: TowerDef[] }).tuerme.length * 15} mit passender Zahlenänderung`);
  } else {
    for (const b of bad) {
      // Gleiche Sätze kommen bei mehreren Türmen vor: ab der eindeutigen Upgrade-ID suchen.
      const at = raw.indexOf(`"id": ${JSON.stringify(b.id)}`);
      const from = `"text": ${JSON.stringify(b.ist)}`;
      const i = at < 0 ? -1 : raw.indexOf(from, at);
      if (i < 0) throw new Error(`${b.id}: Text nicht gefunden`);
      raw = raw.slice(0, i) + `"text": ${JSON.stringify(b.soll)}` + raw.slice(i + from.length);
    }
    writeFileSync(file, raw);
    console.log(`Upgrade-Texte: ${bad.length} aktualisiert`);
  }
}

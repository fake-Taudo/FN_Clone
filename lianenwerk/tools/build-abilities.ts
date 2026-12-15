// Schreibt data/abilities.json aus den Fähigkeiten in data/towers.json.
// Aufruf: npm run abilities
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildAbilities } from "./lib/abilities";
import { DATA_DIR, readJson } from "./lib/dataFiles";
import type { TowersFile } from "../packages/sim/src/types";

const out = buildAbilities(readJson<TowersFile>("towers.json"));
writeFileSync(join(DATA_DIR, "abilities.json"), JSON.stringify(out, null, 1) + "\n");
console.log(`abilities.json geschrieben: ${out.faehigkeiten.length} Fähigkeiten`);

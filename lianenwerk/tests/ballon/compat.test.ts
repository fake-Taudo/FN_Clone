// Altstand-Kompatibilität (Teil 2 Kap. 10.4, Teil 3 Kap. 8.5): Ein auf dem Ausgangsstand erzeugter Spielstand lädt
// und spielt sich exakt gleich weiter; ein altes Profil behält Werkbuch-Entdeckungen und Siegel.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { restoreGame } from "@sim/save";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { defaultProfile, migrateProfile } from "../../packages/client/src/store/profile";
import { content } from "../helpers";
import { outcome, playRound } from "./make-fixtures";

const fx = (n: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", n), "utf8"));

describe("Altstand laden", () => {
  it("Spielstand vom Ausgangsstand lädt und spielt bit-identisch weiter", () => {
    const f = fx("save-main.json");
    const g = restoreGame(content, f.save);
    expect(JSON.parse(JSON.stringify(outcome(g)))).toEqual(f.before);
    for (let r = 0; r < 3; r++) playRound(g);
    expect(JSON.parse(JSON.stringify(outcome(g)))).toEqual(f.after);
  });

  it("Profil vom Ausgangsstand behält Werkbuch-Entdeckungen, Siegel und Level", () => {
    const f = fx("profil-main.json");
    const r = migrateProfile(f.profil, defaultProfile(() => 0.5), PROGRESSION.maxLevel, loadUnlocks());
    expect(r.hinweis).toBeUndefined();
    expect(r.profile.level).toBe(14);
    expect(r.profile.werkbuch).toEqual(f.profil.werkbuch);
    expect(r.profile.siegel).toEqual(f.profil.siegel);
    // Alle Entdeckungen zeigen auf vorhandene Einträge (IDs bleiben gleich)
    for (const id of [...r.profile.werkbuch.rostlinge, ...r.profile.werkbuch.waechter, ...r.profile.werkbuch.bosse]) expect(content.units.has(id)).toBe(true);
  });
});

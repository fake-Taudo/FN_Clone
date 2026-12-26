// Altstand-Kompatibilität (Teil 2 Kap. 10.4, Teil 3 Kap. 8.5): Ein auf dem Ausgangsstand erzeugter Spielstand lädt,
// die alten Türme werden zu Bananen (Spielstand-Version 3) und die Partie läuft mit den neuen Ballons weiter; ein altes Profil behält Level und Siegel.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { restoreGame } from "@sim/save";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { defaultProfile, migrateProfile } from "../../packages/client/src/store/profile";
import { pickSpots } from "../../tools/balance/placement";
import { content } from "../helpers";
import { outcome, playRound } from "./make-fixtures";

const fx = (n: string) => JSON.parse(readFileSync(join(__dirname, "fixtures", n), "utf8"));

describe("Altstand laden", () => {
  it("Spielstand vom Ausgangsstand lädt: alte Türme zurückgezahlt, alles andere bleibt, und er spielt sich weiter", () => {
    const f = fx("save-main.json");
    const wert = (f.save.towers as { invested: number }[]).reduce((n, t) => n + t.invested, 0);
    expect(wert).toBeGreaterThan(4000);
    const lade = () => restoreGame(content, structuredClone(f.save));
    const g = lade();
    expect(JSON.parse(JSON.stringify(outcome(g)))).toEqual({ ...f.before, getoetet: {}, tuerme: 0, kerne: f.before.kerne + wert });
    // Mit neuen Türmen geht es weiter, zweimal gleich
    const weiter = () => {
      const h = lade();
      for (const s of pickSpots(h, content.tower.get("T01")!, 4)) {
        const r = h.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
        if (r.ok) for (const p of ["A", "A", "A", "B", "B"] as const) h.command({ c: "upgrade", p: "p1", id: r.id!, path: p });
      }
      for (let r = 0; r < 3; r++) playRound(h);
      return JSON.parse(JSON.stringify(outcome(h)));
    };
    const a = weiter();
    expect(a.round).toBe(f.before.round + 3);
    expect(a.tuerme).toBe(4);
    expect(Object.keys(a.getoetet).length).toBeGreaterThan(0);
    for (const id of Object.keys(a.getoetet)) expect(content.units.has(id), id).toBe(true);
    expect(weiter()).toEqual(a);
  });

  it("Profil vom Ausgangsstand behält Siegel und Level; die Ballonkunde fängt mit den neuen Ballons von vorn an", () => {
    const f = fx("profil-main.json");
    const r = migrateProfile(f.profil, defaultProfile(() => 0.5), PROGRESSION.maxLevel, loadUnlocks());
    expect(r.hinweis).toBeUndefined();
    expect(r.profile.level).toBe(14);
    expect(r.profile.werkbuch).toEqual({ ballons: [], luftschiffe: [], bosse: [] });
    expect(r.profile.gesehen.buch).toBe(0);
    expect(r.profile.siegel).toEqual(f.profil.siegel);
  });
});

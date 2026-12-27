// Turm-XP: Verteilung je Runde, Preise der Stufen, Freischalten im Profil und Bestandsschutz für ältere Profile.
import { describe, expect, it } from "vitest";
import { loadContent, loadUnlocks, PROGRESSION as pr } from "@sim/data";
import { gratisStufen, rundenTurmXp, stufenXp } from "@sim/progression";
import type { PathId } from "@sim/types";
import { defaultProfile, migrateProfile, PROFILE_KEY, ProfileStore } from "../packages/client/src/store/profile";
import { MemoryKV, Store } from "../packages/client/src/store/storage";

const c = loadContent(), table = loadUnlocks(), T01 = c.tower.get("T01")!;
const PFADE: PathId[] = ["A", "B", "C"];
const store = (profil?: object) => { const s = new Store(new MemoryKV()); if (profil) s.write(PROFILE_KEY, profil); return s; };
const lade = (s = store()) => new ProfileStore(s, () => defaultProfile(() => 0.5), pr, table);
const lage = { runde: 10, modus: "mittel", kartenSchwierigkeit: "anfaenger", spieler: 1 } as const;

describe("Turm-XP", () => {
  it("Stufe 1 ist gratis, danach steigt der Preis bei jedem Turm und Pfad", () => {
    expect(gratisStufen(pr)).toBe(1);
    for (const t of c.towers) for (const p of PFADE) {
      const n = [1, 2, 3, 4, 5].map((k) => stufenXp(pr, t, p, k));
      expect(n[0]).toBe(0);
      for (let k = 2; k < 5; k++) expect(n[k], `${t.id} ${p}${k + 1}`).toBeGreaterThan(n[k - 1]);
    }
  });

  it("verteilt die XP einer Runde nach investierten Bananen auf die Turmarten", () => {
    const topf = pr.turmXp.basis + 10 * pr.turmXp.linear;
    expect(rundenTurmXp(pr, lage, [])).toEqual({});
    expect(rundenTurmXp(pr, lage, [{ typ: "T01", invested: 300 }])).toEqual({ T01: topf });
    const r = rundenTurmXp(pr, lage, [{ typ: "T01", invested: 100 }, { typ: "T01", invested: 200 }, { typ: "T02", invested: 100 }]);
    expect(r.T01).toBe(Math.round(topf * 0.75));
    expect(r.T02).toBe(Math.round(topf * 0.25));
    // schwerer Modus, schwere Karte und Mitspieler geben mehr
    const mehr = rundenTurmXp(pr, { ...lage, modus: "schwer", kartenSchwierigkeit: "experte", spieler: 4 }, [{ typ: "T01", invested: 1 }]);
    expect(mehr.T01).toBe(Math.round(topf * 1.3 * 1.6 * 1.3));
    // schwerere Regeln auch
    expect(rundenTurmXp(pr, { ...lage, artFaktor: 1.75 }, [{ typ: "T01", invested: 1 }]).T01).toBe(Math.round(topf * 1.75));
  });

  it("neues Profil: nur Stufe 1 frei, Freischalten kostet XP und bleibt gespeichert", () => {
    const s = store(), p = lade(s);
    expect(p.stufen("T01")).toEqual({ A: 1, B: 1, C: 1 });
    expect(p.schalteStufeFrei(T01, "A")).toBe(false);
    const n = p.stufeXp(T01, "A", 2);
    p.gibTurmXp({ T01: n - 1 });
    expect(p.kannAufwerten(T01)).toBe(p.stufeXp(T01, "B", 2) <= n - 1);
    expect(p.schalteStufeFrei(T01, "A")).toBe(false);
    p.gibTurmXp({ T01: 6 });
    expect(p.schalteStufeFrei(T01, "A")).toBe(true);
    expect(p.turmXp("T01")).toBe(5);
    expect(lade(s).stufen("T01")).toEqual({ A: 2, B: 1, C: 1 });
    // mehrere Stufen auf einmal: Der Mitspieler hat den eigenen Turm weiter ausgebaut als man selbst darf
    const bis4 = p.fehltXp(T01, "A", 4);
    expect(bis4).toBe(p.stufeXp(T01, "A", 3) + p.stufeXp(T01, "A", 4));
    p.gibTurmXp({ T01: bis4 });
    expect(p.schalteStufeFrei(T01, "A", 4)).toBe(true);
    expect(p.fehltXp(T01, "A", 4)).toBe(0);
    expect(p.schalteStufeFrei(T01, "A", 6)).toBe(false);
  });

  it("Bestandsschutz: Wer schon gespielt hat, behält alle Upgrades seiner bisherigen Türme", () => {
    const alt = lade(store({ schemaVersion: 1, name: "Mango", level: 7, xp: 30, stats: { partien: 9 } }));
    for (const id of ["T01", "T14", "T03"]) expect(alt.stufen(id)).toEqual({ A: 5, B: 5, C: 5 });
    expect(alt.stufen("T18")).toEqual({ A: 1, B: 1, C: 1 });
    // fertige Türme sammeln nicht weiter, neue schon
    alt.gibTurmXp({ T01: 50, T18: 50 });
    expect([alt.turmXp("T01"), alt.turmXp("T18")]).toEqual([0, 50]);
    // angelegt, aber nie gespielt: wie neu
    expect(lade(store({ schemaVersion: 1, name: "Neu", level: 1, xp: 0, stats: { partien: 0 } })).stufen("T01")).toEqual({ A: 1, B: 1, C: 1 });
  });

  it("unbrauchbare Werte fallen auf den Standard zurück, ?unlockall=1 öffnet alles", () => {
    const m = migrateProfile({ schemaVersion: 2, turmXp: { T01: -4, T02: "x", T03: 12.7, böse: 5 }, turmStufen: { T01: [9, -1, 2], T02: [1, 2], X: [1, 1, 1] } }, defaultProfile(() => 0), 50, table).profile;
    expect(m.turmXp).toEqual({ T03: 12 });
    expect(m.turmStufen).toEqual({ T01: [5, 0, 2] });
    const p = lade();
    p.unlockAll = true;
    expect(p.stufen("T06")).toEqual({ A: 5, B: 5, C: 5 });
  });
});

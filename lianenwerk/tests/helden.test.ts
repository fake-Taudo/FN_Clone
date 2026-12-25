import { describe, expect, it } from "vitest";
import { loadContent, loadUnlocks, PROGRESSION } from "../packages/sim/src/data";
import { Game } from "../packages/sim/src/game";
import { faehigkeitVon, heldMax, heldRundenXp, heldStufeBei, heldXpBis, setzeHeldXp } from "../packages/sim/src/helden";
import { captureState, restoreGame } from "../packages/sim/src/save";
import { makeSnapshot } from "../packages/sim/src/snapshot";
import { statDiff } from "../packages/sim/src/towerStats";
import { validCommand } from "../packages/server/src/validate";
import { defaultProfile, ProfileStore } from "../packages/client/src/store/profile";
import { MemoryKV, Store } from "../packages/client/src/store/storage";

const c = loadContent(), R = c.heldenRegeln;
const spiel = (spieler = 1) => {
  const g = new Game(c, { mapId: "M01", modeId: "mittel", runSeed: 7, players: Array.from({ length: spieler }, (_, i) => ({ id: "p" + (i + 1), name: "A" + i, farbe: "#fff" })) });
  for (const p of g.players) p.kerne = 1e6;
  return g;
};
/** Erster freier Platz für diesen Typ. */
function stelle(g: Game, typ: string, p = "p1"): number {
  for (let y = 2; y < 17; y++) for (let x = 2; x < 30; x++) {
    if (g.placementReason(typ, x, y)) continue;
    const r = g.command({ c: "place", p, tower: typ, x, y });
    if (r.ok) return r.id!;
    return -1;
  }
  return -1;
}
const laufe = (g: Game, ticks: number) => { for (let i = 0; i < ticks; i++) g.tick(); };

describe("Helden", () => {
  it("jede Stufe ändert Werte, jede Fähigkeit ist erreichbar, und niemand steht in der Turmliste", () => {
    expect(c.helden.map((h) => h.id)).toEqual(["H01", "H02", "H03"]);
    expect(c.towers.some((t) => t.held)).toBe(false);
    for (const h of c.helden) {
      expect(h.pfade.A).toHaveLength(heldMax(R) - 1);
      for (let n = 0; n < h.pfade.A.length; n++) expect(statDiff(h, { A: n, B: 0, C: 0 }, { A: n + 1, B: 0, C: 0 }).length, `${h.id} Stufe ${n + 2}`).toBeGreaterThan(0);
      for (const f of h.held!.faehigkeiten) expect(f.ab).toBeLessThanOrEqual(heldMax(R));
    }
  });

  it("höchstens ein Held je Spieler, im Koop für jeden einer", () => {
    const g = spiel(2);
    const a = stelle(g, "H01");
    expect(a).toBeGreaterThan(0);
    expect(g.command({ c: "place", p: "p1", tower: "H02", x: 5, y: 5 })).toMatchObject({ ok: false, grund: "held" });
    expect(stelle(g, "H02", "p2")).toBeGreaterThan(0);
    // Ein herrenloser Held lässt sich nur übernehmen, wenn man keinen eigenen hat
    g.freezePlayer("p2");
    const fremd = g.towers.find((t) => t.def.id === "H02")!;
    expect(g.command({ c: "adopt", p: "p1", id: fremd.id })).toMatchObject({ ok: false, grund: "held" });
    g.command({ c: "sell", p: "p1", id: a });
    expect(g.command({ c: "adopt", p: "p1", id: fremd.id }).ok).toBe(true);
  });

  it("lernt am Rundenende dazu und steigt von selbst auf", () => {
    const g = spiel(), t = g.towerById(stelle(g, "H01"))!;
    g.command({ c: "start", p: "p1" });
    g.spawnIdx = g.plan!.spawns.length;
    g.events.length = 0;
    g.tick();
    expect(g.round).toBe(2);
    expect(t.heldXp).toBe(heldRundenXp(R, 1));
    let runde = 1, xp = 0;
    while (heldStufeBei(R, xp) < 3) xp += heldRundenXp(R, runde++);
    expect(runde).toBeLessThanOrEqual(10); // erste Fähigkeit nach spätestens neun Runden
    while (heldStufeBei(R, xp) < heldMax(R)) xp += heldRundenXp(R, runde++);
    expect(runde).toBeGreaterThan(35);
    expect(runde).toBeLessThan(60); // höchste Stufe noch vor dem Ende von „Mittel“
    setzeHeldXp(g, t, heldXpBis(R, 4));
    expect(t.heldStufe).toBe(4);
    expect(t.stats.erkennung).toBe(true);
    expect(g.events.filter((e) => e.k === "heldStufe").map((e) => (e as { stufe: number }).stufe)).toEqual([2, 3, 4]);
    expect(g.command({ c: "upgrade", p: "p1", id: t.id, path: "A" })).toMatchObject({ ok: false, grund: "held" });
  });

  it("Stufen lassen sich sofort kaufen; gesammelte XP machen das billiger", () => {
    const g = spiel(), t = g.towerById(stelle(g, "H02"))!, p = g.players[0];
    const voll = makeSnapshot(g, -1).towers![0].held!.preis!;
    setzeHeldXp(g, t, 60);
    const halb = makeSnapshot(g, -1).towers![0].held!;
    expect(halb.preis!).toBeLessThan(voll);
    expect(halb).toMatchObject({ stufe: 1, xp: 60, ziel: R.stufenXp[0] });
    const vorher = p.kerne, wert = g.sellFor(t);
    for (let i = 1; i < heldMax(R); i++) expect(g.command({ c: "heldStufe", p: "p1", id: t.id }).ok).toBe(true);
    expect(t.heldStufe).toBe(heldMax(R));
    expect(p.kerne).toBeLessThan(vorher);
    expect(g.sellFor(t)).toBe(wert); // gekaufte Stufen gibt es beim Verkauf nicht zurück
    expect(g.command({ c: "heldStufe", p: "p1", id: t.id })).toMatchObject({ ok: false, grund: "max" });
    expect(makeSnapshot(g, -1).towers![0].held!.preis).toBeNull();
  });

  it("zwei Fähigkeiten mit eigener Abklingzeit, die zweite wird später stärker", () => {
    for (const h of c.helden) {
      const g = spiel(), t = g.towerById(stelle(g, h.id))!, [a, b] = h.held!.faehigkeiten;
      expect(g.command({ c: "ability", p: "p1", id: t.id })).toMatchObject({ ok: false, grund: "gesperrt" });
      setzeHeldXp(g, t, heldXpBis(R, a.ab));
      expect(g.command({ c: "ability", p: "p1", id: t.id, nr: 1, x: 10, y: 5 })).toMatchObject({ ok: false, grund: "gesperrt" });
      setzeHeldXp(g, t, heldXpBis(R, b.ab));
      g.command({ c: "start", p: "p1" });
      laufe(g, 300);
      expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
      expect([t.abilityCd, t.abilityCd2]).toEqual([a.abklingzeit, 0]);
      expect(g.command({ c: "ability", p: "p1", id: t.id, nr: 1, x: 10, y: 5 }).ok).toBe(true);
      expect(t.abilityCd2).toBe(b.abklingzeit);
      expect(g.command({ c: "ability", p: "p1", id: t.id, nr: 1, x: 10, y: 5 })).toMatchObject({ ok: false, grund: "abklingen" });
      laufe(g, 240);
      expect(t.abilityCd2).toBeCloseTo(b.abklingzeit - 4, 1);
      const s = makeSnapshot(g, -1);
      expect(s.tw[7]).toBeCloseTo(t.abilityCd2, 3);
      const vor = JSON.stringify(faehigkeitVon(t, 1)!.wirkung);
      setzeHeldXp(g, t, heldXpBis(R, heldMax(R)));
      expect(JSON.stringify(faehigkeitVon(t, 1)!.wirkung)).not.toBe(vor);
    }
  });

  it("verkauft und neu gesetzt macht er auf seiner Stufe weiter, die Fähigkeiten laden neu", () => {
    const g = spiel(), id = stelle(g, "H03");
    setzeHeldXp(g, g.towerById(id)!, heldXpBis(R, 7) + 15);
    g.command({ c: "sell", p: "p1", id });
    const t = g.towerById(stelle(g, "H03"))!;
    expect(t.heldStufe).toBe(7);
    expect(t.heldXp).toBe(heldXpBis(R, 7) + 15);
    expect(t.abilityCd2).toBeGreaterThan(0);
  });

  it("Spielstand: Stufe, XP und beide Abklingzeiten bleiben; zwei Helden werden abgelehnt", () => {
    const g = spiel(), t = g.towerById(stelle(g, "H02"))!;
    setzeHeldXp(g, t, heldXpBis(R, 8) + 100);
    t.abilityCd = 12.5; t.abilityCd2 = 33.25;
    const s = JSON.parse(JSON.stringify(captureState(g)!));
    const u = restoreGame(c, s).towers[0];
    expect([u.heldStufe, u.heldXp, u.abilityCd, u.abilityCd2]).toEqual([8, heldXpBis(R, 8) + 100, 12.5, 33.25]);
    expect(u.stats.schaden).toBe(t.stats.schaden);
    s.towers.push({ ...s.towers[0], id: 99, x: 20 });
    expect(() => restoreGame(c, s)).toThrow(/Held/);
  });

  it("Server lässt nur wohlgeformte Helden-Befehle durch", () => {
    expect(validCommand({ c: "heldStufe", id: 3 })).toEqual({ c: "heldStufe", p: "", id: 3 });
    expect(validCommand({ c: "heldStufe", id: "x" })).toBeNull();
    expect(validCommand({ c: "ability", id: 3, nr: 1 })).toMatchObject({ nr: 1 });
    expect(validCommand({ c: "ability", id: 3, nr: 7 })).not.toHaveProperty("nr");
  });

  it("Profil: ein Held ist geschenkt, die anderen kosten Affengeld und bleiben für immer", () => {
    const store = new Store(new MemoryKV()), neu = () => new ProfileStore(store, () => defaultProfile(() => 0), PROGRESSION, loadUnlocks());
    const s = neu(), preis = PROGRESSION.heldenPreis.H02;
    expect(s.held).toBe("H01");
    s.setLevel(50);
    expect(s.waehleHeld("H02")).toBe(false);
    s.gibAffengeld(preis - 1);
    expect(s.kaufeHeld("H02")).toBe(false);
    expect(s.heldBezahlbar).toBe(false);
    s.gibAffengeld(1);
    expect(s.heldBezahlbar).toBe(true);
    expect(s.kaufeHeld("H02")).toBe(true);
    expect(s.value.affengeld).toBe(0);
    expect(s.kaufeHeld("H02")).toBe(false);
    expect(s.waehleHeld("H02")).toBe(true);
    expect(neu().held).toBe("H02");
    s.setLevel(1);
    expect(s.held).toBe("H02");
    expect(s.waehleHeld("H99")).toBe(false);
  });
});

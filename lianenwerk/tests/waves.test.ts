import { describe, expect, it } from "vitest";
import { gpOfUnit } from "@sim/balance";
import { bossForRound, generateRound, guardianForRound, isSpecialRound, type WaveContext } from "@sim/waves";
import { content } from "./helpers";

const ctx = (modeId: string, runSeed = 7): WaveContext => ({
  map: content.map.get("M01")!, mode: content.mode.get(modeId)!, mapDiff: content.mapDifficulty.get("mittel")!, players: 1, runSeed,
});

describe("Wellen-Generator (8)", () => {
  it("ist deterministisch", () => {
    for (const r of [1, 7, 23, 45]) {
      const a = generateRound(content, ctx("mittel"), r), b = generateRound(content, ctx("mittel"), r);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
    }
    expect(JSON.stringify(generateRound(content, ctx("mittel", 1), 12))).not.toBe(JSON.stringify(generateRound(content, ctx("mittel", 2), 12)));
  });

  it("hält das Budget auf ±5 % (ohne Boss/Wächter)", () => {
    for (const m of ["leicht", "mittel", "schwer"]) {
      const c = ctx(m);
      for (let r = 1; r <= c.mode.runden; r++) {
        const plan = generateRound(content, c, r);
        const sum = plan.spawns.filter((s) => s.kind === "rostling").reduce((a, s) => a + gpOfUnit(content, s.unit, s.mods), 0);
        expect(Math.abs(sum - plan.budget) / plan.budget, `${m} Runde ${r}`).toBeLessThan(0.05);
      }
    }
  });

  it("setzt keinen Typ vor seiner ersten Runde ein", () => {
    const c = ctx("schwer");
    for (let r = 1; r <= 80; r++) {
      for (const s of generateRound(content, c, r).spawns) {
        const e = content.enemy.get(s.unit);
        if (e) expect(r, s.unit).toBeGreaterThanOrEqual(e.abRunde);
        for (const mod of s.mods) expect(r).toBeGreaterThanOrEqual(content.modifiers.find((x) => x.id === mod)!.abRunde);
        expect(s.mods.length).toBeLessThanOrEqual(2);
      }
    }
  });

  it("Bosse, Wächter und Spezialrunden an den richtigen Stellen", () => {
    const expected: Record<string, { w: number[]; b: number[] }> = {
      leicht: { w: [10, 30], b: [20, 40] },
      mittel: { w: [10, 30, 50], b: [20, 40, 60] },
      schwer: { w: [10, 30, 50, 70], b: [20, 40, 60, 80] },
    };
    for (const [m, e] of Object.entries(expected)) {
      const c = ctx(m);
      for (let r = 1; r <= c.mode.runden; r++) {
        const plan = generateRound(content, c, r);
        const guard = plan.spawns.filter((s) => s.kind === "waechter");
        const boss = plan.spawns.filter((s) => s.kind === "boss");
        expect(guard.length, `${m} ${r} Wächter`).toBe(e.w.includes(r) ? 1 : 0);
        expect(boss.length, `${m} ${r} Boss`).toBe(e.b.includes(r) ? 1 : 0);
        if (e.w.includes(r)) expect(guard[0].unit).toBe("W" + (e.w.indexOf(r) + 1));
        if (e.b.includes(r)) expect(boss[0].unit).toBe("B" + (e.b.indexOf(r) + 1));
        expect(!!plan.preview.spezial, `${m} ${r} Spezial`).toBe(r % 5 === 0 && !e.w.includes(r) && !e.b.includes(r));
        expect(guardianForRound(c.mode, r) > 0).toBe(e.w.includes(r));
        expect(bossForRound(c.mode, r) > 0).toBe(e.b.includes(r));
        expect(isSpecialRound(content, c.mode, r)).toBe(!!plan.preview.spezial);
      }
      // letzte Runde: Boss mit vollem Budget
      const last = generateRound(content, c, c.mode.runden);
      expect(last.spawns.some((s) => s.unit === "B" + c.mode.letzterBoss)).toBe(true);
    }
  });

  it("Runde 1 bringt etwa 20 bis 40 Rostlinge", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const n = generateRound(content, ctx("mittel", seed), 1).spawns.length;
      expect(n).toBeGreaterThanOrEqual(20);
      expect(n).toBeLessThanOrEqual(44); // „etwa“: nur Splitter ergeben 43
    }
  });

  it("die Vorschau stammt aus der echten Runde", () => {
    const plan = generateRound(content, ctx("mittel"), 33);
    expect(plan.preview.count).toBe(plan.spawns.length);
    expect(plan.preview.typen.reduce((a, t) => a + t.anzahl, 0)).toBe(plan.spawns.length);
  });
});

import { describe, expect, it } from "vitest";
import { canUpgradePath, gpOfType, gpOwnHull, kerneForHull, roundBudget, upgradePrice, towerPrice } from "@sim/balance";
import { content } from "./helpers";

const mittel = content.mode.get("mittel")!;
const mapMittel = content.mapDifficulty.get("mittel")!;

describe("Budget (8.1)", () => {
  it("rechnet die Beispielwerte nach", () => {
    const ex: [number, number][] = [[1, 43], [10, 226], [20, 563], [40, 1641], [60, 3244], [80, 5360]];
    for (const [r, v] of ex) expect(Math.abs(roundBudget(content, r, mittel, mapMittel) - v) / v).toBeLessThan(0.01);
  });
  it("Summen über 40, 60 und 80 Runden", () => {
    const sum = (n: number) => { let s = 0; for (let r = 1; r <= n; r++) s += roundBudget(content, r, mittel, mapMittel); return s; };
    expect(Math.abs(sum(40) - 26900) / 26900).toBeLessThan(0.02);
    expect(Math.abs(sum(60) - 75700) / 75700).toBeLessThan(0.02);
    expect(Math.abs(sum(80) - 162000) / 162000).toBeLessThan(0.02);
  });
  it("Koop-Faktor", () => {
    const solo = roundBudget(content, 10, mittel, mapMittel, 1);
    expect(roundBudget(content, 10, mittel, mapMittel, 4) / solo).toBeCloseTo(2.65, 5);
  });
});

describe("Gefahrenwert (8.2)", () => {
  it("R01 hat GP 1, R02 etwa 2", () => {
    expect(gpOfType(content, "R01")).toBeCloseTo(1, 5);
    expect(gpOfType(content, "R02")).toBeGreaterThan(1.9);
    expect(gpOfType(content, "R02")).toBeLessThan(2.2);
  });
  it("Immunität und Flieger erhöhen den GP", () => {
    const r09 = gpOfType(content, "R09");
    const plain = 2 * (1 + 0.35 * 0.4) + gpOfType(content, "R05");
    expect(r09).toBeCloseTo(plain * 1.25, 5);
    expect(gpOwnHull(content, "R09")).toBeCloseTo(r09 - gpOfType(content, "R05"), 5);
  });
  it("jede Hülle zahlt mindestens 1 Kern", () => {
    for (const e of content.enemies) expect(kerneForHull(content, e.id, [], mittel)).toBeGreaterThanOrEqual(1);
  });
});

describe("Preise und 5/2/0-Regel (5.6)", () => {
  it("T01 im typischen Vollausbau kostet etwa 9.665 Kerne", () => {
    const t = content.tower.get("T01")!;
    let sum = towerPrice(t, mittel);
    for (let s = 1; s <= 5; s++) sum += upgradePrice(content, t, "A", s, mittel);
    for (let s = 1; s <= 2; s++) sum += upgradePrice(content, t, "B", s, mittel);
    expect(Math.abs(sum - 9665)).toBeLessThan(30);
  });
  it("gültige und ungültige Endzustände", () => {
    const valid: [number, number, number][] = [[5, 2, 0], [5, 0, 2], [2, 2, 0], [3, 1, 0], [0, 2, 5]];
    const invalid: [number, number, number][] = [[3, 3, 0], [2, 2, 1], [5, 3, 0], [1, 1, 1]];
    const reachable = (target: [number, number, number]) => {
      // in beliebiger Reihenfolge aufbaubar? (Regel greift bei jedem Schritt)
      const lv = { A: 0, B: 0, C: 0 };
      const order: ("A" | "B" | "C")[] = [];
      (["A", "B", "C"] as const).forEach((p, i) => { for (let k = 0; k < target[i]; k++) order.push(p); });
      for (const p of order) { if (!canUpgradePath(lv, p).ok) return false; lv[p]++; }
      return true;
    };
    for (const v of valid) expect(reachable(v)).toBe(true);
    for (const v of invalid) expect(reachable(v)).toBe(false);
  });
  it("Preisformel mit TierFaktor und Pfadfaktor", () => {
    const t = content.tower.get("T01")!;
    expect(upgradePrice(content, t, "A", 1, mittel)).toBe(Math.round((220 * 0.55) / 5) * 5);
    expect(upgradePrice(content, t, "C", 5, mittel)).toBe(Math.round((220 * 28 * 1.1) / 5) * 5);
  });
});

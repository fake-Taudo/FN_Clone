import { describe, expect, it } from "vitest";
import { canUpgradePath, gpOfType, gpOwnHull, kerneForHull, roundBudget, upgradePrice, towerPrice } from "@sim/balance";
import { content } from "./helpers";
import { earnableKerne, entryTest, fullBuildCosts, matrixTest } from "../tools/balance/checks";

// Formelprüfung mit neutralen Faktoren: die abgestimmten Budgetfaktoren der Daten (Phase 10) ändern die Beispielwerte nicht.
const mittel = { ...content.mode.get("mittel")!, budgetFaktor: 1 };
const mapMittel = { ...content.mapDifficulty.get("mittel")!, budgetFaktor: 1 };

describe("Budget (8.1)", () => {
  // Seit den 27 neuen Türmen: 20 + 7·R + 0,8·R^2,05 (vorher 30 + 12·R + 0,85·R^1,95), siehe DECISIONS.md
  it("rechnet die Beispielwerte nach", () => {
    const ex: [number, number][] = [[1, 28], [10, 180], [20, 532], [40, 1839], [60, 3974], [80, 6954]];
    for (const [r, v] of ex) expect(Math.abs(roundBudget(content, r, mittel, mapMittel) - v) / v).toBeLessThan(0.01);
  });
  it("Summen über 40, 60 und 80 Runden", () => {
    const sum = (n: number) => { let s = 0; for (let r = 1; r <= n; r++) s += roundBudget(content, r, mittel, mapMittel); return s; };
    expect(Math.abs(sum(40) - 27500) / 27500).toBeLessThan(0.02);
    expect(Math.abs(sum(60) - 85300) / 85300).toBeLessThan(0.02);
    expect(Math.abs(sum(80) - 194700) / 194700).toBeLessThan(0.02);
  });
  it("Kartenschwierigkeit wächst über den Anlauf auf ihren vollen Wert", () => {
    const an = content.balance.budget.schwierigkeitAnlauf;
    expect(an).toBeGreaterThan(0);
    const hart = { ...mapMittel, budgetFaktor: 2 };
    const ratio = (r: number) => roundBudget(content, r, mittel, hart) / roundBudget(content, r, mittel, mapMittel);
    expect(ratio(0)).toBeCloseTo(1, 5);
    expect(ratio(an / 2)).toBeCloseTo(1.5, 5);
    expect(ratio(an)).toBeCloseTo(2, 5);
    expect(ratio(an + 30)).toBeCloseTo(2, 5);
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
  it("T01 im typischen Vollausbau kostet etwa 10.060 Bananen", () => {
    const t = content.tower.get("T01")!;
    let sum = towerPrice(t, mittel);
    for (let s = 1; s <= 5; s++) sum += upgradePrice(content, t, "A", s, mittel);
    for (let s = 1; s <= 2; s++) sum += upgradePrice(content, t, "B", s, mittel);
    expect(Math.abs(sum - 10060)).toBeLessThan(200);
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
    expect(upgradePrice(content, t, "A", 1, mittel)).toBe(Math.round((t.kosten * 0.55 * t.pfadFaktor.A) / 5) * 5);
    expect(upgradePrice(content, t, "C", 5, mittel)).toBe(Math.round((t.kosten * 28 * t.pfadFaktor.C) / 5) * 5);
  });
});

describe("Sanity-Prüfungen (8.6)", () => {
  it("Einstieg: 650 Kerne, 2× T01 plus Upgrade halten R1–5 ohne Lebensverlust (Anfänger-Karten)", () => {
    for (const m of content.maps.filter((x) => x.schwierigkeit === "anfaenger")) {
      for (const seed of [1, 2, 3]) {
        const r = entryTest(content, m.id, seed);
        expect(r.startKerne).toBe(650);
        expect(r.spent).toBeLessThanOrEqual(650);
        expect(r, `${m.id} Seed ${seed}`).toMatchObject({ ok: true, livesLost: 0 });
      }
    }
  });
  it("Wirtschaft: bis R60 (Mittel) sind auf Anfänger- und Mittelkarten 50–80k Kerne verdienbar", () => {
    for (const m of content.maps.filter((x) => x.schwierigkeit === "anfaenger" || x.schwierigkeit === "mittel")) {
      const k = earnableKerne(content, m.id, "mittel", 60);
      expect(k, m.id).toBeGreaterThan(50_000);
      expect(k, m.id).toBeLessThan(80_000);
    }
  });
  it("Vollausbau 5/2 kostet zwischen etwa 8.800 und 43.410 Kerne", () => {
    const f = fullBuildCosts(content);
    expect(f.min.cost).toBeGreaterThanOrEqual(8_000);
    expect(f.max.cost).toBeLessThanOrEqual(45_000);
    expect(f.max.cost).toBeGreaterThan(f.min.cost * 4);
    // Bananenplantage: Upgrades rechnen mit upgradeKostenBasis und bleiben deshalb günstiger (Teil 3)
    const farm = f.perTower.find((t) => t.tower === "T28")!;
    expect(farm.min).toBeGreaterThanOrEqual(3_500);
    expect(farm.max).toBeLessThanOrEqual(5_000);
  });
  it("Matrix: jede Immunität, Tarnung und Flieger ist durch mindestens 3 Turmtypen beantwortbar", () => {
    const rows = matrixTest(content);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.tuerme.length, r.gegen).toBeGreaterThanOrEqual(3);
  });
});

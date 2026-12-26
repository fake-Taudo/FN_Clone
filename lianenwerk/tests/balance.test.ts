import { describe, expect, it } from "vitest";
import { bananenGesamt, canUpgradePath, geldJeHuelle, rundenBonus, upgradePrice, towerPrice } from "@sim/balance";
import { content } from "./helpers";
import { earnableKerne, entryTest, fullBuildCosts, matrixTest } from "../tools/balance/checks";

const mittel = content.mode.get("mittel")!, leicht = content.mode.get("leicht")!;

describe("Bananen", () => {
  it("jede Schicht bringt eine Banane, später weniger", () => {
    expect(bananenGesamt(content, "rot", 1, mittel)).toBe(1);
    expect(bananenGesamt(content, "keramik", 40, mittel)).toBe(95);
    let vor = Infinity;
    for (const r of [1, 51, 61, 86, 101, 121]) { const n = geldJeHuelle(content, r); expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(vor); vor = n; }
  });
  it("jeder Ballon bringt mindestens so viel wie der darunter", () => {
    const kette = ["rot", "blau", "gruen", "gelb", "pink", "schwarz", "zebra", "regenbogen", "keramik", "moab", "bfb", "zomg"];
    const werte = kette.map((id) => bananenGesamt(content, id, 40, mittel));
    for (let i = 1; i < werte.length; i++) expect(werte[i], kette[i]).toBeGreaterThan(werte[i - 1]);
  });
  it("der Rundenbonus wächst mit jeder Runde", () => {
    expect(rundenBonus(content, 1, mittel)).toBe(101);
    expect(rundenBonus(content, 40, mittel)).toBe(140);
    expect(rundenBonus(content, 40, leicht)).toBeGreaterThanOrEqual(rundenBonus(content, 40, mittel));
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
  it("Wirtschaft: bis R60 (Mittel) sind auf jeder Karte gleich viele Bananen verdienbar, 50–60k", () => {
    const k = content.maps.map((m) => earnableKerne(content, m.id, "mittel", 60));
    expect(new Set(k).size).toBe(1);
    expect(k[0]).toBeGreaterThan(50_000);
    expect(k[0]).toBeLessThan(60_000);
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
  it("Matrix: jede Immunität und Camo sind durch mindestens 3 Turmtypen beantwortbar", () => {
    const rows = matrixTest(content);
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) expect(r.tuerme.length, r.gegen).toBeGreaterThanOrEqual(3);
  });
});

// Turmliste: 27 Türme mit den Namen und Gruppen aus der Liste und den Videos vom 24.12.2026.
// Der Turmkatalog des Master-Prompts (Kapitel 9) gilt nicht mehr, siehe DECISIONS.md.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const towers = (JSON.parse(readFileSync(new URL("../data/towers.json", import.meta.url), "utf8")) as { tuerme: { id: string; name: string; kategorie: string; pfade: Record<string, { name: string }[]> }[] }).tuerme;

const NAMEN: Record<string, string> = { T01: "Wurfpfeilaffe", T02: "Reißnagelwerfer", T03: "Bumerangaffe", T15: "Eisaffe", T18: "Klebstoffschütze", T20: "Desperado", T21: "Bombenwerfer", T06: "Superaffe", T12: "Nagelfabrik", T27: "Affen-U-Boot",
  T14: "Zaubereraffe", T16: "Ninja-Affe", T17: "Alchemist", T22: "Druide", T23: "Meeraffe", T07: "Himmelswächter",
  T19: "Scharfschützenaffe", T26: "Freibeuteraffe", T10: "Affenfliegerass", T08: "Hubschrauberpilot", T13: "Mörseraffe", T11: "Pfeilschussschütze",
  T28: "Bananenplantage", T25: "Affendorf", T05: "Affenpionier", T04: "Biestzähmer", T09: "Ballonverschrotter" };

describe("Turmliste", () => {
  it("genau die 27 Türme der Liste, richtig benannt", () => {
    expect(Object.fromEntries(towers.map((t) => [t.id, t.name]))).toEqual(NAMEN);
  });

  it("vier Gruppen: Primär 7, Militär 7, Zauberer 7, Unterstützung 6", () => {
    const n = (g: string) => towers.filter((t) => t.kategorie === g).length;
    expect(["Primär", "Militär", "Zauberer", "Unterstützung"].map(n)).toEqual([7, 7, 7, 6]);
  });

  it("jeder Upgrade-Name kommt je Turm nur einmal vor", () => {
    for (const t of towers) expect(new Set(Object.values(t.pfade).flat().map((u) => u.name)).size, t.name).toBe(15);
  });
});

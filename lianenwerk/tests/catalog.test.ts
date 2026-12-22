// Turmkatalog (Kapitel 9 des Master-Prompts, Zeile „Werte“): Kosten, Reichweite bzw. Radius, Pfadfaktoren
// und, wo der Katalog sie als Zahl nennt, Schaden, Schadensart und Rate des Grundangriffs.
// Prüft, dass `data/towers.json` dem Katalog folgt (Abnahme 19.2 „Werte stimmen mit dem Katalog“).
// Bewusste Abweichungen stehen mit Begründung in DECISIONS.md und hier in AUSNAHMEN.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

interface Entry { kosten: number; reichweite: number | "global" | null; pfadFaktor: Record<"A" | "B" | "C", number>; angriff?: { schaden?: number; art?: string; rate?: number } }

const KATALOG: Record<string, Entry> = {
  T01: { kosten: 220, reichweite: 4.2, pfadFaktor: { A: 1, B: 0.9, C: 1.1 }, angriff: { schaden: 1, art: "stich", rate: 1.4 } },
  T02: { kosten: 300, reichweite: 2.6, pfadFaktor: { A: 1, B: 1, C: 1.2 }, angriff: { schaden: 1, art: "stich", rate: 0.8 } },
  T03: { kosten: 380, reichweite: 1.8, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 1, art: "wucht" } },
  T04: { kosten: 520, reichweite: 3, pfadFaktor: { A: 1.1, B: 1, C: 1 }, angriff: { schaden: 2, art: "wucht", rate: 0.5 } },
  T05: { kosten: 350, reichweite: 4, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 1, art: "energie", rate: 1.1 } },
  T06: { kosten: 700, reichweite: 5, pfadFaktor: { A: 1, B: 1.1, C: 1 } },
  T07: { kosten: 600, reichweite: 3.2, pfadFaktor: { A: 1, B: 1, C: 1.2 } },
  T08: { kosten: 650, reichweite: 5, pfadFaktor: { A: 1, B: 1, C: 1.1 } },
  T09: { kosten: 480, reichweite: 4.5, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { rate: 0.8 } },
  T10: { kosten: 400, reichweite: 5.5, pfadFaktor: { A: 1, B: 1, C: 1 } },
  T11: { kosten: 520, reichweite: 5.2, pfadFaktor: { A: 1, B: 1.1, C: 1 }, angriff: { schaden: 2, art: "explosion", rate: 0.7 } },
  T12: { kosten: 360, reichweite: 4, pfadFaktor: { A: 1, B: 0.9, C: 1.1 } },
  T13: { kosten: 900, reichweite: "global", pfadFaktor: { A: 1.1, B: 1, C: 1 }, angriff: { schaden: 5, art: "explosion", rate: 0.35 } },
  T14: { kosten: 560, reichweite: 4.8, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { rate: 0.6 } },
  T15: { kosten: 340, reichweite: 3.2, pfadFaktor: { A: 1, B: 1, C: 1.1 } },
  T16: { kosten: 480, reichweite: 2.6, pfadFaktor: { A: 1, B: 1, C: 1.1 } },
  T17: { kosten: 450, reichweite: 4.4, pfadFaktor: { A: 1, B: 1, C: 1.2 }, angriff: { rate: 0.5 } },
  T18: { kosten: 280, reichweite: 4, pfadFaktor: { A: 0.9, B: 1, C: 1.1 }, angriff: { rate: 1.2 } },
  T19: { kosten: 650, reichweite: "global", pfadFaktor: { A: 1.1, B: 1, C: 1 }, angriff: { schaden: 3, art: "stich", rate: 0.5 } },
  T20: { kosten: 430, reichweite: 5.4, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 2, art: "stich", rate: 0.9 } },
  T21: { kosten: 420, reichweite: 4.6, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 1, art: "stich", rate: 1.0 } },
  T22: { kosten: 500, reichweite: 4, pfadFaktor: { A: 1, B: 1, C: 1.1 } },
  T23: { kosten: 480, reichweite: 4.2, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { rate: 0.5 } },
  T24: { kosten: 750, reichweite: 5, pfadFaktor: { A: 1, B: 1, C: 1 } },
  T25: { kosten: 520, reichweite: 4.5, pfadFaktor: { A: 1, B: 1, C: 1 } },
  T26: { kosten: 380, reichweite: 4.6, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 2, art: "stich", rate: 0.8 } },
  T27: { kosten: 600, reichweite: 5.5, pfadFaktor: { A: 1.1, B: 1, C: 1 }, angriff: { schaden: 4, art: "explosion", rate: 0.6 } },
  // Teil 3 (Gesamtprompt Kapitel 3): Bananenplantage
  T28: { kosten: 1000, reichweite: 1.6, pfadFaktor: { A: 1, B: 1, C: 1.1 }, angriff: { schaden: 0, rate: 0 } },
};

/** Bewusste Abweichungen vom Katalog (Schlüssel „Turm.Feld“), jeweils mit Eintrag in DECISIONS.md. */
const AUSNAHMEN: Record<string, { wert: number; decisions: string }> = {
  "T01.rate": { wert: 1.6, decisions: "T01 Feuerrate 1,6 statt 1,4" },
};

const towers = (JSON.parse(readFileSync(new URL("../data/towers.json", import.meta.url), "utf8")) as { tuerme: { id: string; kosten: number; reichweite: number; pfadFaktor: Record<string, number>; angriff?: Record<string, unknown> }[] }).tuerme;
const decisions = readFileSync(new URL("../DECISIONS.md", import.meta.url), "utf8");

describe("Turmwerte nach Katalog (19.2)", () => {
  it("alle 28 Türme des Katalogs sind in den Daten", () => {
    expect(towers.map((t) => t.id).sort()).toEqual(Object.keys(KATALOG).sort());
  });

  it.each(Object.keys(KATALOG))("%s: Kosten, Reichweite, Pfadfaktoren und Grundangriff wie im Katalog", (id) => {
    const k = KATALOG[id];
    const t = towers.find((x) => x.id === id)!;
    const want = (feld: string, wert: number | string) => AUSNAHMEN[`${id}.${feld}`]?.wert ?? wert;
    expect(t.kosten).toBe(want("kosten", k.kosten));
    if (typeof k.reichweite === "number") expect(t.reichweite).toBe(want("reichweite", k.reichweite));
    if (k.reichweite === "global") expect(t.reichweite).toBeGreaterThanOrEqual(30);
    expect(t.pfadFaktor).toEqual(k.pfadFaktor);
    for (const [feld, wert] of Object.entries(k.angriff ?? {})) expect(t.angriff?.[feld], `${id}.${feld}`).toBe(want(feld, wert));
  });

  it("jede Ausnahme ist in DECISIONS.md begründet", () => {
    for (const a of Object.values(AUSNAHMEN)) expect(decisions).toContain(a.decisions);
  });
});

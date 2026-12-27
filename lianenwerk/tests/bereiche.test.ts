// Geteilte Karte im Koop: gleich große Baubereiche für zwei, drei und vier Spieler, und in der Partie baut jeder nur in seinem.
import { describe, expect, it } from "vitest";
import { TEILUNGEN, bereichMitte, bereichVon, grenzen, teilungFuer, teilungenFuer } from "@sim/bereiche";
import { FIELD_H, FIELD_W } from "@sim/map";
import type { Game } from "@sim/game";
import { content, newGame } from "./helpers";

const flaechen = (t: (typeof TEILUNGEN)[number], n: number): number[] => {
  const z = Array.from({ length: n }, () => 0);
  for (let y = 0.125; y < FIELD_H; y += 0.25) for (let x = 0.125; x < FIELD_W; x += 0.25) z[bereichVon(t, n, x, y)]++;
  return z.map((a) => a / 16 / FIELD_W / FIELD_H);
};
/** Alle freien Bauplätze im Raster von einem Feld. */
const plaetze = (g: Game): { x: number; y: number }[] => {
  const def = content.tower.get("T01")!, aus: { x: number; y: number }[] = [];
  for (let y = 0.5; y < FIELD_H; y++) for (let x = 0.5; x < FIELD_W; x++) if (!g.map.checkPlacement(def, x, y, g.towers, g.removed)) aus.push({ x, y });
  return aus;
};
const team = (n: number) => Array.from({ length: n }, (_, i) => ({ id: "p" + (i + 1), name: "Affe " + (i + 1), farbe: "#fff" }));

describe("Baubereiche", () => {
  it("alle Teile sind gleich groß, auch zu dritt", () => {
    for (const n of [2, 3, 4]) for (const t of teilungenFuer(n)) {
      if (t === "ganz") { expect(bereichVon(t, n, 5, 5)).toBe(-1); expect(grenzen(t, n)).toEqual([]); continue; }
      for (const a of flaechen(t, n)) expect(a, `${t} zu ${n}`).toBeCloseTo(1 / n, 1.6);
    }
  });
  it("zu zweit trennt eine Linie waagerecht, senkrecht oder schräg; Viertel gibt es nur zu viert", () => {
    expect([bereichVon("waagerecht", 2, 16, 2), bereichVon("waagerecht", 2, 16, 16)]).toEqual([0, 1]);
    expect([bereichVon("senkrecht", 2, 2, 9), bereichVon("senkrecht", 2, 30, 9)]).toEqual([0, 1]);
    expect([bereichVon("schraeg", 2, 28, 3), bereichVon("schraeg", 2, 4, 15)]).toEqual([0, 1]);
    expect([bereichVon("viertel", 4, 3, 3), bereichVon("viertel", 4, 30, 3), bereichVon("viertel", 4, 3, 15), bereichVon("viertel", 4, 30, 15)]).toEqual([0, 1, 2, 3]);
    expect([teilungFuer("viertel", 2), teilungFuer("viertel", 4), teilungFuer("schraeg", 1), teilungFuer(undefined, 3)]).toEqual(["senkrecht", "viertel", "ganz", "ganz"]);
    expect(teilungenFuer(2)).not.toContain("viertel");
  });
  it("die Linien liegen genau zwischen den Teilen, jede Marke liegt in ihrem Teil", () => {
    for (const n of [2, 3, 4]) for (const t of teilungenFuer(n)) for (const [x1, y1, x2, y2] of grenzen(t, n)) for (const f of [0.2, 0.4, 0.7, 0.9]) {
      const x = x1 + (x2 - x1) * f, y = y1 + (y2 - y1) * f, l = Math.hypot(x2 - x1, y2 - y1), dx = (-(y2 - y1) / l) * 0.05, dy = ((x2 - x1) / l) * 0.05;
      expect(bereichVon(t, n, x + dx, y + dy), `${t} zu ${n}`).not.toBe(bereichVon(t, n, x - dx, y - dy));
    }
    for (const n of [2, 3, 4]) for (const t of teilungenFuer(n)) if (t !== "ganz") for (let i = 0; i < n; i++) expect(bereichVon(t, n, ...bereichMitte(t, n, i))).toBe(i);
  });
  it("auf jeder Karte bleiben jedem Spieler in jeder Teilung mehrere Bauplätze (auf der Algen-Lagune am wenigsten)", () => {
    for (const m of content.maps) {
      const g = newGame({ mapId: m.id, players: team(4) }), spots = plaetze(g);
      for (const n of [2, 3, 4]) for (const t of teilungenFuer(n)) if (t !== "ganz") {
        const zahl = Array.from({ length: n }, () => 0);
        for (const s of spots) zahl[bereichVon(t, n, s.x, s.y)]++;
        expect(Math.min(...zahl), `${m.name}, ${t} zu ${n}: ${zahl.join("/")}`).toBeGreaterThanOrEqual(3);
      }
    }
  });
  it("in der Partie baut jeder nur in seinem Teil; geht jemand, gehört seiner allen", () => {
    const g = newGame({ mapId: "M01", players: team(2), teilung: "senkrecht" }), alle = plaetze(g);
    const links = alle.filter((s) => s.x < 15), rechts = alle.filter((s) => s.x > 17), setze = (p: string, s: { x: number; y: number }) => g.command({ c: "place", p, tower: "T01", ...s });
    expect(g.placementReason("T01", rechts[0].x, rechts[0].y, "p1")).toBe("bereich");
    expect(setze("p1", rechts[0])).toMatchObject({ ok: false, grund: "bereich", text: expect.stringMatching(/Mitspieler/) });
    expect([setze("p1", links[0]).ok, setze("p2", rechts[0]).ok]).toEqual([true, true]);
    expect(setze("p2", links[1])).toMatchObject({ grund: "bereich" });
    g.freezePlayer("p2");
    const frei = rechts.find((s) => Math.hypot(s.x - rechts[0].x, s.y - rechts[0].y) > 3)!;
    expect(setze("p1", frei).ok).toBe(true);
  });
  it("ohne Teilung und allein bleibt alles beim Alten", () => {
    for (const o of [{ players: team(2) }, { players: team(2), teilung: "ganz" as const }, { players: team(1), teilung: "senkrecht" as const }]) {
      const g = newGame({ mapId: "M01", ...o });
      for (const s of plaetze(g)) expect(g.placementReason("T01", s.x, s.y, "p1")).toBeNull();
    }
  });
});

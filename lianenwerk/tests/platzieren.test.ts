// Freies Platzieren: kein Raster im Spielkern, Zurechtschieben des schwebenden Turms.
import { describe, expect, it } from "vitest";
import { genau } from "@sim/map";
import { istTipp, verschoben } from "../packages/client/src/game/platzieren";
import { bestSpots, content, newGame } from "./helpers";
import { captureState, restoreGame } from "@sim/save";

describe("Freies Platzieren", () => {
  it("der Turm steht dort, wo man ihn hinsetzt, nicht auf einem Viertelfeld", () => {
    const g = newGame(), s = bestSpots(g, "T01", 1)[0];
    let n = 0;
    for (const [dx, dy] of [[0.11, 0.06], [-0.11, 0.06], [0.11, -0.06], [-0.11, -0.06]]) {
      const h = newGame();
      if (h.placementReason("T01", genau(s.x + dx), genau(s.y + dy))) continue;
      expect(h.command({ c: "place", p: "p1", tower: "T01", x: s.x + dx, y: s.y + dy }).ok).toBe(true);
      expect(Math.hypot(h.towers[0].x - s.x - dx, h.towers[0].y - s.y - dy)).toBeLessThan(0.006);
      expect(h.towers[0].x % 0.25).not.toBe(0);
      const z = restoreGame(content, JSON.parse(JSON.stringify(captureState(h))));
      expect([z.towers[0].x, z.towers[0].y]).toEqual([h.towers[0].x, h.towers[0].y]);
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
  it("Viertelfelder bleiben, was sie waren (alte Spielstände, Bots)", () => {
    for (let x = 0; x <= 32; x += 0.25) expect(genau(x)).toBe(x);
  });
  it("Zurechtschieben: gleicher Weg wie der Finger, aber nie aus dem Bild", () => {
    const f = { x0: 0, y0: 0, x1: 32, y1: 18 };
    expect(verschoben([13, 7], 0.5, -0.25, f)).toEqual([13.5, 6.75]);
    expect(verschoben([13, 7], -40, 40, f)).toEqual([0, 18]);
  });
  it("kurz und ruhig ist ein Tipp, alles andere schiebt", () => {
    expect(istTipp(90, 2)).toBe(true);
    expect(istTipp(90, 20)).toBe(false);
    expect(istTipp(600, 0)).toBe(false);
  });
});

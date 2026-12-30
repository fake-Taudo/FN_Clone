// Zahlen der Plantage im Panel (Teil 3, Kapitel 6).
import { describe, expect, it } from "vitest";
import { farmWerte } from "@sim/plantage";
import { computeStats } from "@sim/towerStats";
import { farmRows, rundErtrag } from "../packages/client/src/ui/farmInfo";
import { content as c } from "./helpers";

const def = c.tower.get("T28")!;
const werte = (A = 0, B = 0, C = 0) => farmWerte(computeStats(def, { A, B, C }));

describe("Zahlen der Bananenplantage", () => {
  it("Werte-Zeilen folgen dem Ausbau; mit Markt verdirbt nichts", () => {
    const namen = (w: ReturnType<typeof werte>) => farmRows(w, 1.6).map((r) => r[0]);
    expect(namen(werte())).toEqual(["banane", "goldbanane", "kuehlkiste", "reichweite", "korb"]);
    expect(namen(werte(0, 3))).toContain("sparschwein");
    expect(namen(werte(4))).toContain("t28a4");
    expect(namen(werte(0, 0, 1)).filter((n) => n === "korb")).toHaveLength(2);
    const markt = farmRows(werte(0, 0, 3), 1.6);
    expect(markt.find((r) => r[0] === "kuehlkiste")![2]).toBe("∞");
    expect(markt.some((r) => r[0] === "marktstand")).toBe(true);
  });

  it("rundet ehrlich", () => {
    expect([rundErtrag(72), rundErtrag(93), rundErtrag(344), rundErtrag(1)]).toEqual([70, 95, 340, 5]);
  });
});

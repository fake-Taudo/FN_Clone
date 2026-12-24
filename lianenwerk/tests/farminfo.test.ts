// Zahlen der Plantage im Werkbuch und im Panel (Teil 3, Kapitel 6): Die Rechenhilfe muss zu den Daten und zur Simulation passen.
import { describe, expect, it } from "vitest";
import { ertragProRunde, farmWerte } from "@sim/plantage";
import { computeStats } from "@sim/towerStats";
import { farmRechenText, farmRechnung, farmRows, farmVerderbenText, rundErtrag } from "../packages/client/src/ui/farmInfo";
import { towerTips } from "../packages/client/src/ui/lexicon";
import { content as c } from "./helpers";

const def = c.tower.get("T28")!, mittel = c.mode.get("mittel")!;
const werte = (A = 0, B = 0, C = 0) => farmWerte(computeStats(def, { A, B, C }));

describe("Rechenhilfe der Bananenplantage", () => {
  it("rechnet mit den Startwerten: Stück mal Wert, Kaufpreis durch Ertrag", () => {
    const r = farmRechnung(c, def, mittel), w = werte();
    expect(r.preis).toBe(def.kosten);
    expect(r.wert).toBe(w.wert);
    expect(r.stueck).toBe(Math.round(c.bananen.rundenSekunden / w.intervall));
    expect(Math.abs(r.ertrag - r.stueck * r.wert)).toBeLessThanOrEqual(w.wert);
    expect(r.runden).toBe(Math.ceil(def.kosten / ertragProRunde(w, mittel, c.bananen.rundenSekunden)));
    expect(r.von).toBeLessThanOrEqual(r.bis);
    expect(r.rundenVoll).toBeGreaterThan(3);
  });

  it("setzt alle Zahlen ein, kein Platzhalter bleibt stehen", () => {
    for (const s of [...farmRechenText(farmRechnung(c, def, mittel)), ...farmVerderbenText(c, def)]) expect(s).not.toMatch(/[{}]|NaN|undefined/);
    expect(farmVerderbenText(c, def)[0]).toContain("10 s");
    expect(farmVerderbenText(c, def)[2]).toContain("16 s");
  });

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

  it("rundet ehrlich und nennt eigene Tipps statt der Aura-Tipps", () => {
    expect([rundErtrag(72), rundErtrag(93), rundErtrag(344), rundErtrag(1)]).toEqual([70, 95, 340, 5]);
    expect(towerTips(c, def).join(" ")).toContain("3 Plantagen");
  });
});

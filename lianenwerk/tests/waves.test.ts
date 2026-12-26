// Rundenplan: fest vorgegeben, nach Zeit sortiert, auf die Eingänge verteilt; die Vorschau zeigt genau diese Runde.
import { describe, expect, it } from "vitest";
import { spawnPathIds } from "@sim/map";
import { bossArtId, partieModus } from "@sim/spielarten";
import { BOSS_RUNDEN, generateRound, neuInRunde, type WaveContext } from "@sim/waves";
import { content } from "./helpers";

const ctx = (modeId: string, mapId = "M01"): WaveContext => ({ map: content.map.get(mapId)!, mode: content.mode.get(modeId)! });

describe("Rundenplan", () => {
  it("ist immer derselbe", () => {
    for (const r of [1, 7, 23, 45, 100, 141]) expect(JSON.stringify(generateRound(content, ctx("mittel"), r))).toBe(JSON.stringify(generateRound(content, ctx("mittel"), r)));
  });

  it("setzt keinen Ballon und keinen Zusatz vor der ersten Runde aus den Daten ein", () => {
    for (let r = 1; r <= 100; r++) {
      const plan = generateRound(content, ctx("schwer"), r);
      let t = 0;
      for (const s of plan.spawns) {
        expect(s.t).toBeGreaterThanOrEqual(t);
        t = s.t;
        expect(r, s.unit).toBeGreaterThanOrEqual(content.enemy.get(s.unit)!.abRunde);
        for (const mod of s.mods) expect(r, mod).toBeGreaterThanOrEqual(content.modifiers.find((x) => x.id === mod)!.abRunde);
      }
      expect(plan.duration).toBeGreaterThanOrEqual(t);
    }
  });

  it("Runde 1 hat 20 rote Ballons, Runde 40 ein MOAB", () => {
    expect(generateRound(content, ctx("mittel"), 1).preview.typen).toMatchObject([{ id: "rot", anzahl: 20 }]);
    expect(generateRound(content, ctx("mittel"), 40).preview).toMatchObject({ count: 1, luftschiff: "moab" });
  });

  it("die Vorschau stammt aus der echten Runde", () => {
    for (const r of [24, 33, 63, 95]) {
      const { preview, spawns } = generateRound(content, ctx("mittel"), r);
      expect(preview.count).toBe(spawns.length);
      expect(preview.typen.reduce((a, t) => a + t.anzahl, 0)).toBe(spawns.length);
      const immun = new Set(spawns.flatMap((s) => content.units.get(s.unit)!.immun));
      expect(new Set(preview.immun)).toEqual(immun);
      expect(new Set(preview.modifikatoren)).toEqual(new Set(spawns.flatMap((s) => s.mods)));
    }
  });

  it("auf Karten mit mehreren Eingängen kommen durch jeden Ballons", () => {
    for (const m of content.maps) {
      const wege = spawnPathIds(m), da = new Set(generateRound(content, ctx("mittel", m.id), 20).spawns.map((s) => s.path));
      expect([...da].sort(), m.id).toEqual([...wege].sort());
    }
  });

  it("im Boss-Kampf kommt der gewählte Boss in den Runden 40, 60, 80, 100 und 120, die übrigen Ballons bleiben", () => {
    const mode = partieModus(content, "mittel", bossArtId("vortex", false)), map = content.map.get("M01")!;
    for (let r = 1; r <= 120; r++) {
      const mit = generateRound(content, { map, mode }, r), ohne = generateRound(content, ctx("mittel"), r);
      expect(mit.spawns.filter((s) => s.kind === "boss").map((s) => s.unit), `Runde ${r}`).toEqual(BOSS_RUNDEN.includes(r) ? ["vortex"] : []);
      expect(!!mit.preview.boss).toBe(BOSS_RUNDEN.includes(r));
      if (!BOSS_RUNDEN.includes(r)) expect(mit.spawns.length).toBe(ohne.spawns.length);
    }
  });

  it("meldet neue Ballons genau in ihrer ersten Runde", () => {
    expect(neuInRunde(content, content.mode.get("mittel")!, 28)).toContain("blei");
    expect(neuInRunde(content, content.mode.get("mittel")!, 30)).not.toContain("blei");
  });
});

// Zustandsbilder: neue Phase-2-Daten (Zonen, Drohnen, Strahlen, Sprung, Boss-Leiste, Zielmodi).
import { describe, expect, it } from "vitest";
import { BM_STRIDE, DR_STRIDE, EF, EN_STRIDE, PR_STRIDE, ZN_STRIDE, makeSnapshot } from "@sim/snapshot";
import { ZK } from "@sim/entities";
import { arena, fight, pin, place, run, spawn } from "./fixtures";

describe("Snapshot (Phase 2)", () => {
  it("enthält Zonen, Begleiter und Strahlen mit festen Schrittweiten", () => {
    const g = fight(arena());
    for (let i = 0; i < 6; i++) pin(spawn(g, "R05", 6 + i * 0.4));
    pin(spawn(g, "B2", 25)); // hält die Runde offen
    place(g, "X04", 7, 7.5);
    place(g, "X09", 9, 7.5);
    place(g, "X07", 4, 7.5);
    run(g, 0.5);
    let s = makeSnapshot(g, -1);
    expect(s.en.length).toBeGreaterThanOrEqual(s.enN * EN_STRIDE);
    expect(s.drN).toBe(3);
    expect(s.dr.length).toBeGreaterThanOrEqual(s.drN * DR_STRIDE);
    expect(s.bmN).toBeGreaterThan(0);
    expect(s.bm.length).toBeGreaterThanOrEqual(s.bmN * BM_STRIDE);
    run(g, 2);
    s = makeSnapshot(g, -1);
    expect(s.znN).toBeGreaterThan(0);
    expect(s.zn.length).toBeGreaterThanOrEqual(s.znN * ZN_STRIDE);
    const kinds = new Set<number>();
    for (let i = 0; i < s.znN; i++) kinds.add(s.zn[i * ZN_STRIDE + 1]);
    expect(kinds.has(ZK.pfuetze)).toBe(true);
  });

  it("Wurfgeschosse tragen ihre Höhe", () => {
    const g = fight(arena());
    const e = spawn(g, "R05", 12);
    pin(e);
    place(g, "X06", 4, 7.5);
    let lobZ = 0;
    for (let i = 0; i < 120 && lobZ === 0; i++) {
      run(g, 1 / 60);
      const s = makeSnapshot(g, -1);
      for (let k = 0; k < s.prN; k++) lobZ = Math.max(lobZ, s.pr[k * PR_STRIDE + 6]);
    }
    expect(lobZ).toBeGreaterThan(0);
  });

  it("Sprünge tragen ihre Flugphase", () => {
    const g = fight(arena());
    const j = spawn(g, "R23", 3);
    for (let i = 0; i < 600 && j.airT <= 0; i++) run(g, 1 / 60);
    run(g, 0.15);
    const s = makeSnapshot(g, -1);
    let found = false;
    for (let k = 0; k < s.enN; k++) {
      const o = k * EN_STRIDE;
      if (s.en[o] === j.id) { found = true; expect(s.en[o + 5] & EF.airborne).toBeTruthy(); expect(s.en[o + 8]).toBeGreaterThan(0); }
    }
    expect(found).toBe(true);
  });

  it("Boss-Leiste: Name, Phase, Schwellen; Zielmodi je Turm", () => {
    const g = fight(arena());
    const b = spawn(g, "B1", 4);
    pin(b);
    let s = makeSnapshot(g, -1);
    expect(s.hud.boss).not.toBeNull();
    expect(s.hud.boss!.unit).toBe("B1");
    expect(s.hud.boss!.marks.length).toBe(b.def.phasen.length - 1);
    expect(s.hud.boss!.phase).toBe(0);
    b.hp = Math.floor(b.hpMax * 0.4);
    g.hit(b, 1, "explosion");
    run(g, 1 / 60);
    s = makeSnapshot(g, -1);
    expect(s.hud.boss!.phase).toBeGreaterThan(0);
    const mines = place(g, "X08", 6, 7.5);
    const mortar = place(g, "X06", 9, 7.5);
    mortar.stats.flags.add("manuell");
    expect(g.command({ c: "target", p: "p1", id: mortar.id, mode: "manuell", x: 12, y: 9 }).ok).toBe(true);
    s = makeSnapshot(g, -1);
    const mv = s.towers!.find((t) => t.id === mines.id)!;
    const ov = s.towers!.find((t) => t.id === mortar.id)!;
    expect(mv.targetModes).toEqual(["vorn", "nah", "verstreut"]);
    expect(ov.targetModes).toContain("manuell");
    expect(ov.aimAt).toEqual([12, 9]);
    expect(s.hud.heartShield).toBe(0);
  });
});

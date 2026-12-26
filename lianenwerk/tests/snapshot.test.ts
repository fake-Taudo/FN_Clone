// Zustandsbilder: neue Phase-2-Daten (Zonen, Drohnen, Strahlen, Sprung, Boss-Leiste, Zielmodi).
import { describe, expect, it } from "vitest";
import { BM_STRIDE, DR_STRIDE, EF, EN_STRIDE, PR_STRIDE, ZN_STRIDE, makeSnapshot } from "@sim/snapshot";
import { ZK } from "@sim/entities";
import { arena, fight, pin, place, run, spawn } from "./fixtures";

describe("Snapshot (Phase 2)", () => {
  it("enthält Zonen, Begleiter und Strahlen mit festen Schrittweiten", () => {
    const g = fight(arena());
    for (let i = 0; i < 6; i++) pin(spawn(g, "pink", 6 + i * 0.4));
    pin(spawn(g, "lych", 25)); // hält die Runde offen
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
    const e = spawn(g, "pink", 12);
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

  it("Boss-Leiste: Name, Stufe, Totenköpfe; Zielmodi je Turm", () => {
    const g = fight(arena());
    const b = spawn(g, "bloonarius", 4);
    pin(b);
    let s = makeSnapshot(g, -1);
    expect(s.hud.boss).not.toBeNull();
    expect(s.hud.boss!.unit).toBe("bloonarius");
    expect(s.hud.boss!.marks).toEqual([0.75, 0.5, 0.25]);
    expect(s.hud.boss!).toMatchObject({ kind: "boss", stufe: 1, elite: false, phase: 0 });
    g.hit(b, 1e9, "wucht"); // ein Schlag reicht nur bis zum nächsten Totenkopf
    run(g, 1 / 60);
    s = makeSnapshot(g, -1);
    expect(s.hud.boss!.phase).toBe(1);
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
  });
});

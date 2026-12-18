// VFX-Katalog (15): Boss-Warnmarker mit 3 s Vorlauf, Säure-Stapel im Snapshot, Zeitlupe, Status-Auswahl, Partikel-Vorrang.
import { describe, expect, it } from "vitest";
import { BOSS_WARN } from "@sim/enemyAI";
import type { GameEvent } from "@sim/game";
import { SimHost } from "@sim/host";
import { EF, EN_STRIDE, makeSnapshot } from "@sim/snapshot";
import { Effects, explosionSize } from "../packages/client/src/render/effects";
import { MAX_STATUS, acidStacks, visibleStatuses } from "../packages/client/src/render/status";
import { arena, fight, pin, place, run, spawn, upgrade } from "./fixtures";
import { content } from "./helpers";

type Warn = Extract<GameEvent, { k: "bossWarn" }>;
const warns = (evs: GameEvent[]): Warn[] => evs.filter((e): e is Warn => e.k === "bossWarn");

describe("Boss-Warnmarker", () => {
  it("B2 Netzschuss: Ziele werden 3 s vorher angekündigt und genau die trifft es", () => {
    const g = fight(arena());
    const b = spawn(g, "B2", 10);
    pin(b);
    const t1 = place(g, "X01", 9, 7.5);
    const t2 = place(g, "X01", 11, 7.5);
    const t3 = place(g, "X01", 13, 7.5);
    upgrade(g, t1, "A", 2);
    upgrade(g, t3, "B", 1);
    run(g, 4.9);
    expect(warns(g.events)).toHaveLength(0);
    run(g, 0.2);
    const w = warns(g.events);
    expect(w).toHaveLength(1);
    expect(w[0].typ).toBe("netz");
    expect(w[0].unit).toBe("B2");
    expect(w[0].towers.slice().sort()).toEqual([t1.id, t3.id].sort());
    expect(w[0].t).toBeGreaterThan(BOSS_WARN - 0.2);
    expect(w[0].t).toBeLessThanOrEqual(BOSS_WARN);
    // Nach der Warnung wird ein vierter, stärkerer Turm gebaut: das Netz trifft trotzdem die angekündigten
    const t4 = place(g, "X01", 15, 7.5);
    upgrade(g, t4, "A", 3);
    run(g, 3);
    expect(t1.stunT).toBeGreaterThan(0);
    expect(t3.stunT).toBeGreaterThan(0);
    expect(t2.stunT).toBe(0);
    expect(t4.stunT).toBe(0);
  });

  it("Ein entfernter Turm entgeht dem angekündigten Treffer, neue Türme trifft es erst im nächsten Zyklus", () => {
    const g = fight(arena());
    const b = spawn(g, "B2", 10);
    pin(b);
    const t1 = place(g, "X01", 9, 7.5);
    run(g, 5.1);
    expect(warns(g.events)[0]?.towers).toEqual([t1.id]);
    g.towers.splice(g.towers.indexOf(t1), 1);
    const t2 = place(g, "X01", 11, 7.5);
    run(g, 3);
    expect(t2.stunT).toBe(0);
    // Nächster Zyklus: jetzt steht t2 im Radius und wird angekündigt
    run(g, 5);
    expect(warns(g.events).some((w) => w.towers.includes(t2.id))).toBe(true);
    run(g, 3);
    expect(t2.stunT).toBeGreaterThan(0);
  });
});

describe("Snapshot und Zeit", () => {
  it("Säure-Stapel stecken im Kartenfeld (0–3)", () => {
    const g = fight(arena());
    const e = spawn(g, "R01", 5);
    pin(e);
    e.acidT[0] = 2; e.acidT[1] = 2;
    const s = makeSnapshot(g, -1);
    let ex = -1;
    for (let i = 0; i < s.enN; i++) if (s.en[i * EN_STRIDE] === e.id) { ex = s.en[i * EN_STRIDE + 9]; expect(s.en[i * EN_STRIDE + 5] & EF.acid).toBeTruthy(); }
    expect(acidStacks(ex)).toBe(2);
  });

  it("Zeitlupe: 0,6 s Echtzeit auf ×0,4, danach wieder normal", () => {
    const h = new SimHost(content, { mapId: "M01", modeId: "mittel", runSeed: 1, players: [{ id: "p1", name: "A", farbe: "#2FBF71" }] });
    const normal = h.advance(0.1);
    h.slowmo(0.4, 0.6);
    expect(h.timeScale).toBe(0.4);
    let slow = 0;
    for (let i = 0; i < 6; i++) slow += h.advance(0.1);
    expect(h.timeScale).toBe(1);
    expect(slow).toBeGreaterThanOrEqual(Math.floor(normal * 6 * 0.4) - 1);
    expect(slow).toBeLessThanOrEqual(Math.ceil(normal * 6 * 0.4) + 1);
    expect(h.advance(0.1)).toBeGreaterThanOrEqual(normal - 1);
  });
});

describe("Darstellung", () => {
  it("Höchstens 3 Statuseffekte sichtbar, der Rest wird als „+“ gezählt", () => {
    expect(visibleStatuses(EF.burning)).toEqual({ shown: ["burning"], more: 0 });
    const all = EF.frozen | EF.slowed | EF.burning | EF.acid | EF.hacked | EF.marked | EF.weak;
    const v = visibleStatuses(all);
    expect(v.shown).toHaveLength(MAX_STATUS);
    expect(v.shown[0]).toBe("frozen");
    expect(v.shown).not.toContain("slowed"); // Eingefroren schließt Verlangsamt ein
    expect(v.more).toBe(3); // acid, weak, marked
    // Eigenschaften (Regeneration, Schild …) zählen nicht als Status
    expect(visibleStatuses(EF.regen | EF.shield | EF.elite)).toEqual({ shown: [], more: 0 });
  });

  it("Explosionen in 3 Größen", () => {
    expect(explosionSize(0.6)).toBe(0);
    expect(explosionSize(1.5)).toBe(1);
    expect(explosionSize(3)).toBe(2);
  });

  it("Wichtige Effekte verdrängen bei vollem Pool gewöhnliche Partikel; Treffer werden gedrosselt", () => {
    const fx = new Effects();
    fx.update(0, 0);
    for (let i = 0; i < 400; i++) fx.sparks(0, 0, 10);
    expect(fx.count).toBe(2000);
    fx.ring(0, 0, "#fff", 10); // gewöhnlich: kein Platz
    expect(fx.count).toBe(2000);
    let before = 0;
    fx.important(() => { before = fx.count; fx.ring(0, 0, "#FF4D4F", 160); fx.confetti(0, 0, "#FFC93C", 20); });
    expect(before).toBe(2000);
    expect(fx.count).toBe(2000); // gleich voll, aber die Boss-Effekte sind drin
    fx.update(1 / 60, 1);
    expect(fx.hitOn(7, 0, 0, "frost")).toBe(true);
    expect(fx.hitOn(7, 0, 0, "frost")).toBe(false); // derselbe Rostling, zu früh
    expect(fx.hitOn(8, 0, 0, "saeure")).toBe(true);
    fx.update(0.1, 1.1);
    expect(fx.hitOn(7, 0, 0, "frost")).toBe(true);
    for (let i = 0; i < 40; i++) fx.hitOn(100 + i, 0, 0, "stich");
    fx.update(0, 1.11);
    let n = 0;
    for (let i = 0; i < 40; i++) if (fx.hitOn(200 + i, 0, 0, "wucht")) n++;
    expect(n).toBe(24);
  });
});

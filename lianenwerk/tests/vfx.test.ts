// VFX-Katalog (15): Boss-Warnmarker der Feuerbälle, Säure-Stapel im Snapshot, Zeitlupe, Status-Auswahl, Partikel-Vorrang.
import { describe, expect, it } from "vitest";
import type { GameEvent } from "@sim/game";
import { SimHost } from "@sim/host";
import { bossArtId } from "@sim/spielarten";
import { EF, EN_STRIDE, makeSnapshot } from "@sim/snapshot";
import { Effects, explosionSize } from "../packages/client/src/render/effects";
import { MAX_STATUS, acidStacks, visibleStatuses } from "../packages/client/src/render/status";
import { arena, fight, pin, place, run, spawn, upgrade } from "./fixtures";
import { content } from "./helpers";

type Warn = Extract<GameEvent, { k: "bossWarn" }>;
const warns = (evs: GameEvent[]): Warn[] => evs.filter((e): e is Warn => e.k === "bossWarn");

describe("Boss-Warnmarker", () => {
  /** Blastapopoulos hängt fest und wirft Feuerbälle auf die Türme. */
  function feuer() {
    const g = arena({ artId: bossArtId("blastapopoulos", false) });
    g.round = 40;
    fight(g);
    g.lives = 1e9;
    const b = spawn(g, "blastapopoulos", 10);
    pin(b);
    return { g, b };
  }
  /** Schlägt den Boss bis zum nächsten Totenkopf: Dann kommen die Feuerbälle. */
  const totenkopf = (g: ReturnType<typeof arena>, b: ReturnType<typeof spawn>): Warn => {
    g.events.length = 0;
    b.invulnT = 0;
    g.hit(b, 1e9, "wucht");
    const w = warns(g.events);
    expect(w).toHaveLength(1);
    return w[0];
  };

  it("Feuerbälle: nächster, fernster und teuerster Turm werden vorher angekündigt, und genau die trifft es", () => {
    const { g, b } = feuer();
    const nah = place(g, "X01", 9, 7.5), mitte = place(g, "X01", 14, 7.5), teuer = place(g, "X01", 18, 7.5), fern = place(g, "X01", 27, 7.5);
    upgrade(g, teuer, "A", 3);
    const w = totenkopf(g, b);
    expect(w).toMatchObject({ typ: "feuerball", unit: "blastapopoulos" });
    expect(w.towers.slice().sort()).toEqual([nah.id, teuer.id, fern.id].sort());
    expect(w.t).toBeGreaterThan(1);
    for (const t of [nah, teuer, fern]) expect(t.stunT).toBe(0); // die Warnung selbst tut noch nichts
    run(g, w.t + 0.1);
    for (const t of [nah, teuer, fern]) expect(t.stunT, String(t.id)).toBeGreaterThan(0);
    expect(mitte.stunT).toBe(0);
  });

  it("ein verkaufter Turm entgeht dem Feuerball; ein neuer kommt erst beim nächsten Mal dran", () => {
    const { g, b } = feuer(), alt = place(g, "X01", 9, 7.5), w = totenkopf(g, b);
    expect(w.towers).toEqual([alt.id]);
    g.towers.splice(g.towers.indexOf(alt), 1);
    const neu = place(g, "X01", 16, 7.5);
    run(g, w.t + 0.1);
    expect(neu.stunT).toBe(0);
    expect(totenkopf(g, b).towers).toContain(neu.id);
  });
});

describe("Snapshot und Zeit", () => {
  it("Säure-Stapel stecken im Kartenfeld (0–3)", () => {
    const g = fight(arena());
    const e = spawn(g, "rot", 5);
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
    // Eigenschaften (Regrow, Schild …) zählen nicht als Status
    expect(visibleStatuses(EF.regen | EF.shield | EF.fort)).toEqual({ shown: [], more: 0 });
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
    expect(fx.hitOn(7, 0, 0, "frost")).toBe(false); // derselbe Ballon, zu früh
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

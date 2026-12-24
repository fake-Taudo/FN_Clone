// Allgemeines Spezialverhalten: Statuserweiterungen, Durchschuss, Vorteile für Nachbarn. Die Eigenheiten der 27 Türme prüfen
// primaer, militaer, zauberer und hilfe.test.ts.
import { describe, expect, it } from "vitest";
import { applyStatus, NO_SRC } from "@sim/combat";
import type { Enemy } from "@sim/entities";
import type { Game } from "@sim/game";
import { recomputeBuffs } from "@sim/towerAI";
import { arena, fight, pin, place, run, spawn } from "./fixtures";

const src = NO_SRC;

/** Robuster Prüfling ohne Immunitäten: R01 mit 60 Hüllenpunkten, festgehalten. */
function tank(g: Game, x: number): Enemy {
  const e = spawn(g, "R01", x);
  e.totalHp += 59; e.hp = e.hpMax = 60;
  pin(e);
  return e;
}

describe("Statuserweiterungen", () => {
  it("Flächenbrand: brennende Rostlinge zünden Nachbarn an", () => {
    const g = fight(arena());
    const a = tank(g, 5), b = tank(g, 5.6);
    pin(a); pin(b);
    applyStatus(g, a, "brand", { dauer: 3, schaden: 1, intervall: 0.5, ansteckend: 1.5 }, src);
    run(g, 0.6);
    expect(b.burnT).toBeGreaterThan(0);
  });

  it("Würgefeige: Verwurzelung macht Natur-Schaden über Zeit", () => {
    const g = fight(arena());
    const e = tank(g, 5);
    pin(e);
    const hp = e.totalHp;
    applyStatus(g, e, "wurzel", { dauer: 2, schaden: 1, intervall: 0.5 }, src);
    run(g, 1.6);
    expect(hp - e.totalHp).toBeGreaterThanOrEqual(3);
  });

  it("Fernsteuerung: gehackte Rostlinge beschädigen ihre Nachbarn", () => {
    const g = fight(arena());
    const a = tank(g, 5), b = tank(g, 5.8);
    pin(a); pin(b);
    const hp = b.totalHp;
    applyStatus(g, a, "hack", { dauer: 3, fernsteuerung: 1, fernRadius: 1.5 }, src);
    run(g, 2.1);
    expect(hp - b.totalHp).toBeGreaterThanOrEqual(2);
  });

  it("Säure mit Höchstwert füllt nur bis zum Maximum auf", () => {
    const g = fight(arena());
    const e = tank(g, 5);
    pin(e);
    for (let i = 0; i < 5; i++) applyStatus(g, e, "saeure", { stapel: 1, dauer: 5, max: 3 }, src);
    expect(e.acidStacks).toBe(3);
  });

  it("Sporen: Fraß schadet in der Wolke, Pilzsturm hinterlässt eine Wolke", () => {
    const g = fight(arena());
    const t = place(g, "X07", 6, 7.5);
    const e = tank(g, 5);
    pin(e);
    const hp = e.totalHp;
    applyStatus(g, e, "spore", { dauer: 4, fressen: 0.5, pilzsturm: true }, { owner: "p1", tower: t, stats: t.stats });
    for (let i = 0; i < 90; i++) { e.cloudSeen = 0; g.tick(); }
    expect(hp - e.totalHp).toBeGreaterThanOrEqual(2);
    const zones = g.zones.length;
    e.cloudSeen = 0;
    g.hit(e, 999, "natur");
    expect(g.zones.length).toBeGreaterThan(zones);
  });
});

describe("Puls, Hitscan und Kegel", () => {
  it("Durchschuss trifft weitere Rostlinge auf der Linie", () => {
    const g = fight(arena());
    const t = place(g, "X03", 2, 7.5);
    t.stats.sprunge = 0;
    t.stats.durchschlag = 3;
    t.stats.reichweite = 12;
    t.target = "letzter";
    const a = tank(g, 6), b = tank(g, 7), c = tank(g, 7.8);
    for (const e of [a, b, c]) pin(e);
    const hb = b.totalHp, hc = c.totalHp;
    run(g, 0.3);
    expect(hb - b.totalHp + (hc - c.totalHp)).toBeGreaterThanOrEqual(1);
  });

});

describe("Platzen und Unterstützung", () => {
  it("Reichweiten-Buff addiert Zellen", () => {
    const g = fight(arena());
    const s = place(g, "X12", 6, 5);
    const k = place(g, "X01", 8, 5);
    const r0 = k.range;
    s.stats.buff.reichweitePlus = 1;
    recomputeBuffs(g);
    expect(k.range).toBeCloseTo(r0 + 1, 5);
  });
});

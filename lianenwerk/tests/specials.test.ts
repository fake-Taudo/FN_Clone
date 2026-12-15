// Phase 3: Spezialverhalten der Türme T02–T27 (Upgrades und Grundangriffe), durch Tests belegt.
import { describe, expect, it } from "vitest";
import { applyStatus, NO_SRC } from "@sim/combat";
import { PK, type Enemy, type Tower } from "@sim/entities";
import type { Game } from "@sim/game";
import { recomputeBuffs } from "@sim/towerAI";
import { makeSnapshot, DR_STRIDE } from "@sim/snapshot";
import { arena, fight, pin, place, run, spawn } from "./fixtures";

const src = NO_SRC;
type Sp = Record<string, number | boolean | string | string[]>;
const sp = (t: Tower, k: string, v: Sp) => t.stats.spezial.set(k, v);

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
  it("Erdbeben trifft alle Bodenziele auf der Karte", () => {
    const g = fight(arena());
    const t = place(g, "X02", 3, 7.5);
    sp(t, "globalPuls", { intervall: 1, schaden: 1, art: "wucht" });
    const far = tank(g, 25);
    pin(far);
    const hp = far.totalHp;
    run(g, 2.1);
    expect(hp - far.totalHp).toBeGreaterThanOrEqual(2);
  });

  it("Randsprung trifft Rostlinge knapp außerhalb des Pulses", () => {
    const g = fight(arena());
    const t = place(g, "X02", 10, 7.5);
    sp(t, "randSprung", { anzahl: 2, radius: 1.5 });
    const near = tank(g, 10), out = tank(g, 13.2);
    pin(near); pin(out);
    const hp = out.totalHp;
    run(g, 0.4);
    expect(hp - out.totalHp).toBeGreaterThanOrEqual(1);
  });

  it("Eisnadeln fliegen nach dem Puls", () => {
    const g = fight(arena());
    const t = place(g, "X16", 10, 7.5);
    sp(t, "nadeln", { anzahl: 3, reichweite: 5.5, schaden: 2, durchschlag: 2, art: "frost" });
    const e = tank(g, 10);
    pin(e);
    run(g, 0.27);
    expect(g.projectiles.filter((p) => p.noStatus && p.art === "frost").length).toBeGreaterThan(0);
  });

  it("Blitznetz schlägt nach dem Kettenblitz mehrfach nach", () => {
    const g = fight(arena());
    const t = place(g, "X03", 10, 7.5);
    sp(t, "netzBlitz", { dauer: 2, intervall: 0.5, schaden: 2 });
    t.stats.rate = 0.1;
    const e = tank(g, 10);
    pin(e);
    run(g, 0.27);
    const hp = e.totalHp;
    run(g, 2.1);
    expect(hp - e.totalHp).toBeGreaterThanOrEqual(8);
  });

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

  it("Feuerlache: der Flammenwerfer legt Feuer am Ziel", () => {
    const g = fight(arena());
    const t = place(g, "X05", 10, 7.5);
    sp(t, "feuerlache", { intervall: 1 });
    const e = tank(g, 10);
    pin(e);
    run(g, 0.4);
    expect(g.zones.some((z) => z.kind === 2)).toBe(true);
  });
});

describe("Geschosse, Wurf und Minen", () => {
  it("Drohnen-Raketen explodieren, das Mutterschiff erscheint im Snapshot", () => {
    const g = fight(arena());
    const t = place(g, "X09", 10, 7.5);
    sp(t, "raketen", { radius: 1, schaden: 2 });
    sp(t, "mutterschiff", { schaden: 4, radius: 1.5, intervall: 1 });
    const e = tank(g, 10);
    pin(e);
    run(g, 1.5);
    expect(t.mother).not.toBeNull();
    expect(g.events.some((ev) => ev.k === "boom")).toBe(true);
    const snap = makeSnapshot(g, -1);
    let big = 0;
    for (let i = 0; i < snap.drN; i++) if (snap.dr[i * DR_STRIDE + 4] === 1) big++;
    expect(big).toBe(1);
  });

  it("Endlosblatt fliegt bis zur Flugdauer und trifft mehrfach", () => {
    const g = fight(arena());
    const t = place(g, "X11", 10, 7.5);
    sp(t, "flugdauer", { sekunden: 3 });
    const a = tank(g, 9.5), b = tank(g, 11);
    pin(a); pin(b);
    run(g, 0.3);
    const p = g.projectiles.find((q) => q.kind === PK.prallend)!;
    expect(p.maxAge).toBe(3);
    const hp = a.totalHp + b.totalHp;
    run(g, 1.5);
    expect(hp - a.totalHp - b.totalHp).toBeGreaterThanOrEqual(3);
  });

  it("Kettenbolzen: Treffer wirken anteilig auf frühere Ziele, Endexplosion am Ende", () => {
    const g = fight(arena());
    const t = place(g, "X01", 5.4, 6.5);
    t.stats.durchschlag = 3;
    sp(t, "kette", { anzahl: 5, anteil: 1 });
    sp(t, "endExplosion", { radius: 0.5, schaden: 1 });
    t.stats.rate = 0.1;
    const list = [tank(g, 5.4), tank(g, 5.4), tank(g, 5.4)];
    const hp = list.reduce((a, e) => a + e.totalHp, 0);
    run(g, 0.6);
    // 1 + (1 + 1) + (1 + 2) = 6 ohne Endexplosion, mit ihr mindestens 6
    expect(hp - list.reduce((a, e) => a + e.totalHp, 0)).toBeGreaterThanOrEqual(6);
    expect(g.events.some((ev) => ev.k === "boom")).toBe(true);
  });

  it("Wurf: Funken, Zeitzünder, Wolke und treibende Zone", () => {
    const g = fight(arena());
    const t = place(g, "X07", 10, 7.5);
    t.stats.schaden = 1;
    t.stats.splitter = 4;
    t.stats.splitterSchaden = 1;
    sp(t, "zeitzuender", { verzoegerung: 0.5, radius: 1 });
    sp(t, "wolke", { dauer: 3, radius: 1.2 });
    sp(t, "treiben", { weite: 0.5 });
    const e = tank(g, 10);
    pin(e);
    run(g, 1.5);
    const booms = g.events.filter((ev) => ev.k === "boom").length;
    expect(booms).toBeGreaterThanOrEqual(5);
    expect(g.zones.some((z) => z.hitAir)).toBe(true);
    const drift = g.zones.find((z) => z.drift > 0);
    expect(drift).toBeDefined();
    const d0 = drift!.dist;
    run(g, 1);
    expect(drift!.dist).toBeLessThan(d0);
  });

  it("Magnetmine zieht heran, Doppelzündung explodiert zweimal", () => {
    const g = fight(arena());
    const t = place(g, "X08", 10, 7.5);
    sp(t, "magnet", { radius: 2 });
    sp(t, "doppelZuendung", { abstand: 0.5 });
    tank(g, 28);
    run(g, 0.5);
    const mine = g.zones.find((z) => z.mine)!;
    expect(mine.path).toBe("w1");
    const near = tank(g, mine.x - 1.5);
    const hit = tank(g, mine.x - 0.2);
    pin(near); pin(hit);
    const x0 = near.x;
    run(g, 0.7);
    expect(near.x).toBeGreaterThan(x0);
    expect(g.events.filter((ev) => ev.k === "boom").length).toBeGreaterThanOrEqual(2);
  });

  it("Pilze: Zonen schießen auf Rostlinge in der Nähe", () => {
    const g = fight(arena());
    const t = place(g, "X07", 10, 7.5);
    sp(t, "pilze", { intervall: 0.5, schaden: 1, reichweite: 2 });
    g.addZone({ kind: 1, x: 10, y: 7, r: 0.5, dur: 5, damage: 0, art: "natur", owner: "p1", tower: t.id, stats: t.stats });
    const e = tank(g, 10);
    pin(e);
    const hp = e.totalHp;
    run(g, 1.1);
    expect(hp - e.totalHp).toBeGreaterThanOrEqual(2);
  });

  it("Auto-Zonen legen sich selbst auf den Weg", () => {
    const g = fight(arena());
    const t = place(g, "X07", 10, 7.5);
    sp(t, "autoZone", { intervall: 1, anzahl: 2 });
    run(g, 0.1);
    expect(g.zones.length).toBe(2);
  });
});

describe("Platzen und Unterstützung", () => {
  it("Reaktivpanzerung: erledigte Rostlinge explodieren", () => {
    const g = fight(arena());
    const t = place(g, "X03", 3, 7.5);
    sp(t, "reaktiv", { schaden: 3, radius: 1.2 });
    const a = spawn(g, "R01", 10), b = tank(g, 10.5);
    pin(a); pin(b);
    const hp = b.totalHp;
    g.hit(a, 5, "energie", "p1", t);
    run(g, 0.2);
    expect(hp - b.totalHp).toBeGreaterThanOrEqual(3);
  });

  it("Gefrierbruch: zerplatzende Eingefrorene frieren Nachbarn ein", () => {
    const g = fight(arena());
    const t = place(g, "X16", 3, 7.5);
    sp(t, "gefrierbruch", { radius: 1.5, dauer: 1 });
    const a = spawn(g, "R01", 10), b = tank(g, 10.6);
    pin(a); pin(b);
    applyStatus(g, a, "frost", { dauer: 2 }, { owner: "p1", tower: t, stats: t.stats });
    g.hit(a, 5, "frost");
    expect(b.freezeT).toBeGreaterThan(0);
  });

  it("Tesla-Netz: gleiche Türme in Reichweite verstärken sich", () => {
    const g = fight(arena());
    const a = place(g, "X02", 6, 5), b = place(g, "X02", 9, 5);
    sp(a, "teslaNetz", { radius: 4, rate: 0.1, schadenPct: 0.2, schadenMax: 0.6 });
    recomputeBuffs(g);
    expect(a.netLinks).toBe(1);
    expect(a.buffRate).toBeCloseTo(1.1, 5);
    expect(a.buffDamagePct).toBeCloseTo(0.2, 5);
    expect(b.buffRate).toBe(1);
  });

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

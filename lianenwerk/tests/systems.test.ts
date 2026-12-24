// Phase 2: Regeln aus Kapitel 5–8 in der Simulation, durch Tests belegt.
import { describe, expect, it } from "vitest";
import { kerneForHull } from "@sim/balance";
import { applyStatus, NO_SRC } from "@sim/combat";
import { speedOf } from "@sim/enemyAI";
import { deflect, pickTarget } from "@sim/towerAI";
import { arena, fight, fixtureContent, pin, place, run, spawn, upgrade } from "./fixtures";

const src = NO_SRC;

describe("Statuseffekte (6.6)", () => {
  it("Verlangsamt: stärkster Wert gilt, Dauer frischt auf, höchstens −80 %", () => {
    const g = fight(arena());
    const e = spawn(g, "R01", 5);
    applyStatus(g, e, "langsam", { staerke: 0.3, dauer: 2 }, src);
    applyStatus(g, e, "langsam", { staerke: 0.2, dauer: 3 }, src);
    expect(e.slowPct).toBe(0.3);
    expect(e.slowT).toBe(3);
    applyStatus(g, e, "langsam", { staerke: 0.95, dauer: 1 }, src);
    expect(speedOf(e)).toBeCloseTo(e.baseSpeed * 0.2, 5);
  });

  it("Eingefroren: steht, Wucht taut auf (+1), danach 2 s nicht einfrierbar; Frost-Immune nie", () => {
    const g = fight(arena());
    const e = spawn(g, "R07", 5);
    applyStatus(g, e, "frost", { dauer: 1 }, src);
    expect(speedOf(e)).toBe(0);
    g.hit(e, 1, "frost");
    expect(e.freezeT).toBeGreaterThan(0); // Frost löst nicht auf
    const hp = e.totalHp;
    g.hit(e, 1, "wucht");
    expect(e.freezeT).toBe(0);
    expect(hp - e.totalHp).toBe(2); // 1 + Zerbrech-Bonus 1
    expect(applyStatus(g, e, "frost", { dauer: 1 }, src)).toBe(false);
    run(g, 2.1);
    const f = spawn(g, "R11", 5);
    expect(applyStatus(g, f, "frost", { dauer: 1 }, src)).toBe(false);
  });

  it("Brennend: 1 Hitze alle 0,5 s, Kerne gehen an den Besitzer der Quelle", () => {
    const g = fight(arena());
    const e = spawn(g, "R04", 5);
    pin(e);
    const t = place(g, "X01", 20, 6, "p2");
    const before = g.player("p2")!.kerne;
    applyStatus(g, e, "brand", { dauer: 3 }, { owner: "p2", tower: t, stats: t.s });
    run(g, 1.05);
    expect(e.def.id).toBe("R02"); // zwei Hüllen abgebrannt
    expect(g.player("p2")!.kerne).toBeGreaterThan(before);
    const f = spawn(g, "R10", 8);
    expect(applyStatus(g, f, "brand", { dauer: 3 }, src)).toBe(false); // hitze-immun
  });

  it("Verätzt: bis 3 Stapel, +10 % je Stapel, bei 3 Stapeln Rostfraß hebt Stich-Immunität auf", () => {
    const g = fight(arena());
    const e = spawn(g, "R12", 5);
    pin(e);
    expect(g.hit(e, 1, "stich")).toBe(0);
    for (let i = 0; i < 4; i++) applyStatus(g, e, "saeure", { stapel: 1, dauer: 5 }, src);
    expect(e.acidStacks).toBe(3);
    expect(e.rustT).toBeGreaterThan(0);
    expect(g.hit(e, 1, "stich")).toBe(1);
    run(g, 5.1);
    expect(e.acidStacks).toBe(0);
    expect(g.hit(e, 1, "stich")).toBe(0);
  });

  it("Verätzt erhöht den Eingangsschaden mit Teilbeträgen", () => {
    const g = fight(arena());
    const e = spawn(g, "B1", 5);
    pin(e);
    applyStatus(g, e, "saeure", { stapel: 2, dauer: 5, bossVoll: true }, src);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += g.hit(e, 2, "explosion");
    expect(sum).toBe(24); // 2 × 1,2 × 10
  });

  it("Verätzt wirkt auf Bosse nur halb (außer mit Ätz-Vollwirkung)", () => {
    const g = fight(arena());
    const e = spawn(g, "B1", 5);
    pin(e);
    applyStatus(g, e, "saeure", { stapel: 2, dauer: 5 }, src);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += g.hit(e, 2, "explosion");
    expect(sum).toBe(22); // 2 × 1,1 × 10
  });

  it("Verwurzelt: steht; Bosse nur 40 % der Dauer; Flieger nie", () => {
    const g = fight(arena());
    const e = spawn(g, "R03", 5);
    applyStatus(g, e, "wurzel", { dauer: 1.2 }, src);
    expect(speedOf(e)).toBe(0);
    const b = spawn(g, "B1", 3);
    applyStatus(g, b, "wurzel", { dauer: 2 }, src);
    expect(b.rootT).toBeCloseTo(0.8, 5);
    const fl = spawn(g, "R17", 7);
    expect(applyStatus(g, fl, "wurzel", { dauer: 2 }, src)).toBe(false);
  });

  it("Gehackt hebt Tarnung und alle Immunitäten auf", () => {
    const g = fight(arena());
    const e = spawn(g, "R12", 5, ["getarnt"]);
    expect(e.hidden).toBe(true);
    applyStatus(g, e, "hack", { dauer: 3 }, src);
    expect(e.hidden).toBe(false);
    expect(g.hit(e, 1, "stich")).toBe(1);
  });

  it("Klebrig bremst und Wucht/Stich wirken +1; Geschwächt +15 % (aufgerundet, höchstens +1)", () => {
    const g = fight(arena());
    const e = spawn(g, "R25", 5);
    pin(e);
    applyStatus(g, e, "klebrig", { staerke: 0.55, dauer: 3 }, src);
    expect(e.stickySlow).toBe(0.55);
    expect(g.hit(e, 1, "wucht")).toBe(1); // resistent Wucht: (1+1)·0,5 = 1
    expect(g.hit(e, 2, "explosion")).toBe(2);
    applyStatus(g, e, "schwach", { staerke: 0.15, dauer: 3 }, src);
    expect(g.hit(e, 4, "explosion")).toBe(5);
  });

  it("Bosse erhalten Statusdauern ×0,5, Wächter ×0,75; Verlangsamung wirkt auf Bosse halb", () => {
    const g = fight(arena());
    const b = spawn(g, "B1", 3);
    const w = spawn(g, "W1", 4);
    applyStatus(g, b, "langsam", { staerke: 0.6, dauer: 2 }, src);
    applyStatus(g, w, "langsam", { staerke: 0.6, dauer: 2 }, src);
    expect(b.slowT).toBeCloseTo(1, 5);
    expect(w.slowT).toBeCloseTo(1.5, 5);
    expect(speedOf(b)).toBeCloseTo(b.baseSpeed * 0.7, 5);
  });

  it("Immunität: Treffer ohne Schaden verursacht keine Statuseffekte", () => {
    const g = fight(arena());
    const t = place(g, "X16", 10, 7.5);
    const e = spawn(g, "R11", 10); // frost-immun
    pin(e);
    run(g, 0.5);
    expect(e.freezeT).toBe(0);
    expect(e.slowT).toBe(0);
    expect(t.counters.schaden).toBe(0);
  });
});

describe("Bewegungssperre gegen Dauer-Zurückwerfen", () => {
  it("Rückstoß: danach kurz gesperrt; Bosse höchstens 0,3 Zellen und länger gesperrt", () => {
    const g = fight(arena());
    const sp = g.c.balance.bewegungsSperre;
    const e = spawn(g, "R01", 8);
    pin(e);
    const d0 = e.dist;
    expect(applyStatus(g, e, "rueckstoss", { weite: 0.5 }, src)).toBe(true);
    expect(applyStatus(g, e, "rueckstoss", { weite: 0.5 }, src)).toBe(false);
    expect(e.dist).toBeCloseTo(d0 - 0.5, 5);
    run(g, sp.rueckstoss + 0.05);
    expect(applyStatus(g, e, "zurueck", { weite: 0.5 }, src)).toBe(true);
    const b = spawn(g, "B3", 10);
    pin(b);
    const b0 = b.dist;
    applyStatus(g, b, "rueckstoss", { weite: 1 }, src);
    expect(b.dist).toBeCloseTo(b0 - 0.3, 5);
    run(g, sp.rueckstoss + 0.05);
    expect(applyStatus(g, b, "rueckstoss", { weite: 1 }, src)).toBe(false);
    run(g, sp.rueckstossBoss);
    expect(applyStatus(g, b, "rueckstoss", { weite: 1 }, src)).toBe(true);
  });

  it("Rückwärtslauf lässt sich nicht endlos verlängern", () => {
    const g = fight(arena());
    const sp = g.c.balance.bewegungsSperre;
    const e = spawn(g, "R01", 8);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(true);
    run(g, 0.5);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(false);
    run(g, 0.5 + sp.rueckwaerts - 0.1);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(false);
    run(g, 0.2);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(true);
  });

  it("Ein schneller Bumerangaffe mit MOAB-Beherrschung hält einen Boss nicht fest", () => {
    const sp = fixtureContent().balance.bewegungsSperre;
    const advance = (sperre: number): number => {
      const old = sp.rueckstossBoss;
      sp.rueckstossBoss = sperre;
      try {
        const g = fight(arena());
        const t = place(g, "T03", 15, 10.4);
        upgrade(g, t, "C", 5);
        upgrade(g, t, "B", 2);
        const b = spawn(g, "B3", 11);
        b.hp = b.hpMax = b.totalHp = 1e7;
        const d0 = b.dist;
        run(g, 25);
        return b.dist - d0;
      } finally {
        sp.rueckstossBoss = old;
      }
    };
    expect(advance(0)).toBeLessThan(6); // ohne Sperre käme der Boss kaum voran
    expect(advance(sp.rueckstossBoss)).toBeGreaterThan(9); // mit Sperre läuft er durch den Radius
  });
});

describe("Tarnung (6.4) und Flieger (6.5)", () => {
  it("gerichtete Türme sehen Getarnte nur mit Erkennung, Flächen treffen sie immer", () => {
    const g = fight(arena());
    const shooter = place(g, "X01", 10, 7.5);
    const e = spawn(g, "R04", 10, ["getarnt"]);
    pin(e);
    run(g, 1);
    expect(shooter.counters.schaden).toBe(0);
    const pulse = place(g, "X02", 11.5, 7.5);
    run(g, 1.1);
    expect(pulse.counters.schaden).toBeGreaterThan(0);
  });

  it("Erkennung über eine Unterstützer-Aura", () => {
    const g = fight(arena());
    const shooter = place(g, "X01", 10, 7.5);
    const e = spawn(g, "R04", 10, ["getarnt"]);
    pin(e);
    place(g, "X12", 12, 7.5);
    run(g, 1);
    expect(shooter.detects).toBe(true);
    expect(shooter.counters.schaden).toBeGreaterThan(0);
  });

  it("Chamäleon-Emitter tarnt Rostlinge in seiner Aura (+1,5 s Nachwirkung)", () => {
    const g = fight(arena());
    const c = spawn(g, "R21", 10);
    const e = spawn(g, "R04", 11);
    pin(c); pin(e);
    run(g, 0.1);
    expect(e.hidden).toBe(true);
    c.alive = false;
    run(g, 1.6);
    expect(e.hidden).toBe(false);
  });

  it("Boden-Türme treffen keine Flieger; Zonen wirken nur auf Boden", () => {
    const g = fight(arena());
    const mortar = place(g, "X06", 10, 5);
    const fl = spawn(g, "R17", 16);
    pin(fl);
    run(g, 3);
    expect(mortar.counters.schaden).toBe(0);
    const pool = place(g, "X07", 16, 7.5);
    run(g, 3);
    expect(pool.counters.schaden).toBe(0);
    expect(fl.totalHp).toBe(7); // R17 (2) → R05 → … → R01, unberührt
  });
});

describe("Zielmodi (5.7)", () => {
  it("Erster, Letzter, Stärkster, Nächster", () => {
    const g = fight(arena());
    const t = place(g, "X03", 12, 7.5);
    const a = spawn(g, "R01", 9);
    const b = spawn(g, "R06", 11.6);
    const c = spawn(g, "R02", 15);
    for (const e of [a, b, c]) pin(e);
    run(g, 0.02);
    const pick = (mode: "erster" | "letzter" | "staerkster" | "naechster") => {
      expect(g.command({ c: "target", p: "p1", id: t.id, mode }).ok).toBe(true);
      return pickTarget(g, t)!.id;
    };
    expect(pick("erster")).toBe(c.id);
    expect(pick("letzter")).toBe(a.id);
    expect(pick("staerkster")).toBe(b.id);
    expect(pick("naechster")).toBe(b.id);
    expect(g.command({ c: "target", p: "p1", id: t.id, mode: "manuell" }).ok).toBe(false);
  });
});

describe("Angriffsarten (6.7)", () => {
  it("Puls trifft alle im Radius, jede Auslösung jedes Ziel einmal", () => {
    const g = fight(arena());
    const t = place(g, "X02", 10, 7.5);
    const es = [9, 10, 11].map((x) => spawn(g, "R03", x));
    es.forEach(pin);
    run(g, 0.3);
    expect(es.every((e) => e.def.id === "R02")).toBe(true);
    expect(t.counters.huellen).toBe(3);
  });

  it("Kettenblitz springt auf bis zu 3 Ziele in Sprungweite", () => {
    const g = fight(arena());
    const t = place(g, "X03", 10, 7.5);
    const es = [9, 10, 11, 12, 17].map((x) => spawn(g, "R04", x));
    es.forEach(pin);
    run(g, 0.3);
    expect(t.counters.huellen).toBe(3);
    expect(es[4].def.id).toBe("R04");
  });

  it("Strahl tickt Schaden auf dasselbe Ziel", () => {
    const g = fight(arena());
    const t = place(g, "X04", 10, 7.5);
    const e = spawn(g, "R25", 10);
    pin(e);
    run(g, 1.3);
    expect(t.counters.schaden).toBe(6); // erster Tick nach 0,25 s Aufbau, dann alle 0,2 s
  });

  it("Kegel trifft Ziele im Winkel, nicht dahinter", () => {
    const g = fight(arena());
    place(g, "X05", 10, 7.5);
    const inCone = spawn(g, "R04", 10.5);
    const behind = spawn(g, "R04", 7.8);
    pin(inCone); pin(behind);
    run(g, 0.3);
    expect(inCone.def.id).toBe("R03");
    expect(behind.def.id).toBe("R04");
  });

  it("Wurf: Fläche beim Landen (Vorhalt auf den Weg) und Zone, die nachwirkt", () => {
    const g = fight(arena());
    const m = place(g, "X06", 10, 5);
    const e = spawn(g, "R25", 18);
    run(g, 2.5);
    expect(m.counters.schaden).toBeGreaterThan(0);
    const g2 = fight(arena());
    const a = place(g2, "X07", 10, 7.5);
    const f = spawn(g2, "R04", 10);
    pin(f);
    run(g2, 3);
    expect(g2.zones.length).toBeGreaterThan(0);
    expect(a.counters.huellen).toBeGreaterThanOrEqual(3);
    void e;
  });

  it("Minen liegen auf dem Weg, lösen bei Kontakt aus und zählen gegen das Maximum", () => {
    const g = fight(arena());
    const t = place(g, "X08", 10, 7.5);
    const dummy = spawn(g, "R01", -0.9); // hält die Runde offen
    pin(dummy);
    run(g, 3);
    expect(t.mines).toBe(4);
    expect(g.zones.filter((z) => z.mine).length).toBe(4);
    spawn(g, "R04", 5);
    run(g, 6);
    expect(t.counters.huellen).toBeGreaterThan(0);
    expect(t.mines).toBeLessThanOrEqual(4);
  });

  it("Begleiter fliegen zum Ziel und schießen", () => {
    const g = fight(arena());
    const t = place(g, "X09", 10, 5);
    const e = spawn(g, "R04", 12);
    pin(e);
    run(g, 2);
    expect(t.begleiter.length).toBe(3);
    expect(t.counters.schaden).toBeGreaterThan(0);
  });

  it("Verfolgende Rakete explodiert mit Fläche", () => {
    const g = fight(arena());
    const t = place(g, "X10", 10, 6);
    const es = [11, 11.5, 12].map((x) => spawn(g, "R04", x));
    es.forEach(pin);
    run(g, 1);
    expect(t.counters.huellen).toBeGreaterThanOrEqual(3);
  });

  it("Prallendes Sägeblatt springt zu weiteren Zielen", () => {
    const g = fight(arena());
    const t = place(g, "X11", 10, 7.5);
    [9, 10.5, 12, 13.5].map((x) => spawn(g, "R04", x)).forEach(pin);
    run(g, 1.2);
    expect(t.counters.huellen).toBe(4);
  });

  it("Getarntes Ziel: ein schon fliegendes Geschoss trifft trotzdem", () => {
    const g = fight(arena());
    const t = place(g, "X01", 10, 6.5);
    const e = spawn(g, "R04", 13);
    pin(e);
    for (let i = 0; i < 60 && !g.projectiles.length; i++) g.tick();
    expect(g.projectiles.length).toBeGreaterThan(0);
    e.camo = true;
    run(g, 0.4);
    expect(t.counters.huellen).toBe(1);
  });
});

describe("Unterstützer, Felder, Ablenker", () => {
  it("Rate-Aura: Türme im Radius +50 %, außerhalb nicht", () => {
    const g = fight(arena());
    const a = place(g, "X01", 10, 7.5);
    const b = place(g, "X01", 25, 7.5);
    place(g, "X12", 12, 6);
    run(g, 0.02);
    expect(a.buffRate).toBeCloseTo(1.5, 5);
    expect(b.buffRate).toBe(1);
  });

  it("Feld bremst und markiert Rostlinge in der Aura", () => {
    const g = fight(arena());
    place(g, "X13", 10, 7);
    const e = spawn(g, "R04", 10);
    run(g, 0.05);
    expect(e.fieldSlow).toBeCloseTo(0.4, 5);
    expect(e.fieldMarkT).toBeGreaterThan(0);
  });

  it("Ablenker (R22) lenkt etwa 30 % der gerichteten Schüsse um", () => {
    const g = fight(arena());
    const t = place(g, "X03", 10, 7.5);
    g.c.tower.get("X03"); // Kettenblitz ohne Sprünge testen: nur Einzelziel
    t.stats.sprunge = 1;
    const m = spawn(g, "R22", 9);
    m.hp = m.hpMax = 1e6;
    m.totalHp = 1e6;
    pin(m);
    let deflected = 0, total = 0;
    for (let i = 0; i < 200; i++) {
      const e = spawn(g, "R25", 10.4);
      pin(e);
      const mHp = m.hp;
      run(g, 1);
      total++;
      if (m.hp < mHp) deflected++;
      e.alive = false;
    }
    expect(deflected / total).toBeGreaterThan(0.2);
    expect(deflected / total).toBeLessThan(0.42);
  });

  it("ein Ablenker, dessen Objekt im selben Tick für einen anderen Rostling wiederverwendet wurde, bricht nichts (Fund aus dem Balance-Simulator)", () => {
    const g = fight(arena());
    const t = place(g, "X03", 10, 7.5);
    const m = spawn(g, "R22", 9);
    run(g, 0.05);
    expect(g.magnets).toContain(m);
    // wie nach dem Tod im selben Tick: gleiches Objekt, jetzt ein Rostling ohne Aura
    m.def = g.c.units.get("R01")!;
    const target = spawn(g, "R04", 9.2);
    expect(() => deflect(g, t, target)).not.toThrow();
    expect(deflect(g, t, target)).toBe(target);
  });
});

describe("Rostlinge mit Fähigkeiten (7.5)", () => {
  it("Reparatur-Drohne heilt alle 3 s eine Hülle-HP bei einem verletzten Rostling", () => {
    const g = fight(arena());
    const r = spawn(g, "R19", 10);
    const e = spawn(g, "R25", 11);
    pin(r); pin(e);
    g.hit(e, 4, "explosion");
    const hp = e.hp;
    run(g, 3.1);
    expect(e.hp).toBe(hp + 1);
  });

  it("Aegis-Bot: erster Treffer wird ignoriert, Schild kommt nach 6 s wieder", () => {
    const g = fight(arena());
    const a = spawn(g, "R20", 10);
    const e = spawn(g, "R25", 11);
    pin(a); pin(e);
    run(g, 0.05);
    expect(g.hit(e, 3, "explosion")).toBe(0);
    expect(g.hit(e, 3, "explosion")).toBe(3);
    run(g, 3);
    expect(e.shieldHits).toBe(0);
    run(g, 3.1);
    expect(e.shieldHits).toBe(1);
  });

  it("Hüpfbot springt alle 5 s 2 Zellen vor", () => {
    const g = fight(arena());
    const e = spawn(g, "R23", 2);
    const d0 = e.dist;
    run(g, 5.5);
    const normal = e.baseSpeed * 5.5;
    expect(e.dist - d0).toBeGreaterThan(normal + 1.5);
  });

  it("Schwarmmutter fächert 4 Kinder auf; Schaltmeister zerfällt in Elite-Kinder", () => {
    const g = fight(arena());
    const m = spawn(g, "R24", 10);
    g.hit(m, 6, "explosion");
    const kids = g.enemies.filter((e) => e.alive && e.def.id === "R03");
    expect(kids.length).toBe(4);
    expect(new Set(kids.map((k) => Math.round(k.lat * 100))).size).toBe(4);
    const s = spawn(g, "R27", 15);
    g.hit(s, 8, "explosion");
    const elites = g.enemies.filter((e) => e.alive && (e.def.id === "R20" || e.def.id === "R21"));
    expect(elites.length).toBe(2);
    expect(elites.every((e) => e.elite && e.hp === e.def.huelleHp + 1)).toBe(true);
  });

  it("Modifikatoren: Regenerierend heilt die äußere Hülle alle 4 s", () => {
    const g = fight(arena());
    const e = spawn(g, "R25", 10, ["regenerierend"]);
    pin(e);
    g.hit(e, 5, "explosion");
    run(g, 4.05);
    expect(e.hp).toBe(10);
  });
});

describe("Wächter (7.8)", () => {
  it("W1 Torwächter ignoriert den ersten Treffer jedes 6-s-Fensters", () => {
    const g = fight(arena());
    const w = spawn(g, "W1", 5);
    pin(w);
    run(g, 0.05);
    expect(g.hit(w, 10, "stich")).toBe(0);
    expect(g.hit(w, 10, "stich")).toBe(10);
    run(g, 6.1);
    expect(g.hit(w, 10, "stich")).toBe(0);
  });

  it("W2 ist getarnt und springt alle 6 s", () => {
    const g = fight(arena());
    const w = spawn(g, "W2", 2);
    expect(w.hidden).toBe(true);
    const d0 = w.dist;
    run(g, 6.5);
    expect(w.dist - d0).toBeGreaterThan(w.baseSpeed * 6.5 + 1.5);
  });

  it("W3 heilt Rostlinge in Radius 2,5 mit 2 HP/s und schützt sie mit Schild", () => {
    const g = fight(arena());
    const w = spawn(g, "W3", 10);
    const e = spawn(g, "R25", 11);
    pin(w); pin(e);
    run(g, 0.05);
    expect(e.shieldHits).toBe(1);
    g.hit(e, 1, "explosion");
    g.hit(e, 8, "explosion");
    const hp = e.hp;
    run(g, 2);
    expect(e.hp).toBe(Math.min(14, hp + 4));
  });

  it("W4 wechselt alle 15 s eine Immunität", () => {
    const g = fight(arena());
    const w = spawn(g, "W4", 5);
    pin(w);
    run(g, 0.05);
    expect(w.immun.length).toBe(1);
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) { run(g, 15); seen.add(w.immun[0]); }
    expect(seen.size).toBeGreaterThan(1);
    for (const a of seen) expect(["stich", "energie", "hitze", "frost"]).toContain(a);
  });

  it("Wächter-Durchbruch höchstens 30 Leben, Prämie 150 × Nummer", () => {
    const g = fight(arena());
    const w = spawn(g, "W1", 29.9);
    run(g, 0.2);
    expect(g.lives).toBe(150 - 30);
    const g2 = fight(arena());
    const w2 = spawn(g2, "W1", 5);
    const k0 = g2.player("p1")!.kerne;
    g2.hit(w2, 1000, "explosion", "p1");
    g2.hit(w2, 1000, "explosion", "p1");
    expect(g2.player("p1")!.kerne - k0).toBeGreaterThanOrEqual(150 + kerneForHull(g2.c, "W1", [], g2.mode));
    void w;
  });
});

describe("Boss-Faktor der Kartenschwierigkeit", () => {
  it("vergrößert die Hülle von Wächtern und Bossen, nicht die von Rostlingen; Phasen bleiben bei ihren Anteilen", () => {
    const d = fixtureContent().mapDifficulty.get("mittel")!;
    const old = d.bossHpFaktor;
    d.bossHpFaktor = 3;
    try {
      const g = fight(arena());
      const b = spawn(g, "B1", 5);
      const w = spawn(g, "W1", 5);
      const r = spawn(g, "R20", 5);
      expect(b.hpMax).toBe(Math.round(g.c.units.get("B1")!.huelleHp * 3));
      expect(w.hpMax).toBe(Math.round(g.c.units.get("W1")!.huelleHp * 3));
      expect(r.hpMax).toBe(g.c.units.get("R20")!.huelleHp);
      expect(g.hullHp(g.c.units.get("B1")!)).toBe(b.hpMax);
      pin(b);
      const ab = g.c.units.get("B1")!.phasen[1].ab;
      b.hp = Math.ceil(b.hpMax * ab) + 1;
      g.hit(b, 2, "energie");
      expect(b.phase).toBe(1);
    } finally {
      d.bossHpFaktor = old;
    }
  });
});

describe("Bosse (7.9)", () => {
  it("B1: Phasen nach Daten (ab 85/40/15 %), 0,8 s unverwundbar, Immunitäten wechseln", () => {
    const g = fight(arena());
    const b = spawn(g, "B1", 3);
    pin(b);
    expect(b.immun).toEqual(["stich", "wucht"]);
    expect(g.hit(b, 10, "stich")).toBe(0);
    g.hit(b, 280, "energie");
    expect(b.phase).toBe(1);
    expect(g.hit(b, 10, "energie")).toBe(0); // unverwundbar
    run(g, 0.85);
    expect(b.immun).toEqual([]);
    expect(b.resist).toEqual(["wucht"]);
    expect(g.hit(b, 10, "wucht")).toBe(5);
  });

  it("B1 Phase 2 wirft alle 5 s 2 × R05 ab, Phase 3 bremst Türme in Radius 2,5", () => {
    const g = fight(arena());
    const b = spawn(g, "B1", 10);
    pin(b);
    g.hit(b, 280, "energie");
    run(g, 5.1);
    expect(g.enemies.filter((e) => e.def.id === "R05").length).toBe(2);
    const t = place(g, "X01", 10, 7.5);
    g.hit(b, 300, "energie");
    run(g, 0.9);
    expect(b.phase).toBe(2);
    expect(t.debuffRate).toBeCloseTo(0.7, 5);
  });

  it("B2 Netzschuss betäubt die 2 stärksten Türme; betäubte Türme schießen nicht", () => {
    const g = fight(arena());
    const b = spawn(g, "B2", 10);
    pin(b);
    const t1 = place(g, "X01", 9, 7.5);
    const t2 = place(g, "X01", 11, 7.5);
    const t3 = place(g, "X01", 13, 7.5);
    upgrade(g, t1, "A", 2);
    upgrade(g, t3, "B", 1);
    run(g, 8.05);
    expect(t1.stunT).toBeGreaterThan(0);
    expect(t3.stunT).toBeGreaterThan(0);
    expect(t2.stunT).toBe(0);
    const before = t1.counters.schaden;
    run(g, 1);
    expect(t1.counters.schaden).toBe(before);
  });

  it("B2 Kokon: nur Energie und Natur wirken", () => {
    const g = fight(arena());
    const b = spawn(g, "B2", 10);
    pin(b);
    g.hit(b, 1900, "energie");
    run(g, 0.9);
    expect(b.phase).toBe(2);
    run(g, 10.1);
    expect(b.kokonT).toBeGreaterThan(0);
    expect(g.hit(b, 5, "explosion")).toBe(0);
    expect(g.hit(b, 5, "natur")).toBe(5);
  });

  it("B3: Frost doppelt, Kernschmelze betäubt Türme im Radius 3 beim Tod (ohne Schutz)", () => {
    const g = fight(arena());
    const b = spawn(g, "B3", 10);
    pin(b);
    expect(g.hit(b, 5, "frost")).toBe(10);
    const t = place(g, "X01", 10, 7.5);
    g.hit(b, 8000, "energie");
    run(g, 0.9);
    expect(b.phase).toBe(3);
    g.hit(b, 2000, "energie");
    expect(t.stunT).toBeCloseTo(5, 5);
  });

  it("B4: Immunität rotiert alle 10 s, Notprotokoll gibt 5 Schildtreffer, Durchbruch max. 60", () => {
    const g = fight(arena());
    const b = spawn(g, "B4", 5);
    pin(b);
    expect(b.immun).toEqual(["stich"]);
    run(g, 10.05);
    expect(b.immun).toEqual(["energie"]);
    g.hit(b, 22000, "explosion");
    g.hit(b, 22000, "wucht");
    run(g, 0.9);
    expect(b.phase).toBe(3);
    run(g, 8.1);
    expect(b.shieldHits).toBe(5);
    const g2 = fight(arena());
    spawn(g2, "B4", 29.95);
    run(g2, 0.3);
    expect(g2.lives).toBe(150 - 60);
  });
});

describe("Aktive Fähigkeiten (5.8)", () => {
  it("freigeschaltet ab Stufe 4 in irgendeinem Pfad, sofort einsetzbar, nur Besitzer", () => {
    const g = fight(arena());
    const t = place(g, "X17", 10, 7.5);
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(false);
    upgrade(g, t, "C", 4);
    expect(t.abilityUnlocked).toBe(true);
    expect(g.command({ c: "ability", p: "p2", id: t.id }).ok).toBe(false);
    const es = [9, 10, 11].map((x) => spawn(g, "R04", x));
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
    expect(es.every((e) => !e.alive || e.def.id === "R04" === false)).toBe(true);
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(false); // lädt
  });

  it("Hauptpfad B: Abklingzeit −20 %; Hauptpfad C: Wirkdauer +25 %", () => {
    const g = fight(arena());
    const b = place(g, "X01", 10, 7.5);
    upgrade(g, b, "B", 4);
    g.command({ c: "ability", p: "p1", id: b.id });
    expect(b.abilityCd).toBeCloseTo(45 * 0.8, 5);
    expect(b.abilityT).toBeCloseTo(8, 5);
    const c = place(g, "X01", 14, 7.5);
    upgrade(g, c, "C", 4);
    g.command({ c: "ability", p: "p1", id: c.id });
    expect(c.abilityT).toBeCloseTo(10, 5);
  });

  it("Eine Fähigkeit mit Effekten ändert die Rate während der Wirkdauer", () => {
    const g = fight(arena());
    const t = place(g, "X01", 10, 7.5);
    upgrade(g, t, "B", 4);
    const r0 = t.s.rate;
    g.command({ c: "ability", p: "p1", id: t.id });
    expect(t.s.rate).toBeCloseTo(r0 * 3, 5);
    run(g, 8.1);
    expect(t.s.rate).toBeCloseTo(r0, 5);
  });

  it("Zielpunkt-Fähigkeit braucht einen Punkt und schlägt über die Zeit ein", () => {
    const g = fight(arena());
    const t = place(g, "X18", 10, 5);
    upgrade(g, t, "A", 4);
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(false);
    const es = [15, 15.5, 16].map((x) => spawn(g, "R25", x));
    es.forEach(pin);
    expect(g.command({ c: "ability", p: "p1", id: t.id, x: 15.5, y: 9 }).ok).toBe(true);
    run(g, 2.1);
    const dmg = es.reduce((a, e) => a + (e.totalHp < 45 ? 1 : 0), 0);
    expect(dmg).toBeGreaterThan(0);
  });

  it("Fähigkeit geht mit dem Verkauf verloren", () => {
    const g = fight(arena());
    const t = place(g, "T01", 10, 7.5);
    upgrade(g, t, "B", 4);
    g.command({ c: "sell", p: "p1", id: t.id });
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(false);
  });
});

describe("Wirtschaft (5.4)", () => {
  it("nur zerstörte Hüllen zahlen: kein Rundenbonus, keine Zinsen", () => {
    const g = arena();
    const k0 = g.player("p1")!.kerne;
    fight(g);
    spawn(g, "R01", 29.9);
    run(g, 0.5);
    expect(g.phase).toBe("bau");
    expect(g.player("p1")!.kerne).toBe(k0);
  });

  it("Beute „gleichmäßig geteilt“ verteilt Kerne auf alle Spieler", () => {
    const g = fight(arena({ beute: "geteilt" }));
    const a0 = g.player("p1")!.kerne, b0 = g.player("p2")!.kerne;
    const e = spawn(g, "R25", 10);
    g.hit(e, 100, "explosion", "p1");
    const da = g.player("p1")!.kerne - a0, db = g.player("p2")!.kerne - b0;
    expect(Math.abs(da - db)).toBeLessThanOrEqual(2);
    expect(da + db).toBeGreaterThan(10);
  });

  it("Pflege mehrerer Herzbaum-Pfleger stapelt nicht: Leben und Schild vom stärksten", () => {
    const g = arena();
    const a = place(g, "T24", 10, 4);
    const b = place(g, "T24", 18, 4);
    upgrade(g, a, "A", 4); // 8 Leben, Schild 20
    upgrade(g, b, "A", 2); // 4 Leben
    fight(g);
    expect(g.heartShield).toBe(20);
    g.lives = 100;
    g.tick();
    expect(g.phase).toBe("bau");
    expect(g.lives).toBe(108);
  });

  it("Herzbaum: Heilung nie über das Maximum", () => {
    const g = arena();
    g.lives = 140;
    expect(g.heal(50)).toBe(10);
    expect(g.lives).toBe(150);
  });

  it("Verkaufserlös und Hindernis-Preis nach Modus", () => {
    const g = arena({ modeId: "leicht" });
    const t = place(g, "T01", 10, 7.5);
    expect(g.sellFor(t)).toBe(Math.floor(t.invested * 0.8));
    expect(g.obstaclePrice(400, "p1")).toBe(340);
  });
});

describe("Wege mit Weichen (8.4.5)", () => {
  it("Einheiten wählen die Abzweigung abwechselnd (Round-Robin) und erreichen den Herzbaum", () => {
    const g = fight(arena({ mapId: "TF" }));
    const es = [0, 1, 2, 3].map((i) => spawn(g, "R08", 9.5 - i * 0.6));
    run(g, 1.5);
    const paths = es.map((e) => e.path);
    expect(paths.filter((p) => p === "w2").length).toBe(2);
    expect(paths.filter((p) => p === "w3").length).toBe(2);
    run(g, 12);
    expect(g.stats.durchbrueche).toBeGreaterThan(0);
  });

  it("Restweg berücksichtigt die kürzeste Abzweigung", () => {
    const g = arena({ mapId: "TF" });
    const w1 = g.map.pathById.get("w1")!.length;
    const viaW2 = g.map.pathById.get("w2")!.length + g.map.pathById.get("w4")!.length;
    expect(g.map.remaining("w1", 0)).toBeCloseTo(10.9 + Math.min(viaW2, g.map.pathById.get("w3")!.length + g.map.pathById.get("w4")!.length), 3);
    expect(w1).toBeGreaterThan(10.9);
  });
});

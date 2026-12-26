// Phase 2: Regeln aus Kapitel 5–8 in der Simulation, durch Tests belegt.
import { describe, expect, it } from "vitest";
import { rundenBonus } from "@sim/balance";
import { applyStatus, NO_SRC } from "@sim/combat";
import { speedOf } from "@sim/enemyAI";
import { pickTarget } from "@sim/towerAI";
import { arena, fight, fixtureContent, pin, place, run, spawn, upgrade } from "./fixtures";

const src = NO_SRC;

describe("Statuseffekte (6.6)", () => {
  it("Verlangsamt: stärkster Wert gilt, Dauer frischt auf, höchstens −80 %", () => {
    const g = fight(arena());
    const e = spawn(g, "rot", 5);
    applyStatus(g, e, "langsam", { staerke: 0.3, dauer: 2 }, src);
    applyStatus(g, e, "langsam", { staerke: 0.2, dauer: 3 }, src);
    expect(e.slowPct).toBe(0.3);
    expect(e.slowT).toBe(3);
    applyStatus(g, e, "langsam", { staerke: 0.95, dauer: 1 }, src);
    expect(speedOf(e)).toBeCloseTo(e.baseSpeed * 0.2, 5);
  });

  it("Eingefroren: steht, Wucht taut auf (+1), danach 2 s nicht einfrierbar; Weiße nie", () => {
    const g = fight(arena());
    const e = spawn(g, "keramik", 5);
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
    const f = spawn(g, "weiss", 5);
    expect(applyStatus(g, f, "frost", { dauer: 1 }, src)).toBe(false);
  });

  it("Brennend: 1 Hitze alle 0,5 s, Kerne gehen an den Besitzer der Quelle", () => {
    const g = fight(arena());
    const e = spawn(g, "gelb", 5);
    pin(e);
    const t = place(g, "X01", 20, 6, "p2");
    const before = g.player("p2")!.kerne;
    applyStatus(g, e, "brand", { dauer: 3 }, { owner: "p2", tower: t, stats: t.s });
    run(g, 1.05);
    expect(e.def.id).toBe("blau"); // zwei Hüllen abgebrannt
    expect(g.player("p2")!.kerne).toBeGreaterThan(before);
    const f = spawn(g, "lila", 8);
    expect(applyStatus(g, f, "brand", { dauer: 3 }, src)).toBe(false); // hitze-immun
  });

  it("Verätzt: bis 3 Stapel, +10 % je Stapel, bei 3 Stapeln Rostfraß hebt Stich-Immunität auf", () => {
    const g = fight(arena());
    const e = spawn(g, "ddt", 5);
    pin(e);
    expect(g.hit(e, 1, "stich")).toBe(0);
    for (let i = 0; i < 4; i++) applyStatus(g, e, "saeure", { stapel: 1, dauer: 5 / e.statusF }, src);
    expect(e.acidStacks).toBe(3);
    expect(e.rustT).toBeGreaterThan(0);
    expect(g.hit(e, 1, "stich")).toBe(1);
    run(g, 5.1);
    expect(e.acidStacks).toBe(0);
    expect(g.hit(e, 1, "stich")).toBe(0);
  });

  it("Verätzt erhöht den Eingangsschaden mit Teilbeträgen", () => {
    const g = fight(arena());
    const e = spawn(g, "bloonarius", 5);
    pin(e);
    applyStatus(g, e, "saeure", { stapel: 2, dauer: 5, bossVoll: true }, src);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += g.hit(e, 2, "explosion");
    expect(sum).toBe(24); // 2 × 1,2 × 10
  });

  it("Verätzt wirkt auf Bosse nur halb (außer mit Ätz-Vollwirkung), auf Luftschiffe voll", () => {
    const g = fight(arena());
    const e = spawn(g, "bloonarius", 5);
    pin(e);
    applyStatus(g, e, "saeure", { stapel: 2, dauer: 5 }, src);
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += g.hit(e, 2, "explosion");
    expect(sum).toBe(22); // 2 × 1,1 × 10
    const m = spawn(g, "moab", 9);
    pin(m);
    applyStatus(g, m, "saeure", { stapel: 2, dauer: 5 }, src);
    sum = 0;
    for (let i = 0; i < 10; i++) sum += g.hit(m, 2, "explosion");
    expect(sum).toBe(24);
  });

  it("Verwurzelt: steht; Luftschiffe nur drei Viertel der Dauer; BAD und Bosse nie", () => {
    const g = fight(arena());
    const e = spawn(g, "gruen", 5);
    applyStatus(g, e, "wurzel", { dauer: 1.2 }, src);
    expect(speedOf(e)).toBe(0);
    const b = spawn(g, "moab", 3);
    applyStatus(g, b, "wurzel", { dauer: 2 }, src);
    expect(b.rootT).toBeCloseTo(1.5, 5);
    for (const id of ["bad", "bloonarius"]) expect(applyStatus(g, spawn(g, id, 7), "wurzel", { dauer: 2 }, src), id).toBe(false);
  });

  it("Gehackt hebt Camo und alle Immunitäten auf", () => {
    const g = fight(arena());
    const e = spawn(g, "blei", 5, ["camo"]);
    expect(e.hidden).toBe(true);
    applyStatus(g, e, "hack", { dauer: 3 }, src);
    expect(e.hidden).toBe(false);
    expect(g.hit(e, 1, "stich")).toBe(1);
  });

  it("Klebrig bremst; Geschwächt +15 % (aufgerundet, höchstens +1)", () => {
    const g = fight(arena());
    const e = spawn(g, "moab", 5);
    pin(e);
    applyStatus(g, e, "klebrig", { staerke: 0.55, dauer: 3 }, src);
    expect(e.stickySlow).toBe(0.55);
    expect(g.hit(e, 1, "wucht")).toBe(1);
    expect(g.hit(e, 2, "explosion")).toBe(2);
    applyStatus(g, e, "schwach", { staerke: 0.15, dauer: 3 }, src);
    expect(g.hit(e, 4, "explosion")).toBe(5);
  });

  it("Luftschiffe halten jede Wirkung ein Viertel kürzer aus, Bosse die Hälfte; bremsen lassen sich BAD und Bosse nicht", () => {
    const g = fight(arena());
    const m = spawn(g, "moab", 4), bad = spawn(g, "bad", 3), b = spawn(g, "bloonarius", 5);
    expect(applyStatus(g, m, "langsam", { staerke: 0.6, dauer: 2 }, src)).toBe(true);
    expect(m.slowT).toBeCloseTo(1.5, 5);
    expect(speedOf(m)).toBeCloseTo(m.baseSpeed * 0.4, 5);
    applyStatus(g, b, "schwach", { staerke: 0.15, dauer: 2 }, src);
    expect(b.weakT).toBeCloseTo(1, 5);
    for (const e of [bad, b]) {
      expect(applyStatus(g, e, "langsam", { staerke: 0.6, dauer: 2 }, src), e.def.id).toBe(false);
      expect(speedOf(e), e.def.id).toBe(e.baseSpeed);
    }
  });

  it("Immunität: Treffer ohne Schaden verursacht keine Statuseffekte", () => {
    const g = fight(arena());
    const t = place(g, "X16", 10, 7.5);
    const e = spawn(g, "weiss", 10); // frost-immun
    pin(e);
    run(g, 0.5);
    expect(e.freezeT).toBe(0);
    expect(e.slowT).toBe(0);
    expect(t.counters.schaden).toBe(0);
  });
});

describe("Bewegungssperre gegen Dauer-Zurückwerfen", () => {
  it("Rückstoß: danach kurz gesperrt; Luftschiffe höchstens 0,3 Zellen und länger gesperrt, Bosse gar nicht", () => {
    const g = fight(arena());
    const sp = g.c.balance.bewegungsSperre;
    const e = spawn(g, "rot", 8);
    pin(e);
    const d0 = e.dist;
    expect(applyStatus(g, e, "rueckstoss", { weite: 0.5 }, src)).toBe(true);
    expect(applyStatus(g, e, "rueckstoss", { weite: 0.5 }, src)).toBe(false);
    expect(e.dist).toBeCloseTo(d0 - 0.5, 5);
    run(g, sp.rueckstoss + 0.05);
    expect(applyStatus(g, e, "zurueck", { weite: 0.5 }, src)).toBe(true);
    const b = spawn(g, "moab", 10);
    pin(b);
    const b0 = b.dist;
    applyStatus(g, b, "rueckstoss", { weite: 1 }, src);
    expect(b.dist).toBeCloseTo(b0 - 0.3, 5);
    run(g, sp.rueckstoss + 0.05);
    expect(applyStatus(g, b, "rueckstoss", { weite: 1 }, src)).toBe(false);
    run(g, sp.rueckstossBoss);
    expect(applyStatus(g, b, "rueckstoss", { weite: 1 }, src)).toBe(true);
    expect(applyStatus(g, spawn(g, "vortex", 12), "rueckstoss", { weite: 1 }, src)).toBe(false);
  });

  it("Rückwärtslauf lässt sich nicht endlos verlängern", () => {
    const g = fight(arena());
    const sp = g.c.balance.bewegungsSperre;
    const e = spawn(g, "rot", 8);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(true);
    run(g, 0.5);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(false);
    run(g, 0.5 + sp.rueckwaerts - 0.1);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(false);
    run(g, 0.2);
    expect(applyStatus(g, e, "rueckwaerts", { dauer: 1 }, src)).toBe(true);
  });

  it("Ein schneller Bumerangaffe mit MOAB-Beherrschung hält ein Luftschiff nicht fest", () => {
    const sp = fixtureContent().balance.bewegungsSperre;
    const advance = (sperre: number): number => {
      const old = sp.rueckstossBoss;
      sp.rueckstossBoss = sperre;
      try {
        const g = fight(arena());
        const t = place(g, "T03", 15, 10.4);
        upgrade(g, t, "C", 5);
        upgrade(g, t, "B", 2);
        const b = spawn(g, "bfb", 11);
        b.hp = b.hpMax = b.totalHp = 1e7;
        const d0 = b.dist;
        run(g, 40);
        return b.dist - d0;
      } finally {
        sp.rueckstossBoss = old;
      }
    };
    expect(advance(sp.rueckstossBoss)).toBeGreaterThan(0.35 * 0.25 * 40); // auch ein BFB (0,25 Zellen/s) behält gut ein Drittel seines Tempos
  });
});

describe("Camo (6.4)", () => {
  it("gerichtete Türme sehen Camo-Ballons nur mit Erkennung, Flächen treffen sie immer", () => {
    const g = fight(arena());
    const shooter = place(g, "X01", 10, 7.5);
    const e = spawn(g, "gelb", 10, ["camo"]);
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
    const e = spawn(g, "gelb", 10, ["camo"]);
    pin(e);
    place(g, "X12", 12, 7.5);
    run(g, 1);
    expect(shooter.detects).toBe(true);
    expect(shooter.counters.schaden).toBeGreaterThan(0);
  });

});

describe("Zielmodi (5.7)", () => {
  it("Erster, Letzter, Stärkster, Nächster", () => {
    const g = fight(arena());
    const t = place(g, "X03", 12, 7.5);
    const a = spawn(g, "rot", 9);
    const b = spawn(g, "pink", 11.6);
    const c = spawn(g, "blau", 15);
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
    const es = [9, 10, 11].map((x) => spawn(g, "gruen", x));
    es.forEach(pin);
    run(g, 0.3);
    expect(es.every((e) => e.def.id === "blau")).toBe(true);
    expect(t.counters.huellen).toBe(3);
  });

  it("Kettenblitz springt auf bis zu 3 Ziele in Sprungweite", () => {
    const g = fight(arena());
    const t = place(g, "X03", 10, 7.5);
    const es = [9, 10, 11, 12, 17].map((x) => spawn(g, "gelb", x));
    es.forEach(pin);
    run(g, 0.3);
    expect(t.counters.huellen).toBe(3);
    expect(es[4].def.id).toBe("gelb");
  });

  it("Strahl tickt Schaden auf dasselbe Ziel", () => {
    const g = fight(arena());
    const t = place(g, "X04", 10, 7.5);
    const e = spawn(g, "keramik", 10);
    pin(e);
    run(g, 1.3);
    expect(t.counters.schaden).toBe(6); // erster Tick nach 0,25 s Aufbau, dann alle 0,2 s
  });

  it("Kegel trifft Ziele im Winkel, nicht dahinter", () => {
    const g = fight(arena());
    place(g, "X05", 10, 7.5);
    const inCone = spawn(g, "gelb", 10.5);
    const behind = spawn(g, "gelb", 7.8);
    pin(inCone); pin(behind);
    run(g, 0.3);
    expect(inCone.def.id).toBe("gruen");
    expect(behind.def.id).toBe("gelb");
  });

  it("Wurf: Fläche beim Landen (Vorhalt auf den Weg) und Zone, die nachwirkt", () => {
    const g = fight(arena());
    const m = place(g, "X06", 10, 5);
    const e = spawn(g, "keramik", 18);
    run(g, 2.5);
    expect(m.counters.schaden).toBeGreaterThan(0);
    const g2 = fight(arena());
    const a = place(g2, "X07", 10, 7.5);
    const f = spawn(g2, "gelb", 10);
    pin(f);
    run(g2, 3);
    expect(g2.zones.length).toBeGreaterThan(0);
    expect(a.counters.huellen).toBeGreaterThanOrEqual(3);
    void e;
  });

  it("Minen liegen auf dem Weg, lösen bei Kontakt aus und zählen gegen das Maximum", () => {
    const g = fight(arena());
    const t = place(g, "X08", 10, 7.5);
    const dummy = spawn(g, "rot", -0.9); // hält die Runde offen
    pin(dummy);
    run(g, 3);
    expect(t.mines).toBe(4);
    expect(g.zones.filter((z) => z.mine).length).toBe(4);
    spawn(g, "gelb", 5);
    run(g, 6);
    expect(t.counters.huellen).toBeGreaterThan(0);
    expect(t.mines).toBeLessThanOrEqual(4);
  });

  it("Begleiter fliegen zum Ziel und schießen", () => {
    const g = fight(arena());
    const t = place(g, "X09", 10, 5);
    const e = spawn(g, "gelb", 12);
    pin(e);
    run(g, 2);
    expect(t.begleiter.length).toBe(3);
    expect(t.counters.schaden).toBeGreaterThan(0);
  });

  it("Verfolgende Rakete explodiert mit Fläche", () => {
    const g = fight(arena());
    const t = place(g, "X10", 10, 6);
    const es = [11, 11.5, 12].map((x) => spawn(g, "gelb", x));
    es.forEach(pin);
    run(g, 1);
    expect(t.counters.huellen).toBeGreaterThanOrEqual(3);
  });

  it("Prallendes Sägeblatt springt zu weiteren Zielen", () => {
    const g = fight(arena());
    const t = place(g, "X11", 10, 7.5);
    [9, 10.5, 12, 13.5].map((x) => spawn(g, "gelb", x)).forEach(pin);
    run(g, 1.2);
    expect(t.counters.huellen).toBe(4);
  });

  it("Getarntes Ziel: ein schon fliegendes Geschoss trifft trotzdem", () => {
    const g = fight(arena());
    const t = place(g, "X01", 10, 6.5);
    const e = spawn(g, "gelb", 13);
    pin(e);
    for (let i = 0; i < 60 && !g.projectiles.length; i++) g.tick();
    expect(g.projectiles.length).toBeGreaterThan(0);
    e.camo = true;
    run(g, 0.4);
    expect(t.counters.huellen).toBe(1);
  });
});

describe("Unterstützer und Felder", () => {
  it("Rate-Aura: Türme im Radius +50 %, außerhalb nicht", () => {
    const g = fight(arena());
    const a = place(g, "X01", 10, 7.5);
    const b = place(g, "X01", 25, 7.5);
    place(g, "X12", 12, 6);
    run(g, 0.02);
    expect(a.buffRate).toBeCloseTo(1.5, 5);
    expect(b.buffRate).toBe(1);
  });

  it("Feld bremst und markiert Ballons in der Aura", () => {
    const g = fight(arena());
    place(g, "X13", 10, 7);
    const e = spawn(g, "gelb", 10);
    run(g, 0.05);
    expect(e.fieldSlow).toBeCloseTo(0.4, 5);
    expect(e.fieldMarkT).toBeGreaterThan(0);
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
    const es = [9, 10, 11].map((x) => spawn(g, "gelb", x));
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
    expect(es.every((e) => !e.alive || e.def.id === "gelb" === false)).toBe(true);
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
    const es = [15, 15.5, 16].map((x) => spawn(g, "keramik", x));
    es.forEach(pin);
    expect(g.command({ c: "ability", p: "p1", id: t.id, x: 15.5, y: 9 }).ok).toBe(true);
    run(g, 2.1);
    const dmg = es.reduce((a, e) => a + (e.totalHp < 104 ? 1 : 0), 0);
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
  it("ein durchgekommener Ballon zahlt nichts, am Rundenende gibt es nur den Rundenbonus", () => {
    const g = arena();
    const k0 = g.player("p1")!.kerne;
    fight(g);
    spawn(g, "rot", 29.9);
    run(g, 0.5);
    expect(g.phase).toBe("bau");
    expect(g.player("p1")!.kerne).toBe(k0 + Math.floor(rundenBonus(g.c, 1, g.mode) / 2)); // geteilt durch zwei Spieler
  });

  it("Beute „gleichmäßig geteilt“ verteilt Kerne auf alle Spieler", () => {
    const g = fight(arena({ beute: "geteilt" }));
    const a0 = g.player("p1")!.kerne, b0 = g.player("p2")!.kerne;
    const e = spawn(g, "keramik", 10);
    g.hit(e, 100, "wucht", "p1");
    const da = g.player("p1")!.kerne - a0, db = g.player("p2")!.kerne - b0;
    expect(Math.abs(da - db)).toBeLessThanOrEqual(2);
    expect(da + db).toBeGreaterThan(10);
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
    expect(g.obstaclePrice(400)).toBe(340);
  });
});

describe("Wege mit Weichen (8.4.5)", () => {
  it("Einheiten wählen die Abzweigung abwechselnd (Round-Robin) und erreichen den Herzbaum", () => {
    const g = fight(arena({ mapId: "TF" }));
    const es = [0, 1, 2, 3].map((i) => spawn(g, "pink", 9.5 - i * 0.6));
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

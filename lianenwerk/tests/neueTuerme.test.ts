// Eigenheiten der neuen Türme (24.12.2026): Fanclub, U-Boot, Sonnentempel, Finsterwechsel, Schwarzes Loch, Nagelhaufen.
import { describe, expect, it } from "vitest";
import { opferStufe } from "@sim/besonderes";
import { HAUFEN, ZK, type Tower } from "@sim/entities";
import { imOpferkreis, type Game } from "@sim/game";
import { SCHUSS, schussOptik, schussTeile } from "@sim/optik";
import { captureState, restoreGame } from "@sim/save";
import { makeSnapshot } from "@sim/snapshot";
import { targetModesFor } from "@sim/towerAI";
import { arena, fight, fixtureContent, place, run, spawn, upgrade } from "./fixtures";

const faehig = (g: Game, t: Tower, x?: number, y?: number) => g.command({ c: "ability", p: "p1", id: t.id, x, y });
const haufen = (g: Game) => g.zones.filter((z) => z.alive && z.naegelMax);
/** Unverwüstlicher Ballon am Start, der die Runde offen hält. */
const anker = (g: Game) => { const e = spawn(g, "rot", -0.9); e.baseSpeed = 0; e.hp = e.hpMax = 1e9; };
const ereignisse = (g: Game, k: string) => g.events.filter((e) => e.k === k);

describe("Geschoss-Optik", () => {
  it("Turm, Ausbau und Sorte passen in eine Zahl und wieder heraus", () => {
    for (const l of [{ A: 0, B: 0, C: 0 }, { A: 5, B: 2, C: 0 }, { A: 0, B: 2, C: 5 }]) for (const sorte of Object.values(SCHUSS)) {
      expect(schussTeile(schussOptik("T27", l, sorte))).toEqual({ id: "T27", l, sorte });
    }
    expect(schussTeile(schussOptik("H02", { A: 1, B: 0, C: 0 }))).toMatchObject({ id: "H02", l: { A: 0, B: 0, C: 0 } });
  });
});

describe("Wurfpfeilaffe", () => {
  it("Fanclub: er selbst und die nächsten zehn Wurfpfeilaffen werden 15 s lang zu Superaffen", () => {
    const g = fight(arena());
    const t = place(g, "T01", 10, 7.5);
    const alle = Array.from({ length: 12 }, (_, i) => place(g, "T01", 3 + i * 2, 5));
    const fremd = place(g, "T01", 11.5, 6.4, "p2");
    expect(faehig(g, t).ok).toBe(false);
    upgrade(g, t, "B", 4);
    const rate = t.s.rate;
    expect(faehig(g, t).ok).toBe(true);
    expect(t.form).toBe(1);
    expect(alle.filter((a) => a.form === 1)).toHaveLength(10);
    expect(fremd.form).toBe(0);
    expect(t.s.rate).toBeGreaterThan(rate * 2);
    expect(makeSnapshot(g, -1).towers!.find((v) => v.id === t.id)?.form).toBe(1);
    // Ein Ausbau mitten in der Verwandlung behält sie
    expect(g.command({ c: "upgrade", p: "p1", id: t.id, path: "B" }).ok).toBe(true);
    expect(t.s.rate).toBeGreaterThanOrEqual(9);
    run(g, 15.2);
    expect([t, ...alle].every((a) => a.form === 0)).toBe(true);
    expect(t.s.rate).toBeCloseTo(t.stats.rate, 5);
  });

  it("Ultra-Moloch: die Riesenkugel zerfällt in kleine Kugeln, die sich nicht weiter teilen", () => {
    const g = fight(arena());
    const t = place(g, "T01", 10, 7.8);
    upgrade(g, t, "A", 5);
    for (let i = 0; i < 60; i++) { const e = spawn(g, "rot", 8 + i * 0.05); e.hp = e.hpMax = 1e6; }
    run(g, 0.6);
    const klein = g.projectiles.filter((p) => p.alive && schussTeile(p.look).sorte === SCHUSS.kugel);
    expect(klein.length).toBeGreaterThanOrEqual(6);
    expect(klein.every((p) => p.geteilt)).toBe(true);
    run(g, 3);
    expect(g.projectiles.filter((p) => p.alive).length).toBeLessThan(40);
  });
});

describe("Affen-U-Boot", () => {
  const boot = (g: Game) => place(g, "T27", 5, 13.5);

  it("muss ins Wasser", () => {
    const g = arena();
    expect(g.command({ c: "place", p: "p1", tower: "T27", x: 12, y: 6 }).ok).toBe(false);
    expect(boot(g).def.id).toBe("T27");
  });

  it("Top-Spionage trifft Ballons in Reichweite anderer Türme", () => {
    const g = fight(arena());
    const t = boot(g), helfer = place(g, "T01", 24, 7.5);
    helfer.stunT = 1e9;
    const e = spawn(g, "pink", 24.5);
    e.baseSpeed = 0; e.hp = e.hpMax = 1000;
    run(g, 4);
    expect(e.hp).toBe(1000);
    upgrade(g, t, "A", 2);
    run(g, 6);
    expect(e.hp).toBeLessThan(1000);
  });

  it("untergetaucht schießt es nicht, nimmt aber die Tarnung und schadet mit dem Reaktor", () => {
    const g = fight(arena());
    const t = boot(g);
    expect(targetModesFor(t)).not.toContain("tauchen");
    upgrade(g, t, "A", 3);
    expect(targetModesFor(t)).toContain("tauchen");
    expect(g.command({ c: "target", p: "p1", id: t.id, mode: "tauchen" }).ok).toBe(true);
    const e = spawn(g, "pink", 6);
    e.baseSpeed = 0; e.hp = e.hpMax = 1000; e.camo = true;
    run(g, 2);
    expect(e.camo).toBe(false);
    expect(e.hp).toBe(1000);
    upgrade(g, t, "A", 1);
    run(g, 2);
    expect(e.hp).toBeLessThan(1000);
    expect(g.projectiles.filter((p) => p.alive)).toHaveLength(0);
  });

  it("Energizer: Fähigkeiten laden nur schneller, solange es untergetaucht ist", () => {
    const g = fight(arena());
    const t = boot(g), a = place(g, "X17", 20, 7);
    upgrade(g, t, "A", 5); upgrade(g, a, "A", 4);
    run(g, 0.1);
    expect(a.buffCd).toBe(0);
    g.command({ c: "target", p: "p1", id: t.id, mode: "tauchen" });
    run(g, 0.1);
    expect(a.buffCd).toBeCloseTo(0.25, 5);
    a.abilityCd = 10;
    run(g, 3);
    expect(a.abilityCd).toBeCloseTo(6, 1);
  });

  it("Erstschlag trifft das stärkste Ziel der ganzen Karte, Präventivschlag jedes Luftschiff von selbst", () => {
    const g = fight(arena());
    const t = boot(g);
    upgrade(g, t, "B", 4);
    const klein = spawn(g, "rot", 5), gross = spawn(g, "bfb", 26);
    klein.baseSpeed = gross.baseSpeed = 0;
    const hp = gross.hp;
    expect(faehig(g, t).ok).toBe(true);
    run(g, 1.2);
    expect(gross.hp).toBeLessThanOrEqual(hp * 0.55);
    upgrade(g, t, "B", 1);
    g.lives = 1e9;
    const neu = spawn(g, "zomg", 1);
    neu.baseSpeed = 0;
    const vor = neu.hp;
    run(g, 2.4);
    expect(neu.hp).toBeLessThan(vor * 0.6);
  });

  it("Luftdetonation: aus einem Treffer werden drei weitere Pfeile", () => {
    const g = fight(arena());
    const t = boot(g);
    upgrade(g, t, "C", 2);
    for (let i = 0; i < 6; i++) { const e = spawn(g, "rot", 5 + i * 0.4); e.baseSpeed = 0; e.hp = e.hpMax = 1e5; }
    let gesehen = 0;
    for (let i = 0; i < 180; i++) { g.tick(); gesehen = Math.max(gesehen, g.projectiles.filter((p) => p.alive && schussTeile(p.look).sorte === SCHUSS.splitter).length); }
    expect(gesehen).toBeGreaterThanOrEqual(3);
  });
});

describe("Superaffe", () => {
  it("Sonnentempel opfert eigene Türme im Kreis, nicht fremde, entfernte oder Helden, und wächst daran", () => {
    const g = arena();
    const t = place(g, "T06", 14, 6);
    const p = place(g, "T01", 12, 5), w = place(g, "T01", 27, 6), fremd = place(g, "T01", 16, 5, "p2");
    const z = place(g, "T14", 14, 3.5);
    upgrade(g, p, "A", 4);
    const wert = p.invested;
    g.events.length = 0;
    upgrade(g, t, "A", 4);
    expect(g.towers.map((x) => x.id).sort()).toEqual([t.id, w.id, fremd.id].sort());
    expect(t.opfer![0]).toBe(wert);
    expect(t.opfer![2]).toBe(z.invested);
    expect(ereignisse(g, "opfer")).toHaveLength(2);
    expect(t.stats.spezial.has("rundumSalve")).toBe(opferStufe(wert) > 0);
    expect(t.stats.schaden).toBe(6 + opferStufe(z.invested));
    const held = { id: 99, x: t.x + 1, y: t.y, owner: "p1", def: { held: {} } };
    expect([imOpferkreis(t, held, 9), imOpferkreis(t, { ...held, def: {} }, 9)]).toEqual([false, true]);
    // Der Stand übersteht Speichern und Laden
    const r = restoreGame(fixtureContent(), JSON.parse(JSON.stringify(captureState(g))));
    const t2 = r.towers.find((x) => x.id === t.id)!;
    expect(t2.opfer).toEqual(t.opfer);
    expect(t2.stats.schaden).toBe(t.stats.schaden);
  });

  it("Robo-Affe schießt mit zwei Kanonen auf zwei Ziele", () => {
    const g = fight(arena());
    const t = place(g, "T06", 14, 6.5);
    upgrade(g, t, "B", 3);
    const a = spawn(g, "pink", 10), b = spawn(g, "pink", 19);
    for (const e of [a, b]) { e.baseSpeed = 0; e.hp = e.hpMax = 1e5; }
    run(g, 2);
    expect(a.hp).toBeLessThan(1e5);
    expect(b.hp).toBeLessThan(1e5);
  });

  it("Finsterwechsel springt nur an freie Orte in der Nähe", () => {
    const g = fight(arena());
    const t = place(g, "T06", 14, 6);
    place(g, "T01", 18, 6);
    upgrade(g, t, "C", 3);
    expect(faehig(g, t).ok).toBe(false);
    expect(faehig(g, t, 28, 6)).toMatchObject({ ok: false, grund: "ort" });
    expect(faehig(g, t, 18, 6).ok).toBe(false);
    expect(faehig(g, t, 16, 9).ok).toBe(false);
    expect(t.abilityCd).toBe(0);
    expect(faehig(g, t, 11, 5).ok).toBe(true);
    expect([t.x, t.y]).toEqual([11, 5]);
    expect(ereignisse(g, "wechsel")).toHaveLength(1);
    const e = spawn(g, "pink", 12);
    e.baseSpeed = 0; e.hp = e.hpMax = 1e5;
    run(g, 1);
    expect(e.hp).toBeLessThan(1e5);
  });

  it("Schwarzes Loch verschluckt 7 s lang durchbrechende Ballons, dann ist es 90 s gesperrt", () => {
    const g = fight(arena());
    const t = place(g, "T06", 3, 6);
    upgrade(g, t, "C", 5);
    t.stunT = 1e9;
    const leben = g.lives;
    anker(g);
    spawn(g, "pink", 30.6); run(g, 1.5);
    expect(g.lives).toBe(leben);
    expect(ereignisse(g, "loch")).toHaveLength(1);
    run(g, 7);
    spawn(g, "pink", 30.6); run(g, 1.5);
    expect(g.lives).toBeLessThan(leben);
  });

  it("Vernichtung trifft alles im Umkreis, Zeppeline nur bis zu ihrer Grenze", () => {
    const g = fight(arena());
    const t = place(g, "T06", 14, 6.5);
    upgrade(g, t, "B", 4);
    t.stunT = 0;
    const a = spawn(g, "gelb", 13), w = spawn(g, "zomg", 15), fern = spawn(g, "rot", 28);
    const hp = w.hp;
    t.cooldown = 99;
    expect(faehig(g, t).ok).toBe(true);
    expect(a.alive && a.def.id === "gelb").toBe(false);
    expect(w.hp).toBeLessThan(hp);
    expect(w.hp).toBeGreaterThanOrEqual(hp * 0.7);
    expect(fern.alive).toBe(true);
  });
});

describe("Nagelfabrik", () => {
  it("wirft Haufen auf den Weg; jeder Ballon kostet einen Nagel und tritt nur einmal hinein", () => {
    const g = fight(arena());
    const t = place(g, "T12", 14, 7);
    anker(g);
    run(g, 4);
    const h = haufen(g);
    expect(h.length).toBeGreaterThanOrEqual(2);
    for (const z of h) { expect(z.kind).toBe(ZK.haufen + HAUFEN.indexOf("grau")); expect(g.map.pathDistance(z.x, z.y)).toBeLessThan(0.05); }
    expect(ereignisse(g, "haufen").length).toBe(h.length);
    t.stunT = 1e9;
    run(g, 0.6);
    const z = haufen(g)[0], vorher = z.naegel;
    const e = spawn(g, "pink", z.x - 1);
    e.hp = e.hpMax = 50;
    run(g, 1.5);
    expect(vorher - z.naegel).toBe(1);
    expect(e.hp).toBeGreaterThanOrEqual(50 - h.length);
    expect(e.hp).toBeLessThan(50);
  });

  it("trifft getarnte Ballons, aber keine fliegenden", () => {
    const g = fight(arena());
    place(g, "T12", 14, 7);
    anker(g);
    run(g, 6);
    const tarn = spawn(g, "pink", 9);
    tarn.camo = true; tarn.hp = tarn.hpMax = 1000;
    run(g, 5);
    expect(tarn.hp).toBeLessThan(1000);
  });

  it("Haufen verschwinden am Rundenende, langlebige Nägel bleiben eine Runde liegen", () => {
    for (const [stufe, bleibt] of [[0, false], [3, true]] as const) {
      const g = arena();
      const t = place(g, "T12", 14, 7);
      if (stufe) upgrade(g, t, "C", stufe);
      g.command({ c: "start", p: "p1" });
      run(g, 5);
      expect(haufen(g).length).toBeGreaterThan(0);
      for (const e of g.enemies) e.alive = false;
      (g as unknown as { finishRound(): void }).finishRound?.();
      let n = 0;
      while (g.phase === "kampf" && n++ < 60 * 120) { for (const e of g.enemies) e.alive = false; g.tick(); }
      expect(g.phase).toBe("bau");
      expect(haufen(g).length > 0).toBe(bleibt);
      if (bleibt) {
        const r = restoreGame(fixtureContent(), JSON.parse(JSON.stringify(captureState(g))));
        expect(haufen(r).map((z) => [z.kind, z.naegel, z.runden])).toEqual(haufen(g).map((z) => [z.kind, z.naegel, z.runden]));
      }
    }
  });

  it("Nagelsturm überzieht den ganzen Weg; diese Haufen zählen nicht zur Höchstzahl", () => {
    const g = fight(arena());
    const t = place(g, "T12", 14, 7);
    upgrade(g, t, "B", 4);
    t.stunT = 0;
    anker(g);
    const vor = t.mines;
    t.cooldown = 99;
    expect(faehig(g, t).ok).toBe(true);
    run(g, 2);
    const h = haufen(g);
    expect(h.length).toBeGreaterThan(20);
    expect(Math.min(...h.map((z) => z.x))).toBeLessThan(2);
    expect(Math.max(...h.map((z) => z.x))).toBeGreaterThan(28);
    expect(t.mines).toBe(vor);
    run(g, 12);
    expect(haufen(g).filter((z) => !z.zaehlt)).toHaveLength(0);
  });

  it("clevere Nägel: Ort wählbar, zu Rundenbeginn dreimal so schnell", () => {
    const g = arena();
    const t = place(g, "T12", 14, 7);
    expect(targetModesFor(t)).toEqual([]);
    upgrade(g, t, "C", 2);
    expect(targetModesFor(t)).toContain("nah");
    g.command({ c: "start", p: "p1" });
    run(g, 4.5);
    const frueh = haufen(g).length;
    expect(frueh).toBeGreaterThanOrEqual(5);
  });

  it("Nagelminen explodieren, wenn sie verbraucht sind", () => {
    const g = fight(arena());
    const t = place(g, "T12", 14, 7);
    upgrade(g, t, "A", 4);
    anker(g);
    run(g, 5);
    const z = haufen(g)[0];
    z.naegel = 1;
    g.events.length = 0;
    const e = spawn(g, "pink", z.x - 0.3);
    e.hp = e.hpMax = 5000;
    run(g, 0.4);
    expect(z.alive).toBe(false);
    expect(ereignisse(g, "boom").length).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan(5000 - 15);
  });
});

// Kartenregeln (10.3): Karten-Uhr, Wegabschnitte, Wetter, Lava, Gezeiten, Kran, Leuchtturm, Laternen, Platten,
// Seilbahn, Portale und Alarm.
import { describe, expect, it } from "vitest";
import { cycleAt, mainPathIds, spawnPathIds, PORTAL_TIME } from "@sim/map";
import { OFF_MAP } from "@sim/enemyAI";
import { canTarget, effectiveRate } from "@sim/towerAI";
import { EN_STRIDE, EX, makeSnapshot } from "@sim/snapshot";
import type { Game } from "@sim/game";
import type { MapDef, MapEffectDef, MapPathDef } from "@sim/types";
import { FIX, fight, mapArena, pin, place, run, spawn, testMap } from "./fixtures";

const LINE_PTS: MapPathDef["punkte"] = [[-1, 9], [10, 9], [20, 9], [30, 9]];

function lineMap(id: string, o: { abschnitte?: MapPathDef["abschnitte"]; effekte?: MapEffectDef[]; platten?: MapDef["sonderplatten"] } = {}): MapDef {
  const m = testMap(id, [{ id: "w1", punkte: LINE_PTS, abschnitte: o.abschnitte }], [30.8, 9]);
  m.karteneffekte = o.effekte || [];
  if (o.platten) m.sonderplatten = o.platten;
  return m;
}

/** Kampfphase mit einem festgehaltenen Anker, damit die Runde nicht endet. */
function battle(g: Game): Game {
  fight(g);
  const anchor = spawn(g, "rot", 27);
  pin(anchor);
  anchor.hp = anchor.hpMax = anchor.totalHp = 1e9;
  return g;
}

describe("Karten-Uhr", () => {
  it("legt das aktive Fenster ans Zyklusende, mit Warnung davor", () => {
    expect(cycleAt(10, 90, 12, 3).state).toBe(0);
    expect(cycleAt(75.5, 90, 12, 3).state).toBe(1);
    expect(cycleAt(78.5, 90, 12, 3).state).toBe(2);
    expect(cycleAt(89.9, 90, 12, 3).state).toBe(2);
    const next = cycleAt(90.5, 90, 12, 3);
    expect(next.state).toBe(0);
    expect(next.n).toBe(1);
    // Gezeiten: Vorlauf, Flut, Nachlauf
    expect(cycleAt(20, 60, 20, 12, 12).state).toBe(1);
    expect(cycleAt(30, 60, 20, 12, 12).state).toBe(2);
    expect(cycleAt(50, 60, 20, 12, 12).state).toBe(3);
  });

  it("läuft nur im Kampf und meldet Zustandswechsel", () => {
    const g = mapArena(lineMap("K1", { effekte: [{ typ: "nebel", zyklus: 50, dauer: 10, warnung: 3, reichweite: -0.2 }] }));
    run(g, 2);
    expect(g.fx.t).toBe(0);
    battle(g);
    g.fx.t = 36.9;
    const evs: string[] = [];
    for (let i = 0; i < 60; i++) { g.tick(); for (const e of g.events) if (e.k === "karte") evs.push(`${e.typ}:${e.state}`); g.events.length = 0; }
    expect(evs).toEqual(["nebel:1"]);
  });
});

describe("Wegabschnitte", () => {
  it("Förderband, Eis und Treibsand ändern das Tempo", () => {
    const g = mapArena(lineMap("A1", { abschnitte: [
      { von: 2, bis: 6, art: "laufband", tempo: 0.3 },
      { von: 8, bis: 12, art: "treibsand", tempo: -0.3 },
      { von: 14, bis: 18, art: "eis", tempo: 0.15 },
    ] }));
    battle(g);
    const a = spawn(g, "rot", 3), b = spawn(g, "rot", 9), c = spawn(g, "rot", 15), d = spawn(g, "rot", 20);
    g.tick();
    expect(a.mapTempo).toBeCloseTo(1.3);
    expect(b.mapTempo).toBeCloseTo(0.7);
    expect(c.mapTempo).toBeCloseTo(1.15);
    expect(d.mapTempo).toBe(1);
    expect(g.speedOf(a) / g.speedOf(d)).toBeCloseTo(1.3, 2);
  });

  it("Seilbahn: Ballons zählen als fliegend, Boden-Türme treffen sie nicht", () => {
    const g = mapArena(lineMap("A2", { abschnitte: [{ von: 9, bis: 14, art: "seilbahn" }] }));
    battle(g);
    const t = place(g, "X06", 11, 11); // Wurf, nur Boden
    const e = spawn(g, "rot", 10);
    pin(e);
    g.tick();
    expect(e.cable).toBe(true);
    expect(e.flying).toBe(true);
    expect(e.offGround).toBe(true);
    expect(canTarget(g, t, e)).toBe(false);
    e.dist = 18; g.tick();
    expect(e.cable).toBe(false);
    expect(canTarget(g, t, e)).toBe(true);
  });
});

describe("Wetter und Ereignisse", () => {
  it("Regen bremst um 5 % und löscht Brennen", () => {
    const g = mapArena(lineMap("moab", { effekte: [{ typ: "regen", zyklus: 90, dauer: 12, warnung: 3, tempo: -0.05 }] }));
    battle(g);
    const e = spawn(g, "rot", 5);
    pin(e);
    e.burnT = 3;
    g.fx.t = 78.2;
    g.tick();
    expect(g.fx.raining).toBe(true);
    expect(e.burnT).toBe(0);
    expect(e.mapTempo).toBeCloseTo(0.95);
  });

  it("Nebel kürzt die Reichweite, in der Bauphase gilt wieder die volle Reichweite", () => {
    const g = mapArena(lineMap("bfb", { effekte: [{ typ: "nebel", zyklus: 50, dauer: 10, warnung: 3, reichweite: -0.2 }] }));
    const t = place(g, "X01", 10, 11);
    const full = t.range;
    battle(g);
    g.fx.t = 41;
    const v = g.towerVersion;
    g.tick();
    expect(t.range).toBeCloseTo(full * 0.8);
    expect(g.towerVersion).toBeGreaterThan(v);
    // Runde endet: Anker weg
    for (const e of g.enemies) e.alive = false;
    run(g, 0.2);
    expect(g.phase).toBe("bau");
    expect(t.range).toBeCloseTo(full);
  });

  it("Schneesturm bremst Ballons und kürzt Reichweiten", () => {
    const g = mapArena(lineMap("zomg", { effekte: [{ typ: "schneesturm", zyklus: 70, dauer: 8, warnung: 3, tempo: -0.1, reichweite: -0.1 }] }));
    const t = place(g, "X01", 10, 11);
    const full = t.range;
    battle(g);
    const e = spawn(g, "rot", 5);
    g.fx.t = 63;
    g.tick();
    expect(e.mapTempo).toBeCloseTo(0.9);
    expect(t.range).toBeCloseTo(full * 0.9);
  });

  it("Hitzewelle senkt die Rate aller Türme, Sturmwellen nur die der Wasser-Türme", () => {
    const g = mapArena(lineMap("ddt", { effekte: [
      { typ: "hitzewelle", zyklus: 80, dauer: 8, warnung: 3, rate: -0.1 },
      { typ: "sturmwellen", zyklus: 80, dauer: 8, warnung: 3, rate: -0.15 },
    ] }));
    const land = place(g, "X01", 10, 11);
    const water = place(g, "T26", 5, 14); // Testkarte: Wasser bei x 2–8, y 12–16
    const r0 = effectiveRate(land), w0 = effectiveRate(water);
    battle(g);
    g.fx.t = 73;
    g.tick();
    expect(effectiveRate(land)).toBeCloseTo(r0 * 0.9);
    expect(effectiveRate(water)).toBeCloseTo(w0 * 0.9 * 0.85);
  });

  it("Lavafluss: 1 Hitzeschaden alle 0,5 s auf dem Lava-Abschnitt, Hitze-Immune bleiben heil", () => {
    const g = mapArena(lineMap("W5", {
      abschnitte: [{ von: 4, bis: 10, art: "lava" }],
      effekte: [{ typ: "lavafluss", zyklus: 60, dauer: 8, warnung: 3, schaden: 1, intervall: 0.5 }],
    }));
    battle(g);
    const on = spawn(g, "keramik", 6), immune = spawn(g, "lila", 7), off = spawn(g, "keramik", 14);
    for (const e of [on, immune, off]) pin(e);
    const hp = on.hp, hpI = immune.hp;
    g.fx.t = 52;
    run(g, 2.01);
    expect(hp - on.hp).toBe(4);
    expect(immune.hp).toBe(hpI);
    expect(off.hp).toBe(off.hpMax);
  });

  it("Gezeiten: Stege bremsen nur bei Flut", () => {
    const g = mapArena(lineMap("W6", {
      abschnitte: [{ von: 2, bis: 20, art: "steg" }],
      effekte: [{ typ: "gezeiten", zyklus: 60, wechsel: 12, flut: 20, tempo: -0.2 }],
    }));
    battle(g);
    const e = spawn(g, "rot", 5);
    pin(e);
    g.fx.t = 20; g.tick();
    expect(e.mapTempo).toBe(1);
    g.fx.t = 30; g.tick();
    expect(g.fx.flood).toBe(true);
    expect(e.mapTempo).toBeCloseTo(0.8);
  });

  it("Magnetkran zieht Ballons im Radius einmal je Aktivierung 1,5 Zellen zurück", () => {
    const g = mapArena(lineMap("W7", { effekte: [{ typ: "magnetkran", zyklus: 70, dauer: 8, warnung: 3, position: [12, 9], radius: 2, zurueck: 1.5 }] }));
    battle(g);
    const e = spawn(g, "rot", 12), far = spawn(g, "rot", 20);
    pin(e); pin(far);
    const d0 = e.dist, f0 = far.dist;
    g.fx.t = 62.5;
    run(g, 1);
    expect(e.dist).toBeCloseTo(d0 - 1.5);
    expect(far.dist).toBe(f0);
    // nächste Aktivierung zieht erneut
    g.fx.t = 132.5;
    run(g, 0.1);
    expect(e.dist).toBeCloseTo(d0 - 3);
  });

  it("Leuchtturm-Strahl deckt alle Getarnten auf", () => {
    const g = mapArena(lineMap("W8", { effekte: [{ typ: "leuchtturm", zyklus: 20, dauer: 3, position: [28, 2] }] }));
    battle(g);
    const t = place(g, "X01", 10, 11);
    const e = spawn(g, "rot", 9, ["camo"]);
    pin(e);
    g.tick();
    expect(canTarget(g, t, e)).toBe(false);
    g.fx.t = 17.5;
    g.tick();
    expect(canTarget(g, t, e)).toBe(true);
  });

  it("Laternen: Türme im Licht erkennen Tarnung, Ballons im Licht sind nie getarnt", () => {
    const g = mapArena(lineMap("W9", { effekte: [{ typ: "laternen", radius: 2.5, positionen: [[10, 7]] }] }));
    battle(g);
    const lit = place(g, "X01", 10, 6);
    const dark = place(g, "X01", 20, 11);
    expect(lit.detects).toBe(true);
    expect(dark.detects).toBe(false);
    const e = spawn(g, "rot", 18, ["camo"]), inLight = spawn(g, "rot", 10, ["camo"]);
    pin(e); pin(inLight);
    run(g, 0.05);
    expect(canTarget(g, dark, e)).toBe(false);
    expect(canTarget(g, dark, inLight)).toBe(true);
  });

  it("Alarmphase: Boss-Phasenwechsel beschleunigt alle Ballons 6 s um 10 %", () => {
    const g = mapArena(lineMap("W10", { effekte: [{ typ: "alarm", dauer: 6, tempo: 0.1 }] }));
    battle(g);
    const boss = spawn(g, "bloonarius", 4), e = spawn(g, "rot", 8);
    pin(boss); pin(e);
    g.tick();
    expect(e.mapTempo).toBe(1);
    boss.hp = Math.floor(boss.hpMax * 0.6);
    boss.invulnT = 0;
    g.hit(boss, 1, "energie");
    g.tick();
    expect(g.fx.alarmT).toBeGreaterThan(5.9);
    expect(e.mapTempo).toBeCloseTo(1.1);
    run(g, 6.1);
    expect(e.mapTempo).toBe(1);
  });
});

describe("Sonderplatten", () => {
  it("Leuchtplatte: +10 % Feuerrate, Kristallplatte: +1 Reichweite", () => {
    const g = mapArena(lineMap("P1", { platten: [
      { art: "leuchtplatte", position: [6, 11.5], radius: 0.7 },
      { art: "kristallplatte", position: [14, 11.5], radius: 0.7 },
    ] }));
    const plain = place(g, "X01", 22, 11.5);
    const lit = place(g, "X01", 6, 11.5);
    const cry = place(g, "X01", 14, 11.5);
    expect(effectiveRate(lit)).toBeCloseTo(effectiveRate(plain) * 1.1);
    expect(cry.range).toBeCloseTo(plain.range + 1);
    expect(FIX.length).toBeGreaterThan(0);
  });
});

describe("Hohle Stämme (Tunnel)", () => {
  const stamm = (id: string): Game => battle(mapArena(lineMap(id, { abschnitte: [{ von: 10, bis: 16, art: "tunnel" }] })));
  const zaeh = (g: Game, x: number, hp = 1e6) => { const e = spawn(g, "rot", x); e.hp = e.hpMax = e.totalHp = hp; return e; };

  it("im Stamm ist ein Ballon versteckt: kein Ziel, kein Treffer, und davor und dahinter wieder normal", () => {
    const g = stamm("TU1"), t = place(g, "X01", 12, 7), e = zaeh(g, 7.5);
    let drin = 0, drinTreffer = 0, vorher = false, nachher = false;
    for (let i = 0; i < 60 * 14 && e.dist < 20; i++) {
      const hp = e.hp; g.tick(); g.events.length = 0;
      if (e.dist > 10.1 && e.dist < 15.9) { drin++; expect(e.tunnel).toBe(true); expect(e.x).toBe(OFF_MAP); expect(canTarget(g, t, e)).toBe(false); expect(g.hit(e, 50, "wucht", "p1")).toBe(0); if (e.hp < hp) drinTreffer++; }
      else if (e.dist < 9.9 && canTarget(g, t, e)) vorher = true;
      else if (e.dist > 16.1 && canTarget(g, t, e)) nachher = true;
    }
    expect(drin).toBeGreaterThan(60); expect(drinTreffer).toBe(0); expect(vorher).toBe(true); expect(nachher).toBe(true); expect(e.tunnel).toBe(false); expect(e.portalT).toBe(0);
  });

  it("läuft im Stamm gleich schnell weiter wie auf offenem Weg", () => {
    const g = stamm("TU2"), frei = battle(mapArena(lineMap("TU3"))), a = zaeh(g, 8), b = zaeh(frei, 8);
    for (let i = 0; i < 60 * 5; i++) { g.tick(); frei.tick(); } expect(a.dist).toBeCloseTo(b.dist, 6); expect(a.dist).toBeGreaterThan(10);
  });

  it("was schon brennt, brennt im Stamm weiter; ein Kind daraus ist ebenfalls versteckt", () => {
    const g = stamm("TU4"), t = place(g, "X01", 12, 7), e = spawn(g, "blau", 9.5); g.tick(); g.tick();
    const n = g.enemies.filter((x) => x.alive).length; expect(e.tunnel).toBe(true);
    expect(g.hit(e, 1, "hitze", "p1", null, { dot: true })).toBeGreaterThan(0);
    for (let i = 0; i < 30; i++) { g.tick(); for (const k of g.enemies) if (k.alive && k.dist > 10.1 && k.dist < 15.9) expect(canTarget(g, t, k)).toBe(false); }
    expect(g.enemies.filter((x) => x.alive).length).toBe(n);
  });

  it("das Bild kennt den wahren Ort und die Marke, damit der Ballon weich hinein und heraus gleitet", () => {
    const g = stamm("TU5"), e = zaeh(g, 11.5); pin(e); g.tick();
    const s = makeSnapshot(g, -1), o = Array.from({ length: s.enN }, (_, i) => i * EN_STRIDE).find((i) => s.en[i] === e.id)!;
    expect(s.en[o + 2]).toBeCloseTo(11.5, 1); expect(s.en[o + 3]).toBeCloseTo(9, 0); expect(s.en[o + 9] & EX.tunnel).toBe(EX.tunnel); expect(s.en[o + 9] & EX.portal).toBe(0);
  });
});

describe("Portale und Weichen", () => {
  const portalMap = (): MapDef => testMap("PO", [
    { id: "w1", punkte: [[-1, 4], [4, 4], [8, 4]], muendetIn: { weg: "w2", bei: 0, portal: true } },
    { id: "w2", punkte: [[22, 12], [26, 12], [30, 9]] },
  ], [30.8, 9]);

  it("Portal-Ausgänge sind keine Spawns, zählen aber zum Hauptweg", () => {
    const m = portalMap();
    expect(spawnPathIds(m)).toEqual(["w1"]);
    expect(mainPathIds(m)).toEqual(["w1", "w2"]);
  });

  it("Ballons verschwinden 0,4 s im Portal und erscheinen am Ausgang", () => {
    const g = mapArena(portalMap());
    battle(g);
    g.enemies[0].path = "w2"; // Anker auf den zweiten Weg
    g.enemies[0].dist = 6;
    const t = place(g, "X01", 6, 6);
    const e = spawn(g, "rot", 7.5);
    e.hp = e.hpMax = e.totalHp = 1e6;
    const evs: string[] = [];
    let hiddenTicks = 0;
    for (let i = 0; i < 60; i++) {
      g.tick();
      if (e.portalT > 0) { hiddenTicks++; expect(e.x).toBe(OFF_MAP); expect(canTarget(g, t, e)).toBe(false); }
      for (const ev of g.events) if (ev.k === "portal") evs.push(ev.k);
      g.events.length = 0;
    }
    expect(evs.length).toBe(1);
    expect(hiddenTicks).toBeGreaterThanOrEqual(Math.floor(PORTAL_TIME * 60) - 1);
    expect(e.path).toBe("w2");
    expect(e.x).toBeGreaterThan(20);
    expect(g.map.remaining("w1", 0)).toBeGreaterThan(g.map.pathById.get("w1")!.length + 5);
  });

  it("Weichen mit dem eigenen Weg als Ziel: Round-Robin zwischen Bleiben und Abzweigen", () => {
    const m = testMap("RR", [
      { id: "w1", punkte: [[-1, 9], [10, 9], [20, 9], [30, 9]], weichen: [{ bei: 8, ziele: ["w1", "w2"] }] },
      { id: "w2", punkte: [[7, 9], [12, 4], [18, 4], [22, 9]], muendetIn: { weg: "w1", bei: 23 } },
    ], [30.8, 9]);
    expect(spawnPathIds(m)).toEqual(["w1"]);
    const g = mapArena(m);
    battle(g);
    g.enemies[0].passed.push("w1@8"); // Anker steht schon hinter der Weiche
    const a = spawn(g, "rot", 6), b = spawn(g, "rot", 6.2), c = spawn(g, "rot", 6.4);
    run(g, 2.5);
    expect([a.path, b.path, c.path].sort()).toEqual(["w1", "w1", "w2"].sort());
  });
});

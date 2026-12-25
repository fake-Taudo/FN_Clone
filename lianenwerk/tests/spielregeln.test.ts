// Regeln der Spielarten in der Simulation (Liste des Auftraggebers): Runden, Startwerte, erlaubte Affen, Einnahmen, Wege, Rundenablauf.
import { describe, expect, it } from "vitest";
import { ALL_MAPS } from "@sim/maps";
import { Game, type CommandResult } from "@sim/game";
import { MapRuntime } from "@sim/map";
import { umgekehrteKarte } from "@sim/rueckwaerts";
import { captureState, restoreGame } from "@sim/save";
import { matchReport } from "@sim/report";
import { SimHost } from "@sim/host";
import { ENDLOS, SPIELARTEN, partieModus } from "@sim/spielarten";
import { generateRound } from "@sim/waves";
import { kerneForHull } from "@sim/balance";
import type { ModId } from "@sim/balance";
import { bestSpots, content as c, newGame } from "./helpers";

const partie = (artId: string, o: Partial<ConstructorParameters<typeof Game>[1]> = {}) => newGame({ modeId: SPIELARTEN.find((a) => a.id === artId)!.stufe, artId, ...o });
/** Ergebnis eines Befehls mit allen Feldern. */
const erg = (r: CommandResult) => r as { ok: boolean; id?: number; grund?: string };
const baue = (g: Game, tower: string, p = "p1") => { const s = bestSpots(g, tower, 1)[0]; return erg(g.command({ c: "place", p, tower, x: s.x, y: s.y })); };
const lauf = (g: Game, sek: number, bis?: () => boolean) => { for (let i = 0; i < sek * 60 && !bis?.(); i++) { g.tick(); g.events.length = 0; } };
/** Räumt alle Ballons ab, sobald sie da sind. */
const raeume = (g: Game) => { for (const e of g.enemies.slice()) if (e.alive) g.hit(e, 1e6, "stich", "p1"); };

describe("Startwerte", () => {
  it.each([
    ["leicht", 1, 40, 650, 200, 0.85], ["primaer", 1, 40, 650, 200, 0.85], ["luftablassen", 31, 60, 20000, 200, 0.85],
    ["mittel", 1, 60, 650, 150, 1], ["militaer", 1, 60, 650, 150, 1], ["aplatzolypse", 1, 60, 650, 150, 1], ["rueckwaerts", 1, 60, 650, 150, 1],
    ["schwer", 3, 80, 650, 100, 1.08], ["zauber", 3, 80, 650, 100, 1.08], ["doppelhp", 3, 80, 650, 100, 1.08], ["halb", 3, 80, 325, 100, 1.08],
    ["alternativ", 3, 80, 650, 100, 1.08], ["unplatzbar", 6, 100, 650, 1, 1.2], ["schimpansen", 6, 100, 650, 1, 1.08],
  ] as const)("%s: Runde %i bis %i, %i Bananen, %i Leben, Preise × %f", (id, von, bis, geld, leben, preis) => {
    const g = partie(id);
    expect([g.round, g.mode.runden, g.players[0].kerne, g.lives, g.mode.kostenFaktor]).toEqual([von, bis, geld, leben, preis]);
    expect(g.mode.id).toBe(SPIELARTEN.find((a) => a.id === id)!.stufe);
  });
  it("Ballons sind auf Mittel 10 % und auf Schwer weitere 13 % schneller", () => {
    const t = (m: string) => c.mode.get(m)!.tempoFaktor;
    expect(t("mittel") / t("leicht")).toBeCloseTo(1.1, 1);
    expect(t("schwer") / t("mittel")).toBeCloseTo(1.13, 2);
  });
  it("Standard ist genau die Schwierigkeit", () => {
    for (const m of c.modes) { expect(partieModus(c, m.id)).toBe(m); expect(partieModus(c, m.id, m.id)).toBe(m); }
    expect(partieModus(c, "leicht", "schimpansen")).toBe(c.mode.get("leicht"));
  });
  it("Runde 100 endet mit zwei Luftschiffen, ab Runde 40 kommt alle 20 Runden eines", () => {
    const m = partieModus(c, "schwer", "unplatzbar"), g = partie("unplatzbar");
    expect(m.bosse).toEqual([40, 60, 80, 100]);
    expect(m.waechter).toEqual([50, 70, 90]);
    const boss = (r: number) => generateRound(c, { map: g.map.def, mode: m, mapDiff: g.mapDiff, players: 1, runSeed: 1 }, r).spawns.filter((s) => s.kind === "boss").map((s) => s.unit).sort();
    expect(boss(80)).toEqual(["B4"]);
    expect(boss(100)).toEqual(["B3", "B4"]);
  });
});

describe("Erlaubte Affen", () => {
  it.each([["primaer", "T01", "T14"], ["militaer", "T13", "T01"], ["zauber", "T14", "T01"]] as const)("%s: %s ja, %s nein, Helden immer", (id, ja, nein) => {
    const g = partie(id);
    for (const p of g.players) p.kerne = 50000;
    expect(baue(g, ja).ok).toBe(true);
    const r = baue(g, nein);
    expect(r.ok).toBe(false);
    expect(r.grund).toBe("modus");
    expect(baue(g, "T28").ok).toBe(false);
    expect(baue(g, "H01").ok).toBe(true);
  });
});

describe("Einnahmen", () => {
  const platzen = (id: string) => {
    const g = partie(id), vor = g.players[0].kerne;
    const e = g.makeEnemy(c.units.get("R08")!, [], g.map.spawns[0], 4);
    for (let i = 0; i < 12 && g.enemies.some((x) => x.alive); i++) raeume(g);
    expect(e.alive).toBe(false);
    return g.players[0].kerne - vor;
  };
  it("Luftablassen: nichts fürs Platzen, Verkaufen gibt Bananen zurück, keine Plantage", () => {
    expect(platzen("luftablassen")).toBe(0);
    const g = partie("luftablassen", { startBonus: 200 });
    expect(g.players[0].kerne).toBe(20000);
    const r = baue(g, "T01");
    expect(g.command({ c: "sell", p: "p1", id: r.id! }).ok).toBe(true);
    expect(g.players[0].kerne).toBeGreaterThan(19000);
    expect(baue(g, "T28").grund).toBe("modus");
  });
  it("Halbe Bananen: über die Partie halb so viel wie auf Schwer, auch das Tagesgeschenk", () => {
    // Es kommen weniger Ballons, dafür bringt jeder etwas mehr als die Hälfte: Zusammen ist es die Hälfte
    const summe = (art: string) => {
      const g = partie(art), je = (id: string, mods: ModId[]): number => kerneForHull(c, id, mods, g.mode) + (c.enemy.get(id)?.kinder ?? []).reduce((a, k) => a + k.anzahl * je(k.id, mods), 0);
      let n = 0;
      for (let seed = 1; seed <= 6; seed++) for (let r = 3; r <= 40; r++) if (r % 10) for (const s of generateRound(c, { map: g.map.def, mode: g.mode, mapDiff: g.mapDiff, players: 1, runSeed: seed }, r).spawns) n += je(s.unit, s.mods);
      return n * (g.mode.platzFaktor ?? 1);
    };
    expect(summe("halb") / summe("schwer")).toBeGreaterThan(0.45);
    expect(summe("halb") / summe("schwer")).toBeLessThan(0.55);
    expect(partie("halb", { startBonus: 100 }).players[0].kerne).toBe(375);
  });
  it("Schimpansen: Platzen zählt, Plantage, Verkaufen und Startgeschenk nicht", () => {
    expect(platzen("schimpansen")).toBeGreaterThan(0);
    const g = partie("schimpansen", { startBonus: 300 });
    expect(g.players[0].kerne).toBe(650);
    const r = baue(g, "T01");
    expect(erg(g.command({ c: "sell", p: "p1", id: r.id! })).grund).toBe("modus");
    expect(baue(g, "T28").grund).toBe("modus");
  });
  it("Koop-Luftablassen: Startbananen geteilt, Senden gesperrt", () => {
    const g = partie("luftablassen", { players: [{ id: "p1", name: "A", farbe: "#fff" }, { id: "p2", name: "B", farbe: "#000" }] });
    expect(g.players.map((p) => p.kerne)).toEqual([10000, 10000]);
    expect(erg(g.command({ c: "transfer", p: "p1", to: "p2", n: 5 })).grund).toBe("modus");
  });
});

describe("Leben", () => {
  it("Unplatzbar und Schimpansen: ein Durchbruch beendet die Partie, heilen geht nicht", () => {
    for (const id of ["unplatzbar", "schimpansen"]) {
      const g = partie(id);
      expect(g.heal(50)).toBe(0);
      g.command({ c: "start", p: "p1" });
      lauf(g, 200, () => g.phase === "niederlage");
      expect(g.phase, id).toBe("niederlage");
    }
  });
});

describe("Doppel-HP-Zeppeline", () => {
  it("Zeppeline und Luftschiffe halten doppelt so viel aus, Ballons nicht", () => {
    const a = partie("schwer"), b = partie("doppelhp");
    for (const u of c.unitList) {
      const f = b.hullHp(u) / a.hullHp(u);
      if (u.kind === "rostling") expect(f, u.id).toBe(1); else expect(Math.abs(b.hullHp(u) - 2 * a.hullHp(u)), u.id).toBeLessThanOrEqual(1);
    }
  });
});

describe("Runden", () => {
  const runde = (id: string, r: number, seed = 5) => { const g = partie(id, { runSeed: seed }); return generateRound(c, { map: g.map.def, mode: g.mode, mapDiff: g.mapDiff, players: 1, runSeed: seed }, r); };
  it("Alternative Ballonrunden: immune und getarnte Ballons kommen viel früher", () => {
    const erste = (id: string, pass: (s: { unit: string; mods: string[] }) => boolean) => { for (let r = 3; r <= 80; r++) for (let s = 1; s <= 6; s++) if (runde(id, r, s).spawns.some(pass)) return r; return 99; };
    // R14 Schlackeballon ist das Gegenstück zum Blei-Ballon: sonst frühestens in Runde 24
    expect(erste("alternativ", (s) => s.unit === "R14")).toBeLessThanOrEqual(12);
    expect(erste("schwer", (s) => s.unit === "R14")).toBeGreaterThanOrEqual(24);
    expect(erste("alternativ", (s) => s.mods.includes("getarnt"))).toBeLessThan(erste("schwer", (s) => s.mods.includes("getarnt")));
  }, 20000);
  it("Rückwärts: Reihenfolge jeder Runde umgedreht", () => {
    const g = partie("rueckwaerts"), ctx = { map: g.map.def, mode: g.mode, mapDiff: g.mapDiff, players: 1, runSeed: 9 };
    const vor = generateRound(c, { ...ctx, mode: { ...g.mode, umgekehrt: false } }, 17).spawns, zurueck = generateRound(c, ctx, 17).spawns;
    expect(zurueck.map((s) => s.unit)).toEqual(vor.map((s) => s.unit).reverse());
    expect(zurueck[0].t).toBeCloseTo(0, 6);
  });
  it("Aplatzolypse: nächste Runde beginnt, sobald alle Ballons da sind; gewonnen ist erst mit leerem Feld", () => {
    const h = new SimHost(c, { mapId: "M01", modeId: "mittel", artId: "aplatzolypse", runSeed: 3, players: [{ id: "p1", name: "A", farbe: "#fff" }] }), g = h.game;
    g.command({ c: "start", p: "p1" });
    const n = g.plan!.spawns.length, zeit = g.plan!.duration;
    let t = 0;
    while (g.round === 1 && t++ < 60 * 120) { g.tick(); g.events.length = 0; }
    expect(t / 60).toBeLessThan(zeit + 0.1);
    expect(g.phase).toBe("kampf");
    expect(g.enemies.length).toBeGreaterThan(0);
    expect(g.enemies.length).toBeLessThanOrEqual(n + 5);
    // Spielstand: Beginn der laufenden Runde
    const s = h.stand()!;
    expect(s.round).toBe(2);
    const neu = restoreGame(c, JSON.parse(JSON.stringify(s)));
    expect([neu.phase, neu.round, neu.mode.ohnePause]).toEqual(["bau", 2, true]);
    // bis zum Ende: Feld in jedem Tick leeren
    g.lives = 1e6;
    for (let i = 0; i < 60 * 3600 && g.phase === "kampf"; i++) { g.tick(); raeume(g); g.events.length = 0; }
    expect(g.phase).toBe("sieg");
    expect(g.stats.lebenProRunde.length).toBe(60);
  }, 60000);
});

describe("Rückwärts auf jeder Karte", () => {
  it.each(ALL_MAPS.map((m) => [m.id, m] as const))("%s: ohne Sprung vom Eingang zum Herzbaum", (_, def) => {
    const g = newGame({ mapId: def.id }), letzte = new Map<number, [number, number]>();
    g.command({ c: "start", p: "p1" });
    g.lives = 1e6;
    g.plan!.spawns.length = 0;
    for (let i = 0; i < 16; i++) g.plan!.spawns.push({ t: i * 0.2, unit: "R08", kind: "rostling", mods: [], path: g.map.spawns[i % g.map.spawns.length] });
    let sprung = 0;
    for (let i = 0; i < 60 * 150 && g.phase === "kampf"; i++) {
      g.tick(); g.events.length = 0;
      for (const e of g.enemies) { const v = letzte.get(e.id); if (v && e.x > -100 && v[0] > -100) sprung = Math.max(sprung, Math.hypot(e.x - v[0], e.y - v[1])); letzte.set(e.id, [e.x, e.y]); }
    }
    expect(sprung).toBeLessThan(0.45);
  });
  it.each(ALL_MAPS.map((m) => [m.id, m] as const))("%s: alle Wege führen vom Herzbaum zu einem Eingang", (_, def) => {
    const u = umgekehrteKarte(def), rt = new MapRuntime(u), vor = new MapRuntime(def);
    for (const p of vor.paths) expect(rt.pathById.get(p.id)!.length).toBeCloseTo(p.length, 1);
    // Start: am Herzbaum
    for (const id of rt.spawns) { const o = [0, 0, 0]; rt.pathById.get(id)!.sample(0, o); expect(Math.hypot(o[0] - def.herzbaum[0], o[1] - def.herzbaum[1]), id).toBeLessThan(1.2); }
    // Ballons laufen lassen, jeder Weg wird benutzt und jeder endet am Kartenrand
    const g = newGame({ mapId: def.id, modeId: "mittel", artId: "rueckwaerts" });
    g.lives = 1e6;
    const wege = new Set<string>(), ziele: [number, number][] = [];
    g.command({ c: "start", p: "p1" });
    g.plan!.spawns.length = 0;
    for (let i = 0; i < 24; i++) g.plan!.spawns.push({ t: i * 0.2, unit: "R08", kind: "rostling", mods: [], path: rt.spawns[i % rt.spawns.length] });
    let sprung = 0;
    const letzte = new Map<number, [number, number]>();
    for (let i = 0; i < 60 * 150 && g.phase === "kampf"; i++) {
      g.tick();
      for (const ev of g.events) if (ev.k === "leak") ziele.push(letzte.get(ev.id)!);
      g.events.length = 0;
      for (const e of g.enemies) {
        wege.add(e.path);
        const v = letzte.get(e.id);
        if (v && e.x > -100 && v[0] > -100 && e.portalT <= 0) sprung = Math.max(sprung, Math.hypot(e.x - v[0], e.y - v[1]));
        letzte.set(e.id, [e.x, e.y]);
      }
    }
    expect([...wege].sort()).toEqual(def.wege.map((w) => w.id).sort());
    expect(ziele.length).toBe(24);
    // Kein Sprung an Weichen und Mündungen (Tempo 3,3 Zellen/s = 0,06 je Tick)
    expect(sprung).toBeLessThan(0.45);
    const start = vor.spawns.map((id) => { const o = [0, 0, 0]; vor.pathById.get(id)!.sample(0, o); return o; });
    for (const [x, y] of ziele) expect(Math.min(...start.map((s) => Math.hypot(s[0] - x, s[1] - y)))).toBeLessThan(0.5);
    for (const s of start) expect(Math.min(...ziele.map(([x, y]) => Math.hypot(s[0] - x, s[1] - y)))).toBeLessThan(0.5);
  }, 20000);
});

describe("Sandkasten", () => {
  it("Bananen und Leben gehen nicht aus, Ballons auf Knopfdruck, keine Helden-XP", () => {
    const g = partie("sandkastenLeicht");
    const held = baue(g, "H01");
    baue(g, "T01");
    expect(g.players[0].kerne).toBe(ENDLOS);
    expect(g.command({ c: "sandkasten", p: "p1", op: "ballon", unit: "R05", n: 10, mods: ["getarnt"] }).ok).toBe(true);
    expect(g.phase).toBe("kampf");
    lauf(g, 6);
    expect(g.enemies.length + g.stats.durchbrueche).toBeGreaterThan(0);
    expect(g.command({ c: "sandkasten", p: "p1", op: "ballon", unit: "B1" }).ok).toBe(true);
    lauf(g, 3);
    expect(g.enemies.some((e) => e.def.id === "B1")).toBe(true);
    expect(g.command({ c: "sandkasten", p: "p1", op: "runde", n: 30 }).ok).toBe(false);
    g.command({ c: "sandkasten", p: "p1", op: "leeren" });
    lauf(g, 1);
    expect([g.phase, g.round, g.lives]).toEqual(["bau", 1, ENDLOS]);
    expect(g.command({ c: "sandkasten", p: "p1", op: "runde", n: 30 }).ok).toBe(true);
    g.command({ c: "start", p: "p1" });
    lauf(g, 2);
    g.command({ c: "sandkasten", p: "p1", op: "leeren" });
    lauf(g, 1);
    expect([g.phase, g.round]).toEqual(["bau", 31]);
    expect(g.towerById(held.id!)!.heldXp).toBe(0);
  });
  it("Durchbrüche kosten nichts, es gibt keinen Sieg, der Stand lässt sich laden", () => {
    const g = partie("sandkastenSchwer");
    g.command({ c: "sandkasten", p: "p1", op: "runde", n: 100 });
    g.command({ c: "start", p: "p1" });
    g.command({ c: "sandkasten", p: "p1", op: "leeren" });
    lauf(g, 1);
    expect([g.phase, g.round]).toEqual(["bau", 100]);
    const n = restoreGame(c, JSON.parse(JSON.stringify(captureState(g))));
    expect([n.lives, n.mode.art]).toEqual([ENDLOS, "sandkastenSchwer"]);
  });
  it("nur im Sandkasten", () => { expect(partie("mittel").command({ c: "sandkasten", p: "p1", op: "ballon", unit: "R01" }).ok).toBe(false); });
});

describe("Freispiel und Spielstand", () => {
  it("nach dem Sieg geht es ohne letzte Runde weiter", () => {
    const g = partie("leicht");
    expect(g.command({ c: "freispiel", p: "p1" }).ok).toBe(false);
    g.round = 40;
    g.lives = 1e6;
    g.command({ c: "start", p: "p1" });
    for (let i = 0; i < 60 * 300 && g.phase === "kampf"; i++) { g.tick(); raeume(g); g.events.length = 0; }
    expect(g.phase).toBe("sieg");
    expect(matchReport(g).ergebnis).toBe("sieg");
    expect(g.command({ c: "freispiel", p: "p1" }).ok).toBe(true);
    expect([g.phase, g.round]).toEqual(["bau", 41]);
    const s = JSON.parse(JSON.stringify(captureState(g))), n = restoreGame(c, s);
    expect([n.frei, n.round, n.mode.runden]).toEqual([true, 41, 1000]);
    n.command({ c: "start", p: "p1" });
    for (let i = 0; i < 60 * 300 && n.phase === "kampf"; i++) { n.tick(); raeume(n); n.events.length = 0; }
    expect([n.phase, n.round]).toEqual(["bau", 42]);
  });
  it("die Spielart steht im Spielstand; eine unbekannte wird abgelehnt", () => {
    const s = captureState(partie("halb"))!;
    expect(s.opts.artId).toBe("halb");
    expect(restoreGame(c, structuredClone(s)).mode.platzFaktor).toBe(0.8);
    expect(() => restoreGame(c, { ...structuredClone(s), opts: { ...s.opts, artId: "gibtsnicht" } })).toThrow();
    expect(captureState(partie("schwer"))!.opts.artId).toBeUndefined();
  });
});

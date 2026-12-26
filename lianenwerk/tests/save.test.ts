// Solo-Spielstand (16.2) und Partiebericht (16.3): Speichern nur in der Bauphase, Fortsetzen ergibt dieselbe Runde.
import { describe, expect, it } from "vitest";
import { matchReport } from "@sim/report";
import { SAVE_VERSION, SaveError, captureState, migrateSave, passeKarteAn, restoreGame, type SaveState } from "@sim/save";
import { leaksPerRound } from "@sim/stats";
import { content, goodSpots, newGame, runRound } from "./helpers";

/** Baut eine kleine Verteidigung mit Minen, Upgrades und weggeräumtem Hindernis und spielt einige Runden. */
function midGame(map = "M01", rounds = 6) {
  const g = newGame({ mapId: map, runSeed: 777 });
  g.players[0].kerne = 6000;
  for (const s of goodSpots(g, "T01", 3)) g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
  const mines = goodSpots(g, "T12", 1)[0];
  const r = g.command({ c: "place", p: "p1", tower: "T12", x: mines.x, y: mines.y });
  expect(r.ok).toBe(true);
  g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "A" });
  g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "A" });
  g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "A" });
  // Langlebige Nägel: Ihre Haufen bleiben über das Rundenende hinaus liegen
  for (let i = 0; i < 3; i++) expect(g.command({ c: "upgrade", p: "p1", id: g.towers[3].id, path: "C" }).ok).toBe(true);
  g.command({ c: "target", p: "p1", id: g.towers[1].id, mode: "staerkster" });
  const o = g.map.def.hindernisse[0];
  g.command({ c: "clear", p: "p1", obstacle: o.id });
  for (let i = 0; i < rounds; i++) runRound(g);
  for (let i = 0; i < 120; i++) g.tick(); // Bauphase: Geschosse landen, Hindernis ist weg
  return g;
}

function outcome(g: ReturnType<typeof newGame>) {
  return { round: g.round, phase: g.phase, lives: g.lives, kerne: g.players[0].kerne, huellen: g.stats.huellen, getoetet: g.stats.getoetet, leaks: g.stats.leaks };
}

describe("Spielstände von vor den neuen Türmen (Version 2)", () => {
  const alt = (): SaveState => {
    const g = newGame({ mapId: "M01", runSeed: 5 });
    g.players[0].kerne = 9000;
    const [a, b] = goodSpots(g, "T01", 2);
    g.command({ c: "place", p: "p1", tower: "T01", x: a.x, y: a.y });
    g.command({ c: "place", p: "p1", tower: "T28", x: b.x, y: b.y });
    expect(goodSpots(g, "H02", 8).some((c) => g.command({ c: "place", p: "p1", tower: "H02", x: c.x, y: c.y }).ok)).toBe(true);
    const s = JSON.parse(JSON.stringify(captureState(g))) as SaveState;
    s.schemaVersion = 2;
    s.towers.find((t) => t.typ === "T01")!.typ = "T24"; // gibt es nicht mehr
    s.towers.find((t) => t.typ === "T28")!.farm!.sack = 120;
    s.pickups = [{ id: 1, tower: s.towers.find((t) => t.typ === "T28")!.id, x: 3, y: 3, wert: 20, kiste: false, alter: 10, haltbar: 900, abholT: -1 }];
    return s;
  };
  it("geben Türme, Säcke und liegende Bananen zurück und lassen den Helden stehen", () => {
    const s = alt(), wert = s.towers.filter((t) => t.typ !== "H02").reduce((n, t) => n + t.invested, 0) + 140;
    const g = restoreGame(content, s);
    expect(g.towers.map((t) => t.def.id)).toEqual(["H02"]);
    expect(g.pickups).toHaveLength(0);
    expect(g.players[0].kerne).toBe(s.players[0].kerne + wert);
    expect(migrateSave(s).erstattet).toBe(wert);
  });
  it("werden nur einmal erstattet", () => {
    const neu = JSON.parse(JSON.stringify(captureState(restoreGame(content, alt())))) as SaveState;
    expect(neu.erstattet).toBeUndefined();
    expect(migrateSave(neu)).toEqual(neu);
  });
});

describe("Spielstände von Karten, deren Wege sich geändert haben", () => {
  it("behalten Runde, Leben und Helden-XP, geben die Türme zum vollen Wert zurück und räumen Minen und Hindernisse ab", () => {
    const g = midGame("M01", 3), s = JSON.parse(JSON.stringify(captureState(g))) as SaveState;
    expect(s.karte).toBe(g.map.def.fassung);
    delete s.karte; // Stand von der ersten Fassung der Karte
    const wert = s.towers.reduce((n, t) => n + t.invested, 0), r = restoreGame(content, s);
    expect(wert).toBeGreaterThan(500);
    expect([r.round, r.lives, r.towers.length, r.removed.size, r.zones.filter((z) => z.mine).length]).toEqual([g.round, g.lives, 0, 0, 0]);
    expect(r.players[0].kerne).toBe(s.players[0].kerne + wert);
    const p = passeKarteAn(s, g.map.def.fassung!);
    expect([p.erstattet, p.neueKarte]).toEqual([wert, true]);
    // nur einmal: Der nächste Stand passt zur Karte
    const neu = JSON.parse(JSON.stringify(captureState(r))) as SaveState;
    expect(neu.neueKarte).toBeUndefined();
    expect(passeKarteAn(neu, g.map.def.fassung!)).toBe(neu);
    for (let i = 0; i < 2; i++) runRound(r);
    expect(r.round).toBe(g.round + 2);
  });
  it("Karten ohne neue Fassung bleiben unberührt", () => {
    const def = content.map.get("M13")!, fassung = def.fassung;
    delete def.fassung; // alle Karten haben inzwischen eine zweite Fassung, hier zählt der Weg ohne Angabe
    try {
      const s = JSON.parse(JSON.stringify(captureState(midGame("M13", 1)))) as SaveState;
      expect(s.karte).toBeUndefined();
      expect(s.towers.length).toBeGreaterThan(0);
      expect(restoreGame(content, s).towers).toHaveLength(s.towers.length);
    } finally { def.fassung = fassung; }
  });
  it("passt die Fassung, bleiben die Türme stehen", () => {
    const s = JSON.parse(JSON.stringify(captureState(midGame("M16", 1)))) as SaveState;
    expect(s.karte).toBe(2);
    expect(restoreGame(content, s).towers).toHaveLength(s.towers.length);
  });
});

describe("Spielstand (16.2)", () => {
  it("gibt es nur in der Bauphase", () => {
    const g = newGame();
    expect(captureState(g)).not.toBeNull();
    g.command({ c: "start", p: "p1" });
    g.tick();
    expect(captureState(g)).toBeNull();
  });

  it("enthält Seed, Karte, Modus, Runde, Kerne, Leben, Türme, Minen, Hindernisse und Statistik und übersteht JSON", () => {
    const g = midGame();
    const s = JSON.parse(JSON.stringify(captureState(g))) as SaveState;
    expect(s.schemaVersion).toBe(SAVE_VERSION);
    expect(s.opts).toMatchObject({ mapId: "M01", modeId: "mittel", runSeed: 777 });
    expect(s.round).toBe(7);
    expect(s.towers).toHaveLength(4);
    expect(s.towers[0].levels).toEqual([3, 0, 0]);
    expect(s.towers[1].target).toBe("staerkster");
    expect(s.removed).toContain(g.map.def.hindernisse[0].id);
    expect(s.mines.length).toBeGreaterThan(0);
    expect(s.stats.huellen).toBeGreaterThan(0);
    const r = restoreGame(content, s);
    expect(r.round).toBe(7);
    expect(r.lives).toBe(g.lives);
    expect(r.players[0].kerne).toBe(g.players[0].kerne);
    expect(r.towers.map((t) => [t.id, t.def.id, t.levels.A, t.target])).toEqual(g.towers.map((t) => [t.id, t.def.id, t.levels.A, t.target]));
    expect(r.removed.has(g.map.def.hindernisse[0].id)).toBe(true);
    expect(r.zones.filter((z) => z.alive && z.mine).length).toBe(s.mines.length);
    // neue Türme bekommen neue IDs
    const spot = goodSpots(r, "T02", 1)[0];
    const placed = r.command({ c: "place", p: "p1", tower: "T02", x: spot.x, y: spot.y });
    expect(placed.ok && placed.id).toBeGreaterThan(Math.max(...g.towers.map((t) => t.id)));
  });

  it("Fortsetzen spielt die nächsten Runden genau wie die ursprüngliche Partie", () => {
    for (const map of ["M01", "M13"]) {
      const g = midGame(map, 5);
      const r = restoreGame(content, JSON.parse(JSON.stringify(captureState(g))) as SaveState);
      for (let i = 0; i < 4; i++) { runRound(g); runRound(r); }
      expect(outcome(r)).toEqual(outcome(g));
    }
  });

  it("lehnt kaputte oder manipulierte Stände ab", () => {
    const s = captureState(midGame("M01", 1))!;
    const bad = (f: (x: SaveState) => void) => { const c = structuredClone(s); f(c); return () => restoreGame(content, c); };
    expect(bad((x) => { x.opts.mapId = "M99"; })).toThrow(SaveError);
    expect(bad((x) => { x.towers[0].levels = [3, 3, 0]; })).toThrow(SaveError);
    expect(bad((x) => { x.towers[0].typ = "T99"; })).toThrow(SaveError);
    expect(bad((x) => { x.round = 0; })).toThrow(SaveError);
    expect(bad((x) => { x.schemaVersion = SAVE_VERSION + 1; })).toThrow(SaveError);
  });
});

describe("Partiebericht (16.3)", () => {
  it("zählt Bauten, Upgrades, Verkäufe, Fähigkeiten, Hindernisse, Begegnungen und Durchbrüche je Runde", () => {
    const g = midGame("M01", 3);
    const sold = g.towers[2];
    g.command({ c: "sell", p: "p1", id: sold.id });
    const rep = matchReport(g);
    expect(rep.ergebnis).toBe("laufend");
    expect(rep.geschafft).toBe(3);
    expect(rep.stats.gebaut).toEqual({ T01: 3, T12: 1 });
    expect(rep.stats.upgrades).toBe(6);
    expect(rep.stats.verkauft).toBe(1);
    expect(rep.stats.hindernisse).toBe(1);
    expect(rep.tuerme).toHaveLength(4);
    expect(rep.tuerme.find((t) => t.id === sold.id)?.verkauft).toBe(true);
    expect(Object.keys(rep.stats.begegnet)).toContain("rot");
    expect(rep.stats.lebenProRunde).toHaveLength(3);
    // Durchbrüche: ohne Türme verliert man Leben, je Runde und Typ verbucht
    const h = newGame({ runSeed: 3 });
    for (let i = 0; i < 4; i++) runRound(h);
    const per = leaksPerRound(h.stats, 4);
    expect(per.reduce((a, b) => a + b, 0)).toBe(h.stats.durchbrueche);
    expect(per[0]).toBeGreaterThan(0);
    expect(h.stats.leaks.every((l) => content.enemy.has(l.unit))).toBe(true);
  });

  it("Entwicklermenü: nur mit debug, Kerne, Runde überspringen, Boss sofort, Boss-Zeit", () => {
    const g = newGame();
    expect(g.command({ c: "debug", p: "p1", op: "kerne", n: 500 }).ok).toBe(false);
    const d = newGame({ debug: true });
    const k = d.players[0].kerne;
    expect(d.command({ c: "debug", p: "p1", op: "kerne", n: 500 }).ok).toBe(true);
    expect(d.players[0].kerne).toBe(k + 500);
    d.command({ c: "debug", p: "p1", op: "runde" });
    expect(d.round).toBe(2);
    d.command({ c: "start", p: "p1" });
    for (let i = 0; i < 30; i++) d.tick();
    d.command({ c: "debug", p: "p1", op: "runde" });
    for (let i = 0; i < 3; i++) d.tick();
    expect(d.round).toBe(3);
    expect(d.phase).toBe("bau");
    d.command({ c: "debug", p: "p1", op: "boss", n: 1 });
    expect(d.phase).toBe("kampf");
    const boss = d.enemies.find((e) => e.def.id === "bloonarius")!;
    expect(boss).toBeTruthy();
    for (let i = 0; i < 90; i++) d.tick();
    for (let i = 0; i < 9 && boss.alive; i++) { boss.invulnT = 0; d.deal(boss, boss.hp, "wucht", { owner: "p1", tower: null, stats: null }); }
    expect(d.stats.bossZeiten[0]).toMatchObject({ unit: "bloonarius", runde: 3 });
    expect(d.stats.bossZeiten[0].sek).toBeGreaterThan(1);
  });
});

describe("Ablage der Spielstände (16.1)", async () => {
  const { MemoryKV, Store, exportAll, importAll } = await import("../packages/client/src/store/storage");
  const { deleteSave, listSaves, readSave, writeSave } = await import("../packages/client/src/store/saves");
  const { knownVersion } = await import("../packages/client/src/store/known");
  const { PROFILE_VERSION } = await import("../packages/client/src/store/profile");

  it("einer je Karte und Modus, neuester zuerst, Export/Import inklusive", () => {
    const store = new Store(new MemoryKV());
    const a = captureState(newGame({ mapId: "M01" }))!;
    const b = captureState(newGame({ mapId: "M02", modeId: "leicht" }))!;
    writeSave(store, a, 61, new Date("2026-12-16T10:00:00Z"));
    writeSave(store, b, 5, new Date("2026-12-16T11:00:00Z"));
    writeSave(store, { ...a, round: 4 }, 90, new Date("2026-12-16T09:00:00Z")); // überschreibt M01/mittel
    const list = listSaves(store);
    expect(list.map((s) => `${s.karte}:${s.modus}:${s.runde}`)).toEqual(["M02:leicht:1", "M01:mittel:4"]);
    expect(readSave(store, "M01", "mittel")?.dauer).toBe(90);
    expect(readSave(store, "M01", "schwer")).toBeNull();
    const other = new Store(new MemoryKV());
    expect(importAll(other, JSON.stringify(exportAll(store)), knownVersion)).toEqual({ ok: true, anzahl: 2 });
    expect(knownVersion("profil")).toBe(PROFILE_VERSION);
    expect(knownVersion("spielstand:M99x:mittel")).toBeNull();
    deleteSave(store, "M02", "leicht");
    expect(listSaves(store)).toHaveLength(1);
    store.write("spielstand:M03:mittel", { schemaVersion: SAVE_VERSION + 1, karte: "M03", modus: "mittel" });
    expect(listSaves(store)).toHaveLength(1);
  });
});

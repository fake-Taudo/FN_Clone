// Bananenplantage (Teil 3, Kapitel 5 und 8.4–8.5): Gutschrift im Koop, Weg durchs Netz, Prüfung am Server
// und Speichern samt Umzug alter Spielstände.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { rundenBonus } from "@sim/balance";
import { Game, type GameOptions } from "@sim/game";
import { SnapDecoder, SnapEncoder, writeKeyframe } from "@sim/net/snapcodec";
import { SAVE_VERSION, captureState, restoreGame, type SaveState } from "@sim/save";
import { makeSnapshot } from "@sim/snapshot";
import type { PathId } from "@sim/types";
import { validCommand } from "../packages/server/src/validate";
import { arena, fixtureContent, run } from "./fixtures";
import { content as echt } from "./helpers";
import { Bot, testServer } from "./netbot";
import { baue, beenden, kampf } from "./plantageHelfer";

// Regeln mit den Startwerten des Auftrags (wie die übrigen Mechanik-Tests), unabhängig vom Balancing
const content = fixtureContent();
const newGame = (o: Partial<GameOptions>) => new Game(content, { mapId: "M01", modeId: "mittel", runSeed: 12345, players: [{ id: "p1", name: "Testaffe", farbe: "#2FBF71" }], ...o });

describe("Plantage: Koop (4.3, Kapitel 5)", () => {
  const zwei = [{ id: "p1", name: "Eins", farbe: "#2FBF71" }, { id: "p2", name: "Zwei", farbe: "#3D7BFF" }];

  it("jeder darf einsammeln, gutgeschrieben wird dem Besitzer; „Beute geteilt“ gilt nicht", () => {
    for (const beute of ["verursacher", "geteilt"] as const) {
      const g = arena({ players: zwei, beute });
      baue(g, 8, 4);
      baue(g, 12, 4, { B: 3 });
      kampf(g);
      run(g, 3);
      const [v1, v2] = g.players.map((p) => p.kerne);
      const id = g.pickups[0].id;
      g.command({ c: "collectPickups", p: "p2", ids: [id] });
      g.command({ c: "collectPickups", p: "p1", ids: [id] });
      expect(g.players.map((p) => p.kerne)).toEqual([v1 + 20, v2]);
      const konto = g.towers[1].farm!.sack;
      expect(konto).toBeGreaterThan(0);
      g.command({ c: "collectBankSack", p: "p2", id: g.towers[1].id });
      expect(g.players.map((p) => p.kerne)).toEqual([v1 + 20 + konto, v2]);
    }
  });

  it("herrenlose Plantage: wer tippt, bekommt sie; Bank und Markt teilen unter den Verbundenen", () => {
    const g = arena({ players: zwei });
    const t = baue(g, 8, 4, {}, "p2"), bank = baue(g, 12, 4, { B: 3 }, "p2");
    kampf(g);
    run(g, 3);
    g.freezePlayer("p2");
    expect(t.owner).toBe("");
    const v = g.players[0].kerne;
    g.command({ c: "collectPickups", p: "p1", ids: [g.pickups[0].id] });
    expect(g.players[0].kerne).toBe(v + 20);
    const vorEnde = g.players[0].kerne;
    beenden(g);
    const bonus = g.players[0].kerne - vorEnde, konto = bank.farm!.sack;
    expect(bonus).toBe(rundenBonus(g.c, 1, g.mode)); // der ganze Rundenbonus geht an den, der noch da ist
    expect(konto).toBeGreaterThan(30);
    g.command({ c: "collectBankSack", p: "p1", id: bank.id });
    expect(g.players[0].kerne).toBe(v + 20 + bonus + konto);
  });

  it("Snapshots tragen Bananen, Säcke und Zähler verlustfrei durch den Codec; ohne Plantage kommt kein Byte dazu", () => {
    const g = arena({ players: zwei });
    const bank = baue(g, 8, 4, { B: 3 });
    baue(g, 12, 4, { C: 1 }, "p2");
    baue(g, 16, 4, {}, "p2");
    bank.farm!.sack = 650;
    const enc = new SnapEncoder(fixtureContent()), dec = new SnapDecoder(fixtureContent()), spaet = new SnapDecoder(fixtureContent());
    kampf(g);
    let dabei = false, saecke = 0, bananen = 0;
    const schritt = () => {
      const s = makeSnapshot(g, -1);
      const bytes = enc.encode(s);
      g.events.length = 0;
      dec.apply(bytes);
      if (dabei) spaet.apply(bytes);
      for (const d of dabei ? [dec, spaet] : [dec]) {
        const b = d.build(s.tick)!;
        const nachId = (l: { id: number }[]) => [...l].sort((x, y) => x.id - y.id);
        expect(nachId(b.pickups)).toEqual(nachId(s.pickups));
        expect(b.saecke).toEqual(s.saecke);
      }
      saecke += s.saecke.length; bananen += s.pickups.length;
      if (!dabei && s.pickups.length > 1) { spaet.apply(enc.keyframe()); dabei = true; }
    };
    for (let i = 0; i < 60 * 40; i++) { g.tick(); if (i % 3 === 0) schritt(); if (i === 900) g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "A" }); }
    beenden(g); schritt();
    g.command({ c: "collectBankSack", p: "p1", id: g.towers[0].id }); schritt();
    expect(dabei).toBe(true);
    expect(bananen).toBeGreaterThan(100);
    expect(saecke).toBeGreaterThan(1);
    const farm = [...dec.m.towers.values()].map((t) => t.farm);
    expect(farm[0]).toMatchObject({ bank: 700, sack: 0, grenze: 700, markt: false });

    const leer = arena({ players: zwei });
    leer.command({ c: "place", p: "p1", tower: "T01", x: 8, y: 7 });
    const s = makeSnapshot(leer, -1);
    expect("farm" in s.towers![0]).toBe(false);
    const w = new SnapEncoder(fixtureContent()).encode(s);
    // Kopf: Byte 0 Art, dann Tick (Varint) und Abschnitte; das Bananen-Bit (16) bleibt aus
    let i = 1; while (w[i] & 128) i++;
    expect(w[i + 1] & 16).toBe(0);
  });

  it("Server prüft die Befehle: Listen bis 64 Ids, nur ganze Zahlen", () => {
    expect(validCommand({ c: "collectPickups", ids: [1, 2] })).toEqual({ c: "collectPickups", p: "", ids: [1, 2] });
    expect(validCommand({ c: "collectBankSack", id: 3 })).toEqual({ c: "collectBankSack", p: "", id: 3 });
    for (const bad of [{ ids: "1" }, { ids: [1.5] }, { ids: [null] }, { ids: Array.from({ length: 65 }, (_, i) => i) }, {}]) expect(validCommand({ c: "collectPickups", ...bad })).toBeNull();
    expect(validCommand({ c: "collectBankSack", id: "3" })).toBeNull();
  });
});

describe("Plantage: Koop über echte Verbindungen (8.4)", () => {
  let ts: Awaited<ReturnType<typeof testServer>> | null = null;
  const bots: Bot[] = [];
  afterEach(async () => { for (const b of bots.splice(0)) b.kill(); if (ts) await ts.srv.close(); ts = null; });

  it("Mitspieler sammelt ein → der Besitzer bekommt die Bananen; doppelt getippt zählt einmal; alle sehen dasselbe", async () => {
    ts = await testServer();
    const warte = async (f: () => boolean) => { for (let i = 0; i < 400 && !f(); i++) await ts!.step(); expect(f()).toBe(true); };
    const a = await Bot.connect(ts.srv.port), b = await Bot.connect(ts.srv.port);
    bots.push(a, b);
    a.create("Anna", { mode: "mittel" });
    await warte(() => !!a.code);
    b.join(a.code, "Ben");
    await warte(() => !!b.id && a.room?.players.length === 2);
    a.send({ t: "begin" });
    await warte(() => a.dec.ready && b.dec.ready);
    const g = ts.room(a.code).sim!.game;
    for (const p of g.players) p.kerne = 5000;
    const def = content.tower.get("T28")!;
    let ort: [number, number] | null = null;
    for (let x = 2; x < 30 && !ort; x += 1) for (let y = 2; y < 16 && !ort; y += 1) if (!g.map.checkPlacement(def, x, y, g.towers, g.removed)) ort = [x, y];
    a.cmd({ c: "place", p: "", tower: "T28", x: ort![0], y: ort![1] });
    await warte(() => g.towers.length === 1);
    a.cmd({ c: "upgrade", p: "", id: g.towers[0].id, path: "A" });
    g.lives = 1e6;
    a.cmd({ c: "start", p: "" });
    await warte(() => b.dec.m.pickups.size > 0);
    const [anna, ben] = [g.player(a.id)!, g.player(b.id)!];
    const id = [...b.dec.m.pickups.keys()][0], wert = b.dec.m.pickups.get(id)!.wert;
    expect(g.towers[0].owner).toBe(a.id);
    const vorher = [anna.kerne - g.towers[0].counters.kerne, ben.kerne];
    // beide tippen im selben Moment, Ben sogar doppelt
    b.cmd({ c: "collectPickups", p: "", ids: [id, id] });
    a.cmd({ c: "collectPickups", p: "", ids: [id] });
    b.cmd({ c: "collectPickups", p: "", ids: [id] });
    await warte(() => !g.pickups.some((p) => p.id === id) && !a.dec.m.pickups.has(id) && !b.dec.m.pickups.has(id));
    await ts.step(3);
    expect([...a.results.values(), ...b.results.values()].every((r) => r.ok)).toBe(true);
    expect(g.stats.bananen).toMatchObject({ [a.id]: { geerntet: 1, ertrag: wert } });
    expect(g.stats.bananen![b.id]).toBeUndefined();
    expect(g.towers[0].counters.kerne).toBe(wert);
    expect(vorher[0]).toBeLessThanOrEqual(anna.kerne - wert);
    // ungültige Listen zählen als kaputte Nachricht, die Partie läuft weiter
    b.raw(JSON.stringify({ t: "cmd", s: 900, cmd: { c: "collectPickups", ids: "alle" } }));
    await ts.step(3);
    const ref = Buffer.from(ts.room(a.code).mirrorKey()!);
    for (const x of [a, b]) expect(Buffer.from(writeKeyframe(x.dec.m)).equals(ref)).toBe(true);
  });
});

describe("Plantage: Speichern (Kapitel 5, 8.5)", () => {
  function mitte(): Game {
    const g = newGame({ runSeed: 31 });
    g.players[0].kerne = 60_000;
    const wege: Partial<Record<PathId, number>>[] = [{ B: 3 }, { A: 4 }, { C: 3 }];
    for (let x = 2; x < 30 && wege.length; x += 1) for (let y = 2; y < 16 && wege.length; y += 1) {
      const r = g.command({ c: "place", p: "p1", tower: "T28", x, y });
      if (!r.ok) continue;
      for (const [p, n] of Object.entries(wege.shift()!)) for (let i = 0; i < n!; i++) g.command({ c: "upgrade", p: "p1", id: r.id!, path: p as PathId });
    }
    g.lives = 1e6;
    for (let r = 0; r < 2; r++) runde(g);
    return g;
  }
  function runde(g: Game): void {
    g.command({ c: "start", p: "p1" });
    const r = g.round;
    for (let i = 0; g.round === r && g.phase === "kampf" && i < 40_000; i++) {
      g.tick();
      if (i % 900 === 0) g.command({ c: "collectPickups", p: "p1", ids: g.pickups.slice(0, 2).map((p) => p.id) });
    }
  }
  const stand = (g: Game) => ({
    kerne: g.players[0].kerne, bananen: g.stats.bananen, next: g.nextPickupId,
    pk: g.pickups.map((p) => [p.id, p.tower, p.x, p.y, p.wert, p.kiste, p.alter, p.reif, p.faul, p.abholT]),
    farm: g.towers.map((t) => ({ ...t.farm!, rng: t.farm!.rng.state })),
  });

  it("liegende Bananen, Timer, Zufall, Sack und Zähler überstehen das Speichern; danach läuft alles gleich weiter", () => {
    const g = mitte();
    expect(g.pickups.length).toBeGreaterThan(0);
    expect(g.towers[0].farm!.sack).toBeGreaterThan(30);
    const s = JSON.parse(JSON.stringify(captureState(g))) as SaveState;
    expect(s.schemaVersion).toBe(SAVE_VERSION);
    const r = restoreGame(content, s);
    expect(stand(r)).toEqual(stand(g));
    for (let i = 0; i < 2; i++) { runde(g); runde(r); expect(stand(r)).toEqual(stand(g)); }
  });

  it("kaputte Einträge werden übergangen", () => {
    const s = JSON.parse(JSON.stringify(captureState(mitte()))) as SaveState;
    const n = s.pickups.length;
    s.pickups.push({ ...s.pickups[0] }, { ...s.pickups[0], id: 9001, tower: 777 }, { ...s.pickups[0], id: 9002, x: null as never });
    s.towers[0].farm = { sack: -5, restT: "x" } as never;
    const r = restoreGame(content, s);
    expect(r.pickups).toHaveLength(n);
    expect(r.towers[0].farm).toMatchObject({ sack: 0, geerntet: 0 });
  });

  it("ein Spielstand der Version 1 aus dem Live-Stand lädt: alte Türme weg, ihr voller Wert zurück", () => {
    const f = JSON.parse(readFileSync(new URL("./bananen/spielstand-v1.json", import.meta.url), "utf8")) as { state: SaveState };
    expect(f.state.schemaVersion).toBe(1);
    const alt = f.state.towers.reduce((a, t) => a + t.invested, 0);
    const g = restoreGame(echt, f.state); // echte Daten wie im Live-Stand
    expect(g.pickups).toHaveLength(0);
    expect(g.towers).toHaveLength(0);
    expect(g.zones.filter((z) => z.mine)).toHaveLength(0);
    expect(g.players[0].kerne).toBe(f.state.players[0].kerne + alt);
    expect(g.round).toBe(f.state.round);
    expect(g.lives).toBe(f.state.lives);
  });
});

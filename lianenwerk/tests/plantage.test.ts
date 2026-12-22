// Bananenplantage (Teil 3, Kapitel 3–4 und 8.2–8.3, 8.6): Abwurf, Verderben, Ernten, Bank, Markt, Fähigkeit,
// Höchstzahl, Preise und gleiches Verhalten bei jedem Tempo.
import { describe, expect, it } from "vitest";
import { upgradePrice } from "@sim/balance";
import { SimHost } from "@sim/host";
import { farmWerte } from "@sim/plantage";
import type { PathId } from "@sim/types";
import { arena, fixtureContent, run } from "./fixtures";
import { content } from "./helpers";
import { baue, beenden, kampf, laufe, vom, type Ev } from "./plantageHelfer";

const B = content.bananen;

describe("Plantage: Abwurf und Verderben (4.1, 4.2)", () => {
  it("wirft nach dem halben Intervall die erste und danach alle 5 s eine Banane ab", () => {
    const g = arena();
    baue(g);
    kampf(g);
    const l = vom(laufe(g, 60 * 18), "banane");
    expect(l.map((e) => e.tick)).toEqual([150, 450, 750, 1050]);
    expect(l.every((e) => e.ev.wert === 20 && e.ev.golden === 0)).toBe(true);
  });

  it("nur in der Runde: in der Bauphase läuft nichts, der Timer bleibt stehen", () => {
    const g = arena();
    const t = baue(g);
    const rest = t.farm!.restT;
    run(g, 20);
    expect(g.pickups).toHaveLength(0);
    expect(t.farm!.restT).toBe(rest);
  });

  it("pausiert mit der Partie: Ein pausierter Host tickt nicht, liegende Bananen altern nicht", () => {
    const host = new SimHost(fixtureContent(), { mapId: "TL", modeId: "mittel", runSeed: 3, players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }] });
    const g = host.game;
    g.players[0].kerne = 1e6;
    baue(g);
    kampf(g);
    host.advance(3);
    for (let i = 0; i < 60; i++) host.advance(0.1);
    const vorher = g.pickups.map((p) => p.alter);
    expect(vorher.length).toBeGreaterThan(0);
    host.paused = true;
    for (let i = 0; i < 60; i++) host.advance(0.1);
    expect(g.pickups.map((p) => p.alter)).toEqual(vorher);
  });

  it("Position im Erntekreis auf freiem Boden, mit Abstand, und bei gleichem Seed immer gleich", () => {
    const spiel = () => {
      const g = arena({ runSeed: 99 });
      baue(g, 8, 6.5, { B: 3, C: 2 });
      baue(g, 11, 6.5);
      kampf(g);
      const alle: { x: number; y: number; tx: number; ty: number }[] = [];
      for (const e of vom(laufe(g, 60 * 120), "banane")) { const t = g.towerById(e.ev.tower)!; alle.push({ x: e.ev.x, y: e.ev.y, tx: t.x, ty: t.y }); }
      return { g, alle };
    };
    const a = spiel(), b = spiel();
    expect(a.alle.length).toBeGreaterThan(50);
    expect(a.alle).toEqual(b.alle);
    for (const p of a.alle) {
      const d = Math.hypot(p.x - p.tx, p.y - p.ty);
      expect(d).toBeGreaterThanOrEqual(B.ringInnen - 0.02);
      expect(d).toBeLessThanOrEqual(B.ringAussen + 0.02);
      for (const t of a.g.towers) expect(Math.hypot(p.x - t.x, p.y - t.y)).toBeGreaterThanOrEqual(t.r);
    }
  });

  it("höchstens 6 liegen gleichzeitig; ist der Platz voll, fällt der Abwurf aus und der Timer läuft weiter", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 3 });
    kampf(g);
    let max = 0;
    for (let i = 0; i < 60 * 40; i++) { g.tick(); max = Math.max(max, g.pickups.filter((p) => p.tower === t.id).length); }
    expect(max).toBe(6);
    expect(t.farm!.restT).toBeLessThanOrEqual(farmWerte(t.stats).intervall * 60);
    for (const p of g.pickups) for (const q of g.pickups) if (p !== q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(0.01);
  });

  it("überreif nach 10 s, faul nach 16 s, weg nach 17 s; Kühlkiste hält 22 s", () => {
    for (const [stufen, reif, faul] of [[{}, 600, 960], [{ B: 2 }, 825, 1320]] as const) {
      const g = arena();
      const t = baue(g, 8, 4, stufen);
      kampf(g);
      const l = laufe(g, 60 * 40);
      const erste = vom(l, "banane")[0];
      const reife = vom(l, "reife").filter((e) => e.ev.id === erste.ev.id).map((e) => [e.ev.stufe, e.tick - erste.tick]);
      expect(reife).toEqual([[1, reif], [2, faul], [3, faul + 60]]);
      expect(t.farm!.verdorben).toBeGreaterThan(0);
      expect(g.stats.bananen!.p1.verdorben).toBe(t.farm!.verdorben);
    }
  });
});

describe("Plantage: Ernten (4.3)", () => {
  it("zählt sofort, voller Wert auch überreif, faul geht nicht mehr; doppelt und unbekannt wird still übergangen", () => {
    const g = arena();
    const t = baue(g);
    kampf(g);
    run(g, 2.6);
    const [p] = g.pickups;
    const vorher = g.players[0].kerne;
    p.alter = p.haltbar - 5;
    g.tick();
    expect(p.reif).toBe(true);
    expect(g.command({ c: "collectPickups", p: "p1", ids: [p.id, p.id, 999] })).toEqual({ ok: true });
    expect(g.players[0].kerne).toBe(vorher + 20);
    expect(g.players[0].verdient).toBe(20);
    expect(t.counters.kerne).toBe(20);
    expect(g.command({ c: "collectPickups", p: "p1", ids: [p.id] })).toEqual({ ok: true });
    expect(g.players[0].kerne).toBe(vorher + 20);
    run(g, 5);
    const q = g.pickups[0];
    q.alter = q.haltbar;
    g.tick();
    expect(q.faul).toBe(true);
    g.command({ c: "collectPickups", p: "p1", ids: [q.id] });
    expect(g.players[0].kerne).toBe(vorher + 20);
    expect(g.pickups).toContain(q);
    expect(g.stats.bananen!.p1).toMatchObject({ geerntet: 1, ertrag: 20, verdorben: 1, bank: 0, gold: 0 });
  });

  it("geht auch in der Bauphase (Bananen bleiben liegen und altern nicht)", () => {
    const g = arena();
    baue(g);
    kampf(g);
    run(g, 3);
    beenden(g);
    const alter = g.pickups.map((p) => p.alter);
    expect(alter).toHaveLength(1);
    run(g, 30);
    expect(g.pickups.map((p) => p.alter)).toEqual(alter);
    const v = g.players[0].kerne;
    g.command({ c: "collectPickups", p: "p1", ids: [g.pickups[0].id] });
    expect(g.players[0].kerne).toBe(v + 20);
  });

  it("jede 5. (B4) bzw. 4. (B5) Banane ist golden und zählt dreifach", () => {
    for (const [stufe, n, wert] of [[4, 5, 26], [5, 4, 30]] as const) {
      const g = arena();
      baue(g, 8, 4, { B: stufe });
      kampf(g);
      const l: Ev<"banane">[] = [];
      for (let s = 0; s < 60; s++) {
        l.push(...vom(laufe(g, 60), "banane").map((e) => e.ev));
        g.command({ c: "collectPickups", p: "p1", ids: g.pickups.map((p) => p.id) });
      }
      expect(l.length).toBeGreaterThan(15);
      l.forEach((e, i) => {
        const gold = (i + 1) % n === 0;
        expect([e.golden, e.wert]).toEqual([gold ? 1 : 0, wert * (gold ? 3 : 1)]);
      });
    }
  });

  it("Auren und Boni anderer Türme ändern den Ertrag nicht, der Modus-Faktor schon", () => {
    for (const [modeId, wert] of [["leicht", 22], ["mittel", 20], ["schwer", 19]] as const) {
      const g = arena({ modeId });
      const t = baue(g);
      t.buffKerne = 0.5;
      kampf(g);
      run(g, 2.6);
      expect(g.pickups[0].wert).toBe(wert);
    }
  });
});

describe("Plantage: Bank (Pfad A, 4.4)", () => {
  it("stellt am Rundenende den Sack hin; antippen schreibt gut, sonst passiert es beim nächsten Rundenstart", () => {
    const g = arena();
    const t = baue(g, 8, 4, { A: 2 });
    kampf(g);
    g.events.length = 0;
    beenden(g);
    expect(t.farm!.sack).toBe(55);
    expect(g.events.filter((e) => e.k === "sack")).toMatchObject([{ tower: t.id, n: 55, owner: "p1" }]);
    const v = g.players[0].kerne;
    g.command({ c: "collectBankSack", p: "p1", id: t.id });
    g.command({ c: "collectBankSack", p: "p1", id: t.id });
    expect(g.players[0].kerne).toBe(v + 55);
    expect(t.farm!.bank).toBe(55);
    kampf(g);
    beenden(g);
    const w = g.players[0].kerne;
    g.events.length = 0;
    g.command({ c: "start", p: "p1" });
    expect(g.players[0].kerne).toBe(w + 55);
    expect(g.events.find((e) => e.k === "bank")).toMatchObject({ n: 55, auto: 1, owner: "p1" });
    expect(g.stats.bananen!.p1.bank).toBe(110);
  });

  it("ohne Pfad A kein Sack, nach der letzten Runde auch nicht", () => {
    const g = arena();
    const a = baue(g), b = baue(g, 11, 4, { A: 1 });
    g.round = g.mode.runden;
    kampf(g);
    beenden(g);
    expect(g.phase).toBe("sieg");
    expect([a.farm!.sack, b.farm!.sack]).toEqual([0, 0]);
  });

  it("Dschungel-Bank zahlt in Wächter- und Bossrunden doppelt", () => {
    const g = arena();
    const t = baue(g, 8, 4, { A: 5 });
    const zahlt = (runde: number) => {
      g.round = runde;
      kampf(g);
      beenden(g);
      const n = t.farm!.sack;
      g.command({ c: "collectBankSack", p: "p1", id: t.id });
      return n;
    };
    expect(zahlt(12)).toBe(300);
    expect(zahlt(g.mode.waechter[0])).toBe(600);
    expect(zahlt(g.mode.bosse[0])).toBe(600);
  });
});

describe("Plantage: Markt (Pfad C)", () => {
  it("der Träger-Affe holt jede Banane nach 1,5 s, nichts verdirbt, jede 10. zahlt bei C5 doppelt", () => {
    const g = arena();
    const t = baue(g, 8, 4, { C: 5 });
    kampf(g);
    const l = laufe(g, 60 * 120);
    const ab = new Map(vom(l, "banane").map((e) => [e.ev.id, e]));
    const ernte = vom(l, "ernte");
    expect(ernte.length).toBeGreaterThanOrEqual(20);
    for (const e of ernte) { expect(e.tick - ab.get(e.ev.id)!.tick).toBe(90); expect(e.ev.art).toBe(1); }
    expect(ernte.map((e) => e.ev.wert)).toEqual(ernte.map((_, i) => ((i + 1) % 10 === 0 ? 92 : 46)));
    expect(vom(l, "reife")).toHaveLength(0);
    expect(t.farm!.verdorben).toBe(0);
    expect(g.players[0].verdient).toBe(ernte.reduce((s, e) => s + e.ev.wert, 0));
  });

  it("Pfad B und C wirken zusammen: schnellerer Takt und Goldbananen zum Marktpreis", () => {
    const g = arena();
    baue(g, 8, 4, { B: 4, C: 2 });
    kampf(g);
    const l = vom(laufe(g, 60 * 60), "banane");
    expect(l[1].tick - l[0].tick).toBe(165);
    expect(l.slice(0, 5).map((e) => e.ev.wert)).toEqual([26, 26, 26, 26, 78]);
  });

  it("am Rundenende holt der Markt den Rest; ein neuer Marktstand holt auch, was schon liegt", () => {
    const g = arena();
    const t = baue(g);
    kampf(g);
    run(g, 3);
    expect(g.pickups[0].abholT).toBe(-1);
    g.command({ c: "upgrade", p: "p1", id: t.id, path: "C" });
    expect(g.pickups[0].abholT).toBe(90);
    beenden(g);
    expect(g.pickups).toHaveLength(0);
    expect(g.players[0].verdient).toBe(20);
  });
});

describe("Plantage: Fähigkeit, Verkauf, Höchstzahl, Preise", () => {
  it("Großes Ernten holt alle eigenen Bananen und je Plantage eine frische; in der Bauphase geht es nicht", () => {
    const g = arena({ players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }, { id: "p2", name: "Zwei", farbe: "#3D7BFF" }] });
    const t = baue(g, 8, 4, { B: 4 });
    baue(g, 11, 4);
    baue(g, 14, 4, {}, "p2");
    expect(g.command({ c: "ability", p: "p1", id: t.id })).toMatchObject({ ok: false, grund: "phase" });
    kampf(g);
    run(g, 3);
    expect(g.pickups).toHaveLength(3);
    const [v1, v2] = g.players.map((p) => p.kerne);
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
    expect(g.players[0].kerne - v1).toBe(26 * 2 + 20 * 2);
    expect(g.players[1].kerne).toBe(v2);
    expect(g.pickups).toHaveLength(1);
    expect(t.abilityCd).toBeGreaterThan(30);
  });

  it("Verkauf: offener Sack wird gutgeschrieben, liegende Bananen verschwinden", () => {
    const g = arena();
    const t = baue(g, 8, 4, { A: 1 });
    kampf(g);
    run(g, 3);
    beenden(g);
    const v = g.players[0].kerne, wert = g.sellFor(t);
    expect(g.command({ c: "sell", p: "p1", id: t.id }).ok).toBe(true);
    expect(g.players[0].kerne).toBe(v + 25 + wert);
    expect(g.pickups).toHaveLength(0);
    expect(wert).toBe(Math.floor(t.invested * g.mode.verkauf));
  });

  it("die 4. Plantage wird abgelehnt, im Koop zählt jeder für sich; nach einem Verkauf geht es wieder", () => {
    const g = arena({ players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }, { id: "p2", name: "Zwei", farbe: "#3D7BFF" }] });
    const ts = [4, 7, 10].map((x) => baue(g, x, 4));
    expect(g.command({ c: "place", p: "p1", tower: "T28", x: 13, y: 4 })).toEqual({ ok: false, grund: "max", text: "Du hast schon 3 Plantagen. Verkaufe eine, um neu zu bauen." });
    expect(g.placementReason("T28", 13, 4, "p1")).toBe("max");
    baue(g, 13, 4, {}, "p2");
    g.command({ c: "sell", p: "p1", id: ts[0].id });
    expect(g.command({ c: "place", p: "p1", tower: "T28", x: 4, y: 4 }).ok).toBe(true);
  });

  it("Upgrade-Preise rechnen mit upgradeKostenBasis statt mit den Baukosten", () => {
    const def = content.tower.get("T28")!, mode = content.mode.get("mittel")!;
    const preis = (p: PathId) => [1, 2, 3, 4, 5].map((s) => upgradePrice(content, def, p, s, mode));
    const soll = (f: number) => content.balance.tierFaktor.map((t) => Math.round((def.upgradeKostenBasis! * t * f) / 5) * 5);
    expect(preis("A")).toEqual(soll(1));
    expect(preis("C")).toEqual(soll(1.1));
  });
});

describe("Plantage: Tempo ×1 und ×3 (8.3)", () => {
  it("gleiche Zustände je Tick, egal wie viele Ticks pro Bild laufen", () => {
    const spur = (speed: number) => {
      const host = new SimHost(content, { mapId: "M01", modeId: "mittel", runSeed: 5, players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }] });
      const g = host.game;
      g.players[0].kerne = 50_000;
      const spots: [number, number][] = [];
      for (let x = 2; x < 30 && spots.length < 2; x += 1) for (let y = 2; y < 16 && spots.length < 2; y += 1) {
        const r = g.command({ c: "place", p: "p1", tower: "T28", x, y });
        if (r.ok) { spots.push([x, y]); g.command({ c: "upgrade", p: "p1", id: r.id!, path: spots.length === 1 ? "B" : "C" }); }
      }
      g.lives = 1e6;
      g.command({ c: "start", p: "p1" });
      host.speed = speed;
      const log = new Map<number, string>();
      while (g.tickCount < 60 * 30) {
        host.advance(1 / 60);
        if (g.tickCount % 6 === 0) log.set(g.tickCount, JSON.stringify([g.players[0].kerne, g.pickups.map((p) => [p.id, p.x, p.y, p.alter, p.reif, p.faul, p.abholT]), g.towers.map((t) => t.farm!.restT)]));
      }
      return log;
    };
    const a = spur(1), b = spur(3);
    let n = 0;
    for (const [t, s] of b) if (a.has(t)) { expect(s).toBe(a.get(t)); n++; }
    expect(n).toBeGreaterThan(200);
  });
});

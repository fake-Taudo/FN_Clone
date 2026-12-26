// Bananenplantage (Teil 3, Kapitel 3–4 und 8.2–8.3, 8.6): Abwurf, Verderben, Ernten, Bank, Markt, Fähigkeit,
// Höchstzahl, Preise und gleiches Verhalten bei jedem Tempo. Pfad A: Produktion und Kisten, B: Bank und Kredit, C: Sammeln und Markt.
import { describe, expect, it } from "vitest";
import { rundenBonus, upgradePrice } from "@sim/balance";
import { SimHost } from "@sim/host";
import { farmWerte } from "@sim/plantage";
import type { PathId } from "@sim/types";
import { arena, fixtureContent, run } from "./fixtures";
import { content } from "./helpers";
import { baue, beenden, kampf, laufe, vom } from "./plantageHelfer";

const B = content.bananen;

describe("Plantage: Abwurf und Verderben (4.1, 4.2)", () => {
  it("wirft nach dem halben Intervall die erste und danach alle 5 s eine Banane ab", () => {
    const g = arena();
    baue(g);
    kampf(g);
    const l = vom(laufe(g, 60 * 18), "banane");
    expect(l.map((e) => e.tick)).toEqual([150, 450, 750, 1050]);
    expect(l.every((e) => e.ev.wert === 20 && e.ev.kiste === 0)).toBe(true);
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
      baue(g, 8, 6.5, { A: 3, C: 2 });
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

  it("höchstens 10 (Pfad A 3) liegen gleichzeitig; ist der Platz voll, fällt der Abwurf aus und der Timer läuft weiter", () => {
    const g = arena();
    const t = baue(g, 8, 4, { A: 3 });
    kampf(g);
    g.pickups.length = 0;
    let max = 0;
    for (let i = 0; i < 60 * 40; i++) { g.tick(); max = Math.max(max, g.pickups.filter((p) => p.tower === t.id).length); }
    expect(max).toBeLessThanOrEqual(10);
    expect(max).toBeGreaterThanOrEqual(6);
    expect(t.farm!.restT).toBeLessThanOrEqual(farmWerte(t.stats).intervall * 60);
    for (const p of g.pickups) for (const q of g.pickups) if (p !== q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(0.01);
  });

  it("überreif nach 10 s, faul nach 16 s, weg nach 17 s; Langlebige halten doppelt so lange", () => {
    for (const [stufen, reif, faul] of [[{}, 600, 960], [{ B: 1 }, 1200, 1920]] as const) {
      const g = arena();
      const t = baue(g, 8, 4, stufen);
      kampf(g);
      const l = laufe(g, 60 * 50);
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
    expect(g.stats.bananen!.p1).toMatchObject({ geerntet: 1, ertrag: 20, verdorben: 1, bank: 0, kisten: 0 });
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

  it("ab Pfad A 4 fallen Kisten; eine Bananenzentrale macht die Kisten der Forschungszentren wertvoller", () => {
    const g = arena();
    const t = baue(g, 8, 4, { A: 4 });
    kampf(g);
    const l = vom(laufe(g, 60 * 7), "banane");
    expect(l.map((e) => [e.ev.kiste, e.ev.wert])).toEqual([[1, 40], [1, 40]]);
    g.command({ c: "collectPickups", p: "p1", ids: g.pickups.map((p) => p.id) });
    expect(t.farm!.kisten).toBe(2);
    expect(g.stats.bananen!.p1.kisten).toBe(2);
    const z = baue(g, 12, 4, { A: 5 });
    const m = vom(laufe(g, 60 * 5), "banane");
    expect(m.find((e) => e.ev.tower === t.id)!.ev.wert).toBe(50);
    expect(m.find((e) => e.ev.tower === z.id)!.ev.wert).toBe(60);
  });

  it("Wertvolle Bananen zählen ein Viertel mehr; EZ-Sammlung zahlt auch für Liegengebliebene", () => {
    const g = arena();
    baue(g, 8, 4, { B: 2 });
    kampf(g);
    run(g, 2.6);
    expect(g.pickups[0].wert).toBe(25);
    for (const [stufe, wert] of [[1, 10], [2, 16]]) {
      const h = arena();
      const t = baue(h, 8, 4, { C: stufe });
      kampf(h);
      const l = laufe(h, 60 * 20);
      expect(vom(l, "ernte").map((e) => [e.ev.art, e.ev.wert])).toEqual([[2, wert]]);
      expect(t.farm!.verdorben).toBe(0);
    }
  });

  it("Auren und Boni anderer Türme ändern den Ertrag nicht, „Halbe Bananen“ schon", () => {
    for (const [modeId, wert] of [["leicht", 20], ["mittel", 20], ["halb", 10]] as const) {
      const g = arena(modeId === "halb" ? { modeId: "schwer", artId: "halb" } : { modeId });
      const t = baue(g);
      t.buffKerne = 0.5;
      kampf(g);
      run(g, 2.6);
      expect(g.pickups[0].wert).toBe(wert);
    }
  });
});

describe("Plantage: Affenbank (Pfad B)", () => {
  it("Bananen gehen aufs Konto; am Rundenende kommen Zinsen und ein fester Betrag dazu, abgehoben wird per Tippen", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 3 });
    kampf(g);
    run(g, 18);
    expect(g.pickups).toHaveLength(0);
    expect(t.farm!.sack).toBe(100);
    expect(g.players[0].verdient).toBe(0);
    beenden(g);
    expect(t.farm!.sack).toBe(145); // 100 + 15 % + 30
    const v = g.players[0].kerne;
    g.command({ c: "collectBankSack", p: "p1", id: t.id });
    g.command({ c: "collectBankSack", p: "p1", id: t.id });
    expect(g.players[0].kerne).toBe(v + 145);
    expect(t.farm!.bank).toBe(145);
    kampf(g);
    beenden(g);
    const stand = t.farm!.sack;
    g.command({ c: "start", p: "p1" });
    expect(t.farm!.sack).toBe(stand); // bleibt liegen, bis jemand abhebt
  });

  it("ist das Konto voll, meldet sie sich einmal; mit EZ-Sammlung zahlt sie dann selbst aus", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 3 });
    t.farm!.sack = 690;
    kampf(g);
    const l = laufe(g, 60 * 18);
    expect(t.farm!.sack).toBe(700);
    expect(vom(l, "sack")).toHaveLength(1);
    const h = arena();
    const u = baue(h, 8, 4, { B: 3, C: 1 });
    u.farm!.sack = 690;
    kampf(h);
    const m = laufe(h, 60 * 4);
    expect(vom(m, "bank")).toMatchObject([{ ev: { n: 700, auto: 1, owner: "p1" } }]);
    expect(u.farm!.sack).toBe(0);
  });

  it("nach der letzten Runde keine Zinsen mehr", () => {
    const g = arena();
    const a = baue(g, 8, 4, { B: 3 });
    a.farm!.sack = 100;
    g.round = g.mode.runden;
    kampf(g);
    beenden(g);
    expect(g.phase).toBe("sieg");
    expect(a.farm!.sack).toBe(100);
  });

  it("IAF-Kredit: sofort Geld, danach geht die Hälfte jeder Einnahme weg, bis alles bezahlt ist", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 4 }), p = g.players[0], v = p.kerne, w = t.def.faehigkeiten[0].wirkung;
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
    const n = Number(w.geld);
    expect(p.kerne).toBe(v + n);
    expect(p.schulden).toBe(n);
    g.pay("p1", 100, t);
    expect([p.kerne, p.schulden]).toEqual([v + n + 50, n - 50]);
    g.pay("p1", 10 * n, t);
    expect(p.schulden).toBe(0);
    expect(p.kerne).toBe(v + 100 + 10 * n);
    expect(g.events.some((e) => e.k === "schuldenfrei")).toBe(true);
  });

  it("Affennomie zahlt ohne Rückzahlung", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 5 }), p = g.players[0];
    kampf(g);
    const v = p.kerne;
    expect(g.command({ c: "ability", p: "p1", id: t.id }).ok).toBe(true);
    expect(p.kerne).toBe(v + Number(t.def.faehigkeiten[1].wirkung.geld));
    expect(p.schulden ?? 0).toBe(0);
  });
});

describe("Plantage: Markt (Pfad C ab Stufe 3)", () => {
  it("der Träger-Affe holt jede Banane von selbst, nichts verdirbt", () => {
    const g = arena();
    const t = baue(g, 8, 4, { C: 3 });
    kampf(g);
    const l = laufe(g, 60 * 60);
    const ab = new Map(vom(l, "banane").map((e) => [e.ev.id, e]));
    const ernte = vom(l, "ernte");
    expect(ernte.length).toBeGreaterThanOrEqual(10);
    for (const e of ernte) { expect(e.tick - ab.get(e.ev.id)!.tick).toBe(90); expect([e.ev.art, e.ev.wert]).toEqual([1, 24]); }
    expect(vom(l, "reife")).toHaveLength(0);
    expect(t.farm!.verdorben).toBe(0);
    expect(g.players[0].verdient).toBe(ernte.reduce((s, e) => s + e.ev.wert, 0));
  });

  it("Pfad A und C wirken zusammen: schnellerer Takt zum Marktpreis", () => {
    const g = arena();
    baue(g, 8, 4, { A: 2, C: 4 });
    kampf(g);
    const l = vom(laufe(g, 60 * 20), "banane");
    expect(l[1].tick - l[0].tick).toBe(195);
    expect(l[0].ev.wert).toBe(36);
  });

  it("am Rundenende holt der Markt den Rest; ein neuer Marktstand holt auch, was schon liegt", () => {
    const g = arena();
    const t = baue(g, 8, 4, { C: 2 });
    kampf(g);
    run(g, 3);
    expect(g.pickups[0].abholT).toBe(-1);
    g.command({ c: "upgrade", p: "p1", id: t.id, path: "C" });
    expect(g.pickups[0].abholT).toBe(90);
    beenden(g);
    expect(g.pickups).toHaveLength(0);
    expect(g.players[0].verdient).toBe(20 + Math.floor(rundenBonus(g.c, 1, g.mode) / g.players.length));
  });

  it("Affen-Wall-Street sammelt für andere Plantagen mit und bringt am Rundenende Leben", () => {
    const g = arena();
    const a = baue(g, 8, 4), b = baue(g, 11, 4, { C: 5 });
    kampf(g);
    g.lives = 50;
    const l = laufe(g, 60 * 12);
    expect(vom(l, "ernte").filter((e) => e.ev.tower === a.id).map((e) => e.ev.art)).toContain(3);
    expect(b.farm!.geerntet).toBeGreaterThan(0);
    beenden(g);
    expect(g.lives).toBeGreaterThanOrEqual(53);
  });

  it("Zentralmarkt macht Handelsschiffe wertvoller", () => {
    const zahlt = (markt: boolean) => {
      const g = arena();
      if (markt) baue(g, 14, 4, { C: 4 });
      const r = g.command({ c: "place", p: "p1", tower: "T26", x: 5, y: 14 });
      if (!r.ok) throw new Error(r.text);
      for (let i = 0; i < 3; i++) g.command({ c: "upgrade", p: "p1", id: r.id!, path: "C" });
      kampf(g);
      beenden(g);
      return g.towerById(r.id!)!.counters.kerne;
    };
    const ohne = zahlt(false);
    expect(ohne).toBeGreaterThan(0);
    expect(zahlt(true)).toBe(Math.round(ohne * 1.1));
  });
});

describe("Plantage: Fähigkeit, Verkauf, Höchstzahl, Preise", () => {
  it("Verkauf: das Konto wird ausgezahlt, liegende Bananen verschwinden; Bananenrettung erhöht den Erlös", () => {
    const g = arena();
    const t = baue(g, 8, 4, { B: 3 });
    t.farm!.sack = 55;
    const v = g.players[0].kerne, wert = g.sellFor(t);
    expect(g.command({ c: "sell", p: "p1", id: t.id }).ok).toBe(true);
    expect(g.players[0].kerne).toBe(v + 55 + wert);
    expect(wert).toBe(Math.floor(t.invested * g.mode.verkauf));
    const u = baue(g, 8, 4, { C: 2 });
    kampf(g);
    run(g, 3);
    expect(g.pickups).toHaveLength(1);
    expect(g.sellFor(u)).toBe(Math.floor(Math.floor(u.invested * g.mode.verkauf) * 1.1));
    g.command({ c: "sell", p: "p1", id: u.id });
    expect(g.pickups).toHaveLength(0);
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
        if (r.ok) { spots.push([x, y]); g.command({ c: "upgrade", p: "p1", id: r.id!, path: spots.length === 1 ? "A" : "C" }); }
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

// Unterstützung nach den Videos: Affendorf, Affenpionier, Biestzähmer und Ballonverschrotter.
import { describe, expect, it } from "vitest";
import { ZK, type Tower } from "@sim/entities";
import type { Game } from "@sim/game";
import { captureState, restoreGame } from "@sim/save";
import { effectiveRate } from "@sim/towerAI";
import type { PathId } from "@sim/types";
import { arena, fight, fixtureContent, pin, place, run, spawn, upgrade } from "./fixtures";
import { baue, beenden, kampf } from "./plantageHelfer";

const klotz = (g: Game, x: number, typ = "rot", hp = 1e6, mods: Parameters<typeof spawn>[3] = []) => { const e = spawn(g, typ, x, mods); e.baseSpeed = 0; e.hp = e.hpMax = e.totalHp = hp; return e; };
const schaden = (e: { hp: number; hpMax: number }) => e.hpMax - e.hp;
const geld = (g: Game) => g.player("p1")!.kerne;
const faehig = (g: Game, t: Tower, x?: number, y?: number) => g.command({ c: "ability", p: "p1", id: t.id, ...(x === undefined ? {} : { x, y }) });
const bau = (id: string, x: number, y: number, pfad?: PathId, n = 0): { g: Game; t: Tower } => { const g = fight(arena()), t = place(g, id, x, y); if (pfad) upgrade(g, t, pfad, n); return { g, t }; };

describe("Affendorf", () => {
  it("gibt Reichweite, mit Trommeln Tempo, mit Radar Sicht und mit Nachrichtendienst Durchbruch", () => {
    const g = arena(), a = place(g, "T01", 8, 7), r0 = a.range, v0 = effectiveRate(a, g);
    const d = place(g, "T25", 10, 5);
    run(g, 0.05);
    expect(a.range).toBeCloseTo(r0 * 1.1, 5);
    upgrade(g, d, "A", 2);
    run(g, 0.05);
    expect(effectiveRate(a, g)).toBeCloseTo(v0 * 1.15, 5);
    const h = fight(arena()), b = place(h, "T01", 9, 7), e = klotz(h, 9, "blei", 1e6, ["camo"]);
    const s = place(h, "T25", 10, 5);
    run(h, 2);
    expect(schaden(e)).toBe(0);
    upgrade(h, s, "B", 3);
    run(h, 2);
    expect(schaden(e)).toBeGreaterThan(0);
    expect(b.counters.schaden).toBeGreaterThan(0);
  });
  it("Primärmentoring schenkt Primäraffen die erste Stufe, Primär-Expertise die zweite; andere zahlen", () => {
    const g = arena(), d = place(g, "T25", 10, 5), a = place(g, "T01", 9, 7), m = place(g, "T19", 11, 7);
    run(g, 0.05);
    upgrade(g, d, "A", 4);
    run(g, 0.05);
    expect([g.upgradeCost(a, "A", a.levels.A + 1), g.upgradeCost(a, "B", a.levels.B + 1)]).toEqual([0, 0]);
    expect(g.upgradeCost(m, "A", m.levels.A + 1)).toBeGreaterThan(0);
    const vorher = geld(g);
    upgrade(g, a, "A", 1);
    expect(geld(g)).toBe(vorher);
    expect(g.upgradeCost(a, "A", a.levels.A + 1)).toBeGreaterThan(0);
    upgrade(g, d, "A", 1);
    run(g, 0.05);
    expect(g.upgradeCost(a, "A", a.levels.A + 1)).toBe(0);
  });
  it("Mega-Ballista schießt vom Dach", () => {
    const { g } = bau("T25", 10, 5, "A", 5), e = klotz(g, 10);
    run(g, 3);
    expect(schaden(e)).toBeGreaterThan(50);
  });
  it("Wachstumsblocker stoppt das Nachwachsen", () => {
    const heil = (pfad: boolean) => {
      const g = fight(arena());
      if (pfad) upgrade(g, place(g, "T25", 10, 6), "B", 1);
      const e = spawn(g, "pink", 10, ["regrow"]);
      g.hit(e, 2, "wucht");
      pin(e);
      run(g, 3.2);
      return e.def.id;
    };
    expect(heil(true)).toBe("gruen");
    expect(heil(false)).toBe("gelb");
  });
  it("Weckruf und Heimatverteidigung: schneller und mehr Durchschlag, erst im Umkreis, dann überall", () => {
    const { g, t } = bau("T25", 10, 5, "B", 4), nah = place(g, "T01", 9, 7), fern = place(g, "T01", 25, 5);
    klotz(g, 28);
    run(g, 0.05);
    const [n0, f0] = [nah.buffRate, fern.buffRate];
    faehig(g, t);
    run(g, 0.1);
    expect(nah.buffRate).toBeCloseTo(n0 + 0.5, 5);
    expect(nah.buffPierce).toBe(Math.round(nah.s.durchschlag * 0.5));
    expect(fern.buffRate).toBe(f0);
    upgrade(g, t, "B", 1);
    run(g, 13);
    t.abilityCd = 0;
    faehig(g, t);
    run(g, 0.1);
    expect(fern.buffRate).toBeGreaterThanOrEqual(2);
  });
  it("Affen-Business gibt 10 % bis Stufe 3, jeder Affen-Handel 5 % dazu, höchstens zwei", () => {
    const g = arena(), def = g.c.tower.get("T19")!, voll = g.priceAt(def, 10, 7);
    const d = place(g, "T25", 10, 4);
    upgrade(g, d, "C", 1);
    expect(g.priceAt(def, 10, 7)).toBe(Math.round((voll * 0.9) / 5) * 5);
    expect(g.priceAt(def, 25, 7)).toBe(voll);
    const t = place(g, "T19", 10, 7);
    upgrade(g, d, "C", 1);
    for (const x of [7.4, 12.6]) upgrade(g, place(g, "T25", x, 4), "C", 2);
    expect(g.priceAt(def, 10, 6)).toBe(Math.round((voll * 0.8) / 5) * 5);
    const nackt = arena(), u = place(nackt, "T19", 10, 7);
    expect(g.upgradeCost(t, "A", t.levels.A + 1)!).toBeLessThan(nackt.upgradeCost(u, "A", u.levels.A + 1)!);
    for (const [y, z] of [[g, t], [nackt, u]] as const) upgrade(y, z, "A", 3);
    expect(g.upgradeCost(t, "A", t.levels.A + 1)).toBe(nackt.upgradeCost(u, "A", u.levels.A + 1));
  });
  it("Affenstadt: mehr Bananen je Ballon, auch bei kleinen Beträgen", () => {
    const verdient = (stadt: boolean) => {
      const g = fight(arena());
      if (stadt) upgrade(g, place(g, "T25", 10, 5), "C", 3);
      place(g, "T01", 9, 7);
      klotz(g, 28);
      const v = g.players[0].verdient;
      for (let i = 0; i < 40; i++) { spawn(g, "rot", 7); run(g, 0.8); }
      return g.players[0].verdient - v;
    };
    const ohne = verdient(false), mit = verdient(true);
    expect(ohne).toBeGreaterThan(20);
    expect(mit / ohne).toBeGreaterThan(1.2);
    expect(mit / ohne).toBeLessThan(1.35);
  });
  it("Affengroßstadt schenkt jede Runde einen Wurfpfeilaffen, höchstens drei auf Vorrat", () => {
    const g = arena(), t = place(g, "T25", 10, 4), p = g.players[0], def = g.c.tower.get("T01")!;
    upgrade(g, t, "C", 4);
    for (let i = 0; i < 5; i++) { kampf(g); beenden(g); }
    expect(p.gutscheine).toBe(3);
    expect(g.priceAt(def, 20, 5, "p1")).toBe(0);
    const v = p.kerne, a = place(g, "T01", 20, 5);
    expect(p.kerne).toBe(v);
    expect([p.gutscheine, a.invested, g.sellFor(a)]).toEqual([2, 0, 0]);
  });
  it("Monkeyopolis nimmt eigene Plantagen im Umkreis auf und zahlt jede Runde; das übersteht das Speichern", () => {
    const g = arena(), t = place(g, "T25", 10, 4);
    const nah = baue(g, 13, 4), fern = baue(g, 25, 4);
    upgrade(g, t, "C", 5);
    expect(g.towers).not.toContain(nah);
    expect(g.towers).toContain(fern);
    expect(t.metropole).toBe(nah.invested);
    kampf(g);
    const v = geld(g);
    beenden(g);
    const w = t.stats.spezial.get("metropole")!, n = Math.round(Number(w.grund) + Number(w.anteil) * nah.invested);
    expect(geld(g) - v).toBeGreaterThanOrEqual(n);
    const r = restoreGame(fixtureContent(), JSON.parse(JSON.stringify(captureState(g))));
    expect(r.towers[0].metropole).toBe(t.metropole);
    expect(r.players[0].gutscheine).toBe(g.players[0].gutscheine);
  });
});

describe("Affenpionier", () => {
  it("baut Wachkanonen neben dem Weg, die schießen und wieder verschwinden", () => {
    const { g, t } = bau("T05", 10, 7, "A", 1), e = klotz(g, 28);
    run(g, 2);
    const k = t.begleiter.filter((b) => b.quelle === "wache");
    expect(k).toHaveLength(1);
    expect(g.map.pathDistance(k[0].x, k[0].y)).toBeGreaterThan(0.5);
    expect(Math.hypot(k[0].x - t.x, k[0].y - t.y)).toBeLessThan(t.range);
    const z = klotz(g, k[0].x);
    z.baseSpeed = 0;
    t.stunT = 5;
    run(g, 2);
    expect(schaden(e)).toBe(0);
    t.stunT = 0;
    run(g, 30);
    const n = t.begleiter.filter((b) => b.quelle === "wache").length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(3);
    expect(schaden(z)).toBeGreaterThan(0);
  });
  it("Wachenexperte wechselt durch vier Sorten; Champion-Kanonen gehen mit einem Knall hoch", () => {
    const { g, t } = bau("T05", 10, 7, "A", 4);
    klotz(g, 28);
    run(g, 18);
    expect(new Set(t.begleiter.map((b) => b.art))).toEqual(new Set([9, 10, 11, 12]));
    const c = bau("T05", 10, 7, "A", 5), e = klotz(c.g, 28);
    run(c.g, 1.5);
    const b = c.t.begleiter[0];
    e.x = b.x + 0.5; // direkt daneben
    b.rest = 0.01;
    c.g.events.length = 0;
    run(c.g, 0.05);
    expect(c.g.events.some((x) => x.k === "boom")).toBe(true);
  });
  it("Reinigungsschaum wäscht Tarnung und Schutz ab", () => {
    const { g } = bau("T05", 10, 7, "B", 3), e = klotz(g, 10, "blei", 1e6, ["camo", "regrow"]);
    klotz(g, 10.2);
    run(g, 5);
    expect(g.zones.some((z) => z.kind === ZK.schaum)).toBe(true);
    expect(e.camo).toBe(false);
    expect(e.immun).toHaveLength(0);
  });
  it("Übertakten macht den angetippten Turm schneller, auch weit entfernt; ohne Turm passiert nichts", () => {
    const { g, t } = bau("T05", 10, 7, "B", 4), a = place(g, "T01", 25, 5);
    klotz(g, 28);
    run(g, 0.05);
    const v = effectiveRate(a, g);
    expect(faehig(g, t, 18, 4)).toMatchObject({ ok: false, grund: "ziel" });
    expect(faehig(g, t, 25.2, 5.1).ok).toBe(true);
    run(g, 0.1);
    expect(effectiveRate(a, g)).toBeCloseTo(v * 1.6, 3);
    expect(a.taktT).toBeGreaterThan(40);
    run(g, 46);
    expect(effectiveRate(a, g)).toBeCloseTo(v, 3);
  });
  it("Übertaktete Plantagen werfen schneller ab, übertaktete Dörfer reichen weiter; Ultraboost bleibt", () => {
    const { g, t } = bau("T05", 10, 7, "B", 5), f = baue(g, 20, 4), a = place(g, "T01", 25, 5);
    klotz(g, 28);
    faehig(g, t, 20, 4);
    run(g, 0.02);
    const vorher = f.farm!.restT;
    run(g, 1);
    expect(vorher - f.farm!.restT).toBeCloseTo(60 * f.taktF, 0);
    for (let i = 0; i < 12; i++) { t.abilityCd = 0; faehig(g, t, 25, 5); }
    expect(a.ultra).toBe(10);
    a.taktT = 0.01;
    run(g, 0.1);
    expect(a.buffRate).toBeCloseTo(1.4, 5);
  });
  it("Bloon-Falle verschluckt Ballons bis sie voll ist, zahlt und kommt neu; Zeppeline nur mit der XXXL-Falle", () => {
    const { g, t } = bau("T05", 10, 7, "C", 4);
    klotz(g, 28);
    run(g, 2);
    const z = g.zones.find((q) => q.kind === ZK.falle)!;
    expect(z).toBeDefined();
    t.stunT = 0;
    const e = spawn(g, "schwarz", z.x);
    const v = z.naegel, hp = e.totalHp;
    run(g, 0.05);
    expect(e.alive).toBe(false);
    expect(v - z.naegel).toBe(hp);
    const w = klotz(g, z.x, "moab", 1e5);
    const s = schaden(w);
    z.naegel = z.naegelMax * 0.05;
    const reich = geld(g);
    run(g, 0.05);
    expect(z.alive).toBe(false);
    expect(geld(g)).toBeGreaterThanOrEqual(reich + 45);
    expect(s).toBe(0);
    run(g, 4);
    expect(g.zones.filter((q) => q.kind === ZK.falle && q.alive)).toHaveLength(1);
  });
});

describe("Biestzähmer", () => {
  it("wirft Knochen; der Piranha springt aus seinem Tümpel", () => {
    const { g, t } = bau("T04", 10, 7), e = klotz(g, 10);
    run(g, 2);
    expect(schaden(e)).toBeGreaterThan(0);
    upgrade(g, t, "A", 1);
    run(g, 0.1);
    expect(g.zones.filter((z) => z.kind === ZK.tuempel)).toHaveLength(1);
    expect(t.begleiter.map((b) => b.quelle)).toEqual(["tierA"]);
    const vorher = schaden(e);
    g.events.length = 0;
    for (let i = 0; i < 90; i++) g.tick();
    expect(schaden(e) - vorher).toBeGreaterThanOrEqual(4);
  });
  it("Tiere aus zwei Pfaden kommen gleichzeitig, eine höhere Stufe ersetzt das Tier", () => {
    const { g, t } = bau("T04", 10, 7, "B", 3);
    upgrade(g, t, "C", 2);
    klotz(g, 28);
    run(g, 0.2);
    expect(t.begleiter.map((b) => b.art).sort()).toEqual([33, 42]);
    upgrade(g, t, "B", 1);
    run(g, 0.1);
    expect(t.begleiter.map((b) => b.art).sort()).toEqual([34, 42]);
  });
  it("Hai und Adler schleppen Ballons ein Stück zurück; Bosse bleiben stehen", () => {
    for (const [pfad, n] of [["A", 3], ["C", 3]] as const) {
      const { g } = bau("T04", 10, 7, pfad, n), e = klotz(g, 11, "pink");
      const d = e.dist;
      run(g, 4);
      expect(d - e.dist).toBeGreaterThan(0.6);
      const h = bau("T04", 10, 7, pfad, 5), b = klotz(h.g, 11, "bloonarius"), bd = b.dist;
      run(h.g, 4);
      expect(b.dist).toBe(bd);
      expect(schaden(b)).toBeGreaterThan(0);
    }
  });
  it("Uhu sieht Getarnte; erst ab Orca und Kondor werden Zeppeline gepackt", () => {
    const { g } = bau("T04", 10, 7, "C", 2), e = klotz(g, 10, "pink", 1e6, ["camo"]);
    run(g, 4);
    expect(schaden(e)).toBeGreaterThan(5);
    for (const [n, trifft] of [[3, false], [4, true]] as const) {
      const h = bau("T04", 10, 7, "C", n), w = klotz(h.g, 11, "moab"), d = w.dist;
      run(h.g, 5);
      expect(d - w.dist > 0.2).toBe(trifft);
    }
  });
  it("Rexbiss trifft den Stärksten und betäubt; Giganotosaurier die ganze Karte", () => {
    const { g, t } = bau("T04", 10, 7, "B", 4), stark = klotz(g, 11, "pink", 9e4), schwach = klotz(g, 9.5, "gruen", 5000);
    run(g, 0.05);
    const v = schaden(stark);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 0.05);
    expect(schaden(stark) - v).toBeGreaterThanOrEqual(1200);
    expect(schwach.haltT).toBeGreaterThan(0);
    const h = bau("T04", 5, 7, "B", 5), weit = klotz(h.g, 27);
    run(h.g, 0.05);
    faehig(h.g, h.t);
    run(h.g, 0.05);
    expect(weit.haltT).toBeGreaterThan(1);
  });
  it("Verkauf räumt Tiere und Tümpel weg; in der Bauphase bleiben die Tiere da", () => {
    const g = arena(), t = place(g, "T04", 10, 7);
    upgrade(g, t, "A", 2);
    run(g, 1);
    expect(t.begleiter).toHaveLength(1);
    expect(g.zones).toHaveLength(1);
    kampf(g); beenden(g);
    run(g, 0.2);
    expect(g.zones.filter((z) => z.kind === ZK.tuempel && z.alive)).toHaveLength(1);
    g.command({ c: "sell", p: "p1", id: t.id });
    run(g, 0.1);
    expect(g.zones.filter((z) => z.alive)).toHaveLength(0);
  });
});

describe("Ballonverschrotter", () => {
  it("saugt kleine Ballons ein, zerlegt sie und lässt große vorbei, die er nur bremst", () => {
    const { g, t } = bau("T09", 10, 7), e = spawn(g, "gruen", 9), dick = spawn(g, "moab", 9);
    run(g, 0.8);
    expect(e.sog).toBe(t.id);
    expect(dick.sog).toBe(0);
    expect(dick.fieldSlow).toBeGreaterThan(0.1); // ein Luftschiff bremst er schwächer als dicke Ballons
    expect(Math.hypot(e.x - t.x, e.y - t.y)).toBeLessThan(1.3);
    run(g, 2);
    expect(t.counters.huellen).toBeGreaterThanOrEqual(3);
  });
  it("hält höchstens sechs auf einmal und pustet Übriggebliebene nach einer Weile wieder aus", () => {
    const { g, t } = bau("T09", 10, 7);
    const es = Array.from({ length: 9 }, (_, i) => { const e = spawn(g, "blau", 9 + i * 0.15); e.hp = e.hpMax = 1e6; return e; });
    run(g, 2.5);
    expect(es.filter((e) => e.sog === t.id)).toHaveLength(6);
    g.events.length = 0;
    let raus = 0;
    for (let i = 0; i < 240; i++) { g.events.length = 0; g.tick(); raus += g.events.filter((e) => e.k === "auswurf").length; }
    expect(raus).toBeGreaterThanOrEqual(5);
    expect(es.filter((e) => e.sogSperre > 0).length).toBeGreaterThan(0);
  });
  it("Panzer erst mit Metallfresser; Schrottfresser putzt Tarnung ab und verdient am Rundenende", () => {
    for (const [n, geht] of [[1, false], [2, true]] as const) {
      const { g, t } = bau("T09", 10, 7, "B", n), e = spawn(g, "blei", 9.5);
      e.baseSpeed = 0;
      run(g, 1);
      expect(e.sog === t.id || !e.alive).toBe(geht);
    }
    const g = arena(), t = place(g, "T09", 10, 7);
    upgrade(g, t, "B", 3);
    kampf(g);
    for (let i = 0; i < 6; i++) spawn(g, "pink", 9 + i * 0.1, ["camo"]);
    run(g, 5);
    expect(t.schrott).toBeGreaterThan(15);
    const n = Math.round(t.schrott * Number(t.stats.spezial.get("schrott")!.wert) * g.mode.kerneFaktor), v = t.counters.kerne;
    beenden(g);
    expect(t.counters.kerne - v).toBe(n);
    expect(t.schrott).toBe(0);
  });
  it("Super-Warp-Trichter saugt einen Zeppelin ein und wirft ihn zurück", () => {
    const { g, t } = bau("T09", 10, 7, "A", 4), w = klotz(g, 10, "moab", 1e6), d = w.dist;
    run(g, 1);
    expect(w.sog).toBe(t.id);
    run(g, 2.5);
    expect(w.sog).toBe(0);
    expect(w.dist).toBeCloseTo(d - 4, 1);
    expect(w.sogSperre).toBeGreaterThan(5);
    const b = klotz(g, 10, "bloonarius");
    run(g, 2);
    expect(b.sog).toBe(0);
  });
  it("Rülpser und Schmelzkugel verbrauchen den Schrott", () => {
    const { g, t } = bau("T09", 10, 7, "B", 4), e = klotz(g, 11, "pink", 1e5);
    t.schrott = 200;
    run(g, 0.1);
    const v = geld(g), s = schaden(e);
    faehig(g, t);
    run(g, 1.5);
    expect(t.schrott).toBe(0);
    expect(geld(g)).toBeGreaterThan(v + 10);
    expect(schaden(e) - s).toBeGreaterThan(100);
    const h = bau("T09", 10, 7, "B", 5), z = klotz(h.g, 24, "pink", 1e6);
    h.t.schrott = 100;
    faehig(h.g, h.t);
    run(h.g, 1.6);
    expect(schaden(z)).toBeGreaterThan(5000);
    expect(h.g.zones.filter((q) => q.kind === ZK.schlacke).length).toBeGreaterThan(3);
  });
  it("Gelände-Sauger fährt den Ballons entgegen und nach der Runde zurück; der Schleifmotor wird wütend", () => {
    const { g, t } = bau("T09", 10, 7, "C", 3), e = klotz(g, 14, "bloonarius");
    run(g, 4);
    expect(t.flug!.x).toBeGreaterThan(12.5);
    e.alive = false;
    const w = bau("T09", 10, 7, "C", 4);
    klotz(w.g, 28);
    for (let i = 0; i < 12; i++) spawn(w.g, "rot", 8 + i * 0.3);
    let wut = 0;
    for (let i = 0; i < 300; i++) { w.g.tick(); wut = Math.max(wut, w.t.wut); }
    expect(wut).toBeGreaterThan(0.15);
  });
  it("Verkauf lässt alle Gefangenen frei", () => {
    const { g, t } = bau("T09", 10, 7), e = spawn(g, "blau", 9.5);
    e.hp = e.hpMax = 1e6;
    run(g, 1);
    expect(e.sog).toBe(t.id);
    g.command({ c: "sell", p: "p1", id: t.id });
    run(g, 0.2);
    expect(e.sog).toBe(0);
    expect(e.y).toBeCloseTo(9 + e.lat, 0);
  });
});

// Kräfte: Vorrat, Platz, Wirkung in der Partie, Spielstand.
import { describe, expect, it } from "vitest";
import type { Command, Game, GameOptions } from "@sim/game";
import { KRAEFTE, KRAFT_MAX, kraftDef, kraftPlatz, sauberesLager, wegpunkt } from "@sim/kraefte";
import { captureState, restoreGame } from "@sim/save";
import type { ModId } from "@sim/types";
import { content, goodSpots, newGame } from "./helpers";

const VORRAT = Object.fromEntries(KRAEFTE.map((k) => [k.id, 5]));
const spiel = (o: Partial<GameOptions> = {}, wissen: string[] = []): Game => newGame({ players: [{ id: "p1", name: "Testaffe", farbe: "#2FBF71", kraefte: { ...VORRAT }, wissen }], debug: true, ...o });
const kraft = (g: Game, id: string, x?: number, y?: number) => g.command({ c: "kraft", p: "p1", kraft: id, x, y } as Command);
const aufWeg = (g: Game, d: number) => { const o = [0, 0, 0]; g.map.paths[0].sample(d, o); return { x: o[0], y: o[1] }; };
const los = (g: Game) => { g.command({ c: "start", p: "p1" }); };
const setze = (g: Game, unit: string, d: number, mods: ModId[] = []) => { const e = g.makeEnemy(content.units.get(unit)!, mods, g.map.paths[0].id, d); return e; };
/** Freier Platz für eine Fläche. */
function platz(g: Game, id: string): { x: number; y: number } {
  const k = kraftDef(id)!;
  for (let y = 1; y < 17; y += 0.5) for (let x = 1; x < 31; x += 0.5) if (!kraftPlatz(g.map, k, x, y, g.belegt(), g.removed)) return { x, y };
  throw new Error("kein Platz für " + id);
}

describe("Kräfte", () => {
  it("Lager säubern: nur bekannte Kräfte, höchstens 99", () => {
    expect(sauberesLager({ geld: 3.7, sturm: 1e9, quatsch: 4, zeit: -1, boost: "x" })).toEqual({ geld: 3, sturm: KRAFT_MAX });
    expect(sauberesLager(null)).toEqual({});
  });

  it("Geldsegen und Reiche Ernte bringen Bananen, der Vorrat sinkt", () => {
    const g = spiel({ modeId: "leicht" }), p = g.players[0], vorher = p.kerne;
    expect(kraft(g, "geld").ok).toBe(true);
    expect([p.kerne - vorher, p.kraefte!.geld, g.stats.kraefte]).toEqual([1000, 4, { geld: 1 }]);
    expect(kraft(g, "ernte").ok).toBe(true);
    expect(kraft(g, "ernte").ok).toBe(false);
    p.kerne = 0;
    los(g);
    for (const s of goodSpots(g, "T01", 3)) { p.kerne = 5000; g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }); }
    p.kerne = 0;
    let n = 0;
    for (let i = 0; i < 60 * 90 && g.phase === "kampf"; i++) { g.tick(); for (const e of g.events) if (e.k === "ernteZahlt") n = e.n; g.events.length = 0; }
    expect(n).toBeGreaterThan(20);
    expect(p.kerne).toBeGreaterThanOrEqual(n * 5 - 5);
    expect(p.kraefte!.ernte).toBe(4);
    p.kraefte!.geld = 0;
    expect(kraft(g, "geld")).toMatchObject({ ok: false, grund: "vorrat" });
  });

  it("Halbe Bananen: Geldsegen gesperrt, wo es keine Zusatzeinnahmen gibt; Sandkasten unbegrenzt", () => {
    const sand = spiel({ modeId: "leicht", artId: "sandkasten" });
    if (sand.mode.sandkasten) { expect(kraft(sand, "geld").ok).toBe(false); const p = platz(sand, "bauer"); expect(kraft(sand, "bauer", p.x, p.y).ok).toBe(true); expect(sand.players[0].kraefte!.bauer).toBe(5); }
  });

  it("nur in der Runde: Sturm, Boost und Zeitstopp", () => {
    const g = spiel();
    for (const id of ["sturm", "boost", "zeit"]) expect(kraft(g, id)).toMatchObject({ ok: false, grund: "phase" });
    const s = goodSpots(g, "T01", 1)[0];
    g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
    los(g); g.tick();
    const t = g.towers[0], rate = t.buffRate;
    expect(kraft(g, "boost").ok).toBe(true);
    g.tick();
    expect(t.buffRate).toBeCloseTo(rate * 2, 6);
    const e = setze(g, "rot", 6), b = setze(g, "moab", 4);
    expect(kraft(g, "zeit").ok).toBe(true);
    const [d, db, zeit] = [e.dist, b.dist, g.roundTime];
    for (let i = 0; i < 60; i++) g.tick();
    expect([e.dist, b.dist, g.roundTime]).toEqual([d, db, zeit]);
    for (let i = 0; i < 60 * 15; i++) g.tick();
    expect(g.roundTime).toBeGreaterThan(zeit + 5);
    expect(t.buffRate).toBeCloseTo(rate, 6);
  });

  it("Super-Affensturm räumt Ballons ab, Bosse trifft er kaum", () => {
    const g = spiel(); los(g);
    const viele = Array.from({ length: 30 }, (_, i) => setze(g, "keramik", 4 + i * 0.3)), moab = setze(g, "zomg", 5);
    const hp = moab.totalHp;
    expect(kraft(g, "sturm").ok).toBe(true);
    for (let i = 0; i < 60 * 3; i++) g.tick();
    expect(viele.some((e) => e.alive && e.def.id === "keramik")).toBe(false);
    expect(hp - moab.totalHp).toBe(1000);
  });

  it("Fallen: Nägel platzen, Kleber bremst, Tarnfalle enttarnt, Mine wartet aufs Luftschiff", () => {
    const g = spiel(); los(g);
    const w = aufWeg(g, 8);
    expect(kraft(g, "naegel", w.x + 0.4, w.y).ok).toBe(true);
    const z = g.zones.find((q) => q.kraft === "naegel")!;
    expect(z.naegel).toBe(20);
    for (let i = 0; i < 30; i++) g.tick();
    setze(g, "blei", z.dist);
    for (let i = 0; i < 30; i++) g.tick();
    expect(z.naegel).toBeLessThan(20);
    const k = aufWeg(g, 14);
    kraft(g, "kleber", k.x, k.y); kraft(g, "tarnfalle", aufWeg(g, 18).x, aufWeg(g, 18).y); kraft(g, "mine", aufWeg(g, 22).x, aufWeg(g, 22).y);
    for (let i = 0; i < 30; i++) g.tick();
    const e = setze(g, "regenbogen", 13.4), c = setze(g, "keramik", 17.5, ["camo"]), m = setze(g, "zomg", 21), hp = m.totalHp;
    expect(c.camo).toBe(true);
    let klebrig = false;
    for (let i = 0; i < 60 * 8; i++) { g.tick(); if (e.alive && e.stickyT > 0) klebrig = true; }
    expect(klebrig).toBe(true);
    expect(c.camo).toBe(false);
    expect(hp - m.totalHp).toBeGreaterThanOrEqual(1500); // die Nägel davor kratzen auch noch
    expect(hp - m.totalHp).toBeLessThan(1520);
    expect(g.zones.some((q) => q.alive && q.kraft === "mine")).toBe(false);
  });

  it("Ponton trägt Landaffen auf dem Wasser, der See trägt Schiffe an Land", () => {
    const karte = content.maps.find((m) => m.wasser?.length)!;
    const g = spiel({ mapId: karte.id }), p = g.players[0];
    p.kerne = 1e5;
    const w = platz(g, "ponton");
    expect(g.map.isWater(w.x, w.y)).toBe(true);
    expect(g.placementReason("T01", w.x, w.y, "p1")).toBe("land");
    expect(kraft(g, "ponton", w.x, w.y).ok).toBe(true);
    expect(g.placementReason("T01", w.x, w.y, "p1")).toBeNull();
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: w.x, y: w.y }).ok).toBe(true);
    const s = platz(g, "see");
    expect(g.placementReason("T27", s.x, s.y, "p1")).toBe("wasser");
    expect(kraft(g, "see", s.x, s.y).ok).toBe(true);
    expect(g.placementReason("T27", s.x, s.y, "p1")).toBeNull();
    expect(g.placementReason("T01", s.x, s.y, "p1")).toBe("land");
    expect(g.imWasser(s.x, s.y)).toBe(true);
    // Spielstand: alles steht wieder da
    const h = restoreGame(content, JSON.parse(JSON.stringify(captureState(g))), { vorrat: { see: 2 } });
    expect(h.objekte.map((o) => [o.art, o.x, o.y])).toEqual(g.objekte.map((o) => [o.art, o.x, o.y]));
    expect(h.towers.length).toBe(1);
    expect(h.players[0].kraefte).toEqual({ see: 2 });
  });

  it("Bananenbauer sammelt ein, Technikroboter löst Fähigkeiten aus", () => {
    const g = spiel({ modeId: "leicht" }), p = g.players[0];
    p.kerne = 1e6;
    const f = goodSpots(g, "T28", 1)[0];
    g.command({ c: "place", p: "p1", tower: "T28", x: f.x, y: f.y });
    let da: { x: number; y: number } | null = null;
    for (let r = 1.4; r < 4 && !da; r += 0.25) for (let a = 0; a < 6.2 && !da; a += 0.3) { const x = Math.round((f.x + Math.cos(a) * r) * 4) / 4, y = Math.round((f.y + Math.sin(a) * r) * 4) / 4; if (!kraftPlatz(g.map, kraftDef("bauer")!, x, y, g.belegt(), g.removed)) da = { x, y }; }
    expect(kraft(g, "bauer", da!.x, da!.y).ok).toBe(true);
    const s = goodSpots(g, "T02", 1)[0];
    g.command({ c: "place", p: "p1", tower: "T02", x: s.x, y: s.y });
    const t = g.towers[1];
    for (let i = 0; i < 4; i++) g.command({ c: "upgrade", p: "p1", id: t.id, path: "B" });
    expect(t.abilityUnlocked).toBe(true);
    let neben: { x: number; y: number } | null = null;
    for (let r = 1; r < 3.5 && !neben; r += 0.25) for (let a = 0; a < 6.2 && !neben; a += 0.3) { const x = Math.round((t.x + Math.cos(a) * r) * 4) / 4, y = Math.round((t.y + Math.sin(a) * r) * 4) / 4; if (!kraftPlatz(g.map, kraftDef("roboter")!, x, y, g.belegt(), g.removed)) neben = { x, y }; }
    expect(kraft(g, "roboter", neben!.x, neben!.y).ok).toBe(true);
    los(g);
    let geholt = 0, tat = 0;
    for (let i = 0; i < 60 * 60; i++) { g.tick(); for (const e of g.events) { if (e.k === "ernte" || (e.k as string) === "bananeWeg") geholt++; if (e.k === "roboter") tat++; } g.events.length = 0; }
    expect(tat).toBeGreaterThan(0);
    expect(g.stats.bananen?.gesammelt ?? geholt).toBeGreaterThan(0);
  });

  it("Pre-Game Prep legt jede Runde frische Nägel ans Ende jedes Wegs", () => {
    const g = spiel({}, ["K11", "K02"]); los(g);
    const z = g.zones.filter((q) => q.alive && q.vorbereitet);
    expect(z.length).toBe(g.map.paths.filter((p) => !g.map.wayById.get(p.id)?.muendetIn).length);
    expect(z[0].naegel).toBe(21);
    expect(wegpunkt(g.map, z[0].x, z[0].y)).toBeTruthy();
    expect(g.players[0].kraefte!.naegel).toBe(5);
  });
});

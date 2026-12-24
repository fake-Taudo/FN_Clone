import { describe, expect, it } from "vitest";
import { Enemy } from "@sim/entities";
import { bestSpots, content, goodSpots, newGame, runRound } from "./helpers";

function spawnAt(g: ReturnType<typeof newGame>, unit: string, dist = 10, mods: string[] = []) {
  // @ts-expect-error interner Zugriff für Tests
  return g.makeEnemy(content.units.get(unit)!, mods, g.map.paths[0].id, dist) as Enemy;
}

describe("Platzierung (5.5)", () => {
  it("lehnt Weg, Rand, Hindernis, Überlappung ab und erlaubt freie Plätze", () => {
    const g = newGame();
    const t = content.tower.get("T01")!;
    const p = g.map.paths[0];
    const pt = [0, 0, 0];
    p.sample(20, pt);
    expect(g.map.checkPlacement(t, pt[0], pt[1], [], g.removed)).toBe("weg");
    expect(g.map.checkPlacement(t, 0.2, 9, [], g.removed)).toBe("rand");
    const h = g.map.def.hindernisse[0];
    expect(g.map.checkPlacement(t, h.position[0], h.position[1], [], g.removed)).toBe("hindernis");
    const spot = bestSpots(g, "T01", 1)[0];
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: spot.x, y: spot.y }).ok).toBe(true);
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: spot.x + 0.5, y: spot.y }).ok).toBe(false);
    expect(g.players[0].kerne).toBe(650 - t.kosten);
  });
  it("Mindestabstand Turmkante zu Wegmitte 0,55", () => {
    const g = newGame();
    const t = content.tower.get("T01")!;
    for (let x = 1; x < 31; x += 0.25) for (let y = 1; y < 17; y += 0.25) {
      if (g.map.checkPlacement(t, x, y, [], g.removed) === null) expect(g.map.pathDistance(x, y)).toBeGreaterThanOrEqual(0.55 + 0.45 - 1e-6);
    }
  });
  it("Hindernis entfernen kostet Kerne, dauert 1,5 s und gibt den Platz frei", () => {
    const g = newGame();
    const h = g.map.def.hindernisse[0];
    expect(g.command({ c: "clear", p: "p1", obstacle: h.id }).ok).toBe(true);
    expect(g.players[0].kerne).toBe(650 - h.preis);
    for (let i = 0; i < 89; i++) g.tick();
    expect(g.removed.has(h.id)).toBe(false);
    g.tick(); g.tick();
    expect(g.removed.has(h.id)).toBe(true);
  });
});

describe("Schaden und Hüllen (6)", () => {
  it("Immunität: 0 Schaden und Hinweis", () => {
    const g = newGame();
    const e = spawnAt(g, "R12");
    expect(g.hit(e, 5, "stich", "p1", null)).toBe(0);
    expect(e.hp).toBe(3);
    expect(g.events.some((x) => x.k === "immun")).toBe(true);
    expect(g.hit(e, 1, "energie", "p1", null)).toBe(1);
    expect(e.hp).toBe(2);
  });
  it("Resistenz halbiert (mindestens 1)", () => {
    const g = newGame();
    const e = spawnAt(g, "R14");
    g.hit(e, 1, "wucht", "p1", null);
    expect(e.hp).toBe(2);
    g.hit(e, 4, "explosion", "p1", null);
    expect(e.hp).toBe(2);
  });
  it("Überschuss schält mehrere Hüllen ab und zahlt jede Hülle", () => {
    const g = newGame();
    const e = spawnAt(g, "R04"); // R04 -> R03 -> R02 -> R01
    const before = g.players[0].kerne;
    g.hit(e, 3, "stich", "p1", null);
    expect(e.alive).toBe(true);
    expect(e.def.id).toBe("R01");
    expect(g.players[0].kerne - before).toBe(3);
  });
  it("mehrere Kinder teilen den Überschuss, Rest an das erste", () => {
    const g = newGame();
    const e = spawnAt(g, "R07"); // -> 2 × R05
    g.hit(e, 4, "stich", "p1", null); // 1 für Hülle, 3 Überschuss: 2 an Kind 1, 1 an Kind 2
    const kids = g.enemies.filter((x) => x.alive);
    expect(kids.length).toBe(2);
    expect(kids.map((k) => k.def.id).sort()).toEqual(["R03", "R04"]);
  });
  it("Gedämpft: −1 pro Treffer, mindestens 1", () => {
    const g = newGame();
    const e = spawnAt(g, "R12", 10, ["gedaempft"]);
    g.hit(e, 1, "wucht", "p1", null);
    expect(e.hp).toBe(2);
    g.hit(e, 2, "wucht", "p1", null);
    expect(e.hp).toBe(1);
    g.hit(e, 2, "wucht", "p1", null, { ignoreDamped: true }); // Hülle weg, 1 Überschuss an das erste Kind
    expect(g.enemies.filter((x) => x.alive).map((x) => x.def.id).sort()).toEqual(["R04", "R05"]);
  });
  it("Markiert: +1 Schaden pro Treffer", () => {
    const g = newGame();
    const e = spawnAt(g, "R12");
    e.markT = 3;
    g.hit(e, 1, "wucht", "p1", null);
    expect(e.hp).toBe(1);
  });
  it("Durchbruch kostet die Rest-HP inklusive Kinder", () => {
    const g = newGame();
    g.command({ c: "start", p: "p1" });
    g.spawnIdx = 1e9;
    g.enemies.length = 0;
    const e = spawnAt(g, "R04", g.map.paths[0].length - 0.01);
    expect(e.totalHp).toBe(4);
    g.tick();
    expect(g.lives).toBe(150 - 4);
  });
});

describe("Partie", () => {
  it("Einstiegstest: 2 × T01 + erstes Upgrade schaffen Runde 1–5 ohne Lebensverlust", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const g = newGame({ runSeed: seed });
      const spots = goodSpots(g, "T01", 2);
      for (const s of spots) expect(g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }).ok).toBe(true);
      expect(g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "B" }).ok).toBe(true);
      expect(g.players[0].kerne).toBeGreaterThanOrEqual(0);
      for (let r = 1; r <= 5; r++) runRound(g);
      expect(g.lives, "Seed " + seed).toBe(150);
      expect(g.round).toBe(6);
    }
  });
  it("Gleiche Befehle => gleiches Ergebnis (Determinismus)", () => {
    const play = () => {
      const g = newGame({ runSeed: 99 });
      const spots = bestSpots(g, "T01", 3);
      for (const s of spots.slice(0, 2)) g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
      for (let r = 1; r <= 8; r++) {
        runRound(g);
        if (g.players[0].kerne > 300) g.command({ c: "upgrade", p: "p1", id: g.towers[0].id, path: "B" });
      }
      return JSON.stringify([g.lives, g.players[0].kerne, g.stats.huellen, g.tickCount, g.towers.map((t) => t.counters)]);
    };
    expect(play()).toBe(play());
  });
  it("Upgrade-Regel und Verkauf", () => {
    const g = newGame();
    g.players[0].kerne = 100000;
    const s = bestSpots(g, "T01", 1)[0];
    g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
    const id = g.towers[0].id;
    for (let i = 0; i < 5; i++) expect(g.command({ c: "upgrade", p: "p1", id, path: "A" }).ok).toBe(true);
    expect(g.command({ c: "upgrade", p: "p1", id, path: "A" }).ok).toBe(false);
    expect(g.command({ c: "upgrade", p: "p1", id, path: "B" }).ok).toBe(true);
    expect(g.command({ c: "upgrade", p: "p1", id, path: "B" }).ok).toBe(true);
    expect(g.command({ c: "upgrade", p: "p1", id, path: "B" }).ok).toBe(false);
    expect(g.command({ c: "upgrade", p: "p1", id, path: "C" }).ok).toBe(false);
    const t = g.towers[0];
    expect(t.stats.schaden).toBe(12);
    expect(t.stats.durchschlag).toBe(90);
    expect(t.abilityUnlocked).toBe(false); // Der Fanclub gehört zu Pfad B
    const invested = t.invested;
    const k = g.players[0].kerne;
    g.command({ c: "sell", p: "p1", id });
    expect(g.players[0].kerne - k).toBe(Math.floor(invested * 0.7));
  });
});

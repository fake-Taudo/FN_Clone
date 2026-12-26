// Boss-Kämpfe: Stufen, Totenköpfe und die Fähigkeiten der sieben Bosse.
import { describe, expect, it } from "vitest";
import { bossWerte } from "@sim/bosse";
import type { Enemy } from "@sim/entities";
import type { Game } from "@sim/game";
import { matchReport } from "@sim/report";
import { makeSnapshot } from "@sim/snapshot";
import { bossArtId, bossLohn, partieModus } from "@sim/spielarten";
import { BOSS_RUNDEN, generateRound } from "@sim/waves";
import { arena, fight, place, run, spawn } from "../fixtures";
import { content as c } from "../helpers";

const solo = { players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }] };
/** Kampf gegen einen Boss auf der geraden Testkarte. */
function kampf(id: string, elite = false, runde = 40): { g: Game; b: Enemy } {
  const g = arena({ ...solo, artId: bossArtId(id, elite) });
  g.round = runde;
  fight(g);
  g.lives = 1e9;
  return { g, b: spawn(g, id, 8) };
}
const leben = (g: Game, id: string) => g.enemies.filter((e) => e.alive && e.def.id === id);
/** Nimmt dem Boss Leben bis zum nächsten Totenkopf. */
function kopf(g: Game, b: Enemy): void {
  const vor = b.boss!.weg;
  for (let i = 0; i < 4000 && b.alive && b.boss!.weg === vor; i++) { if (b.invulnT > 0) b.invulnT = 0; b.klasse = null; g.hit(b, Math.max(1, b.hpMax / 50), "wucht"); }
}

describe("Boss-Kampf", () => {
  it("jeder Boss kommt in den Runden 40, 60, 80, 100 und 120, jedes Mal stärker", () => {
    expect(c.bosses.map((b) => b.id)).toEqual(["bloonarius", "lych", "vortex", "dreadbloon", "phayze", "blastapopoulos", "diamondback"]);
    for (const d of c.bosses) for (const elite of [false, true]) {
      const mode = partieModus(c, "mittel", bossArtId(d.id, elite));
      const da = [];
      for (let r = 1; r <= 140; r++) { const p = generateRound(c, { map: c.map.get("M01")!, mode }, r); if (p.preview.boss) da.push([r, p.preview.boss.stufe]); }
      expect(da).toEqual(BOSS_RUNDEN.map((r, i) => [r, i + 1]));
      for (let s = 2; s <= 5; s++) expect(bossWerte(d, s, elite, 1).huelle).toBeGreaterThan(bossWerte(d, s - 1, elite, 1).huelle);
      expect(bossWerte(d, 1, elite, 4).huelle).toBe(Math.round(bossWerte(d, 1, elite, 1).huelle * 1.6));
    }
  });

  it("normale Spiele haben keinen Boss", () => {
    for (const id of ["leicht", "mittel", "schwer"]) for (let r = 1; r <= 140; r++) expect(generateRound(c, { map: c.map.get("M01")!, mode: c.mode.get(id)! }, r).preview.boss).toBeNull();
  });

  it("ein Schlag reicht höchstens bis zum nächsten Totenkopf, nach dem letzten ist der Boss besiegt", () => {
    const { g, b } = kampf("bloonarius"), marken: number[] = [];
    for (let i = 0; i < 3; i++) { g.hit(b, 1e9, "stich"); marken.push(Math.round((b.hp / b.hpMax) * 100)); }
    expect([marken, b.boss!.weg]).toEqual([[75, 50, 25], 3]);
    g.hit(b, 1e9, "stich");
    expect([b.alive, g.stats.bossStufe]).toEqual([false, 1]);
    g.enemies.forEach((e) => { e.alive = false; });
    run(g, 0.2);
  });

  it("Bosse lassen sich nicht aufhalten und zählen im Zustandsbild", () => {
    const { g, b } = kampf("bloonarius"), vor = b.dist;
    b.freezeT = b.haltT = 5; b.slowT = 5; b.slowPct = 0.8;
    run(g, 1);
    expect(b.dist).toBeGreaterThan(vor);
    const h = makeSnapshot(g, -1).hud.boss!;
    expect([h.unit, h.stufe, h.elite, h.marks, h.frist]).toEqual(["bloonarius", 1, false, [0.75, 0.5, 0.25], 59]);
  });

  it("kommt der Boss durch, ist die Partie verloren", () => {
    const { g, b } = kampf("bloonarius");
    b.dist = 30.9; run(g, 6);
    expect(g.phase).toBe("niederlage");
  });

  it("solange der Boss lebt, geht es mit der nächsten Runde weiter; nach 20 Runden ist Schluss", () => {
    const { g, b } = kampf("bloonarius");
    b.baseSpeed = 0; g.roundTime = 10;
    run(g, 0.1);
    expect([g.phase, g.round]).toEqual(["kampf", 41]);
    g.round = 59; g.enemies.forEach((e) => { if (e !== b) e.alive = false; }); g.spawnIdx = g.plan!.spawns.length; g.roundTime = 10;
    run(g, 0.1);
    expect(g.phase).toBe("niederlage");
  });

  it("Stufe 5 besiegt: Sieg, dazu Affengeld je Stufe", () => {
    const { g, b } = kampf("vortex", true, 120);
    b.baseSpeed = 0;
    for (let i = 0; i < 12 && b.alive; i++) { b.invulnT = 0; g.hit(b, 1e12, "stich"); }
    expect(b.alive).toBe(false);
    g.enemies.forEach((e) => { e.alive = false; });
    run(g, 5);
    expect([g.phase, g.stats.affengeld]).toEqual(["sieg", bossLohn(true, 5)]);
    // XP gibt es für die gespielten Runden, und ein freies Spiel schließt sich nicht an
    expect(matchReport(g)).toMatchObject({ ergebnis: "sieg", geschafft: g.round, runde: g.round });
    expect(g.command({ c: "freispiel", p: "p1" }).ok).toBe(false);
  });
});

describe("Fähigkeiten der Bosse", () => {
  it("Bloonarius: je Prozent Leben Ballons, am Totenkopf ein ganzer Schwall", () => {
    const { g, b } = kampf("bloonarius");
    g.hit(b, b.hpMax * 0.03, "stich");
    expect(leben(g, "gruen").length).toBe(9);
    expect(leben(g, "gruen").every((e) => e.gefolge && e.ohneGeld)).toBe(true);
    kopf(g, b); run(g, 7);
    expect(g.stats.begegnet.keramik).toBe(30);
  });
  it("Lych: heilt sich, wird am Totenkopf unverwundbar, bis seine Seelen platzen, und halbiert den Verkaufswert", () => {
    const { g, b } = kampf("lych"), t = place(g, "T01", 20, 5), wert = g.sellFor(t);
    expect(wert).toBeLessThan(t.invested * 0.6);
    g.hit(b, b.hpMax * 0.1, "stich");
    const vor = b.hp; b.baseSpeed = 0; run(g, 9.2);
    expect(b.hp).toBeGreaterThan(vor);
    kopf(g, b);
    expect(leben(g, "seele").length).toBe(3);
    expect(g.hit(b, 100, "stich")).toBe(0);
    for (const s of leben(g, "seele")) while (s.alive) g.hit(s, 1e6, "stich");
    run(g, 0.1);
    expect(g.hit(b, 100, "stich")).toBeGreaterThan(0);
  });
  it("Vortex: schiebt Ballons hinter sich an, löscht Geschosse und lähmt Türme", () => {
    const { g, b } = kampf("vortex"), hinten = spawn(g, "rot", 3), vorn = spawn(g, "rot", 20), t = place(g, "X01", 9, 7);
    b.baseSpeed = 0;
    run(g, 0.5);
    expect(hinten.wind).toBeGreaterThan(2);
    expect(vorn.wind).toBe(1);
    kopf(g, b);
    expect(t.stunT).toBeGreaterThan(15);
  });
  it("Dreadbloon: Panzer bremst ihn, danach gelten Blei-Immunitäten; eine Turmgruppe richtet nichts aus", () => {
    const { g, b } = kampf("dreadbloon");
    expect(b.schild).toBeGreaterThan(0);
    expect(b.speedF).toBeCloseTo(0.3);
    const affe = place(g, "T01", 20, 5);
    b.klasse = "Primär";
    expect(g.hit(b, 5, "stich", "p1", affe)).toBe(0);
    g.hit(b, b.schild, "wucht");
    expect([b.schild, b.speedF, b.immun.includes("stich")]).toEqual([0, 1, true]);
    const k = b.klasse;
    kopf(g, b);
    expect(b.schild).toBe(b.schildMax);
    expect(b.klasse).not.toBe(k);
    run(g, 3);
    expect(leben(g, "gestein").length).toBeGreaterThan(0);
  });
  it("Phayze: getarnt, springt am Totenkopf vor und lässt ein Portal zurück", () => {
    const { g, b } = kampf("phayze"), vor = b.dist;
    expect(b.camo).toBe(true);
    g.hit(b, b.schild, "wucht");
    kopf(g, b);
    expect(b.dist).toBeGreaterThan(vor + 1);
    expect(g.riss!.dist).toBeCloseTo(vor, 0);
    expect(b.schild).toBe(b.schildMax);
  });
  it("Blastapopoulos: überhitzt durch Treffer und lähmt dann alle Türme, Reichweite sinkt", () => {
    const { g, b } = kampf("blastapopoulos"), t = place(g, "X01", 25, 5), weit = t.range;
    run(g, 0.1);
    expect(t.range).toBeLessThan(weit);
    for (let i = 0; i < 400 && t.stunT <= 0; i++) g.hit(b, 1, "stich");
    expect(t.stunT).toBeGreaterThan(3);
    g.hit(b, 1e9, "stich");
    b.alive = false; run(g, 0.1);
  });
  it("Diamondback: Glieder folgen dem Kopf und geben Treffer weiter, der Schwanz hat einen Schild", () => {
    const { g, b } = kampf("diamondback");
    run(g, 100);
    const l = leben(g, "glied");
    expect(l.length).toBe(6);
    for (const x of l) if (x.portalT <= 0) expect(Math.hypot(x.x - b.x, x.y - b.y)).toBeLessThan(1.3 * x.platz + 0.2);
    const hp = b.hp;

    g.hit(l[0], 7, "stich");
    expect(b.hp).toBe(hp - 7);
    const ende = l[l.length - 1]; ende.portalT = 0;
    g.hit(ende, ende.schild, "wucht");
    expect(b.boss!.offen).toBeGreaterThan(50);
    const h2 = b.hp; g.hit(b, 5, "stich");
    expect(b.hp).toBe(h2 - 10);
  });
});

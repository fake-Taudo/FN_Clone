// Ballons und Runden wie in der Vorlage: Stärke, Bananen, Rundenbonus, erste Auftritte, Zusätze und spätes Spiel.
import { describe, expect, it } from "vitest";
import { bananenGesamt, huelleVon, luftschiffStaerke, rundenBonus, staerkeVon, tempoStaerke } from "@sim/balance";
import { partieModus } from "@sim/spielarten";
import type { ModeDef } from "@sim/types";
import { FESTE_RUNDEN, generateRound, goldRunde, goldWerte, neuInRunde, rundenGruppen } from "@sim/waves";
import { content as c, newGame } from "../helpers";
import { arena, fight, pin, run, spawn } from "../fixtures";
import pruef from "./runden-pruefwerte.json";

const mittel = c.mode.get("mittel")!, alternativ = { ...mittel, alternativ: true } as ModeDef;
const M01 = c.map.get("M01")!;
const mods = (m?: string) => [...(m ?? "")].map((x) => ({ c: "camo", r: "regrow", f: "fortified" })[x] as "camo" | "regrow" | "fortified");

describe("Feste Runden", () => {
  for (const [name, mode, soll] of [["normal", mittel, pruef.normal], ["alternativ", alternativ, pruef.alternativ]] as const) {
    it(`Stärke, Bananen und Bonus jeder Runde stimmen (${name})`, () => {
      expect(soll.length).toBe(140);
      const falsch: string[] = [];
      soll.forEach(([rbe, geld, bonus], i) => {
        const r = i + 1;
        let staerke = 0, bananen = 0;
        for (const [id, n, , , m] of rundenGruppen(c, mode, r)) { staerke += n * staerkeVon(c, id, mods(m), r); bananen += n * bananenGesamt(c, id, r, mode); }
        if (Math.abs(staerke - rbe) > Math.max(1, rbe * 0.002)) falsch.push(`R${r} Stärke ${staerke} statt ${rbe}`);
        // Die Quelle nennt für die alternativen Runden ab 71 keine Bananen und rechnet ab Runde 121 mit 4 statt 2 %
        if (geld && r <= 120 && Math.abs(bananen - geld) > Math.max(1, geld * 0.01)) falsch.push(`R${r} Bananen ${bananen} statt ${geld}`);
        if (bonus && rundenBonus(c, r, mode) !== bonus) falsch.push(`R${r} Bonus ${rundenBonus(c, r, mode)} statt ${bonus}`);
      });
      expect(falsch).toEqual([]);
    });
  }

  it("ist in jedem Spiel gleich und auf jeder Karte gleich stark", () => {
    for (const r of [1, 24, 63, 100, 137, 200]) {
      const a = generateRound(c, { map: M01, mode: mittel }, r), b = generateRound(c, { map: c.map.get("M05")!, mode: mittel }, r);
      expect(a.spawns.map((s) => [s.t, s.unit, s.mods.join()])).toEqual(b.spawns.map((s) => [s.t, s.unit, s.mods.join()]));
    }
  });

  it("neue Ballons kommen in den Runden aus der Vorlage", () => {
    for (const d of c.enemies) if (d.klasse !== "sonder") expect([d.id, neuInRunde(c, mittel, d.abRunde).includes(d.id)]).toEqual([d.id, true]);
    const erste = (test: (g: ReturnType<typeof rundenGruppen>[number]) => boolean) => { for (let r = 1; r <= FESTE_RUNDEN; r++) if (rundenGruppen(c, mittel, r).some(test)) return r; return 0; };
    expect(erste((g) => (g[4] ?? "").includes("c"))).toBe(24);
    expect([erste((g) => g[0] === "moab"), erste((g) => g[0] === "bfb"), erste((g) => g[0] === "zomg"), erste((g) => g[0] === "ddt"), erste((g) => g[0] === "bad")]).toEqual([40, 60, 80, 90, 100]);
  });

  it("nach Runde 140 geht es weiter und wird immer mehr", () => {
    const kraft = (r: number) => rundenGruppen(c, mittel, r).reduce((a, [id, n, , , m]) => a + n * staerkeVon(c, id, mods(m), r), 0);
    expect(kraft(180)).toBeGreaterThan(kraft(140));
    expect(kraft(220)).toBeGreaterThan(kraft(180) * 1.5);
    expect(generateRound(c, { map: M01, mode: mittel }, 300).spawns.length).toBeLessThan(1500);
  });
});

describe("Stärke der Ballons", () => {
  it("RBE wie in der Vorlage", () => {
    const s = (id: string, r = 1, m: string = "") => staerkeVon(c, id, mods(m), r);
    expect([s("rot"), s("blau"), s("gruen"), s("gelb"), s("pink")]).toEqual([1, 2, 3, 4, 5]);
    expect([s("schwarz"), s("weiss"), s("lila"), s("zebra"), s("blei"), s("regenbogen"), s("keramik")]).toEqual([11, 11, 11, 23, 23, 47, 104]);
    expect([s("moab"), s("bfb"), s("zomg"), s("ddt"), s("bad")]).toEqual([616, 3164, 16656, 816, 55760]);
    expect([s("keramik", 81), s("blei", 1, "f"), s("keramik", 1, "f")]).toEqual([68, 26, 114]);
  });
  it("Luftschiffe werden ab Runde 81 stärker, alles wird schneller", () => {
    expect([80, 81, 100, 124, 150].map((r) => Math.round(luftschiffStaerke(r) * 100) / 100)).toEqual([1, 1.02, 1.4, 2.6, 6.5]);
    expect([80, 81, 100, 101].map((r) => Math.round(tempoStaerke(r) * 100) / 100)).toEqual([1, 1.02, 1.4, 1.6]);
    expect(huelleVon(c.units.get("moab")!, false, 100)).toBe(280);
    expect(huelleVon(c.units.get("moab")!, true, 80, 2)).toBe(800);
  });
});

describe("Schichten im Spiel", () => {
  it("ein Keramik-Ballon zerfällt Schicht für Schicht und bringt alle Bananen", () => {
    const g = fight(arena()); g.players.forEach((p) => { p.kerne = 0; });
    const e = spawn(g, "keramik", 10); pin(e);
    expect(e.totalHp).toBe(104);
    let n = 0;
    while (g.enemies.some((x) => x.alive) && n++ < 500) for (const x of g.enemies.slice()) if (x.alive) g.hit(x, 1, "explosion");
    for (const x of g.enemies.slice()) if (x.alive) g.hit(x, 99, "energie");
    expect(g.stats.huellen).toBe(95);
  });
  it("Immunitäten: Blei, Schwarz, Weiß, Lila, Zebra, DDT", () => {
    const g = fight(arena());
    const trifft = (id: string, art: Parameters<typeof g.hit>[2]) => { const e = spawn(g, id, 10); return g.hit(e, 1, art) > 0; };
    expect([trifft("blei", "stich"), trifft("blei", "explosion"), trifft("schwarz", "explosion"), trifft("schwarz", "stich"), trifft("weiss", "frost"), trifft("lila", "energie"), trifft("lila", "hitze"), trifft("zebra", "explosion"), trifft("zebra", "frost"), trifft("ddt", "stich"), trifft("ddt", "explosion")])
      .toEqual([false, true, false, true, false, false, false, false, false, false, false]);
  });
  it("Regrow: wächst alle 3 Sekunden eine Schicht nach und bringt dafür keine Bananen mehr", () => {
    const g = fight(arena({ players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }] }));
    const e = spawn(g, "gelb", 5, ["regrow"]); pin(e);
    g.players[0].kerne = 0;
    g.hit(e, 2, "stich");
    expect([e.def.id, g.players[0].kerne]).toEqual(["blau", 2]);
    run(g, 3.1);
    expect(e.def.id).toBe("gruen");
    run(g, 6);
    expect([e.def.id, e.totalHp]).toEqual(["gelb", 4]);
    g.hit(e, 2, "stich");
    expect(g.players[0].kerne).toBe(2);
    g.hit(e, 9, "stich");
    expect([e.alive, g.players[0].kerne]).toEqual([false, 4]);
  });
  it("Regrow vermehrt sich nicht endlos: alle Nachkommen zusammen wachsen höchstens das Dreifache nach", () => {
    const g = fight(arena()), wurzel = spawn(g, "regenbogen", 5, ["regrow"]);
    let platzt = 0, meiste = 0;
    // Zwei Minuten lang platzt von jedem Ballon nur die äußerste Schicht, sobald er nachgewachsen ist
    for (let i = 0; i < 40; i++) {
      for (const e of g.enemies.filter((x) => x.alive)) { pin(e); if (!e.ahnen.length || e.nach) platzt += g.hit(e, 1, "wucht"); }
      run(g, 3.1);
      meiste = Math.max(meiste, g.enemies.length);
    }
    expect(meiste).toBeGreaterThan(4);
    expect(meiste).toBeLessThan(20);
    expect(platzt).toBeLessThanOrEqual(4 * 47);
    expect(wurzel.stamm!.rest).toBeLessThan(24);
    for (const e of [...g.enemies]) for (let i = 0; i < 60 && e.alive; i++) g.hit(e, 1, "wucht");
  });
  it("Fortified gibt mehr Leben, Zusätze gehen an die Kinder weiter", () => {
    const g = fight(arena());
    const e = spawn(g, "keramik", 10, ["camo", "fortified"]);
    expect([e.hp, e.camo]).toEqual([20, true]);
    g.hit(e, 20, "stich");
    const k = g.enemies.filter((x) => x.alive);
    expect(k.map((x) => [x.def.id, x.camo, x.fort])).toEqual([["regenbogen", true, false], ["regenbogen", true, false]]);
    const m = spawn(g, "bfb", 15, ["fortified"]);
    expect(m.hp).toBe(1400);
    g.hit(m, 1400, "stich");
    expect(g.enemies.filter((x) => x.alive && x.def.id === "moab").map((x) => x.hpMax)).toEqual([400, 400, 400, 400]);
  });
  it("ein durchgekommener Ballon kostet so viele Leben, wie er noch Schichten hat", () => {
    const g = fight(arena()), vor = g.lives;
    spawn(g, "regenbogen", 28.9); run(g, 2);
    expect(vor - g.lives).toBe(47);
  });
  it("BAD lässt sich nicht bremsen, einfrieren oder zurückstoßen", async () => {
    const { applyStatus, NO_SRC } = await import("@sim/combat");
    const g = fight(arena()), e = spawn(g, "bad", 10);
    for (const [id, p] of [["langsam", { staerke: 0.5, dauer: 3 }], ["frost", { chance: 1, dauer: 2 }], ["rueckstoss", { weite: 1 }], ["halt", { dauer: 2 }]] as const) expect(applyStatus(g, e, id, p, NO_SRC)).toBe(false);
    expect(g.enemies[0].dist).toBeCloseTo(11, 5);
  });
});

describe("Goldener Ballon", () => {
  it("kommt ab Runde 21 einmal in zehn Runden, nicht auf CHIMPS und nicht im Sandkasten", () => {
    for (let b = 0; b < 6; b++) expect(Array.from({ length: 10 }, (_, i) => goldRunde(mittel, "M01", 5, 21 + b * 10 + i)).filter(Boolean).length).toBe(b < 4 ? 1 : 0);
    const schwer = partieModus(c, "schwer", "schimpansen");
    for (let r = 21; r < 90; r++) expect(goldRunde(schwer, "M01", 5, r)).toBe(false);
  });
  it("hält je Treffer nur einen Schaden aus und bringt Affengeld am Rundenende", () => {
    const g = fight(arena({ players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }] }));
    g.round = 25;
    const e = spawn(g, "gold", 5);
    expect([e.hpMax, goldWerte(c, 25).huelle]).toEqual([8, 8]);
    for (let i = 0; i < 40 && e.alive; i++) { g.hit(e, 50, "stich"); run(g, 1); pin(e); }
    expect(e.alive).toBe(false);
    run(g, 2);
    expect(g.stats.affengeld).toBeGreaterThan(0);
  });
});

describe("Partie", () => {
  it("zahlt nach jeder Runde den Rundenbonus", () => {
    const g = newGame(), vor = g.players[0].kerne;
    fight(g); run(g, 3);
    expect(g.phase).toBe("bau");
    expect(g.players[0].kerne - vor).toBe(101);
  });
});

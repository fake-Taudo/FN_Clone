// Besondere Dinge auf den Karten nach Vorlage: die Presse (Schrottplatz) und die Tannen mit Rundenschild (Tannenhof).
import { describe, expect, it } from "vitest";
import { type CommandResult, type Game } from "@sim/game";
import { PRESSE_FALL, unterPresse } from "@sim/presse";
import { captureState, restoreGame, type SaveState } from "@sim/save";
import { makeHud } from "@sim/snapshot";
import { validCommand } from "../packages/server/src/validate";
import { content as c, newGame } from "./helpers";

const erg = (r: CommandResult) => r as { ok: boolean; grund?: string; text?: string };
const sek = (g: Game, s: number) => { for (let i = 0; i < s * 60; i++) { g.tick(); g.events.length = 0; } };

describe("Presse auf dem Schrottplatz", () => {
  const spiel = () => newGame({ mapId: "M23", modeId: "leicht" }), presse = c.map.get("M23")!.presse!;
  const druck = (g: Game) => erg(g.command({ c: "presse", p: "p1" }));
  /** Lässt die erste Runde laufen, bis mindestens ein Ballon unter der Platte ist. */
  const bisDrunter = (g: Game) => { for (let i = 0; i < 60 * 90 && !g.enemies.some((e) => e.alive && unterPresse(presse, e)); i++) { g.tick(); g.events.length = 0; } return g.enemies.filter((e) => e.alive && unterPresse(presse, e)).length; };

  it("geht nur, während Ballons unterwegs sind, und nur auf Karten mit Presse", () => {
    const g = spiel(); expect(druck(g)).toMatchObject({ ok: false, grund: "phase" });
    const ohne = newGame({ mapId: "M01", modeId: "leicht" }); ohne.command({ c: "start", p: "p1" }); expect(druck(ohne)).toMatchObject({ ok: false, grund: "presse" });
  });

  it("zerquetscht alle Ballons darunter, sonst keinen, und kostet nichts", () => {
    const g = spiel(); g.command({ c: "start", p: "p1" }); expect(bisDrunter(g)).toBeGreaterThan(0);
    const geld = g.players[0].kerne; expect(druck(g).ok).toBe(true); expect(g.events.some((e) => e.k === "presse")).toBe(true); expect(g.players[0].kerne).toBe(geld);
    for (let i = 0; i < Math.ceil(PRESSE_FALL * 60) - 2; i++) g.tick();
    const drunter = g.enemies.filter((e) => e.alive && unterPresse(presse, e)).map((e) => e.id), draussen = g.enemies.filter((e) => e.alive && !unterPresse({ ...presse, breite: presse.breite + 2, tiefe: presse.tiefe + 2 }, e)).map((e) => e.id);
    expect(drunter.length).toBeGreaterThan(0); sek(g, 0.1);
    const lebt = new Set(g.enemies.filter((e) => e.alive).map((e) => e.id)); expect(drunter.filter((id) => lebt.has(id))).toEqual([]); expect(draussen.filter((id) => !lebt.has(id))).toEqual([]);
  });

  it("einmal je Runde: Der Knopf ist danach gesperrt und in der nächsten Runde wieder frei, auch nach dem Laden", () => {
    const g = spiel(); g.command({ c: "start", p: "p1" }); expect(makeHud(g).presseWeg).toBe(false);
    expect(druck(g).ok).toBe(true); expect(druck(g)).toMatchObject({ ok: false, grund: "presse" }); expect(makeHud(g).presseWeg).toBe(true);
    for (let i = 0; i < 60 * 200 && g.phase === "kampf"; i++) { for (const e of g.enemies.slice()) if (e.alive) g.hit(e, 1e7, "wucht", "p1"); g.tick(); g.events.length = 0; }
    expect(g.round).toBe(2); const r = restoreGame(c, JSON.parse(JSON.stringify(captureState(g))) as SaveState); expect(makeHud(r).presseWeg).toBe(false);
    r.command({ c: "start", p: "p1" }); expect(druck(r).ok).toBe(true);
  });

  it("der Koop-Server kennt den Befehl", () => { expect(validCommand({ c: "presse", p: "fremd" })).toEqual({ c: "presse", p: "" }); });
});

describe("Tannen mit Rundenschild im Tannenhof", () => {
  const def = c.map.get("M25")!, baum = (n: number) => def.hindernisse.find((o) => o.runde === n)!;
  const spiel = () => { const g = newGame({ mapId: "M25", modeId: "leicht" }); g.players[0].kerne = 100_000; return g; };
  const frei = (g: Game, n: number) => erg(g.command({ c: "place", p: "p1", tower: "T01", x: baum(n).position[0], y: baum(n).position[1] })).ok;
  const weiter = (g: Game) => { g.command({ c: "start", p: "p1" }); for (let i = 0; i < 60 * 200 && g.phase === "kampf"; i++) { for (const e of g.enemies.slice()) if (e.alive) g.hit(e, 1e7, "wucht", "p1"); g.tick(); } };

  it("trägt jede Zahl von 1 bis 24 genau einmal", () => { expect(def.hindernisse.map((o) => o.runde).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 24 }, (_, i) => i + 1)); });

  it("jeder Baum fällt in seiner Runde von selbst, danach ist dort Platz; kaufen kann man ihn nicht", () => {
    const g = spiel(); expect(g.round).toBe(1); expect([...g.removed]).toEqual([baum(1).id]); expect(frei(g, 1)).toBe(true);
    expect(erg(g.command({ c: "clear", p: "p1", obstacle: baum(3).id }))).toMatchObject({ ok: false, grund: "hindernis" });
    g.events.length = 0; weiter(g); expect(g.round).toBe(2); expect(g.events.some((e) => e.k === "cleared" && e.obstacle === baum(2).id)).toBe(true); expect(frei(g, 2)).toBe(true); expect(frei(g, 3)).toBe(false);
    weiter(g); expect(g.removed.size).toBe(3); expect(frei(g, 3)).toBe(true);
  });

  it("bleibt nach dem Laden richtig und gilt auch, wenn die Partie später beginnt", () => {
    const g = spiel(); weiter(g); weiter(g); const r = restoreGame(c, JSON.parse(JSON.stringify(captureState(g))) as SaveState);
    expect([...r.removed].sort()).toEqual([1, 2, 3].map((n) => baum(n).id).sort());
    const spaet = newGame({ mapId: "M25", modeId: "leicht", artId: "luftablassen" }); expect(spaet.round).toBe(31); expect(spaet.removed.size).toBe(24);
  });
});

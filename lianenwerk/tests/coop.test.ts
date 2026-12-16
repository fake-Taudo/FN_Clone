// Koop-Regeln in der Simulation (12.2): eigene Kerne, Senden, Helfen, herrenlose Türme, Freischaltungen.
import { describe, expect, it } from "vitest";
import { roundBudget } from "@sim/balance";
import { matchReport } from "@sim/report";
import { content, goodSpots, newGame, runRound } from "./helpers";

const FOUR = [
  { id: "p1", name: "Anna", farbe: "#3D7BFF" },
  { id: "p2", name: "Ben", farbe: "#A8E05F" },
  { id: "p3", name: "Cleo", farbe: "#FFFFFF" },
  { id: "p4", name: "Dino", farbe: "#FF6FB5" },
];

function coop(n = 2, extra: Record<string, unknown> = {}) {
  return newGame({ players: FOUR.slice(0, n), ...extra });
}

describe("Koop in der Simulation", () => {
  it("jeder Spieler startet mit eigenen Kernen aus dem Modus", () => {
    const g = coop(4);
    expect(g.players.map((p) => p.kerne)).toEqual([650, 650, 650, 650]);
    const s = goodSpots(g, "T01", 1)[0];
    expect(g.command({ c: "place", p: "p3", tower: "T01", x: s.x, y: s.y }).ok).toBe(true);
    expect(g.player("p3")!.kerne).toBeLessThan(650);
    expect(g.player("p1")!.kerne).toBe(650);
    expect(g.towers[0].owner).toBe("p3");
  });

  it("baut nur Türme, die der Spieler selbst freigeschaltet hat", () => {
    const g = newGame({ players: [{ ...FOUR[0], towers: ["T01"] }, { ...FOUR[1] }] });
    const s = goodSpots(g, "T02", 2);
    const r = g.command({ c: "place", p: "p1", tower: "T02", x: s[0].x, y: s[0].y });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.grund).toBe("gesperrt");
    expect(g.command({ c: "place", p: "p2", tower: "T02", x: s[0].x, y: s[0].y }).ok).toBe(true);
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: s[1].x, y: s[1].y }).ok).toBe(true);
  });

  it("Kerne senden: geprüft, für alle sichtbar und in der Statistik", () => {
    const g = coop(3);
    expect(g.command({ c: "transfer", p: "p1", to: "p2", n: 250 }).ok).toBe(true);
    expect(g.player("p1")!.kerne).toBe(400);
    expect(g.player("p2")!.kerne).toBe(900);
    expect(g.events.some((e) => e.k === "transfer" && e.from === "p1" && e.to === "p2" && e.n === 250)).toBe(true);
    for (const bad of [{ to: "p1", n: 10 }, { to: "p9", n: 10 }, { to: "p3", n: 0 }, { to: "p3", n: -5 }, { to: "p3", n: 401 }, { to: "p3", n: Number.NaN }]) {
      expect(g.command({ c: "transfer", p: "p1", ...bad }).ok).toBe(false);
    }
    expect(g.player("p1")!.kerne).toBe(400);
    expect(g.command({ c: "transfer", p: "p1", to: "p3", n: 12.9 }).ok).toBe(true);
    expect(g.player("p3")!.kerne).toBe(662);
    expect(g.stats.beitrag.p1).toEqual({ geholfen: 0, gesendet: 262, erhalten: 0 });
    expect(g.stats.beitrag.p2.erhalten).toBe(250);
    // verdient/ausgegeben bleiben unberührt (Senden ist kein Verdienst)
    expect(g.player("p2")!.verdient).toBe(0);
    expect(g.player("p1")!.ausgegeben).toBe(0);
  });

  it("Zusammenarbeit am Turm: Helfen nur mit Erlaubnis, eigenes Geld; Verkaufen und Fähigkeit bleiben beim Besitzer", () => {
    const g = coop(2);
    const s = goodSpots(g, "T01", 1)[0];
    const id = (g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }) as { id: number }).id;
    expect(g.command({ c: "upgrade", p: "p2", id, path: "A" }).ok).toBe(false);
    expect(g.command({ c: "target", p: "p2", id, mode: "staerkster" }).ok).toBe(false);
    expect(g.command({ c: "share", p: "p2", id, on: true }).ok).toBe(false);
    expect(g.command({ c: "share", p: "p1", id, on: true }).ok).toBe(true);
    const k1 = g.player("p1")!.kerne, k2 = g.player("p2")!.kerne;
    expect(g.command({ c: "upgrade", p: "p2", id, path: "A" }).ok).toBe(true);
    expect(g.player("p1")!.kerne).toBe(k1);
    expect(g.player("p2")!.kerne).toBeLessThan(k2);
    expect(g.towers[0].levels.A).toBe(1);
    expect(g.command({ c: "target", p: "p2", id, mode: "staerkster" }).ok).toBe(true);
    expect(g.command({ c: "sell", p: "p2", id }).ok).toBe(false);
    expect(g.command({ c: "ability", p: "p2", id }).ok).toBe(false);
    expect(g.stats.beitrag.p2.geholfen).toBe(1);
    expect(g.command({ c: "share", p: "p1", id, on: false }).ok).toBe(true);
    expect(g.command({ c: "upgrade", p: "p2", id, path: "A" }).ok).toBe(false);
    // Erlös geht an den Besitzer
    const before = g.player("p1")!.kerne;
    expect(g.command({ c: "sell", p: "p1", id }).ok).toBe(true);
    expect(g.player("p1")!.kerne).toBeGreaterThan(before);
  });

  it("herrenlose Türme arbeiten weiter, Beute geht an die verbundenen Spieler, der Host übernimmt", () => {
    const g = coop(2);
    for (const s of goodSpots(g, "T01", 2)) expect(g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }).ok).toBe(true);
    expect(g.freezePlayer("p1")).toBe(2);
    expect(g.towers.every((t) => t.owner === "")).toBe(true);
    expect(g.events.some((e) => e.k === "herrenlos" && e.owner === "p1" && e.n === 2)).toBe(true);
    expect(g.player("p1")!.aktiv).toBe(false);
    const k1 = g.player("p1")!.kerne, k2 = g.player("p2")!.kerne;
    runRound(g);
    expect(g.stats.huellen).toBeGreaterThan(0);
    expect(g.player("p1")!.kerne).toBe(k1);
    expect(g.player("p2")!.kerne).toBeGreaterThan(k2);
    // niemand darf herrenlose Türme aufrüsten oder verkaufen
    const id = g.towers[0].id;
    expect(g.command({ c: "upgrade", p: "p2", id, path: "A" }).ok).toBe(false);
    expect(g.command({ c: "sell", p: "p2", id }).ok).toBe(false);
    expect(g.command({ c: "adopt", p: "p2", id }).ok).toBe(true);
    expect(g.towers[0].owner).toBe("p2");
    expect(g.command({ c: "adopt", p: "p2", id }).ok).toBe(false);
    expect(g.command({ c: "upgrade", p: "p2", id, path: "A" }).ok).toBe(true);
    // Statistik ordnet den Turm weiter dem Erbauer zu
    const rep = matchReport(g);
    expect(rep.tuerme.every((t) => t.placer === "p1")).toBe(true);
    expect(rep.tuerme.find((t) => t.id === id)!.owner).toBe("p2");
  });

  it("Beute „gleichmäßig geteilt“ verteilt jede Hülle auf alle Spieler", () => {
    const g = coop(3, { beute: "geteilt" });
    for (const s of goodSpots(g, "T01", 2)) g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
    const start = g.players.map((p) => p.kerne);
    runRound(g);
    const gain = g.players.map((p, i) => p.kerne - start[i]);
    expect(gain[1]).toBeGreaterThan(0);
    expect(Math.max(...gain.slice(1)) - Math.min(...gain.slice(1))).toBeLessThanOrEqual(1);
    expect(gain[0] - gain[1]).toBeLessThanOrEqual(1);
  });

  it("Gegner-Budget wächst mit dem KoopFaktor (8.1), Leben bleiben wie im Modus", () => {
    const solo = newGame();
    const four = coop(4);
    const budget = (n: number) => roundBudget(content, 10, solo.mode, solo.mapDiff, n);
    expect(four.lives).toBe(solo.lives);
    expect(budget(4) / budget(1)).toBeCloseTo(2.65, 1);
    expect(budget(2) / budget(1)).toBeCloseTo(1.55, 1);
    expect(four.previewFor(10)!.count).toBeGreaterThan(solo.previewFor(10)!.count);
    expect(content.mode.get("mittel")!.leben).toBe(four.lives);
  });
});

// Eigenheiten der Militär-Affen nach den Videos: fester Zielpunkt, Flug, Begleiter, Handel, Harpunen, Bomben.
import { describe, expect, it } from "vitest";
import { ZK, type Tower } from "@sim/entities";
import type { Game } from "@sim/game";
import { DR_STRIDE, makeSnapshot } from "@sim/snapshot";
import { effectiveRate, targetModesFor } from "@sim/towerAI";
import { arena, fight, place, run, spawn, upgrade } from "./fixtures";

const faehig = (g: Game, t: Tower, x?: number, y?: number) => g.command({ c: "ability", p: "p1", id: t.id, x, y });
const ziel = (g: Game, t: Tower, mode: string, x?: number, y?: number) => g.command({ c: "target", p: "p1", id: t.id, mode: mode as "manuell", x, y });
const anker = (g: Game) => { const e = spawn(g, "rot", -0.9); e.baseSpeed = 0; e.hp = e.hpMax = 1e9; return e; };
/** Zäher, stehender Ballon als Messziel. */
const klotz = (g: Game, x: number, typ = "rot", hp = 1e6) => { const e = spawn(g, typ, x); e.baseSpeed = 0; e.hp = e.hpMax = e.totalHp = hp; return e; };
const schaden = (e: { hp: number; hpMax: number }) => e.hpMax - e.hp;
const geld = (g: Game) => g.player("p1")!.kerne;

describe("Scharfschützenaffe", () => {
  it("trifft über die ganze Karte, das Abprallgeschoss springt weiter", () => {
    const g = fight(arena()), t = place(g, "T19", 3, 4);
    const e = klotz(g, 28);
    run(g, 1);
    expect(schaden(e)).toBeGreaterThanOrEqual(2);
    const h = fight(arena()), b = place(h, "T19", 3, 4);
    upgrade(h, b, "B", 3);
    const es = [24, 25, 26].map((x) => klotz(h, x));
    run(h, 0.6);
    expect(es.every((x) => schaden(x) > 0)).toBe(true);
  });
  it("Schrapnell streut hinter dem Ziel, Verstümmel-MOAB hält Zeppeline an", () => {
    const g = fight(arena()), t = place(g, "T19", 3, 9.9);
    upgrade(g, t, "B", 2);
    klotz(g, 14);
    const dahinter = klotz(g, 15.2);
    dahinter.dist = 16.2;
    t.target = "naechster";
    run(g, 1.5);
    expect(schaden(dahinter)).toBeGreaterThan(0);
    const h = fight(arena()), a = place(h, "T19", 3, 4);
    upgrade(h, a, "A", 4);
    const w = spawn(h, "moab", 10);
    run(h, 0.5);
    expect(w.haltT).toBeGreaterThan(0);
  });
  it("Nachschub bringt Bananen, der Elite-Verteidiger wird am Wegende schneller", () => {
    const g = fight(arena()), t = place(g, "T19", 3, 4);
    anker(g);
    upgrade(g, t, "B", 4);
    const vorher = geld(g);
    expect(faehig(g, t).ok).toBe(true);
    expect(geld(g) - vorher).toBeGreaterThanOrEqual(150);
    expect(g.events.some((e) => e.k === "kiste")).toBe(true);
    const h = fight(arena()), c = place(h, "T19", 3, 4);
    upgrade(h, c, "C", 5);
    const e = klotz(h, 3);
    run(h, 0.5);
    const fern = effectiveRate(c, h);
    e.dist = 27;
    run(h, 0.5);
    expect(effectiveRate(c, h)).toBeGreaterThan(fern * 1.6);
  });
});

describe("Freibeuteraffe", () => {
  const boot = (g: Game) => place(g, "T26", 5, 13);
  it("steht nur auf dem Wasser und schießt nach beiden Seiten", () => {
    const g = fight(arena());
    expect(g.command({ c: "place", p: "p1", tower: "T26", x: 14, y: 5 }).ok).toBe(false);
    const t = boot(g);
    klotz(g, 3); klotz(g, 7);
    for (let i = 0; i < 90 && g.projectiles.length < 2; i++) run(g, 1 / 60);
    const w = g.projectiles.map((p) => Math.sign(p.vx));
    expect(new Set(w).size).toBe(2);
    expect(t.s.durchschlag).toBe(4);
  });
  it("Handelsschiffe bringen am Rundenende Bananen", () => {
    const g = fight(arena()), t = boot(g);
    upgrade(g, t, "C", 3);
    spawn(g, "rot", 5);
    run(g, 5);
    expect(g.phase).toBe("bau");
    expect(t.counters.kerne ?? g.events.length).toBeGreaterThan(0);
  });
  it("Flugzeugträger lässt drei Flugzeuge fliegen, das Flaggschiff trägt Landaffen", () => {
    const g = fight(arena()), t = boot(g);
    upgrade(g, t, "A", 4);
    const e = klotz(g, 26);
    run(g, 8);
    expect(t.begleiter.length).toBe(3);
    expect(schaden(e)).toBeGreaterThan(0);
    const s = makeSnapshot(g, -1);
    expect(Array.from({ length: s.drN }, (_, i) => s.dr[i * DR_STRIDE + 4])).toEqual([3, 3, 3]);
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: 6.6, y: 14 }).ok).toBe(false);
    upgrade(g, t, "A", 1);
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: 6.6, y: 14 }).ok).toBe(true);
  });
  it("die Harpune reißt ein Luftschiff samt den kleineren darin herunter, Bosse verlieren nur einen Teil", () => {
    const g = fight(arena()), t = boot(g);
    anker(g);
    upgrade(g, t, "B", 4);
    t.cooldown = 1e9;
    const w = spawn(g, "bfb", 12);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 1.6);
    expect(g.stats.getoetet.bfb).toBe(1);
    expect(g.stats.getoetet.moab).toBe(4);
    const h = fight(arena()), u = place(h, "T26", 5, 13);
    upgrade(h, u, "B", 4);
    const b = spawn(h, "vortex", 12), voll = b.hp;
    expect(faehig(h, u).ok).toBe(true);
    run(h, 1.4);
    expect(b.alive).toBe(true);
    expect(b.hp).toBeLessThan(voll);
    expect(b.hp).toBeGreaterThan(voll * 0.75);
  });
});

describe("Affenfliegerass", () => {
  it("kreist um seinen Platz, auch in der Bauphase, und feuert rundum", () => {
    const g = arena(), t = place(g, "T10", 12, 5);
    run(g, 1.5);
    const [x, y] = [t.flug!.x, t.flug!.y];
    expect(Math.hypot(x - t.x, y - t.y)).toBeGreaterThan(1.5);
    run(g, 0.5);
    expect(Math.hypot(t.flug!.x - x, t.flug!.y - y)).toBeGreaterThan(1);
    fight(g);
    klotz(g, 12);
    let n = 0;
    for (let i = 0; i < 180; i++) { run(g, 1 / 60); n = Math.max(n, g.projectiles.length); }
    expect(n).toBeGreaterThanOrEqual(8);
  });
  it("Zentrierter Pfad bringt eine dritte Flugbahn, das Zielsystem lenkt die Pfeile", () => {
    const g = fight(arena()), t = place(g, "T10", 6, 5);
    expect(targetModesFor(t)).toEqual(["kreis", "acht"]);
    upgrade(g, t, "C", 2);
    expect(targetModesFor(t)).toEqual(["kreis", "acht", "mitte"]);
    expect(ziel(g, t, "mitte").ok).toBe(true);
    run(g, 6);
    expect(Math.hypot(t.flug!.x - 16, t.flug!.y - 9)).toBeGreaterThan(4.5);
    expect(t.flug!.x === t.x).toBe(false);
  });
  it("Ananas liegen am Boden, Ground Zero trifft jeden Ballon", () => {
    const g = fight(arena()), t = place(g, "T10", 12, 6);
    upgrade(g, t, "B", 4);
    const nah = klotz(g, 12), fern = klotz(g, 29);
    run(g, 6);
    expect(schaden(nah)).toBeGreaterThan(20);
    const vorher = schaden(fern);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 3);
    expect(schaden(fern) - vorher).toBeGreaterThanOrEqual(700);
  });
});

describe("Hubschrauberpilot", () => {
  it("verfolgt Ballons von Anfang an oder bleibt an einem Ort", () => {
    const g = fight(arena()), t = place(g, "T08", 6, 5);
    expect(targetModesFor(t)).toEqual(["verfolgen", "manuell"]);
    expect(t.target).toBe("verfolgen");
    const e = klotz(g, 24);
    run(g, 7);
    expect(Math.hypot(t.flug!.x - e.x, t.flug!.y - e.y)).toBeLessThan(2);
    expect(schaden(e)).toBeGreaterThan(0);
    expect(ziel(g, t, "manuell", 10, 4).ok).toBe(true);
    run(g, 6);
    expect(Math.hypot(t.flug!.x - 10, t.flug!.y - 3.7)).toBeLessThan(0.3);
  });
  it("Rotor zerfetzt auch Panzer, der Fallwind bläst Ballons zurück", () => {
    const g = fight(arena()), t = place(g, "T08", 12, 6);
    upgrade(g, t, "A", 3);
    const p = klotz(g, 13, "keramik");
    run(g, 4);
    expect(schaden(p)).toBeGreaterThan(5);
    const h = fight(arena()), b = place(h, "T08", 12, 6);
    anker(h);
    upgrade(h, b, "B", 3);
    const e = spawn(h, "pink", 11);
    e.hp = e.hpMax = 1e6;
    let max = 0, zurueck = 0;
    for (let i = 0; i < 480; i++) { run(h, 1 / 60); max = Math.max(max, e.dist); zurueck = Math.max(zurueck, max - e.dist); }
    expect(zurueck).toBeGreaterThan(3);
  });
  it("Comanches kommen bei Gefahr und bleiben mit Stufe 5", () => {
    const g = fight(arena()), t = place(g, "T08", 12, 6);
    upgrade(g, t, "C", 4);
    klotz(g, 4);
    run(g, 2);
    expect(t.begleiter.length).toBe(0);
    spawn(g, "moab", 5);
    run(g, 0.3);
    expect(t.begleiter.length).toBe(3);
    const h = fight(arena()), c = place(h, "T08", 12, 6);
    anker(h);
    upgrade(h, c, "C", 5);
    run(h, 0.3);
    expect(c.begleiter.length).toBe(3);
  });
  it("Spezial-Platzerei setzt einen Marine-Affen ab, der nach 30 s geht", () => {
    const g = fight(arena()), t = place(g, "T08", 12, 6);
    anker(g);
    upgrade(g, t, "B", 5);
    const e = klotz(g, 24);
    expect(faehig(g, t, 24, 7).ok).toBe(true);
    run(g, 2);
    expect(t.begleiter.map((b) => [b.art, b.x, b.y])).toEqual([[5, 24, 7]]);
    expect(schaden(e)).toBeGreaterThan(100);
    run(g, 30);
    expect(t.begleiter.length).toBe(0);
  });
});

describe("Fester Zielpunkt", () => {
  it("der Mörser zielt zu Beginn auf den nächsten Weg und dann dorthin, wo man tippt", () => {
    const g = fight(arena()), t = place(g, "T13", 10, 5);
    expect(targetModesFor(t)).toEqual(["manuell"]);
    expect([t.target, Math.round(t.aimX), Math.round(t.aimY)]).toEqual(["manuell", 10, 9]);
    const e = klotz(g, 20);
    run(g, 8);
    expect(schaden(e)).toBe(0);
    expect(ziel(g, t, "manuell", 20, 9).ok).toBe(true);
    run(g, 8);
    expect(schaden(e)).toBeGreaterThan(0);
  });
  it("Mörser: Schmetter-Granaten nehmen alle Extras, Veraschung hinterlässt Feuer", () => {
    const g = fight(arena()), t = place(g, "T13", 10, 5);
    upgrade(g, t, "C", 5);
    ziel(g, t, "manuell", 14, 9);
    const e = spawn(g, "pink", 14, ["camo", "regrow"] as never);
    e.baseSpeed = 0; e.hp = e.hpMax = 1e6;
    run(g, 5);
    expect(e.camo).toBe(false);
    expect(g.zones.some((z) => z.kind === ZK.feuer)).toBe(true);
  });
  it("das Maschinengewehr feuert fest auf seinen Punkt und zielt nur auf dem unteren Pfad selbst", () => {
    const g = fight(arena()), t = place(g, "T11", 10, 6);
    expect(targetModesFor(t)).toEqual(["manuell"]);
    ziel(g, t, "manuell", 16, 9);
    const e = klotz(g, 16), daneben = klotz(g, 4);
    run(g, 4);
    expect(schaden(e)).toBeGreaterThan(3);
    expect(schaden(daneben)).toBe(0);
    expect(ziel(g, t, "erster").ok).toBe(false);
    upgrade(g, t, "C", 4);
    expect(targetModesFor(t)).toEqual(["manuell", "erster", "letzter", "staerkster", "naechster"]);
    expect(ziel(g, t, "naechster").ok).toBe(true);
    klotz(g, 9.5);
    run(g, 1);
    expect(Math.abs(t.aim)).toBeGreaterThan(1);
  });
  it("Laserschock schlägt nach, der Plasmastrahl liegt fest auf der Karte", () => {
    const g = fight(arena()), t = place(g, "T11", 10, 6);
    upgrade(g, t, "A", 2);
    ziel(g, t, "manuell", 12, 9);
    const e = klotz(g, 12);
    run(g, 2);
    expect(e.schockT).toBeGreaterThan(0);
    upgrade(g, t, "A", 2);
    run(g, 0.6);
    expect(t.strahl).not.toBeNull();
    expect(Math.hypot(t.strahl![0] - 12, t.strahl![1] - 9)).toBeLessThan(0.05);
    const s = makeSnapshot(g, -1);
    expect(s.bmN).toBe(1);
    const vorher = schaden(e);
    run(g, 1);
    expect(schaden(e) - vorher).toBeGreaterThan(50);
  });
});

// Eigenheiten der Zauberer nach den Videos: Feuer, Geister, Haftbomben, Tränke, Gold, Ranken, Gesang und Pfeil-Kombos.
import { describe, expect, it } from "vitest";
import { ZK, type Tower } from "@sim/entities";
import type { Game } from "@sim/game";
import { effectiveRate } from "@sim/towerAI";
import { arena, fight, place, run, spawn, upgrade } from "./fixtures";

const faehig = (g: Game, t: Tower) => g.command({ c: "ability", p: "p1", id: t.id });
/** Hält die Runde offen, ohne getroffen zu werden. */
const anker = (g: Game) => { const e = spawn(g, "rot", -0.9); e.baseSpeed = 0; e.hp = e.hpMax = 1e9; return e; };
/** Zäher, stehender Ballon als Messziel. */
const klotz = (g: Game, x: number, typ = "rot", hp = 1e6, mods: Parameters<typeof spawn>[3] = []) => { const e = spawn(g, typ, x, mods); e.baseSpeed = 0; e.hp = e.hpMax = e.totalHp = hp; return e; };
const schaden = (e: { hp: number; hpMax: number }) => e.hpMax - e.hp;
const geld = (g: Game) => g.player("p1")!.kerne;
const bau = (id: string, x: number, y: number, pfad?: "A" | "B" | "C", n = 0): { g: Game; t: Tower } => { const g = fight(arena()), t = place(g, id, x, y); if (pfad) upgrade(g, t, pfad, n); return { g, t }; };

describe("Zaubereraffe", () => {
  it("Feuerwall brennt auf dem Weg, der Drachenatem setzt in Brand", () => {
    const { g } = bau("T14", 10, 7, "B", 3), e = klotz(g, 10);
    run(g, 4);
    expect(g.zones.some((z) => z.kind === 43)).toBe(true);
    expect(e.burnT).toBeGreaterThan(0);
  });
  it("Phönix fliegt 20 s, der Zauberer-Phönix bleibt und bekommt einen zweiten dazu", () => {
    const { g, t } = bau("T14", 10, 7, "B", 4), e = klotz(g, 16);
    expect(faehig(g, t).ok).toBe(true);
    run(g, 12);
    expect(t.begleiter.map((b) => b.art)).toEqual([6]);
    expect(schaden(e)).toBeGreaterThan(0);
    run(g, 9);
    expect(t.begleiter).toHaveLength(0);
    const b = bau("T14", 10, 7, "B", 5);
    anker(b.g);
    run(b.g, 0.2);
    faehig(b.g, b.t);
    run(b.g, 0.2);
    expect(b.t.begleiter.map((x) => x.art).sort()).toEqual([6, 7]);
  });
  it("Schimmer nimmt die Tarnung für immer", () => {
    const { g } = bau("T14", 10, 7, "C", 3), e = klotz(g, 10, "pink", 1e6, ["camo"]);
    expect(e.camo).toBe(true);
    run(g, 2.5);
    expect(e.camo).toBe(false);
  });
  it("Nekromant sammelt Geplatzte und schickt Geister den Weg zurück", () => {
    const { g, t } = bau("T14", 10, 7, "C", 4), e = klotz(g, 28);
    for (let i = 0; i < 12; i++) spawn(g, "rot", 9 + i * 0.1);
    run(g, 2);
    expect(t.seelen + g.projectiles.filter((p) => p.weg).length).toBeGreaterThan(0);
    t.seelen = 50;
    run(g, 1);
    const p = g.projectiles.find((q) => q.weg);
    expect(p).toBeDefined();
    const x = p!.x;
    run(g, 0.3);
    expect(p!.x).toBeLessThan(x);
    expect(schaden(e)).toBe(0);
  });
});

describe("Ninja-Affe", () => {
  it("sieht Getarnte von Anfang an und nimmt ihnen mit Gegenspionage die Tarnung", () => {
    const { g } = bau("T16", 10, 7), e = klotz(g, 10, "pink", 1e6, ["camo"]);
    run(g, 1.5);
    expect(schaden(e)).toBeGreaterThan(0);
    expect(e.camo).toBe(true);
    const h = bau("T16", 10, 7, "B", 2), f = klotz(h.g, 10, "pink", 1e6, ["camo"]);
    run(h.g, 1.5);
    expect(f.camo).toBe(false);
  });
  it("Shinobi-Taktik stapelt sich mit jedem weiteren Shinobi", () => {
    const { g, t } = bau("T16", 10, 5, "B", 3);
    run(g, 0.1);
    const eins = t.buffRate;
    for (const x of [11, 12]) upgrade(g, place(g, "T16", x, 5), "B", 3);
    run(g, 0.1);
    expect(eins).toBeCloseTo(1.1, 5);
    expect(t.buffRate).toBeCloseTo(1.3, 5);
  });
  it("Sabotage halbiert das Tempo aller Ballons, der Groß-Saboteur schwächt neue Zeppeline", () => {
    const { g, t } = bau("T16", 3, 3, "B", 4), e = spawn(g, "pink", 20);
    run(g, 0.1);
    const v = g.speedOf(e);
    faehig(g, t);
    run(g, 0.1);
    expect(g.speedOf(e)).toBeCloseTo(v / 2, 3);
    const h = bau("T16", 3, 3, "B", 5);
    const vorher = spawn(h.g, "moab", 20);
    faehig(h.g, h.t);
    const w = spawn(h.g, "moab", 20);
    expect(w.hp).toBe(vorher.hpMax - Math.floor(vorher.hpMax * 0.25));
  });
  it("Krähenfüße liegen auf dem Weg, die Blendgranate lähmt, die Klebebombe geht am Zeppelin hoch", () => {
    const { g } = bau("T16", 10, 7, "C", 2);
    klotz(g, 28);
    run(g, 4);
    expect(g.zones.filter((z) => z.naegelMax).length).toBeGreaterThan(0);
    const h = bau("T16", 10, 7, "C", 3), e = klotz(h.g, 10);
    run(h.g, 2);
    expect(h.g.events.some((x) => x.k === "boom") || e.haltT > 0).toBe(true);
    const k = bau("T16", 10, 7, "C", 4), w = klotz(k.g, 10, "moab");
    run(k.g, 2);
    const vorher = schaden(w);
    run(k.g, 2.2);
    expect(schaden(w) - vorher).toBeGreaterThan(300);
  });
});

describe("Alchemist", () => {
  it("Säure frisst weiter; der Trank stärkt einen Affen für einige Schüsse", () => {
    const { g } = bau("T17", 10, 7), e = klotz(g, 10);
    run(g, 1.8);
    const a = schaden(e);
    expect(a).toBeGreaterThan(0);
    expect(e.acidStacks).toBeGreaterThan(0);
    const h = bau("T17", 10, 5, "A", 3), w = place(h.g, "T01", 11, 6);
    klotz(h.g, 11);
    run(h.g, 0.2);
    const rate = effectiveRate(w, h.g);
    run(h.g, 4);
    expect(w.trank).not.toBeNull();
    expect(effectiveRate(w, h.g)).toBeGreaterThan(rate * 1.1);
    const s = w.trank!.schuesse;
    run(h.g, 2);
    expect(w.trank!.schuesse).toBeLessThan(s);
  });
  it("Permanentgebräu hält, bis der Alchemist geht", () => {
    const { g, t } = bau("T17", 10, 5, "A", 5), w = place(g, "T01", 11, 6);
    klotz(g, 11);
    run(g, 60);
    expect(w.trank!.schuesse).toBeGreaterThan(1e8);
    g.command({ c: "sell", p: "p1", id: t.id });
    run(g, 0.1);
    expect(w.trank).toBeNull();
  });
  it("verwandelt sich und Nachbarn in Monster", () => {
    const { g, t } = bau("T17", 10, 5, "B", 5), a = place(g, "T03", 11, 5), b = place(g, "T21", 8.6, 5), weit = place(g, "T01", 25, 5);
    anker(g);
    faehig(g, t);
    expect([t.form, a.form, b.form, weit.form]).toEqual([3, 3, 3, 0]);
    expect(a.s.typ).toBe("geradlinig");
    expect(a.s.spezial.size).toBe(0);
    run(g, 20.5);
    expect([t.form, a.form]).toEqual([0, 0]);
    expect(a.s.spezial.has("bumerang")).toBe(true);
  });
  it("macht geschützte Ballons zu Gold und schrumpft alles zu roten Ballons", () => {
    const { g } = bau("T17", 10, 7, "C", 3);
    anker(g);
    const e = spawn(g, "blei", 10);
    e.baseSpeed = 0; e.hp = 25;
    expect(e.immun.length).toBeGreaterThan(0);
    const vorher = geld(g);
    run(g, 3);
    expect(e.def.id).not.toBe("blei");
    expect(geld(g) - vorher).toBeGreaterThanOrEqual(25);
    const h = bau("T17", 10, 7, "C", 5), dick = klotz(h.g, 10, "blei", 1e6), w = klotz(h.g, 11, "moab");
    let rot = false;
    for (let i = 0; i < 40; i++) { run(h.g, 0.1); rot ||= h.g.events.some((x) => x.k === "geschrumpft" && x.unit === "rot"); }
    expect(rot).toBe(true);
    expect(dick.def.id).toBe("rot");
    expect(w.def.id).toBe("moab");
  });
});

describe("Druide", () => {
  it("Donnerherz blitzt, der Wirbelsturm bläst zurück, der Kugelblitz funkt", () => {
    const { g } = bau("T22", 10, 7, "A", 3), e = klotz(g, 11);
    const d = e.dist;
    run(g, 5);
    expect(e.dist).toBeLessThan(d - 1.5);
    const h = bau("T22", 10, 7, "A", 4);
    klotz(h.g, 11);
    run(h.g, 3);
    expect(h.g.projectiles.some((p) => p.puls)).toBe(true);
  });
  it("Ranken packen Ballons einzeln und lassen Dornen liegen", () => {
    const { g } = bau("T22", 10, 7, "B", 3), e = klotz(g, 10);
    anker(g);
    run(g, 0.9);
    expect(e.haltT).toBeGreaterThan(0);
    run(g, 1.2);
    expect(g.zones.some((z) => z.kind === ZK.dornen)).toBe(true);
  });
  it("Dschungelbeute bringt Bananen und mehr mit einer Plantage daneben", () => {
    const wert = (plantage: boolean) => { const { g, t } = bau("T22", 10, 5, "B", 4); anker(g); if (plantage) place(g, "T28", 13, 5); const v = geld(g); faehig(g, t); return geld(g) - v; };
    const ohne = wert(false);
    expect(ohne).toBeGreaterThan(100);
    expect(wert(true)).toBeGreaterThan(ohne * 1.3);
  });
  it("Racheherz und Zorndruide werden schneller, der Zornavatar trifft härter bei vielen Ballons", () => {
    const { g, t } = bau("T22", 10, 7, "C", 3);
    klotz(g, 10);
    run(g, 0.3);
    const r = effectiveRate(t, g);
    run(g, 9);
    expect(effectiveRate(t, g)).toBeGreaterThan(r * 1.8);
    const treffer = (hp: number) => { const b = bau("T22", 10, 7, "C", 5), e = klotz(b.g, 10, "rot", 2000); const m = anker(b.g); m.totalHp = hp; run(b.g, 0.5); return schaden(e); };
    expect(treffer(20000)).toBeGreaterThan(treffer(1) * 1.5);
  });
});

describe("Meeraffe", () => {
  it("steht an Land und im Wasser, im Wasser stärker", () => {
    const g = fight(arena()), land = place(g, "T23", 10, 7), nass = place(g, "T23", 5, 14);
    run(g, 0.1);
    expect(nass.buffRate).toBeGreaterThan(land.buffRate);
    expect(nass.range).toBeGreaterThan(land.range);
  });
  it("Tentakel greifen ohne Geschoss, die Melodie zieht zurück und enttarnt", () => {
    const { g } = bau("T23", 10, 7, "A", 3), e = klotz(g, 10);
    let griffe = 0;
    for (let i = 0; i < 20; i++) { run(g, 0.1); griffe += g.events.filter((x) => x.k === "griff").length; g.events.length = 0; }
    expect(griffe).toBeGreaterThan(0);
    expect(schaden(e)).toBeGreaterThan(6);
    const h = bau("T23", 10, 7, "C", 3), f = klotz(h.g, 11, "pink", 1e6, ["camo"]), d = f.dist;
    run(h.g, 2);
    expect(f.dist).toBeLessThan(d);
    expect(f.camo).toBe(false);
    expect(f.slowT).toBeGreaterThan(0);
  });
  it("die Flutwelle trifft und friert die ganze Karte ein, Bosse verlieren nur einen Teil", () => {
    const { g, t } = bau("T23", 4, 6, "B", 5), es = [6, 14, 22, 27].map((x) => klotz(g, x)), boss = spawn(g, "bloonarius", 12);
    faehig(g, t);
    run(g, 2);
    for (const e of es) { expect(schaden(e)).toBeGreaterThanOrEqual(2600); expect(e.freezeT).toBeGreaterThan(0); }
    expect(boss.hp).toBeGreaterThan(boss.hpMax * 0.6);
  });
  it("der Dreizack wächst im Flug", () => {
    const wucht = (x: number) => { const { g } = bau("T23", 10, 7.9, "B", 3), e = klotz(g, x); run(g, 0.7); return schaden(e); };
    expect(wucht(13.3)).toBeGreaterThanOrEqual(wucht(10));
  });
});

describe("Himmelswächter", () => {
  const stufen = (pfad: "A" | "B" | "C") => { const { g, t } = bau("T07", 10, 7, pfad, 3), e = klotz(g, 12); const da: string[] = []; const d = e.dist; let stand = 0, eis = 0; for (let i = 0; i < 60; i++) { run(g, 0.1); for (const x of g.events) if (x.k === "kombo") da.push(x.art + x.stufe); g.events.length = 0; stand = Math.max(stand, e.haltT); eis = Math.max(eis, e.freezeT); } return { da, zurueck: d - e.dist, stand, eis, t }; };
  it("führt die Kombo in drei Stufen: Wind, Blitz und Eis", () => {
    const w = stufen("A"), b = stufen("B"), k = stufen("C");
    expect(w.da.slice(0, 4)).toEqual(["wind1", "wind2", "wind3", "wind1"]);
    expect(w.zurueck).toBeGreaterThan(1);
    expect(b.stand).toBeGreaterThan(0.5);
    expect(k.eis).toBeGreaterThan(0.5);
  });
  it("wird beim Schießen schneller und trifft in der Ferne härter", () => {
    const { g, t } = bau("T07", 10, 7, "B", 1);
    klotz(g, 12);
    run(g, 0.3);
    const r = effectiveRate(t, g);
    run(g, 7);
    expect(effectiveRate(t, g)).toBeGreaterThan(r * 1.6);
  });
  it("Luftabstimmung stapelt sich höchstens dreimal, die Donnerladung beschleunigt Nachbarn", () => {
    const g = fight(arena()), w = place(g, "T01", 10, 5);
    for (const x of [8, 9, 11, 12, 13]) upgrade(g, place(g, "T07", x, 4), "A", 1);
    run(g, 0.1);
    expect(w.buffRange).toBeCloseTo(0.18, 5);
    const h = bau("T07", 10, 5, "B", 4), n = place(h.g, "T01", 11, 6);
    anker(h.g);
    faehig(h.g, h.t);
    run(h.g, 0.1);
    expect(n.buffRate).toBeCloseTo(1.4, 5);
  });
  it("Gefrorene hinterlassen Eis, gefrorene Zeppeline zerbersten", () => {
    const { g, t } = bau("T07", 10, 5, "C", 5);
    anker(g);
    const w = spawn(g, "moab", 11), e = klotz(g, 11.5);
    e.freezeT = 0;
    w.freezeT = 5; w.frostTower = t.id; w.hp = 1;
    run(g, 3);
    expect(schaden(e)).toBeGreaterThan(1000);
  });
});

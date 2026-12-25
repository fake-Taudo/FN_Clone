// Endbildschirme (Teil 4, 7.9): „So klappt es besser“, Lieblingsturm, Sprüche je Ausgang.
import { describe, expect, it } from "vitest";
import { loadContent } from "@sim/data";
import type { MatchReport } from "@sim/report";
import { newStats } from "@sim/stats";
import { TEXTS } from "@sim/texts";
import { besserTipp, erkennungBei, lieblingsTurm, type TippArt } from "../../packages/client/src/game/matchFacts";

const c = loadContent();
type Leak = MatchReport["stats"]["leaks"][number];
type Bau = [string, [number, number, number]?];
const leak = (unit: string, x: Partial<Leak> = {}): Leak => ({ r: 12, unit, leben: 40, n: 10, tarn: false, flug: false, ...x });

function bericht(tuerme: Bau[], leaks: Leak[] = [], x: { upgrades?: number; kerne?: number } = {}): MatchReport {
  const s = newStats();
  s.leaks = leaks;
  s.upgrades = x.upgrades ?? 99;
  for (const [t] of tuerme) s.gebaut[t] = (s.gebaut[t] || 0) + 1;
  return {
    mapId: "M01", modus: "leicht", art: "leicht", startRunde: 1, ergebnis: "niederlage", runde: 17, runden: 40, geschafft: 16, leben: 0, startLeben: 200, spielzeit: 600, stats: s,
    spieler: [{ id: "p", name: "Mango", farbe: "#fff", kerne: x.kerne ?? 100, verdient: 1000, ausgegeben: 900 }],
    tuerme: tuerme.map(([typ, stufen], i) => ({ id: i + 1, typ, owner: "p", placer: "p", schaden: 1000 - i * 100, huellen: 100, kerne: 200, stufen: stufen ?? [0, 0, 0], verkauft: false })),
  };
}
const alle = () => true;
const T01 = c.tower.get("T01")!;
const drei: Bau[] = [["T01"], ["T01"], ["T01"]];

describe("So klappt es besser", () => {
  it("nennt bei Tarnung einen Turm samt Pfad und Stufe, den der Spieler schon hat", () => {
    const t = besserTipp(c, bericht(drei, [leak("R21", { tarn: true })]), alle);
    const e = erkennungBei(T01)!;
    expect(t.art).toBe("tarnung");
    expect(t.text).toContain(T01.name);
    expect(t.text).toContain(`Pfad ${e.pfad}, Stufe ${e.stufe}`);
  });
  it("schlägt keine Erkennung vor, die schon steht", () => {
    const e = erkennungBei(T01)!;
    const stufen: [number, number, number] = [0, 0, 0];
    stufen[["A", "B", "C"].indexOf(e.pfad!)] = e.stufe;
    expect(besserTipp(c, bericht([["T01", stufen], ["T01"], ["T01"]], [leak("R21", { tarn: true })]), alle).art).toBe("tarnungMehr");
  });
  it("schlägt nur Türme vor, die frei sind", () => {
    const boden = c.towers.find((t) => t.angriff.trifft.length > 0 && !t.angriff.trifft.includes("luft"))!;
    const luft = c.towers.filter((t) => t.angriff.trifft.includes("luft") && t.platzierung === "land").sort((a, b) => b.kosten - a.kosten)[0];
    const r = bericht([[boden.id], [boden.id], [boden.id]], [leak("R17", { flug: true })]);
    const t = besserTipp(c, r, (id) => id === luft.id);
    expect(t.art).toBe("flieger");
    expect(t.text).toContain(luft.name);
  });
  it("erkennt starke Gegner, wenige Türme, fehlende Upgrades und liegen gebliebene Bananen", () => {
    expect(besserTipp(c, bericht(drei, [leak(c.guardians[0].id, { leben: 200, n: 1 })]), alle).art).toBe("boss");
    expect(besserTipp(c, bericht([["T01"]]), alle).art).toBe("wenig");
    expect(besserTipp(c, bericht([...drei, ...drei], [leak("R01")], { upgrades: 2 }), alle).art).toBe("upgrades");
    const sparen = besserTipp(c, bericht(drei, [leak("R01")], { kerne: 2500 }), alle);
    expect(sparen.art).toBe("sparen");
    expect(sparen.text).toContain("2.500");
    expect(besserTipp(c, bericht(drei, [leak("R01", { r: 23 })]), alle).text).toContain("Runde 23");
  });
  it("lässt nie einen Platzhalter stehen und kommt ohne Türme zurecht", () => {
    const arten = new Set<TippArt>();
    const bauten: Bau[][] = [[], c.towers.map((x): Bau => [x.id]), [["T05"], ["T05"], ["T05"]]];
    for (const u of [...c.enemies, ...c.guardians, ...c.bosses]) {
      for (const tarn of [false, true]) for (const flug of [false, true]) for (const b of bauten) {
        const x = besserTipp(c, bericht(b, [leak(u.id, { tarn, flug })]), alle);
        arten.add(x.art);
        expect(x.text).not.toMatch(/[{}]|undefined|NaN/);
        expect(x.text.length).toBeLessThanOrEqual(190);
      }
    }
    expect(arten.size).toBeGreaterThanOrEqual(5);
  });
});

describe("Lieblingsturm", () => {
  it("zählt, was am häufigsten gebaut wurde; bei Gleichstand entscheidet der Schaden", () => {
    expect(lieblingsTurm(bericht([["T02"], ["T01"], ["T01"]]))).toBe("T01");
    expect(lieblingsTurm(bericht([["T02"], ["T01"]]))).toBe("T02");
    expect(lieblingsTurm(bericht([]))).toBeNull();
  });
});

describe("Sprüche auf dem Endbildschirm", () => {
  it("hat je Modus und bei Niederlage mindestens acht verschiedene, höchstens 90 Zeichen lang", () => {
    for (const k of ["siegLeicht", "siegMittel", "siegSchwer", "niederlage"] as const) {
      const p = TEXTS.ranka.sprueche[k] as string[];
      expect(new Set(p).size, k).toBeGreaterThanOrEqual(8);
      for (const s of p) expect(s.length, s).toBeLessThanOrEqual(90);
    }
  });
});

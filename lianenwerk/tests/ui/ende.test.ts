// Endbildschirme (Teil 4, 7.9): „So klappt es besser“, Lieblingsturm, Sprüche je Ausgang.
import { describe, expect, it } from "vitest";
import { loadContent } from "@sim/data";
import type { MatchReport } from "@sim/report";
import { newStats } from "@sim/stats";
import { TEXTS } from "@sim/texts";
import { auszeichnungen, besserTipp, erkennungBei, lieblingsTurm, spielerWerte, starTurm, luftschiffe, type TippArt } from "../../packages/client/src/game/matchFacts";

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
    const t = besserTipp(c, bericht(drei, [leak("rot", { tarn: true })]), alle);
    const e = erkennungBei(T01)!;
    expect(t.art).toBe("tarnung");
    expect(t.text).toContain(T01.name);
    expect(t.text).toContain(`Pfad ${e.pfad}, Stufe ${e.stufe}`);
  });
  it("schlägt keine Erkennung vor, die schon steht", () => {
    const e = erkennungBei(T01)!;
    const stufen: [number, number, number] = [0, 0, 0];
    stufen[["A", "B", "C"].indexOf(e.pfad!)] = e.stufe;
    expect(besserTipp(c, bericht([["T01", stufen], ["T01"], ["T01"]], [leak("rot", { tarn: true })]), alle).art).toBe("tarnungMehr");
  });
  it("schlägt nur Türme vor, die frei sind", () => {
    const pfeil = c.towers.find((t) => t.angriff.art === "stich" && t.platzierung === "land")!;
    const bombe = c.towers.find((t) => t.angriff.art === "explosion" && t.angriff.trifft.includes("boden") && t.platzierung === "land")!;
    const r = bericht([[pfeil.id], [pfeil.id], [pfeil.id]], [leak("blei")]);
    r.stats.schaden = { stich: 900 } as typeof r.stats.schaden;
    const t = besserTipp(c, r, (id) => id === bombe.id);
    expect(t.art).toBe("immun");
    expect(t.text).toContain(bombe.name);
    expect(t.text).toContain("Blei");
  });
  it("erkennt starke Gegner, wenige Türme, fehlende Upgrades und liegen gebliebene Bananen", () => {
    expect(besserTipp(c, bericht(drei, [leak("moab", { leben: 200, n: 1 })]), alle).art).toBe("boss");
    expect(besserTipp(c, bericht([["T01"]]), alle).art).toBe("wenig");
    expect(besserTipp(c, bericht([...drei, ...drei], [leak("rot")], { upgrades: 2 }), alle).art).toBe("upgrades");
    const sparen = besserTipp(c, bericht(drei, [leak("rot")], { kerne: 2500 }), alle);
    expect(sparen.art).toBe("sparen");
    expect(sparen.text).toContain("2.500");
    expect(besserTipp(c, bericht(drei, [leak("rot", { r: 23 })]), alle).text).toContain("Runde 23");
  });
  it("lässt nie einen Platzhalter stehen und kommt ohne Türme zurecht", () => {
    const arten = new Set<TippArt>();
    const bauten: Bau[][] = [[], c.towers.map((x): Bau => [x.id]), [["T05"], ["T05"], ["T05"]]];
    for (const u of [...c.enemies, ...c.bosses]) {
      for (const tarn of [false, true]) for (const b of bauten) {
        const r = bericht(b, [leak(u.id, { tarn })]);
        r.stats.schaden = { stich: 900 } as typeof r.stats.schaden;
        const x = besserTipp(c, r, alle);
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

describe("Statistikkarte (erster Teil des Endbildschirms)", () => {
  /** Koop zu dritt: Mango baut am meisten Schaden, Kiwi hilft aus, Papaya verschenkt Bananen. */
  const koop = (): MatchReport => {
    const r = bericht([["T01", [2, 0, 0]], ["T03"], ["T05", [0, 1, 0]]]);
    r.ergebnis = "sieg";
    r.spieler = [["a", "Mango"], ["b", "Kiwi"], ["c", "Papaya"]].map(([id, name]) => ({ id, name, farbe: "#fff", kerne: 0, verdient: 1000, ausgegeben: 900 }));
    r.tuerme.forEach((t, i) => { t.owner = t.placer = "abc"[i]; });
    r.stats.beitrag = { b: { geholfen: 12, gesendet: 0 }, c: { geholfen: 0, gesendet: 700 } } as unknown as typeof r.stats.beitrag;
    return r;
  };
  it("zählt allein die ganze Partie und im Koop nur die eigenen Türme", () => {
    const allein = bericht(drei, [], { upgrades: 5 });
    allein.stats.huellen = 321; allein.stats.schaden = { stich: 700, feuer: 50 } as typeof allein.stats.schaden;
    expect(spielerWerte(allein, "p")).toEqual({ tuerme: 3, schichten: 321, schaden: 750, upgrades: 5, verdient: 1000, ausgegeben: 900 });
    expect(spielerWerte(koop(), "a")).toMatchObject({ tuerme: 1, schichten: 100, schaden: 1000, upgrades: 2 });
  });
  it("Star der Partie ist der eigene Turm mit dem meisten Schaden, sonst der teuerste", () => {
    expect(starTurm(koop(), "b")!.typ).toBe("T03");
    const hilfe = bericht([["T28"], ["T01"]]);
    hilfe.tuerme.forEach((t, i) => { t.schaden = t.huellen = 0; t.kerne = i ? 170 : 900; });
    expect(starTurm(hilfe, "p")!.typ).toBe("T28");
    expect(starTurm(bericht([]), "p")).toBeNull();
  });
  it("zählt Luftschiffe und Bosse zusammen", () => {
    const r = bericht(drei);
    r.stats.getoetet = { rot: 50, moab: 3, bloonarius: 1 };
    expect(luftschiffe(r)).toBe(4);
  });
  it("gibt jeder Person im Koop eine andere Auszeichnung", () => {
    const o = auszeichnungen(koop()), arten = [...o.values()].map((x) => x.art);
    expect(o.size).toBe(3);
    expect(new Set(arten).size).toBe(3);
    expect(o.get("b")!.art).toBe("hilfe");
    expect(o.get("c")!.art).toBe("spende");
  });
  it("lobt allein, was herausstach: ohne Durchbruch, mit wenigen Affen, im freien Spiel die Dauer", () => {
    const r = bericht([...drei, ...drei, ...drei], [], { upgrades: 4 }); r.ergebnis = "sieg"; r.stats.durchbrueche = 0;
    expect(auszeichnungen(r).get("p")!.art).toBe("heil");
    const klein = bericht(drei); klein.ergebnis = "sieg"; klein.stats.durchbrueche = 5;
    expect(auszeichnungen(klein).get("p")).toEqual({ art: "sparsam", n: 3 });
    const frei = bericht(drei); frei.frei = true; frei.runde = 63;
    expect(auszeichnungen(frei).get("p")).toEqual({ art: "dauer", n: 63 });
  });
  it("jede Auszeichnung hat Namen und Zeile", () => {
    expect(Object.keys(TEXTS.ui.ergebnis.ordenZeile).sort()).toEqual(Object.keys(TEXTS.ui.ergebnis.orden).sort());
  });
});

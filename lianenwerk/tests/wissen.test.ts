// Affenwissen im Spielkern: Jedes Wissen bewirkt etwas, ohne Wissen bleibt alles gleich, Schimpansen spielt immer ohne.
import { describe, expect, it } from "vitest";
import { computeStats, type Levels } from "@sim/towerStats";
import { ALLE_WISSEN, WISSEN, WissenStand, gebuehrFuer, punkteAusLevel, punkteIm, saubereWissen, wissenZustand, zweigVon, type WissenWirkung } from "@sim/wissen";
import { KRAEFTE, kraftDef, kraftPreis } from "@sim/kraefte";
import { heldXpBis } from "@sim/helden";
import { captureState, restoreGame } from "@sim/save";
import type { TowerDef } from "@sim/types";
import { content, goodSpots, newGame } from "./helpers";

const spieler = (wissen: string[], id = "p1", mehr = {}) => ({ id, name: "Testaffe", farbe: "#2FBF71", wissen, ...mehr });
const alle = [...content.towers, ...content.helden];
const stufen = (w: WissenWirkung): Levels => { const l: Levels = { A: 0, B: 0, C: 0 }; l[w.pfad ?? "A"] = Math.max(w.ab ?? 0, w.stufe ?? 0); return l; };
const passende = (w: WissenWirkung): TowerDef[] => alle.filter((t) => (w.alle ? true : w.held ? !!t.held : w.gruppe ? !t.held && t.kategorie === w.gruppe : !!w.turm?.includes(t.id)));
const bild = (x: unknown): string => JSON.stringify(x, (_, v) => (v instanceof Map ? [...v] : v instanceof Set ? [...v] : v));

describe("Affenwissen: Daten", () => {
  it("145 Wissen in sechs Zweigen, genug Punkte für alle", () => {
    expect(WISSEN.zweige.map((z) => z.wissen.length)).toEqual([32, 32, 25, 28, 13, 15]);
    expect(new Set(ALLE_WISSEN.map((w) => w.id)).size).toBe(145);
    expect(punkteAusLevel(29)).toBe(0);
    expect(punkteAusLevel(30)).toBe(1);
    expect([33, 36].map((l) => punkteAusLevel(l) - punkteAusLevel(l - 1))).toEqual([0, 0]);
    expect(punkteAusLevel(170)).toBe(139);
    expect(punkteAusLevel(999)).toBe(139);
    expect(WISSEN.erfolge.reduce((n, e) => n + e.punkte, 0)).toBe(15);
  });

  it("jeder Zweig lässt sich ganz freischalten, eins nach dem anderen", () => {
    for (const z of WISSEN.zweige) {
      const frei = new Set<string>(), bezahlt = new Set<string>();
      for (let schritt = 0; schritt < z.wissen.length; schritt++) {
        const w = z.wissen.find((x) => wissenZustand(x.id, frei, 99, 1e6, bezahlt) === "kaufbar");
        expect(w, `${z.name} hängt nach ${frei.size}`).toBeTruthy();
        frei.add(w!.id); bezahlt.add(w!.id);
      }
      expect(punkteIm(z, frei)).toBe(z.wissen.length);
    }
  });

  it("Zustände: Voraussetzung, Punkte im Zweig, Wissenspunkte, Gebühr", () => {
    const leer = new Set<string>(), z = WISSEN.zweige[0];
    const oben = z.wissen.find((w) => w.zeile === 1)!, mitVor = z.wissen.find((w) => w.vor && w.zeile === 2)!;
    expect(wissenZustand(oben.id, leer, 1, 0, leer)).toBe("kaufbar");
    expect(wissenZustand(oben.id, leer, 0, 0, leer)).toBe("keinPunkt");
    expect(wissenZustand(oben.id, new Set([oben.id]), 0, 0, leer)).toBe("frei");
    if (mitVor) expect(wissenZustand(mitVor.id, leer, 1, 0, leer)).toBe("vorher");
    const teuer = z.wissen.find((w) => z.zeilen[w.zeile - 1].gebuehr > 0)!, davor = new Set(z.wissen.filter((w) => w.zeile < teuer.zeile).map((w) => w.id));
    expect(wissenZustand(teuer.id, davor, 5, 0, leer)).toBe("gebuehr");
    expect(gebuehrFuer(teuer.id, new Set([teuer.id]))).toBe(0);
    expect(saubereWissen(["K01", "gibtsnicht", "P01", "P01", 7])).toEqual(["P01", "K01"]);
    expect(saubereWissen("P01")).toEqual([]);
    expect(zweigVon("Z01").id).toBe("zauber");
  });
});

describe("Affenwissen: Wirkungen", () => {
  it("jede Wirkung ändert bei jedem genannten Turm wirklich einen Wert, einen Preis, eine Fähigkeit oder eine Kraft", () => {
    const ohne: string[] = [];
    for (const d of ALLE_WISSEN) {
      const s = new WissenStand([d.id]);
      d.wirkt.forEach((w, i) => {
        const wo = `${d.id} ${d.name} [${i}]`, l = stufen(w), da = passende(w);
        if (w.effekte || w.tempo || w.faehigkeit || (w.preis && !w.kraft)) expect(da.length, wo).toBeGreaterThan(0);
        // „Gruppe“ trifft nicht jeden Turm (Flugzeuge ohne Bonus …), genannte Türme schon
        let wirkt = 0;
        for (const t of da) {
          let hier = false;
          if (w.effekte) hier ||= bild(computeStats(t, l, s.effekte(t, l, w.wenn ?? ""))) !== bild(computeStats(t, l));
          if (w.tempo) hier ||= s.tempo(t, l, w.wenn ?? "") !== 1;
          if (w.preis && !w.kraft) hier ||= s.preis(2000, t, [], w.pfad, w.stufe).preis !== 2000;
          if (w.verkauf) hier ||= s.verkauf(t) > 0;
          if (w.faehigkeit) for (const [nr, f] of (t.held?.faehigkeiten ?? t.faehigkeiten).entries()) {
            if (w.faehigkeit !== true && !w.faehigkeit.includes(f.id)) continue;
            const neu = s.faehigkeit(t, f, t.held ? nr : 0, l);
            hier ||= bild(neu) !== bild(f);
          }
          if (hier) wirkt++;
          else if (w.turm) ohne.push(`${wo}: ${t.id} ändert sich nicht`);
        }
        if (w.gruppe || w.held || w.alle) { if (!wirkt) ohne.push(`${wo}: niemand ändert sich`); }
        if (w.kraft && w.kraft !== "alle") {
          const k = kraftDef(w.kraft)!;
          if (w.werte && bild(s.kraftWerte(k.id, k.werte)) === bild(k.werte)) ohne.push(`${wo}: Kraft ${k.id} ändert sich nicht`);
          if (w.preis && kraftPreis(k, s) >= k.preis) ohne.push(`${wo}: Kraft ${k.id} wird nicht billiger`);
        }
        if (w.kraft === "alle") expect(KRAEFTE.every((k) => kraftPreis(k, s) < k.preis), wo).toBe(true);
        for (const [k, v] of Object.entries(w.regel ?? {})) expect(s.regel(k), wo).toBe(v);
      });
    }
    expect(ohne).toEqual([]);
  });

  it("alle Wissen zusammen laufen eine Partie durch, der Spielstand übersteht das Speichern", () => {
    const ids = ALLE_WISSEN.map((w) => w.id), g = newGame({ modeId: "leicht", players: [spieler(ids)], debug: true });
    g.player("p1")!.kerne = 1e6;
    const tuerme = content.towers.filter((t) => t.platzierung === "land").map((t) => t.id);
    for (const id of tuerme) { const s = goodSpots(g, id, 1)[0]; if (s) g.command({ c: "place", p: "p1", tower: id, x: s.x, y: s.y }); }
    expect(g.towers.length).toBeGreaterThan(12);
    for (const [i, t] of g.towers.entries()) for (let n = 0; n < 4; n++) g.command({ c: "upgrade", p: "p1", id: t.id, path: (["A", "B", "C"] as const)[i % 3] });
    for (let r = 0; r < 3; r++) {
      g.command({ c: "start", p: "p1" });
      for (let i = 0; i < 60 * 40 && g.phase === "kampf"; i++) { g.tick(); if (i % 200 === 0) for (const t of g.towers) if (t.abilityUnlocked) g.command({ c: "ability", p: "p1", id: t.id, x: 12, y: 8 }); }
    }
    expect(["bau", "kampf"]).toContain(g.phase);
    for (let i = 0; i < 60 * 120 && g.phase === "kampf"; i++) g.tick();
    const s = JSON.parse(JSON.stringify(captureState(g)));
    const h = restoreGame(content, s);
    expect(h.players[0].wissen).toEqual(ids);
    expect(h.towers.map((t) => [t.def.id, t.wissenLage, bild(t.stats)])).toEqual(g.towers.map((t) => [t.def.id, t.wissenLage, bild(t.stats)]));
    expect(bild(captureState(h))).toBe(bild(captureState(g)));
  });

  it("Preise: erster Turm gratis, Nachlässe nur einmal, Upgrades billiger", () => {
    const g = newGame({ players: [spieler(["P32", "P25", "M28"])] }), p = g.players[0], t01 = content.tower.get("T01")!, voll = newGame().priceAt(t01, 5, 5, "p1");
    p.kerne = 1e5;
    const [a, b] = goodSpots(g, "T01", 2);
    expect(g.priceAt(t01, a.x, a.y, "p1")).toBe(0);
    expect(g.command({ c: "place", p: "p1", tower: "T01", x: a.x, y: a.y }).ok).toBe(true);
    expect(p.kerne).toBe(1e5);
    expect(g.priceAt(t01, b.x, b.y, "p1")).toBe(voll);
    // Militär: der erste kostet ein Drittel weniger, egal welcher
    const mil = content.towers.filter((t) => t.kategorie === "Militär" && t.platzierung === "land"), m = mil[0], s = goodSpots(g, m.id, 2), normal = newGame().priceAt(m, 5, 5, "p1");
    const erst = g.priceAt(m, s[0].x, s[0].y, "p1");
    expect(erst).toBeLessThan(normal * 0.7);
    expect(g.command({ c: "place", p: "p1", tower: m.id, x: s[0].x, y: s[0].y }).ok).toBe(true);
    expect(g.priceAt(mil[1], s[1].x, s[1].y, "p1")).toBe(newGame().priceAt(mil[1], 5, 5, "p1"));
  });

  it("Schimpansen und Tutorial spielen ohne Wissen", () => {
    const k = spieler(["P31", "Z24", "P32"], "p1", { kraefte: { geld: 3 } });
    const g = newGame({ modeId: "schwer", artId: "schimpansen", players: [k] });
    expect(g.mode.pur).toBe(true);
    expect(g.players[0].stand.leer).toBe(true);
    expect(g.schildMax).toBe(0);
    expect(g.players[0].kerne).toBe(newGame({ modeId: "schwer", artId: "schimpansen" }).players[0].kerne);
    expect(g.command({ c: "kraft", p: "p1", kraft: "geld" }).ok).toBe(false);
    expect(newGame({ tutorial: true, players: [k] }).players[0].stand.leer).toBe(true);
  });

  it("Startgeld, Manaschild und Verkaufswert", () => {
    const g = newGame({ players: [spieler(["P31", "Z24", "U18"])] }), o = newGame();
    expect(g.players[0].kerne).toBe(o.players[0].kerne + 200);
    expect([g.schild, g.schildMax]).toEqual([25, 25]);
    const s = goodSpots(g, "T01", 1)[0];
    for (const x of [g, o]) x.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
    expect(g.sellFor(g.towers[0])).toBeGreaterThan(o.sellFor(o.towers[0]));
    // Ohne Türme laufen Ballons durch: Erst schluckt der Schild, dann kosten sie Leben
    const h = newGame({ players: [spieler(["Z24"])] }), n = newGame();
    for (const x of [h, n]) { x.command({ c: "start", p: "p1" }); for (let i = 0; i < 60 * 240 && x.phase === "kampf"; i++) x.tick(); }
    expect(n.lives).toBeLessThan(newGame().lives);
    expect(h.lives).toBe(newGame().lives);
  });

  it("Lage auf dem Feld: einziger Mörser, verschiedene Türme, junge Primäraffen", () => {
    const g = newGame({ players: [spieler(["M07", "U28", "P29"])] });
    g.players[0].kerne = 1e6;
    const [a, b] = goodSpots(g, "T13", 2);
    g.command({ c: "place", p: "p1", tower: "T13", x: a.x, y: a.y });
    const t = g.towers[0], flaeche = t.stats.flaeche;
    expect(t.wissenLage).toContain("einziger");
    g.command({ c: "place", p: "p1", tower: "T13", x: b.x, y: b.y });
    expect(t.wissenLage).toBe("");
    expect(t.stats.flaeche).toBeGreaterThan(flaeche);
    g.command({ c: "sell", p: "p1", id: g.towers[1].id });
    const c = goodSpots(g, "T01", 1)[0];
    g.command({ c: "place", p: "p1", tower: "T01", x: c.x, y: c.y });
    expect(g.towers[0].wissenLage).toBe("einmalig+verschieden");
    expect(g.towers[1].wissenLage).toBe("einmalig+gemeinsam+verschieden");
    g.tick();
    expect(g.towers[1].buffRate).toBeCloseTo(1.05 * 1.01, 6);
  });

  it("Held startet auf Stufe 3, gemeinsame Fähigkeiten haben eine Abklingzeit", () => {
    const g = newGame({ modeId: "leicht", players: [spieler(["H10", "M04", "M31"], "p1", { towers: ["T01", "H01"] })] });
    g.players[0].kerne = 1e6;
    const h = goodSpots(g, "H01", 1)[0];
    expect(g.command({ c: "place", p: "p1", tower: "H01", x: h.x, y: h.y }).ok).toBe(true);
    expect([g.towers[0].heldStufe, g.towers[0].heldXp]).toEqual([3, heldXpBis(content.heldenRegeln, 3)]);
    // T11 ist nicht freigeschaltet, das Wissen erlaubt ihn trotzdem
    const s = goodSpots(g, "T11", 1)[0], m = goodSpots(g, "T13", 1)[0];
    expect(g.command({ c: "place", p: "p1", tower: "T13", x: m.x, y: m.y }).ok).toBe(false);
    expect(g.command({ c: "aktion", p: "p1", id: "notfall" }).ok).toBe(false);
    expect(g.command({ c: "place", p: "p1", tower: "T11", x: s.x, y: s.y }).ok).toBe(true);
    expect(g.command({ c: "aktion", p: "p1", id: "notfall" }).ok).toBe(true);
    const t = g.towers.find((x) => x.def.id === "T11")!;
    expect([t.taktT > 9, t.taktF]).toEqual([true, 1.6]);
    expect(g.command({ c: "aktion", p: "p1", id: "notfall" }).ok).toBe(false);
    for (let i = 0; i < 51 * 60; i++) g.tick();
    expect(g.command({ c: "aktion", p: "p1", id: "notfall" }).ok).toBe(true);
  });

  it("Koop: Jeder hat nur sein eigenes Wissen, übernommene Türme folgen dem neuen Besitzer", () => {
    const g = newGame({ players: [spieler(["P03"]), { id: "p2", name: "Ben", farbe: "#2B84F5" }] });
    for (const p of g.players) p.kerne = 1e5;
    const s = goodSpots(g, "T01", 2);
    g.command({ c: "place", p: "p1", tower: "T01", x: s[0].x, y: s[0].y });
    g.command({ c: "place", p: "p2", tower: "T01", x: s[1].x, y: s[1].y });
    expect(g.towers[0].stats.durchschlag).toBe(g.towers[1].stats.durchschlag + 1);
    g.towers[0].owner = "";
    expect(g.command({ c: "adopt", p: "p2", id: g.towers[0].id }).ok).toBe(true);
    expect(g.towers[0].stats.durchschlag).toBe(g.towers[1].stats.durchschlag);
  });
});

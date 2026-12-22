// Werkbuch (11.4) und Partie-Auswertung (16.3): Texte decken alle Daten ab, Ursachen der Durchbrüche stimmen.
import { describe, expect, it } from "vitest";
import { matchReport, type MatchReport } from "@sim/report";
import { newStats } from "@sim/stats";
import { loadUnlocks, PROGRESSION } from "@sim/data";
import { DAMAGE_TYPES, type StatusId } from "@sim/types";
import { DMG_INFO, STATUS_ICON, STATUS_IDS, STATUS_INFO, abilityText, firstRounds, layerChain, statusSources, towerTips, unitAbilities } from "../packages/client/src/ui/lexicon";
import { TEXTS } from "@sim/texts";
import { hasIcon } from "../packages/client/src/ui/icons";
import { causeText, damageShares, leakCauses, mainCause, mvpTower, rankTowers, topKills } from "../packages/client/src/game/matchFacts";
import { content, goodSpots, newGame, runRound } from "./helpers";

const c = content;
const levelOf = (id: string) => loadUnlocks().find((u) => u.kind === "turm" && u.id === id)?.level ?? 1;
const clean = (t: string) => !/undefined|NaN|null|\[object/.test(t);

function report(over: Partial<MatchReport["stats"]> = {}, tuerme: MatchReport["tuerme"] = []): MatchReport {
  return {
    mapId: "M01", modus: "mittel", ergebnis: "niederlage", runde: 10, runden: 60, geschafft: 9, leben: 0, startLeben: 150, spielzeit: 600,
    spieler: [{ id: "p1", name: "Test", farbe: "#fff", kerne: 0, verdient: 1000, ausgegeben: 900 }],
    stats: { ...newStats(), ...over }, tuerme,
  };
}

describe("Werkbuch-Texte", () => {
  it("jeder Status hat Name, Text, Icon und mindestens einen auslösenden Turm", () => {
    const used = new Set<string>();
    for (const t of c.towers) {
      for (const k of Object.keys(t.angriff.status || {})) used.add(k);
      for (const k of Object.keys(t.angriff.zoneStatus || {})) used.add(k);
      for (const p of ["A", "B", "C"] as const) for (const u of t.pfade[p]) for (const e of u.effekte) if (e.modus === "status" && e.status) used.add(e.status);
    }
    for (const s of used) expect(STATUS_IDS, s).toContain(s);
    const src = statusSources(c, levelOf);
    for (const id of STATUS_IDS) {
      expect(STATUS_INFO[id].name.length).toBeGreaterThan(2);
      expect(STATUS_INFO[id].text.length).toBeGreaterThan(10);
      expect(hasIcon(STATUS_ICON[id][0]), id).toBe(true);
      if (used.has(id)) expect(src.get(id as StatusId)?.length, id).toBeGreaterThan(0);
    }
    // Markieren gibt es schon beim Kiesel-Kapuziner (Level 1)
    expect(src.get("mark")!.some((x) => x.tower === "T01" && x.level === 1)).toBe(true);
    // sortiert nach Freischalt-Level
    for (const list of src.values()) for (let i = 1; i < list.length; i++) expect(list[i].level).toBeGreaterThanOrEqual(list[i - 1].level);
  });

  it("Ballonkunde (Teil 2 Kapitel 9): jede Karte hat Beschreibung, Konter-Tipp, Farbe, Schichtenfolge und erste Runde", () => {
    const units = [...c.enemies, ...c.guardians, ...c.bosses];
    expect(units.length).toBe(35);
    const words = /Rostling|Roboter|Maschine|Hülle|abschäl|Durchbruch/;
    for (const d of units) {
      const u = c.units.get(d.id)!;
      expect(d.text.length, d.id).toBeGreaterThan(20);
      expect(d.konter.length, d.id).toBeGreaterThan(10);
      expect(words.test(d.text + d.konter), d.id).toBe(false);
      expect(d.optik.farbe, d.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
      const chain = layerChain(c, u);
      expect(chain[0].unit, d.id).toBe(u);
      expect(chain.at(-1)!.unit.kinder.length, d.id).toBe(0); // die Kette endet innen
      const fr = firstRounds(c, u);
      expect(fr.length, d.id).toBeGreaterThan(0);
    }
    for (const e of c.enemies) expect(e.klang?.klasse, e.id).toBeGreaterThanOrEqual(1);
    // Basiskette: Güteklasse = Platzer-Tonhöhe, Schichtenfolge von Karmesin nach innen über alle acht Klassen
    expect(c.enemies.slice(0, 8).map((e) => e.klang?.klasse)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(layerChain(c, c.units.get("R08")!).map((s) => s.unit.id)).toEqual(["R08", "R06", "R05", "R04", "R03", "R02", "R01"]);
    expect(layerChain(c, c.units.get("R07")!).map((s) => `${s.anzahl}×${s.unit.id}`)).toEqual(["1×R07", "2×R05", "1×R04", "1×R03", "1×R02", "1×R01"]);
    // Zeppeline und Luftschiffe: Runde je Modus aus der Wellen-Regel
    expect(firstRounds(c, c.units.get("W1")!)).toEqual([{ runde: 10, modi: c.modes.map((m) => m.name) }]);
    expect(firstRounds(c, c.units.get("W4")!).map((r) => r.runde)).toEqual([70]);
    expect(firstRounds(c, c.units.get("B4")!).map((r) => r.runde)).toEqual([80]);
    for (const b of c.bosses) expect(b.phasen.length, b.id).toBe(4);
    expect(TEXTS.ui.werkbuch.konterTipp).toBe("Konter-Tipp");
  });

  it("alle Schadensarten sind beschrieben", () => {
    for (const a of DAMAGE_TYPES) { expect(DMG_INFO[a].length).toBeGreaterThan(10); expect(hasIcon(a)).toBe(true); }
  });

  it("jede Fähigkeit, Aura und Boss-Phase hat einen sauberen Text", () => {
    for (const u of c.unitList) {
      for (const t of unitAbilities(c, u)) { expect(t.length, u.id).toBeGreaterThan(8); expect(clean(t), `${u.id}: ${t}`).toBe(true); }
      if (u.aura || u.abilities.length) expect(unitAbilities(c, u).length, u.id).toBeGreaterThan(0);
      for (const p of u.phasen) for (const fx of p.effekte) {
        const t = abilityText(c, fx);
        expect(t.length, `${u.id} ${fx.typ}`).toBeGreaterThan(8);
        expect(clean(t), `${u.id}: ${t}`).toBe(true);
      }
    }
  });

  it("Turm-Tipps nennen Flieger und Tarnung und bleiben sauber", () => {
    for (const d of c.towers) {
      const tips = towerTips(c, d);
      expect(tips.length, d.id).toBeGreaterThan(0);
      for (const t of tips) expect(clean(t), `${d.id}: ${t}`).toBe(true);
    }
    const t01 = towerTips(c, c.tower.get("T01")!);
    expect(t01.some((t) => t.includes("Flieger"))).toBe(true);
    expect(t01.some((t) => t.includes("Getarnte"))).toBe(true);
  });

  it("Fortschritt: alle Türme haben ein Freischalt-Level, das Werkbuch kennt alle Einheiten", () => {
    for (const d of c.towers) expect(PROGRESSION.turmLevel[d.id], d.id).toBeGreaterThanOrEqual(1);
    expect(c.unitList.filter((u) => u.kind === "rostling").length).toBe(c.enemies.length);
    expect(c.guardians.length + c.bosses.length).toBeGreaterThan(0);
  });
});

describe("Partie-Auswertung", () => {
  const stichImmun = c.enemies.find((e) => e.immun.includes("stich"))!;

  it("Durchbruch-Ursache: Tarnung, Flieger und Immunität gegen die Hauptschadensart", () => {
    const r = report({
      schaden: { stich: 500, energie: 20 },
      leaks: [
        { r: 3, unit: stichImmun.id, leben: 6, n: 2, tarn: false, flug: false },
        { r: 3, unit: "R01", leben: 1, n: 1, tarn: false, flug: false },
        { r: 5, unit: "R01", leben: 2, n: 2, tarn: true, flug: false },
        { r: 7, unit: "R01", leben: 3, n: 3, tarn: false, flug: true },
        { r: 8, unit: "R01", leben: 1, n: 1, tarn: false, flug: false },
      ],
    });
    const cs = leakCauses(c, r);
    expect(cs.map((x) => x.runde)).toEqual([3, 5, 7, 8]);
    expect(cs[0]).toMatchObject({ leben: 7, unit: stichImmun.id, grund: "Stich-Immunität" });
    expect(cs[1].grund).toBe("Tarnung");
    expect(cs[2].grund).toBe("Flieger");
    expect(cs[3].grund).toBeNull();
    expect(causeText(c, cs[0])).toBe(`Verloren durch: ${stichImmun.name} (Stich-Immunität)`);
    expect(causeText(c, cs[3])).toBe(`Verloren durch: ${c.units.get("R01")!.name}`);
    expect(mainCause(cs)?.runde).toBe(3);
    expect(leakCauses(c, report())).toEqual([]);
  });

  it("Ranglisten: Türme nach Schaden, Hüllen je Typ, Schadensarten in fester Reihenfolge", () => {
    const t = (id: number, schaden: number, huellen = 0) => ({ id, typ: "T01", owner: "p1", placer: "p1", schaden, huellen, kerne: 0, stufen: [0, 0, 0] as [number, number, number], verkauft: false });
    const r = report({ getoetet: { R02: 5, R01: 9, R03: 5, R04: 0 }, schaden: { natur: 10, stich: 30 } }, [t(1, 10), t(2, 50), t(3, 50, 4), t(4, 0)]);
    expect(rankTowers(r).map((x) => x.id)).toEqual([3, 2, 1]);
    expect(mvpTower(r)?.id).toBe(3);
    expect(topKills(r)).toEqual([{ unit: "R01", n: 9 }, { unit: "R02", n: 5 }, { unit: "R03", n: 5 }]);
    const sh = damageShares(r, DAMAGE_TYPES);
    expect(sh.map((x) => x.art)).toEqual(["stich", "natur"]);
    expect(sh[0].anteil).toBeCloseTo(0.75);
    expect(mvpTower(report())).toBeNull();
  });

  it("echte Partie: Bericht passt zu den Ranglisten", () => {
    const g = newGame({ mapId: "M01", runSeed: 4242 });
    g.players[0].kerne = 3000;
    for (const s of goodSpots(g, "T01", 2)) g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y });
    for (let i = 0; i < 4; i++) runRound(g);
    const r = matchReport(g);
    const top = rankTowers(r);
    expect(top.length).toBeGreaterThan(0);
    expect(top[0].schaden).toBe(Math.max(...r.tuerme.map((x) => x.schaden)));
    const total = damageShares(r, DAMAGE_TYPES).reduce((a, x) => a + x.anteil, 0);
    expect(total).toBeCloseTo(1);
    expect(topKills(r).reduce((a, x) => a + x.n, 0)).toBeLessThanOrEqual(r.stats.huellen);
  });
});

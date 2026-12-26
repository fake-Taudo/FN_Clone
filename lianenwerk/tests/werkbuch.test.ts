// Werkbuch (11.4) und Partie-Auswertung (16.3): Texte decken alle Daten ab, Ursachen der Durchbrüche stimmen.
import { describe, expect, it } from "vitest";
import { matchReport, type MatchReport } from "@sim/report";
import { newStats } from "@sim/stats";
import { loadUnlocks, PROGRESSION } from "@sim/data";
import { DAMAGE_TYPES, type StatusId } from "@sim/types";
import { DMG_INFO, STATUS_ICON, STATUS_IDS, STATUS_INFO, layerChain, statusSources, towerTips } from "../packages/client/src/ui/lexicon";
import { TEXTS } from "@sim/texts";
import { partieModus } from "@sim/spielarten";
import { BOSS_RUNDEN, neuInRunde } from "@sim/waves";
import { BUCH } from "../packages/client/src/store/profile";
import { hasIcon } from "../packages/client/src/ui/icons";
import { causeText, damageShares, leakCauses, mainCause, mvpTower, rankTowers, topKills } from "../packages/client/src/game/matchFacts";
import { content, goodSpots, newGame, runRound } from "./helpers";

const c = content;
const levelOf = (id: string) => loadUnlocks().find((u) => u.kind === "turm" && u.id === id)?.level ?? 1;
const clean = (t: string) => !/undefined|NaN|null|\[object/.test(t);

function report(over: Partial<MatchReport["stats"]> = {}, tuerme: MatchReport["tuerme"] = []): MatchReport {
  return {
    mapId: "M01", modus: "mittel", art: "mittel", startRunde: 1, ergebnis: "niederlage", runde: 10, runden: 60, geschafft: 9, leben: 0, startLeben: 150, spielzeit: 600,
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
    expect(src.get("mark")!.length).toBeGreaterThan(0);
    // sortiert nach Freischalt-Level
    for (const list of src.values()) for (let i = 1; i < list.length; i++) expect(list[i].level).toBeGreaterThanOrEqual(list[i - 1].level);
  });

  it("Ballonkunde: jede Karte hat Beschreibung, Konter-Tipp, Farbe, Schichtenfolge und erste Runde", () => {
    const units = [...c.enemies.filter((e) => BUCH.has(e.id)), ...c.bosses];
    expect(units.length).toBe(29);
    const words = /Rostling|Roboter|Maschine|Hülle|abschäl|Durchbruch|Wächter|Zeppelin/;
    for (const d of units) {
      const u = c.units.get(d.id)!;
      expect(d.text.length, d.id).toBeGreaterThan(20);
      expect(d.konter.length, d.id).toBeGreaterThan(10);
      expect(words.test(d.text + d.konter), d.id).toBe(false);
      expect(d.optik.farbe, d.id).toMatch(/^#[0-9A-Fa-f]{6}$/);
      const chain = layerChain(c, u);
      expect(chain[0].unit, d.id).toBe(u);
      expect(chain.at(-1)!.unit.kinder.length, d.id).toBe(0); // die Kette endet innen
      expect(d.klang?.klasse, d.id).toBeGreaterThanOrEqual(1);
    }
    for (const e of c.enemies) expect(e.abRunde, e.id).toBeGreaterThanOrEqual(1);
    const kette = (id: string) => layerChain(c, c.units.get(id)!).map((s) => `${s.anzahl}×${s.unit.id}`);
    expect(kette("schwarz")).toEqual(["1×schwarz", "2×pink", "1×gelb", "1×gruen", "1×blau", "1×rot"]);
    expect(kette("bfb").slice(0, 4)).toEqual(["1×bfb", "4×moab", "4×keramik", "2×regenbogen"]);
    expect(TEXTS.ui.werkbuch.konterTipp).toBe("Konter-Tipp");
  });

  it("die erste Runde im Buch ist die, in der der Ballon wirklich zum ersten Mal fliegt", () => {
    const erste = (modus: string) => {
      const mode = partieModus(c, modus), out: Record<string, number> = {};
      for (let r = 1; r <= 100; r++) for (const id of neuInRunde(c, mode, r)) out[id] ??= r;
      return out;
    };
    const normal = erste("mittel");
    for (const e of c.enemies.filter((x) => x.klasse !== "sonder")) expect(normal[e.id], e.id).toBe(e.abRunde);
  });

  it("jeder Boss nennt Totenköpfe, fünf Stufen und mindestens zwei Kniffe", () => {
    for (const b of c.bosses) {
      expect(b.huelle.length, b.id).toBe(BOSS_RUNDEN.length);
      expect(b.huelleElite.length, b.id).toBe(BOSS_RUNDEN.length);
      for (let i = 0; i < 5; i++) { expect(b.huelleElite[i], b.id).toBeGreaterThan(b.huelle[i]); if (i) expect(b.huelle[i], b.id).toBeGreaterThan(b.huelle[i - 1]); }
      expect(b.totenkoepfe[1], b.id).toBeGreaterThanOrEqual(b.totenkoepfe[0]);
      expect(b.faehigkeiten.length, b.id).toBeGreaterThanOrEqual(2);
      for (const t of [...b.faehigkeiten, b.warnung]) { expect(t.length, b.id).toBeGreaterThan(8); expect(clean(t), `${b.id}: ${t}`).toBe(true); }
    }
  });

  it("alle Schadensarten sind beschrieben", () => {
    for (const a of DAMAGE_TYPES) { expect(DMG_INFO[a].length).toBeGreaterThan(10); expect(hasIcon(a)).toBe(true); }
  });

  it("Turm-Tipps nennen Camo und immune Ballons und bleiben sauber", () => {
    for (const d of c.towers) {
      const tips = towerTips(c, d);
      expect(tips.length, d.id).toBeGreaterThan(0);
      for (const t of tips) expect(clean(t), `${d.id}: ${t}`).toBe(true);
    }
    const t01 = towerTips(c, c.tower.get("T01")!);
    expect(t01.some((t) => t.includes("Camo"))).toBe(true);
    expect(t01.some((t) => t.includes("Blei"))).toBe(true);
  });

  it("Fortschritt: alle Türme haben ein Freischalt-Level, das Werkbuch kennt alle Einheiten", () => {
    for (const d of c.towers) expect(PROGRESSION.turmLevel[d.id], d.id).toBeGreaterThanOrEqual(1);
    // nur die Glieder des Diamondback haben keine eigene Seite
    expect(c.unitList.filter((u) => !BUCH.has(u.id)).map((u) => u.id)).toEqual(["glied"]);
  });
});

describe("Partie-Auswertung", () => {
  const stichImmun = c.enemies.find((e) => e.immun.includes("stich"))!;

  it("Durchbruch-Ursache: Camo und Immunität gegen die Hauptschadensart", () => {
    const r = report({
      schaden: { stich: 500, energie: 20 },
      leaks: [
        { r: 3, unit: stichImmun.id, leben: 6, n: 2, tarn: false, flug: false },
        { r: 3, unit: "rot", leben: 1, n: 1, tarn: false, flug: false },
        { r: 5, unit: "rot", leben: 2, n: 2, tarn: true, flug: false },
        { r: 8, unit: "rot", leben: 1, n: 1, tarn: false, flug: false },
      ],
    });
    const cs = leakCauses(c, r);
    expect(cs.map((x) => x.runde)).toEqual([3, 5, 8]);
    expect(cs[0]).toMatchObject({ leben: 7, unit: stichImmun.id, grund: "Stich-Immunität" });
    expect(cs[1].grund).toBe("Camo");
    expect(cs[2].grund).toBeNull();
    expect(causeText(c, cs[0])).toBe(`Verloren durch: ${stichImmun.name} (Stich-Immunität)`);
    expect(causeText(c, cs[2])).toBe(`Verloren durch: ${c.units.get("rot")!.name}`);
    expect(mainCause(cs)?.runde).toBe(3);
    expect(leakCauses(c, report())).toEqual([]);
  });

  it("Ranglisten: Türme nach Schaden, Hüllen je Typ, Schadensarten in fester Reihenfolge", () => {
    const t = (id: number, schaden: number, huellen = 0) => ({ id, typ: "T01", owner: "p1", placer: "p1", schaden, huellen, kerne: 0, stufen: [0, 0, 0] as [number, number, number], verkauft: false });
    const r = report({ getoetet: { blau: 5, rot: 9, gruen: 5, gelb: 0 }, schaden: { natur: 10, stich: 30 } }, [t(1, 10), t(2, 50), t(3, 50, 4), t(4, 0)]);
    expect(rankTowers(r).map((x) => x.id)).toEqual([3, 2, 1]);
    expect(mvpTower(r)?.id).toBe(3);
    expect(topKills(r)).toEqual([{ unit: "rot", n: 9 }, { unit: "blau", n: 5 }, { unit: "gruen", n: 5 }]);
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

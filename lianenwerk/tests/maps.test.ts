// Kartentests (Phase 4): Jede Karte ist spielbar. Ballons laufen alle Spawnwege und Abzweigungen,
// Kartenregeln feuern, Hindernisse lassen sich räumen, und die Daten passen zu den Vorgaben aus Kapitel 10.
import { afterEach, describe, expect, it } from "vitest";
import { Game } from "@sim/game";
import { ALL_MAPS } from "@sim/maps";
import { MapRuntime, mainPathIds, spawnPathIds, zielOrt } from "@sim/map";
import type { TowerDef } from "@sim/types";
import { pickSpots } from "../tools/balance/placement";
import { analyzeSpots, validateMap } from "../tools/validate-maps";
import { content } from "./helpers";

// Die Kartentests rechnen lange synchron. Nach jedem Test kurz an die Ereignisschleife abgeben,
// damit der Test-Worker seine Statusmeldungen loswird (sonst meldet Vitest eine Zeitüberschreitung).
afterEach(() => new Promise<void>((r) => setTimeout(r, 0)));

/** Vorgaben aus 10.2/10.3: Spawns, Weichen, Wasser, Hindernis-Anzahl und Preisrahmen. */
const SPEC: Record<string, { spawns: number; weichen: number; wasser: boolean; hindernisse: number; preis: [number, number]; regeln: string[] }> = {
  M01: { spawns: 1, weichen: 0, wasser: false, hindernisse: 8, preis: [100, 400], regeln: [] },
  M02: { spawns: 1, weichen: 0, wasser: false, hindernisse: 8, preis: [120, 500], regeln: [] },
  M03: { spawns: 1, weichen: 0, wasser: true, hindernisse: 7, preis: [150, 400], regeln: [] },
  M04: { spawns: 1, weichen: 0, wasser: true, hindernisse: 7, preis: [100, 500], regeln: [] },
  M05: { spawns: 2, weichen: 0, wasser: false, hindernisse: 8, preis: [150, 700], regeln: ["regen"] },
  M06: { spawns: 1, weichen: 1, wasser: true, hindernisse: 6, preis: [150, 600], regeln: [] },
  M07: { spawns: 1, weichen: 2, wasser: false, hindernisse: 10, preis: [200, 900], regeln: [] },
  M08: { spawns: 2, weichen: 1, wasser: false, hindernisse: 8, preis: [250, 1000], regeln: ["lavafluss"] },
  M09: { spawns: 1, weichen: 1, wasser: true, hindernisse: 7, preis: [200, 800], regeln: ["nebel"] },
  M10: { spawns: 2, weichen: 1, wasser: false, hindernisse: 9, preis: [300, 1200], regeln: [] },
  M11: { spawns: 1, weichen: 1, wasser: false, hindernisse: 8, preis: [250, 1000], regeln: ["schneesturm"] },
  M12: { spawns: 2, weichen: 1, wasser: true, hindernisse: 8, preis: [250, 1000], regeln: ["hitzewelle"] },
  M13: { spawns: 2, weichen: 0, wasser: false, hindernisse: 8, preis: [400, 1500], regeln: [] },
  M14: { spawns: 2, weichen: 2, wasser: false, hindernisse: 9, preis: [250, 1100], regeln: [] },
  M15: { spawns: 3, weichen: 2, wasser: true, hindernisse: 10, preis: [200, 1200], regeln: ["gezeiten"] },
  M16: { spawns: 1, weichen: 2, wasser: false, hindernisse: 12, preis: [150, 900], regeln: ["laternen"] },
  M17: { spawns: 2, weichen: 1, wasser: false, hindernisse: 14, preis: [150, 2500], regeln: ["magnetkran"] },
  M18: { spawns: 2, weichen: 2, wasser: false, hindernisse: 12, preis: [300, 1500], regeln: [] },
  M19: { spawns: 2, weichen: 1, wasser: true, hindernisse: 11, preis: [300, 1600], regeln: ["leuchtturm", "sturmwellen"] },
  M20: { spawns: 3, weichen: 2, wasser: false, hindernisse: 14, preis: [400, 2500], regeln: ["alarm"] },
  // Karten nach Vorlage: Der Weg führt aus dem Bild, alle ab Level 1
  M21: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M22: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M23: { spawns: 1, weichen: 0, wasser: false, hindernisse: 7, preis: [100, 500], regeln: [] },
  M24: { spawns: 1, weichen: 0, wasser: true, hindernisse: 6, preis: [100, 500], regeln: [] },
  M25: { spawns: 1, weichen: 0, wasser: false, hindernisse: 24, preis: [0, 0], regeln: [] },
  M26: { spawns: 1, weichen: 0, wasser: false, hindernisse: 12, preis: [100, 500], regeln: [] },
  M27: { spawns: 1, weichen: 0, wasser: true, hindernisse: 9, preis: [100, 500], regeln: [] },
  M28: { spawns: 1, weichen: 0, wasser: true, hindernisse: 7, preis: [100, 500], regeln: [] },
  M29: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M30: { spawns: 1, weichen: 0, wasser: true, hindernisse: 7, preis: [100, 500], regeln: [] },
  M31: { spawns: 1, weichen: 0, wasser: true, hindernisse: 9, preis: [100, 500], regeln: [] },
  M32: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M33: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M34: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M35: { spawns: 1, weichen: 0, wasser: true, hindernisse: 0, preis: [0, 0], regeln: [] },
  M36: { spawns: 1, weichen: 0, wasser: false, hindernisse: 8, preis: [100, 500], regeln: [] },
  M37: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M38: { spawns: 1, weichen: 0, wasser: true, hindernisse: 8, preis: [100, 500], regeln: [] },
  M39: { spawns: 1, weichen: 0, wasser: false, hindernisse: 8, preis: [100, 500], regeln: [] },
};
/** Karten ohne Herzbaum: Der Weg endet außerhalb des Felds. */
const OHNE_BAUM = ["M21", "M22", "M23", "M24", "M25", "M26", "M27", "M28", "M29", "M30", "M31", "M32", "M33", "M34", "M35", "M36", "M37", "M38", "M39"];

describe("Karten", () => {
  it("M01–M20 haben Level 1–48 in aufsteigender Reihenfolge, die Karten ohne Herzbaum sind sofort offen", () => {
    expect(ALL_MAPS.map((m) => m.id)).toEqual(Object.keys(SPEC));
    for (let i = 1; i < 20; i++) expect(ALL_MAPS[i].level).toBeGreaterThanOrEqual(ALL_MAPS[i - 1].level);
    expect(ALL_MAPS[19].level).toBe(48);
    expect(ALL_MAPS.filter((m) => !m.herzbaum).map((m) => m.id)).toEqual(OHNE_BAUM);
    for (const m of ALL_MAPS.slice(20)) expect([m.level, m.schwierigkeit], m.id).toEqual([1, "anfaenger"]);
  });

  it("ohne Herzbaum: Der Weg endet neben dem Feld, und wer dort hinausläuft, kostet Leben", () => {
    for (const id of OHNE_BAUM) {
      const g = new Game(content, { mapId: id, modeId: "leicht", runSeed: 3, players: [{ id: "p1", name: "Bot", farbe: "#2FBF71" }] });
      const ende = content.map.get(id)!.wege[0].punkte.at(-1)!, vorher = g.lives; let weg = 0, ticks = 0;
      expect(ende[0] < 0 || ende[0] > 32 || ende[1] < 0 || ende[1] > 18, id).toBe(true);
      const ziel = zielOrt(content.map.get(id)!); expect(ziel[0] >= 0 && ziel[0] <= 32 && ziel[1] >= 0 && ziel[1] <= 18, id).toBe(true);
      g.command({ c: "start", p: "p1" });
      while (g.phase === "kampf" && ticks++ < 60 * 180) { g.tick(); for (const e of g.events) if (e.k === "leak") weg++; g.events.length = 0; }
      expect(weg, id).toBeGreaterThan(0); expect(g.lives, id).toBeLessThan(vorher);
    }
  });

  for (const def of ALL_MAPS) {
    const spec = SPEC[def.id];
    describe(`${def.id} ${def.name}`, () => {
      it("erfüllt die Vorgaben (Spawns, Weichen, Wasser, Hindernisse, Regeln) und die Validierung", () => {
        expect(spawnPathIds(def).length).toBe(spec.spawns);
        expect(def.wege.reduce((a, w) => a + (w.weichen?.length ?? 0), 0)).toBe(spec.weichen);
        expect(def.wasser.length > 0).toBe(spec.wasser);
        expect(def.hindernisse.length).toBe(spec.hindernisse);
        for (const o of def.hindernisse) {
          expect(o.preis).toBeGreaterThanOrEqual(spec.preis[0]);
          expect(o.preis).toBeLessThanOrEqual(spec.preis[1]);
        }
        expect(def.karteneffekte.map((e) => e.typ).sort()).toEqual([...spec.regeln].sort());
        expect(mainPathIds(def).length).toBeGreaterThanOrEqual(spec.spawns);
        const r = validateMap(def);
        expect(r.fehler).toEqual([]);
        expect(r.weglaenge).toBeGreaterThanOrEqual(45);
        expect(r.weglaenge).toBeLessThanOrEqual(def.herzbaum ? 110 : 160);
        expect(r.bebaubar).toBeGreaterThanOrEqual(0.18);
        expect(r.bauplaetze).toBeGreaterThanOrEqual(25);
        if (spec.wasser) expect(analyzeSpots(def).water.length).toBeGreaterThan(0);
      });

      it("Ballons laufen jeden Weg (Spawns, Abzweigungen im Wechsel, Portal-Ausgänge)", () => {
        const g = new Game(content, { mapId: def.id, modeId: "mittel", runSeed: 5, players: [{ id: "p1", name: "Bot", farbe: "#2FBF71" }] });
        const used = new Set<string>();
        let portals = 0, ticks = 0, ungueltig = 0;
        while ((g.phase === "bau" || g.phase === "kampf") && g.round <= 4 && ticks < 60 * 60 * 6) {
          if (g.phase === "bau") g.command({ c: "start", p: "p1" });
          g.tick();
          ticks++;
          for (const e of g.enemies) {
            if (!e.alive) continue;
            used.add(e.path);
            // zählen statt je Ballon und Tick prüfen: gleiche Aussage, aber viel schneller
            if (!Number.isFinite(e.x) || !Number.isFinite(e.y)) ungueltig++;
          }
          for (const ev of g.events) if (ev.k === "portal") portals++;
          g.events.length = 0;
        }
        expect(ungueltig, "Ballons mit ungültiger Position").toBe(0);
        for (const w of def.wege) expect(used.has(w.id), `Weg ${w.id} unbenutzt`).toBe(true);
        if (def.wege.some((w) => w.muendetIn?.portal)) expect(portals).toBeGreaterThan(0);
      });

      it("ist spielbar: Türme halten die ersten 12 Runden, Hindernisse lassen sich räumen, Kartenregeln schalten", () => {
        const g = new Game(content, { mapId: def.id, modeId: "mittel", runSeed: 99, players: [{ id: "p1", name: "Bot", farbe: "#2FBF71" }] });
        g.players[0].kerne = 1_000_000;
        // Rundenbäume (Tannenhof) lassen sich nicht kaufen, sie fallen in ihrer Runde von selbst
        // Straßenende hat gar keine Hindernisse
        const o = def.hindernisse[0];
        if (o) expect(g.command({ c: "clear", p: "p1", obstacle: o.id }).ok).toBe(!o.runde);
        const t01 = content.tower.get("T01")!;
        let placed = 0;
        for (const s of pickSpots(g, t01, 10)) if (g.command({ c: "place", p: "p1", tower: "T01", x: s.x, y: s.y }).ok) placed++;
        expect(placed).toBeGreaterThanOrEqual(8);
        for (const t of g.towers) t.stats.schaden *= 3;
        const kinds = new Set<string>();
        let ticks = 0;
        while ((g.phase === "bau" || g.phase === "kampf") && g.round <= 12 && ticks < 60 * 60 * 15) {
          if (g.phase === "bau") g.command({ c: "start", p: "p1" });
          g.tick();
          ticks++;
          for (const ev of g.events) kinds.add(ev.k + (ev.k === "karte" ? ":" + ev.typ : ""));
          g.events.length = 0;
        }
        if (o) expect(g.removed.has(o.id)).toBe(true);
        expect(g.phase).not.toBe("niederlage");
        expect(g.round).toBeGreaterThan(12);
        expect(kinds.has("kill")).toBe(true);
        // Zyklische Regeln haben mindestens einmal umgeschaltet (Laternen wirken immer, Alarm nur bei Bossen)
        for (const e of def.karteneffekte) {
          if (e.typ === "laternen" || e.typ === "alarm") continue;
          expect(kinds.has("karte:" + e.typ), `Regel ${e.typ} nie aktiv`).toBe(true);
        }
      }, 60_000);
    });
  }

  it("Gemalte Karten: kein Landturm mit den Füßen im Wasser, kein Boot auf dem Ufer", () => {
    const land = { fussabdruck: "klein", platzierung: "land" } as TowerDef, boot = { fussabdruck: "mittel", platzierung: "wasser" } as TowerDef;
    for (const id of ["M03", "M04", "M06", "M09", "M12", "M15", "M19", "M21", "M22", "M24", "M27", "M28", "M29", "M30", "M31", "M32", "M33", "M34", "M35", "M37", "M38"]) {
      const rt = new MapRuntime(content.map.get(id)!); let boote = 0;
      for (let x = 0.5; x < 32; x += 0.25) for (let y = 0.5; y < 18; y += 0.25) {
        const nass = rt.isWater(x, y), rand = [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].some(([a, b]) => rt.isWater(x + a, y + b) !== nass);
        if (nass || rand) expect(rt.checkPlacement(land, x, y, [], new Set())).not.toBeNull();
        if (rt.checkPlacement(boot, x, y, [], new Set()) === null) { boote++; expect(nass && !rand).toBe(true); }
      }
      expect(boote).toBeGreaterThan(0);
    }
  });
});

// Phase 3: Jeder Turm T01–T28 (27 Türme) in jeder erlaubten Pfad-Kombination (5/2/0) bauen, Fähigkeit auslösen und
// kämpfen lassen. Prüft: keine Abstürze, keine NaN-Werte, Angriffstürme machen Schaden, Upgrades verändern Werte.
import { describe, expect, it } from "vitest";
import type { Game } from "@sim/game";
import type { Tower } from "@sim/entities";
import type { PathId, TowerDef } from "@sim/types";
import { turmFaehigkeit } from "@sim/helden";
import { upgradeBaseText } from "@sim/towerStats";
import { arena, fixtureContent, spawn } from "./fixtures";

const c = fixtureContent();
const REAL = [...c.tower.values()].filter((t) => /^T\d\d$/.test(t.id));
const COMBOS: [PathId, PathId][] = [["A", "B"], ["A", "C"], ["B", "A"], ["B", "C"], ["C", "A"], ["C", "B"]];

/** Freier Platz möglichst nah am Weg (y = 9) bzw. auf dem Teich der Testkarte. */
function spot(g: Game, def: TowerDef): { x: number; y: number } {
  const cands: { x: number; y: number; d: number }[] = [];
  for (let x = 2; x <= 14; x += 0.5) for (let y = 1; y <= 17; y += 0.5) {
    if (g.map.checkPlacement(def, x, y, g.towers, g.removed)) continue;
    cands.push({ x, y, d: Math.abs(y - 9) + Math.abs(x - 8) * 0.1 });
  }
  cands.sort((a, b) => a.d - b.d);
  if (!cands.length) throw new Error(`${def.id}: kein Bauplatz`);
  return cands[0];
}

function finite(t: Tower): string[] {
  const bad: string[] = [];
  for (const [k, v] of Object.entries(t.stats)) if (typeof v === "number" && !Number.isFinite(v)) bad.push(k);
  return bad;
}

function battle(def: TowerDef, main: PathId, side: PathId): { g: Game; t: Tower; dealt: number; hits: number } {
  const g = arena({ runSeed: 11 });
  g.lives = 1_000_000;
  g.command({ c: "start", p: "p1" });
  g.spawnIdx = g.plan!.spawns.length;
  const s = spot(g, def);
  const r = g.command({ c: "place", p: "p1", tower: def.id, x: s.x, y: s.y });
  if (!r.ok) throw new Error(`${def.id}: ${r.text}`);
  const t = g.towerById(r.id!)!;
  // Ein Helfer gleich daneben, damit Unterstützer etwas zu verstärken haben.
  const helperDef = c.tower.get("T01")!;
  const h = spot(g, helperDef);
  g.command({ c: "place", p: "p1", tower: "T01", x: h.x, y: h.y });
  for (let i = 0; i < 5; i++) { const u = g.command({ c: "upgrade", p: "p1", id: t.id, path: main }); if (!u.ok) throw new Error(`${def.id} ${main}${i + 1}: ${u.text}`); }
  for (let i = 0; i < 2; i++) { const u = g.command({ c: "upgrade", p: "p1", id: t.id, path: side }); if (!u.ok) throw new Error(`${def.id} ${side}${i + 1}: ${u.text}`); }
  expect(g.command({ c: "upgrade", p: "p1", id: t.id, path: main }).ok).toBe(false);
  const third = (["A", "B", "C"] as PathId[]).find((p) => p !== main && p !== side)!;
  expect(g.command({ c: "upgrade", p: "p1", id: t.id, path: third }).ok).toBe(false);

  // Ein unverwüstlicher Ballon ganz hinten hält die Runde offen (globale Türme räumen sonst sofort ab).
  const anchor = spawn(g, "rot", 28);
  anchor.hp = anchor.hpMax = 1e9;
  anchor.baseSpeed = 0;
  let hits = 0;
  const units = ["rot", "pink", "weiss", "gruen", "blei", "blau", "keramik", "schwarz", "lila", "gelb"];
  for (let sec = 0; sec < 14; sec++) {
    if (sec % 2 === 0) for (let k = 0; k < 2; k++) {
      const e = spawn(g, units[(sec + k) % units.length], 0.5 + k * 0.6);
      e.hp = e.hpMax = 30;
    }
    // Fähigkeiten gehören bei neuen Türmen zu einem Pfad und sind nicht in jedem Ausbau frei
    if (sec === 3 && t.abilityUnlocked) {
      // Ein Ortswechsel braucht einen freien Platz, alles andere zielt auf den Weg
      // Übertakten zielt auf einen Turm, hier auf den Helfer
      const w = turmFaehigkeit(t.def, t.levels)?.wirkung, ziel = w?.typ === "wechsel" ? s : w?.ziel === "turm" ? h : { x: s.x + 1, y: 9 };
      const a = g.command({ c: "ability", p: "p1", id: t.id, x: ziel.x, y: ziel.y });
      if (!a.ok) throw new Error(`${def.id} Fähigkeit: ${a.text}`);
    }
    for (let i = 0; i < 60; i++) {
      g.tick();
      for (const ev of g.events) if (ev.k === "hit" || ev.k === "pop") hits++;
      for (const e of g.enemies) if (e.hackT > 0 || e.slowT > 0 || e.freezeT > 0 || e.rootT > 0 || e.haltT > 0 || e.revT > 0) hits++;
      g.events.length = 0;
      for (const e of g.enemies) if (!Number.isFinite(e.hp) || !Number.isFinite(e.x) || !Number.isFinite(e.y)) throw new Error(`${def.id}: Ballon mit ungültigen Werten`);
      for (const p of g.projectiles) if (p.alive && (!Number.isFinite(p.x) || !Number.isFinite(p.y))) throw new Error(`${def.id}: Geschoss mit ungültiger Position`);
      expect(g.phase).toBe("kampf");
    }
  }
  return { g, t, dealt: t.counters.schaden, hits };
}

describe("Alle Türme", () => {
  it("27 Türme mit je 15 Upgrades, eindeutigen IDs und Fähigkeit", () => {
    expect(REAL.length).toBe(27);
    const ids = new Set<string>();
    for (const t of REAL) {
      for (const p of ["A", "B", "C"] as const) {
        expect(t.pfade[p].length).toBe(5);
        for (const u of t.pfade[p]) {
          expect(ids.has(u.id)).toBe(false);
          ids.add(u.id);
          expect(upgradeBaseText(u.text).length).toBeLessThanOrEqual(90);
          expect(u.text).toMatch(/\([^()]*→[^()]*\)$/);
          expect(u.effekte.length).toBeGreaterThan(0);
        }
      }
      for (const f of t.faehigkeiten) expect(f.name.length).toBeGreaterThan(0);
      expect(t.platzierSprueche.length).toBe(3);
    }
    expect(ids.size).toBe(405);
  });

  it("jedes Upgrade verändert die Werte des Turms", () => {
    const g = arena();
    for (const def of REAL) {
      for (const p of ["A", "B", "C"] as const) {
        const g2 = arena();
        const s = spot(g2, def);
        const r = g2.command({ c: "place", p: "p1", tower: def.id, x: s.x, y: s.y });
        if (!r.ok) throw new Error(`${def.id}: ${r.text}`);
        const t = g2.towerById(r.id!)!;
        for (let i = 0; i < 5; i++) {
          const before = JSON.stringify(snapshotStats(t));
          const u = g2.command({ c: "upgrade", p: "p1", id: t.id, path: p });
          if (!u.ok) throw new Error(`${def.id}${p}${i + 1}: ${u.text}`);
          const after = JSON.stringify(snapshotStats(t));
          expect(after, `${def.id}${p}${i + 1} ändert nichts`).not.toBe(before);
        }
      }
    }
    expect(g.towers.length).toBe(0);
  });

  for (const def of REAL) {
    it(`${def.id} ${def.name}: alle Pfad-Kombinationen kämpfen ohne Fehler`, () => {
      for (const [main, side] of COMBOS) {
        const { t, dealt, hits } = battle(def, main, side);
        expect(finite(t), `${def.id} ${main}5/${side}2`).toEqual([]);
        if (!t.isSupport) expect(dealt + hits, `${def.id} ${main}5/${side}2 macht keinen Schaden`).toBeGreaterThan(0);
      }
    }, 60_000);
  }
});

/** Vergleichbare Sicht auf die Turmwerte (Maps und Sets als Listen). */
function snapshotStats(t: Tower): unknown {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(t.stats)) {
    if (v instanceof Map) out[k] = [...v.entries()];
    else if (v instanceof Set) out[k] = [...v.values()];
    else out[k] = v;
  }
  return out;
}

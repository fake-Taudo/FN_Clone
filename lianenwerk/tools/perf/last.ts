// Last-Szenario für 19.1: ein voller Kampf mit mindestens 1500 Entitäten (Ballons, Geschosse, Türme, Zonen).
// Genutzt von tests/perf.test.ts; direkt aufrufbar: npx tsx tools/perf/last.ts
import { Game } from "../../packages/sim/src/game";
import type { Content } from "../../packages/sim/src/content";
import { loadContent } from "../../packages/sim/src/data";
import { pickSpots } from "../balance/placement";

export interface LoadResult { entities: number; enemies: number; projectiles: number; towers: number; zones: number; avgMs: number; p95Ms: number; maxMs: number; ticks: number }

/** Baut auf M10 (drei Wege) ein dichtes Feld aus Türmen und füllt die Wege mit zähen Ballons. */
export function heavyFight(c: Content, ticks = 300, target = 1500): LoadResult {
  const g = new Game(c, { mapId: "M10", modeId: "mittel", runSeed: 77, players: [{ id: "p", name: "Last", farbe: "#fff" }] });
  g.players[0].kerne = 1e9;
  g.lives = 1e12;
  // Jeder Turm, der an Land steht und kämpft, auf Stufe 3/2: so sind auch Begleiter, Wachkanonen, Tiere und Zonen dabei
  const kinds = c.towers.filter((t) => t.platzierung !== "wasser" && t.angriff.typ !== "aura" && t.angriff.typ !== "keiner").map((t) => t.id);
  let k = 0;
  for (const s of pickSpots(g, c.tower.get("T03")!, 70, 4)) {
    const id = kinds[k++ % kinds.length];
    const r = g.command({ c: "place", p: "p", tower: id, x: s.x, y: s.y });
    const haupt = (["A", "B", "C"] as const)[k % 3], neben = (["A", "B", "C"] as const)[(k + 1) % 3];
    if (r.ok) for (const p of [haupt, haupt, haupt, neben, neben]) g.command({ c: "upgrade", p: "p", id: r.id!, path: p });
  }
  g.command({ c: "start", p: "p" });
  g.spawnIdx = g.plan!.spawns.length;
  const units = ["gelb", "pink", "schwarz", "lila", "blei", "regenbogen"];
  const paths = g.map.paths;
  const count = () => g.enemies.filter((e) => e.alive).length + g.projectiles.filter((p) => p.alive).length + g.towers.length + g.zones.filter((z) => z.alive).length;
  // Wege gleichmäßig füllen; Nachschub hält die Zahl während der Messung oben
  const refill = () => {
    let i = 0;
    while (count() < target) {
      const p = paths[i % paths.length];
      const e = g.makeEnemy(c.units.get(units[i % units.length])!, [], p.id, (i * 0.37) % Math.max(1, p.length - 2));
      e.hp = e.hpMax = 40;
      i++;
    }
  };
  refill();
  // Aufwärmen: In den ersten rund 60 Ticks übersetzt die JavaScript-Maschine den Code aller 27 Turmarten zugleich (Spitzen bis 50 ms)
  for (let i = 0; i < 90; i++) { if (i % 30 === 0) refill(); g.tick(); g.events.length = 0; }
  refill();
  const ms: number[] = [];
  let peak = 0, en = 0, pr = 0, zn = 0;
  for (let i = 0; i < ticks; i++) {
    if (i % 30 === 0) refill();
    const t0 = performance.now();
    g.tick();
    ms.push(performance.now() - t0);
    g.events.length = 0;
    const n = count();
    if (n > peak) { peak = n; en = g.enemies.filter((e) => e.alive).length; pr = g.projectiles.filter((p) => p.alive).length; zn = g.zones.filter((z) => z.alive).length; }
  }
  const sorted = [...ms].sort((a, b) => a - b);
  return {
    entities: peak, enemies: en, projectiles: pr, towers: g.towers.length, zones: zn, ticks,
    avgMs: ms.reduce((a, x) => a + x, 0) / ms.length, p95Ms: sorted[Math.floor(0.95 * (sorted.length - 1))], maxMs: sorted[sorted.length - 1],
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop()!)) {
  console.log(JSON.stringify(heavyFight(loadContent())));
}

// Dauerlauf für 19.1: eine ganze Partie Schwer (80 Runden) bei ×3 über SimHost mit Snapshot je Frame,
// so wie der Worker sie spielt. Misst den Heap nach erzwungener Speicherbereinigung.
// Aufruf (für die Speichermessung mit --expose-gc): node --expose-gc --import tsx tools/perf/dauerlauf.ts
import { SimHost } from "../../packages/sim/src/host";
import { loadContent } from "../../packages/sim/src/data";
import { pickSpots } from "../balance/placement";

const gc = (globalThis as { gc?: () => void }).gc;
const heap = () => { gc?.(); gc?.(); return process.memoryUsage().heapUsed; };

export interface EnduranceResult { rounds: number; phase: string; frames: number; seconds: number; heapAtStartMB: number; heapAtEndMB: number; growth: number; gcExposed: boolean; maxEnemies: number; leaks: number }

export function endurance(speed = 3): EnduranceResult {
  const c = loadContent();
  const host = new SimHost(c, { mapId: "M10", modeId: "schwer", runSeed: 8080, players: [{ id: "p", name: "Dauer", farbe: "#fff" }] });
  const g = host.game;
  g.players[0].kerne = 1e9;
  // Gemischte Abwehr mit Erkennung, voll ausgebaut (5/2), stark genug für 80 Runden mit echten Leben
  const kinds = ["T09", "T13", "T17", "T21", "T23", "T06", "T16", "T19", "T11", "T07", "T10", "T12", "T14", "T03", "T04", "T22", "T08", "T05"];
  let k = 0;
  for (const s of pickSpots(g, c.tower.get("T03")!, 36, 4)) {
    const id = kinds[k++ % kinds.length];
    const r = g.command({ c: "place", p: "p", tower: id, x: s.x, y: s.y });
    if (!r.ok) continue;
    for (const p of ["A", "A", "A", "A", "A", "B", "B"] as const) g.command({ c: "upgrade", p: "p", id: r.id!, path: p });
  }
  g.command({ c: "auto", p: "p", on: true });
  host.speed = speed;
  const t0 = performance.now();
  let frames = 0, maxEnemies = 0, base = 0, leaks = 0;
  while (g.phase === "bau" || g.phase === "kampf") {
    if (g.phase === "bau") g.command({ c: "start", p: "p" });
    host.advance(1 / 60);
    for (const ev of host.snapshot().ev) if (ev.k === "leak") leaks++;
    frames++;
    maxEnemies = Math.max(maxEnemies, g.enemies.length);
    // Ausgangswert nach dem Aufwärmen (Runde 10: Pools und Caches sind gefüllt)
    if (!base && g.round >= 10) base = heap();
    if (frames > 60 * 60 * 120) break; // Sicherung: höchstens zwei Stunden Spielzeit
  }
  const end = heap();
  return {
    rounds: g.round, phase: g.phase, frames, seconds: Math.round((performance.now() - t0) / 100) / 10,
    heapAtStartMB: Math.round(base / 1048576 * 10) / 10, heapAtEndMB: Math.round(end / 1048576 * 10) / 10,
    growth: base ? (end - base) / base : 0, gcExposed: !!gc, maxEnemies, leaks,
  };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop()!)) {
  console.log(JSON.stringify(endurance(Number(process.argv[2] || 3))));
}

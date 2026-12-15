// Dauerlauf: eine ganze Partie (Modus Mittel, 60 Runden) mit echten Wellen, Wächtern und Bossen.
// Prüft, dass nichts abstürzt, die Partie endet und Speicher/Objektzahlen begrenzt bleiben.
import { describe, expect, it } from "vitest";
import { Game } from "@sim/game";
import { pickSpots } from "../tools/balance/placement";
import { fixtureContent } from "./fixtures";

describe("Dauerlauf", () => {
  it("60 Runden mit gemischten Türmen ohne Fehler, Wächter und Bosse erscheinen und fallen", () => {
    const c = fixtureContent();
    const g = new Game(c, { mapId: "M01", modeId: "mittel", runSeed: 4242, players: [{ id: "p1", name: "Bot", farbe: "#fff" }] });
    g.players[0].kerne = 10_000_000;
    const kinds = ["X02", "X03", "X04", "X10", "X06", "X09", "X16", "X08", "X07", "X11", "X01", "X12", "X13"];
    let k = 0;
    for (const s of pickSpots(g, c.tower.get("X03")!, 26, 4)) {
      const id = kinds[k++ % kinds.length];
      const r = g.command({ c: "place", p: "p1", tower: id, x: s.x, y: s.y });
      if (r.ok) { const t = g.towerById(r.id!)!; t.stats.schaden *= 6; if (t.stats.zoneSchaden) t.stats.zoneSchaden *= 6; if (id === "X01") t.stats.erkennung = true; }
    }
    const seen = new Set<string>();
    let ticks = 0, maxEnemies = 0, maxProj = 0, maxZones = 0;
    while (g.phase === "bau" || g.phase === "kampf") {
      if (g.phase === "bau") g.command({ c: "start", p: "p1" });
      g.tick();
      ticks++;
      for (const e of g.events) if (e.k === "bossIn" || e.k === "bossDown" || e.k === "phase") seen.add(e.k + ":" + ("unit" in e ? e.unit : ""));
      g.events.length = 0;
      maxEnemies = Math.max(maxEnemies, g.enemies.length);
      maxProj = Math.max(maxProj, g.projectiles.length);
      maxZones = Math.max(maxZones, g.zones.length);
      if (ticks > 60 * 60 * 90) break;
    }
    expect(["sieg", "niederlage"]).toContain(g.phase);
    for (const u of ["W1", "W2", "W3", "B1", "B2", "B3"]) expect(seen.has("bossIn:" + u)).toBe(true);
    expect(seen.has("bossDown:W1")).toBe(true);
    expect(seen.has("bossDown:B1")).toBe(true);
    expect([...seen].some((s) => s.startsWith("phase:"))).toBe(true);
    expect(maxEnemies).toBeLessThan(600);
    expect(maxProj).toBeLessThan(3000);
    expect(maxZones).toBeLessThan(400);
  }, 120_000);
});

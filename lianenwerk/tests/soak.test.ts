// Dauerlauf: eine ganze Partie (Modus Mittel, 60 Runden) mit echten Runden und Luftschiffen, dazu ein Boss-Kampf bis Stufe 2.
// Prüft, dass nichts abstürzt, die Partie endet und Speicher/Objektzahlen begrenzt bleiben.
import { describe, expect, it } from "vitest";
import { Game } from "@sim/game";
import { bossArtId } from "@sim/spielarten";
import { pickSpots } from "../tools/balance/placement";
import { fixtureContent } from "./fixtures";

describe("Dauerlauf", () => {
  /** Spielt mit 26 starken Türmen bis zum Ende oder bis Boss-Stufe `stufe` besiegt ist. */
  function lauf(o: { artId?: string; stufe?: number }) {
    const c = fixtureContent();
    const g = new Game(c, { mapId: "M01", modeId: "mittel", ...(o.artId ? { artId: o.artId } : {}), runSeed: 4242, players: [{ id: "p1", name: "Bot", farbe: "#fff" }] });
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
      if (ticks > 60 * 60 * 90 || (g.stats.bossStufe ?? 0) >= (o.stufe ?? 9)) break;
    }
    expect(maxEnemies).toBeLessThan(900); // im Boss-Kampf laufen mehrere Runden übereinander
    expect(maxProj).toBeLessThan(3000);
    expect(maxZones).toBeLessThan(400);
    return { g, seen };
  }

  it("60 Runden mit gemischten Türmen ohne Fehler, die Luftschiffe erscheinen und platzen", () => {
    const { g, seen } = lauf({});
    expect(g.phase).toBe("sieg");
    for (const u of ["moab", "bfb"]) for (const k of ["bossIn", "bossDown"]) expect(seen.has(`${k}:${u}`), `${k} ${u}`).toBe(true);
    expect([...seen].some((s) => /bloonarius|lych|vortex/.test(s))).toBe(false); // Bosse nur im Boss-Kampf
  }, 120_000);

  it("Boss-Kampf: der Boss kommt in Runde 40 und 60, verliert Totenköpfe und fällt", () => {
    const { g, seen } = lauf({ artId: bossArtId("bloonarius", false), stufe: 2 });
    expect(g.phase).not.toBe("niederlage");
    for (const k of ["bossIn", "phase", "bossDown"]) expect(seen.has(k + ":bloonarius"), k).toBe(true);
    expect(g.stats.bossStufe).toBe(2);
  }, 120_000);
});

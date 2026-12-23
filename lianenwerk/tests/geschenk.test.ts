import { describe, expect, it } from "vitest";
import { loadContent, loadUnlocks, PROGRESSION } from "../packages/sim/src/data";
import { Game } from "../packages/sim/src/game";
import { captureState, restoreGame } from "../packages/sim/src/save";
import { defaultProfile, ProfileStore } from "../packages/client/src/store/profile";
import { MemoryKV, Store } from "../packages/client/src/store/storage";

const G = PROGRESSION.tagesgeschenk;
const profil = (kv = new MemoryKV()) => new ProfileStore(new Store(kv), () => defaultProfile(() => 0), PROGRESSION, loadUnlocks());
const tag = (n: number, h = 9) => new Date(2026, 11, n, h);

describe("Tagesgeschenk", () => {
  it("fünf Tage mit steigendem Inhalt, danach von vorn; nur eins je Kalendertag", () => {
    const s = profil();
    for (let i = 0; i < 6; i++) {
      expect(s.geschenkBereit(tag(1 + i))).toBe(true);
      const g = s.holeGeschenk(tag(1 + i, 23))!;
      expect([g.tag, g.xp, g.bananen]).toEqual([i % 5, G.tage[i % 5].xp, G.tage[i % 5].bananen]);
      expect(s.holeGeschenk(tag(1 + i, 23))).toBeNull();
      s.aendereStartBananen(-s.startBananen);
    }
    // Kurz nach Mitternacht ist schon der nächste Tag
    expect(s.geschenkBereit(tag(7, 0))).toBe(true);
  });

  it("verpasste Tage setzen nichts zurück", () => {
    const s = profil();
    s.holeGeschenk(tag(1)); s.holeGeschenk(tag(2));
    expect(s.holeGeschenk(tag(27))!.tag).toBe(2);
  });

  it("eine verstellte Uhr sperrt die Truhe nicht für immer, zurückdrehen bringt aber nichts Doppeltes", () => {
    const s = profil();
    s.holeGeschenk(tag(10));
    expect(s.geschenkBereit(tag(9))).toBe(false);
    s.holeGeschenk(new Date(2031, 0, 1));
    expect(s.geschenkBereit(tag(11))).toBe(true);
  });

  it("XP zählen sofort und schalten Level frei, Bananen sparen sich bis zur Höchstmenge an und überstehen das Speichern", () => {
    const kv = new MemoryKV(), s = profil(kv);
    let xp = 0, level = 1;
    for (let i = 0; i < 5; i++) { const g = s.holeGeschenk(tag(1 + i))!; xp += g.xp; level = g.stufen.nachher.level; }
    expect(xp).toBe(G.tage.reduce((a, t) => a + t.xp, 0));
    expect(level).toBeGreaterThan(1);
    expect(s.value.neu.length).toBeGreaterThan(0);
    expect(s.startBananen).toBe(G.hoechstens);
    const t = profil(kv);
    expect([t.startBananen, t.geschenkTag, t.value.level]).toEqual([G.hoechstens, 0, level]);
    expect(t.geschenkBereit(tag(5))).toBe(false);
  });

  it("Startbananen kommen einmal in die Partie und bleiben im Spielstand", () => {
    const c = loadContent(), players = [{ id: "p1", name: "A", farbe: "#fff" }];
    const g = new Game(c, { mapId: "M01", modeId: "leicht", runSeed: 1, players, startBonus: 175 });
    expect(g.players[0].kerne).toBe(g.mode.startKerne + 175);
    expect(restoreGame(c, JSON.parse(JSON.stringify(captureState(g)!))).players[0].kerne).toBe(g.mode.startKerne + 175);
  });
});

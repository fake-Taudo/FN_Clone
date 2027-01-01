// Freie Wahl beim Aufstieg, Geschenkbox ab Level 30 und das Anheben alter Profile (data/progression.json „tuerme“).
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { offeneWahlen, turmReihe } from "@sim/progression";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { ProfileStore, defaultProfile, migrateProfile, type MatchSummary } from "../packages/client/src/store/profile";
import { content } from "./helpers";

const pr = PROGRESSION, B = pr.tuerme.box;
const neu = () => new ProfileStore(new Store(new MemoryKV()), () => defaultProfile(() => 0.5), pr, loadUnlocks());
const partie = (o: Partial<MatchSummary> = {}): MatchSummary => ({
  mapId: "M01", modus: "mittel", kartenSchwierigkeit: "anfaenger", ergebnis: "sieg", runden: 60, erreicht: 60,
  dauer: 1800, huellen: 40000, gebaut: { T01: 4 }, bosseBesiegt: [], spieler: 1, ...o,
});
const alleWaehlen = (s: ProfileStore) => { for (let w = s.offeneWahlen[0]; w; w = s.offeneWahlen[0]) s.waehleTurm(w.affen[0]); };

describe("Wahl beim Aufstieg", () => {
  it("am Anfang gibt es nur den Dart-Affen, jeder andere kommt aus genau einer Wahl oder der Geschenkbox", () => {
    const s = neu();
    expect(content.towers.filter((t) => s.isUnlocked(t.id)).map((t) => t.id)).toEqual(["T01"]);
    expect(turmReihe(pr).slice().sort()).toEqual(content.towers.map((t) => t.id).sort());
    for (const w of pr.tuerme.wahlen) expect(w.level).toHaveLength(w.tuerme.length);
  });

  it("nach der letzten Wahl einer Gruppe gehört einem jeder Affe daraus", () => {
    const s = neu();
    for (const [level, n] of [[6, 5], [12, 11], [20, 16], [26, 20]]) {
      s.setLevel(level);
      alleWaehlen(s);
      expect(s.value.tuerme, `Level ${level}`).toHaveLength(n);
      for (const w of pr.tuerme.wahlen) if (w.level.at(-1)! <= level) expect(w.tuerme.every((t) => s.isUnlocked(t)), w.gruppe).toBe(true);
    }
    expect(s.offeneWahlen).toEqual([]);
  });

  it("zur Wahl stehen nur Affen der Gruppe, die man noch nicht hat", () => {
    const [w] = offeneWahlen(pr, 4, ["T15", "T03"]);
    expect(w).toEqual({ gruppe: "Primär", level: 4, nr: 3, von: 5, affen: ["T21", "T02", "T18"] });
    const s = neu();
    s.setLevel(2);
    expect(s.waehleTurm("T01")).toBe(false);
    expect(s.waehleTurm("T20")).toBe(false);
    expect(s.waehleTurm("T02")).toBe(true);
    expect(s.waehleTurm("T03")).toBe(false); // Wahl verbraucht
  });

  it("Bauleiste und Affenmenü nennen das Level der nächsten Wahl, danach die Geschenkbox", () => {
    const s = neu();
    expect(s.woher("T18")).toEqual({ art: "wahl", level: 2 });
    expect(s.naechsteWahl(["Primär", "Militär"])).toEqual({ gruppe: "Primär", level: 2 });
    expect(s.naechsteWahl(["Zauberer"])).toEqual({ gruppe: "Zauberer", level: 15 });
    s.setLevel(6);
    alleWaehlen(s);
    expect(s.naechsteWahl(["Primär", "Militär"])).toEqual({ gruppe: "Militär", level: 7 });
    s.setLevel(26);
    alleWaehlen(s);
    expect(s.naechsteWahl(["Primär"])).toBe("box");
    expect(s.woher("T20")).toEqual({ art: "box", level: 30 });
  });
});

describe("Geschenkbox", () => {
  const ab30 = () => { const s = neu(); s.setLevel(30); alleWaehlen(s); return s; };

  it("öffnet mit Level 30 und kostet ein Zehntel der Werte aus dem Dokument", () => {
    const s = neu();
    s.setLevel(29);
    expect(s.boxOffen).toBe(false);
    expect(s.waehleBox("T20")).toBe(false);
    s.setLevel(30);
    expect(s.boxWartet).toBe(true);
    expect(B.ballons).toEqual({ T20: 350000, T11: 300000, T23: 300000, T07: 350000, T04: 300000, T09: 350000 });
  });

  it("zählt nur für den ausgewählten Affen; der Stand der anderen bleibt beim Wechsel", () => {
    const s = ab30();
    expect(s.recordMatch(partie()).box).toBeUndefined(); // noch keiner ausgewählt
    s.waehleBox("T20");
    expect(s.boxWartet).toBe(false);
    expect(s.recordMatch(partie()).box).toEqual({ id: "T20", vorher: 0, nachher: 40000, ziel: 350000, fertig: false });
    s.waehleBox("T11");
    s.recordMatch(partie({ huellen: 1500 }));
    expect(s.boxStand("T20").n).toBe(40000);
    expect(s.boxStand("T11").n).toBe(1500);
    expect(s.boxStand("T23").n).toBe(0);
  });

  it("im Koop zählen nur die Ballons der eigenen Affen", () => {
    const s = ab30();
    s.waehleBox("T20");
    const r = s.recordMatch(partie({ spieler: 2, huellen: 90000, affen: { T01: [700, 1, 100], T03: [300, 1, 100] } } as Partial<MatchSummary>));
    expect(r.box).toMatchObject({ vorher: 0, nachher: 1000 });
  });

  it("voll: Affe gehört einem, die Auswahl ist wieder frei und er wartet aufs Auspacken", () => {
    const s = ab30();
    s.waehleBox("T23");
    expect(s.recordMatch(partie({ huellen: 999999 })).box).toMatchObject({ id: "T23", nachher: 300000, fertig: true });
    expect(s.isUnlocked("T23")).toBe(true);
    expect(s.isNew("T23")).toBe(true);
    expect(s.value.box).toMatchObject({ wahl: "", auspacken: ["T23"] });
    expect(s.boxWartet).toBe(true);
    expect(s.waehleBox("T23")).toBe(false);
    s.ausgepackt("T23");
    expect(s.value.box.auspacken).toEqual([]);
  });

  it("2000 Affengeld holen einen Affen sofort", () => {
    const s = ab30();
    expect(B.preis).toBe(2000);
    expect(s.value.affengeld).toBeLessThan(2000);
    expect(s.kaufeBox("T20")).toBe(false);
    for (let i = 0; i < 400 && s.value.affengeld < 2000; i++) s.recordMatch(partie({ mapId: "M02", modus: i % 2 ? "schwer" : "leicht" }));
    const vorher = s.value.affengeld;
    expect(vorher).toBeGreaterThanOrEqual(2000);
    s.waehleBox("T20");
    expect(s.kaufeBox("T20")).toBe(true);
    expect(s.value.affengeld).toBe(vorher - 2000);
    expect(s.isUnlocked("T20")).toBe(true);
    expect(s.value.box.wahl).toBe("");
    expect(s.kaufeBox("T20")).toBe(false);
    expect(s.kaufeBox("T03")).toBe(false); // steckt nicht in der Box
  });
});

describe("Alte Profile (Version 5)", () => {
  const alt = { schemaVersion: 5, name: "Alt", level: 14, xp: 321, meister: 0, affengeld: 777, turmXp: { T27: 500 }, turmStufen: { T27: [3, 2, 1] }, neu: ["turm:T27"], siegel: { M01: ["leicht"] } };

  it("Level, XP, Affengeld und gekaufte Upgrades bleiben, die Affen wählt man passend zum Level neu", () => {
    const store = new Store(new MemoryKV());
    store.write("profil", alt);
    const p = migrateProfile(alt, defaultProfile(() => 0), pr.maxLevel).profile;
    expect(p).toMatchObject({ level: 14, xp: 321, affengeld: 777, tuerme: [], neu: [], turmStufen: { T27: [3, 2, 1] }, turmXp: { T27: 500 } });
    expect(offeneWahlen(pr, p.level, p.tuerme)).toHaveLength(11);
  });

  it("schon gewählte Affen bleiben, Unsinn in der Box fällt weg", () => {
    const p = migrateProfile({ ...alt, tuerme: ["T27", "T27", "x"], box: { wahl: "T27", ballons: { T20: 5, böse: 3 }, auspacken: ["T20"] } }, defaultProfile(() => 0), pr.maxLevel).profile;
    expect(p.tuerme).toEqual(["T27"]);
    expect(p.box).toEqual({ wahl: "", ballons: { T20: 5 }, auspacken: [] });
  });
});

// Werkbank-Level, XP und Freischaltungen (Kapitel 11) sowie das Profil (11.5, 16.1).
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { addXp, masterTitle, matchXp, nextUnlock, xpForLevel, xpPerMaster, xpToReach } from "@sim/progression";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { PROFILE_KEY, PROFILE_VERSION, ProfileStore, defaultProfile, migrateProfile, sanitizeName, topOf, type MatchSummary } from "../packages/client/src/store/profile";

const pr = PROGRESSION;
const table = loadUnlocks();
const fresh = () => new ProfileStore(new Store(new MemoryKV()), () => defaultProfile(() => 0.5), pr, table);

const match = (o: Partial<MatchSummary> = {}): MatchSummary => ({
  mapId: "M01", modus: "mittel", kartenSchwierigkeit: "anfaenger", ergebnis: "sieg", runden: 60, erreicht: 60,
  dauer: 1800, huellen: 4000, gebaut: { T01: 4, T11: 2 }, bosseBesiegt: ["B1", "B2", "B3"], spieler: 1, ...o,
});

describe("XP und Level (11.2)", () => {
  it("rechnet die Formel für Levelschritte und Partien", () => {
    expect(xpForLevel(pr, 1)).toBe(round(250 + 90 + 4));
    expect(xpForLevel(pr, 10)).toBe(250 + 900 + 400);
    expect(xpForLevel(pr, 49)).toBe(Math.round(250 + 90 * 49 + 4 * 49 * 49));
    // Beispiel aus 11.2: Sieg auf Mittel, Anfänger-Karte, 60 Runden = 2300 XP
    expect(matchXp(pr, { runden: 60, sieg: true, modus: "mittel", kartenSchwierigkeit: "anfaenger", spieler: 1 }).gesamt).toBe(2300);
    // Niederlage zählt auch: 12 Runden auf Schwer, Experten-Karte, zu dritt
    const l = matchXp(pr, { runden: 12, sieg: false, modus: "schwer", kartenSchwierigkeit: "experte", spieler: 3 });
    expect(l.gesamt).toBe(Math.round(12 * 25 * 1.3 * 1.6 * 1.2));
    expect(matchXp(pr, { runden: 40, sieg: true, modus: "leicht", kartenSchwierigkeit: "mittel", spieler: 1 }).gesamt).toBe(Math.round(1800 * 0.8 * 1.15));
  });

  it("steigt über mehrere Level auf und liefert die Freischaltungen je Stufe", () => {
    const r = addXp(pr, table, { level: 1, xp: 0, meister: 0 }, xpToReach(pr, 5) + 10);
    expect(r.nachher).toEqual({ level: 5, xp: 10, meister: 0 });
    expect(r.schritte.map((s) => s.level)).toEqual([2, 3, 4, 5]);
    const ids = r.schritte.flatMap((s) => s.unlocks.map((u) => u.id));
    expect(ids).toEqual(["M03", "T05", "M04", "T20", "schwer"]);
  });

  it("geht nach Level 50 in Meisterstufen über", () => {
    const r = addXp(pr, table, { level: 50, xp: 0, meister: 0 }, xpPerMaster(pr) * 2 + 5);
    expect(r.nachher).toEqual({ level: 50, xp: 5, meister: 2 });
    expect(masterTitle(pr, 1)).toBe("Lianenmeister");
    expect(masterTitle(pr, pr.meisterTitel.length + 2)).toBe(`${pr.meisterTitel.at(-1)} 3`);
    expect(r.schritte.every((s) => s.unlocks.length === 0)).toBe(true);
  });

  it("die Freischalt-Tabelle folgt 11.3", () => {
    const at = (lv: number) => table.filter((u) => u.level === lv).map((u) => u.id);
    expect(at(1)).toEqual(["T01", "T02", "T11", "T15", "H01", "M01", "M02", "leicht", "mittel"]);
    expect(at(48)).toEqual(["T24", "M20"]);
    expect(table.filter((u) => u.kind === "turm")).toHaveLength(28);
    expect(table.filter((u) => u.kind === "karte")).toHaveLength(20);
    expect(nextUnlock(table, 5, "turm")?.id).toBe("T28");
    expect(nextUnlock(table, 6, "turm")?.id).toBe("T03");
    expect(nextUnlock(table, 48)).toBeNull();
  });
});

describe("Profil (11.5, 16.1)", () => {
  it("startet mit Standardnamen bis 12 Zeichen und säubert Namen", () => {
    const p = defaultProfile(() => 0.99);
    expect(p.name).toBe("Affenfreund9");
    expect(p.name.length).toBeLessThanOrEqual(12);
    expect(sanitizeName("  Ranka   die\u0000 Große Schrauberin ")).toBe("Ranka die Gr");
    expect(sanitizeName(" ​ ")).toBeNull();
  });

  it("verbucht eine Partie: XP, Level-Up, NEU-Badges, Siegel und Statistik", () => {
    const s = fresh();
    expect(s.isUnlocked("turm", "T05")).toBe(false);
    expect(s.isUnlocked("modus", "schwer")).toBe(false);
    const r = s.recordMatch(match(), new Date("2026-12-16T10:00:00Z"));
    expect(r.xp.gesamt).toBe(2300);
    expect(r.neuesSiegel).toBe(true);
    expect(s.value.level).toBe(5); // 344 + 446 + 556 + 674 = 2020 ≤ 2300
    expect(s.isUnlocked("turm", "T05")).toBe(true);
    expect(s.isNew("turm", "T05")).toBe(true);
    expect(s.isNew("karte", "M03")).toBe(true);
    s.markUsed("turm", "T05");
    expect(s.isNew("turm", "T05")).toBe(false);
    expect(s.value.siegel.M01).toEqual(["mittel"]);
    expect(s.value.stats).toMatchObject({ partien: 1, siege: 1, huellen: 4000, bosseBesiegt: 3, besteRunde: 60 });
    expect(s.value.werkbuch.bosse).toEqual(["B1", "B2", "B3"]);
    expect(s.value.erstesSpiel).toBe("2026-12-16T10:00:00.000Z");
    // Gleiches Siegel zählt nicht doppelt, Aufgeben zählt als eigene Spalte
    expect(s.recordMatch(match()).neuesSiegel).toBe(false);
    s.recordMatch(match({ ergebnis: "aufgegeben", runden: 3, erreicht: 4, mapId: "M02", gebaut: { T02: 9 } }));
    expect(s.value.stats.aufgegeben).toBe(1);
    expect(topOf(s.value.stats.turmNutzung)).toBe("T02");
    expect(topOf(s.value.stats.kartenNutzung)).toBe("M01");
  });

  it("speichert, migriert und schützt neuere Versionen", () => {
    const kv = new MemoryKV();
    const store = new Store(kv);
    const s = new ProfileStore(store, () => defaultProfile(() => 0), pr, table);
    s.rename("Kiki");
    s.see(["R01", "R05", "W1", "B1", "R01"]);
    expect(s.value.werkbuch).toEqual({ rostlinge: ["R01", "R05"], waechter: ["W1"], bosse: [] });
    const saved = store.read<{ name: string; schemaVersion: number }>(PROFILE_KEY)!;
    expect(saved.name).toBe("Kiki");
    expect(saved.schemaVersion).toBe(PROFILE_VERSION);
    // kaputte Werte fallen auf Standard zurück, ohne Version wird angehoben
    const m = migrateProfile({ level: 999, xp: -5, name: "", neu: ["turm:T05", "<script>"], siegel: { M01: ["mittel", "ultra"], X: ["leicht"] } }, defaultProfile(() => 0), 50, table);
    expect(m.profile.level).toBe(50);
    expect(m.profile.xp).toBe(0);
    expect(m.profile.name).toBe("Affenfreund1");
    expect(m.profile.neu).toEqual(["turm:T05"]);
    expect(m.profile.siegel).toEqual({ M01: ["mittel"] });
    // neuere Version: lesen, aber nicht überschreiben
    store.write(PROFILE_KEY, { schemaVersion: PROFILE_VERSION + 1, name: "Zukunft", level: 7 });
    const z = new ProfileStore(store, () => defaultProfile(), pr, table);
    expect(z.readonly).toBe(true);
    expect(z.value.level).toBe(7);
    z.rename("Jetzt");
    expect(store.read<{ name: string }>(PROFILE_KEY)!.name).toBe("Zukunft");
  });

  it("Entwicklermenü: Level setzen und alles freischalten", () => {
    const s = fresh();
    s.setLevel(13);
    expect(s.isUnlocked("turm", "T08")).toBe(true);
    expect(s.isUnlocked("turm", "T16")).toBe(false);
    expect(s.isNew("karte", "M08")).toBe(true);
    s.setLevel(2);
    expect(s.isNew("karte", "M08")).toBe(false);
    s.unlockAll = true;
    expect(s.isUnlocked("turm", "T24")).toBe(true);
  });
});

function round(n: number): number { return Math.round(n); }

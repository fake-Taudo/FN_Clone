// Affenwissen, Erfolge und Kräfte im Profil: Punkte, Gebühren, Zurücksetzen, An/Aus, Vorrat, Umzug alter Profile.
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { spielart } from "@sim/spielarten";
import { KRAFT_MAX, kraftDef } from "@sim/kraefte";
import { ALLE_WISSEN, WISSEN, punkteAusLevel } from "@sim/wissen";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { PROFILE_KEY, PROFILE_VERSION, ProfileStore, defaultProfile, migrateProfile, type MatchSummary, type Profile } from "../packages/client/src/store/profile";

const basis = () => defaultProfile(() => 0.5);
const laden = (teil: Partial<Profile> = {}, store = new Store(new MemoryKV())) => { store.write(PROFILE_KEY, { ...basis(), ...teil }); return new ProfileStore(store, basis, PROGRESSION, loadUnlocks()); };
const umzug = (roh: Record<string, unknown>) => migrateProfile(roh, basis(), PROGRESSION.maxLevel, loadUnlocks()).profile;
const sieg = (mapId: string, art: string, o: Partial<MatchSummary> = {}): MatchSummary => ({
  mapId, modus: spielart(art)!.stufe, art, makellos: true, kartenSchwierigkeit: "anfaenger", ergebnis: "sieg", runden: 40, erreicht: 40, dauer: 600, huellen: 100, gebaut: {}, bosseBesiegt: [], spieler: 1, ...o,
});

describe("Wissenspunkte", () => {
  it("139 aus Leveln und 15 aus Erfolgen reichen für alle 145 Wissen", () => {
    expect(punkteAusLevel(29)).toBe(0);
    expect(punkteAusLevel(30)).toBe(1);
    expect(punkteAusLevel(33)).toBe(3);
    expect(punkteAusLevel(170)).toBe(139);
    expect(WISSEN.erfolge.reduce((n, e) => n + e.punkte, 0)).toBe(15);
    expect(laden({ level: 170, erfolge: WISSEN.erfolge.map((e) => e.id) }).punkteGesamt).toBe(154);
    expect(ALLE_WISSEN).toHaveLength(145);
  });

  it("alte Profile: Meisterstufen werden Level über 50, die Punkte gibt es rückwirkend", () => {
    expect(PROFILE_VERSION).toBe(5);
    expect(umzug({ schemaVersion: 3, name: "Alt", level: 41, xp: 5, meister: 0 })).toMatchObject({ level: 41, xp: 5, meister: 0 });
    const m = umzug({ schemaVersion: 3, name: "Alt", level: 50, xp: 5, meister: 7 });
    expect(m).toMatchObject({ level: 57, xp: 5, meister: 0 });
    expect(laden(m).punkteFrei).toBe(28 - 2);
    expect(umzug({ schemaVersion: 3, name: "Alt", level: 50, meister: 130 })).toMatchObject({ level: 170, meister: 10 });
  });

  it("freischalten kostet einen Punkt und einmalig die Gebühr; Zurücksetzen kostet Affengeld und lässt Gebühren bezahlt", () => {
    const store = new Store(new MemoryKV()), p = laden({ level: 60, affengeld: 5000 }, store);
    const teuer = ALLE_WISSEN.find((w) => p.wissenGebuehr(w.id) > 0)!;
    expect(p.kaufeWissen(teuer.id)).toBe(false); // vorher fehlen Punkte im Zweig
    const zweig = WISSEN.zweige.find((z) => z.wissen.includes(teuer))!;
    while (p.wissenZustand(teuer.id) !== "kaufbar") { const w = zweig.wissen.find((x) => x !== teuer && p.wissenZustand(x.id) === "kaufbar" && !p.wissenGebuehr(x.id))!; expect(p.kaufeWissen(w.id)).toBe(true); }
    const n = p.wissenGebuehr(teuer.id), geld = p.value.affengeld, punkte = p.punkteFrei;
    expect(p.kaufeWissen(teuer.id)).toBe(true);
    expect(p.value.affengeld).toBe(geld - n);
    expect(p.punkteFrei).toBe(punkte - 1);
    expect(p.setzeWissenZurueck()).toBe(true);
    expect(p.value.affengeld).toBe(geld - n - WISSEN.zuruecksetzen);
    expect(p.punkteFrei).toBe(p.punkteGesamt);
    expect(p.wissenGebuehr(teuer.id)).toBe(0);
    expect(new ProfileStore(store, basis, PROGRESSION, loadUnlocks()).value.wissen).toEqual(p.value.wissen);
    expect(p.setzeWissenZurueck()).toBe(false);
  });

  it("einzeln und im Ganzen abschaltbar, ohne Kosten", () => {
    const p = laden({ level: 60, affengeld: 100 });
    p.kaufeWissen("P01"); p.kaufeWissen("P02");
    expect(p.aktivesWissen).toEqual(["P01", "P02"]);
    p.schalteWissen("P01");
    expect(p.aktivesWissen).toEqual(["P02"]);
    p.schalteWissenGanz(false);
    expect(p.aktivesWissen).toEqual([]);
    p.schalteWissenGanz(true); p.schalteWissen("P01");
    expect(p.aktivesWissen).toEqual(["P01", "P02"]);
    expect(p.value.affengeld).toBe(100);
  });

  it("Elite Military Training schenkt Militäraffen genau einmal 1.000 XP", () => {
    const w = ALLE_WISSEN.find((x) => x.name === "Elite Military Training")!, p = laden({ level: 100, affengeld: 9000 });
    const zweig = WISSEN.zweige.find((z) => z.wissen.includes(w))!;
    const holen = () => { while (!p.hatWissen(w.id)) { if (p.wissenZustand(w.id) === "kaufbar") p.kaufeWissen(w.id, ["T19", "T11"]); else p.kaufeWissen(zweig.wissen.find((x) => p.wissenZustand(x.id) === "kaufbar" && x !== w)!.id); } };
    holen();
    expect(p.value.turmXp).toMatchObject({ T19: 1000, T11: 1000 });
    p.setzeWissenZurueck(); holen();
    expect(p.value.turmXp).toMatchObject({ T19: 1000, T11: 1000 });
  });
});

describe("Erfolge", () => {
  // „Erster Sieg“ ist hier schon da, damit nur die geprüften Erfolge dazukommen
  const schon = { erfolge: ["sieg1"] };
  it("der erste Sieg bringt seinen Erfolg genau einmal und Pokale, aber keinen Wissenspunkt", () => {
    const p = laden();
    expect(p.recordMatch(sieg("M01", "leicht")).erfolge?.map((e) => [e.id, e.punkte, e.pokale])).toEqual([["sieg1", 0, 10]]);
    expect(p.recordMatch(sieg("M02", "leicht")).erfolge).toBeUndefined();
    expect([p.pokaleGesamt, p.punkteGesamt]).toEqual([10, 0]);
  });
  it("Schimpansen, zwei Affen, ein Affe, Blitzsieg und Truhen zählen", () => {
    const p = laden(schon);
    expect(p.recordMatch(sieg("M01", "schimpansen", { gebautGesamt: 3 })).erfolge?.map((e) => e.id)).toEqual(["meister1"]);
    expect(p.recordMatch(sieg("M01", "schimpansen", { gebautGesamt: 2 })).erfolge?.map((e) => e.id)).toEqual(["zwei"]);
    expect(p.recordMatch(sieg("M02", "schwer", { meiste: 2 })).erfolge).toBeUndefined();
    expect(p.recordMatch(sieg("M02", "schwer", { meiste: 1, ergebnis: "niederlage" })).erfolge).toBeUndefined();
    expect(p.recordMatch(sieg("M02", "schwer", { meiste: 1 })).erfolge?.map((e) => e.id)).toEqual(["einer"]);
    const a = spielart("tag-2026-12-25")!;
    expect(p.recordMatch(sieg(a.karte!, a.id, { spieler: 2, dauer: 899, modus: a.stufe })).erfolge?.map((e) => e.id)).toEqual(["blitz"]);
    expect(p.punkteGesamt).toBe(WISSEN.erfolge.filter((e) => ["meister1", "zwei", "einer", "blitz"].includes(e.id)).reduce((n, e) => n + e.punkte, 0));
  });
  it("zählt zähe Ballons und verschenkte Bananen über Partien hinweg", () => {
    const p = laden({ ...schon, zaehler: { zaehe: 4_999_000, verschenkt: 999_000 } });
    expect(p.recordMatch(sieg("M01", "leicht", { zaehe: 500, gesendet: 500, spieler: 2 })).erfolge).toBeUndefined();
    expect(p.recordMatch(sieg("M01", "leicht", { zaehe: 500, gesendet: 500, spieler: 2 })).erfolge?.map((e) => e.id).sort()).toEqual(["geber", "sapper"]);
  });
  it("schon Erreichtes aus alten Spielständen zählt sofort", () => {
    const p = laden({ siegel: { M01: ["schimpansen"], M02: ["schimpansen"], M03: ["schimpansen"], M04: ["schimpansen"] }, koopSiegel: { M05: ["schimpansen"], M01: ["schimpansen"] } });
    expect(p.value.erfolge.sort()).toEqual(["meister1", "meister5"]);
  });
});

describe("Kräfte im Profil", () => {
  it("kaufen, verbrauchen, höchstens 99, kaputte Werte fallen weg", () => {
    const preis = kraftDef("sturm")!.preis, p = laden({ affengeld: preis * 2 + 5 });
    expect(p.kaufeKraft("sturm") && p.kaufeKraft("sturm")).toBe(true);
    expect(p.kaufeKraft("sturm")).toBe(false);
    expect(p.value).toMatchObject({ affengeld: 5, kraefte: { sturm: 2 } });
    p.verbraucheKraft("sturm"); p.verbraucheKraft("sturm"); p.verbraucheKraft("sturm");
    expect(p.value.kraefte).toEqual({});
    expect(laden({ affengeld: 1e6, kraefte: { sturm: KRAFT_MAX } }).kaufeKraft("sturm")).toBe(false);
    expect(umzug({ ...basis(), kraefte: { sturm: 500, quatsch: 3, zeit: -1 }, wissen: { frei: ["P01", "X99"], an: "nein" } })).toMatchObject({ kraefte: { sturm: KRAFT_MAX }, wissen: { frei: ["P01"], an: true } });
  });
  it("Mo' Monkey Money: Siege bringen 10 % mehr Affengeld", () => {
    const ohne = laden().recordMatch(sieg("M01", "schwer")).affengeld;
    const w = ALLE_WISSEN.find((x) => x.name === "Mo' Monkey Money")!;
    expect(laden({ wissen: { frei: [w.id], aus: [], bezahlt: [], an: true } }).recordMatch(sieg("M01", "schwer")).affengeld).toBe(ohne + Math.round(ohne * 0.1));
    expect(laden({ wissen: { frei: [w.id], aus: [w.id], bezahlt: [], an: true } }).recordMatch(sieg("M01", "schwer")).affengeld).toBe(ohne);
  });
});

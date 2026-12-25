// Spielarten im Profil: Medaillen, Affengeld, Karten freischalten, Helden kaufen, Freispiel und Spielstände je Spielart.
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { captureState } from "@sim/save";
import { koopArt, spielart } from "@sim/spielarten";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { PROFILE_KEY, ProfileStore, defaultProfile, migrateProfile, type MatchSummary } from "../packages/client/src/store/profile";
import { artVon, isSaveKey, listSaves, readSave, saveKey, writeSave } from "../packages/client/src/store/saves";
import { newGame } from "./helpers";

const basis = () => defaultProfile(() => 0.5);
const neu = (store = new Store(new MemoryKV())) => new ProfileStore(store, basis, PROGRESSION, loadUnlocks());
const sieg = (mapId: string, art: string, o: Partial<MatchSummary> = {}): MatchSummary => ({
  mapId, modus: spielart(art)!.stufe, art, makellos: true, kartenSchwierigkeit: "anfaenger", ergebnis: "sieg", runden: 40, erreicht: 40, dauer: 600, huellen: 100, gebaut: {}, bosseBesiegt: [], spieler: 1, ...o,
});

describe("Medaillen und Affengeld", () => {
  it("der erste Sieg zahlt voll und öffnet die nächsten Spielarten, die Wiederholung nur ein Fünftel", () => {
    const p = neu(), r = p.recordMatch(sieg("M01", "leicht"));
    expect(r).toMatchObject({ neuesSiegel: true, affengeld: 75, neueStufe: null });
    expect(r.neueArten.map((a) => a.id)).toEqual(["primaer", "sandkastenLeicht"]);
    expect(p.artOffen("M01", spielart("primaer")!)).toBe(true);
    expect(p.artOffen("M02", spielart("primaer")!)).toBe(false);
    const w = p.recordMatch(sieg("M01", "leicht"));
    expect(w).toMatchObject({ neuesSiegel: false, affengeld: 15, neueArten: [] });
    expect(p.value.affengeld).toBe(90);
    expect(p.recordMatch(sieg("M01", "leicht", { ergebnis: "niederlage" })).affengeld).toBe(0);
  });
  it("Karten: der dritte Sieg auf einer neuen Karte öffnet die Stufe Mittel, getippt wird jede Karte einzeln", () => {
    const p = neu();
    p.setLevel(50);
    expect(p.karteOffen("M08")).toBe(false);
    p.recordMatch(sieg("M01", "leicht"));
    p.recordMatch(sieg("M01", "mittel"));
    expect(p.recordMatch(sieg("M02", "leicht")).neueStufe).toBeNull();
    expect(p.karteWartet).toBe(false);
    expect(p.recordMatch(sieg("M03", "leicht")).neueStufe).toBe("mittel");
    expect(p.karteWartet).toBe(true);
    expect(p.karteOffen("M06")).toBe(false);
    p.karteFreischalten("M06");
    expect(p.karteOffen("M06")).toBe(true);
  });
  it("Schimpansen: schwarze Medaille nur ohne Unterbrechung, sie lässt sich später nachholen", () => {
    const p = neu();
    expect(p.recordMatch(sieg("M01", "schimpansen", { makellos: false }))).toMatchObject({ neuesSiegel: true, schwarz: false, affengeld: 300 });
    expect(p.value.makellos).toEqual([]);
    expect(p.recordMatch(sieg("M01", "schimpansen"))).toMatchObject({ neuesSiegel: true, schwarz: true, affengeld: 60 });
    expect(p.value.makellos).toEqual(["M01"]);
    expect(p.recordMatch(sieg("M01", "schimpansen")).neuesSiegel).toBe(false);
  });
  it("Koop: eigene Medaillen, kleiner Lohn, zählt nicht für die Kartenfreischaltung", () => {
    const p = neu(), r = p.recordMatch(sieg("M01", "mittel", { spieler: 3 }));
    expect(r).toMatchObject({ neuesSiegel: true, affengeld: 25, neueArten: [], neueStufe: null });
    expect(p.value.siegel).toEqual({});
    expect(p.value.koopSiegel).toEqual({ M01: ["mittel"] });
    expect(p.artOffen("M01", spielart("militaer")!)).toBe(false);
    expect(p.artOffenKoop("M01", spielart("militaer")!)).toBe(true);
    expect([koopArt("mittel", "militaer"), koopArt("mittel", "zauber"), koopArt("leicht", "sandkastenLeicht"), koopArt("leicht", undefined)]).toEqual(["militaer", "mittel", "leicht", "leicht"]);
  });
  it("Freispiel: neue Bestmarke und Spielzeit, aber weder XP noch Affengeld", () => {
    const p = neu();
    p.recordMatch(sieg("M01", "leicht"));
    const vorher = p.value, r = p.recordFreispiel(63, 120, 50);
    expect(r).toMatchObject({ neuesSiegel: false, affengeld: 0 });
    expect(r.xp.gesamt).toBe(0);
    expect(p.value.stats).toMatchObject({ besteRunde: 63, partien: 1, siege: 1, spielzeit: 720, huellen: 150 });
    expect([p.value.affengeld, p.value.level, p.value.xp]).toEqual([vorher.affengeld, vorher.level, vorher.xp]);
  });
});

describe("Profil aus Version 2", () => {
  it("behält Helden und gespielte Karten und zahlt das Affengeld alter Siege nach", () => {
    const m = migrateProfile({ schemaVersion: 2, name: "Alt", level: 18, xp: 5, siegel: { M01: ["leicht", "mittel"], M08: ["leicht"] }, stats: { kartenNutzung: { M12: 2 } }, neu: ["turm:T05", "karte:M04", "held:H02"], held: "H03" }, basis(), PROGRESSION.maxLevel, loadUnlocks()).profile;
    expect(m.helden).toEqual(["H02", "H03"]);
    expect(m.affengeld).toBe(75 + 125 + 225);
    expect(m.kartenFrei).toEqual(expect.arrayContaining(["M01", "M08", "M12"]));
    expect(m.neu).toEqual(["turm:T05"]);
    expect(m.held).toBe("H03");
    expect(migrateProfile({ schemaVersion: 2, name: "Neu", level: 3 }, basis(), PROGRESSION.maxLevel, loadUnlocks()).profile.helden).toEqual([]);
  });
  it("übersteht Speichern und Laden, kaputte Werte fallen weg", () => {
    const store = new Store(new MemoryKV()), p = neu(store);
    p.recordMatch(sieg("M02", "schimpansen"));
    p.gibAffengeld(400);
    p.kaufeHeld("H02");
    expect(neu(store).value).toEqual(p.value);
    store.write(PROFILE_KEY, { ...p.value, affengeld: -5, makellos: ["M02", "M07", 3], koopSiegel: { M01: ["unsinn"] }, helden: ["H02", "X"] });
    expect(neu(store).value).toMatchObject({ affengeld: 0, makellos: ["M02"], koopSiegel: {}, helden: ["H02"] });
  });
});

describe("Spielstände je Spielart", () => {
  it("Standard und Sonderarten liegen nebeneinander, alte Stände gelten als Standard", () => {
    const store = new Store(new MemoryKV()), am = (h: number) => new Date(Date.UTC(2026, 11, 20, h));
    writeSave(store, captureState(newGame({ mapId: "M01", modeId: "mittel" }))!, 10, am(1));
    writeSave(store, captureState(newGame({ mapId: "M01", modeId: "mittel", artId: "militaer" }))!, 20, am(2), 7);
    expect(listSaves(store).map(artVon)).toEqual(["militaer", "mittel"]);
    expect(readSave(store, "M01", "militaer")).toMatchObject({ art: "militaer", bezahlt: 7, dauer: 20 });
    expect(readSave(store, "M01", "mittel")).not.toHaveProperty("art");
    // ein Stand unter falschem Namen gilt nicht
    store.write(saveKey("M01", "aplatzolypse"), readSave(store, "M01", "militaer"));
    expect(readSave(store, "M01", "aplatzolypse")).toBeNull();
    expect([isSaveKey("spielstand:M01:halb"), isSaveKey("spielstand:M01:quatsch")]).toEqual([true, false]);
  });
});

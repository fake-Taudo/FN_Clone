// Spielarten im Profil: Medaillen, Affengeld, Karten freischalten, Helden kaufen, Freispiel und Spielstände je Spielart.
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { luftschiffStaerke, tempoStaerke } from "@sim/balance";
import { captureState } from "@sim/save";
import { loadContent } from "@sim/data";
import { affengeldFuer, freiAffengeld, freispielModus, koopArt, partieModus, spielart, tagesLohn } from "@sim/spielarten";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { PROFILE_KEY, ProfileStore, defaultProfile, migrateProfile, type MatchSummary } from "../packages/client/src/store/profile";
import { artVon, isSaveKey, listSaves, readSave, saveKey, writeSave } from "../packages/client/src/store/saves";
import { newGame } from "./helpers";

const basis = () => defaultProfile(() => 0.5);
const neu = (store = new Store(new MemoryKV())) => new ProfileStore(store, basis, PROGRESSION, loadUnlocks());
const sieg = (mapId: string, art: string, o: Partial<MatchSummary> = {}): MatchSummary => ({
  mapId, modus: spielart(art)!.stufe, art, makellos: true, kartenSchwierigkeit: "anfaenger", ergebnis: "sieg", runden: 40, erreicht: 40, dauer: 600, huellen: 100, gebaut: {}, bosseBesiegt: [], spieler: 1, ...o,
});

describe("Koop-Tagesaufgabe", () => {
  const tag = (d: string, o: Partial<MatchSummary> = {}) => { const a = spielart("tag-" + d)!; return { ...sieg(a.karte!, a.id, { spieler: 2, ...o }), modus: a.stufe }; };
  it("zahlt einmal am Tag voll, danach wie ein wiederholter Koop-Sieg; allein oder verloren gibt es nichts", () => {
    const p = neu(), voll = tagesLohn("anfaenger");
    expect(p.recordMatch(tag("2026-12-25", { spieler: 1 }))).toMatchObject({ affengeld: 0 });
    expect(p.recordMatch(tag("2026-12-25", { ergebnis: "niederlage" }))).toMatchObject({ affengeld: 0 });
    expect(p.tagOffen("2026-12-25")).toBe(true);
    expect(p.recordMatch(tag("2026-12-25"))).toMatchObject({ affengeld: voll, tagesziel: true, neuesSiegel: false, neueArten: [] });
    expect(p.tagOffen("2026-12-25")).toBe(false);
    const w = p.recordMatch(tag("2026-12-25"));
    expect(w).toMatchObject({ tagesziel: false, affengeld: affengeldFuer(spielart(spielart("tag-2026-12-25")!.stufe)!, "anfaenger", true) });
    expect(p.recordMatch(tag("2026-12-26"))).toMatchObject({ affengeld: voll, tagesziel: true });
    // Ein zurückgestelltes Datum bringt nichts
    expect(p.tagOffen("2026-12-24")).toBe(false);
    expect([p.value.affengeld, p.value.tagesaufgabe]).toEqual([2 * voll + w.affengeld, { letzte: "2026-12-26", tage: 2 }]);
    expect(migrateProfile({ ...p.value, tagesaufgabe: { letzte: "bald", tage: "x" } }, basis(), PROGRESSION.maxLevel, loadUnlocks()).profile.tagesaufgabe).toEqual({ letzte: "", tage: 0 });
  });
  it("gibt keine Medaille", () => {
    const p = neu();
    p.recordMatch(tag("2026-12-25"));
    expect([p.value.siegel, p.value.koopSiegel]).toEqual([{}, {}]);
  });
});

describe("XP-Zuschlag für schwerere Regeln", () => {
  it("gilt für Sieg, Niederlage und freies Spiel, im Koop wie allein", () => {
    const xp = (art: string, o: Partial<MatchSummary> = {}) => neu().recordMatch(sieg("M01", art, o)).xp;
    expect(xp("schwer", { runden: 78 }).gesamt).toBe(3575);
    expect(xp("halb", { runden: 78 })).toMatchObject({ artFaktor: 1.3, gesamt: Math.round(3575 * 1.3) });
    expect(xp("schimpansen", { runden: 95 }).gesamt).toBe(Math.round((95 * 25 + 800) * 1.3 * 1.75));
    expect(xp("alternativ", { runden: 20, ergebnis: "niederlage" }).gesamt).toBe(Math.round(20 * 25 * 1.3 * 1.3));
    expect(xp("boss-lych", { runden: 120 }).gesamt).toBe(3800);
    expect(xp("boss-lych-elite", { runden: 120 }).gesamt).toBe(5700);
    expect(xp("boss-lych-elite", { runden: 120, spieler: 3 }).gesamt).toBe(6840);
    const frei = { mapId: "M01", modus: "leicht" as const, kartenSchwierigkeit: "anfaenger" as const, spieler: 1, runden: 10, erreicht: 50, dauer: 1, huellen: 0, affengeld: 0, rekordNeu: false };
    expect([neu().recordFreispiel(frei).xp.gesamt, neu().recordFreispiel({ ...frei, art: "primaer" }).xp.gesamt]).toEqual([200, 220]);
  });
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
  it("Freies Spiel: XP für die zusätzlichen Runden, Bestmarke, aber keine zweite Medaille", () => {
    const p = neu();
    p.recordMatch(sieg("M01", "leicht"));
    const vorher = p.value, vorXp = p.levelState;
    const r = p.recordFreispiel({ mapId: "M01", modus: "leicht", kartenSchwierigkeit: "anfaenger", spieler: 1, runden: 22, erreicht: 63, dauer: 120, huellen: 50, affengeld: 20, rekordNeu: true });
    expect(r).toMatchObject({ neuesSiegel: false, affengeld: 20, rekord: { runde: 63, neu: true } });
    expect(r.xp.gesamt).toBe(Math.round(22 * PROGRESSION.xp.proRunde * PROGRESSION.modusFaktor.leicht * PROGRESSION.kartenFaktor.anfaenger));
    expect(r.stufen.vorher).toEqual(vorXp);
    expect(p.levelState).toEqual(r.stufen.nachher);
    expect(p.value.stats).toMatchObject({ besteRunde: 63, partien: 1, siege: 1, spielzeit: 720, huellen: 150 });
    // Affengeld zahlt schon die Runde selbst aus, nicht noch einmal das Ende
    expect([p.value.affengeld, p.value.siegel]).toEqual([vorher.affengeld, vorher.siegel]);
  });
  it("Freies Spiel: Rekord je Karte und Affengeld alle zehn Runden, sofort gespeichert", () => {
    const p = neu(), vorher = p.value.affengeld;
    expect(p.freiRunde("M01", 42, 0)).toBe(true);
    expect(p.freiRunde("M01", 51, 10)).toBe(true);
    expect(p.freiRunde("M01", 45, 0)).toBe(false);
    expect(p.freiRunde("M02", 45, 15)).toBe(true);
    expect([p.value.rekorde, p.value.affengeld]).toEqual([{ M01: 51, M02: 45 }, vorher + 25]);
    // Gleich in der ersten freien Runde verloren: Der Rekord zählt trotzdem
    const ende = (mapId: string, erreicht: number) => p.recordFreispiel({ mapId, modus: "leicht", kartenSchwierigkeit: "anfaenger", spieler: 1, runden: 0, erreicht, dauer: 5, huellen: 0, affengeld: 0, rekordNeu: false }).rekord;
    expect(ende("M03", 41)).toEqual({ runde: 41, neu: true });
    expect(ende("M01", 41)).toEqual({ runde: 51, neu: false });
  });
  it("Formel: bis Runde 80 wie immer, danach stetig schneller und zäher, Affengeld bleibt klein", () => {
    const frei = freispielModus(partieModus(loadContent(), "mittel"));
    expect(frei.freiAb).toBe(60);
    expect(freispielModus(frei).freiAb).toBe(60);
    expect([tempoStaerke(80), luftschiffStaerke(80)]).toEqual([1, 1]);
    for (let r = 81; r < 600; r++) {
      expect(tempoStaerke(r), `Tempo ${r}`).toBeGreaterThan(tempoStaerke(r - 1));
      expect(luftschiffStaerke(r), `Luftschiffe ${r}`).toBeGreaterThan(luftschiffStaerke(r - 1));
    }
    const summe = Array.from({ length: 30 }, (_, i) => freiAffengeld(frei, 61 + i, "anfaenger")).reduce((a, b) => a + b, 0);
    expect(summe).toBe(30);
    expect(summe).toBeLessThan(affengeldFuer(spielart("leicht")!, "anfaenger", false));
    expect(freiAffengeld(partieModus(loadContent(), "mittel"), 70, "anfaenger")).toBe(0);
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
  it("Boss-Kämpfe lassen sich speichern, auflisten und fortsetzen, samt schon gezahltem Affengeld", () => {
    const store = new Store(new MemoryKV()), art = "boss-lych-elite";
    writeSave(store, captureState(newGame({ mapId: "M01", modeId: "mittel", artId: art }))!, 10, new Date(), 41, undefined, 100);
    expect(isSaveKey(saveKey("M01", art))).toBe(true);
    expect(listSaves(store).map(artVon)).toEqual([art]);
    expect(readSave(store, "M01", art)).toMatchObject({ art, bezahlt: 41, vorab: 100 });
  });
});

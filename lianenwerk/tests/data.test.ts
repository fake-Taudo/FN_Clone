// Datenvalidierung (19.1 Nr. 3) und Kartenvalidierung (10.4) als Teil der Testsuite.
import { describe, expect, it } from "vitest";
import { validateData } from "../tools/validate-data";
import { validateMaps } from "../tools/validate-maps";
import { readAll } from "../tools/lib/dataFiles";

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe("Datenvalidierung", () => {
  it("alle Datendateien sind gültig", () => {
    const r = validateData();
    expect(r.errors).toEqual([]);
    expect(r.checked).toContain("towers.json");
    expect(r.checked).toContain("maps/M01.json");
  });

  it("jeder Turm hat 3 × 5 Upgrades mit Text, Icon und Sound", () => {
    for (const t of readAll().towers.tuerme) {
      for (const p of ["A", "B", "C"] as const) {
        expect(t.pfade[p]).toHaveLength(5);
        for (const u of t.pfade[p]) {
          expect(u.text.length).toBeGreaterThan(7);
          expect(u.icon.length).toBeGreaterThan(1);
          expect(u.sound.length).toBeGreaterThan(1);
        }
      }
    }
  });

  it("abilities.json enthält alle Fähigkeiten und muss zu towers.json passen", () => {
    const d = clone(readAll());
    const a = d.abilities as { faehigkeiten: { turm: string; zielart: string; icon: string }[] };
    expect(a.faehigkeiten.map((x) => x.turm)).toEqual(d.towers.tuerme.flatMap((t) => t.faehigkeiten.map(() => t.id)));
    expect(new Set(a.faehigkeiten.map((x) => x.zielart))).toEqual(new Set(["sofort", "Zielpunkt"]));
    d.towers.tuerme[3].faehigkeiten[0].abklingzeit += 5;
    expect(validateData(d).errors.join("\n")).toMatch(/abilities.json passt nicht/);
    const d2 = clone(readAll());
    d2.towers.tuerme[0].pfade.C[2].icon = "gibtsnicht";
    expect(validateData(d2).errors.join("\n")).toMatch(/unbekanntes Icon/);
  });

  it("erkennt fehlende Felder, doppelte IDs und kaputte Referenzen", () => {
    const d = clone(readAll());
    // Upgrade ohne Sound
    delete (d.towers.tuerme[0].pfade.A[0] as { sound?: string }).sound;
    expect(validateData(d).errors.join("\n")).toMatch(/sound/);

    const d2 = clone(readAll());
    d2.towers.tuerme[0].pfade.B[1].id = d2.towers.tuerme[0].pfade.B[0].id;
    expect(validateData(d2).errors.join("\n")).toMatch(/Doppelte ID|steht an Stelle/);

    const d3 = clone(readAll());
    d3.enemies.ballons[1].kinder = [{ id: "gibtsnicht", anzahl: 1 }];
    expect(validateData(d3).errors.join("\n")).toMatch(/gibtsnicht/);

    const d4 = clone(readAll());
    d4.enemies.ballons[0].kinder = [{ id: "blau", anzahl: 1 }]; // blau → rot → blau
    expect(validateData(d4).errors.join("\n")).toMatch(/Zyklus/);

    const d5 = clone(readAll());
    d5.towers.tuerme[0].pfade.C[4].effekte = [{ modus: "spezial", spezial: "gibtEsNicht" }];
    expect(validateData(d5).errors.join("\n")).toMatch(/unbekanntes Spezialverhalten/);
  });
});

describe("Kartenvalidierung (10.4)", () => {
  it("meldet einen Weg, der nicht am Herzbaum endet", () => {
    const m = clone(readAll().maps[0]);
    m.wege[0].punkte[m.wege[0].punkte.length - 1] = [16, 9];
    const [r] = validateMaps([m]);
    expect(r.fehler.join("\n")).toMatch(/Herzbaum/);
  });
});

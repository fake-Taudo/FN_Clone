// Texte (17.2/17.3): zentrale Textdatei, Abdeckung, Platzhalter und Upgrade-Klammern.
import { describe, expect, it } from "vitest";
import { TEXTS, fehler, fill, meldung, tooltip } from "@sim/texts";
import { statDiff, upgradeBaseText, upgradeNote } from "@sim/towerStats";
import type { TowerDef } from "@sim/types";
import { validateData } from "../tools/validate-data";
import { readAll } from "../tools/lib/dataFiles";
import { allSprueche, MIN_SPRUECHE } from "../tools/lib/texts";
import { upgradeTextMismatches } from "../tools/upgrade-texts";

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe("Texte", () => {
  it("enthält die Mindestmengen aus 17.3 (60 Ladetipps, 80 Sprüche, 9 Tutorial-Schritte)", () => {
    expect(TEXTS.ranka.ladetipps.length).toBeGreaterThanOrEqual(60);
    expect(allSprueche(TEXTS).length).toBeGreaterThanOrEqual(MIN_SPRUECHE);
    expect(TEXTS.tutorial.schritte.map((s) => s.id)).toEqual(["begruessung", "platzieren", "los", "kerne", "upgrade", "ziel", "vorlauf", "ballon", "faehigkeit"]);
    for (const s of [...TEXTS.ranka.ladetipps, ...allSprueche(TEXTS)]) expect(s.length).toBeLessThanOrEqual(90);
  });

  it("füllt Platzhalter und lässt unbekannte stehen", () => {
    expect(fill("Runde {n} von {max}", { n: 3, max: 40 })).toBe("Runde 3 von 40");
    expect(fill("Hallo {wer}", {})).toBe("Hallo {wer}");
    expect(fehler("kerneFehlen", { n: 120 })).toContain("120");
    expect(meldung("runde", { n: 7 })).toContain("7");
    expect(tooltip("pause")).toMatch(/\(P\)/);
    // Kein Text mit vergessenem Platzhalter-Tippfehler wie „{n“ oder „n}“
    const all = JSON.stringify(TEXTS);
    expect(all).not.toMatch(/\{[a-z]+[^a-zA-Z}]/);
  });

  it("die Prüfung erkennt fehlende Hinweise, Ansagen, Icons und zu wenige Sprüche", () => {
    const d = clone(readAll());
    const t = d.texts as typeof TEXTS;
    delete (t.hinweise as Record<string, unknown>).weiss;
    delete (t.ranka.bossAuftritt as Record<string, unknown>).vortex;
    delete (t.ranka.luftschiffAuftritt as Record<string, unknown>).zomg;
    (t.hinweise.luftschiff as { icon: string }).icon = "gibtsnicht";
    const sp = t.ranka.sprueche as Record<string, string[]>;
    for (const k of Object.keys(sp)) sp[k] = sp[k].slice(0, 3);
    const errs = validateData(d).errors.join("\n");
    expect(errs).toMatch(/Hinweis für weiss fehlt/);
    expect(errs).toMatch(/Boss-Auftritt für vortex fehlt/);
    expect(errs).toMatch(/Luftschiff-Auftritt für zomg fehlt/);
    expect(errs).toMatch(/unbekanntes Icon „gibtsnicht“/);
    expect(allSprueche(t).length).toBeLessThan(MIN_SPRUECHE);
    expect(errs).toContain(`Ranka-Sprüche, mindestens ${MIN_SPRUECHE}`);
  });

  it("Upgrade-Texte enden mit der berechneten Zahlenänderung", () => {
    const d = readAll();
    expect(upgradeTextMismatches(d.towers)).toEqual([]);
    const t01 = d.towers.tuerme[0] as TowerDef;
    expect(upgradeNote(t01, "A", 1)).toBe("(Durchschlag 2 → 4)");
    expect(t01.pfade.A[0].text.endsWith("(Durchschlag 2 → 4)")).toBe(true);
    expect(upgradeBaseText(t01.pfade.A[0].text)).toBe("Geschliffene Spitzen: Jeder Pfeil trifft 2 Ballons mehr.");
    const d2 = clone(d);
    d2.towers.tuerme[0].pfade.A[0].text = "Geschliffene Spitzen: Jeder Pfeil trifft 2 Ballons mehr. (Durchschlag 2 → 5)";
    expect(validateData(d2).errors.join("\n")).toMatch(/T01A1: Upgrade-Text ohne passende Zahlenänderung/);
  });

  it("die Vorschau zeigt auch Status-, Spezial-, Buff- und Bonus-Änderungen", () => {
    const tw = readAll().towers.tuerme as TowerDef[];
    const by = (id: string) => tw.find((t) => t.id === id)!;
    const z = { A: 0, B: 0, C: 0 };
    expect(statDiff(by("T15"), { ...z, A: 3 }, { ...z, A: 4 }).map((r) => r.label)).toContain("Bremsen");
    expect(statDiff(by("T01"), { ...z, A: 4 }, { ...z, A: 5 }).map((r) => r.label)).toEqual(expect.arrayContaining(["Schaden", "Teilkugeln"]));
    expect(statDiff(by("T15"), { ...z, B: 4 }, { ...z, B: 5 }).some((r) => r.key.startsWith("buff."))).toBe(true);
    expect(statDiff(by("T13"), { ...z, B: 4 }, { ...z, B: 5 }).some((r) => r.key === "bonus.boss" && r.nachher === "×1,5")).toBe(true);
  });
});

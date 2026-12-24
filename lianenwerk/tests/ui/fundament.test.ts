// Fundament der neuen Oberfläche (Teil 4): Bildschirmklassen, Aufteilung, Farb-Tokens, Bauleisten-Ansicht, Sperrgründe.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PATH_COLOR } from "../../packages/client/src/tokens";
import { leistenAnsicht, VORFREUDE } from "../../packages/client/src/ui/buildBar";
import { GRUPPEN, nachGruppen } from "../../packages/client/src/ui/gruppen";
import { nochUebrig } from "../../packages/client/src/ui/hud";
import { ICON_NAMES } from "../../packages/client/src/ui/icons";
import { kameraHub, layoutKlasse, teileAuf } from "../../packages/client/src/ui/layout";
import { sperrGrund } from "../../packages/client/src/ui/towerPanel";
import { TEXTS } from "../../packages/sim/src/texts";
import { content } from "../helpers";

const TOKENS = readFileSync(new URL("../../packages/client/src/styles/tokens.css", import.meta.url), "utf8");
const VIEWPORTS: [string, number, number, boolean, string][] = [
  ["iPad hoch Safari", 810, 1010, false, "P"], ["iPad hoch App", 820, 1180, false, "P"], ["iPad quer", 1180, 760, false, "L"],
  ["Desktop 1440", 1440, 900, true, "D"], ["Desktop 1920", 1920, 1080, true, "D"], ["Handy 844", 844, 390, false, "K"], ["Handy 932", 932, 430, false, "K"], ["Handy hoch", 390, 844, false, "hoch"],
];

describe("Bildschirmklassen (6.1)", () => {
  it.each(VIEWPORTS)("%s", (_n, w, h, hover, klasse) => expect(layoutKlasse(w, h, hover)).toBe(klasse));
  it("die Einstellung „Layout“ überstimmt die Automatik, außer wo sie nicht passt", () => {
    expect(layoutKlasse(1180, 760, false, "dock")).toBe("P");
    expect(layoutKlasse(820, 1180, false, "leiste")).toBe("L");
    expect(layoutKlasse(844, 390, false, "dock")).toBe("K");
    expect(layoutKlasse(390, 844, false, "leiste")).toBe("hoch");
  });
  it.each(VIEWPORTS.filter((v) => v[4] !== "hoch"))("%s: Feld 16:9, unbeschnitten, neben Leiste oder Dock", (_n, w, h, hover) => {
    const a = teileAuf(w, h, hover);
    expect(a.feld.width / a.feld.height).toBeCloseTo(16 / 9, 5);
    expect(a.feld.left).toBeGreaterThanOrEqual(-0.01);
    expect(a.feld.top).toBeGreaterThanOrEqual(-0.01);
    expect(a.feld.left + a.feld.width).toBeLessThanOrEqual(a.flaeche.width + 0.01);
    expect(a.feld.top + a.feld.height).toBeLessThanOrEqual(a.flaeche.height + 0.01);
    if (a.dock) { expect(a.leiste).toBeLessThanOrEqual(h * 0.4 + 1); expect(a.flaeche.height + a.leiste).toBeCloseTo(h, 0); expect(a.sheet).toBeLessThanOrEqual(h * 0.52 + 1); }
    else expect(a.flaeche.width + a.leiste).toBeCloseTo(w, 0);
  });
  it("Kamera hebt nur, wenn das Sheet den Turm verdeckt", () => {
    expect(kameraHub(300, 500, 18, 400)).toBe(0);
    expect(kameraHub(600, 500, 18, 400)).toBe(118);
    expect(kameraHub(1200, 500, 18, 400)).toBe(400);
  });
});

describe("Tokens", () => {
  it("Pfadfarben auf Leinwand und in CSS sind gleich", () => {
    for (const p of ["A", "B", "C"] as const) expect(TOKENS).toMatch(new RegExp(`--c-path-${p.toLowerCase()}:\\s*${PATH_COLOR[p]}`, "i"));
  });
  it("keine Farbe steckt doppelt als Hexwert in den neuen Pfad-Stilen", () => {
    const css = ["komponenten.css", "partie.css"].map((f) => readFileSync(new URL("../../packages/client/src/styles/" + f, import.meta.url), "utf8")).join("\n");
    for (const c of Object.values(PATH_COLOR)) expect(css.toLowerCase()).not.toContain(c.toLowerCase());
  });
  it("jedes benutzte Token ist definiert", () => {
    const css = ["style.css", "styles/komponenten.css", "styles/partie.css"].map((f) => readFileSync(new URL("../../packages/client/src/" + f, import.meta.url), "utf8")).join("\n");
    const da = new Set([...TOKENS.matchAll(/(--[a-z0-9-]+)\s*:/g), ...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    // Laufzeitwerte setzt TypeScript („--k“, „--panel-w“ …)
    const quelle = new URL("../../packages/client/src/", import.meta.url);
    const ts = (readdirSync(quelle, { recursive: true }) as string[]).filter((f) => f.endsWith(".ts")).map((f) => readFileSync(new URL(f, quelle), "utf8")).join("\n");
    for (const m of ts.matchAll(/["'`;\s](--[a-z0-9-]+)["'`:]/g)) da.add(m[1]);
    const fehlt = [...new Set([...css.matchAll(/var\((--[a-z0-9-]+)\)/g)].map((m) => m[1]))].filter((v) => !da.has(v));
    expect(fehlt).toEqual([]);
  });
});

describe("Bauleiste (7.4)", () => {
  const zugang = (max: number) => ({ unlocked: (id: string) => Number(id.slice(1)) <= max, isNew: () => false, level: (id: string) => Number(id.slice(1)) });
  it("„Alle“ zeigt jeden freien Turm, dann vier gesperrte nach Level, dann den Rest als Zahl", () => {
    const a = leistenAnsicht(content.towers, null, zugang(10));
    expect(a.frei).toHaveLength(10);
    expect(a.bald.map((b) => b.level)).toEqual([11, 12, 13, 14]);
    expect(a.bald).toHaveLength(VORFREUDE);
    expect(a.frei.length + a.bald.length + a.rest).toBe(content.towers.length);
  });
  it("alles frei: nichts gesperrt, jeder Turm in „Alle“ und in genau einer der vier Gruppen, drei mal sieben", () => {
    const alle = leistenAnsicht(content.towers, null, zugang(99));
    expect(alle).toMatchObject({ bald: [], rest: 0 });
    const zahlen = GRUPPEN.map((k) => leistenAnsicht(content.towers, k, zugang(99)).frei.length);
    expect(zahlen.every((n) => n >= 6 && n <= 8), zahlen.join()).toBe(true);
    expect(zahlen.reduce((n, k) => n + k, 0)).toBe(alle.frei.length);
  });
  it("Affenmenü und Werkbuch: Gruppen in fester Reihenfolge, darin nach Level", () => {
    const l = nachGruppen(content.towers, zugang(99).level).map((t) => t.id);
    expect(l).toHaveLength(27);
    expect(l.slice(0, 7)).toEqual(["T01", "T02", "T03", "T15", "T18", "T20", "T21"]);
    expect(content.towers.find((t) => t.id === l[26])?.kategorie).toBe("Unterstützung");
  });
  it("Karten ohne Wasser blenden Wassertürme aus", () => {
    const a = leistenAnsicht(content.towers, null, zugang(99), (d) => d.platzierung !== "wasser");
    expect(a.frei.every((t) => t.platzierung !== "wasser")).toBe(true);
    expect(a.frei.length).toBeLessThan(content.towers.length);
  });
});

describe("Anzeige und Panel", () => {
  it("„Noch N“ zählt Ballons auf dem Feld und noch kommende", () => {
    expect(nochUebrig(40, 0, 0)).toBe(40);
    expect(nochUebrig(40, 0.5, 6)).toBe(26);
    expect(nochUebrig(40, 1, 3)).toBe(3);
    expect(nochUebrig(40, 1.4, 0)).toBe(0);
  });
  it("Sperrgrund nennt die passende Hälfte der 5/2/0-Regel", () => {
    expect(sperrGrund({ A: 2, B: 1, C: 0 }, "C")).toBe(TEXTS.ui.panel.sperreZwei);
    expect(sperrGrund({ A: 3, B: 2, C: 0 }, "B")).toBe(TEXTS.ui.panel.sperrePfad);
  });
  it("jedes Upgrade- und Fähigkeiten-Icon gibt es wirklich", () => {
    const namen = new Set(ICON_NAMES), fehlt = new Set<string>();
    for (const t of content.towers) for (const i of [...t.faehigkeiten.map((f) => f.icon), ...Object.values(t.pfade).flatMap((p) => p.map((u) => u.icon))]) if (i && !namen.has(i)) fehlt.add(i);
    expect([...fehlt]).toEqual([]);
  });
});

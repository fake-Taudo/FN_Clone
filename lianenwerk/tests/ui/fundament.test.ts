// Fundament der neuen Oberfläche (Teil 4): Bildschirmklassen, Aufteilung, Farb-Tokens, Bauleisten-Ansicht, Sperrgründe.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PATH_COLOR } from "../../packages/client/src/tokens";
import { leistenAnsicht } from "../../packages/client/src/ui/buildBar";
import { GRUPPEN, nachGruppen } from "../../packages/client/src/ui/gruppen";
import { nochUebrig } from "../../packages/client/src/ui/hud";
import { ICON_NAMES } from "../../packages/client/src/ui/icons";
import { kameraHub, kartenKern, layoutKlasse, teileAuf } from "../../packages/client/src/ui/layout";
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
  it.each(VIEWPORTS.filter((v) => v[4] !== "hoch"))("%s: Karte herangeholt, alle Wege, Herzbäume und Hindernisse bleiben sichtbar", (_n, w, h, hover) => {
    const ganz = teileAuf(w, h, hover);
    for (const m of content.maps) {
      const a = teileAuf(w, h, hover, "auto", { t: 0, r: 0, b: 0, l: 0 }, kartenKern(m)), z = a.feld.width / 32;
      expect(a.feld.width / a.feld.height).toBeCloseTo(16 / 9, 5);
      // Füllt der Weg die Karte von oben bis unten (Heiße Quellen), bleibt nichts zum Heranholen
      const kern = kartenKern(m), voll = kern.y1 - kern.y0 > 17;
      expect(a.feld.width / ganz.feld.width, m.id).toBeGreaterThan(voll ? 0.999 : 1.02);
      const da = (x: number, y: number, r: number) => {
        const [px, py] = [a.feld.left + x * z, a.feld.top + y * z];
        expect(px - r * z, `${m.id} ${x}/${y}`).toBeGreaterThanOrEqual(-1); expect(px + r * z, `${m.id} ${x}/${y}`).toBeLessThanOrEqual(a.flaeche.width + 1);
        expect(py - r * z, `${m.id} ${x}/${y}`).toBeGreaterThanOrEqual(-1); expect(py + r * z, `${m.id} ${x}/${y}`).toBeLessThanOrEqual(a.flaeche.height + 1);
      };
      if (m.herzbaum) da(m.herzbaum[0], m.herzbaum[1], 0.8);
      for (const o of m.hindernisse) da(o.position[0], o.position[1], o.radius);
      // Kurven: jeder Punkt, an dem der Weg nicht geradewegs aus dem Bild läuft (die ersten zwei Zellen hinter einem Tor am Rand zählen nicht)
      for (const weg of m.wege) weg.punkte.forEach(([x, y], i, p) => { if (Math.min(x, y, 32 - x, 18 - y) < 2 && [p[0], p[p.length - 1]].some(([gx, gy]) => (gx < 0 || gy < 0 || gx > 32 || gy > 18) && Math.hypot(gx - x, gy - y) < 3.4)) return; const v = p[i - 1], n = p[i + 1]; if (v && n && x > 0 && x < 32 && y > 0 && y < 18 && Math.abs((n[0] - x) * (y - v[1]) - (n[1] - y) * (x - v[0])) > 0.02) da(x, y, 0.7); });
    }
  });
  it("Türme am Kartenrand holen den Rand zurück ins Bild", () => {
    const m = content.maps[0], k = kartenKern(m, [{ x: 0.9, y: 0.9, r: 0.8 }]);
    expect(k.x0).toBeLessThanOrEqual(0.11); expect(k.y0).toBeLessThanOrEqual(0.11);
    expect(kartenKern(m).x0).toBeGreaterThan(1);
  });
  it("Leiste nimmt im Querformat höchstens ein Sechstel der Breite", () => {
    for (const [, w, h, hover, kl] of VIEWPORTS) if (kl !== "hoch" && kl !== "P") expect(teileAuf(w, h, hover).leiste / w).toBeLessThan(0.17);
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
  const zugang = (max: number) => ({ unlocked: (id: string) => Number(id.slice(1)) <= max, isNew: () => false, rang: (id: string) => Number(id.slice(1)), woher: () => ({ art: "wahl" as const, level: 7 }) });
  it("„Alle“ zeigt jeden Turm genau einmal: erst die freien, dann die gesperrten, beide in der Reihenfolge des Affenmenüs", () => {
    const a = leistenAnsicht(content.towers, null, zugang(10));
    expect(a.frei).toHaveLength(10);
    expect(a.zu.every((t) => Number(t.id.slice(1)) > 10)).toBe(true);
    expect(new Set([...a.frei, ...a.zu].map((t) => t.id)).size).toBe(content.towers.length);
    expect(a.frei.length + a.zu.length).toBe(content.towers.length);
    expect(a.zu).toEqual(nachGruppen(a.zu, zugang(10).rang));
    // Ein Reiter zeigt auch nur die gesperrten seiner Gruppe
    expect(leistenAnsicht(content.towers, "Militär", zugang(0)).zu.every((t) => t.kategorie === "Militär")).toBe(true);
  });
  it("alles frei: nichts gesperrt, jeder Turm in „Alle“ und in genau einer der vier Gruppen, drei mal sieben", () => {
    const alle = leistenAnsicht(content.towers, null, zugang(99));
    expect(alle.zu).toEqual([]);
    const zahlen = GRUPPEN.map((k) => leistenAnsicht(content.towers, k, zugang(99)).frei.length);
    expect(zahlen.every((n) => n >= 6 && n <= 8), zahlen.join()).toBe(true);
    expect(zahlen.reduce((n, k) => n + k, 0)).toBe(alle.frei.length);
  });
  it("Affenmenü: Gruppen in fester Reihenfolge, darin nach Level", () => {
    const l = nachGruppen(content.towers, zugang(99).rang).map((t) => t.id);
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

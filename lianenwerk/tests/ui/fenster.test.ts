// Upgrade-Baum, Einstellungen, Pause und Koop (Teil 4, 7.7, 7.8, 7.11): Texte, Daten des Baums, Löschdialog.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadContent } from "@sim/data";
import { TEXTS } from "@sim/texts";
import { statDiff, type Levels } from "@sim/towerStats";
import { PATHS } from "@sim/types";
import { hasIcon, icon } from "../../packages/client/src/ui/icons";

const c = loadContent();
const lies = (f: string) => readFileSync(new URL("../../packages/client/src/" + f, import.meta.url), "utf8");

describe("Upgrade-Baum", () => {
  it("jeder Turm hat drei Pfade mit fünf Upgrades, jedes mit Name und eigenem Symbol", () => {
    for (const t of c.towers) for (const p of PATHS) {
      expect(t.pfade[p], `${t.id} ${p}`).toHaveLength(5);
      for (const u of t.pfade[p]) {
        expect(u.name.length, `${t.id} ${p}`).toBeGreaterThan(1);
        // eigenes Symbol: neue Zeichnung als Bild oder das bisherige SVG, nie der stille Ersatz durch das Info-Symbol
        expect(icon(u.icon), `${t.id} ${u.name}: Symbol ${u.icon}`).toMatch(/^<img class="ic [^>]*src="data:image\/svg\+xml/);
        expect(hasIcon(u.icon), `${t.id} ${u.name}: Symbol ${u.icon} fehlt`).toBe(true);
        expect(icon(u.icon).length, `${t.id} ${u.name}: Symbol ${u.icon} ist leer`).toBeGreaterThan(120);
      }
    }
  });
  it("die Blase hat für die meisten Upgrades eine Werteliste, sonst den Text", () => {
    let mit = 0, alle = 0;
    for (const t of c.towers) for (const p of PATHS) for (let n = 1; n <= 5; n++) {
      const vor: Levels = { A: 0, B: 0, C: 0, [p]: n - 1 }, nach: Levels = { A: 0, B: 0, C: 0, [p]: n };
      alle++;
      if (statDiff(t, vor, nach).length) mit++; else expect(t.pfade[p][n - 1].text.length).toBeGreaterThan(5);
    }
    expect(mit / alle).toBeGreaterThan(0.6);
  });
});

describe("Einstellungen", () => {
  const src = lies("screens/settingsView.ts");
  it("haben UI-Größe mit vier Stufen, Layout, Panel nach Bau und das bewegte Menü", () => {
    for (const p of ["zugang.schrift", "steuerung.layout", "steuerung.panelNachBau", "grafik.parallaxe"]) expect(src, p).toContain(`"${p}"`);
    expect(Object.keys(TEXTS.ui.einstellungen.uiGroessen)).toEqual(["klein", "normal", "gross", "sehrgross"]);
  });
  it("„Alles löschen“: eine rote Taste, der zweite Schritt steht nur im eigenen Fenster (B15)", () => {
    const daten = src.slice(src.indexOf("function dataSection"), src.indexOf("export const HALTEN_MS"));
    expect(daten.match(/danger/g)).toHaveLength(1);
    expect(daten).not.toContain("st-hold");
    expect(src).toMatch(/HALTEN_MS = 2000/);
    expect(TEXTS.ui.einstellungen.loeschenTitel + " " + TEXTS.ui.einstellungen.loeschenText).toMatch(/Wirklich alles löschen\?.*nicht rückgängig/);
  });
});

describe("Pause", () => {
  it("nennt Runde und Modus; unten Hauptseite, Neu starten und Weiter, links der Rest mit Aufgeben in Rot", () => {
    const P = TEXTS.ui.pause;
    expect(P.zeile).toBe("Runde {n} von {max} · {modus}");
    const src = lies("game/session.ts");
    const solo = src.slice(src.indexOf("titel: P.titel, zeile: text, satz: tut"), src.indexOf("private zeigePause("));
    const reihe = [...solo.matchAll(/wort: P\.(\w+)/g)].map((m) => m[1]);
    expect(reihe).toEqual(["karten", "aufgeben", "hauptseite", "neustart"]);
    expect(solo).toMatch(/P\.aufgeben, rot: true/);
    expect(src).toContain("Dein Spielstand ist gespeichert. Unter „Spielen“ trägt diese Karte ein Zeichen, dort geht es weiter.");
    const fenster = lies("screens/pause.ts");
    for (const w of ["P.ziehen", "P.auto", "P.tipps", "P.zahlen", "ton.musik", "ton.oberflaeche", "ton.effekte", "music.jetzt"]) expect(fenster, w).toContain(w);
  });
});

describe("Koop", () => {
  it("Lobby: Alle drücken „Bereit!“, Einstellungen sind für Gäste nur lesbar", () => {
    const src = lies("screens/lobby.ts");
    expect(src).toContain('frei = this.host && r.phase === "lobby"');
    // Aufklapplisten bekommen ihre Aktion nur vom Host, sonst sind sie eine Anzeige
    expect(src).toContain("waehlt: frei ? waehlt : undefined");
    expect(src).toContain('this.host ? (r.offen ? this.gross("lb-privat"');
    expect(src).not.toMatch(/t: "begin"|lb-start/);
    expect(TEXTS.ui.lobby.bereit).toBe("Bereit!");
    expect(TEXTS.ui.koop.senden).toBe("Bananen schicken");
  });
});

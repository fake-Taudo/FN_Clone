// Einstellungen und lokale Daten (13.5, 16.1): Standardwerte, Migration, neuere Versionen, Export/Import, Löschen, Speicher voll.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MemoryKV, PREFIX, Store, exportAll, importAll } from "../packages/client/src/store/storage";
import { SETTINGS_KEY, SETTINGS_VERSION, SettingsStore, defaultSettings, migrateSettings } from "../packages/client/src/store/settings";
import { leistungAn } from "../packages/client/src/ui/perfOverlay";
import { knownVersion } from "../packages/client/src/store/known";
import { autoQualityStep, type AutoQuality } from "../packages/client/src/game/quality";

const base = defaultSettings();

describe("Einstellungen", () => {
  it("Standardwerte folgen 13.5 und den Geräte-Vorlieben", () => {
    expect(base.grafik.qualitaet).toBe("auto");
    expect(base.steuerung.upgradeBestaetigung).toBe("ab4");
    expect(base.zugang.schrift).toBe("normal");
    expect(base.grafik.bewegungReduzieren).toBe(false);
    expect(base.grafik.wackeln).toBe(true);
    expect(defaultSettings({ touch: true }).steuerung.kuerzelZeigen).toBe(false);
  });

  it("vom Gerät übernommenes „Bewegungen reduzieren“ (Version 1) geht einmal wieder aus, selbst gewähltes bleibt", () => {
    const alt = migrateSettings({ schemaVersion: 1, grafik: { bewegungReduzieren: true, wackeln: false, partikel: "wenig" } }, base).settings.grafik;
    expect([alt.bewegungReduzieren, alt.wackeln, alt.partikel]).toEqual([false, true, "wenig"]);
    expect(migrateSettings({ schemaVersion: 1, grafik: { bewegungReduzieren: false, wackeln: false } }, base).settings.grafik.wackeln).toBe(false);
    expect(migrateSettings({ schemaVersion: 2, grafik: { bewegungReduzieren: true, wackeln: false } }, base).settings.grafik.bewegungReduzieren).toBe(true);
  });

  it("nur der Schalter im Spiel stellt Animationen ab, nicht die Vorgabe des Geräts", () => {
    const wurzel = "packages/client", dateien = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? dateien(`${d}/${e.name}`) : /\.(css|ts|html)$/.test(e.name) ? [`${d}/${e.name}`] : []));
    expect([`${wurzel}/index.html`, ...dateien(`${wurzel}/src`)].filter((f) => readFileSync(f, "utf8").includes("prefers-reduced-motion"))).toEqual([]);
  });

  it("übernimmt gültige Werte und verwirft ungültige", () => {
    const r = migrateSettings({ schemaVersion: 1, grafik: { qualitaet: "ultra", partikel: "wenig", wackeln: "ja" }, ton: { musik: 250, effekte: -4 }, spiel: { vorlauf: 3 } }, base);
    expect(r.settings.grafik.qualitaet).toBe("auto");
    expect(r.settings.grafik.partikel).toBe("wenig");
    expect(r.settings.grafik.wackeln).toBe(true);
    expect(r.settings.ton.musik).toBe(100);
    expect(r.settings.ton.effekte).toBe(0);
    expect(r.settings.spiel.vorlauf).toBe(3);
  });

  it("hebt Daten ohne Version an und lehnt neuere Versionen freundlich ab", () => {
    expect(migrateSettings({ zugang: { kontrast: true } }, base).settings.zugang.kontrast).toBe(true);
    const neu = migrateSettings({ schemaVersion: SETTINGS_VERSION + 1, zugang: { schrift: "gross" } }, base);
    expect(neu.schreibgeschuetzt).toBe(true);
    expect(neu.hinweis).toMatch(/neueren Version/);
    expect(neu.settings.zugang.schrift).toBe("gross");
    expect(migrateSettings("kaputt", base).hinweis).toMatch(/zurückgesetzt/);
  });

  it("speichert jede Änderung, aber nie über eine neuere Version", () => {
    const kv = new MemoryKV();
    const store = new Store(kv);
    const s = new SettingsStore(store, base);
    let calls = 0;
    s.subscribe(() => calls++);
    s.set("zugang.schrift", "gross");
    s.set("grafik.partikel", "gibtsnicht");
    expect(JSON.parse(kv.getItem(PREFIX + SETTINGS_KEY)!).zugang.schrift).toBe("gross");
    expect(s.value.grafik.partikel).toBe("normal");
    expect(calls).toBe(2);
    kv.setItem(PREFIX + SETTINGS_KEY, JSON.stringify({ schemaVersion: 99, zugang: { schrift: "klein" } }));
    const s2 = new SettingsStore(store, base);
    s2.set("zugang.kontrast", true);
    expect(JSON.parse(kv.getItem(PREFIX + SETTINGS_KEY)!).schemaVersion).toBe(99);
  });
});

describe("Lokale Daten", () => {
  it("Export und Import geben dieselben Daten zurück", () => {
    const a = new Store(new MemoryKV());
    new SettingsStore(a, base).set("zugang.farbenblind", true);
    const file = exportAll(a, new Date("2026-12-16T10:00:00Z"));
    expect(file.app).toBe("lianenwerk");
    const b = new Store(new MemoryKV());
    const r = importAll(b, JSON.stringify(file), knownVersion);
    expect(r).toEqual({ ok: true, anzahl: 1 });
    expect(new SettingsStore(b, base).value.zugang.farbenblind).toBe(true);
  });

  it("lehnt fremde, kaputte und zu neue Dateien ab, ohne etwas zu schreiben", () => {
    const kv = new MemoryKV();
    const st = new Store(kv);
    const bad = [
      "kein json",
      JSON.stringify({ app: "anderes-spiel", exportVersion: 1, daten: {} }),
      JSON.stringify({ app: "lianenwerk", exportVersion: 9, daten: {} }),
      JSON.stringify({ app: "lianenwerk", exportVersion: 1, daten: { einstellungen: { schemaVersion: 5 } } }),
      JSON.stringify({ app: "lianenwerk", exportVersion: 1, daten: { fremd: { schemaVersion: 1 } } }),
      JSON.stringify({ app: "lianenwerk", exportVersion: 1, daten: { einstellungen: {} } }),
    ];
    for (const t of bad) {
      const r = importAll(st, t, knownVersion);
      expect(r.ok, t).toBe(false);
    }
    expect(kv.length).toBe(0);
  });

  it("„Alles löschen“ entfernt nur eigene Schlüssel", () => {
    const kv = new MemoryKV();
    kv.setItem("fremde-app", "x");
    const st = new Store(kv);
    st.write("einstellungen", { schemaVersion: 1 });
    st.write("profil", { schemaVersion: 1 });
    st.clearAll();
    expect(st.names()).toEqual([]);
    expect(kv.getItem("fremde-app")).toBe("x");
  });

  it("meldet „Speicher voll“, statt abzustürzen", () => {
    const st = new Store(new MemoryKV(40));
    const seen: string[] = [];
    st.onError((r) => seen.push(r.grund));
    expect(st.write("einstellungen", { schemaVersion: 1, viel: "x".repeat(100) })).toEqual({ ok: false, grund: "voll" });
    expect(new Store(null).write("a", 1)).toEqual({ ok: false, grund: "gesperrt" });
    expect(seen).toEqual(["voll"]);
  });
});

describe("Qualitätsautomatik (18)", () => {
  const fresh = (): AutoQuality => ({ slowT: 0, dprCap: 3, density: 1 });
  const run = (q: AutoQuality, fps: number, n: number, enabled = true, dpr = 3) => {
    let lowered = 0;
    for (let i = 0; i < n; i++) if (autoQualityStep(q, fps, enabled, dpr)) lowered++;
    return lowered;
  };

  it("3 s unter 40 FPS senken Auflösung und Partikel um eine Stufe", () => {
    const q = fresh();
    expect(run(q, 30, 5)).toBe(0); // 2,5 s reichen nicht
    expect(run(q, 30, 1)).toBe(1);
    expect(q).toEqual({ slowT: 0, dprCap: 2, density: 0.7 });
    expect(run(q, 30, 6)).toBe(1);
    expect(q.dprCap).toBe(1.5);
    expect(run(q, 30, 6)).toBe(1);
    expect(q).toEqual({ slowT: 0, dprCap: 1, density: 0.4 });
    expect(run(q, 10, 30)).toBe(0); // Untergrenze erreicht
  });

  it("ein flüssiges Fenster setzt die Zählung zurück", () => {
    const q = fresh();
    run(q, 35, 5);
    autoQualityStep(q, 58, true, 3);
    expect(q.slowT).toBe(0);
    expect(run(q, 35, 5)).toBe(0);
    expect(q.dprCap).toBe(3);
  });

  it("feste Qualität in den Einstellungen schaltet die Automatik ab", () => {
    const q = fresh();
    expect(run(q, 12, 40, false)).toBe(0);
    expect(q.dprCap).toBe(3);
    expect(q.density).toBe(1);
  });

  it("die erste Stufe wirkt auch auf Geräten mit kleiner Pixeldichte", () => {
    const q = fresh();
    run(q, 30, 6, true, 2);
    expect(q.dprCap).toBe(1.5);
    // Pixeldichte 1: nur noch die Partikel lassen sich senken
    const one = fresh();
    expect(run(one, 30, 30, true, 1)).toBe(2);
    expect(one.density).toBe(0.4);
  });
});

describe("Leistungsanzeige", () => {
  it("ist aus, lässt sich einschalten und bleibt gespeichert; alte Einstellungen bekommen den Schalter dazu", () => {
    const kv = new MemoryKV(), s = new SettingsStore(new Store(kv), base);
    expect(leistungAn(s.value)).toBe(false);
    s.set("grafik.leistungsanzeige", true);
    expect(leistungAn(new SettingsStore(new Store(kv), base).value)).toBe(true);
    const { leistungsanzeige: _, ...ohne } = base.grafik;
    expect(migrateSettings({ ...base, grafik: { ...ohne, partikel: "wenig" } }, base).settings.grafik).toEqual({ ...base.grafik, partikel: "wenig" });
  });
});

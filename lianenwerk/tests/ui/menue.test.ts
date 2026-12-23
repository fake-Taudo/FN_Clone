// Hauptmenü, Kartenwahl und Web-App (Teil 4, 6.4, 7.1, 7.3): Abzeichen, „Neu in dieser Version“, Manifest, Texte, CSS-Reihenfolge.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROGRESSION, loadUnlocks } from "@sim/data";
import { xpForLevel, xpPerMaster, xpToReach } from "@sim/progression";
import { TEXTS } from "../../packages/sim/src/texts";
import { MemoryKV, Store } from "../../packages/client/src/store/storage";
import { PROFILE_KEY, ProfileStore, buchEintraege, defaultProfile, migrateProfile, type Profile } from "../../packages/client/src/store/profile";

const C = new URL("../../packages/client/", import.meta.url);
const lies = (p: string) => readFileSync(new URL(p, C), "utf8");
const laden = (teil: Partial<Profile> = {}, store = new Store(new MemoryKV())) => {
  store.write(PROFILE_KEY, { ...defaultProfile(() => 0.5), ...teil });
  return new ProfileStore(store, () => defaultProfile(() => 0.5), PROGRESSION, loadUnlocks());
};

describe("Abzeichen im Hauptmenü (7.1)", () => {
  it("Werkbuch: „!“ bei neuen Einträgen, weg nach dem Öffnen, bleibt über einen Neustart weg", () => {
    const store = new Store(new MemoryKV());
    const p = laden({}, store);
    expect(p.buchNeu).toBe(false);
    const q = laden({ werkbuch: { rostlinge: ["R01", "R02"], waechter: [], bosse: ["B1"] } }, store);
    expect(q.buchNeu).toBe(true);
    q.markBuch();
    expect(q.buchNeu).toBe(false);
    expect(new ProfileStore(store, () => defaultProfile(), PROGRESSION, loadUnlocks()).buchNeu).toBe(false);
  });

  it("Spielen: „!“, bis der neue Turm in der Leiste und die neue Karte in der Kartenwahl zu sehen war", () => {
    const p = laden({ level: 5, neu: ["turm:T05", "karte:M04"] });
    expect(p.freiNeu).toBe(true);
    p.markGezeigt("karte");
    expect(p.freiNeu).toBe(true);
    p.markGezeigt("turm");
    expect(p.freiNeu).toBe(false);
    // Das „NEU“ an Kachel und Karte bleibt bis zum ersten Gebrauch
    expect(p.isNew("turm", "T05")).toBe(true);
    expect(p.isNew("karte", "M04")).toBe(true);
  });

  it("alte Profile ohne das Feld: Bekanntes gilt als gesehen, nichts blinkt auf einmal", () => {
    const { gesehen: _weg, ...alt } = { ...defaultProfile(() => 0.5), werkbuch: { rostlinge: ["R01", "R03"], waechter: ["W1"], bosse: [] } };
    const m = migrateProfile(alt, defaultProfile(() => 0.5), PROGRESSION.maxLevel, loadUnlocks()).profile;
    expect(m.gesehen).toEqual({ buch: 3, frei: [], neuigkeiten: "" });
    expect(buchEintraege(m)).toBe(3);
  });

  it("verträgt kaputte Werte im Feld", () => {
    const roh = { ...defaultProfile(() => 0.5), neu: ["turm:T05"], gesehen: { buch: "viele", frei: ["turm:T05", "<b>", 7, "karte:M99"], neuigkeiten: 12 } };
    expect(migrateProfile(roh, defaultProfile(() => 0.5), PROGRESSION.maxLevel, loadUnlocks()).profile.gesehen).toEqual({ buch: 0, frei: ["turm:T05"], neuigkeiten: "" });
  });

  it("„Neu in dieser Version“ wird genau einmal gemerkt", () => {
    const store = new Store(new MemoryKV());
    const p = laden({}, store);
    p.markNeuigkeiten(TEXTS.ui.neuigkeiten.stand);
    expect(new ProfileStore(store, () => defaultProfile(), PROGRESSION, loadUnlocks()).value.gesehen.neuigkeiten).toBe(TEXTS.ui.neuigkeiten.stand);
    expect(TEXTS.ui.neuigkeiten.stand.length).toBeLessThanOrEqual(40);
  });
});

describe("XP-Balken zeigt echte Werte (11.2)", () => {
  it("rechnet Stand und Ziel aus der vorhandenen Formel, auch in Meisterstufen", () => {
    const p = laden({ level: 12, xp: 900 });
    expect(p.xpStand).toEqual({ xp: 900, ziel: xpForLevel(PROGRESSION, 12), k: 900 / xpForLevel(PROGRESSION, 12), meister: false });
    const m = laden({ level: PROGRESSION.maxLevel, xp: 100, meister: 2 });
    expect(m.xpStand).toEqual({ xp: 100, ziel: xpPerMaster(PROGRESSION), k: 100 / xpPerMaster(PROGRESSION), meister: true });
    expect(xpToReach(PROGRESSION, 2)).toBe(xpForLevel(PROGRESSION, 1));
  });
});

describe("Web-App (6.4)", () => {
  const m = JSON.parse(lies("public/manifest.webmanifest"));
  it("Manifest: Name, Vollbild ohne Browserleiste, Symbole 180, 192 und 512 in echter Größe", () => {
    expect(m.name).toBe("Lianenwerk");
    expect(m.display).toBe("standalone");
    expect(m.background_color).toMatch(/^#[0-9A-F]{6}$/i);
    expect(m.theme_color).toMatch(/^#[0-9A-F]{6}$/i);
    for (const n of [180, 192, 512]) {
      const i = m.icons.find((x: { sizes: string }) => x.sizes === `${n}x${n}`);
      expect(i, String(n)).toBeTruthy();
      const png = readFileSync(new URL("public/" + i.src, C));
      expect(png.readUInt32BE(16)).toBe(n);
      expect(png.readUInt32BE(20)).toBe(n);
      expect(statSync(new URL("public/" + i.src, C)).size).toBeLessThan(200_000);
    }
  });
  it("index.html: Manifest, Touch-Icon, Safe-Area und iOS-Angaben; relative Pfade", () => {
    const html = lies("index.html");
    for (const s of ['rel="manifest" href="manifest.webmanifest"', 'rel="apple-touch-icon"', "viewport-fit=cover", "apple-mobile-web-app-capable", "apple-mobile-web-app-status-bar-style"]) expect(html).toContain(s);
    expect(html).not.toMatch(/href="\/(manifest|icons)/);
    expect(existsSync(new URL("public/icons/app-180.png", C))).toBe(true);
  });
  it("Schrift, Manifest und Symbole liegen im Repo und nicht unter einer Ignorier-Regel (sonst fehlen sie auf dem Server)", () => {
    const dateien = [...lies("index.html").matchAll(/(?:href="|url\()((?:fonts|icons)\/[^")]+|manifest\.webmanifest)/g)].map((x) => "packages/client/public/" + x[1]);
    expect(new Set(dateien).size).toBeGreaterThanOrEqual(6);
    for (const d of dateien) expect(existsSync(new URL("../../" + d, import.meta.url)), d).toBe(true);
    // Rückgabewert 1: keine der Dateien wird ignoriert; 128: kein Git-Ordner da (z. B. ausgepacktes Archiv)
    const r = spawnSync("git", ["check-ignore", ...dateien], { cwd: new URL("../../", import.meta.url), encoding: "utf8" });
    if (r.status !== null && r.status !== 128) expect(r.stdout.trim()).toBe("");
  });
  it("nirgends 100vh: Höhen rechnen mit 100dvh", () => {
    const css = ["style.css", ...readdirSync(new URL("src/styles/", C)).map((f) => "styles/" + f)].map((f) => lies("src/" + f)).join("\n");
    expect(css).not.toMatch(/[^\d]100vh/);
  });
});

describe("Aufbau der Stile", () => {
  it("Bausteine laden vor den Bildschirmen, sonst überschreiben sie deren Maße", () => {
    const main = lies("src/main.ts");
    const pos = ["styles/tokens.css", "styles/komponenten.css", '"./style.css', "styles/partie.css", "styles/menue.css", "styles/ende.css", "styles/fenster.css", "styles/buch.css", "styles/koop.css"].map((f) => main.indexOf(f));
    expect(pos.every((p) => p > 0)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });
  it("Texte: zehn Sprüche fürs Menü, drei Punkte zur neuen Version", () => {
    expect(TEXTS.ranka.sprueche.menue.length).toBeGreaterThanOrEqual(10);
    const n = TEXTS.ui.neuigkeiten;
    for (const t of [n.p1, n.p2, n.p3]) expect(t.length).toBeLessThan(100);
  });
});

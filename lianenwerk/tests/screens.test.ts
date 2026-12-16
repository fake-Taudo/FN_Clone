// Phase 5: Bildschirme und Bedienung. Icons vorhanden, Betreiber-Konfiguration, Bauplätze der Menü-Szene, Modus-Daten.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadContent } from "@sim/data";
import { FIELD_W, MapRuntime } from "@sim/map";
import { hasIcon } from "../packages/client/src/ui/icons";
import { OPEN_FIELD, OPERATOR } from "../packages/client/src/appInfo";
import { EMOTES } from "@sim/net/protocol";
import { SCENE_MAP_ID, sceneSlots } from "../packages/client/src/render/menuScene";
import config from "../config.json";

const c = loadContent();
const SRC = join(__dirname, "../packages/client/src");

function tsFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? tsFiles(p) : p.endsWith(".ts") ? [p] : [];
  });
}

describe("Oberfläche", () => {
  it("jedes im Code fest genannte Icon existiert (kein stiller Ersatz durch das Info-Icon)", () => {
    const missing: string[] = [];
    for (const f of tsFiles(SRC)) {
      const src = readFileSync(f, "utf8");
      for (const m of src.matchAll(/icon\("([a-zA-Z_]+)"/g)) if (!hasIcon(m[1])) missing.push(`${m[1]} in ${f.slice(SRC.length + 1)}`);
    }
    // zusammengesetzte Namen: Affen-Gesichter im Schnell-Chat (12.3)
    for (const e of EMOTES) if (!hasIcon(`emo_${e.id}`)) missing.push(`emo_${e.id} (Emote)`);
    expect(missing).toEqual([]);
  });

  it("Schadensarten, Zielmodi und Kategorien haben Icons", () => {
    for (const a of ["stich", "wucht", "energie", "hitze", "frost", "saeure", "explosion", "natur"]) expect(hasIcon(a)).toBe(true);
    for (const t of c.towers) for (const m of ["erster", "letzter", "staerkster", "naechster"]) expect(hasIcon(m), `${t.id} ${m}`).toBe(true);
  });

  it("Betreiberangaben stehen in config.json und sind ohne Eintrag sichtbar offen (17.4)", () => {
    for (const k of ["BETREIBER_NAME", "BETREIBER_ANSCHRIFT", "BETREIBER_KONTAKT"]) expect(typeof (config as Record<string, unknown>)[k]).toBe("string");
    expect(OPERATOR.name).toBe(String(config.BETREIBER_NAME).trim());
    expect(OPEN_FIELD).toBe("Vom Betreiber auszufüllen");
  });

  it("Modus-Wahl: drei Modi mit Runden 40/60/80 und Bossen bis zur letzten Runde", () => {
    expect(c.modes.map((m) => m.id)).toEqual(["leicht", "mittel", "schwer"]);
    expect(c.modes.map((m) => m.runden)).toEqual([40, 60, 80]);
    for (const m of c.modes) expect(m.bosse[m.bosse.length - 1]).toBe(m.runden);
  });
});

describe("Hauptmenü-Szene", () => {
  const def = c.map.get(SCENE_MAP_ID)!;
  const rt = new MapRuntime(def);
  const slots = sceneSlots(rt, c.tower.get("T13")!);

  it("findet genug gültige Bauplätze neben dem Weg", () => {
    expect(slots.length).toBeGreaterThanOrEqual(5);
    for (const s of slots) {
      for (const t of c.towers.filter((x) => x.platzierung === "land")) expect(rt.checkPlacement(t, s.x, s.y, [], new Set()), `${t.id} bei ${s.x},${s.y}`).toBeNull();
    }
  });

  it("lässt die Mitte für Logo und Knöpfe frei und hält Abstand zwischen den Türmen", () => {
    for (const s of slots) expect(Math.abs(s.x - FIELD_W / 2) >= 8 || s.y <= 2.5 || s.y >= 14).toBe(true);
    for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) expect(Math.hypot(slots[i].x - slots[j].x, slots[i].y - slots[j].y)).toBeGreaterThanOrEqual(3.3);
  });
});

// UI-Überarbeitung, Phase 7: Rückmeldung (Kapitel 8), Eingabe und Barrierefreiheit (Kapitel 9), Technik (Kapitel 10).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { SFX } from "../../packages/client/src/audio/sfx";
import { uiSoundFor } from "../../packages/client/src/audio/uiSounds";
import { HAPTIK } from "../../packages/client/src/ui/haptik";
import { naechstes, type Kasten } from "../../packages/client/src/ui/pfeiltasten";

// Ohne Browser: Die App-Speicher setzen sonst Klassen am Dokument
vi.mock("../../packages/client/src/store/app", () => ({ settings: { value: { steuerung: { haptik: true } }, subscribe: () => () => {} }, store: {} }));

const SRC = fileURLToPath(new URL("../../packages/client/src/", import.meta.url));
const lies = (p: string) => readFileSync(join(SRC, p), "utf8");
const alle = (dir: string, endung: string): string[] => readdirSync(join(SRC, dir)).flatMap((n) => {
  const p = join(dir, n);
  return statSync(join(SRC, p)).isDirectory() ? alle(p, endung) : n.endsWith(endung) ? [p] : [];
});
const css = () => alle(".", ".css").map((f) => lies(f)).join("\n");

describe("Pfeiltasten (Kapitel 9)", () => {
  const k = (left: number, top: number, w = 40, hh = 40): Kasten => ({ left, top, right: left + w, bottom: top + hh });
  const raster = [k(0, 0), k(50, 0), k(100, 0), k(0, 50), k(50, 50), k(100, 50)];

  it("springt im Raster zum Nachbarn in der gedrückten Richtung", () => {
    const von = (i: number, r: "links" | "rechts" | "hoch" | "runter") => naechstes(raster[i], raster, r);
    expect(von(0, "rechts")).toBe(1);
    expect(von(1, "links")).toBe(0);
    expect(von(1, "runter")).toBe(4);
    expect(von(5, "hoch")).toBe(2);
    expect(von(0, "links")).toBe(-1);
    expect(von(5, "runter")).toBe(-1);
  });
  it("zieht die eigene Zeile einem näheren, aber versetzten Ziel vor", () => {
    expect(naechstes(k(0, 0), [k(60, 90), k(160, 0)], "rechts")).toBe(1);
  });
  it("findet auch ein breites Ziel darunter", () => {
    expect(naechstes(k(200, 0), [k(0, 80, 600), k(200, 300)], "runter")).toBe(0);
  });
});

describe("Rückmeldung (Kapitel 8)", () => {
  it("hat die Haptik-Dauern aus dem Auftrag", () => {
    expect(HAPTIK).toMatchObject({ setzen: 10, upgrade: 15, stufe5: 25, verkaufen: 10, faehigkeit: 20, treffer: 30, level: 30 });
  });
  it("löst jede Haptik auch aus", () => {
    const quellen = alle(".", ".ts").map((f) => lies(f)).join("\n");
    for (const n of Object.keys(HAPTIK)) expect(quellen, n).toMatch(new RegExp(`haptik\\([^)]*"${n}"`));
  });
  it("„Tock“ und Glockenton sind eigene, prozedurale Klänge", () => {
    for (const id of ["ui_gesperrt", "ui_bereit"]) expect(typeof SFX[id]?.fn, id).toBe("function");
  });
  it("gesperrte Karten klingen dumpf, freie wie eine Taste", () => {
    const el = (...cls: string[]) => ({ classList: { contains: (c: string) => cls.includes(c) }, getAttribute: () => null, matches: () => false }) as unknown as Element;
    expect(uiSoundFor(el("ms-card", "locked"))).toBe("ui_gesperrt");
    expect(uiSoundFor(el("mode-card", "locked"))).toBe("ui_gesperrt");
    expect(uiSoundFor(el("ms-card"))).toBe("ui_klick");
    // Die Bauleiste meldet gesperrte Türme selbst
    expect(uiSoundFor(el("bb-locked"))).toBeNull();
  });
});

describe("Leistung (Kapitel 9 und 10)", () => {
  it("Canvas-Auflösung höchstens 2 je Gerätepixel", () => {
    const m = /const cap = \(\{([^}]+)\} as const\)\[g\.qualitaet\]/.exec(lies("game/session.ts"));
    expect(m).not.toBeNull();
    for (const [, n] of m![1].matchAll(/: ([\d.]+)/g)) expect(Number(n)).toBeLessThanOrEqual(2);
  });
  it("startet Bewegungen neu, ohne ein Layout zu erzwingen", () => {
    const treffer = alle(".", ".ts").filter((f) => !["ui/dom.ts", "ui/komponenten.ts"].includes(f)).filter((f) => /void [\w.!?]+\.offset(Width|Height)/.test(lies(f)));
    expect(treffer).toEqual([]);
  });
  it("jede benutzte Bewegung ist definiert und jede definierte wird benutzt", () => {
    const text = css(), da = new Set([...text.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
    const wort = /^(ease|linear|infinite|both|forwards|backwards|alternate|none|steps|cubic-bezier|important|var)/;
    const benutzt = new Set([...text.matchAll(/animation(?:-name)?:([^;}]*)/g)].flatMap((m) => m[1].replace(/\([^)]*\)/g, "").split(/[\s,!]+/)).filter((w) => /^[a-zA-Z][\w-]*$/.test(w) && !wort.test(w)));
    expect([...benutzt].filter((n) => !da.has(n))).toEqual([]);
    expect([...da].filter((n) => !benutzt.has(n))).toEqual([]);
  });
  it("Dauerbewegungen ändern nur transform und opacity", () => {
    const text = css(), bilder = new Map<string, string>();
    for (const m of text.matchAll(/@keyframes ([\w-]+) \{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) bilder.set(m[1], m[2]);
    const dauer = [...text.matchAll(/animation:([^;}]*infinite[^;}]*)/g)].map((m) => m[1].trim().split(/[\s,]+/).find((w) => bilder.has(w)));
    expect(dauer.length).toBeGreaterThan(5);
    const falsch: string[] = [];
    for (const n of new Set(dauer)) for (const [, p] of bilder.get(n!)!.matchAll(/([\w-]+)\s*:/g)) if (!["transform", "opacity", "translate", "rotate", "scale"].includes(p)) falsch.push(`${n}: ${p}`);
    expect(falsch).toEqual([]);
  });
});

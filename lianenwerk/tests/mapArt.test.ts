// Kartendarstellung (10.1): jede Deko und jedes Hindernis aus den Karten hat eine eigene Zeichnung, und der
// Hintergrund samt bewegter Kartenebene lässt sich für alle 20 Karten ohne Fehler und ohne kaputte Zahlen zeichnen.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { ALL_MAPS } from "@sim/maps";
import { MapRuntime, effectTiming } from "@sim/map";
import { MapFxView, gondolaBasket } from "../packages/client/src/render/map/mapFx";
import { SZENEN, maleVorne, szeneVon, szenenFiguren } from "../packages/client/src/render/map/szene";
import { maleHindernis } from "../packages/client/src/render/map/szene/hindernisse";
import { neuerMaler } from "../packages/client/src/render/map/szene/malkasten";
import { malePfeile } from "../packages/client/src/render/map/szene/pfeile";
import { maleHerzbaum } from "../packages/client/src/render/map/szene/herzbaum";
import { drawSzene } from "../packages/client/src/render/worldArt";
import type { Ctx } from "../packages/client/src/render/art";

/**
 * Zeichenfläche als Attrappe: nimmt jeden Aufruf an, meldet aber, was ein echter Canvas ablehnen würde
 * (negative Radien, Farbstopps außerhalb 0–1) und jede Zahl, die NaN oder unendlich ist.
 */
function mockCtx(log: string[]): Ctx {
  const grad = { addColorStop: (o: number) => { if (!(o >= 0 && o <= 1)) log.push(`addColorStop(${o})`); } };
  const state: Record<string | symbol, unknown> = {
    canvas: { width: 1600, height: 900 }, lineWidth: 1, globalAlpha: 1, fillStyle: "#000", strokeStyle: "#000", lineDashOffset: 0,
    font: "10px sans-serif", globalCompositeOperation: "source-over", lineCap: "butt", lineJoin: "miter", imageSmoothingEnabled: true,
  };
  const neg: Record<string, number[]> = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5], rect: [], fillRect: [] };
  return new Proxy(state, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === "createImageData") return (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "getLineDash") return () => [];
      return (...args: unknown[]) => {
        for (const a of args) if (typeof a === "number" && !Number.isFinite(a)) { log.push(`${String(k)}(${args.join(", ")})`); break; }
        for (const i of neg[String(k)] || []) if ((args[i] as number) < 0) log.push(`${String(k)}: negativer Radius ${args[i]}`);
        return grad;
      };
    },
    set(t, k, v) {
      if (typeof v === "number" && !Number.isFinite(v)) log.push(`${String(k)} = ${v}`);
      t[k] = v;
      return true;
    },
  }) as unknown as Ctx;
}

beforeAll(() => {
  const g = globalThis as unknown as { OffscreenCanvas?: unknown };
  if (!g.OffscreenCanvas) {
    g.OffscreenCanvas = class {
      constructor(public width: number, public height: number) {}
      getContext(): Ctx { return mockCtx([]); }
    };
  }
});

/** Ein Test je Karte, damit keine lange Prüfung den Testlauf blockiert. */
const JE_KARTE = ALL_MAPS.map((m) => [m.id, m] as const);

describe("Kartengrafik", () => {
  // Kurz Luft holen, damit der Testlauf zwischendurch seinen Stand melden kann
  afterEach(() => new Promise<void>((r) => { setTimeout(r, 0); }));
  it("jede Deko und jedes Hindernis der 20 Karten hat eine eigene Zeichnung", () => {
    for (const m of ALL_MAPS) {
      for (const d of m.deko) expect(szeneVon(m).deko, `${m.id}: Deko „${d.typ}“`).toContain(d.typ);
      for (const o of m.hindernisse) expect(maleHindernis(mockCtx([]), o.typ, 100, 100, 30), `${m.id}: Hindernis „${o.typ}“`).toBe(true);
    }
  });

  it.each(JE_KARTE)("%s: Feld und Landschaft daneben werden gleich gemalt, egal wie groß der Ausschnitt ist", (_id, m) => {
    // Aufgezeichnet wird, was im Feld gestempelt und gefüllt wird. Hängt der Zufall am Ausschnitt, verschiebt sich etwas.
    const spur = (A: { x0: number; y0: number; x1: number; y1: number }) => {
      const orte = new Set<string>(), c = mockCtx([]) as unknown as Record<string, unknown>;
      const p = new Proxy(c, { get: (t, k) => (k === "translate" || k === "ellipse" ? (x: number, y: number) => { if (x > 100 && x < 1500 && y > 100 && y < 800) orte.add(`${x.toFixed(2)}/${y.toFixed(2)}`); } : t[k as string]), set: (t, k, v) => { t[k as string] = v; return true; } });
      drawSzene(p as unknown as Ctx, new MapRuntime(m), 0.7, A);
      return orte;
    };
    const feld = spur({ x0: 0, y0: 0, x1: 1600, y1: 900 }), weit = spur({ x0: -400, y0: -300, x1: 2000, y1: 1200 });
    expect(feld.size, m.id).toBeGreaterThan(200);
    expect([...feld].filter((o) => !weit.has(o)), m.id).toEqual([]);
  });

  it("jede Karte hat ihre eigene Szene mit Bewegung und etwas über den Eingängen", () => {
    expect(new Set(ALL_MAPS.map((m) => m.stil)).size).toBe(20);
    expect(Object.keys(SZENEN).sort()).toEqual(ALL_MAPS.map((m) => m.stil).sort());
    for (const m of ALL_MAPS) {
      const sz = szeneVon(m), c = mockCtx([]); let n = 0;
      expect(!!(sz.boden || sz.oben), m.id).toBe(true);
      const zaehler = new Proxy(c as unknown as Record<string, unknown>, { get: (t, k) => (k === "fill" || k === "drawImage" ? () => { n++; } : t[k as string]), set: (t, k, v) => { t[k as string] = v; return true; } });
      maleVorne(neuerMaler(zaehler as unknown as Ctx, 0.7, { x0: -300, y0: -300, x1: 1900, y1: 1200 }), m, new MapRuntime(m));
      expect(n, `${m.id}: Eingang`).toBeGreaterThan(3);
    }
  });

  it.each(JE_KARTE)("%s: Hintergrund und Kartenebene zeichnen ohne kaputte Werte", (_id, m) => {
    const log: string[] = [];
    const c = mockCtx(log);
    const rt = new MapRuntime(m);
    const sz = szeneVon(m);
    // fein (Spiel) und grob (Vorschaubild), dazu Bewegung, Figuren, Blattwerk, Pfeile
    const A = { x0: -300, y0: -200, x1: 1900, y1: 1100 };
    for (const k of [0.7, 0.2]) { drawSzene(c, rt, k, A); maleVorne(neuerMaler(c, k, A), m, rt); }
    for (const f of szenenFiguren(m)) f.male(c, neuerMaler(c, 0.7, A));
    for (let t = 0; t < 40; t += 0.37) { const L = { c, t, def: m, A }; sz.boden?.(L); sz.oben?.(L); malePfeile(c, rt, t, 1); }
    maleHerzbaum(c, 300, 300, 1.3, 0.5, 0.4);
    const fx = new MapFxView(m, rt);
    // jede Phase jeder zyklischen Regel einmal treffen
    const times = [0, 1, 30];
    for (const e of m.karteneffekte) {
      const tm = effectTiming(e);
      if (!tm) continue;
      const aEnd = tm.zyklus - tm.nach, aStart = aEnd - tm.dauer;
      times.push(aStart - tm.vor / 2, aStart + 0.01, (aStart + aEnd) / 2, aEnd - 0.01, aEnd + tm.nach / 2, tm.zyklus * 3 + aStart + 1);
    }
    for (const t of times) {
      fx.drawLow(c, t, t * 1.3);
      fx.drawHigh(c, t, t % 7 < 3 ? 2 : 0, t * 1.3);
    }
    expect(fx.cableHeight(300, 300)).toBeGreaterThan(0);
    gondolaBasket(c, 300, 200, 260, 20, m, true);
    gondolaBasket(c, 300, 200, 260, 20, m, false);
    expect(log.slice(0, 5), m.id).toEqual([]);
  });
});

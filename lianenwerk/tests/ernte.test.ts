// Bananen einsammeln (Teil 3, 4.3): Tippfläche, Wischweg, Vorrang und Sammel-Hilfe als reine Geometrie.
import { describe, expect, it } from "vitest";
import { bananeBei, bananenAufWeg, reife, sackBei, sackOrt, sammelMass } from "../packages/client/src/game/ernte";
import type { PickupView } from "@sim/snapshot";
import { fixtureContent } from "./fixtures";

const B = fixtureContent().bananen;
const NIX = new Map<number, number>();
const b = (id: number, x: number, y: number, more: Partial<PickupView> = {}): PickupView => ({ id, tower: 1, x, y, wert: 20, golden: false, geboren: 0, haltbar: 16, ...more });

describe("Tippfläche", () => {
  it("ist auf jedem Bildschirm mindestens 48 × 48 CSS-Pixel groß", () => {
    // Zellen von 14 px (kleines Handy hochkant) bis 80 px (großer Bildschirm)
    for (const px of [14, 18, 24, 32, 45, 60, 80]) for (const hilfe of [false, true]) {
      const m = sammelMass(B, px, hilfe), halb = 23.9 / px;
      for (const [dx, dy] of [[0, 0], [halb, 0], [-halb, 0], [0, halb], [0, -halb], [halb, halb], [-halb, -halb]]) {
        expect(bananeBei([b(1, 5, 5)], 5 + dx, 5 + dy, m, 1, NIX)?.id, `${px} px, Hilfe ${hilfe}, Versatz ${dx}/${dy}`).toBe(1);
      }
    }
  });
  it("wächst mit der Sammel-Hilfe um 30 %, der Wischweg auch", () => {
    const a = sammelMass(B, 40, false), h = sammelMass(B, 40, true);
    expect(h.tipp / a.tipp).toBeCloseTo(1.3, 5);
    expect(h.wisch / a.wisch).toBeCloseTo(1.3, 5);
    expect(a.wisch).toBe(0.45);
  });
  it("nimmt bei Überlappung die nähere Banane", () => {
    const m = sammelMass(B, 20, true);
    expect(bananeBei([b(1, 5, 5), b(2, 5.4, 5)], 5.3, 5, m, 1, NIX)?.id).toBe(2);
  });
  it("lässt faule und schon geholte Bananen liegen", () => {
    const m = sammelMass(B, 40, false);
    expect(bananeBei([b(1, 5, 5)], 5, 5, m, 15.9, NIX)?.id).toBe(1);
    expect(bananeBei([b(1, 5, 5)], 5, 5, m, 16, NIX)).toBeNull();
    expect(bananeBei([b(1, 5, 5)], 5, 5, m, 1, new Map([[1, 0]]))).toBeNull();
  });
});

describe("Wischen", () => {
  const m = sammelMass(B, 40, false);
  it("sammelt alles auf dem Weg, in Wischrichtung", () => {
    const l = [b(1, 8, 5.2), b(2, 6, 4.8), b(3, 7, 5.6), b(4, 7, 5)];
    expect(bananenAufWeg(l, 5, 5, 9, 5, m, 1, NIX).map((p) => p.id)).toEqual([2, 4, 1]);
    expect(bananenAufWeg(l, 9, 5, 5, 5, m, 1, NIX).map((p) => p.id)).toEqual([1, 4, 2]);
  });
  it("überspringt auch bei einem sehr schnellen Finger nichts (ein langes Wegstück)", () => {
    const l = Array.from({ length: 6 }, (_, i) => b(i + 1, 3 + i * 4, 6));
    expect(bananenAufWeg(l, 0, 6, 30, 6, m, 1, NIX)).toHaveLength(6);
  });
  it("trifft ohne Bewegung nur im Wischradius", () => {
    expect(bananenAufWeg([b(1, 5.4, 5)], 5, 5, 5, 5, m, 1, NIX)).toHaveLength(1);
    expect(bananenAufWeg([b(1, 5.5, 5)], 5, 5, 5, 5, m, 1, NIX)).toHaveLength(0);
  });
});

describe("Reife und Geldsack", () => {
  it("frisch, überreif ab dem Datenwert, faul ab 100 %; Marktware bleibt frisch", () => {
    expect([0, 9.9, 10, 15.9, 16].map((t) => reife(b(1, 0, 0), t, B.ueberreifAb))).toEqual([0, 0, 1, 1, 2]);
    expect(reife(b(1, 0, 0, { holen: 40 }), 30, B.ueberreifAb)).toBe(0);
  });
  it("Sack schwebt über der Plantage, bleibt am oberen Rand sichtbar und hat dieselbe Tippfläche", () => {
    expect(sackOrt({ x: 5, y: 8 })).toEqual([5, 6.25]);
    expect(sackOrt({ x: 5, y: 1 })[1]).toBe(0.7);
    const m = sammelMass(B, 20, false), ort = () => ({ x: 5, y: 8 });
    expect(sackBei([{ tower: 3, n: 55 }], ort, 5 + 23.9 / 20, 6.25, m, NIX)?.tower).toBe(3);
    expect(sackBei([{ tower: 3, n: 55 }], ort, 5 + 24.5 / 20, 6.25, m, NIX)).toBeNull();
    expect(sackBei([{ tower: 3, n: 55 }], ort, 5, 6.25, m, new Map([[3, 1]]))).toBeNull();
  });
});

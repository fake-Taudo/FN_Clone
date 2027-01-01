// Titelbild: Auf jedem Bildschirm steht START frei. Weder Ballons noch Figuren, Schriftzug oder Unterzeile liegen darunter.
import { describe, expect, it } from "vitest";
import { titelLage, type Kasten, type Lage } from "../packages/client/src/screens/titelLage";

const GERAETE: [string, number, number, { l: number; t: number; r: number; b: number }?][] = [
  ["iPhone SE quer", 568, 320], ["iPhone 8 quer", 667, 375], ["iPhone 14 quer", 844, 390, { l: 47, t: 0, r: 47, b: 21 }], ["iPhone 15 Pro Max quer", 932, 430, { l: 59, t: 0, r: 59, b: 21 }], ["Android quer", 915, 412],
  ["iPad mini quer", 1133, 744, { l: 0, t: 24, r: 0, b: 20 }], ["iPad quer", 1080, 810], ["iPad Air quer", 1180, 820, { l: 0, t: 24, r: 0, b: 20 }], ["iPad Pro quer", 1366, 1024, { l: 0, t: 24, r: 0, b: 20 }], ["iPad alt", 1024, 768],
  ["Laptop", 1366, 768], ["Laptop 16:10", 1440, 900], ["PC", 1920, 1080], ["PC im Fenster", 1920, 947], ["PC breit", 2560, 1080], ["PC 4K", 3840, 2160], ["schmales Fenster", 1000, 940],
  ["iPhone SE hoch", 320, 568], ["iPhone hoch", 390, 844, { l: 0, t: 47, r: 0, b: 34 }], ["iPad hoch", 820, 1180, { l: 0, t: 24, r: 0, b: 20 }], ["iPad Pro hoch", 1024, 1366],
];
const trifft = (a: Kasten, b: Kasten) => a.x < b.x + b.b && a.x + a.b > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/** Kopf, Rumpf und Füße einer Figur ohne die ausgestreckten Waffen. */
const figur = (l: Lage, i: number): Kasten => { const p = l.figuren[i], k = p.m * l.e; return { x: l.ox + p.x * l.e - 95 * k, y: l.oy + p.y * l.e - 100 * k, b: 190 * k, h: 305 * k }; };

describe("Titelbild", () => {
  for (const [name, b, h, rand = { l: 0, t: 0, r: 0, b: 0 }] of GERAETE) it(`${name} (${b} × ${h}): START überdeckt nichts`, () => {
    const l = titelLage(b, h, rand), k = l.knopf;
    expect(k.h).toBeGreaterThanOrEqual(48);
    expect(k.y + k.h).toBeLessThanOrEqual(h - rand.b * 0.6);
    expect(l.unter.y + l.unter.px * 1.03 * l.unter.zeilen).toBeLessThanOrEqual(k.y);
    expect(l.oy).toBeLessThanOrEqual(l.unter.y);
    expect(l.unter.px).toBeGreaterThanOrEqual(14);
    for (const q of l.ballons) expect(trifft(k, { x: q.x - q.b / 2, y: q.y - q.b * 0.58, b: q.b, h: q.b * 1.25 }), `Ballon ${q.art}`).toBe(false);
    l.figuren.forEach((p, i) => expect(trifft(k, figur(l, i)), p.id).toBe(false));
  });
  it("jede Ecke und jeder Rand ist gefüllt", () => {
    for (const [name, b, h, rand = { l: 0, t: 0, r: 0, b: 0 }] of GERAETE) {
      const l = titelLage(b, h, rand);
      for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 0.5], [1, 0.5]]) {
        const nah = Math.min(...l.ballons.map((q) => Math.hypot(q.x - x * b, q.y - y * h) - q.b / 2));
        expect(nah, `${name} ${x}/${y}`).toBeLessThan(Math.min(b, h) * 0.15);
      }
      // Alle vier Helden und mindestens fünfzehn ausgebaute Affen stehen im Bild
      expect(l.figuren.filter((p) => /^(ranka|H0)/.test(p.id)).length).toBe(4);
      expect(l.figuren.filter((p) => p.st.A + p.st.B + p.st.C >= 5).length).toBeGreaterThanOrEqual(15);
      for (const p of l.figuren) { const x = l.ox + p.x * l.e, y = l.oy + p.y * l.e; expect(x > 0 && x < b && y > 0 && y < h, `${name} ${p.id}`).toBe(true); }
    }
  });
  it("in der Mitte stehen die Großen, nach außen und hinten werden sie kleiner", () => {
    for (const [name, b, h, rand = { l: 0, t: 0, r: 0, b: 0 }] of GERAETE) {
      const l = titelLage(b, h, rand), weite = Math.max(...l.figuren.map((p) => Math.abs(p.x))), m = (von: number, bis: number) => { const q = l.figuren.filter((p) => p.x && Math.abs(p.x) >= von * weite && Math.abs(p.x) <= bis * weite && p.y < 0); return q.reduce((a, p) => a + p.m, 0) / q.length; };
      const mitte = l.figuren.find((p) => p.x === 0)!;
      expect(Math.max(...l.figuren.map((p) => p.m)), name).toBe(mitte.m);
      expect(m(0.85, 1), name).toBeLessThan(m(0, 0.5)); expect(m(0.85, 1), name).toBeLessThan(0.7);
      // Groß heißt nah: Wer größer ist, steht nie weiter hinten
      for (const p of l.figuren) for (const q of l.figuren) if (!p.vorn && !q.vorn && p.m > q.m) expect(p.z, `${name} ${p.id} vor ${q.id}`).toBeGreaterThanOrEqual(q.z);
      expect(Math.min(...l.ballons.map((q) => q.z)), name).toBeGreaterThan(Math.max(...l.figuren.map((p) => p.z)));
    }
  });
  it("der Schriftzug füllt den Platz: quer mindestens zwei Fünftel der Breite oder die halbe Höhe, hochkant drei Viertel der Breite", () => {
    for (const [name, b, h, rand = { l: 0, t: 0, r: 0, b: 0 }] of GERAETE) { const l = titelLage(b, h, rand), w = l.logo[2] * l.e; if (l.form === "hoch") expect(w / b, name).toBeGreaterThan(0.7); else expect(Math.max(w / b / 0.4, (w * 0.61) / h / 0.5), name).toBeGreaterThan(1); }
  });
});

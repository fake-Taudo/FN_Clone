// Symbole und Affen (kunst/): jede Zeichnung ist gültiges SVG, und jeder Turm mit all seinen Upgrades hat eigene Bilder.
import { describe, expect, it } from "vitest";
import { SYMBOLE, hatSymbol, symbol } from "../packages/client/src/kunst/symbole";
import { bildkarte, scheibe } from "../packages/client/src/kunst/baumbild";
import { affenbild, ausbauVon, hatAffenbild } from "../packages/client/src/kunst/affen";
import { hatFigur } from "../packages/client/src/kunst/figuren";
import { content } from "./helpers";

/** Ein Bild mit kaputtem SVG bleibt im Browser einfach leer: Klammern, Attribute und Zahlen prüfen. */
function pruefe(name: string, svg: string): void {
  const offen: string[] = [];
  for (const m of svg.matchAll(/<(\/?)([\w]+)((?:\s+[\w:-]+="[^"<>]*")*)\s*(\/?)>/g)) {
    if (m[1]) { expect(offen.pop(), `${name}: </${m[2]}> passt nicht`).toBe(m[2]); continue; }
    const namen = [...m[3].matchAll(/([\w:-]+)="/g)].map((x) => x[1]);
    expect(new Set(namen).size, `${name}: doppeltes Attribut in <${m[2]}>`).toBe(namen.length);
    if (!m[4]) offen.push(m[2]);
  }
  expect(offen, `${name}: nicht geschlossen`).toEqual([]);
  expect(svg.replace(/<\/?[\w]+(?:\s+[\w:-]+="[^"<>]*")*\s*\/?>/g, ""), `${name}: ungültiger Rest`).toBe("");
  expect(/NaN|undefined|Infinity/.test(svg), `${name}: kaputte Werte`).toBe(false);
}

describe("Symbole und Affen", () => {
  it("jedes Symbol ist gültiges SVG", () => {
    expect(SYMBOLE.length).toBeGreaterThan(180);
    for (const n of SYMBOLE) pruefe(n, symbol(n));
    for (const a of ["frei", "offen", "teuer", "zu"] as const) for (const fuenf of [false, true]) { pruefe(`Scheibe ${a} ${fuenf}`, scheibe("kiesel", a, true, fuenf)); pruefe(`Karte ${a} ${fuenf}`, bildkarte("kiesel", a, fuenf)); }
  });

  it("jedes Upgrade- und Fähigkeits-Symbol gibt es", () => {
    for (const t of content.towers) {
      for (const f of t.faehigkeiten) expect(hatSymbol(f.icon ?? ""), f.id).toBe(true);
      for (const p of ["A", "B", "C"] as const) for (const u of t.pfade[p]) expect(hatSymbol(u.icon), u.id).toBe(true);
    }
  });

  it("jeder Turm hat eine Figur, die mit den Upgrades wächst", () => {
    for (const t of content.towers) {
      expect(hatAffenbild(t.id), t.id).toBe(true);
      const roh = affenbild(t.id);
      pruefe(t.id, roh);
      expect(ausbauVon(t, { A: 0, B: 0, C: 0 })).toBeUndefined();
      const bilder = [[1, 0, 0], [0, 3, 0], [0, 0, 5], [2, 5, 0]].map(([A, B, C]) => affenbild(t.id, ausbauVon(t, { A, B, C })));
      bilder.forEach((b, i) => pruefe(`${t.id} Ausbau ${i}`, b));
      // Figuren aus beweglichen Teilen (kunst/figuren) wechseln ihr Aussehen ganz, die übrigen bekommen Ausrüstung dazu
      const formen = (b: string) => b.replace(/id="[^"]*"|url\([^)]*\)/g, "");
      if (hatFigur(t.id)) expect(new Set([roh, ...bilder].map(formen)).size, `${t.id}: Ausbau sieht gleich aus`).toBe(5);
      else for (const b of bilder) expect(b.length, `${t.id}: Ausbau ohne sichtbare Ausrüstung`).toBeGreaterThan(roh.length + 200);
    }
  });
});

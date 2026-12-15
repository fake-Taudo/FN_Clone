// Requisiten (Upgrade-Icons und Turm-Optik): als eigenständige SVG-Bilder gültig, alle Daten-Verweise auflösbar.
import { describe, expect, it } from "vitest";
import { PROP_NAMES, PROP_SVG } from "../packages/client/src/render/props";
import { content } from "./helpers";

describe("Requisiten", () => {
  it("70 Requisiten, jede ohne doppelte Attribute (sonst lädt das Bild nicht)", () => {
    expect(PROP_NAMES.length).toBe(70);
    for (const n of PROP_NAMES) {
      const body = PROP_SVG[n];
      for (const m of body.matchAll(/<\w+\s([^>]*?)\/?>/g)) {
        const names = [...m[1].matchAll(/([\w-]+)="/g)].map((x) => x[1]);
        expect(new Set(names).size, `${n}: doppelte Attribute in <${m[0].slice(1, 20)}…>`).toBe(names.length);
      }
      expect((body.match(/"/g) || []).length % 2, `${n}: Anführungszeichen`).toBe(0);
      expect(body.includes("undefined") || body.includes("NaN"), `${n}: kaputte Werte`).toBe(false);
    }
  });

  it("jedes Upgrade- und Fähigkeits-Icon ist eine Requisite", () => {
    for (const t of content.towers) {
      expect(PROP_NAMES, `${t.aktiv.id}`).toContain(t.aktiv.icon);
      for (const p of ["A", "B", "C"] as const) for (const u of t.pfade[p]) {
        expect(PROP_NAMES, u.id).toContain(u.icon);
        if (u.optik) expect(PROP_NAMES, u.id).toContain(u.optik);
      }
    }
  });
});

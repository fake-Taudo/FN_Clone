import { describe, expect, it } from "vitest";
import { loadContent } from "@sim/data";
import { KARTENSTUFEN, SPIELARTEN, affengeldFuer, artOffen, kartenRahmen, kartenStand, siegeKarten, spielart } from "@sim/spielarten";

const c = loadContent();
const karte = (s: string) => c.maps.find((m) => m.schwierigkeit === s)!;
const offen = (stufe: string, ...g: string[]) => SPIELARTEN.filter((a) => a.stufe === stufe && artOffen(a, g)).map((a) => a.id);

describe("Spielarten je Karte", () => {
  it("jede Kette beginnt bei Standard und bleibt in ihrer Schwierigkeit", () => {
    for (const a of SPIELARTEN) {
      expect(c.mode.has(a.stufe), a.id).toBe(true);
      if (!a.braucht) { expect(a.id).toBe(a.stufe); continue; }
      expect(spielart(a.braucht)?.stufe, a.id).toBe(a.stufe);
    }
    expect(new Set(SPIELARTEN.map((a) => a.id)).size).toBe(SPIELARTEN.length);
  });
  it("ein Sieg öffnet genau die nächsten Spielarten", () => {
    expect(offen("schwer")).toEqual(["schwer"]);
    expect(offen("schwer", "schwer")).toEqual(["schwer", "zauber", "alternativ", "sandkastenSchwer"]);
    expect(offen("schwer", "schwer", "alternativ", "unplatzbar")).toContain("schimpansen");
    expect(offen("mittel", "leicht", "primaer")).toEqual(["mittel"]);
  });
  it("Karten gehen nach Siegen auf 3, 5 und 10 verschiedenen Karten auf und werden dann angetippt", () => {
    const s = (n: number) => Object.fromEntries(c.maps.slice(0, n).map((m) => [m.id, ["leicht"]]));
    expect(kartenStand(karte("anfaenger"), {}, [])).toBe("offen");
    for (const [stufe, n] of [["mittel", 3], ["fortgeschritten", 5], ["experte", 10]] as const) {
      expect(kartenStand(karte(stufe), s(n - 1), []), stufe).toBe("zu");
      expect(kartenStand(karte(stufe), s(n), []), stufe).toBe("bereit");
      expect(kartenStand(karte(stufe), {}, [karte(stufe).id]), stufe).toBe("offen");
    }
    // Mehrere Siege auf derselben Karte zählen einmal
    expect(siegeKarten({ M01: ["leicht", "mittel", "schwer"], M02: [] })).toBe(1);
  });
  it("Affengeld: beim ersten Mal voll, danach ein Fünftel, Sandkasten nichts", () => {
    expect(KARTENSTUFEN.map((s) => affengeldFuer(spielart("leicht")!, s, false))).toEqual([75, 150, 225, 300]);
    expect(affengeldFuer(spielart("schimpansen")!, "experte", false)).toBe(1200);
    expect(affengeldFuer(spielart("schwer")!, "anfaenger", true)).toBe(40);
    expect(affengeldFuer(spielart("sandkastenLeicht")!, "experte", false)).toBe(0);
  });
  it("Rahmen wachsen mit den Medaillen", () => {
    const von = (...st: string[]) => SPIELARTEN.filter((a) => a.medaille && st.includes(a.stufe)).map((a) => a.id);
    expect(kartenRahmen(["leicht", "primaer"])).toBe("holz");
    expect(kartenRahmen(von("leicht"))).toBe("bronze");
    expect(kartenRahmen(von("leicht", "mittel"))).toBe("silber");
    expect(kartenRahmen(von("leicht", "mittel", "schwer").filter((x) => x !== "schimpansen"))).toBe("gold");
    expect(kartenRahmen(von("leicht", "mittel", "schwer"))).toBe("gold");
    expect(kartenRahmen(von("leicht", "mittel", "schwer"), true)).toBe("schwarz");
  });
});

// Freundesliste auf dem Gerät: Anfragen, Abgleich mit dem Server, kaputte Daten, Export und Import.
import { describe, expect, it } from "vitest";
import { FREUNDE_MAX, OFFEN_MAX, codeZu, type FreundBild, type FreundKarte } from "@sim/net/freunde";
import { MemoryKV, Store, exportAll, importAll } from "../packages/client/src/store/storage";
import { FREUNDE_KEY, FreundeListe, liesFreunde } from "../packages/client/src/store/freunde";
import { knownVersion } from "../packages/client/src/store/known";

const code = (n: number) => codeZu(n.toString(16).padStart(32, "0"));
const karte = (name: string, o: Partial<FreundKarte> = {}): FreundKarte => ({ name, bild: "H02", stufe: 7, medaillen: 3, siege: 5, ...o });
const bild = (o: Partial<FreundBild>): FreundBild => ({ freunde: [], anfragen: [], neu: [], weg: [], ...o });
let tag = "2026-12-25";
const liste = (store = new Store(new MemoryKV())) => { const l = new FreundeListe(store, () => tag); l.anlegen(); return { l, store }; };

describe("Freundesliste", () => {
  it("merkt sich das Profil eines Freundes und vergisst es, sobald er nicht mehr teilt", () => {
    const { l, store } = liste(), profil = { x: 5, f: 2, m: [["leicht", 1]] as [string, number][], h: [], t: [["T01", 3]] as [string, number][], w: [] };
    l.hinzufuegen(code(1));
    l.abgleich(bild({ neu: [{ code: code(1), karte: karte("Kiwi", { avatar: "A13", banner: "B05", profil }) }] }));
    expect(new FreundeListe(store, () => tag).value.freunde[0]).toMatchObject({ avatar: "A13", banner: "B05", profil });
    l.abgleich(bild({ freunde: [{ code: code(1), status: "menue", karte: karte("Kiwi") }] }));
    const f = l.value.freunde[0];
    expect([f.name, f.avatar, f.banner, f.profil]).toEqual(["Kiwi", undefined, undefined, undefined]);
  });
  it("ohne geöffnete Freunde-Seite gibt es keinen Code, danach bleibt er gleich", () => {
    const store = new Store(new MemoryKV()), l = new FreundeListe(store);
    expect(l.code).toBe("");
    expect(store.read(FREUNDE_KEY)).toBeNull();
    l.anlegen();
    const c = l.code;
    l.anlegen();
    expect([c.length, l.code, new FreundeListe(store).code]).toEqual([10, c, c]);
  });
  it("Hinzufügen: jeder Fall hat seine Antwort", () => {
    const { l } = liste();
    expect(l.hinzufuegen("ABC")).toBe("code");
    expect(l.hinzufuegen(l.code)).toBe("selbst");
    expect(l.hinzufuegen(code(1).toLowerCase())).toBe("gesendet");
    expect(l.hinzufuegen(code(1))).toBe("laeuft");
    l.abgleich(bild({ neu: [{ code: code(1), karte: karte("Kiwi") }] }));
    expect(l.hinzufuegen(code(1))).toBe("schon");
    for (let i = 2; i < 2 + OFFEN_MAX; i++) expect(l.hinzufuegen(code(i))).toBe("gesendet");
    expect(l.hinzufuegen(code(99))).toBe("voll");
  });
  it("eine angenommene Anfrage macht aus „gesendet“ einen Freund, eine fremde Zusage nicht", () => {
    const { l } = liste();
    l.hinzufuegen(code(1));
    const a = l.abgleich(bild({ neu: [{ code: code(1), karte: karte("Kiwi") }, { code: code(2), karte: karte("Fremd") }] }));
    expect(a.angenommen.map((f) => f.name)).toEqual(["Kiwi"]);
    expect(l.value.freunde).toMatchObject([{ code: code(1), name: "Kiwi", stufe: 7, seit: tag }]);
    expect(l.value.offen).toEqual([]);
  });
  it("Anfragen kommen einmal an; Annehmen, Ablehnen und Gegenanfrage räumen sie weg", () => {
    const { l } = liste(), an = [1, 2, 3].map((n) => ({ code: code(n), karte: karte("Nr" + n) }));
    expect(l.abgleich(bild({ anfragen: an })).anfragen).toHaveLength(3);
    expect(l.abgleich(bild({ anfragen: an }))).toMatchObject({ anfragen: [], geaendert: false });
    l.annehmen(code(1));
    l.ablehnen(code(2));
    expect(l.hinzufuegen(code(3))).toBe("angenommen");
    expect([l.value.eingang.length, l.value.freunde.length, l.value.zu]).toEqual([0, 2, [code(2)]]);
    // Wer jemanden abgelehnt hat, kann ihn trotzdem selbst hinzufügen
    expect(l.hinzufuegen(code(2))).toBe("gesendet");
    expect(l.value.zu).toEqual([]);
  });
  it("Karte und „zuletzt“ frischen sich auf, eine gelöste Freundschaft verschwindet", () => {
    const { l } = liste();
    l.abgleich(bild({ anfragen: [{ code: code(1), karte: karte("Kiwi") }, { code: code(2), karte: karte("Papaya") }] }));
    l.annehmen(code(1)); l.annehmen(code(2));
    tag = "2026-12-27";
    l.abgleich(bild({ freunde: [{ code: code(1), status: "menue", karte: karte("Kiwi 2", { stufe: 9 }) }, { code: code(2), status: "offline" }] }));
    expect(l.freund(code(1))).toMatchObject({ name: "Kiwi 2", stufe: 9, seit: "2026-12-25", zuletzt: "2026-12-27" });
    expect(l.freund(code(2))).toMatchObject({ name: "Papaya", zuletzt: "2026-12-25" });
    l.abgleich(bild({ weg: [code(2)] }));
    expect(l.value.freunde.map((f) => f.code)).toEqual([code(1)]);
    tag = "2026-12-25";
  });
  it("kaputte Daten: Unbekanntes fällt weg, doppelte Codes und der eigene auch", () => {
    const geheim = "a".repeat(32), ich = codeZu(geheim);
    expect(liesFreunde(null).geheim).toBe("");
    expect(liesFreunde({ geheim: "kurz", freunde: [{ code: code(1) }] }).freunde).toEqual([]);
    const a = liesFreunde({ geheim, sichtbar: "nein", freunde: [{ code: code(1), name: 5, bild: "T01", stufe: -4 }, { code: code(1) }, { code: ich }, null, "x"], offen: [{ code: code(1) }, { code: code(2), seit: "gestern" }], eingang: 7, zu: [code(3), code(1), "?"] });
    expect(a.freunde).toEqual([{ code: code(1), name: "Affenfreund", bild: "H01", stufe: 1, medaillen: 0, siege: 0, seit: "", zuletzt: "" }]);
    expect([a.offen, a.eingang, a.zu, a.sichtbar]).toEqual([[{ code: code(2), seit: "" }], [], [code(3)], true]);
    expect(liesFreunde({ geheim, freunde: Array.from({ length: FREUNDE_MAX + 9 }, (_, i) => ({ code: code(i + 1) })) }).freunde).toHaveLength(FREUNDE_MAX);
  });
  it("Export und Import nehmen Liste und Code auf ein anderes Gerät mit", () => {
    const { l, store } = liste();
    l.abgleich(bild({ anfragen: [{ code: code(1), karte: karte("Kiwi") }] }));
    l.annehmen(code(1));
    const neu = new Store(new MemoryKV()), dort = new FreundeListe(neu);
    expect(importAll(neu, JSON.stringify(exportAll(store)), knownVersion).ok).toBe(true);
    dort.lade();
    expect([dort.code, dort.value.freunde[0].name]).toEqual([l.code, "Kiwi"]);
  });
});

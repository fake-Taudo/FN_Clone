import { describe, expect, it } from "vitest";
import { AVATARE, BANNER, KRAFTREIHE, POST, TAGE, TEILEN_MAX, bildPreis, truheAm } from "../packages/sim/src/belohnungen";
import { loadContent, loadUnlocks, PROGRESSION } from "../packages/sim/src/data";
import { kraftDef } from "../packages/sim/src/kraefte";
import { WISSEN } from "../packages/sim/src/wissen";
import { defaultProfile, migrateProfile, PROFILE_VERSION, ProfileStore, type Profile } from "../packages/client/src/store/profile";
import { MemoryKV, Store } from "../packages/client/src/store/storage";
import { GRUPPEN, geteilteWerte, medaillenListe, profilKarte, topListe, werte } from "../packages/client/src/store/werte";
import { sauberesProfil } from "../packages/sim/src/net/freunde";

const profil = (kv = new MemoryKV(), vorher: Partial<Profile> = {}) => new ProfileStore(new Store(kv), () => ({ ...defaultProfile(() => 0), ...vorher }), PROGRESSION, loadUnlocks());
const tag = (n: number, h = 9) => new Date(2026, 11, n, h);

describe("Tägliche Belohnung", () => {
  it("jeden Tag etwas anderes, die Tage zählen endlos weiter; nur eine je Kalendertag", () => {
    const s = profil();
    let vorher = "";
    for (let i = 1; i <= 16; i++) {
      expect(s.geschenkBereit(tag(i))).toBe(true);
      expect(s.geschenkTag).toBe(i);
      const erwartet = s.truhe(i), g = s.holeGeschenk(tag(i, 23))!;
      expect([g.tag, g.dinge]).toEqual([i, erwartet]);
      expect(JSON.stringify(g.dinge)).not.toBe(vorher);
      vorher = JSON.stringify(g.dinge);
      expect(s.holeGeschenk(tag(i, 23))).toBeNull();
    }
    // Kurz nach Mitternacht ist schon der nächste Tag
    expect(s.geschenkBereit(tag(17, 0))).toBe(true);
  });

  it("die Woche besteht aus Kräften, Affengeld und XP und endet mit drei Kräften; alle Kräfte kommen vor", () => {
    const da = new Set<string>();
    for (let i = 1; i <= TAGE * KRAFTREIHE.length; i++) {
      const l = truheAm(i, 1000);
      expect(l.length).toBe(i % TAGE === 0 ? 3 : 1);
      for (const d of l) { expect(d.n).toBeGreaterThan(0); if (d.art === "kraft") { expect(kraftDef(d.id)).toBeTruthy(); da.add(d.id); } }
    }
    expect([...da].sort()).toEqual([...KRAFTREIHE].sort());
  });

  it("alles zählt sofort und übersteht das Speichern", () => {
    const kv = new MemoryKV(), s = profil(kv);
    let geld = 0, kraefte = 0;
    for (let i = 1; i <= 7; i++) for (const d of s.holeGeschenk(tag(i))!.dinge) { if (d.art === "geld") geld += d.n; if (d.art === "kraft") kraefte += d.n; }
    expect(s.value.affengeld).toBe(geld);
    expect(Object.values(s.value.kraefte).reduce((a, b) => a + b, 0)).toBe(kraefte);
    expect(s.value.xp + s.value.level * 1000).toBeGreaterThan(1000);
    expect(profil(kv).value).toEqual(s.value);
  });

  it("verpasste Tage setzen nichts zurück", () => {
    const s = profil();
    s.holeGeschenk(tag(1)); s.holeGeschenk(tag(2));
    expect(s.holeGeschenk(tag(27))!.tag).toBe(3);
  });

  it("eine verstellte Uhr sperrt die Truhe nicht für immer, zurückdrehen bringt aber nichts Doppeltes", () => {
    const s = profil();
    s.holeGeschenk(tag(10));
    expect(s.geschenkBereit(tag(9))).toBe(false);
    s.holeGeschenk(new Date(2031, 0, 1));
    expect(s.geschenkBereit(tag(11))).toBe(true);
  });

  it("alte Profile: gesparte Startbananen werden Affengeld, die Tage laufen weiter", () => {
    const alt = { ...defaultProfile(() => 0), schemaVersion: 4, affengeld: 30, geschenk: { nr: 8, letztes: "2026-12-20", bananen: 175 } } as unknown;
    const p = migrateProfile(alt, defaultProfile(() => 0), PROGRESSION.maxLevel).profile;
    expect([p.schemaVersion, p.affengeld, p.geschenk]).toEqual([PROFILE_VERSION, 65, { nr: 8, letztes: "2026-12-20" }]);
  });
});

describe("Posteingang", () => {
  it("das Geschenk gibt es nur beim ersten Öffnen; der Papierkorb nimmt nur Gelesenes", () => {
    const kv = new MemoryKV(), s = profil(kv);
    expect(s.postNeu).toBe(POST.length);
    expect(s.oeffnePost(POST[0].id)).toBe(POST[0].geschenk);
    expect(s.oeffnePost(POST[0].id)).toBe(0);
    expect(s.oeffnePost("gibtsnicht")).toBe(0);
    expect([s.value.affengeld, s.postNeu]).toEqual([POST[0].geschenk, POST.length - 1]);
    expect(s.leerePost()).toBe(1);
    expect(s.post.map((p) => p.id)).toEqual(POST.slice(1).map((p) => p.id));
    expect(s.leerePost()).toBe(0);
    // Weggeworfen heißt nicht noch einmal abholen
    expect([s.oeffnePost(POST[0].id), profil(kv).post.length]).toEqual([0, POST.length - 1]);
  });
  it("neueste Nachricht zuerst, jede mit Datum", () => {
    const d = POST.map((p) => p.datum);
    expect([...d].sort().reverse()).toEqual(d);
    expect(new Set(POST.map((p) => p.id)).size).toBe(POST.length);
  });
});

describe("Bilder, Banner und Pokale", () => {
  it("zwölf Bilder sind frei, die übrigen kosten Pokale; alle Erfolge zusammen reichen für alles", () => {
    expect(AVATARE.filter((a) => !a.preis).length).toBe(12);
    const summe = (l: readonly { preis: number }[]) => l.reduce((n, x) => n + x.preis, 0);
    expect(WISSEN.erfolge.reduce((n, e) => n + e.pokale, 0)).toBeGreaterThanOrEqual(summe(AVATARE) + summe(BANNER));
  });
  it("freischalten kostet einmal, wählen geht nur mit freigeschalteten", () => {
    const s = profil(undefined, { erfolge: WISSEN.erfolge.slice(0, 2).map((e) => e.id) }), da = s.pokaleGesamt;
    expect(s.pokaleFrei).toBe(da);
    s.waehleBilder("A13", "B01");
    expect(s.value.bild).toBe("A01");
    expect(s.kaufeBild("A13")).toBe(true);
    expect(s.kaufeBild("A13")).toBe(false);
    expect([s.pokaleGesamt, s.pokaleFrei]).toEqual([da, da - bildPreis("A13")!]);
    s.waehleBilder("A13", "B03");
    expect([s.value.bild, s.value.banner]).toEqual(["A13", "B03"]);
    expect(s.kaufeBild("A36")).toBe(false);
  });
});

describe("Profil und was Freunde davon sehen", () => {
  const voll = (): Partial<Profile> => ({ siegel: { M01: ["leicht", "schimpansen"], M02: ["leicht"] }, makellos: ["M01"], koopSiegel: { M01: ["mittel"] },
    stats: { ...defaultProfile(() => 0).stats, partien: 9, siege: 4, spielzeit: 4000, turmNutzung: { T01: 5, T02: 9, T03: 1, T04: 7, H01: 3 }, affen: { T01: [10, 20, 0], T02: [1, 2, 3] } } });
  it("Medaillen je Art, Top-Affen ohne Helden, höchstens drei", () => {
    const p = profil(undefined, voll()).value;
    expect(medaillenListe(p)).toEqual([["leicht", 2], ["schimpansen", 1], ["schwarz", 1], ["k-mittel", 1]]);
    expect(topListe(p, false)).toEqual([["T02", 9], ["T04", 7], ["T01", 5]]);
    expect(topListe(p, true)).toEqual([["H01", 3]]);
  });
  it("jede Gruppe hat Werte mit eigener Kennung; ohne Inhalt bleiben nur die teilbaren Zahlen", () => {
    const s = profil(undefined, voll()), c = loadContent(), ids = GRUPPEN.flatMap((g) => werte(s, c, g).map((w) => w.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-zA-Z0-9]{2,20}$/);
    for (const g of GRUPPEN) for (const w of werte(s, null, g)) expect(Number.isFinite(w.n), w.id).toBe(true);
    const gesamt = Object.fromEntries(werte(s, c, "gesamt").map((w) => [w.id, w.n]));
    expect([gesamt.gebaut, gesamt.helden, gesamt.schaden, gesamt.bananen]).toEqual([22, 3, 22, 3]);
  });
  it("höchstens sieben Haken; geteilt wird nur, was angehakt ist", () => {
    const s = profil(undefined, voll());
    expect(geteilteWerte(s).map(([id]) => id)).toEqual(["partien", "siege", "runde", "platzer"]);
    for (const id of ["zeit", "gebaut", "karten"]) expect(s.teileWert(id)).toBe(true);
    expect([s.value.teilen.werte.length, s.teileWert("bosse")]).toEqual([TEILEN_MAX, false]);
    expect(s.teileWert("siege")).toBe(true);
    expect(geteilteWerte(s)).toContainEqual(["zeit", 4000]);
    expect(geteilteWerte(s).some(([id]) => id === "siege")).toBe(false);
  });
  it("die Karte kommt unverändert durch die Prüfung, Unsinn nicht", () => {
    const s = profil(undefined, voll()), k = profilKarte(s, 2);
    expect(sauberesProfil(JSON.parse(JSON.stringify({ avatar: "A02", banner: "B02", profil: k })))).toEqual({ avatar: "A02", banner: "B02", profil: k });
    expect(sauberesProfil(null)).toEqual({});
    expect(sauberesProfil({ avatar: "<img>", banner: 7, profil: "x" })).toEqual({});
    const kaputt = sauberesProfil({ profil: { x: -5, f: 1e9, m: [["leicht", 2], ["leicht", 3], ["<b>", 1], ["schwer", "viel"], 4], h: [["T01", 1]], t: Array.from({ length: 50 }, (_, i) => ["T" + (10 + i), i]), w: "nein" } }).profil!;
    expect(kaputt).toEqual({ x: 0, f: 999, m: [["leicht", 2], ["schwer", 0]], h: [], t: [["T10", 0], ["T11", 1], ["T12", 2]], w: [] });
  });
});

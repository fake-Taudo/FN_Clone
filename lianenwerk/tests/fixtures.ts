// Test-Aufbau für Phase 2: eigene Inhalte mit Test-Türmen (jede Angriffsart) und einfachen Test-Karten.
import balance from "@data/balance.json";
import bananen from "@data/bananen.json";
import enemies from "@data/enemies.json";
import modes from "@data/modes.json";
import towers from "@data/towers.json";
import { buildContent, type Content } from "@sim/content";
import { ALL_MAPS } from "@sim/maps";
import { Game, type GameOptions } from "@sim/game";
import type { Enemy, Tower } from "@sim/entities";
import type { AttackDef, BalanceFile, BananenFile, EffectDef, EnemiesFile, MapDef, ModesFile, PathId, PfadFaehigkeit, TowerDef, TowersFile } from "@sim/types";
import type { ModId } from "@sim/balance";

const T01 = (towers as unknown as TowersFile).tuerme[0];

/** Test-Turm auf Basis von T01 mit eigenem Angriff und optionalen Upgrade-Effekten je Stufe. */
export function fixtureTower(id: string, angriff: Partial<AttackDef>, o: { reichweite?: number; pfadEffekte?: Partial<Record<"A" | "B" | "C", EffectDef[][]>>; aktiv?: Partial<PfadFaehigkeit>; platzierung?: "land" | "wasser" } = {}): TowerDef {
  const t: TowerDef = JSON.parse(JSON.stringify(T01));
  t.id = id;
  t.name = "Test " + id;
  t.reichweite = o.reichweite ?? t.reichweite;
  t.angriff = { ...t.angriff, ...angriff } as AttackDef;
  if (o.platzierung) t.platzierung = o.platzierung;
  for (const p of ["A", "B", "C"] as const) {
    const list = o.pfadEffekte?.[p];
    t.pfade[p] = t.pfade[p].map((u, i) => ({ ...u, id: `${id}${p}${i + 1}`, effekte: list && list[i] ? list[i] : [{ stat: "schaden", modus: "add", wert: 0 }] }));
  }
  t.faehigkeiten = [{ id: id + "_aktiv", ab: 4, name: "Test", text: "Test.", icon: "stern", dauer: 8, abklingzeit: 45, wirkung: { typ: "statsWaehrend", effekte: [{ stat: "rate", modus: "mul", wert: 3 }] }, ...o.aktiv }];
  return t;
}

const palette = ALL_MAPS[0].palette;

export function testMap(id: string, wege: MapDef["wege"], herz: [number, number]): MapDef {
  return {
    id, name: "Testkarte " + id, thema: "dschungel", stil: "dschungel", schwierigkeit: "mittel", level: 1, beschreibung: "Test.", rankaSatz: "Test.", besonderheit: "Test.",
    palette, herzbaum: herz, wege, wasser: [[[2, 12], [8, 12], [8, 16], [2, 16]]], hindernisse: [], deko: [], karteneffekte: [],
    musik: { bpm: 100, skala: "dur", akkorde: ["I"], instrumente: ["marimba"], stimmung: "test" },
  };
}

/** Gerader Weg von x = −1 bis x = 30 auf Höhe y = 9 (Abstand ≈ x + 1). */
export const LINE = testMap("TL", [{ id: "w1", punkte: [[-1, 9], [10, 9], [20, 9], [30, 9]] }], [30.8, 9]);

/** Weg mit Weiche bei x = 10: w1 teilt sich in w2 (oben) und w3 (unten), beide münden in w4. */
export const FORK = testMap("TF", [
  { id: "w1", punkte: [[-1, 9], [5, 9], [10, 9]], weichen: [{ bei: 10.9, ziele: ["w2", "w3"] }] },
  { id: "w2", punkte: [[10, 9], [14, 4], [20, 4], [24, 9]], muendetIn: { weg: "w4", bei: 0 } },
  { id: "w3", punkte: [[10, 9], [14, 14], [20, 14], [24, 9]], muendetIn: { weg: "w4", bei: 0 } },
  { id: "w4", punkte: [[24, 9], [27, 9], [30, 9]] },
], [30.8, 9]);

export const FIX: TowerDef[] = [
  fixtureTower("X01", { typ: "geradlinig", schaden: 1, rate: 2, durchschlag: 1, projektilTempo: 20 }, { reichweite: 4 }),
  fixtureTower("X02", { typ: "puls", schaden: 1, rate: 1, durchschlag: 0, art: "wucht", trifft: ["boden", "luft"] }, { reichweite: 2.5 }),
  fixtureTower("X03", { typ: "hitscan", schaden: 1, rate: 1, art: "energie", sprunge: 3, sprungweite: 1.5 }, { reichweite: 5 }),
  fixtureTower("X04", { typ: "strahl", schaden: 1, rate: 5, art: "energie", linie: 1 }, { reichweite: 5 }),
  fixtureTower("X05", { typ: "kegel", schaden: 1, rate: 4, art: "hitze", kegel: 70 }, { reichweite: 3 }),
  fixtureTower("X06", { typ: "wurf", schaden: 5, rate: 0.5, art: "explosion", flaeche: 1.6, projektilTempo: 8, trifft: ["boden"] }, { reichweite: 30 }),
  fixtureTower("X07", { typ: "wurf", schaden: 0, rate: 0.5, art: "saeure", flaeche: 0.8, projektilTempo: 8, trifft: ["boden"], zone: { radius: 1, dauer: 6, intervall: 0.5, schaden: 1, art: "saeure" } }, { reichweite: 5 }),
  fixtureTower("X08", { typ: "minen", schaden: 3, rate: 2, art: "explosion", flaeche: 0.9, minenMax: 4, trifft: ["boden"] }, { reichweite: 4 }),
  fixtureTower("X09", { typ: "keiner", schaden: 0, rate: 1, art: "stich", spezial: { begleiter: { art: 1, anzahl: 3, flug: "verfolgen", tempo: 6, waffe: { typ: "gerade", intervall: 0.9, schaden: 1, durchschlag: 1, tempo: 14, reichweite: 2 } } } }, { reichweite: 5 }),
  fixtureTower("X10", { typ: "verfolgend", schaden: 2, rate: 1, art: "explosion", flaeche: 1, projektilTempo: 9, drehrate: 8 }, { reichweite: 5 }),
  fixtureTower("X11", { typ: "prallend", schaden: 1, rate: 1, art: "stich", sprunge: 4, sprungweite: 2, projektilTempo: 12 }, { reichweite: 5 }),
  fixtureTower("X12", { typ: "aura", schaden: 0, rate: 0, art: "stich", trifft: [], auraRadius: 4, buff: { rate: 0.5, erkennung: true } }, { reichweite: 4 }),
  fixtureTower("X13", { typ: "keiner", schaden: 0, rate: 0, art: "stich", trifft: [], auraRadius: 4, feld: { tempo: 0.4, markieren: true } }, { reichweite: 4 }),
  fixtureTower("X14", { typ: "hitscan", schaden: 0, rate: 1, art: "energie", erkennung: true, status: { hack: { dauer: 3 } } }, { reichweite: 5 }),
  fixtureTower("X15", { typ: "hitscan", schaden: 1, rate: 1, art: "natur", trifft: ["boden"], status: { wurzel: { dauer: 1.2 } } }, { reichweite: 5 }),
  fixtureTower("X16", { typ: "puls", schaden: 1, rate: 1, art: "frost", status: { langsam: { staerke: 0.35, dauer: 2 }, frost: { chance: 1, dauer: 1 } } }, { reichweite: 3 }),
  fixtureTower("X17", { typ: "hitscan", schaden: 1, rate: 1, art: "hitze" }, {
    reichweite: 5,
    aktiv: { wirkung: { typ: "flaeche", radius: 3, schaden: 5, art: "explosion" }, dauer: 0, abklingzeit: 30 },
  }),
  fixtureTower("X18", { typ: "hitscan", schaden: 1, rate: 1, art: "stich" }, {
    reichweite: 30,
    aktiv: { wirkung: { typ: "einschlaege", anzahl: 4, dauer: 2, radius: 1.5, schaden: 3, art: "explosion" }, zielpunkt: true, dauer: 0, abklingzeit: 30 },
  }),
];

let cache: Content | null = null;

/**
 * Mechanik-Tests rechnen mit den Wächter- und Boss-Hüllen aus dem Prompt (7.8, 7.9), damit sie vom
 * Balance-Feinschliff der Daten (Phase 10) unabhängig bleiben. Phasen und alle übrigen Werte kommen aus den Daten.
 */
export const PROMPT_HULL: Record<string, number> = { W1: 120, W2: 700, W3: 3200, W4: 11000, B1: 900, B2: 3000, B3: 9000, B4: 25000 };
function mechanicsEnemies(): EnemiesFile {
  const en = structuredClone(enemies) as unknown as EnemiesFile;
  for (const u of [...en.waechter, ...en.bosse]) u.huelleHp = PROMPT_HULL[u.id] ?? u.huelleHp;
  return en;
}

/** Ebenso der Boss-Faktor der Karten: Die Testkarten sind „Mittel“, dort gilt fest ×0,9. */
function mechanicsModes(): ModesFile {
  const m = structuredClone(modes) as unknown as ModesFile;
  for (const k of m.kartenSchwierigkeit) if (k.id === "mittel") k.bossHpFaktor = 0.9;
  return m;
}

/** Ebenso die Bananenplantage: feste Werte für die Regeltests, unabhängig vom Balancing. */
export const PROMPT_T28 = {
  basis: 150, wert: 20, A: [{ intervall: 4 }, { intervall: 3.25 }, { intervall: 2.75 }, { wert: 40, intervall: 4 }, { wert: 60, intervall: 4, zentrale: 0.25 }],
  bank: [{ zins: 0.15, grund: 30, grenze: 700 }, { grund: 60, grenze: 1300 }, { grund: 90, grenze: 2200 }], markt: [1.2, 1.8, 2.8],
};
export function promptT28(tw: TowersFile): void {
  const t = tw.tuerme.find((x) => x.id === "T28")!, P = PROMPT_T28;
  const param = (p: PathId, i: number, name: string) => (t.pfade[p][i].effekte.find((e) => e.modus === "spezial" && e.spezial === name) as { param: Record<string, unknown> }).param;
  t.upgradeKostenBasis = P.basis;
  (t.angriff.spezial!.plantage as { wert: number }).wert = P.wert;
  P.A.forEach((w, i) => Object.assign(param("A", i, "plantage"), w));
  P.bank.forEach((w, i) => Object.assign(param("B", i + 2, "bank"), w));
  P.markt.forEach((n, i) => { param("C", i + 2, "markt").faktor = n; });
}

export function fixtureContent(): Content {
  if (cache) return cache;
  const tw = JSON.parse(JSON.stringify(towers)) as TowersFile;
  tw.tuerme.push(...FIX);
  promptT28(tw);
  cache = buildContent({
    balance: balance as unknown as BalanceFile,
    bananen: bananen as unknown as BananenFile,
    enemies: mechanicsEnemies(),
    modes: mechanicsModes(),
    towers: tw,
    maps: [...ALL_MAPS, LINE, FORK],
  });
  return cache;
}

/** Inhalte mit zusätzlichen (Test-)Karten. */
export function contentWith(maps: MapDef[]): Content {
  const base = fixtureContent();
  return buildContent({
    balance: base.balance, bananen: base.bananen, enemies: mechanicsEnemies(), modes: mechanicsModes(),
    towers: { tuerme: base.towers }, maps: [...base.maps, ...maps],
  });
}

/** Partie auf einer eigenen Karte (Kartenregeln testen). */
export function mapArena(map: MapDef, o: Partial<GameOptions> = {}): Game {
  const g = new Game(contentWith([map]), { mapId: map.id, modeId: "mittel", runSeed: 7, players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }], ...o });
  for (const p of g.players) p.kerne = 1_000_000;
  return g;
}

export function arena(o: Partial<GameOptions> = {}): Game {
  const g = new Game(fixtureContent(), { mapId: "TL", modeId: "mittel", runSeed: 7, players: [{ id: "p1", name: "Eins", farbe: "#2FBF71" }, { id: "p2", name: "Zwei", farbe: "#3BA7FF" }], ...o });
  for (const p of g.players) p.kerne = 1_000_000;
  return g;
}

/** Startet eine leere Kampfrunde (keine geplanten Spawns). */
export function fight(g: Game): Game {
  if (g.phase === "bau") g.command({ c: "start", p: "p1" });
  g.spawnIdx = g.plan!.spawns.length;
  return g;
}

export function spawn(g: Game, unit: string, x: number, mods: ModId[] = [], path = "w1"): Enemy {
  const e = g.makeEnemy(g.c.units.get(unit)!, mods, path, x + 1);
  return e;
}

export function place(g: Game, tower: string, x: number, y: number, owner = "p1"): Tower {
  const r = g.command({ c: "place", p: owner, tower, x, y });
  if (!r.ok) throw new Error(`Platzieren von ${tower} bei ${x}/${y}: ${r.text}`);
  return g.towerById(r.id!)!;
}

export function upgrade(g: Game, t: Tower, path: "A" | "B" | "C", times = 1): void {
  for (let i = 0; i < times; i++) {
    const r = g.command({ c: "upgrade", p: t.owner, id: t.id, path });
    if (!r.ok) throw new Error(`Upgrade ${path}: ${r.text}`);
  }
}

export function run(g: Game, seconds: number): void {
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) g.tick();
}

/** Hält einen Rostling auf der Stelle (für gezielte Tests). */
export function pin(e: Enemy): void { e.baseSpeed = 0; }

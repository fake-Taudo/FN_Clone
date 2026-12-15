// Upgrade-Engine: rechnet aus Grundwerten und gekauften Upgrades die aktuellen Turmwerte.
// Alle Upgrades sind kumulativ (9.1). Reihenfolge: Stufe 1 aller Pfade, dann Stufe 2 usw. (A vor B vor C).
import type { AttackType, DamageType, EffectDef, PathId, StatKey, StatusId, StatusParams, TowerDef, UpgradeDef } from "./types";

/** Bonus gegen bestimmte Ziele (z. B. Flieger ×2, Bosse +100 %, Hüllen ≥ 3 +1). */
export interface BonusDef { faktor: number; plus: number }

export interface TowerStats {
  reichweite: number;
  minReichweite: number;
  schaden: number;
  rate: number;
  durchschlag: number;
  projektile: number;
  faecher: number;
  salve: number;
  streuung: number;
  projektilTempo: number;
  flaeche: number;
  dauer: number;
  staerke: number;
  sprunge: number;
  sprungweite: number;
  kegel: number;
  ziele: number;
  linie: number;
  drehrate: number;
  trefferRadius: number;
  zoneRadius: number;
  zoneDauer: number;
  zoneIntervall: number;
  zoneSchaden: number;
  minenMax: number;
  drohnen: number;
  drohnenTempo: number;
  drohnenReichweite: number;
  zweitSchaden: number;
  zweitRadius: number;
  splitter: number;
  splitterSchaden: number;
  auraRadius: number;
  kerneBonus: number;
  art: DamageType;
  zweitArt: DamageType;
  zoneArt: DamageType;
  typ: AttackType;
  trifftBoden: boolean;
  trifftLuft: boolean;
  erkennung: boolean;
  flags: Set<string>;
  spezial: Map<string, Record<string, unknown>>;
  /** Status beim Treffer. */
  status: Map<StatusId, StatusParams>;
  /** Status in liegengebliebenen Zonen (Pfützen, Wolken, Moos …). */
  zoneStatus: Map<StatusId, StatusParams>;
  /** Wirkung auf andere Türme in auraRadius (Unterstützer). */
  buff: Record<string, number | boolean | string>;
  /** Wirkung auf Rostlinge in auraRadius (Störung, Bremsen, Markieren). */
  feld: Record<string, number | boolean | string>;
  /** Boni gegen bestimmte Ziele. Schlüssel: flieger, boss, huelle3, gedaempft, gefroren, verwurzelt, markiert, aura. */
  boni: Map<string, BonusDef>;
}

export type Levels = Record<PathId, number>;

/** Benannte Spezialverhalten, Flags und Fähigkeits-Wirkungen, die die Simulation kennt. Die Datenvalidierung prüft dagegen. */
export const KNOWN_SPEZIAL = [
  "volltreffer", "markierNetz", "jederN", "durchbruch", "zielStaerkster", "bevorzugt", "rundumSalve", "anfuehrer",
  "salvenAbstand", "fokus", "pflege", "rodung", "eisklirren", "kettenzuendung", "drohnenBonus",
  // Phase 3: Turm-Spezialitäten aus Kapitel 9
  "globalPuls", "loesen", "netzBlitz", "reaktiv", "randSprung", "teslaNetz", "raketeJedeN", "raketen", "mutterschiff",
  "statusSprung", "doppelZuendung", "magnet", "finale", "zeitzuender", "regenbogen", "gefrierbruch", "nadeln",
  "feuerlache", "gluehkugel", "wolke", "autoZone", "endExplosion", "kette", "flugdauer", "pilze", "treiben",
  "lenkung", "zusatzPuls", "zoneOptik",
];
export const KNOWN_FLAGS = [
  "erkennung", "trifftLuft", "nurBoden", "ignoriertDaempfung", "ignoriertAblenker", "ignoriertSchild", "ignoriertResistenz",
  "manuell", "rueckkehr", "zoneLuft",
];
export const KNOWN_ABILITY_EFFECTS = [
  "statsWaehrend", "auraWaehrend", "flaeche", "einschlaege", "zonen", "heilen", "naechsterSchuss", "kranz", "kreisel", "minen",
];
export const KNOWN_STATUS: StatusId[] = [
  "langsam", "frost", "brand", "saeure", "wurzel", "hack", "mark", "klebrig", "schwach",
  "halt", "rueckstoss", "zurueck", "rueckwaerts", "enthuellen", "aurasperre", "sprungsperre", "spore",
];
export const KNOWN_BONUS = ["flieger", "boss", "huelle3", "gedaempft", "gefroren", "verwurzelt", "markiert", "aura", "klebrig"];
export const KNOWN_BUFF = [
  "rate", "reichweite", "projektilTempo", "durchschlag", "schaden", "schadenPct", "erkennung", "ignoriertAblenker",
  "siehtMarkierte", "markBonus", "jederN", "huelle3Bonus", "betaeubung", "betaeubungImmun", "kerne", "verkauf", "preis",
  "filter", "rateFaktor", "radius", "selbst", "reichweitePlus",
];
export const KNOWN_FELD = ["tempo", "markieren", "markierenNach", "aurenSperre", "aurenRadius", "sprungSperre", "enthuellen", "enthuellenGlobal"];

const NUMERIC: StatKey[] = [
  "reichweite", "minReichweite", "schaden", "rate", "durchschlag", "projektile", "faecher", "salve", "streuung",
  "projektilTempo", "flaeche", "dauer", "staerke", "sprunge", "sprungweite", "kegel", "ziele", "linie", "drehrate",
  "trefferRadius", "zoneRadius", "zoneDauer", "zoneIntervall", "zoneSchaden", "minenMax", "drohnen", "drohnenTempo",
  "drohnenReichweite", "zweitSchaden", "zweitRadius", "splitter", "splitterSchaden", "auraRadius", "kerneBonus",
];
const TYPE_KEYS: StatKey[] = ["art", "zweitArt", "zoneArt"];

/** Alle gekauften Upgrades in fester Ordnung (Stufe, dann Pfad). */
export function ownedUpgrades(def: TowerDef, levels: Levels): UpgradeDef[] {
  const out: { u: UpgradeDef; tier: number; p: number }[] = [];
  (["A", "B", "C"] as PathId[]).forEach((p, pi) => {
    for (let i = 0; i < levels[p]; i++) out.push({ u: def.pfade[p][i], tier: i, p: pi });
  });
  out.sort((a, b) => a.tier - b.tier || a.p - b.p);
  return out.map((x) => x.u);
}

export function baseStats(def: TowerDef): TowerStats {
  const a = def.angriff;
  const z = a.zone;
  return {
    reichweite: def.reichweite,
    minReichweite: a.minReichweite ?? 0,
    schaden: a.schaden,
    rate: a.rate,
    durchschlag: a.durchschlag,
    projektile: a.projektile ?? 1,
    faecher: a.faecher ?? 0,
    salve: a.salve ?? 1,
    streuung: a.streuung ?? 0,
    projektilTempo: a.projektilTempo ?? 14,
    flaeche: a.flaeche ?? 0,
    dauer: 0,
    staerke: 0,
    sprunge: a.sprunge ?? 0,
    sprungweite: a.sprungweite ?? 0,
    kegel: a.kegel ?? 0,
    ziele: a.ziele ?? 1,
    linie: a.linie ?? 1,
    drehrate: a.drehrate ?? 0,
    trefferRadius: 0.12,
    zoneRadius: z?.radius ?? 0,
    zoneDauer: z?.dauer ?? 0,
    zoneIntervall: z?.intervall ?? 0.5,
    zoneSchaden: z?.schaden ?? 0,
    minenMax: a.minenMax ?? 0,
    drohnen: a.drohnen ?? 0,
    drohnenTempo: a.drohnenTempo ?? 4,
    drohnenReichweite: a.drohnenReichweite ?? 1.8,
    zweitSchaden: 0,
    zweitRadius: 0,
    splitter: 0,
    splitterSchaden: 0,
    auraRadius: a.auraRadius ?? 0,
    kerneBonus: 0,
    art: a.art,
    zweitArt: a.art,
    zoneArt: z?.art ?? a.art,
    typ: a.typ,
    trifftBoden: a.trifft.includes("boden"),
    trifftLuft: a.trifft.includes("luft"),
    erkennung: a.erkennung,
    flags: new Set((a.flags || []).filter((f) => f !== "erkennung" && f !== "trifftLuft" && f !== "nurBoden")),
    spezial: new Map(Object.entries(a.spezial || {}).map(([k, v]) => [k, { ...v }])),
    status: new Map(Object.entries(a.status || {}) as [StatusId, StatusParams][]),
    zoneStatus: new Map(Object.entries(a.zoneStatus || {}) as [StatusId, StatusParams][]),
    buff: { ...(a.buff || {}) },
    feld: { ...(a.feld || {}) },
    boni: new Map(),
  };
}

/** Werte für Stufen + optionale Zusatzeffekte (z. B. während einer aktiven Fähigkeit). */
export function computeStats(def: TowerDef, levels: Levels, extra: readonly EffectDef[] = []): TowerStats {
  const s = baseStats(def);
  for (const u of ownedUpgrades(def, levels)) for (const e of u.effekte) applyEffect(s, e);
  for (const e of extra) applyEffect(s, e);
  return s;
}

export function applyEffect(s: TowerStats, e: EffectDef): void {
  switch (e.modus) {
    case "flag": {
      const f = e.flag!;
      if (f === "erkennung") s.erkennung = true;
      else if (f === "trifftLuft") s.trifftLuft = true;
      else if (f === "nurBoden") s.trifftLuft = false;
      else s.flags.add(f);
      return;
    }
    case "spezial": {
      const prev = s.spezial.get(e.spezial!) || {};
      s.spezial.set(e.spezial!, { ...prev, ...(e.param || {}) });
      return;
    }
    case "status": {
      const map = e.ort === "zone" ? s.zoneStatus : s.status;
      const id = e.status!;
      map.set(id, mergeStatus(map.get(id) || {}, (e.param || {}) as StatusParams));
      return;
    }
    case "buff": Object.assign(s.buff, e.param || {}); return;
    case "feld": Object.assign(s.feld, e.param || {}); return;
    case "bonus": {
      const p = e.param || {};
      const key = String(p.ziel);
      const prev = s.boni.get(key) || { faktor: 1, plus: 0 };
      s.boni.set(key, { faktor: p.faktor !== undefined ? Number(p.faktor) : prev.faktor, plus: p.plus !== undefined ? Number(p.plus) : prev.plus });
      return;
    }
  }
  if (e.stat === undefined) return;
  if (TYPE_KEYS.includes(e.stat)) { (s as unknown as Record<string, unknown>)[e.stat] = e.wert as DamageType; return; }
  if (!NUMERIC.includes(e.stat)) return;
  const k = e.stat as keyof TowerStats;
  const cur = s[k] as number;
  const v = Number(e.wert);
  if (e.modus === "set") (s[k] as number) = v;
  else if (e.modus === "add") (s[k] as number) = cur + v;
  else if (e.modus === "mul") (s[k] as number) = cur * v;
  else if (e.modus === "max") (s[k] as number) = Math.max(cur, v);
}

/** Status-Parameter, bei denen ein späteres Upgrade nie verschlechtert: größer ist stärker bzw. kleiner ist stärker. */
const STATUS_MAX = ["dauer", "staerke", "chance", "stapel", "max", "bonus", "weite", "schaden", "fliegerStaerke", "fliegerDauer", "rueckwaerts", "fernsteuerung", "fernRadius", "ansteckend", "bossFaktor"];
const STATUS_MIN = ["intervall", "zerfall", "zerfallBoss", "fressen", "bruchNach"];

/** Führt Status-Parameter zusammen (kumulative Upgrades, 9.1). */
export function mergeStatus(prev: StatusParams, next: StatusParams): StatusParams {
  const out: StatusParams = { ...prev };
  for (const [k, v] of Object.entries(next)) {
    const old = out[k];
    if (typeof v === "number" && typeof old === "number") out[k] = STATUS_MAX.includes(k) ? Math.max(old, v) : STATUS_MIN.includes(k) ? Math.min(old, v) : v;
    else out[k] = v;
  }
  return out;
}

/** Kurztext für Upgrade-Vorschau: welche Zahlen ändern sich? */
export function statDiff(def: TowerDef, before: Levels, after: Levels): { key: string; label: string; vorher: string; nachher: string }[] {
  const a = computeStats(def, before), b = computeStats(def, after);
  const rows: { key: string; label: string; vorher: string; nachher: string }[] = [];
  const label: Partial<Record<StatKey, string>> = {
    reichweite: "Reichweite", schaden: "Schaden", rate: "Feuerrate", durchschlag: "Durchschlag", projektile: "Geschosse",
    salve: "Salve", flaeche: "Fläche", projektilTempo: "Geschosstempo", sprunge: "Sprünge", sprungweite: "Sprungweite",
    kegel: "Kegel", ziele: "Ziele", linie: "Linie", zoneRadius: "Zonenradius", zoneDauer: "Zonendauer", zoneSchaden: "Zonenschaden",
    minenMax: "Minen", drohnen: "Drohnen", auraRadius: "Aura", zweitSchaden: "Zusatzschaden", splitter: "Splitter",
  };
  for (const k of Object.keys(label) as StatKey[]) {
    const x = a[k as keyof TowerStats] as number, y = b[k as keyof TowerStats] as number;
    if (Math.abs(x - y) > 1e-6) rows.push({ key: k, label: label[k]!, vorher: fmt(x), nachher: fmt(y) });
  }
  if (!a.erkennung && b.erkennung) rows.push({ key: "erkennung", label: "Erkennung", vorher: "nein", nachher: "ja" });
  if (!a.trifftLuft && b.trifftLuft) rows.push({ key: "luft", label: "Trifft Flieger", vorher: "nein", nachher: "ja" });
  const rateBuff = (s: TowerStats) => Number(s.buff.rate || 0);
  if (rateBuff(a) !== rateBuff(b)) rows.push({ key: "buffRate", label: "Rate-Bonus", vorher: pct(rateBuff(a)), nachher: pct(rateBuff(b)) });
  return rows;
}

const fmt = (x: number) => (Math.round(x * 100) / 100).toLocaleString("de-DE");
const pct = (x: number) => "+" + Math.round(x * 100) + " %";

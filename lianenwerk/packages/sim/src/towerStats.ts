// Upgrade-Engine: rechnet aus Grundwerten und gekauften Upgrades die aktuellen Turmwerte.
import type { DamageType, EffectDef, PathId, StatKey, TowerDef, UpgradeDef } from "./types";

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
  art: DamageType;
  typ: TowerDef["angriff"]["typ"];
  trifftBoden: boolean;
  trifftLuft: boolean;
  erkennung: boolean;
  flags: Set<string>;
  spezial: Map<string, Record<string, unknown>>;
}

export type Levels = Record<PathId, number>;

/** Benannte Spezialverhalten, Flags und Fähigkeits-Wirkungen, die die Simulation kennt. Die Datenvalidierung prüft dagegen. */
export const KNOWN_SPEZIAL = ["volltreffer", "markieren", "markierNetz", "zielsystem"];
export const KNOWN_FLAGS = ["erkennung", "trifftLuft", "ignoriertDaempfung"];
export const KNOWN_ABILITY_EFFECTS = ["rateFaktor"];

const NUMERIC: StatKey[] = ["reichweite", "minReichweite", "schaden", "rate", "durchschlag", "projektile", "faecher", "salve", "streuung", "projektilTempo", "flaeche", "dauer", "staerke"];

/** Alle gekauften Upgrades in Kaufreihenfolge-unabhängiger, fester Ordnung (Stufe, dann Pfad). */
export function ownedUpgrades(def: TowerDef, levels: Levels): UpgradeDef[] {
  const out: { u: UpgradeDef; tier: number; p: number }[] = [];
  (["A", "B", "C"] as PathId[]).forEach((p, pi) => {
    for (let i = 0; i < levels[p]; i++) out.push({ u: def.pfade[p][i], tier: i, p: pi });
  });
  out.sort((a, b) => a.tier - b.tier || a.p - b.p);
  return out.map((x) => x.u);
}

export function computeStats(def: TowerDef, levels: Levels): TowerStats {
  const a = def.angriff;
  const s: TowerStats = {
    reichweite: def.reichweite,
    minReichweite: 0,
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
    art: a.art,
    typ: a.typ,
    trifftBoden: a.trifft.includes("boden"),
    trifftLuft: a.trifft.includes("luft"),
    erkennung: a.erkennung,
    flags: new Set(),
    spezial: new Map(),
  };
  for (const u of ownedUpgrades(def, levels)) for (const e of u.effekte) applyEffect(s, e);
  return s;
}

export function applyEffect(s: TowerStats, e: EffectDef): void {
  if (e.modus === "flag") {
    const f = e.flag!;
    if (f === "erkennung") s.erkennung = true;
    else if (f === "trifftLuft") s.trifftLuft = true;
    else s.flags.add(f);
    return;
  }
  if (e.modus === "spezial") {
    const prev = s.spezial.get(e.spezial!) || {};
    s.spezial.set(e.spezial!, { ...prev, ...(e.param || {}) });
    return;
  }
  if (e.stat === undefined) return;
  if (e.stat === ("art" as StatKey)) { s.art = e.wert as DamageType; return; }
  if (!NUMERIC.includes(e.stat)) return;
  const k = e.stat as keyof TowerStats;
  const cur = s[k] as number;
  const v = Number(e.wert);
  if (e.modus === "set") (s[k] as number) = v;
  else if (e.modus === "add") (s[k] as number) = cur + v;
  else if (e.modus === "mul") (s[k] as number) = cur * v;
}

/** Kurztext für Upgrade-Vorschau: welche Zahlen ändern sich? */
export function statDiff(def: TowerDef, before: Levels, after: Levels): { key: string; label: string; vorher: string; nachher: string }[] {
  const a = computeStats(def, before), b = computeStats(def, after);
  const rows: { key: string; label: string; vorher: string; nachher: string }[] = [];
  const label: Partial<Record<StatKey, string>> = { reichweite: "Reichweite", schaden: "Schaden", rate: "Feuerrate", durchschlag: "Durchschlag", projektile: "Geschosse", salve: "Salve", flaeche: "Fläche", projektilTempo: "Geschosstempo" };
  for (const k of Object.keys(label) as StatKey[]) {
    const x = a[k as keyof TowerStats] as number, y = b[k as keyof TowerStats] as number;
    if (Math.abs(x - y) > 1e-6) rows.push({ key: k, label: label[k]!, vorher: fmt(x), nachher: fmt(y) });
  }
  if (!a.erkennung && b.erkennung) rows.push({ key: "erkennung", label: "Erkennung", vorher: "nein", nachher: "ja" });
  return rows;
}

const fmt = (x: number) => (Math.round(x * 100) / 100).toLocaleString("de-DE");

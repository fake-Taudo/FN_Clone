// Upgrade-Engine: rechnet aus Grundwerten und gekauften Upgrades die aktuellen Turmwerte.
// Alle Upgrades sind kumulativ (9.1). Reihenfolge: Stufe 1 aller Pfade, dann Stufe 2 usw. (A vor B vor C).
import type { AttackType, DamageType, EffectDef, PathId, StatKey, StatusId, StatusParams, TowerDef, UpgradeDef } from "./types";
import { DAMAGE_TYPES } from "./types";
import { TEXTS, fill } from "./texts";
import { aenderePfad } from "./wissen";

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
  /** Wirkung auf Ballons in auraRadius (Störung, Bremsen, Markieren). */
  feld: Record<string, number | boolean | string>;
  /** Boni gegen bestimmte Ziele. Schlüssel: flieger, boss, huelle3, gedaempft, gefroren, verwurzelt, markiert, aura. */
  boni: Map<string, BonusDef>;
}

export type Levels = Record<PathId, number>;

/** Benannte Spezialverhalten, Flags und Fähigkeits-Wirkungen, die die Simulation kennt. Die Datenvalidierung prüft dagegen. */
export const KNOWN_SPEZIAL = [
  "volltreffer", "durchbruch", "bevorzugt", "rundumSalve", "salvenAbstand", "endExplosion", "lenkung",
  // Teil 3: Bananenplantage
  "plantage", "bank", "markt", "sammlung", "boerse", "handelsbonus",
  // Unterstützung
  "primaer", "rabatt", "grossstadt", "metropole", "ballista", "wache", "schaum", "falle", "tiere", "tierA", "tierB", "tierC",
  "sauger", "warp", "fernzug", "schrott", "wut", "faehrt", "saege",
  // Neue Türme: Eigenheiten der 27 Affen
  "zweitwaffe", "zweitziel", "spionage", "tauchen", "praeventiv", "luftdetonation", "kugelsplitter", "opfer", "schwarzesLoch",
  "haufen", "rundenstart", "autoSturm",
  "waffe2", "waffe3", "waffe4", "bumerang", "kranz", "lagetempo", "bombensturm", "schonung", "scherben", "lache", "kaelteschock",
  "streubomben", "splitterform", "feuerring", "eisflaeche", "zapfen",
  "flugbahn", "flugtempo", "begleiter", "begleiter2", "fallwind", "schub", "rotor", "handel", "dauerstrahl", "eliteziel", "schrapnell", "deck",
  "wegzone", "armee", "saboteur", "kraehenfuesse", "klebebombe", "trank", "trankdauer", "instabil", "goldtrank", "schrumpfen", "ranke", "waldgeist",
  "lageschaden", "wasserbonus", "waechst", "melodie", "kombo", "eisreste",
  // Affenwissen
  "weitflug", "nochmal", "vierer", "kreuzung", "flanke", "korallen", "echo", "hailaser",
];
export const KNOWN_FLAGS = [
  "erkennung", "trifftLuft", "nurBoden", "manuell", "auto", "rueckkehr", "zoneLuft",
];
export const KNOWN_ABILITY_EFFECTS = [
  "statsWaehrend", "auraWaehrend", "flaeche", "einschlaege", "zonen", "heilen", "naechsterSchuss", "kranz", "kreisel", "minen",
  "verwandeln", "erstschlag", "wechsel", "nagelsturm", "vernichtung", "kopfgeld",
  "begleiter", "nachschub", "harpune", "welle", "kredit", "uebertakten", "biss", "ruelpser", "schmelzkugel",
];
export const KNOWN_STATUS: StatusId[] = [
  "langsam", "frost", "brand", "saeure", "wurzel", "hack", "mark", "klebrig", "schwach",
  "halt", "rueckstoss", "zurueck", "rueckwaerts", "schock", "enthuellen", "spore", "reinigen", "vergolden",
];
export const KNOWN_BONUS = ["keramik", "boss", "huelle3", "verstaerkt", "gefroren", "verwurzelt", "markiert", "klebrig", "betaeubt", "getarnt"];
export const KNOWN_BUFF = [
  "rate", "reichweite", "projektilTempo", "durchschlag", "schaden", "schadenPct", "erkennung",
  "siehtMarkierte", "markBonus", "jederN", "huelle3Bonus", "betaeubung", "betaeubungImmun", "kerne", "verkauf",
  "filter", "rateFaktor", "radius", "selbst", "reichweitePlus",
  "abklingzeit", "alleArten", "stapel", "durchschlagPct",
];
export const KNOWN_FELD = ["tempo", "markieren", "markierenNach", "enthuellen", "enthuellenGlobal", "keinNachwuchs"];

export const NUMERIC: StatKey[] = [
  "reichweite", "minReichweite", "schaden", "rate", "durchschlag", "projektile", "faecher", "salve", "streuung",
  "projektilTempo", "flaeche", "dauer", "staerke", "sprunge", "sprungweite", "kegel", "ziele", "linie", "drehrate",
  "trefferRadius", "zoneRadius", "zoneDauer", "zoneIntervall", "zoneSchaden", "minenMax",
  "zweitSchaden", "zweitRadius", "splitter", "splitterSchaden", "auraRadius", "kerneBonus",
];
export const TYPE_KEYS: StatKey[] = ["art", "zweitArt", "zoneArt", "typ"];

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
    trefferRadius: a.trefferRadius ?? 0.12,
    zoneRadius: z?.radius ?? 0,
    zoneDauer: z?.dauer ?? 0,
    zoneIntervall: z?.intervall ?? 0.5,
    zoneSchaden: z?.schaden ?? 0,
    minenMax: a.minenMax ?? 0,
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
    case "param": aendereParam(s, e); return;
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

/** Affenwissen: ändert einen einzelnen Wert einer Wirkung, die es schon gibt (Boni entstehen auch neu). */
function aendereParam(s: TowerStats, e: EffectDef): void {
  const k = e.schluessel!, a = { plus: e.plus, mal: e.mal, setze: e.setze };
  if (e.ziel) {
    const b = s.boni.get(e.ziel) ?? { faktor: 1, plus: 0 };
    s.boni.set(e.ziel, aenderePfad(b as unknown as Record<string, unknown>, k, a) as unknown as BonusDef);
  } else if (e.spezial) { const w = s.spezial.get(e.spezial); if (w) s.spezial.set(e.spezial, aenderePfad(w, k, a)); }
  else if (e.status) { const m = e.ort === "zone" ? s.zoneStatus : s.status, p = m.get(e.status); if (p) m.set(e.status, aenderePfad(p, k, a) as StatusParams); }
  else if (e.buff) s.buff = aenderePfad(s.buff, k, a) as TowerStats["buff"];
}

/** Status-Parameter, bei denen ein späteres Upgrade nie verschlechtert: größer ist stärker bzw. kleiner ist stärker. */
const STATUS_MAX = ["dauer", "staerke", "chance", "stapel", "max", "bonus", "weite", "schaden", "rueckwaerts", "fernsteuerung", "fernRadius", "ansteckend", "bossFaktor"];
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

/** Eine Zeile der Werteänderung: „Reichweite 3,2 → 3,7“. */
export interface DiffRow { key: string; label: string; vorher: string; nachher: string }

const W = TEXTS.werte;
/** Werte, die als Anteil (0,3 = 30 %) gespeichert sind. */
const PCT_PARAM = new Set(["nachStaerke", "fern", "wenig", "viele", "allein", "zorn", "leben_", "geld", "staerke", "chance", "bonus", "anteil", "rabatt", "schadenPct", "fliegerStaerke", "bossMax", "langsamStaerke", "bossFaktor", "tempo", "rate", "gefroren", "bremse", "jeZelle", "zins", "rest", "zentrale", "mehr", "verkauf", "sog", "je", "abklingzeit"]);
const SEC_PARAM = new Set(["nachDauer", "bossDauer", "takt", "dauer", "intervall", "sekunden", "verzoegerung", "abstand", "langsamDauer", "fliegerDauer", "nach", "zerfall", "zerfallBoss", "sperre", "rueckwaerts", "rueckwaertsBoss", "bruchNach", "haltbar", "abholung", "betaeubt", "bossBetaeubt", "frost", "bossFrost", "zornDauer", "halten"]);
const PCT_BUFF = new Set(["rate", "reichweite", "projektilTempo", "schadenPct", "betaeubung", "kerne", "verkauf", "abklingzeit", "durchschlagPct"]);
const PCT_STAT = new Set<StatKey>(["kerneBonus"]);
const SEC_STAT = new Set<StatKey>(["zoneDauer", "zoneIntervall"]);
/** Reihenfolge, in der eine neue Wirkung zusammengefasst wird (die zwei wichtigsten Werte). */
const MAIN_PARAM = ["zins", "grund", "staerke", "schaden", "schadenPct", "faktor", "chance", "anzahl", "leben", "schild", "radius", "weite", "dauer", "intervall", "n"];

const num = (x: number) => (x >= 900 ? W.unbegrenzt : (Math.round(x * 100) / 100).toLocaleString("de-DE"));
const pctTxt = (x: number, sign = false) => {
  const v = Math.round(x * 100);
  return fill(W.prozent, { n: (sign && v > 0 ? "+" : "") + (v < 0 ? "−" + Math.abs(v) : String(v)) });
};
const secTxt = (x: number) => fill(W.sekunden, { n: x >= 99 && x < 999 ? String(Math.round(x)) : num(x) });
const dmgName = (a: unknown) => (typeof a === "string" ? (DMG_LABEL[a] ?? a) : String(a));
const DMG_LABEL: Record<string, string> = { stich: "Stich", wucht: "Wucht", energie: "Energie", hitze: "Hitze", frost: "Frost", saeure: "Säure", explosion: "Explosion", natur: "Natur" };
const label = (tab: Record<string, string>, k: string) => tab[k] ?? k;

/** Formatiert einen Parameterwert (Status, Spezial, Feld). */
function paramTxt(k: string, v: unknown): string {
  if (v === undefined || v === null) return "–";
  if (typeof v === "boolean") return v ? W.ja : W.nein;
  if (Array.isArray(v)) return v.map((x) => (k === "status" ? label(W.status, String(x)) : dmgName(x))).join("/");
  if (typeof v === "string") return k === "art" ? dmgName(v) : v;
  const n = Number(v);
  if (k === "art") return dmgName(DAMAGE_TYPES[n] ?? String(n));
  if (k === "faktor" || k === "wertvoll" || k === "betaeubt" && n >= 2) return fill(W.mal, { n: num(n) });
  if (k === "n") return fill(W.nter, { n: num(n) });
  if (k === "grund" || k === "grenze" || k === "wert") return n.toLocaleString("de-DE");
  if (PCT_PARAM.has(k) || ((k === "leben" || k === "reichweite") && n > 0 && n < 1)) return pctTxt(n);
  if (SEC_PARAM.has(k)) return secTxt(n);
  return n >= 900 && !["radius", "reichweite", "weite"].includes(k) ? n.toLocaleString("de-DE") : num(n);
}

/** Technische Parameter, die in keiner Werteliste stehen sollen. */
const STILL = new Set(["typ", "sorte", "stark", "leise", "immer", "unbeklebt", "nurBoss", "treffer", "drehrate", "fest", "weit", "verteilt", "panikDauer", "panikReichweite", "panikGeld", "bossMax", "fliegt", "wechselt", "sortiert", "ruf", "flug", "nr", "sicht", "zuender", "projektile", "vorrat", "voll", "optik", "lebenMax", "bossBetaeubt", "bossFrost", "nurImmun"]);

/** Listen aus Datensätzen (z. B. mehrere Waffen) passen in keine Klammer. */
const liste = (v: unknown): boolean => Array.isArray(v) && v.some((x) => typeof x === "object");

/** Kurzfassung einer neuen Wirkung: die zwei wichtigsten Werte. */
function summary(p: Record<string, unknown>): string {
  const keys = Object.keys(p).filter((k) => !STILL.has(k) && !liste(p[k]) && !(k === "art" && !DMG_LABEL[String(p[k])])).filter((k) => typeof p[k] === "number" || typeof p[k] === "string" || Array.isArray(p[k]));
  keys.sort((a, b) => rank(a) - rank(b));
  const top = keys.slice(0, 2).map((k) => (k === "n" ? "" : label(W.param, k) + " ") + paramTxt(k, p[k]));
  return top.length ? top.join(", ") : W.an;
}
const rank = (k: string) => { const i = MAIN_PARAM.indexOf(k); return i < 0 ? 99 : i; };

/** Unterschiede zweier Parameter-Sätze (gleicher Status bzw. gleiches Spezialverhalten). */
function paramRows(out: DiffRow[], key: string, name: string, a: Record<string, unknown> | undefined, b: Record<string, unknown> | undefined): void {
  if (!b) return;
  if (!a) { out.push({ key, label: name, vorher: W.aus, nachher: key === "spezial.handel" ? num(Number(b.geld)) : summary(b) }); return; }
  for (const k of Object.keys(b)) {
    if (STILL.has(k) || liste(b[k]) || JSON.stringify(a[k]) === JSON.stringify(b[k]) || (b[k] !== null && typeof b[k] === "object" && !Array.isArray(b[k]))) continue;
    // Eigene Beschriftung je Verhalten („plantage_intervall“), sonst „Name: Parameter“
    const own = W.param[(key.slice(key.indexOf(".") + 1) + "_" + k) as keyof typeof W.param] as string | undefined;
    const txt = (v: unknown) => (key === "spezial.handel" && typeof v === "number" ? num(v) : paramTxt(k, v));
    out.push({ key: key + "." + k, label: own ?? name + ": " + label(W.param, k), vorher: txt(a[k]), nachher: txt(b[k]) });
  }
}

function buffTxt(k: string, v: unknown): string {
  if (v === undefined) return "–";
  if (typeof v === "boolean") return v ? W.ja : W.nein;
  if (typeof v === "string") return k === "filter" ? label(W.filter, v) : v;
  const n = Number(v);
  if (PCT_BUFF.has(k)) return pctTxt(n, true);
  if (k === "jederN") return fill(W.nter, { n: num(n) });
  if (k === "radius") return num(n);
  return (n > 0 ? "+" : "") + num(n);
}

/** Alle sichtbaren Unterschiede zweier Turmwerte, in fester Reihenfolge (Zahlen zuerst). */
export function diffStats(a: TowerStats, b: TowerStats): DiffRow[] {
  const rows: DiffRow[] = [];
  for (const k of NUMERIC) {
    const x = a[k as keyof TowerStats] as number, y = b[k as keyof TowerStats] as number;
    if (Math.abs(x - y) < 1e-6) continue;
    const f = PCT_STAT.has(k) ? (v: number) => pctTxt(v, true) : SEC_STAT.has(k) ? secTxt : k === "durchschlag" ? (v: number) => (v >= 99 ? W.unbegrenzt : num(v)) : num;
    rows.push({ key: k, label: label(W.stat, k), vorher: f(x), nachher: f(y) });
  }
  for (const k of TYPE_KEYS) {
    const x = a[k as keyof TowerStats], y = b[k as keyof TowerStats];
    if (x !== y && k !== "typ") rows.push({ key: k, label: label(W.stat, k), vorher: dmgName(x), nachher: dmgName(y) });
  }
  if (a.erkennung !== b.erkennung) rows.push({ key: "erkennung", label: W.stat.erkennung, vorher: a.erkennung ? W.ja : W.nein, nachher: b.erkennung ? W.ja : W.nein });
  if (a.trifftLuft !== b.trifftLuft) rows.push({ key: "luft", label: W.stat.trifftLuft, vorher: a.trifftLuft ? W.ja : W.nein, nachher: b.trifftLuft ? W.ja : W.nein });
  for (const f of b.flags) if (!a.flags.has(f)) rows.push({ key: "flag." + f, label: label(W.flag, f), vorher: W.nein, nachher: W.ja });
  for (const [map, pre] of [[b.status, a.status], [b.zoneStatus, a.zoneStatus]] as const) {
    for (const [id, p] of map) paramRows(rows, "status." + id, label(W.status, id), pre.get(id) as Record<string, unknown> | undefined, p as Record<string, unknown>);
  }
  for (const [id, p] of b.spezial) paramRows(rows, "spezial." + id, label(W.spezial, id), a.spezial.get(id), p);
  for (const k of Object.keys(b.buff)) {
    if (a.buff[k] === b.buff[k]) continue;
    rows.push({ key: "buff." + k, label: label(W.buff, k), vorher: buffTxt(k, a.buff[k]), nachher: buffTxt(k, b.buff[k]) });
  }
  for (const k of Object.keys(b.feld)) {
    if (a.feld[k] === b.feld[k]) continue;
    const t = (v: unknown) => (v === undefined ? "–" : typeof v === "boolean" ? (v ? W.ja : W.nein) : k === "tempo" ? pctTxt(-Number(v)) : k === "aurenRadius" ? fill(W.mal, { n: num(Number(v)) }) : k === "markierenNach" ? secTxt(Number(v)) : num(Number(v)));
    rows.push({ key: "feld." + k, label: label(W.feld, k), vorher: t(a.feld[k]), nachher: t(b.feld[k]) });
  }
  for (const [k, v] of b.boni) {
    const o = a.boni.get(k) || { faktor: 1, plus: 0 };
    const name = W.stat.schaden + " " + label(W.bonus, k);
    if (o.faktor !== v.faktor) rows.push({ key: "bonus." + k, label: name, vorher: fill(W.mal, { n: num(o.faktor) }), nachher: fill(W.mal, { n: num(v.faktor) }) });
    if (o.plus !== v.plus) rows.push({ key: "bonusPlus." + k, label: name, vorher: "+" + num(o.plus), nachher: "+" + num(v.plus) });
  }
  return rows;
}

/** Werteänderung beim Kauf (Vorschau im Turm-Panel). */
export function statDiff(def: TowerDef, before: Levels, after: Levels): DiffRow[] {
  return diffStats(computeStats(def, before), computeStats(def, after));
}

/** Höchstens so viele Werte stehen in der Klammer eines Upgrade-Texts. */
export const UPGRADE_NOTE_ROWS = 3;

/** Klammer am Ende eines Upgrade-Texts (17.3): Änderung, wenn nur dieser Pfad bis zu dieser Stufe gekauft ist. */
export function upgradeNote(def: TowerDef, p: PathId, stufe: number): string {
  const before: Levels = { A: 0, B: 0, C: 0, [p]: stufe - 1 } as Levels;
  const after: Levels = { ...before, [p]: stufe };
  const rows = statDiff(def, before, after).slice(0, UPGRADE_NOTE_ROWS);
  return "(" + rows.map((r) => `${r.label} ${r.vorher} → ${r.nachher}`).join("; ") + ")";
}

/** Upgrade-Text ohne die angehängte Klammer. */
export function upgradeBaseText(text: string): string {
  return text.replace(/\s*\([^()]*→[^()]*\)\s*$/, "");
}

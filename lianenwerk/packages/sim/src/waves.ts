// Feste Runden: Jede Runde ist in jedem Spiel gleich (data/runden.json). Runde 1–140 stehen einzeln fest, danach wiederholen sich
// die Runden 101–140 mit immer mehr Ballons. Dazu die alternativen Runden, die Runden des Boss-Modus und der goldene Ballon.
import datei from "@data/runden.json";
import type { ModId } from "./balance";
import { kindZusaetze } from "./balance";
import type { Content, UnitDef } from "./content";
import { Rng, hashSeed } from "./rng";
import { spawnPathIds } from "./map";
import type { DamageType, MapDef, ModeDef } from "./types";

/** Ballon, Anzahl, erste und letzte Sekunde, Zusätze (c = Camo, r = Regrow, f = Fortified). */
export type Gruppe = [string, number, number, number, string?];
const R = datei as unknown as { normal: Gruppe[][]; alternativ: Gruppe[][] };
/** So viele Runden stehen einzeln fest. */
export const FESTE_RUNDEN = R.normal.length;

export interface SpawnEntry { t: number; unit: string; kind: UnitDef["kind"]; mods: ModId[]; path: string }

export interface RoundPreview {
  count: number;
  /** Ballons der Runde, die stärksten zuerst. */
  typen: { id: string; anzahl: number; mods: ModId[] }[];
  immun: DamageType[];
  modifikatoren: ModId[];
  /** Größtes Luftschiff der Runde. */
  luftschiff: string | null;
  /** Boss-Modus: Stufe des Bosses, der in dieser Runde kommt (1–5). */
  boss: { id: string; stufe: number } | null;
}

export interface RoundPlan { round: number; duration: number; spawns: SpawnEntry[]; preview: RoundPreview }

export interface WaveContext { map: MapDef; mode: ModeDef }

const MODS: Record<string, ModId> = { c: "camo", r: "regrow", f: "fortified" };
const KURZ: Record<ModId, string> = { camo: "c", regrow: "r", fortified: "f" };
const modListe = (s: string | undefined): ModId[] => (s ? [...s].map((x) => MODS[x]) : []);
const mit = (s: string | undefined, x: string): string => ((s ?? "").includes(x) ? s! : (s ?? "") + x);

/** Runden, in denen der Boss auftaucht, für die Stufen 1 bis 5. */
export const BOSS_RUNDEN = [40, 60, 80, 100, 120];
/** So viele Runden bleiben, um eine Stufe zu besiegen. */
export const BOSS_FRIST = 20;
/** Stufe des Bosses, der in Runde r kommt (0: keiner). */
export const bossStufe = (mode: ModeDef, r: number): number => (mode.boss ? BOSS_RUNDEN.indexOf(r) + 1 : 0);

export function spawnPaths(map: MapDef): string[] { return spawnPathIds(map); }

/** Gruppen einer Runde: aus der Liste, nach Runde 140 aus den Runden 101–140 mit wachsender Anzahl. */
export function rundenGruppen(c: Content, mode: ModeDef, r: number): Gruppe[] {
  const L = mode.alternativ ? R.alternativ : R.normal;
  let g = r <= FESTE_RUNDEN ? L[r - 1] : mehr(L[100 + ((r - FESTE_RUNDEN - 1) % 40)], 1.25 + 0.25 * Math.floor((r - FESTE_RUNDEN - 1) / 40));
  if (mode.boss) g = bossRunde(c, mode, r, g);
  return g;
}
const mehr = (g: Gruppe[], f: number): Gruppe[] => g.map(([id, n, a, b, m]) => { const k = n === 1 ? 1 : Math.min(220, Math.round(n * f)); return m ? [id, k, a, b, m] : [id, k, a, b]; });

/** Boss-Modus: Kommt der Boss, ersetzt sein Inhalt das große Luftschiff der Runde. Dreadbloon macht aus allen Runden härtere. */
function bossRunde(c: Content, mode: ModeDef, r: number, g: Gruppe[]): Gruppe[] {
  if (bossStufe(mode, r)) {
    g = g.flatMap((x): Gruppe[] => {
      const def = c.units.get(x[0])!;
      if (def.kind !== "luftschiff" || x[1] !== 1) return [x];
      return def.kinder.map((k): Gruppe => { const m = kindZusaetze(def, modListe(x[4]), c.units.get(k.id)!, k).map((y) => KURZ[y]).join(""); return m ? [k.id, k.anzahl, 4, 12, m] : [k.id, k.anzahl, 4, 12]; });
    });
  }
  if (mode.boss!.id !== "dreadbloon") return g;
  return g.map(([id, n, a, b, m]): Gruppe => {
    if (id === "zebra") id = "blei"; else if (id === "regenbogen") id = "keramik";
    if (id === "blei" || id === "keramik" || (id === "moab" && r >= 70)) m = mit(m, "f");
    return m ? [id, n, a, b, m] : [id, n, a, b];
  });
}

export function generateRound(c: Content, ctx: WaveContext, r: number): RoundPlan {
  const wege = spawnPaths(ctx.map), spawns: SpawnEntry[] = [];
  const gruppen = rundenGruppen(c, ctx.mode, r);
  for (const [id, n, a, b, m] of gruppen) {
    const def = c.units.get(id)!, mods = modListe(m);
    for (let i = 0; i < n; i++) spawns.push({ t: n > 1 ? a + ((b - a) * i) / (n - 1) : a, unit: id, kind: def.kind, mods, path: "" });
  }
  spawns.sort((x, y) => x.t - y.t);
  // Karten mit mehreren Eingängen: reihum, jede Runde beginnt am nächsten
  spawns.forEach((s, i) => { s.path = wege[(r + i) % wege.length]; });
  const stufe = bossStufe(ctx.mode, r);
  if (stufe) spawns.unshift({ t: 0, unit: ctx.mode.boss!.id, kind: "boss", mods: [], path: wege[0] });
  return { round: r, duration: spawns.length ? spawns[spawns.length - 1].t : 0, spawns, preview: vorschau(c, ctx.mode, gruppen, stufe) };
}

function vorschau(c: Content, mode: ModeDef, gruppen: Gruppe[], stufe: number): RoundPreview {
  const je = new Map<string, { id: string; anzahl: number; mods: ModId[] }>(), immun = new Set<DamageType>(), modi = new Set<ModId>();
  let count = 0, gross: UnitDef | null = null;
  for (const [id, n, , , m] of gruppen) {
    const key = id + (m ?? ""), def = c.units.get(id)!, alt = je.get(key);
    if (alt) alt.anzahl += n; else je.set(key, { id, anzahl: n, mods: modListe(m) });
    count += n;
    for (const x of def.immun) immun.add(x);
    for (const x of modListe(m)) modi.add(x);
    if (def.camo) modi.add("camo");
    if (def.kind === "luftschiff" && (!gross || def.nummer > gross.nummer)) gross = def;
  }
  const typen = [...je.values()].sort((a, b) => c.unitIndex.get(b.id)! - c.unitIndex.get(a.id)! || b.mods.length - a.mods.length);
  return { count: count + (stufe ? 1 : 0), typen, immun: [...immun], modifikatoren: [...modi], luftschiff: gross ? gross.id : null, boss: stufe ? { id: mode.boss!.id, stufe } : null };
}

/** In dieser Runde gibt es diesen Ballon zum ersten Mal. */
export function neuInRunde(c: Content, mode: ModeDef, r: number): string[] {
  const jetzt = new Set(rundenGruppen(c, mode, r).map((g) => g[0]));
  for (let q = 1; q < r && jetzt.size; q++) for (const g of rundenGruppen(c, mode, q)) jetzt.delete(g[0]);
  return [...jetzt];
}

// ---------- Goldener Ballon ----------

export interface GoldWerte { huelle: number; camo: boolean; fort: boolean; immun: DamageType[] }
const GOLD: { huelle: number; camo?: boolean; fort?: boolean; wie: string[] }[] = [
  { huelle: 8, wie: [] },
  { huelle: 10, camo: true, wie: [] },
  { huelle: 12, wie: ["blei"] },
  { huelle: 14, camo: true, wie: ["blei"] },
  { huelle: 21, camo: true, fort: true, wie: ["blei"] },
  { huelle: 23, camo: true, fort: true, wie: ["blei", "lila"] },
  { huelle: 25, camo: true, fort: true, wie: ["blei", "lila", "zebra"] },
  { huelle: 27, camo: true, fort: true, wie: ["blei", "lila", "zebra"] },
];
/** Eigenschaften des goldenen Ballons in Runde r: je zehn Runden ein stärkerer. */
export function goldWerte(c: Content, r: number): GoldWerte {
  const g = GOLD[Math.max(0, Math.min(GOLD.length - 1, Math.floor((r - 21) / 10)))];
  return { huelle: g.huelle, camo: !!g.camo, fort: !!g.fort, immun: [...new Set(g.wie.flatMap((id) => c.units.get(id)!.immun))] };
}
/** Kommt in Runde r der goldene Ballon? Ab Runde 21 einmal in zehn Runden, die genaue Runde ist jedes Mal anders. */
export function goldRunde(mode: ModeDef, mapId: string, seed: number, r: number): boolean {
  if (r < 21 || mode.keineHilfen || mode.sandkasten || mode.boss || r > (mode.freiAb ?? mode.runden)) return false;
  const block = Math.floor((r - 21) / 10);
  return r === 21 + block * 10 + new Rng(hashSeed(mapId, mode.id, seed, "gold", block)).int(0, 9);
}

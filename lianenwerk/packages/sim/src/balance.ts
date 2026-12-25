// Formeln aus Kapitel 5 und 8: Gefahrenwert (GP), Budget, Kerne, Preise.
import type { Content } from "./content";
import type { EnemyDef, ModeDef, MapDifficultyDef, PathId, TowerDef } from "./types";

export type ModId = "getarnt" | "regenerierend" | "gedaempft" | "elite";

/** round5: auf ein Vielfaches von 5 runden (Preise). */
export const round5 = (x: number): number => Math.max(5, Math.round(x / 5) * 5);

const gpCache = new WeakMap<Content, Map<string, number>>();

/** GP eines Rostling-Typs inklusive Kinder und Typ-Aufschlägen (ohne Modifikatoren). */
export function gpOfType(c: Content, id: string): number {
  let cache = gpCache.get(c);
  if (!cache) { cache = new Map(); gpCache.set(c, cache); }
  const hit = cache.get(id);
  if (hit !== undefined) return hit;
  const e = c.enemy.get(id);
  if (!e) throw new Error("Unbekannter Ballon " + id);
  const g = c.balance.gp;
  let v = e.huelleHp * (1 + g.tempoGewicht * (e.tempo - 1));
  for (const k of e.kinder) v += k.anzahl * gpOfType(c, k.id);
  let mult = 1;
  for (let i = 0; i < e.immun.length; i++) mult *= 1 + g.immunitaet;
  for (let i = 0; i < e.resistent.length; i++) mult *= 1 + g.resistenz;
  if (e.fliegend) mult *= 1 + g.fliegend;
  if (e.aura) mult *= 1 + g.aura;
  v *= mult;
  cache.set(id, v);
  return v;
}

/** Multiplikator der Modifikatoren auf den GP. */
export function modGpFactor(c: Content, mods: readonly ModId[]): number {
  let m = 1;
  for (const id of mods) {
    const d = c.modifiers.find((x) => x.id === id);
    if (d) m *= 1 + d.gpAufschlag;
  }
  return m;
}

/** GP einer Einheit (Typ + Modifikatoren). */
export function gpOfUnit(c: Content, id: string, mods: readonly ModId[] = []): number {
  return gpOfType(c, id) * modGpFactor(c, mods);
}

/** GP allein der äußeren Hülle (für die Kerne-Auszahlung). */
export function gpOwnHull(c: Content, id: string): number {
  const e = c.enemy.get(id);
  if (!e) {
    // Wächter und Bosse: nur die eigene Hülle zählt, Kinder separat.
    const g = c.guardians.find((x) => x.id === id) || c.bosses.find((x) => x.id === id);
    if (!g) return 1;
    return g.huelleHp * (1 + c.balance.gp.tempoGewicht * (g.tempo - 1));
  }
  let kids = 0;
  for (const k of e.kinder) kids += k.anzahl * gpOfType(c, k.id);
  return Math.max(0.1, gpOfType(c, id) - kids);
}

/** Kerne für eine zerstörte Hülle (5.4). */
export function kerneForHull(c: Content, id: string, mods: readonly ModId[], mode: ModeDef): number {
  return Math.max(1, Math.round(gpOwnHull(c, id) * modGpFactor(c, mods) * c.balance.kerneProGp * mode.kerneFaktor));
}

/** Faktor auf alle Einnahmen, die nicht vom Platzen kommen (Plantagen, Handel, Schrott …). */
export const geldFaktor = (mode: ModeDef): number => mode.kerneFaktor * (mode.extraFaktor ?? 1);

/** Hülle eines Typs auf einer Karte: Elite +1 (Rostlinge), Wächter und Bosse × Boss-Faktor der Kartenschwierigkeit. Im freien Spiel wächst sie mit jeder Runde. */
export function hullHpOf(def: { kind: string; huelleHp: number }, mapDiff: MapDifficultyDef, elite = false, frei?: { gross: number; klein: number }): number {
  if (def.kind === "rostling") return Math.round((def.huelleHp + (elite ? 1 : 0)) * (frei?.klein ?? 1));
  return Math.max(1, Math.round(def.huelleHp * mapDiff.bossHpFaktor * (frei?.gross ?? 1)));
}

/** Summe aller Hüllen-HP eines Typs inklusive Kinder (für Durchbruch und Zielmodus „Stärkster“). */
export function totalHpOfType(c: Content, id: string, elite = false): number {
  const e = c.enemy.get(id);
  if (!e) {
    const g = c.guardians.find((x) => x.id === id) || c.bosses.find((x) => x.id === id);
    if (!g) return 1;
    let t = g.huelleHp;
    for (const k of g.kinder) t += k.anzahl * totalHpOfType(c, k.id, elite);
    return t;
  }
  let t = e.huelleHp + (elite ? 1 : 0);
  for (const k of e.kinder) t += k.anzahl * totalHpOfType(c, k.id, elite);
  return t;
}

/** Budget einer Runde (8.1). */
export function roundBudget(c: Content, r: number, mode: ModeDef, mapDiff: MapDifficultyDef, players = 1): number {
  const b = c.balance.budget;
  const base = b.basis + b.linear * r + b.faktor * Math.pow(r, b.exponent);
  const coop = 1 + c.balance.koopFaktorProSpieler * (players - 1);
  // Kartenschwierigkeit wächst über die ersten Runden auf ihren vollen Wert: harte Karten werden mit der Zeit
  // härter, der Einstieg bleibt mit den Start-Kernen spielbar.
  const ramp = b.schwierigkeitAnlauf > 0 ? Math.min(1, r / b.schwierigkeitAnlauf) : 1;
  return base * (1 + (mapDiff.budgetFaktor - 1) * ramp) * mode.budgetFaktor * coop;
}

/** Grundpreis eines Turms im Modus. */
export function towerPrice(t: TowerDef, mode: ModeDef): number {
  return round5(t.kosten * mode.kostenFaktor);
}

/** Preis eines Upgrades (5.6). stufe = 1..5 */
export function upgradePrice(c: Content, t: TowerDef, path: PathId, stufe: number, mode: ModeDef): number {
  return round5((t.upgradeKostenBasis ?? t.kosten) * c.balance.tierFaktor[stufe - 1] * t.pfadFaktor[path] * mode.kostenFaktor);
}

/** Verkaufserlös aus investierten Kernen. */
export function sellValue(invested: number, mode: ModeDef): number {
  return Math.floor(invested * mode.verkauf);
}

/** 5/2/0-Regel: Darf `path` um eine Stufe steigen? */
export function canUpgradePath(levels: Record<PathId, number>, path: PathId): { ok: boolean; grund?: "max" | "gesperrt" } {
  const next = { ...levels, [path]: levels[path] + 1 };
  if (next[path] > 5) return { ok: false, grund: "max" };
  const used = (["A", "B", "C"] as PathId[]).filter((p) => next[p] > 0).length;
  const over2 = (["A", "B", "C"] as PathId[]).filter((p) => next[p] > 2).length;
  if (used > 2 || over2 > 1) return { ok: false, grund: "gesperrt" };
  return { ok: true };
}

/** Typ-Gewicht im Pool (8.3). */
export function poolWeight(c: Content, e: EnemyDef, r: number): number {
  if (r < e.abRunde) return 0;
  const b = c.balance;
  let w = e.basisgewicht * Math.min(1, (r - e.abRunde + 1) / b.einblendRunden);
  if (r > e.abRunde + b.altTypNachRunden) w *= b.altTypFaktor;
  return w;
}

/** Wahrscheinlichkeit eines Modifikators in Runde r (7.7). */
export function modifierChance(c: Content, id: ModId, r: number): number {
  const d = c.modifiers.find((x) => x.id === id);
  if (!d) return 0;
  return Math.min(d.max, Math.max(0, (r - d.abRunde) * d.proRunde));
}

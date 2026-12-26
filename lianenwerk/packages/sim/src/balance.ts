// Formeln: Hülle, Stärke und Bananen der Ballons je Runde, Preise der Türme.
import type { Content, UnitDef } from "./content";
import type { ChildRef, ModeDef, ModId, PathId, TowerDef } from "./types";

export type { ModId } from "./types";

/** round5: auf ein Vielfaches von 5 runden (Preise). */
export const round5 = (x: number): number => Math.max(5, Math.round(x / 5) * 5);

// ---------- Ballons ab Runde 81 ----------

/** Ab dieser Runde: Super-Keramik, Luftschiffe werden zäher, normale Ballons setzen nur noch ein Kind frei. */
export const AB_SUPER = 81;

/** Leben der Luftschiffe in Runde r: +2 % je Runde bis 100, +5 % bis 124, +15 % bis 150, danach immer steiler. */
export function luftschiffStaerke(r: number): number {
  if (r < AB_SUPER) return 1;
  if (r <= 100) return (r - 30) / 50;
  if (r <= 124) return (r - 72) / 20;
  if (r <= 150) return (3 * r - 320) / 20;
  if (r <= 250) return (7 * r - 920) / 20;
  if (r <= 300) return r - 208.5;
  if (r <= 400) return (3 * r - 717) / 2;
  if (r <= 500) return (5 * r - 1517) / 2;
  return 5 * r - 2008.5;
}

/** Tempo aller Ballons in Runde r: +2 % je Runde ab 81, mit Sprüngen bei 101, 151, 201 und 252. */
export function tempoStaerke(r: number): number {
  if (r < AB_SUPER) return 1;
  if (r <= 100) return 1 + (r - 80) * 0.02;
  if (r <= 150) return 1.6 + (r - 101) * 0.02;
  if (r <= 200) return 3 + (r - 151) * 0.02;
  if (r <= 251) return 4.5 + (r - 201) * 0.02;
  return 6 + (r - 252) * 0.02;
}

/** Äußere Hülle eines Ballons in Runde r. */
export function huelleVon(def: UnitDef, fort: boolean, r: number, luftschiffFaktor = 1): number {
  const s = r >= AB_SUPER ? def.super : null;
  const hp = s ? (fort ? s.fortHp : s.huelleHp) : fort && def.fortHp ? def.fortHp : def.huelleHp;
  return def.kind === "luftschiff" ? Math.max(1, Math.round(hp * luftschiffStaerke(r) * luftschiffFaktor)) : hp;
}

/** Was beim Platzen frei wird. Ab Runde 81 setzt ein normaler Ballon nur noch ein Kind frei. */
export function kinderVon(def: UnitDef, r: number): readonly ChildRef[] {
  if (r < AB_SUPER || def.kind !== "ballon" || def.sonder || !def.kinder.length) return def.kinder;
  let k = einKind.get(def);
  if (!k) einKind.set(def, (k = [{ ...def.kinder[0], anzahl: 1 }]));
  return k;
}
const einKind = new WeakMap<UnitDef, ChildRef[]>();

/** Zusätze eines Kindes: Camo und Regrow gehen von Ballon zu Ballon weiter, Fortified an alles, was es verstärkt gibt. */
export function kindZusaetze(eltern: UnitDef, mods: readonly ModId[], kind: UnitDef, k: ChildRef): ModId[] {
  const out: ModId[] = [];
  if (eltern.kind === "ballon") { if (mods.includes("camo")) out.push("camo"); if (mods.includes("regrow")) out.push("regrow"); }
  for (const m of k.mods ?? []) if (!out.includes(m)) out.push(m);
  if (mods.includes("fortified") && kind.fortHp && !out.includes("fortified")) out.push("fortified");
  return out;
}

/** Stärke (RBE): alle Hüllen eines Ballons samt Kindern. So viele Leben kostet er, wenn er durchkommt. */
export function staerkeVon(c: Content, id: string, mods: readonly ModId[], r: number, luftschiffFaktor = 1): number {
  const def = c.units.get(id)!;
  let n = huelleVon(def, mods.includes("fortified"), r, luftschiffFaktor);
  for (const k of kinderVon(def, r)) n += k.anzahl * staerkeVon(c, k.id, kindZusaetze(def, mods, c.units.get(k.id)!, k), r, luftschiffFaktor);
  return n;
}

// ---------- Bananen ----------

/** Bananen je geplatzter Hülle in Runde r. */
export function geldJeHuelle(c: Content, r: number): number {
  const L = c.balance.geldJeHuelle;
  for (const [bis, n] of L) if (r <= bis) return n;
  return L[L.length - 1][1];
}
/** Bananen für diese eine Hülle. */
export function bananenFuer(c: Content, def: UnitDef, r: number, mode: ModeDef): number {
  return (r >= AB_SUPER && def.super ? def.super.geld : 1) * geldJeHuelle(c, r) * mode.kerneFaktor;
}
/** Bananen für einen Ballon samt allen Kindern. */
export function bananenGesamt(c: Content, id: string, r: number, mode: ModeDef): number {
  const def = c.units.get(id)!;
  let n = bananenFuer(c, def, r, mode);
  for (const k of kinderVon(def, r)) n += k.anzahl * bananenGesamt(c, k.id, r, mode);
  return n;
}
/** Bonus am Ende einer Runde. */
export const rundenBonus = (c: Content, r: number, mode: ModeDef): number => Math.round((c.balance.rundenBonus.basis + c.balance.rundenBonus.linear * r) * mode.kerneFaktor * (mode.platzFaktor ?? 1));

/** Faktor auf alle Einnahmen, die nicht vom Platzen kommen (Plantagen, Handel, Schrott …). */
export const geldFaktor = (mode: ModeDef): number => mode.kerneFaktor * (mode.extraFaktor ?? 1);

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

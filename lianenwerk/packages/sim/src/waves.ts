// Wellen-Generator (Kapitel 8). Deterministisch: gleicher Seed => gleiche Runde.
import { gpOfUnit, modifierChance, poolWeight, roundBudget, type ModId } from "./balance";
import type { Content } from "./content";
import { Rng, hashSeed } from "./rng";
import { spawnPathIds } from "./map";
import type { DamageType, EnemyDef, MapDef, MapDifficultyDef, ModeDef } from "./types";

export interface SpawnEntry {
  t: number;
  unit: string;
  kind: "rostling" | "waechter" | "boss";
  mods: ModId[];
  path: string;
}

export type FamilyId = "flieger" | "getarnt" | "immun" | "unterstuetzer" | "schwer" | "neu";

export const FAMILY_NAME: Record<FamilyId, string> = {
  flieger: "Flieger",
  getarnt: "Getarnte",
  immun: "Immune",
  unterstuetzer: "Unterstützer",
  schwer: "Schwergewichte",
  neu: "Schwarm",
};

export interface RoundPreview {
  count: number;
  typen: { id: string; anzahl: number }[];
  flieger: boolean;
  getarnt: boolean;
  immun: DamageType[];
  modifikatoren: ModId[];
  waechter: string | null;
  boss: string | null;
  spezial: FamilyId | null;
}

export interface RoundPlan {
  round: number;
  budget: number;
  duration: number;
  spawns: SpawnEntry[];
  preview: RoundPreview;
}

export interface WaveContext {
  map: MapDef;
  mode: ModeDef;
  mapDiff: MapDifficultyDef;
  players: number;
  runSeed: number;
}

const MOD_ORDER: ModId[] = ["getarnt", "regenerierend", "gedaempft", "elite"];

export function guardianForRound(mode: ModeDef, r: number): number {
  const i = mode.waechter.indexOf(r);
  return i < 0 ? 0 : Math.min(4, Math.floor((r + 10) / 20));
}

export function bossForRound(mode: ModeDef, r: number): number {
  if (r === mode.runden) return mode.letzterBoss;
  const i = mode.bosse.indexOf(r);
  return i < 0 ? 0 : Math.min(4, Math.floor(r / 20));
}

export function isSpecialRound(c: Content, mode: ModeDef, r: number): boolean {
  return r % c.balance.spezialrunde.alle === 0 && !guardianForRound(mode, r) && !bossForRound(mode, r);
}

function familyMembers(c: Content, fam: FamilyId, r: number): EnemyDef[] {
  const pool = c.enemies.filter((e) => poolWeight(c, e, r) > 0);
  switch (fam) {
    case "flieger": return pool.filter((e) => e.fliegend);
    case "getarnt": return r >= (c.modifiers.find((m) => m.id === "getarnt")?.abRunde ?? 99) ? pool : [];
    case "immun": return pool.filter((e) => e.immun.length > 0 && !e.aura && e.huelleHp <= 3);
    case "unterstuetzer": return pool.filter((e) => !!e.aura || (e.faehigkeiten && e.faehigkeiten.length > 0 && e.huelleHp < 8));
    case "schwer": return pool.filter((e) => e.huelleHp >= 8);
    case "neu": {
      const newest = Math.max(...pool.map((e) => e.abRunde));
      return pool.filter((e) => e.abRunde === newest);
    }
  }
}

/** Alternative Runden: Arten und Eigenschaften kommen, als wäre die Partie schon weiter (Runde 10 wie sonst Runde 28). */
export const wirksameRunde = (mode: ModeDef, r: number): number => (mode.vorsprung ? r + Math.min(mode.vorsprung, Math.round(r * 1.8)) : r);

/** Welche Familie hat die Spezialrunde r? (rotierend, nur verfügbare Familien) */
export function specialFamily(c: Content, mode: ModeDef, r: number): FamilyId {
  const fams = c.balance.spezialrunde.familien as FamilyId[];
  let k = 0;
  let last: FamilyId = "neu";
  for (let q = c.balance.spezialrunde.alle; q <= r; q += c.balance.spezialrunde.alle) {
    if (!isSpecialRound(c, mode, q)) continue;
    let chosen: FamilyId = "neu";
    for (let i = 0; i < fams.length; i++) {
      const f = fams[(k + i) % fams.length];
      if (familyMembers(c, f, wirksameRunde(mode, q)).length > 0) { chosen = f; k = (k + i + 1) % fams.length; break; }
    }
    last = chosen;
  }
  return last;
}

export function spawnDuration(c: Content, r: number): number {
  const s = c.balance.spawnDauer;
  return Math.min(s.max, Math.max(s.basis, s.basis + s.proRunde * r));
}

export function spawnPaths(map: MapDef): string[] {
  return spawnPathIds(map);
}

interface Unit { id: string; mods: ModId[]; gp: number }

export function generateRound(c: Content, ctx: WaveContext, r: number): RoundPlan {
  const rng = new Rng(hashSeed(ctx.map.id, ctx.mode.id, ctx.runSeed, r));
  const b = c.balance;
  const guardian = guardianForRound(ctx.mode, r);
  const boss = bossForRound(ctx.mode, r);
  // Runde, nach der sich Arten und Eigenschaften richten: in zufälligen Runden bis zu 14 weiter
  const zufall = !!ctx.mode.zufall, q = wirksameRunde(ctx.mode, r) + (zufall ? rng.int(0, Math.min(14, r)) : 0);
  const special = !isSpecialRound(c, ctx.mode, r) ? null : zufall ? rng.pick((b.spezialrunde.familien as FamilyId[]).concat("neu").filter((f) => familyMembers(c, f, q).length > 0)) : specialFamily(c, ctx.mode, r);
  const isLast = r === ctx.mode.runden;

  let budget = roundBudget(c, r, ctx.mode, ctx.mapDiff, ctx.players);
  if (boss || guardian) budget *= isLast ? 1 : b.bossRunde.budgetAnteil;
  else if (special) budget *= b.spezialrunde.budgetFaktor;

  if (zufall && !boss && !guardian) budget *= rng.range(0.75, 1.3);

  const pool = c.enemies.filter((e) => poolWeight(c, e, q) > 0);
  const groupCount = Math.min(b.gruppen.max, Math.max(b.gruppen.min, 2 + Math.floor(r / b.gruppen.rundenProGruppe)));

  // Budget auf Gruppen verteilen
  const raw: number[] = [];
  for (let i = 0; i < groupCount; i++) raw.push(rng.range(b.gruppen.anteilMin, b.gruppen.anteilMax));
  const sum = raw.reduce((a, x) => a + x, 0);
  const shares = raw.map((x) => x / sum);

  // Spezialrunde: 70 % des Budgets in Familiengruppen
  let famGroups = 0;
  let famPool: EnemyDef[] = [];
  let forceCamo = false;
  if (special) {
    famGroups = Math.max(1, Math.round(groupCount * b.spezialrunde.anteil));
    if (special === "getarnt") { famPool = pool; forceCamo = true; }
    else if (special === "immun") {
      const members = familyMembers(c, "immun", q);
      const art = rng.pick(members.flatMap((e) => e.immun));
      famPool = members.filter((e) => e.immun.includes(art));
    } else famPool = familyMembers(c, special, q);
    const famShare = b.spezialrunde.anteil / famGroups;
    const restShare = (1 - b.spezialrunde.anteil) / Math.max(1, groupCount - famGroups);
    for (let i = 0; i < groupCount; i++) shares[i] = i < famGroups ? famShare : restShare;
    if (famGroups >= groupCount) for (let i = 0; i < groupCount; i++) shares[i] = 1 / groupCount;
  }

  const paths = spawnPaths(ctx.map);
  let pathCursor = rng.int(0, paths.length - 1);
  const nextPath = () => paths[pathCursor++ % paths.length];

  const rollMods = (forced: ModId[]): ModId[] => {
    const mods: ModId[] = [...forced];
    for (const m of MOD_ORDER) {
      if (mods.length >= 2) break;
      if (mods.includes(m)) continue;
      if (rng.chance(modifierChance(c, m, q))) mods.push(m);
    }
    return mods;
  };

  const spawns: SpawnEntry[] = [];
  let t = 0;
  // Gruppen in gemischter Reihenfolge, Familiengruppen verteilt
  const order = shares.map((s, i) => ({ s, fam: i < famGroups }));
  for (let i = order.length - 1; i > 0; i--) { const j = rng.int(0, i); [order[i], order[j]] = [order[j], order[i]]; }

  for (const g of order) {
    const gBudget = budget * g.s;
    const gPool = g.fam && famPool.length ? famPool : pool;
    const forced: ModId[] = g.fam && forceCamo ? ["getarnt"] : [];
    const kind = rng.weighted(b.gruppenarten, (k) => k.gewicht)!;
    const cap = Math.max(b.gruppen.maxTypAnteil * gBudget, Math.min(...gPool.map((e) => gpOfUnit(c, e.id))));
    const allowed = gPool.filter((e) => gpOfUnit(c, e.id) <= cap + 1e-9);
    const list = allowed.length ? allowed : [gPool.reduce((a, e) => (gpOfUnit(c, e.id) < gpOfUnit(c, a.id) ? e : a))];
    const units: Unit[] = [];
    let left = gBudget;
    const add = (e: EnemyDef) => {
      const mods = rollMods(forced);
      const gp = gpOfUnit(c, e.id, mods);
      units.push({ id: e.id, mods, gp });
      left -= gp;
    };
    if (kind.id === "strom" || kind.id === "stoss") {
      const e = rng.weighted(list, (x) => poolWeight(c, x, q))!;
      do add(e); while (left > gpOfUnit(c, e.id) * 0.5);
    } else if (kind.id === "truppe") {
      while (left > 0) {
        const fit = list.filter((x) => gpOfUnit(c, x.id) <= left * 1.25);
        const pickFrom = fit.length ? fit : [list.reduce((a, e) => (gpOfUnit(c, e.id) < gpOfUnit(c, a.id) ? e : a))];
        add(rng.weighted(pickFrom, (x) => poolWeight(c, x, q) * gpOfUnit(c, x.id))!);
        if (!fit.length) break;
      }
    } else {
      while (left > 0) {
        const fit = list.filter((x) => gpOfUnit(c, x.id) <= left * 1.25);
        if (!fit.length) { if (!units.length) add(list[0]); break; }
        add(rng.weighted(fit, (x) => poolWeight(c, x, q))!);
      }
    }

    // Budgettreue: Überschuss abbauen, Lücken mit dem günstigsten Typ füllen
    const tol = 0.03 * gBudget;
    while (left < -tol && units.length > 1) {
      let bi = -1, bd = Infinity;
      for (let i = 0; i < units.length; i++) {
        const d = Math.abs(-left - units[i].gp);
        if (units[i].gp <= -left + tol && d < bd) { bd = d; bi = i; }
      }
      if (bi < 0) break;
      left += units[bi].gp;
      units.splice(bi, 1);
    }
    const cheapest = pool.reduce((a, e) => (gpOfUnit(c, e.id) < gpOfUnit(c, a.id) ? e : a));
    while (left > tol && gpOfUnit(c, cheapest.id) <= left + tol) {
      const mods = rollMods(forced);
      const gp = gpOfUnit(c, cheapest.id, mods);
      units.push({ id: cheapest.id, mods, gp });
      left -= gp;
    }

    // Zeiten
    if (kind.id === "stoss") {
      const block = rng.int(kind.block![0], kind.block![1]);
      for (let i = 0; i < units.length; i++) {
        if (i > 0 && i % block === 0) t += rng.range(1.2, 2.0);
        const p = i % block === 0 ? nextPath() : spawns[spawns.length - 1].path;
        spawns.push({ t: t + (i % block) * (kind.versatz ?? 0.12), unit: units[i].id, kind: "rostling", mods: units[i].mods, path: p });
      }
      t += (Math.min(units.length, block) - 1) * (kind.versatz ?? 0.12);
    } else {
      const [a, z] = kind.abstand!;
      const fixed = kind.id === "strom" ? rng.range(a, z) : 0;
      for (let i = 0; i < units.length; i++) {
        if (i > 0) t += kind.id === "strom" ? fixed : rng.range(a, z);
        spawns.push({ t, unit: units[i].id, kind: "rostling", mods: units[i].mods, path: nextPath() });
      }
    }
    t += rng.range(b.gruppenPause[0], b.gruppenPause[1]);
  }

  // Auf Spawn-Dauer strecken oder stauchen (in Grenzen)
  const duration = spawnDuration(c, r);
  const natural = Math.max(0.001, spawns.length ? spawns[spawns.length - 1].t : 0);
  const scale = Math.min(2.5, Math.max(0.35, duration / natural));
  for (const s of spawns) s.t *= scale;

  if (guardian) {
    const g = c.guardians.find((x) => x.nummer === guardian)!;
    spawns.push({ t: duration * b.bossRunde.start, unit: g.id, kind: "waechter", mods: [], path: paths[0] });
  }
  if (boss) {
    const bd = c.bosses.find((x) => x.nummer === boss)!;
    spawns.push({ t: duration * b.bossRunde.start, unit: bd.id, kind: "boss", mods: [], path: paths[0] });
    if (isLast) for (const nr of ctx.mode.finale ?? []) spawns.push({ t: duration * (b.bossRunde.start + 0.2), unit: c.bosses.find((x) => x.nummer === nr)!.id, kind: "boss", mods: [], path: paths[paths.length - 1] });
  }
  if (ctx.mode.umgekehrt) { const ende = Math.max(0, ...spawns.map((s) => s.t)); for (const s of spawns) s.t = ende - s.t; }
  spawns.sort((x, y) => x.t - y.t);

  // Vorschau aus der echten Runde
  const counts = new Map<string, number>();
  const immun = new Set<DamageType>();
  const modsSeen = new Set<ModId>();
  let flieger = false, getarnt = false;
  for (const s of spawns) {
    counts.set(s.unit, (counts.get(s.unit) || 0) + 1);
    const e = c.enemy.get(s.unit);
    if (e) { e.immun.forEach((x) => immun.add(x)); if (e.fliegend) flieger = true; }
    s.mods.forEach((m) => modsSeen.add(m));
    if (s.mods.includes("getarnt")) getarnt = true;
  }
  return {
    round: r,
    budget,
    duration: spawns.length ? spawns[spawns.length - 1].t : 0,
    spawns,
    preview: {
      count: spawns.length,
      typen: [...counts.entries()].map(([id, anzahl]) => ({ id, anzahl })).sort((a, z) => z.anzahl - a.anzahl),
      flieger,
      getarnt,
      immun: [...immun],
      modifikatoren: [...modsSeen],
      waechter: guardian ? c.guardians.find((x) => x.nummer === guardian)!.id : null,
      boss: boss ? c.bosses.find((x) => x.nummer === boss)!.id : null,
      spezial: special,
    },
  };
}

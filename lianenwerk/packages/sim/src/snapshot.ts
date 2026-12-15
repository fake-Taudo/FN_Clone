// Kompakte Zustandsbilder für das Rendering (Solo-Worker) und das Netz (Koop).
import { sellValue, upgradePrice, canUpgradePath } from "./balance";
import type { Game, GameEvent, Phase } from "./game";
import type { TargetMode } from "./entities";
import type { PathId } from "./types";
import type { RoundPreview } from "./waves";

export const EN_STRIDE = 8; // id, unit, x, y, dir, flags, hpFrac, speed
export const PR_STRIDE = 6; // id, kind, x, y, angle, speed (Zellen/s)
export const TW_STRIDE = 5; // id, aim, ticksSinceShot, abilityCd, abilityT

export const EF = {
  flying: 1, hidden: 2, regen: 4, damped: 8, elite: 16, marked: 32, slowed: 64, frozen: 128,
  burning: 256, acid: 512, rooted: 1024, hacked: 2048, sticky: 4096, weak: 8192, flash: 16384, shield: 32768, camo: 65536,
} as const;

export interface TowerView {
  id: number;
  typ: string;
  x: number;
  y: number;
  r: number;
  owner: string;
  levels: Record<PathId, number>;
  target: TargetMode;
  invested: number;
  sell: number;
  range: number;
  minRange: number;
  detects: boolean;
  abilityUnlocked: boolean;
  abilityMax: number;
  counters: { schaden: number; huellen: number; kerne: number };
  next: Record<PathId, { price: number; ok: boolean; grund?: string } | null>;
}

export interface Hud {
  lives: number;
  maxLives: number;
  round: number;
  rounds: number;
  phase: Phase;
  players: { id: string; name: string; farbe: string; kerne: number }[];
  autoStart: boolean;
  autoStartT: number;
  roundProgress: number;
  preview: RoundPreview | null;
  nextPreview: RoundPreview | null;
  clearing: { id: string; t: number }[];
  removed: string[];
  enemies: number;
}

export interface Snapshot {
  tick: number;
  en: Float32Array;
  enN: number;
  pr: Float32Array;
  prN: number;
  tw: Float32Array;
  twN: number;
  ev: GameEvent[];
  hud: Hud;
  towers: TowerView[] | null;
  towerVersion: number;
}

export function towerViews(g: Game): TowerView[] {
  return g.towers.map((t) => {
    const next = {} as TowerView["next"];
    for (const p of ["A", "B", "C"] as PathId[]) {
      const can = canUpgradePath(t.levels, p);
      if (!can.ok && can.grund === "max") { next[p] = null; continue; }
      const stufe = t.levels[p] + 1;
      next[p] = stufe > 5 ? null : { price: upgradePrice(g.c, t.def, p, stufe, g.mode), ok: can.ok, grund: can.grund };
    }
    return {
      id: t.id, typ: t.def.id, x: t.x, y: t.y, r: t.r, owner: t.owner, levels: { ...t.levels }, target: t.target,
      invested: t.invested, sell: sellValue(t.invested, g.mode), range: t.range, minRange: t.stats.minReichweite,
      detects: t.detects, abilityUnlocked: t.abilityUnlocked,
      abilityMax: t.def.aktiv.abklingzeit * (t.mainPath === "B" ? 0.8 : 1),
      counters: { ...t.counters }, next,
    };
  });
}

let previewCache: { key: string; cur: RoundPreview | null; next: RoundPreview | null } = { key: "", cur: null, next: null };

export function makeHud(g: Game): Hud {
  const key = g.map.def.id + g.mode.id + g.runSeed + ":" + g.round;
  if (previewCache.key !== key) previewCache = { key, cur: g.previewFor(g.round), next: g.previewFor(g.round + 1) };
  const total = g.plan ? g.plan.spawns.length : 0;
  return {
    lives: g.lives,
    maxLives: g.maxLives,
    round: g.round,
    rounds: g.mode.runden,
    phase: g.phase,
    players: g.players.map((p) => ({ id: p.id, name: p.name, farbe: p.farbe, kerne: p.kerne })),
    autoStart: g.autoStart,
    autoStartT: g.autoStartT,
    roundProgress: g.phase === "kampf" && g.plan ? Math.min(1, g.roundTime / Math.max(1, g.plan.duration)) : 0,
    preview: previewCache.cur,
    nextPreview: previewCache.next,
    clearing: g.clearing.map((c) => ({ id: c.id, t: c.t })),
    removed: [...g.removed],
    enemies: g.enemies.length,
  };
}

export function makeSnapshot(g: Game, lastTowerVersion: number): Snapshot {
  const en = new Float32Array(Math.max(1, g.enemies.length) * EN_STRIDE);
  let n = 0;
  for (const e of g.enemies) {
    if (!e.alive) continue;
    let f = 0;
    if (e.flying) f |= EF.flying;
    if (e.hidden && e.revealT <= 0) f |= EF.hidden;
    if (e.camo) f |= EF.camo;
    if (e.regen) f |= EF.regen;
    if (e.damped) f |= EF.damped;
    if (e.elite) f |= EF.elite;
    if (e.markT > 0) f |= EF.marked;
    if (e.slowT > 0) f |= EF.slowed;
    if (e.freezeT > 0) f |= EF.frozen;
    if (e.burnT > 0) f |= EF.burning;
    if (e.acidStacks > 0) f |= EF.acid;
    if (e.rootT > 0) f |= EF.rooted;
    if (e.hackT > 0) f |= EF.hacked;
    if (e.stickyT > 0) f |= EF.sticky;
    if (e.weakT > 0) f |= EF.weak;
    if (e.hitFlash > 0) f |= EF.flash;
    if (e.shieldHits > 0) f |= EF.shield;
    const o = n * EN_STRIDE;
    en[o] = e.id;
    en[o + 1] = e.def.index;
    en[o + 2] = e.x;
    en[o + 3] = e.y;
    en[o + 4] = e.dir;
    en[o + 5] = f;
    en[o + 6] = e.hp / Math.max(1, e.def.huelleHp + (e.elite ? 1 : 0));
    en[o + 7] = g.speedOf(e);
    n++;
  }
  const pr = new Float32Array(Math.max(1, g.projectiles.length) * PR_STRIDE);
  let m = 0;
  for (const p of g.projectiles) {
    if (!p.alive) continue;
    const o = m * PR_STRIDE;
    pr[o] = p.id; pr[o + 1] = p.kind; pr[o + 2] = p.x; pr[o + 3] = p.y; pr[o + 4] = Math.atan2(p.vy, p.vx); pr[o + 5] = Math.hypot(p.vx, p.vy);
    m++;
  }
  const tw = new Float32Array(Math.max(1, g.towers.length) * TW_STRIDE);
  g.towers.forEach((t, i) => {
    const o = i * TW_STRIDE;
    tw[o] = t.id; tw[o + 1] = t.aim; tw[o + 2] = g.tickCount - t.lastShot; tw[o + 3] = t.abilityCd; tw[o + 4] = t.abilityT;
  });
  const ev = g.events;
  g.events = [];
  return {
    tick: g.tickCount,
    en, enN: n, pr, prN: m, tw, twN: g.towers.length,
    ev,
    hud: makeHud(g),
    towers: g.towerVersion !== lastTowerVersion ? towerViews(g) : null,
    towerVersion: g.towerVersion,
  };
}

// Laufzeit-Objekte. Alle werden über Pools wiederverwendet (keine Allokation im Tick).
import type { ModId } from "./balance";
import type { UnitDef } from "./content";
import type { TowerStats, Levels } from "./towerStats";
import type { DamageType, TowerDef } from "./types";

export type TargetMode = "erster" | "letzter" | "staerkster" | "naechster";
export const TARGET_MODES: TargetMode[] = ["erster", "letzter", "staerkster", "naechster"];
export const TARGET_NAME: Record<TargetMode, string> = { erster: "Erster", letzter: "Letzter", staerkster: "Stärkster", naechster: "Nächster" };

export class Enemy {
  id = 0;
  alive = false;
  def!: UnitDef;
  hp = 0;
  /** Summe der Hüllen-HP inklusive aller Kinder (für Durchbruch und „Stärkster“). */
  totalHp = 0;
  path = "";
  dist = 0;
  x = 0;
  y = 0;
  dir = 0;
  baseSpeed = 0;
  mods: ModId[] = [];
  camo = false;
  regen = false;
  damped = false;
  elite = false;
  // Status (Kapitel 6.6)
  slowPct = 0; slowT = 0;
  freezeT = 0; thawT = 0;
  burnT = 0; burnTick = 0; burnOwner = ""; burnTower = 0;
  acidT = [0, 0, 0]; acidOwner = ""; acidTower = 0; acidBonus = 0.1;
  rootT = 0; rootThaw = 0;
  hackT = 0;
  markT = 0; markBonus = 1;
  stickyT = 0; stickySlow = 0;
  weakT = 0; weakPct = 0.15;
  revealT = 0;
  camoAuraT = 0;
  shieldHits = 0; shieldT = 0;
  regenT = 0;
  immuneFxT = 0;
  dmgFrac = 0;
  hitFlash = 0;
  /** Weiche-Zähler: welcher Wegabschnitt als nächstes (Round-Robin) – wird global geführt. */
  spawnTick = 0;
  /** Boss-Daten */
  phase = 0;
  phaseLock = 0;
  extra: Record<string, number> = {};

  reset(): void {
    this.alive = false; this.hp = 0; this.totalHp = 0; this.dist = 0; this.mods = [];
    this.camo = this.regen = this.damped = this.elite = false;
    this.slowPct = this.slowT = this.freezeT = this.thawT = this.burnT = this.burnTick = 0;
    this.burnOwner = ""; this.burnTower = 0;
    this.acidT[0] = this.acidT[1] = this.acidT[2] = 0; this.acidOwner = ""; this.acidTower = 0; this.acidBonus = 0.1;
    this.rootT = this.rootThaw = this.hackT = this.markT = this.stickyT = this.stickySlow = this.weakT = 0;
    this.markBonus = 1; this.weakPct = 0.15;
    this.revealT = this.camoAuraT = this.shieldHits = this.shieldT = this.regenT = this.immuneFxT = this.dmgFrac = this.hitFlash = 0;
    this.phase = 0; this.phaseLock = 0; this.extra = {};
  }

  get flying(): boolean { return this.def.fliegend; }
  get acidStacks(): number { return (this.acidT[0] > 0 ? 1 : 0) + (this.acidT[1] > 0 ? 1 : 0) + (this.acidT[2] > 0 ? 1 : 0); }
  /** Ist der Rostling für gerichtete Angriffe getarnt? */
  get hidden(): boolean { return (this.camo || this.camoAuraT > 0) && this.hackT <= 0; }
}

export class Projectile {
  id = 0;
  alive = false;
  kind = 0; // Optik-Index
  x = 0; y = 0;
  vx = 0; vy = 0;
  speed = 0;
  life = 0;
  pierce = 0;
  damage = 0;
  art: DamageType = "stich";
  owner = "";
  tower = 0;
  hitAir = true;
  hitGround = true;
  ignoreDamped = false;
  crit = 0; critMult = 1;
  mark = 0; markNet = 0; markNetRadius = 0; markNetDur = 0;
  radius = 0.12;
  hits: number[] = [];

  reset(): void {
    this.alive = false; this.hits.length = 0; this.crit = 0; this.critMult = 1;
    this.mark = this.markNet = this.markNetRadius = this.markNetDur = 0; this.ignoreDamped = false;
  }
}

export interface TowerCounters { schaden: number; huellen: number; kerne: number }

export class Tower {
  id = 0;
  def!: TowerDef;
  x = 0;
  y = 0;
  r = 0.45;
  owner = "";
  levels: Levels = { A: 0, B: 0, C: 0 };
  invested = 0;
  target: TargetMode = "erster";
  stats!: TowerStats;
  cooldown = 0;
  salvoLeft = 0;
  salvoT = 0;
  salvoAngle = 0;
  aim = -Math.PI / 2;
  targetId = 0;
  abilityCd = 0;
  abilityT = 0;
  stunT = 0;
  /** Buffs von Unterstützern (werden bei jeder Turmänderung neu berechnet). */
  buffMarkBonus = 0;
  buffSeesMarked = false;
  buffDetect = false;
  buffRange = 0;
  buffRate = 1;
  counters: TowerCounters = { schaden: 0, huellen: 0, kerne: 0 };
  placedTick = 0;
  lastShot = -999;

  get abilityUnlocked(): boolean { return this.levels.A >= 4 || this.levels.B >= 4 || this.levels.C >= 4; }
  get mainPath(): "A" | "B" | "C" | null {
    if (this.levels.A > 2) return "A";
    if (this.levels.B > 2) return "B";
    if (this.levels.C > 2) return "C";
    return null;
  }
  get range(): number { return this.stats.reichweite + this.buffRange; }
  get detects(): boolean { return this.stats.erkennung || this.buffDetect; }
}

// Die Partie: Zustand, Befehle, fester Tick (1/60 s). Läuft im Worker (Solo) und auf dem Server (Koop).
import { kerneForHull, sellValue, towerPrice, upgradePrice, canUpgradePath, round5, type ModId } from "./balance";
import type { Content, UnitDef } from "./content";
import { Enemy, Projectile, Tower, TARGET_MODES, type TargetMode } from "./entities";
import { FOOTPRINT, MapRuntime, PLACE_TEXT, snap, type PlaceReason } from "./map";
import { Rng, hashSeed } from "./rng";
import { computeStats } from "./towerStats";
import type { DamageType, ModeDef, MapDifficultyDef, PathId } from "./types";
import { generateRound, type RoundPlan, type RoundPreview } from "./waves";

export const DT = 1 / 60;
export const TICKS_PER_SECOND = 60;

export interface PlayerInfo { id: string; name: string; farbe: string }
export interface PlayerState extends PlayerInfo {
  kerne: number;
  verdient: number;
  ausgegeben: number;
}

export type Phase = "bau" | "kampf" | "sieg" | "niederlage";

export type Command =
  | { c: "place"; p: string; tower: string; x: number; y: number }
  | { c: "upgrade"; p: string; id: number; path: PathId }
  | { c: "sell"; p: string; id: number }
  | { c: "target"; p: string; id: number; mode: TargetMode }
  | { c: "ability"; p: string; id: number; x?: number; y?: number }
  | { c: "clear"; p: string; obstacle: string }
  | { c: "start"; p: string }
  | { c: "auto"; p: string; on: boolean };

export type CommandResult = { ok: true; id?: number } | { ok: false; grund: string; text: string };

export type GameEvent =
  | { k: "spawn"; id: number; unit: string }
  | { k: "hit"; id: number; x: number; y: number; art: DamageType; amt: number; dx: number; dy: number }
  | { k: "pop"; id: number; unit: string; next: string | null; x: number; y: number; kerne: number; owner: string }
  | { k: "kill"; id: number; unit: string; x: number; y: number }
  | { k: "leak"; id: number; unit: string; leben: number }
  | { k: "immun"; id: number; x: number; y: number; art: DamageType }
  | { k: "shot"; tower: number; angle: number }
  | { k: "place"; tower: number; typ: string; x: number; y: number; owner: string }
  | { k: "upgrade"; tower: number; path: PathId; stufe: number }
  | { k: "sell"; tower: number; typ: string; x: number; y: number; kerne: number; owner: string }
  | { k: "ability"; tower: number; name: string }
  | { k: "clearStart"; obstacle: string }
  | { k: "cleared"; obstacle: string }
  | { k: "roundStart"; round: number }
  | { k: "roundEnd"; round: number }
  | { k: "sieg" }
  | { k: "niederlage" };

export interface GameOptions {
  mapId: string;
  modeId: string;
  runSeed: number;
  players: PlayerInfo[];
}

const GRID = 2; // Zellgröße des Raumrasters (2 × 2 Zellen)
const GX0 = -2, GY0 = -2, GCOLS = 18, GROWS = 11;

export class Game {
  readonly c: Content;
  readonly map: MapRuntime;
  readonly mode: ModeDef;
  readonly mapDiff: MapDifficultyDef;
  readonly runSeed: number;
  readonly players: PlayerState[];
  lives: number;
  readonly maxLives: number;
  round = 1;
  phase: Phase = "bau";
  plan: RoundPlan | null = null;
  private spawnIdx = 0;
  roundTime = 0;
  tickCount = 0;
  autoStart = false;
  autoStartT = 0;
  enemies: Enemy[] = [];
  projectiles: Projectile[] = [];
  towers: Tower[] = [];
  removed = new Set<string>();
  clearing: { id: string; t: number; owner: string }[] = [];
  events: GameEvent[] = [];
  /** Erhöht sich bei jeder Turmänderung (für Snapshots). */
  towerVersion = 0;
  private rng: Rng;
  private enemyPool: Enemy[] = [];
  private projPool: Projectile[] = [];
  private nextEnemyId = 1;
  private nextProjId = 1;
  private nextTowerId = 1;
  private gridStart = new Int32Array(GCOLS * GROWS + 1);
  private gridItems = new Int32Array(4096);
  private gridCell = new Int32Array(4096);
  private tmp = [0, 0, 0];
  private cand: Enemy[] = [];
  readonly stats = { huellen: 0, durchbrueche: 0, schaden: {} as Record<string, number>, getoetet: {} as Record<string, number>, lebenProRunde: [] as number[], kerneProRunde: [] as number[] };

  constructor(c: Content, o: GameOptions) {
    this.c = c;
    const mapDef = c.map.get(o.mapId);
    if (!mapDef) throw new Error("Unbekannte Karte " + o.mapId);
    this.map = new MapRuntime(mapDef);
    this.mode = c.mode.get(o.modeId)!;
    this.mapDiff = c.mapDifficulty.get(mapDef.schwierigkeit)!;
    this.runSeed = o.runSeed >>> 0;
    this.players = o.players.map((p) => ({ ...p, kerne: this.mode.startKerne, verdient: 0, ausgegeben: 0 }));
    this.lives = this.mode.leben;
    this.maxLives = this.mode.leben;
    this.rng = new Rng(hashSeed(mapDef.id, this.mode.id, this.runSeed, "kampf", 0));
  }

  // ---------------- Abfragen ----------------

  player(id: string): PlayerState | undefined { return this.players.find((p) => p.id === id); }

  previewFor(r: number): RoundPreview | null {
    if (r > this.mode.runden) return null;
    return generateRound(this.c, this.waveCtx(), r).preview;
  }

  private waveCtx() {
    return { map: this.map.def, mode: this.mode, mapDiff: this.mapDiff, players: this.players.length, runSeed: this.runSeed };
  }

  placementReason(towerId: string, x: number, y: number, player?: string): PlaceReason | null {
    const def = this.c.tower.get(towerId);
    if (!def) return "rand";
    const r = this.map.checkPlacement(def, x, y, this.towers, this.removed);
    if (r) return r;
    if (player) {
      const p = this.player(player);
      if (!p || p.kerne < towerPrice(def, this.mode)) return "kerne";
    }
    return null;
  }

  // ---------------- Befehle ----------------

  command(cmd: Command): CommandResult {
    const p = this.player(cmd.p);
    if (!p) return fail("spieler", "Unbekannter Spieler.");
    if (this.phase === "sieg" || this.phase === "niederlage") return fail("ende", "Die Partie ist vorbei.");
    switch (cmd.c) {
      case "place": {
        const def = this.c.tower.get(cmd.tower);
        if (!def) return fail("turm", "Diesen Turm gibt es nicht.");
        if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.y)) return fail("ort", "Ungültiger Ort.");
        const x = snap(cmd.x), y = snap(cmd.y);
        const price = towerPrice(def, this.mode);
        const reason = this.map.checkPlacement(def, x, y, this.towers, this.removed);
        if (reason) return fail(reason, PLACE_TEXT[reason]);
        if (p.kerne < price) return fail("kerne", `Noch ein paar Kerne fehlen: ${price - p.kerne} mehr, dann kann's losgehen.`);
        const t = new Tower();
        t.id = this.nextTowerId++;
        t.def = def;
        t.x = x; t.y = y;
        t.r = FOOTPRINT[def.fussabdruck];
        t.owner = p.id;
        t.invested = price;
        t.stats = computeStats(def, t.levels);
        t.placedTick = this.tickCount;
        t.cooldown = 0.25;
        this.towers.push(t);
        this.spend(p, price);
        this.towersChanged();
        this.events.push({ k: "place", tower: t.id, typ: def.id, x, y, owner: p.id });
        return { ok: true, id: t.id };
      }
      case "upgrade": {
        const t = this.towers.find((x) => x.id === cmd.id);
        if (!t) return fail("turm", "Diesen Turm gibt es nicht mehr.");
        if (t.owner !== p.id) return fail("besitz", "Das ist nicht dein Turm.");
        const can = canUpgradePath(t.levels, cmd.path);
        if (!can.ok) return fail(can.grund!, can.grund === "max" ? "Dieser Pfad ist schon voll ausgebaut." : "Gesperrt: Dieser Turm hat schon zwei Pfade. Verkaufe und baue neu, wenn du umplanen willst.");
        const stufe = t.levels[cmd.path] + 1;
        const price = upgradePrice(this.c, t.def, cmd.path, stufe, this.mode);
        if (p.kerne < price) return fail("kerne", `Noch ein paar Kerne fehlen: ${price - p.kerne} mehr, dann kann's losgehen.`);
        const hadAbility = t.abilityUnlocked;
        t.levels = { ...t.levels, [cmd.path]: stufe };
        t.invested += price;
        t.stats = computeStats(t.def, t.levels);
        if (!hadAbility && t.abilityUnlocked) t.abilityCd = 0;
        this.spend(p, price);
        this.towersChanged();
        this.events.push({ k: "upgrade", tower: t.id, path: cmd.path, stufe });
        return { ok: true };
      }
      case "sell": {
        const i = this.towers.findIndex((x) => x.id === cmd.id);
        if (i < 0) return fail("turm", "Diesen Turm gibt es nicht mehr.");
        const t = this.towers[i];
        if (t.owner !== p.id) return fail("besitz", "Das ist nicht dein Turm.");
        const value = sellValue(t.invested, this.mode);
        this.towers.splice(i, 1);
        p.kerne += value;
        this.towersChanged();
        this.events.push({ k: "sell", tower: t.id, typ: t.def.id, x: t.x, y: t.y, kerne: value, owner: p.id });
        return { ok: true };
      }
      case "target": {
        const t = this.towers.find((x) => x.id === cmd.id);
        if (!t) return fail("turm", "Diesen Turm gibt es nicht mehr.");
        if (t.owner !== p.id) return fail("besitz", "Das ist nicht dein Turm.");
        if (!TARGET_MODES.includes(cmd.mode)) return fail("modus", "Unbekannter Zielmodus.");
        t.target = cmd.mode;
        this.towerVersion++;
        return { ok: true };
      }
      case "ability": {
        const t = this.towers.find((x) => x.id === cmd.id);
        if (!t) return fail("turm", "Diesen Turm gibt es nicht mehr.");
        if (t.owner !== p.id) return fail("besitz", "Nur der Besitzer darf die Fähigkeit auslösen.");
        if (!t.abilityUnlocked) return fail("gesperrt", "Die Fähigkeit kommt mit Stufe 4.");
        if (t.abilityCd > 0) return fail("abklingen", "Die Fähigkeit lädt noch.");
        const a = t.def.aktiv;
        const main = t.mainPath;
        t.abilityT = a.dauer * (main === "C" ? 1.25 : 1);
        t.abilityCd = a.abklingzeit * (main === "B" ? 0.8 : 1);
        this.towerVersion++;
        this.events.push({ k: "ability", tower: t.id, name: a.name });
        return { ok: true };
      }
      case "clear": {
        const o = this.map.def.hindernisse.find((x) => x.id === cmd.obstacle);
        if (!o || this.removed.has(o.id) || this.clearing.some((x) => x.id === o.id)) return fail("hindernis", "Das ist schon weg.");
        const price = round5(o.preis * this.mode.kostenFaktor);
        if (p.kerne < price) return fail("kerne", `Noch ein paar Kerne fehlen: ${price - p.kerne} mehr, dann kann's losgehen.`);
        this.spend(p, price);
        this.clearing.push({ id: o.id, t: 1.5, owner: p.id });
        this.events.push({ k: "clearStart", obstacle: o.id });
        return { ok: true };
      }
      case "start": {
        if (this.phase !== "bau") return fail("laeuft", "Die Runde läuft schon.");
        this.startRound();
        return { ok: true };
      }
      case "auto": {
        this.autoStart = !!cmd.on;
        this.autoStartT = this.autoStart && this.phase === "bau" && this.round > 1 ? this.c.balance.autoStartCountdown : 0;
        return { ok: true };
      }
    }
  }

  private spend(p: PlayerState, n: number): void { p.kerne -= n; p.ausgegeben += n; }

  private pay(owner: string, n: number, tower: Tower | null): void {
    const p = this.player(owner) || this.players[0];
    p.kerne += n;
    p.verdient += n;
    if (tower) tower.counters.kerne += n;
  }

  private towersChanged(): void {
    this.towerVersion++;
    for (const t of this.towers) { t.buffMarkBonus = 0; t.buffSeesMarked = false; t.buffDetect = false; t.buffRange = 0; t.buffRate = 1; }
    for (const s of this.towers) {
      const z = s.stats.spezial.get("zielsystem");
      if (!z) continue;
      const r = Number(z.radius), bonus = Number(z.bonus);
      for (const t of this.towers) {
        if (Math.hypot(t.x - s.x, t.y - s.y) <= r) { t.buffSeesMarked = true; t.buffMarkBonus = Math.max(t.buffMarkBonus, bonus); }
      }
    }
  }

  private startRound(): void {
    this.plan = generateRound(this.c, this.waveCtx(), this.round);
    this.spawnIdx = 0;
    this.roundTime = 0;
    this.phase = "kampf";
    this.autoStartT = 0;
    this.rng = new Rng(hashSeed(this.map.def.id, this.mode.id, this.runSeed, "kampf", this.round));
    this.events.push({ k: "roundStart", round: this.round });
  }

  // ---------------- Tick ----------------

  tick(): void {
    this.tickCount++;
    const dt = DT;
    // Hindernisse räumen
    for (let i = this.clearing.length - 1; i >= 0; i--) {
      const cl = this.clearing[i];
      cl.t -= dt;
      if (cl.t <= 0) { this.removed.add(cl.id); this.clearing.splice(i, 1); this.towerVersion++; this.events.push({ k: "cleared", obstacle: cl.id }); }
    }
    for (const t of this.towers) {
      if (t.abilityCd > 0) t.abilityCd = Math.max(0, t.abilityCd - dt);
      if (t.abilityT > 0) t.abilityT = Math.max(0, t.abilityT - dt);
      if (t.stunT > 0) t.stunT = Math.max(0, t.stunT - dt);
    }
    if (this.phase === "bau") {
      if (this.autoStart && this.autoStartT > 0) {
        this.autoStartT -= dt;
        if (this.autoStartT <= 0) this.startRound();
      }
      this.stepProjectiles(dt);
      return;
    }
    if (this.phase !== "kampf") return;
    this.roundTime += dt;
    this.spawnDue();
    this.stepEnemies(dt);
    this.buildGrid();
    this.stepTowers(dt);
    this.stepProjectiles(dt);
    this.checkRoundEnd();
  }

  private spawnDue(): void {
    const plan = this.plan!;
    while (this.spawnIdx < plan.spawns.length && plan.spawns[this.spawnIdx].t <= this.roundTime) {
      const s = plan.spawns[this.spawnIdx++];
      const def = this.c.units.get(s.unit)!;
      const e = this.makeEnemy(def, s.mods, s.path, 0);
      this.events.push({ k: "spawn", id: e.id, unit: def.id });
    }
  }

  private makeEnemy(def: UnitDef, mods: ModId[], path: string, dist: number, reuse?: Enemy): Enemy {
    const e = reuse || this.enemyPool.pop() || new Enemy();
    if (!reuse) { e.reset(); e.id = this.nextEnemyId++; this.enemies.push(e); }
    e.alive = true;
    e.def = def;
    e.mods = mods;
    e.camo = mods.includes("getarnt");
    e.regen = mods.includes("regenerierend");
    e.damped = mods.includes("gedaempft");
    e.elite = mods.includes("elite");
    e.hp = def.huelleHp + (e.elite && def.kind === "rostling" ? 1 : 0);
    e.totalHp = this.totalHp(def, e.elite);
    e.path = path;
    e.dist = dist;
    e.baseSpeed = def.tempo * this.mode.tempoFaktor * (e.elite ? 1.08 : 1);
    e.regenT = 4;
    e.spawnTick = this.tickCount;
    const p = this.map.pathById.get(path)!;
    p.sample(dist, this.tmp);
    e.x = this.tmp[0]; e.y = this.tmp[1]; e.dir = this.tmp[2];
    return e;
  }

  private totalCache = new Map<string, number>();
  private totalHp(def: UnitDef, elite: boolean): number {
    const key = def.id + (elite ? "+" : "");
    let v = this.totalCache.get(key);
    if (v === undefined) {
      v = def.huelleHp + (elite && def.kind === "rostling" ? 1 : 0);
      for (const k of def.kinder) v += k.anzahl * this.totalHp(this.c.units.get(k.id)!, elite);
      this.totalCache.set(key, v);
    }
    return v;
  }

  speedOf(e: Enemy): number {
    if (e.freezeT > 0 || e.rootT > 0) return 0;
    let slow = e.slowT > 0 ? e.slowPct : 0;
    if (e.stickyT > 0) slow = Math.max(slow, e.stickySlow);
    if (e.def.kind === "boss") slow *= 0.5;
    return e.baseSpeed * (1 - Math.min(0.8, slow));
  }

  private stepEnemies(dt: number): void {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (!e.alive) continue;
      this.stepStatus(e, dt);
      if (!e.alive) continue;
      e.dist += this.speedOf(e) * dt;
      const path = this.map.pathById.get(e.path)!;
      if (e.dist >= path.length) {
        this.leak(e);
        continue;
      }
      path.sample(e.dist, this.tmp);
      e.x = this.tmp[0]; e.y = this.tmp[1]; e.dir = this.tmp[2];
    }
    // tote entfernen (dicht halten)
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.alive) list[w++] = e;
      else { e.reset(); this.enemyPool.push(e); }
    }
    list.length = w;
  }

  private stepStatus(e: Enemy, dt: number): void {
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.immuneFxT > 0) e.immuneFxT -= dt;
    if (e.markT > 0) e.markT -= dt;
    if (e.slowT > 0) e.slowT -= dt;
    if (e.revealT > 0) e.revealT -= dt;
    if (e.camoAuraT > 0) e.camoAuraT -= dt;
    if (e.hackT > 0) e.hackT -= dt;
    if (e.weakT > 0) e.weakT -= dt;
    if (e.stickyT > 0) e.stickyT -= dt;
    if (e.thawT > 0) e.thawT -= dt;
    if (e.rootThaw > 0) e.rootThaw -= dt;
    if (e.freezeT > 0) { e.freezeT -= dt; if (e.freezeT <= 0) e.thawT = 2; }
    if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) e.rootThaw = 2; }
    for (let k = 0; k < 3; k++) if (e.acidT[k] > 0) e.acidT[k] -= dt;
    if (e.regen) {
      e.regenT -= dt;
      if (e.regenT <= 0) {
        e.regenT = 4;
        const max = e.def.huelleHp + (e.elite && e.def.kind === "rostling" ? 1 : 0);
        if (e.hp < max) { e.hp++; e.totalHp++; }
      }
    }
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.burnTick -= dt;
      if (e.burnTick <= 0) {
        e.burnTick += 0.5;
        const t = this.towers.find((x) => x.id === e.burnTower) || null;
        this.hit(e, 1, "hitze", e.burnOwner, t, { dot: true });
      }
    }
  }

  private leak(e: Enemy): void {
    let dmg = e.totalHp;
    if (e.def.kind === "boss") dmg = Math.min(dmg, this.c.balance.durchbruchMax.boss);
    if (e.def.kind === "waechter") dmg = Math.min(dmg, this.c.balance.durchbruchMax.waechter);
    this.lives -= dmg;
    this.stats.durchbrueche += dmg;
    e.alive = false;
    this.events.push({ k: "leak", id: e.id, unit: e.def.id, leben: dmg });
    if (this.lives <= 0) {
      this.lives = 0;
      this.phase = "niederlage";
      this.events.push({ k: "niederlage" });
    }
  }

  private checkRoundEnd(): void {
    if (this.phase !== "kampf") return;
    if (this.spawnIdx < this.plan!.spawns.length) return;
    if (this.enemies.length > 0) return;
    this.stats.lebenProRunde.push(this.lives);
    this.stats.kerneProRunde.push(this.players.reduce((a, p) => a + p.kerne, 0));
    this.events.push({ k: "roundEnd", round: this.round });
    if (this.round >= this.mode.runden) {
      this.phase = "sieg";
      this.events.push({ k: "sieg" });
      return;
    }
    this.round++;
    this.phase = "bau";
    this.plan = null;
    if (this.autoStart) this.autoStartT = this.c.balance.autoStartCountdown;
  }

  // ---------------- Raumraster ----------------

  private buildGrid(): void {
    const n = this.enemies.length;
    if (this.gridItems.length < n) { this.gridItems = new Int32Array(n * 2); this.gridCell = new Int32Array(n * 2); }
    const start = this.gridStart;
    start.fill(0);
    for (let i = 0; i < n; i++) {
      const e = this.enemies[i];
      const cx = Math.min(GCOLS - 1, Math.max(0, Math.floor((e.x - GX0) / GRID)));
      const cy = Math.min(GROWS - 1, Math.max(0, Math.floor((e.y - GY0) / GRID)));
      const cell = cy * GCOLS + cx;
      this.gridCell[i] = cell;
      start[cell + 1]++;
    }
    for (let i = 1; i < start.length; i++) start[i] += start[i - 1];
    const fill = start.slice(0, start.length - 1);
    for (let i = 0; i < n; i++) this.gridItems[fill[this.gridCell[i]]++] = i;
  }

  /** Alle lebenden Rostlinge im Kreis (x, y, r). Ergebnis wird wiederverwendet. */
  queryCircle(x: number, y: number, r: number, out: Enemy[]): Enemy[] {
    out.length = 0;
    const x0 = Math.max(0, Math.floor((x - r - GX0) / GRID)), x1 = Math.min(GCOLS - 1, Math.floor((x + r - GX0) / GRID));
    const y0 = Math.max(0, Math.floor((y - r - GY0) / GRID)), y1 = Math.min(GROWS - 1, Math.floor((y + r - GY0) / GRID));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const cell = cy * GCOLS + cx;
        for (let k = this.gridStart[cell]; k < this.gridStart[cell + 1]; k++) {
          const e = this.enemies[this.gridItems[k]];
          if (!e || !e.alive) continue;
          const dx = e.x - x, dy = e.y - y, rr = r + e.def.radius;
          if (dx * dx + dy * dy <= rr * rr) out.push(e);
        }
      }
    }
    return out;
  }

  // ---------------- Türme ----------------

  private canTarget(t: Tower, e: Enemy): boolean {
    if (e.flying ? !t.stats.trifftLuft : !t.stats.trifftBoden) return false;
    if (e.hidden && !t.detects && e.revealT <= 0 && !(t.buffSeesMarked && e.markT > 0)) return false;
    return true;
  }

  private pickTarget(t: Tower): Enemy | null {
    const list = this.queryCircle(t.x, t.y, t.range, this.cand);
    let best: Enemy | null = null;
    let bestScore = Infinity;
    for (const e of list) {
      if (!this.canTarget(t, e)) continue;
      if (t.stats.minReichweite > 0 && Math.hypot(e.x - t.x, e.y - t.y) < t.stats.minReichweite) continue;
      let score: number;
      const rem = this.map.remaining(e.path, e.dist);
      switch (t.target) {
        case "erster": score = rem; break;
        case "letzter": score = -rem; break;
        case "staerkster": score = -e.totalHp * 1000 + rem * 0.001; break;
        case "naechster": score = Math.hypot(e.x - t.x, e.y - t.y); break;
      }
      if (score < bestScore) { bestScore = score; best = e; }
    }
    return best;
  }

  private stepTowers(dt: number): void {
    for (const t of this.towers) {
      if (t.stunT > 0) continue;
      const s = t.stats;
      if (s.typ === "keiner" || s.rate <= 0) continue;
      let rate = s.rate * t.buffRate;
      if (t.abilityT > 0 && t.def.aktiv.wirkung.typ === "rateFaktor") rate *= Number(t.def.aktiv.wirkung.faktor);
      if (t.cooldown > 0) t.cooldown -= dt;
      // laufende Salve
      if (t.salvoLeft > 0) {
        t.salvoT -= dt;
        if (t.salvoT <= 0) {
          const target = this.enemies.find((e) => e.id === t.targetId && e.alive) || this.pickTarget(t);
          if (target) this.fireVolley(t, target);
          t.salvoLeft--;
          t.salvoT = Math.min(0.09, 0.5 / rate);
        }
        continue;
      }
      if (t.cooldown > 0) continue;
      const target = this.pickTarget(t);
      if (!target) { t.cooldown = 0; continue; }
      t.targetId = target.id;
      this.fireVolley(t, target);
      t.salvoLeft = Math.max(0, Math.round(s.salve) - 1);
      t.salvoT = Math.min(0.09, 0.5 / rate);
      t.cooldown += 1 / rate;
      if (t.cooldown < 0) t.cooldown = 0;
    }
  }

  private fireVolley(t: Tower, target: Enemy): void {
    const s = t.stats;
    // Vorhalt: Zielposition vorhersagen
    const sp = s.projektilTempo;
    let px = target.x, py = target.y;
    const path = this.map.pathById.get(target.path)!;
    const v = this.speedOf(target);
    for (let it = 0; it < 2; it++) {
      const time = Math.hypot(px - t.x, py - t.y) / sp;
      path.sample(target.dist + v * time, this.tmp);
      px = this.tmp[0]; py = this.tmp[1];
    }
    const base = Math.atan2(py - t.y, px - t.x);
    t.aim = base;
    t.lastShot = this.tickCount;
    this.events.push({ k: "shot", tower: t.id, angle: base });
    const n = Math.max(1, Math.round(s.projektile));
    const fan = (s.faecher * Math.PI) / 180;
    for (let i = 0; i < n; i++) {
      let a = base + (n > 1 ? -fan / 2 + (fan * i) / (n - 1) : 0);
      if (s.streuung > 0) a += ((this.rng.next() - 0.5) * s.streuung * Math.PI) / 180;
      this.spawnProjectile(t, a);
    }
  }

  private spawnProjectile(t: Tower, angle: number): void {
    const s = t.stats;
    const p = this.projPool.pop() || new Projectile();
    p.reset();
    p.alive = true;
    p.id = this.nextProjId++;
    p.kind = 0;
    p.x = t.x + Math.cos(angle) * 0.35;
    p.y = t.y + Math.sin(angle) * 0.35 - 0.15;
    p.speed = s.projektilTempo;
    p.vx = Math.cos(angle) * p.speed;
    p.vy = Math.sin(angle) * p.speed;
    p.life = t.range + 2;
    p.pierce = Math.max(1, Math.round(s.durchschlag));
    p.damage = s.schaden;
    p.art = s.art;
    p.owner = t.owner;
    p.tower = t.id;
    p.hitAir = s.trifftLuft;
    p.hitGround = s.trifftBoden;
    p.ignoreDamped = s.flags.has("ignoriertDaempfung");
    const vt = s.spezial.get("volltreffer");
    if (vt) { p.crit = Number(vt.chance); p.critMult = Number(vt.faktor); }
    const mk = s.spezial.get("markieren");
    if (mk) p.mark = Number(mk.dauer);
    const mn = s.spezial.get("markierNetz");
    if (mn) { p.markNet = Number(mn.anzahl); p.markNetRadius = Number(mn.radius); p.markNetDur = Number(mn.dauer); }
    this.projectiles.push(p);
  }

  private stepProjectiles(dt: number): void {
    const list = this.projectiles;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!p.alive) continue;
      const step = p.speed * dt;
      const sub = Math.max(1, Math.ceil(step / 0.25));
      for (let k = 0; k < sub && p.alive; k++) {
        p.x += (p.vx * dt) / sub;
        p.y += (p.vy * dt) / sub;
        p.life -= step / sub;
        if (p.life <= 0 || p.x < -2 || p.y < -2 || p.x > 34 || p.y > 20) { p.alive = false; break; }
        if (this.phase !== "kampf") continue;
        this.queryCircle(p.x, p.y, p.radius, this.cand);
        for (const e of this.cand) {
          if (!p.alive) break;
          if (!e.alive || p.hits.includes(e.id)) continue;
          if (e.flying ? !p.hitAir : !p.hitGround) continue;
          p.hits.push(e.id);
          const tower = this.towers.find((x) => x.id === p.tower) || null;
          let dmg = p.damage;
          if (p.crit > 0 && this.rng.next() < p.crit) dmg *= p.critMult;
          const hitX = e.x, hitY = e.y;
          if (p.mark > 0) { e.markT = Math.max(e.markT, p.mark); }
          this.hit(e, dmg, p.art, p.owner, tower, { ignoreDamped: p.ignoreDamped, dx: p.vx / p.speed, dy: p.vy / p.speed });
          if (p.markNet > 0) {
            let n = 0;
            for (const o of this.queryCircle(hitX, hitY, p.markNetRadius, [])) {
              if (n >= p.markNet) break;
              if (!o.alive) continue;
              o.markT = Math.max(o.markT, p.markNetDur);
              n++;
            }
          }
          p.pierce--;
          if (p.pierce <= 0) p.alive = false;
        }
      }
    }
    let w = 0;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.alive) list[w++] = p;
      else this.projPool.push(p);
    }
    list.length = w;
  }

  // ---------------- Schaden (Kapitel 6) ----------------

  isImmune(e: Enemy, art: DamageType): boolean {
    if (e.hackT > 0) return false;
    if (e.acidStacks >= 3 && (art === "stich" || art === "wucht" || art === "explosion" || art === "energie")) return false;
    return e.def.immun.includes(art);
  }

  /**
   * Ein Treffer. Wendet Immunität, Resistenz, Dämpfung und Boni an und gibt Überschuss an Kinder weiter.
   * Gibt den tatsächlich verursachten Schaden zurück.
   */
  hit(e: Enemy, amount: number, art: DamageType, owner: string, tower: Tower | null, o: { ignoreDamped?: boolean; overflow?: boolean; dot?: boolean; dx?: number; dy?: number } = {}): number {
    if (!e.alive || amount <= 0) return 0;
    if (this.isImmune(e, art)) {
      if (e.immuneFxT <= 0) { e.immuneFxT = 1; this.events.push({ k: "immun", id: e.id, x: e.x, y: e.y, art }); }
      return 0;
    }
    let amt = amount;
    if (!o.overflow) {
      if (e.shieldHits > 0) { e.shieldHits--; return 0; }
      if (e.markT > 0) amt += e.markBonus + (tower ? tower.buffMarkBonus : 0);
      if (e.stickyT > 0 && (art === "wucht" || art === "stich")) amt += 1;
      if (e.weakT > 0) amt += Math.min(1, Math.ceil(amt * e.weakPct));
      const stacks = e.acidStacks;
      if (stacks > 0) {
        const f = amt * (1 + e.acidBonus * stacks);
        const whole = Math.floor(f);
        e.dmgFrac += f - whole;
        amt = whole;
        if (e.dmgFrac >= 1) { amt += 1; e.dmgFrac -= 1; }
      }
    }
    if (e.def.resistent.includes(art)) amt = Math.max(1, Math.floor(amt * 0.5));
    if (!o.overflow && e.damped && !o.ignoreDamped && e.acidStacks < 3) amt = Math.max(1, amt - 1);
    return this.deal(e, amt, art, owner, tower, o.dx ?? 0, o.dy ?? 0);
  }

  private deal(e: Enemy, amt: number, art: DamageType, owner: string, tower: Tower | null, dx: number, dy: number): number {
    this.stats.schaden[art] = (this.stats.schaden[art] || 0) + Math.min(amt, e.hp);
    if (tower) tower.counters.schaden += Math.min(amt, e.hp);
    e.hitFlash = 0.08;
    if (amt < e.hp) {
      e.hp -= amt;
      e.totalHp -= amt;
      this.events.push({ k: "hit", id: e.id, x: e.x, y: e.y, art, amt, dx, dy });
      return amt;
    }
    // Hülle platzt
    const overflow = amt - e.hp;
    const def = e.def;
    const kerne = kerneForHull(this.c, def.id, e.mods, this.mode);
    this.pay(owner, kerne, tower);
    if (def.kind === "waechter") this.pay(owner, this.c.balance.waechterPraemie * def.nummer, tower);
    if (def.kind === "boss") this.pay(owner, this.c.balance.bossPraemie * def.nummer, tower);
    this.stats.huellen++;
    this.stats.getoetet[def.id] = (this.stats.getoetet[def.id] || 0) + 1;
    if (tower) tower.counters.huellen++;
    const kids = def.kinder;
    const total = kids.reduce((a, k) => a + k.anzahl, 0);
    const firstKid = kids.length ? kids[0].id : null;
    this.events.push({ k: "pop", id: e.id, unit: def.id, next: firstKid, x: e.x, y: e.y, kerne, owner });
    if (!total) {
      e.alive = false;
      this.events.push({ k: "kill", id: e.id, unit: def.id, x: e.x, y: e.y });
      return amt;
    }
    // Kinder erzeugen: das erste Kind übernimmt die Identität (gleiche Id), weitere entstehen dahinter
    const children: Enemy[] = [];
    const parentState = { dist: e.dist, path: e.path, mods: e.mods.slice() };
    const inherit = { slowPct: e.slowPct, slowT: e.slowT / 2, markT: e.markT / 2, burnT: e.burnT / 2, burnOwner: e.burnOwner, burnTower: e.burnTower, acid: e.acidT.map((x) => x / 2), hackT: e.hackT / 2, stickyT: e.stickyT / 2, stickySlow: e.stickySlow, weakT: e.weakT / 2 };
    let n = 0;
    for (const k of kids) {
      const kd = this.c.units.get(k.id)!;
      for (let i = 0; i < k.anzahl; i++) {
        const reuse = n === 0 ? e : undefined;
        if (reuse) { const id = e.id; e.reset(); e.id = id; }
        const childMods = kd.kind === "rostling" && def.kind !== "rostling" ? [] : parentState.mods;
        const elite = def.id === "R27" ? (["elite"] as ModId[]) : [];
        const ch = this.makeEnemy(kd, [...new Set([...childMods, ...elite])].slice(0, 2), parentState.path, Math.max(0, parentState.dist - 0.15 * n), reuse);
        ch.slowPct = inherit.slowPct; ch.slowT = inherit.slowT; ch.markT = inherit.markT; ch.burnT = inherit.burnT; ch.burnOwner = inherit.burnOwner; ch.burnTower = inherit.burnTower;
        ch.acidT[0] = inherit.acid[0]; ch.acidT[1] = inherit.acid[1]; ch.acidT[2] = inherit.acid[2];
        ch.hackT = inherit.hackT; ch.stickyT = inherit.stickyT; ch.stickySlow = inherit.stickySlow; ch.weakT = inherit.weakT;
        ch.hitFlash = 0.08;
        if (!reuse) this.events.push({ k: "spawn", id: ch.id, unit: kd.id });
        children.push(ch);
        n++;
      }
    }
    if (overflow > 0) {
      const share = Math.floor(overflow / children.length);
      const rest = overflow - share * children.length;
      children.forEach((ch, i) => {
        const a = share + (i === 0 ? rest : 0);
        if (a > 0) this.hit(ch, a, art, owner, tower, { overflow: true, dx, dy });
      });
    }
    return amt;
  }
}

function fail(grund: string, text: string): CommandResult { return { ok: false, grund, text }; }

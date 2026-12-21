// Bot-Strategien für den Balance-Simulator (8.6).
//  A „Allrounder“: Kosten-Nutzen-Heuristik über alle freigeschalteten Türme, Standort nach Wegabdeckung,
//                  reagiert auf Tarnung, Flieger und Immunitäten der nächsten Runden, nutzt Fähigkeiten.
//  B „Spezialist“: wie A, aber pro Lauf nur 3–4 Turmtypen; Radar (oder Erkennung per Upgrade) bei Bedarf.
//  C „Schwach“:    zufällige Türme an zufälligen Plätzen am Weg, Upgrades ohne Plan bis höchstens Stufe 3,
//                  hält Kerne zurück, ignoriert die Vorschau, nutzt keine Fähigkeiten.
import type { Game } from "../../packages/sim/src/game";
import type { Tower } from "../../packages/sim/src/entities";
import { canUpgradePath, towerPrice, upgradePrice } from "../../packages/sim/src/balance";
import { computeStats, type TowerStats } from "../../packages/sim/src/towerStats";
import { Rng } from "../../packages/sim/src/rng";
import { FOOTPRINT } from "../../packages/sim/src/map";
import type { DamageType, PathId, TowerDef } from "../../packages/sim/src/types";
import type { RoundPreview } from "../../packages/sim/src/waves";
import { buffShare, powerAt, powerTable } from "./power";

export type BotKind = "A" | "B" | "C";
export const BOT_NAMES: Record<BotKind, string> = { A: "Allrounder", B: "Spezialist", C: "Schwach" };

const PATHS: PathId[] = ["A", "B", "C"];
const STEP = 0.5;

interface Sample { x: number; y: number; w: number }
interface Action { kind: "place" | "upgrade"; def: TowerDef; x: number; y: number; tower?: Tower; path?: PathId; price: number; value: number }

/** Was die nächsten Runden bringen (aus der Rundenvorschau). */
interface Needs {
  camo: boolean; air: boolean; immun: Map<DamageType, number>; boss: boolean; bossImmun: Set<DamageType>;
  /** Nächster Boss oder Wächter in Sicht (ID), sonst null; ist er getarnt? */
  bossId: string | null; bossCamo: boolean;
  /** In wie vielen Runden er kommt (0 = diese Runde). */
  bossAhead: number;
}
interface Totals { power: number; detect: number; air: number; s: number; z: number }
interface BossEntry { art: DamageType; z: number; len: number; detect: boolean; tid?: number }
/** Bereitschaft, ab der ein Boss als sicher gilt. */
const BOSS_SAFE = 1.3;
/** Eröffnung: Der erste Turm kostet höchstens diesen Anteil der Kerne. */
const OPENING_SHARE = 0.5;

export abstract class Bot {
  readonly samples: Sample[] = [];
  protected spotCache = new Map<string, { x: number; y: number; w: number }[]>();
  protected previews = new Map<number, RoundPreview | null>();
  protected lenCache = new Map<string, number>();
  /** Freie Plätze je Platzliste und Abdeckung je Wegpunkt; gültig, solange sich die Türme nicht ändern (towerVersion). */
  private freeCache = new Map<string, { x: number; y: number; w: number }[]>();
  private covCache: Uint16Array | null = null;
  /** Türme nach 1×1-Zellen, für die Belegt-Prüfung der Bauplätze. */
  private towerGrid: Map<number, Tower[]> | null = null;
  private cacheVersion = -1;
  protected rng: Rng;
  /** Kerne, die dieser Bot je Turmtyp ausgegeben hat (für den Bericht: Turm-Nutzung). */
  readonly spent = new Map<string, number>();
  /** Gewicht für Einzelziel-Schaden (0 = nur Strom, 1 = nur zähe Ziele); je Zug aus Team und Vorschau. */
  protected wz = 0.4;
  /** Boss in Sicht: Beiträge des Teams und Bereitschaft zu Zugbeginn (für den Grenznutzen eines Kaufs). */
  protected bossBase: { id: string; entries: BossEntry[]; ready: number } | null = null;
  /** Beim Bewerten eines Upgrades: der bisherige Beitrag dieses Turms (wird ersetzt statt addiert). */
  protected bossSkip: BossEntry | null = null;

  constructor(protected g: Game, protected pid: string, protected allowed: string[], seed: number) {
    this.rng = new Rng(seed);
    const tmp = [0, 0, 0];
    for (const p of g.map.paths) {
      for (let d = 0; d <= p.length; d += STEP) {
        p.sample(d, tmp);
        if (tmp[0] < 0 || tmp[1] < 0 || tmp[0] > 32 || tmp[1] > 18) continue;
        this.samples.push({ x: tmp[0], y: tmp[1], w: 0.7 + (0.6 * d) / p.length });
      }
    }
  }

  abstract act(inCombat: boolean): void;

  get me() { return this.g.player(this.pid)!; }

  /** Wegstrecke (Zellen) in Reichweite r um (x, y). */
  lenInRange(x: number, y: number, r: number): number {
    const key = `${x},${y},${r.toFixed(2)}`;
    let v = this.lenCache.get(key);
    if (v === undefined) {
      const r2 = r * r;
      let n = 0;
      for (const s of this.samples) if ((s.x - x) ** 2 + (s.y - y) ** 2 <= r2) n++;
      v = n * STEP;
      if (this.lenCache.size > 50_000) this.lenCache.clear();
      this.lenCache.set(key, v);
    }
    return v;
  }

  private syncCaches(): void {
    if (this.cacheVersion === this.g.towerVersion) return;
    this.cacheVersion = this.g.towerVersion;
    this.freeCache.clear();
    this.covCache = null;
    this.towerGrid = null;
  }

  /** Steht an (x, y) schon ein Turm im Weg (gleiche Regel wie Map.checkPlacement)? */
  protected occupied(x: number, y: number, r: number): boolean {
    if (!this.towerGrid) {
      this.towerGrid = new Map();
      for (const t of this.g.towers) {
        const k = Math.floor(t.x) + Math.floor(t.y) * 64;
        const b = this.towerGrid.get(k);
        if (b) b.push(t); else this.towerGrid.set(k, [t]);
      }
    }
    const cx = Math.floor(x), cy = Math.floor(y);
    for (let gy = cy - 2; gy <= cy + 2; gy++) {
      for (let gx = cx - 2; gx <= cx + 2; gx++) {
        const b = this.towerGrid.get(gx + gy * 64);
        if (b) for (const t of b) if (Math.hypot(x - t.x, y - t.y) < t.r + r - 1e-6) return true;
      }
    }
    return false;
  }

  /** Wie viele (nicht unterstützende) Türme jeden Wegpunkt erreichen. */
  protected coverage(): Uint16Array {
    this.syncCaches();
    if (!this.covCache) {
      const cov = new Uint16Array(this.samples.length);
      for (const t of this.g.towers) {
        if (this.isSupport(t.def)) continue;
        const r2 = t.stats.reichweite ** 2;
        for (let i = 0; i < this.samples.length; i++) {
          const s = this.samples[i];
          if ((s.x - t.x) ** 2 + (s.y - t.y) ** 2 <= r2) cov[i]++;
        }
      }
      this.covCache = cov;
    }
    return this.covCache;
  }

  /** Plätze aus spotsFor, die gerade kein Turm belegt (Weg, Gelände, Hindernisse sind dort schon geprüft). */
  protected freeSpots(def: TowerDef, range: number): { x: number; y: number; w: number }[] {
    this.syncCaches();
    const key = `${def.platzierung}:${def.fussabdruck}:${Math.min(range, 12).toFixed(1)}`;
    let list = this.freeCache.get(key);
    if (!list) {
      const r = FOOTPRINT[def.fussabdruck];
      list = this.spotsFor(def, range).filter((c) => !this.occupied(c.x, c.y, r));
      this.freeCache.set(key, list);
    }
    return list;
  }

  /** Statisch gültige Plätze für eine Turmart, nach gewichteter Abdeckung sortiert (bestes zuerst). */
  protected spotsFor(def: TowerDef, range: number): { x: number; y: number; w: number }[] {
    const key = `${def.platzierung}:${def.fussabdruck}:${Math.min(range, 12).toFixed(1)}`;
    let list = this.spotCache.get(key);
    if (!list) {
      list = [];
      const r2 = Math.min(range, 12) ** 2;
      for (let x = 0.5; x < 31.6; x += 0.5) {
        for (let y = 0.5; y < 17.6; y += 0.5) {
          if (this.g.map.checkPlacement(def, x, y, [], this.g.removed) !== null) continue;
          let w = 0;
          for (const s of this.samples) if ((s.x - x) ** 2 + (s.y - y) ** 2 <= r2) w += s.w;
          if (w > 0) list.push({ x, y, w });
        }
      }
      list.sort((a, b) => b.w - a.w);
      this.spotCache.set(key, list);
    }
    return list;
  }

  protected price(def: TowerDef, x: number, y: number): number { return this.g.priceAt(def, x, y); }

  protected preview(r: number): RoundPreview | null {
    if (!this.previews.has(r)) this.previews.set(r, this.g.previewFor(r));
    return this.previews.get(r)!;
  }

  protected needs(ahead = 2): Needs {
    const n: Needs = { camo: false, air: false, immun: new Map(), boss: false, bossImmun: new Set(), bossId: null, bossCamo: false, bossAhead: 99 };
    for (let r = this.g.round; r <= this.g.round + ahead; r++) {
      const p = this.preview(r);
      if (!p) continue;
      if (p.getarnt) n.camo = true;
      if (p.flieger) n.air = true;
      if (p.boss || p.waechter) {
        n.boss = true;
        const id = p.boss || p.waechter;
        if (!n.bossId) {
          n.bossId = id;
          n.bossAhead = r - this.g.round;
          n.bossCamo = !!this.g.c.units.get(id!)?.abilities.some((a) => a.typ === "getarnt" || a.typ === "tarnAura");
          if (n.bossCamo) n.camo = true;
        }
        const d = (this.g.c.bosses.find((x) => x.id === id) || this.g.c.guardians.find((x) => x.id === id)) as { phasen?: { immun?: DamageType[] }[]; immun?: DamageType[] } | undefined;
        for (const a of d?.immun || []) n.bossImmun.add(a);
        for (const ph of d?.phasen || []) for (const a of ph.immun || []) n.bossImmun.add(a);
      }
      for (const a of p.immun) n.immun.set(a, (n.immun.get(a) || 0) + 1);
    }
    for (const e of this.g.enemies) { if (!e.alive) continue; if (e.camo) n.camo = true; if (e.def.fliegend) n.air = true; }
    return n;
  }

  protected detects(t: Tower): boolean { return t.stats.erkennung || t.buffDetect; }

  protected bid(def: TowerDef, combo: string, x: number, y: number, s: TowerStats, needs: Needs, totals: Totals): number {
    const len = this.lenInRange(x, y, Math.min(s.reichweite, 40));
    let v = (1 - this.wz) * powerAt(def.id, combo, s, len, 0) + this.wz * powerAt(def.id, combo, s, len, 1);
    if (v > 0) {
      if (needs.air && !s.trifftLuft) v *= 0.7;
      if (needs.air && s.trifftLuft && totals.air < 0.6 * totals.power) v *= 1.4;
      const im = needs.immun.get(s.art) || 0;
      if (im) v *= Math.max(0.45, 1 - 0.18 * im);
      else if (needs.immun.size) v *= 1.1;
    }
    // Boss oder Wächter in Sicht und das Team noch nicht bereit: Grenznutzen für die Bereitschaft
    const bb = this.bossBase;
    if (bb && bb.ready < BOSS_SAFE) {
      const e = this.bossEntry(def, combo, s, x, y);
      if (e) {
        const list = bb.entries.filter((q) => q !== this.bossSkip);
        const r = this.bossReadiness(bb.id, [...list, e]);
        const base = this.bossSkip ? this.bossReadiness(bb.id, list) : bb.ready;
        const gain = Math.max(0, Math.min(BOSS_SAFE, r) - Math.min(BOSS_SAFE, base));
        v += 2.5 * gain * Math.max(totals.power, 20);
      }
    }
    if (needs.camo && s.erkennung) {
      // Erkennung zählt bis zur Lücke im Team, höchstens mit der eigenen Kraft des Turms
      const gap = 0.35 * Math.max(totals.power, 12) - totals.detect;
      if (gap > 0) v += 1.5 * Math.min(gap, Math.max(v, 2));
    }
    return v;
  }

  /** Anteil der eigenen Kampfkraft in einem Umkreis. */
  protected neighborShare(x: number, y: number, r: number): number {
    let inR = 0, all = 0;
    for (const t of this.g.towers) {
      const p = this.effPower(t);
      all += p;
      if ((t.x - x) ** 2 + (t.y - y) ** 2 <= r * r) inR += p;
    }
    return all > 0 ? inR / all : 0;
  }

  private powCache = new Map<number, { key: string; v: number }>();
  protected effPower(t: Tower, wz = this.wz): number {
    if (t.def.angriff.typ === "aura") return 0;
    const key = `${t.levels.A}${t.levels.B}${t.levels.C}|${wz}|${t.stats.reichweite}`;
    const ck = t.id * 4 + (wz === 0 ? 1 : wz === 1 ? 2 : 0);
    const hit = this.powCache.get(ck);
    if (hit && hit.key === key) return hit.v;
    const v = powerAt(t.def.id, `${t.levels.A}${t.levels.B}${t.levels.C}`, t.stats, this.lenInRange(t.x, t.y, Math.min(t.stats.reichweite, 40)), wz);
    this.powCache.set(ck, { key, v });
    return v;
  }

  protected totals(): Totals {
    let power = 0, detect = 0, air = 0, s = 0, z = 0;
    for (const t of this.g.towers) {
      if (t.owner !== this.pid) continue;
      const p = this.effPower(t);
      power += p;
      s += this.effPower(t, 0);
      z += this.effPower(t, 1);
      if (this.detects(t)) detect += p;
      if (t.stats.trifftLuft) air += p;
    }
    return { power, detect, air, s, z };
  }

  /** Ein Beitrag zum Boss-Schaden: Schadensart, Einzelziel-Schaden/s, Weg in Reichweite, Erkennung. */
  protected bossEntry(def: TowerDef, combo: string, s: TowerStats, x: number, y: number): BossEntry | null {
    if (def.angriff.typ === "aura") return null;
    const m = powerTable()?.[def.id]?.[combo];
    if (!m) return null;
    return { art: s.art, z: m.z, len: this.lenInRange(x, y, Math.min(s.reichweite, 40)), detect: s.erkennung };
  }

  protected bossEntries(skip?: Tower): BossEntry[] {
    const out: BossEntry[] = [];
    for (const t of this.g.towers) {
      if (t.owner !== this.pid || t === skip) continue;
      const e = this.bossEntry(t.def, `${t.levels.A}${t.levels.B}${t.levels.C}`, t.stats, t.x, t.y);
      if (e) out.push({ ...e, detect: this.detects(t), tid: t.id });
    }
    return out;
  }

  /**
   * Wie gut ist das Team auf einen Boss oder Wächter vorbereitet? Schätzt, welchen Anteil seines Wegs er für jede
   * Phase braucht (Hüllen-HP der Phase / Schaden der dort wirksamen Türme über den ganzen Weg); Bereitschaft
   * = 1 / Summe dieser Anteile. Getarnte zählen nur Erkenner. 1 heißt: fällt knapp vor dem Herzbaum.
   */
  protected bossReadiness(id: string, entries: BossEntry[] = this.bossEntries()): number {
    const u = this.g.c.units.get(id);
    if (!u) return 9;
    const camo = u.abilities.some((a) => a.typ === "getarnt" || a.typ === "tarnAura");
    let speed = Math.max(0.1, u.tempo * this.g.mode.tempoFaktor);
    // Sprünge überspringen Wegstücke: effektiv schneller
    for (const a of u.abilities) if (a.typ === "sprung") speed += Number(a.weite ?? 0) / Math.max(1, Number(a.intervall ?? 6));
    const phases = u.phasen.length ? u.phasen.map((ph, i) => ({ share: ph.ab - (u.phasen[i + 1]?.ab ?? 0), immun: ph.immun })) : [{ share: 1, immun: [] as DamageType[] }];
    let used = 0;
    for (const ph of phases) {
      let d = 0;
      for (const e of entries) if ((!camo || e.detect) && !ph.immun.includes(e.art)) d += e.z * (e.len / speed);
      // Abgleich mit Partien: Ziele wechseln, Kinder und Nachbarn lenken ab, im Mittel kommen ~75 % an
      d *= 0.75;
      used += (this.g.hullHp(u) * ph.share) / Math.max(1e-3, d);
    }
    return 1 / used;
  }

  /** Einzelziel-Gewicht nach Lage: ein Boss oder Wächter in Sicht, auf den das Team nicht vorbereitet ist, hebt es stark. */
  protected updateWeight(needs: Needs): void {
    this.wz = 0.4;
    const t = this.totals();
    const lack = (t.s - t.z) / (t.s + t.z + 1);
    let w = 0.35 + 0.3 * lack;
    this.bossBase = null;
    if (needs.bossId) {
      const entries = this.bossEntries();
      const ready = this.bossReadiness(needs.bossId, entries);
      this.bossBase = { id: needs.bossId, entries, ready };
      if (ready < BOSS_SAFE) w += 0.2;
    }
    this.wz = Math.min(0.9, Math.max(0.15, w));
  }

  /** Wert eines Unterstützers (Buff auf Nachbarn, Erkennung, Herzbaum-Pflege). */
  protected supportValue(def: TowerDef, s: TowerStats, x: number, y: number, needs: Needs, totals: Totals): number {
    let v = 0;
    const share = buffShare(s);
    if (share > 0 && s.auraRadius > 0) {
      let near = 0;
      for (const t of this.g.towers) if (t.owner === this.pid && (t.x - x) ** 2 + (t.y - y) ** 2 <= s.auraRadius ** 2) near += this.effPower(t);
      v += share * near;
    }
    if (s.buff.erkennung === true && needs.camo) {
      // Radar: macht die Nachbarn zu Erkennern, bis zur Lücke im Team
      const gap = 0.35 * Math.max(totals.power, 12) - totals.detect;
      let blind = 0;
      for (const t of this.g.towers) if (t.owner === this.pid && !this.detects(t) && (t.x - x) ** 2 + (t.y - y) ** 2 <= s.auraRadius ** 2) blind += this.effPower(t);
      if (gap > 0) v += 1.5 * Math.min(gap, blind);
    }
    if (def.id === "T24") {
      const lost = 1 - this.g.lives / this.g.baseLives;
      v += Math.max(0, lost - 0.15) * 0.8 * totals.power;
    }
    return v;
  }

  protected isSupport(def: TowerDef): boolean { return def.angriff.typ === "aura"; }

  protected valueOf(def: TowerDef, combo: string, s: TowerStats, x: number, y: number, needs: Needs, totals: Totals): number {
    return this.isSupport(def) ? this.supportValue(def, s, x, y, needs, totals) : this.bid(def, combo, x, y, s, needs, totals);
  }

  /** Bester freier Platz für einen neuen Turm (Abdeckung, schon gut abgedeckter Weg zählt weniger). */
  protected bestSpot(def: TowerDef): { x: number; y: number; quality: number } | null {
    const base = computeStats(def, { A: 0, B: 0, C: 0 });
    const range = this.isSupport(def) ? Math.max(3, base.auraRadius) : base.reichweite;
    const list = this.freeSpots(def, this.isSupport(def) ? 3 : range);
    const r2 = Math.min(range, 12) ** 2;
    const cov = this.isSupport(def) ? null : this.coverage();
    let best: { x: number; y: number; score: number; quality: number } | null = null;
    let checked = 0;
    for (const c of list) {
      let score = 0;
      if (!cov) {
        for (const t of this.g.towers) if (t.owner === this.pid && !this.isSupport(t.def) && (t.x - c.x) ** 2 + (t.y - c.y) ** 2 <= base.auraRadius ** 2) score += this.effPower(t) + 0.1;
      } else {
        for (let i = 0; i < this.samples.length; i++) {
          const s = this.samples[i];
          if ((s.x - c.x) ** 2 + (s.y - c.y) ** 2 > r2) continue;
          score += s.w / (1 + 0.6 * cov[i]);
        }
      }
      if (!best || score > best.score) best = { x: c.x, y: c.y, score, quality: this.isSupport(def) ? 1 : Math.min(1, score / Math.max(1e-6, c.w)) };
      if (++checked >= 30) break;
    }
    return best;
  }

  protected place(def: TowerDef, x: number, y: number): boolean {
    const price = this.price(def, x, y);
    const r = this.g.command({ c: "place", p: this.pid, tower: def.id, x, y });
    if (r.ok) this.spent.set(def.id, (this.spent.get(def.id) || 0) + price);
    return r.ok;
  }

  protected upgrade(t: Tower, path: PathId): boolean {
    const price = this.g.upgradeCost(t, path, t.levels[path] + 1);
    const r = this.g.command({ c: "upgrade", p: this.pid, id: t.id, path });
    if (r.ok) this.spent.set(t.def.id, (this.spent.get(t.def.id) || 0) + price);
    return r.ok;
  }

  /** Fähigkeiten zünden, wenn viel los ist oder ein Boss/Wächter läuft. */
  protected useAbilities(): void {
    let alive = 0, lead: { x: number; y: number; d: number } | null = null, big = false;
    for (const e of this.g.enemies) {
      if (!e.alive) continue;
      alive++;
      if (e.def.kind !== "rostling") big = true;
      if (!lead || e.dist > lead.d) lead = { x: e.x, y: e.y, d: e.dist };
    }
    if (!lead || (alive < 10 && !big)) return;
    for (const t of this.g.towers) {
      if (t.owner !== this.pid || !t.abilityUnlocked || t.abilityCd > 0) continue;
      this.g.command({ c: "ability", p: this.pid, id: t.id, x: lead.x, y: lead.y });
    }
  }
}

/** Ausbauplan eines Turms: Hauptpfad bis 5, Nebenpfad bis 2 (8.6, Bot A). */
interface Plan { main: PathId; second: PathId }

/** Gemeinsame Kosten-Nutzen-Logik für A und B. */
class PlannerBot extends Bot {
  protected diversity = 0.9;
  protected plans = new Map<number, Plan>();

  protected types(): string[] { return this.allowed; }

  /** Pfad (und Stufe ≤ 2), auf dem ein Turm Erkennung bekommt, sonst null. */
  protected detectPath(def: TowerDef): { path: PathId; level: number } | null {
    for (const p of PATHS) for (let k = 1; k <= 2; k++) if (computeStats(def, { A: 0, B: 0, C: 0, [p]: k }).erkennung) return { path: p, level: k };
    return null;
  }

  /** Bester 5/2-Plan nach Endkraft pro Kern; bei fehlender Erkennung bevorzugt einer mit Erkennungspfad. */
  protected choosePlan(def: TowerDef, wantDetect: boolean): Plan {
    const table = powerTable()?.[def.id];
    const det = wantDetect ? this.detectPath(def) : null;
    let best: { plan: Plan; score: number } | null = null;
    for (const main of PATHS) for (const second of PATHS) {
      if (main === second) continue;
      const lv: Record<PathId, number> = { A: 0, B: 0, C: 0 };
      lv[main] = 5; lv[second] = 2;
      let cost = this.g.priceAt(def, 0, 0);
      for (const p of PATHS) for (let k = 1; k <= lv[p]; k++) cost += upgradePrice(this.g.c, def, p, k, this.g.mode);
      const dps = table?.[`${lv.A}${lv.B}${lv.C}`]?.dps ?? 0;
      let score = (dps + 0.5 * buffShare(computeStats(def, lv)) * 50) / cost;
      if (det && (det.path === second || det.path === main)) score *= 1.6;
      if (!best || score > best.score) best = { plan: { main, second }, score };
    }
    return best!.plan;
  }

  protected planOf(t: Tower): Plan {
    let p = this.plans.get(t.id);
    if (!p) { p = this.choosePlan(t.def, false); this.plans.set(t.id, p); }
    return p;
  }

  protected candidates(needs: Needs, totals: Totals): (Action & { ratio: number })[] {
    const out: (Action & { ratio: number })[] = [];
    const counts = new Map<string, number>();
    for (const t of this.g.towers) if (t.owner === this.pid) counts.set(t.def.id, (counts.get(t.def.id) || 0) + 1);
    const wantDetect = needs.camo && totals.detect < 0.35 * totals.power;
    // neue Türme (Wert nach Lage: schon gut abgedeckter Weg zählt weniger)
    for (const id of this.types()) {
      const def = this.g.c.tower.get(id)!;
      const n = counts.get(id) || 0;
      const spot = this.bestSpot(def);
      if (!spot) continue;
      const s = computeStats(def, { A: 0, B: 0, C: 0 });
      let v = this.valueOf(def, "000", s, spot.x, spot.y, needs, totals);
      v *= Math.pow(this.diversity, n) * (0.35 + 0.65 * spot.quality);
      const price = this.price(def, spot.x, spot.y);
      // Erkennung fehlt: Bau plus Erkennungs-Upgrade als ein Paket bewerten
      const det = wantDetect ? this.detectPath(def) : null;
      if (det) {
        let cost = price;
        for (let k = 1; k <= det.level; k++) cost += upgradePrice(this.g.c, def, det.path, k, this.g.mode);
        const lv = { A: 0, B: 0, C: 0, [det.path]: det.level } as Record<PathId, number>;
        const dv = this.valueOf(def, `${lv.A}${lv.B}${lv.C}`, computeStats(def, lv), spot.x, spot.y, needs, totals);
        if (dv / cost > v / price) { out.push({ kind: "place", def, x: spot.x, y: spot.y, price: cost, value: dv, ratio: dv / cost, path: det.path }); continue; }
      }
      if (v <= 0) continue;
      out.push({ kind: "place", def, x: spot.x, y: spot.y, price, value: v, ratio: v / price });
    }
    // Eröffnung: Ein einzelner Turm, der fast alle Startkerne bindet, hält Runde 1 auf mehreren Wegen nicht.
    // Der erste Turm kostet deshalb höchstens die Hälfte der Kerne, sofern es einen solchen gibt.
    if (!counts.size) {
      const cap = OPENING_SHARE * this.me.kerne;
      const over = (a: Action) => this.price(a.def, a.x, a.y) > cap;
      if (out.some((a) => !over(a))) for (let i = out.length - 1; i >= 0; i--) if (over(out[i])) out.splice(i, 1);
    }
    // Upgrades entlang des Plans, mit Vorausschau: zählt erst Stufe 4 oder 5, lohnt auch Stufe 3
    for (const t of this.g.towers) {
      if (t.owner !== this.pid) continue;
      let plan = this.planOf(t);
      // Tarnung droht und der Nebenpfad ist noch frei: auf den Erkennungspfad umplanen
      if (wantDetect && !this.detects(t)) {
        const det = this.detectPath(t.def);
        if (det && det.path !== plan.main && det.path !== plan.second && t.levels[plan.second] === 0) {
          plan = { main: plan.main, second: det.path };
          this.plans.set(t.id, plan);
        }
      }
      this.bossSkip = this.bossBase?.entries.find((q) => q.tid === t.id) ?? null;
      const old = this.valueOf(t.def, `${t.levels.A}${t.levels.B}${t.levels.C}`, t.stats, t.x, t.y, needs, totals);
      for (const p of [plan.main, plan.second]) {
        const cap = p === plan.main ? 5 : 2;
        let cost = 0, bestRatio = 0, firstPrice = 0, firstValue = 0;
        const lv = { ...t.levels };
        for (let k = t.levels[p] + 1; k <= cap; k++) {
          if (!canUpgradePath(lv, p).ok) break;
          lv[p] = k;
          const step = this.g.upgradeCost(t, p, k);
          cost += step;
          let v = this.valueOf(t.def, `${lv.A}${lv.B}${lv.C}`, computeStats(t.def, lv), t.x, t.y, needs, totals) - old;
          if (k >= 4 && !t.abilityUnlocked) v += 0.25 * Math.max(old, 1); // Fähigkeit
          if (k === t.levels[p] + 1) { firstPrice = step; firstValue = v; }
          if (v > 0) bestRatio = Math.max(bestRatio, v / cost);
          if (cost > 6 * Math.max(this.me.kerne, 500)) break; // zu weit weg
        }
        if (bestRatio <= 0) continue;
        out.push({ kind: "upgrade", def: t.def, x: t.x, y: t.y, tower: t, path: p, price: firstPrice, value: firstValue, ratio: bestRatio });
      }
    }
    this.bossSkip = null;
    return out;
  }

  /** Im Kampf erst wieder rechnen, wenn so viele Kerne da sind (Zielpreis des letzten Zugs). */
  protected waitUntil = 0;

  act(inCombat: boolean): void {
    if (inCombat) {
      this.useAbilities();
      if (this.me.kerne < this.waitUntil) return;
    }
    this.waitUntil = 0;
    const needs = this.needs(3);
    this.updateWeight(needs);
    for (let guard = 0; guard < 40; guard++) {
      const totals = this.totals();
      const list = this.candidates(needs, totals);
      if (!list.length) { this.waitUntil = Infinity; return; }
      list.sort((a, b) => b.ratio - a.ratio);
      const money = this.me.kerne;
      const top = list[0];
      const income = 1.1 * this.me.verdient / Math.max(1, this.g.round - 1) + 40;
      // Gute Angebote (mindestens halb so effizient wie das beste): das erste bezahlbare kaufen.
      // Ist keins bezahlbar, aber eins in etwa drei Runden erreichbar, darauf sparen statt Schwaches zu kaufen.
      const good = list.filter((x) => x.ratio >= 0.5 * top.ratio);
      let affordable = good.find((x) => x.price <= money);
      // Boss oder Wächter steht unmittelbar bevor und das Team ist nicht bereit: nicht sparen
      const urgent = !!this.bossBase && this.bossBase.ready < BOSS_SAFE && needs.bossAhead <= 1;
      if (!affordable && urgent) affordable = list.find((x) => x.price <= money);
      if (!affordable) {
        const reach = good.filter((x) => x.price <= money + 3 * income);
        if (reach.length) { this.waitUntil = Math.min(...reach.map((x) => x.price)); return; }
        affordable = list.find((x) => x.price <= money);
        if (!affordable) { this.waitUntil = Math.min(...list.map((x) => x.price)); return; }
      }
      if (affordable.kind === "place") {
        if (!this.place(affordable.def, affordable.x, affordable.y)) return;
        const t = this.g.towers[this.g.towers.length - 1];
        const plan = this.choosePlan(t.def, !!affordable.path);
        this.plans.set(t.id, plan);
        // Erkennungs-Paket: gleich ausbauen, soweit das Geld reicht
        if (affordable.path) {
          const det = this.detectPath(t.def)!;
          if (det.path !== plan.main && det.path !== plan.second) this.plans.set(t.id, { main: plan.main === det.path ? plan.second : plan.main, second: det.path });
          while (t.levels[det.path] < det.level && this.upgrade(t, det.path)) { /* weiter */ }
        }
      } else if (!this.upgrade(affordable.tower!, affordable.path!)) return;
    }
  }
}

export class BotA extends PlannerBot {
  protected override diversity = 0.9;
}

export class BotB extends PlannerBot {
  readonly picks: string[];
  protected override diversity = 0.97;

  constructor(g: Game, pid: string, allowed: string[], seed: number) {
    super(g, pid, allowed, seed);
    const attackers = allowed.filter((id) => g.c.tower.get(id)!.angriff.typ !== "aura" && g.c.tower.get(id)!.platzierung === "land");
    const water = allowed.filter((id) => g.c.tower.get(id)!.platzierung === "wasser");
    const want = this.rng.int(3, 4);
    const picks: string[] = [];
    const pool = [...attackers, ...(g.map.def.wasser?.length ? water : [])];
    while (picks.length < want && pool.length) picks.push(pool.splice(Math.floor(this.rng.next() * pool.length), 1)[0]);
    // mindestens ein Turm gegen Flieger
    if (!picks.some((id) => g.c.tower.get(id)!.angriff.trifft.includes("luft"))) {
      const air = attackers.filter((id) => g.c.tower.get(id)!.angriff.trifft.includes("luft"));
      if (air.length) picks[picks.length - 1] = this.rng.pick(air);
    }
    this.picks = picks;
  }

  protected override types(): string[] {
    const t = [...this.picks];
    // Radar nur bei Bedarf und wenn kein gewählter Turm selbst erkennt
    if (this.allowed.includes("T10") && this.needs().camo && this.totals().detect === 0) t.push("T10");
    return t;
  }
}

export class BotC extends Bot {
  act(inCombat: boolean): void {
    if (inCombat) return; // baut nur zwischen den Runden
    for (let guard = 0; guard < 12; guard++) {
      const money = this.me.kerne;
      const mine = this.g.towers.filter((t) => t.owner === this.pid);
      // Hälfte der Zeit ein Upgrade an einem zufälligen Turm (bis Stufe 3), sonst ein neuer zufälliger Turm
      if (mine.length && this.rng.chance(0.5)) {
        const t = this.rng.pick(mine);
        const p = this.rng.pick(PATHS);
        if (t.levels[p] >= 3 || !canUpgradePath(t.levels, p).ok) continue;
        const price = this.g.upgradeCost(t, p, t.levels[p] + 1);
        if (price * 1.4 > money) return;
        this.upgrade(t, p);
      } else {
        const id = this.rng.pick(this.allowed);
        const def = this.g.c.tower.get(id)!;
        const price = towerPrice(def, this.g.mode);
        if (price * 1.4 > money) return;
        const list = this.spotsFor(def, Math.min(def.reichweite, 6));
        if (!list.length) continue;
        // zufälliger Platz in der unteren Hälfte der Abdeckungs-Rangliste (schwache Lage)
        for (let k = 0; k < 20; k++) {
          const c = list[Math.floor(list.length * (0.3 + 0.7 * this.rng.next()))];
          if (c && this.place(def, c.x, c.y)) break;
        }
      }
    }
  }
}

export function makeBot(kind: BotKind, g: Game, pid: string, allowed: string[], seed: number): Bot {
  if (kind === "A") return new BotA(g, pid, allowed, seed);
  if (kind === "B") return new BotB(g, pid, allowed, seed);
  return new BotC(g, pid, allowed, seed);
}

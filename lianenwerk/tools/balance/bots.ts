// Bot-Strategien für den Balance-Simulator (8.6).
//  A „Allrounder“: Kosten-Nutzen-Heuristik über alle freigeschalteten Türme, Standort nach Wegabdeckung,
//                  reagiert auf Camo, Luftschiffe und Immunitäten der nächsten Runden, nutzt Fähigkeiten.
//  B „Spezialist“: wie A, aber pro Lauf nur 3–4 Turmtypen; Erkennung per Upgrade oder Affendorf bei Bedarf.
//  C „Schwach“:    zufällige Türme an zufälligen Plätzen am Weg, Upgrades ohne Plan bis höchstens Stufe 3,
//                  hält Kerne zurück, ignoriert die Vorschau, nutzt keine Fähigkeiten.
//  D „Farmer“:     baut vor Runde 8 bis zu 3 Bananenplantagen und steckt danach fast alles in Türme (Teil 3).
// Darf ein Bot Plantagen bauen (T28 in der Turmliste), legt A bis zu 2 an, wenn sie sich rechnen. Ohne T28 ändert sich nichts.
import type { Game } from "../../packages/sim/src/game";
import type { Tower } from "../../packages/sim/src/entities";
import { canUpgradePath, staerkeVon, tempoStaerke, towerPrice, upgradePrice } from "../../packages/sim/src/balance";
import { bossWerte } from "../../packages/sim/src/bosse";
import { computeStats, type TowerStats } from "../../packages/sim/src/towerStats";
import { Rng, hashSeed } from "../../packages/sim/src/rng";
import { FOOTPRINT } from "../../packages/sim/src/map";
import { ertragProRunde, farmWerte } from "../../packages/sim/src/plantage";
import type { DamageType, PathId, TowerDef } from "../../packages/sim/src/types";
import type { RoundPreview } from "../../packages/sim/src/waves";
import { buffShare, powerAt, powerTable } from "./power";

export type BotKind = "A" | "B" | "C" | "D";
export const BOT_NAMES: Record<BotKind, string> = { A: "Allrounder", B: "Spezialist", C: "Schwach", D: "Farmer" };

const PATHS: PathId[] = ["A", "B", "C"];
const STEP = 0.5;

interface Sample { x: number; y: number; w: number }
interface Action { kind: "place" | "upgrade"; def: TowerDef; x: number; y: number; tower?: Tower; path?: PathId; price: number; value: number }

/** Was die nächsten Runden bringen (aus der Rundenvorschau). */
interface Needs {
  camo: boolean; immun: Map<DamageType, number>;
  /** Ballonarten, an denen etwas abprallt, je einmal (Blei, Schwarz, Lila …). */
  prallt: DamageType[][];
  /** Nächster großer Gegner in Sicht: Boss oder das zäheste Luftschiff der Runde. */
  boss: Grosser | null;
  /** In wie vielen Runden er kommt (0 = diese Runde). */
  bossAhead: number;
}
/** Was ein Boss oder Luftschiff aushält: Leben samt Kindern, Tempo und was an ihm abprallt. */
interface Grosser { id: string; hp: number; tempo: number; camo: boolean; immun: DamageType[] }
interface Totals { power: number; detect: number; s: number; z: number }
interface BossEntry { art: DamageType; z: number; len: number; detect: boolean; tid?: number }
/** Bereitschaft, ab der ein Boss als sicher gilt. */
const BOSS_SAFE = 1.3;
/** Anteil der Bananen, die ein Bot von Hand rechtzeitig einsammelt (Teil 3, Kapitel 7). Geldsack und Markt: alles. */
export const SAMMELQUOTE = 0.85;
/** So lange liegt eine Banane mindestens, bevor ein Bot sie holt (Ticks). */
const SAMMEL_VERZUG = 60;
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
  protected bossBase: { ziel: Grosser; entries: BossEntry[]; ready: number } | null = null;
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

  /** Bananen: Zufall und Entscheidungen getrennt vom übrigen Bot, damit Partien ohne Plantage gleich bleiben. */
  private farmRng: Rng | null = null;
  private entschieden = new Map<number, boolean>();
  sammelquote = SAMMELQUOTE;

  protected get zufallFarm(): Rng { return (this.farmRng ??= new Rng(hashSeed(this.g.runSeed, this.pid, "bananen"))); }

  /** Holt die eigenen Bananen (jede mit der Sammelquote) und Geldsäcke. Der Markt holt seine selbst. */
  sammeln(): void {
    const g = this.g;
    if (g.pickups.length) {
      const ids: number[] = [];
      for (const p of g.pickups) {
        if (p.faul || p.abholT >= 0 || p.alter < SAMMEL_VERZUG || g.towerById(p.tower)?.owner !== this.pid) continue;
        let holt = this.entschieden.get(p.id);
        if (holt === undefined) { holt = this.zufallFarm.chance(this.sammelquote); this.entschieden.set(p.id, holt); }
        if (holt) ids.push(p.id);
      }
      if (ids.length) g.command({ c: "collectPickups", p: this.pid, ids });
    }
    for (const t of g.towers) if (t.farm && t.farm.sack > 0 && t.owner === this.pid) g.command({ c: "collectBankSack", p: this.pid, id: t.id });
  }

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

  protected syncCaches(): void {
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
    const n: Needs = { camo: false, immun: new Map(), prallt: [], boss: null, bossAhead: 99 }, arten = new Set<string>();
    for (let r = this.g.round; r <= this.g.round + ahead; r++) {
      const p = this.preview(r);
      if (!p) continue;
      if (p.modifikatoren.includes("camo")) n.camo = true;
      if (!n.boss && (p.boss || p.luftschiff)) { n.boss = this.grosser(p, r); n.bossAhead = r - this.g.round; }
      for (const a of p.immun) n.immun.set(a, (n.immun.get(a) || 0) + 1);
      for (const t of p.typen) { const im = this.g.c.units.get(t.id)!.immun; if (im.length && !arten.has(t.id)) { arten.add(t.id); n.prallt.push(im); } }
    }
    for (const e of this.g.enemies) if (e.alive && e.camo) n.camo = true;
    return n;
  }

  /** Der zäheste Gegner einer Runde. Mehrere Luftschiffe kommen nacheinander, deshalb zählt ihre Anzahl nur zum Teil. */
  private grosser(p: RoundPreview, r: number): Grosser | null {
    const c = this.g.c, m = this.g.mode;
    if (p.boss) {
      const b = c.boss.get(p.boss.id)!, u = c.units.get(b.id)!, w = bossWerte(b, p.boss.stufe, !!m.boss?.elite, 1);
      return { id: b.id, hp: w.huelle + w.schild + w.schwanz, tempo: (m.boss?.elite ? b.tempoElite : b.tempo)[p.boss.stufe - 1], camo: u.camo, immun: u.immun };
    }
    let best: Grosser | null = null;
    for (const t of p.typen) {
      const u = c.units.get(t.id)!;
      if (u.kind !== "luftschiff") continue;
      const hp = staerkeVon(c, u.id, t.mods, r, m.luftschiffFaktor ?? 1) * Math.sqrt(t.anzahl);
      if (!best || hp > best.hp) best = { id: u.id, hp, tempo: u.tempo * tempoStaerke(r), camo: u.camo || t.mods.includes("camo"), immun: u.immun };
    }
    return best;
  }

  /** So viel der Kampfkraft soll Camo sehen; ab Runde 42 kommen Regenbogen-, ab Runde 60 Keramik-Ballons mit Camo in Massen. */
  protected get camoAnteil(): number { return this.g.round < 38 ? 0.35 : this.g.round < 60 ? 0.5 : 0.65; }
  protected detects(t: Tower): boolean { return t.stats.erkennung || t.buffDetect; }

  protected bid(def: TowerDef, combo: string, x: number, y: number, s: TowerStats, needs: Needs, totals: Totals): number {
    const len = this.lenInRange(x, y, Math.min(s.reichweite, 40));
    let v = (1 - this.wz) * powerAt(def.id, combo, s, len, 0) + this.wz * powerAt(def.id, combo, s, len, 1);
    if (v > 0) {
      const im = needs.immun.get(s.art) || 0;
      if (im) v *= Math.max(0.45, 1 - 0.18 * im);
      else if (needs.immun.size) v *= 1.1;
    }
    // Boss oder Luftschiff in Sicht und das Team noch nicht bereit: Grenznutzen für die Bereitschaft
    const bb = this.bossBase;
    if (bb && bb.ready < BOSS_SAFE) {
      const e = this.bossEntry(def, combo, s, x, y);
      if (e) {
        const list = bb.entries.filter((q) => q !== this.bossSkip);
        const r = this.bossReadiness(bb.ziel, [...list, e]);
        const base = this.bossSkip ? this.bossReadiness(bb.ziel, list) : bb.ready;
        const gain = Math.max(0, Math.min(BOSS_SAFE, r) - Math.min(BOSS_SAFE, base));
        v += 2.5 * gain * Math.max(totals.power, 20);
      }
    }
    if (needs.camo && s.erkennung) {
      // Erkennung zählt bis zur Lücke im Team, höchstens mit der eigenen Kraft des Turms
      const gap = this.camoAnteil * Math.max(totals.power, 12) - totals.detect;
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
    let power = 0, detect = 0, s = 0, z = 0;
    for (const t of this.g.towers) {
      if (t.owner !== this.pid) continue;
      const p = this.effPower(t);
      power += p;
      s += this.effPower(t, 0);
      z += this.effPower(t, 1);
      if (this.detects(t)) detect += p;
    }
    return { power, detect, s, z };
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
   * Wie gut ist das Team auf einen Boss oder ein Luftschiff vorbereitet? Leben geteilt durch den Schaden der wirksamen
   * Türme über den ganzen Weg; bei Camo zählen nur Erkenner. 1 heißt: fällt knapp vor dem Herzbaum.
   */
  protected bossReadiness(u: Grosser, entries: BossEntry[] = this.bossEntries()): number {
    const speed = Math.max(0.05, u.tempo * this.g.c.balance.grundTempo * this.g.mode.tempoFaktor);
    let d = 0;
    for (const e of entries) if ((!u.camo || e.detect) && !u.immun.includes(e.art)) d += e.z * (e.len / speed);
    // Abgleich mit Partien: Ziele wechseln, Kinder und Nachbarn lenken ab, im Mittel kommen ~75 % an
    return (d * 0.75) / u.hp;
  }

  /** Einzelziel-Gewicht nach Lage: ein Boss oder Luftschiff in Sicht, auf den das Team nicht vorbereitet ist, hebt es stark. */
  protected updateWeight(needs: Needs): void {
    this.wz = 0.4;
    const t = this.totals();
    const lack = (t.s - t.z) / (t.s + t.z + 1);
    let w = 0.35 + 0.3 * lack;
    this.bossBase = null;
    if (needs.boss) {
      const entries = this.bossEntries();
      const ready = this.bossReadiness(needs.boss, entries);
      this.bossBase = { ziel: needs.boss, entries, ready };
      if (ready < BOSS_SAFE) w += 0.2;
    }
    this.wz = Math.min(0.9, Math.max(0.15, w));
  }

  /** Wert eines Unterstützers (Buff auf Nachbarn, Erkennung). */
  protected supportValue(def: TowerDef, s: TowerStats, x: number, y: number, needs: Needs, totals: Totals): number {
    let v = 0;
    const share = buffShare(s);
    if (share > 0 && s.auraRadius > 0) {
      let near = 0;
      for (const t of this.g.towers) if (t.owner === this.pid && (t.x - x) ** 2 + (t.y - y) ** 2 <= s.auraRadius ** 2) near += this.effPower(t);
      v += share * near;
    }
    if (s.buff.erkennung === true && needs.camo) {
      // Affendorf: macht die Nachbarn zu Erkennern, bis zur Lücke im Team
      const gap = this.camoAnteil * Math.max(totals.power, 12) - totals.detect;
      let blind = 0;
      for (const t of this.g.towers) if (t.owner === this.pid && !this.detects(t) && (t.x - x) ** 2 + (t.y - y) ** 2 <= s.auraRadius ** 2) blind += this.effPower(t);
      if (gap > 0) v += 1.5 * Math.min(gap, blind);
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

  /** Spielt mit Held und achtet auf die Vorschau: Kommen Camo-Ballons, sorgt er zuerst für Türme, die sie sehen. */
  vorausschauend = false;
  protected sehende(): number { return this.g.towers.filter((t) => t.owner === this.pid && !t.def.held && this.detects(t)).length; }
  /** Ab so vielen Türmen, die Camo sehen, spart der Bot nicht mehr dafür: Mit nur einem Leben braucht es zwei. */
  protected get genugSehende(): number { return this.g.baseLives <= 1 ? 2 : 1; }
  private lebenBeimHeld = Infinity;
  /** Setzt den Helden, sobald das Geld reicht. Liefert true, solange der Bot dafür spart (höchstens drei Runden und nur, wenn nichts durchkommt). */
  spartAufHeld(id: string): boolean {
    const def = this.g.c.tower.get(id)!, leck = this.g.lives < this.lebenBeimHeld && this.lebenBeimHeld !== Infinity;
    this.lebenBeimHeld = this.g.lives;
    if (this.g.towers.some((t) => t.owner === this.pid && t.def.held)) return false;
    if (this.needs(3).camo && this.sehende() < this.genugSehende) return false;
    const fehlt = this.price(def, 0, 0) - this.me.kerne, jeRunde = this.me.verdient / Math.max(1, this.g.round - (this.g.mode.startRunde ?? 1)) + 40;
    if (fehlt > 0) return !leck && fehlt <= 3 * jeRunde;
    const spot = this.bestSpot(def);
    if (spot) this.place(def, spot.x, spot.y);
    return false;
  }

  protected place(def: TowerDef, x: number, y: number): boolean {
    const price = this.price(def, x, y);
    const r = this.g.command({ c: "place", p: this.pid, tower: def.id, x, y });
    if (r.ok) this.spent.set(def.id, (this.spent.get(def.id) || 0) + price);
    return r.ok;
  }

  /** Turm-XP: Stufen, die dieser Spieler noch nicht freigeschaltet hat (fehlt = alles frei). */
  gesperrt?: (typ: string, path: PathId, stufe: number) => boolean;

  protected upgrade(t: Tower, path: PathId): boolean {
    if (this.gesperrt?.(t.def.id, path, t.levels[path] + 1)) return false;
    const price = this.g.upgradeCost(t, path, t.levels[path] + 1);
    const r = this.g.command({ c: "upgrade", p: this.pid, id: t.id, path });
    if (r.ok) this.spent.set(t.def.id, (this.spent.get(t.def.id) || 0) + price);
    return r.ok;
  }

  /** Fähigkeiten zünden, wenn viel los ist oder ein Boss oder Luftschiff unterwegs ist. */
  protected useAbilities(): void {
    let alive = 0, lead: { x: number; y: number; d: number } | null = null, big = false;
    for (const e of this.g.enemies) {
      if (!e.alive) continue;
      alive++;
      if (e.def.kind !== "ballon") big = true;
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

  protected types(): string[] { return this.kampf; }
  /** Türme außer der Plantage; für sie gilt die eigene Rechnung in wirtschaft(). */
  private readonly kampf = this.allowed.filter((id) => !this.g.c.tower.get(id)!.angriff.spezial?.plantage);

  // ---------------- Plantagen (Teil 3) ----------------

  /** Höchstens so viele Plantagen baut dieser Bot (0, wenn er T28 nicht hat). */
  protected farmMax = 0;
  /** Anteil des Startgelds, der vor Runde 1 zurückgelegt wird. */
  protected farmStart = 0;
  /** Zurückgelegtes Geld für die nächste Plantage oder deren Ausbau. */
  protected topf = 0;
  private verdientBisher = 0;
  private lebenVorher = Infinity;
  private rundeVorher = 0;
  private sicherLetzte = true;
  private farmPlaene = new Map<number, Plan>();
  private farmPlatz: { x: number; y: number }[] | null = null;

  /** Geld für Türme. */
  protected geld(): number { return this.me.kerne - this.topf; }

  /** Anteil des laufenden Einkommens, der in den Topf geht, und wie schnell sich ein Kauf bezahlt machen muss (Anteil der Restrunden). */
  protected farmRegel(_anzahl: number): { anteil: number; frist: number } { return { anteil: 0.4, frist: 0.4 }; }

  private meineFarmen(): Tower[] { return this.g.towers.filter((t) => t.farm && t.owner === this.pid); }

  /** Sekunden je Runde, wie der Bot sie bisher erlebt hat (Spätrunden dauern länger als frühe). */
  private rundenSek(): number { return this.g.round > 3 ? Math.max(25, this.g.fx.t / (this.g.round - 1)) : 40; }

  private ertrag(lv: Record<PathId, number>): number {
    const def = this.g.c.tower.get("T28")!;
    return ertragProRunde(farmWerte(computeStats(def, lv)), this.g.mode, this.rundenSek(), this.sammelquote);
  }

  /** Ausbauplan einer Plantage: der Vollausbau mit dem besten Gewinn über die Restrunden; fast gleich gute zieht der Bot aus dem Hut. */
  private farmPlan(t: Tower): Plan {
    let p = this.farmPlaene.get(t.id);
    if (p) return p;
    const rest = this.g.mode.runden - this.g.round + 1;
    const alle = PATHS.flatMap((main) => PATHS.filter((x) => x !== main).map((second) => {
      const lv = { A: 0, B: 0, C: 0, [main]: 5, [second]: 2 } as Record<PathId, number>;
      let kosten = 0;
      for (const q of PATHS) for (let k = 1; k <= lv[q]; k++) kosten += upgradePrice(this.g.c, t.def, q, k, this.g.mode);
      return { main, second, gewinn: this.ertrag(lv) * rest - kosten };
    }));
    const best = Math.max(...alle.map((a) => a.gewinn));
    const gut = alle.filter((a) => a.gewinn >= best - 0.2 * Math.abs(best));
    p = this.zufallFarm.pick(gut);
    this.farmPlaene.set(t.id, p);
    return p;
  }

  /** Bester nächster Kauf für die Wirtschaft: Plantage oder Ausbau mit der kürzesten Zeit, bis er bezahlt ist. */
  private farmKauf(): { t: Tower | null; path: PathId | null; preis: number; runden: number } | null {
    const farmen = this.meineFarmen();
    let best: { t: Tower | null; path: PathId | null; preis: number; runden: number } | null = null;
    const def = this.g.c.tower.get("T28")!;
    if (farmen.length < this.farmMax && this.farmSpot()) {
      const preis = towerPrice(def, this.g.mode);
      best = { t: null, path: null, preis, runden: preis / this.ertrag({ A: 0, B: 0, C: 0 }) };
    }
    for (const t of farmen) {
      const plan = this.farmPlan(t), jetzt = this.ertrag(t.levels);
      for (const p of [plan.main, plan.second]) {
        const lv = { ...t.levels };
        let kosten = 0, erster = 0;
        for (let k = t.levels[p] + 1; k <= (p === plan.main ? 5 : 2); k++) {
          if (!canUpgradePath(lv, p).ok || this.gesperrt?.(t.def.id, p, k)) break;
          lv[p] = k;
          const preis = this.g.upgradeCost(t, p, k);
          kosten += preis;
          if (!erster) erster = preis;
          const mehr = this.ertrag(lv) - jetzt;
          if (mehr > 0 && (!best || kosten / mehr < best.runden)) best = { t, path: p, preis: erster, runden: kosten / mehr };
        }
      }
    }
    return best;
  }

  /** Platz für eine Plantage: möglichst weit weg vom Weg, damit sie den Türmen keine guten Plätze nimmt. */
  private farmSpot(): { x: number; y: number } | null {
    const def = this.g.c.tower.get("T28")!, r = FOOTPRINT[def.fussabdruck];
    if (!this.farmPlatz) {
      const l: { x: number; y: number; w: number }[] = [];
      for (let x = 1; x < 31.6; x += 0.5) for (let y = 1; y < 17.6; y += 0.5) {
        if (this.g.map.checkPlacement(def, x, y, [], this.g.removed) === null) l.push({ x, y, w: this.lenInRange(x, y, 4) });
      }
      this.farmPlatz = l.sort((a, b) => a.w - b.w);
    }
    this.syncCaches();
    return this.farmPlatz.find((c) => !this.occupied(c.x, c.y, r)) ?? null;
  }

  /** Legt einen Teil des Einkommens zurück und kauft Plantagen und deren Ausbau, solange die Verteidigung hält. */
  protected wirtschaft(needs: Needs): void {
    const g = this.g, me = this.me;
    if (g.round !== this.rundeVorher) {
      this.sicherLetzte = g.lives >= this.lebenVorher || this.rundeVorher === 0;
      this.lebenVorher = g.lives;
      this.rundeVorher = g.round;
    }
    const neu = me.verdient - this.verdientBisher;
    this.verdientBisher = me.verdient;
    // Zuerst die Verteidigung: Leben verloren oder ein Boss steht an und das Team ist nicht bereit
    const boss = !!this.bossBase && this.bossBase.ready < BOSS_SAFE && needs.bossAhead <= 2;
    if (g.round < 2) { this.topf = this.farmStart * me.kerne; return; }
    if (!this.sicherLetzte || g.lives < this.lebenVorher || boss) { this.topf = 0; return; }
    for (let guard = 0; guard < 12; guard++) {
      const kauf = this.farmKauf(), regel = this.farmRegel(this.meineFarmen().length);
      const rest = g.mode.runden - g.round + 1;
      if (!kauf || kauf.runden > regel.frist * rest) { this.topf = 0; return; }
      this.topf = Math.min(me.kerne, kauf.preis, this.topf + (guard ? 0 : neu * regel.anteil));
      if (this.topf < kauf.preis) return;
      const ok = kauf.t ? this.upgrade(kauf.t, kauf.path!) : ((spot) => !!spot && this.place(g.c.tower.get("T28")!, spot.x, spot.y))(this.farmSpot());
      this.topf = 0;
      if (!ok) return;
    }
  }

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

  private planCache = new Map<string, Plan>();
  /** Plan für einen Turm, der noch nicht steht. */
  protected planFuer(def: TowerDef): Plan {
    let p = this.planCache.get(def.id);
    if (!p) { p = this.choosePlan(def, false); this.planCache.set(def.id, p); }
    return p;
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
    const wantDetect = needs.camo && totals.detect < this.camoAnteil * totals.power;
    // Geplant wird, was in etwa acht Runden bezahlbar ist.
    const weit = this.me.kerne + 8 * this.einkommen();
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
      // Vorausblick wie bei den Upgrades: Mancher Turm lohnt erst mit Stufe 3 oder 4 seines Hauptpfads
      let ratio = v > 0 ? v / price : 0;
      // … aber erst, wenn kein gleicher Turm mehr auf seinen Ausbau wartet
      const offen = this.g.towers.some((t) => t.owner === this.me.id && t.def.id === def.id && Math.max(t.levels.A, t.levels.B, t.levels.C) < 3);
      if (offen && s.schaden <= 0) continue; // Klebstoff allein hält nichts auf: erst den einen ausbauen, dann der nächste
      if (!this.isSupport(def) && !offen) {
        const lage = Math.pow(this.diversity, n) * (0.35 + 0.65 * spot.quality), main = this.planFuer(def).main, lv = { A: 0, B: 0, C: 0 };
        let cost = price;
        for (let k = 1; k <= 5; k++) {
          if (this.gesperrt?.(def.id, main, k)) break;
          cost += upgradePrice(this.g.c, def, main, k, this.g.mode);
          if (cost > weit) break;
          lv[main] = k;
          ratio = Math.max(ratio, (lage * this.valueOf(def, `${lv.A}${lv.B}${lv.C}`, computeStats(def, lv), spot.x, spot.y, needs, totals)) / cost);
        }
      }
      if (ratio <= 0) continue;
      out.push({ kind: "place", def, x: spot.x, y: spot.y, price, value: v, ratio });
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
      if (t.owner !== this.pid || t.farm || t.def.held) continue;
      let plan = this.planOf(t);
      // Camo droht und der Nebenpfad ist noch frei: auf den Erkennungspfad umplanen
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
          if (!canUpgradePath(lv, p).ok || this.gesperrt?.(t.def.id, p, k)) break;
          lv[p] = k;
          const step = this.g.upgradeCost(t, p, k);
          cost += step;
          let v = this.valueOf(t.def, `${lv.A}${lv.B}${lv.C}`, computeStats(t.def, lv), t.x, t.y, needs, totals) - old;
          if (k >= 4 && !t.abilityUnlocked) v += 0.25 * Math.max(old, 1); // Fähigkeit
          if (k === t.levels[p] + 1) { firstPrice = step; firstValue = v; }
          if (v > 0) bestRatio = Math.max(bestRatio, v / cost);
          if (cost > weit) break; // zu weit weg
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
  /** Runde, in der zuletzt Leben verloren gingen, und der Stand der Leben beim letzten Zug. */
  private leckRunde = -9;
  private leben = Infinity;

  /** Es kommen Ballons durch (diese oder letzte Runde): Dann spart kein Spieler auf ein teures Upgrade, er baut nach. */
  protected leck(): boolean {
    if (this.g.lives < this.leben) this.leckRunde = this.g.round;
    this.leben = this.g.lives;
    if (this.g.baseLives <= 1) return true; // ein Leben: nie auf Teures sparen
    return this.g.round - this.leckRunde <= 1;
  }

  /** Kommt dieser Ausbaustand durch, obwohl die Arten in `immun` abprallen? */
  private knackt(s: TowerStats, immun: DamageType[]): boolean {
    const d = s.spezial.get("durchbruch");
    return s.schaden > 0 && (!immun.includes(s.art) || d?.art === s.art || (Array.isArray(d?.arten) && (d.arten as string[]).includes(s.art)));
  }

  /**
   * Prallt an kommenden Ballons fast alles ab, was dasteht (Blei gegen Pfeile), kauft der Bot zuerst, was sie knackt:
   * einen neuen Turm oder das passende Upgrade, je nachdem, was billiger ist. False, solange er dafür spart.
   */
  private gegenImmune(needs: Needs): boolean {
    for (const immun of needs.prallt) for (let guard = 0; guard < 3; guard++) {
      const mine = this.g.towers.filter((t) => t.owner === this.pid && !t.farm && t.stats.schaden > 0);
      if (!mine.length) return true;
      const alle = mine.reduce((n, t) => n + this.effPower(t), 0), gut = mine.filter((t) => this.knackt(t.stats, immun));
      // Ein einzelner Turm reicht nicht, wenn die Bleikugeln dicht hintereinander kommen
      if (gut.length >= (this.g.round < 26 ? 1 : this.g.round < 40 ? 2 : 3) && gut.reduce((n, t) => n + this.effPower(t), 0) >= 0.25 * alle) break;
      let best: { preis: number; kauf: () => boolean } | null = null;
      for (const id of this.types()) {
        const d = this.g.c.tower.get(id)!, preis = this.price(d, 0, 0);
        if ((best && preis >= best.preis) || !this.knackt(computeStats(d, { A: 0, B: 0, C: 0 }), immun)) continue;
        const spot = this.bestSpot(d);
        if (spot) best = { preis, kauf: () => this.place(d, spot.x, spot.y) };
      }
      for (const t of mine) {
        if (t.def.held || gut.includes(t)) continue;
        for (const p of PATHS) {
          const lv = { ...t.levels };
          let preis = 0;
          while (lv[p] < 3 && canUpgradePath(lv, p).ok) {
            lv[p]++; preis += this.g.upgradeCost(t, p, lv[p]);
            if (!this.knackt(computeStats(t.def, lv), immun)) continue;
            if (!best || preis < best.preis) { const ziel = lv[p]; best = { preis, kauf: () => { while (t.levels[p] < ziel) if (!this.upgrade(t, p)) return false; return true; } }; }
            break;
          }
        }
      }
      if (!best) break;
      if (best.preis > this.geld()) return best.preis > this.geld() + 3 * this.einkommen();
      if (!best.kauf()) break;
    }
    return true;
  }

  /** Kommen Camo-Ballons, müssen zuerst zwei Türme sie sehen. Liefert false, solange dafür gespart wird. */
  private erkennungZuerst(): boolean {
    for (let guard = 0; guard < 6; guard++) {
      const sehen = this.sehende(), reicht = sehen >= this.genugSehende;
      if (sehen > this.genugSehende) return true;
      let best: { t: Tower; path: PathId; preis: number } | null = null;
      for (const t of this.g.towers) {
        if (t.owner !== this.pid || t.def.held || t.farm || this.detects(t)) continue;
        const det = this.detectPath(t.def);
        if (!det || !canUpgradePath(t.levels, det.path).ok) continue;
        let preis = 0;
        for (let k = t.levels[det.path] + 1; k <= det.level; k++) preis += this.g.upgradeCost(t, det.path, k);
        if (!best || preis < best.preis) best = { t, path: det.path, preis };
      }
      // Oder ein neuer Turm, der sie von Anfang an sieht (Ninja-Affe)
      const neu = this.types().map((id) => this.g.c.tower.get(id)!).filter((d) => computeStats(d, { A: 0, B: 0, C: 0 }).erkennung && this.bestSpot(d))
        .map((d) => ({ d, spot: this.bestSpot(d)!, preis: this.price(d, 0, 0) })).sort((a, b) => a.preis - b.preis)[0];
      // Solange noch keiner sie sieht, zählt nur, was am schnellsten geht; danach ist ein ganzer Turm etwas mehr wert als ein Upgrade
      const wert = sehen ? 0.7 : 1, preis = Math.min(best?.preis ?? Infinity, neu ? wert * neu.preis : Infinity);
      if (preis === Infinity) return true;
      if (neu && wert * neu.preis <= preis) {
        if (neu.preis <= this.geld()) { if (!this.place(neu.d, neu.spot.x, neu.spot.y)) return true; continue; }
        return reicht || neu.preis > this.geld() + 3 * this.einkommen();
      }
      if (!best) return true;
      if (best.preis > this.geld()) return reicht || best.preis > this.geld() + 3 * this.einkommen();
      const plan = this.planOf(best.t);
      if (best.path !== plan.main && best.path !== plan.second) this.plans.set(best.t.id, { main: plan.main, second: best.path });
      while (!this.detects(best.t) && this.upgrade(best.t, best.path)) { /* bis er sie sieht */ }
    }
    return true;
  }

  /** Einkommen je Runde, wie der Bot es bisher erlebt hat. */
  protected einkommen(): number { return 1.1 * this.me.verdient / Math.max(1, this.g.round - 1) + 40; }

  act(inCombat: boolean): void {
    const leck = this.leck();
    if (inCombat) {
      this.useAbilities();
      if (this.geld() < this.waitUntil && !this.farmMax && !leck) return;
    }
    const needs = this.needs(3);
    this.updateWeight(needs);
    if (this.farmMax) { this.wirtschaft(needs); if (inCombat && this.geld() < this.waitUntil) return; }
    this.waitUntil = 0;
    if ((this.vorausschauend && needs.camo && !this.erkennungZuerst()) || !this.gegenImmune(needs)) return;
    for (let guard = 0; guard < 40; guard++) {
      const totals = this.totals();
      const list = this.candidates(needs, totals);
      if (!list.length) { this.waitUntil = Infinity; return; }
      list.sort((a, b) => b.ratio - a.ratio);
      const money = this.geld();
      const top = list[0];
      const income = this.einkommen();
      // Gute Angebote (mindestens halb so effizient wie das beste): das erste bezahlbare kaufen.
      // Ist keins bezahlbar, aber eins in etwa drei Runden erreichbar, darauf sparen statt Schwaches zu kaufen.
      const good = list.filter((x) => x.ratio >= 0.5 * top.ratio);
      let affordable = good.find((x) => x.price <= money);
      // Boss oder Luftschiff steht unmittelbar bevor und das Team ist nicht bereit: nicht sparen
      const urgent = !!this.bossBase && this.bossBase.ready < BOSS_SAFE && needs.bossAhead <= 1;
      if (!affordable && urgent) affordable = list.find((x) => x.price <= money);
      // Es kommt etwas durch: das kaufen, was sofort am meisten bringt
      if (leck && !affordable) {
        const sofort = list.filter((x) => x.price <= money && x.value > 0).sort((a, b) => b.value / b.price - a.value / a.price);
        if (!sofort.length) { this.waitUntil = Math.min(...list.map((x) => x.price)); return; }
        affordable = sofort[0];
      }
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
  protected override farmMax = this.allowed.includes("T28") ? 2 : 0;
}

/**
 * „Nur Farmen“ als Strategie: so früh wie möglich drei Plantagen, danach fließt fast alles in Türme.
 * Der Auftrag nennt „vor Runde 8“. Bis Ende Runde 7 kommen auf Mittel aber nur rund 1.250 Bananen zusammen, das reicht höchstens
 * für eine. Deshalb legt er bis Runde 20 alles für die drei Plantagen zurück, solange er keine Leben verliert.
 */
export class BotD extends PlannerBot {
  protected override diversity = 0.9;
  protected override farmMax = this.allowed.includes("T28") ? 3 : 0;
  protected override farmStart = 0.55;
  protected override farmRegel(anzahl: number): { anteil: number; frist: number } {
    if (anzahl < 3 && this.g.round < 20) return { anteil: 0.9, frist: 1 };
    if (anzahl < this.farmMax) this.farmMax = anzahl; // zu spät für weitere
    return { anteil: 0.15, frist: 0.3 };
  }
}

export class BotB extends PlannerBot {
  readonly picks: string[];
  protected override diversity = 0.97;

  constructor(g: Game, pid: string, allowed: string[], seed: number) {
    super(g, pid, allowed, seed);
    const attackers = allowed.filter((id) => g.c.tower.get(id)!.angriff.typ !== "aura" && g.c.tower.get(id)!.platzierung !== "wasser");
    const water = allowed.filter((id) => g.c.tower.get(id)!.platzierung === "wasser");
    const want = this.rng.int(3, 4);
    const picks: string[] = [];
    const pool = [...attackers, ...(g.map.def.wasser?.length ? water : [])];
    while (picks.length < want && pool.length) picks.push(pool.splice(Math.floor(this.rng.next() * pool.length), 1)[0]);
    // mindestens ein Turm, der auch Gondeln trifft
    if (!picks.some((id) => g.c.tower.get(id)!.angriff.trifft.includes("luft"))) {
      const air = attackers.filter((id) => g.c.tower.get(id)!.angriff.trifft.includes("luft"));
      if (air.length) picks[picks.length - 1] = this.rng.pick(air);
    }
    this.picks = picks;
  }

  protected override types(): string[] {
    const t = [...this.picks];
    // Getarnte in Sicht und niemand erkennt sie: Ninja-Affe (von Anfang an), davor der Wurfpfeilaffe mit „Verbesserte Sicht“
    if (this.needs().camo && this.totals().detect === 0) { const id = this.allowed.includes("T16") ? "T16" : "T01"; if (!t.includes(id)) t.push(id); }
    return t;
  }
}

export class BotC extends Bot {
  act(inCombat: boolean): void {
    if (inCombat) return; // baut nur zwischen den Runden
    for (let guard = 0; guard < 12; guard++) {
      const money = this.me.kerne;
      const mine = this.g.towers.filter((t) => t.owner === this.pid && !t.def.held);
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
  // B und C wählen ihre Türme zufällig und kennen keine Wirtschaft
  if (kind === "B" || kind === "C") allowed = allowed.filter((id) => id !== "T28");
  if (kind === "A") return new BotA(g, pid, allowed, seed);
  if (kind === "B") return new BotB(g, pid, allowed, seed);
  if (kind === "D") return new BotD(g, pid, allowed, seed);
  return new BotC(g, pid, allowed, seed);
}

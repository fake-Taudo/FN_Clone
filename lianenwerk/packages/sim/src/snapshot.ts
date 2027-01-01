// Kompakte Zustandsbilder für das Rendering (Solo-Worker) und das Netz (Koop).
import { AB_SUPER } from "./balance";
import { fristRunde } from "./bosse";
import { canUpgradePath } from "./balance";
import type { Game, GameEvent, Phase } from "./game";
import type { TargetMode, Tower } from "./entities";
import { DAMAGE_TYPES, type PathId } from "./types";
import type { RoundPreview } from "./waves";
import { targetModesFor } from "./towerAI";
import { abilityCooldown, abilityDuration, needsPoint } from "./abilities";
import { opferStufe } from "./besonderes";
import { heldMax, heldStufenPreis, heldXpBis } from "./helden";
import { speedOf } from "./enemyAI";
import { farmWerte } from "./plantage";

export const EN_STRIDE = 10; // id, unit, x, y, dir, flags, hpFrac, speed, Schild- oder Panzeranteil 0–1, kartenBits (EX)
export const PR_STRIDE = 8; // id, kind, x, y, angle, speed (Zellen/s), z (Wurfhöhe in Zellen), look
export const TW_STRIDE = 8; // id, aim, ticksSinceShot, abilityCd, abilityT, stunT, focusT, abilityCd2 (Helden) bzw. 1 mit Trank
export const ZN_STRIDE = 7; // id, kind, x, y, r, restAnteil, artIndex
export const DR_STRIDE = 7; // towerId, x, y, Winkel, Art (begleiter.ts), Nummer, Zeit seit dem letzten Schuss (s, höchstens 4)
export const BM_STRIDE = 6; // towerId, x1, y1, x2, y2, artIndex

/** Statusbits der Ballons (Float32 trägt ganze Zahlen bis 2^24 exakt). */
export const EF = {
  flying: 1, hidden: 2, regen: 4, fort: 8, super: 16, marked: 32, slowed: 64, frozen: 128,
  burning: 256, acid: 512, rooted: 1024, hacked: 2048, sticky: 4096, weak: 8192, flash: 16384, shield: 32768, camo: 65536,
  invuln: 1 << 17, zombie: 1 << 18, halt: 1 << 19, reverse: 1 << 20, rust: 1 << 21, revealed: 1 << 22,
} as const;

/** Kartenbezogene Bits der Ballons (zehntes Feld). */
export const EX = { cable: 1, portal: 2, sog: 16, tunnel: 32 } as const;
/** Säure-Stapel (0–3) stecken in den Bits 2–3 des zehnten Felds (15.2: Stapelpunkte über dem Kopf). */
export const EX_ACID_SHIFT = 2;

export interface BossHud {
  id: number;
  unit: string;
  name: string;
  kind: "luftschiff" | "boss";
  hp: number;
  hpMax: number;
  /** Bosse: Stufe 1–5 und Elite. */
  stufe: number;
  elite: boolean;
  /** Schon ausgelöste Totenköpfe und ihre Marken (Anteil der Hülle). */
  phase: number;
  marks: number[];
  immun: string[];
  /** Turmgruppe, die gerade nichts ausrichtet (Dreadbloon). */
  klasse: string | null;
  /** Panzer oder Schild (beim Diamondback der am Schwanz) und Hitze, je 0–1; -1: hat keinen. */
  schild: number;
  hitze: number;
  unverwundbar: boolean;
  /** So lange nimmt er doppelten Schaden (Sekunden). */
  offen: number;
  /** Boss-Kampf: letzte Runde, bis zu der diese Stufe besiegt sein muss. */
  frist: number;
}

export interface TowerView {
  id: number;
  typ: string;
  x: number;
  y: number;
  r: number;
  owner: string;
  /** Koop: Mitspieler dürfen helfen (Upgrades mit eigenem Geld, Zielmodus). */
  shared: boolean;
  levels: Record<PathId, number>;
  target: TargetMode;
  invested: number;
  sell: number;
  range: number;
  minRange: number;
  /** Unterstützer: Aura statt Reichweite. */
  support: boolean;
  /** Radius der Aura/des Felds (0 = keiner). */
  aura: number;
  detects: boolean;
  abilityUnlocked: boolean;
  abilityMax: number;
  abilityDur: number;
  /** Fähigkeit braucht einen Zielpunkt auf der Karte. */
  abilityPoint: boolean;
  /** Nur Helden: Stufe, XP im Schritt zur nächsten Stufe und Preis für den Sofortkauf (null auf der höchsten Stufe). */
  held?: HeldView;
  targetModes: TargetMode[];
  /** Verwandelt (Fanclub): 1 Superaffe, 2 Plasmaaffe. */
  form?: number;
  /** Gefrorenes Wasser: Radius, in dem Landtürme auf Wasser stehen dürfen. */
  eis?: number;
  /** Wissensstand hinter den Werten: Bedingungen, die gerade gelten (für die Anzeige). */
  lage?: string;
  /** Kreisende Klingen: Anzahl und Radius. */
  kranz?: [number, number];
  /** Sonnentempel: Stufen der Opfergaben (Primär, Militär, Zauberer, Unterstützung). */
  opfer?: number[];
  /** Manueller Zielpunkt (nur im Modus „manuell“). */
  aimAt: [number, number] | null;
  counters: { schaden: number; huellen: number; kerne: number };
  /** Bananenplantage (fehlt bei allen anderen Türmen). */
  farm?: FarmView;
  next: Record<PathId, { price: number; ok: boolean; grund?: string } | null>;
}

/** Plantage fürs Panel: `naechste` und `intervall` in Sekunden der Karten-Uhr (läuft nur in der Runde). */
export interface FarmView {
  naechste: number; intervall: number; sack: number; markt: boolean;
  geerntet: number; ertrag: number; verdorben: number; bank: number; kisten: number;
  /** Höchststand des Kontos (0: keine Bank). */
  grenze: number;
  /** Es fallen Kisten; so viel größer ist der Fingerkreis beim Sammeln. */
  kiste: boolean; sammeln: number;
}

/** Banane am Boden fürs Rendering. Das Alter ergibt sich aus der Karten-Uhr: mapT − geboren. */
export interface PickupView {
  id: number; tower: number; x: number; y: number; wert: number; kiste: boolean;
  geboren: number; haltbar: number;
  /** Markt: Karten-Uhr, zu der der Träger-Affe sie abholt (fehlt: liegt, bis jemand sie holt). */
  holen?: number;
}
/** Offener Geldsack: Plantage und Betrag. */
export interface SackView { tower: number; n: number }

export interface ObjektView { id: number; art: string; x: number; y: number; r: number; radius: number; owner: string }

export interface Hud {
  lives: number;
  maxLives: number;
  round: number;
  rounds: number;
  phase: Phase;
  players: {
    id: string; name: string; farbe: string; kerne: number; schulden?: number; gutscheine?: number;
    /** Übriger Vorrat an Kräften; Tick, ab dem gemeinsame Fähigkeiten wieder bereit sind; Reiche Ernte läuft; Preis-Wissen, das schon verbraucht ist. */
    kraefte?: Record<string, number>; aktionBis?: Record<string, number>; ernte?: boolean; erste?: string[];
  }[];
  /** Aufgestellte Kräfte. `radius`: Wirkkreis (0 = keiner). */
  objekte: ObjektView[];
  /** Manaschild: übrig und Höchststand (fehlt ohne das Wissen). */
  schild?: [number, number];
  autoStart: boolean;
  autoStartT: number;
  roundProgress: number;
  preview: RoundPreview | null;
  nextPreview: RoundPreview | null;
  clearing: { id: string; t: number }[];
  /** Presse in dieser Runde schon benutzt (nur auf Karten mit Presse). */
  presseWeg?: boolean;
  removed: string[];
  enemies: number;
  boss: BossHud | null;
}

export interface Snapshot {
  tick: number;
  en: Float32Array;
  enN: number;
  pr: Float32Array;
  prN: number;
  tw: Float32Array;
  twN: number;
  zn: Float32Array;
  znN: number;
  dr: Float32Array;
  drN: number;
  bm: Float32Array;
  bmN: number;
  ev: GameEvent[];
  hud: Hud;
  towers: TowerView[] | null;
  towerVersion: number;
  /** Karten-Uhr (läuft nur im Kampf) und Restzeit der Alarmphase: daraus zeichnet der Client das Wetter. */
  mapT: number;
  alarmT: number;
  /** Bananen am Boden und offene Geldsäcke (Teil 3). */
  pickups: PickupView[];
  saecke: SackView[];
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
const LEER: never[] = [];

export function pickupViews(g: Game): PickupView[] {
  if (!g.pickups.length) return LEER;
  return g.pickups.map((p) => {
    const v: PickupView = { id: p.id, tower: p.tower, x: p.x, y: p.y, wert: p.wert, kiste: p.kiste, geboren: r3(p.bornT), haltbar: p.haltbar / 60 };
    if (p.abholT >= 0) v.holen = r3(p.bornT + (p.alter + p.abholT) / 60);
    return v;
  });
}

export function sackViews(g: Game): SackView[] {
  let out: SackView[] | null = null;
  for (const t of g.towers) if (t.farm && t.farm.sack > 0 && t.farm.sack >= farmWerte(t.stats).bank!.grenze) (out ??= []).push({ tower: t.id, n: t.farm.sack });
  return out ?? LEER;
}

function farmView(g: Game, t: Tower): FarmView {
  const f = t.farm!, w = farmWerte(t.stats);
  return { naechste: r3(g.fx.t + f.restT / 60), intervall: w.intervall, sack: f.sack, markt: !!w.markt, geerntet: f.geerntet, ertrag: f.ertrag, verdorben: f.verdorben, bank: f.bank, kisten: f.kisten, grenze: w.bank?.grenze ?? 0, kiste: w.kiste, sammeln: w.sammlung?.radius ?? 1 };
}

export interface HeldView { stufe: number; max: number; xp: number; ziel: number; preis: number | null }

function heldView(g: Game, t: Tower): HeldView {
  const r = g.c.heldenRegeln, s = t.heldStufe, max = heldMax(r), von = heldXpBis(r, s);
  return { stufe: s, max, xp: t.heldXp - von, ziel: s < max ? heldXpBis(r, s + 1) - von : 0, preis: heldStufenPreis(r, s, t.heldXp, g.mode, t.wissen.regel("heldStufe")) };
}

export function towerViews(g: Game): TowerView[] {
  return g.towers.map((t) => {
    const next = {} as TowerView["next"];
    for (const p of ["A", "B", "C"] as PathId[]) {
      if (t.def.held) { next[p] = null; continue; }
      const can = canUpgradePath(t.levels, p);
      if (!can.ok && can.grund === "max") { next[p] = null; continue; }
      const stufe = t.levels[p] + 1;
      next[p] = stufe > 5 ? null : { price: g.upgradeCost(t, p, stufe), ok: can.ok, grund: can.grund };
    }
    return {
      id: t.id, typ: t.def.id, x: t.x, y: t.y, r: t.r, owner: t.owner, shared: t.shared, levels: { ...t.levels }, target: t.target,
      invested: t.invested, sell: g.sellFor(t), range: t.farm ? t.stats.reichweite : t.range, minRange: t.stats.minReichweite,
      support: t.isSupport, aura: auraOf(t),
      detects: t.detects, abilityUnlocked: t.abilityUnlocked,
      abilityMax: abilityCooldown(t), abilityDur: abilityDuration(t), abilityPoint: needsPoint(t),
      targetModes: targetModesFor(t), aimAt: t.target === "manuell" ? [t.aimX, t.aimY] : null,
      counters: { ...t.counters }, ...(t.form ? { form: t.form } : {}), ...(t.eis ? { eis: t.eis } : {}), ...(t.wissenLage ? { lage: t.wissenLage } : {}), ...kranzView(t), ...(t.opfer ? { opfer: t.opfer.map(opferStufe) } : {}), ...(t.farm ? { farm: farmView(g, t) } : {}), ...(t.def.held ? { held: heldView(g, t) } : {}), next,
    };
  });
}

function kranzView(t: Tower): { kranz?: [number, number] } {
  const k = t.s.spezial.get("kranz");
  return k ? { kranz: [Number(k.anzahl ?? 6), Number(k.radius ?? t.range * 0.55)] } : {};
}

/** Wirkradius auf andere Türme bzw. Ballons (Unterstützer, Turm-Buffs wie Zentralserver). */
function auraOf(t: Tower): number {
  const s = t.s;
  if (s.buff && Object.keys(s.buff).length) { const r = Number(s.buff.radius ?? (s.auraRadius || t.range)); return r >= 900 ? 0 : r; }
  if (s.feld && Object.keys(s.feld).length) return Number(s.feld.radius ?? (s.auraRadius || t.range));
  return t.isSupport ? s.auraRadius || t.range : 0;
}

/** Rundenvorschau je Partie zwischenspeichern: Der Server führt viele Partien nebeneinander, ein gemeinsamer Speicher würde ständig neu rechnen. */
const previews = new WeakMap<Game, { round: number; cur: RoundPreview | null; next: RoundPreview | null }>();

export function makeHud(g: Game): Hud {
  let previewCache = previews.get(g);
  if (!previewCache || previewCache.round !== g.round) {
    previewCache = { round: g.round, cur: g.previewFor(g.round), next: g.previewFor(g.round + 1) };
    previews.set(g, previewCache);
  }
  const total = g.plan ? g.plan.spawns.length : 0;
  return {
    lives: g.lives,
    maxLives: g.maxLives,
    round: g.round,
    rounds: g.frei || g.mode.boss ? 0 : g.mode.runden,
    phase: g.phase,
    players: g.players.map((p) => ({ id: p.id, name: p.name, farbe: p.farbe, kerne: p.kerne, ...(p.schulden ? { schulden: p.schulden } : {}), ...(p.gutscheine ? { gutscheine: p.gutscheine } : {}), ...(p.kraefte ? { kraefte: p.kraefte } : {}), ...(p.aktionBis ? { aktionBis: p.aktionBis } : {}), ...(p.ernte ? { ernte: true } : {}), ...(p.erste ? { erste: p.erste } : {}) })),
    objekte: g.objekte.length ? g.objekte.map((o) => ({ id: o.id, art: o.art, x: o.x, y: o.y, r: o.r, radius: o.radius, owner: o.owner })) : LEER,
    ...(g.schildMax ? { schild: [g.schild, g.schildMax] as [number, number] } : {}),
    autoStart: g.autoStart,
    autoStartT: g.autoStartT,
    roundProgress: g.phase === "kampf" && g.plan ? Math.min(1, g.roundTime / Math.max(1, g.plan.duration)) : 0,
    preview: previewCache.cur,
    nextPreview: previewCache.next,
    clearing: g.clearing.map((c) => ({ id: c.id, t: c.t })),
    removed: [...g.removed],
    ...(g.map.def.presse ? { presseWeg: g.presseRunde === g.round } : {}),
    enemies: g.enemies.length,
    boss: bossHud(g),
  };
}

/** Größtes lebendes Luftschiff oder Boss für die Lebensleiste oben. */
function bossHud(g: Game): BossHud | null {
  let best = null as Game["enemies"][number] | null;
  for (const e of g.enemies) {
    if (!e.alive || e.def.kind === "ballon" || e.kopf) continue;
    if (!best || (e.def.kind === "boss" && best.def.kind !== "boss") || (e.def.kind === best.def.kind && e.hp > best.hp)) best = e;
  }
  if (!best) return null;
  const b = best.boss, schwanz = b?.spur ? g.enemies.find((e) => e.alive && e.kopf === best!.id && e.schildMax > 0) : best;
  return {
    id: best.id, unit: best.def.id, name: best.def.name, kind: best.def.kind as "luftschiff" | "boss",
    hp: best.hp, hpMax: best.hpMax, stufe: b?.stufe ?? 0, elite: b?.elite ?? false, phase: b?.weg ?? 0,
    marks: b ? Array.from({ length: b.koepfe }, (_, i) => (b.koepfe - i) / (b.koepfe + 1)) : [],
    immun: best.immun.slice(), klasse: best.klasse,
    schild: schwanz?.schildMax ? Math.ceil((schwanz.schild / schwanz.schildMax) * 100) / 100 : -1,
    hitze: best.def.id === "blastapopoulos" ? Math.round(b!.hitze * 50) / 50 : -1,
    unverwundbar: best.invulnT > 0, offen: Math.ceil(Math.max(0, b?.offen ?? 0)),
    frist: b && g.mode.boss ? fristRunde(b.stufe) : 0,
  };
}

/** Wiederverwendbare Felder für Zustandsbilder, die sofort verbraucht werden (Koop-Server: 20 je Sekunde und Raum). */
export type SnapPuffer = Partial<Record<"en" | "pr" | "tw" | "zn" | "dr" | "bm", Float32Array>>;
function feld(puffer: SnapPuffer | undefined, k: keyof SnapPuffer, n: number): Float32Array {
  if (!puffer) return new Float32Array(n);
  const a = puffer[k];
  return a && a.length >= n ? a : (puffer[k] = new Float32Array(Math.ceil(n * 1.5)));
}

/** Mit `puffer` gilt das Bild nur bis zum nächsten Aufruf, und die Felder können länger sein als enN, prN … angeben. */
export function makeSnapshot(g: Game, lastTowerVersion: number, puffer?: SnapPuffer): Snapshot {
  const en = feld(puffer, "en", Math.max(1, g.enemies.length) * EN_STRIDE);
  let n = 0;
  for (const e of g.enemies) {
    if (!e.alive) continue;
    let f = 0;
    if (e.flying) f |= EF.flying;
    if (e.hidden && e.revealT <= 0 && g.revealAllT <= 0) f |= EF.hidden;
    if (e.camo) f |= EF.camo;
    if (e.regen) f |= EF.regen;
    if (e.fort) f |= EF.fort;
    if (e.def.super && e.runde >= AB_SUPER) f |= EF.super;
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
    if (e.schild > 0) f |= EF.shield;
    if (e.invulnT > 0) f |= EF.invuln;
    if (e.zombie) f |= EF.zombie;
    if (e.haltT > 0) f |= EF.halt;
    if (e.revT > 0) f |= EF.reverse;
    if (e.rustT > 0) f |= EF.rust;
    if (e.hidden && (e.revealT > 0 || g.revealAllT > 0)) f |= EF.revealed;
    const o = n * EN_STRIDE;
    en[o] = e.id;
    en[o + 1] = e.def.index;
    en[o + 2] = e.tunnel ? e.wx : e.x;
    en[o + 3] = e.tunnel ? e.wy : e.y;
    en[o + 4] = e.dir;
    en[o + 5] = f;
    en[o + 6] = e.hp / Math.max(1, e.hpMax);
    en[o + 7] = speedOf(e);
    en[o + 8] = e.schildMax > 0 ? e.schild / e.schildMax : 0;
    en[o + 9] = (e.cable ? EX.cable : 0) | (e.tunnel ? EX.tunnel : e.portalT > 0 ? EX.portal : 0) | (e.sog ? EX.sog : 0) | (Math.min(3, e.acidStacks) << EX_ACID_SHIFT);
    n++;
  }
  const pr = feld(puffer, "pr", Math.max(1, g.projectiles.length) * PR_STRIDE);
  let m = 0;
  for (const p of g.projectiles) {
    if (!p.alive) continue;
    const o = m * PR_STRIDE;
    pr[o] = p.id; pr[o + 1] = p.kind; pr[o + 2] = p.x; pr[o + 3] = p.y; pr[o + 4] = Math.atan2(p.vy, p.vx); pr[o + 5] = Math.hypot(p.vx, p.vy);
    pr[o + 6] = p.z; pr[o + 7] = p.look;
    m++;
  }
  const tw = feld(puffer, "tw", Math.max(1, g.towers.length) * TW_STRIDE);
  g.towers.forEach((t, i) => {
    const o = i * TW_STRIDE;
    tw[o] = t.id; tw[o + 1] = t.aim; tw[o + 2] = g.tickCount - t.lastShot; tw[o + 3] = t.abilityCd; tw[o + 4] = t.abilityT;
    tw[o + 5] = t.stunT; tw[o + 6] = t.focusT; tw[o + 7] = t.def.held ? t.abilityCd2 : (t.trank ? 1 : 0) + (t.taktT > 0 || (t.owner && g.player(t.owner)?.boostT) ? 2 : 0);
  });
  const zn = feld(puffer, "zn", Math.max(1, g.zones.length) * ZN_STRIDE);
  let zN = 0;
  for (const z of g.zones) {
    if (!z.alive) continue;
    const o = zN * ZN_STRIDE;
    zn[o] = z.id; zn[o + 1] = z.kind; zn[o + 2] = z.x; zn[o + 3] = z.y; zn[o + 4] = z.r;
    zn[o + 5] = z.naegelMax ? z.naegel / z.naegelMax : z.mine ? (z.armed > 0 ? 1 : 0) : Math.max(0, Math.min(1, z.t / Math.max(0.01, z.dur)));
    zn[o + 6] = DAMAGE_TYPES.indexOf(z.art);
    zN++;
  }
  let dCount = 0, bCount = 0;
  for (const t of g.towers) { dCount += t.begleiter.length + (t.flug ? 1 : 0); bCount += (t.beam.length + (t.strahl ? 1 : 0)) * (g.phase === "kampf" ? 1 : 0); }
  const dr = feld(puffer, "dr", Math.max(1, dCount) * DR_STRIDE);
  const bm = feld(puffer, "bm", Math.max(1, bCount) * BM_STRIDE);
  let dN = 0, bN = 0;
  for (const t of g.towers) {
    for (const d of t.flug ? [t.flug, ...t.begleiter] : t.begleiter) {
      const o = dN * DR_STRIDE;
      dr[o] = t.id; dr[o + 1] = d.x; dr[o + 2] = d.y; dr[o + 3] = d.w; dr[o + 4] = d.art + 100 * d.zustand; dr[o + 5] = d.id; dr[o + 6] = Math.min(4, (g.tickCount - d.schuss) / 60);
      dN++;
    }
    if (g.phase === "kampf" && t.strahl) {
      const o = bN * BM_STRIDE;
      bm[o] = t.id; bm[o + 1] = t.x; bm[o + 2] = t.y; bm[o + 3] = t.strahl[0]; bm[o + 4] = t.strahl[1]; bm[o + 5] = DAMAGE_TYPES.indexOf(t.s.art);
      bN++;
      continue;
    }
    if (g.phase !== "kampf" || !t.beam.length || g.tickCount - t.lastShot > 2) continue;
    const s = t.s;
    for (const id of t.beam) {
      const e = g.enemyById(id);
      if (!e || e.tunnel) continue;
      const o = bN * BM_STRIDE;
      let x2 = e.x, y2 = e.y;
      if (s.linie > 1) { const a = Math.atan2(e.y - t.y, e.x - t.x); x2 = t.x + Math.cos(a) * t.range; y2 = t.y + Math.sin(a) * t.range; }
      bm[o] = t.id; bm[o + 1] = t.x; bm[o + 2] = t.y; bm[o + 3] = x2; bm[o + 4] = y2; bm[o + 5] = DAMAGE_TYPES.indexOf(s.art);
      bN++;
    }
  }
  const ev = g.events;
  g.events = [];
  return {
    tick: g.tickCount,
    en, enN: n, pr, prN: m, tw, twN: g.towers.length,
    zn, znN: zN, dr, drN: dN, bm, bmN: bN,
    ev,
    hud: makeHud(g),
    towers: g.towerVersion !== lastTowerVersion ? towerViews(g) : null,
    towerVersion: g.towerVersion,
    mapT: g.fx.t,
    alarmT: g.fx.alarmT,
    pickups: pickupViews(g),
    saecke: sackViews(g),
  };
}

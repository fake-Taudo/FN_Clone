// Solo-Spielstand (16.2): nur in der Bauphase. Gespeichert wird, was die nächste Runde bestimmt:
// Seed, Karte, Modus, Runde, Kerne, Leben, Türme, Minen, entfernte Hindernisse, Karten-Uhr, Weichenzähler, Statistik.
// Die Runde selbst ist deterministisch (Seed je Runde), deshalb braucht es keine Ballons oder Geschosse.
// Version 2 (Teil 3) enthält zusätzlich liegende Bananen und je Plantage Timer, Zufallsstand, Geldsack und Zähler.
// Version 3 gehört zu den 27 neuen Türmen: Ältere Stände geben die alten Türme zum vollen Wert zurück.
import { canUpgradePath } from "./balance";
import type { Content } from "./content";
import { setzeWerte, turmWerte } from "./besonderes";
import { Tower, type TargetMode } from "./entities";
import { Game, type GameOptions } from "./game";
import { FOOTPRINT } from "./map";
import { initFarm } from "./plantage";
import { applyMapBonus } from "./mapFx";
import { newStats, type MatchStats } from "./stats";
import { targetModesFor } from "./towerAI";
import { kraftDef, legeFalle, stelleAuf } from "./kraefte";
import { saubereWissen } from "./wissen";
import { heldVon, setzeHeldXp } from "./helden";
import { artGueltig } from "./spielarten";
import type { DamageType } from "./types";

export const SAVE_VERSION = 3;

/** Plantage: Timer (Ticks), Zufallsstand, Zähler und offener Sack. */
export interface SaveFarm { restT: number; rng: number; abwuerfe: number; sack: number; geerntet: number; ertrag: number; verdorben: number; bank: number; kisten: number }

export interface SavePickup { id: number; tower: number; x: number; y: number; wert: number; kiste: boolean; alter: number; haltbar: number; abholT: number }

export interface SaveTower {
  id: number; typ: string; x: number; y: number; owner: string;
  levels: [number, number, number]; invested: number; target: TargetMode; aimX: number; aimY: number;
  abilityCd: number; schaden: number; huellen: number; kerne: number; shots: number;
  /** Tutorial: Fähigkeit vorab geschenkt (fehlt sonst). */
  gift?: true;
  /** Nur Bananenplantage. */
  farm?: SaveFarm;
  /** Nur Helden: XP dieser Partie und Abklingzeit der zweiten Fähigkeit. */
  held?: { xp: number; cd2: number };
  /** Sonnentempel: geopferter Wert je Gruppe. */
  opfer?: [number, number, number, number];
  /** Abklingzeit des Schwarzen Lochs. */
  loch?: number;
  /** Ultraboost: bleibende Schübe. Monkeyopolis: Wert der aufgenommenen Plantagen. */
  ultra?: number;
  metropole?: number;
}

export interface SaveMine {
  tower: number; x: number; y: number; r: number; damage: number; art: DamageType; armed: number; path: string; dist: number; drift: number; t: number;
  /** Nagelhaufen: Art, übrige Nägel, Anfangszahl, Runden, die er noch hält. */
  haufen?: [number, number, number, number];
}

export interface SaveState {
  schemaVersion: number;
  opts: { mapId: string; modeId: string; runSeed: number; beute: "verursacher" | "geteilt"; /** Spielart (fehlt = Standard). */ artId?: string; /** Freispiel nach dem Sieg. */ frei?: true };
  /** Fassung der Karte (fehlt = 1). Passt sie nicht mehr zur Karte, sind Wege und Hindernisse neu (siehe restoreGame). */
  karte?: number;
  players: { id: string; name: string; farbe: string; kerne: number; verdient: number; ausgegeben: number; heldXp?: number; schulden?: number; gutscheine?: number; /** Affenwissen, verbrauchte Erstkäufe, Abklingzeiten der gemeinsamen Fähigkeiten, Reiche Ernte. */ wissen?: string[]; erste?: string[]; aktionBis?: Record<string, number>; ernte?: number }[];
  round: number;
  lives: number;
  tick: number;
  autoStart: boolean;
  removed: string[];
  towers: SaveTower[];
  mines: SaveMine[];
  fxT: number;
  branch: [string, number][];
  nextTowerId: number;
  stats: MatchStats;
  /** Liegende Bananen (ab Version 2). */
  pickups: SavePickup[];
  nextPickupId: number;
  /** Halbe Bananen: angesparter Bruchteil. */
  rest?: number;
  /** Kräfte auf der Karte: Aufgestelltes und Fallen mit übrigem Vorrat (Anzahl). Manaschild. */
  objekte?: { art: string; x: number; y: number; owner: string }[];
  fallen?: { kraft: string; x: number; y: number; owner: string; rest: number; path: string; dist: number }[];
  schild?: number;
  /** Nur frisch angehobene Stände: So viele Bananen kamen für die alten Türme zurück. */
  erstattet?: number;
  /** Nur frisch angepasste Stände: Die Karte hat inzwischen neue Wege. */
  neueKarte?: true;
}

/**
 * Hebt ältere Spielstände auf die aktuelle Version. Version 1 kannte keine Bananen: Es liegen einfach keine da.
 * Vor Version 3 standen unter denselben Nummern andere Türme. Sie verschwinden, und ihr Besitzer bekommt alles zurück:
 * den vollen Preis samt Upgrades, dazu volle Säcke und liegende Bananen der Plantagen. Helden bleiben stehen.
 */
export function migrateSave(s: SaveState): SaveState {
  if (s.schemaVersion >= SAVE_VERSION || !Array.isArray(s.players) || !Array.isArray(s.towers)) return s;
  const held = (t: SaveTower) => /^H\d/.test(String(t.typ));
  const wert = (v: unknown) => (typeof v === "number" && v > 0 && Number.isFinite(v) ? Math.floor(v) : 0);
  const zurueck = new Map<string, number>();
  const gut = (owner: string, n: number) => zurueck.set(owner, (zurueck.get(owner) ?? 0) + n);
  for (const t of s.towers) if (!held(t)) gut(t.owner, wert(t.invested) + wert(t.farm?.sack) + wert(t.farm?.bank));
  for (const p of s.pickups || []) { const t = s.towers.find((x) => x.id === p.tower); if (t) gut(t.owner, wert(p.wert)); }
  const summe = [...zurueck.values()].reduce((a, n) => a + n, 0);
  return {
    ...s, schemaVersion: SAVE_VERSION,
    players: s.players.map((p) => ({ ...p, kerne: wert(p.kerne) + (zurueck.get(p.id) ?? 0) })),
    towers: s.towers.filter(held), mines: [], pickups: [], nextPickupId: wert(s.nextPickupId) || 1,
    ...(summe ? { erstattet: summe } : {}),
  };
}

/**
 * Passt einen Spielstand an die heutige Fassung seiner Karte an. Haben sich Wege oder Hindernisse geändert, stünden die
 * Türme falsch: Sie werden zum vollen Wert zurückgegeben (Helden behalten ihre XP), Minen, liegende Bananen und geräumte
 * Hindernisse verfallen. Runde, Leben und Guthaben bleiben.
 */
export function passeKarteAn(s: SaveState, fassung: number): SaveState {
  if ((s.karte ?? 1) === fassung || !Array.isArray(s.players) || !Array.isArray(s.towers)) return s;
  const wert = (v: unknown) => (typeof v === "number" && v > 0 && Number.isFinite(v) ? Math.floor(v) : 0);
  const zurueck = new Map<string, number>(), xp = new Map<string, number>();
  for (const t of s.towers) {
    zurueck.set(t.owner, (zurueck.get(t.owner) ?? 0) + wert(t.invested) + wert(t.farm?.sack) + wert(t.farm?.bank));
    if (t.held) xp.set(t.owner, wert(t.held.xp));
  }
  for (const p of s.pickups || []) { const t = s.towers.find((x) => x.id === p.tower); if (t) zurueck.set(t.owner, (zurueck.get(t.owner) ?? 0) + wert(p.wert)); }
  const summe = [...zurueck.values()].reduce((a, n) => a + n, 0) + wert(s.erstattet);
  return {
    ...s, karte: fassung, neueKarte: true,
    players: s.players.map((p) => { const h = Math.max(wert(p.heldXp), xp.get(p.id) ?? 0); return { ...p, kerne: wert(p.kerne) + (zurueck.get(p.id) ?? 0), ...(h ? { heldXp: h } : {}) }; }),
    towers: [], mines: [], pickups: [], removed: [], branch: [], objekte: [], fallen: [], nextPickupId: wert(s.nextPickupId) || 1,
    ...(summe ? { erstattet: summe } : {}),
  };
}

/** Stand am Ende der Bauphase. In einer laufenden Runde gibt es keinen Spielstand (null). */
export function captureState(g: Game): SaveState | null {
  if (g.phase !== "bau") return null;
  // Hindernisse, die gerade weggeräumt werden, sind bezahlt: Sie gelten als entfernt.
  const removed = [...g.removed, ...g.clearing.map((c) => c.id)];
  const fallen = g.zones.filter((z) => z.alive && z.kraft && !z.vorbereitet).map((z) => ({ kraft: z.kraft, x: z.x, y: z.y, owner: z.owner, rest: z.naegel, path: z.path, dist: z.dist }));
  return {
    schemaVersion: SAVE_VERSION,
    opts: { mapId: g.map.def.id, modeId: g.mode.id, runSeed: g.runSeed, beute: g.beute, ...(g.mode.art ? { artId: g.mode.art } : {}), ...(g.frei ? { frei: true as const } : {}) },
    ...(g.map.def.fassung ? { karte: g.map.def.fassung } : {}),
    players: g.players.map((p) => ({ id: p.id, name: p.name, farbe: p.farbe, kerne: p.kerne, verdient: p.verdient, ausgegeben: p.ausgegeben, ...(p.heldXp ? { heldXp: p.heldXp } : {}), ...(p.schulden ? { schulden: p.schulden } : {}), ...(p.gutscheine ? { gutscheine: p.gutscheine } : {}), ...(p.wissen ? { wissen: [...p.wissen] } : {}), ...(p.erste ? { erste: [...p.erste] } : {}), ...(p.aktionBis ? { aktionBis: { ...p.aktionBis } } : {}), ...(p.ernte ? { ernte: p.ernte } : {}) })),
    round: g.round,
    lives: g.lives,
    tick: g.tickCount,
    autoStart: g.autoStart,
    removed: [...new Set(removed)].sort(),
    towers: g.towers.map((t) => ({
      id: t.id, typ: t.def.id, x: t.x, y: t.y, owner: t.owner, levels: [t.levels.A, t.levels.B, t.levels.C], invested: t.invested,
      target: t.target, aimX: t.aimX, aimY: t.aimY, abilityCd: Math.round(t.abilityCd * 100) / 100,
      schaden: Math.round(t.counters.schaden), huellen: t.counters.huellen, kerne: t.counters.kerne, shots: t.shots,
      ...(t.abilityGift ? { gift: true as const } : {}),
      ...(t.farm ? { farm: { ...t.farm, rng: t.farm.rng.state } } : {}),
      ...(t.def.held ? { held: { xp: t.heldXp, cd2: Math.round(t.abilityCd2 * 100) / 100 } } : {}),
      ...(t.opfer ? { opfer: [...t.opfer] as [number, number, number, number] } : {}),
      ...(t.lochCd > 0 ? { loch: Math.round(t.lochCd) } : {}),
      ...(t.ultra ? { ultra: t.ultra } : {}),
      ...(t.metropole ? { metropole: t.metropole } : {}),
    })),
    mines: g.zones.filter((z) => z.alive && z.mine && !z.kraft).map((z) => ({ tower: z.tower, x: z.x, y: z.y, r: z.r, damage: z.damage, art: z.art, armed: z.armed, path: z.path, dist: z.dist, drift: z.drift, t: z.t, ...(z.naegelMax ? { haufen: [z.kind, z.naegel, z.naegelMax, z.runden] as [number, number, number, number] } : {}) })),
    fxT: g.fx.t,
    branch: [...g.branchCounter.entries()],
    nextTowerId: g.nextTowerId,
    stats: structuredClone(g.stats),
    pickups: g.pickups.map((p) => ({ id: p.id, tower: p.tower, x: p.x, y: p.y, wert: p.wert, kiste: p.kiste, alter: p.alter, haltbar: p.haltbar, abholT: p.abholT })),
    nextPickupId: g.nextPickupId,
    ...(g.bananenRest ? { rest: g.bananenRest } : {}),
    ...(g.objekte.length ? { objekte: g.objekte.map((o) => ({ art: o.art, x: o.x, y: o.y, owner: o.owner })) } : {}),
    ...(fallen.length ? { fallen } : {}),
    ...(g.schildMax ? { schild: g.schild } : {}),
  };
}

export class SaveError extends Error {}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Baut eine Partie aus einem Spielstand. Unstimmige Daten werfen SaveError (der Client bietet dann einen Neustart an). */
export function restoreGame(c: Content, s: SaveState, extra: Partial<GameOptions> = {}): Game {
  if (!s || typeof s !== "object") throw new SaveError("Kein Spielstand.");
  s = migrateSave(s);
  if (s.schemaVersion !== SAVE_VERSION) throw new SaveError("Spielstand aus einer anderen Version.");
  const o = s.opts;
  if (!o || !c.map.has(o.mapId) || !c.mode.has(o.modeId) || !num(o.runSeed)) throw new SaveError("Karte oder Modus unbekannt.");
  if (o.artId !== undefined && !artGueltig(o.modeId, o.artId)) throw new SaveError("Spielart unbekannt.");
  if (!Array.isArray(s.players) || !s.players.length) throw new SaveError("Keine Spieler.");
  s = passeKarteAn(s, c.map.get(o.mapId)!.fassung ?? 1);
  const g = new Game(c, { mapId: o.mapId, modeId: o.modeId, artId: o.artId, frei: o.frei === true, runSeed: o.runSeed, beute: o.beute, players: s.players.map((p) => ({ id: String(p.id), name: String(p.name), farbe: String(p.farbe), wissen: saubereWissen(p.wissen), ...(extra.vorrat ? { kraefte: extra.vorrat } : {}) })), ...extra });
  if (!num(s.round) || s.round < 1 || s.round > g.mode.runden) throw new SaveError("Ungültige Runde.");
  if (!num(s.lives) || s.lives <= 0) throw new SaveError("Ungültige Leben.");
  g.round = Math.floor(s.round);
  if (!g.mode.sandkasten) g.lives = Math.min(Math.floor(s.lives), 100000);
  if (num(s.rest)) g.bananenRest = Math.min(1, Math.max(0, s.rest));
  g.tickCount = num(s.tick) ? Math.max(0, Math.floor(s.tick)) : 0;
  g.autoStart = !!s.autoStart;
  g.players.forEach((p, i) => {
    const sp = s.players[i];
    p.kerne = num(sp.kerne) ? Math.max(0, Math.floor(sp.kerne)) : 0;
    p.verdient = num(sp.verdient) ? Math.max(0, Math.floor(sp.verdient)) : 0;
    if (num(sp.heldXp) && sp.heldXp > 0) p.heldXp = Math.floor(sp.heldXp);
    if (num(sp.schulden) && sp.schulden > 0) p.schulden = Math.floor(sp.schulden);
    if (Array.isArray(sp.erste) && sp.erste.length) p.erste = sp.erste.filter((x) => typeof x === "string");
    if (sp.aktionBis && typeof sp.aktionBis === "object") p.aktionBis = Object.fromEntries(Object.entries(sp.aktionBis).filter(([, v]) => num(v)));
    if (num(sp.ernte) && sp.ernte > 0) { p.ernte = Math.min(1, sp.ernte); p.ernteSumme = 0; }
    if (num(sp.gutscheine) && sp.gutscheine > 0) p.gutscheine = Math.min(99, Math.floor(sp.gutscheine));
    p.ausgegeben = num(sp.ausgegeben) ? Math.max(0, Math.floor(sp.ausgegeben)) : 0;
  });
  const obstacles = new Set(g.map.def.hindernisse.map((h) => h.id));
  for (const id of s.removed || []) if (obstacles.has(id)) g.removed.add(id);
  g.rundenHindernisse(false);
  const ids = new Set<number>();
  for (const st of s.towers || []) {
    const def = c.tower.get(st.typ);
    if (!def) throw new SaveError(`Turm ${st.typ} unbekannt.`);
    if (!num(st.id) || ids.has(st.id) || !num(st.x) || !num(st.y) || st.x < 0 || st.y < 0 || st.x > 32 || st.y > 18) throw new SaveError("Ungültiger Turm.");
    const [A, B, C] = Array.isArray(st.levels) ? st.levels : [];
    const levels = { A: 0, B: 0, C: 0 };
    // Helden steigen über ihre XP auf (unten), nicht über Pfade
    if (!def.held) for (const [path, n] of [["A", A], ["B", B], ["C", C]] as const) {
      if (!num(n) || n < 0 || n > 5) throw new SaveError("Ungültige Stufe.");
      for (let k = 0; k < n; k++) {
        const ok = canUpgradePath(levels, path);
        if (!ok.ok) throw new SaveError("Stufen verletzen die 5/2/0-Regel.");
        levels[path]++;
      }
    }
    if (def.held && heldVon(g, st.owner)) throw new SaveError("Mehr als ein Held.");
    if (!g.players.some((p) => p.id === st.owner)) throw new SaveError("Unbekannter Besitzer.");
    ids.add(st.id);
    const t = new Tower();
    t.id = st.id;
    t.def = def;
    t.x = st.x; t.y = st.y;
    t.r = FOOTPRINT[def.fussabdruck];
    t.owner = st.owner;
    t.placer = st.owner;
    t.levels = levels;
    t.invested = num(st.invested) ? Math.max(0, st.invested) : 0;
    t.wissen = g.wissenVon(st.owner);
    t.stats = turmWerte(t);
    const modes = targetModesFor(t);
    t.target = modes.includes(st.target) ? st.target : modes[0] || "erster";
    t.aimX = num(st.aimX) ? st.aimX : st.x; t.aimY = num(st.aimY) ? st.aimY : st.y;
    t.abilityCd = num(st.abilityCd) ? Math.max(0, st.abilityCd) : 0;
    t.abilityGift = st.gift === true;
    t.counters = { schaden: num(st.schaden) ? st.schaden : 0, huellen: num(st.huellen) ? st.huellen : 0, kerne: num(st.kerne) ? st.kerne : 0 };
    t.shots = num(st.shots) ? st.shots : 0;
    t.placedTick = g.tickCount;
    t.cooldown = 0.25;
    if (def.held) {
      setzeHeldXp(g, t, num(st.held?.xp) ? Math.max(0, Math.floor(st.held.xp)) : 0, true);
      t.abilityCd2 = num(st.held?.cd2) ? Math.max(0, st.held.cd2) : 0;
    }
    if (Array.isArray(st.opfer) && st.opfer.length === 4 && st.opfer.every(num)) { t.opfer = st.opfer.map((n) => Math.max(0, n)) as [number, number, number, number]; setzeWerte(t); }
    if (num(st.loch)) t.lochCd = Math.max(0, st.loch);
    if (num(st.ultra)) t.ultra = Math.max(0, Math.min(10, Math.floor(st.ultra)));
    if (num(st.metropole)) t.metropole = Math.max(0, Math.floor(st.metropole));
    applyMapBonus(g, t);
    initFarm(g, t);
    if (t.farm && st.farm) {
      const sf = st.farm, f = t.farm;
      const n = (v: unknown, d: number) => (num(v) ? Math.max(0, Math.floor(v)) : d);
      f.restT = n(sf.restT, f.restT);
      if (num(sf.rng)) f.rng.state = sf.rng;
      for (const k of ["abwuerfe", "sack", "geerntet", "ertrag", "verdorben", "bank", "kisten"] as const) f[k] = n(sf[k], 0);
    }
    g.towers.push(t);
  }
  g.nextTowerId = Math.max(num(s.nextTowerId) ? s.nextTowerId : 1, ...[...ids].map((i) => i + 1), 1);
  for (const m of s.mines || []) {
    const t = g.towerById(m.tower);
    if (!t || !num(m.x) || !num(m.y)) continue;
    const z = g.addZone({ kind: 7, x: m.x, y: m.y, r: num(m.r) ? m.r : 0.9, dur: 999, damage: num(m.damage) ? m.damage : t.s.schaden, art: m.art || t.s.art, owner: t.owner, tower: t.id, stats: t.s });
    z.mine = true;
    z.armed = num(m.armed) ? m.armed : 0;
    z.path = typeof m.path === "string" ? m.path : "";
    z.dist = num(m.dist) ? m.dist : 0;
    z.drift = num(m.drift) ? m.drift : 0;
    z.t = num(m.t) ? m.t : 0;
    if (Array.isArray(m.haufen) && m.haufen.every(num)) {
      [z.kind, z.naegel, z.naegelMax, z.runden] = m.haufen;
      z.zaehlt = true;
    }
    t.mines++;
  }
  for (const o of s.objekte || []) {
    const k = kraftDef(o.art), p = g.player(o.owner);
    if (k?.art === "aufstellen" && p && num(o.x) && num(o.y)) stelleAuf(g, p.id, p.stand, k, o.x, o.y);
  }
  for (const f of s.fallen || []) {
    const k = kraftDef(f.kraft), p = g.player(f.owner);
    if (k?.art !== "weg" || !p || !num(f.x) || !num(f.y)) continue;
    const z = legeFalle(g, p.id, k, p.stand.kraftWerte(k.id, k.werte), f.x, f.y);
    if (num(f.rest)) z.naegel = Math.max(1, Math.min(z.naegelMax, Math.floor(f.rest)));
    z.path = String(f.path); z.dist = num(f.dist) ? f.dist : 0;
  }
  if (num(s.schild)) g.schild = Math.max(0, Math.min(g.schildMax, Math.floor(s.schild)));
  g.fx.t = num(s.fxT) ? Math.max(0, s.fxT) : 0;
  const bananen = new Set<number>();
  for (const p of s.pickups || []) {
    if (!num(p.id) || bananen.has(p.id) || !num(p.x) || !num(p.y) || !num(p.alter) || !num(p.haltbar) || !num(p.wert) || !g.towerById(p.tower)?.farm) continue;
    bananen.add(p.id);
    const alter = Math.max(0, Math.floor(p.alter));
    g.pickups.push({
      id: p.id, tower: p.tower, x: p.x, y: p.y, wert: Math.max(1, Math.floor(p.wert)), kiste: !!p.kiste, alter, haltbar: p.haltbar,
      reif: alter >= p.haltbar * c.bananen.ueberreifAb, faul: alter >= p.haltbar, abholT: num(p.abholT) ? p.abholT : -1, bornT: g.fx.t - alter / 60,
    });
  }
  g.nextPickupId = Math.max(num(s.nextPickupId) ? s.nextPickupId : 1, ...[...bananen].map((i) => i + 1), 1);
  for (const [k, v] of s.branch || []) if (typeof k === "string" && num(v)) g.branchCounter.set(k, v);
  Object.assign(g.stats, newStats(), s.stats && typeof s.stats === "object" ? structuredClone(s.stats) : {});
  // Spielstände von vor dem Ballon-Tausch zählen Ballons, die es nicht mehr gibt
  for (const m of [g.stats.getoetet, g.stats.begegnet]) for (const id of Object.keys(m)) if (!c.units.has(id)) delete m[id];
  g.stats.leaks = g.stats.leaks.filter((l) => c.units.has(l.unit));
  g.stats.bossZeiten = g.stats.bossZeiten.filter((b) => c.units.has(b.unit));
  g.towersChanged();
  return g;
}

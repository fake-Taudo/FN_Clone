// Schadens- und Statussystem (Kapitel 6): Immunität, Resistenz, Dämpfung, Boni, Hüllen, Überschuss, Kinder, Status.
import { schrottPlatzen } from "./sauger";
import { kerneForHull } from "./balance";
import type { Enemy, Tower } from "./entities";
import type { Game } from "./game";
import type { TowerStats } from "./towerStats";
import type { DamageType, StatusId, StatusParams } from "./types";

/** Wer hat getroffen? Turm (kann schon verkauft sein) und dessen Werte. */
export interface HitSrc { owner: string; tower: Tower | null; stats: TowerStats | null }

export interface HitOpts {
  ignoreDamped?: boolean;
  overflow?: boolean;
  dot?: boolean;
  /** Fläche/Puls: trifft Getarnte immer (ungerichtet). */
  area?: boolean;
  dx?: number;
  dy?: number;
  /** Statuseffekte des Turms nicht anwenden (z. B. Splitter). */
  noStatus?: boolean;
  /** Bereits multiplizierter Volltreffer. */
  crit?: boolean;
  /** Feste Obergrenze (Todesschuss gegen Bosse). */
  cap?: number;
  /** Trifft jede Ballonart, auch gegen Immunität. */
  alles?: boolean;
  /** Faktor gegen Wächter und Bosse. */
  boss?: number;
  /** Eigene Statuswirkung statt der des Turms. */
  status?: Map<StatusId, StatusParams>;
}

const RUST_ARTS: DamageType[] = ["stich", "wucht", "explosion", "energie"];
export const NO_SRC: HitSrc = { owner: "", tower: null, stats: null };

/** Ist der Rostling gegen diese Art gerade immun? */
export function isImmune(e: Enemy, art: DamageType): boolean {
  if (e.kokonT > 0 && e.immunOverride && !e.immunOverride.includes(art)) return true;
  if (e.hackT > 0) return false;
  if (e.rustT > 0 && RUST_ARTS.includes(art)) return false;
  return e.immun.includes(art);
}

export function srcOf(g: Game, owner: string, towerId: number, stats: TowerStats | null): HitSrc {
  const tower = towerId ? g.towerById(towerId) : null;
  return { owner, tower, stats: stats || (tower ? tower.s : null) };
}

/**
 * Ein Treffer: Schaden (falls > 0) und anschließend die Statuseffekte des Turms.
 * Gibt den tatsächlich verursachten Schaden zurück.
 */
export function strike(g: Game, e: Enemy, amount: number, art: DamageType, src: HitSrc, o: HitOpts = {}): number {
  if (!e.alive) return 0;
  const id = e.id;
  const st0 = src.stats;
  // Hack-Pakete wirken immer: der Hack hebt Immunitäten erst auf
  if (o.boss && e.isBossLike) amount *= o.boss;
  const alles = !!o.alles || !!src.tower?.buffAlles;
  const immune = amount > 0 && !alles && isImmune(e, art) && !breakthrough(src, art) && !(st0 && st0.status.has("hack"));
  const dmg = amount > 0 ? hit(g, e, amount, art, src, o) : 0;
  const st = src.stats;
  if (o.status && !immune && e.alive && e.id === id) applyStatuses(g, e, o.status, src, art);
  else if (!o.noStatus && !immune && st && st.status.size > 0 && e.alive && e.id === id) {
    applyStatuses(g, e, st.status, src, art);
    const sp = st.spezial.get("statusSprung");
    if (sp) spreadStatus(g, e, st, sp, src);
  }
  // Zerbrechende Hüllen (T04 C4): Wucht löst Verwurzeln
  if (st && e.alive && e.rootT > 0 && st.spezial.has("loesen") && (art === "wucht" || art === "explosion")) { e.rootT = 0; e.rootThaw = 2; }
  return dmg;
}

/** Status springt auf Nachbarn über (Virus, Phosphor, Haftfeuer, Zähes Harz). Kein Weiterspringen. */
function spreadStatus(g: Game, e: Enemy, st: TowerStats, sp: Record<string, unknown>, src: HitSrc): void {
  const ids = (sp.status as StatusId[]) || [];
  const r = Number(sp.radius ?? 1);
  for (const o of g.queryCircle(e.x, e.y, r, [])) {
    if (o === e || !o.alive) continue;
    for (const id of ids) { const p = st.status.get(id); if (p) applyStatus(g, o, id, p, src); }
  }
}

function breakthrough(src: HitSrc, art: DamageType): boolean {
  const d = src.stats?.spezial.get("durchbruch");
  return !!d && (d.art === art || (Array.isArray(d.arten) && (d.arten as string[]).includes(art)));
}

/** Schaden ohne Status. Wendet Immunität, Boni, Resistenz und Dämpfung an und gibt Überschuss an Kinder weiter. */
export function hit(g: Game, e: Enemy, amount: number, art: DamageType, src: HitSrc, o: HitOpts = {}): number {
  if (!e.alive || amount <= 0) return 0;
  if (e.invulnT > 0 || e.portalT > 0) return 0;
  let amt = amount;
  if (!o.alles && !src.tower?.buffAlles && isImmune(e, art)) {
    if (!breakthrough(src, art) || (e.kokonT > 0 && e.immunOverride && !e.immunOverride.includes(art))) {
      if (e.immuneFxT <= 0) { e.immuneFxT = 1; g.events.push({ k: "immun", id: e.id, x: e.x, y: e.y, art }); }
      return 0;
    }
    const d = src.stats!.spezial.get("durchbruch")!;
    amt = Math.max(1, Math.floor(amt * Number(d.faktor ?? 0.5)));
  }
  const s = src.stats;
  const t = src.tower;
  if (!o.overflow) {
    if (e.shieldHits > 0 && !(s && s.flags.has("ignoriertSchild"))) {
      e.shieldHits--;
      if (e.shieldHits === 0) e.shieldRenew = shieldRenewTime(g, e);
      g.events.push({ k: "shield", id: e.id, x: e.x, y: e.y });
      return 0;
    }
    // Boni des Turms gegen bestimmte Ziele
    if (s && s.boni.size > 0) amt = applyBoni(e, s, amt);
    if (t) {
      if (t.buffDamage > 0) amt += t.buffDamage;
      if (t.buffDamagePct > 0) amt += Math.ceil(amt * t.buffDamagePct);
      if (t.buffHull3 > 0 && e.hp >= 3) amt += t.buffHull3;
      if (t.buffBoss > 0 && e.isBossLike) amt += t.buffBoss;
    }
    // Zerbrechen: Wucht und Explosion lösen Einfrieren auf (+1)
    if (e.freezeT > 0 && (art === "wucht" || art === "explosion")) {
      amt += 1;
      e.freezeT = 0;
      e.thawT = 2;
      g.events.push({ k: "shatter", id: e.id, x: e.x, y: e.y, tower: e.frostTower });
      g.onShatter(e);
    }
    if (e.markT > 0 || e.fieldMarkT > 0) amt += e.markBonus + (t ? t.buffMarkBonus : 0);
    if (e.hackT > 0 && e.hackBonus > 0) amt += e.hackBonus;
    if (e.weakT > 0) amt += Math.min(Math.max(1, Math.floor(e.weakPct / 0.125)), Math.ceil(amt * e.weakPct));
    let mult = 1;
    if (e.stickyT > 0 && e.stickyPct > 0) mult *= 1 + e.stickyPct;
    const stacks = e.acidStacks;
    if (stacks > 0) mult *= 1 + (e.def.kind === "boss" && !e.acidFull ? e.acidBonus / 2 : e.acidBonus) * stacks;
    if (e.weakArt === art) mult *= e.weakArtF;
    if (mult !== 1) {
      const f = amt * mult;
      const whole = Math.floor(f);
      e.dmgFrac += f - whole;
      amt = whole;
      if (e.dmgFrac >= 1 - 1e-9) { amt += 1; e.dmgFrac -= 1; }
    }
  }
  if (e.resist.includes(art) && !(s && s.flags.has("ignoriertResistenz")) && e.hackT <= 0) amt = Math.max(1, Math.floor(amt * 0.5));
  if (!o.overflow && e.damped && !o.ignoreDamped && !(s && s.flags.has("ignoriertDaempfung")) && e.acidStacks < 3 && !(e.stickyUndamp && e.stickyT > 0)) {
    amt = Math.max(1, amt - 1);
  }
  if (o.cap !== undefined) amt = Math.min(amt, o.cap);
  return deal(g, e, amt, art, src, o.dx ?? 0, o.dy ?? 0);
}

function applyBoni(e: Enemy, s: TowerStats, amt: number): number {
  const b = s.boni;
  const use = (k: string) => { const x = b.get(k); if (x) amt = amt * x.faktor + x.plus; };
  if (e.flying) use("flieger");
  if (e.isBossLike) use("boss");
  if (e.hp >= 3) use("huelle3");
  if (e.damped) use("gedaempft");
  if (e.freezeT > 0) use("gefroren");
  if (e.rootT > 0) use("verwurzelt");
  if (e.markT > 0 || e.fieldMarkT > 0) use("markiert");
  if (e.stickyT > 0) use("klebrig");
  if (e.haltT > 0) use("betaeubt");
  if (e.camo || e.hidden) use("getarnt");
  if (g_hasAura(e)) use("aura");
  return Math.round(amt);
}

function g_hasAura(e: Enemy): boolean {
  return e.def.aura !== null || e.def.abilities.some((a) => a.typ === "reparaturAura" || a.typ === "schildAura" || a.typ === "tarnAura");
}

function shieldRenewTime(g: Game, e: Enemy): number {
  return e.def.kind === "rostling" ? 6 : (e.def.abilities.find((a) => a.typ === "schildring")?.fenster as number) || 6;
}

/** Bucht Schaden; platzt die Hülle, werden Kerne gezahlt und Kinder erzeugt. */
export function deal(g: Game, e: Enemy, amt: number, art: DamageType, src: HitSrc, dx: number, dy: number): number {
  const tower = src.tower;
  const applied = Math.min(amt, e.hp);
  g.stats.schaden[art] = (g.stats.schaden[art] || 0) + applied;
  if (tower) tower.counters.schaden += applied;
  e.hitFlash = 0.08;
  if (amt < e.hp) {
    e.hp -= amt;
    e.totalHp -= amt;
    g.events.push({ k: "hit", id: e.id, x: e.x, y: e.y, art, amt, dx, dy });
    if (e.def.kind === "boss") g.checkBossPhase(e);
    return amt;
  }
  // Hülle platzt
  const overflow = amt - e.hp;
  const def = e.def;
  let kerne = kerneForHull(g.c, def.id, e.mods, g.mode);
  const bonus = (src.stats ? src.stats.kerneBonus : 0) + leaderBonus(g, e, src);
  if (bonus > 0) kerne = Math.round(kerne * (1 + bonus));
  if (e.markT > 0 && e.markGeld > 0) kerne += Math.ceil(kerne * e.markGeld);
  if (e.gold > 0) { kerne += Math.round(e.gold); e.gold = 0; }
  // Affenstadt: Extrageld, Bruchteile sammeln sich am Turm
  if (tower && tower.buffKerne > 0) { tower.geldRest += kerne * tower.buffKerne; const n = Math.floor(tower.geldRest); tower.geldRest -= n; kerne += n; }
  // Beute an den jetzigen Besitzer des Turms (herrenlos: an alle verbundenen Spieler, 3.2)
  const who = tower ? tower.owner : src.owner;
  g.pay(who, kerne, tower);
  if (def.kind === "waechter") g.pay(who, g.c.balance.waechterPraemie * def.nummer, tower);
  if (def.kind === "boss") g.pay(who, g.c.balance.bossPraemie * def.nummer, tower);
  g.stats.huellen++;
  g.stats.getoetet[def.id] = (g.stats.getoetet[def.id] || 0) + 1;
  if (tower) tower.counters.huellen++;
  const kids = def.kinder;
  const total = kids.reduce((a, k) => a + k.anzahl, 0);
  const firstKid = kids.length ? kids[0].id : null;
  g.events.push({ k: "pop", id: e.id, unit: def.id, next: firstKid, x: e.x, y: e.y, kerne, owner: who });
  if (def.kind === "boss" || def.kind === "waechter") { g.events.push({ k: "bossDown", id: e.id, unit: def.id, x: e.x, y: e.y }); g.noteBossDown(e); }
  schrottPlatzen(g, e, tower);
  g.onPop(e, src);
  if (!total) {
    e.alive = false;
    g.events.push({ k: "kill", id: e.id, unit: def.id, x: e.x, y: e.y });
    return amt;
  }
  const children = g.spawnChildren(e);
  if (overflow > 0) {
    const share = Math.floor(overflow / children.length);
    const rest = overflow - share * children.length;
    children.forEach((ch, i) => {
      const a = share + (i === 0 ? rest : 0);
      if (a > 0) hit(g, ch, a, art, src, { overflow: true, dx, dy });
    });
  }
  return amt;
}

function leaderBonus(g: Game, e: Enemy, src: HitSrc): number {
  const sp = src.stats?.spezial.get("anfuehrer");
  if (!sp || !src.tower || src.tower.target !== "erster") return 0;
  return Number(sp.bonus ?? 0.5);
}

// ---------------- Status ----------------

export function applyStatuses(g: Game, e: Enemy, map: Map<StatusId, StatusParams>, src: HitSrc, art?: DamageType): void {
  for (const [id, p] of map) {
    if (!e.alive) return;
    applyStatus(g, e, id, p, src, art);
  }
}

/** Wendet einen Status an (Regeln aus 6.6). Gibt true zurück, wenn er gewirkt hat. */
/**
 * Rückwärtslauf für d Sekunden. Danach (bzw. ab dem Auslösen für Dauer + Sperre) wirkt kein neuer
 * Rückwärtslauf, damit sich ein Rostling nicht dauerhaft festhalten lässt.
 */
function reverse(g: Game, e: Enemy, d: number): boolean {
  if (d <= 0 || e.revCd > 0) return false;
  const sp = g.c.balance.bewegungsSperre;
  e.revT = Math.max(e.revT, d);
  e.revCd = e.revT + (e.isBossLike ? sp.rueckwaertsBoss : sp.rueckwaerts);
  return true;
}

/** Nimmt einem Ballon Tarnung, Nachwachsen, Polster oder Schutzarten; seine Kinder bekommen sie auch nicht zurück. */
export function reinige(e: Enemy, p: StatusParams): boolean {
  const weg: string[] = [];
  if (p.tarnung && e.camo && !e.isBossLike) { e.camo = false; weg.push("getarnt"); }
  if (p.nachwuchs && e.regen) { e.regen = false; weg.push("regenerierend"); }
  if (p.polster && e.damped) { e.damped = false; weg.push("gedaempft"); }
  if (p.schutz && e.immun.length && !e.isBossLike) { e.immun = []; return true; }
  if (weg.length) e.mods = e.mods.filter((m) => !weg.includes(m));
  return weg.length > 0;
}

export function applyStatus(g: Game, e: Enemy, id: StatusId, p: StatusParams, src: HitSrc, _art?: DamageType): boolean {
  if (p.chance !== undefined && g.rng.next() >= p.chance) return false;
  if (p.nurFlieger && !e.flying) return false;
  if (p.nurBoss && !e.isBossLike) return false;
  if (p.ohneBoss && e.isBossLike) return false;
  const f = e.statusF;
  const d = (p.dauer ?? 1) * f;
  const towerId = src.tower ? src.tower.id : 0;
  switch (id) {
    case "langsam": {
      let st = p.staerke ?? 0.3, dd = d;
      if (e.flying && p.fliegerStaerke !== undefined) { st = Math.max(st, Number(p.fliegerStaerke)); dd = Math.max(d, Number(p.fliegerDauer ?? p.dauer ?? 1) * f); }
      if (e.isBossLike && p.bossMax !== undefined) st = Math.min(st, Number(p.bossMax));
      if (e.slowT <= 0) { e.slowPct = st; e.slowT = dd; }
      else { e.slowPct = Math.max(e.slowPct, st); e.slowT = Math.max(e.slowT, dd); }
      return true;
    }
    case "frost": {
      if ((isImmune(e, "frost") && !p.alles) || e.freezeT > 0 || (e.thawT > 0 && !p.erneut)) return false;
      const frei = e.isBossLike && p.bossDauer !== undefined ? Number(p.bossDauer) * f : d;
      if (frei <= 0) return false;
      e.freezeT = frei;
      if (p.nachStaerke) { e.frostNach = Number(p.nachStaerke); e.frostNachT = Number(p.nachDauer ?? 2) * f; }
      e.frostTower = towerId;
      g.events.push({ k: "freeze", id: e.id, x: e.x, y: e.y });
      return true;
    }
    case "brand": {
      if (isImmune(e, "hitze")) return false;
      e.burnT = Math.max(e.burnT, d);
      e.burnIv = p.intervall ?? 0.5;
      e.burnDmg = p.schaden ?? 1;
      if (e.burnTick <= 0) e.burnTick = e.burnIv;
      e.burnOwner = src.owner;
      e.burnTower = towerId;
      if (p.ansteckend) e.burnSpread = Math.max(e.burnSpread, Number(p.ansteckend));
      return true;
    }
    case "saeure": {
      if (isImmune(e, "saeure")) return false;
      const n = Math.max(1, Math.round(p.stapel ?? 1));
      const dur = (p.dauer ?? 5) * f;
      const max = Math.min(3, Math.round(Number(p.max ?? 3)));
      for (let k = 0; k < n; k++) {
        let slot = e.acidStacks < max ? e.acidT.findIndex((x) => x <= 0) : -1;
        if (slot < 0) {
          // volle Quelle: nur auffrischen (den kürzesten aktiven Stapel)
          let best = -1;
          for (let i = 0; i < 3; i++) if (e.acidT[i] > 0 && (best < 0 || e.acidT[i] < e.acidT[best])) best = i;
          slot = best >= 0 ? best : 0;
        }
        e.acidT[slot] = Math.max(e.acidT[slot], dur);
      }
      if (p.bossVoll) e.acidFull = true;
      e.acidBonus = Math.max(e.acidBonus, p.bonus ?? 0.1);
      e.acidOwner = src.owner;
      e.acidTower = towerId;
      if (p.zerfall) { e.acidDecayIv = Number(p.zerfall); if (e.acidDecayT <= 0) e.acidDecayT = e.acidDecayIv; }
      if (e.acidStacks >= 3) {
        if (e.rustT <= 0) g.events.push({ k: "rust", id: e.id, x: e.x, y: e.y });
        e.rustT = Math.max(e.rustT, Number(p.rost ?? 4));
      }
      return true;
    }
    case "wurzel": {
      if (e.offGround || e.rootT > 0 || e.rootThaw > 0) return false;
      const bf = e.def.kind === "boss" ? (p.bossFaktor ?? 0.4) : e.def.kind === "waechter" ? 0.75 : 1;
      e.rootT = (p.dauer ?? 1) * bf;
      if (p.schaden) { e.rootDmg = Number(p.schaden); e.rootIv = Number(p.intervall ?? 0.5); e.rootTick = e.rootIv; e.rootOwner = src.owner; e.rootTower = towerId; }
      else e.rootDmg = 0;
      return true;
    }
    case "hack": {
      e.hackT = Math.max(e.hackT, d);
      e.hackBonus = Math.max(e.hackBonus, p.bonus ?? 0);
      e.hackOwner = src.owner;
      e.hackTower = towerId;
      if (p.zerfall) {
        e.hackDrainIv = e.isBossLike ? Number(p.zerfallBoss ?? Number(p.zerfall) * 2) : Number(p.zerfall);
        if (e.hackDrainT <= 0) e.hackDrainT = e.hackDrainIv;
      }
      if (p.rueckwaerts) reverse(g, e, e.isBossLike ? Number(p.rueckwaertsBoss ?? Number(p.rueckwaerts) / 2) : Number(p.rueckwaerts));
      if (p.fernsteuerung) { e.hackRemote = Number(p.fernsteuerung); e.hackRemoteR = Number(p.fernRadius ?? 1); }
      return true;
    }
    case "mark":
      if (p.plus) e.markBonus = Math.max(e.markT > 0 ? e.markBonus : 0, Number(p.plus));
      if (p.geld) e.markGeld = Number(p.geld);
      e.markT = Math.max(e.markT, d);
      return true;
    case "reinigen": return reinige(e, p);
    case "vergolden":
      if (e.isBossLike || e.gold > 0 || (p.nurImmun && !e.immun.length)) return false;
      e.gold = Number(p.wert ?? 10);
      return true;
    case "klebrig": {
      e.stickySlow = Math.max(e.stickyT > 0 ? e.stickySlow : 0, p.staerke ?? 0.55);
      e.stickyT = Math.max(e.stickyT, d);
      if (p.bonus) e.stickyPct = Math.max(e.stickyPct, Number(p.bonus));
      if (p.panzerloeser) e.stickyUndamp = true;
      if (p.versiegeln) e.stickySeal = true;
      if (p.tief) e.stickyTief = true;
      if (p.schaden) { e.stickyDmg = Math.max(e.stickyDmg, Number(p.schaden)); e.stickyIv = Number(p.intervall ?? 1); }
      e.stickyOwner = src.owner; e.stickyTower = towerId;
      return true;
    }
    case "schwach": {
      e.weakPct = e.weakT > 0 ? Math.max(e.weakPct, p.staerke ?? 0.15) : p.staerke ?? 0.15;
      e.weakT = Math.max(e.weakT, d);
      return true;
    }
    case "halt": {
      if (e.haltCd > 0) return false;
      const steh = e.isBossLike && p.bossDauer !== undefined ? Number(p.bossDauer) * f : d;
      if (steh <= 0) return false;
      e.haltT = Math.max(e.haltT, steh);
      e.haltCd = p.sperre ?? 0;
      return true;
    }
    case "rueckstoss":
    case "zurueck": {
      if (e.pushCd > 0) return false;
      let w = p.weite ?? 0.5;
      if (e.isBossLike) w = Math.min(w, p.bossMax ?? 0.3);
      if (w <= 0) return false;
      e.dist = Math.max(0, e.dist - w);
      const sp = g.c.balance.bewegungsSperre;
      e.pushCd = e.isBossLike ? sp.rueckstossBoss : sp.rueckstoss;
      g.events.push({ k: "push", id: e.id, x: e.x, y: e.y, weite: w });
      return true;
    }
    case "rueckwaerts": return reverse(g, e, e.isBossLike ? Number(p.bossDauer ?? (p.dauer ?? 1) / 2) : p.dauer ?? 1);
    case "schock": { // Der Schlag kommt erst nach einer Weile
      if (e.schockT > 0) return false;
      const id = e.id, nach = Number(p.nach ?? 1);
      e.schockT = nach;
      g.schedule(nach, () => {
        const z = g.enemyById(id);
        if (!z?.alive || g.phase !== "kampf") return;
        g.events.push({ k: "arcs", tower: towerId, art: "energie", pts: [z.x - 0.3, z.y - 0.3, z.x + 0.3, z.y + 0.2] });
        strike(g, z, Number(p.schaden ?? 1), "energie", src, { noStatus: true, area: true });
      });
      return true;
    }
    case "enthuellen": e.revealT = Math.max(e.revealT, p.dauer ?? 1); return true;
    case "aurasperre":
      if (p.nurGefroren && e.freezeT <= 0) return false;
      e.auraOffT = Math.max(e.auraOffT, p.dauer ?? 1);
      return true;
    case "spore": {
      // Sporenwolke: Zeit in der Wolke zählt (Immunitätsbruch, Fraß, Pilzsturm)
      const iv = Number(p.intervall ?? 0.6);
      e.cloudTime = e.cloudSeen <= iv + 0.25 ? e.cloudTime + iv : iv;
      e.cloudSeen = 0;
      e.cloudTower = towerId;
      e.cloudBreak = Number(p.bruchNach ?? 0);
      e.cloudEat = Number(p.fressen ?? 0);
      e.cloudStorm = !!p.pilzsturm;
      if (e.cloudBreak > 0 && e.cloudTime >= e.cloudBreak) e.rustT = Math.max(e.rustT, iv + 0.3);
      return true;
    }
    case "sprungsperre": e.jumpBlockT = Math.max(e.jumpBlockT, p.dauer ?? 1); return true;
  }
  return false;
}

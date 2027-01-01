// Ballons: Bewegung (mit Weichen und Mündungen), Status-Zeitgeber, Nachwachsen und Kinder.
import { kindZusaetze, kinderVon } from "./balance";
import { folge, ziehe } from "./bosse";
import { applyStatus, hit, NO_SRC, srcOf } from "./combat";
import type { Enemy, Tower } from "./entities";
import type { Game } from "./game";
import { PORTAL_TIME } from "./map";
import { sogOrt } from "./sauger";

/** Regrow: So lange dauert es, bis eine Schicht nachgewachsen ist (Sekunden). */
export const NACHWACHSEN = 3;
/** Goldener Ballon: Tempo auf der Flucht. */
const FLUCHT = 3;

/** Ablageort für Ballons im Portal: weit weg von allen Türmen und Flächen. */
export const OFF_MAP = -500;

const tmp = [0, 0, 0];

/** Tempo eines Ballons (Zellen/s, negativ = rückwärts). */
export function speedOf(e: Enemy): number {
  const v = e.baseSpeed * e.speedF * e.wind * e.mapTempo * (e.fluchtT > 0 ? FLUCHT : 1);
  if (e.boss && e.boss.starr > 0) return 0;
  // BAD, Bosse und ihre Begleiter lassen sich nicht aufhalten
  if (e.def.stur) return v;
  if (e.freezeT > 0 || e.rootT > 0 || e.haltT > 0 || e.sog) return 0;
  let slow = e.slowT > 0 ? e.slowPct : 0;
  if (e.stickyT > 0) slow = Math.max(slow, e.stickySlow);
  slow = Math.min(0.8, Math.max(slow, e.fieldSlow, e.inZoneSlow));
  return (e.revT > 0 ? -0.5 : 1) * v * (1 - slow);
}

// ---------------- Bewegung ----------------

/** Bewegt einen Ballon um `d` Zellen auf seinem Weg (folgt Weichen und Mündungen). Gibt true zurück, wenn er den Herzbaum erreicht. */
export function advance(g: Game, e: Enemy, d: number): boolean {
  e.dist += d;
  if (e.dist < 0) e.dist = 0;
  for (let guard = 0; guard < 8; guard++) {
    const w = g.map.wayById.get(e.path)!;
    const p = g.map.pathById.get(e.path)!;
    if (w.weichen && w.weichen.length) {
      const wb = w.weichen.find((x) => e.dist >= x.bei && !e.passed.includes(w.id + "@" + x.bei));
      if (wb) {
        const key = w.id + "@" + wb.bei;
        const n = g.branchCounter.get(key) || 0;
        g.branchCounter.set(key, n + 1);
        const target = wb.ziele[n % wb.ziele.length];
        e.passed.push(key);
        if (target !== w.id) { e.dist -= wb.bei; e.path = target; continue; }
      }
    }
    if (e.dist >= p.length) {
      if (w.muendetIn) {
        if (w.muendetIn.portal) {
          // Teleport (M13, M20): kurz unsichtbar, dann am Ausgangsportal weiter
          p.sample(p.length, tmp);
          const ex = tmp[0], ey = tmp[1];
          e.portalT = PORTAL_TIME;
          e.dist = w.muendetIn.bei;
          e.path = w.muendetIn.weg;
          g.map.pathById.get(e.path)!.sample(e.dist, tmp);
          g.events.push({ k: "portal", id: e.id, x: ex, y: ey, x2: tmp[0], y2: tmp[1] });
          continue;
        }
        const bei = w.muendetIn.bei;
        e.dist = bei + (e.dist - p.length); e.path = w.muendetIn.weg;
        // Weichen vor der Mündung liegen schon hinter dem Ballon, sonst spränge er dorthin zurück
        for (const x of g.map.wayById.get(e.path)!.weichen ?? []) { const key = e.path + "@" + x.bei; if (x.bei < bei && !e.passed.includes(key)) e.passed.push(key); }
        continue;
      }
      return true;
    }
    break;
  }
  return false;
}

export function placeOnPath(g: Game, e: Enemy): void {
  const p = g.map.pathById.get(e.path)!;
  p.sample(e.dist, tmp);
  e.dir = tmp[2];
  e.x = e.wx = tmp[0] - Math.sin(tmp[2]) * e.lat;
  e.y = e.wy = tmp[1] + Math.cos(tmp[2]) * e.lat;
  if (e.portalT > 0) { e.x = e.y = OFF_MAP; return; }
  if (e.sog) sogOrt(g, e);
}

export function stepEnemies(g: Game, dt: number): void {
  const list = g.enemies;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    if (e.kopf) { if (e.hitFlash > 0) e.hitFlash -= dt; folge(g, e); continue; }
    stepStatus(g, e, dt);
    if (!e.alive) continue;
    if (e.lat !== 0) { e.lat *= Math.exp(-dt * 2.5); if (Math.abs(e.lat) < 0.01) e.lat = 0; }
    if (advance(g, e, speedOf(e) * (g.zeitT > 0 ? (e.def.kind === "boss" ? g.zeitBoss : 0) : 1) * dt)) { g.leak(e); continue; }
    placeOnPath(g, e);
    if (e.boss?.spur) ziehe(g, e);
  }
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.alive) list[w++] = e;
    else g.recycleEnemy(e);
  }
  list.length = w;
}

function stepStatus(g: Game, e: Enemy, dt: number): void {
  if (e.hitFlash > 0) e.hitFlash -= dt;
  if (e.portalT > 0) e.portalT -= dt;
  if (e.sogSperre > 0) e.sogSperre -= dt;
  if (e.immuneFxT > 0) e.immuneFxT -= dt;
  if (e.markT > 0) { e.markT -= dt; if (e.markT <= 0) { e.markBonus = 1; e.markGeld = 0; } }
  if (e.fieldMarkT > 0) e.fieldMarkT -= dt;
  if (e.slowT > 0) e.slowT -= dt;
  if (e.revealT > 0) e.revealT -= dt;
  if (e.hackT > 0) { e.hackT -= dt; if (e.hackT <= 0) { e.hackBonus = 0; e.hackDrainIv = 0; e.hackRemote = 0; } }
  if (e.cloudSeen < 99) e.cloudSeen += dt;
  if (e.weakT > 0) e.weakT -= dt;
  if (e.stickyT > 0) { e.stickyT -= dt; if (e.stickyT <= 0) { e.stickyPct = 0; e.stickyDmg = 0; e.stickyTief = false; } }
  if (e.thawT > 0) e.thawT -= dt;
  if (e.rootThaw > 0) e.rootThaw -= dt;
  if (e.schockT > 0) e.schockT -= dt;
  if (e.haltT > 0) e.haltT -= dt;
  if (e.haltCd > 0) e.haltCd -= dt;
  if (e.revT > 0) e.revT -= dt;
  if (e.pushCd > 0) e.pushCd -= dt;
  if (e.revCd > 0) e.revCd -= dt;
  if (e.rustT > 0) e.rustT -= dt;
  if (e.invulnT > 0) e.invulnT -= dt;
  if (e.fluchtT > 0) e.fluchtT -= dt;
  if (e.freezeT > 0) { e.freezeT -= dt; if (e.freezeT <= 0) { e.thawT = 2; if (e.frostNachT > 0) { e.slowPct = Math.max(e.slowT > 0 ? e.slowPct : 0, e.frostNach); e.slowT = Math.max(e.slowT, e.frostNachT); e.frostNachT = 0; } } }
  if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) e.rootThaw = 2; }
  for (let k = 0; k < 3; k++) if (e.acidT[k] > 0) e.acidT[k] -= dt;
  if (e.regen && e.ahnen.length) {
    e.regenT -= dt;
    if (e.regenT <= 0) { e.regenT = NACHWACHSEN; wachse(g, e); }
  }
  if (e.burnT > 0) {
    e.burnT -= dt;
    e.burnTick -= dt;
    if (e.burnTick <= 0) {
      e.burnTick += e.burnIv;
      const bsrc = srcOf(g, e.burnOwner, e.burnTower, null);
      if (e.burnSpread > 0 && !e.tunnel) {
        // Flächenbrand: brennende Ballons zünden Nachbarn an
        for (const o of g.queryCircle(e.x, e.y, e.burnSpread, [])) {
          if (o === e || !o.alive || o.burnT > 0) continue;
          applyStatus(g, o, "brand", { dauer: 3, schaden: e.burnDmg, intervall: e.burnIv, ansteckend: e.burnSpread }, bsrc);
        }
      }
      hit(g, e, e.burnDmg, "hitze", bsrc, { dot: true });
      if (!e.alive) return;
    }
  } else { e.burnTick = 0; e.burnSpread = 0; }
  if (e.stickyDmg > 0 && e.stickyT > 0) {
    e.stickyTick -= dt;
    if (e.stickyTick <= 0) {
      e.stickyTick += e.stickyIv;
      hit(g, e, e.stickyDmg, "saeure", srcOf(g, e.stickyOwner, e.stickyTower, null), { dot: true, alles: true });
      if (!e.alive) return;
    }
  }
  if (e.rootDmg > 0 && e.rootT > 0) {
    e.rootTick -= dt;
    if (e.rootTick <= 0) {
      e.rootTick += e.rootIv;
      hit(g, e, e.rootDmg, "natur", srcOf(g, e.rootOwner, e.rootTower, null), { dot: true });
      if (!e.alive) return;
    }
  }
  if (e.hackRemote > 0 && e.hackT > 0) {
    // Fernsteuerung: gehackte Ballons beschädigen ihre Nachbarn
    e.hackRemoteT += dt;
    if (e.hackRemoteT >= 1) {
      e.hackRemoteT -= 1;
      const hsrc = srcOf(g, e.hackOwner, e.hackTower, null);
      for (const o of g.queryCircle(e.x, e.y, e.hackRemoteR, [])) if (o !== e && o.alive && !o.offGround) hit(g, o, e.hackRemote, "energie", hsrc, { area: true, dot: true });
    }
  }
  if (e.cloudEat > 0 && e.cloudSeen < 0.9) {
    e.cloudEatT += dt;
    if (e.cloudEatT >= e.cloudEat) {
      e.cloudEatT -= e.cloudEat;
      hit(g, e, 1, "natur", srcOf(g, "", e.cloudTower, null), { dot: true });
      if (!e.alive) return;
    }
  }
  if (e.acidDecayIv > 0 && e.acidStacks > 0) {
    e.acidDecayT -= dt;
    if (e.acidDecayT <= 0) {
      e.acidDecayT += e.acidDecayIv;
      hit(g, e, 1, "saeure", srcOf(g, e.acidOwner, e.acidTower, null), { dot: true });
      if (!e.alive) return;
    }
  }
  if (e.hackDrainIv > 0 && e.hackT > 0) {
    e.hackDrainT -= dt;
    if (e.hackDrainT <= 0) {
      e.hackDrainT += e.hackDrainIv;
      hit(g, e, 1, "energie", srcOf(g, e.hackOwner, e.hackTower, null), { dot: true });
      if (!e.alive) return;
    }
  }
}

/**
 * Regrow würde sich sonst endlos vermehren: Ein Regenbogen platzt in zwei Zebras, aus beiden wird wieder ein Regenbogen, und so fort.
 * Alles, was aus einem Ballon entsteht, darf zusammen höchstens das Dreifache seiner Stärke nachwachsen. Sind sehr viele Ballons
 * auf der Karte, ruht das Nachwachsen.
 */
const ZUWACHS = 3, ZU_VIELE = 1000;

/** Regrow: Der Ballon wird wieder zu dem, aus dem er entstanden ist. */
function wachse(g: Game, e: Enemy): void {
  if (g.enemies.length > ZU_VIELE) return;
  const def = g.c.units.get(e.ahnen[e.ahnen.length - 1])!, mehr = g.staerke(def, e.mods, e.runde) - g.staerke(e.def, e.mods, e.runde);
  if (e.stamm) { if (e.stamm.rest < mehr) return; e.stamm.rest -= mehr; }
  e.ahnen.pop();
  e.def = def;
  e.hp = e.hpMax = g.hullHp(def, e.fort, e.runde);
  e.totalHp = g.staerke(def, e.mods, e.runde);
  e.immun = def.immun.slice();
  e.baseSpeed = g.tempoVon(def, e.runde);
  e.nach++;
  g.events.push({ k: "heal", id: e.id, x: e.x, y: e.y });
}

// ---------------- Kinder ----------------

/** Erzeugt die Kinder eines geplatzten Ballons. Das erste Kind übernimmt die Id des Elternteils. */
export function spawnChildren(g: Game, e: Enemy): Enemy[] {
  const def = e.def;
  const children: Enemy[] = [];
  const parent = { dist: e.dist, path: e.path, mods: e.mods.slice(), lat: e.lat, runde: e.runde, ahnen: e.regen && def.kind === "ballon" ? [...e.ahnen, def.id] : [], stamm: e.regen ? e.stamm ?? { rest: ZUWACHS * g.staerke(def, e.mods, e.runde) } : null, nach: e.nach, ohneGeld: e.ohneGeld, gefolge: e.gefolge, passed: e.passed.slice(), sog: e.sog, sogT: e.sogT, sogSperre: e.sogSperre };
  const inherit = {
    slowPct: e.slowPct, slowT: e.slowT / 2, markT: e.markT / 2, burnT: e.burnT / 2, burnIv: e.burnIv, burnDmg: e.burnDmg, burnOwner: e.burnOwner, burnTower: e.burnTower,
    acid: e.acidT.map((x) => x / 2), acidBonus: e.acidBonus, acidOwner: e.acidOwner, acidTower: e.acidTower, hackT: e.hackT / 2, hackBonus: e.hackBonus,
    stickyT: e.stickyTief ? e.stickyT : e.stickyT / 2, stickySlow: e.stickySlow, stickyDmg: e.stickyDmg, stickyIv: e.stickyIv, stickyTick: e.stickyTick, stickyTief: e.stickyTief, stickyOwner: e.stickyOwner, stickyTower: e.stickyTower, stickyPct: e.stickyTief ? e.stickyPct : 0,
    frostNach: e.frostNach, frostNachT: e.frostNachT, frostTower: e.frostTower, markBonus: e.markBonus, markGeld: e.markGeld, haltT: e.haltT / 2, haltCd: e.haltCd, weakT: e.weakT / 2, weakPct: e.weakPct, freezeT: e.freezeT / 2, rootT: e.rootT / 2, revealT: e.revealT / 2,
    burnTick: e.burnTick, thawT: e.thawT, rootThaw: e.rootThaw, rustT: e.rustT,
  };
  // Aus einem Luftschiff kommen sie über die ganze Rumpflänge verteilt, sonst dicht hintereinander
  const kinder = kinderVon(def, e.runde), total = kinder.reduce((a, k) => a + k.anzahl, 0), rumpf = def.kind === "luftschiff" ? (def.optik.laenge ?? 2) * 0.62 : 0;
  let n = 0;
  for (const k of kinder) {
    const kd = g.c.units.get(k.id)!;
    for (let i = 0; i < k.anzahl; i++) {
      const reuse = n === 0 ? e : undefined;
      if (reuse) { const id = e.id; e.reset(); e.id = id; }
      const off = rumpf ? rumpf * (n / Math.max(1, total - 1) - 0.5) : 0.15 * n;
      const ch = g.makeEnemy(kd, kindZusaetze(def, parent.mods, kd, k), parent.path, Math.max(0, parent.dist - off), reuse, parent.runde);
      ch.ahnen = ch.regen ? parent.ahnen.slice() : [];
      ch.stamm = ch.regen ? parent.stamm : null;
      // War die geplatzte Schicht nachgewachsen, ist nur noch das erste Kind etwas wert
      ch.nach = Math.max(0, parent.nach - 1);
      ch.ohneGeld = parent.ohneGeld || (parent.nach > 0 && n > 0);
      ch.gefolge = parent.gefolge;
      ch.passed = parent.passed.slice();
      ch.sog = parent.sog; ch.sogT = parent.sogT; ch.sogSperre = parent.sogSperre;
      ch.lat = rumpf && kd.kind === "ballon" ? (n % 2 ? 0.3 : -0.3) : parent.lat;
      ch.slowPct = inherit.slowPct; ch.slowT = inherit.slowT; ch.markT = inherit.markT;
      ch.burnT = inherit.burnT; ch.burnIv = inherit.burnIv; ch.burnDmg = inherit.burnDmg; ch.burnOwner = inherit.burnOwner; ch.burnTower = inherit.burnTower;
      for (let s = 0; s < 3; s++) ch.acidT[s] = inherit.acid[s];
      ch.acidBonus = inherit.acidBonus; ch.acidOwner = inherit.acidOwner; ch.acidTower = inherit.acidTower;
      ch.hackT = inherit.hackT; ch.hackBonus = inherit.hackBonus; ch.stickyT = inherit.stickyT; ch.stickySlow = inherit.stickySlow;
      ch.stickyDmg = inherit.stickyDmg; ch.stickyIv = inherit.stickyIv; ch.stickyTick = inherit.stickyTick; ch.stickyTief = inherit.stickyTief; ch.stickyOwner = inherit.stickyOwner; ch.stickyTower = inherit.stickyTower; ch.stickyPct = Math.max(ch.stickyPct, inherit.stickyPct);
      ch.frostNach = inherit.frostNach; ch.frostNachT = inherit.frostNachT; ch.frostTower = inherit.frostTower;
      if (inherit.markT > 0) { ch.markBonus = inherit.markBonus; ch.markGeld = inherit.markGeld; }
      ch.weakT = inherit.weakT; ch.weakPct = inherit.weakPct; ch.freezeT = inherit.freezeT; ch.rootT = inherit.rootT; ch.revealT = inherit.revealT;
      ch.burnTick = inherit.burnTick; ch.thawT = inherit.thawT; ch.rootThaw = inherit.rootThaw; ch.rustT = inherit.rustT;
      ch.hitFlash = 0.08;
      placeOnPath(g, ch);
      if (!reuse) g.events.push({ k: "spawn", id: ch.id, unit: kd.id });
      children.push(ch);
      n++;
    }
  }
  return children;
}

/** Setzt die Pro-Tick-Felder zurück. Läuft nach dem Raumraster. */
export function clearTickFlags(g: Game): void {
  for (const e of g.enemies) { e.fieldSlow = 0; e.inZoneSlow = 0; e.wind = 1; }
  for (const t of g.towers) t.debuffRate = 1;
}

/** Betäubt einen Turm. Ein Schutz verkürzt oder verhindert es. */
export function stunTower(g: Game, t: Tower, dur: number, cause: string, from: Enemy | null): void {
  if (t.buffStunImmune) { g.events.push({ k: "stunBlocked", tower: t.id }); return; }
  const d = dur * t.buffStun;
  t.stunT = Math.max(t.stunT, d);
  g.events.push({ k: "stun", tower: t.id, dauer: d, cause, from: from ? from.id : 0 });
}

export { NO_SRC };

// Rostlinge: Bewegung (mit Weichen und Mündungen), Status-Zeitgeber, Auren, Sprünge, Wächter und Bosse (Kapitel 6–7).
import { applyStatus, hit, NO_SRC, srcOf } from "./combat";
import type { Enemy, Tower } from "./entities";
import { ZK } from "./entities";
import type { Game } from "./game";
import type { DamageType } from "./types";
import { PORTAL_TIME } from "./map";
import { onBossPhase } from "./mapFx";
import { sogOrt } from "./sauger";

/** Ablageort für Rostlinge im Portal: weit weg von allen Türmen und Flächen. */
export const OFF_MAP = -500;

const tmp = [0, 0, 0];
const near: Enemy[] = [];

/** Tempo eines Rostlings (Zellen/s, negativ = rückwärts). */
export function speedOf(e: Enemy): number {
  if (e.invulnT > 0 && e.def.kind === "boss") return 0;
  if (e.airT > 0) return e.jumpSpeed;
  if (e.freezeT > 0 || e.rootT > 0 || e.haltT > 0 || e.sog) return 0;
  let slow = e.slowT > 0 ? e.slowPct : 0;
  if (e.stickyT > 0) slow = Math.max(slow, e.stickySlow);
  slow = Math.max(slow, e.fieldSlow, e.inZoneSlow);
  if (e.def.kind === "boss") slow *= 0.5;
  const v = e.baseSpeed * e.speedF * e.mapTempo * (1 - Math.min(0.8, slow));
  return e.revT > 0 ? -0.5 * v : v;
}

// ---------------- Bewegung ----------------

/** Bewegt einen Rostling um `d` Zellen auf seinem Weg (folgt Weichen und Mündungen). Gibt true zurück, wenn er den Herzbaum erreicht. */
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
  if (e.portalT > 0) { e.x = e.y = OFF_MAP; return; }
  e.x = tmp[0] - Math.sin(tmp[2]) * e.lat;
  e.y = tmp[1] + Math.cos(tmp[2]) * e.lat;
  if (e.sog) sogOrt(g, e);
}

export function stepEnemies(g: Game, dt: number): void {
  const list = g.enemies;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!e.alive) continue;
    stepStatus(g, e, dt);
    if (!e.alive) continue;
    if (e.lat !== 0) { e.lat *= Math.exp(-dt * 2.5); if (Math.abs(e.lat) < 0.01) e.lat = 0; }
    if (advance(g, e, speedOf(e) * dt)) { g.leak(e); continue; }
    placeOnPath(g, e);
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
  if (e.camoAuraT > 0) e.camoAuraT -= dt;
  if (e.hackT > 0) { e.hackT -= dt; if (e.hackT <= 0) { e.hackBonus = 0; e.hackDrainIv = 0; e.hackRemote = 0; } }
  if (e.cloudSeen < 99) e.cloudSeen += dt;
  if (e.weakT > 0) e.weakT -= dt;
  if (e.stickyT > 0) { e.stickyT -= dt; if (e.stickyT <= 0) { e.stickyPct = 0; e.stickyUndamp = false; e.stickySeal = false; e.stickyDmg = 0; e.stickyTief = false; } }
  if (e.thawT > 0) e.thawT -= dt;
  if (e.rootThaw > 0) e.rootThaw -= dt;
  if (e.schockT > 0) e.schockT -= dt;
  if (e.haltT > 0) e.haltT -= dt;
  if (e.haltCd > 0) e.haltCd -= dt;
  if (e.revT > 0) e.revT -= dt;
  if (e.pushCd > 0) e.pushCd -= dt;
  if (e.revCd > 0) e.revCd -= dt;
  if (e.auraOffT > 0) e.auraOffT -= dt;
  if (e.jumpBlockT > 0) e.jumpBlockT -= dt;
  if (e.shieldRenew > 0) e.shieldRenew -= dt;
  if (e.rustT > 0) e.rustT -= dt;
  if (e.invulnT > 0) e.invulnT -= dt;
  if (e.kokonT > 0) { e.kokonT -= dt; if (e.kokonT <= 0) e.immunOverride = null; }
  if (e.airT > 0) e.airT -= dt;
  if (e.freezeT > 0) { e.freezeT -= dt; if (e.freezeT <= 0) { e.thawT = 2; if (e.frostNachT > 0) { e.slowPct = Math.max(e.slowT > 0 ? e.slowPct : 0, e.frostNach); e.slowT = Math.max(e.slowT, e.frostNachT); e.frostNachT = 0; } } }
  if (e.rootT > 0) { e.rootT -= dt; if (e.rootT <= 0) e.rootThaw = 2; }
  for (let k = 0; k < 3; k++) if (e.acidT[k] > 0) e.acidT[k] -= dt;
  if (e.regen) {
    e.regenT -= dt;
    if (e.regenT <= 0) {
      e.regenT = 4;
      if (e.hp < e.hpMax) { e.hp++; e.totalHp++; g.events.push({ k: "heal", id: e.id, x: e.x, y: e.y }); }
    }
  }
  if (e.burnT > 0) {
    e.burnT -= dt;
    e.burnTick -= dt;
    if (e.burnTick <= 0) {
      e.burnTick += e.burnIv;
      const bsrc = srcOf(g, e.burnOwner, e.burnTower, null);
      if (e.burnSpread > 0) {
        // Flächenbrand: brennende Rostlinge zünden Nachbarn an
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
    // Fernsteuerung: gehackte Rostlinge beschädigen ihre Nachbarn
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
  // Sprung (R23, W2)
  const jump = e.def.abilities.find((a) => a.typ === "sprung");
  if (jump) {
    e.jumpT -= dt;
    if (e.jumpT <= 0) {
      e.jumpT = Number(jump.intervall);
      const blocked = e.jumpBlockT > 0 || !e.aurasOn || e.freezeT > 0 || e.rootT > 0 || e.haltT > 0;
      if (!blocked) {
        e.airT = 0.4;
        e.jumpSpeed = e.baseSpeed * e.speedF + Number(jump.weite) / 0.4;
        g.events.push({ k: "jump", id: e.id, x: e.x, y: e.y });
      }
    }
  }
}

// ---------------- Kinder ----------------

/** Erzeugt die Kinder eines geplatzten Rostlings. Das erste Kind übernimmt die Id des Elternteils. */
export function spawnChildren(g: Game, e: Enemy): Enemy[] {
  const def = e.def;
  const children: Enemy[] = [];
  const parent = { dist: e.dist, path: e.path, mods: e.mods.slice(), lat: e.lat, passed: e.passed.slice(), sog: e.sog, sogT: e.sogT, sogSperre: e.sogSperre };
  const inherit = {
    slowPct: e.slowPct, slowT: e.slowT / 2, markT: e.markT / 2, burnT: e.burnT / 2, burnIv: e.burnIv, burnDmg: e.burnDmg, burnOwner: e.burnOwner, burnTower: e.burnTower,
    acid: e.acidT.map((x) => x / 2), acidBonus: e.acidBonus, acidOwner: e.acidOwner, acidTower: e.acidTower, hackT: e.hackT / 2, hackBonus: e.hackBonus,
    stickyT: e.stickyTief ? e.stickyT : e.stickyT / 2, stickySlow: e.stickySlow, stickyDmg: e.stickyDmg, stickyIv: e.stickyIv, stickyTick: e.stickyTick, stickyTief: e.stickyTief, stickyOwner: e.stickyOwner, stickyTower: e.stickyTower, stickyPct: e.stickyTief ? e.stickyPct : 0,
    frostNach: e.frostNach, frostNachT: e.frostNachT, frostTower: e.frostTower, markBonus: e.markBonus, markGeld: e.markGeld, haltT: e.haltT / 2, haltCd: e.haltCd, weakT: e.weakT / 2, weakPct: e.weakPct, freezeT: e.freezeT / 2, rootT: e.rootT / 2, revealT: e.revealT / 2,
    burnTick: e.burnTick, thawT: e.thawT, rootThaw: e.rootThaw, rustT: e.rustT,
  };
  const fan = def.abilities.some((a) => a.typ === "faecher");
  const eliteKids = def.abilities.some((a) => a.typ === "kinderElite");
  const total = def.kinder.reduce((a, k) => a + k.anzahl, 0);
  let n = 0;
  for (const k of def.kinder) {
    const kd = g.c.units.get(k.id)!;
    for (let i = 0; i < k.anzahl; i++) {
      const reuse = n === 0 ? e : undefined;
      if (reuse) { const id = e.id; e.reset(); e.id = id; }
      const childMods = kd.kind === "rostling" && def.kind !== "rostling" ? [] : parent.mods;
      const mods = [...new Set([...childMods, ...(eliteKids ? (["elite"] as const) : [])])].slice(0, 2);
      const off = fan ? 0.05 * n : 0.15 * n;
      const ch = g.makeEnemy(kd, mods, parent.path, Math.max(0, parent.dist - off), reuse);
      ch.passed = parent.passed.slice();
      ch.sog = parent.sog; ch.sogT = parent.sogT; ch.sogSperre = parent.sogSperre;
      ch.lat = fan ? (total > 1 ? -0.42 + (0.84 * n) / (total - 1) : 0) : parent.lat;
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

// ---------------- Auren und Fähigkeiten ----------------

/** Setzt die Pro-Tick-Felder zurück. Läuft nach dem Raumraster. */
export function clearTickFlags(g: Game): void {
  for (const e of g.enemies) { e.inShieldAura = false; e.fieldSlow = 0; e.inZoneSlow = 0; e.auraRadF = 1; }
  for (const t of g.towers) t.debuffRate = 1;
}

export function stepAuras(g: Game, dt: number): void {
  for (const e of g.enemies) {
    if (!e.alive) continue;
    const a = e.def.aura;
    if (a && e.aurasOn) {
      const r = a.radius * e.auraRadF;
      switch (a.typ) {
        case "reparatur": {
          e.timers[0] -= dt;
          if (e.timers[0] <= 0) {
            e.timers[0] = a.intervall ?? 3;
            let best: Enemy | null = null;
            for (const o of g.queryCircle(e.x, e.y, r, near)) {
              if (o === e || o.hp >= o.hpMax || o.def.kind !== "rostling") continue;
              if (!best || o.hp / o.hpMax < best.hp / best.hpMax) best = o;
            }
            if (best) {
              const h = Math.min(a.menge ?? 1, best.hpMax - best.hp);
              best.hp += h; best.totalHp += h;
              g.events.push({ k: "heal", id: best.id, x: best.x, y: best.y, from: e.id });
            }
          }
          break;
        }
        case "schild": for (const o of g.queryCircle(e.x, e.y, r, near)) shieldAura(o); break;
        case "tarnung": for (const o of g.queryCircle(e.x, e.y, r, near)) o.camoAuraT = Math.max(o.camoAuraT, a.nachwirkung ?? 1.5); break;
        case "magnet": break; // siehe towerAI.deflect
      }
    }
    if (e.def.kind === "rostling") {
      if (e.inShieldAura && e.shieldHits === 0 && e.shieldRenew <= 0) e.shieldHits = 1;
      continue;
    }
    if (e.def.kind === "waechter") stepGuardian(g, e, dt);
    else stepBoss(g, e, dt);
    if (e.inShieldAura && e.shieldHits === 0 && e.shieldRenew <= 0) e.shieldHits = 1;
  }
  // Schilde der Rostlinge im Feld eines Aegis-Bots (für Rostlinge, die nach dem Emitter im Array liegen)
  for (const e of g.enemies) if (e.alive && e.inShieldAura && e.shieldHits === 0 && e.shieldRenew <= 0) e.shieldHits = 1;
}

function shieldAura(o: Enemy): void { o.inShieldAura = true; }

function guardianAura(g: Game, e: Enemy, typ: string, p: Record<string, unknown>, dt: number): void {
  if (!e.aurasOn) return;
  const r = Number(p.radius ?? 2) * e.auraRadF;
  if (typ === "schildAura") { for (const o of g.queryCircle(e.x, e.y, r, near)) shieldAura(o); return; }
  if (typ === "tarnAura") { for (const o of g.queryCircle(e.x, e.y, r, near)) o.camoAuraT = Math.max(o.camoAuraT, 1.5); return; }
  if (typ === "reparaturAura") {
    e.healAcc += Number(p.proSekunde ?? 2) * dt;
    if (e.healAcc < 1) return;
    const amount = Math.floor(e.healAcc);
    e.healAcc -= amount;
    for (const o of g.queryCircle(e.x, e.y, r, near)) {
      if (o === e || o.def.kind !== "rostling" || o.hp >= o.hpMax) continue;
      const h = Math.min(amount, o.hpMax - o.hp);
      o.hp += h; o.totalHp += h;
      if (g.tickCount % 30 === 0) g.events.push({ k: "heal", id: o.id, x: o.x, y: o.y, from: e.id });
    }
  }
}

function stepGuardian(g: Game, e: Enemy, dt: number): void {
  e.def.abilities.forEach((a, i) => {
    switch (a.typ) {
      case "schildring":
        if (e.shieldHits === 0 && e.shieldRenew <= 0) e.shieldHits = Number(a.treffer ?? 1);
        break;
      case "schildAura": case "tarnAura": case "reparaturAura":
        guardianAura(g, e, a.typ, a, dt);
        break;
      case "wechselImmunitaet": {
        e.timers[i] -= dt;
        if (e.timers[i] <= 0) {
          e.timers[i] = Number(a.intervall ?? 15);
          const arten = a.arten as DamageType[];
          e.immun = [arten[Math.floor(g.rng.next() * arten.length)]];
          g.events.push({ k: "immunWechsel", id: e.id, x: e.x, y: e.y, art: e.immun[0] });
        }
        break;
      }
    }
  });
}

// ---------------- Bosse ----------------

/** Phase aus Lebensanteil bestimmen und bei Wechsel anwenden (0,8 s unverwundbar, Banner, Wackeln). */
export function checkBossPhase(g: Game, e: Enemy): void {
  const ph = e.def.phasen;
  const frac = e.hp / e.hpMax;
  let target = 0;
  for (let i = 1; i < ph.length; i++) if (frac < ph[i].ab) target = i;
  if (target <= e.phase) return;
  e.phase = target;
  e.invulnT = 0.8;
  enterPhase(g, e);
  g.events.push({ k: "phase", id: e.id, unit: e.def.id, phase: target, name: ph[target].name, x: e.x, y: e.y });
  if (e.def.kind === "boss") onBossPhase(g);
}

export function enterPhase(g: Game, e: Enemy): void {
  const p = e.def.phasen[e.phase];
  e.immun = p.immun.slice();
  e.resist = p.resistent.slice();
  e.speedF = 1;
  e.weakArt = null; e.weakArtF = 1;
  for (let i = 0; i < e.timers.length; i++) { e.timers[i] = 0; e.warned[i] = null; }
  p.effekte.forEach((fx, i) => {
    if (fx.typ === "tempo") e.speedF = Number(fx.faktor);
    if (fx.typ === "schwaeche") { e.weakArt = fx.art as DamageType; e.weakArtF = Number(fx.faktor); }
    if (fx.typ === "rotation") { e.immun = [(fx.arten as DamageType[])[e.rotIdx % (fx.arten as DamageType[]).length]]; e.timers[i] = Number(fx.intervall); }
    if (fx.typ === "abwurf" || fx.typ === "ruf" || fx.typ === "netz" || fx.typ === "zuendung" || fx.typ === "sperre" || fx.typ === "kokon" || fx.typ === "schildring") {
      e.timers[i] = Number(fx.intervall) * (fx.typ === "kokon" ? 0.5 : 1);
    }
  });
}

function stepBoss(g: Game, e: Enemy, dt: number): void {
  const p = e.def.phasen[e.phase];
  p.effekte.forEach((fx, i) => {
    const due = () => { e.timers[i] -= dt; if (e.timers[i] > 0) return false; e.timers[i] += Number(fx.intervall); return true; };
    switch (fx.typ) {
      case "abwurf":
        if (due()) dropUnits(g, e, String(fx.id), Number(fx.anzahl));
        break;
      case "ruf":
        if (due()) {
          const ids = fx.ids as string[];
          dropUnits(g, e, ids[Math.floor(g.rng.next() * ids.length)], Number(fx.anzahl));
        }
        break;
      case "hitzeAura":
        for (const t of g.towers) if (Math.hypot(t.x - e.x, t.y - e.y) <= Number(fx.radius) + t.r) t.debuffRate = Math.min(t.debuffRate, Number(fx.feuerrate));
        break;
      case "netz": case "zuendung": case "sperre":
        telegraphed(g, e, i, dt, fx);
        break;
      case "kokon":
        if (due()) { e.kokonT = Number(fx.dauer); e.immunOverride = (fx.ausser as DamageType[]).slice(); g.events.push({ k: "kokon", id: e.id, x: e.x, y: e.y }); }
        break;
      case "tarnAura":
        if (e.aurasOn) for (const o of g.queryCircle(e.x, e.y, Number(fx.radius) * e.auraRadF, near)) o.camoAuraT = Math.max(o.camoAuraT, 1.5);
        break;
      case "schmelzspur": {
        for (const z of g.zones) {
          if (!z.alive || z.kind === ZK.glut) continue;
          if (Math.hypot(z.x - e.x, z.y - e.y) < z.r * 0.5 + 0.8) { z.alive = false; g.events.push({ k: "zoneGone", x: z.x, y: z.y }); }
        }
        e.timers[i] -= dt;
        if (e.timers[i] <= 0) { e.timers[i] = 0.35; g.addZone({ kind: ZK.glut, x: e.x, y: e.y, r: 0.55, dur: Number(fx.dauer ?? 5), damage: 0 }); }
        break;
      }
      case "rotation":
        if (due()) {
          const arten = fx.arten as DamageType[];
          e.rotIdx++;
          e.immun = [arten[e.rotIdx % arten.length]];
          g.events.push({ k: "immunWechsel", id: e.id, x: e.x, y: e.y, art: e.immun[0] });
        }
        break;
      case "schildring":
        if (due()) { e.shieldHits = Math.max(e.shieldHits, Number(fx.treffer)); g.events.push({ k: "shield", id: e.id, x: e.x, y: e.y }); }
        break;
    }
  });
}

/** Vorwarnzeit großer Boss-Fähigkeiten (15.3: Warnmarker 3 s). */
export const BOSS_WARN = 3;

/** Ziele einer großen Boss-Fähigkeit, zum Zeitpunkt der Vorwarnung gewählt. */
function bossTargets(g: Game, e: Enemy, fx: { typ: string; [k: string]: unknown }): Tower[] {
  const r = Number(fx.radius);
  switch (fx.typ) {
    case "netz":
      return g.towers.filter((t) => Math.hypot(t.x - e.x, t.y - e.y) <= r).sort((a, b) => b.totalLevel - a.totalLevel || a.id - b.id).slice(0, Number(fx.anzahl));
    case "zuendung": {
      let best: Tower | null = null, bd = Infinity;
      for (const t of g.towers) { const d = Math.hypot(t.x - e.x, t.y - e.y); if (d <= r && d < bd) { bd = d; best = t; } }
      return best ? [best] : [];
    }
    default: {
      const pool = g.towers.slice().sort((a, b) => a.id - b.id), out: Tower[] = [];
      for (let k = 0; k < Number(fx.anzahl) && pool.length; k++) out.push(pool.splice(Math.floor(g.rng.next() * pool.length), 1)[0]);
      return out;
    }
  }
}

/**
 * Netz, Zündung, Systemsperre: Ziele werden {@link BOSS_WARN} s vorher gewählt und angekündigt (Warnmarker),
 * dann trifft es genau diese Türme, sofern sie noch stehen. Ohne Ziel bei der Vorwarnung wird beim Auslösen neu gesucht.
 */
function telegraphed(g: Game, e: Enemy, i: number, dt: number, fx: { typ: string; [k: string]: unknown }): void {
  e.timers[i] -= dt;
  if (e.warned[i] === null && e.timers[i] <= BOSS_WARN) {
    const ids = bossTargets(g, e, fx).map((t) => t.id);
    e.warned[i] = ids;
    if (ids.length) g.events.push({ k: "bossWarn", id: e.id, unit: e.def.id, typ: fx.typ, towers: ids, t: Math.max(0, e.timers[i]) });
  }
  if (e.timers[i] > 0) return;
  e.timers[i] += Number(fx.intervall);
  const ids = e.warned[i] ?? [];
  e.warned[i] = null;
  const hit = ids.length ? ids.map((id) => g.towerById(id)).filter((t): t is Tower => !!t) : bossTargets(g, e, fx);
  for (const t of hit) stunTower(g, t, Number(fx.dauer), fx.typ, e);
}

/** Kernschmelze (B3 Phase 4): beim Tod alle Türme im Radius außer Betrieb, ohne Schutz. */
export function onBossDeath(g: Game, e: Enemy): void {
  if (e.def.kind !== "boss") return;
  const fx = e.def.phasen[e.phase].effekte.find((x) => x.typ === "kernschmelze");
  if (!fx) return;
  g.events.push({ k: "kernschmelze", x: e.x, y: e.y, r: Number(fx.radius) });
  for (const t of g.towers) if (Math.hypot(t.x - e.x, t.y - e.y) <= Number(fx.radius)) stunTower(g, t, Number(fx.dauer), "kernschmelze", e, true);
}

function dropUnits(g: Game, e: Enemy, id: string, count: number): void {
  const def = g.c.units.get(id);
  if (!def) return;
  for (let k = 0; k < count; k++) {
    const ch = g.makeEnemy(def, [], e.path, Math.max(0, e.dist - 0.3 - 0.18 * k));
    ch.passed = e.passed.slice();
    ch.lat = (k % 2 ? 1 : -1) * 0.25 * ((k >> 1) + 1) / Math.max(1, count / 2);
    placeOnPath(g, ch);
    g.events.push({ k: "spawn", id: ch.id, unit: def.id });
  }
  g.events.push({ k: "drop", id: e.id, unit: id, x: e.x, y: e.y, n: count });
}

/** Betäubt einen Turm. Ein Schutz verkürzt oder verhindert, außer bei der Kernschmelze. */
export function stunTower(g: Game, t: Tower, dur: number, cause: string, from: Enemy | null, unblockable = false): void {
  let d = dur;
  if (!unblockable) {
    if (t.buffStunImmune) { g.events.push({ k: "stunBlocked", tower: t.id }); return; }
    d *= t.buffStun;
  }
  t.stunT = Math.max(t.stunT, d);
  g.events.push({ k: "stun", tower: t.id, dauer: d, cause, from: from ? from.id : 0 });
}

export { NO_SRC };

// Geschosse (6.7) und liegende Zonen: gerade, verfolgend, Wurf, prallend; Pfützen, Wolken, Feuer, Minen.
import { applyStatuses, hit, strike, type HitSrc } from "./combat";
import { PK, type Enemy, type Projectile, type Zone } from "./entities";
import type { Game } from "./game";
import { areaHits, canTarget, markNet } from "./towerAI";
import type { TowerStats } from "./towerStats";
import type { DamageType } from "./types";

const cand: Enemy[] = [];

function srcOfP(g: Game, p: { owner: string; tower: number; stats: TowerStats | null }): HitSrc {
  return { owner: p.owner, tower: g.towerById(p.tower), stats: p.stats };
}

export function stepProjectiles(g: Game, dt: number): void {
  const list = g.projectiles;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p.alive) continue;
    if (p.kind === PK.wurf) { stepLob(g, p, dt); continue; }
    if (p.kind === PK.verfolgend || p.kind === PK.prallend) steer(g, p, dt);
    const step = p.speed * dt;
    const sub = Math.max(1, Math.ceil(step / 0.25));
    for (let k = 0; k < sub && p.alive; k++) {
      p.x += (p.vx * dt) / sub;
      p.y += (p.vy * dt) / sub;
      p.life -= step / sub;
      if (p.returning) {
        const t = g.towerById(p.tower);
        if (!t || Math.hypot(t.x - p.x, t.y - p.y) < 0.4) { p.alive = false; break; }
      }
      if (p.life <= 0 || p.x < -2 || p.y < -2 || p.x > 34 || p.y > 20) {
        if (p.kind === PK.verfolgend && p.stats && p.stats.flaeche > 0 && p.life <= 0) explode(g, p.x, p.y, p.stats.flaeche, p.damage, p.art, srcOfP(g, p), p.stats, p.hitAir);
        p.alive = false;
        break;
      }
      if (g.phase !== "kampf") continue;
      g.queryCircle(p.x, p.y, p.radius, cand);
      for (const e of cand) {
        if (!p.alive) break;
        if (!e.alive || p.hits.includes(e.id)) continue;
        if (e.flying ? !p.hitAir : !p.hitGround) continue;
        if (!e.flying && e.airT > 0 && !p.hitAir) continue;
        impact(g, p, e);
      }
    }
  }
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (p.alive) list[w++] = p;
    else g.recycleProjectile(p);
  }
  list.length = w;
}

/** Verfolgende Geschosse lenken mit begrenzter Drehrate nach; verlorene Ziele: neues Ziel im Umkreis von 1,5. */
function steer(g: Game, p: Projectile, dt: number): void {
  if (p.returning) {
    const t = g.towerById(p.tower);
    if (t) turnTo(p, Math.atan2(t.y - p.y, t.x - p.x), 30, dt);
    return;
  }
  let e = p.targetId ? g.enemyById(p.targetId) : null;
  if (!e || !e.alive) {
    e = null;
    let bd = 1.5;
    for (const o of g.queryCircle(p.x, p.y, 1.5, cand)) {
      if (p.hits.includes(o.id) || (o.flying ? !p.hitAir : !p.hitGround)) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < bd) { bd = d; e = o; }
    }
    p.targetId = e ? e.id : 0;
    if (!e) {
      if (p.kind === PK.verfolgend && p.turn > 0) { p.life = Math.min(p.life, 0.6); }
      return;
    }
  }
  turnTo(p, Math.atan2(e.y - p.y, e.x - p.x), p.kind === PK.prallend ? 40 : p.turn, dt);
}

function turnTo(p: Projectile, want: number, rate: number, dt: number): void {
  const cur = Math.atan2(p.vy, p.vx);
  let d = want - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  const step = rate * dt;
  const a = cur + (Math.abs(d) <= step ? d : Math.sign(d) * step);
  p.vx = Math.cos(a) * p.speed;
  p.vy = Math.sin(a) * p.speed;
}

function impact(g: Game, p: Projectile, e: Enemy): void {
  p.hits.push(e.id);
  const src = srcOfP(g, p);
  const s = p.stats;
  let dmg = p.damage;
  if (p.crit > 0 && g.rng.next() < p.crit) dmg *= p.critMult;
  const hx = e.x, hy = e.y;
  if (p.kind === PK.verfolgend && s && s.flaeche > 0) {
    explode(g, hx, hy, s.flaeche, dmg, p.art, src, s, p.hitAir);
    p.alive = false;
    return;
  }
  strike(g, e, dmg, p.art, src, { ignoreDamped: p.ignoreDamped, dx: p.vx / p.speed, dy: p.vy / p.speed });
  if (s) {
    markNet(g, s, hx, hy);
    if (s.zweitSchaden > 0 && s.zweitRadius > 0) explode(g, hx, hy, s.zweitRadius, s.zweitSchaden, s.zweitArt, src, s, p.hitAir, true);
    if (s.splitter > 0 && p.kind !== PK.drohne) splinters(g, p, hx, hy, s);
  }
  if (p.kind === PK.prallend) { bounce(g, p, hx, hy); return; }
  p.pierce--;
  if (p.pierce <= 0) p.alive = false;
}

/** Prallendes Geschoss: springt zum nächsten Ziel in Sprungweite. */
function bounce(g: Game, p: Projectile, x: number, y: number): void {
  p.bounces--;
  const t = g.towerById(p.tower);
  if (p.bounces > 0 && p.stats) {
    let best: Enemy | null = null, bd = Infinity;
    for (const o of g.queryCircle(x, y, p.stats.sprungweite || 2, cand)) {
      if (p.hits.includes(o.id) || !o.alive) continue;
      if (t ? !canTarget(g, t, o) : o.hidden) continue;
      const d = Math.hypot(o.x - x, o.y - y);
      if (d < bd) { bd = d; best = o; }
    }
    if (best) { p.targetId = best.id; p.life = Math.max(p.life, (p.stats.sprungweite || 2) + 1); return; }
  }
  if (p.stats && p.stats.flags.has("rueckkehr") && !p.returning && t) {
    p.returning = true;
    p.hits.length = 0;
    p.life = 40;
    return;
  }
  p.alive = false;
}

function splinters(g: Game, p: Projectile, x: number, y: number, s: TowerStats): void {
  const n = Math.round(s.splitter);
  const t = g.towerById(p.tower);
  const off = g.rng.next() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const a = off + (i / n) * Math.PI * 2;
    const q = g.newProjectile();
    q.kind = PK.gerade; q.look = p.look;
    q.x = x; q.y = y; q.speed = 9; q.vx = Math.cos(a) * 9; q.vy = Math.sin(a) * 9;
    q.life = 1.4; q.pierce = 1; q.damage = s.splitterSchaden || 1; q.art = p.art;
    q.owner = p.owner; q.tower = t ? t.id : p.tower; q.stats = null; q.hitAir = p.hitAir; q.hitGround = true;
    q.hits.push(...p.hits);
  }
}

// ---------------- Wurf ----------------

function stepLob(g: Game, p: Projectile, dt: number): void {
  p.t += dt;
  const k = Math.min(1, p.t / p.T);
  p.x = p.sx + (p.tx - p.sx) * k;
  p.y = p.sy + (p.ty - p.sy) * k;
  p.z = Math.sin(k * Math.PI) * Math.min(2.2, 0.6 + p.T * 1.2);
  p.vx = (p.tx - p.sx) / p.T;
  p.vy = (p.ty - p.sy) / p.T;
  if (k < 1) return;
  p.alive = false;
  if (g.phase !== "kampf" || !p.stats) return;
  land(g, p.tx, p.ty, p.damage, p.art, srcOfP(g, p), p.stats, p.hitAir);
}

/** Einschlag eines Wurfs: Fläche, Zone, Splitter. */
export function land(g: Game, x: number, y: number, dmg: number, art: DamageType, src: HitSrc, s: TowerStats, air: boolean): void {
  if (dmg > 0 || s.status.size) explode(g, x, y, s.flaeche || 0.6, dmg, art, src, s, air);
  if (s.zoneDauer > 0) {
    g.addZone({
      kind: zoneKind(s), x, y, r: s.zoneRadius || 1, dur: s.zoneDauer, interval: s.zoneIntervall, damage: s.zoneSchaden,
      art: s.zoneArt, owner: src.owner, tower: src.tower ? src.tower.id : 0, stats: s, hitAir: s.flags.has("zoneLuft"),
    });
  }
}

export function zoneKind(s: TowerStats): number {
  switch (s.zoneArt) {
    case "saeure": return 0;
    case "natur": return s.zoneSchaden > 0 && s.zoneStatus.size === 0 ? 1 : s.zoneStatus.has("langsam") && !s.zoneStatus.has("klebrig") ? 4 : 1;
    case "hitze": return 2;
    case "frost": return 9;
    default: return s.zoneStatus.has("klebrig") ? 3 : s.zoneStatus.has("enthuellen") ? 6 : 5;
  }
}

/** Explosion/Fläche: trifft jedes Ziel einmal, Getarnte immer, Flieger nur mit `air`. */
export function explode(g: Game, x: number, y: number, r: number, dmg: number, art: DamageType, src: HitSrc, s: TowerStats | null, air: boolean, noStatus = false): number {
  g.events.push({ k: "boom", x, y, r, art });
  let n = 0;
  for (const e of g.queryCircle(x, y, r, [])) {
    if (s ? !areaHits(s, e, air) : e.offGround && !air) continue;
    strike(g, e, dmg, art, src, { area: true, noStatus });
    n++;
  }
  return n;
}

// ---------------- Zonen ----------------

export function stepZones(g: Game, dt: number): void {
  const list = g.zones;
  for (let i = 0; i < list.length; i++) {
    const z = list[i];
    if (!z.alive) continue;
    z.t -= dt;
    if (z.t <= 0) { z.alive = false; if (z.mine) mineGone(g, z); continue; }
    if (g.phase !== "kampf") continue;
    if (z.drift !== 0 && z.path) {
      const p = g.map.pathById.get(z.path);
      if (p) { z.dist = Math.max(0, z.dist - z.drift * dt); const o = [0, 0, 0]; p.sample(z.dist, o); z.x = o[0]; z.y = o[1]; }
    }
    if (z.mine) { stepMine(g, z, dt); continue; }
    if (!z.stats && z.damage <= 0) continue;
    z.tickT -= dt;
    if (z.tickT > 0) continue;
    z.tickT += z.interval;
    const src = srcOfP(g, z);
    for (const e of g.queryCircle(z.x, z.y, z.r, cand)) {
      if (e.offGround && !(z.hitAir && e.flying)) continue;
      if (z.damage > 0) hit(g, e, z.damage, z.art, src, { area: true, dot: true });
      if (e.alive && z.stats && z.stats.zoneStatus.size) applyStatuses(g, e, z.stats.zoneStatus, src);
    }
  }
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const z = list[i];
    if (z.alive) list[w++] = z;
    else g.recycleZone(z);
  }
  list.length = w;
}

function stepMine(g: Game, z: Zone, dt: number): void {
  if (z.armed > 0) { z.armed -= dt; return; }
  for (const e of g.queryCircle(z.x, z.y, 0.45, cand)) {
    if (e.offGround) continue;
    detonate(g, z);
    return;
  }
}

export function detonate(g: Game, z: Zone): void {
  if (!z.alive) return;
  z.alive = false;
  mineGone(g, z);
  const s = z.stats;
  const src = srcOfP(g, z);
  explode(g, z.x, z.y, z.r, z.damage, z.art, src, s, false);
  if (s) {
    if (s.splitter > 0) {
      const t = g.towerById(z.tower);
      if (t) {
        const off = g.rng.next() * Math.PI * 2;
        for (let i = 0; i < s.splitter; i++) {
          const q = g.spawnProjectile(t, off + (i / s.splitter) * Math.PI * 2, PK.gerade, z.x, z.y);
          q.damage = s.splitterSchaden || 1; q.life = 1.4; q.pierce = 1; q.stats = null;
        }
      }
    }
    if (s.zoneDauer > 0) land(g, z.x, z.y, 0, z.art, src, s, false);
    const chain = s.spezial.get("kettenzuendung");
    if (chain) for (const o of g.zones) if (o.alive && o.mine && Math.hypot(o.x - z.x, o.y - z.y) <= Number(chain.radius)) detonate(g, o);
  }
}

function mineGone(g: Game, z: Zone): void {
  const t = g.towerById(z.tower);
  if (t && t.mines > 0) t.mines--;
}

// Geschosse (6.7) und liegende Zonen: gerade, verfolgend, Wurf, prallend; Pfützen, Wolken, Feuer, Minen.
import { applyStatus, applyStatuses, hit, isImmune, strike, type HitOpts, type HitSrc } from "./combat";
import { PK, type Enemy, type Projectile, type Zone } from "./entities";
import type { Game } from "./game";
import { haufenEnde, stepHaufen, teile } from "./besonderes";
import { SCHUSS, schussOptik } from "./optik";
import { fliegeBumerang, streue } from "./waffen";
import { areaHits, canTarget, markNet } from "./towerAI";
import { fliegeWeg, komboTreffer, stepPuls } from "./zauber";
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
    if (p.maxAge > 0) {
      p.age += dt;
      if (p.age >= p.maxAge && !p.returning) { p.maxAge = 0; p.bounces = 0; endOf(g, p); continue; }
    }
    if (p.kind === PK.verfolgend || p.kind === PK.prallend) steer(g, p, dt);
    if (p.kind === PK.bumerang) {
      const sub = Math.max(1, Math.ceil((p.speed * dt) / 0.25));
      for (let k = 0; k < sub && p.alive; k++) {
        if (!fliegeBumerang(p, dt / sub)) { p.alive = false; break; }
        pruefe(g, p);
      }
      continue;
    }
    if (p.kind === PK.weg) { if (fliegeWeg(g, p, dt)) pruefe(g, p); else p.alive = false; continue; }
    if (p.puls) stepPuls(g, p, dt);
    if (p.waechst > 0) { const k = 1 + p.waechst * p.speed * dt; p.damage = Math.min(p.damage * k, (p.stats?.schaden ?? p.damage) * 3); p.radius = Math.min(0.55, p.radius * (1 + (k - 1) * 0.6)); }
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
      if (!p.geteilt && p.teiltWeg > 0 && p.life <= p.teiltWeg) zerfalle(g, p, p.x, p.y);
      if (p.life <= 0 || p.x < -2 || p.y < -2 || p.x > 34 || p.y > 20) {
        if (p.life <= 0) {
          if (p.teiltWeg > 0) zerfalle(g, p, p.x, p.y);
          if (p.boomR > 0) explode(g, p.x, p.y, p.boomR, p.boomDmg, p.boomArt, srcOfP(g, p), null, p.hitAir, true, p.mehr);
          else if (p.kind === PK.verfolgend && p.stats && p.stats.flaeche > 0 && !p.eigen) explode(g, p.x, p.y, p.stats.flaeche, p.damage, p.art, srcOfP(g, p), p.stats, p.hitAir, p.noStatus);
          else if (!p.eigen) endBoom(g, p);
        }
        p.alive = false;
        break;
      }
      pruefe(g, p);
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

/** Trifft alles, was das Geschoss gerade berührt. */
function pruefe(g: Game, p: Projectile): void {
  if (g.phase !== "kampf") return;
  g.queryCircle(p.x, p.y, p.radius, cand);
  for (const e of cand) {
    if (!p.alive) break;
    if (!e.alive || p.hits.includes(e.id)) continue;
    if (e.flying ? !p.hitAir : !p.hitGround) continue;
    if (!e.flying && e.airT > 0 && !p.hitAir) continue;
    impact(g, p, e);
  }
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
  // eigene Explosion (Drohnen-Rakete, Glühklumpen)
  if (p.boomR > 0) {
    if (dmg > 0) strike(g, e, dmg, p.art, src, { noStatus: p.noStatus });
    explode(g, hx, hy, p.boomR, p.boomDmg, p.boomArt, src, null, p.hitAir, true, p.mehr);
    p.alive = false;
    return;
  }
  // Flächengeschoss (Rakete, Tiefenbombe): explodiert beim ersten Treffer
  if (s && s.flaeche > 0 && p.kind !== PK.prallend && !p.eigen) {
    explode(g, hx, hy, s.flaeche, dmg, p.art, src, s, p.hitAir, p.noStatus);
    afterHit(g, p, s, hx, hy, src);
    p.alive = false;
    return;
  }
  strike(g, e, dmg, p.art, src, { ignoreDamped: p.ignoreDamped, dx: p.vx / p.speed, dy: p.vy / p.speed, noStatus: p.noStatus, ...p.mehr });
  if (s && !p.eigen) {
    afterHit(g, p, s, hx, hy, src);
    // Kettenbolzen: der Treffer wirkt anteilig auf die vorherigen Ziele
    const kt = s.spezial.get("kette");
    if (kt && p.hits.length > 1) {
      const prev = p.hits.slice(Math.max(0, p.hits.length - 1 - Number(kt.anzahl ?? 5)), p.hits.length - 1);
      for (const id of prev) { const o = g.enemyById(id); if (o && o.alive) strike(g, o, dmg * Number(kt.anteil ?? 0.5), p.art, src, { noStatus: true, area: true }); }
    }
  }
  if (p.kind === PK.prallend && !p.eigen) { bounce(g, p, hx, hy); return; }
  p.pierce--;
  if (p.pierce <= 0 || (p.pierce <= p.teiltBei && !p.geteilt)) zerfalle(g, p, hx, hy);
  if (p.pierce <= 0) { endBoom(g, p); p.alive = false; }
}

/** Folgewirkungen eines Treffers: Markier-Netz, Zweitschaden, Splitter, Zusatzpuls, Zone beim ersten Treffer. */
function afterHit(g: Game, p: Projectile, s: TowerStats, hx: number, hy: number, src: HitSrc): void {
  if (p.noStatus) return;
  if (s.spezial.has("kombo")) { const e = g.enemyById(p.hits[p.hits.length - 1]); if (e) komboTreffer(g, p, e); }
  const sb = s.spezial.get("streubomben");
  if (sb && src.tower) streue(g, src.tower, sb, hx, hy, sb.rekursiv && src.tower.shots % Number(sb.rekursiv) === 0 ? 2 : 1);
  markNet(g, s, hx, hy);
  if (s.zweitSchaden > 0 && s.zweitRadius > 0) explode(g, hx, hy, s.zweitRadius, s.zweitSchaden, s.zweitArt, src, s, p.hitAir, true);
  if (s.splitter > 0 && p.kind !== PK.drohne) splinters(g, p, hx, hy, s);
  const zp = s.spezial.get("zusatzPuls");
  if (zp) {
    const art = String(zp.art ?? "frost") as DamageType;
    const r = Number(zp.radius ?? 1.5);
    g.events.push({ k: "pulse", tower: p.tower, r, art, x: hx, y: hy });
    for (const o of g.queryCircle(hx, hy, r, [])) {
      if (!areaHits(s, o, p.hitAir)) continue;
      if (Number(zp.schaden ?? 0) > 0) strike(g, o, Number(zp.schaden), art, src, { area: true, noStatus: true });
      if (o.alive && zp.langsamStaerke) applyStatus(g, o, "langsam", { staerke: Number(zp.langsamStaerke), dauer: Number(zp.langsamDauer ?? 1.5) }, src);
    }
  }
  if (s.zoneDauer > 0 && p.hits.length === 1 && p.kind !== PK.wurf) {
    g.addZone({ kind: zoneKind(s), x: hx, y: hy, r: s.zoneRadius || 1, dur: s.zoneDauer, interval: s.zoneIntervall, damage: s.zoneSchaden, art: s.zoneArt, owner: p.owner, tower: p.tower, stats: s, hitAir: s.flags.has("zoneLuft") });
  }
}

/** Ende eines Geschosses mit Endexplosion (Bolzen, Endlosblatt). */
function endBoom(g: Game, p: Projectile): void {
  const ee = p.stats?.spezial.get("endExplosion");
  if (ee && !p.noStatus) explode(g, p.x, p.y, Number(ee.radius ?? 1), Number(ee.schaden ?? p.damage), (String(ee.art ?? "explosion")) as DamageType, srcOfP(g, p), p.stats, p.hitAir, true);
}

function endOf(g: Game, p: Projectile): void {
  const t = g.towerById(p.tower);
  if (p.stats && p.stats.flags.has("rueckkehr") && t) { p.returning = true; p.hits.length = 0; p.life = 40; return; }
  endBoom(g, p);
  p.alive = false;
}

/** Prallendes Geschoss: springt zum nächsten Ziel in Sprungweite. */
function bounce(g: Game, p: Projectile, x: number, y: number): void {
  if (p.maxAge > 0) { if (p.hits.length > 2) p.hits.splice(0, p.hits.length - 2); }
  else p.bounces--;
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
    if (p.maxAge > 0) { p.life = Math.max(p.life, 3); p.targetId = 0; return; }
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
    // Splitter anderer Art (Stahlsplitter einer Bombe): eigenes Bild, eigene Schadensart
    const sf = s.spezial.get("splitterform");
    if (sf) { q.art = (String(sf.art ?? "stich")) as DamageType; q.pierce = Number(sf.durchschlag ?? 1); q.life = Number(sf.weite ?? 1.6); q.look = schussOptik(t?.def.id ?? "T00", t?.levels, SCHUSS.splitter); }
    // Luftdetonation: vollwertige kleine Pfeile mit den Eigenschaften des Turms
    const ld = s.spezial.get("luftdetonation");
    if (ld) { q.stats = s; q.noStatus = true; q.pierce = Number(ld.durchschlag ?? 2); q.life = Number(ld.weite ?? 1.8); q.look = schussOptik(t?.def.id ?? "T00", t?.levels, SCHUSS.splitter); q.damage = Math.max(1, p.damage * Number(ld.anteil ?? 1)); }
  }
}

/** Riesenkugel: zerfällt auf halbem Weg und noch einmal am Ende in kleine Kugeln. */
function zerfalle(g: Game, p: Projectile, x: number, y: number): void {
  const t = p.teiltBei > 0 ? g.towerById(p.tower) : undefined, ks = p.stats?.spezial.get("kugelsplitter");
  if (!t || !ks) return;
  p.geteilt = true;
  teile(g, t, x, y, ks, p.hits);
}

// ---------------- Wurf ----------------

function stepLob(g: Game, p: Projectile, dt: number): void {
  p.t += dt;
  // Mit „fall“ liegt das Geschoss schon am Boden, bevor der Zünder abläuft
  const T = p.fall || p.T, k = Math.min(1, p.t / T);
  p.x = p.sx + (p.tx - p.sx) * k;
  p.y = p.sy + (p.ty - p.sy) * k;
  p.z = p.flach ? 0 : p.fall ? (1 - k * k) * 1.1 : Math.sin(k * Math.PI) * Math.min(2.2, 0.6 + p.T * 1.2);
  p.vx = k < 1 ? (p.tx - p.sx) / T : 0;
  p.vy = k < 1 ? (p.ty - p.sy) / T : 0;
  if (p.t < p.T) return;
  p.alive = false;
  if (g.phase !== "kampf") return;
  const src = srcOfP(g, p);
  if (p.boomR > 0) {
    explode(g, p.tx, p.ty, p.boomR, p.boomDmg, p.boomArt, src, null, p.hitAir, true, p.mehr);
    if (p.streut > 0 && src.tower) { const sb = src.tower.s.spezial.get("streubomben"); if (sb) streue(g, src.tower, sb, p.tx, p.ty, p.streut); }
    if (p.funken > 0) sparks(g, p.tx, p.ty, p.funken, p.boomR + 1, Math.max(1, Math.round(p.boomDmg / 3)), p.boomArt, src, p.stats, p.hitAir);
    if (p.noStatus || !p.stats) return;
  }
  if (!p.stats) return;
  land(g, p.tx, p.ty, p.damage, p.art, src, p.stats, p.hitAir);
}

/** Funken/Submunition: verzögerte Mini-Explosionen um einen Punkt. */
export function sparks(g: Game, x: number, y: number, n: number, spread: number, dmg: number, art: DamageType, src: HitSrc, s: TowerStats | null, air: boolean): void {
  for (let i = 0; i < n; i++) {
    const a = g.rng.next() * Math.PI * 2, rr = 0.4 + Math.sqrt(g.rng.next()) * spread;
    const sx = x + Math.cos(a) * rr, sy = y + Math.sin(a) * rr;
    g.schedule(0.12 + g.rng.next() * 0.3, () => { if (g.phase === "kampf") explode(g, sx, sy, 0.5, dmg, art, src, s, air, s === null); });
  }
}

/** Nächster Wegpunkt zu (x, y): Weg-Id und Abstand. */
function nearestPathPoint(g: Game, x: number, y: number): { path: string; dist: number } | null {
  let best: { path: string; dist: number } | null = null, bd = Infinity;
  const o = [0, 0, 0];
  for (const p of g.map.paths) {
    for (let d = 0; d <= p.length; d += 0.25) {
      p.sample(d, o);
      const dd = (o[0] - x) ** 2 + (o[1] - y) ** 2;
      if (dd < bd) { bd = dd; best = { path: p.id, dist: d }; }
    }
  }
  return best && bd < 2.25 ? best : null;
}

/** Einschlag eines Wurfs: Fläche, Zone, Submunition, Wolke, Zeitzünder. */
export function land(g: Game, x: number, y: number, dmg: number, art: DamageType, src: HitSrc, s: TowerStats, air: boolean): void {
  const rb = s.spezial.get("regenbogen");
  const r = s.flaeche || 0.6;
  if (rb && Array.isArray(rb.arten) && rb.arten.length && dmg > 0) rainbow(g, x, y, r, dmg, rb.arten as DamageType[], src, s, air);
  else if (dmg > 0 || s.status.size) explode(g, x, y, r, dmg, art, src, s, air);
  if (dmg > 0 && s.zweitSchaden > 0 && s.zweitRadius > 0) explode(g, x, y, s.zweitRadius, s.zweitSchaden, s.zweitArt, src, s, air, true);
  if (dmg > 0 && s.splitter > 0) sparks(g, x, y, Math.round(s.splitter), r + 0.6, s.splitterSchaden || 1, art, src, s, air);
  const tz = s.spezial.get("zeitzuender");
  if (tz && dmg > 0) g.schedule(Number(tz.verzoegerung ?? 1), () => { if (g.phase === "kampf") explode(g, x, y, Number(tz.radius ?? r), dmg, art, src, s, air, true); });
  const tw = s.spezial.get("treiben");
  if (s.zoneDauer > 0) {
    const z = g.addZone({
      kind: zoneKind(s), x, y, r: s.zoneRadius || 1, dur: s.zoneDauer, interval: s.zoneIntervall, damage: s.zoneSchaden,
      art: s.zoneArt, owner: src.owner, tower: src.tower ? src.tower.id : 0, stats: s, hitAir: s.flags.has("zoneLuft"),
    });
    if (tw) {
      const pp = nearestPathPoint(g, x, y);
      if (pp) { z.path = pp.path; z.dist = pp.dist; z.drift = Number(tw.weite ?? 2) / Math.max(0.5, s.zoneDauer); }
    }
  }
  const wk = s.spezial.get("wolke");
  if (wk) {
    g.addZone({
      kind: 1, x, y, r: Number(wk.radius ?? 1.2), dur: Number(wk.dauer ?? 3), interval: s.zoneIntervall || 0.5, damage: Number(wk.schaden ?? Math.max(1, s.zoneSchaden)),
      art: (String(wk.art ?? s.zoneArt ?? "natur")) as DamageType, owner: src.owner, tower: src.tower ? src.tower.id : 0, stats: s, hitAir: true,
    });
  }
}

/** Regenbogen-Salve: jeder Getroffene erhält eine Schadensart, gegen die er nicht immun ist. */
function rainbow(g: Game, x: number, y: number, r: number, dmg: number, arten: DamageType[], src: HitSrc, s: TowerStats, air: boolean): void {
  g.events.push({ k: "boom", x, y, r, art: arten[Math.floor(g.rng.next() * arten.length)] });
  for (const e of g.queryCircle(x, y, r, [])) {
    if (!areaHits(s, e, air)) continue;
    const off = Math.floor(g.rng.next() * arten.length);
    let art = arten[off];
    for (let k = 0; k < arten.length; k++) { const a = arten[(off + k) % arten.length]; if (!isImmune(e, a)) { art = a; break; } }
    strike(g, e, dmg, art, src, { area: true });
  }
}

export function zoneKind(s: TowerStats): number {
  const zo = s.spezial.get("zoneOptik");
  if (zo && zo.art !== undefined) return Number(zo.art);
  switch (s.zoneArt) {
    case "saeure": return 0;
    case "natur": return s.zoneSchaden > 0 && s.zoneStatus.size === 0 ? 1 : s.zoneStatus.has("langsam") && !s.zoneStatus.has("klebrig") ? 4 : 1;
    case "hitze": return 2;
    case "frost": return 9;
    default: return s.zoneStatus.has("klebrig") ? 3 : s.zoneStatus.has("enthuellen") ? 6 : 5;
  }
}

/** Explosion/Fläche: trifft jedes Ziel einmal, Getarnte immer, Flieger nur mit `air`. */
export function explode(g: Game, x: number, y: number, r: number, dmg: number, art: DamageType, src: HitSrc, s: TowerStats | null, air: boolean, noStatus = false, mehr: HitOpts | null = null): number {
  g.events.push({ k: "boom", x, y, r, art });
  let n = 0;
  for (const e of g.queryCircle(x, y, r, [])) {
    if (s ? !areaHits(s, e, air) : e.offGround && !air) continue;
    strike(g, e, dmg, art, src, { area: true, noStatus, ...mehr });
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
    if (z.t <= 0) { if (z.naegelMax) { haufenEnde(g, z); continue; } z.alive = false; if (z.mine) mineGone(g, z); continue; }
    if (g.phase !== "kampf") continue;
    if (z.drift !== 0 && z.path) {
      const p = g.map.pathById.get(z.path);
      if (p) { z.dist = Math.max(0, z.dist - z.drift * dt); const o = [0, 0, 0]; p.sample(z.dist, o); z.x = o[0]; z.y = o[1]; }
    }
    if (z.mine) { stepMine(g, z, dt); continue; }
    const pz = z.stats?.spezial.get("pilze");
    if (pz) {
      z.aux -= dt;
      if (z.aux <= 0) {
        z.aux = Number(pz.intervall ?? 0.8);
        let best: Enemy | null = null, bd = Infinity;
        for (const e of g.queryCircle(z.x, z.y, Number(pz.reichweite ?? 2), cand)) {
          if (e.offGround) continue;
          const d = Math.hypot(e.x - z.x, e.y - z.y);
          if (d < bd) { bd = d; best = e; }
        }
        if (best) {
          g.events.push({ k: "arcs", tower: z.tower, art: "natur", pts: [z.x, z.y, best.x, best.y] });
          hit(g, best, Number(pz.schaden ?? 1), "natur", srcOfP(g, z), { area: true });
        }
      }
    }
    if (!z.stats && !z.mehr && z.damage <= 0) continue;
    z.tickT -= dt;
    if (z.tickT > 0) continue;
    z.tickT += z.interval;
    const src = srcOfP(g, z);
    for (const e of g.queryCircle(z.x, z.y, z.r, cand)) {
      if (e.offGround && !(z.hitAir && e.flying)) continue;
      if (z.damage > 0) hit(g, e, z.damage, z.art, src, { area: true, dot: true, alles: !!z.mehr?.alles });
      if (e.alive && z.mehr?.status) applyStatuses(g, e, z.mehr.status, src);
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
  if (z.naegelMax) { stepHaufen(g, z); return; }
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
  let dmg = z.damage;
  const mg = s?.spezial.get("magnet");
  if (mg) {
    // Magnetmine: zieht Rostlinge auf dem gleichen Weg heran, +1 Schaden je Angezogenem
    const o = [0, 0, 0];
    let n = 0;
    for (const e of g.queryCircle(z.x, z.y, Number(mg.radius ?? 1.5), [])) {
      if (e.offGround || e.isBossLike) continue;
      n++;
      if (z.path && e.path === z.path) {
        e.dist += (z.dist - e.dist) * 0.8;
        const p = g.map.pathById.get(e.path);
        if (p) { p.sample(e.dist, o); e.x = o[0]; e.y = o[1]; }
      }
    }
    dmg += n;
    if (n) g.events.push({ k: "pulse", tower: z.tower, r: Number(mg.radius ?? 1.5), art: "energie", x: z.x, y: z.y });
  }
  explode(g, z.x, z.y, z.r, dmg, z.art, src, s, false);
  const dz = s?.spezial.get("doppelZuendung");
  if (dz) {
    const x = z.x, y = z.y, r = z.r, art = z.art;
    g.schedule(Number(dz.abstand ?? 0.5), () => { if (g.phase === "kampf") explode(g, x, y, r, dmg, art, src, s, false, true); });
  }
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

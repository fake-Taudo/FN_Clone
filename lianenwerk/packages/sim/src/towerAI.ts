// Türme: Zielwahl (5.7), Angriffsarten (6.7), Unterstützer-Auren und Felder.
import { applyStatuses, strike, type HitSrc } from "./combat";
import { Drone, MINE_MODES, PK, TARGET_MODES, ZK, type Enemy, type TargetMode, type Tower, type Zone } from "./entities";
import type { Game } from "./game";
import { legeHaufen, spionage, stepAutoSturm, stepPraeventiv, stepTauchen, stepZweitwaffe } from "./besonderes";
import { faehigkeitVon } from "./helden";
import { zoneKind } from "./projectiles";
import { beiSchuss, kaelteschock, lageTempo, stepKranz, stepLage, stepSperren, stepWaffen, stepZapfen, wirfBumerang } from "./waffen";
import type { TowerStats } from "./towerStats";
import type { DamageType } from "./types";

const cand: Enemy[] = [];
const cand2: Enemy[] = [];
const tmp = [0, 0, 0];

export function targetModesFor(t: Tower): TargetMode[] {
  const s = t.stats;
  if (s.typ === "minen") return s.spezial.has("haufen") && !s.spezial.get("haufen")!.wahl ? [] : MINE_MODES;
  if (s.typ === "aura" || s.typ === "keiner") return [];
  if (s.flags.has("manuell")) return ["erster", "staerkster", "naechster", "manuell"];
  if (s.spezial.has("tauchen")) return [...TARGET_MODES, "tauchen"];
  return TARGET_MODES;
}

export function srcFor(t: Tower): HitSrc { return { owner: t.owner, tower: t, stats: t.s }; }

/** Darf der Turm diesen Rostling anvisieren? (Luft/Boden, Tarnung) */
export function canTarget(g: Game, t: Tower, e: Enemy): boolean {
  if (!e.alive || e.portalT > 0) return false;
  const s = t.s;
  if (e.flying ? !s.trifftLuft : !s.trifftBoden) return false;
  if (!s.trifftLuft && e.airT > 0) return false;
  if (e.hidden && !t.detects && e.revealT <= 0 && g.revealAllT <= 0 && !(t.buffSeesMarked && (e.markT > 0 || e.fieldMarkT > 0))) return false;
  return true;
}

/** Trifft eine ungerichtete Fläche dieses Ziels? (Getarnte immer, Flieger nur mit Luft) */
export function areaHits(s: TowerStats, e: Enemy, air: boolean): boolean {
  if (!e.alive) return false;
  if (e.offGround) return air && e.flying ? true : false;
  return s.trifftBoden;
}

function score(g: Game, t: Tower, e: Enemy, mode: TargetMode): number {
  const rem = g.map.remaining(e.path, e.dist);
  let sc: number;
  switch (mode) {
    case "letzter": sc = -rem; break;
    case "staerkster": sc = -e.totalHp * 1000 + rem * 0.001; break;
    case "naechster": sc = Math.hypot(e.x - t.x, e.y - t.y); break;
    default: sc = rem;
  }
  const pref = t.s.spezial.get("bevorzugt");
  // Klebstoff zuerst auf Ballons, die noch nicht kleben
  if (pref?.unbeklebt) return e.stickyT > 0 ? sc + 1e6 : sc;
  if (pref && (e.markT > 0 || e.fieldMarkT > 0 || e.acidStacks > 0 || e.rootT > 0)) sc -= 1e6;
  return sc;
}

/** Bis zu n beste Ziele im Radius (nach Zielmodus). */
export function pickTargets(g: Game, t: Tower, n: number, out: Enemy[], radius = t.range, cx = t.x, cy = t.y): Enemy[] {
  out.length = 0;
  let list = g.queryCircle(cx, cy, radius, cand);
  if (radius === t.range && t.s.spezial.has("spionage")) list = spionage(g, t, list);
  let mode = t.target;
  if (t.s.spezial.has("zielStaerkster")) mode = "staerkster";
  const minR = t.s.minReichweite;
  const scored: { e: Enemy; sc: number }[] = [];
  for (const e of list) {
    if (!canTarget(g, t, e)) continue;
    if (minR > 0 && Math.hypot(e.x - t.x, e.y - t.y) < minR) continue;
    scored.push({ e, sc: score(g, t, e, mode) });
  }
  if (n === 1) {
    let best: Enemy | null = null, bs = Infinity;
    for (const x of scored) if (x.sc < bs || (x.sc === bs && best && x.e.id < best.id)) { bs = x.sc; best = x.e; }
    if (best) out.push(best);
    return out;
  }
  scored.sort((a, b) => a.sc - b.sc || a.e.id - b.e.id);
  for (let i = 0; i < scored.length && out.length < n; i++) out.push(scored[i].e);
  return out;
}

export function pickTarget(g: Game, t: Tower): Enemy | null {
  return pickTargets(g, t, 1, cand2)[0] || null;
}

/** Ablenker (R22): lenkt gerichtete Angriffe mit gewisser Wahrscheinlichkeit auf sich. */
export function deflect(g: Game, t: Tower, target: Enemy): Enemy {
  if (!g.magnets.length || t.s.flags.has("ignoriertAblenker") || t.buffIgnoreDeflect) return target;
  for (const m of g.magnets) {
    if (m === target || !m.alive || !m.aurasOn) continue;
    // Die Liste entsteht zu Tickbeginn; ein Objekt aus dem Pool kann inzwischen ein anderer Rostling ohne Aura sein.
    const a = m.def.aura;
    if (!a || a.typ !== "magnet") continue;
    if (Math.hypot(m.x - target.x, m.y - target.y) > a.radius * m.auraRadF) continue;
    if (!canTarget(g, t, m)) continue;
    if (g.rng.next() < (a.anteil ?? 0.3)) { g.events.push({ k: "deflect", id: m.id, x: m.x, y: m.y }); return m; }
    return target;
  }
  return target;
}

export function effectiveRate(t: Tower, g?: Game): number {
  return t.s.rate * t.buffRate * t.debuffRate * t.plateRate * t.mapRateMul * (g ? lageTempo(g, t) : 1);
}

/** Schadensfaktor für „jeder N-te Schuss“ (Kondensator, Finale, Sperrfeuer-Befehl). */
function volleyMult(t: Tower): number {
  let m = 1;
  const j = t.s.spezial.get("jederN");
  if (j && t.shots % Number(j.n) === 0) m *= Number(j.faktor);
  if (t.buffEveryN > 0 && t.shots % t.buffEveryN === 0) m *= 2;
  return m;
}

// ---------------- Haupt-Schleife ----------------

export function stepTowers(g: Game, dt: number): void {
  for (const t of g.towers) {
    if (t.stunT > 0) continue;
    const s = t.s;
    if (s.typ === "aura" || s.typ === "keiner") continue;
    stepSperren(t, dt);
    stepLage(g, t, dt);
    const rate = effectiveRate(t, g);
    if (rate <= 0) continue;
    if (t.target === "tauchen") { stepTauchen(g, t, dt); continue; }
    if (t.cooldown > 0) t.cooldown -= dt;
    stepExtras(g, t, dt);
    switch (s.typ) {
      case "strahl": stepBeam(g, t, dt, rate); continue;
      case "drohnen": stepDrones(g, t, dt, rate); continue;
      case "minen": if (t.cooldown <= 0 && t.mines < Math.round(s.minenMax)) { if (layMine(g, t)) t.cooldown += 1 / (rate * anlauf(g, t)); else t.cooldown = 0; } continue;
    }
    // Salven (mehrere Angriffe kurz hintereinander)
    if (t.salvoLeft > 0) {
      t.salvoT -= dt;
      if (t.salvoT <= 0) {
        attack(g, t, true);
        t.salvoLeft--;
        t.salvoT = salvoGap(t, rate);
      }
      continue;
    }
    if (t.cooldown > 0) continue;
    if (!attack(g, t, false)) { t.cooldown = 0; continue; }
    t.salvoLeft = Math.max(0, Math.round(s.salve) - 1);
    t.salvoT = salvoGap(t, rate);
    t.cooldown += 1 / rate;
    if (t.cooldown < 0) t.cooldown = 0;
    if (g.phase === "kampf") beiSchuss(g, t);
  }
}

/** Zu Beginn der Runde arbeitet eine clevere Nagelfabrik schneller. */
function anlauf(g: Game, t: Tower): number {
  const a = t.s.spezial.get("rundenstart");
  return a && g.roundTime < Number(a.dauer ?? 4) ? Number(a.faktor ?? 3) : 1;
}

function salvoGap(t: Tower, rate: number): number {
  const sp = t.s.spezial.get("salvenAbstand");
  if (sp) return Number(sp.sekunden);
  if (t.s.typ === "puls") return 0.3;
  return Math.min(0.09, 0.5 / rate);
}

/** Zusatzangriffe, die unabhängig von der Rate laufen (Rundum-Salve, Erdbeben, Glühklumpen, Auto-Zonen). */
function stepExtras(g: Game, t: Tower, dt: number): void {
  const sp = t.s.spezial;
  if (g.phase === "kampf") {
    stepZweitwaffe(g, t, dt);
    stepWaffen(g, t, dt);
    stepKranz(g, t, dt);
    stepZapfen(g, t, dt);
    stepPraeventiv(g, t);
    stepAutoSturm(g, t, dt);
    const gp = sp.get("globalPuls");
    if (gp) {
      t.aux2T -= dt;
      if (t.aux2T <= 0 && g.enemies.length) {
        t.aux2T = Number(gp.intervall ?? 5);
        globalPulse(g, t, Number(gp.schaden ?? 1), (String(gp.art ?? t.s.art)) as DamageType, gp.nurBoden !== false);
      }
    }
    const gk = sp.get("gluehkugel");
    if (gk) {
      t.aux3T -= dt;
      if (t.aux3T <= 0) {
        const tg = pickTargets(g, t, 1, cand2, Number(gk.reichweite ?? 6))[0];
        if (tg) {
          t.aux3T = Number(gk.intervall ?? 3);
          const q = g.spawnLob(t, tg.x, tg.y);
          q.damage = 0; q.boomR = Number(gk.radius ?? 0.8); q.boomDmg = Number(gk.schaden ?? 4); q.boomArt = "hitze"; q.noStatus = true;
        } else t.aux3T = 0;
      }
    }
    const az = sp.get("autoZone");
    if (az) {
      t.aux3T -= dt;
      if (t.aux3T <= 0) {
        t.aux3T = Number(az.intervall ?? 5);
        for (let i = 0; i < Math.max(1, Number(az.anzahl ?? 1)); i++) {
          const pt = pickPathPoint(g, t, i === 0 ? "vorn" : "verstreut", 1);
          if (pt) layZone(g, t, pt.x, pt.y);
        }
      }
    }
  }
  const rs = sp.get("rundumSalve");
  if (rs) {
    t.auxT -= dt;
    if (t.auxT <= 0) {
      if (g.queryCircle(t.x, t.y, t.range, cand).some((e) => canTarget(g, t, e))) {
        t.auxT = Number(rs.intervall);
        ring(g, t, Math.max(6, Math.round(Number(rs.anzahl ?? t.s.projektile * 2))));
      } else t.auxT = 0;
    }
  }
}

/** Feuert einen Angriff ab. Gibt false zurück, wenn kein Ziel da war. */
function attack(g: Game, t: Tower, inSalvo: boolean): boolean {
  const s = t.s;
  switch (s.typ) {
    case "geradlinig": case "verfolgend": case "prallend": {
      let target = inSalvo ? g.enemyById(t.targetId) : null;
      if (!target || !canTarget(g, t, target) || Math.hypot(target.x - t.x, target.y - t.y) > t.range + target.def.radius) target = pickTarget(g, t);
      if (!target) return false;
      target = deflect(g, t, target);
      t.targetId = target.id;
      fireVolley(g, t, target);
      // Robo-Affe: Der zweite Arm nimmt sich ein eigenes Ziel (oder hilft beim ersten)
      const zz = s.spezial.get("zweitziel");
      if (zz) for (let i = 1; i < Number(zz.anzahl ?? 2); i++) fireVolley(g, t, pickTargets(g, t, i + 1, [])[i] ?? target, true);
      return true;
    }
    case "rundum": {
      if (s.spezial.has("feuerring")) return firePulse(g, t);
      if (!g.queryCircle(t.x, t.y, t.range, cand).some((e) => canTarget(g, t, e))) return false;
      shotEvent(g, t, t.aim);
      ring(g, t, Math.max(3, Math.round(s.projektile)), PK.gerade, t.range + 0.3);
      return true;
    }
    case "hitscan": return fireHitscan(g, t);
    case "puls": return firePulse(g, t);
    case "kegel": return fireCone(g, t);
    case "wurf": return fireLob(g, t);
  }
  return false;
}

function shotEvent(g: Game, t: Tower, angle: number): void {
  t.aim = angle;
  t.lastShot = g.tickCount;
  t.shots++;
  g.events.push({ k: "shot", tower: t.id, angle });
}

// ---------------- Geschosse ----------------

/** Vorhalt: wo ist das Ziel, wenn das Geschoss ankommt? */
function lead(g: Game, t: Tower, target: Enemy, speed: number): [number, number] {
  let px = target.x, py = target.y;
  const path = g.map.pathById.get(target.path)!;
  const v = g.speedOf(target);
  for (let it = 0; it < 2; it++) {
    const time = Math.hypot(px - t.x, py - t.y) / speed;
    path.sample(target.dist + v * time, tmp);
    px = tmp[0]; py = tmp[1];
  }
  return [px, py];
}

function fireVolley(g: Game, t: Tower, target: Enemy, leise = false): void {
  const s = t.s;
  const speed = s.projektilTempo * t.buffSpeed;
  const [px, py] = s.typ === "geradlinig" ? lead(g, t, target, speed) : [target.x, target.y];
  const base = Math.atan2(py - t.y, px - t.x);
  if (!leise) shotEvent(g, t, base);
  const mult = volleyMult(t);
  const n = Math.max(1, Math.round(s.projektile)), weit = s.spezial.has("spionage") ? Math.hypot(px - t.x, py - t.y) * 1.4 + 2 : 0;
  const fan = (s.faecher * Math.PI) / 180, bum = s.typ === "prallend" ? undefined : s.spezial.get("bumerang");
  for (let i = 0; i < n; i++) {
    let a = base + (n > 1 ? -fan / 2 + (fan * i) / (n - 1) : 0);
    if (s.streuung > 0) a += ((g.rng.next() - 0.5) * s.streuung * Math.PI) / 180;
    if (bum) { const q = wirfBumerang(g, t, a, bum, target, a - base); q.damage *= mult; continue; }
    const lenk = s.spezial.get("lenkung");
    const kind = s.typ === "verfolgend" || lenk ? PK.verfolgend : s.typ === "prallend" ? PK.prallend : PK.gerade;
    const p = g.spawnProjectile(t, a, kind);
    if (lenk) p.turn = Number(lenk.drehrate ?? 4);
    p.damage *= mult;
    p.targetId = target.id;
    if (p.crit > 0) p.crit = volltrefferChance(t, s.spezial.get("volltreffer")!, target);
    if (weit > p.life) p.life = weit;
  }
}

/** Chance auf einen Volltreffer; mit `fern` steigt sie, je weiter das Ziel weg ist. */
function volltrefferChance(t: Tower, vt: Record<string, unknown>, e: Enemy): number {
  return Number(vt.chance) + (vt.fern ? Number(vt.fern) * Math.min(1, Math.hypot(e.x - t.x, e.y - t.y) / Math.min(16, t.range)) : 0);
}

/** Rundum: n Geschosse gleichmäßig verteilt (Dornenregen, Bolzenwand, Stachelsturm). */
export function ring(g: Game, t: Tower, n: number, kind: number = PK.gerade, weit = 0): void {
  const off = g.rng.next() * Math.PI * 2;
  for (let i = 0; i < n; i++) { const p = g.spawnProjectile(t, off + (i / n) * Math.PI * 2, kind); if (weit) p.life = weit; }
  t.lastShot = g.tickCount;
}

/** Erdbeben: trifft alle Rostlinge auf der Karte (Bodenziele). */
function globalPulse(g: Game, t: Tower, dmg: number, art: DamageType, nurBoden: boolean): void {
  const src = srcFor(t);
  for (const e of g.enemies.slice()) {
    if (!e.alive || (nurBoden && e.offGround)) continue;
    strike(g, e, dmg, art, src, { area: true, noStatus: true });
  }
  g.events.push({ k: "pulse", tower: t.id, r: 99, art });
}

/** Legt eine Zone mit den Zonenwerten des Turms an einen Punkt. */
export function layZone(g: Game, t: Tower, x: number, y: number): void {
  const s = t.s;
  if (s.zoneDauer <= 0) return;
  g.addZone({
    kind: zoneKind(s), x, y, r: s.zoneRadius || 1, dur: s.zoneDauer, interval: s.zoneIntervall, damage: s.zoneSchaden,
    art: s.zoneArt, owner: t.owner, tower: t.id, stats: s, hitAir: s.flags.has("zoneLuft"),
  });
}

// ---------------- Hitscan (Scharfschütze, Hack, Wurzeln, Kettenblitz) ----------------

function fireHitscan(g: Game, t: Tower): boolean {
  const s = t.s;
  const targets = pickTargets(g, t, Math.max(1, Math.round(s.ziele)), []);
  if (!targets.length) return false;
  const src = srcFor(t);
  const mult = volleyMult(t);
  shotEvent(g, t, Math.atan2(targets[0].y - t.y, targets[0].x - t.x));
  for (let i = 0; i < targets.length; i++) {
    let first = deflect(g, t, targets[i]);
    const pts: number[] = [t.x, t.y - 0.2, first.x, first.y];
    let dmg = s.schaden * mult;
    if (t.nextShot > 0) { dmg = t.nextShot; t.nextShot = 0; }
    const vt = s.spezial.get("volltreffer");
    if (vt && g.rng.next() < volltrefferChance(t, vt, first)) dmg *= Number(vt.faktor);
    const capped = first.isBossLike && dmg > s.schaden * mult ? capFor(g, first) : undefined;
    const hitIds = [first.id];
    if (s.flaeche > 0) {
      for (const e of g.queryCircle(first.x, first.y, s.flaeche, [])) if (areaHits(s, e, s.trifftLuft) && e.id !== first.id) { strike(g, e, dmg, s.art, src, { area: true }); hitIds.push(e.id); }
    }
    strike(g, first, dmg, s.art, src, { cap: capped });
    // Durchschuss: weitere Rostlinge auf der Linie hinter dem Ziel
    const pierce = Math.round(s.durchschlag + t.buffPierce);
    if (pierce > 1) {
      const ang = Math.atan2(first.y - t.y, first.x - t.x);
      const reach = Math.min(40, t.range);
      const ex = t.x + Math.cos(ang) * reach, ey = t.y + Math.sin(ang) * reach;
      const line = (reach >= 30 ? g.enemies.slice() : g.queryCircle((t.x + ex) / 2, (t.y + ey) / 2, reach / 2 + 0.5, []))
        .filter((o) => o !== first && o.alive && canTarget(g, t, o) && segDist(o.x, o.y, t.x, t.y, ex, ey) < 0.3 + o.def.radius);
      line.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
      for (const o of line.slice(0, pierce - 1)) { hitIds.push(o.id); strike(g, o, dmg, s.art, src); }
      if (line.length) pts.push(ex, ey);
    }
    if (s.zoneDauer > 0) layZone(g, t, first.x, first.y);
    // Kettenblitz
    let jumps = Math.round(s.sprunge) - 1;
    let from = first;
    let fx = from.x, fy = from.y;
    while (jumps > 0) {
      let next: Enemy | null = null, bd = Infinity;
      for (const e of g.queryCircle(fx, fy, s.sprungweite, cand)) {
        if (hitIds.includes(e.id) || !canTarget(g, t, e)) continue;
        if (e.shieldHits > 0 && !s.flags.has("ignoriertSchild")) continue;
        const d = Math.hypot(e.x - fx, e.y - fy);
        if (d < bd) { bd = d; next = e; }
      }
      if (!next) break;
      hitIds.push(next.id);
      pts.push(next.x, next.y);
      fx = next.x; fy = next.y;
      strike(g, next, s.schaden * mult, s.art, src);
      from = next;
      jumps--;
    }
    markNet(g, s, fx, fy);
    g.events.push({ k: "zap", tower: t.id, art: s.art, pts });
    const nb = s.spezial.get("netzBlitz");
    if (nb) netFlash(g, t, hitIds.slice(), Number(nb.dauer ?? 2), Number(nb.intervall ?? 0.5), Number(nb.schaden ?? 2), s.art);
    first = from;
  }
  return true;
}

/** Blitznetz: die Kette bleibt kurz bestehen und schlägt in Abständen erneut zu. */
function netFlash(g: Game, t: Tower, ids: number[], dauer: number, iv: number, dmg: number, art: DamageType): void {
  const src = srcFor(t);
  for (let k = 1; k * iv <= dauer + 1e-6; k++) {
    g.schedule(k * iv, () => {
      const pts: number[] = [];
      let px = NaN, py = NaN;
      for (const id of ids) {
        const e = g.enemyById(id);
        if (!e || !e.alive) continue;
        if (!Number.isNaN(px)) pts.push(px, py, e.x, e.y);
        px = e.x; py = e.y;
        strike(g, e, dmg, art, src, { area: true, noStatus: true });
      }
      if (pts.length) g.events.push({ k: "arcs", tower: t.id, art, pts });
    });
  }
}

export function capFor(g: Game, e: Enemy): number {
  const frac = e.def.kind === "boss" ? 0.15 : 0.25;
  return Math.max(1, Math.floor((e.def.kind === "rostling" ? e.def.huelleHp : e.hpMax) * frac));
}

/** Markier-Netz (T01 C4): Markierung springt auf bis zu n Rostlinge in der Nähe. */
export function markNet(g: Game, s: TowerStats, x: number, y: number): void {
  const mn = s.spezial.get("markierNetz");
  if (!mn) return;
  let n = 0;
  for (const o of g.queryCircle(x, y, Number(mn.radius), [])) {
    if (n >= Number(mn.anzahl)) break;
    o.markT = Math.max(o.markT, Number(mn.dauer) * o.statusF);
    n++;
  }
}

// ---------------- Puls (Ketten, Tesla, Frost, Trommel) ----------------

function firePulse(g: Game, t: Tower): boolean {
  const s = t.s;
  const r = t.range;
  const list = g.queryCircle(t.x, t.y, r, []);
  const hits = list.filter((e) => areaHits(s, e, s.trifftLuft));
  if (!hits.length) return false;
  const src = srcFor(t);
  shotEvent(g, t, t.aim);
  g.events.push({ k: "pulse", tower: t.id, r, art: s.art });
  kaelteschock(g, t);
  const mult = volleyMult(t);
  const hitIds: number[] = [];
  for (const e of hits) {
    hitIds.push(e.id);
    if (s.schaden > 0 || s.status.size) strike(g, e, s.schaden * mult, s.art, src, { area: true });
    if (s.zweitSchaden > 0 && e.alive) strike(g, e, s.zweitSchaden, s.zweitArt, src, { area: true, noStatus: true });
  }
  // Zweitschaden springt von jedem Getroffenen weiter (Kettenblitz der Elektrokette)
  if (s.sprunge > 0 && s.zweitSchaden > 0) {
    const pts: number[] = [];
    for (const e of hits) {
      let n = 0;
      for (const o of g.queryCircle(e.x, e.y, s.sprungweite, cand)) {
        if (n >= s.sprunge) break;
        if (hitIds.includes(o.id) || !o.alive) continue;
        hitIds.push(o.id);
        strike(g, o, s.zweitSchaden, s.zweitArt, src, { area: true, noStatus: true });
        pts.push(e.x, e.y, o.x, o.y);
        n++;
      }
    }
    if (pts.length) g.events.push({ k: "arcs", tower: t.id, art: s.zweitArt, pts });
  }
  // Randsprung: Blitze springen vom Rand des Pulses auf Rostlinge außerhalb
  const rsp = s.spezial.get("randSprung");
  if (rsp) {
    const pts: number[] = [];
    const out = g.queryCircle(t.x, t.y, r + Number(rsp.radius ?? 1.5), []).filter((o) => !hitIds.includes(o.id) && areaHits(s, o, s.trifftLuft));
    out.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
    for (const o of out.slice(0, Math.round(Number(rsp.anzahl ?? 2)))) {
      const a = Math.atan2(o.y - t.y, o.x - t.x);
      pts.push(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, o.x, o.y);
      strike(g, o, s.schaden * mult, s.art, src, { area: true });
    }
    if (pts.length) g.events.push({ k: "arcs", tower: t.id, art: s.art, pts });
  }
  // Eisnadeln: nach dem Puls fliegen Nadeln auf die nächsten Ziele
  const nd = s.spezial.get("nadeln");
  if (nd) {
    const reach = Number(nd.reichweite ?? 5.5);
    const tg = pickTargets(g, t, Math.round(Number(nd.anzahl ?? 3)), [], reach);
    for (const e of tg) {
      const q = g.spawnProjectile(t, Math.atan2(e.y - t.y, e.x - t.x), PK.gerade);
      q.damage = Number(nd.schaden ?? 2); q.art = (String(nd.art ?? "frost")) as DamageType;
      q.pierce = Math.round(Number(nd.durchschlag ?? 2)); q.life = reach + 1; q.noStatus = true; q.speed = Math.max(q.speed, 10);
      q.vx = Math.cos(Math.atan2(e.y - t.y, e.x - t.x)) * q.speed; q.vy = Math.sin(Math.atan2(e.y - t.y, e.x - t.x)) * q.speed;
      q.targetId = e.id;
    }
  }
  return true;
}

// ---------------- Kegel (Flammenwerfer) ----------------

function fireCone(g: Game, t: Tower): boolean {
  const s = t.s;
  const target = pickTarget(g, t);
  if (!target) return false;
  const a = Math.atan2(target.y - t.y, target.x - t.x);
  shotEvent(g, t, a);
  const half = ((s.kegel || 60) * Math.PI) / 360;
  const src = srcFor(t);
  const mult = volleyMult(t);
  for (const e of g.queryCircle(t.x, t.y, t.range, [])) {
    if (e.flying ? !s.trifftLuft : !s.trifftBoden) continue;
    let d = Math.atan2(e.y - t.y, e.x - t.x) - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    if (Math.abs(d) <= half + 0.08) strike(g, e, s.schaden * mult, s.art, src, { area: true });
  }
  const fl = s.spezial.get("feuerlache");
  if (fl && (t.aux2T === 0 || g.tickCount - t.aux2T >= Number(fl.intervall ?? 2) * 60)) {
    t.aux2T = g.tickCount;
    g.addZone({ kind: ZK.feuer, x: target.x, y: target.y, r: Number(fl.radius ?? 0.8), dur: Number(fl.dauer ?? 3), interval: 0.5, damage: Number(fl.schaden ?? 1), art: "hitze", owner: t.owner, tower: t.id, stats: null });
  }
  return true;
}

// ---------------- Wurf (Mörser, Kolben, Sporen, Feuerwerk) ----------------

function fireLob(g: Game, t: Tower): boolean {
  const s = t.s;
  let px: number, py: number;
  if (t.target === "manuell" && s.flags.has("manuell")) {
    if (!g.enemies.length) return false;
    px = t.aimX; py = t.aimY;
  } else {
    const target = pickTarget(g, t);
    if (!target) return false;
    [px, py] = lead(g, t, target, s.projektilTempo * t.buffSpeed);
  }
  shotEvent(g, t, Math.atan2(py - t.y, px - t.x));
  const n = Math.max(1, Math.round(s.projektile));
  const mult = volleyMult(t);
  for (let i = 0; i < n; i++) {
    let tx = px, ty = py;
    if (n > 1 || s.streuung > 0) {
      const spread = s.streuung > 0 ? s.streuung : 0.6;
      const ang = g.rng.next() * Math.PI * 2, rr = Math.sqrt(g.rng.next()) * spread;
      tx += Math.cos(ang) * rr; ty += Math.sin(ang) * rr;
    }
    const p = g.spawnLob(t, tx, ty);
    p.damage *= mult;
    const fin = s.spezial.get("finale");
    if (fin && i === 0 && t.shots % Math.max(1, Number(fin.n ?? 5)) === 0) {
      p.boomR = Number(fin.radius ?? 2); p.boomDmg = p.damage * Number(fin.faktor ?? 2); p.boomArt = s.art;
      p.funken = Math.round(Number(fin.funken ?? 12));
    }
  }
  return true;
}

// ---------------- Strahl (Laser) ----------------

function stepBeam(g: Game, t: Tower, dt: number, rate: number): void {
  const s = t.s;
  const n = Math.max(1, Math.round(s.ziele));
  // Ziele prüfen und auffüllen
  t.beam = t.beam.filter((id) => {
    const e = g.enemyById(id);
    return !!e && canTarget(g, t, e) && Math.hypot(e.x - t.x, e.y - t.y) <= t.range + e.def.radius;
  });
  if (t.beam.length < n) {
    for (const e of pickTargets(g, t, n, [])) {
      if (t.beam.length >= n) break;
      if (!t.beam.includes(e.id)) t.beam.push(deflect(g, t, e).id);
    }
  }
  if (!t.beam.length) { t.focusT = 0; t.focusId = 0; return; }
  const main = g.enemyById(t.beam[0])!;
  const want = Math.atan2(main.y - t.y, main.x - t.x);
  if (s.drehrate > 0) {
    let d = want - t.aim;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const step = s.drehrate * dt;
    t.aim += Math.abs(d) <= step ? d : Math.sign(d) * step;
    if (Math.abs(d) > 0.25) return;
  } else t.aim = want;
  if (t.focusId === main.id) t.focusT += dt; else { t.focusId = main.id; t.focusT = 0; }
  t.lastShot = g.tickCount;
  if (t.cooldown > 0) return;
  t.cooldown += 1 / rate;
  t.shots++;
  const src = srcFor(t);
  let dmg = s.schaden * volleyMult(t);
  const fk = s.spezial.get("fokus");
  if (fk) {
    if (fk.proSekunde) dmg += Math.min(Number(fk.max ?? 5), Math.floor(t.focusT * Number(fk.proSekunde)));
    if (fk.nach && t.focusT >= Number(fk.nach)) dmg *= Number(fk.faktor ?? 2);
  }
  for (const id of t.beam) {
    const e = g.enemyById(id);
    if (!e) continue;
    const hitIds = [e.id];
    if (s.linie > 1) {
      // trifft weitere Rostlinge auf der Linie bis zur Reichweite
      const ang = Math.atan2(e.y - t.y, e.x - t.x);
      const ex = t.x + Math.cos(ang) * t.range, ey = t.y + Math.sin(ang) * t.range;
      const line = g.queryCircle((t.x + ex) / 2, (t.y + ey) / 2, t.range / 2 + 0.5, []).filter((o) => o !== e && (o.flying ? s.trifftLuft : s.trifftBoden) && segDist(o.x, o.y, t.x, t.y, ex, ey) < 0.3 + o.def.radius);
      line.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y));
      for (const o of line.slice(0, Math.round(s.linie) - 1)) { hitIds.push(o.id); strike(g, o, dmg, s.art, src, { area: true }); }
    }
    strike(g, e, dmg, s.art, src);
  }
}

export function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  const k = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l2));
  return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
}

// ---------------- Minen ----------------

export function pathPointsInRange(g: Game, t: Tower): NonNullable<Tower["pathPts"]> {
  const r = t.range;
  if (t.pathPts && Math.abs(t.pathPtsRange - r) < 1e-6) return t.pathPts;
  const pts: NonNullable<Tower["pathPts"]> = [];
  for (const p of g.map.paths) {
    for (let d = 0; d <= p.length; d += 0.25) {
      p.sample(d, tmp);
      if (Math.hypot(tmp[0] - t.x, tmp[1] - t.y) <= r) pts.push({ path: p.id, dist: d, x: tmp[0], y: tmp[1], rem: g.map.remaining(p.id, d) });
    }
  }
  t.pathPts = pts;
  t.pathPtsRange = r;
  return pts;
}

/** Wählt einen Wegpunkt in Reichweite nach Modus (vorn, nah, verstreut), möglichst nicht belegt. */
export function pickPathPoint(g: Game, t: Tower, mode: TargetMode, minGap = 0.6): { x: number; y: number; path: string; dist: number } | null {
  const pts = pathPointsInRange(g, t);
  if (!pts.length) return null;
  const free = pts.filter((p) => !g.zones.some((z) => z.alive && z.mine && Math.hypot(z.x - p.x, z.y - p.y) < minGap));
  const pool = free.length ? free : pts;
  if (mode === "verstreut") return pool[Math.floor(g.rng.next() * pool.length)];
  let best = pool[0], bs = Infinity;
  for (const p of pool) {
    const sc = mode === "nah" ? Math.hypot(p.x - t.x, p.y - t.y) : p.rem;
    if (sc < bs) { bs = sc; best = p; }
  }
  return best;
}

function layMine(g: Game, t: Tower): boolean {
  if (g.phase !== "kampf") return false;
  const nagel = t.s.spezial.has("haufen");
  const pt = pickPathPoint(g, t, MINE_MODES.includes(t.target) ? t.target : nagel ? "verstreut" : "vorn", nagel ? 0.35 : 0.6);
  if (!pt) return false;
  if (nagel) {
    legeHaufen(g, t, pt.x, pt.y, pt.path, pt.dist);
    shotEvent(g, t, Math.atan2(pt.y - t.y, pt.x - t.x));
    return true;
  }
  const z = placeMine(g, t, pt.x, pt.y);
  z.path = pt.path; z.dist = pt.dist;
  shotEvent(g, t, Math.atan2(pt.y - t.y, pt.x - t.x));
  return true;
}

export function placeMine(g: Game, t: Tower, x: number, y: number): Zone {
  const s = t.s;
  const z = g.addZone({ kind: ZK.mine, x, y, r: s.flaeche || 0.9, dur: 999, damage: s.schaden, art: s.art, owner: t.owner, tower: t.id, stats: s });
  z.mine = true;
  z.armed = 0.3;
  t.mines++;
  return z;
}

// ---------------- Drohnen ----------------

function stepDrones(g: Game, t: Tower, dt: number, rate: number): void {
  const s = t.s;
  const want = Math.max(0, Math.round(s.drohnen));
  while (t.drones.length < want) {
    const d = new Drone();
    const a = (t.drones.length / Math.max(1, want)) * Math.PI * 2;
    d.x = t.x + Math.cos(a) * 0.8; d.y = t.y + Math.sin(a) * 0.8;
    t.drones.push(d);
  }
  if (t.drones.length > want) t.drones.length = want;
  const patrol = t.range;
  const speed = s.drohnenTempo * (1 + Number(s.spezial.get("drohnenBonus")?.tempo ?? 0));
  const focus = s.spezial.get("zielStaerkster");
  const targets = pickTargets(g, t, focus?.alle ? 1 : Math.max(1, t.drones.length), []);
  const rj = s.spezial.get("raketeJedeN");
  const rk = s.spezial.get("raketen");
  t.drones.forEach((d, i) => {
    let target = targets.length ? targets[i % targets.length] : null;
    if (target && Math.hypot(target.x - t.x, target.y - t.y) > patrol + 0.5) target = null;
    let gx: number, gy: number;
    if (target) {
      const a = g.tickCount * 0.02 + (i * Math.PI * 2) / t.drones.length;
      gx = target.x + Math.cos(a) * 1.1; gy = target.y + Math.sin(a) * 1.1;
    } else {
      const a = g.tickCount * 0.015 + (i * Math.PI * 2) / Math.max(1, t.drones.length);
      gx = t.x + Math.cos(a) * 1.2; gy = t.y + Math.sin(a) * 1.2;
    }
    flyTo(d, gx, gy, speed * dt);
    // auf Patrouillenradius begrenzen
    const fx = d.x - t.x, fy = d.y - t.y, fr = Math.hypot(fx, fy);
    if (fr > patrol) { d.x = t.x + (fx / fr) * patrol; d.y = t.y + (fy / fr) * patrol; }
    if (d.cd > 0) d.cd -= dt;
    if (target) d.angle = Math.atan2(target.y - d.y, target.x - d.x);
    if (!target || d.cd > 0 || g.phase !== "kampf") return;
    if (Math.hypot(target.x - d.x, target.y - d.y) > s.drohnenReichweite + target.def.radius) return;
    d.cd += 1 / rate;
    d.shots++;
    const p = g.spawnProjectile(t, d.angle, PK.gerade, d.x, d.y);
    p.targetId = target.id;
    p.life = s.drohnenReichweite + 1.5;
    const rocket = rk ? rk : rj && d.shots % Math.max(1, Number(rj.n ?? 4)) === 0 ? rj : null;
    if (rocket) {
      p.kind = PK.verfolgend; p.turn = 8;
      p.boomR = Number(rocket.radius ?? 1); p.boomDmg = Number(rocket.schaden ?? s.schaden); p.boomArt = "explosion";
    }
    t.lastShot = g.tickCount;
    t.shots++;
  });
  stepMothership(g, t, dt);
}

function flyTo(d: Drone, gx: number, gy: number, step: number): void {
  const dx = gx - d.x, dy = gy - d.y, dist = Math.hypot(dx, dy);
  const st = Math.min(dist, step);
  if (dist > 1e-6) { d.x += (dx / dist) * st; d.y += (dy / dist) * st; }
}

/** Mutterschiff (T08 A5): große Drohne, fliegt über die ganze Karte zum stärksten Rostling und wirft Bomben. */
function stepMothership(g: Game, t: Tower, dt: number): void {
  const ms = t.s.spezial.get("mutterschiff");
  if (!ms) { t.mother = null; return; }
  if (!t.mother) { t.mother = new Drone(); t.mother.big = true; t.mother.x = t.x; t.mother.y = t.y - 0.6; }
  const m = t.mother;
  let target: Enemy | null = null, best = -1;
  for (const e of g.enemies) if (canTarget(g, t, e) && e.totalHp > best) { best = e.totalHp; target = e; }
  if (target) { flyTo(m, target.x, target.y - 0.4, 3.2 * dt); m.angle = Math.atan2(target.y - m.y, target.x - m.x); }
  else flyTo(m, t.x + Math.cos(g.tickCount * 0.01) * 1.5, t.y - 0.6 + Math.sin(g.tickCount * 0.01) * 1.5, 3.2 * dt);
  if (m.cd > 0) m.cd -= dt;
  if (!target || m.cd > 0 || g.phase !== "kampf" || Math.hypot(target.x - m.x, target.y - m.y) > 2.5) return;
  m.cd = Number(ms.intervall ?? 1.5);
  m.shots++;
  const q = g.spawnLob(t, target.x, target.y);
  q.sx = q.x = m.x; q.sy = q.y = m.y; q.T = 0.4;
  q.damage = 0; q.boomR = Number(ms.radius ?? 1.5); q.boomDmg = Number(ms.schaden ?? 6); q.boomArt = "explosion"; q.noStatus = true;
  q.hitAir = true;
  t.lastShot = g.tickCount;
}

// ---------------- Unterstützer: Buffs und Felder ----------------

/** Berechnet alle Buffs neu (bei Turmänderungen und Aura-Fähigkeiten). Gleiche Quell-Typen stapeln nicht, verschiedene addieren sich. */
export function recomputeBuffs(g: Game): void {
  for (const t of g.towers) {
    t.buffMarkBonus = 0; t.buffSeesMarked = false; t.buffDetect = false; t.buffRange = 0; t.buffRate = 1; t.buffSpeed = 1;
    t.buffPierce = 0; t.buffDamage = 0; t.buffDamagePct = 0; t.buffIgnoreDeflect = false; t.buffEveryN = 0; t.buffHull3 = 0;
    t.buffStun = 1; t.buffStunImmune = false; t.buffKerne = 0; t.buffSell = 0; t.buffPrice = 0; t.buffRangeAdd = 0; t.buffCd = 0; t.buffAlles = false;
  }
  // pro Zielturm: Quelltyp -> stärkste Werte
  const acc = new Map<number, Map<string, Record<string, number | boolean>>>();
  for (const s of g.towers) {
    const b = buffOf(s);
    if (!b) continue;
    const radius = Number(b.radius ?? s.s.auraRadius ?? 0);
    for (const t of g.towers) {
      if (t === s && !b.selbst) continue;
      if (radius < 900 && Math.hypot(t.x - s.x, t.y - s.y) > radius) continue;
      const f = b.filter;
      if (f === "nichtSupport" && t.isSupport) continue;
      if (f === "gleich" && t.def.id !== s.def.id) continue;
      if (f === "wasser" && t.def.platzierung === "land") continue;
      if ((f === undefined || f === "kampf") && t.isSupport && !("betaeubung" in b || "betaeubungImmun" in b || "verkauf" in b || "preis" in b || "abklingzeit" in b)) continue;
      let per = acc.get(t.id);
      if (!per) { per = new Map(); acc.set(t.id, per); }
      const cur = per.get(s.def.id) || {};
      for (const [k, v] of Object.entries(b)) {
        if (k === "radius" || k === "filter" || k === "selbst") continue;
        if (typeof v === "boolean") cur[k] = (cur[k] as boolean) || v;
        else if (typeof v === "number") cur[k] = k === "betaeubung" || k === "preis" ? Math.min(Number(cur[k] ?? 0), v) : Math.max(Number(cur[k] ?? (k === "rateFaktor" ? 1 : 0)), v);
      }
      per.set(s.def.id, cur);
    }
  }
  for (const t of g.towers) {
    const per = acc.get(t.id);
    if (!per) continue;
    let rate = 0, rateF = 1;
    for (const b of per.values()) {
      rate += Number(b.rate ?? 0);
      rateF *= Number(b.rateFaktor ?? 1);
      t.buffRange += Number(b.reichweite ?? 0);
      t.buffRangeAdd += Number(b.reichweitePlus ?? 0);
      t.buffSpeed += Number(b.projektilTempo ?? 0);
      t.buffPierce += Number(b.durchschlag ?? 0);
      t.buffDamage += Number(b.schaden ?? 0);
      t.buffDamagePct += Number(b.schadenPct ?? 0);
      t.buffHull3 += Number(b.huelle3Bonus ?? 0);
      t.buffMarkBonus = Math.max(t.buffMarkBonus, Number(b.markBonus ?? 0));
      if (b.siehtMarkierte) t.buffSeesMarked = true;
      if (b.erkennung) t.buffDetect = true;
      if (b.ignoriertAblenker) t.buffIgnoreDeflect = true;
      if (b.alleArten) t.buffAlles = true;
      if (b.jederN) t.buffEveryN = t.buffEveryN ? Math.min(t.buffEveryN, Number(b.jederN)) : Number(b.jederN);
      if (b.betaeubung) t.buffStun = Math.min(t.buffStun, 1 + Number(b.betaeubung));
      if (b.betaeubungImmun) t.buffStunImmune = true;
      t.buffKerne += Number(b.kerne ?? 0);
      t.buffSell += Number(b.verkauf ?? 0);
      t.buffPrice += Number(b.preis ?? 0);
      t.buffCd = Math.max(t.buffCd, Number(b.abklingzeit ?? 0));
    }
    t.buffRate = (1 + rate) * rateF;
  }
  // Tesla-Netz (T07): verbundene gleiche Türme verstärken sich gegenseitig
  for (const t of g.towers) {
    const tn = t.stats.spezial.get("teslaNetz");
    if (!tn) continue;
    let n = 0;
    for (const o of g.towers) if (o !== t && o.def.id === t.def.id && Math.hypot(o.x - t.x, o.y - t.y) <= Number(tn.radius ?? 4)) n++;
    t.netLinks = n;
    if (!n) continue;
    t.buffRate *= 1 + Number(tn.rate ?? 0) * n;
    t.buffDamagePct += Math.min(Number(tn.schadenMax ?? 1), Number(tn.schadenPct ?? 0) * n);
  }
  g.buffDirty = false;
}

/** Buff-Werte eines Turms inklusive Aura-Fähigkeit. */
function buffOf(t: Tower): Record<string, number | boolean | string> | null {
  const s = t.s;
  // Der Reaktor hilft den Nachbarn nur, solange das Boot untergetaucht ist
  const has = Object.keys(s.buff).length > 0 && (!s.spezial.has("tauchen") || t.target === "tauchen");
  const w = t.abilityT > 0 ? faehigkeitVon(t, 0)?.wirkung : undefined;
  const ab = w?.typ === "auraWaehrend" && w.buff ? (w.buff as Record<string, number | boolean>) : null;
  if (!has && !ab) return null;
  return ab ? { ...s.buff, ...ab } : s.buff;
}

/** Felder der Türme auf Rostlinge (Bremsen, Markieren, Auren stören, Enthüllen). Jeden Tick. */
export function stepFields(g: Game, dt: number): void {
  for (const t of g.towers) {
    let f = t.s.feld;
    const w = t.abilityT > 0 ? faehigkeitVon(t, 0)?.wirkung : undefined;
    if (w?.typ === "auraWaehrend" && w.feld) f = { ...f, ...(w.feld as Record<string, number | boolean>) };
    const keys = Object.keys(f);
    if (!keys.length || t.stunT > 0) continue;
    if (f.enthuellenGlobal) g.revealAllT = Math.max(g.revealAllT, 0.1);
    const r = Number(f.radius ?? (t.s.auraRadius || t.range));
    const list = r >= 900 ? g.enemies : g.queryCircle(t.x, t.y, r, cand);
    for (const e of list) {
      if (!e.alive) continue;
      e.inField = true;
      if (f.tempo) e.fieldSlow = Math.max(e.fieldSlow, Number(f.tempo));
      if (f.markieren) e.fieldMarkT = Math.max(e.fieldMarkT, 0.15);
      if (f.markierenNach) { if (e.fieldTime >= Number(f.markierenNach)) e.fieldMarkT = Math.max(e.fieldMarkT, 0.15); }
      if (f.aurenSperre) e.auraOffT = Math.max(e.auraOffT, 0.1);
      if (f.aurenRadius) e.auraRadF = Math.min(e.auraRadF, Number(f.aurenRadius));
      if (f.sprungSperre) e.jumpBlockT = Math.max(e.jumpBlockT, 0.1);
      if (f.enthuellen) e.revealT = Math.max(e.revealT, 0.1);
    }
  }
  for (const e of g.enemies) {
    if (e.inField) { e.fieldTime += dt; e.inField = false; } else e.fieldTime = 0;
  }
  if (g.revealAllT > 0) g.revealAllT -= dt;
}

export { applyStatuses };

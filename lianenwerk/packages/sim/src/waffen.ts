// Zusatzwaffen und Eigenheiten der Türme: weitere Geschosse neben der Hauptwaffe, kreisende Klingen, wechselndes Tempo,
// Rettung in letzter Sekunde, Scherben und Lachen platzender Ballons. Alles kommt aus den Daten (spezial).
import { applyStatus, strike, type HitOpts } from "./combat";
import { PK, ZK, type Enemy, type Projectile, type Tower } from "./entities";
import type { Game } from "./game";
import { SCHUSS, schussOptik } from "./optik";
import { explode } from "./projectiles";
import { areaHits, canTarget, pickTargets, srcFor } from "./towerAI";
import type { DamageType, StatusId, StatusParams } from "./types";
import { griff, sammleSeelen, zauberPlatzen } from "./zauber";

type W = Record<string, unknown>;
export const WAFFEN = ["waffe2", "waffe3", "waffe4"] as const;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
const nah: Enemy[] = [];

// ---------- Eigenschaften eines Zusatzgeschosses ----------

const treffer = new WeakMap<object, HitOpts>();
/** Statuswirkung, Boss-Faktor und Durchbruch einer Waffe; je Datensatz einmal berechnet. */
export function trefferVon(w: W): HitOpts {
  let o = treffer.get(w);
  if (!o) {
    o = { noStatus: true };
    if (w.status) o.status = new Map(Object.entries(w.status as Record<string, StatusParams>) as [StatusId, StatusParams][]);
    if (w.boss) o.boss = Number(w.boss);
    if (w.alles) o.alles = true;
    treffer.set(w, o);
  }
  return o;
}
const sorteVon = (w: W): number => SCHUSS[(w.sorte as keyof typeof SCHUSS) ?? "waffe2"] ?? SCHUSS.waffe2;

/** Ein Geschoss mit eigenen Werten, unabhängig von der Hauptwaffe. */
export function schiesse(g: Game, t: Tower, w: W, winkel: number, o: { x?: number; y?: number; ziel?: Enemy; frei?: boolean } = {}): Projectile {
  const lenk = w.typ === "lenk", p = g.spawnProjectile(t, winkel, lenk ? PK.verfolgend : PK.gerade, o.x, o.y);
  p.look = schussOptik(t.def.id, t.levels, sorteVon(w));
  p.speed = zahl(w.tempo, 12) * t.buffSpeed;
  p.vx = Math.cos(winkel) * p.speed; p.vy = Math.sin(winkel) * p.speed;
  p.damage = zahl(w.schaden, 1); p.pierce = Math.max(1, zahl(w.durchschlag, 1) + (w.fest ? 0 : t.buffPierce));
  p.art = (w.art as DamageType) ?? t.s.art;
  p.life = zahl(w.weite, zahl(w.reichweite, t.range) + 1.5);
  p.radius = zahl(w.treffer, 0.14); p.turn = lenk ? zahl(w.drehrate, 9) : 0;
  p.crit = 0; p.teiltBei = 0; p.teiltWeg = 0; p.maxAge = 0; p.noStatus = true; p.eigen = true;
  p.mehr = trefferVon(w);
  if (w.umkreis) p.puls = w;
  if (w.flaeche) { p.boomR = Number(w.flaeche); p.boomDmg = p.damage; p.boomArt = p.art; p.damage = 0; }
  if (o.ziel) p.targetId = o.ziel.id;
  if (w.kinder) p.kinder = kinderVon(w);
  return p;
}

const wirbel = new WeakMap<object, W>();
/** Kleine Wirbel, in die ein Tornado am Ende zerfällt. */
function kinderVon(w: W): W {
  let k = wirbel.get(w);
  if (!k) { const { anteil, anzahl, ...eigen } = w.kinder as W; wirbel.set(w, (k = { ...w, kinder: undefined, ...eigen, n: anzahl, schaden: Math.max(1, Math.round(zahl(w.schaden, 1) * zahl(anteil, 0.5))) })); }
  return k;
}
export function zerfaellt(g: Game, p: Projectile): void {
  const w = p.kinder, t = g.towerById(p.tower);
  p.kinder = null;
  if (!w || !t || g.phase !== "kampf") return;
  const n = zahl(w.n, 3), ab = g.rng.next() * 7;
  for (let i = 0; i < n; i++) schiesse(g, t, w, ab + (i / n) * Math.PI * 2, { x: p.x, y: p.y });
}

/** Wurf auf einen Punkt; `himmel`: kommt schräg von oben statt vom Turm. */
export function wirf(g: Game, t: Tower, w: W, x: number, y: number, T: number, o: { sx?: number; sy?: number; himmel?: boolean } = {}): Projectile {
  const p = g.spawnLob(t, x, y);
  p.look = schussOptik(t.def.id, t.levels, sorteVon(w));
  if (o.sx !== undefined) { p.sx = p.x = o.sx; p.sy = p.y = o.sy!; }
  if (o.himmel) { p.sx = p.x = x - 2.2; p.sy = p.y = y - 6.5; p.flach = true; }
  p.T = T; p.damage = 0; p.noStatus = true; p.hitAir = true; p.eigen = true;
  p.boomR = zahl(w.flaeche, 1); p.boomDmg = zahl(w.schaden, 1); p.boomArt = (w.art as DamageType) ?? t.s.art;
  p.mehr = trefferVon(w);
  return p;
}

const punkt = [0, 0, 0];
/** Wo ein Ballon in `sek` Sekunden sein wird. */
export function vorhalt(g: Game, e: Enemy, sek: number): [number, number] {
  const weg = g.map.pathById.get(e.path);
  if (!weg) return [e.x, e.y];
  weg.sample(e.dist + g.speedOf(e) * sek, punkt);
  return [punkt[0], punkt[1]];
}

/** Feuert eine Zusatzwaffe einmal ab. Gibt false zurück, wenn kein Ziel da ist. */
export function feuere(g: Game, t: Tower, w: W, von?: { x: number; y: number }): boolean {
  const x0 = von?.x ?? t.x, y0 = von?.y ?? t.y, reich = w.weit ? 99 : zahl(w.reichweite, t.range), n = Math.max(1, Math.round(zahl(w.anzahl, 1)));
  const src = srcFor(t), o = trefferVon(w), art = (w.art as DamageType) ?? t.s.art;
  const modus = t.target;
  if (w.stark) t.target = "staerkster";
  let ziele = pickTargets(g, t, w.verteilt ? n : 1, [], reich, x0, y0);
  t.target = modus;
  if (w.nurBoss) ziele = ziele.filter((e) => e.isBossLike);
  if (!ziele.length && !(w.immer && w.typ === "rundum")) return false;
  const e = ziele[0], winkel = e ? Math.atan2(e.y - y0, e.x - x0) : 0, start = von ? { x: x0, y: y0 } : {};
  switch (w.typ) {
    case "rundum": {
      const ab = g.rng.next() * Math.PI * 2;
      for (let i = 0; i < n; i++) schiesse(g, t, w, ab + (i / n) * Math.PI * 2, start);
      break;
    }
    case "wurf": case "himmel": {
      const T = zahl(w.flug, w.typ === "himmel" ? 0.7 : 0.6);
      (w.verteilt ? ziele : Array.from({ length: n }, () => e)).forEach((z, i) => {
        const [x, y] = vorhalt(g, z, T), s = i && !w.verteilt ? zahl(w.streuung, 0.9) : 0, a = g.rng.next() * 7;
        wirf(g, t, w, x + Math.cos(a) * s, y + Math.sin(a) * s, T + i * 0.06, { ...(von ? { sx: x0, sy: y0 } : {}), himmel: w.typ === "himmel" });
      });
      break;
    }
    case "abwurf": { // fällt vom Flugzeug, bleibt liegen und geht nach dem Zünder hoch
      const T = zahl(w.zuender, 0.55);
      for (let i = 0; i < n; i++) {
        const [x, y] = vorhalt(g, e, T), s = i || w.streuung ? zahl(w.streuung, 0.5) : 0, a = g.rng.next() * 7;
        wirf(g, t, w, x + Math.cos(a) * s, y + Math.sin(a) * s, T, { sx: x0, sy: y0 }).fall = Math.min(T, 0.5);
      }
      break;
    }
    case "kegel": {
      const halb = (zahl(w.kegel, 50) * Math.PI) / 360;
      for (const q of g.queryCircle(x0, y0, reich, [])) {
        if (!areaHits(t.s, q, t.s.trifftLuft)) continue;
        const d = Math.atan2(q.y - y0, q.x - x0) - winkel;
        if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= halb + 0.08) strike(g, q, zahl(w.schaden, 1), art, src, { ...o, area: true });
      }
      break;
    }
    case "griff": griff(g, t, w, ziele); break;
    case "puls": {
      g.events.push({ k: "pulse", tower: t.id, r: reich, art, ...(von ? { x: x0, y: y0 } : {}) });
      for (const q of g.queryCircle(x0, y0, reich, [])) if (areaHits(t.s, q, t.s.trifftLuft)) strike(g, q, zahl(w.schaden, 1), art, src, { ...o, area: true });
      break;
    }
    case "blitz": {
      const pts = [x0, y0 - 0.2], da = new Set<number>();
      let z: Enemy | null = e;
      for (let i = 0; i < n && z; i++) {
        da.add(z.id); pts.push(z.x, z.y);
        const zx: number = z.x, zy: number = z.y;
        strike(g, z, zahl(w.schaden, 1), art, src, o);
        z = null;
        let bd = zahl(w.sprungweite, 2.2);
        for (const q of g.queryCircle(zx, zy, bd, nah)) { const d = Math.hypot(q.x - zx, q.y - zy); if (q.alive && !da.has(q.id) && canTarget(g, t, q) && d < bd) { bd = d; z = q; } }
      }
      g.events.push({ k: "zap", tower: t.id, art, pts });
      break;
    }
    default: { // gerade, lenk
      const fan = (zahl(w.faecher, 0) * Math.PI) / 180;
      const [zx, zy] = w.typ === "lenk" ? [e.x, e.y] : vorhalt(g, e, Math.hypot(e.x - x0, e.y - y0) / zahl(w.tempo, 12)), a = Math.atan2(zy - y0, zx - x0);
      for (let i = 0; i < n; i++) {
        const z = w.verteilt ? ziele[i % ziele.length] : e;
        const b = w.verteilt ? Math.atan2(z.y - y0, z.x - x0) : a + (n > 1 ? -fan / 2 + (fan * i) / (n - 1) : 0);
        schiesse(g, t, w, b, { ...start, ziel: z });
      }
    }
  }
  return true;
}

/** Zeitgeber der Zusatzwaffen (nur im Kampf). */
export function stepWaffen(g: Game, t: Tower, dt: number): void {
  for (let i = 0; i < WAFFEN.length; i++) {
    const w = t.s.spezial.get(WAFFEN[i]);
    if (!w || w.jeder) continue;
    t.waffenT[i] -= dt;
    if (t.waffenT[i] > 0) continue;
    const von = t.flug ? { x: t.flug.x, y: t.flug.y } : undefined;
    if (!feuere(g, t, w, von)) { t.waffenT[i] = 0; continue; }
    t.waffenT[i] = zahl(w.intervall, 2) / (t.buffRate * t.debuffRate);
    for (let k = 1; k < zahl(w.salve, 1); k++) g.schedule(k * zahl(w.abstand, 0.12), () => { if (g.phase === "kampf" && g.towerById(t.id)) feuere(g, t, w, t.flug ? { x: t.flug.x, y: t.flug.y } : undefined); });
    if (!w.leise) { t.lastWaffe = g.tickCount; t.waffeNr = i; }
  }
}
/** Zusatzwaffen, die mit jedem n-ten Schuss der Hauptwaffe feuern. */
export function beiSchuss(g: Game, t: Tower): void {
  for (const k of WAFFEN) { const w = t.s.spezial.get(k); if (w?.jeder && t.shots % Number(w.jeder) === 0) feuere(g, t, w, t.flug ? { x: t.flug.x, y: t.flug.y } : undefined); }
}

// ---------- Bumerang ----------

const bahn = (p: { tx: number; ty: number }, u: number): [number, number] => [p.tx * Math.sin(Math.PI * u), p.ty * Math.sin(2 * Math.PI * u)];

/** Bumerang: Schleife hinaus und zurück, so gedreht, dass sie durch das Ziel führt; `gerade` fliegt auf einer Linie hin und her. */
export function wirfBumerang(g: Game, t: Tower, winkel: number, w: W, ziel: Enemy, versatz = 0): Projectile {
  const p = g.spawnProjectile(t, winkel, PK.bumerang), weit = t.range + 0.35, breit = w.art === "gerade" ? 0 : weit * 0.42;
  p.sx = p.x = t.x; p.sy = p.y = t.y;
  p.tx = weit; p.ty = breit;
  p.t = 0; p.T = (weit * 2 + breit * 1.6) / p.speed;
  // Wo auf dem Hinweg ist die Schleife so weit weg wie das Ziel (mit Vorhalt)?
  let u = 0.25, zx = ziel.x, zy = ziel.y;
  for (let k = 0; k < 2; k++) {
    [zx, zy] = vorhalt(g, ziel, u * p.T);
    const d = Math.hypot(zx - t.x, zy - t.y);
    let best = Infinity;
    for (let v = 0.02; v <= 0.5; v += 0.02) { const [lx, ly] = bahn(p, v), f = Math.abs(Math.hypot(lx, ly) - d); if (f < best) { best = f; u = v; } }
  }
  const [lx, ly] = bahn(p, u);
  p.turn = Math.atan2(zy - t.y, zx - t.x) - Math.atan2(ly, lx) + versatz;
  return p;
}
/** Affenwissen: Ein zurückgekehrter Bumerang fliegt mit seinem restlichen Durchschlag noch eine Runde. */
export function wirfNochmal(g: Game, p: Projectile): boolean {
  if (p.nochmal || p.pierce <= 0 || !p.stats?.spezial.has("nochmal") || g.phase !== "kampf") return false;
  const t = g.towerById(p.tower), bum = p.stats.spezial.get("bumerang"), e = t && bum ? pickTargets(g, t, 1, [])[0] : undefined;
  if (!t || !bum || !e) return false;
  const q = wirfBumerang(g, t, t.aim, bum, e);
  q.nochmal = true; q.damage = p.damage; q.pierce = p.pierce;
  return true;
}
/** Bewegt den Bumerang um `dt`; gibt false zurück, wenn er wieder in der Hand liegt. */
export function fliegeBumerang(p: Projectile, dt: number): boolean {
  p.t += dt;
  const u = p.t / p.T;
  if (u >= 1) return false;
  const [lx, ly] = bahn(p, u), c = Math.cos(p.turn), s = Math.sin(p.turn), x0 = p.x, y0 = p.y;
  p.x = p.sx + c * lx - s * ly; p.y = p.sy + s * lx + c * ly;
  if (dt > 0) { p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt; }
  if (u >= 0.5 && !p.returning) { p.returning = true; p.hits.length = 0; }
  return true;
}

// ---------- Kreisende Klingen ----------

/** Klingen, die dauerhaft um den Turm kreisen. */
export function stepKranz(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("kranz");
  if (!w) return;
  t.kranzT -= dt;
  if (t.kranzT > 0) return;
  t.kranzT = zahl(w.takt, 0.25);
  const r = zahl(w.radius, t.range * 0.55), b = zahl(w.breite, 0.55), src = srcFor(t), o = trefferVon(w);
  for (const e of g.queryCircle(t.x, t.y, r + b, [])) {
    if (Math.hypot(e.x - t.x, e.y - t.y) < r - b - e.def.radius || !areaHits(t.s, e, t.s.trifftLuft)) continue;
    strike(g, e, zahl(w.schaden, 2), (w.art as DamageType) ?? t.s.art, src, { ...o, area: true });
  }
}

// ---------- Wechselndes Tempo ----------

/** Faktor auf die Rate, der von der Lage abhängt: Entfernung, Zahl der Ballons, Nachbarn, verlorene Leben, Wut. */
export function lageTempo(g: Game, t: Tower): number {
  const w = t.s.spezial.get("lagetempo");
  if (!w) return 1;
  if (g.tickCount - t.lageAt < 8 && g.tickCount >= t.lageAt) return t.lage;
  t.lageAt = g.tickCount;
  let f = 1;
  if (w.fern) { const e = t.targetId ? g.enemyById(t.targetId) : null; if (e) f += Number(w.fern) * Math.min(1, Math.hypot(e.x - t.x, e.y - t.y) / Math.min(16, t.range)); }
  if (w.wenig || w.viele) {
    let n = 0;
    for (const e of g.queryCircle(t.x, t.y, Math.min(40, t.range), nah)) if (canTarget(g, t, e)) n++;
    if (w.wenig) f += Number(w.wenig) * Math.max(0, 1 - (n - 1) / 8);
    if (w.viele) f += Number(w.viele) * Math.min(1, n / 14);
  }
  if (w.allein) { let n = 0; for (const o of g.towers) if (o !== t && Math.hypot(o.x - t.x, o.y - t.y) <= t.range) n++; f += Math.max(0, Number(w.allein) - n * 0.12); }
  if (w.weg) { const e = t.targetId ? g.enemyById(t.targetId) : null; if (e) f += Number(w.weg) * Math.min(1, Math.max(0, e.dist / Math.max(1, e.dist + g.map.remaining(e.path, e.dist)))); }
  if (w.leben) f += Math.min(zahl(w.lebenMax, 1), Math.max(0, g.baseLives - g.lives) * Number(w.leben));
  if (w.zorn) f += Number(w.zorn) * t.zorn;
  if (t.panikT > 0) f *= zahl(w.panikRate, 1);
  return (t.lage = f);
}
/** Wut wächst beim Schießen und verraucht in der Pause; Schreck nach einem Lebensverlust klingt ab. */
export function stepLage(g: Game, t: Tower, dt: number): void {
  if (t.panikT > 0) t.panikT = Math.max(0, t.panikT - dt);
  const w = t.s.spezial.get("lagetempo");
  if (!w?.zorn) return;
  t.zorn = g.tickCount - t.lastShot < 90 ? Math.min(1, t.zorn + dt / zahl(w.zornDauer, 6)) : Math.max(0, t.zorn - dt / 2.5);
}

// ---------- Lebensverlust ----------

/** Rettung in letzter Sekunde: Der Bombenblitz räumt die Karte, bevor ein Ballon Leben kostet. */
export function rettung(g: Game): boolean {
  for (const t of g.towers) {
    const w = t.stats.spezial.get("bombensturm");
    if (!w || t.rettungCd > 0) continue;
    t.rettungCd = zahl(w.sperre, 60);
    g.events.push({ k: "blast", tower: t.id, x: 16, y: 9, r: 24, art: "explosion" });
    for (const e of g.enemies.slice()) if (e.alive) strike(g, e, zahl(w.schaden, 2000), "explosion", srcFor(t), { alles: true, area: true, noStatus: true, cap: e.isBossLike ? Math.max(1, Math.floor(e.hpMax * zahl(w.boss, 0.1))) : undefined });
    for (let i = 0; i < 26; i++) g.schedule(i * 0.05, () => { if (g.phase === "kampf") { const e = g.enemies[Math.floor(g.rng.next() * g.enemies.length)]; explode(g, e?.x ?? g.rng.range(2, 30), e?.y ?? g.rng.range(2, 16), 1.6, 12, "explosion", srcFor(t), null, true, true); } });
    return true;
  }
  return false;
}
/** Kosten eines Durchbruchs, wenn ein Rächer die Schwächeren gerade aufhält; dazu erschrecken die Türme mit „panik“. */
export function verlust(g: Game, e: Enemy, dmg: number): number {
  let schont = false;
  for (const t of g.towers) {
    const w = t.s.spezial.get("lagetempo"), s = t.s.spezial.get("schonung");
    if (s) { if (t.schonT > 0 && e.def.kind === "ballon") schont = true; else if (t.schonCd <= 0) { t.schonT = zahl(s.dauer, 5); t.schonCd = zahl(s.sperre, 20); if (e.def.kind === "ballon") schont = true; } }
    if (w?.panikRate && w.immerNeu && t.panikT > 0) t.panikT = zahl(w.panikDauer, 6);
    else if (w?.panikRate && t.panikT <= 0) { t.panikT = zahl(w.panikDauer, 6); if (w.panikGeld) g.pay(t.owner, Math.round(Number(w.panikGeld) * (g.mode.extraFaktor ?? 1)), t); }
  }
  return schont ? Math.min(1, dmg) : dmg;
}
export function stepSperren(t: Tower, dt: number): void {
  if (t.rettungCd > 0) t.rettungCd = Math.max(0, t.rettungCd - dt);
  if (t.schonT > 0) t.schonT = Math.max(0, t.schonT - dt);
  if (t.schonCd > 0) t.schonCd = Math.max(0, t.schonCd - dt);
}

// ---------- Was platzende Ballons hinterlassen ----------

/** Gefrorene werfen Scherben, Beklebte hinterlassen eine Lache. */
export function hinterlasse(g: Game, e: Enemy): void {
  const x = e.x, y = e.y;
  sammleSeelen(g, e);
  zauberPlatzen(g, e);
  if (e.freezeT > 0 && e.frostTower) {
    const t = g.towerById(e.frostTower), w = t?.s.spezial.get("scherben");
    if (t && w && g.projectiles.length < 900) {
      const n = zahl(w.anzahl, 4), ab = g.rng.next() * 7;
      for (let i = 0; i < n; i++) schiesse(g, t, { sorte: "splitter", tempo: 9, weite: 1.7, ...w }, ab + (i / n) * Math.PI * 2, { x, y }).hits.push(e.id);
    }
  }
  if (e.stickyT > 0 && e.stickyTower && !e.isBossLike) {
    const t = g.towerById(e.stickyTower), w = t?.s.spezial.get("lache");
    if (t && w && g.rng.next() < zahl(w.chance, 0.25)) g.addZone({ kind: ZK.harz, x, y, r: zahl(w.radius, 0.7), dur: zahl(w.dauer, 6), interval: 0.4, damage: 0, art: "wucht", owner: t.owner, tower: t.id, stats: lacheWerte(t) });
  }
}
/** Zone einer Lache: gleicher Kleber wie beim Schuss. */
function lacheWerte(t: Tower): Tower["stats"] {
  const s = t.s;
  if (!s.zoneStatus.size) for (const id of ["klebrig", "halt"] as StatusId[]) { const p = s.status.get(id); if (p) s.zoneStatus.set(id, p); }
  return s;
}

/** Eiszapfen: Wer an einem Gefrorenen vorbeikommt, sticht sich daran. */
export function stepZapfen(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("zapfen");
  if (!w) return;
  t.zapfenT -= dt;
  if (t.zapfenT > 0) return;
  t.zapfenT = zahl(w.takt, 0.3);
  const src = srcFor(t), da: Enemy[] = [];
  for (const e of g.enemies.slice()) {
    if (!e.alive || e.freezeT <= 0 || e.frostTower !== t.id) continue;
    for (const o of g.queryCircle(e.x, e.y, zahl(w.radius, 0.55), da)) if (o !== e && o.alive && o.freezeT <= 0) strike(g, o, zahl(w.schaden, 2), "stich", src, { alles: true, area: true, noStatus: true });
  }
}

/** Kopfgeld: markiert die stärksten Ballons der Karte und schießt sie der Reihe nach an. */
export function kopfgeld(g: Game, t: Tower, w: W): void {
  const src = srcFor(t), da = g.enemies.filter((e) => e.alive && e.portalT <= 0).sort((a, b) => b.totalHp - a.totalHp || a.id - b.id).slice(0, zahl(w.anzahl, 12));
  for (const e of da) applyStatus(g, e, "mark", { dauer: zahl(w.dauer, 12), plus: zahl(w.plus, 4), geld: zahl(w.geld, 0.5) }, src);
  const ids = da.map((e) => e.id), schuesse = zahl(w.schuesse, 24);
  for (let i = 0; i < schuesse; i++) g.schedule(0.5 + i * 0.08, () => {
    const tt = g.towerById(t.id);
    if (!tt || g.phase !== "kampf") return;
    for (let k = 0; k < ids.length; k++) {
      const e = g.enemyById(ids[(i + k) % ids.length]);
      if (!e?.alive) continue;
      tt.aim = Math.atan2(e.y - tt.y, e.x - tt.x); tt.lastShot = g.tickCount;
      g.events.push({ k: "zap", tower: tt.id, art: "stich", pts: [tt.x, tt.y - 0.2, e.x, e.y] });
      strike(g, e, zahl(w.schaden, 40), "stich", srcFor(tt), { alles: true, noStatus: true, boss: zahl(w.boss, 1) });
      return;
    }
  });
}

/** Klirrende Kälte: Jeder Schlag friert überall kurz ein. */
export function kaelteschock(g: Game, t: Tower): void {
  const w = t.s.spezial.get("kaelteschock");
  if (w) for (const e of g.enemies) if (e.alive) applyStatus(g, e, "frost", { dauer: zahl(w.dauer, 0.6), bossDauer: 0 }, srcFor(t));
}

/** Streubomben: kleine Bomben, die nach dem Einschlag im Kreis wegfliegen. `tiefe` 2: Sie streuen noch einmal. */
export function streue(g: Game, t: Tower, w: W, x: number, y: number, tiefe: number): void {
  const n = zahl(w.anzahl, 8), ab = g.rng.next() * 7, weit = zahl(w.weite, 1.3) * (tiefe > 1 ? 1.15 : 0.9);
  for (let i = 0; i < n; i++) {
    const a = ab + (i / n) * Math.PI * 2, p = wirf(g, t, { sorte: "splitter", ...w }, x + Math.cos(a) * weit, y + Math.sin(a) * weit, 0.32, { sx: x, sy: y });
    p.streut = tiefe - 1;
  }
}

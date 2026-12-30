// Eigenheiten der neuen Türme: Zweitwaffen und Erstschlag, Abtauchen, Verwandlung (Fanclub), Sonnentempel,
// Schwarzes Loch, Ortswechsel und Nagelhaufen auf dem Weg.
import { applyStatuses, isImmune, strike } from "./combat";
import { HAUFEN, PK, ZK, type Enemy, type Tower, type Zone } from "./entities";
import type { Game } from "./game";
import { FIELD_H, FIELD_W } from "./map";
import { SCHUSS, schussOptik } from "./optik";
import { explode } from "./projectiles";
import { pickTargets, srcFor } from "./towerAI";
import { computeStats, type TowerStats } from "./towerStats";
import type { DamageType, EffectDef, StatusId, StatusParams } from "./types";

type W = Record<string, unknown>;
const punkt = [0, 0, 0], liste: Enemy[] = [];

// ---------------- Turmwerte mit Zusätzen ----------------

/** Ab diesem geopferten Wert (Bananen) wächst die Kraft einer Gruppe um eine Stufe. */
export const OPFER_STUFEN = [300, 1200, 4000];
export const OPFER_GRUPPEN = ["Primär", "Militär", "Zauberer", "Unterstützung"] as const;
export const opferStufe = (wert: number): number => OPFER_STUFEN.filter((s) => wert >= s).length;

/** Was die Opfergaben dem Tempel bringen: Klingenkranz, Raketen, stärkere Strahlen, Rückenwind für Nachbarn. */
function opferEffekte(t: Tower): EffectDef[] {
  if (!t.opfer) return [];
  const mehr = 1 + t.wissen.regel("opfer"), [p, m, z, u] = t.opfer.map((n) => opferStufe(n * mehr)), out: EffectDef[] = [];
  if (p) out.push({ modus: "spezial", spezial: "rundumSalve", param: { intervall: 1.5 - p * 0.3, anzahl: 6 + p * 4 } });
  if (m) out.push({ modus: "spezial", spezial: "zweitwaffe", param: { anzahl: m, intervall: 1.6, schaden: 10 * m, radius: 1.3 } });
  if (z) out.push({ stat: "schaden", modus: "add", wert: z }, { stat: "durchschlag", modus: "add", wert: z * 3 });
  if (u) out.push({ modus: "buff", param: { rate: 0.08 * u, reichweite: 0.05 * u, radius: 6 } });
  return out;
}

export const turmWerte = (t: Tower, extra: readonly EffectDef[] = []): TowerStats => {
  const w = t.wissen.effekte(t.def, t.levels, t.wissenLage);
  return computeStats(t.def, t.levels, t.opfer || w.length ? [...w, ...opferEffekte(t), ...extra] : extra);
};

/** Grundwerte und die Werte einer laufenden Verwandlung oder Fähigkeit neu berechnen. */
export function setzeWerte(t: Tower): void {
  t.stats = turmWerte(t);
  if (t.formEffekte) { const alt = t.formStats; t.formStats = turmWerte(t, t.formEffekte); if (alt && !alt.spezial.size) { t.formStats.spezial.clear(); t.formStats.status.clear(); } }
}

// ---------------- Raketen: Zweitwaffe, Erstschlag, Präventivschlag ----------------

/** Rakete im Bogen auf ein Ziel, mit Vorhalt für die Flugzeit `T`. */
function rakete(g: Game, t: Tower, e: Enemy, T: number, schaden: number, radius: number): void {
  const p = g.spawnLob(t, e.x, e.y), weg = g.map.pathById.get(e.path);
  if (weg) { weg.sample(e.dist + g.speedOf(e) * T, punkt); p.tx = punkt[0]; p.ty = punkt[1]; }
  p.T = T;
  p.look = schussOptik(t.def.id, t.levels, SCHUSS.rakete);
  p.damage = 0; p.noStatus = true; p.hitAir = true;
  p.boomR = radius; p.boomDmg = schaden; p.boomArt = "explosion";
}

/** Zusatzwaffe, die unabhängig von der Hauptwaffe feuert. */
export function stepZweitwaffe(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("zweitwaffe");
  if (!w) return;
  t.aux4T -= dt;
  if (t.aux4T > 0) return;
  const ziele = pickTargets(g, t, Math.max(1, Number(w.anzahl ?? 1)), [], w.weit ? 99 : t.range * 1.35);
  if (!ziele.length) { t.aux4T = 0; return; }
  t.aux4T = Number(w.intervall ?? 2) / t.buffRate;
  ziele.forEach((e, i) => {
    const boss = e.isBossLike ? Number(w.boss ?? 1) : e.def.id === "keramik" ? Number(w.keramik ?? 1) : 1, d = Number(w.schaden ?? 5) * boss;
    g.schedule(i * 0.12, () => { if (g.phase === "kampf" && e.alive) rakete(g, t, e, 0.75, d, Number(w.radius ?? 1)); });
  });
}

/** Höchstschaden an Bossen als Anteil ihrer Hülle; Luftschiffe nehmen den vollen Schaden. */
const deckel = (e: Enemy, w: W): number | undefined => (e.def.kind === "boss" ? Math.max(1, Math.floor(e.hpMax * Number(w.boss ?? 0.15))) : undefined);

function schlag(g: Game, t: Tower, e: Enemy, w: W): void {
  const T = 0.95, id = e.id;
  rakete(g, t, e, T, Number(w.neben ?? 20), Number(w.radius ?? 1.5));
  g.schedule(T, () => {
    const z = g.enemyById(id);
    if (z?.alive && g.phase === "kampf") strike(g, z, Number(w.schaden ?? 500), "explosion", srcFor(t), { cap: deckel(z, w), noStatus: true, area: true });
  });
}

/** Erstschlag: das stärkste Ziel der ganzen Karte. */
export function erstschlag(g: Game, t: Tower, w: W): boolean {
  let best: Enemy | null = null;
  for (const e of g.enemies) if (e.alive && e.portalT <= 0 && (!best || e.totalHp > best.totalHp)) best = e;
  if (best) schlag(g, t, best, w);
  return !!best;
}

/** Präventivschlag: Jedes Luftschiff und jeder Boss wird kurz nach dem Erscheinen beschossen. */
export function stepPraeventiv(g: Game, t: Tower): void {
  const w = t.s.spezial.get("praeventiv");
  if (w) for (const e of g.enemies) if (e.alive && e.isBossLike && g.tickCount - e.spawnTick === 60) schlag(g, t, e, w);
}

/** Vernichtung: trifft alles im Umkreis, Bosse gedeckelt. */
export function vernichtung(g: Game, t: Tower, w: W): void {
  const r = Number(w.radius ?? 5), src = srcFor(t), st = w.status ? new Map(Object.entries(w.status as Record<string, StatusParams>) as [StatusId, StatusParams][]) : null;
  if (w.bombe) { // Große Bombe: fällt auf die Kartenmitte und trifft alles
    const T = 0.9, id = t.id;
    g.events.push({ k: "bombe", tower: id, x: FIELD_W / 2, y: FIELD_H / 2, dauer: T });
    g.schedule(T, () => {
      const tt = g.towerById(id) ?? t;
      g.events.push({ k: "blast", tower: id, x: FIELD_W / 2, y: FIELD_H / 2, r: 20, art: "explosion" });
      for (const e of g.enemies.slice()) {
        if (!e.alive || e.portalT > 0) continue;
        strike(g, e, Number(w.schaden ?? 200), "explosion", srcFor(tt), { cap: deckel(e, w), alles: true, area: true, noStatus: true });
        if (st && e.alive) applyStatuses(g, e, st, srcFor(tt));
      }
    });
    return;
  }
  g.events.push({ k: "blast", tower: t.id, x: t.x, y: t.y, r, art: "energie" });
  for (const e of g.queryCircle(t.x, t.y, r, [])) strike(g, e, Number(w.schaden ?? 200), wirksam(e, t.s.art), src, { cap: deckel(e, w), area: true, noStatus: true });
}

/** Eine Schadensart, gegen die das Ziel nicht gefeit ist. */
const wirksam = (e: Enemy, art: DamageType): DamageType => (isImmune(e, art) ? ((["energie", "explosion", "wucht", "natur"] as DamageType[]).find((a) => !isImmune(e, a)) ?? art) : art);

// ---------------- Abtauchen ----------------

/** Alle Ballons, die in Reichweite eines eigenen Turms sind (Top-Spionage). */
export function spionage(g: Game, t: Tower, out: Enemy[]): Enemy[] {
  const da = new Set(out);
  for (const o of g.towers) {
    if (o === t || o.owner !== t.owner || o.range > 90) continue;
    for (const e of g.queryCircle(o.x, o.y, o.range, liste)) if (!da.has(e)) { da.add(e); out.push(e); }
  }
  return out;
}

/** Untergetaucht: keine Torpedos; Ballons in Reichweite verlieren ihre Tarnung, der Reaktor schadet allen. */
export function stepTauchen(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("tauchen");
  if (!w) { t.target = "erster"; return; }
  if (g.phase !== "kampf") return;
  t.auxT -= dt;
  if (t.auxT > 0) return;
  t.auxT = Number(w.intervall ?? 0.3);
  const schaden = Number(w.schaden ?? 0), src = srcFor(t);
  let traf = false;
  for (const e of g.queryCircle(t.x, t.y, t.range, [])) {
    e.camo = false;
    e.revealT = Math.max(e.revealT, 1);
    if (schaden > 0) { strike(g, e, schaden, wirksam(e, "energie"), src, { area: true, noStatus: true }); traf = true; }
  }
  if (traf && g.tickCount - t.lastShot > 40) { t.lastShot = g.tickCount; g.events.push({ k: "pulse", tower: t.id, r: t.range, art: "natur" }); }
}

// ---------------- Verwandlung ----------------

/** Fanclub: der Turm selbst und die nächsten gleichen Türme spielen für kurze Zeit eine stärkere Rolle. */
export function verwandle(g: Game, t: Tower, w: W, dauer: number): void {
  // `alle`: jeder kämpfende Affe in Reichweite, sonst nur gleiche Türme auf der ganzen Karte
  const passt = (o: Tower): boolean => (w.alle ? !o.isSupport && !o.def.held && !["flieger", "minen", "strahl"].includes(o.stats.typ) && !o.stats.flags.has("manuell") && Math.hypot(o.x - t.x, o.y - t.y) <= t.range + 1 : o.def.id === t.def.id);
  const nah = g.towers.filter((o) => o !== t && passt(o) && o.owner === t.owner && o.formT <= 0)
    .sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y) || a.id - b.id).slice(0, Number(w.anzahl ?? 10));
  for (const o of [t, ...nah]) {
    o.form = Number(w.form ?? 1); o.formT = dauer; o.formEffekte = (w.effekte as EffectDef[]) ?? [];
    o.formStats = turmWerte(o, o.formEffekte);
    // Ein Monster kämpft nur mit seinem Laser, nicht mit den Eigenheiten des Turms
    if (w.alle) { o.formStats.spezial.clear(); o.formStats.status.clear(); }
    o.cooldown = Math.min(o.cooldown, 0.1);
    g.events.push({ k: "form", tower: o.id, form: o.form });
  }
  g.buffDirty = true;
}

/** Zeitgeber der Verwandlung und des Schwarzen Lochs. Gibt true zurück, wenn sich Turmwerte geändert haben. */
export function stepForm(g: Game, t: Tower, dt: number): void {
  if (t.lochT > 0) t.lochT = Math.max(0, t.lochT - dt);
  if (t.lochCd > 0) t.lochCd = Math.max(0, t.lochCd - dt);
  if (t.formT <= 0) return;
  t.formT = Math.max(0, t.formT - dt);
  if (t.formT > 0) return;
  t.form = 0; t.formStats = null; t.formEffekte = null;
  g.events.push({ k: "form", tower: t.id, form: 0 });
  g.buffDirty = true;
  g.towerVersion++;
}

// ---------------- Schwarzes Loch ----------------

/** Legende der Nacht: Was den Herzbaum erreicht, verschwindet im Schwarzen Loch (nicht Bosse). */
export function verschluckt(g: Game, e: Enemy): boolean {
  if (e.def.kind === "boss") return false;
  for (const t of g.towers) {
    const w = t.stats.spezial.get("schwarzesLoch");
    if (!w || (t.lochT <= 0 && t.lochCd > 0)) continue;
    if (t.lochT <= 0) {
      t.lochT = Number(w.dauer ?? 7); t.lochCd = Number(w.sperre ?? 90);
      g.events.push({ k: "loch", tower: t.id, x: e.x, y: e.y, dauer: t.lochT });
    }
    e.alive = false;
    return true;
  }
  return false;
}

// ---------------- Nagelhaufen ----------------

function haufenArt(t: Tower): number {
  const l = t.levels, n = (k: (typeof HAUFEN)[number]) => HAUFEN.indexOf(k);
  if (l.A >= 3) return n(l.A >= 5 ? "supermine" : l.A >= 4 ? "mine" : "kugel");
  if (l.C >= 3) return n(l.C >= 5 ? "gold" : l.C >= 4 ? "orange" : "blau");
  if (l.B >= 3) return n(l.B >= 5 ? "teppich" : l.B >= 4 ? "sturm" : "klinge");
  return n(l.A >= 2 ? "heiss" : "grau");
}

/** Nägel auf den Weg werfen. `frei`: aus einem Nagelsturm, zählt nicht zur Höchstzahl. */
export function legeHaufen(g: Game, t: Tower, x: number, y: number, path: string, dist: number, o: { naegel?: number; haltbar?: number; frei?: boolean } = {}): Zone {
  const s = t.s, h = s.spezial.get("haufen") ?? {};
  const z = g.addZone({ kind: ZK.haufen + haufenArt(t), x, y, r: 0.42, dur: o.haltbar ?? Number(h.haltbar ?? 50), damage: s.schaden + t.buffDamage, art: s.art, owner: t.owner, tower: t.id, stats: s });
  z.mine = true;
  z.armed = o.frei ? 0.05 : 0.45;
  z.naegel = z.naegelMax = Math.max(1, Math.round(o.naegel ?? s.durchschlag + t.buffPierce));
  z.runden = o.frei ? 0 : Number(h.runden ?? 0);
  z.zaehlt = !o.frei;
  z.path = path; z.dist = dist;
  if (z.zaehlt) t.mines++;
  if (!o.frei) g.events.push({ k: "haufen", tower: t.id, id: z.id, x, y });
  return z;
}

/** Jeder Ballon tritt höchstens einmal in denselben Haufen; seine Kinder zählen neu. */
export function stepHaufen(g: Game, z: Zone): void {
  for (const e of g.queryCircle(z.x, z.y, z.r, [])) {
    if (e.offGround || z.hits.includes(e.id)) continue;
    z.hits.push(e.id);
    strike(g, e, z.damage, z.art, { owner: z.owner, tower: g.towerById(z.tower), stats: z.stats });
    if (--z.naegel <= 0) { haufenEnde(g, z); return; }
  }
}

/** Haufen verbraucht oder abgelaufen: Nagelminen gehen dabei hoch. */
export function haufenEnde(g: Game, z: Zone): void {
  z.alive = false;
  const t = g.towerById(z.tower), w = z.stats?.spezial.get("endExplosion");
  if (t && z.zaehlt && t.mines > 0) t.mines--;
  if (w && g.phase === "kampf") explode(g, z.x, z.y, Number(w.radius ?? 1.4), Number(w.schaden ?? 10), "explosion", { owner: z.owner, tower: t, stats: z.stats }, z.stats, false, !w.brand);
  else g.events.push({ k: "zoneGone", x: z.x, y: z.y });
}

/** Rundenende: Haufen halten nur so viele weitere Runden, wie ihre Nägel haltbar sind. */
export function haufenRundenende(g: Game): void {
  for (const z of g.zones) {
    if (!z.alive || !z.naegelMax || z.kraft || z.runden-- > 0) continue;
    z.alive = false;
    const t = g.towerById(z.tower);
    if (t && z.zaehlt && t.mines > 0) t.mines--;
  }
}

/** Nagelsturm: überzieht alle Wege in einer Welle vom Turm aus mit Nägeln. */
export function nagelsturm(g: Game, t: Tower, w: W): void {
  const schritt = Number(w.schritt ?? 1.1), naegel = Number(w.naegel ?? 10), haltbar = Number(w.haltbar ?? 10);
  for (const p of g.map.paths) for (let d = schritt / 2; d < p.length; d += schritt) {
    p.sample(d, punkt);
    const x = punkt[0], y = punkt[1], id = t.id, dist = d;
    g.schedule(0.1 + Math.hypot(x - t.x, y - t.y) * 0.045, () => { const tt = g.towerById(id); if (tt && g.phase === "kampf") legeHaufen(g, tt, x, y, p.id, dist, { naegel, haltbar, frei: true }); });
  }
}

export function stepAutoSturm(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("autoSturm");
  if (!w) return;
  t.aux4T -= dt;
  if (t.aux4T > 0 || !g.enemies.length) return;
  t.aux4T = Number(w.intervall ?? 15);
  nagelsturm(g, t, w);
}

/** Rundum-Geschosse der Riesenkugel, wenn sie sich teilt. */
export function teile(g: Game, t: Tower, x: number, y: number, w: W, treffer: readonly number[]): void {
  const n = Number(w.anzahl ?? 6), off = g.rng.next() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const p = g.spawnProjectile(t, off + (i / n) * Math.PI * 2, PK.gerade, x, y);
    p.look = schussOptik(t.def.id, t.levels, SCHUSS.kugel);
    p.geteilt = true; p.teiltBei = 0; p.teiltWeg = 0; p.noStatus = true;
    p.pierce = Number(w.durchschlag ?? 8); p.damage = Number(w.schaden ?? 1); p.life = Number(w.weite ?? 3.5); p.radius = 0.24;
    p.hits.push(...treffer);
  }
}

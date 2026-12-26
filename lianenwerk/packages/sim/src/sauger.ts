// Ballonverschrotter: saugt Ballons in seinen Trichter, zerlegt sie dort Schicht für Schicht und pustet Reste wieder aus.
// Mit Pfad C fährt er selbst über den Weg. Schrott (Pfad B) sammelt sich je zerlegter Schicht.
import { geldFaktor } from "./balance";
import { reinige, strike } from "./combat";
import { Begleiter, ZK, type Enemy, type Tower } from "./entities";
import type { Game } from "./game";
import { explode } from "./projectiles";
import { canTarget, pathPointsInRange, pickTargets, srcFor } from "./towerAI";
import { feuere, vorhalt, wirf } from "./waffen";
import { legeZone } from "./zauber";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
const SOGZEIT = 0.35;
const punkt = [0, 0, 0];
const standort = (t: Tower): { x: number; y: number } => t.flug ?? t;

/** Öffnung des Trichters. */
export function trichter(t: Tower): [number, number] {
  const p = standort(t);
  return [p.x + Math.cos(t.aim) * 0.62, p.y - 0.1 + Math.sin(t.aim) * 0.5];
}

/** Wo ein angesaugter Ballon gerade ist: vom Weg in den Trichter, dann taumelt er davor. */
export function sogOrt(g: Game, e: Enemy): void {
  const t = g.towerById(e.sog);
  if (!t) { e.sog = 0; return; }
  const [x, y] = trichter(t), k = Math.min(1, e.sogT / SOGZEIT), a = e.id * 2.4 + e.sogT * 7, r = 0.2;
  e.x += (x + Math.cos(a) * r - e.x) * k * k;
  e.y += (y + Math.sin(a) * r * 0.8 - e.y) * k * k;
}

function lass(e: Enemy, sperre: number, zurueck = 0): void {
  e.sog = 0; e.sogT = 0; e.sogSperre = sperre;
  if (zurueck) e.dist = Math.max(0, e.dist - zurueck);
}
/** Alles wieder freigeben (verkauft, betäubt, Umbau). */
export function lassAlle(g: Game, t: Tower): void { for (const e of g.enemies) if (e.sog === t.id) lass(e, 1); }

/** Passt der Ballon in den Trichter? Zeppeline nur mit dem Warp-Trichter, Bosse nie. */
function passt(t: Tower, e: Enemy, w: W): boolean {
  if (e.def.kind === "boss" || e.sogSperre > 0 || e.sog || e.haltT > 0) return false;
  if (e.isBossLike) return e.def.nummer <= zahl((t.s.spezial.get("warp") as W | undefined)?.bis, 0);
  return e.totalHp <= zahl(w.fasst, 10) && (!e.immun.includes("stich") || !!w.metall);
}

export function stepSauger(g: Game, t: Tower, dt: number, rate: number): void {
  const w = t.s.spezial.get("sauger");
  if (!w) return;
  fahre(g, t, dt);
  if (g.phase !== "kampf") return;
  if (t.wut > 0) t.wut = Math.max(0, t.wut - dt / 14);
  const o = standort(t), src = srcFor(t), warp = t.s.spezial.get("warp"), fest: Enemy[] = [];
  let klein = 0, gross = 0;
  for (const e of g.enemies) if (e.alive && e.sog === t.id) { fest.push(e); if (e.isBossLike) gross++; else klein++; }
  // Ansaugen: ein Ballon nach dem anderen, solange Platz ist
  t.auxT -= dt;
  const da = pickTargets(g, t, 40, [], t.range, o.x, o.y), vorn = fest.length ? null : da[0];
  if (vorn) t.aim = Math.atan2(vorn.y - o.y, vorn.x - o.x);
  const bremse = zahl(w.sog, 0.3);
  for (const e of da) if (!e.sog) e.fieldSlow = Math.max(e.fieldSlow, e.isBossLike ? bremse * 0.4 : bremse);
  if (t.auxT <= 0) {
    const e = da.find((x) => (x.isBossLike ? gross < zahl(warp?.anzahl, 0) : klein < zahl(w.platz, 6)) && passt(t, x, w));
    if (e) {
      e.sog = t.id; e.sogT = 0;
      if (w.reinigt) reinige(g, e, { tarnung: true, nachwuchs: true, verstaerkt: true });
      t.auxT = zahl(w.takt, 0.25) / (t.buffRate * t.debuffRate);
      t.aim = Math.atan2(e.y - o.y, e.x - o.x);
      t.lastShot = g.tickCount; t.shots++;
      g.events.push({ k: "sog", tower: t.id, id: e.id, x: e.x, y: e.y });
    } else t.auxT = 0;
  }
  // Zerlegen
  if (t.cooldown <= 0) {
    t.cooldown = Math.max(0, t.cooldown + 1 / (rate * (1 + t.wut)));
    const schaden = t.s.schaden + t.buffDamage;
    let traf = false;
    for (const e of fest) {
      if (!e.alive || e.sogT < SOGZEIT) continue;
      strike(g, e, e.isBossLike ? zahl(warp?.schaden, 20) : schaden, "stich", src, { alles: true, area: true, noStatus: true });
      traf = true;
    }
    if (traf) { t.lastShot = g.tickCount; g.events.push({ k: "schredder", tower: t.id, x: o.x, y: o.y }); }
    // Was nicht hineinpasst, wird im Sog wenigstens angeraspelt
    else if (vorn && !passt(t, vorn, w)) { strike(g, vorn, schaden, "stich", src, { area: true, noStatus: true, alles: !!w.metall }); t.lastShot = g.tickCount; }
  }
  // Wer zu lange hängt, fliegt wieder hinaus
  for (const e of fest) {
    if (!e.alive) continue;
    e.sogT += dt;
    const z = e.isBossLike;
    if (e.sogT < (z ? zahl(warp?.halten, 2.5) : zahl(w.halten, 4))) continue;
    lass(e, z ? 9 : 2, z ? zahl(warp?.wirft, 3) : 0.6);
    g.events.push({ k: "auswurf", tower: t.id, id: e.id, x: o.x, y: o.y });
  }
  fernzug(g, t, dt);
  klinge(g, t, dt);
}

/** Xenoausrüstung: zerrt aus der Ferne an Zeppelinen. */
function fernzug(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("fernzug");
  if (!w) return;
  t.aux2T -= dt;
  if (t.aux2T > 0) return;
  const o = standort(t), da = (w.weit ? g.enemies.slice() : g.queryCircle(o.x, o.y, zahl(w.reichweite, t.range + 2), [])).filter((e) => e.isBossLike && !e.sog && canTarget(g, t, e)).slice(0, zahl(w.anzahl, 1));
  if (!da.length) { t.aux2T = 0; return; }
  t.aux2T = zahl(w.intervall, 0.4) / (t.buffRate * t.debuffRate * (1 + t.wut));
  t.lastShot = g.tickCount;
  for (const e of da) {
    if (!e.alive) continue;
    strike(g, e, zahl(w.schaden, 5), "stich", srcFor(t), { alles: true, area: true, noStatus: true });
    g.events.push({ k: "fetzen", tower: t.id, x: e.x, y: e.y });
  }
}

// ---------- Schrott ----------

/** Zählt Schrott für zerlegte Schichten und steigert die Wut für jeden roten Ballon. */
export function schrottPlatzen(g: Game, e: Enemy, t: Tower | null): void {
  if (!t || t.s.typ !== "sauger") return;
  const s = t.s.spezial.get("schrott"), w = t.s.spezial.get("wut");
  if (s) t.schrott = Math.min(zahl(s.hoechstens, 400), t.schrott + (e.immun.length ? 4 : 1));
  if (w && e.def.id === "rot") t.wut = Math.min(zahl(w.hoechstens, 1), t.wut + zahl(w.je, 0.03));
}
const erloes = (g: Game, t: Tower, n: number): number => Math.round(n * zahl(t.stats.spezial.get("schrott")?.wert, 0) * geldFaktor(g.mode));
/** Rundenende: Schrott wird zu Bananen. */
export function schrottRundenende(g: Game): void {
  for (const t of g.towers) {
    t.wut = 0;
    const n = t.schrott ? erloes(g, t, t.schrott) : 0;
    t.schrott = 0;
    if (!n) continue;
    g.pay(t.owner, n, t);
    if (n) g.events.push({ k: "geld", tower: t.id, x: t.x, y: t.y, n });
  }
}

/** Schrottrülpser: speit allen Schrott in einem Kegel aus; die Hälfte seines Werts gibt es sofort. */
export function ruelpse(g: Game, t: Tower, w: W): void {
  const n = t.schrott, o = standort(t), geld = erloes(g, t, n * zahl(w.recycling, 0.5));
  t.schrott = 0;
  if (geld) { g.pay(t.owner, geld, t); g.events.push({ k: "geld", tower: t.id, x: o.x, y: o.y, n: geld }); }
  for (let i = 0; i < zahl(w.salven, 5); i++) g.schedule(i * 0.12, () => {
    const tt = g.towerById(t.id);
    if (!tt || g.phase !== "kampf") return;
    const q = standort(tt);
    feuere(g, tt, { typ: "gerade", sorte: "waffe2", anzahl: zahl(w.anzahl, 7), faecher: zahl(w.kegel, 60), tempo: 13, weite: t.range + 3, reichweite: t.range + 3, durchschlag: zahl(w.durchschlag, 4), schaden: zahl(w.schaden, 3) + n * zahl(w.jeSchrott, 0.04), art: "wucht", alles: true, treffer: 0.22, immer: true }, { x: q.x, y: q.y });
    tt.lastShot = g.tickCount;
  });
}

/** Schmelzender Schlund: eine glühende Schrottkugel; wo sie platzt, bleibt Schlacke auf dem Weg. */
export function schmelzkugel(g: Game, t: Tower, w: W): void {
  const n = t.schrott, o = standort(t), e = g.enemies.filter((x) => x.alive && x.portalT <= 0).sort((a, b) => b.totalHp - a.totalHp || a.id - b.id)[0], pt = pathPointsInRange(g, t)[0];
  if (!e && !pt) return;
  const T = 0.9, [x, y] = e ? vorhalt(g, e, T) : [pt.x, pt.y], schaden = zahl(w.schaden, 300) + n * zahl(w.jeSchrott, 2);
  t.schrott = 0;
  t.lastShot = g.tickCount;
  wirf(g, t, { sorte: "waffe3", flaeche: 0.5, schaden: 0, art: "hitze" }, x, y, T, { sx: o.x, sy: o.y - 0.3 });
  g.schedule(T, () => {
    const tt = g.towerById(t.id);
    if (!tt || g.phase !== "kampf") return;
    explode(g, x, y, zahl(w.radius, 2.4), schaden, "hitze", srcFor(tt), null, true, true, { alles: true });
    let nr = 0;
    for (const p of g.map.paths) for (let d = 0.4; d < p.length && nr < zahl(w.lachen, 7); d += 0.9) {
      p.sample(d, punkt);
      if (Math.hypot(punkt[0] - x, punkt[1] - y) > zahl(w.radius, 2.4) + 0.4) continue;
      nr++;
      legeZone(g, tt, { optik: ZK.schlacke, art: "hitze", schaden: zahl(w.schlacke, 12), takt: 0.4, radius: 0.65, dauer: zahl(w.dauer, 9), alles: true, status: { langsam: { staerke: 0.35, dauer: 0.6 } } }, punkt[0], punkt[1]);
    }
  });
}

// ---------- Fahren ----------

/** Gelände-Sauger: fährt auf dem Weg hin und her, im Umkreis seines Stellplatzes oder auf der ganzen Karte. */
export function fahre(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("faehrt");
  if (!w) { t.flug = null; return; }
  if (!t.flug) {
    const b = (t.flug = new Begleiter());
    b.art = 2; b.x = t.x; b.y = t.y;
    let best = Infinity;
    for (const p of g.map.paths) for (let d = 0; d <= p.length; d += 0.25) {
      p.sample(d, punkt);
      const f = Math.hypot(punkt[0] - t.x, punkt[1] - t.y);
      if (f < best) { best = f; b.weg = p.id; b.dist = d; }
    }
    b.heimX = b.dist;
  }
  const b = t.flug, p = g.map.pathById.get(b.weg);
  if (!p || t.stunT > 0) return;
  const kampf = g.phase === "kampf", revier = w.weit ? p.length : zahl(w.revier, 5), tempo = zahl(w.lauf, 2.4) * (1 + t.wut * 0.6);
  const von = Math.max(0.6, b.heimX - revier), bis = Math.min(p.length - 0.6, b.heimX + revier);
  let ziel = b.heimX;
  if (kampf) {
    // Den Ballons entgegen: zum vordersten im Revier, sonst zur Mitte zurück
    let e: Enemy | null = null;
    for (const x of g.enemies) if (x.alive && x.path === b.weg && x.portalT <= 0 && !x.sog && x.dist > von - 1 && x.dist < bis + 1 && (!e || x.dist > e.dist)) e = x;
    if (e) ziel = Math.min(bis, Math.max(von, e.dist));
  }
  const d = ziel - b.dist, s = Math.min(Math.abs(d), tempo * dt);
  if (s > 0) b.dist += Math.sign(d) * s;
  if (Math.abs(d) > 0.6) b.vor = Math.sign(d); // kleine Korrekturen rückwärts, ohne zu wenden
  p.sample(b.dist, punkt);
  const k = Math.min(1, dt * 6), fern = Math.hypot(punkt[0] - b.x, punkt[1] - b.y) > 1.2;
  if (fern) { const l = Math.hypot(punkt[0] - b.x, punkt[1] - b.y), q = Math.min(1, (tempo * 1.8 * dt) / l); b.x += (punkt[0] - b.x) * q; b.y += (punkt[1] - b.y) * q; }
  else { b.x += (punkt[0] - b.x) * k; b.y += (punkt[1] - b.y) * k; }
  b.w = punkt[2] + (b.vor < 0 ? Math.PI : 0);
}

/** Riesige Sägeklinge vor dem Fahrzeug: zerschneidet alles, was sie berührt. */
function klinge(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("saege");
  if (!w) return;
  t.kranzT -= dt;
  if (t.kranzT > 0) return;
  t.kranzT = zahl(w.takt, 0.2) / (1 + t.wut);
  const o = standort(t);
  let n = 0;
  for (const e of g.queryCircle(o.x, o.y, zahl(w.radius, 1.1), [])) if (canTarget(g, t, e)) { strike(g, e, zahl(w.schaden, 10), "stich", srcFor(t), { alles: true, area: true, noStatus: true, boss: zahl(w.boss, 1) }); n++; }
  if (n) t.lastShot = g.tickCount;
}

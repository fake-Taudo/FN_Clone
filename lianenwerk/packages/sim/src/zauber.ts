// Zauberer: Feuerwände, Geisterballons, Haftbomben, Tränke für andere Affen, Gold, Ranken, Melodien und Pfeil-Kombos.
// Alles kommt aus den Daten (spezial); jeder Zeitgeber heißt wie sein Spezialverhalten.
import { applyStatus, reinige, strike } from "./combat";
import { HAUFEN, PK, ZK, type Enemy, type Projectile, type Tower } from "./entities";
import type { Game } from "./game";
import { legeHaufen } from "./besonderes";
import { SCHUSS, schussOptik } from "./optik";
import { explode } from "./projectiles";
import { canTarget, pathPointsInRange, pickPathPoint, pickTargets, srcFor } from "./towerAI";
import type { DamageType, StatusParams } from "./types";
import { schiesse, trefferVon, vorhalt, wirf } from "./waffen";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
const nah: Enemy[] = [];
const punkt = [0, 0, 0];

/** Läuft ein benannter Zeitgeber ab? `bereit` sagt, ob gerade etwas zu tun ist; sonst wartet er scharf. */
function faellig(t: Tower, name: string, dt: number, intervall: number, tue: () => boolean): void {
  const rest = (t.uhren[name] ?? intervall * 0.4) - dt;
  t.uhren[name] = rest > 0 ? rest : tue() ? intervall / (t.buffRate * t.debuffRate) : 0;
}

/** Alle Zauber, die unabhängig vom Angriff laufen (nur im Kampf). */
export function stepZauber(g: Game, t: Tower, dt: number): void {
  const sp = t.s.spezial;
  if (t.komboT > 0 && (t.komboT -= dt) <= 0) t.kombo = 0;
  if (!sp.size) return;
  let w = sp.get("wegzone");
  if (w) { const q = w; faellig(t, "wegzone", dt, zahl(w.intervall, 5), () => wegzone(g, t, q)); }
  w = sp.get("kraehenfuesse");
  if (w) { const q = w; faellig(t, "kraehenfuesse", dt, zahl(w.intervall, 3), () => kraehenfuesse(g, t, q)); }
  w = sp.get("klebebombe");
  if (w) { const q = w; faellig(t, "klebebombe", dt, zahl(w.intervall, 4), () => klebebombe(g, t, q)); }
  w = sp.get("armee");
  if (w) { const q = w; faellig(t, "armee", dt, zahl(w.intervall, 0.5), () => geist(g, t, q)); }
  w = sp.get("trank");
  if (w) { const q = w; faellig(t, "trank", dt, zahl(w.intervall, 6), () => braue(g, t, q)); }
  w = sp.get("goldtrank");
  if (w) { const q = w; faellig(t, "goldtrank", dt, zahl(w.intervall, 4), () => goldtrank(g, t, q)); }
  w = sp.get("schrumpfen");
  if (w) { const q = w; faellig(t, "schrumpfen", dt, zahl(w.intervall, 6), () => schrumpftrank(g, t, q)); }
  w = sp.get("ranke");
  if (w) { const q = w; faellig(t, "ranke", dt, zahl(w.intervall, 1.4), () => ranke(g, t, q)); }
  w = sp.get("waldgeist");
  if (w) { const q = w; faellig(t, "waldgeist", dt, zahl(w.intervall, 0.5), () => waldgeist(g, t, q)); }
  w = sp.get("melodie");
  if (w) { const q = w; faellig(t, "melodie", dt, zahl(w.intervall, 2.4), () => melodie(g, t, q)); }
}

// ---------- Zaubereraffe ----------

/** Feuerwand (oder eine andere Fläche mit eigenen Werten) vorn auf dem Weg. */
function wegzone(g: Game, t: Tower, w: W): boolean {
  const e = pickTargets(g, t, 1, nah)[0];
  if (!e) return false;
  const [x, y] = vorhalt(g, e, 0.7);
  legeZone(g, t, w, x, y);
  t.lastWaffe = g.tickCount; t.waffeNr = 0;
  return true;
}
/** Fläche mit eigenen Werten statt der Zonenwerte des Turms. */
export function legeZone(g: Game, t: Tower, w: W, x: number, y: number): void {
  const z = g.addZone({
    kind: zahl(w.optik, ZK.feuer), x, y, r: zahl(w.radius, 1), dur: zahl(w.dauer, 4), interval: zahl(w.takt, 0.4), damage: zahl(w.schaden, 1),
    art: (w.art as DamageType) ?? "hitze", owner: t.owner, tower: t.id, stats: null, hitAir: !!w.luft,
  });
  z.mehr = trefferVon(w);
}

/** Der Nekromant sammelt, was in seiner Nähe platzt. */
export function sammleSeelen(g: Game, e: Enemy): void {
  for (const t of g.towers) {
    const w = t.s.spezial.get("armee");
    if (w && t.seelen < zahl(w.vorrat, 400) && Math.hypot(e.x - t.x, e.y - t.y) <= t.range + 1) t.seelen++;
  }
}
/** Ein Geisterballon läuft den Weg zurück und rammt, was ihm entgegenkommt. */
function geist(g: Game, t: Tower, w: W): boolean {
  if (t.seelen < zahl(w.kosten, 2) || !g.enemies.length) return false;
  const pts = pathPointsInRange(g, t);
  if (!pts.length) return false;
  // Er startet so weit vorn wie möglich, aber auf dem Weg eines Ballons
  const wege = new Set(g.enemies.map((e) => e.path));
  let best: (typeof pts)[number] | null = null;
  for (const p of pts) if (wege.has(p.path) && (!best || p.rem < best.rem)) best = p;
  best ??= pts[pts.length - 1];
  t.seelen -= zahl(w.kosten, 2);
  const p = g.spawnProjectile(t, 0, PK.weg, best.x, best.y);
  p.look = schussOptik(t.def.id, t.levels, SCHUSS.himmel);
  p.weg = best.path; p.t = best.dist; p.speed = zahl(w.tempo, 3.2); p.life = zahl(w.weite, 14);
  p.damage = zahl(w.schaden, 2); p.pierce = zahl(w.durchschlag, 6) + t.buffPierce; p.radius = 0.4;
  p.art = "energie"; p.eigen = true; p.noStatus = true; p.crit = 0; p.teiltBei = 0; p.teiltWeg = 0; p.maxAge = 0;
  p.mehr = trefferVon(w);
  return true;
}
/** Bewegt einen Geisterballon rückwärts auf dem Weg. Gibt false zurück, wenn der Weg zu Ende ist. */
export function fliegeWeg(g: Game, p: Projectile, dt: number): boolean {
  const weg = g.map.pathById.get(p.weg), x0 = p.x, y0 = p.y;
  p.t -= p.speed * dt; p.life -= p.speed * dt;
  if (!weg || p.t <= 0 || p.life <= 0) return false;
  weg.sample(p.t, punkt);
  p.x = punkt[0]; p.y = punkt[1];
  if (dt > 0) { p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt; }
  return true;
}

// ---------- Ninja-Affe ----------

function kraehenfuesse(g: Game, t: Tower, w: W): boolean {
  if (!g.enemies.length) return false;
  const p = pickPathPoint(g, t, "verstreut", 0.4);
  if (!p) return false;
  const z = legeHaufen(g, t, p.x, p.y, p.path, p.dist, { naegel: zahl(w.naegel, 6), haltbar: zahl(w.haltbar, 25), frei: true });
  z.kind = ZK.haufen + HAUFEN.indexOf("grau"); z.damage = zahl(w.schaden, 1) + t.buffDamage;
  return true;
}

/** Haftbombe: klebt am stärksten Zeppelin und geht nach zwei Sekunden hoch. */
function klebebombe(g: Game, t: Tower, w: W): boolean {
  let e: Enemy | null = null;
  for (const o of g.enemies) if (o.alive && o.isBossLike && canTarget(g, t, o) && Math.hypot(o.x - t.x, o.y - t.y) <= t.range + 1.5 && (!e || o.totalHp > e.totalHp)) e = o;
  if (!e) return false;
  const id = e.id, dauer = zahl(w.nach, 2);
  t.aim = Math.atan2(e.y - t.y, e.x - t.x); t.lastWaffe = g.tickCount; t.waffeNr = 1;
  g.events.push({ k: "haftbombe", tower: t.id, id, x: e.x, y: e.y, dauer });
  g.schedule(dauer, () => {
    const z = g.enemyById(id), tt = g.towerById(t.id);
    if (!z?.alive || !tt || g.phase !== "kampf") return;
    const x = z.x, y = z.y;
    strike(g, z, zahl(w.schaden, 300), "explosion", srcFor(tt), { alles: true, area: true, noStatus: true });
    if (z.alive && z.id === id && w.betaeubt) applyStatus(g, z, "halt", { dauer: Number(w.betaeubt), bossDauer: Number(w.betaeubt) * 0.5, sperre: 4 }, srcFor(tt));
    explode(g, x, y, zahl(w.flaeche, 1.6), zahl(w.neben, 20), "explosion", srcFor(tt), null, true, true, { alles: true });
  });
  return true;
}

/** Sabotage: Zeppeline, die währenddessen erscheinen, haben weniger Hülle. */
export function sabotiert(g: Game, e: Enemy): void {
  let f = 0;
  for (const t of g.towers) { const w = t.stats.spezial.get("saboteur"); if (w && t.abilityT > 0) f = Math.max(f, zahl(w.anteil, 0.25)); }
  if (!f) return;
  const weg = Math.floor(e.hp * f);
  e.hp -= weg; e.totalHp -= weg;
}

// ---------- Alchemist ----------

/** Ein Trank auf einen anderen Affen: stärkt ihn für einige Schüsse. */
export interface Trank { rate: number; reichweite: number; schaden: number; boss: number; alles: boolean; schuesse: number; t: number; von: number }

function braue(g: Game, t: Tower, w: W): boolean {
  const lang = zahl(t.s.spezial.get("trankdauer")?.faktor, 1);
  if (!g.enemies.length) return false;
  let best: Tower | null = null;
  for (const o of g.towers) {
    if (o === t || o.isSupport || o.def.id === t.def.id || Math.hypot(o.x - t.x, o.y - t.y) > t.range) continue;
    if (o.trank && o.trank.schuesse > 0) continue;
    if (!best || o.invested > best.invested || (o.invested === best.invested && o.id < best.id)) best = o;
  }
  if (!best) return false;
  const id = best.id, T = 0.55;
  t.lastWaffe = g.tickCount; t.waffeNr = 1;
  g.events.push({ k: "trank", tower: t.id, id, x: best.x, y: best.y, dauer: T });
  g.schedule(T, () => {
    const o = g.towerById(id);
    if (!o) return;
    o.trank = { rate: zahl(w.rate, 0), reichweite: zahl(w.reichweite, 0), schaden: zahl(w.schaden, 0), boss: zahl(w.boss, 0), alles: !!w.alles, schuesse: w.dauerhaft ? 1e9 : zahl(w.schuesse, 12) * lang, t: w.dauerhaft ? 1e9 : zahl(w.dauer, 20) * lang, von: t.id };
    g.buffDirty = true;
  });
  return true;
}
/** Zählt Schüsse und Zeit eines Tranks herunter; ein Dauertrank endet, wenn sein Alchemist geht. */
export function stepTrank(g: Game, t: Tower, dt: number): void {
  const k = t.trank;
  if (!k) return;
  if (k.schuesse < 1e8) k.t -= dt;
  else if (!g.towerById(k.von)?.s.spezial.get("trank")?.dauerhaft) k.schuesse = 0;
  if (k.t <= 0 || k.schuesse <= 0) { t.trank = null; g.buffDirty = true; }
}

/** Goldtrank: Panzer (oder alle Ballons im Kreis) werden zu Gold und bringen Extra-Bananen. */
function goldtrank(g: Game, t: Tower, w: W): boolean {
  const e = pickTargets(g, t, 99, []).find((o) => !o.isBossLike && o.gold <= 0 && (!w.nurImmun || o.immun.length));
  if (!e) return false;
  const T = 0.6, [x, y] = vorhalt(g, e, T), id = e.id;
  wirf(g, t, { sorte: "waffe2", flaeche: zahl(w.flaeche, 0.5), schaden: 0, art: "saeure" }, x, y, T);
  t.lastWaffe = g.tickCount; t.waffeNr = 0;
  g.schedule(T, () => {
    const tt = g.towerById(t.id);
    if (!tt || g.phase !== "kampf") return;
    const da = w.nurImmun ? [g.enemyById(id)] : g.queryCircle(x, y, zahl(w.flaeche, 1), []);
    let n = 0;
    for (const z of da) {
      if (!z?.alive || z.isBossLike || z.gold > 0 || n >= zahl(w.anzahl, 1)) continue;
      n++;
      z.immun = []; z.gold = zahl(w.wert, 20);
      g.events.push({ k: "gold", id: z.id, x: z.x, y: z.y });
      if (w.zerstoert) strike(g, z, zahl(w.zerstoert, 20), "saeure", srcFor(tt), { alles: true, area: true, noStatus: true });
    }
  });
  return true;
}

/** Schrumpftrank: Alles außer Zeppelinen wird zu roten Ballons. */
function schrumpftrank(g: Game, t: Tower, w: W): boolean {
  const e = pickTargets(g, t, 1, nah)[0], rot = g.c.units.get("rot");
  if (!e || !rot) return false;
  const T = 0.6, [x, y] = vorhalt(g, e, T);
  wirf(g, t, { sorte: "waffe3", flaeche: zahl(w.flaeche, 2), schaden: 0, art: "saeure" }, x, y, T);
  t.lastWaffe = g.tickCount; t.waffeNr = 0;
  g.schedule(T, () => {
    if (g.phase !== "kampf") return;
    for (const z of g.queryCircle(x, y, zahl(w.flaeche, 2), []).slice(0, zahl(w.anzahl, 60))) {
      if (!z.alive || z.isBossLike || z.def.id === "rot" || z.portalT > 0) continue;
      const { id, path, dist, lat } = z, passed = z.passed.slice();
      z.reset(); z.id = id;
      const neu = g.makeEnemy(rot, [], path, dist, z);
      neu.lat = lat; neu.passed = passed;
      g.events.push({ k: "geschrumpft", id, unit: rot.id, x: neu.x, y: neu.y });
    }
  });
  return true;
}

/** Explosion einen Augenblick später: Der platzende Ballon darf sie nicht selbst noch einmal auslösen. */
function knall(g: Game, t: Tower, x: number, y: number, r: number, schaden: number, art: DamageType, nach = 0.05): void {
  g.schedule(nach, () => { const tt = g.towerById(t.id); if (tt && g.phase === "kampf") explode(g, x, y, r, schaden, art, srcFor(tt), null, true, true, { alles: true }); });
}
/** Was mit Säure überzogene Zeppeline und gefrorene Ballons beim Platzen anrichten. */
export function zauberPlatzen(g: Game, e: Enemy): void {
  if (e.acidStacks > 0 && e.acidTower && e.isBossLike) {
    const t = g.towerById(e.acidTower), w = t?.s.spezial.get("instabil");
    if (t && w) knall(g, t, e.x, e.y, zahl(w.flaeche, 2), zahl(w.schaden, 60), "explosion");
  }
  if (e.freezeT > 0 && e.frostTower) {
    const t = g.towerById(e.frostTower), w = t?.s.spezial.get("eisreste");
    if (t && w) {
      if (e.isBossLike) knall(g, t, e.x, e.y, zahl(w.berst, 2.2), zahl(w.berstSchaden, 200), "frost");
      else if (g.zones.length < 90 && g.rng.next() < zahl(w.chance, 0.5)) {
        const x = e.x, y = e.y, d = zahl(w.dauer, 2);
        legeZone(g, t, { optik: ZK.eis, art: "frost", schaden: 0, status: { langsam: { staerke: 0.5, dauer: 0.8 } }, takt: 0.3, ...w, dauer: d }, x, y);
        knall(g, t, x, y, zahl(w.radius, 0.7) + 0.2, zahl(w.knall, 3), "frost", d);
      }
    }
  }
}

// ---------- Druide ----------

/** Ranken packen einen Ballon nach dem anderen, zerdrücken ihn und lassen Dornen liegen. */
function ranke(g: Game, t: Tower, w: W): boolean {
  const da = pickTargets(g, t, 40, []).filter((e) => !e.isBossLike && !e.offGround && e.rootT <= 0 && e.haltT <= 0).slice(0, zahl(w.anzahl, 1));
  if (!da.length) return false;
  const d = zahl(w.dauer, 1);
  t.lastWaffe = g.tickCount; t.waffeNr = 2;
  for (const e of da) {
    const id = e.id;
    e.haltT = Math.max(e.haltT, d + 0.1);
    g.events.push({ k: "ranke", tower: t.id, id, x: e.x, y: e.y, dauer: d });
    g.schedule(d, () => {
      const z = g.enemyById(id), tt = g.towerById(t.id);
      if (!z?.alive || !tt || g.phase !== "kampf") return;
      const { x, y, path, dist } = z;
      strike(g, z, zahl(w.schaden, 60), "natur", srcFor(tt), { alles: true, area: true, noStatus: true });
      if (g.zones.length < 90) { const h = legeHaufen(g, tt, x, y, path, dist, { naegel: zahl(w.dornen, 6), haltbar: 14, frei: true }); h.kind = ZK.dornen; h.damage = zahl(w.dornSchaden, 1) + tt.buffDamage; }
    });
  }
  return true;
}

/** Waldgeist: Ranken auf dem ganzen Weg schaden allen Ballons am Boden, nahe am Druiden am stärksten. */
function waldgeist(g: Game, t: Tower, w: W): boolean {
  if (!g.enemies.length) return false;
  const src = srcFor(t);
  for (const e of g.enemies.slice()) {
    if (!e.alive || e.offGround || e.portalT > 0) continue;
    const d = Math.hypot(e.x - t.x, e.y - t.y);
    strike(g, e, zahl(w.schaden, 8) * (d <= t.range ? zahl(w.nah, 3) : 1), "natur", src, { alles: true, area: true, noStatus: true, boss: zahl(w.boss, 1) });
  }
  return true;
}

// ---------- Meeraffe ----------

/** Betörende Melodie: Ballons bremsen, treiben zurück, verlieren ihre Tarnung; brennender und ätzender Schaden wirkt sofort. */
function melodie(g: Game, t: Tower, w: W): boolean {
  const r = w.weit ? 99 : t.range, src = srcFor(t), da = (w.weit ? g.enemies.slice() : g.queryCircle(t.x, t.y, r, [])).filter((e) => e.alive && e.portalT <= 0);
  if (!da.length) return false;
  g.events.push({ k: "lied", tower: t.id, x: t.x, y: t.y, r: Math.min(r, 14) });
  t.lastWaffe = g.tickCount; t.waffeNr = 2;
  for (const e of da) {
    if (e.isBossLike && !w.luftschiffe) continue;
    const boss = e.isBossLike ? 0.35 : 1;
    reinige(g, e, { tarnung: true });
    applyStatus(g, e, "langsam", { staerke: zahl(w.bremse, 0.4) * boss, dauer: zahl(w.dauer, 1.6) }, src);
    if (!e.offGround) applyStatus(g, e, "zurueck", { weite: zahl(w.zug, 0.9) * boss, bossMax: 0.3 }, src);
    let dmg = zahl(w.schaden, 1);
    if (e.burnT > 0) dmg += e.burnDmg * zahl(w.zuendet, 3);
    if (e.acidStacks > 0) dmg += e.acidStacks * zahl(w.zuendet, 3);
    if (e.stickyDmg > 0 && e.stickyT > 0) dmg += e.stickyDmg * zahl(w.zuendet, 3);
    strike(g, e, dmg, "energie", src, { alles: true, area: true, noStatus: true });
  }
  return true;
}

/** Flutwelle: rollt von links nach rechts über die Karte, trifft alles, friert ein und spült zurück. */
export function welle(g: Game, t: Tower, w: W): void {
  const dauer = zahl(w.dauer, 1.8), n = 16, art = (w.art as DamageType) ?? "frost";
  g.events.push({ k: "welle", tower: t.id, dauer });
  for (let i = 0; i < n; i++) g.schedule(((i + 0.5) / n) * dauer, () => {
    const tt = g.towerById(t.id);
    if (!tt || g.phase !== "kampf") return;
    for (const e of g.enemies.slice()) if (e.alive && e.portalT <= 0 && e.x >= i * (32 / n) - (i ? 0 : 9) && e.x < (i + 1) * (32 / n) + (i === n - 1 ? 9 : 0)) {
      strike(g, e, zahl(w.schaden, 50), art, srcFor(tt), { ...trefferVon(w), area: true, cap: e.isBossLike && w.anteil ? Math.max(1, Math.floor(e.hpMax * Number(w.anteil))) : undefined });
    }
  });
}

/** Tentakel greifen die nächsten Ballons: `griff` ist eine Nahwaffe ohne Geschoss. */
export function griff(g: Game, t: Tower, w: W, ziele: Enemy[]): void {
  const pts: number[] = [], src = srcFor(t);
  for (const e of ziele) { pts.push(e.x, e.y); strike(g, e, zahl(w.schaden, 3), (w.art as DamageType) ?? "wucht", src, { ...trefferVon(w), area: true }); }
  g.events.push({ k: "griff", tower: t.id, pts });
}

// ---------- Himmelswächter ----------

/** Pfeil-Kombo: Jeder Treffer kurz nach dem vorigen führt die Kombo weiter; drei Stufen, dann von vorn. */
export function komboTreffer(g: Game, p: Projectile, e: Enemy): void {
  const t = g.towerById(p.tower), w = p.stats?.spezial.get("kombo");
  if (!t || !w || p.hits.length > 1) return;
  t.kombo = t.komboT > 0 ? (t.kombo % 3) + 1 : 1;
  t.komboT = 2.5;
  const x = e.x, y = e.y, src = srcFor(t), k = t.kombo, r = zahl(w.radius, 1.8), dmg = zahl(w.schaden, 3), weg = p.hits[0];
  g.events.push({ k: "kombo", tower: t.id, art: String(w.art), stufe: k, x, y });
  const rund = (n: number, extra: W): void => { const ab = g.rng.next() * 7; for (let i = 0; i < n; i++) schiesse(g, t, { sorte: "splitter", tempo: 13, weite: 3, art: "stich", schaden: dmg, durchschlag: 2, ...extra }, ab + (i / n) * Math.PI * 2, { x, y }).hits.push(weg); };
  const alle = (f: (o: Enemy) => void): void => { for (const o of g.queryCircle(x, y, r, [])) if (o.alive) f(o); };
  switch (w.art) {
    case "wind":
      if (k === 1) { if (e.alive) applyStatus(g, e, "zurueck", { weite: zahl(w.weite, 1.2), bossMax: 0.25 }, src); }
      else if (k === 2) rund(zahl(w.pfeile, 4), {});
      else alle((o) => { if (!o.isBossLike) applyStatus(g, o, "zurueck", { weite: zahl(w.weite, 1.2) * 1.6 }, src); });
      break;
    case "blitz":
      if (k === 1) { if (e.alive) applyStatus(g, e, "mark", { dauer: 3, plus: zahl(w.ladung, 1) }, src); }
      else if (k === 2) kette(g, t, x, y, zahl(w.spruenge, 5), dmg, weg);
      else { if (e.alive) { applyStatus(g, e, "halt", { dauer: zahl(w.betaeubt, 1), bossDauer: zahl(w.bossBetaeubt, 0), sperre: 3 }, src); strike(g, e, dmg * zahl(w.wucht, 5), "energie", src, { alles: true, noStatus: true, area: true }); } }
      break;
    case "eis":
      if (k === 1) { if (e.alive) applyStatus(g, e, "langsam", { staerke: 0.5, dauer: 2 }, src); }
      else if (k === 2) alle((o) => applyStatus(g, o, "langsam", { staerke: 0.5, dauer: 2 }, src));
      else { if (e.alive) applyStatus(g, e, "frost", { dauer: zahl(w.frost, 1.4), bossDauer: zahl(w.bossFrost, 0), alles: 1 }, src); rund(zahl(w.pfeile, 6), { art: "frost", alles: true, status: { frost: { dauer: zahl(w.frost, 1.4), bossDauer: zahl(w.bossFrost, 0), alles: 1 } as StatusParams } }); }
  }
}
/** Kettenblitz von einem Punkt aus. */
function kette(g: Game, t: Tower, x: number, y: number, n: number, schaden: number, schon: number): void {
  const pts = [x, y], da = new Set([schon]), src = srcFor(t);
  for (let i = 0; i < n; i++) {
    let best: Enemy | null = null, bd = 2.8;
    for (const o of g.queryCircle(x, y, bd, nah)) { const d = Math.hypot(o.x - x, o.y - y); if (o.alive && !da.has(o.id) && d < bd) { bd = d; best = o; } }
    if (!best) break;
    da.add(best.id); x = best.x; y = best.y; pts.push(x, y);
    strike(g, best, schaden, "energie", src, { alles: true, noStatus: true, area: true });
  }
  if (pts.length > 2) g.events.push({ k: "zap", tower: t.id, art: "energie", pts });
}

// ---------- Kugelblitz und wachsende Geschosse ----------

/** Kugelblitz: schlägt im Vorbeifliegen immer wieder auf Ballons in der Nähe. */
export function stepPuls(g: Game, p: Projectile, dt: number): void {
  const w = p.puls!;
  p.pulsT -= dt;
  if (p.pulsT > 0 || g.phase !== "kampf") return;
  p.pulsT = zahl(w.takt, 0.35);
  const t = g.towerById(p.tower);
  if (!t) return;
  const pts: number[] = [];
  let n = zahl(w.ziele, 4);
  for (const e of g.queryCircle(p.x, p.y, zahl(w.umkreis, 1.7), [])) {
    if (n <= 0) break;
    if (!e.alive || (e.flying && !p.hitAir)) continue;
    n--; pts.push(p.x, p.y, e.x, e.y);
    strike(g, e, zahl(w.funke, 4), "energie", srcFor(t), { ...trefferVon(w), area: true });
  }
  if (pts.length) g.events.push({ k: "arcs", tower: t.id, art: "energie", pts });
}

// ---------- Schaden nach Lage ----------

/** Faktor auf den Schaden: Entfernung des Ziels, Menge der Ballons auf der Karte, Zahl der Gefrorenen. */
export function lageSchaden(g: Game, t: Tower, e: Enemy): number {
  const w = t.s.spezial.get("lageschaden");
  if (!w) return 1;
  let f = 1;
  if (w.fern) f += Number(w.fern) * Math.min(1, Math.hypot(e.x - t.x, e.y - t.y) / Math.max(1, Math.min(14, t.range)));
  if (w.viele) { let hp = 0; for (const o of g.enemies) hp += o.totalHp; f += Number(w.viele) * Math.min(1, hp / zahl(w.voll, 3000)); }
  if (w.gefroren) { let n = 0; for (const o of g.enemies) if (o.freezeT > 0) n++; f += Number(w.gefroren) * Math.min(1, n / 25); }
  return f;
}

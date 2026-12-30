// Biestzähmer: Fische, Echsen und Greifvögel. Jedes Tier hat ein eigenes Leben: lauern, springen, festhalten, zurückkehren.
// Pfad A hat einen Tümpel am Weg, Pfad B läuft neben dem Zähmer, Pfad C kreist über ihm. Alle Zahlen kommen aus den Daten.
import { rufe } from "./begleiter";
import { applyStatus, strike } from "./combat";
import { ZK, type Begleiter, type Enemy, type Tower } from "./entities";
import type { Game } from "./game";
import { placeOnPath } from "./enemyAI";
import { canTarget, pickTargets, srcFor } from "./towerAI";
import { standardZiel } from "./militaer";
import { feuere, vorhalt } from "./waffen";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
export const TIERE = ["tierA", "tierB", "tierC"] as const;
/** Zustände eines Tiers; im Zustandsbild stecken sie in den Hundertern seiner Nummer. */
export const TIER = { lauert: 0, springt: 1, haelt: 2, kehrt: 3 } as const;

/** Platz, an dem ein Tier wartet. */
function heim(g: Game, t: Tower, b: Begleiter): void {
  if (b.quelle === "tierA") {
    // Tümpel am Wegrand, auf der Seite des Zähmers
    const [x, y] = standardZiel(g, t), d = Math.hypot(t.x - x, t.y - y) || 1, r = Math.min(0.95, Math.max(0, d - t.r - 0.2));
    b.heimX = x + ((t.x - x) / d) * r; b.heimY = y + ((t.y - y) / d) * r;
  } else if (b.quelle === "tierB") { b.heimX = t.x + 1.2; b.heimY = t.y + 0.3; }
  else { b.heimX = t.x; b.heimY = t.y - 0.6; }
}

/** Darf dieses Tier diesen Ballon packen? */
function packbar(g: Game, t: Tower, e: Enemy, w: W): boolean {
  if (!canTarget(g, t, e) || e.sog) return false;
  if (e.def.kind === "boss") return false;
  return e.isBossLike ? !!w.luftschiff && !e.def.stur : !e.def.sonder;
}

function sucheBeute(g: Game, t: Tower, b: Begleiter, w: W): Enemy | null {
  const fisch = b.quelle === "tierA", x = fisch ? b.heimX : t.x, y = fisch ? b.heimY : t.y;
  const da = pickTargets(g, t, 12, [], fisch ? zahl(w.jagd, 1.8) : t.range, x, y).filter((e) => packbar(g, t, e, w));
  // Zwei Tiere eines Zähmers jagen nicht denselben Ballon
  const weg = new Set(t.begleiter.filter((o) => o !== b).flatMap((o) => o.beute));
  return da.find((e) => !weg.has(e.id)) ?? da[0] ?? null;
}

const biss = (g: Game, t: Tower, e: Enemy, w: W, schaden: number): void => {
  const betaeubt = e.haltT > 0 || e.freezeT > 0 ? zahl(w.betaeubt, 1) : 1, boss = e.isBossLike ? zahl(w.boss, 1) : 1;
  strike(g, e, schaden * betaeubt * boss, "stich", srcFor(t), { alles: !!w.alles, area: true, noStatus: true });
};

/** Zubeißen: trifft die Beute und ihre Nachbarn; starke Tiere halten fest und schleppen zurück. */
function zuschlagen(g: Game, t: Tower, b: Begleiter, w: W, e: Enemy): void {
  const r = zahl(w.flaeche, 0.7), n = zahl(w.anzahl, 1), da = [e, ...g.queryCircle(e.x, e.y, r, []).filter((o) => o !== e && packbar(g, t, o, w))].slice(0, n), schaden = zahl(w.schaden, 2) + t.buffDamage;
  b.schuss = g.tickCount;
  g.events.push({ k: "biss", tower: t.id, id: b.id, art: b.art, x: e.x, y: e.y });
  if (w.stampfen) stampfe(g, t, b, w.stampfen as W);
  const halten = zahl(w.halten, 0), fest: number[] = [];
  for (const z of da) {
    biss(g, t, z, w, schaden);
    if (halten > 0 && z.alive && z.def.kind !== "boss" && z.pushCd <= 0) fest.push(z.id);
  }
  b.beute = fest;
  b.zustand = fest.length ? TIER.haelt : TIER.kehrt;
  b.zeit = halten;
}

/** Stampfen: betäubt Ballons ringsum. */
function stampfe(g: Game, t: Tower, b: Begleiter, w: W): void {
  if ((b.cd[1] ?? 0) > 0) return;
  b.cd[1] = zahl(w.intervall, 5);
  const r = zahl(w.radius, 2);
  g.events.push({ k: "stampfen", tower: t.id, x: b.x, y: b.y, r });
  for (const e of r > 20 ? g.enemies.slice() : g.queryCircle(b.x, b.y, r, [])) {
    if (!e.alive || e.offGround || e.portalT > 0) continue;
    if (w.schaden) biss(g, t, e, { alles: true }, Number(w.schaden));
    if (e.alive) applyStatus(g, e, "halt", { dauer: zahl(w.dauer, 1), bossDauer: zahl(w.boss, 0), sperre: 1 }, srcFor(t));
  }
}

/** Beute im Maul: Schaden über Zeit, dazu geht es den Weg zurück (oder in die Tiefe). */
function schleppe(g: Game, t: Tower, b: Begleiter, w: W, dt: number): void {
  const dauer = Math.max(0.2, zahl(w.halten, 1)), vor = Math.floor((b.zeit / dauer) * 3);
  b.zeit -= dt;
  let erste: Enemy | null = null;
  for (const id of b.beute) {
    const e = g.enemyById(id);
    if (!e) continue;
    erste ??= e;
    e.haltT = Math.max(e.haltT, 0.1);
    const zug = (zahl(w.zieht, 0) * (e.isBossLike ? 0.35 : 1) * dt) / dauer;
    if (zug > 0 && e.dist > 0) { e.dist = Math.max(0, e.dist - zug); placeOnPath(g, e); }
  }
  if (erste) { b.x = erste.x; b.y = erste.y; b.w = erste.dir + Math.PI; }
  // Dreimal nachbeißen, solange er festhält
  if (Math.floor((Math.max(0, b.zeit) / dauer) * 3) < vor) for (const id of b.beute) { const e = g.enemyById(id); if (e) biss(g, t, e, w, zahl(w.nachbiss, zahl(w.schaden, 2) / 2)); }
  if (b.zeit > 0 && erste) return;
  const sp = g.c.balance.bewegungsSperre;
  for (const id of b.beute) { const e = g.enemyById(id); if (e) e.pushCd = Math.max(e.pushCd, e.isBossLike ? sp.rueckstossBoss * 2 : 3); }
  b.beute = []; b.zustand = TIER.kehrt;
}

function geh(b: Begleiter, x: number, y: number, tempo: number, dt: number): number {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), s = Math.min(d, tempo * dt);
  if (d > 1e-6) { b.x += (dx / d) * s; b.y += (dy / d) * s; }
  if (Math.abs(dx) > 0.03) b.w = Math.atan2(dy, dx);
  return d - s;
}

function lebe(g: Game, t: Tower, b: Begleiter, w: W, dt: number, ruhe: boolean): void {
  const fisch = b.quelle === "tierA", vogel = b.quelle === "tierC", tempo = zahl(w.lauf, 7);
  for (let i = 0; i < 2; i++) if ((b.cd[i] ?? 0) > 0) b.cd[i] -= dt;
  if (b.zustand === TIER.lauert) {
    b.u += dt;
    if (vogel) {
      const r = 1.5 + (b.art % 10) * 0.12, u = b.u * (tempo / 7);
      b.x = b.heimX + Math.cos(u) * r; b.y = b.heimY + Math.sin(u) * r * 0.6; b.w = Math.cos(u + Math.PI / 2) < 0 ? Math.PI : 0;
    } else if (!fisch) {
      // Die Echse läuft neben dem Zähmer auf und ab
      const x = b.heimX + Math.sin(b.u * 0.7) * 0.4;
      b.w = Math.cos(b.u * 0.7) < 0 ? Math.PI : 0; b.x = x; b.y = b.heimY;
    }
    if (ruhe || (b.cd[0] ?? 0) > 0) return;
    const e = sucheBeute(g, t, b, w);
    if (!e) return;
    b.beute = [e.id]; b.zustand = TIER.springt; b.zeit = 0;
    b.cd[0] = zahl(w.intervall, 1.5) / (t.buffRate * t.debuffRate);
  }
  if (b.zustand === TIER.springt) {
    const e = g.enemyById(b.beute[0]);
    b.zeit += dt;
    if (!e || ruhe || b.zeit > 2.5 || !packbar(g, t, e, w)) { b.beute = []; b.zustand = TIER.kehrt; return; }
    const [x, y] = vorhalt(g, e, Math.min(0.5, Math.hypot(e.x - b.x, e.y - b.y) / tempo));
    if (geh(b, x, y, tempo * 1.6, dt) < 0.25 + e.def.radius * 0.5) zuschlagen(g, t, b, w, e);
    return;
  }
  if (b.zustand === TIER.haelt) { schleppe(g, t, b, w, dt); return; }
  if (b.zustand === TIER.kehrt && geh(b, b.heimX, b.heimY, tempo * (fisch ? 1.6 : 1), dt) < (vogel ? 1.5 : 0.05)) {
    b.zustand = TIER.lauert;
    b.u = vogel ? Math.atan2((b.y - b.heimY) / 0.6, b.x - b.heimX) / (tempo / 7) : 0;
  }
}

/** Tiere eines Zähmers: Bestand, Tümpel, Jagd. `ruhe`: Bauphase oder der Zähmer ist betäubt. */
export function stepTiere(g: Game, t: Tower, dt: number, ruhe: boolean): void {
  for (const k of TIERE) {
    const w = t.s.spezial.get(k);
    let b = t.begleiter.find((o) => o.quelle === k);
    if (!w) { if (b) t.begleiter = t.begleiter.filter((o) => o !== b); continue; }
    if (!b) { b = rufe(g, t, k, w, 0, 0); heim(g, t, b); if (k !== "tierC") { b.x = b.heimX; b.y = b.heimY; } }
    b.daten = w; b.art = zahl(w.nr, 21);
    if (k === "tierB") b.heimX = t.x + 1 + (b.art % 10) * 0.16; // große Echsen brauchen mehr Platz
    if (k === "tierA") {
      const id = b.zone;
      if (!g.zones.some((z) => z.alive && z.id === id)) b.zone = g.addZone({ kind: ZK.tuempel, x: b.heimX, y: b.heimY, r: 0.5 + (b.art % 10) * 0.06, dur: 1e6, damage: 0, owner: t.owner, tower: t.id }).id;
    }
    lebe(g, t, b, w, dt, ruhe);
    const laser = k === "tierA" && !ruhe ? t.s.spezial.get("hailaser") : undefined;
    if (laser && (t.uhren.hai = (t.uhren.hai ?? 0.4) - dt) <= 0) t.uhren.hai = feuere(g, t, laser, { x: b.x, y: b.y }) ? zahl(laser.intervall, 1) / (t.buffRate * t.debuffRate) : 0.15;
  }
}

/** Der gewaltige Biss: das stärkste Ziel in Reichweite (oder auf der ganzen Karte), dazu Stampfen. */
export function riesenbiss(g: Game, t: Tower, w: W): void {
  const b = t.begleiter.find((o) => o.quelle === "tierB");
  if (!b) return;
  const da = (w.weit ? g.enemies.slice() : g.queryCircle(t.x, t.y, t.range, [])).filter((e) => e.alive && e.portalT <= 0).sort((p, q) => q.totalHp - p.totalHp || p.id - q.id);
  const e = da[0];
  b.cd[1] = 0;
  if (e) {
    b.x = e.x; b.y = e.y; b.beute = []; b.zustand = TIER.kehrt; b.schuss = g.tickCount;
    g.events.push({ k: "biss", tower: t.id, id: b.id, art: b.art, x: e.x, y: e.y });
    strike(g, e, zahl(w.schaden, 500), "stich", srcFor(t), { alles: true, area: true, noStatus: true, cap: e.def.kind === "boss" ? Math.max(1, Math.floor(e.hpMax * zahl(w.boss, 0.1))) : undefined });
  }
  if (w.stampfen) stampfe(g, t, b, w.stampfen as W);
}

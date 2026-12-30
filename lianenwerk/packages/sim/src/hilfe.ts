// Unterstützung: Affendorf (Rabatt, Gratis-Stufen, Großstadt, Monkeyopolis) und Affenpionier (Wachkanonen, Schaum, Fallen, Übertakten).
import { geldFaktor } from "./balance";
import { rufe } from "./begleiter";
import { strike } from "./combat";
import { ZK, type Begleiter, type Enemy, type Tower, type Zone } from "./entities";
import type { Game } from "./game";
import { FIELD_H, FIELD_W, HEART_RADIUS, PATH_HALF_WIDTH } from "./map";
import { explode } from "./projectiles";
import { pickPathPoint, pickTargets, shotEvent, srcFor } from "./towerAI";
import { feuere, vorhalt } from "./waffen";
import { legeZone } from "./zauber";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));

// ---------- Affendorf ----------

/** Wirkradius eines Dorfs; übertaktet reicht es weiter. */
export const dorfRadius = (t: Tower): number => t.s.auraRadius * (t.taktT > 0 ? 1.25 : 1);

/** Rabatt an einer Stelle: der beste zählt, dazu jeder Affen-Handel (höchstens so viele, wie sich stapeln lassen). */
export interface Rabatt { w: Record<string, unknown>; x: number; y: number; r: number }
export function rabattVon(dorfer: readonly Rabatt[], x: number, y: number, stufe: number): number {
  let anteil = 0, mehr = 0, n = 0, max = 0;
  for (const { w, x: dx, y: dy, r } of dorfer) {
    if (stufe > zahl(w.bis, 3) || Math.hypot(dx - x, dy - y) > r) continue;
    anteil = Math.max(anteil, zahl(w.anteil, 0.1));
    if (w.mehr) { n++; mehr = Math.max(mehr, Number(w.mehr)); max = Math.max(max, zahl(w.stapel, 1)); }
  }
  return anteil + mehr * Math.min(n, max);
}
export function rabattAn(g: Game, x: number, y: number, stufe: number): number {
  const d: Rabatt[] = [];
  for (const t of g.towers) { const w = t.stats.spezial.get("rabatt"); if (w) d.push({ w, x: t.x, y: t.y, r: dorfRadius(t) }); }
  return d.length ? rabattVon(d, x, y, stufe) : 0;
}

/** Monkeyopolis: eigene Plantagen im Umkreis gehen in ihr auf. */
export const plantagenFuer = (g: Game, t: Tower): Tower[] => g.towers.filter((o) => o.farm && o.owner === t.owner && Math.hypot(o.x - t.x, o.y - t.y) <= dorfRadius(t));

/** Rundenbeginn: Eine Großstadt spendiert einen Wurfpfeilaffen, solange ihr Vorrat nicht voll ist. */
export function dorfRundenstart(g: Game): void {
  for (const p of g.players) {
    let vorrat = 0;
    for (const t of g.towers) if (t.owner === p.id) vorrat += zahl(t.stats.spezial.get("grossstadt")?.vorrat, 0);
    if (vorrat > (p.gutscheine ?? 0)) p.gutscheine = (p.gutscheine ?? 0) + 1;
  }
}

/** Rundenende: Monkeyopolis zahlt einen festen Betrag und einen Anteil vom Wert der Plantagen, die in ihr stecken. */
export function dorfRundenende(g: Game): void {
  for (const t of g.towers) {
    const w = t.stats.spezial.get("metropole");
    if (!w) continue;
    const n = Math.round((zahl(w.grund, 300) + zahl(w.anteil, 0.1) * t.metropole) * geldFaktor(g.mode));
    g.pay(t.owner, n, t);
    if (n) g.events.push({ k: "geld", tower: t.id, x: t.x, y: t.y, n });
  }
}

/** Mega-Ballista: Das Dorf schießt selbst. */
export function stepDorf(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("ballista");
  if (!w || g.phase !== "kampf") return;
  t.waffenT[0] -= dt;
  if (t.waffenT[0] > 0) return;
  const e = pickTargets(g, t, 1, [], zahl(w.reichweite, 8))[0];
  if (!e || !feuere(g, t, w)) { t.waffenT[0] = 0; return; }
  const [x, y] = vorhalt(g, e, Math.hypot(e.x - t.x, e.y - t.y) / zahl(w.tempo, 16));
  t.waffenT[0] = zahl(w.intervall, 1.2) / (t.buffRate * t.debuffRate);
  shotEvent(g, t, Math.atan2(y - t.y, x - t.x));
}

// ---------- Affenpionier ----------

/** Alles, was der Pionier neben dem Nageln tut (nur im Kampf). */
export function stepPionier(g: Game, t: Tower, dt: number): void {
  const sp = t.s.spezial;
  if (sp.has("wache")) stepWache(g, t, sp.get("wache")!, dt);
  if (sp.has("schaum")) stepSchaum(g, t, sp.get("schaum")!, dt);
  if (sp.has("falle")) stepFalle(g, t, sp.get("falle")!, dt);
}

const uhr = (t: Tower, name: string, dt: number, start: number): boolean => (t.uhren[name] = (t.uhren[name] ?? start) - dt) <= 0;

/** Freier Platz für eine Wachkanone: in Reichweite, neben dem Weg, nicht auf Türmen oder anderen Kanonen. */
function wachplatz(g: Game, t: Tower): [number, number] {
  const m = g.map, da = g.towers.flatMap((o) => o.begleiter.filter((b) => b.quelle === "wache"));
  for (let i = 0; i < 16; i++) {
    const a = g.rng.next() * Math.PI * 2, r = 0.95 + g.rng.next() * Math.max(0.4, t.range * 0.75 - 0.95), x = t.x + Math.cos(a) * r, y = t.y + Math.sin(a) * r;
    if (x < 0.6 || y < 0.8 || x > FIELD_W - 0.6 || y > FIELD_H - 0.6 || m.pathDistance(x, y) < PATH_HALF_WIDTH + 0.3 || m.isWater(x, y) || m.isBlocked(x, y)) continue;
    if (Math.hypot(x - m.def.herzbaum[0], y - m.def.herzbaum[1]) < HEART_RADIUS || da.some((b) => Math.hypot(b.x - x, b.y - y) < 0.75)) continue;
    if (g.towers.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 0.25) || m.def.hindernisse.some((o) => !g.removed.has(o.id) && Math.hypot(o.position[0] - x, o.position[1] - y) < o.radius + 0.2)) continue;
    return [x, y];
  }
  const s = t.wachNr % 2 ? 1 : -1;
  return [t.x + s * 0.8, t.y + 0.35];
}

function stepWache(g: Game, t: Tower, w: W, dt: number): void {
  if (!uhr(t, "wache", dt, 1) || !g.enemies.length) return;
  t.uhren.wache = zahl(w.intervall, 9) / (t.buffRate * t.debuffRate);
  const typen = w.typen as W[], typ = typen[t.wachNr % typen.length], [x, y] = wachplatz(g, t);
  const b = rufe(g, t, "wache", typ, t.wachNr++, zahl(w.dauer, 20), x, y);
  b.w = Math.atan2(y - t.y, x - t.x);
  g.events.push({ k: "wache", tower: t.id, id: b.id, x, y });
}

/** Ende eines Begleiters: Instabile Kanonen gehen mit einem Knall hoch. */
export function begleiterEnde(g: Game, t: Tower, b: Begleiter): void {
  const w = b.daten?.ende as W | undefined;
  if (w && g.phase === "kampf") explode(g, b.x, b.y, zahl(w.radius, 1.5), zahl(w.schaden, 20), "explosion", srcFor(t), null, true, true, { alles: true });
}

/** Reinigungsschaum auf dem Weg: Wer hindurchläuft, verliert Tarnung, Nachwuchs und Schutz. */
function stepSchaum(g: Game, t: Tower, w: W, dt: number): void {
  if (!uhr(t, "schaum", dt, 0.6) || !g.enemies.length) return;
  const e = pickTargets(g, t, 1, [])[0], pt = e ? null : pickPathPoint(g, t, "vorn", 0.8);
  if (!e && !pt) { t.uhren.schaum = 0.5; return; }
  t.uhren.schaum = zahl(w.intervall, 4) / (t.buffRate * t.debuffRate);
  const [x, y] = e ? vorhalt(g, e, 0.8) : [pt!.x, pt!.y];
  legeZone(g, t, { optik: ZK.schaum, art: "natur", ...w }, x, y);
  g.events.push({ k: "schaum", tower: t.id, x, y });
}

/** Ballonfalle: verschluckt, was hineinpasst, und bringt voll Extra-Bananen. */
function stepFalle(g: Game, t: Tower, w: W, dt: number): void {
  let z = t.falle ? g.zones.find((o) => o.alive && o.id === t.falle) : undefined;
  if (!z) {
    if (!uhr(t, "falle", dt, 1)) return;
    const pt = pickPathPoint(g, t, "nah", 1);
    if (!pt) { t.uhren.falle = 1; return; }
    z = g.addZone({ kind: ZK.falle, x: pt.x, y: pt.y, r: zahl(w.radius, 0.6), dur: 9999, damage: 0, art: "stich", owner: t.owner, tower: t.id });
    z.naegel = z.naegelMax = zahl(w.fasst, 100); z.armed = 0.5;
    t.falle = z.id;
    g.events.push({ k: "wache", tower: t.id, id: 0, x: pt.x, y: pt.y });
  }
  if (z.armed > 0) { z.armed -= dt; return; }
  for (const e of g.queryCircle(z.x, z.y, z.r, []).slice()) if (passt(e, w, z)) schnapp(g, t, z, e);
  if (z.naegel > z.naegelMax * 0.06) return;
  z.alive = false; t.falle = 0;
  t.uhren.falle = zahl(w.intervall, 3) / (t.buffRate * t.debuffRate);
  const n = Math.round(zahl(w.geld, 20) * geldFaktor(g.mode));
  g.pay(t.owner, n, t);
  if (n) g.events.push({ k: "geld", tower: t.id, x: z.x, y: z.y, n });
}
const passt = (e: Enemy, w: W, z: Zone): boolean => e.alive && !e.offGround && e.portalT <= 0 && !e.sog && e.def.kind !== "boss" && (!e.isBossLike || !!w.luftschiff) && (e.totalHp <= z.naegel || e.totalHp > z.naegelMax);
function schnapp(g: Game, t: Tower, z: Zone, e: Enemy): void {
  g.events.push({ k: "schnapp", tower: t.id, id: e.id, x: z.x, y: z.y });
  // Zu groß für die Falle: Sie reißt ihm nur ab, was sie fassen kann
  const n = Math.min(e.totalHp, z.naegel);
  z.naegel -= n;
  strike(g, e, n === e.totalHp ? n * 40 : n, "stich", srcFor(t), { alles: true, area: true, noStatus: true });
}

// ---------- Übertakten ----------

/** Der Turm, der an dieser Stelle steht (für Fähigkeiten, die einem anderen Turm gelten). */
export function turmBei(g: Game, x: number, y: number): Tower | null {
  let best: Tower | null = null, bd = Infinity;
  for (const t of g.towers) { const d = Math.hypot(t.x - x, t.y - y) - t.r; if (d < 0.35 && d < bd) { bd = d; best = t; } }
  return best;
}

export function uebertakte(g: Game, t: Tower, o: Tower, w: W): void {
  // Je teurer der Turm ausgebaut ist, desto kürzer hält es
  o.taktF = zahl(w.faktor, 1.6);
  o.taktT = Math.max(o.taktT, zahl(w.dauer, 45) - zahl(w.jeStufe, 5) * Math.max(o.levels.A, o.levels.B, o.levels.C));
  if (w.bleibt) o.ultra = Math.min(10, o.ultra + 1);
  g.buffDirty = true;
  g.markTowersChanged();
  g.events.push({ k: "takt", tower: t.id, id: o.id, x: o.x, y: o.y, dauer: o.taktT });
}
export function stepTakt(g: Game, t: Tower, dt: number): void {
  if (t.taktT <= 0) return;
  t.taktT = Math.max(0, t.taktT - dt);
  if (t.taktT === 0) { t.taktF = 1; t.uhren.wendig = 0; g.buffDirty = true; g.markTowersChanged(); }
}
/** Bleibender Schub je Übertakten. */
export const ULTRA_JE = 0.04;

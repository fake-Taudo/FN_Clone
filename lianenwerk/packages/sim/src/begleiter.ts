// Begleiter: alles, was zu einem Turm gehört, aber an einem anderen Ort ist – Flugzeuge, Hubschrauber, abgesetzte Affen.
// Jeder Begleiter hat eine Flugart und eigene Waffen; Zahlen, Aussehen und Dauer kommen aus den Daten (spezial).
import { applyStatus, strike } from "./combat";
import { Begleiter, PK, type Enemy, type TargetMode, type Tower } from "./entities";
import type { Game } from "./game";
import { FIELD_H, FIELD_W } from "./map";
import { canTarget, pickTargets, shotEvent, srcFor, volleyMult } from "./towerAI";
import { begleiterEnde } from "./hilfe";
import { stepTiere, TIERE } from "./tiere";
import { beiSchuss, feuere, vorhalt } from "./waffen";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
/** Wofür die Nummer im Zustandsbild steht: 1 Drohne, 2 der Turm selbst in der Luft, 3 Trägerflugzeug, 4 Comanche, 5 Marine-Affe. */
export const BEGLEITER_SCHLUESSEL = ["begleiter", "begleiter2"] as const;
export const FLUGARTEN: TargetMode[] = ["kreis", "acht", "mitte", "verfolgen", "manuell"];

// ---------- Flugbahnen ----------

/** Punkt einer festen Bahn bei Phase u und die Länge der Bahn je Phaseneinheit. */
function bahnpunkt(t: Tower, art: string, r: number, u: number): [number, number, number] {
  if (art === "acht") return [t.x + Math.cos(u) * r * 1.75, t.y + Math.sin(2 * u) * r * 0.8, Math.hypot(Math.sin(u) * r * 1.75, Math.cos(2 * u) * r * 1.6)];
  if (art === "mitte") return [FIELD_W / 2 + Math.cos(u) * 9.5, FIELD_H / 2 + Math.sin(u) * 5.2, Math.hypot(Math.sin(u) * 9.5, Math.cos(u) * 5.2)];
  return [t.x + Math.cos(u) * r, t.y + Math.sin(u) * r, r];
}

/** Fliegt auf einer Bahn (Flugzeug): steter Vortrieb, die Nase zeigt in Flugrichtung. */
function fliegeBahn(t: Tower, b: Begleiter, art: string, r: number, tempo: number, dt: number): void {
  const [, , l0] = bahnpunkt(t, art, r, b.u);
  b.u += (tempo * dt) / Math.max(0.5, l0);
  const [x, y] = bahnpunkt(t, art, r, b.u), dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), step = tempo * 1.7 * dt;
  if (d < 1e-6) return;
  const k = Math.min(1, step / d);
  b.x += dx * k; b.y += dy * k;
  b.w = Math.atan2(dy, dx);
}

/** Schwebt zu einem Punkt (Hubschrauber): beschleunigt weich und bremst rechtzeitig. */
function schwebe(b: Begleiter, x: number, y: number, tempo: number, dt: number): void {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), v = Math.min(tempo, d * 3.2);
  const wx = d > 1e-6 ? (dx / d) * v : 0, wy = d > 1e-6 ? (dy / d) * v : 0, k = Math.min(1, dt * 5);
  b.vx += (wx - b.vx) * k; b.vy += (wy - b.vy) * k;
  b.x += b.vx * dt; b.y += b.vy * dt;
}

/** Das Ziel, dem ein Verfolger nachfliegt: vorne auf dem Weg, jeder weitere Verfolger ein Stück dahinter. */
function beute(g: Game, t: Tower, nr: number): Enemy | null {
  const da = pickTargets(g, t, nr + 1, [], 99, t.x, t.y);
  return da[Math.min(nr, da.length - 1)] ?? null;
}

/** Alle Tempo-Zusätze malgenommen (Verfolgung, größere Jets …). */
const flugtempo = (t: Tower): number => Object.values(t.s.spezial.get("flugtempo") ?? {}).reduce<number>((a, f) => a * Number(f), 1);

function bewege(g: Game, t: Tower, b: Begleiter, w: W, art: string, dt: number): void {
  const tempo = zahl(w.tempo, 4.5) * (b === t.flug ? flugtempo(t) : 1);
  if (art === "steht") return;
  if (art === "verfolgen" || art === "manuell") {
    const e = art === "verfolgen" && g.phase === "kampf" ? beute(g, t, b.nr) : null;
    if (art === "manuell") schwebe(b, t.aimX, t.aimY - 0.3, tempo, dt);
    else if (e) {
      // Jeder Hubschrauber hat seinen eigenen Platz rund ums Ziel: Sie verdecken sich nicht, und die Schüsse haben eine Richtung.
      // Rotor, Fallwind und Schub wirken nur aus der Nähe.
      const [x, y] = vorhalt(g, e, 0.5), a = b.nr * 2.1 + t.id * 2.4 + 0.6, nah = b === t.flug && ["rotor", "fallwind", "schub"].some((s) => t.s.spezial.has(s)), r = nah ? 0.8 : 1.5;
      schwebe(b, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7 - 0.4, tempo, dt);
    } else schwebe(b, t.x + Math.cos(b.nr * 2.1) * (b.nr ? 1.4 : 0), t.y - 0.4 + Math.sin(b.nr * 2.1) * (b.nr ? 0.9 : 0), tempo * 0.7, dt);
    if (Math.abs(b.vx) > 0.25) b.w = Math.atan2(b.vy, b.vx);
    return;
  }
  fliegeBahn(t, b, art, zahl(w.radius, 3) + b.nr * 0.25, tempo, dt);
}

// ---------- Der Turm selbst fliegt ----------

/** Feuer aus der Luft: rundum (Flugzeug) oder nebeneinander aufs Ziel (Hubschrauber). */
function salve(g: Game, t: Tower, b: Begleiter, w: W): boolean {
  const s = t.s, sicht = zahl(w.sicht, 5), ziele = pickTargets(g, t, 6, [], sicht, b.x, b.y);
  if (!ziele.length) return false;
  const n = Math.max(1, Math.round(s.projektile)), mult = volleyMult(t), lenk = s.spezial.get("lenkung"), rund = !!w.rundum;
  const e = ziele[0], [zx, zy] = vorhalt(g, e, Math.hypot(e.x - b.x, e.y - b.y) / Math.max(1, s.projektilTempo)), a = Math.atan2(zy - b.y, zx - b.x);
  if (!rund) b.w = a;
  shotEvent(g, t, a);
  b.schuss = g.tickCount;
  const ab = g.rng.next() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const quer = rund ? 0 : (i - (n - 1) / 2) * 0.17, winkel = rund ? ab + (i / n) * Math.PI * 2 : a + ((g.rng.next() - 0.5) * s.streuung * Math.PI) / 180;
    const p = g.spawnProjectile(t, winkel, lenk ? PK.verfolgend : PK.gerade, b.x - Math.sin(a) * quer, b.y + Math.cos(a) * quer);
    p.life = zahl(w.weite, sicht + 1.5);
    p.damage *= mult;
    if (lenk) { p.turn = zahl(lenk.drehrate, 7); p.targetId = ziele[i % ziele.length].id; }
  }
  return true;
}

function feuerAusDerLuft(g: Game, t: Tower, b: Begleiter, w: W, dt: number, rate: number): void {
  if (t.cooldown > 0) t.cooldown -= dt;
  if (t.salvoLeft > 0) {
    t.salvoT -= dt;
    if (t.salvoT <= 0) { salve(g, t, b, w); t.salvoLeft--; t.salvoT = Math.min(0.1, 0.5 / rate); }
    return;
  }
  if (t.cooldown > 0) return;
  if (!salve(g, t, b, w)) { t.cooldown = 0; return; }
  t.salvoLeft = Math.max(0, Math.round(t.s.salve) - 1); t.salvoT = Math.min(0.1, 0.5 / rate);
  t.cooldown = Math.max(0, t.cooldown + 1 / rate);
  beiSchuss(g, t);
}

/** Flug des Turms: läuft auch zwischen den Runden und während einer Betäubung weiter. */
export function stepFlug(g: Game, t: Tower, dt: number): void {
  if (t.s.typ !== "flieger") { if (t.s.typ !== "sauger") t.flug = null; return; }
  const w = t.s.spezial.get("flugbahn") ?? {};
  if (!t.flug) { t.flug = new Begleiter(); t.flug.art = 2; t.flug.x = t.x; t.flug.y = t.y; t.flug.w = 0; }
  bewege(g, t, t.flug, w, t.target, dt);
}

export function stepFlieger(g: Game, t: Tower, dt: number, rate: number): void {
  if (!t.flug || g.phase !== "kampf") return;
  feuerAusDerLuft(g, t, t.flug, t.s.spezial.get("flugbahn") ?? {}, dt, rate);
  fallwind(g, t, dt);
  schub(g, t);
}

/** Fallwind: bläst Ballons unter dem Hubschrauber zurück; jeden nur einmal je Turm. */
function fallwind(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("fallwind");
  if (!w || !t.flug) return;
  t.auxT -= dt;
  if (t.auxT > 0) return;
  const r = zahl(w.radius, 1.6), da = g.queryCircle(t.flug.x, t.flug.y, r, []).filter((e) => !e.isBossLike && !t.geblasen.has(e.id) && canTarget(g, t, e)).slice(0, zahl(w.anzahl, 6));
  if (!da.length) { t.auxT = 0; return; }
  t.auxT = zahl(w.intervall, 1.2);
  g.events.push({ k: "wind", x: t.flug.x, y: t.flug.y, r });
  for (const e of da) if (applyStatus(g, e, "rueckwaerts", { dauer: zahl(w.dauer, 3) }, srcFor(t))) t.geblasen.add(e.id);
}

/** MOAB-Schub: Zeppeline unter dem Hubschrauber kommen kaum voran. */
function schub(g: Game, t: Tower): void {
  const w = t.s.spezial.get("schub");
  if (!w || !t.flug) return;
  for (const e of g.queryCircle(t.flug.x, t.flug.y, zahl(w.radius, 1.8), [])) if (e.isBossLike && e.alive) e.fieldSlow = Math.max(e.fieldSlow, zahl(e.def.kind === "boss" ? w.boss : w.luftschiff, 0.3));
}

// ---------- Weitere Begleiter ----------

/** Stellt einen Begleiter auf; `dauer` 0 heißt für immer. */
export function rufe(g: Game, t: Tower, quelle: string, w: W, nr: number, dauer: number, x = t.x, y = t.y): Begleiter {
  const b = new Begleiter();
  b.quelle = quelle; b.nr = nr; b.art = zahl(w.art, 1); b.daten = w;
  b.x = x; b.y = y; b.rest = dauer || -1;
  b.u = (nr / Math.max(1, zahl(w.anzahl, 1))) * Math.PI * 2;
  b.id = t.begleiterNr = (t.begleiterNr % 60) + 1;
  t.begleiter.push(b);
  return b;
}

/** Braucht der Hubschrauber Hilfe? Ein Zeppelin ist da oder viele Ballons sind schon weit gekommen. */
function hilferuf(g: Game, ab: number): boolean {
  let summe = 0;
  for (const e of g.enemies) {
    if (!e.alive || e.portalT > 0) continue;
    if (e.isBossLike) return true;
    if (g.map.remaining(e.path, e.dist) < 12) summe += e.totalHp;
  }
  return summe >= ab;
}

/** Zahl und Zeit der Begleiter; Bewegung und Feuer jedes einzelnen. `ruhe`: Bauphase oder Turm betäubt. */
export function stepBegleiter(g: Game, t: Tower, dt: number, ruhe: boolean): void {
  if (t.rufT > 0) t.rufT -= dt;
  for (const k of BEGLEITER_SCHLUESSEL) {
    const w = t.s.spezial.get(k), da = t.begleiter.filter((b) => b.quelle === k);
    const ruf = w?.ruf as W | undefined, soll = w && !ruf ? zahl(w.anzahl, 1) : 0;
    if (w) for (const b of da) { b.daten = w; b.art = zahl(w.art, 1); }
    if (ruf && w) {
      if (!ruhe && !da.length && t.rufT <= 0 && hilferuf(g, zahl(ruf.ab, 60))) {
        t.rufT = zahl(ruf.dauer, 12) + zahl(ruf.sperre, 20);
        for (let i = 0; i < zahl(w.anzahl, 3); i++) rufe(g, t, k, w, i + 1, zahl(ruf.dauer, 12), t.flug?.x, t.flug?.y);
      }
      continue;
    }
    for (let i = da.length; i < soll; i++) rufe(g, t, k, w!, t.flug ? i + 1 : i, 0, t.flug?.x, t.flug?.y);
    if (da.length > soll) t.begleiter = t.begleiter.filter((b) => b.quelle !== k || da.indexOf(b) < soll);
  }
  if (t.def.angriff.spezial?.tiere) stepTiere(g, t, dt, ruhe);
  if (!t.begleiter.length) return;
  for (const b of t.begleiter) {
    if ((TIERE as readonly string[]).includes(b.quelle)) continue;
    if (b.rest > 0) { b.rest -= dt; if (b.rest <= 0) { b.rest = 0; begleiterEnde(g, t, b); continue; } }
    const w = b.daten!;
    bewege(g, t, b, w, String(w.flug ?? "kreis"), dt);
    if (!ruhe) schiesst(g, t, b, w, dt);
  }
  t.begleiter = t.begleiter.filter((b) => b.rest !== 0);
}

function schiesst(g: Game, t: Tower, b: Begleiter, w: W, dt: number): void {
  const waffen = (Array.isArray(w.waffen) ? w.waffen : [w.waffe]) as W[];
  waffen.forEach((x, i) => {
    if (!x) return;
    b.cd[i] = (b.cd[i] ?? i * 0.2) - dt;
    if (b.cd[i] > 0) return;
    const e = pickTargets(g, t, 1, [], zahl(x.reichweite, 3.5), b.x, b.y)[0];
    if (!e || !feuere(g, t, { sorte: "begleiter", ...x }, { x: b.x, y: b.y })) { b.cd[i] = 0; return; }
    b.cd[i] = zahl(x.intervall, 0.6) / (t.buffRate * t.debuffRate);
    b.schuss = g.tickCount;
    if (String(w.flug ?? "") !== "kreis") b.w = Math.atan2(e.y - b.y, e.x - b.x);
  });
}

/** Rotorblätter, die alles zerfetzen, was sie berühren. */
export function stepRotor(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("rotor");
  if (!w || !t.flug) return;
  t.kranzT -= dt;
  if (t.kranzT > 0) return;
  t.kranzT = zahl(w.takt, 0.25);
  for (const e of g.queryCircle(t.flug.x, t.flug.y, zahl(w.radius, 0.9), [])) if (canTarget(g, t, e)) strike(g, e, zahl(w.schaden, 2), "stich", srcFor(t), { alles: true, area: true, noStatus: true, boss: zahl(w.boss, 1) });
}

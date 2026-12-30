// Militär: fest eingestellter Zielpunkt (Mörser, Pfeilschussschütze), Handelsschiffe, Nachschub und Harpunen.
import { geldFaktor } from "./balance";
import { strike } from "./combat";
import { PK, type Enemy, type Tower } from "./entities";
import type { Game } from "./game";
import { segDist, shotEvent, srcFor, volleyMult } from "./towerAI";
import { kreuzeStrahlen } from "./wissenWirkung";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));
const punkt = [0, 0, 0];

// ---------- Fester Zielpunkt ----------

/** Erster Zielpunkt eines Turms, der auf eine Stelle schießt: das nächste Stück Weg. */
export function standardZiel(g: Game, t: Tower): [number, number] {
  let best: [number, number] = [t.x, t.y], bd = Infinity;
  for (const p of g.map.paths) for (let d = 0; d <= p.length; d += 0.5) {
    p.sample(d, punkt);
    const f = Math.hypot(punkt[0] - t.x, punkt[1] - t.y);
    if (f < bd && punkt[0] > 0 && punkt[0] < 32 && punkt[1] > 0 && punkt[1] < 18) { bd = f; best = [punkt[0], punkt[1]]; }
  }
  return best;
}

export const festesZiel = (t: Tower): boolean => t.target === "manuell" && t.s.flags.has("manuell") && t.s.typ !== "wurf" && t.s.typ !== "flieger";

/** Der Lauf dreht sich mit seiner Drehrate zum Zielpunkt. */
export function dreheLauf(t: Tower, dt: number): void {
  let d = Math.atan2(t.aimY - t.y, t.aimX - t.x) - t.aim;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  const s = (t.s.drehrate || 3) * dt * (t.uhren.wendig ? 2.5 : 1);
  t.aim = Math.abs(d) <= s ? t.aim + d : t.aim + Math.sign(d) * s;
}

/** Feuert in Laufrichtung, solange Ballons auf der Karte sind. */
export function feuerFest(g: Game, t: Tower): boolean {
  if (!g.enemies.length) return false;
  const s = t.s, n = Math.max(1, Math.round(s.projektile)), fan = (s.faecher * Math.PI) / 180, mult = volleyMult(t);
  shotEvent(g, t, t.aim);
  for (let i = 0; i < n; i++) {
    const a = t.aim + (n > 1 ? -fan / 2 + (fan * i) / (n - 1) : 0) + ((g.rng.next() - 0.5) * s.streuung * Math.PI) / 180;
    g.spawnProjectile(t, a, PK.gerade).damage *= mult;
  }
  return true;
}

/** Dauerstrahl in Laufrichtung. `ende`: Er hört am Zielpunkt auf und wirkt dort am stärksten. */
export function stepFestStrahl(g: Game, t: Tower, dt: number, rate: number): void {
  t.beam.length = 0;
  if (!g.enemies.length || g.phase !== "kampf") { t.strahl = null; return; }
  const w = t.s.spezial.get("dauerstrahl") ?? {}, breit = zahl(w.breite, 0.35);
  const L = w.ende ? Math.max(1.2, Math.hypot(t.aimX - t.x, t.aimY - t.y)) : 40;
  const x2 = t.x + Math.cos(t.aim) * L, y2 = t.y + Math.sin(t.aim) * L;
  t.strahl = [x2, y2];
  if (t.s.spezial.has("kreuzung")) kreuzeStrahlen(g, t, dt);
  t.lastShot = g.tickCount;
  if (t.cooldown > 0) return;
  t.cooldown = Math.max(0, t.cooldown + 1 / rate);
  t.shots++;
  const src = srcFor(t), dmg = t.s.schaden * volleyMult(t), da: { e: Enemy; d: number }[] = [];
  for (const e of g.enemies) if (e.alive && e.portalT <= 0 && segDist(e.x, e.y, t.x, t.y, x2, y2) < breit + e.def.radius) da.push({ e, d: Math.hypot(e.x - t.x, e.y - t.y) });
  da.sort((a, b) => a.d - b.d || a.e.id - b.e.id);
  for (const { e, d } of da.slice(0, Math.max(1, Math.round(t.s.durchschlag + t.buffPierce)))) strike(g, e, dmg * (w.ende && d > L - 1.4 ? zahl(w.ende, 2) : 1), t.s.art, src, { area: true });
}

// ---------- Handel ----------

/** Handelsschiffe bringen am Rundenende Bananen, mit Handelsimperium mehr je weiterem Handelsschiff. */
export function handelRundenende(g: Game): void {
  const flotte = g.towers.filter((t) => t.stats.spezial.has("handel"));
  // Jeder Zentralmarkt macht die Handelsschiffe desselben Spielers ein Stück wertvoller
  const bonus = (owner: string): number => {
    const m = g.towers.filter((o) => o.owner === owner && o.stats.spezial.has("handelsbonus")).map((o) => o.stats.spezial.get("handelsbonus")!);
    return m.length ? 1 + zahl(m[0].anteil, 0) * Math.min(m.length, zahl(m[0].hoechstens, 10)) : 1;
  };
  for (const t of flotte) {
    const w = t.stats.spezial.get("handel")!, mehr = Math.min(zahl(w.hoechstens, 20), flotte.filter((o) => o !== t && o.owner === t.owner).length);
    const n = Math.round((zahl(w.geld, 100) + zahl(w.jeWeiteres, 0) * mehr) * bonus(t.owner) * geldFaktor(g.mode));
    g.pay(t.owner, n, t);
    if (n) g.events.push({ k: "geld", tower: t.id, x: t.x, y: t.y, n });
  }
}

/** Nachschub: eine Kiste mit Bananen und Leben. Die Gutschrift kommt sofort, der Fallschirm ist nur fürs Auge. */
export function nachschub(g: Game, t: Tower, w: W): void {
  // Dschungelbeute: mehr für jede Bananenplantage in der Nähe
  const farmen = w.jePlantage ? g.towers.filter((o) => o.farm && o.owner === t.owner && Math.hypot(o.x - t.x, o.y - t.y) <= zahl(w.umkreis, 6)).length : 0;
  const n = Math.round((zahl(w.geld, 0) + zahl(w.jePlantage, 0) * farmen) * geldFaktor(g.mode)), leben = zahl(w.leben, 0);
  if (n) g.pay(t.owner, n, t);
  if (leben) g.heal(leben);
  if (w.ohneKiste) { if (n) g.events.push({ k: "geld", tower: t.id, x: t.x, y: t.y, n }); return; }
  g.events.push({ k: "kiste", tower: t.id, x: t.flug?.x ?? t.x, y: t.flug?.y ?? t.y, n, leben });
}

// ---------- Harpune ----------

/** Harpunen ziehen die stärksten Zeppeline herunter; Bosse verlieren nur einen Teil ihrer Hülle. */
export function harpune(g: Game, t: Tower, w: W): void {
  const da = g.enemies.filter((e) => e.alive && e.portalT <= 0).sort((a, b) => Number(b.isBossLike) - Number(a.isBossLike) || b.totalHp - a.totalHp || a.id - b.id).slice(0, zahl(w.anzahl, 1));
  da.forEach((e, i) => {
    const id = e.id, zieh = 1.1 + i * 0.12;
    e.haltT = Math.max(e.haltT, zieh + 0.1);
    g.events.push({ k: "harpune", tower: t.id, id, x: e.x, y: e.y, dauer: zieh });
    g.schedule(zieh, () => {
      const z = g.enemyById(id), tt = g.towerById(t.id);
      if (!z?.alive || !tt || g.phase !== "kampf") return;
      const boss = z.def.kind === "boss";
      strike(g, z, zahl(w.schaden, 2000), "wucht", srcFor(tt), { alles: true, noStatus: true, area: true, cap: boss ? Math.max(1, Math.floor(z.hpMax * zahl(w.boss, 0.08))) : undefined });
      if (w.geld && z.isBossLike) { const n = Math.round(Number(w.geld) * geldFaktor(g.mode)); g.pay(tt.owner, n, tt); if (n) g.events.push({ k: "geld", tower: tt.id, x: z.x, y: z.y, n }); }
    });
  });
}

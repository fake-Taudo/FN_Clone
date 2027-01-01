// Boss-Kämpfe: sieben Bosse mit fünf Stufen, normal und als Elite. Dazu die Begleiter der Bosse und der goldene Ballon.
// Alle Bosse ignorieren Bremsen, Betäubung und Zurückstoßen (def.stur). An jedem Totenkopf des Lebensbalkens lösen sie etwas aus.
import type { Enemy, Tower } from "./entities";
import { ZK } from "./entities";
import { OFF_MAP, placeOnPath, stunTower } from "./enemyAI";
import type { Game } from "./game";
import { onBossPhase } from "./mapFx";
import type { BossDef, DamageType, ModId } from "./types";
import { BOSS_FRIST, BOSS_RUNDEN, goldWerte } from "./waves";

/** Im Koop hat ein Boss je weiterem Spieler so viel mehr Leben. */
export const BOSS_JE_SPIELER = 0.2;
/** Turmgruppen, gegen die Dreadbloon der Reihe nach geschützt ist. */
export const KLASSEN = ["Primär", "Militär", "Zauberer", "Unterstützung"];
/** Lych: Türme bringen beim Verkaufen nur noch diesen Teil. */
export const LYCH_VERKAUF = 0.5;
/** Blastapopoulos: Reichweite aller Türme. */
const HITZE_REICHWEITE = 0.85;

/** Punkt der Spur, die der Kopf der Schlange hinterlässt. */
interface Spur { x: number; y: number; dir: number; dist: number; path: string }

export interface BossZustand {
  /** Stufe 1–5. */
  stufe: number;
  elite: boolean;
  /** Totenköpfe insgesamt und schon ausgelöste. */
  koepfe: number;
  weg: number;
  /** Zuletzt gezählte Prozent Leben. */
  prozent: number;
  /** Zeitgeber der Fähigkeiten in Sekunden. */
  uhr: Record<string, number>;
  /** Vortex: Sturmschild hält Geschosse ab. */
  sturm: number;
  /** Phayze: So lange stört er noch geliehene Tarnerkennung. */
  stoert: number;
  /** Blastapopoulos: Hitze von 0 bis 1. */
  hitze: number;
  /** Diamondback: So lange ist der Schwanz noch offen (doppelter Schaden), so lange steht er still. */
  offen: number;
  starr: number;
  spur: Spur[] | null;
  weit: number;
}

type Schwall = [string, number, ModId[]?][];

/** Je 1 % Leben fallen diese Ballons auf den Weg, nach Stufe. */
const TROPFEN: Record<string, { n: Schwall; e: Schwall }> = {
  bloonarius: {
    n: [["gruen", 3], ["gelb", 3], ["pink", 3], ["zebra", 3], ["regenbogen", 3]],
    e: [["gelb", 4], ["zebra", 4], ["regenbogen", 4], ["keramik", 3, ["fortified"]], ["ddt", 1]],
  },
  diamondback: {
    n: [["gruen", 1], ["pink", 1], ["zebra", 1], ["regenbogen", 1], ["keramik", 1, ["fortified"]]],
    e: [["pink", 1], ["zebra", 1], ["regenbogen", 1], ["keramik", 1, ["fortified"]], ["moab", 1, ["fortified"]]],
  },
};
/** Schwall bei jedem Totenkopf. */
const SCHWALL: Record<string, { n: Schwall[]; e: Schwall[] }> = {
  bloonarius: {
    n: [[["keramik", 30]], [["keramik", 60]], [["moab", 6]], [["zomg", 10]], [["bad", 1]]],
    e: [[["keramik", 50]], [["moab", 10]], [["bfb", 8], ["ddt", 3]], [["ddt", 6, ["fortified"]], ["bad", 1, ["fortified"]]], [["bad", 4, ["fortified"]]]],
  },
  diamondback: {
    n: [[["pink", 12]], [["regenbogen", 10]], [["keramik", 14]], [["moab", 6]], [["bfb", 5]]],
    e: [[["regenbogen", 10]], [["keramik", 16]], [["moab", 8]], [["bfb", 6, ["fortified"]]], [["zomg", 4, ["fortified"]]]],
  },
};
/** Leben der Begleiter je Stufe. */
const BEGLEITER: Record<string, { n: number[]; e: number[] }> = {
  gestein: { n: [40, 80, 160, 300, 600], e: [80, 160, 400, 900, 2000] },
  diamant: { n: [30, 30, 40, 50, 75], e: [50, 60, 70, 80, 100] },
  seele: { n: [60, 250, 1200, 4000, 15000], e: [150, 700, 4000, 14000, 60000] },
  grabstein: { n: [50, 150, 600, 2000, 8000], e: [100, 400, 1800, 7000, 30000] },
};
/** Diamantballons je Totenkopf. */
const DIAMANTEN = { n: [0, 2, 2, 3, 4], e: [2, 3, 3, 4, 5] };
/** Zombie-Luftschiffe aus einem Grabstein: Je länger er steht, desto größer; mehr als die Stufe erlaubt kommt nicht. */
const ZOMBIES = ["moab", "bfb", "zomg"];
const ABZUG = { n: [0, 1, 1, 1, 1], e: [0, 1, 1, 2, 3] };

const je = <T>(w: { n: T; e: T }, b: BossZustand): T => (b.elite ? w.e : w.n);
const st = (b: BossZustand): number => b.stufe - 1;

/** Leben, Panzer oder Schild und Schwanzschild eines Bosses in dieser Partie. */
export function bossWerte(def: BossDef, stufe: number, elite: boolean, spieler: number): { huelle: number; schild: number; schwanz: number } {
  const f = 1 + BOSS_JE_SPIELER * (spieler - 1), i = stufe - 1, w = (n?: number[], e?: number[]) => Math.round((((elite ? e : n) ?? [])[i] ?? 0) * f);
  return { huelle: w(def.huelle, def.huelleElite), schild: w(def.schild, def.schildElite), schwanz: w(def.schwanz, def.schwanzElite) };
}

/** Stufe eines Bosses, der in Runde r kommt (für Entwicklermenü und Sandkasten auch außerhalb der Boss-Runden). */
export const stufeInRunde = (r: number): number => Math.max(1, BOSS_RUNDEN.filter((x) => x <= r).length);

/** Letzte Runde, in der die Stufe noch besiegt werden darf. */
export const fristRunde = (stufe: number): number => BOSS_RUNDEN[stufe - 1] + BOSS_FRIST - 1;

/** Macht aus einem frischen Gegner den Boss der Partie. */
export function ruesteBoss(g: Game, e: Enemy): void {
  const d = e.def.boss!, elite = !!g.mode.boss?.elite, stufe = stufeInRunde(e.runde), w = bossWerte(d, stufe, elite, g.players.length);
  e.boss = { stufe, elite, koepfe: d.totenkoepfe[elite ? 1 : 0], weg: 0, prozent: 100, uhr: {}, sturm: 0, stoert: 0, hitze: 0, offen: 0, starr: 0, spur: null, weit: 0 };
  e.hp = e.hpMax = w.huelle;
  e.schild = e.schildMax = w.schild;
  e.totalHp = e.hp + e.schild;
  e.baseSpeed = (elite ? d.tempoElite : d.tempo)[stufe - 1] * g.c.balance.grundTempo * g.mode.tempoFaktor;
  e.gefolge = e.ohneGeld = true;
  zustandNachSchild(g, e);
  if (d.id === "diamondback") baueSchlange(g, e, d.glieder![elite ? 1 : 0], w.schwanz);
}

/** Begleiter: Leben nach der Stufe seines Bosses. */
function begleiter(g: Game, b: BossZustand, id: string, path: string, dist: number): Enemy {
  const x = g.makeEnemy(g.c.units.get(id)!, [], path, dist);
  x.hp = x.hpMax = x.totalHp = je(BEGLEITER[id], b)[st(b)];
  if (id === "diamant") x.totalHp += g.staerke(g.c.units.get("keramik")!, ["fortified"], x.runde);
  x.gefolge = x.ohneGeld = true;
  g.events.push({ k: "spawn", id: x.id, unit: id });
  return x;
}

/** Ballon des Bosses auf den Weg setzen, `ab` Zellen vor (oder hinter) ihm. */
function setze(g: Game, e: Enemy, id: string, mods: ModId[], ab: number): Enemy | null {
  if (g.enemies.length > 700) return null;
  const L = g.map.pathById.get(e.path)!.length, x = g.makeEnemy(g.c.units.get(id)!, mods, e.path, Math.max(0, Math.min(L - 0.4, e.dist + ab)));
  x.passed = e.passed.slice();
  x.gefolge = x.ohneGeld = true;
  x.lat = g.rng.range(-0.35, 0.35);
  placeOnPath(g, x);
  g.events.push({ k: "spawn", id: x.id, unit: id });
  return x;
}

/** Ein Schwall kommt nach und nach aus dem Boss. */
function schwall(g: Game, e: Enemy, s: Schwall, ab = 0.6): void {
  let nr = 0, summe = 0;
  for (const [id, n, mods] of s) {
    summe += n;
    const takt = Math.min(0.5, 5 / n);
    for (let i = 0; i < n; i++) g.schedule(0.5 + nr++ * takt, () => { if (g.phase === "kampf" && e.alive && e.boss) setze(g, e, id, mods ?? [], ab); });
  }
  g.events.push({ k: "drop", id: e.id, unit: s[0][0], x: e.x, y: e.y, n: summe });
}

// ---------------- Treffer ----------------

/** Schaden, bevor er Schild oder Hülle erreicht: harter Kern, doppelter Schaden bei offenem Schwanz, Hitze. */
export function bossSchaden(g: Game, e: Enemy, amt: number, art: DamageType): number {
  const b = e.boss!;
  if (b.offen > 0) amt *= 2;
  if (e.def.id === "dreadbloon" && e.schild <= 0) amt = Math.max(1, amt - je(ABZUG, b)[st(b)]);
  if (e.def.id === "blastapopoulos") erhitze(g, e, art);
  return amt;
}

/** Marke des nächsten Totenkopfs als Leben (0: keiner mehr). */
const marke = (e: Enemy): number => { const b = e.boss!; return Math.floor((e.hpMax * (b.koepfe - b.weg)) / (b.koepfe + 1)); };
/** So viel darf ein einzelner Schlag höchstens nehmen. */
export const bisTotenkopf = (e: Enemy): number => Math.max(1, e.hp - marke(e));

export function bossGetroffen(g: Game, e: Enemy): void {
  const b = e.boss!, jetzt = Math.ceil((e.hp / e.hpMax) * 100), t = TROPFEN[e.def.id];
  if (jetzt < b.prozent) {
    const n = Math.min(12, b.prozent - jetzt);
    b.prozent = jetzt;
    if (t) for (let i = 0; i < n; i++) tropfe(g, e, je(t, b)[st(b)]);
  }
  if (b.weg < b.koepfe && e.hp <= marke(e)) { b.weg++; totenkopf(g, e); }
}

function tropfe(g: Game, e: Enemy, [id, n, mods]: Schwall[number]): void {
  if (e.boss!.spur) { // Schlange: aus dem Kopf und jedem Glied
    for (const x of g.enemies.filter((o) => o.alive && (o === e || (o.kopf === e.id && o.portalT <= 0)))) setze(g, x, id, mods ?? [], 0.1);
    return;
  }
  for (let i = 0; i < n; i++) setze(g, e, id, mods ?? [], g.rng.range(0.6, 3.2));
}

function totenkopf(g: Game, e: Enemy): void {
  const b = e.boss!, d = e.def.boss!, i = st(b);
  g.events.push({ k: "phase", id: e.id, unit: d.id, phase: b.weg, name: `${b.weg}/${b.koepfe}`, x: e.x, y: e.y });
  onBossPhase(g);
  switch (d.id) {
    case "bloonarius":
      b.starr = 0.5;
      schwall(g, e, je(SCHWALL.bloonarius, b)[i]);
      break;
    case "lych": {
      e.invulnT = 9999;
      const L = g.map.pathById.get(e.path)!.length, n = b.elite ? 5 : 3;
      for (let k = 0; k < n; k++) begleiter(g, b, "seele", e.path, L * (0.12 + (0.7 * (k + g.rng.range(0.1, 0.9))) / n)).passed = e.passed.slice();
      break;
    }
    case "vortex": {
      e.dist = Math.max(0, e.dist - 1.2);
      const dauer = 16 + (11 * i) / 4 + (b.elite ? 2.5 : 0);
      for (const t of nahe(g, e, 3.6)) stunTower(g, t, dauer, "sturm", e);
      b.sturm = 6;
      g.events.push({ k: "bossPuls", id: e.id, unit: d.id, x: e.x, y: e.y, r: 3.6 });
      break;
    }
    case "dreadbloon": case "phayze": {
      e.schild = e.schildMax;
      e.totalHp = e.hp + e.schild;
      zustandNachSchild(g, e);
      if (d.id === "phayze") springe(g, e);
      break;
    }
    case "blastapopoulos":
      e.invulnT = 2;
      b.hitze = Math.min(0.99, b.hitze + 0.25);
      feuerbaelle(g, e);
      break;
    case "diamondback": {
      e.invulnT = 3;
      schliesseSchwanz(g, e);
      const s = g.enemies.filter((o) => o.alive && o.kopf === e.id && !o.schildMax);
      if (s.length > 1) { const x = s[s.length - 1]; x.alive = false; g.events.push({ k: "kill", id: x.id, unit: x.def.id, x: x.x, y: x.y }); for (const o of g.enemies) if (o.kopf === e.id && o.platz > x.platz) o.platz--; }
      schwall(g, e, je(SCHWALL.diamondback, b)[i], 0.2);
      for (let k = 0; k < je(DIAMANTEN, b)[i]; k++) g.schedule(0.4 + k * 0.5, () => { if (g.phase === "kampf" && e.alive) begleiter(g, b, "diamant", e.path, e.dist + 0.3).passed = e.passed.slice(); });
      break;
    }
  }
}

/** Panzer oder Schild ist gebrochen (Boss oder Schwanz der Schlange). */
export function schildWeg(g: Game, e: Enemy): void {
  e.schild = 0;
  g.events.push({ k: "schildBruch", id: e.id, unit: e.def.id, x: e.x, y: e.y });
  if (e.kopf) {
    const k = g.enemyById(e.kopf);
    if (k?.boss) { k.boss.offen = 60; k.boss.starr = 12; }
  } else if (e.boss) zustandNachSchild(g, e);
}

/** Tempo, Immunität und Klassenschutz hängen davon ab, ob Panzer oder Schild noch halten. */
function zustandNachSchild(g: Game, e: Enemy): void {
  const b = e.boss!, d = e.def.boss!, zu = e.schild > 0;
  if (d.panzerTempo) e.speedF = zu ? d.panzerTempo[b.elite ? 1 : 0] : 1;
  if (d.schildTempo) e.speedF = zu ? d.schildTempo[b.elite ? 1 : 0][st(b)] : 1;
  if (d.id === "dreadbloon") {
    e.immun = zu ? [] : g.c.units.get("blei")!.immun.slice();
    e.klasse = KLASSEN[(st(b) + b.weg) % KLASSEN.length];
    for (const o of g.enemies) if (o.def.id === "gestein") o.klasse = e.klasse;
  }
}

/** Boss besiegt: Seine Begleiter zerfallen, seine Ballons fliegen weiter. */
export function bossBesiegt(g: Game, e: Enemy): void {
  for (const o of g.enemies) if (o.alive && o !== e && (o.kopf === e.id || o.def.id === "seele" || o.def.id === "grabstein")) { o.alive = false; g.events.push({ k: "kill", id: o.id, unit: o.def.id, x: o.x, y: o.y }); }
  g.stats.bossStufe = Math.max(g.stats.bossStufe ?? 0, e.boss!.stufe);
  g.verdieneBoss(e.boss!);
  bossRuhe(g);
}

/** Alles zurücksetzen, was ein Boss auf der Karte verändert. */
export function bossRuhe(g: Game): void {
  g.riss = null;
  for (const z of g.zones) if (z.kind === ZK.riss) z.alive = false;
  let neu = false;
  for (const t of g.towers) { if (t.bossReich !== 1 || t.gestoert) neu = true; t.bossReich = 1; t.gestoert = false; }
  if (neu) g.markTowersChanged();
}

// ---------------- Jeden Tick ----------------

/** Ist die Uhr `name` abgelaufen? Dann beginnt sie von vorn. */
function faellig(b: BossZustand, name: string, dt: number, intervall: number, erst = intervall): boolean {
  const r = (b.uhr[name] ?? erst) - dt;
  if (r > 0) { b.uhr[name] = r; return false; }
  b.uhr[name] = r + intervall;
  return true;
}
const nahe = (g: Game, e: Enemy, r: number): Tower[] => g.towers.filter((t) => Math.hypot(t.x - e.x, t.y - e.y) <= r + t.r);

/** Wirkung aller lebenden Bosse. Läuft nach der Bewegung, vor den Türmen. */
export function stepBosse(g: Game, dt: number): void {
  for (const e of g.enemies.slice()) {
    if (!e.alive) continue;
    if (e.boss) stepBoss(g, e, e.boss, dt);
    else if (e.def.id === "grabstein") stepGrabstein(g, e, dt);
  }
}

function stepBoss(g: Game, e: Enemy, b: BossZustand, dt: number): void {
  const i = st(b);
  if (b.starr > 0) b.starr -= dt;
  switch (e.def.id) {
    case "lych":
      if (faellig(b, "heilen", dt, 9) && e.hp < e.hpMax) {
        const n = Math.min(e.hpMax - e.hp, Math.round(e.hpMax * (0.015 + 0.003 * b.weg)));
        e.hp += n; e.totalHp += n;
        g.events.push({ k: "heal", id: e.id, x: e.x, y: e.y });
      }
      if (faellig(b, "saugen", dt, 12)) {
        let n = 0;
        for (const t of nahe(g, e, 5)) if (t.trank || t.taktT > 0) { t.trank = null; t.taktT = 0; t.taktF = 1; n++; }
        if (n) { g.buffDirty = true; g.markTowersChanged(); }
        g.events.push({ k: "bossPuls", id: e.id, unit: "lych", x: e.x, y: e.y, r: 5 });
      }
      if (faellig(b, "grab", dt, b.elite ? 14 : 20, 8) && g.enemies.filter((o) => o.alive && o.def.id === "grabstein").length < 3) begleiter(g, b, "grabstein", e.path, e.dist).passed = e.passed.slice();
      // Unverwundbar, bis alle Seelen geplatzt sind
      if (e.invulnT > 0) { e.speedF = 0.5; if (!g.enemies.some((o) => o.alive && o.def.id === "seele")) e.invulnT = 0; } else e.speedF = 1;
      break;
    case "vortex": {
      if (b.sturm > 0) b.sturm -= dt;
      const rest = g.map.remaining(e.path, e.dist);
      for (const o of g.enemies) if (o.alive && !o.boss && !o.def.stur && o.portalT <= 0 && g.map.remaining(o.path, o.dist) > rest) o.wind = 2.5;
      if (faellig(b, "puls", dt, b.elite ? 2.5 : 5)) {
        const r = 2.4;
        for (const p of g.projectiles) if (p.alive && Math.hypot(p.x - e.x, p.y - e.y) <= r) p.alive = false;
        for (const z of g.zones) if (z.alive && z.kind !== ZK.riss && Math.hypot(z.x - e.x, z.y - e.y) <= r) { z.alive = false; if (z.mine) { const t = g.towerById(z.tower); if (t && !z.naegelMax) t.mines = Math.max(0, t.mines - 1); } g.events.push({ k: "zoneGone", x: z.x, y: z.y }); }
        g.events.push({ k: "bossPuls", id: e.id, unit: "vortex", x: e.x, y: e.y, r });
      }
      break;
    }
    case "dreadbloon":
      if (e.schild > 0 && faellig(b, "gestein", dt, b.elite ? 1.6 : 2.4) && g.enemies.filter((o) => o.alive && o.def.id === "gestein").length < 24) {
        const x = begleiter(g, b, "gestein", e.path, e.dist + 0.8);
        x.passed = e.passed.slice(); x.klasse = e.klasse; x.lat = g.rng.range(-0.3, 0.3);
      }
      break;
    case "phayze":
      if (b.stoert > 0) b.stoert -= dt;
      if (faellig(b, "stoeren", dt, 24, 10)) { b.stoert = 12; g.events.push({ k: "bossPuls", id: e.id, unit: "phayze", x: e.x, y: e.y, r: 5 }); }
      stoere(g, b.stoert > 0);
      if (b.stoert > 0) {
        const rest = g.map.remaining(e.path, e.dist);
        for (const o of g.enemies) {
          if (!o.alive || o === e || o.isBossLike || o.def.sonder) continue;
          if (g.map.remaining(o.path, o.dist) > rest) o.wind = 6;
          else if (!o.camo && Math.hypot(o.x - e.x, o.y - e.y) < 2.5) { o.camo = true; o.mods = [...o.mods, "camo"]; }
        }
      }
      for (const t of nahe(g, e, 3.2)) t.debuffRate = Math.min(t.debuffRate, 1 / (1.1 + 0.05 * Math.min(2, i)));
      break;
    case "blastapopoulos":
      if (faellig(b, "brennen", dt, 2)) { e.burnT = 0; e.stickyT = 0; e.stickyDmg = 0; e.acidT[0] = e.acidT[1] = e.acidT[2] = 0; }
      b.hitze = Math.max(0, b.hitze - dt * 0.012);
      reichweite(g, HITZE_REICHWEITE);
      for (const t of g.towers) { const f = (0.1 + 0.05 * i) * dt; if (t.abilityCd > 0) t.abilityCd += f; if (t.abilityCd2 > 0) t.abilityCd2 += f; }
      break;
    case "diamondback": {
      if (b.offen > 0) { b.offen -= dt; if (b.offen <= 0) schliesseSchwanz(g, e); }
      break;
    }
  }
}

function stoere(g: Game, an: boolean): void {
  let neu = false;
  for (const t of g.towers) if (t.gestoert !== an) { t.gestoert = an; neu = true; }
  if (neu) g.markTowersChanged();
}
function reichweite(g: Game, f: number): void {
  let neu = false;
  for (const t of g.towers) if (t.bossReich !== f) { t.bossReich = f; neu = true; }
  if (neu) g.markTowersChanged();
}

function stepGrabstein(g: Game, e: Enemy, dt: number): void {
  e.regenT -= dt;
  if (e.regenT > 0) return;
  e.regenT = 11;
  const alt = (g.tickCount - e.spawnTick) / 60, hoch = Math.min(ZOMBIES.length - 1, stufeInRunde(g.round) - 1);
  const x = setze(g, e, ZOMBIES[Math.min(hoch, Math.floor(alt / 24))], [], 0.3);
  if (x) { x.zombie = true; x.totalHp = x.hp; }
}

// ---------------- Phayze: Sprung und Portal ----------------

function springe(g: Game, e: Enemy): void {
  const L = g.map.pathById.get(e.path)!.length, x = e.x, y = e.y;
  // Wo er stand, bleibt ein Portal: Neue Ballons kommen ab jetzt von dort
  g.riss = { path: e.path, dist: e.dist, passed: e.passed.slice() };
  for (const z of g.zones) if (z.kind === ZK.riss) z.alive = false;
  g.addZone({ kind: ZK.riss, x, y, r: 0.9, dur: 9999, damage: 0 });
  e.dist = Math.min(L - 0.5, e.dist + Math.max(1, L * 0.08));
  placeOnPath(g, e);
  g.events.push({ k: "portal", id: e.id, x, y, x2: e.x, y2: e.y });
}

// ---------------- Blastapopoulos: Hitze und Feuerbälle ----------------

function erhitze(g: Game, e: Enemy, art: DamageType): void {
  const b = e.boss!, voll = 320 + 160 * st(b);
  b.hitze = Math.max(0, b.hitze + (art === "frost" ? -5 : art === "hitze" || art === "energie" ? 3 : 1) / voll);
  if (b.hitze < 1) return;
  b.hitze = 0;
  g.events.push({ k: "bossPuls", id: e.id, unit: "blastapopoulos", x: e.x, y: e.y, r: 14 });
  for (const t of g.towers) {
    stunTower(g, t, 4, "hitze", e);
    if (t.abilityCd > 0) t.abilityCd += 10;
    if (t.abilityCd2 > 0) t.abilityCd2 += 10;
  }
}

/** Drei Feuerbälle: auf den nächsten, den fernsten und den teuersten Turm. */
function feuerbaelle(g: Game, e: Enemy): void {
  if (!g.towers.length) return;
  const d = (t: Tower): number => Math.hypot(t.x - e.x, t.y - e.y), l = g.towers.slice().sort((a, b) => d(a) - d(b) || a.id - b.id);
  const ziele = [...new Set([l[0], l[l.length - 1], g.towers.slice().sort((a, b) => b.invested - a.invested || a.id - b.id)[0]])].map((t) => t.id), T = 1.6;
  g.events.push({ k: "bossWarn", id: e.id, unit: e.def.id, typ: "feuerball", towers: ziele, t: T });
  g.schedule(T, () => {
    if (g.phase !== "kampf") return;
    for (const id of ziele) {
      const t = g.towerById(id);
      if (!t) continue;
      g.events.push({ k: "boom", x: t.x, y: t.y, r: 1.6, art: "hitze" });
      g.addZone({ kind: ZK.glut, x: t.x, y: t.y, r: 1.2, dur: 15, damage: 0 });
      for (const o of g.towers) if (Math.hypot(o.x - t.x, o.y - t.y) <= 1.2) stunTower(g, o, 10, "feuerball", e);
    }
  });
}

// ---------------- Diamondback: Schlange ----------------

/** Abstand der Glieder in Zellen. */
const GLIED = 1.25;

function baueSchlange(g: Game, e: Enemy, n: number, schwanz: number): void {
  const def = g.c.units.get("glied")!;
  e.boss!.spur = [];
  for (let k = 1; k <= n + 1; k++) {
    const x = g.makeEnemy(def, [], e.path, 0);
    x.kopf = e.id; x.platz = k;
    x.gefolge = x.ohneGeld = true;
    if (k === n + 1) x.schild = x.schildMax = Math.max(1, schwanz);
    x.portalT = 1; x.x = x.y = OFF_MAP;
    g.events.push({ k: "spawn", id: x.id, unit: def.id });
  }
}

function schliesseSchwanz(g: Game, e: Enemy): void {
  const b = e.boss!;
  b.offen = 0;
  for (const o of g.enemies) if (o.alive && o.kopf === e.id && o.schildMax) o.schild = o.schildMax;
}

/** Der Kopf hinterlässt eine Spur, die Glieder folgen ihr. Aufruf nach jeder Bewegung des Kopfes. */
export function ziehe(g: Game, e: Enemy): void {
  const s = e.boss!.spur!, l = s[s.length - 1], x = e.tunnel ? e.wx : e.x, y = e.tunnel ? e.wy : e.y;
  if (!l || Math.hypot(x - l.x, y - l.y) >= 0.08) {
    s.push({ x, y, dir: e.dir, dist: e.dist, path: e.path });
    if (s.length > 260) s.splice(0, s.length - 260);
  }
}
export function folge(g: Game, e: Enemy): void {
  const k = g.enemyById(e.kopf), s = k?.boss?.spur;
  if (!k || !s) { e.alive = false; return; }
  let weit = GLIED * e.platz, x = k.tunnel ? k.wx : k.x, y = k.tunnel ? k.wy : k.y;
  for (let i = s.length - 1; i >= 0; i--) {
    const p = s[i], d = Math.hypot(p.x - x, p.y - y);
    if (d >= weit) {
      const f = d > 0 ? weit / d : 0;
      e.x = x + (p.x - x) * f; e.y = y + (p.y - y) * f;
      e.dir = Math.atan2(y - p.y, x - p.x) || p.dir;
      e.path = p.path; e.dist = p.dist; e.portalT = 0;
      if (e.tunnel) { e.wx = e.x; e.wy = e.y; e.portalT = 1; e.x = e.y = OFF_MAP; }
      return;
    }
    weit -= d; x = p.x; y = p.y;
  }
  // Noch nicht auf der Karte
  e.portalT = 1; e.x = e.y = OFF_MAP;
}

// ---------------- Goldener Ballon ----------------

export function ruesteGold(g: Game, e: Enemy): void {
  const w = goldWerte(g.c, e.runde);
  e.hp = e.hpMax = e.totalHp = w.huelle;
  e.camo = w.camo; e.fort = w.fort; e.immun = w.immun.slice();
  e.ohneGeld = true;
}

const GOLD_LOHN: Record<string, number> = { anfaenger: 2, mittel: 3, fortgeschritten: 4, experte: 5 };
/** Affengeld für den goldenen Ballon: je schwerer die Karte, desto mehr; verstärkt doppelt. */
export function goldGeplatzt(g: Game, e: Enemy): void {
  g.verdieneAffengeld((GOLD_LOHN[g.map.def.schwierigkeit] ?? 2) * (e.fort ? 2 : 1));
}

// Lebendige Szene hinter dem Hauptmenü (13.1 Nr. 2): echter Kartenhintergrund, Affen bauen und rüsten auf,
// Ballons schweben den Weg entlang und platzen, Blätter wehen. Gezeichnet mit den Spiel-Zeichenfunktionen.
// Teil 4 (7.1): Türme nicken im Takt, kleine Ballons ziehen vorne vorbei, leichte Parallaxe, Herzbaum und Truhe reagieren auf Tippen.
import type { Content } from "@sim/content";
import { FIELD_W, FIELD_H, MapRuntime, type Blocker } from "@sim/map";
import { PK } from "@sim/entities";
import type { PathId, TowerDef } from "@sim/types";
import { CELL, INK, WORLD_H, WORLD_W, ellipse, gearPath, shade } from "./art";
import { drawBackground, drawHeartTree, drawSpriteDeco, isSpriteDeco } from "./worldArt";
import { drawShot, drawTower } from "./towerArt";
import { drawEnemy, lookFor, type EnemyLook } from "./enemyArt";
import { balloonBox, bodyLift } from "./balloonArt";
import { drawBanana } from "./bananaArt";
import { ART_COLOR } from "./effects";
import { ENEMY_VIS, TOWER_VIS } from "./renderer";

const SCENE_MAP = "M01";
const TOWER_POOL = ["T01", "T11", "T20", "T13", "T21", "T18", "T02", "T14"];
const ENEMY_POOL = ["R01", "R02", "R03", "R04", "R05", "R06", "R07", "R09", "R12", "R14"];
const PATHS: PathId[] = ["A", "B", "C"];
/** Mögliche Plätze der Truhe (Weltpunkte neben dem Weg); genommen wird der erste, den keine Bedienung verdeckt. */
const TRUHEN = [[1075, 548], [1470, 590], [1290, 250], [560, 330], [1480, 250]];
/** Größter Versatz des Bodens durch die Parallaxe (Weltpunkte); vorne bewegt sich alles dreimal so weit. */
const SCHWENK = 7;

interface STower { def: TowerDef; x: number; y: number; r: number; levels: Record<PathId, number>; aim: number; shotAt: number; cd: number; bornAt: number; upAt: number; goneAt: number; slot: number; seed: number }
interface SEnemy { id: number; look: EnemyLook; path: number; dist: number; speed: number; hp: number; flashAt: number; x: number; y: number; dir: number; dead: boolean }
interface SShot { def: TowerDef; kind: number; x: number; y: number; sx: number; sy: number; target: SEnemy; tx: number; ty: number; speed: number; color: string; k: number; dur: number; z: number; ang: number }
/** shape: 0 Funke, 1 Gummifetzen, 2 Banane (Beute) */
interface Bit { x: number; y: number; vx: number; vy: number; rot: number; vr: number; t: number; life: number; color: string; shape: 0 | 1 | 2 }
/** Ballon, der im Vordergrund vorbeizieht. */
interface Zieher { look: EnemyLook; x: number; y: number; v: number; ph: number; s: number }
interface Leaf { x: number; y: number; vx: number; vy: number; rot: number; vr: number; s: number; ph: number; color: string }

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function angDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Bauplätze der Szene neben dem ersten Weg, links und rechts der Mitte (dort stehen Logo und Knöpfe).
 * `probe` ist der Turm mit dem größten Fußabdruck: Was für ihn passt, passt für jeden.
 */
export function sceneSlots(rt: MapRuntime, probe: TowerDef): { x: number; y: number }[] {
  const p = rt.paths[0];
  const out = [0, 0, 0];
  const taken: Blocker[] = [];
  const none = new Set<string>();
  for (let d = 1.5; d < p.length - 2; d += 0.7) {
    p.sample(d, out);
    const nx = -Math.sin(out[2]), ny = Math.cos(out[2]);
    let placed = false;
    for (const off of [1.8, 2.4]) {
      for (const side of [1, -1]) {
        const x = out[0] + nx * off * side, y = out[1] + ny * off * side;
        if (Math.abs(x - FIELD_W / 2) < 8 && y > 2.5 && y < 14) continue;
        if (x < 3 || x > FIELD_W - 3 || y < 2.4 || y > FIELD_H - 2) continue;
        if (taken.some((b) => Math.hypot(b.x - x, b.y - y) < 3.3)) continue;
        if (rt.checkPlacement(probe, x, y, taken, none)) continue;
        taken.push({ x, y, r: 0.8 });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  // Höchstens 8 Plätze, gleichmäßig verteilt
  const n = Math.min(8, taken.length);
  const slots: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i++) { const t = taken[Math.floor((i * taken.length) / n)]; slots.push({ x: t.x, y: t.y }); }
  return slots;
}

/** Die Karte hinter dem Hauptmenü. */
export const SCENE_MAP_ID = SCENE_MAP;

export class MenuScene {
  private c: CanvasRenderingContext2D;
  private rt: MapRuntime;
  private bg: HTMLCanvasElement | null = null;
  private sprites = new Map<string, { cv: HTMLCanvasElement; w: number; h: number; ox: number; oy: number }>();
  private slots: { x: number; y: number }[] = [];
  private towers: STower[] = [];
  private enemies: SEnemy[] = [];
  private shots: SShot[] = [];
  private bits: Bit[] = [];
  private leaves: Leaf[] = [];
  private t = 0;
  private last = 0;
  private raf = 0;
  private nextSpawn = 0.2;
  private nextEvent = 2.4;
  private eventN = 0;
  private uid = 1;
  private rand: () => number;
  // Ansicht: Welt so skaliert, dass sie den Bildschirm füllt (Ränder werden beschnitten)
  private w = 0; private h = 0; private dpr = 1; private s = 1; private ox = 0; private oy = 0;
  private running = false;
  private zieher: Zieher[] = [];
  /** Parallaxe: Ziel und geglätteter Stand, je −1 bis 1. */
  private zielX = 0; private zielY = 0; private px = 0; private py = 0;
  private baumAn = -9;
  private truhe: { x: number; y: number } | null = null;
  private truheAn = -9;
  private onVis = () => { if (document.hidden) this.halt(); else if (this.running) this.kick(); };

  constructor(private cv: HTMLCanvasElement, private content: Content, private opts: { still: boolean; dprCap: number; parallaxe?: boolean }) {
    this.c = cv.getContext("2d", { alpha: false })!;
    this.rt = new MapRuntime(content.map.get(SCENE_MAP)!);
    this.rand = rng((Math.random() * 2 ** 31) | 0);
    this.findSlots();
    this.fillTowers();
    for (let i = 0; i < 26; i++) this.leaves.push(this.newLeaf(true));
    for (let i = 0; i < 4; i++) this.zieher.push(this.neuerZieher(i));
    // Vorlauf, damit schon Rostlinge unterwegs sind, wenn das Menü erscheint
    for (let i = 0; i < 240; i++) this.update(1 / 30);
    document.addEventListener("visibilitychange", this.onVis);
  }

  resize(w: number, h: number): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, this.opts.dprCap);
    this.w = w; this.h = h;
    this.cv.width = Math.max(1, Math.round(w * this.dpr));
    this.cv.height = Math.max(1, Math.round(h * this.dpr));
    // Etwas größer als nötig, damit die Parallaxe keinen Rand zeigt
    this.s = Math.max(w / WORLD_W, h / WORLD_H) * (this.schwenkt ? 1.022 : 1);
    // Schmale Fenster zeigen nur einen Ausschnitt: so weit rechts, dass der Herzbaum im Bild steht
    const vw = w / this.s;
    const cx = Math.max(WORLD_W / 2, Math.min(this.rt.def.herzbaum[0] * CELL + 135 - vw / 2, WORLD_W - vw / 2 - SCHWENK - 2));
    this.ox = w / 2 - cx * this.s;
    this.oy = (h - WORLD_H * this.s) / 2;
    this.bg = null;
    this.sprites.clear();
    if (!this.running || this.opts.still) this.draw();
  }

  private get schwenkt(): boolean { return !!this.opts.parallaxe && !this.opts.still; }

  /** Zeiger oder Neigung, je −1 bis 1: verschiebt den Boden ein wenig und den Vordergrund mehr. */
  zeiger(x: number, y: number): void {
    if (!this.schwenkt) return;
    this.zielX = Math.max(-1, Math.min(1, x)); this.zielY = Math.max(-1, Math.min(1, y));
  }

  /** Mitte von Herzbaum und Truhe in CSS-Pixeln. `belegt`: Rechtecke der Bedienung, unter denen die Truhe nicht stehen darf. */
  orte(belegt: { left: number; top: number; right: number; bottom: number }[]): { baum: { x: number; y: number } | null; truhe: { x: number; y: number } | null } {
    const zu = (x: number, y: number) => ({ x: this.ox + x * this.s, y: this.oy + y * this.s });
    const frei = (p: { x: number; y: number }, r: number) => p.x > r && p.y > r && p.x < this.w - r && p.y < this.h - r && !belegt.some((b) => p.x > b.left - r && p.x < b.right + r && p.y > b.top - r && p.y < b.bottom + r);
    const [bx, by] = this.rt.def.herzbaum;
    const baum = zu(bx * CELL, by * CELL - 62);
    const t = TRUHEN.find(([x, y]) => frei(zu(x, y - 16), 34));
    this.truhe = t ? { x: t[0], y: t[1] } : null;
    if (this.opts.still) this.draw();
    return { baum: baum.x > 0 && baum.x < this.w ? baum : null, truhe: this.truhe ? zu(this.truhe.x, this.truhe.y - 16) : null };
  }

  /** Herzbaum angetippt: Er wackelt und lässt ein paar Blätter fallen. */
  tippBaum(): void {
    this.baumAn = this.t;
    const [bx, by] = this.rt.def.herzbaum;
    for (let i = 0; i < 4; i++) {
      const l = this.newLeaf(false);
      l.x = bx * CELL + (this.rand() - 0.5) * 120; l.y = by * CELL - 120 - this.rand() * 40; l.vx = (this.rand() - 0.6) * 40; l.vy = 46 + this.rand() * 26; l.color = i ? "#4FC36A" : "#FF8FB1";
      this.leaves.push(l);
    }
    while (this.leaves.length > 60) this.leaves.shift();
  }

  /** Truhe angetippt: Der Deckel springt kurz auf, Funken fliegen. */
  tippTruhe(): void {
    if (!this.truhe) return;
    this.truheAn = this.t;
    this.burst(this.truhe.x, this.truhe.y - 34, 10, ["#FFE28A", "#FFC93C", "#FFFFFF"], 0, 250);
  }

  start(): void {
    this.running = true;
    if (this.opts.still) { this.draw(); return; }
    this.kick();
  }

  private kick(): void {
    cancelAnimationFrame(this.raf);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private halt(): void { cancelAnimationFrame(this.raf); this.raf = 0; }

  dispose(): void {
    this.running = false;
    this.halt();
    document.removeEventListener("visibilitychange", this.onVis);
  }

  private loop = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  // ---------------- Aufbau ----------------

  private findSlots(): void {
    this.slots = sceneSlots(this.rt, this.content.tower.get("T13")!);
  }

  private pickDef(): TowerDef {
    const ids = TOWER_POOL.filter((id) => this.content.tower.has(id));
    return this.content.tower.get(ids[Math.floor(this.rand() * ids.length)])!;
  }

  private fillTowers(): void {
    // Ein Platz bleibt frei: dort wird gleich gebaut
    for (let i = 0; i < this.slots.length - 1; i++) this.addTower(i, -10);
  }

  private addTower(slot: number, bornAt: number): STower {
    const def = this.pickDef();
    const { x, y } = this.slots[slot];
    const levels: Record<PathId, number> = { A: 0, B: 0, C: 0 };
    const main = PATHS[Math.floor(this.rand() * 3)];
    levels[main] = Math.floor(this.rand() * 4);
    const side = PATHS.filter((q) => q !== main)[Math.floor(this.rand() * 2)];
    levels[side] = Math.floor(this.rand() * 3);
    const r = { klein: 0.45, mittel: 0.6, gross: 0.8 }[def.fussabdruck];
    const tw: STower = { def, x, y, r, levels, aim: -0.4 + this.rand() * 0.8, shotAt: -9, cd: this.rand(), bornAt, upAt: -9, goneAt: 0, slot, seed: this.uid++ };
    this.towers.push(tw);
    return tw;
  }

  private newLeaf(anywhere: boolean): Leaf {
    const colors = ["#4FC36A", "#8BD450", "#2FBF71", "#C9E86B", "#E0A23C"];
    return {
      x: anywhere ? this.rand() * WORLD_W : -40 - this.rand() * 200,
      y: anywhere ? this.rand() * WORLD_H : -40 + this.rand() * WORLD_H * 0.8,
      vx: 30 + this.rand() * 45, vy: 14 + this.rand() * 22,
      rot: this.rand() * 6.28, vr: (this.rand() - 0.5) * 2.4,
      s: 7 + this.rand() * 8, ph: this.rand() * 6.28,
      color: colors[Math.floor(this.rand() * colors.length)],
    };
  }

  private neuerZieher(i: number, links = false): Zieher {
    const ids = ENEMY_POOL.slice(0, 5).filter((id) => this.content.units.has(id));
    const u = this.content.units.get(ids[Math.floor(this.rand() * ids.length)])!;
    return { look: lookFor(this.content, u, u.radius * CELL * ENEMY_VIS), x: links ? -80 - this.rand() * 260 : (i + 0.4) * (WORLD_W / 4), y: 130 + this.rand() * 520, v: 20 + this.rand() * 16, ph: this.rand() * 6.28, s: 1.3 + this.rand() * 0.45 };
  }

  // ---------------- Ablauf ----------------

  private update(dt: number): void {
    this.t += dt;
    const zug = Math.min(1, dt * 4);
    this.px += (this.zielX - this.px) * zug; this.py += (this.zielY - this.py) * zug;
    this.zieher.forEach((z, i) => { z.x += z.v * dt; if (z.x > WORLD_W + 90) this.zieher[i] = this.neuerZieher(i, true); });
    const t = this.t;
    // Rostlinge kommen in lockeren Abständen
    this.nextSpawn -= dt;
    if (this.nextSpawn <= 0) {
      this.nextSpawn = 0.8 + this.rand() * 1.1;
      this.spawn();
    }
    const out = [0, 0, 0];
    for (const e of this.enemies) {
      const p = this.rt.paths[e.path];
      e.dist += e.speed * dt;
      p.sample(e.dist, out);
      e.x = out[0]; e.y = out[1]; e.dir = out[2];
      if (e.dist >= p.length) e.dead = true;
    }
    // Bauen und Aufrüsten im Wechsel
    this.nextEvent -= dt;
    if (this.nextEvent <= 0) {
      this.nextEvent = 2.2 + this.rand() * 1.2;
      this.event();
    }
    for (const tw of this.towers) this.stepTower(tw, dt);
    this.towers = this.towers.filter((tw) => !(tw.goneAt > 0 && t - tw.goneAt > 0.3));
    for (const sh of this.shots) this.stepShot(sh, dt);
    this.shots = this.shots.filter((sh) => sh.k < 1);
    this.enemies = this.enemies.filter((e) => !e.dead);
    for (const b of this.bits) {
      b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 900 * dt; b.rot += b.vr * dt;
    }
    this.bits = this.bits.filter((b) => b.t < b.life);
    for (let i = 0; i < this.leaves.length; i++) {
      const lf = this.leaves[i];
      lf.x += (lf.vx + Math.sin(t * 0.9 + lf.ph) * 25) * dt;
      lf.y += (lf.vy + Math.sin(t * 2.1 + lf.ph) * 18) * dt;
      lf.rot += lf.vr * dt;
      if (lf.x > WORLD_W + 40 || lf.y > WORLD_H + 40) { if (this.leaves.length > 26) this.leaves.splice(i--, 1); else this.leaves[i] = this.newLeaf(false); }
    }
  }

  private spawn(): void {
    const ids = ENEMY_POOL.filter((id) => this.content.units.has(id) && this.content.enemy.has(id));
    const id = ids[Math.floor(this.rand() * ids.length)];
    const u = this.content.units.get(id)!;
    const e = this.content.enemy.get(id)!;
    const look: EnemyLook = lookFor(this.content, u, u.radius * CELL * ENEMY_VIS);
    const path = Math.floor(this.rand() * this.rt.paths.length);
    this.enemies.push({ id: this.uid++, look, path, dist: 0, speed: 0.9 + Math.min(3, u.tempo) * 0.55, hp: 2 + Math.floor(this.rand() * 4), flashAt: -9, x: 0, y: 0, dir: 0, dead: false });
  }

  private event(): void {
    const t = this.t;
    const n = this.eventN++;
    const free = this.slots.map((_, i) => i).filter((i) => !this.towers.some((tw) => tw.slot === i));
    if (n % 2 === 0 && free.length) {
      const tw = this.addTower(free[Math.floor(this.rand() * free.length)], t);
      tw.levels = { A: 0, B: 0, C: 0 };
      this.burst(tw.x * CELL, tw.y * CELL + 6, 9, ["#D9C59A", "#BFA77A", "#FFF6E5"], 0, 180);
      return;
    }
    if (n % 2 === 0) {
      // Alles bebaut: einen Turm abbauen, damit beim nächsten Mal wieder gebaut wird
      const alive = this.towers.filter((tw) => tw.goneAt === 0);
      const tw = alive[Math.floor(this.rand() * alive.length)];
      if (tw) { tw.goneAt = t; this.burst(tw.x * CELL, tw.y * CELL - 20, 6, ["#FFC93C"], 1, 260); }
      return;
    }
    const can = this.towers.filter((tw) => tw.goneAt === 0 && tw.levels.A + tw.levels.B + tw.levels.C < 6);
    const tw = can[Math.floor(this.rand() * can.length)];
    if (!tw) return;
    const used = PATHS.filter((q) => tw.levels[q] > 0);
    const opts = used.length >= 2 ? used : PATHS;
    const p = opts[Math.floor(this.rand() * opts.length)];
    if (tw.levels[p] < 5) tw.levels[p]++;
    tw.upAt = t;
    this.burst(tw.x * CELL, tw.y * CELL - tw.r * CELL, 8, ["#FFC93C", "#19D3C5", "#FFFFFF"], 0, 240);
  }

  private stepTower(tw: STower, dt: number): void {
    if (tw.goneAt > 0 || this.t - tw.bornAt < 0.4) return;
    const range = Math.min(Number(tw.def.reichweite) || 4, 6.5) + 0.4;
    let best: SEnemy | null = null;
    for (const e of this.enemies) {
      if (e.dead || Math.hypot(e.x - tw.x, e.y - tw.y) > range) continue;
      if (e.look.flying && !tw.def.angriff.trifft.includes("luft")) continue;
      if (!best || e.dist > best.dist) best = e;
    }
    if (!best) { tw.aim += angDiff(tw.aim, -0.4 + Math.sin(this.t * 0.5 + tw.seed) * 0.5) * Math.min(1, dt * 2); return; }
    const want = Math.atan2(best.y - tw.y, best.x - tw.x);
    tw.aim += angDiff(tw.aim, want) * Math.min(1, dt * 10);
    tw.cd -= dt;
    if (tw.cd > 0 || Math.abs(angDiff(tw.aim, want)) > 0.35) return;
    const rate = Math.max(0.45, Math.min(1.6, Number(tw.def.angriff.rate) || 1));
    tw.cd = 1 / rate * (0.8 + this.rand() * 0.5) + 0.25;
    tw.shotAt = this.t;
    const typ = tw.def.angriff.typ;
    const kind = typ === "wurf" ? PK.wurf : typ === "verfolgend" ? PK.verfolgend : typ === "prallend" ? PK.prallend : PK.gerade;
    const sx = tw.x + Math.cos(want) * tw.r * 0.8, sy = tw.y + Math.sin(want) * tw.r * 0.8 - 0.2;
    const d = Math.hypot(best.x - sx, best.y - sy);
    const speed = kind === PK.wurf ? 0 : Math.max(9, Number(tw.def.angriff.projektilTempo) || 12);
    this.shots.push({ def: tw.def, kind, x: sx, y: sy, sx, sy, target: best, tx: best.x, ty: best.y, speed, color: ART_COLOR[tw.def.angriff.art] || "#B8C0CC", k: 0, dur: kind === PK.wurf ? Math.max(0.5, Math.min(1.1, d / 7)) : d / speed, z: 0, ang: want });
  }

  private stepShot(sh: SShot, dt: number): void {
    if (!sh.target.dead) { sh.tx = sh.target.x; sh.ty = sh.target.y; }
    sh.k = Math.min(1, sh.k + dt / Math.max(0.05, sh.dur));
    const px = sh.x, py = sh.y;
    sh.x = sh.sx + (sh.tx - sh.sx) * sh.k;
    sh.y = sh.sy + (sh.ty - sh.sy) * sh.k;
    sh.z = sh.kind === PK.wurf ? Math.sin(sh.k * Math.PI) * 2.2 : 0;
    if (Math.hypot(sh.x - px, sh.y - py) > 1e-4) sh.ang = Math.atan2(sh.y - py, sh.x - px);
    if (sh.k >= 1 && !sh.target.dead) this.hit(sh.target, sh);
  }

  private hit(e: SEnemy, sh: SShot): void {
    e.hp--;
    e.flashAt = this.t;
    const x = e.x * CELL, y = e.y * CELL - bodyLift(e.look);
    this.burst(x, y, 3, [sh.color, "#FFFFFF"], 0, 160);
    if (e.hp > 0) return;
    e.dead = true;
    // Platzt in Gummifetzen der Schichtfarbe und lässt eine Banane fallen
    this.burst(x, y, 7, [e.look.color], 1, 220);
    this.bits.push({ x, y: y - 6, vx: (this.rand() - 0.5) * 60, vy: -380, rot: 0, vr: 0, t: 0, life: 0.75, color: "#FFC93C", shape: 2 });
  }

  private burst(x: number, y: number, n: number, colors: string[], shape: 0 | 1, power: number): void {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (this.rand() - 0.5) * 2.6;
      const v = power * (0.5 + this.rand() * 0.7);
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: this.rand() * 6, vr: (this.rand() - 0.5) * 14, t: 0, life: 0.45 + this.rand() * 0.35, color: colors[i % colors.length], shape });
    }
  }

  // ---------------- Zeichnen ----------------

  /** Überstand des Hintergrundbilds in Bildpunkten, damit die Parallaxe keinen Rand zeigt. */
  private get ueberstand(): number { return this.schwenkt ? Math.ceil(SCHWENK * this.s * this.dpr) + 1 : 0; }

  private paintBg(): HTMLCanvasElement {
    const cv = document.createElement("canvas");
    const m = this.ueberstand, k = this.s * this.dpr;
    cv.width = this.cv.width + m * 2; cv.height = this.cv.height + m * 2;
    const c = cv.getContext("2d", { alpha: false })!;
    c.fillStyle = "#17603f";
    c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(k, 0, 0, k, this.ox * this.dpr + m, this.oy * this.dpr + m);
    c.lineJoin = "round"; c.lineCap = "round";
    const def = this.rt.def;
    drawBackground(c, this.rt, new Set());
    const items: { y: number; draw: () => void }[] = [];
    def.deko.forEach((d, i) => { if (isSpriteDeco(d)) items.push({ y: d.position[1], draw: () => drawSpriteDeco(c, def, i) }); });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    return cv;
  }

  private enemySprite(L: EnemyLook, face: number, blink: boolean) {
    const key = L.id + ":" + face + ":" + (blink ? 1 : 0);
    let sp = this.sprites.get(key);
    if (sp) return sp;
    const k = this.s * this.dpr;
    const { w, h, ox, oy } = balloonBox(L);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.ceil(w * k)); cv.height = Math.max(1, Math.ceil(h * k));
    const cc = cv.getContext("2d")!;
    cc.setTransform(k, 0, 0, k, ox * k, oy * k);
    cc.lineJoin = "round"; cc.lineCap = "round";
    drawEnemy(cc, L, 0, { face, blink, detail: L.size * this.s >= 26 });
    sp = { cv, w, h, ox, oy };
    this.sprites.set(key, sp);
    return sp;
  }

  private draw(): void {
    if (!this.w) return;
    const c = this.c;
    if (!this.bg) this.bg = this.paintBg();
    const k = this.s * this.dpr, m = this.ueberstand;
    // Der Boden wandert gegen den Zeiger, der Vordergrund dreimal so weit
    const vx = -this.px * SCHWENK * k, vy = -this.py * SCHWENK * 0.6 * k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, Math.round(vx) - m, Math.round(vy) - m);
    c.setTransform(k, 0, 0, k, this.ox * this.dpr + vx, this.oy * this.dpr + vy);
    c.lineJoin = "round"; c.lineCap = "round";
    const t = this.t;
    // Figuren nach y sortiert
    const figs: { y: number; draw: () => void }[] = [];
    for (const tw of this.towers) figs.push({ y: tw.y, draw: () => this.drawTowerFig(c, tw) });
    for (const e of this.enemies) figs.push({ y: e.y, draw: () => this.drawEnemyFig(c, e) });
    const [bx, by] = this.rt.def.herzbaum, ba = t - this.baumAn;
    figs.push({ y: by, draw: () => drawHeartTree(c, bx * CELL, by * CELL, t, ba < 0.7 ? 1.4 * (1 - ba / 0.7) : 0, 1) });
    if (this.truhe) { const tr = this.truhe; figs.push({ y: tr.y / CELL, draw: () => drawTruhe(c, tr.x, tr.y, t, t - this.truheAn) }); }
    figs.sort((a, b) => a.y - b.y);
    for (const f of figs) f.draw();
    for (const sh of this.shots) {
      const x = sh.x * CELL, y = sh.y * CELL;
      if (sh.kind === PK.wurf) {
        c.fillStyle = "rgba(0,0,0,0.22)";
        ellipse(c, x, y + 2, 6, 2.6); c.fill();
        c.save(); c.translate(x, y - 14 - sh.z * CELL); c.rotate(t * 9);
        drawShot(c, sh.def, sh.kind, sh.color, t);
        c.restore();
        continue;
      }
      c.save(); c.translate(x, y - 14); c.rotate(sh.ang);
      drawShot(c, sh.def, sh.kind, sh.color, t);
      c.restore();
    }
    for (const b of this.bits) {
      const a = 1 - b.t / b.life;
      c.globalAlpha = Math.max(0, Math.min(1, a * 1.6));
      c.save(); c.translate(b.x, b.y); c.rotate(b.rot);
      if (b.shape === 1) {
        c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(0, -4, 5, 0); c.lineTo(3.8, 2.1); c.quadraticCurveTo(0, -1.6, -4, 1.9); c.closePath();
        c.fillStyle = b.color; c.fill(); c.lineWidth = 1.2; c.strokeStyle = shade(b.color, -0.45); c.stroke();
      } else if (b.shape === 2) {
        drawBanana(c, 0, 0, 17, 0, { line: 3 });
      } else {
        c.fillStyle = b.color; c.fillRect(-2.5, -2.5, 5, 5);
      }
      c.restore();
    }
    c.globalAlpha = 1;
    // Vordergrund: Ballons und Blätter
    c.setTransform(k, 0, 0, k, this.ox * this.dpr + vx * 3, this.oy * this.dpr + vy * 3);
    for (const z of this.zieher) {
      const sp = this.enemySprite(z.look, 1, (t * 0.27 + z.ph) % 1 < 0.03);
      c.save();
      c.translate(z.x, z.y + Math.sin(t * 0.8 + z.ph) * 16);
      c.rotate(Math.sin(t * 0.9 + z.ph) * 0.07);
      c.scale(z.s, z.s);
      c.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h);
      c.restore();
    }
    for (const lf of this.leaves) {
      c.save();
      c.translate(lf.x, lf.y);
      c.rotate(lf.rot + Math.sin(t * 3 + lf.ph) * 0.5);
      c.beginPath();
      c.moveTo(-lf.s, 0);
      c.quadraticCurveTo(0, -lf.s * 0.6, lf.s, 0);
      c.quadraticCurveTo(0, lf.s * 0.6, -lf.s, 0);
      c.fillStyle = lf.color; c.fill();
      c.lineWidth = 1.6; c.strokeStyle = "rgba(43,45,66,0.75)"; c.stroke();
      c.beginPath(); c.moveTo(-lf.s * 0.8, 0); c.lineTo(lf.s * 0.7, 0); c.strokeStyle = "rgba(20,90,52,0.6)"; c.lineWidth = 1; c.stroke();
      c.restore();
    }
  }

  private drawTowerFig(c: CanvasRenderingContext2D, tw: STower): void {
    const t = this.t;
    const R = tw.r * CELL * TOWER_VIS;
    let sx = 1, sy = 1, dy = 0, happy = 0;
    const pk = (t - tw.bornAt) / 0.35;
    if (pk >= 0 && pk < 1) {
      if (pk < 0.45) { const q = pk / 0.45; dy = -(1 - q * q) * 70; sy = 1.05; sx = 0.95; }
      else { const q = (pk - 0.45) / 0.55; sy = q < 0.35 ? 0.75 + (q / 0.35) * 0.37 : 1.12 - ((q - 0.35) / 0.65) * 0.12; sx = 2 - sy; }
    }
    const uk = (t - tw.upAt) / 0.5;
    if (uk >= 0 && uk < 1) {
      const s = 1 + 0.25 * Math.pow(1 - uk, 2) * Math.cos(uk * 9);
      sx *= s; sy *= s; happy = 1 - uk;
      dy += -Math.abs(Math.sin(uk * Math.PI * 2)) * 10 * (1 - uk);
    }
    // Nicken im Takt: Nachbarn wechseln sich ab
    if (!this.opts.still) { const n = Math.abs(Math.sin(t * 2.7 + (tw.slot % 2) * Math.PI / 2)); dy -= n * 2.6; sy *= 1 + n * 0.022; }
    if (tw.goneAt > 0) { const g = Math.min(1, (t - tw.goneAt) / 0.3); sx *= 1 - g; sy *= 1 - g; }
    c.fillStyle = "rgba(0,0,0,0.2)";
    ellipse(c, tw.x * CELL + 3, tw.y * CELL + 4, R * 1.15 * sx, R * 0.5 * sx); c.fill();
    c.save();
    c.translate(tw.x * CELL, tw.y * CELL + dy);
    drawTower(c, tw.def, R, { t, aim: tw.aim, shotAge: t - tw.shotAt, levels: tw.levels, scaleX: sx, scaleY: sy, happy, blinkSeed: tw.seed });
    c.restore();
  }

  private drawEnemyFig(c: CanvasRenderingContext2D, e: SEnemy): void {
    const t = this.t;
    const L = e.look;
    const x = e.x * CELL, y0 = e.y * CELL;
    const seed = e.id * 2.39;
    const bob = Math.sin(t * (L.flying ? 1.7 : 2.4) + seed) * (L.flying ? 2.6 : 1.3);
    const y = y0 + bob;
    c.fillStyle = L.flying ? "rgba(0,0,0,0.14)" : "rgba(0,0,0,0.2)";
    ellipse(c, x, y0 + 3, L.size * (L.flying ? 0.62 : 0.8), L.size * (L.flying ? 0.24 : 0.3)); c.fill();
    const face = Math.cos(e.dir) < -0.1 ? -1 : 1;
    const sp = this.enemySprite(L, face, (t * 0.31 + seed * 0.11) % 1 < 0.035);
    const fl = t - e.flashAt < 0.09;
    const lift = bodyLift(L), pivot = L.flying ? -lift : -lift * 0.35;
    c.save();
    c.translate(x, y + pivot);
    c.rotate(Math.sin(t * 1.3 + seed) * 0.05 - Math.cos(e.dir) * 0.03);
    if (fl) c.scale(1.1, 0.9);
    c.drawImage(sp.cv, -sp.ox, -sp.oy - pivot, sp.w, sp.h);
    c.restore();
  }
}

/** Samentruhe am Weg: Holz mit Kupferbeschlag und Zahnrad als Schloss. `an`: Sekunden seit dem Antippen (Deckel springt auf). */
function drawTruhe(c: CanvasRenderingContext2D, x: number, y: number, t: number, an: number): void {
  const auf = an < 1.4 ? Math.sin(Math.min(1, an / 0.18) * Math.PI / 2) * (an < 1.05 ? 1 : 1 - (an - 1.05) / 0.35) : 0;
  c.save();
  c.fillStyle = "rgba(0,0,0,0.22)";
  ellipse(c, x + 3, y + 3, 42, 13); c.fill();
  c.translate(x, y - (an < 0.4 ? Math.abs(Math.sin(an * 16)) * 5 * (1 - an / 0.4) : 0));
  c.lineWidth = 3.4; c.strokeStyle = INK; c.lineJoin = "round";
  if (auf > 0) {
    const g = c.createRadialGradient(0, -30, 4, 0, -34, 62);
    g.addColorStop(0, "rgba(255,226,138,.95)"); g.addColorStop(1, "rgba(255,226,138,0)");
    c.globalAlpha = auf; c.fillStyle = g; c.fillRect(-64, -98, 128, 98); c.globalAlpha = 1;
  }
  // Kasten
  c.beginPath(); c.moveTo(-33, -28); c.lineTo(33, -28); c.lineTo(30, 2); c.quadraticCurveTo(0, 7, -30, 2); c.closePath();
  c.fillStyle = "#9A6238"; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-31, -13); c.quadraticCurveTo(0, -9, 31, -13); c.strokeStyle = "rgba(43,45,66,.4)"; c.lineWidth = 2; c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3.4;
  // Deckel: klappt nach hinten auf
  c.save();
  c.translate(0, -28 - auf * 9); c.scale(1, 1 - auf * 0.55);
  c.beginPath(); c.moveTo(-35, 0); c.bezierCurveTo(-36, -26, -18, -31, 0, -31); c.bezierCurveTo(18, -31, 36, -26, 35, 0); c.closePath();
  c.fillStyle = "#B97B47"; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-27, -11); c.quadraticCurveTo(-22, -22, -8, -24); c.strokeStyle = "rgba(255,240,205,.6)"; c.lineWidth = 3; c.lineCap = "round"; c.stroke();
  c.strokeStyle = INK; c.lineWidth = 3;
  for (const s of [-1, 1]) { c.beginPath(); c.rect(s * 21 - 4, -29.5, 8, 29); c.fillStyle = "#E0863C"; c.fill(); c.stroke(); }
  c.restore();
  for (const s of [-1, 1]) { c.beginPath(); c.rect(s * 21 - 4, -27, 8, 30); c.fillStyle = "#E0863C"; c.fill(); c.stroke(); }
  // Zahnrad-Schloss
  gearPath(c, 0, -26, 11, 8.4, 8, t * 0.5); c.fillStyle = "#FFC93C"; c.fill(); c.stroke();
  c.beginPath(); c.arc(0, -26, 3.2, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
  c.restore();
}

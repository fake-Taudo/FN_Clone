// Partikel und schwebende Texte (4.5). Fester Pool, keine Allokationen pro Frame.
import { INK, ellipse, gearPath, rrect, shade, type Ctx } from "./art";
import { drawBanana } from "./bananaArt";

/** #RRGGBB mit Deckkraft als rgba(). */
function rgbaHex(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export enum PK { Shard, Spark, Dust, Smoke, Confetti, Ring, Leaf, Gear, Text, Flash, Coin, Puff, Flame, Crystal, Bubble, Petal, Fireball, Glint, Zig, Fetzen, Pflaster, Segment }

class Particle {
  alive = false;
  kind: PK = PK.Spark;
  x = 0; y = 0; z = 0;      // z = Höhe über Boden (Bogenflug)
  vx = 0; vy = 0; vz = 0;
  g = 0;                    // Schwerkraft auf z
  rot = 0; vr = 0;
  size = 1;
  t = 0; life = 1;
  color = "#fff";
  color2 = "";
  text = "";
  value = 0;
  born = 0;
  /** Wichtiger Effekt (Boss, Phasenwechsel, Level-Up): wird nicht verdrängt. */
  prio = false;
}

const POOL = 2000;
const HITS_PER_FRAME = 24;
const HIT_GAP = 0.07;
const BOLTS = 96;

/** Blitz-/Bogenlinie (Kettenblitz, Zweitschaden): Punktefolge in Welt-Pixeln. */
interface Bolt { alive: boolean; pts: number[]; color: string; t: number; life: number; w: number; seed: number; jag: number }

/** Farben der Schadensarten (für Blitze, Pulse, Zonen). */
export const ART_COLOR: Record<string, string> = {
  stich: "#E9ECEF", wucht: "#F4A261", energie: "#4CC9F0", hitze: "#FF7A3D", frost: "#8ECAE6", saeure: "#8BD450", explosion: "#FFB703", natur: "#2FBF71",
};

/** Explosionsgröße (15.1: Feuerball + Rauchring + Funken in 3 Größen) nach Radius in Zellen. */
export function explosionSize(rCells: number): 0 | 1 | 2 { return rCells < 1.2 ? 0 : rCells < 2.4 ? 1 : 2; }

export class Effects {
  private pool: Particle[] = [];
  private free: number[] = [];
  /** Partikelmenge: 1 = viel, 0,7 = normal, 0,4 = wenig. */
  density = 1;
  reduceMotion = false;
  private now = 0;
  private textTimes: number[] = [];
  private bolts: Bolt[] = [];
  /** Gerade wird ein wichtiger Effekt erzeugt (verdrängt bei vollem Pool gewöhnliche Partikel). */
  private prioMode = false;
  /** Treffer-Drossel: letzter Effekt je Rostling und Anzahl in diesem Frame. */
  private hitSeen = new Map<number, number>();
  private hitsThisFrame = 0;
  /** Platzer in diesem Frame: unter Last nur noch 2 Fetzen je Platzer (5.8). */
  private popsThisFrame = 0;

  constructor() {
    for (let i = 0; i < POOL; i++) { this.pool.push(new Particle()); this.free.push(POOL - 1 - i); }
    for (let i = 0; i < BOLTS; i++) this.bolts.push({ alive: false, pts: [], color: "#fff", t: 0, life: 0.15, w: 3, seed: 0, jag: 1 });
  }

  /** Gezackte Linie durch alle Punkte (x0,y0,x1,y1,…) in Welt-Pixeln. */
  bolt(pts: number[], color: string, life = 0.16, w = 3.5, jag = 1): void {
    if (pts.length < 4) return;
    const b = this.bolts.find((x) => !x.alive);
    if (!b) return;
    b.alive = true; b.pts = pts; b.color = color; b.t = 0; b.life = life; b.w = w; b.seed = Math.random() * 100; b.jag = jag;
  }

  /** Explosion: Ring, Funken, Staub. */
  boom(x: number, y: number, r: number, color: string): void {
    this.ring(x, y, color, r * 2, 0.35, 7);
    this.ring(x, y, "#FFF6E5", r * 1.3, 0.22, 4);
    this.sparks(x, y - 6, 6, color, 0, 0, 220);
    this.dust(x, y, 5, "#C9B79C", r * 0.5);
  }

  /** Eisblock zerspringt in Scherben. */
  shatter(x: number, y: number): void {
    const k = this.n(7);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Shard, x, y);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      p.vx = Math.cos(a) * (90 + Math.random() * 80); p.vy = Math.sin(a) * 40; p.vz = 160 + Math.random() * 90; p.g = 620; p.z = 10;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 14; p.size = 4 + Math.random() * 3; p.life = 0.6; p.color = i % 2 ? "#BDE8FF" : "#E8F7FF";
    }
  }

  private spawn(kind: PK, x: number, y: number): Particle | null {
    let i = this.free.pop();
    if (i === undefined) {
      if (!this.prioMode) return null;
      i = this.victim();
      if (i < 0) return null;
    }
    const p = this.pool[i];
    p.alive = true; p.kind = kind; p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.g = 0;
    p.rot = 0; p.vr = 0; p.size = 1; p.t = 0; p.life = 1; p.color = "#fff"; p.color2 = ""; p.text = ""; p.value = 0; p.born = this.now;
    p.prio = this.prioMode;
    return p;
  }

  /** Voller Pool: das gewöhnliche Partikel, das am weitesten abgelaufen ist, macht Platz. */
  private victim(): number {
    let best = -1, bk = -1;
    for (let i = 0; i < POOL; i++) {
      const p = this.pool[i];
      if (p.prio || p.kind === PK.Text || p.kind === PK.Coin) continue;
      const k = p.t / p.life;
      if (k > bk) { bk = k; best = i; }
    }
    return best;
  }

  /** Wichtige Effekte (15.3: Boss, Phasenwechsel, Level-Up) haben Vorrang vor dem Partikel-Budget. */
  important(f: () => void): void {
    const was = this.prioMode;
    this.prioMode = true;
    try { f(); } finally { this.prioMode = was; }
  }

  private n(base: number): number {
    // Qualitätsstufen skalieren die Menge; wichtige Effekte werden höchstens auf 70 % gekürzt
    const d = this.prioMode ? Math.max(0.7, this.density) : this.density;
    return Math.max(1, Math.round(base * d * (this.reduceMotion ? 0.5 : 1)));
  }

  /** Aktive Partikel (für ?perf=1). */
  get live(): number { return POOL - this.free.length; }

  clear(): void {
    for (let i = 0; i < POOL; i++) if (this.pool[i].alive) { this.pool[i].alive = false; this.free.push(i); }
    for (const b of this.bolts) b.alive = false;
  }

  // ---------- Bausteine ----------

  /** Hülle platzt ab: Platte fliegt mit Rotation im Bogen davon. */
  shard(x: number, y: number, color: string, dx = 0, dy = 0): void {
    const k = this.n(2);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Shard, x, y);
      if (!p) return;
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.2 + (dx === 0 && dy === 0 ? Math.random() * 6.28 : 0);
      const sp = 60 + Math.random() * 70;
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.6; p.vz = 120 + Math.random() * 90; p.g = 520;
      p.z = 10; p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 18;
      p.size = 5 + Math.random() * 3; p.life = 0.45 + Math.random() * 0.15; p.color = color;
    }
  }

  /**
   * Ballon platzt: 5–8 Gummifetzen in Schichtfarbe fliegen aus der Körpermitte und welken in 0,5 s (5.2 Punkt 2).
   * Unter Last (viele Platzer im Frame oder voller Pool) nur 2. `big` vergrößert die Fetzen (Zeppeline).
   */
  fetzen(x: number, y: number, color: string, big = 1): void {
    this.popsThisFrame++;
    const busy = this.popsThisFrame > 10 || this.free.length < POOL * 0.25;
    const k = busy ? 2 : Math.max(2, Math.min(8, this.n(5 + Math.floor(Math.random() * 4))));
    const a0 = Math.random() * 6.28;
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Fetzen, x, y);
      if (!p) return;
      const a = a0 + (i / k) * 6.28 + (Math.random() - 0.5) * 0.7;
      const sp = (70 + Math.random() * 80) * big;
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.7 - 20;
      p.rot = a; p.vr = (Math.random() - 0.5) * 14;
      p.size = (3.2 + Math.random() * 2.6) * big; p.life = 0.42 + Math.random() * 0.1; p.color = color;
      p.value = Math.random() < 0.5 ? 1 : -1; // Krümmung
    }
    if (!busy && !this.reduceMotion) { const r = this.spawn(PK.Ring, x, y); if (r) { r.size = 26 * big; r.life = 0.14; r.value = 2.5; r.color = "#FFFFFF"; } }
  }

  /**
   * Zeppelin- oder Luftschiff-Rumpf zerfällt (5.7): n gewölbte Rumpfsegmente mit Rippe fliegen aus der Mitte
   * im Bogen davon, drehen sich, schlagen auf und verblassen. (x, y) = Bodenpunkt, lift = Höhe der Rumpfmitte.
   */
  segmente(x: number, y: number, lift: number, len: number, hh: number, color: string, n = 5): void {
    const k = Math.max(3, this.n(n));
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Segment, x + (i / (k - 1) - 0.5) * len * 0.8, y);
      if (!p) return;
      const side = i / (k - 1) - 0.5;
      p.z = lift; p.vz = 90 + Math.random() * 120; p.g = 380;
      p.vx = side * 260 + (Math.random() - 0.5) * 60; p.vy = (Math.random() - 0.5) * 50;
      p.rot = (Math.random() - 0.5) * 0.6; p.vr = (Math.random() - 0.5) * 7;
      p.size = Math.max(8, (len / k) * 0.55); p.value = hh * (0.55 + Math.random() * 0.35);
      p.life = 1.0 + Math.random() * 0.3; p.color = color;
    }
  }

  /**
   * Flickballon heilt (5.5): ein grünes Pflaster mit Pluszeichen fliegt im Bogen vom Heiler zum geheilten Ballon.
   * Ohne Heiler (Selbstflicken) springt es kurz über dem Ballon auf.
   */
  pflaster(x0: number, y0: number, x1: number, y1: number): void {
    const p = this.spawn(PK.Pflaster, x0, y0);
    if (!p) return;
    const life = x0 === x1 && y0 === y1 ? 0.45 : 0.55;
    p.life = life; p.vx = (x1 - x0) / life; p.vy = (y1 - y0) / life;
    p.g = 420; p.vz = (p.g * life) / 2;
    p.vr = (Math.random() - 0.5) * 4; p.rot = (Math.random() - 0.5) * 0.6; p.size = 6;
  }

  sparks(x: number, y: number, n = 4, color = "#FFE066", dx = 0, dy = 0, speed = 140): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Spark, x, y);
      if (!p) return;
      const base = dx || dy ? Math.atan2(dy, dx) : Math.random() * 6.28;
      const a = base + (Math.random() - 0.5) * (dx || dy ? 1.6 : 6.28);
      const sp = speed * (0.5 + Math.random() * 0.7);
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp;
      p.size = 2 + Math.random() * 2; p.life = 0.16 + Math.random() * 0.14; p.color = color;
    }
  }

  dust(x: number, y: number, n = 6, color = "#F4E6C8", r = 22): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Dust, x + (Math.random() - 0.5) * r, y + (Math.random() - 0.3) * r * 0.4);
      if (!p) return;
      const a = (i / k) * Math.PI * 2;
      p.vx = Math.cos(a) * 40; p.vy = Math.sin(a) * 14 - 6;
      p.size = 6 + Math.random() * 5; p.life = 0.4 + Math.random() * 0.2; p.color = color;
    }
  }

  smoke(x: number, y: number, n = 7): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Smoke, x + (Math.random() - 0.5) * 24, y - Math.random() * 20);
      if (!p) return;
      p.vx = (Math.random() - 0.5) * 30; p.vy = -20 - Math.random() * 30;
      p.size = 9 + Math.random() * 7; p.life = 0.45 + Math.random() * 0.25; p.color = "#C9CFDB";
    }
  }

  puff(x: number, y: number, color = "#DDE3EE", size = 18): void {
    const p = this.spawn(PK.Puff, x, y);
    if (!p) return;
    p.size = size; p.life = 0.5; p.color = color;
  }

  confetti(x: number, y: number, color: string, n = 14): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Confetti, x, y);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 80;
      p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp * 0.5; p.vz = 160 + Math.random() * 120; p.g = 420; p.z = 30;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 20;
      p.size = 3 + Math.random() * 2.5; p.life = 0.7 + Math.random() * 0.3;
      p.color = i % 3 === 0 ? "#FFC93C" : color;
    }
  }

  ring(x: number, y: number, color: string, radius: number, life = 0.5, width = 5): void {
    const p = this.spawn(PK.Ring, x, y);
    if (!p) return;
    p.size = radius; p.life = life; p.color = color; p.value = width;
  }

  leaves(x: number, y: number, n = 5): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Leaf, x + (Math.random() - 0.5) * 80, y - 60 - Math.random() * 50);
      if (!p) return;
      p.vx = (Math.random() - 0.5) * 40; p.vy = 30 + Math.random() * 30;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 6;
      p.size = 5 + Math.random() * 3; p.life = 1 + Math.random() * 0.5; p.color = Math.random() > 0.3 ? "#2FBF71" : "#8BD450";
    }
  }

  /** Zahnrad und Schraube fliegen heraus (Gegner zerstört). */
  bits(x: number, y: number): void {
    const k = this.n(2);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Gear, x, y);
      if (!p) return;
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      p.vx = Math.cos(a) * 70; p.vy = Math.sin(a) * 20; p.vz = 150 + Math.random() * 60; p.g = 560; p.z = 8;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 16; p.size = i % 2 ? 4.5 : 6; p.life = 0.5;
      p.color = i % 2 ? "#8D99AE" : "#F2C14E";
      p.value = i % 2;
    }
  }

  flash(x: number, y: number, angle: number, size = 12): void {
    const p = this.spawn(PK.Flash, x, y);
    if (!p) return;
    p.rot = angle; p.size = size; p.life = 0.07;
  }

  /** Schwebender Text. Bananen-Beträge (PK.Coin) tragen eine kleine Banane vor der Zahl. Ab 20 Zahlen/s wird zusammengefasst. */
  text(x: number, y: number, text: string, color = "#fff", big = false, size?: number): void {
    const p = this.spawn(PK.Text, x, y);
    if (!p) return;
    p.text = text; p.color = color; p.size = size ?? (big ? 1.5 : 1); p.life = big ? 1.4 : size !== undefined && size < 1 ? 0.6 : 0.9; p.vy = -38;
  }

  /** Faule Banane zerfällt: braun-grüne Blasen steigen auf („Blubb“). */
  blubb(x: number, y: number): void {
    this.puff(x, y - 2, "#8A7A3C");
    for (let i = 0; i < 4; i++) {
      const p = this.spawn(PK.Bubble, x + (Math.random() - 0.5) * 18, y - 2);
      if (!p) return;
      p.vy = -34 - Math.random() * 26; p.vx = (Math.random() - 0.5) * 24; p.size = 3 + Math.random() * 3; p.life = 0.45 + Math.random() * 0.25; p.color = i % 2 ? "#7F8F3A" : "#8A6A34";
    }
  }

  coins(x: number, y: number, n: number): void {
    // Zusammenfassen: nahe, frische Bananen-Zahlen übernehmen den Betrag
    const now = this.now;
    while (this.textTimes.length && now - this.textTimes[0] > 1) this.textTimes.shift();
    const busy = this.textTimes.length >= 20;
    let best: Particle | null = null, bd = busy ? 160 : 26;
    for (const p of this.pool) {
      if (!p.alive || p.kind !== PK.Coin || p.t > 0.35) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) { bd = d; best = p; }
    }
    if (best) { best.value += n; best.text = "+" + best.value; return; }
    if (busy) return;
    const p = this.spawn(PK.Coin, x, y - 16);
    if (!p) return;
    this.textTimes.push(now);
    p.value = n; p.text = "+" + n; p.vy = -44; p.life = 0.85;
  }

  // ---------- Schadensarten (15.1) ----------

  /**
   * Treffer-Effekt je Schadensart: Stich = Funke + „Pling“-Ring, Wucht = Druckwelle + Staub, Energie = Zickzack mit Glow,
   * Hitze = Flammenzungen + Glut, Frost = Eiskristalle, Säure = Blasen + Tropfen, Explosion = kleiner Feuerball, Natur = Blüten + Pollen.
   */
  hit(x: number, y: number, art: string, dx = 0, dy = 0): void {
    switch (art) {
      case "stich":
        this.sparks(x, y, 1, "#E9ECEF", dx, dy, 150);
        this.glint(x, y, "#F8F9FA", 9);
        break;
      case "wucht":
        this.ring(x, y + 8, "#FFF6E5", 22, 0.22, 3);
        this.dust(x, y + 8, 2, "#B08968", 12);
        break;
      case "energie":
        this.zig(x, y, Math.random() < 0.5 ? "#FFE066" : "#4CC9F0");
        break;
      case "hitze":
        this.flames(x, y, 2);
        this.sparks(x, y, 1, "#FFB703", 0, -1, 90);
        break;
      case "frost":
        this.crystals(x, y, 2);
        break;
      case "saeure":
        this.bubbles(x, y, 2);
        break;
      case "explosion":
        this.explosion(x, y + 6, 0.5);
        break;
      case "natur":
        this.petals(x, y, 2);
        break;
      default:
        this.sparks(x, y, 2, "#FFE066", dx, dy, 110);
    }
  }

  /** Treffer auf Rostling `id`: höchstens ein Effekt je Rostling alle 0,07 s und 24 je Frame (viele Türme, viele Treffer). */
  hitOn(id: number, x: number, y: number, art: string, dx = 0, dy = 0): boolean {
    if (this.hitsThisFrame >= HITS_PER_FRAME) return false;
    const last = this.hitSeen.get(id);
    if (last !== undefined && this.now - last < HIT_GAP) return false;
    this.hitSeen.set(id, this.now);
    this.hitsThisFrame++;
    this.hit(x, y, art, dx, dy);
    return true;
  }

  /** Flächentreffer (Explosion, Puls, Zone) in der Optik der Schadensart. */
  burst(x: number, y: number, rCells: number, art: string, color: string): void {
    if (art === "explosion") { this.explosion(x, y, rCells, color); return; }
    this.boom(x, y, rCells * 50, color);
    const k = Math.min(4, 1 + Math.round(rCells));
    for (let i = 0; i < k; i++) {
      const a = (i / k) * Math.PI * 2 + Math.random();
      this.hit(x + Math.cos(a) * rCells * 22, y - 8 + Math.sin(a) * rCells * 12, art);
    }
  }

  /** Puls eines Turms: Feuerring aus Flammen oder Frostwelle mit Kristallen, sonst ein Lichtring. */
  welle(x: number, y: number, r: number, art: string, color: string, figur: boolean): void {
    this.ring(x, y, color, r * 2, 0.32, 6);
    if (!figur || (art !== "hitze" && art !== "frost")) return;
    const heiss = art === "hitze", n = Math.min(heiss ? 12 : 9, Math.round(r / 9));
    this.ring(x, y, heiss ? "#FFE27A" : "#FFFFFF", r * 1.7, 0.26, heiss ? 12 : 9);
    for (let i = 0; i < n; i++) {
      const a = ((i + Math.random() * 0.6) / n) * Math.PI * 2, d = r * (0.62 + Math.random() * 0.3), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.9;
      if (heiss) this.flames(px, py, 1); else this.crystals(px, py, 1);
    }
  }

  /** Kleiner Lichtring („Pling“). */
  glint(x: number, y: number, color: string, size = 10): void {
    const p = this.spawn(PK.Glint, x, y);
    if (!p) return;
    p.size = size; p.life = 0.2; p.color = color; p.rot = Math.random() * Math.PI;
  }

  /** Kurzer Zickzack-Blitz mit Glow. */
  zig(x: number, y: number, color: string): void {
    const p = this.spawn(PK.Zig, x, y);
    if (!p) return;
    p.size = 14 + Math.random() * 6; p.life = 0.14; p.color = color; p.rot = Math.random() * Math.PI * 2; p.value = Math.random() * 100;
  }

  /** Flammenzungen, die aufsteigen und verglühen. */
  flames(x: number, y: number, n = 3): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Flame, x + (Math.random() - 0.5) * 14, y + (Math.random() - 0.5) * 6);
      if (!p) return;
      p.vx = (Math.random() - 0.5) * 16; p.vy = -50 - Math.random() * 40;
      p.size = 5 + Math.random() * 4; p.life = 0.32 + Math.random() * 0.15; p.color = Math.random() < 0.5 ? "#FF7A3D" : "#FFB703";
    }
  }

  /** Eiskristalle (sechszackig), die kurz glitzern. */
  crystals(x: number, y: number, n = 3): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Crystal, x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 12);
      if (!p) return;
      const a = Math.random() * Math.PI * 2;
      p.vx = Math.cos(a) * 30; p.vy = Math.sin(a) * 20 - 10;
      p.rot = Math.random(); p.vr = (Math.random() - 0.5) * 4;
      p.size = 3.5 + Math.random() * 2.5; p.life = 0.42; p.color = i % 2 ? "#FFFFFF" : "#BDE8FF";
    }
  }

  /** Säureblasen, die aufsteigen und platzen, dazu ein fallender Tropfen. */
  bubbles(x: number, y: number, n = 3): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Bubble, x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 8);
      if (!p) return;
      p.vx = (Math.random() - 0.5) * 12; p.vy = -24 - Math.random() * 20;
      p.size = 2.5 + Math.random() * 2.5; p.life = 0.45 + Math.random() * 0.2; p.color = i % 3 === 2 ? "#9B5DE5" : "#B5E61D";
    }
    const d = this.spawn(PK.Bubble, x, y);
    if (!d) return;
    d.vz = 40; d.g = 400; d.z = 6; d.size = 2.2; d.life = 0.35; d.color = "#8BD450"; d.value = 1; // 1 = Tropfen
  }

  /** Blütenblätter und Pollen. */
  petals(x: number, y: number, n = 3): void {
    const k = this.n(n);
    for (let i = 0; i < k; i++) {
      const p = this.spawn(PK.Petal, x + (Math.random() - 0.5) * 12, y + (Math.random() - 0.5) * 8);
      if (!p) return;
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      p.vx = Math.cos(a) * 40; p.vy = Math.sin(a) * 30;
      p.rot = Math.random() * 6; p.vr = (Math.random() - 0.5) * 8;
      p.size = i % 2 ? 2 : 4; p.value = i % 2; // 1 = Pollenkorn
      p.life = 0.5 + Math.random() * 0.2; p.color = i % 2 ? "#FFE066" : Math.random() < 0.6 ? "#FF8FAB" : "#2FBF71";
    }
  }

  /** Explosion (15.1): Feuerball, Rauchring und Funken; Größe 0–2 nach Radius in Zellen. */
  explosion(x: number, y: number, rCells: number, color = "#FFB703"): 0 | 1 | 2 {
    const size = explosionSize(rCells);
    const R = Math.max(18, rCells * 54);
    const fb = this.spawn(PK.Fireball, x, y - 8);
    if (fb) { fb.size = R * [0.55, 0.42, 0.34][size]; fb.life = 0.24 + size * 0.06; fb.color = color; }
    this.ring(x, y, "#ADB5BD", R * 1.9, 0.38 + size * 0.1, 4 + size * 2); // Rauchring
    this.ring(x, y, "#FFF6E5", R * 1.1, 0.2, 3 + size);
    this.sparks(x, y - 6, [3, 6, 10][size], size ? "#FFF6E5" : color, 0, 0, 160 + size * 60);
    if (size >= 1) this.smoke(x, y - 6, size === 2 ? 7 : 4);
    if (size === 2) this.dust(x, y, 6, "#C9B79C", R * 0.6);
    return size;
  }

  // ---------- Ablauf ----------

  update(dt: number, now: number): void {
    this.now = now;
    this.hitsThisFrame = 0;
    this.popsThisFrame = 0;
    if (this.hitSeen.size > 300) for (const [id, t] of this.hitSeen) if (now - t > 1) this.hitSeen.delete(id);
    for (const b of this.bolts) if (b.alive && (b.t += dt) >= b.life) b.alive = false;
    for (let i = 0; i < POOL; i++) {
      const p = this.pool[i];
      if (!p.alive) continue;
      p.t += dt;
      if (p.t >= p.life) { p.alive = false; this.free.push(i); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.g) { p.vz -= p.g * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; p.vr *= 0.5; } }
      p.rot += p.vr * dt;
      switch (p.kind) {
        case PK.Spark: p.vx *= 0.9; p.vy *= 0.9; break;
        case PK.Fetzen: p.vx *= 0.9; p.vy = p.vy * 0.9 + 160 * dt; p.vr *= 0.97; break;
        case PK.Dust: case PK.Smoke: p.vx *= 0.92; p.vy *= 0.92; break;
        case PK.Leaf: p.vx = Math.sin(p.t * 4 + i) * 30; break;
        case PK.Text: case PK.Coin: p.vy *= 0.94; break;
        case PK.Flame: case PK.Bubble: p.vx *= 0.95; break;
        case PK.Crystal: case PK.Petal: p.vx *= 0.9; p.vy = p.vy * 0.9 + (p.kind === PK.Petal ? 18 * dt : 0); break;
      }
    }
  }

  /** Bodennahe Effekte (Schatten von Splittern) – vor den Figuren. */
  drawLow(c: Ctx): void {
    c.fillStyle = "rgba(0,0,0,0.2)";
    for (const p of this.pool) {
      if (!p.alive || (p.kind !== PK.Shard && p.kind !== PK.Gear && p.kind !== PK.Confetti && p.kind !== PK.Segment)) continue;
      ellipse(c, p.x, p.y + 2, p.size * 0.9, p.size * 0.35);
      c.fill();
    }
  }

  private drawBolts(c: Ctx): void {
    for (const b of this.bolts) {
      if (!b.alive) continue;
      const k = b.t / b.life;
      const flick = Math.floor(b.t * 40);
      c.globalAlpha = 1 - k * 0.7;
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? "#FFFFFF" : b.color;
        c.lineWidth = pass ? b.w * 0.4 : b.w * 1.6;
        c.beginPath();
        c.moveTo(b.pts[0], b.pts[1] - 12);
        for (let i = 2; i < b.pts.length; i += 2) {
          const x0 = b.pts[i - 2], y0 = b.pts[i - 1] - 12, x1 = b.pts[i], y1 = b.pts[i + 1] - 12;
          const len = Math.hypot(x1 - x0, y1 - y0);
          const n = Math.max(2, Math.min(8, Math.round(len / 22)));
          const nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
          for (let j = 1; j < n; j++) {
            const q = j / n;
            const off = Math.sin(b.seed + i * 3.1 + j * 7.7 + flick * 1.9) * 9 * b.jag;
            c.lineTo(x0 + (x1 - x0) * q + nx * off, y0 + (y1 - y0) * q + ny * off);
          }
          c.lineTo(x1, y1);
        }
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  }

  draw(c: Ctx, pxPerUnit: number): void {
    const textScale = Math.max(1, 15 / (18 * pxPerUnit));
    this.drawBolts(c);
    for (const p of this.pool) {
      if (!p.alive) continue;
      const k = p.t / p.life;
      const y = p.y - p.z;
      switch (p.kind) {
        case PK.Shard: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot);
          c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          c.beginPath(); c.moveTo(-p.size, -p.size * 0.6); c.lineTo(p.size, -p.size * 0.8); c.lineTo(p.size * 0.7, p.size * 0.6); c.lineTo(-p.size * 0.8, p.size * 0.5); c.closePath();
          c.fillStyle = p.color; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
          c.fillStyle = "rgba(255,255,255,0.5)"; c.fillRect(-p.size * 0.6, -p.size * 0.5, p.size * 0.9, p.size * 0.25);
          c.restore();
          break;
        }
        case PK.Pflaster: {
          // weißes Pflaster mit grünem Plus; erscheint, fliegt, verblasst kurz vor dem Ziel
          const s = p.size;
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, k * 6);
          rrect(c, -s * 1.3, -s * 0.75, s * 2.6, s * 1.5, s * 0.5); c.fillStyle = "#FFF6E5"; c.fill(); c.lineWidth = 1.4; c.strokeStyle = INK; c.stroke();
          c.fillStyle = "#2FBF71"; c.fillRect(-s * 0.18, -s * 0.55, s * 0.36, s * 1.1); c.fillRect(-s * 0.55, -s * 0.18, s * 1.1, s * 0.36);
          c.restore();
          break;
        }
        case PK.Segment: {
          // gewölbtes Rumpfstück: Außenhaut, Rippe, dunkle Innenkante
          const w = p.size, h = p.value;
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
          c.beginPath(); c.moveTo(-w, -h * 0.35); c.quadraticCurveTo(0, -h * 0.95, w, -h * 0.35); c.lineTo(w * 0.85, h * 0.45); c.quadraticCurveTo(0, h * 0.05, -w * 0.85, h * 0.45); c.closePath();
          c.fillStyle = p.color; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
          c.beginPath(); c.moveTo(0, -h * 0.65); c.lineTo(0, h * 0.25); c.strokeStyle = shade(p.color, -0.45); c.lineWidth = 1.6; c.stroke();
          c.beginPath(); c.moveTo(-w * 0.85, h * 0.45); c.quadraticCurveTo(0, h * 0.05, w * 0.85, h * 0.45); c.strokeStyle = "#5C6378"; c.lineWidth = 3; c.stroke();
          c.restore();
          break;
        }
        case PK.Fetzen: {
          // Gekräuselter Gummistreifen, schrumpft und welkt
          const s = p.size * (1 - k * 0.45), bend = p.value * s * 0.8;
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.55 ? (1 - k) / 0.45 : 1;
          c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -bend, s, 0); c.lineTo(s * 0.75, s * 0.42); c.quadraticCurveTo(0, -bend * 0.4, -s * 0.8, s * 0.38); c.closePath();
          c.fillStyle = p.color; c.fill(); c.lineWidth = 1.2; c.strokeStyle = shade(p.color, -0.45); c.stroke();
          c.restore();
          break;
        }
        case PK.Spark: {
          c.globalAlpha = 1 - k;
          c.strokeStyle = p.color; c.lineWidth = p.size; c.lineCap = "round";
          c.beginPath(); c.moveTo(p.x, y); c.lineTo(p.x - p.vx * 0.04, y - p.vy * 0.04); c.stroke();
          break;
        }
        case PK.Dust: case PK.Smoke: {
          c.globalAlpha = (1 - k) * (p.kind === PK.Smoke ? 0.75 : 0.85);
          ellipse(c, p.x, y, p.size * (0.7 + k * 0.8), p.size * (0.6 + k * 0.7));
          c.fillStyle = p.color; c.fill();
          break;
        }
        case PK.Puff: {
          c.globalAlpha = (1 - k) * 0.8;
          const r = p.size * (0.6 + k * 0.9);
          for (const [dx, dy] of [[-0.5, 0], [0.5, 0], [0, -0.45]]) { ellipse(c, p.x + dx * r, y + dy * r, r * 0.6, r * 0.55); c.fillStyle = p.color; c.fill(); }
          break;
        }
        case PK.Confetti: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
          c.fillStyle = p.color; c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size * Math.abs(Math.cos(p.rot * 2)) + 0.6);
          c.restore();
          break;
        }
        case PK.Ring: {
          const e = 1 - Math.pow(1 - k, 3);
          c.globalAlpha = 1 - k;
          c.strokeStyle = p.color; c.lineWidth = p.value * (1 - k * 0.6);
          ellipse(c, p.x, y, p.size * (0.3 + e * 0.7), p.size * (0.3 + e * 0.7) * 0.5);
          c.stroke();
          break;
        }
        case PK.Leaf: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          ellipse(c, 0, 0, p.size, p.size * 0.45); c.fillStyle = p.color; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
          c.restore();
          break;
        }
        case PK.Gear: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          if (p.value === 0) { gearPath(c, 0, 0, p.size, p.size * 0.7, 6); c.fillStyle = p.color; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); ellipse(c, 0, 0, p.size * 0.3, p.size * 0.3); c.fillStyle = INK; c.fill(); }
          else { c.fillStyle = p.color; c.fillRect(-p.size * 0.3, -p.size, p.size * 0.6, p.size * 2); c.fillStyle = shade(p.color, 0.3); c.fillRect(-p.size * 0.7, -p.size, p.size * 1.4, p.size * 0.5); }
          c.restore();
          break;
        }
        case PK.Flash: {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = 1 - k * 0.5;
          c.fillStyle = "#FFE066";
          c.beginPath(); c.moveTo(0, -p.size * 0.35); c.lineTo(p.size, 0); c.lineTo(0, p.size * 0.35); c.lineTo(p.size * 0.25, 0); c.closePath(); c.fill();
          ellipse(c, p.size * 0.2, 0, p.size * 0.35, p.size * 0.35); c.fillStyle = "#fff"; c.fill();
          c.restore();
          break;
        }
        case PK.Flame: {
          // Flammenzunge: Tropfenform, wird kleiner und gelber
          const s = p.size * (1 - k * 0.6);
          c.globalAlpha = 1 - k * 0.8;
          c.beginPath(); c.moveTo(p.x - s * 0.6, y); c.quadraticCurveTo(p.x - s * 0.5, y - s * 1.4, p.x + Math.sin(p.t * 30 + p.born) * s * 0.3, y - s * 2);
          c.quadraticCurveTo(p.x + s * 0.5, y - s * 1.4, p.x + s * 0.6, y); c.closePath();
          c.fillStyle = k < 0.5 ? p.color : "#FFE066"; c.fill();
          break;
        }
        case PK.Crystal: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.6 ? (1 - k) / 0.4 : 1;
          c.strokeStyle = p.color; c.lineWidth = 1.8;
          c.beginPath();
          for (let j = 0; j < 3; j++) { const a = (j * Math.PI) / 3; c.moveTo(-Math.cos(a) * p.size, -Math.sin(a) * p.size); c.lineTo(Math.cos(a) * p.size, Math.sin(a) * p.size); }
          c.stroke();
          c.restore();
          break;
        }
        case PK.Bubble: {
          c.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
          if (p.value === 1) { ellipse(c, p.x, y, p.size * 0.8, p.size * 1.15); c.fillStyle = p.color; c.fill(); break; }
          const r = p.size * (k > 0.85 ? 1 + (k - 0.85) * 4 : 1);
          ellipse(c, p.x, y, r, r); c.fillStyle = rgbaHex(p.color, 0.35); c.fill(); c.strokeStyle = p.color; c.lineWidth = 1.4; c.stroke();
          ellipse(c, p.x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.2); c.fillStyle = "rgba(255,255,255,0.85)"; c.fill();
          break;
        }
        case PK.Petal: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          if (p.value === 1) { ellipse(c, 0, 0, p.size, p.size); c.fillStyle = p.color; c.fill(); }
          else { ellipse(c, 0, 0, p.size, p.size * 0.5); c.fillStyle = p.color; c.fill(); }
          c.restore();
          break;
        }
        case PK.Fireball: {
          const e = 1 - Math.pow(1 - k, 2);
          const r = p.size * (0.45 + e * 0.6);
          c.globalAlpha = (1 - k) * (1 - k * 0.3);
          ellipse(c, p.x, y, r, r * 0.9); c.fillStyle = p.color; c.fill(); c.lineWidth = 2.5; c.strokeStyle = shade(p.color, -0.3); c.stroke();
          ellipse(c, p.x, y - r * 0.1, r * 0.62, r * 0.55); c.fillStyle = "#FFE066"; c.fill();
          ellipse(c, p.x, y - r * 0.15, r * 0.3 * (1 - k), r * 0.26 * (1 - k)); c.fillStyle = "#FFFFFF"; c.fill();
          break;
        }
        case PK.Glint: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = 1 - k;
          const r = p.size * (0.4 + k * 0.8);
          ellipse(c, 0, 0, r, r); c.strokeStyle = p.color; c.lineWidth = 2; c.stroke();
          c.beginPath(); c.moveTo(-r * 1.3, 0); c.lineTo(r * 1.3, 0); c.moveTo(0, -r * 1.3); c.lineTo(0, r * 1.3); c.lineWidth = 1.2; c.stroke();
          c.restore();
          break;
        }
        case PK.Zig: {
          c.save(); c.translate(p.x, y); c.rotate(p.rot); c.globalAlpha = 1 - k * 0.6;
          const L = p.size, flick = Math.floor(p.t * 50);
          for (let pass = 0; pass < 2; pass++) {
            c.strokeStyle = pass ? "#FFFFFF" : p.color; c.lineWidth = pass ? 1.2 : 4;
            c.beginPath(); c.moveTo(-L, 0);
            for (let j = 1; j < 5; j++) c.lineTo(-L + (j * L) / 2.5, Math.sin(p.value + j * 2.3 + flick) * L * 0.35);
            c.lineTo(L, 0); c.stroke();
          }
          c.restore();
          break;
        }
        case PK.Text: case PK.Coin: {
          const pop = k < 0.15 ? 0.6 + (k / 0.15) * 0.55 : k < 0.25 ? 1.15 - ((k - 0.15) / 0.1) * 0.15 : 1;
          const fs = 19 * p.size * textScale * pop;
          c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          c.font = `600 ${fs}px Fredoka, system-ui, sans-serif`;
          c.textAlign = "center"; c.textBaseline = "middle";
          let tx = p.x;
          if (p.kind === PK.Coin) {
            const w = c.measureText(p.text).width;
            const cr = fs * 0.42;
            const cx = p.x - w / 2 - cr * 0.6;
            tx = p.x + cr * 0.6;
            drawBanana(c, cx, y, cr * 2.5, 0, { line: 3 });
          }
          c.lineJoin = "round";
          c.lineWidth = Math.max(3, fs * 0.2); c.strokeStyle = INK; c.strokeText(p.text, tx, y);
          c.fillStyle = p.kind === PK.Coin ? "#FFC93C" : p.color; c.fillText(p.text, tx, y);
          break;
        }
      }
      c.globalAlpha = 1;
    }
  }

  get count(): number { return POOL - this.free.length; }
}

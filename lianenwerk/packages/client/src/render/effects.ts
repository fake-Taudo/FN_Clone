// Partikel und schwebende Texte (4.5). Fester Pool, keine Allokationen pro Frame.
import { INK, ellipse, gearPath, shade, type Ctx } from "./art";

export enum PK { Shard, Spark, Dust, Smoke, Confetti, Ring, Leaf, Gear, Text, Flash, Coin, Puff }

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
}

const POOL = 2000;
const BOLTS = 96;

/** Blitz-/Bogenlinie (Kettenblitz, Zweitschaden): Punktefolge in Welt-Pixeln. */
interface Bolt { alive: boolean; pts: number[]; color: string; t: number; life: number; w: number; seed: number; jag: number }

/** Farben der Schadensarten (für Blitze, Pulse, Zonen). */
export const ART_COLOR: Record<string, string> = {
  stich: "#E9ECEF", wucht: "#F4A261", energie: "#4CC9F0", hitze: "#FF7A3D", frost: "#8ECAE6", saeure: "#8BD450", explosion: "#FFB703", natur: "#2FBF71",
};

export class Effects {
  private pool: Particle[] = [];
  private free: number[] = [];
  /** Partikelmenge: 1 = viel, 0,7 = normal, 0,4 = wenig. */
  density = 1;
  reduceMotion = false;
  private now = 0;
  private textTimes: number[] = [];
  private bolts: Bolt[] = [];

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
    const i = this.free.pop();
    if (i === undefined) return null;
    const p = this.pool[i];
    p.alive = true; p.kind = kind; p.x = x; p.y = y; p.z = 0; p.vx = p.vy = p.vz = 0; p.g = 0;
    p.rot = 0; p.vr = 0; p.size = 1; p.t = 0; p.life = 1; p.color = "#fff"; p.color2 = ""; p.text = ""; p.value = 0; p.born = this.now;
    return p;
  }

  private n(base: number): number { return Math.max(1, Math.round(base * this.density * (this.reduceMotion ? 0.5 : 1))); }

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

  puff(x: number, y: number, color = "#DDE3EE"): void {
    const p = this.spawn(PK.Puff, x, y);
    if (!p) return;
    p.size = 18; p.life = 0.5; p.color = color;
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

  /** Schwebender Text. coin = Münzoptik für Kerne. Ab 20 Zahlen/s wird zusammengefasst. */
  text(x: number, y: number, text: string, color = "#fff", big = false, size?: number): void {
    const p = this.spawn(PK.Text, x, y);
    if (!p) return;
    p.text = text; p.color = color; p.size = size ?? (big ? 1.5 : 1); p.life = big ? 1.4 : size !== undefined && size < 1 ? 0.6 : 0.9; p.vy = -38;
  }

  coins(x: number, y: number, n: number): void {
    // Zusammenfassen: nahe, frische Münz-Texte übernehmen den Betrag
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

  // ---------- Ablauf ----------

  update(dt: number, now: number): void {
    this.now = now;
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
        case PK.Dust: case PK.Smoke: p.vx *= 0.92; p.vy *= 0.92; break;
        case PK.Leaf: p.vx = Math.sin(p.t * 4 + i) * 30; break;
        case PK.Text: case PK.Coin: p.vy *= 0.94; break;
      }
    }
  }

  /** Bodennahe Effekte (Schatten von Splittern) – vor den Figuren. */
  drawLow(c: Ctx): void {
    c.fillStyle = "rgba(0,0,0,0.2)";
    for (const p of this.pool) {
      if (!p.alive || (p.kind !== PK.Shard && p.kind !== PK.Gear && p.kind !== PK.Confetti)) continue;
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
            ellipse(c, cx, y, cr, cr); c.fillStyle = "#FFC93C"; c.fill(); c.lineWidth = Math.max(2, fs * 0.1); c.strokeStyle = INK; c.stroke();
            ellipse(c, cx - cr * 0.3, y - cr * 0.3, cr * 0.3, cr * 0.18); c.fillStyle = "rgba(255,255,255,0.8)"; c.fill();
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

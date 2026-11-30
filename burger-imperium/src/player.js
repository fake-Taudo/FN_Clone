// =============================================================================
// player.js – Spielerfigur (Kassierer mit roter Mütze und gelber Schürze),
// weiche Bewegung, Animation (Wippen, Squash-and-Stretch, Neigung, Blinzeln),
// Tragestapel mit Follow-Through. CharAnim wird auch von Mitarbeitern genutzt.
// =============================================================================
import { PLAYER, PALETTE, VIEW } from './config.js';
import { approach, clamp, Spring, rand, lerp } from './anim.js';
import { ItemStack, itemHeight, drawItem, pushOut } from './world.js';
import { drawCharacter } from './render.js';

const GY = VIEW.GY;
export const CARRY_VISIBLE = 4;

// Tragestapel zeichnen: höchstens 4 Teile, darüber ein Zähler-Badge "×7".
// Figuren sind Aufsteller, daher ohne Schrägsicht-Versatz.
export function drawCarry(rd, st, scale) {
  const n = st.n;
  if (!n) return;
  const c = rd.ctx;
  for (let i = 0; i < n; i++) {
    const p = st.pos(i);
    if (i >= CARRY_VISIBLE && !p.flying) continue;
    drawItem(rd, st.items[i], p.x, p.y * GY - p.z, scale);
  }
  if (n > CARRY_VISIBLE) {
    const p = st.pos(CARRY_VISIBLE - 1);
    const X = p.x + 12, Y = p.y * GY - p.z - 26;
    const txt = '×' + n;
    c.save();
    c.font = `700 11px "Fredoka", sans-serif`;
    const w = c.measureText(txt).width + 10;
    c.fillStyle = '#FF3B30'; c.strokeStyle = '#2B2D42'; c.lineWidth = 2;
    c.beginPath(); c.roundRect ? c.roundRect(X - w / 2, Y - 8, w, 16, 8) : c.rect(X - w / 2, Y - 8, w, 16); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, X, Y + 0.5);
    c.restore();
  }
}

// Gemeinsame Animationslogik für Figuren
export class CharAnim {
  constructor() {
    this.walk = 0; this.facing = 1; this.faceTarget = 1;
    this.blinkT = rand(1, 4); this.blink = 0;
    this.squash = new Spring(0, 260, 14);
    this.lagX = new Spring(0, 90, 11);
    this.lagY = new Spring(0, 90, 11);
    this.breath = 0; this.t = Math.random() * 10;
    this.lastSpeed = 0; this.dustCd = 0;
    this.work = 0;
  }
  update(dt, vx, vy, maxSpeed, fx) {
    this.t += dt;
    const sp = Math.hypot(vx, vy);
    const ratio = clamp(sp / maxSpeed, 0, 1);
    this.walk = (this.walk + dt * (1.2 + ratio * 1.9)) % 1;
    if (Math.abs(vx) > 12) this.faceTarget = Math.sign(vx);
    this.facing = approach(this.facing, this.faceTarget * 0.85, dt, 0.07);
    // Blinzeln
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rand(2, 5); }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt / 0.13);
    this.breath = Math.sin(this.t * 2.4) * (1 - ratio);
    // Squash beim Laufen
    this.squash.target = Math.sin(this.walk * Math.PI * 4) * 0.045 * ratio;
    this.squash.update(dt);
    // Follow-Through für den Stapel
    this.lagX.target = -vx * 0.045; this.lagY.target = -vy * 0.03;
    this.lagX.update(dt); this.lagY.update(dt);
    // Staub beim Losrennen und Bremsen
    this.dustCd -= dt;
    const acc = (sp - this.lastSpeed) / Math.max(dt, 1e-4);
    if (fx && this.dustCd <= 0 && (acc > maxSpeed * 6 || acc < -maxSpeed * 6) && (sp > maxSpeed * 0.4 || this.lastSpeed > maxSpeed * 0.4)) {
      fx(Math.sign(vx) || 0);
      this.dustCd = 0.35;
    }
    this.lastSpeed = sp;
    this.ratio = ratio;
  }
  hop(v = 3.2) { this.squash.kick(v); }
}

export class Player {
  constructor(game) {
    this.game = game;
    this.x = 0; this.y = 0; this.px = 0; this.py = 0;
    this.vx = 0; this.vy = 0;
    this.rx = 0; this.ry = 0; // Render-Position (interpoliert)
    this.anim = new CharAnim();
    this.radius = PLAYER.RADIUS;
    this.stack = new ItemStack(PLAYER.CARRY, (i, items) => this.slot(i, items));
    this.pickCd = 0; this.dropCd = 0;
    this.zoneTime = 0; this.zoneId = null;
  }
  get speed() { return PLAYER.SPEED * (1 + (this.game.state.player.tempo || 0) * PLAYER.UPGRADES.tempo.step); }
  get capacity() { return PLAYER.CARRY + (this.game.state.player.kapazitaet || 0) * PLAYER.UPGRADES.kapazitaet.step; }
  place(x, y) { this.x = this.px = this.rx = x; this.y = this.py = this.ry = y; this.vx = this.vy = 0; }

  // Stapel seitlich vor dem Körper (Gesicht bleibt frei), höchstens 4 sichtbar
  slot(i, items) {
    const vi = Math.min(i, CARRY_VISIBLE - 1);
    let z = 14;
    for (let j = 0; j < vi; j++) z += itemHeight(items[j]) * 0.92;
    const lag = (vi + 1) / Math.max(1, Math.min(items.length, CARRY_VISIBLE));
    const side = this.anim.facing >= 0 ? 1 : -1;
    return { x: this.rx + side * 15 + this.anim.lagX.value * lag, y: this.ry + 5 + this.anim.lagY.value * lag * 0.4, z: z + this.bobZ() };
  }
  bobZ() { return -Math.abs(Math.sin(this.anim.walk * Math.PI * 2)) * 3 * (this.anim.ratio || 0); }

  update(dt, input, world) {
    this.stack.cap = this.capacity;
    this.px = this.x; this.py = this.y;
    let ix = input.x, iy = input.y;
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }
    const tx = ix * this.speed, ty = iy * this.speed;
    const accel = mag > 0.05;
    const tau = (accel ? PLAYER.ACCEL_TIME : PLAYER.DECEL_TIME) / 3;
    this.vx = approach(this.vx, tx, dt, tau);
    this.vy = approach(this.vy, ty, dt, tau);
    if (!accel && Math.hypot(this.vx, this.vy) < 4) { this.vx = 0; this.vy = 0; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    pushOut(this, this.radius, world.solids);
    this.x = clamp(this.x, this.radius, world.w - this.radius);
    this.y = clamp(this.y, this.radius, world.h - this.radius);
    // echte Geschwindigkeit nach Kollision
    const rvx = (this.x - this.px) / dt, rvy = (this.y - this.py) / dt;
    this.anim.update(dt, rvx, rvy, this.speed, dir => this.game.fx.dust(this.x, this.y + 2, 4, dir));
    this.stack.update(dt);
    if (this.pickCd > 0) this.pickCd -= dt;
    if (this.dropCd > 0) this.dropCd -= dt;
  }
  interp(alpha) {
    this.rx = lerp(this.px, this.x, alpha);
    this.ry = lerp(this.py, this.y, alpha);
  }
  drawShadow(rd) { rd.shadowEllipse(this.rx, this.ry, 15, 6.5, 0.22); }
  draw(rd) {
    const a = this.anim;
    const s = a.squash.value;
    drawCharacter(rd.ctx, this.rx, this.ry * GY, {
      kind: 'player', body: '#FFFFFF', apron: PALETTE.gelb, skin: '#FFD3A8',
      hat: { type: 'cap', color: PALETTE.rot, badge: PALETTE.gelb },
      facing: a.facing, walk: a.walk, speed: a.ratio, blink: a.blink, squash: s,
      lean: clamp(this.vx / this.speed, -1, 1) * 0.07, breath: a.breath, carry: this.stack.n > 0,
    });
    this.drawStack(rd);
  }
  drawStack(rd) { drawCarry(rd, this.stack, 0.72); }
  // Bildschirm-Bounds der Figur (für Transparenz von Objekten davor)
  headPoint() { return { x: this.rx, y: this.ry * GY - 40 }; }
}

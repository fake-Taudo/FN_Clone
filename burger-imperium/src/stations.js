// =============================================================================
// stations.js – Stationen (Grill, Fritteuse, Getränke, Dessert, Montage,
// Einkaufs-PC, Menütafel, Lager, Lieferzone, Deko) und Ausgabe/Kasse.
// Logik (Produktion, Vorrat, Abgabe) und Zeichnung.
// =============================================================================
import { VIEW, PALETTE, STATION_UPGRADES, SUPPLY, TASTE, INGREDIENTS, ANIM } from './config.js';
import { BRAND } from './stages.js';
import { R, ItemStack, itemHeight, drawItem, inRect, rectCenter } from './world.js';
import { roundRectPath, outlinedText, fitFont, drawIcon, drawCrate, lighten, darken, FONT, drawBurger } from './render.js';
import { Ease, clamp, rand } from './anim.js';

const GY = VIEW.GY;
const P = PALETTE;
const LINE = P.uiDunkel;

export const STATION_TYPES = {
  grill: { name: 'Grill', color: P.rot, operated: true, baseTime: 1.8, cap: 3, h: 30, role: 'koch' },
  fryer: { name: 'Fritteuse', color: P.gelb, operated: true, baseTime: 2.2, cap: 4, h: 30, product: 'pommes', role: 'koch' },
  drinks: { name: 'Getränkekühlschrank', color: P.tuerkis, operated: false, baseTime: 2.0, cap: 4, h: 64, product: 'getraenk', role: 'service' },
  dessert: { name: 'Dessert-Station', color: P.lila, operated: false, baseTime: 2.6, cap: 4, h: 34, product: 'dessert', role: 'service' },
  assembly: { name: 'Montage-Tisch', color: P.pink, operated: true, baseTime: 0.9, cap: 3, h: 30, role: 'koch' },
  pc: { name: 'Einkaufs-PC', color: P.gruen, h: 28 },
  board: { name: 'Menütafel', color: '#2F5D3A', h: 52 },
  storage: { name: 'Lager', color: P.orange, h: 32 },
  delivery: { name: 'Lieferzone', color: P.orange, h: 0 },
  tables: { name: 'Stehtische', deco: true },
  aufsteller: { name: 'Werbeaufsteller', deco: true },
  saucebar: { name: 'Saucen-Bar', deco: true },
  coldroom: { name: 'Kühlraum', deco: true },
  playcorner: { name: 'Kinderecke', deco: true },
  lights: { name: 'Lichterkette', deco: true },
  awning: { name: 'Markise', deco: true },
};

// Welche Zutaten eine Station als Vorrat hält
export function stationInputs(st, game) {
  switch (st.type) {
    case 'grill':
      if (st.mode === 'patty') return ['patty'];
      return game.burgerIngredients();
    case 'fryer': return ['kartoffeln'];
    case 'drinks': return ['getraenke'];
    case 'dessert': return ['eis'];
    case 'assembly': return game.burgerIngredients().filter(i => i !== 'patty');
    default: return [];
  }
}

export class Station {
  constructor(place, world, game) {
    this.place = place; this.world = world; this.game = game;
    this.id = place.id; this.type = place.type; this.def = STATION_TYPES[place.type] || {};
    this.mode = place.mode || 'burger';
    this.r = R(place.r);
    this.zone = place.zone ? R(place.zone) : null;
    this.built = false;
    this.popT = 1;           // Aufpopp-Animation 0..1
    this.shineT = 1;         // Glanz-Sweep nach Upgrade
    this.prog = 0; this.cur = null; this.idleT = 0;
    this.playerHere = false; this.workerHere = false; this.worker = null;
    this.activeT = 0; this.t = Math.random() * 10;
    this.flash = 0;
    this.emergencyT = 0;
    this.out = new ItemStack(this.def.cap || 3, (i, items) => this.outSlot(i, items));
    this.solid = null;
  }
  get loc() { return this.game.loc; }
  get up() { return this.game.stationUpgrades(this.id); }
  get operated() { return !!this.def.operated; }
  get isProducer() { return ['grill', 'fryer', 'drinks', 'dessert', 'assembly'].includes(this.type); }
  get cx() { return this.r.x + this.r.w / 2; }
  get cy() { return this.r.y + this.r.d / 2; }
  zoneCenter() { const z = this.zone || this.r; return { x: z.x + z.w / 2, y: z.y + z.d / 2 }; }
  capacity() { return (this.def.cap || 3) + (this.up.kapazitaet || 0) * STATION_UPGRADES.kapazitaet.effect; }
  stockCap() { return SUPPLY.STATION_STOCK + (this.up.kapazitaet || 0) * 5; }
  speedMul() { return 1 + (this.up.tempo || 0) * STATION_UPGRADES.tempo.effect; }
  supply() { return this.game.stationSupply(this.id); }

  // Ablageplätze auf der Oberseite (Spalten mit gestapelten Gegenständen)
  outSlot(i, items) {
    const h = this.def.h || 30;
    if (this.type === 'drinks') {
      const cols = 3, col = i % cols, row = Math.floor(i / cols);
      return { x: this.r.x + 12 + col * ((this.r.w - 24) / (cols - 1)), y: this.r.y + this.r.d + 1, z: 10 + row * 17 };
    }
    const cols = Math.max(1, Math.min(4, Math.floor(this.r.w / 20)));
    const col = i % cols, row = Math.floor(i / cols);
    let z = h;
    for (let j = col; j < i; j += cols) z += itemHeight(items[j]) * 0.85;
    const x0 = this.type === 'grill' || this.type === 'fryer' ? this.r.x + this.r.w * 0.55 : this.r.x + 12;
    const span = this.type === 'grill' || this.type === 'fryer' ? this.r.w * 0.42 : this.r.w - 24;
    return { x: x0 + (cols > 1 ? col * span / (cols - 1) : span / 2), y: this.r.y + this.r.d * 0.55 + row * 0, z };
  }

  // ---------------------------------------------------------------------------
  update(dt) {
    this.t += dt;
    this.out.cap = this.capacity();
    this.out.update(dt);
    if (this.popT < 1 && !this.popHold) this.popT = Math.min(1, this.popT + dt / ANIM.stationPop);
    if (this.shineT < 1) this.shineT = Math.min(1, this.shineT + dt / 0.7);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3);
    if (!this.built || !this.isProducer) return;
    const g = this.game;
    // Wer arbeitet hier? Spieler doppelt so schnell wie Mitarbeiter allein.
    let mul = 0;
    if (this.operated) {
      if (this.playerHere) mul = g.helpFactor();
      else if (this.workerHere && this.worker) mul = this.worker.productionMul();
    } else mul = this.playerHere ? 1.25 : 1;
    this.activeT = mul > 0 ? Math.min(1, this.activeT + dt * 3) : Math.max(0, this.activeT - dt * 2);
    if (this.out.full()) { this.cur = null; return; }
    // Notration: Lager und Station leer, kein Geld -> alle 10 Sekunden ein Klassiker
    if (!this.cur && this.type === 'grill' && this.mode === 'burger' && this.emergencyCheck(dt)) {
      this.emergencyT += dt;
      if (this.emergencyT >= SUPPLY.EMERGENCY_INTERVAL) { this.emergencyT = 0; this.finish(g.emergencyProduct(), true); }
      return;
    }
    if (mul <= 0) return;
    if (!this.cur) {
      this.cur = g.chooseProduction(this);
      this.prog = 0;
      if (!this.cur) return;
    }
    const time = this.cur.time / this.speedMul();
    this.prog += dt * mul / time;
    if (this.type === 'grill' && Math.random() < dt * 9 * this.activeT) g.fx.steam(this.cx + rand(-12, 12), this.cy, (this.def.h || 30) + 4);
    if (this.type === 'fryer' && Math.random() < dt * 5 * this.activeT) g.fx.steam(this.cx - 8, this.cy, (this.def.h || 30) + 2);
    if (this.prog >= 1) this.finish(this.cur, false);
  }
  emergencyCheck(dt) {
    this.emCheckT = (this.emCheckT || 0) - dt;
    if (this.emCheckT <= 0) { this.emCheckT = 0.5; this.emNeeded = this.game.needsEmergency() && !this.game.chooseProduction(this); }
    if (!this.emNeeded) this.emergencyT = 0;
    return this.emNeeded;
  }
  finish(prod, emergency) {
    const g = this.game;
    if (!emergency) g.consume(this, prod);
    const it = { k: prod.k, p: prod.pid, layers: prod.layers };
    const sp = this.outSlot(this.out.n, this.out.items);
    this.out.push(it, { x: sp.x, y: sp.y, z: sp.z + 18 }, 0);
    this.cur = null; this.prog = 0;
    this.flash = 1;
    g.audio.pop(0.9 + Math.random() * 0.2);
    if (emergency) g.ui.toast('Notration: ein Klassiker auf Kosten des Hauses', 'info', 'notration');
  }
  // Zutaten einer Portion (Pack) übernehmen
  acceptPack(pack) {
    const sup = this.supply();
    const inputs = stationInputs(this, this.game);
    if (!inputs.includes(pack.ing)) return false;
    if ((sup[pack.ing] || 0) + pack.n > this.stockCap() + SUPPLY.PACK_SIZE - 1) return false;
    sup[pack.ing] = (sup[pack.ing] || 0) + pack.n;
    return true;
  }
  // Bedarf an Zutaten (für Auffüller und Spieler am Lager)
  needs() {
    const res = [];
    if (!this.built || !this.isProducer) return res;
    const sup = this.supply();
    const cap = this.stockCap();
    for (const ing of stationInputs(this, this.game)) {
      if (!this.game.isTracked(ing)) continue;
      const have = sup[ing] || 0;
      if (have < cap) res.push({ ing, missing: cap - have, ratio: have / cap });
    }
    return res;
  }

  // ---------------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------------
  sortY() { return this.r.y + this.r.d; }
  drawShadow(rd) {
    if (!this.built || this.def.deco || this.type === 'delivery') return;
    rd.shadowRect(this.r.x, this.r.y, this.r.w, this.r.d, this.def.h || 20);
  }
  scaleNow() { return this.popT < 1 ? Ease.pop(this.popT) : 1; }

  draw(rd, alpha = 1) {
    if (!this.built) return;
    const c = rd.ctx;
    const s = this.scaleNow();
    if (s <= 0.001) return;
    c.save();
    if (s !== 1) {
      const ax = rd.px(this.cx, 0), ay = (this.r.y + this.r.d) * GY;
      c.translate(ax, ay); c.scale(s, s); c.translate(-ax, -ay);
    }
    if (alpha < 1) c.globalAlpha *= alpha;
    const fn = DRAW[this.type];
    if (fn) fn(rd, this);
    if (this.isProducer || this.type === 'storage') upgradeMarks(rd, this);
    // Produkte auf der Station
    for (let i = 0; i < this.out.n; i++) {
      const p = this.out.pos(i);
      drawItem(rd, this.out.items[i], rd.px(p.x, p.z), p.y * GY - p.z, 0.66);
    }
    if (this.type === 'drinks') drinksGlass(rd, this);
    // Glanz-Sweep nach Upgrade
    if (this.shineT < 1) shineSweep(rd, this);
    c.restore();
    // Fortschrittsring
    if (this.isProducer && this.cur && this.prog > 0.02) {
      const h = (this.def.h || 30) + 30;
      const X = rd.px(this.cx, h), Y = this.cy * GY - h;
      progressRing(c, X, Y, 9, this.prog, this.def.color);
    }
  }
  drawZone(rd, t) { if (this.built && this.zone && !this.def.deco) drawZoneRect(rd, this.zone, t, this.playerHere, this.def.color); }
}

// -----------------------------------------------------------------------------
// Zeichen-Hilfen
// -----------------------------------------------------------------------------
export function drawZoneRect(rd, z, t, active, color = '#fff', prog = 0) {
  const c = rd.ctx;
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
  const grow = active ? 3 : pulse * 1.5;
  c.save();
  c.lineJoin = 'round';
  roundRectPath(c, z.x - grow, z.y * GY - grow * GY, z.w + grow * 2, z.d * GY + grow * 2 * GY, 10);
  c.fillStyle = active ? 'rgba(255,255,255,0.32)' : `rgba(255,255,255,${0.1 + pulse * 0.08})`;
  c.fill();
  c.setLineDash([9, 7]);
  c.lineDashOffset = -t * 18;
  c.lineWidth = active ? 3.4 : 2.6;
  c.strokeStyle = active ? '#fff' : 'rgba(255,255,255,0.85)';
  c.stroke();
  c.setLineDash([]);
  if (prog > 0) {
    roundRectPath(c, z.x + 4, z.y * GY + 3, (z.w - 8) * clamp(prog, 0, 1), z.d * GY - 6, 7);
    c.fillStyle = 'rgba(52,199,89,0.55)'; c.fill();
  }
  c.restore();
  void color;
}

export function progressRing(c, X, Y, r, p, color) {
  c.save();
  c.lineCap = 'round';
  c.fillStyle = 'rgba(255,255,255,0.92)'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath(); c.arc(X, Y, r + 3, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = color || P.gruen; c.lineWidth = 4;
  c.beginPath(); c.arc(X, Y, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p, 0, 1)); c.stroke();
  c.restore();
}

function shineSweep(rd, st) {
  const c = rd.ctx;
  const h = st.def.h || 30;
  const x0 = rd.px(st.r.x, h), x1 = rd.px(st.r.x + st.r.w, h);
  const y0 = st.r.y * GY - h, y1 = (st.r.y + st.r.d) * GY;
  const t = st.shineT;
  const sx = x0 - 20 + (x1 - x0 + 40) * t;
  c.save();
  c.globalAlpha = 0.55 * Math.sin(Math.PI * t);
  c.fillStyle = '#fff';
  c.beginPath(); c.moveTo(sx, y0); c.lineTo(sx + 14, y0); c.lineTo(sx - 6, y1); c.lineTo(sx - 20, y1); c.closePath(); c.fill();
  c.restore();
}

function drinksGlass(rd, st) {
  const c = rd.ctx;
  const h = st.def.h;
  // Glasscheibe über den Getränken
  const k = rd.k(st.cx);
  const yb = (st.r.y + st.r.d) * GY;
  const x0 = st.r.x + 6, x1 = st.r.x + st.r.w - 6;
  c.save();
  c.fillStyle = 'rgba(191,233,255,0.28)';
  c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath();
  c.moveTo(x0 + 6 * k, yb - 6); c.lineTo(x1 + 6 * k, yb - 6); c.lineTo(x1 + (h - 6) * k, yb - h + 6); c.lineTo(x0 + (h - 6) * k, yb - h + 6); c.closePath();
  c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.5)';
  c.beginPath(); c.moveTo(x0 + 10 + 12 * k, yb - 12); c.lineTo(x0 + 18 + (h - 14) * k, yb - h + 14); c.lineTo(x0 + 24 + (h - 14) * k, yb - h + 14); c.lineTo(x0 + 16 + 12 * k, yb - 12); c.closePath(); c.fill();
  // blinkende Lampe
  const on = Math.sin(st.t * 4) > 0;
  c.fillStyle = on ? '#7CFFB2' : '#2E7D4F';
  c.beginPath(); c.arc(x1 + (h - 4) * k - 4, yb - h + 3, 2.6, 0, Math.PI * 2); c.fill();
  c.restore();
}

const DRAW = {
  grill(rd, st) {
    const g = rd.ctx;
    const h = st.def.h;
    const glow = st.activeT;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, h, st.def.color, {
      front: (c, w, hh) => {
        c.fillStyle = 'rgba(43,45,66,0.35)';
        for (let x = 8; x < w * 0.5; x += 9) { roundRectPath(c, x, 8, 5, hh - 16, 2); c.fill(); }
        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * 0.62 + i * 10, hh * 0.5, 3.2, 0, Math.PI * 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = LINE; c.stroke(); }
      },
      top: (c, w, dd) => {
        c.fillStyle = '#4A4F66'; roundRectPath(c, 4, 3, w * 0.5, dd - 6, 4); c.fill();
        if (glow > 0) { c.fillStyle = `rgba(255,140,40,${0.25 + 0.2 * glow * (0.7 + 0.3 * Math.sin(st.t * 20))})`; roundRectPath(c, 5, 4, w * 0.5 - 2, dd - 8, 4); c.fill(); }
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5;
        for (let x = 8; x < w * 0.5; x += 6) { c.beginPath(); c.moveTo(x, 5); c.lineTo(x, dd - 5); c.stroke(); }
        // Patties auf dem Rost während der Produktion
        if (st.cur) {
          const n = st.cur.k === 'burger' ? 1 : 1;
          for (let i = 0; i < n; i++) {
            const px = w * 0.25, py = dd * 0.5;
            const sq = 1 + Math.sin(st.t * 18) * 0.04 * glow;
            c.fillStyle = mixPatty(st.prog);
            c.beginPath(); c.ellipse(px, py, 10 * sq, 5.5 / sq, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.8; c.strokeStyle = LINE; c.stroke();
          }
        }
      },
    });
    void g;
  },
  fryer(rd, st) {
    const h = st.def.h;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, h, st.def.color, {
      front: (c, w, hh) => {
        c.fillStyle = 'rgba(43,45,66,0.25)'; roundRectPath(c, 6, 7, w - 12, hh - 14, 4); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, hh / 2, 4, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.5; c.strokeStyle = LINE; c.stroke();
      },
      top: (c, w, dd) => {
        const bw = w * 0.46;
        c.fillStyle = '#C79A16'; roundRectPath(c, 4, 3, bw, dd - 6, 3); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.8; c.stroke();
        // Blubbern
        const a = st.activeT;
        c.fillStyle = 'rgba(255,255,255,0.6)';
        for (let i = 0; i < 4; i++) {
          const ph = (st.t * (1.5 + i * 0.3) + i * 0.37) % 1;
          const r = 1.2 + ph * 2.2 * (0.4 + a);
          c.globalAlpha = (1 - ph) * (0.35 + a * 0.65);
          c.beginPath(); c.arc(8 + (i * 7.3) % (bw - 8), 6 + ((i * 5.1) % (dd - 10)), r, 0, Math.PI * 2); c.fill();
        }
        c.globalAlpha = 1;
        c.strokeStyle = '#8A93A6'; c.lineWidth = 2.5;
        c.beginPath(); c.moveTo(bw * 0.5 + 4, dd / 2); c.lineTo(bw * 0.5 + 4, -6); c.stroke();
      },
    });
  },
  drinks(rd, st) {
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, st.def.h, st.def.color, {
      front: (c, w, hh) => {
        c.fillStyle = '#E8FBFF'; roundRectPath(c, 6, 6, w - 12, hh - 12, 5); c.fill();
        c.strokeStyle = 'rgba(43,45,66,0.2)'; c.lineWidth = 1.5;
        for (let y = 22; y < hh - 8; y += 17) { c.beginPath(); c.moveTo(8, y); c.lineTo(w - 8, y); c.stroke(); }
      },
      top: (c, w, dd) => { c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(6, 3, w - 12, 3); },
    });
  },
  dessert(rd, st) {
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, st.def.h, st.def.color, {
      front: (c, w, hh) => {
        c.fillStyle = '#fff'; c.font = `700 9px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EIS', w / 2, hh / 2);
      },
      top: (c, w, dd) => {
        const cols = ['#FF9ECF', '#FFF6D6', '#8B5A2B'];
        for (let i = 0; i < 3; i++) { c.fillStyle = cols[i]; roundRectPath(c, 5 + i * (w - 10) / 3, 3, (w - 10) / 3 - 3, dd - 6, 3); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke(); }
      },
    });
  },
  assembly(rd, st) {
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, st.def.h, st.def.color, {
      top: (c, w, dd) => {
        c.fillStyle = '#F1F7FA'; roundRectPath(c, 4, 3, w - 8, dd - 6, 4); c.fill();
        const sup = st.supply();
        let x = 8;
        for (const ing of ['salat', 'kaese', 'tomate', 'sauce', 'gurke', 'zwiebel', 'speck']) {
          if (x > w - 14) break;
          if (!(sup[ing] > 0) && st.game.isTracked(ing)) continue;
          c.fillStyle = INGREDIENTS[ing].color; roundRectPath(c, x, 5, 9, dd * 0.35, 2); c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.2; c.stroke();
          x += 11;
        }
      },
    });
  },
  pc(rd, st) {
    const h = st.def.h;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, h, st.def.color, {
      front: (c, w, hh) => { c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(5, hh - 9, w - 10, 3); },
    });
    // Laptop
    const c = rd.ctx;
    const x = st.r.x + st.r.w * 0.18, w = st.r.w * 0.64;
    const y = st.r.y + st.r.d * 0.35;
    rd.box(x, y, w, st.r.d * 0.45, 3, '#D8DEE9', { z0: h, lw: 2 });
    const k = rd.k(x + w / 2);
    const sx0 = x + (h + 3) * k, sy = y * GY - h - 3;
    const sh = 20;
    c.save();
    c.lineJoin = 'round';
    c.beginPath(); c.moveTo(sx0, sy); c.lineTo(sx0 + w, sy); c.lineTo(sx0 + w + sh * k, sy - sh); c.lineTo(sx0 + sh * k, sy - sh); c.closePath();
    c.fillStyle = '#3D4157'; c.fill(); c.strokeStyle = LINE; c.lineWidth = 2.4; c.stroke();
    c.beginPath(); c.moveTo(sx0 + 3, sy - 3); c.lineTo(sx0 + w - 3, sy - 3); c.lineTo(sx0 + w - 3 + (sh - 6) * k, sy - sh + 3); c.lineTo(sx0 + 3 + (sh - 6) * k, sy - sh + 3); c.closePath();
    c.fillStyle = st.playerHere ? '#7CFFE9' : P.tuerkis; c.fill();
    if (Math.sin(st.t * 5) > 0) { c.fillStyle = '#fff'; c.fillRect(sx0 + 8 + 6 * k, sy - 9, 5, 2); }
    c.restore();
    // Auto-Nachbestellung: Drucker mit Bestellzettel
    if (st.world.visuals && st.world.visuals.has('autoorder')) {
      rd.box(st.r.x + st.r.w - 16, st.r.y + 4, 14, 10, 8, '#D8DEE9', { z0: h, lw: 1.8 });
      const px = rd.px(st.r.x + st.r.w - 9, h + 10), py = (st.r.y + 4) * GY - h - 8 - Math.abs(Math.sin(st.t * 2)) * 4;
      c.fillStyle = '#fff'; c.strokeStyle = LINE; c.lineWidth = 1.4; c.fillRect(px - 4, py - 6, 8, 8); c.strokeRect(px - 4, py - 6, 8, 8);
    }
  },
  board(rd, st) {
    const z0 = 14;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, st.def.h, { top: '#C98A4B', front: '#2F5D3A', side: '#7A4E25', stripe: '#E0B07A', line: LINE }, {
      z0,
      front: (c, w, hh) => {
        c.strokeStyle = P.holz; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, hh - 4);
        const items = st.game.boardLines ? st.game.boardLines() : [];
        const n = Math.min(4, items.length);
        const lh = Math.min(11, (hh - 10) / Math.max(1, n));
        let y = 6 + lh / 2;
        for (const it of items.slice(0, 4)) {
          c.globalAlpha = it.soldOut ? 0.4 : 1;
          const pr = st.game.ui.fmt(it.price);
          c.font = `600 ${Math.min(8, lh * 0.75)}px ${FONT}`;
          const pw = c.measureText(pr).width;
          const nameSize = fitFont(c, it.name, w - 14 - pw, Math.min(8, lh * 0.75), 4, 600);
          c.font = `600 ${nameSize}px ${FONT}`; c.textBaseline = 'middle';
          c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(it.name, 5, y);
          c.font = `700 ${Math.min(8, lh * 0.75)}px ${FONT}`; c.fillStyle = P.gelb; c.textAlign = 'right'; c.fillText(pr, w - 5, y);
          if (it.soldOut) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, y); c.lineTo(w - 4, y); c.stroke(); }
          c.globalAlpha = 1;
          y += lh;
        }
      },
    });
    // Stütze
    rd.box(st.r.x + st.r.w / 2 - 3, st.r.y, 6, st.r.d, z0, '#7A4E25', { stripe: false, lw: 2 });
  },
  storage(rd, st) {
    if (st.place.look === 'shelves') return shelvesDraw(rd, st);
    const h = st.def.h;
    const fill = st.game.storageFill ? st.game.storageFill() : 0;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, h, st.def.color, {
      front: (c, w, hh) => {
        c.strokeStyle = 'rgba(43,45,66,0.3)'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(4, hh / 2); c.lineTo(w - 4, hh / 2); c.stroke();
        const lab = st.place.label || 'Lager';
        const sz = fitFont(c, lab.toUpperCase(), w - 10, 10, 6);
        outlinedText(c, lab.toUpperCase(), w / 2, hh / 2, sz, '#fff', LINE);
      },
    });
    // Kisten-Füllstand auf dem Deckel
    const n = Math.round(fill * 6);
    for (let i = 0; i < n; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const X = rd.px(st.r.x + 13 + col * (st.r.w - 26) / 2, h + row * 13), Y = (st.r.y + st.r.d * 0.55) * GY - h - row * 13;
      drawCrate(rd.ctx, X, Y, '#fff', 0.55);
    }
  },
  delivery(rd, st) { /* Bodenmarkierung wird in drawZone gezeichnet */ },
  aufsteller(rd, st) {
    // Werbeaufsteller (Kundenstopper) mit dem Namen
    const name = st.game.state.name || '';
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, 50, { top: '#C98A4B', front: '#2F5D3A', side: '#7A4E25', stripe: '#E0B07A', line: LINE }, {
      front: (c, w, hh) => {
        c.strokeStyle = P.holz; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, hh - 4);
        c.save(); c.translate(w / 2, hh * 0.35); c.rotate(-0.08);
        const sz = fitFont(c, name, w - 8, 10, 4);
        c.font = `700 ${sz}px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 0, 0);
        c.restore();
        drawBurger(c, w / 2, hh - 6, ['patty', 'kaese', 'salat'], 0.5, 1.4);
      },
    });
  },
  coldroom(rd, st) {
    const c = rd.ctx;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, 72, { top: '#E8F6FF', front: '#DFF2FF', side: '#A9D4EE', stripe: '#fff', line: LINE }, {
      front: (g, w, h) => {
        g.fillStyle = '#B8BFCC'; roundRectPath(g, w * 0.3, 8, w * 0.4, h - 10, 4); g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
        g.fillStyle = '#5A5F7A'; g.fillRect(w * 0.62, h * 0.45, 4, 12);
        g.strokeStyle = '#5AC8FA'; g.lineWidth = 2.4;
        const cx = w * 0.15, cy = 20;
        for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(cx - Math.cos(a) * 7, cy - Math.sin(a) * 7); g.lineTo(cx + Math.cos(a) * 7, cy + Math.sin(a) * 7); g.stroke(); }
        g.fillStyle = P.uiDunkel; g.font = `700 8px ${FONT}`; g.textAlign = 'center'; g.fillText('KÜHLRAUM', w / 2, 6);
      },
    });
    if (Math.random() < 0.08) st.game.fx.spawn('steam', st.cx + (Math.random() - 0.5) * 20, st.r.y + st.r.d, 8, { vz: 8, vx: (Math.random() - 0.5) * 10, life: 1.2, size: 6, color: 'rgba(220,240,255,0.6)', drag: 1 });
    void c;
  },
  playcorner(rd, st) {
    const c = rd.ctx;
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, 18, P.tuerkis, {
      top: (g, w, dd) => {
        const cols = [P.rot, P.gelb, P.gruen, P.blau, P.lila, P.orange];
        for (let i = 0; i < 26; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.arc(5 + (i * 13.7) % (w - 10), 4 + (i * 7.3) % (dd - 8), 3.4, 0, Math.PI * 2); g.fill(); }
      },
      front: (g, w, h) => { g.fillStyle = '#fff'; g.font = `700 8px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KINDERECKE', w / 2, h / 2); },
    });
    // Luftballons
    const cols = [P.rot, P.gelb, P.lila];
    for (let i = 0; i < 3; i++) {
      const bx = rd.px(st.r.x + 12 + i * 18, 70), by = st.r.y * GY - 70 + Math.sin(st.t * 2 + i) * 3;
      c.strokeStyle = LINE; c.lineWidth = 1; c.beginPath(); c.moveTo(bx, by + 9); c.lineTo(rd.px(st.r.x + 12 + i * 18, 18), st.r.y * GY - 18); c.stroke();
      c.fillStyle = cols[i]; c.lineWidth = 2; c.beginPath(); c.ellipse(bx, by, 7, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  },
  saucebar(rd, st) {
    if (st.place.look === 'salat') {
      rd.box(st.r.x, st.r.y, st.r.w, st.r.d, 30, P.gruen, {
        top: (c, w, dd) => {
          const cols = ['#34C759', '#FF3B30', '#FFD60A', '#9ACD32'];
          for (let i = 0; i < 4; i++) { c.fillStyle = '#fff'; c.strokeStyle = LINE; c.lineWidth = 1.5; c.beginPath(); c.ellipse(8 + i * (w - 16) / 3, dd / 2, 7, 4, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = cols[i]; c.beginPath(); c.ellipse(8 + i * (w - 16) / 3, dd / 2 - 1, 5, 2.5, 0, 0, Math.PI * 2); c.fill(); }
        },
        front: (c, w, hh) => { c.font = `700 9px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SALATBAR', w / 2, hh / 2); },
      });
      return;
    }
    rd.box(st.r.x, st.r.y, st.r.w, st.r.d, 30, P.orange, {
      top: (c, w, dd) => {
        const cols = ['#FF6F3C', '#E0B000', '#7A2E12', '#34C759'];
        for (let i = 0; i < 4; i++) {
          const x = 8 + i * (w - 16) / 3;
          c.fillStyle = cols[i]; c.strokeStyle = LINE; c.lineWidth = 1.6;
          roundRectPath(c, x - 4, dd * 0.15 - 12, 8, 16, 3); c.fill(); c.stroke();
          c.fillStyle = '#fff'; c.fillRect(x - 1.5, dd * 0.15 - 16, 3, 5);
        }
      },
      front: (c, w, hh) => { c.font = `700 9px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SAUCEN', w / 2, hh / 2); },
    });
  },
  tables(rd, st) {
    if (st.place.look === 'inside') {
      // Tische mit Stühlen im Gastraum
      const spots = [[0.12, 0.2], [0.45, 0.2], [0.78, 0.2], [0.12, 0.75], [0.45, 0.75], [0.78, 0.75]];
      for (const [dx, dy] of spots) {
        const x = st.r.x + st.r.w * dx, y = st.r.y + st.r.d * dy;
        rd.box(x - 26, y - 4, 10, 10, 14, '#FF6FA8', { lw: 2 });
        rd.box(x + 16, y - 4, 10, 10, 14, '#FF6FA8', { lw: 2 });
        rd.box(x - 3, y - 3, 6, 6, 22, '#5A5F7A', { stripe: false, lw: 1.6 });
        rd.box(x - 15, y - 10, 30, 20, 4, '#FFFFFF', { z0: 22, lw: 2.2 });
      }
      return;
    }
    for (const [dx, dy] of [[0.25, 0.25], [0.65, 0.65]]) {
      const x = st.r.x + st.r.w * dx, y = st.r.y + st.r.d * dy;
      parasolTable(rd, x, y, st.t);
    }
  },
  lights(rd, st) {
    const c = rd.ctx;
    const z = st.place.z || 80;
    const x0 = st.r.x, x1 = st.r.x + st.r.w, y = st.r.y;
    c.save();
    c.strokeStyle = LINE; c.lineWidth = 1.6;
    const n = 16;
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t;
      const sag = Math.sin(t * Math.PI * 3) * 0 + Math.abs(Math.sin(t * Math.PI * 3)) * 8;
      const X = rd.px(x, z), Y = y * GY - z + sag;
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    }
    c.stroke();
    const cols = [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen, P.orange];
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t;
      const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 8;
      const X = rd.px(x, z), Y = y * GY - z + sag + 4;
      const tw = 0.6 + 0.4 * Math.sin(st.t * 3 + i * 1.7);
      c.fillStyle = cols[i % cols.length];
      c.globalAlpha = 0.3 * tw; c.beginPath(); c.arc(X, Y, 10, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.75 + 0.25 * tw; c.beginPath(); c.arc(X, Y, 4.6, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.6; c.stroke();
    }
    c.restore();
  },
  awning(rd, st, alpha = 1) {
    // Markise: gestreifte Schräge über dem Fenster
    const c = rd.ctx;
    const z1 = 86, z2 = 66;
    const x0 = st.r.x, x1 = st.r.x + st.r.w;
    const yA = st.r.y, yB = st.r.y + st.r.d;
    const n = 8;
    c.save();
    const fade = st.fade != null ? st.fade : 0.92;
    c.globalAlpha *= fade * 0.55;
    c.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n;
      c.beginPath();
      c.moveTo(rd.px(a, z1), yA * GY - z1); c.lineTo(rd.px(b, z1), yA * GY - z1); c.lineTo(rd.px(b, z2), yB * GY - z2); c.lineTo(rd.px(a, z2), yB * GY - z2); c.closePath();
      c.fillStyle = i % 2 ? '#fff' : BRAND.accent; c.fill();
    }
    c.globalAlpha /= 0.55;
    c.strokeStyle = LINE; c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(rd.px(x0, z1), yA * GY - z1); c.lineTo(rd.px(x1, z1), yA * GY - z1); c.lineTo(rd.px(x1, z2), yB * GY - z2); c.lineTo(rd.px(x0, z2), yB * GY - z2); c.closePath(); c.stroke();
    // Bogenkante
    for (let i = 0; i < n; i++) {
      const a = x0 + (x1 - x0) * (i + 0.5) / n;
      c.beginPath(); c.arc(rd.px(a, z2), yB * GY - z2, (x1 - x0) / n / 2, 0, Math.PI); c.fillStyle = i % 2 ? '#fff' : BRAND.accent; c.fill(); c.stroke();
    }
    c.restore();
    void alpha;
  },
};
// Ausbaustufen sichtbar machen: Abzeichen mit Punkten je Stufe (Tempo blau,
// Kapazität grün, Gewinn gold), ab Gewinn 3 goldene Kante, ab 10 Stufen Glanz.
function upgradeMarks(rd, st) {
  const u = st.up;
  const tot = (u.tempo || 0) + (u.kapazitaet || 0) + (u.gewinn || 0);
  if (!tot) return;
  const c = rd.ctx;
  const h = st.type === 'storage' && st.place.look === 'shelves' ? 66 : (st.def.h || 30);
  const X = rd.px(st.r.x + 4, h * 0.5), Y = (st.r.y + st.r.d) * GY - 5;
  const rows = [['tempo', P.blau], ['kapazitaet', P.gruen], ['gewinn', '#FFC21A']].filter(([k]) => u[k] > 0);
  const w = 6 + 6 * Math.max(...rows.map(([k]) => u[k])), hh = 4 + rows.length * 6;
  c.save();
  roundRectPath(c, X, Y - hh, w, hh, 3); c.fillStyle = 'rgba(43,45,66,0.85)'; c.fill();
  rows.forEach(([k, col], r) => { c.fillStyle = col; for (let i = 0; i < u[k]; i++) { c.beginPath(); c.arc(X + 5 + i * 6, Y - hh + 5 + r * 6, 2.2, 0, Math.PI * 2); c.fill(); } });
  if ((u.gewinn || 0) >= 3) {
    const k = rd.k(st.cx);
    c.strokeStyle = '#FFC21A'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(st.r.x + h * k + 3, (st.r.y + st.r.d) * GY - h); c.lineTo(st.r.x + st.r.w + h * k - 3, (st.r.y + st.r.d) * GY - h); c.stroke();
  }
  if (tot >= 10) {
    const ph = (st.t * 0.6) % 1;
    if (ph < 0.25) { const gx = rd.px(st.r.x + st.r.w * (ph * 4), h), gy = st.r.y * GY - h; c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(gx, gy + 4, 3, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

// Lager mit Regalen: Füllstand als Kisten in den Fächern
function shelvesDraw(rd, st) {
  const extra = (st.game.loc.effects.storageBonus || 0) > 0;
  const h = extra ? 92 : 66;
  const fill = st.game.storageFill ? st.game.storageFill() : 0;
  const r = st.r;
  rd.box(r.x, r.y, r.w, r.d, h, P.orange, {
    front: (c, w, hh) => {
      c.fillStyle = 'rgba(43,45,66,0.55)'; c.fillRect(4, 4, w - 8, hh - 8);
      c.fillStyle = P.orange;
      const R = extra ? 4 : 3;
      for (let i = 1; i < R; i++) c.fillRect(0, i * hh / R - 3, w, 6);
      const slots = Math.floor((w - 8) / 22) * R;
      const n = Math.round(fill * slots);
      let k = 0;
      for (let row = R - 1; row >= 0 && k < n; row--) {
        for (let x = 8; x < w - 20 && k < n; x += 22) {
          drawCrate(c, x + 10, (row + 1) * hh / R - 4, ['#8B4513', '#E8A54B', '#34C759', '#FFD60A', '#FF3B30'][k % 5], 0.62);
          k++;
        }
      }
    },
  });
  const c = rd.ctx;
  const lab = (st.place.label || 'Lager').toUpperCase();
  const X = rd.px(r.x + r.w / 2, h + 10), Y = r.y * GY - h - 10;
  c.save(); c.translate(X, Y);
  c.font = `700 11px ${FONT}`;
  const tw = c.measureText(lab).width + 16;
  roundRectPath(c, -tw / 2, -10, tw, 20, 8); c.fillStyle = P.orange; c.fill(); c.lineWidth = 2.4; c.strokeStyle = LINE; c.stroke();
  outlinedText(c, lab, 0, 0.5, 11, '#fff', LINE);
  c.restore();
}

function mixPatty(p) {
  // roh (rosa) -> gebraten (braun)
  const t = clamp(p, 0, 1);
  const a = [232, 120, 120], b = [139, 69, 19];
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * t)},${Math.round(a[1] + (b[1] - a[1]) * t)},${Math.round(a[2] + (b[2] - a[2]) * t)})`;
}

export function parasolTable(rd, x, y, t) {
  const c = rd.ctx;
  // Stehtisch: Fuß, Stange, runde Platte
  rd.box(x - 3, y - 3, 6, 6, 30, '#5A5F7A', { stripe: false, lw: 1.8 });
  const TX = rd.px(x, 32), TY = y * GY - 32;
  c.save();
  c.lineWidth = 2.6; c.strokeStyle = LINE;
  c.fillStyle = '#C9CED8'; c.beginPath(); c.ellipse(TX, TY + 3, 17, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#F4F6FA'; c.beginPath(); c.ellipse(TX, TY, 17, 7, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.restore();
  // Schirmstange und Schirm
  rd.box(x - 1.5, y - 1.5, 3, 3, 50, '#8A93A6', { z0: 32, stripe: false, lw: 1.2 });
  const X = rd.px(x, 84), Y = y * GY - 84;
  const sway = Math.sin(t * 1.5 + x) * 1.2;
  c.save(); c.lineJoin = 'round';
  const R = 40, n = 10;
  for (let i = 0; i < n; i++) {
    const a0 = i * Math.PI * 2 / n, a1 = (i + 1) * Math.PI * 2 / n;
    c.beginPath(); c.moveTo(X + sway, Y - 12);
    c.lineTo(X + Math.cos(a0) * R, Y + Math.sin(a0) * R * 0.42 + 4);
    c.lineTo(X + Math.cos(a1) * R, Y + Math.sin(a1) * R * 0.42 + 4); c.closePath();
    c.fillStyle = i % 2 ? '#fff' : P.orange; c.fill();
  }
  c.strokeStyle = LINE; c.lineWidth = 2.6;
  c.beginPath(); c.ellipse(X, Y + 4, R, R * 0.42, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = LINE; c.beginPath(); c.arc(X + sway, Y - 12, 3, 0, Math.PI * 2); c.fill();
  c.restore();
}

// -----------------------------------------------------------------------------
// Ausgabe/Kasse (im Van: das Ausgabefenster)
// -----------------------------------------------------------------------------
export class Counter {
  constructor(place, world, game) {
    this.place = place; this.world = world; this.game = game;
    this.id = place.id;
    this.zone = R(place.zone);
    this.display = R(place.display);
    this.displayZ = place.displayZ || 34;
    this.slotsW = place.slots.map(p => ({ x: p[0] * VIEW.TILE, y: p[1] * VIEW.TILE }));
    this.queuePts = place.queue.map(p => ({ x: p[0] * VIEW.TILE, y: p[1] * VIEW.TILE }));
    this.items = new ItemStack(10, (i) => this.slot(i));
    this.playerHere = false; this.cashier = null; this.cashierHere = false;
    this.serveT = 0; this.drawerT = 0; this.t = 0;
    this.kind = place.kind || 'counter';
    this.active = !place.inactive;
    this.spacing = place.spacing || null;
    this.exitW = place.exit ? place.exit.map(p => ({ x: p[0] * VIEW.TILE, y: p[1] * VIEW.TILE })) : null;
    this.spawnW = place.spawn ? { x: place.spawn[0] * VIEW.TILE, y: place.spawn[1] * VIEW.TILE } : null;
  }
  slot(i) {
    if (this.display.d > this.display.w) {
      // senkrechte Ablage (Drive-in-Fenster)
      const rows = Math.max(3, Math.floor(this.display.d / 18));
      const row = i % rows, lay = Math.floor(i / rows);
      return { x: this.display.x + this.display.w / 2, y: this.display.y + 10 + row * ((this.display.d - 20) / (rows - 1)), z: this.displayZ + lay * 18 };
    }
    const cols = Math.max(3, Math.floor(this.display.w / 19));
    const col = i % cols, row = Math.floor(i / cols) % 2, lay = Math.floor(i / (cols * 2));
    return { x: this.display.x + 12 + col * ((this.display.w - 24) / (cols - 1)), y: this.display.y + this.display.d * (0.3 + row * 0.4), z: this.displayZ + lay * 18 };
  }
  hasCashier() { return this.playerHere || this.cashierHere; }
  update(dt) {
    this.t += dt;
    if (this.popT != null && this.popT < 1) this.popT = Math.min(1, this.popT + dt / 0.5);
    this.items.update(dt);
    if (this.drawerT > 0) this.drawerT = Math.max(0, this.drawerT - dt * 2.5);
  }
  drawZone(rd, t) { drawZoneRect(rd, this.zone, t, this.playerHere, P.blau); }
  // Kassen je Bedienplatz (Upgrade "Größeres Fenster" sichtbar), Ausgabe-Schild,
  // Tüten mit Namen (Upgrade "Verpackungen"). Kassenlade springt beim Kassieren auf.
  drawRegister(rd) {
    const g = this.game;
    const n = this.kind === 'drivein' ? 1 : Math.max(1, Math.min(this.slotsW.length, (g.loc.effects.serveSlots || 1)));
    const vertical = this.display.d > this.display.w;
    const z = this.displayZ;
    const pop = this.popT != null && this.popT < 1 ? Ease.pop(this.popT) : 1;
    const c = rd.ctx;
    for (let i = 0; i < n; i++) {
      const x = vertical ? this.display.x - 4 : this.display.x + this.display.w - 26 - i * Math.min(60, (this.display.w - 30) / Math.max(1, n));
      const y = vertical ? this.display.y + this.display.d - 24 : this.display.y - 4;
      c.save();
      if (pop !== 1 && i === n - 1) { const ax = rd.px(x + 11, z), ay = (y + 14) * GY - z; c.translate(ax, ay); c.scale(pop, pop); c.translate(-ax, -ay); }
      rd.box(x, y, 22, 14, 14, P.blau, { z0: z, lw: 2.2, front: (g2, w, h) => { g2.fillStyle = '#7CFFE9'; g2.fillRect(3, 3, w - 6, 4); } });
      if (this.drawerT > 0 && i === 0) {
        const o = Math.sin(Math.min(1, this.drawerT) * Math.PI) * 6;
        rd.box(x + 2, y + 14, 18, 4 + o, 4, '#D8DEE9', { z0: z + 1, lw: 1.6 });
      }
      c.restore();
    }
    // Ausgabe-Schild (ab zwei Bedienplätzen breiter mit Glocken)
    if (!vertical && this.kind !== 'drivein') {
      const wide = n >= 2;
      const sx = this.display.x + 4, sy = this.display.y + 2;
      rd.box(sx, sy, wide ? 40 : 28, 4, 16, wide ? P.gelb : '#FFF6D6', { z0: z, lw: 2, front: (g2, w, h) => {
        g2.fillStyle = P.uiDunkel; g2.font = `700 ${wide ? 7 : 6}px ${FONT}`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('AUSGABE', w / 2, h / 2 + 0.5);
      } });
      if (wide) for (let i = 0; i < n; i++) {
        const bx = rd.px(sx + 50 + i * 14, z + 6), by = (sy + 6) * GY - z - 4;
        c.fillStyle = P.gelb; c.strokeStyle = LINE; c.lineWidth = 1.6;
        c.beginPath(); c.arc(bx, by, 5, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
        c.fillRect(bx - 6, by, 12, 2);
      }
    }
    // Tüten mit Namen
    if (this.world.visuals && this.world.visuals.has('packaging') && !vertical) {
      for (let i = 0; i < 3; i++) {
        const bx = this.display.x + 8 + i * 9, by = this.display.y + this.display.d * 0.6;
        const X = rd.px(bx, z), Y = by * GY - z;
        c.fillStyle = '#F1D9A8'; c.strokeStyle = LINE; c.lineWidth = 1.6;
        roundRectPath(c, X - 5, Y - 16 - (i % 2) * 2, 10, 16, 2); c.fill(); c.stroke();
        c.fillStyle = P.rot; c.fillRect(X - 5, Y - 10 - (i % 2) * 2, 10, 4);
      }
    }
  }
  drawItems(rd) {
    for (let i = 0; i < this.items.n; i++) {
      const p = this.items.pos(i);
      drawItem(rd, this.items.items[i], rd.px(p.x, p.z), p.y * GY - p.z, 0.64);
    }
  }
}

export { rectCenter, inRect };

// =============================================================================
// customers.js – Kunden: Typen, Vorlieben, Wahl von der Karte, Schlange,
// Bedienung an der Kasse, Reaktionen, Stehtische. Steering mit Ausweichen.
// =============================================================================
import { CUSTOMERS, CUSTOMER_TYPES, PREFERENCES, PALETTE, VIEW, REPUTATION, ECON, EVENTS } from './config.js';
import { clamp, rand, pick, approach, lerp, Ease } from './anim.js';
import { ItemStack, itemHeight, drawItem, pushOut, dist } from './world.js';
import { drawCharacter, drawIcon, bubble, drawBurger, drawFries, drawDrink, drawDessert, lighten } from './render.js';
import { chooseOrder } from './menu.js';

const GY = VIEW.GY;
const P = PALETTE;
const BODY_COLORS = ['#FF6FA8', '#1E90FF', '#34C759', '#FF9500', '#AF52DE', '#00C7BE', '#FFD60A', '#FF3B30', '#7ED957', '#5AC8FA', '#FF8A65', '#C780FF'];
const ACCESSORY = { sparfuchs: 'sparschwein', goenner: 'zylinder', tourist: 'sonnenhut', feinschmecker: 'baskenmuetze', normalo: null };

export class Customer {
  constructor(game, type, spawn, counter) {
    this.game = game; this.type = type; this.counter = counter;
    this.car = counter && counter.kind === 'drivein';
    this.x = this.px = this.rx = spawn.x; this.y = this.py = this.ry = spawn.y;
    this.vx = 0; this.vy = 0;
    this.speed = CUSTOMERS.SPEED * rand(0.85, 1.15);
    this.body = pick(BODY_COLORS);
    this.accessory = ACCESSORY[type] || (Math.random() < 0.3 ? 'muetze' : null);
    this.accColor = pick(BODY_COLORS);
    this.pref = Math.random() < 0.7 ? pick(PREFERENCES) : null;
    this.patience = CUSTOMER_TYPES[type].patience * rand(0.7, 1.3);
    this.state = 'walkIn';
    this.path = []; this.target = null;
    this.order = null; this.waitT = 0; this.stateT = 0;
    this.walk = Math.random(); this.facing = 1; this.blinkT = rand(1, 4); this.blink = 0;
    this.mood = 0; this.wobble = 0; this.bob = 0;
    this.bubbleT = 0; this.bubbleKind = null; this.bubbleIcon = null;
    this.reactions = []; // { icon, t }
    this.idleKind = Math.floor(Math.random() * 3);
    // Stammkunden (ab dem Restaurant): Stern-Abzeichen, treu und großzügig
    this.regular = !this.car && (game.stage.id === 'restaurant' || game.stage.branch || game.stage.flagship) && Math.random() < 0.12;
    if (this.regular) { this.patience *= 1.4; this.pref = null; }
    this.hands = new ItemStack(4, (i, items) => {
      let z = 16; for (let j = 0; j < i; j++) z += itemHeight(items[j]) * 0.8;
      return { x: this.rx + this.facing * 4, y: this.ry + 4, z };
    });
    this.dead = false;
    this.exit = null;
    this.qIndex = -1;
  }
  get radius() { return CUSTOMERS.RADIUS; }
  goTo(x, y) {
    if (this.car) { this.path = [{ x, y }]; this.target = { x, y }; return; }
    this.path = this.game.world.nav.findPath(this.x, this.y, x, y); this.target = { x, y };
  }
  react(icon) { this.reactions.push({ icon, t: 0 }); }
  showBubble(kind, icon, dur = 1.6) { this.bubbleKind = kind; this.bubbleIcon = icon; this.bubbleT = dur; this.bubblePop = 0; }

  update(dt) {
    this.px = this.x; this.py = this.y;
    this.stateT += dt;
    // Bewegung entlang der Wegpunkte
    let moving = false;
    if (this.path.length) {
      const wp = this.path[0];
      const dx = wp.x - this.x, dy = wp.y - this.y, d = Math.hypot(dx, dy);
      const sp = this.speed * (this.state === 'queue' || this.state === 'counter' ? 1.1 : 1);
      if (d < 4) { this.path.shift(); }
      else {
        const slow = this.path.length === 1 ? clamp(d / 30, 0.25, 1) : 1;
        const tx = dx / d * sp * slow, ty = dy / d * sp * slow;
        this.vx = approach(this.vx, tx, dt, 0.09); this.vy = approach(this.vy, ty, dt, 0.09);
        moving = true;
      }
    }
    if (!moving) { this.vx = approach(this.vx, 0, dt, 0.08); this.vy = approach(this.vy, 0, dt, 0.08); }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (!this.car && this.state !== 'queue' && this.state !== 'counter') pushOut(this, this.radius - 2, this.game.world.solids);
    const sp = Math.hypot(this.vx, this.vy);
    this.walk = (this.walk + dt * (1 + sp / 70)) % 1;
    if (Math.abs(this.vx) > 8) this.facing = approach(this.facing, Math.sign(this.vx) * 0.8, dt, 0.08);
    else if (this.state === 'counter' || this.state === 'queue') this.facing = approach(this.facing, 0, dt, 0.2);
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = rand(2, 5); }
    if (this.blink > 0) this.blink = Math.max(0, this.blink - dt / 0.13);
    if (this.bubbleT > 0) { this.bubbleT -= dt; this.bubblePop = Math.min(1, (this.bubblePop || 0) + dt / 0.25); }
    for (const r of this.reactions) r.t += dt;
    this.reactions = this.reactions.filter(r => r.t < 1.3);
    this.hands.update(dt);
    this.speedRatio = clamp(sp / CUSTOMERS.SPEED, 0, 1);

    switch (this.state) {
      case 'walkIn':
        if (!this.path.length && this.stateT > 0.2) { this.state = 'decide'; this.stateT = 0; this.showBubble('think', null, CUSTOMERS.DECIDE_TIME + 0.2); }
        else if (this.stateT > 1 && this.path.length === 0) this.state = 'decide';
        break;
      case 'decide':
        if (this.stateT >= CUSTOMERS.DECIDE_TIME) this.game.customers.decide(this);
        break;
      case 'queue':
      case 'counter':
        this.waitT += dt;
        if (this.waitT > CUSTOMERS.WAIT_IMPATIENT * this.patience) {
          this.wobble = Math.sin(this.stateT * 12) * 0.8;
          if (Math.random() < dt * 0.15) this.react('clock');
          this.mood = approach(this.mood, -0.4, dt, 3);
        } else this.wobble = approach(this.wobble, 0, dt, 0.1);
        break;
      case 'eat':
        this.mood = approach(this.mood, 1, dt, 0.5);
        this.bob = Math.sin(this.stateT * 6) * 0.5;
        if (this.stateT > this.eatTime) { this.state = 'leave'; this.stateT = 0; this.hands.items.length = 0; this.game.leaveTray(this.tableSpot); this.tableSpot = null; this.leave(); }
        break;
      case 'toTable':
        if (!this.path.length) { this.state = 'eat'; this.stateT = 0; this.eatTime = rand(3.5, 6); }
        break;
      case 'leave':
      case 'reject':
        if (!this.path.length) this.dead = true;
        break;
    }
  }
  leave() {
    if (this.car && this.counter.exitW) { this.path = this.counter.exitW.map(p => ({ ...p })); return; }
    const sp = this.exit || pick(this.game.world.spawnsW);
    this.goTo(sp.x, sp.y);
  }
  interp(a) { this.rx = lerp(this.px, this.x, a); this.ry = lerp(this.py, this.y, a); }

  drawShadow(rd) { if (this.car) rd.shadowRect(this.rx - 19, this.ry - 38, 38, 76, 26); else rd.shadowEllipse(this.rx, this.ry, 15, 6, 0.2); }
  draw(rd) {
    const c = rd.ctx;
    if (this.car) { this.drawCar(rd); return; }
    drawCharacter(c, this.rx, this.ry * GY, {
      kind: 'customer', body: this.body, facing: this.facing, walk: this.walk, speed: this.speedRatio,
      blink: this.blink, mood: this.mood, wobble: this.wobble, accessory: this.accessory, accColor: this.accColor, breath: Math.sin(this.stateT * 2 + this.idleKind),
      squash: this.idleKind === 1 && this.speedRatio < 0.1 ? Math.sin(this.stateT * 3) * 0.02 : 0,
    });
    for (let i = 0; i < this.hands.n; i++) {
      const p = this.hands.pos(i);
      drawItem(rd, this.hands.items[i], rd.px(p.x, p.z), p.y * GY - p.z, 0.6);
    }
    if (this.regular) drawIcon(c, 'star', this.rx - 13, this.ry * GY - 44 - (this.bob || 0), 13);
  }

  drawCar(rd) {
    const c = rd.ctx;
    const x = this.rx - 19, y = this.ry - 38;
    const bob = Math.sin(this.walk * Math.PI * 2) * 0.8 * this.speedRatio;
    c.save(); c.translate(0, bob);
    rd.box(x, y, 38, 76, 20, this.body, { z0: 6, lw: 2.8, front: (g, w, h) => {
      g.fillStyle = '#FF3B30'; g.fillRect(3, 4, 7, 5); g.fillRect(w - 10, 4, 7, 5);
      g.fillStyle = '#E8ECF2'; g.fillRect(w / 2 - 8, h - 9, 16, 5);
    } });
    rd.box(x + 4, y + 18, 30, 34, 16, { top: lighten(this.body, 0.3), front: '#BFE9FF', side: '#8CC7E8', stripe: '#fff', line: P.uiDunkel }, { z0: 26, lw: 2.4 });
    // Fahrer (Kugelfigur) durch die Heckscheibe
    const X = rd.px(this.rx, 32), Y = (this.ry + 10) * GY - 32;
    c.fillStyle = this.body; c.strokeStyle = P.uiDunkel; c.lineWidth = 2;
    c.beginPath(); c.arc(X + 6, Y - 4, 7, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#2B2D42';
    for (const wx of [x - 2, x + 34]) for (const wy of [y + 14, y + 62]) { c.beginPath(); c.ellipse(rd.px(wx + 3, 6), wy * GY - 4, 4, 7, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  drawOverlay(rd) {
    const c = rd.ctx;
    const X = this.rx, Y = this.ry * GY - (this.car ? 64 : 50);
    // Sprechblase
    const showOrder = this.order && (this.state === 'counter' || (this.state === 'queue' && this.qIndex < 4));
    if (this.bubbleT > 0 || showOrder) {
      const pop = Ease.outBack(clamp(this.bubblePop == null ? 1 : this.bubblePop, 0, 1));
      if (this.bubbleT > 0 && this.bubbleKind === 'think') {
        bubble(c, X, Y, 34, 22, (g, cx, cy) => {
          const n = Math.floor((this.stateT * 3) % 4);
          g.fillStyle = P.uiDunkel; for (let i = 0; i < 3; i++) { g.globalAlpha = i < n ? 1 : 0.25; g.beginPath(); g.arc(cx - 8 + i * 8, cy, 2.6, 0, Math.PI * 2); g.fill(); }
          g.globalAlpha = 1;
        }, 1, pop);
      } else if (this.bubbleT > 0 && this.bubbleKind === 'icon') {
        bubble(c, X, Y, 32, 28, (g, cx, cy) => drawIcon(g, this.bubbleIcon, cx, cy, 22), 1, pop);
      } else if (showOrder) {
        const items = this.order.items;
        const w = 10 + items.length * 22;
        const sc = this.state === 'counter' ? 1 : 0.8;
        bubble(c, X, Y, w, 30, (g, cx, cy) => {
          let x = cx - (items.length - 1) * 11;
          for (const pid of items) {
            const done = this.order.got && this.order.got.includes(pid);
            g.globalAlpha = done ? 0.35 : 1;
            drawProductIcon(g, this.game, pid, x, cy + 9, 0.62);
            g.globalAlpha = 1;
            x += 22;
          }
        }, 1, sc * (this.bubblePop == null ? 1 : Ease.outBack(clamp(this.bubblePop, 0, 1))));
      }
    }
    // Reaktionen (Herz, Daumen, Stirnrunzeln, Wutwolke)
    for (const r of this.reactions) {
      const t = clamp(r.t / 1.3, 0, 1);
      const s = Ease.outBack(clamp(r.t / 0.3, 0, 1));
      c.save();
      c.globalAlpha = t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1;
      drawIcon(c, r.icon, X + 14, Y - 14 - t * 26, 20 * s);
      c.restore();
    }
  }
}

// Mini-Bild eines Produkts (für Sprechblasen und Tafel)
export function drawProductIcon(g, game, pid, x, y, s) {
  if (pid.startsWith('b:')) {
    const rec = game.recipe(pid.slice(2));
    drawBurger(g, x, y, rec ? rec.layers : ['patty'], s * 0.85, 2);
  } else if (pid === 'pommes') drawFries(g, x, y, s);
  else if (pid === 'getraenk') drawDrink(g, x, y, s * 0.95);
  else if (pid === 'dessert') drawDessert(g, x, y, s);
}

// -----------------------------------------------------------------------------
// Kundensteuerung eines Standorts
// -----------------------------------------------------------------------------
export class Customers {
  constructor(game) { this.game = game; this.list = []; this.spawnT = 1.6; this.served = 0; }
  reset() { this.list = []; this.spawnT = 1.6; for (const c of this.game.world.counters) c.queue = []; }

  queueCap(counter) { return 4 + (this.game.loc.effects.queueCap || 0); }
  serveSlots(counter) { return Math.min(counter.slotsW.length, this.game.loc.effects.serveSlots || 1); }

  // Position i in der Schlange einer Theke
  queuePos(counter, i) {
    const slots = this.serveSlots(counter);
    if (i < slots) return counter.slotsW[i];
    let dist0 = (i - slots + 1) * (counter.spacing || CUSTOMERS.QUEUE_SPACING);
    const pts = counter.queuePts;
    for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1];
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      if (dist0 <= L) { const t = dist0 / L; return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
      dist0 -= L;
    }
    const last = pts[pts.length - 1];
    return { x: last.x, y: last.y + dist0 };
  }

  spawnInterval() {
    const g = this.game;
    const rep = g.loc.reputation;
    const f = (0.45 + REPUTATION.SPAWN_FACTOR * rep) * (g.loc.effects.spawnMul || 1) * (g.event ? EVENTS.SPAWN_MUL : 1);
    return Math.max(CUSTOMERS.MIN_INTERVAL, (g.stage.spawnBase || CUSTOMERS.BASE_INTERVAL) / f);
  }

  pickType() {
    const mix = this.game.customerMix();
    let r = Math.random(), s = 0;
    for (const id in mix) { s += mix[id]; if (r <= s) return id; }
    return 'normalo';
  }

  update(dt) {
    const g = this.game;
    const counters = g.world.counters.filter(c => c.active !== false);
    // Spawnen: Fußgänger an die kürzeste Schlange, Autos an das Drive-in
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = this.spawnInterval() * rand(0.75, 1.25);
      const walk = counters.filter(c => c.kind !== 'drivein');
      const counter = walk.slice().sort((a, b) => a.queue.length - b.queue.length)[0];
      if (counter && counter.queue.length < this.queueCap(counter) + this.serveSlots(counter)) this.spawnAt(counter, pick(g.world.spawnsW));
    }
    for (const dc of counters) {
      if (dc.kind !== 'drivein') continue;
      dc.carT = (dc.carT == null ? 3 : dc.carT) - dt;
      if (dc.carT <= 0) {
        dc.carT = (g.stage.carBase || 8) / ((0.45 + REPUTATION.SPAWN_FACTOR * g.loc.reputation) * (g.loc.effects.spawnMul || 1) * (g.event ? EVENTS.SPAWN_MUL : 1)) * rand(0.8, 1.2);
        if (dc.queue.length < 5) this.spawnAt(dc, dc.spawnW);
      }
    }
    for (const c of this.list) c.update(dt);
    // Ausweichen (einfaches Steering) für laufende Kunden
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (a.car || a.state === 'queue' || a.state === 'counter' || a.state === 'eat') continue;
      for (let j = 0; j < L.length; j++) {
        if (i === j) continue;
        const b = L[j];
        const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy, R2 = 24 * 24;
        if (d2 < R2 && d2 > 0.01) { const d = Math.sqrt(d2), f = (24 - d) / 24; a.x += dx / d * f * 40 * dt; a.y += dy / d * f * 40 * dt; }
      }
      // Spieler ausweichen
      const p = g.player;
      const dx = a.x - p.x, dy = a.y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < 26 * 26 && d2 > 0.01) { const d = Math.sqrt(d2), f = (26 - d) / 26; a.x += dx / d * f * 60 * dt; a.y += dy / d * f * 60 * dt; }
    }
    // Schlangen nachrücken lassen
    for (const counter of counters) {
      counter.queue = counter.queue.filter(c => !c.dead && (c.state === 'walkIn' || c.state === 'decide' || c.state === 'queue' || c.state === 'counter'));
      const slots = this.serveSlots(counter);
      counter.queue.forEach((c, i) => {
        if (c.qIndex !== i) {
          c.qIndex = i;
          const qp = this.queuePos(counter, i);
          if (c.state === 'queue' || c.state === 'counter') { c.path = [qp]; c.target = qp; }
          else if (c.state === 'walkIn') c.goTo(qp.x, qp.y);
        }
        if (c.state === 'queue' && i < slots && !c.path.length) { c.state = 'counter'; c.stateT = 0; }
      });
      this.serve(counter, dt);
    }
    this.list = this.list.filter(c => !c.dead);
  }

  spawnAt(counter, sp) {
    const g = this.game;
    const c = new Customer(g, this.pickType(), sp, counter);
    c.exit = pick(g.world.spawnsW);
    if (c.car) c.speed = 150;
    counter.queue.push(c);
    c.qIndex = counter.queue.length - 1;
    const qp = this.queuePos(counter, c.qIndex);
    c.goTo(qp.x, qp.y);
    this.list.push(c);
    return c;
  }

  // Kunde liest die Karte und entscheidet
  decide(c) {
    const g = this.game;
    const offers = g.offers();
    const res = chooseOrder(c, offers, g.loc.menu.combo, g.klassikerInfo());
    if (res.reject) {
      c.state = 'reject'; c.stateT = 0;
      const icon = res.reject === 'expensive' ? 'expensive' : res.reject === 'taste' ? 'yuck' : 'soldout';
      c.showBubble('icon', icon, 1.8);
      c.mood = res.wucher ? -1 : -0.6;
      c.react(res.wucher ? 'angry' : 'frown');
      g.onReject(c, res);
      c.leave();
      return;
    }
    c.order = { items: res.items, lines: res.lines, total: res.total, isCombo: res.isCombo, got: [] };
    c.state = 'queue'; c.stateT = 0; c.waitT = 0;
    if (res.favSoldOut) c.showBubble('icon', 'soldout', 0.9);
    else { c.bubbleT = 0; c.bubblePop = 0; }
    c.mood = 0.2;
    const qp = this.queuePos(c.counter, c.qIndex);
    c.path = [qp];
    g.onOrder(c);
  }

  // Sicherheitsventil: Ist die Ablage voll und vorne kann niemand bedient werden,
  // nimmt ein Passant ein übriges Produkt zum halben Preis mit. Nie Stillstand.
  unclog(counter, dt) {
    const g = this.game;
    const full = counter.items.full();
    const front = counter.queue.slice(0, this.serveSlots(counter)).filter(c => c.state === 'counter');
    const pool0 = counter.items.items.map(it => it.p);
    const serviceable = front.some(c => { const pool = pool0.slice(); return c.order.items.every(pid => { const k = pool.indexOf(pid); if (k < 0) return false; pool.splice(k, 1); return true; }); });
    if (!full || serviceable || !front.length) { counter.blockedT = 0; return; }
    counter.blockedT = (counter.blockedT || 0) + dt;
    if (counter.blockedT < 3) return;
    counter.blockedT = 0;
    // Produkt, das die vorderen Kunden nicht brauchen
    const K = this.serveSlots(counter) + 2;
    const needed = [];
    counter.queue.slice(0, K).forEach(c => { if (c.order) needed.push(...c.order.items); });
    let idx = -1;
    for (let k = 0; k < counter.items.n; k++) { const pid = counter.items.items[k].p; const j = needed.indexOf(pid); if (j >= 0) needed.splice(j, 1); else { idx = k; break; } }
    if (idx < 0) idx = 0;
    const t = counter.items.take(idx);
    const info = g.productInfo(t.item.p);
    const price = info ? Math.round(g.priceOf(t.item.p, info) * 0.5) : 1;
    g.sink(t.item, t.from, { x: t.from.x + 60, y: t.from.y + 90, z: 0 });
    g.earn(price, t.from.x, t.from.y, 40);
    g.ui.toast('Ein Passant nimmt ein übriges Produkt zum halben Preis mit.', 'info', 'passant');
  }

  // Bedienung: Kassierer da und alle bestellten Produkte auf der Ablage
  serve(counter, dt) {
    const g = this.game;
    this.unclog(counter, dt);
    if (!counter.hasCashier()) { counter.serveT = 0; return; }
    const mul = counter.playerHere ? g.helpFactor() : (counter.cashier ? counter.cashier.productionMul() : 1);
    counter.serveT += dt * mul;
    if (counter.serveT < CUSTOMERS.SERVE_TIME) return;
    const slots = this.serveSlots(counter);
    for (let i = 0; i < Math.min(slots, counter.queue.length); i++) {
      const c = counter.queue[i];
      if (c.state !== 'counter' || c.path.length) continue;
      // alle Produkte vorhanden?
      const need = c.order.items.slice();
      const idx = [];
      const used = new Set();
      let ok = true;
      for (const pid of need) {
        let found = -1;
        for (let k = counter.items.n - 1; k >= 0; k--) { if (!used.has(k) && counter.items.items[k].p === pid) { found = k; break; } }
        if (found < 0) { ok = false; break; }
        used.add(found); idx.push(found);
      }
      if (!ok) continue;
      // Übergabe: Produkte fliegen zum Kunden
      idx.sort((a, b) => b - a);
      let delay = 0;
      for (const k of idx) {
        const t = counter.items.take(k);
        if (t) { c.hands.push(t.item, t.from, delay); delay += 0.05; }
      }
      counter.serveT = 0;
      counter.drawerT = 1;
      g.completeSale(c, counter);
      return;
    }
    counter.serveT = CUSTOMERS.SERVE_TIME; // bereit, sobald etwas passt
  }

  // Nach dem Kauf: Stehtisch oder gehen
  afterSale(c) {
    const g = this.game;
    if (c.car) { g.state.counters.driveIn = (g.state.counters.driveIn || 0) + 1; c.state = 'leave'; c.stateT = 0; c.leave(); return; }
    const spots = g.world.tableSpotsW || [];
    if (spots.length && (g.loc.effects.tables || g.stage.id === 'restaurant' || g.stage.indoorTables) && Math.random() < 0.55) {
      const free = spots.filter(s => !s.dirty && !this.list.some(o => o !== c && o.tableSpot === s));
      if (free.length) {
        const s = pick(free);
        c.tableSpot = s; c.state = 'toTable'; c.stateT = 0; c.goTo(s.x, s.y);
        return;
      }
    }
    c.state = 'leave'; c.stateT = 0; c.leave();
  }

  drawables(out) {
    for (const c of this.list) out.push({ sortY: c.ry, ent: c, kind: 'customer' });
  }
}

export { REPUTATION, ECON };

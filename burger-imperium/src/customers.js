// =============================================================================
// customers.js – Kunden: Typen, Vorlieben, Wahl von der Karte, Schlange,
// Bedienung an der Kasse, Reaktionen, Stehtische. Steering mit Ausweichen.
// =============================================================================
import { CUSTOMERS, CUSTOMER_TYPES, PREFERENCES, PALETTE, VIEW, REPUTATION, ECON, EVENTS } from './config.js';
import { clamp, rand, pick, approach, lerp, Ease } from './anim.js';
import { ItemStack, itemHeight, drawItem, pushOut, dist } from './world.js';
import { drawCharacter, drawIcon, bubble, drawBurger, drawFries, drawDrink, drawDessert, lighten, roundRectPath, FONT, burgerHeight } from './render.js';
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
  react(icon) { this.reactions.push({ icon, t: 0 }); this.lastReaction = icon; }
  // Noch nicht gelieferte Artikel der Bestellung (Mehrfachmengen beachtet)
  remaining() {
    if (!this.order) return [];
    const got = this.order.got.slice();
    const out = [];
    for (const pid of this.order.items) { const k = got.indexOf(pid); if (k >= 0) got.splice(k, 1); else out.push(pid); }
    return out;
  }
  patienceLeft() { return this.order ? clamp(1 - this.waitT / this.patienceMax, 0, 1) : 1; }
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
    if (this.bubbleT > 0) this.bubbleT -= dt;
    if (this.paidT != null) this.paidT += dt;
    if (this.order) for (let i = 0; i < this.order.gotT.length; i++) this.order.gotT[i] += dt;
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
        if (this.patienceLeft() < 0.3) {
          this.wobble = this.game.state.settings.reducedMotion ? 0 : Math.sin(this.stateT * 12) * 0.8;
          this.mood = approach(this.mood, -0.5, dt, 2);
        } else this.wobble = approach(this.wobble, 0, dt, 0.1);
        if (this.waitT >= this.patienceMax && !this.paid) this.game.customers.angryLeave(this);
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
      case 'angry':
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
      drawItem(rd, this.hands.items[i], p.x, p.y * GY - p.z, 0.6);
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
  drawOverlay() { /* Sprechblasen zeichnet Customers.drawBubbles im Bildschirmmaßstab */ }
}

// Zwischengespeicherte Produktbilder für Sprechblasen (pro Rezept und Größe)
const spriteCache = new Map();
export function productSprite(game, pid, size, dpr = 1) {
  const rec = pid.startsWith('b:') ? game.recipe(pid.slice(2)) : null;
  const key = pid + '|' + (rec ? rec.layers.join(',') : '') + '|' + size + '|' + dpr;
  let cv = spriteCache.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(size * dpr);
  const g = cv.getContext('2d');
  g.scale(dpr, dpr);
  if (rec) {
    const hgt = burgerHeight(rec.layers);
    const s = Math.min((size - 4) / 26, (size - 4) / hgt);
    drawBurger(g, size / 2, size - 3, rec.layers, s, 2);
  } else {
    const s = (size - 4) / 32;
    drawProductIcon(g, game, pid, size / 2, size - 3, s * 1.25);
  }
  if (spriteCache.size > 200) spriteCache.clear();
  spriteCache.set(key, cv);
  return cv;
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
    // Abstand halten: jeder Kunde hat einen persönlichen Radius (Trennungskraft).
    // Wartende geben weniger nach und kehren danach auf ihren Warteplatz zurück.
    const L = this.list;
    const RAD = 28;
    for (let i = 0; i < L.length; i++) {
      const a = L[i];
      if (a.car || a.state === 'eat') continue;
      const waiting = a.state === 'queue' || a.state === 'counter' || a.state === 'decide';
      for (let j = 0; j < L.length; j++) {
        if (i === j) continue;
        const b = L[j];
        if (b.car) continue;
        let dx = a.x - b.x, dy = a.y - b.y; let d2 = dx * dx + dy * dy;
        if (d2 >= RAD * RAD) continue;
        if (d2 < 0.01) { dx = (i < j ? -1 : 1) * 0.5; dy = 0.3; d2 = 0.34; }
        const d = Math.sqrt(d2), f = (RAD - d) / RAD;
        const bWaiting = b.state === 'queue' || b.state === 'counter' || b.state === 'decide';
        const k = waiting ? (bWaiting ? 70 : 12) : 110;
        a.x += dx / d * f * k * dt; a.y += dy / d * f * k * dt;
      }
      if (waiting && a.slotPos && !a.path.length && Math.hypot(a.x - a.slotPos.x, a.y - a.slotPos.y) > 5) a.path = [{ ...a.slotPos }];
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
        c.slotPos = this.queuePos(counter, i);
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
      c.showBubble('icon', icon, 2.2);
      c.rejectInfo = { icon, pid: res.fav || 'b:klassiker' };
      c.mood = res.wucher ? -1 : -0.6;
      c.react(res.wucher ? 'angry' : 'frown');
      g.onReject(c, res);
      c.leave();
      return;
    }
    c.order = { items: res.items, lines: res.lines, total: res.total, isCombo: res.isCombo, got: [], gotT: [] };
    c.state = 'queue'; c.stateT = 0; c.waitT = 0;
    c.patienceMax = (CUSTOMERS.PATIENCE_BASE + Math.random() * CUSTOMERS.PATIENCE_RAND) * c.patience * (c.regular ? 1.3 : 1);
    if (res.favSoldOut) c.showBubble('icon', 'soldout', 0.9);
    else c.bubbleT = 0;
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
    const serviceable = front.some(c => { const pool = pool0.slice(); const rem = c.remaining(); return rem.length === 0 || rem.some(pid => pool.includes(pid)); });
    if (!full || serviceable || !front.length) { counter.blockedT = 0; return; }
    counter.blockedT = (counter.blockedT || 0) + dt;
    if (counter.blockedT < 3) return;
    counter.blockedT = 0;
    // Produkt, das die vorderen Kunden nicht brauchen
    const K = this.serveSlots(counter) + 2;
    const needed = [];
    counter.queue.slice(0, K).forEach(c => { if (c.order) needed.push(...c.remaining()); });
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

  // Bedienung: Kunden vorne nehmen genau die bestellten Artikel einzeln von der
  // Ablage (Häkchen in der Blase). Ist alles da, wird kassiert (Kassierer nötig).
  serve(counter, dt) {
    const g = this.game;
    this.unclog(counter, dt);
    const slots = this.serveSlots(counter);
    counter.pickT = (counter.pickT || 0) - dt;
    if (counter.pickT <= 0) {
      for (let i = 0; i < Math.min(slots, counter.queue.length); i++) {
        const c = counter.queue[i];
        if (c.state !== 'counter' || c.path.length || c.paid) continue;
        const rem = c.remaining();
        const k = counter.items.findIndex(it => rem.includes(it.p));
        if (k < 0) continue;
        const t = counter.items.take(k);
        c.hands.push(t.item, t.from);
        c.order.got.push(t.item.p); c.order.gotT.push(0);
        g.audio.pick(c.order.got.length);
        counter.pickT = CUSTOMERS.PICKUP_INTERVAL;
        break;
      }
    }
    if (!counter.hasCashier()) { counter.serveT = 0; return; }
    const mul = counter.playerHere ? g.helpFactor() : (counter.cashier ? counter.cashier.productionMul() : 1);
    counter.serveT += dt * mul;
    if (counter.serveT < CUSTOMERS.SERVE_TIME) return;
    for (let i = 0; i < Math.min(slots, counter.queue.length); i++) {
      const c = counter.queue[i];
      if (c.state !== 'counter' || c.path.length || c.paid || c.remaining().length) continue;
      counter.serveT = 0;
      counter.drawerT = 1;
      c.paid = true; c.paidT = 0;
      g.completeSale(c, counter);
      return;
    }
    counter.serveT = CUSTOMERS.SERVE_TIME; // bereit, sobald jemand fertig ist
  }

  // Geduld abgelaufen: Kunde geht mit Wutwolke, Ruf sinkt leicht.
  // Schon erhaltene Artikel kommen zurück auf die Ablage.
  angryLeave(c) {
    const g = this.game;
    const counter = c.counter;
    while (c.hands.n) {
      const t = c.hands.take(c.hands.n - 1);
      if (!counter.items.full()) counter.items.push(t.item, t.from);
    }
    c.state = 'angry'; c.stateT = 0; c.mood = -1;
    c.react('angry');
    c.showBubble('icon', 'angry', 2.2);
    g.loc.reputation = Math.max(REPUTATION.MIN, g.loc.reputation + CUSTOMERS.PATIENCE_REP);
    g.state.counters.angry = (g.state.counters.angry || 0) + 1;
    g.audio.reject();
    c.leave();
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

  // ---------------------------------------------------------------------------
  // Sprechblasen im Bildschirmmaßstab: echte Bestellung, Häkchen, Fortschritt,
  // Geduldsbalken; nur die ersten 3 Kunden je Schlange voll, dahinter "…".
  // ---------------------------------------------------------------------------
  bubbleKind(c) {
    if (c.dead) return null;
    if (c.paid && c.paidT != null && c.paidT < 1.4) return 'done';
    if (c.state === 'angry' && c.stateT < 2.2) return 'angry';
    if (c.state === 'reject' && c.stateT < 2.2) return 'reject';
    if (c.state === 'decide') return 'small';
    if ((c.state === 'queue' || c.state === 'counter') && c.order && !c.paid) return c.qIndex < CUSTOMERS.BUBBLE_FULL ? 'full' : 'small';
    return null;
  }
  groups(c) {
    const order = ['b:', 'pommes', 'getraenk', 'dessert'];
    const rank = pid => pid.startsWith('b:') ? 0 : order.indexOf(pid);
    const map = new Map();
    for (const pid of c.order.items) { const e = map.get(pid) || { pid, n: 0, got: 0 }; e.n++; map.set(pid, e); }
    const got = c.order.got.slice();
    for (const e of map.values()) for (let i = 0; i < e.n; i++) { const k = got.indexOf(e.pid); if (k >= 0) { got.splice(k, 1); e.got++; } }
    return [...map.values()].sort((a, b) => rank(a.pid) - rank(b.pid));
  }
  drawBubbles(rd, dt) {
    const g = this.game, c = rd.ctx;
    const reduced = g.state.settings.reducedMotion;
    const S = Math.max(CUSTOMERS.BUBBLE_ICON_MIN, Math.round(24 * rd.zoom));
    const t = g.time;
    const L = [];
    for (const cu of this.list) {
      const kind = this.bubbleKind(cu);
      if (!kind) { cu.bub = null; continue; }
      let w, h;
      let gr = null;
      if (kind === 'full') {
        gr = this.groups(cu);
        w = 14 + gr.reduce((sum, e) => sum + S + 6 + (e.n > 1 ? 20 : 0), 0);
        h = S + 22;
      } else if (kind === 'small') { w = 40; h = 24; }
      else if (kind === 'reject') { w = S * 2 + 20; h = S + 14; }
      else { w = S + 18; h = S + 14; }
      const head = cu.car ? 66 : 54;
      const sp = rd.toScreen(cu.rx, cu.ry, 0);
      const tx = sp.x, ty = sp.y - head * rd.zoom - 6;
      let st = cu.bub;
      if (!st || st.kind !== kind) {
        const keepPos = st;
        st = cu.bub = { x: keepPos ? keepPos.x : tx, y: keepPos ? keepPos.y : ty, kind, pop: 0 };
      }
      // folgt dem Kopf mit leichter Verzögerung
      st.x = approach(st.x, tx, dt, 0.07); st.y = approach(st.y, ty, dt, 0.07);
      st.pop = Math.min(1, st.pop + dt / 0.2);
      const float = reduced ? 0 : Math.sin(t * 2.2 + cu.idleKind) * 2;
      L.push({ cu, kind, gr, w, h, ax: tx, x: st.x, y: st.y - h / 2 + float, st });
    }
    // nie überlappen: gierige Platzierung (volle Blasen zuerst, vorne zuerst);
    // passt eine Blase nicht, wird sie leicht seitlich oder nach oben versetzt
    const safe0 = g.safeRect();
    const rank = b => (b.kind === 'full' ? 0 : b.kind === 'small' ? 2 : 1) * 1000 + (b.cu.qIndex >= 0 ? b.cu.qIndex : 50);
    const placed = [];
    const hit = (b, x, y) => placed.some(o => Math.abs(o.x - x) < (o.w + b.w) / 2 + 3 && Math.abs(o.y - y) < (o.h + b.h) / 2 + 3);
    for (const b of L.slice().sort((p, q) => rank(p) - rank(q))) {
      const cands = [[0, 0]];
      const steps = b.kind === 'small' ? 2 : 6;
      for (let k = 1; k <= steps; k++) cands.push([k * (b.w * 0.55), 0], [-k * (b.w * 0.55), 0], [k * b.w * 0.4, -k * b.h * 0.6], [-k * b.w * 0.4, -k * b.h * 0.6], [0, -k * (b.h + 4)]);
      let best = null;
      for (const [dx, dy] of cands) {
        const x = clamp(b.x + dx, safe0.x0 + b.w / 2, safe0.x1 - b.w / 2), y = clamp(b.y + dy, safe0.y0 + b.h / 2, safe0.y1 - b.h / 2);
        if (!hit(b, x, y)) { best = [x, y]; break; }
      }
      if (!best) { if (b.kind === 'small') { b.skip = true; continue; } best = [b.x, b.y]; }
      b.x = best[0]; b.y = best[1];
      placed.push(b);
    }
    for (let i = L.length - 1; i >= 0; i--) if (L[i].skip) L.splice(i, 1);
    const safe = g.safeRect();
    this.lastBubbles = L;
    for (const b of L) {
      b.x = clamp(b.x, safe.x0 + b.w / 2, safe.x1 - b.w / 2);
      b.y = clamp(b.y, safe.y0 + b.h / 2, safe.y1 - b.h / 2);
      this.drawBubble(rd, b, S, reduced);
    }
  }
  drawBubble(rd, b, S, reduced) {
    const c = rd.ctx, g = this.game, cu = b.cu;
    const pop = Ease.pop(clamp(b.st.pop, 0, 1));
    let alpha = 1;
    if (b.kind === 'done') alpha = clamp(1.4 - cu.paidT, 0, 1) / 0.4 > 1 ? 1 : clamp((1.4 - cu.paidT) / 0.4, 0, 1);
    const pl = b.kind === 'full' ? cu.patienceLeft() : 1;
    const shake = b.kind === 'full' && pl < 0.25 && !reduced ? Math.sin(g.time * 30) * 2 : 0;
    c.save();
    c.globalAlpha = alpha;
    c.translate(b.x + shake, b.y);
    c.scale(pop, pop);
    const w = b.w, h = b.h;
    const grey = b.kind === 'reject' || b.kind === 'angry';
    // Blase mit Spitze zum Kopf
    c.lineJoin = 'round';
    c.fillStyle = grey ? '#E6E8EE' : '#fff'; c.strokeStyle = P.uiDunkel; c.lineWidth = 2.6;
    roundRectPath(c, -w / 2, -h / 2, w, h, 10); c.fill(); c.stroke();
    const tipX = clamp((b.ax - b.x) / pop, -w / 2 + 12, w / 2 - 12);
    c.beginPath(); c.moveTo(tipX - 6, h / 2 - 1.5); c.lineTo(tipX, h / 2 + 8); c.lineTo(tipX + 6, h / 2 - 1.5); c.fill(); c.stroke();
    c.fillRect(tipX - 7, h / 2 - 4, 14, 3);
    if (b.kind === 'small') {
      c.fillStyle = P.uiDunkel;
      for (let i = 0; i < 3; i++) { c.globalAlpha = alpha * (reduced ? 0.8 : 0.35 + 0.65 * ((Math.floor(g.time * 3) % 3) >= i ? 1 : 0)); c.beginPath(); c.arc(-9 + i * 9, 0, 3, 0, Math.PI * 2); c.fill(); }
    } else if (b.kind === 'full') {
      let x = -w / 2 + 7;
      const iy = -h / 2 + 4;
      const total = cu.order.items.length, got = cu.order.got.length;
      for (const e of b.gr) {
        const done = e.got >= e.n;
        c.globalAlpha = alpha * (done ? 0.4 : 1);
        c.drawImage(productSprite(g, e.pid, S, rd.dpr), x, iy, S, S);
        c.globalAlpha = alpha;
        if (e.n > 1) { c.fillStyle = P.uiDunkel; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('×' + e.n, x + S + 1, iy + S * 0.65); }
        if (done) {
          // Häkchen poppt beim Abgeben
          const lastIdx = cu.order.got.lastIndexOf(e.pid);
          const pt = lastIdx >= 0 ? cu.order.gotT[lastIdx] : 1;
          const ps = Ease.pop(clamp(pt / 0.25, 0, 1));
          c.save(); c.translate(x + S - 4, iy + 6); c.scale(ps, ps);
          c.fillStyle = P.gruen; c.strokeStyle = P.uiDunkel; c.lineWidth = 2;
          c.beginPath(); c.arc(0, 0, 8, 0, Math.PI * 2); c.fill(); c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.lineCap = 'round';
          c.beginPath(); c.moveTo(-3.5, 0); c.lineTo(-1, 3); c.lineTo(4, -3); c.stroke();
          c.restore();
        }
        x += S + 6 + (e.n > 1 ? 20 : 0);
      }
      // Fortschritt "1/3"
      if (total > 1) {
        const txt = got + '/' + total;
        c.font = `700 12px ${FONT}`;
        const tw = c.measureText(txt).width + 10;
        roundRectPath(c, w / 2 - tw + 4, -h / 2 - 10, tw, 18, 9); c.fillStyle = got ? P.gruen : P.uiDunkel; c.fill();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, w / 2 - tw / 2 + 4, -h / 2 - 0.5);
      }
      // Geduld: Länge und Farbe (grün -> gelb -> rot)
      const bw = w - 16, by = h / 2 - 9;
      roundRectPath(c, -bw / 2, by, bw, 6, 3); c.fillStyle = '#E3DCC6'; c.fill();
      const col = pl > 0.6 ? P.gruen : pl > 0.3 ? P.gelb : P.rot;
      if (pl > 0.02) { roundRectPath(c, -bw / 2, by, bw * pl, 6, 3); c.fillStyle = col; c.fill(); }
      c.lineWidth = 1.4; roundRectPath(c, -bw / 2, by, bw, 6, 3); c.stroke();
    } else if (b.kind === 'reject') {
      const info = cu.rejectInfo || { icon: 'soldout', pid: 'b:klassiker' };
      c.globalAlpha = alpha * 0.45;
      c.filter = 'grayscale(1)';
      c.drawImage(productSprite(g, info.pid, S, rd.dpr), -w / 2 + 6, -S / 2, S, S);
      c.filter = 'none';
      c.globalAlpha = alpha;
      drawIcon(c, info.icon, w / 2 - 6 - S / 2, 0, S);
    } else if (b.kind === 'angry') {
      drawIcon(c, 'angry', 0, 0, S);
    } else if (b.kind === 'done') {
      drawIcon(c, cu.lastReaction === 'heart' ? 'heart' : 'thumb', 0, 0, S);
    }
    c.restore();
  }

  drawables(out) {
    for (const c of this.list) out.push({ sortY: c.ry, ent: c, kind: 'customer' });
  }
}

export { REPUTATION, ECON };

// =============================================================================
// supply.js – Zutaten, Einkauf, Lieferant (Fahrzeug), Lieferzone, Lager,
// Portionen für die Stationen, Verbrauch, Auto-Nachbestellung, Notration.
// =============================================================================
import { SUPPLY, INGREDIENTS, VIEW, PALETTE, PLAYER, ANIM, ECON } from './config.js';
import { ItemStack, itemHeight, drawItem, R, Pt, inRect } from './world.js';
import { stationInputs, drawZoneRect } from './stations.js';
import { roundRectPath, outlinedText, drawCharacter, drawIcon, FONT, lighten, darken } from './render.js';
import { clamp, lerp, approach, Ease, Spring, rand } from './anim.js';

const GY = VIEW.GY;
const P = PALETTE;
const LINE = P.uiDunkel;
const ORDER = ['patty', 'broetchen', 'kartoffeln', 'getraenke', 'kaese', 'salat', 'sauce', 'tomate', 'zwiebel', 'gurke', 'speck', 'ei', 'jalapeno', 'avocado', 'pilze', 'premium', 'eis'];

let deliveryId = 1;

export class Supply {
  constructor(game) {
    this.g = game;
    this.usage = {};
    this.vehicles = [];
    this.zone = null;
    this.autoT = 0;
    this.fullWarnT = 0;
  }
  get loc() { return this.g.loc; }
  station(type) { for (const s of this.g.stations.values()) if (s.type === type) return s; return null; }
  delivery() { const s = this.station('delivery'); return s && s.built ? s : null; }
  storage() { const s = this.station('storage'); return s && s.built ? s : null; }

  restore() {
    const d = this.station('delivery');
    this.usage = { ...(this.loc.usage || {}) };
    if (d) {
      this.zone = new ItemStack(80, i => this.zoneSlot(i));
      for (const c of this.loc.crates || []) this.zone.push({ k: 'crate', ing: c.ing, n: c.n }, null);
    }
    for (const dv of this.loc.deliveries) if (dv.id >= deliveryId) deliveryId = dv.id + 1;
    // Fracht, die beim Speichern noch im Fahrzeug war, wieder einplanen
    if (this.loc.transit && this.loc.transit.length) {
      this.loc.deliveries.push({ id: deliveryId++, items: this.loc.transit.map(c => ({ ing: c.ing, n: c.n })), eta: 2, total: 2 });
      this.loc.transit = [];
    }
  }
  serialize() {
    if (this.zone) this.loc.crates = this.zone.items.map(it => ({ ing: it.ing, n: it.n }));
    // Fracht im Fahrzeug zählt als offene Lieferung
    const inTransit = [];
    for (const v of this.vehicles) for (const c of v.cargo) inTransit.push(c);
    this.loc.transit = inTransit;
    this.loc.usage = this.usage;
  }
  zoneSlot(i) {
    const d = this.station('delivery');
    const r = d.r;
    const cols = Math.max(2, Math.floor((r.w - 12) / 30)), rows = Math.max(2, Math.floor((r.d - 12) / 26));
    const per = cols * rows;
    const layer = Math.floor(i / per), k = i % per;
    const col = k % cols, row = Math.floor(k / cols);
    return { x: r.x + 20 + col * ((r.w - 40) / Math.max(1, cols - 1)), y: r.y + 34 + row * ((r.d - 48) / Math.max(1, rows - 1)), z: layer * 15 };
  }

  // -------------------------------------------------------------------------
  // Lieferant und Preise
  // -------------------------------------------------------------------------
  supplierId() {
    const st = this.g.stage;
    let id = st.supplier || 'roller';
    if (st.supplierUpgrade) for (const u of st.supplierUpgrade) if (this.loc.level >= u.level) id = u.id;
    return id;
  }
  supplier() { return SUPPLY.SUPPLIERS[this.supplierId()]; }
  deliveryTime() { return this.supplier().time * (1 - clamp((this.loc.reputation - 2.5) * 0.04, -0.1, 0.12)); }
  maxPackage() { return this.supplier().maxPackage; }
  discount() {
    let d = this.supplier().discount;
    if (this.g.state.locs.flagship && this.g.state.locs.flagship.level >= 1) d += ECON.CENTRAL_DISCOUNT;
    d += this.g.franchisePerk('einkauf') * 0.03;
    return Math.min(0.45, d);
  }
  priceFor(ing, size) {
    const base = INGREDIENTS[ing].cost * size * this.g.priceLevel();
    return Math.max(1, Math.round(base * (1 - (SUPPLY.PACKAGE_DISCOUNT[size] || 0)) * (1 - this.discount())));
  }
  order(ing, size, auto = false) {
    if (size > this.maxPackage()) return false;
    const price = this.priceFor(ing, size);
    if (!this.g.spend(price)) return false;
    const t = this.deliveryTime();
    this.loc.deliveries.push({ id: deliveryId++, items: [{ ing, n: size }], eta: t, total: t, auto });
    this.g.state.tutorial.ordered = true;
    return true;
  }
  pending() {
    const out = this.loc.deliveries.map(d => ({ label: d.items.map(i => i.n + ' ' + INGREDIENTS[i.ing].name).join(', '), eta: Math.max(0, d.eta), p: 1 - Math.max(0, d.eta) / d.total }));
    for (const v of this.vehicles) if (v.state === 'in') out.push({ label: v.cargo.map(c => c.n + ' ' + INGREDIENTS[c.ing].name).join(', '), eta: 0, p: 1 });
    return out;
  }
  pendingFor(ings) {
    const set = new Set(ings);
    for (const d of this.loc.deliveries) for (const it of d.items) if (set.has(it.ing)) return true;
    for (const v of this.vehicles) for (const c of v.cargo) if (set.has(c.ing)) return true;
    if (this.zone) for (const it of this.zone.items) if (set.has(it.ing)) return true;
    if (this.g.player.stack.items.some(it => (it.k === 'crate' || it.k === 'pack') && set.has(it.ing))) return true;
    for (const w of this.g.workers.list) if (w.stack.items.some(it => (it.k === 'crate' || it.k === 'pack') && set.has(it.ing))) return true;
    return false;
  }
  cheapestPackage(ings) { let m = Infinity; for (const i of ings) m = Math.min(m, this.priceFor(i, SUPPLY.PACKAGES[0])); return m; }

  // -------------------------------------------------------------------------
  // Bestand und Verbrauch
  // -------------------------------------------------------------------------
  noteUsage(ing, n) { this.usage[ing] = (this.usage[ing] || 0) + n * 60 / SUPPLY.USAGE_SMOOTH; }
  usagePerMin(ing) { return this.usage[ing] || 0; }
  stockOf(ing) {
    const storage = this.loc.storage[ing] || 0;
    let stations = 0;
    for (const s of this.g.stations.values()) stations += (this.g.stationSupply(s.id)[ing] || 0);
    let carried = 0;
    for (const it of this.g.player.stack.items) if ((it.k === 'pack' || it.k === 'crate') && it.ing === ing) carried += it.n;
    for (const w of this.g.workers.list) for (const it of w.stack.items) if ((it.k === 'pack' || it.k === 'crate') && it.ing === ing) carried += it.n;
    let zone = 0;
    if (this.zone) for (const it of this.zone.items) if (it.ing === ing) zone += it.n;
    return { storage, stations, carried, zone, total: storage + stations + carried + zone };
  }
  // Wird die Zutat gerade an einer Station gebraucht?
  inUse(ing) {
    for (const s of this.g.stations.values()) if (s.built && s.isProducer && stationInputs(s, this.g).includes(ing)) return true;
    return false;
  }
  isLow(ing) {
    if (!this.inUse(ing)) return false;
    const st = this.stockOf(ing);
    const use = this.usagePerMin(ing);
    if (this.pendingFor([ing])) return false;
    return st.total < Math.max(6, use * SUPPLY.LOW_WARN_MINUTES);
  }
  panelIngredients() {
    const set = this.g.trackedSet();
    return ORDER.filter(i => set.has(i)).concat([...set].filter(i => !ORDER.includes(i)));
  }
  cap() { const s = this.station('storage'); if (!s) return 0; return (s.place.cap || 150) + (this.g.stationUpgrades(s.id).kapazitaet || 0) * Math.round((s.place.cap || 150) * 0.5) + (this.loc.effects.storageBonus || 0); }
  used() { let n = 0; for (const k in this.loc.storage) n += this.loc.storage[k]; return n; }
  fill() { const c = this.cap(); return c ? clamp(this.used() / c, 0, 1) : 0; }
  zoneCount() { return this.zone ? this.zone.n : 0; }

  // -------------------------------------------------------------------------
  // Auto-Nachbestellung
  // -------------------------------------------------------------------------
  autoUnlocked() { return !!(this.g.stage.autoReorder && this.loc.level >= (this.g.stage.autoReorderLevel || 1)) || this.loc.manager; }
  autoMin(ing) { return this.loc.autoReorder[ing] || 0; }
  setAutoMin(ing, v) { this.loc.autoReorder[ing] = Math.min(400, v); this.g.audio.click(); }
  autoOrder() {
    if (!this.autoUnlocked()) return;
    for (const ing of this.panelIngredients()) {
      let min = this.autoMin(ing);
      if (!min && this.loc.manager) min = Math.max(30, Math.ceil(this.usagePerMin(ing) * 2));
      if (!min) continue;
      const st = this.stockOf(ing);
      let pend = 0;
      for (const d of this.loc.deliveries) for (const it of d.items) if (it.ing === ing) pend += it.n;
      for (const v of this.vehicles) for (const c of v.cargo) if (c.ing === ing) pend += c.n;
      if (st.total + pend >= min) continue;
      const need = min - st.total - pend;
      const free = this.cap() - this.used();
      const sizes = SUPPLY.PACKAGES.filter(s => s <= this.maxPackage());
      let size = sizes.find(s => s >= need) || sizes[sizes.length - 1];
      if (size > free + 25 && sizes.length > 1) size = sizes.filter(s => s <= Math.max(free, sizes[0]))[0] || sizes[0];
      this.order(ing, size, true);
    }
  }

  // -------------------------------------------------------------------------
  // Aktualisierung: Lieferungen und Fahrzeuge
  // -------------------------------------------------------------------------
  update(dt) {
    const f = Math.exp(-dt / SUPPLY.USAGE_SMOOTH);
    for (const k in this.usage) this.usage[k] *= f;
    const d = this.delivery();
    for (const dv of this.loc.deliveries) dv.eta -= dt;
    if (d) {
      const due = this.loc.deliveries.filter(x => x.eta <= 0);
      if (due.length && this.vehicles.length === 0) {
        const cargo = [];
        for (const dv of due) for (const it of dv.items) {
          let n = it.n;
          while (n > 0) { const c = Math.min(SUPPLY.CRATE_SIZE, n); cargo.push({ ing: it.ing, n: c }); n -= c; }
        }
        this.loc.deliveries = this.loc.deliveries.filter(x => x.eta > 0);
        this.vehicles.push(new Vehicle(this, this.supplierId(), cargo, d));
      }
    }
    for (const v of this.vehicles) v.update(dt);
    this.vehicles = this.vehicles.filter(v => !v.done);
    if (this.zone) this.zone.update(dt);
    this.autoT -= dt;
    if (this.autoT <= 0) { this.autoT = 2; this.autoOrder(); }
    if (this.fullWarnT > 0) this.fullWarnT -= dt;
  }
  interp(a) { for (const v of this.vehicles) v.interp(a); }

  // -------------------------------------------------------------------------
  // Lager und Lieferzone (für Spieler und Mitarbeiter)
  // -------------------------------------------------------------------------
  // Kisten in der Lieferzone einsammeln
  interactDelivery(e, dt) {
    if (!this.zone) return false;
    // Lager voll: getragene Kisten wieder in der Lieferzone abstellen (nichts geht verloren)
    if (e === this.g.player && e.dropCd <= 0 && this.used() >= this.cap() - 2) {
      const i = e.stack.findIndex(it => it.k === 'crate' && !this.g.stationNeeds(it.ing));
      if (i >= 0) {
        const t = e.stack.take(i);
        this.zone.push(t.item, t.from);
        e.dropCd = PLAYER.DROP_INTERVAL * 1.4;
        this.g.audio.drop(0);
        this.g.ui.toast('Lager voll: Die Kisten warten in der Lieferzone.', 'info', 'zurueckgestellt');
        return true;
      }
    }
    if (e.pickCd > 0 || e.stack.full() || !this.zone.n) return false;
    // Lager voll: nur Kisten mitnehmen, die eine Station direkt braucht
    let idx = this.zone.n - 1;
    if (this.used() >= this.cap() - 2) {
      idx = this.zone.findIndex(it => !!this.g.stationNeeds(it.ing) && !e.stack.items.some(x => x.k === 'crate' && x.ing === it.ing));
      if (idx < 0) return false;
    }
    const t = this.zone.take(idx);
    e.stack.push(t.item, t.from);
    e.pickCd = PLAYER.PICK_INTERVAL * 1.4;
    e.anim.hop(2.4);
    this.g.audio.pick(e.stack.n);
    return true;
  }
  // Am Lager: Kisten abgeben, dann Portionen für Stationen mitnehmen
  interactStorage(e, dt, target, opts = {}) {
    const st = this.storage();
    if (!st) return false;
    const g = this.g;
    if (e.dropCd <= 0) {
      const i = e.stack.findIndex(it => it.k === 'crate');
      if (i >= 0) {
        const it = e.stack.items[i];
        const free = this.cap() - this.used();
        if (free > 0 && free < it.n) {
          // Kiste nur teilweise einräumen: der Rest bleibt in der Kiste
          it.n -= free;
          this.loc.storage[it.ing] = (this.loc.storage[it.ing] || 0) + free;
          this.g.sink({ k: 'pack', ing: it.ing, n: free }, e.stack.pos(i), { x: st.cx, y: st.cy, z: 34 });
          e.dropCd = PLAYER.DROP_INTERVAL * 1.4;
          g.audio.drop(1);
          return true;
        }
        if (this.used() + it.n <= this.cap()) {
          const t = e.stack.take(i);
          this.g.sink(t.item, t.from, { x: st.cx, y: st.cy, z: 34 }, () => { this.loc.storage[it.ing] = (this.loc.storage[it.ing] || 0) + it.n; this.g.offersCache = null; });
          e.dropCd = PLAYER.DROP_INTERVAL * 1.4;
          e.anim.hop(2);
          g.audio.drop(1);
          g.state.tutorial.stored = true;
          return true;
        } else if (this.fullWarnT <= 0 && e === g.player) {
          this.fullWarnT = 4;
          g.ui.toast('Das Lager ist voll. Die Kisten warten, nichts geht verloren.', 'warn', 'lagerVoll');
        }
      }
      // Portionen, die keiner braucht, zurück ins Lager
      const j = e.stack.findIndex(it => it.k === 'pack' && (opts.returnAll || !this.packNeeded(it.ing, e)));
      if (j >= 0 && e.stack.count(it => it.k === 'crate') === 0) {
        const t = e.stack.take(j);
        const it = t.item;
        this.g.sink(it, t.from, { x: st.cx, y: st.cy, z: 34 }, () => { this.loc.storage[it.ing] = (this.loc.storage[it.ing] || 0) + it.n; });
        e.dropCd = PLAYER.DROP_INTERVAL;
        return true;
      }
    }
    if (!opts.noPick && e.pickCd <= 0 && !e.stack.full() && e.stack.count(it => it.k === 'crate') === 0) {
      const need = this.mostNeeded(e, target);
      if (need) {
        const n = Math.min(SUPPLY.PACK_SIZE, this.loc.storage[need] || 0);
        if (n > 0) {
          this.loc.storage[need] -= n;
          const pack = { k: 'pack', ing: need, n };
          e.stack.push(pack, { x: st.cx, y: st.cy, z: 34 });
          e.pickCd = PLAYER.PICK_INTERVAL * 1.3;
          e.anim.hop(2.2);
          g.audio.pick(e.stack.n);
          return true;
        }
      }
    }
    return false;
  }
  // Wie viele Einheiten einer Zutat fehlen an den Stationen (minus unterwegs)?
  missing(ing, target) {
    let miss = 0;
    for (const s of this.g.stations.values()) {
      if (!s.built || !s.isProducer) continue;
      if (target && s !== target) continue;
      if (!stationInputs(s, this.g).includes(ing)) continue;
      miss += Math.max(0, s.stockCap() - (this.g.stationSupply(s.id)[ing] || 0));
    }
    const carriedBy = ent => ent.stack.items.reduce((n, it) => n + (it.k === 'pack' && it.ing === ing ? it.n : 0), 0);
    miss -= carriedBy(this.g.player);
    for (const w of this.g.workers.list) miss -= carriedBy(w);
    return miss;
  }
  packNeeded(ing, e) { return this.missing(ing) > -SUPPLY.PACK_SIZE; }
  mostNeeded(e, target) {
    let best = null, bestScore = 0;
    for (const s of this.g.stations.values()) {
      if (!s.built || !s.isProducer) continue;
      if (target && s !== target) continue;
      for (const n of s.needs()) {
        if ((this.loc.storage[n.ing] || 0) <= 0) continue;
        const m = this.missing(n.ing, target);
        if (m < SUPPLY.PACK_SIZE * 0.6) continue;
        const score = (1 - n.ratio) * 10 + m * 0.01;
        if (score > bestScore) { bestScore = score; best = n.ing; }
      }
    }
    return best;
  }

  // -------------------------------------------------------------------------
  // Offline-Hinweis (für Standorte mit Manager)
  // -------------------------------------------------------------------------
  offlineReport() { if (this.g.offline) this.g.offline.report(); }

  // -------------------------------------------------------------------------
  // Zeichnen
  // -------------------------------------------------------------------------
  drawFloor(rd, t) {
    const d = this.delivery();
    if (!d) return;
    const c = rd.ctx;
    const r = d.r;
    c.save();
    roundRectPath(c, r.x, r.y * GY, r.w, r.d * GY, 12);
    c.fillStyle = 'rgba(255,149,0,0.16)'; c.fill();
    c.clip();
    c.strokeStyle = 'rgba(255,149,0,0.55)'; c.lineWidth = 7;
    for (let x = r.x - r.d; x < r.x + r.w; x += 22) { c.beginPath(); c.moveTo(x, (r.y + r.d) * GY); c.lineTo(x + r.d * GY, r.y * GY); c.stroke(); }
    c.restore();
    c.save();
    roundRectPath(c, r.x + 6, r.y * GY + 6, r.w - 12, r.d * GY - 12, 9);
    c.fillStyle = 'rgba(122,133,153,0.85)'; c.fill();
    c.lineWidth = 3; c.strokeStyle = P.orange; c.setLineDash([10, 6]); c.lineDashOffset = -t * 12; c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.45;
    c.font = `700 15px ${FONT}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('LIEFERUNG', r.x + r.w / 2, (r.y + r.d) * GY - 14);
    c.restore();
    if (d.playerHere) drawZoneRect(rd, d.zone, t, true, P.orange);
  }
  drawShadows(rd) { for (const v of this.vehicles) v.drawShadow(rd); }
  drawables(list) {
    for (const v of this.vehicles) list.push({ sortY: v.ry + 10, kind: 'vehicle', ent: v });
    if (this.zone && this.zone.n) {
      const self = this;
      list.push({ sortY: this.station('delivery').r.y + 20, kind: 'crates', ent: { draw(rd) { self.drawCrates(rd); } } });
    }
  }
  drawCrates(rd) {
    const z = this.zone;
    for (let i = 0; i < z.n; i++) {
      const p = z.pos(i);
      drawItem(rd, z.items[i], rd.px(p.x, p.z), p.y * GY - p.z, 0.85);
    }
  }
  drawOverlay(rd, t) {
    for (const v of this.vehicles) v.drawOverlay(rd, t);
  }
}

// -----------------------------------------------------------------------------
// Lieferfahrzeug: fährt mit Federung ein, bremst weich, Tür auf, Kisten hüpfen
// heraus, Hupen und Winken, fährt wieder weg.
// -----------------------------------------------------------------------------
const VEH = {
  roller: { len: 46, wid: 18, h: 30, speed: 210 },
  transporter: { len: 92, wid: 40, h: 54, speed: 200 },
  lieferwagen: { len: 120, wid: 48, h: 62, speed: 190 },
  lkw: { len: 170, wid: 56, h: 76, speed: 180 },
};
class Vehicle {
  constructor(supply, kind, cargo, station) {
    this.s = supply; this.kind = kind; this.cargo = cargo; this.st = station;
    this.spec = VEH[kind] || VEH.roller;
    const road = (station.place.road || [[-2, station.place.stop[1]], station.place.stop]).map(Pt);
    this.road = road;
    this.stop = Pt(station.place.stop);
    this.pathIdx = 1;
    this.x = this.px = this.rx = road[0].x; this.y = this.py = this.ry = road[0].y;
    this.v = this.spec.speed;
    this.state = 'in'; this.t = 0;
    this.bob = new Spring(0, 160, 9);
    this.tilt = new Spring(0, 120, 10);
    this.dir = Math.sign(this.stop.x - this.x) || 1;
    this.door = 0; this.unloadT = 0; this.wave = 0;
    this.done = false;
    this.wheel = 0;
  }
  update(dt) {
    this.px = this.x; this.py = this.y;
    this.t += dt;
    this.bob.update(dt); this.tilt.update(dt);
    if (Math.random() < dt * 3 && (this.state === 'in' || this.state === 'out')) this.bob.kick(rand(-12, 12));
    if (this.state === 'in' || this.state === 'out') {
      const target = this.state === 'in' ? this.road[this.pathIdx] : this.road[this.pathIdx];
      const dx = target.x - this.x, dy = target.y - this.y, d = Math.hypot(dx, dy);
      const last = this.state === 'in' ? this.pathIdx === this.road.length - 1 : this.pathIdx === 0;
      const vmax = this.spec.speed;
      const want = last && this.state === 'in' ? Math.min(vmax, Math.max(18, d * 2.4)) : vmax;
      const prevV = this.v;
      this.v = approach(this.v, want, dt, 0.18);
      if (this.v - prevV < -60 * dt) this.tilt.target = 0.06 * this.dir; else this.tilt.target = 0;
      if (d < 3) {
        if (this.state === 'in') {
          if (last) { this.state = 'stop'; this.t = 0; this.tilt.kick(this.dir * 1.2); this.bob.kick(-30); this.s.g.audio.honk(); }
          else this.pathIdx++;
        } else {
          if (last) this.done = true; else this.pathIdx--;
        }
      } else {
        const step = Math.min(d, this.v * dt);
        this.x += dx / d * step; this.y += dy / d * step;
        if (Math.abs(dx) > 1) this.dir = Math.sign(dx);
        this.wheel += step * 0.15;
      }
    } else if (this.state === 'stop') {
      this.tilt.target = 0;
      this.door = Math.min(1, this.door + dt * 3);
      this.wave = Math.sin(this.t * 10);
      if (this.door >= 1) {
        this.unloadT -= dt;
        if (this.unloadT <= 0 && this.cargo.length) {
          this.unloadT = 0.16;
          const c = this.cargo.shift();
          const zone = this.s.zone;
          zone.push({ k: 'crate', ing: c.ing, n: c.n }, { x: this.x - this.dir * this.spec.len * 0.3, y: this.y, z: this.spec.h * 0.6 });
          this.s.g.audio.thump();
          this.s.g.fx.dust(this.x, this.y, 2);
        }
        if (!this.cargo.length && this.t > 1.2) {
          this.state = 'out'; this.t = 0; this.pathIdx = this.road.length - 2; this.v = 20;
          this.door = 1;
        }
      }
    }
    if (this.state === 'out') this.door = Math.max(0, this.door - dt * 3);
  }
  interp(a) { this.rx = lerp(this.px, this.x, a); this.ry = lerp(this.py, this.y, a); }
  drawShadow(rd) {
    const sp = this.spec;
    rd.shadowEllipse(this.rx, this.ry, sp.len * 0.55, sp.wid * 0.45, 0.2);
  }
  draw(rd) {
    const c = rd.ctx;
    const sp = this.spec;
    const X = this.rx, Y = this.ry;
    const bob = this.bob.value * 0.12;
    if (this.kind === 'roller') {
      const sx = rd.px(X, 10), sy = Y * GY;
      c.save();
      c.translate(sx, sy + bob);
      c.scale(this.dir, 1);
      c.rotate(this.tilt.value);
      c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.6;
      // Räder
      for (const wx of [-15, 15]) { c.fillStyle = '#2B2D42'; c.beginPath(); c.arc(wx, -6, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#8A93A6'; c.beginPath(); c.arc(wx, -6, 2.6, 0, Math.PI * 2); c.fill(); }
      // Rahmen
      c.fillStyle = P.tuerkis;
      c.beginPath(); c.moveTo(-20, -10); c.lineTo(10, -10); c.lineTo(18, -26); c.lineTo(22, -26); c.lineTo(16, -8); c.lineTo(-22, -6); c.closePath(); c.fill(); c.stroke();
      // Lieferbox
      c.fillStyle = P.orange; roundRectPath(c, -24, -36, 20, 20, 4); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-14, -26, 4.5, 0, Math.PI * 2); c.fill();
      if (this.door > 0) { c.fillStyle = darken(P.orange, 0.2); c.fillRect(-24, -36 - this.door * 8, 20, 4); c.strokeRect(-24, -36 - this.door * 8, 20, 4); }
      c.restore();
      // Fahrer
      drawCharacter(c, sx + this.dir * 2, sy - 14 + bob, { kind: 'worker', body: P.tuerkis, skin: '#E8B88A', hat: { type: 'helmet', color: P.orange }, facing: this.dir * 0.8, walk: 0, speed: 0, blink: 0, scale: 0.75, work: this.state === 'stop' ? this.t : 0 });
      return;
    }
    // Transporter, Lieferwagen, LKW: Quader
    const L = sp.len, W = sp.wid, H = sp.h;
    const x0 = X - L / 2, y0 = Y - W / 2;
    const cab = L * 0.28;
    const front = this.dir > 0;
    c.save();
    c.translate(0, bob);
    const body = front ? [x0, y0, L - cab, W] : [x0 + cab, y0, L - cab, W];
    const cabR = front ? [x0 + L - cab, y0 + 4, cab, W - 6] : [x0, y0 + 4, cab, W - 6];
    rd.box(body[0], body[1], body[2], body[3], H, P.tuerkis, {
      z0: 8,
      front: (g, w, h) => {
        g.fillStyle = P.orange; g.fillRect(0, h * 0.45, w, h * 0.22);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h * 0.56, h * 0.16, 0, Math.PI * 2); g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
        if (this.door > 0) { g.fillStyle = 'rgba(43,45,66,0.7)'; const dw = w * 0.22 * this.door; g.fillRect(front ? 4 : w - 4 - dw, 6, dw, h - 12); }
      },
    });
    rd.box(cabR[0], cabR[1], cabR[2], cabR[3], H * 0.78, P.orange, {
      z0: 8,
      front: (g, w, h) => {
        g.fillStyle = '#BFE9FF'; roundRectPath(g, w * 0.15, 5, w * 0.7, h * 0.4, 4); g.fill(); g.lineWidth = 2.2; g.strokeStyle = LINE; g.stroke();
      },
    });
    // Räder
    c.fillStyle = LINE;
    for (const fx of [0.18, 0.8]) {
      const wx = x0 + L * fx;
      c.beginPath(); c.arc(rd.px(wx, 6), (Y + W / 2) * GY - 6, 10, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8A93A6'; c.beginPath(); c.arc(rd.px(wx, 6), (Y + W / 2) * GY - 6, 3.5, 0, Math.PI * 2); c.fill(); c.fillStyle = LINE;
    }
    c.restore();
  }
  drawOverlay(rd, t) {
    if (this.state !== 'stop') return;
    const c = rd.ctx;
    // Winken + Hupen-Symbol
    if (this.t < 1.2) {
      const X = rd.px(this.rx, 60), Y = this.ry * GY - this.spec.h - 30;
      const s = Ease.outBack(clamp(this.t / 0.3, 0, 1));
      c.save(); c.translate(X, Y); c.scale(s, s);
      c.font = `700 14px ${FONT}`;
      outlinedText(c, 'Tüüt!', 0, 0, 14, P.gelb, LINE);
      c.restore();
    }
  }
}

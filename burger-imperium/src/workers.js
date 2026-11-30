// =============================================================================
// workers.js – Mitarbeiter: Koch (Station + Tragen), Kassierer, Auffüller
// (Lager -> Stationen), Lagerarbeiter (Lieferzone -> Lager), Service (Läufer),
// Drive-in. Upgradebar: Lauftempo, Produktion, Kapazität.
// =============================================================================
import { WORKER, WORKER_UPGRADES, PALETTE, VIEW, PLAYER, SUPPLY } from './config.js';
import { CharAnim } from './player.js';
import { ItemStack, itemHeight, drawItem, inRect, Pt } from './world.js';
import { stationInputs } from './stations.js';
import { drawCharacter, drawIcon } from './render.js';
import { lerp, clamp, approach, Ease, rand, pick } from './anim.js';

const GY = VIEW.GY;
const P = PALETTE;

const ROLES = {
  koch: { title: 'Koch', hat: { type: 'chef' }, stats: ['tempo', 'produktion', 'kapazitaet'], desc: 'Arbeitet an seiner Station und bringt die Produkte zur Ausgabe.' },
  kassierer: { title: 'Kassierer', hat: { type: 'cap', color: P.blau }, stats: ['produktion'], desc: 'Kassiert an der Ausgabe.' },
  auffueller: { title: 'Auffüller', hat: { type: 'cap', color: P.orange }, stats: ['tempo', 'kapazitaet'], desc: 'Holt Zutaten aus dem Lager und füllt die Stationen auf.' },
  lagerarbeiter: { title: 'Lagerarbeiter', hat: { type: 'helmet', color: P.gelb }, stats: ['tempo', 'kapazitaet'], desc: 'Räumt Lieferungen aus der Lieferzone ins Lager.' },
  service: { title: 'Service', hat: { type: 'band', color: P.tuerkis }, stats: ['tempo', 'kapazitaet'], desc: 'Bringt Getränke und Desserts zur Ausgabe.' },
  drivein: { title: 'Drive-in-Mitarbeiter', hat: { type: 'cap', color: P.lila }, stats: ['produktion'], desc: 'Bedient das Drive-in-Fenster.' },
  reinigung: { title: 'Reinigungskraft', hat: { type: 'band', color: P.gruen }, stats: ['tempo'], desc: 'Räumt Tabletts von den Tischen.' },
  lieferfahrer: { title: 'Lieferfahrer', hat: { type: 'helmet', color: P.tuerkis }, stats: ['tempo'], desc: 'Fährt mit dem Roller Bestellungen aus und bringt Münzen zurück.' },
};
const STATION_NAMES = { grill: 'am Grill', fryer: 'an der Fritteuse', assembly: 'am Montage-Tisch', drinks: 'an den Getränken', dessert: 'am Dessert' };

let wid = 1;

export class Worker {
  constructor(game, data) {
    this.g = game;
    this.data = data;
    this.id = data.id || wid++;
    if (this.id >= wid) wid = this.id + 1;
    this.role = data.role; this.stationId = data.station || null; this.counterId = data.counter || null;
    this.up = data.up || (data.up = { tempo: 0, produktion: 0, kapazitaet: 0 });
    this.def = ROLES[this.role] || ROLES.koch;
    this.x = this.px = this.rx = 0; this.y = this.py = this.ry = 0;
    this.vx = 0; this.vy = 0;
    this.path = []; this.goal = null;
    this.anim = new CharAnim();
    this.stack = new ItemStack(this.capacity(), (i, items) => {
      let z = 22; for (let j = 0; j < i; j++) z += itemHeight(items[j]) * 0.9;
      return { x: this.rx + this.anim.facing * 3 + this.anim.lagX.value * 0.5, y: this.ry + 4, z };
    });
    this.pickCd = 0; this.dropCd = 0;
    this.state = 'idle'; this.target = null;
    this.popT = 0; this.idleT = 0; this.work = 0;
    this.skin = pick(['#FFD3A8', '#E8B88A', '#C68A5E', '#8D5A3B', '#FFE0C2']);
  }
  title() { return this.def.title + (this.role === 'koch' || this.role === 'service' ? ' ' + (STATION_NAMES[this.station() ? this.station().type : ''] || '') : ''); }
  describe() { return this.def.desc; }
  upgradeStats() { return this.def.stats; }
  speed() { return WORKER.SPEED * (1 + (this.up.tempo || 0) * WORKER_UPGRADES.tempo.effect) * (1 + this.g.franchisePerk('tempo') * 0.05); }
  capacity() { return WORKER.CARRY + (this.up.kapazitaet || 0) * WORKER_UPGRADES.kapazitaet.effect; }
  productionMul() { return 1 + (this.up.produktion || 0) * WORKER_UPGRADES.produktion.effect; }
  station() { return this.stationId ? this.g.stations.get(this.stationId) : null; }
  counter() { return this.g.world.counters.find(c => c.id === this.counterId) || this.g.world.counters[0]; }
  place(x, y) { this.x = this.px = this.rx = x; this.y = this.py = this.ry = y; }

  // Ziel ansteuern (Pfad nur neu berechnen, wenn sich das Ziel ändert)
  moveTo(x, y) {
    if (this.goal && Math.abs(this.goal.x - x) < 2 && Math.abs(this.goal.y - y) < 2) return;
    this.goal = { x, y };
    this.path = this.g.world.nav.findPath(this.x, this.y, x, y);
  }
  inZone(z) { return inRect(this.x, this.y, z, -3); }
  standPoint(z, slot = 0) { return { x: z.x + z.w * (0.5 + (slot ? 0.22 * slot : 0)), y: z.y + z.d * 0.55 }; }

  update(dt) {
    this.px = this.x; this.py = this.y;
    this.stack.cap = this.capacity();
    if (this.popT < 1) this.popT = Math.min(1, this.popT + dt / 0.5);
    // Bewegung
    let moving = false;
    if (this.path.length) {
      const wp = this.path[0];
      const dx = wp.x - this.x, dy = wp.y - this.y, d = Math.hypot(dx, dy);
      if (d < 3) this.path.shift();
      else {
        const sp = this.speed() * (this.path.length === 1 ? clamp(d / 24, 0.3, 1) : 1);
        this.vx = approach(this.vx, dx / d * sp, dt, 0.06); this.vy = approach(this.vy, dy / d * sp, dt, 0.06);
        moving = true;
      }
    }
    if (!moving) { this.vx = approach(this.vx, 0, dt, 0.05); this.vy = approach(this.vy, 0, dt, 0.05); }
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.anim.update(dt, this.vx, this.vy, this.speed(), null);
    this.stack.update(dt);
    if (this.pickCd > 0) this.pickCd -= dt;
    if (this.dropCd > 0) this.dropCd -= dt;
    this.work = Math.max(0, this.work - dt);
    switch (this.role) {
      case 'koch': case 'service': this.runCook(dt); break;
      case 'kassierer': case 'drivein': this.runCashier(dt); break;
      case 'auffueller': this.runStocker(dt); break;
      case 'lagerarbeiter': this.runWarehouse(dt); break;
      case 'reinigung': this.runCleaner(dt); break;
      case 'lieferfahrer': this.runCourier(dt); break;
      default: this.runIdle(dt);
    }
  }
  runIdle() {
    const p = this.g.world.idleW[0];
    if (p) this.moveTo(p.x + (this.id % 3) * 18, p.y);
  }

  // Koch: an der Station arbeiten, Produkte zur Ausgabe bringen
  runCook(dt) {
    const s = this.station();
    if (!s || !s.built) return this.runIdle();
    const g = this.g;
    const carrying = this.stack.n > 0;
    if (carrying) {
      // Bude: Patties gehen zum Montage-Tisch
      if (this.stack.items[0].k === 'patty') {
        const asm = [...g.stations.values()].filter(x => x.built && x.type === 'assembly');
        const a = asm.sort((p, q) => (g.stationSupply(p.id).pattyFertig || 0) - (g.stationSupply(q.id).pattyFertig || 0))[0];
        if (!a) return;
        const sp = this.standPoint(a.zone, 1);
        this.moveTo(sp.x, sp.y);
        if (this.inZone(a.zone) && this.dropCd <= 0) {
          const t = this.stack.take(this.stack.n - 1);
          const sup = g.stationSupply(a.id);
          g.sink(t.item, t.from, { x: a.cx, y: a.cy, z: 34 }, () => { sup.pattyFertig = (sup.pattyFertig || 0) + 1; });
          this.dropCd = PLAYER.DROP_INTERVAL * 1.5; this.anim.hop(2);
        }
        return;
      }
      const c = this.bestCounter();
      const sp = this.standPoint(c.zone, -0.6);
      this.moveTo(sp.x, sp.y);
      if (this.inZone(c.zone) && this.dropCd <= 0) {
        const i = this.stack.findIndex(it => g.counterAccepts(c, it.p));
        if (i >= 0) {
          const t = this.stack.take(i);
          c.items.push(t.item, t.from);
          this.dropCd = PLAYER.DROP_INTERVAL * 1.5; this.anim.hop(2);
          g.audio.drop(c.items.n);
          this.holdT = 0;
        } else {
          // nichts davon wird gerade gebraucht: kurz warten, dann zurück an die Station
          this.holdT = (this.holdT || 0) + dt;
          if (this.holdT > 4 && s.out.free() >= this.stack.n) {
            while (this.stack.n) { const t = this.stack.take(this.stack.n - 1); s.out.push(t.item, t.from); }
            this.holdT = 0;
          }
        }
      }
      return;
    }
    const sp = this.standPoint(s.zone, s.playerHere ? 0.9 : 0);
    this.moveTo(sp.x, sp.y);
    if (!this.inZone(s.zone)) return;
    s.workerHere = true;
    if (s.activeT > 0.5) this.work += dt * 2;
    // Tragen, wenn genug fertig ist oder etwas dringend gebraucht wird
    const cap = this.capacity();
    const urgent = s.out.items.some(it => g.demand(it.p) > this.onCounters(it.p));
    const c0 = this.bestCounter();
    const wanted = s.out.items.some(it => g.counterAccepts(c0, it.p));
    const enough = wanted && (s.out.n >= cap || s.out.full() || (s.out.n > 0 && (urgent || !s.cur)));
    if ((enough || this.collecting) && this.pickCd <= 0 && !this.stack.full() && s.out.n > 0) {
      const t = s.out.take(s.out.n - 1);
      this.stack.push(t.item, t.from);
      this.pickCd = PLAYER.PICK_INTERVAL * 1.3; this.anim.hop(2.4);
      this.collecting = true;
    }
    if (this.collecting && (s.out.n === 0 || this.stack.full())) this.collecting = false;
    if (this.collecting) this.goal = null;
  }
  onCounters(pid) { let n = 0; for (const c of this.g.world.counters) n += c.items.count(it => it.p === pid); return n; }
  bestCounter() {
    const cs = this.g.world.counters.filter(c => c.active !== false && c.kind !== 'drivein-only');
    return cs.slice().sort((a, b) => (a.items.n - a.queue.length * 2) - (b.items.n - b.queue.length * 2))[0] || this.g.world.counters[0];
  }

  runCashier(dt) {
    const c = this.counter();
    if (!c) return;
    const sp = this.standPoint(c.zone, c.playerHere ? 1 : 0);
    this.moveTo(sp.x, sp.y);
    if (this.inZone(c.zone)) { c.cashierHere = true; c.cashier = this; if (c.drawerT > 0) this.work = 0.3; }
  }

  // Auffüller: Lager -> Station
  runStocker(dt) {
    const g = this.g, sup = g.supply;
    const store = sup.storage();
    if (!store) return this.runIdle();
    const packs = this.stack.count(it => it.k === 'pack');
    if (this.state === 'deliver' && packs > 0) {
      const s = this.target;
      if (!s || !s.built) { this.state = 'return'; return; }
      const sp = this.standPoint(s.zone, 0.8);
      this.moveTo(sp.x, sp.y);
      if (this.inZone(s.zone) && this.dropCd <= 0) {
        const supS = g.stationSupply(s.id);
        const i = this.stack.findIndex(it => it.k === 'pack' && stationInputs(s, g).includes(it.ing) && (supS[it.ing] || 0) + it.n <= s.stockCap() + SUPPLY.PACK_SIZE - 1);
        if (i >= 0 && s.acceptPack(this.stack.items[i])) {
          const t = this.stack.take(i);
          g.sink(t.item, t.from, { x: s.cx, y: s.cy, z: (s.def.h || 30) + 4 });
          this.dropCd = PLAYER.DROP_INTERVAL * 1.6; this.anim.hop(2);
        } else this.state = 'return';
      }
      return;
    }
    if (this.state === 'deliver') this.state = 'idle';
    if (this.state === 'return') {
      if (!packs) { this.state = 'idle'; return; }
      const sp = this.standPoint(store.zone);
      this.moveTo(sp.x, sp.y);
      if (this.inZone(store.zone)) sup.interactStorage(this, dt, null, { noPick: true, returnAll: true });
      return;
    }
    if (this.state === 'fetch') {
      const sp = this.standPoint(store.zone);
      this.moveTo(sp.x, sp.y);
      if (this.inZone(store.zone)) {
        const got = sup.interactStorage(this, dt, this.target, { noCrates: true });
        this.fetchT = (this.fetchT || 0) + dt;
        const more = sup.mostNeeded(this, this.target);
        if ((this.stack.full() || !more || this.fetchT > 3) && this.pickCd <= 0) {
          this.fetchT = 0;
          this.state = this.stack.count(it => it.k === 'pack') ? 'deliver' : 'idle';
        }
        void got;
      }
      return;
    }
    // Ziel suchen: Station mit dem größten Bedarf
    let best = null, bestR = 0.75;
    for (const s of g.stations.values()) {
      for (const n of s.needs()) {
        if ((g.loc.storage[n.ing] || 0) <= 0) continue;
        if (n.ratio < bestR) { bestR = n.ratio; best = s; }
      }
    }
    if (best) { this.target = best; this.state = 'fetch'; this.fetchT = 0; return; }
    this.runIdle();
  }

  // Lagerarbeiter: Lieferzone -> Lager. Ist das Lager voll, bringt er Kisten,
  // die eine Station braucht, direkt dorthin und lässt den Rest in der Zone.
  runWarehouse(dt) {
    const g = this.g, sup = g.supply;
    const store = sup.storage(), del = sup.delivery();
    if (!store || !del) return this.runIdle();
    const full = sup.used() >= sup.cap() - 2;
    const needs = ing => [...g.stations.values()].find(s => s.built && s.isProducer && s.needs().some(n => n.ing === ing && n.missing >= 1));
    const crate = this.stack.items.find(it => it.k === 'crate');
    if (crate) {
      if (!full) {
        const sp = this.standPoint(store.zone, -0.8);
        this.moveTo(sp.x, sp.y);
        if (this.inZone(store.zone)) sup.interactStorage(this, dt, null, { noPick: true });
        this.full = false;
        return;
      }
      const target = needs(crate.ing);
      if (target) {
        const sp = this.standPoint(target.zone, 0.7);
        this.moveTo(sp.x, sp.y);
        if (this.inZone(target.zone) && this.dropCd <= 0) {
          const sup2 = g.stationSupply(target.id);
          const space = target.stockCap() + SUPPLY.PACK_SIZE - (sup2[crate.ing] || 0);
          const n = Math.min(space, crate.n);
          if (n > 0) {
            sup2[crate.ing] = (sup2[crate.ing] || 0) + n; crate.n -= n;
            if (crate.n <= 0) { const t = this.stack.take(this.stack.items.indexOf(crate)); g.sink(t.item, t.from, { x: target.cx, y: target.cy, z: 34 }); }
            this.dropCd = PLAYER.DROP_INTERVAL * 2; this.anim.hop(2);
            g.offersCache = null;
          }
        }
        return;
      }
      // keiner braucht die Kiste: zurück in die Lieferzone
      const sp = { x: del.zone.x + del.zone.w / 2, y: del.zone.y + del.zone.d / 2 };
      this.moveTo(sp.x, sp.y);
      this.full = true;
      if (this.inZone(del.zone) && this.dropCd <= 0) {
        const t = this.stack.take(this.stack.items.indexOf(crate));
        sup.zone.push(t.item, t.from);
        this.dropCd = PLAYER.DROP_INTERVAL * 2;
      }
      return;
    }
    this.full = false;
    if (sup.zoneCount() > 0) {
      // bei vollem Lager nur Kisten holen, die eine Station braucht
      const pickIdx = full ? sup.zone.findIndex(it => !!needs(it.ing)) : sup.zone.n - 1;
      if (pickIdx >= 0) {
        const sp = { x: del.zone.x + del.zone.w / 2, y: del.zone.y + del.zone.d / 2 };
        this.moveTo(sp.x, sp.y);
        if (this.inZone(del.zone) && this.pickCd <= 0 && !this.stack.full()) {
          const t = sup.zone.take(pickIdx);
          this.stack.push(t.item, t.from);
          this.pickCd = PLAYER.PICK_INTERVAL * 1.4; this.anim.hop(2.4);
          if (full || sup.zoneCount() === 0) this.goal = null;
        }
        return;
      }
    }
    this.runIdle();
  }

  // Reinigungskraft: räumt Tabletts ab
  runCleaner(dt) {
    const g = this.g;
    const trays = g.world.trays || [];
    if (!trays.length) return this.runIdle();
    let best = null, bd = 1e9;
    for (const tr of trays) { const sp = g.world.tableSpotsW[tr.spot]; const d = Math.hypot(sp.x - this.x, sp.y - this.y); if (d < bd) { bd = d; best = tr; } }
    const sp = g.world.tableSpotsW[best.spot];
    this.moveTo(sp.x, sp.y + 8);
    if (bd < 26) { this.work += dt * 3; this.cleanT = (this.cleanT || 0) + dt; if (this.cleanT > 0.6) { this.cleanT = 0; g.cleanTray(best, this); this.anim.hop(2); } }
  }
  // Lieferfahrer mit Roller: fährt Bestellungen aus (Zutaten aus dem Lager)
  runCourier(dt) {
    const g = this.g;
    const home = g.world.idleW[1] || g.world.idleW[0];
    this.trip = this.trip || { state: 'wait', t: 8 };
    const tr = this.trip;
    if (tr.state === 'wait') {
      this.moveTo(home.x, home.y);
      tr.t -= dt;
      if (tr.t <= 0) {
        // 3 Burger für die Lieferung: Zutaten aus dem Lager
        const rec = g.menuBurgers()[0];
        const need = ['broetchen', ...rec.layers];
        const n = 3;
        const ok = need.every(i => !g.isTracked(i) || (g.loc.storage[i] || 0) >= n);
        if (ok) {
          for (const i of need) if (g.isTracked(i)) { g.loc.storage[i] -= n; g.supply.noteUsage(i, n); }
          tr.state = 'away'; tr.t = 14; tr.value = g.priceOf('b:' + rec.id) * n * 0.95;
          this.hidden = true;
          g.audio.honk();
        } else tr.t = 6;
      }
    } else if (tr.state === 'away') {
      tr.t -= dt;
      if (tr.t <= 0) {
        this.hidden = false; this.popT = 0;
        g.earn(Math.round(tr.value * g.incomeMul()), this.x, this.y, 50);
        tr.state = 'wait'; tr.t = Math.max(8, 22 - (this.up.tempo || 0) * 2.5);
      }
    }
  }

  interp(a) { this.rx = lerp(this.px, this.x, a); this.ry = lerp(this.py, this.y, a); }
  drawShadow(rd) { if (this.hidden) return; rd.shadowEllipse(this.rx, this.ry, 14 * this.popT, 6 * this.popT, 0.2); }
  draw(rd) {
    const a = this.anim;
    const s = Ease.outBack(clamp(this.popT, 0, 1));
    if (s <= 0.01 || this.hidden) return;
    drawCharacter(rd.ctx, this.rx, this.ry * GY, {
      kind: 'worker', body: '#FFFFFF', apron: P.orange, skin: this.skin, hat: this.def.hat,
      facing: a.facing, walk: a.walk, speed: a.ratio, blink: a.blink, squash: a.squash.value, scale: 0.94 * s,
      lean: clamp(this.vx / this.speed(), -1, 1) * 0.06, breath: a.breath, carry: this.stack.n > 0, work: this.work > 0 ? a.t : 0,
    });
    for (let i = 0; i < this.stack.n; i++) {
      const p = this.stack.pos(i);
      drawItem(rd, this.stack.items[i], rd.px(p.x, p.z), p.y * GY - p.z, 0.68);
    }
  }
  drawOverlay(rd) {
    if (this.role === 'lagerarbeiter' && this.full) {
      const c = rd.ctx;
      drawIcon(c, 'box', rd.px(this.rx, 70), this.ry * GY - 70 + Math.sin(this.anim.t * 4) * 2, 20);
    }
  }
}

export class Workers {
  constructor(game) { this.g = game; this.list = []; }
  restore() {
    this.list = [];
    for (const d of this.g.loc.workers) {
      const w = new Worker(this.g, d);
      const sp = this.spawnPoint(w);
      w.place(sp.x, sp.y);
      w.popT = 1;
      this.list.push(w);
    }
  }
  serialize() { this.g.loc.workers = this.list.map(w => w.data); }
  spawnPoint(w) {
    const g = this.g;
    if (w.role === 'kassierer' && w.counter()) { const z = w.counter().zone; return { x: z.x + z.w / 2, y: z.y + z.d / 2 }; }
    if (w.station() && w.station().zone) { const z = w.station().zone; return { x: z.x + z.w / 2, y: z.y + z.d / 2 }; }
    return g.world.idleW[0] || { x: g.world.w / 2, y: g.world.h / 2 };
  }
  // spec: 'auffueller' | 'kassierer' | 'koch:grill' | 'kassierer:fenster2' | ...
  hire(spec) {
    const [role, ref] = spec.split(':');
    const data = { id: wid++, role, up: { tempo: 0, produktion: 0, kapazitaet: 0 } };
    if (role === 'koch' || role === 'service') data.station = ref;
    if (role === 'kassierer' || role === 'drivein') data.counter = ref || this.g.world.counters[0].id;
    this.g.loc.workers.push(data);
    const w = new Worker(this.g, data);
    const sp = this.spawnPoint(w);
    w.place(sp.x, sp.y);
    w.popT = 0;
    if (w.station()) w.station().worker = w;
    this.list.push(w);
    this.g.fx.confetti(sp.x, sp.y, 40, 20, [P.orange, P.gelb, P.tuerkis]);
    this.g.ui.toast(w.title() + ' eingestellt!', 'good');
    return w;
  }
  update(dt) {
    const g = this.g;
    for (const s of g.stations.values()) s.workerHere = false;
    for (const c of g.world.counters) { c.cashierHere = false; c.cashier = null; }
    for (const w of this.list) { if (w.station()) w.station().worker = w; w.update(dt); }
  }
}

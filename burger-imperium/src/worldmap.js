// =============================================================================
// worldmap.js – Etappe 4 und 5: Weltkarte, Filialen eröffnen, Manager,
// passives Einkommen (netto, gleiche Nachfragekurve wie im Spiel), Offline-
// Einnahmen (gedeckelt), Sterne, Flagship, Franchise (Prestige), Event-Truck.
// =============================================================================
import { ECON, PALETTE, CUSTOMER_TYPES, SIDE_PRODUCTS } from './config.js';
import { STAGES, BRAND, branchCost } from './stages.js';
import { BRANCHES, BRANCH_ORDER, FLAGSHIP } from './locations.js';
import { acceptance } from './menu.js';
import { newState, newLoc } from './save.js';
import { h, img, fmt, fmtFull } from './ui.js';
import { iconURL, roundRectPath, hash2 } from './render.js';
import { clamp } from './anim.js';
import { startStageMove } from './cutscene.js';

const P = PALETTE;
const LINE = '#2B2D42';

// Franchise-Vorteile (dauerhaft)
export const PERKS = {
  tempo: { name: 'Flinke Hände', desc: '+5 % Tempo für dich und dein Team', max: 5, cost: 1 },
  rabatt: { name: 'Gute Kontakte', desc: '−5 % Baukosten', max: 5, cost: 1 },
  einnahmen: { name: 'Starke Marke', desc: '+10 % Einnahmen', max: 10, cost: 2 },
  einkauf: { name: 'Großeinkauf', desc: '−3 % Einkaufspreise', max: 5, cost: 1 },
  startgeld: { name: 'Startkapital', desc: '+500 Münzen beim Neustart', max: 5, cost: 1 },
  lackierung: { name: 'Goldlack', desc: 'Goldene Van-Lackierung', max: 1, cost: 3 },
};

const PAST_POS = { van: [0.2, 0.78], bude: [0.21, 0.5], restaurant: [0.37, 0.5] };

export class Empire {
  constructor(game) { this.g = game; this.passiveT = 0; this.calcT = 2; this.coinT = 0; }
  get s() { return this.g.state; }

  // ---------------------------------------------------------------------------
  // Standorte
  // ---------------------------------------------------------------------------
  expansionUnlocked() { const r = this.s.locs.restaurant; return !!(r && r.level >= 10); }
  branchIndex(id) { return BRANCH_ORDER.indexOf(id); }
  openCost(id) {
    if (id === 'flagship') return Math.round(FLAGSHIP.cost * (1 - this.g.franchisePerk('rabatt') * 0.05));
    return Math.round(branchCost(this.branchIndex(id)) * (1 - this.g.franchisePerk('rabatt') * 0.05));
  }
  // Bedingung für eine Filiale: Expansion frei und vorherige Filiale eröffnet
  canOpen(id) {
    if (!this.expansionUnlocked()) return { ok: false, text: 'Restaurant auf Level 10 bringen' };
    if (id === 'flagship') {
      const n = BRANCH_ORDER.filter(b => this.s.locs[b] && this.s.locs[b].level >= FLAGSHIP.requires.level).length;
      return n >= FLAGSHIP.requires.branchesAtLevel ? { ok: true } : { ok: false, text: 'Mindestens ' + FLAGSHIP.requires.branchesAtLevel + ' Filialen auf Level ' + FLAGSHIP.requires.level + ' (' + n + ' von ' + FLAGSHIP.requires.branchesAtLevel + ')' };
    }
    const i = this.branchIndex(id);
    if (i > 0 && !this.s.locs[BRANCH_ORDER[i - 1]]) return { ok: false, text: 'Zuerst ' + BRANCHES[BRANCH_ORDER[i - 1]].name + ' eröffnen' };
    return { ok: true };
  }
  list() {
    const s = this.s, out = [];
    for (const id of ['van', 'bude', 'restaurant']) {
      const l = s.locs[id];
      out.push({ id, name: id === 'van' ? 'Garage' : id === 'bude' ? 'Alte Bude' : 'Stammhaus', full: id === 'van' ? 'Garage (Burger-Van)' : STAGES[id].name, pos: PAST_POS[id], kind: id, open: !!l, loc: l,
        past: id !== 'restaurant' });
    }
    for (const id of BRANCH_ORDER) {
      const b = BRANCHES[id];
      out.push({ id, name: b.label, full: 'Filiale ' + b.name, pos: b.map, kind: 'branch', open: !!s.locs[id], loc: s.locs[id], idea: b.idea, special: b.special });
    }
    out.push({ id: 'flagship', name: FLAGSHIP.name, pos: FLAGSHIP.map, kind: 'flagship', open: !!s.locs.flagship, loc: s.locs.flagship, idea: FLAGSHIP.place });
    return out;
  }
  openLocation(id) {
    const g = this.g;
    if (this.s.locs[id]) return false;
    const c = this.canOpen(id);
    if (!c.ok) return false;
    if (!g.spend(this.openCost(id))) return false;
    if (BRANCH_ORDER.includes(id) && !this.s.branchesOpen.includes(id)) this.s.branchesOpen.push(id);
    this.s.locs[id] = newLoc(id, { branchLabel: STAGES[id].branchLabel });
    g.save();
    startStageMove(g, id);
    return true;
  }
  switchTo(id) {
    const g = this.g;
    if (!this.s.locs[id] || id === this.s.current) return;
    if (id === 'van' || id === 'bude') return;
    g.ui.fadeTo(BRAND.main, 0.8, () => {
      this.computePassiveBase();
      g.save();
      g.loadLocation(id);
      g.save();
      g.ui.banner(g.state.name, g.stage.name, { name: true, dur: 1.8 });
    });
  }

  // ---------------------------------------------------------------------------
  // Manager und passives Einkommen (netto nach Zutatenkosten)
  // ---------------------------------------------------------------------------
  managerCost(id) {
    if (id === 'restaurant') return Math.round(150000 * (1 - this.g.franchisePerk('rabatt') * 0.05));
    return Math.round(this.openCost(id) * 0.3);
  }
  hireManager(id) {
    const l = this.s.locs[id];
    if (!l || l.manager) return false;
    if (!this.g.spend(this.managerCost(id))) return false;
    l.manager = true;
    if (id === this.s.current) this.computePassiveBase();
    this.g.audio.build();
    this.g.ui.toast('Manager eingestellt: ' + this.nameOf(id) + ' läuft jetzt auch ohne dich und bestellt selbst nach.', 'good');
    this.g.save();
    return true;
  }
  nameOf(id) { return BRANCHES[id] ? 'Filiale ' + BRANCHES[id].name : (STAGES[id] ? STAGES[id].name : id); }

  // Erwarteter Gewinn pro Minute am aktuellen Standort, berechnet mit derselben
  // Nachfragekurve (Kaufquote je Kundentyp und Preisverhältnis) wie im Spiel.
  computePassiveBase() {
    const g = this.g;
    if (!g.world || !g.customers) return;
    const offers = g.offers();
    const mix = g.customerMix();
    const burgers = offers.filter(o => o.kind === 'burger' && o.available);
    let custPerMin = 60 / g.customers.spawnInterval();
    const dc = g.world.counters.find(c => c.kind === 'drivein' && c.active);
    if (dc) custPerMin += 60 / Math.max(2, (g.stage.carBase || 8) / ((0.45 + 0.22 * g.loc.reputation) * (g.loc.effects.spawnMul || 1)));
    let perCust = 0;
    for (const t in mix) {
      const T = CUSTOMER_TYPES[t];
      // bester Burger für diesen Typ
      let best = 0, buyP = 0;
      for (const o of burgers) {
        if (o.taste < T.minTaste) continue;
        const a = acceptance(t, o.price / o.fair, o.taste) * (o.price > T.budget * (g.klassikerInfo() || o).fair ? 0 : 1);
        const v = a * (o.price - o.cost);
        if (v > best) { best = v; buyP = a; }
      }
      let side = 0;
      for (const o of offers) {
        if (o.kind === 'burger' || !o.available) continue;
        const prob = o.pid === 'pommes' ? T.side : o.pid === 'getraenk' ? T.drink : T.side * 0.45;
        side += prob * acceptance(t, o.price / o.fair, o.taste) * (o.price - o.cost);
      }
      perCust += mix[t] * (best + buyP * side);
    }
    const prod = [...g.stations.values()].filter(s => s.built && s.isProducer).length + g.world.counters.filter(c => c.active).length;
    const staff = 0.5 + 0.5 * clamp(g.workers.list.length / Math.max(3, prod), 0, 1);
    g.loc.passiveBase = Math.max(0, custPerMin * perCust * staff);
  }
  passiveRate(id) {
    const l = this.s.locs[id];
    if (!l || !l.manager || !l.passiveBase) return 0;
    let r = l.passiveBase * ECON.PASSIVE_RATE * this.g.incomeMul();
    if (this.truckEvent && this.truckEvent.t > 0) r *= 1;
    return r;
  }
  passiveTotal(excludeCurrent = true) {
    let t = 0;
    for (const id in this.s.locs) if (!(excludeCurrent && id === this.s.current)) t += this.passiveRate(id);
    if (this.truckEvent && this.truckEvent.t > 0) t += this.truckEvent.rate;
    return t;
  }
  update(dt) {
    const g = this.g;
    this.calcT -= dt;
    if (this.calcT <= 0) { this.calcT = 5; this.computePassiveBase(); this.checkStars(); }
    // passive Einnahmen anderer Standorte (ohne Popups, sanft gesammelt)
    const rate = this.passiveTotal(true);
    if (this.truckEvent) { this.truckEvent.t -= dt; if (this.truckEvent.t <= 0) { this.truckEvent = null; g.ui.toast('Der Event-Truck ist zurück in der Garage.', 'info'); } }
    if (rate > 0) {
      this.acc = (this.acc || 0) + rate * dt / 60;
      this.coinT -= dt;
      if (this.coinT <= 0 && this.acc >= 1) {
        this.coinT = 2;
        const amt = Math.floor(this.acc); this.acc -= amt;
        g.state.money += amt; g.state.totalEarned += amt;
        g.ui.setMoney(g.state.money);
        g.ui.passivePulse(amt);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Offline-Einnahmen: nur Standorte mit Manager, gedeckelt
  // ---------------------------------------------------------------------------
  report() {
    const g = this.g;
    const last = this.s.t || Date.now();
    const sec = clamp((Date.now() - last) / 1000, 0, ECON.OFFLINE_MAX_H * 3600);
    if (sec < 60) return;
    const lines = [];
    let total = 0;
    for (const id in this.s.locs) {
      const r = this.passiveRate(id);
      if (r <= 0) continue;
      const v = Math.floor(r * sec / 60);
      if (v > 0) { lines.push([this.nameOf(id), v]); total += v; }
    }
    if (total <= 0) return;
    const mins = Math.round(sec / 60);
    g.ui.openModal('Willkommen zurück!', 'coin', body => {
      body.append(h('div', { class: 'card' },
        h('div', null, 'Deine Manager haben in ' + (mins >= 120 ? '2 Stunden (Maximum)' : mins + ' Minuten') + ' für dich gearbeitet:'),
        ...lines.map(([n, v]) => h('div', { class: 'row' }, h('span', { class: 'lbl' }, n), h('b', null, '+' + fmtFull(v)))),
        h('button', { class: 'btn can', style: { width: '100%', marginTop: '8px' }, onclick: () => { g.earn(total, g.player.x, g.player.y, 50); g.ui.closeModal(); g.screenFx.screenConfetti(g.rd.w, g.rd.h, 40, [P.gelb, P.orange]); } }, img('coin'), fmtFull(total) + ' einsammeln')));
    }, { locked: true, noClose: true });
  }

  // ---------------------------------------------------------------------------
  // Sterne: Stammhaus Level 10, jede Filiale und das Flagship auf Maximallevel
  // ---------------------------------------------------------------------------
  checkStars() {
    const s = this.s;
    s.starIds = s.starIds || {};
    let changed = false;
    const add = id => { if (!s.starIds[id]) { s.starIds[id] = true; changed = true; } };
    if (s.locs.restaurant && s.locs.restaurant.level >= 10) add('restaurant');
    for (const id of BRANCH_ORDER) if (s.locs[id] && s.locs[id].level >= 8) add(id);
    if (s.locs.flagship && s.locs.flagship.level >= 10) add('flagship');
    s.stars = Object.keys(s.starIds).length;
    if (changed) {
      this.g.ui.banner('Neuer Stern!', 'Alle Einnahmen +' + Math.round(ECON.STAR_BONUS * 100) + ' % je Stern (' + s.stars + ' Sterne)');
      this.g.audio.levelup();
      this.g.screenFx.screenConfetti(this.g.rd.w, this.g.rd.h, 80, [P.gelb, P.orange, '#fff']);
    }
  }

  // ---------------------------------------------------------------------------
  // Franchise (Prestige)
  // ---------------------------------------------------------------------------
  franchiseAvailable() { return !!this.s.locs.flagship; }
  franchisePoints() { return Math.max(0, Math.floor(Math.sqrt(this.s.totalEarned / 1e8))); }
  doFranchise() {
    const g = this.g;
    const pts = this.franchisePoints();
    if (!this.franchiseAvailable() || pts <= 0) return false;
    const keep = {
      name: this.s.name, settings: this.s.settings, achievements: this.s.achievements, starIds: this.s.starIds || {}, stars: this.s.stars,
      franchise: this.s.franchise, recipes: this.s.recipes, tutorial: this.s.tutorial, playTime: this.s.playTime,
    };
    keep.franchise.points += pts; keep.franchise.total = (keep.franchise.total || 0) + pts; keep.franchise.resets = (keep.franchise.resets || 0) + 1;
    const ns = newState();
    Object.assign(ns, keep);
    ns.money = ECON.START_MONEY + (keep.franchise.perks.startgeld || 0) * 500;
    g.state = ns;
    g.save();
    location.reload();
    return true;
  }
  buyPerk(id) {
    const f = this.s.franchise, pk = PERKS[id];
    const lvl = f.perks[id] || 0;
    if (lvl >= pk.max || f.points < pk.cost) return false;
    f.points -= pk.cost; f.perks[id] = lvl + 1;
    this.g.audio.build(); this.g.save();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Event-Truck (optional): der Van aus der Garage fährt zu Sonderevents
  // ---------------------------------------------------------------------------
  truckReady() { return this.s.garage && this.s.garage.van && this.expansionUnlocked() && (!this.s.truckCooldownUntil || Date.now() > this.s.truckCooldownUntil) && !this.truckEvent; }
  startTruck(kind) {
    const g = this.g;
    if (!this.truckReady()) return false;
    const base = (this.s.locs.restaurant && this.s.locs.restaurant.passiveBase) || 0;
    this.truckEvent = { kind, t: 180, rate: Math.max(500, base * 0.5) * g.incomeMul() };
    this.s.truckCooldownUntil = Date.now() + 10 * 60 * 1000;
    g.ui.toast('Der Event-Truck fährt zum ' + kind + '! 3 Minuten Zusatzeinnahmen.', 'good');
    g.audio.honk();
    return true;
  }
}

// =============================================================================
// Weltkarte (Overlay mit gezeichneter Karte und Pins)
// =============================================================================
export class WorldMap {
  constructor(game) { this.g = game; this.el = null; this.sel = null; }
  isOpen() { return !!(this.el && this.el.classList.contains('open')); }
  open(focusId) {
    const g = this.g;
    g.ui.closeAll();
    if (!this.el) {
      this.el = h('div', { class: 'worldmap' });
      document.body.append(this.el);
    }
    this.sel = focusId || g.state.current;
    this.build();
    requestAnimationFrame(() => this.el.classList.add('open'));
    g.audio.whoosh();
  }
  close() { if (this.el) this.el.classList.remove('open'); }
  build() {
    const g = this.g, emp = g.empire;
    const map = h('div', { class: 'wm-map' });
    const cv = h('canvas', { class: 'wm-canvas', width: '1200', height: '800' });
    drawMapArt(cv, emp.list());
    map.append(cv);
    for (const L of emp.list()) {
      if (L.kind === 'van' && !(g.state.garage && g.state.garage.van)) continue;
      if (L.kind === 'bude' && !L.open) continue;
      const lockInfo = !L.open && L.kind !== 'van' && L.kind !== 'bude' && L.kind !== 'restaurant' ? emp.canOpen(L.id) : { ok: true };
      const cls = 'wm-pin' + (L.open ? ' open' : '') + (L.past ? ' past' : '') + (!L.open && !lockInfo.ok ? ' locked' : '') + (g.state.current === L.id ? ' here' : '') + (this.sel === L.id ? ' sel' : '');
      const icon = L.kind === 'van' ? 'truck' : L.kind === 'flagship' ? 'trophy' : !L.open && !lockInfo.ok ? 'lock' : g.state.starIds && g.state.starIds[L.id] ? 'star' : L.open ? 'burger' : 'map';
      const pin = h('button', { class: cls, style: { left: (L.pos[0] * 100) + '%', top: (L.pos[1] * 100) + '%' }, onclick: () => { this.sel = L.id; g.audio.click(); this.build(); } },
        h('span', { class: 'wm-dot' }, h('img', { src: iconURL(icon, 32), alt: '' })), h('span', { class: 'wm-label' }, L.name));
      map.append(pin);
    }
    const head = h('div', { class: 'wm-head' }, img('map'), h('span', null, 'Weltkarte'),
      h('span', { class: 'wm-stat' }, img('star'), String(g.state.stars || 0)),
      h('span', { class: 'wm-stat' }, img('coin'), '+' + fmt(emp.passiveTotal(false)) + ' / min passiv'),
      h('button', { class: 'x', 'aria-label': 'Schließen', onclick: () => this.close() }, img('x', '')));
    this.el.replaceChildren(head, map, this.card());
  }
  card() {
    const g = this.g, emp = g.empire;
    const L = emp.list().find(x => x.id === this.sel) || emp.list().find(x => x.id === g.state.current);
    const card = h('div', { class: 'wm-card card' });
    if (!L) return card;
    const btn = (label, cls, fn, can = true) => {
      const b = h('button', { class: 'btn ' + cls }, label);
      b.addEventListener('click', () => { if (!can || !fn()) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); g.audio.error(); } });
      return b;
    };
    card.append(h('h3', null, img(L.kind === 'flagship' ? 'trophy' : L.kind === 'van' ? 'truck' : 'burger'), L.full || L.name));
    if (L.kind === 'van') {
      card.append(h('div', { class: 'muted' }, 'Der Van steht in der Garage. Als Event-Truck bringt er bei Sonderevents 3 Minuten lang Zusatzeinnahmen (alle 10 Minuten möglich).'));
      const ready = emp.truckReady();
      card.append(h('div', { class: 'btns', style: { marginTop: '8px' } },
        btn('Zum Stadtfest', ready ? 'can' : 'poor', () => { const ok = emp.startTruck('Stadtfest'); if (ok) this.build(); return ok; }, ready),
        btn('Zum Konzert', ready ? 'can blue' : 'poor', () => { const ok = emp.startTruck('Konzert'); if (ok) this.build(); return ok; }, ready)));
      if (emp.truckEvent) card.append(h('div', { class: 'muted', style: { marginTop: '6px' } }, 'Unterwegs: noch ' + Math.ceil(emp.truckEvent.t) + ' Sekunden'));
      return card;
    }
    if (L.kind === 'bude') { card.append(h('div', { class: 'muted' }, 'Hier hat alles angefangen. Die Bude ist inzwischen verpachtet.')); return card; }
    if (!L.open) {
      const c = emp.canOpen(L.id);
      const cost = emp.openCost(L.id);
      if (L.idea) card.append(h('div', { class: 'muted' }, L.idea + (L.special ? ' · Spezialzutat: ' + (g.ingredientName(L.special)) : '')));
      if (!c.ok) {
        card.append(h('div', { class: 'row' }, img('lock'), h('span', { class: 'lbl' }, c.text)));
      } else {
        const p = clamp(g.state.money / cost, 0, 1);
        card.append(h('div', { class: 'bar', style: { height: '16px', margin: '6px 0' } }, h('i', { style: { transform: `scaleX(${p})` } })),
          h('div', { class: 'muted' }, g.state.money >= cost ? 'Bereit!' : 'Noch ' + fmtFull(cost - g.state.money) + ' Münzen'));
        card.append(btn([img('coin'), fmtFull(cost) + ' · Eröffnen'], g.state.money >= cost ? 'can' : 'poor', () => { const ok = emp.openLocation(L.id); if (ok) this.close(); return ok; }, g.state.money >= cost));
      }
      return card;
    }
    const l = L.loc, st = g.stageDef(L.id);
    card.append(h('div', { class: 'muted' }, 'Level ' + l.level + ' / ' + st.maxLevel + ' · Ruf ' + l.reputation.toFixed(1).replace('.', ',') + ' Herzen' + (g.state.starIds && g.state.starIds[L.id] ? ' · Stern verdient' : '')));
    const rate = emp.passiveRate(L.id);
    card.append(h('div', { class: 'row' }, img('person'), h('span', { class: 'lbl' }, l.manager ? 'Manager: ja (bestellt selbst nach)' : 'Kein Manager', h('small', null, l.manager ? 'Passiv ca. ' + fmt(rate) + ' pro Minute (netto)' : 'Mit Manager läuft der Standort im Hintergrund weiter.')),
      l.manager ? null : btn([img('coin'), fmt(emp.managerCost(L.id))], g.state.money >= emp.managerCost(L.id) ? 'can' : 'poor', () => { const ok = emp.hireManager(L.id); if (ok) this.build(); return ok; })));
    const btns = h('div', { class: 'btns', style: { marginTop: '8px' } });
    if (g.state.current !== L.id) btns.append(btn('Hierher wechseln', 'blue', () => { this.close(); emp.switchTo(L.id); return true; }));
    else btns.append(h('span', { class: 'muted' }, 'Du arbeitest gerade hier (volle Rate plus Mithelf-Bonus).'));
    if (L.kind === 'flagship' && emp.franchiseAvailable()) btns.append(btn('Franchise', 'red', () => { this.franchiseDialog(); return true; }));
    card.append(btns);
    return card;
  }
  franchiseDialog() {
    const g = this.g, emp = g.empire;
    this.close();
    const pts = emp.franchisePoints();
    g.ui.openModal('Franchise', 'trophy', body => {
      body.append(h('div', { class: 'card' },
        h('div', null, 'Starte noch einmal ganz von vorn mit dem Burger-Van und erhalte dauerhafte Franchise-Punkte. Sterne, Erfolge und deine Rezepte bleiben erhalten.'),
        h('div', { class: 'row' }, img('star'), h('span', { class: 'lbl' }, 'Punkte für einen Neustart: ' + pts, h('small', null, 'Du hast ' + g.state.franchise.points + ' Punkte zum Ausgeben.'))),
        h('button', { class: 'btn red', style: { width: '100%' }, onclick: () => { if (pts > 0) emp.doFranchise(); else g.audio.error(); } }, 'Franchise starten (+' + pts + ' Punkte)')));
      const shop = h('div', { class: 'card' }, h('h3', null, img('trophy'), 'Vorteile'));
      for (const id in PERKS) {
        const pk = PERKS[id], lvl = g.state.franchise.perks[id] || 0;
        const can = lvl < pk.max && g.state.franchise.points >= pk.cost;
        shop.append(h('div', { class: 'row' }, h('span', { class: 'lbl' }, pk.name + ' (' + lvl + '/' + pk.max + ')', h('small', null, pk.desc)),
          h('button', { class: 'btn small ' + (lvl >= pk.max ? 'max' : can ? 'can' : 'poor'), onclick: () => { if (emp.buyPerk(id)) this.franchiseDialog(); else g.audio.error(); } }, lvl >= pk.max ? 'Max' : pk.cost + ' Punkt' + (pk.cost > 1 ? 'e' : ''))));
      }
      body.append(shop);
    });
  }
}

// Gezeichnete Landkarte (eigene Formen, keine Bilder)
function drawMapArt(cv, list) {
  const c = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const sea = c.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#7FD8FF'); sea.addColorStop(1, '#3FB8F0');
  c.fillStyle = sea; c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 40; i++) { const x = hash2(i, 3) * W, y = hash2(i, 7) * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 10, y - 6, x + 20, y); c.stroke(); }
  // Insel
  const pts = [];
  for (let i = 0; i < 48; i++) {
    const a = i / 48 * Math.PI * 2;
    const r = 0.42 + 0.06 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7) + 0.03 * Math.cos(a * 5 + 2);
    pts.push([W * 0.52 + Math.cos(a) * W * r * 0.95, H * 0.5 + Math.sin(a) * H * r * 1.05]);
  }
  const blob = (off, col) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y + off) : c.moveTo(x, y + off))); c.closePath(); c.fillStyle = col; c.fill(); };
  blob(14, 'rgba(43,45,66,0.25)');
  blob(0, '#F5D99A');
  c.save(); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip();
  c.fillStyle = '#8EE070';
  c.beginPath(); pts.forEach(([x, y], i) => { const dx = x - W * 0.52, dy = y - H * 0.5; const k = 0.9; i ? c.lineTo(W * 0.52 + dx * k, H * 0.5 + dy * k) : c.moveTo(W * 0.52 + dx * k, H * 0.5 + dy * k); }); c.closePath(); c.fill();
  // Fluss
  c.strokeStyle = '#5AC8FA'; c.lineWidth = 14;
  c.beginPath(); c.moveTo(W * 0.15, H * 0.2); c.bezierCurveTo(W * 0.4, H * 0.35, W * 0.35, H * 0.7, W * 0.6, H * 0.95); c.stroke();
  // Wälder und Berge
  for (let i = 0; i < 70; i++) {
    const x = W * (0.15 + hash2(i, 11) * 0.75), y = H * (0.12 + hash2(i, 13) * 0.78);
    if (hash2(i, 17) < 0.7) { c.fillStyle = '#41B649'; c.beginPath(); c.arc(x, y, 9 + hash2(i, 19) * 6, 0, Math.PI * 2); c.fill(); c.strokeStyle = LINE; c.lineWidth = 2; c.stroke(); }
    else { c.fillStyle = '#B8BFCC'; c.beginPath(); c.moveTo(x - 18, y + 12); c.lineTo(x, y - 16); c.lineTo(x + 18, y + 12); c.closePath(); c.fill(); c.strokeStyle = LINE; c.lineWidth = 2.5; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 6, y - 7); c.lineTo(x, y - 16); c.lineTo(x + 6, y - 7); c.closePath(); c.fill(); }
  }
  c.restore();
  // Straßen zwischen den Standorten
  c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 6; c.setLineDash([14, 10]);
  const home = list.find(l => l.id === 'restaurant');
  for (const l of list) {
    if (l === home || l.kind === 'van' || l.kind === 'bude') continue;
    c.beginPath(); c.moveTo(home.pos[0] * W, home.pos[1] * H);
    c.quadraticCurveTo((home.pos[0] + l.pos[0]) / 2 * W, (home.pos[1] + l.pos[1]) / 2 * H - 40, l.pos[0] * W, l.pos[1] * H); c.stroke();
  }
  c.setLineDash([]);
}

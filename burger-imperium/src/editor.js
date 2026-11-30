// =============================================================================
// editor.js – Burger-Editor (an der Menütafel) und Preis-UI.
// Tabs: "Karte" (Menüplätze, Preise, Beilagen, Kombi, Rezepte) und
// "Neuer Burger" (Schichten antippen, umsortieren, Rückgängig, Name, Vorschau).
// Alle Benutzertexte nur per textContent.
// =============================================================================
import { INGREDIENTS, SIDE_PRODUCTS, TASTE, PRICE_ZONES, RECIPE_NAME_MAX, CUSTOMER_TYPES, SUPPLY } from './config.js';
import { computeTaste, recipeCost, tasteFactor, suggestName, expectedRate, priceZone, recipeInfo } from './menu.js';
import { h, img, fmt, fmtFull } from './ui.js';
import { iconURL, drawBurger, drawFries, drawDrink, drawDessert, roundRectPath } from './render.js';
import { Ease, clamp, Spring } from './anim.js';

const LINE = '#2B2D42';
const R_MIN = 0.4, R_MAX = 2.6;

export class Editor {
  constructor(game) {
    this.g = game;
    this.tab = 'karte';
    this.layers = []; this.hist = []; this.name = ''; this.nameTouched = false; this.editId = null;
    this.drop = []; // Animation je Schicht (0..1)
    this.wobble = new Spring(0, 220, 9);
    this.cv = null;
    this.open_ = false;
  }

  // ---------------------------------------------------------------------------
  // Öffnen / Schließen
  // ---------------------------------------------------------------------------
  open(side) {
    this.side = side;
    this.open_ = true;
    this.g.state.tutorial.editor = true;
    this.build();
  }
  close() { this.open_ = false; }
  refresh() { if (this.open_ && this.tab === 'karte' && !this.dragging) this.updatePricesLive(); }

  build() {
    const g = this.g;
    const tabs = h('div', { class: 'tabs', style: { padding: '8px 10px 0', background: '#fff3c9' } },
      h('button', { class: 'tab' + (this.tab === 'karte' ? ' on' : ''), onclick: () => { this.tab = 'karte'; g.audio.click(); this.build(); } }, 'Karte und Preise'),
      h('button', { class: 'tab' + (this.tab === 'neu' ? ' on' : ''), onclick: () => { this.tab = 'neu'; g.audio.click(); if (!this.layers.length) this.reset(); this.build(); } }, this.editId ? 'Burger bearbeiten' : 'Neuer Burger'));
    this.body = h('div', { class: 'side-body' });
    this.side.replaceChildren(
      h('div', { class: 'side-head', style: { background: '#2F5D3A' } }, img('burger'), h('div', null, 'Menütafel', h('div', { class: 'sub' }, g.stage.name + ' · ' + g.loc.menu.burgers.length + ' von ' + this.slots() + ' Burgerplätzen belegt')),
        h('button', { class: 'x', 'aria-label': 'Schließen', onclick: () => g.ui.closeSide() }, img('x', ''))),
      tabs, this.body);
    if (this.tab === 'karte') this.buildKarte(); else this.buildEditor();
  }
  slots() { return this.g.stage.burgerSlots || 2; }

  // ---------------------------------------------------------------------------
  // Karte: Burger auf dem Menü, Preise, Beilagen, Kombi, gespeicherte Rezepte
  // ---------------------------------------------------------------------------
  buildKarte() {
    const g = this.g, b = this.body, menu = g.loc.menu;
    b.replaceChildren();
    this.priceRows = [];
    const offers = g.offers();
    for (const id of menu.burgers) {
      const rec = g.recipe(id); if (!rec) continue;
      const o = offers.find(x => x.pid === 'b:' + id);
      const card = h('div', { class: 'card' });
      const head = h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, this.miniCanvas(rec.layers, 44),
        h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { style: { fontWeight: 700, fontSize: '16px' } }, rec.name),
          h('div', { class: 'muted' }, 'Geschmack ' + (o ? o.taste : 0) + ' · ' + rec.layers.length + ' Schichten' + (o && !o.available ? ' · ' : ''), o && !o.available ? h('b', { style: { color: '#C46F00' } }, 'Ausverkauft') : null)),
        rec.fixed ? h('span', { class: 'muted' }, 'fest') : h('button', { class: 'btn small ghost', title: 'Von der Karte nehmen', onclick: () => { menu.burgers = menu.burgers.filter(x => x !== id); g.offersCache = null; g.audio.click(); this.build(); } }, 'Entfernen'));
      card.append(head);
      if (!rec.fixed) card.append(h('div', { class: 'btns', style: { marginTop: '6px' } }, h('button', { class: 'btn small blue', onclick: () => { this.editRecipe(id); } }, 'Bearbeiten')));
      card.append(this.priceControl('b:' + id));
      b.append(card);
    }
    if (menu.burgers.length < this.slots()) {
      const free = Object.values(g.state.recipes).filter(r => !menu.burgers.includes(r.id));
      const card = h('div', { class: 'card' }, h('h3', null, img('burger'), 'Freier Burgerplatz'));
      const btns = h('div', { class: 'btns' }, h('button', { class: 'btn can', onclick: () => { this.tab = 'neu'; this.reset(); this.build(); } }, '+ Neuen Burger bauen'));
      for (const r of free) btns.append(h('button', { class: 'btn small ghost', onclick: () => { menu.burgers.push(r.id); g.offersCache = null; g.audio.build(); this.build(); } }, '+ ' + r.name));
      card.append(btns);
      b.append(card);
    } else {
      b.append(h('div', { class: 'card muted' }, 'Alle Burgerplätze sind belegt. Weitere Plätze gibt es in der nächsten Etappe.'));
    }
    // Beilagen, Getränke, Desserts
    for (const pid of Object.keys(SIDE_PRODUCTS)) {
      const sp = SIDE_PRODUCTS[pid];
      if (![...g.stations.values()].some(s => s.built && s.type === sp.station)) continue;
      const off = (menu.sidesOff || {})[pid];
      const tog = h('div', { class: 'toggle' + (off ? '' : ' on') }, h('span', { class: 't' }, 'Auf der Karte'), h('span', { class: 'sw' }));
      tog.addEventListener('click', () => { menu.sidesOff = menu.sidesOff || {}; menu.sidesOff[pid] = !menu.sidesOff[pid]; g.offersCache = null; g.audio.click(); this.build(); });
      const card = h('div', { class: 'card' }, h('h3', null, img(pid === 'pommes' ? 'fries' : pid === 'getraenk' ? 'drink' : 'dessert'), sp.name), tog);
      if (!off) card.append(this.priceControl(pid));
      b.append(card);
    }
    // Kombi-Angebot
    const sidesOk = ['pommes', 'getraenk'].every(pid => g.sideOnMenu(pid));
    if (sidesOk) {
      const combo = menu.combo;
      const tog = h('div', { class: 'toggle' + (combo.on ? ' on' : '') }, h('span', { class: 't' }, 'Kombi: Burger, Pommes und Getränk'), h('span', { class: 'sw' }));
      tog.addEventListener('click', () => { combo.on = !combo.on; g.audio.click(); this.build(); });
      const card = h('div', { class: 'card' }, h('h3', null, img('star'), 'Kombi-Angebot'), tog);
      if (combo.on) {
        const lab = h('b', null, Math.round(combo.discount * 100) + ' %');
        const rng = h('input', { type: 'range', min: '0', max: '20', step: '1', value: String(Math.round(combo.discount * 100)), style: { width: '100%' }, 'aria-label': 'Kombi-Rabatt' });
        rng.addEventListener('input', () => { combo.discount = +rng.value / 100; lab.textContent = rng.value + ' %'; });
        card.append(h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'Kombi-Rabatt ', lab, h('small', null, 'Mehr Kunden nehmen Pommes und Getränk dazu')), ), rng);
      }
      b.append(card);
    }
    // Gespeicherte Rezepte
    const rest = Object.values(g.state.recipes).filter(r => !r.fixed);
    if (rest.length) {
      const card = h('div', { class: 'card' }, h('h3', null, img('trophy'), 'Deine Rezepte'), h('div', { class: 'muted' }, 'Rezepte gelten für alle Standorte.'));
      for (const r of rest) {
        const onMenu = menu.burgers.includes(r.id);
        const t = computeTaste(r.layers).taste;
        card.append(h('div', { class: 'row' }, this.miniCanvas(r.layers, 34), h('span', { class: 'lbl' }, r.name, h('small', null, 'Geschmack ' + t + (onMenu ? ' · auf der Karte' : ''))),
          onMenu ? null : h('button', { class: 'btn small ghost', onclick: () => { if (!this.deleteRecipe(r.id)) return; this.build(); } }, 'Löschen')));
      }
      b.append(card);
    }
  }

  deleteRecipe(id) {
    const g = this.g;
    for (const l of Object.values(g.state.locs)) if (l.menu.burgers.includes(id)) { g.ui.toast('Das Rezept steht noch an einem Standort auf der Karte.', 'warn'); return false; }
    delete g.state.recipes[id];
    g.audio.click();
    return true;
  }

  // Preisregler mit Live-Vorschau
  priceControl(pid) {
    const g = this.g;
    const wrap = h('div', { style: { marginTop: '8px' } });
    if (!g.pricingUnlocked()) { wrap.append(h('div', { class: 'muted' }, 'Fester Preis')); return wrap; }
    const info = g.productInfo(pid);
    const fair = info.fair;
    const pr = g.loc.menu.prices[pid] || {};
    const cur = pr.manual ? pr.value : fair;
    const zoneLab = h('span', { class: 'pill', style: { padding: '2px 10px', fontSize: '13px', boxShadow: 'none' } });
    const priceLab = h('b', { style: { fontSize: '20px' } });
    const prev = h('div', { class: 'muted', style: { marginTop: '4px' } });
    const slider = h('input', { type: 'range', min: String(Math.max(1, Math.floor(fair * R_MIN))), max: String(Math.ceil(fair * R_MAX)), step: '1', value: String(cur), class: 'price-range', 'aria-label': 'Preis' });
    const z = PRICE_ZONES;
    const pct = r => ((r - R_MIN) / (R_MAX - R_MIN) * 100).toFixed(1) + '%';
    slider.style.background = `linear-gradient(90deg, ${z[0].color} 0 ${pct(z[0].max)}, ${z[1].color} ${pct(z[0].max)} ${pct(z[1].max)}, ${z[2].color} ${pct(z[1].max)} ${pct(z[2].max)}, ${z[3].color} ${pct(z[2].max)} 100%)`;
    const set = (v, manual = true) => {
      v = clamp(Math.round(v), 1, Math.ceil(fair * R_MAX));
      if (manual) g.loc.menu.prices[pid] = { manual: true, value: v };
      else delete g.loc.menu.prices[pid];
      g.offersCache = null;
      upd();
    };
    const upd = () => {
      const p = g.loc.menu.prices[pid];
      const price = p && p.manual ? p.value : g.productInfo(pid).fair;
      slider.value = String(price);
      const r = price / fair;
      const zone = priceZone(r);
      zoneLab.textContent = zone.name;
      zoneLab.style.background = zone.color; zoneLab.style.color = '#fff';
      priceLab.textContent = fmtFull(price);
      const mix = g.customerMix();
      const rate = expectedRate(mix, r, info.taste);
      const profit = price - info.cost;
      const perMin = 60 / g.customers.spawnInterval() * rate * profit * (pid.startsWith('b:') ? 1 / Math.max(1, g.loc.menu.burgers.length) : 0.5);
      prev.textContent = 'Kaufquote ca. ' + Math.round(rate * 100) + ' % · Gewinn je Stück ' + fmt(profit) + ' · ca. ' + fmt(Math.max(0, perMin)) + ' pro Minute' + (p && p.manual ? '' : ' · Auto');
      resetBtn.style.display = p && p.manual ? '' : 'none';
    };
    const step = d => h('button', { class: 'btn small ghost', style: { minWidth: '52px' }, onclick: () => { const p = g.loc.menu.prices[pid]; const v = p && p.manual ? p.value : g.productInfo(pid).fair; set(v + d(v)); g.audio.click(); } });
    const minus10 = step(v => -Math.max(1, Math.round(v * 0.1))); minus10.textContent = '−10 %';
    const minus1 = step(() => -1); minus1.textContent = '−1';
    const plus1 = step(() => 1); plus1.textContent = '+1';
    const plus10 = step(v => Math.max(1, Math.round(v * 0.1))); plus10.textContent = '+10 %';
    const resetBtn = h('button', { class: 'btn small', onclick: () => { set(0, false); g.audio.click(); } }, 'Fairer Preis');
    slider.addEventListener('input', () => { this.dragging = true; set(+slider.value); });
    slider.addEventListener('change', () => { this.dragging = false; });
    wrap.append(
      h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, img('coin'), priceLab, zoneLab, h('span', { class: 'muted', style: { marginLeft: 'auto' } }, 'fair ' + fmtFull(fair))),
      slider,
      h('div', { class: 'btns', style: { marginTop: '4px' } }, minus10, minus1, plus1, plus10, resetBtn),
      prev);
    upd();
    this.priceRows.push(upd);
    return wrap;
  }
  updatePricesLive() { for (const f of this.priceRows || []) f(); }

  // kleines Burgerbild als Canvas
  miniCanvas(layers, size) {
    const cv = h('canvas', { width: String(size * 2), height: String(size * 2), style: { width: size + 'px', height: size + 'px', flex: 'none' } });
    const c = cv.getContext('2d');
    c.scale(2, 2);
    const hgt = 18 + layers.reduce((s, l) => s + Math.max(2, (INGREDIENTS[l] ? INGREDIENTS[l].h : 3) * 0.75), 0);
    const sc = Math.min(size / 30, (size - 4) / hgt);
    drawBurger(c, size / 2, size - 3, layers, sc, 2);
    return cv;
  }

  // ---------------------------------------------------------------------------
  // Editor
  // ---------------------------------------------------------------------------
  reset() { this.layers = ['patty']; this.hist = []; this.drop = [1]; this.nameTouched = false; this.name = suggestName(this.layers); this.editId = null; }
  editRecipe(id) {
    const r = this.g.recipe(id);
    this.layers = r.layers.slice(); this.drop = this.layers.map(() => 1); this.hist = [];
    this.name = r.name; this.nameTouched = true; this.editId = id; this.tab = 'neu';
    this.build();
  }
  available() {
    const g = this.g;
    return (g.stage.ingredients || ['patty', 'kaese', 'salat', 'sauce']).filter(i => INGREDIENTS[i] && INGREDIENTS[i].layer !== false);
  }
  push() { this.hist.push({ layers: this.layers.slice(), name: this.name }); if (this.hist.length > 40) this.hist.shift(); }
  maxLayers() { return this.g.stage.maxLayers || 5; }
  add(ing) {
    const g = this.g;
    if (this.layers.length >= this.maxLayers()) { g.audio.error(); g.ui.toast('Maximal ' + this.maxLayers() + ' Schichten in dieser Etappe', 'warn', 'maxLayer'); return; }
    this.push();
    this.layers.push(ing); this.drop.push(0);
    this.wobble.kick(5);
    g.audio.pop(1 + this.layers.length * 0.06);
    this.changed();
  }
  remove(i) {
    if (this.layers.length <= 1 && this.layers[0] === 'patty') { this.g.audio.error(); return; }
    this.push();
    this.layers.splice(i, 1); this.drop.splice(i, 1);
    this.wobble.kick(-4);
    this.g.audio.drop(0);
    this.changed();
  }
  move(i, d) {
    const j = i + d;
    if (j < 0 || j >= this.layers.length) return;
    this.push();
    [this.layers[i], this.layers[j]] = [this.layers[j], this.layers[i]];
    [this.drop[i], this.drop[j]] = [this.drop[j], this.drop[i]];
    this.wobble.kick(3);
    this.g.audio.click();
    this.changed();
  }
  undo() {
    const s = this.hist.pop();
    if (!s) { this.g.audio.error(); return; }
    this.layers = s.layers; this.drop = this.layers.map(() => 1); this.name = s.name;
    this.wobble.kick(-3);
    this.g.audio.click();
    this.changed();
  }
  changed() {
    if (!this.nameTouched) this.name = suggestName(this.layers);
    this.renderEditorInfo();
  }

  buildEditor() {
    const g = this.g, b = this.body;
    b.replaceChildren();
    if (!this.layers.length) this.reset();
    // Vorschau
    this.cv = h('canvas', { class: 'burger-preview', width: '560', height: '360', style: { width: '100%', maxWidth: '300px', aspectRatio: '14 / 9', display: 'block', margin: '0 auto' } });
    const undo = h('button', { class: 'btn small blue', onclick: () => this.undo(), 'aria-label': 'Rückgängig' }, img('undo'), 'Rückgängig');
    b.append(h('div', { class: 'card', style: { background: 'radial-gradient(ellipse at 50% 70%, #FFF3C9, #FFE8A3)' } }, this.cv,
      h('div', { class: 'btns', style: { justifyContent: 'center' } }, undo)));
    // Zutaten-Kacheln
    const tiles = h('div', { class: 'ing-tiles' });
    for (const ing of this.available()) {
      const d = INGREDIENTS[ing];
      const t = h('button', { class: 'ing-tile', onclick: () => this.add(ing), title: d.name },
        h('span', { class: 'ing-swatch', style: { background: d.color } }), h('span', null, d.name));
      tiles.append(t);
    }
    b.append(h('div', { class: 'card' }, h('h3', null, 'Zutaten antippen'), h('div', { class: 'muted', style: { marginBottom: '6px' } }, 'Brötchen kommen automatisch dazu. Mindestens ein Patty.'), tiles));
    // Schichten
    this.layerList = h('div', { class: 'layer-list' });
    b.append(h('div', { class: 'card' }, h('h3', null, 'Schichten (oben zuerst)'), this.layerList));
    // Name
    const input = h('input', { class: 'name-input', type: 'text', maxlength: String(RECIPE_NAME_MAX), value: this.name, 'aria-label': 'Name des Burgers', style: { fontSize: '18px', padding: '8px 12px' } });
    input.addEventListener('input', () => { this.name = input.value; this.nameTouched = true; });
    input.addEventListener('keydown', e => e.stopPropagation());
    this.nameInput = input;
    b.append(h('div', { class: 'card' }, h('h3', null, 'Name'), input,
      h('div', { class: 'btns', style: { marginTop: '6px' } }, h('button', { class: 'btn small ghost', onclick: () => { this.nameTouched = false; this.name = suggestName(this.layers); input.value = this.name; g.audio.click(); } }, 'Vorschlag'))));
    // Werte
    this.infoBox = h('div', { class: 'card' });
    b.append(this.infoBox);
    this.saveBtn = h('button', { class: 'btn can', style: { width: '100%', minHeight: '54px', fontSize: '17px' }, onclick: () => this.save() });
    b.append(this.saveBtn);
    this.renderEditorInfo();
  }

  renderEditorInfo() {
    if (!this.layerList) return;
    const g = this.g;
    // Schichtenliste (oben zuerst)
    const rows = [];
    for (let i = this.layers.length - 1; i >= 0; i--) {
      const d = INGREDIENTS[this.layers[i]];
      rows.push(h('div', { class: 'layer-row' },
        h('button', { class: 'layer-chip', style: { background: d.color }, title: 'Schicht entfernen', onclick: () => this.remove(i) }, h('span', null, d.name), h('span', { class: 'layer-x' }, '×')),
        h('button', { class: 'btn small ghost', 'aria-label': 'nach oben', onclick: () => this.move(i, 1), disabled: i === this.layers.length - 1 ? true : null }, '▲'),
        h('button', { class: 'btn small ghost', 'aria-label': 'nach unten', onclick: () => this.move(i, -1), disabled: i === 0 ? true : null }, '▼')));
    }
    this.layerList.replaceChildren(...rows);
    if (this.nameInput && document.activeElement !== this.nameInput) this.nameInput.value = this.name;
    // Werte
    const { taste, hints } = computeTaste(this.layers);
    const pl = g.priceLevel();
    const cost = recipeCost(this.layers, pl);
    const time = (g.burgerStation() ? g.burgerStation().def.baseTime : 1.8) + TASTE.LAYER_TIME * this.layers.length;
    const fair = Math.max(1, Math.round(cost / 0.35 * tasteFactor(taste) * g.milestoneMul() * (g.stage.fairMul || 1)));
    // Lagerreichweite: begrenzt durch die knappste eingekaufte Zutat
    let reach = Infinity;
    const need = {};
    for (const l of ['broetchen', ...this.layers]) need[l] = (need[l] || 0) + 1;
    for (const ing in need) { if (!g.isTracked(ing)) continue; const st = g.supply.stockOf(ing).total; reach = Math.min(reach, Math.floor(st / need[ing])); }
    const valid = this.layers.some(l => INGREDIENTS[l].tags.includes('patty'));
    const bar = h('div', { class: 'bar', style: { height: '16px' } }, h('i', { style: { transform: `scaleX(${taste / 100})`, background: taste >= 70 ? '' : 'linear-gradient(180deg,#FFE680 0 45%,#FFD60A 45%)' } }));
    this.infoBox.replaceChildren(
      h('h3', null, img('star'), 'Geschmack ' + taste + ' / 100'), bar,
      h('div', { class: 'stat', style: { gridTemplateColumns: '1fr auto', marginTop: '8px' } },
        h('span', null, 'Zutatenkosten'), h('b', null, fmt(cost)),
        h('span', null, 'Zubereitungszeit'), h('b', null, time.toFixed(1).replace('.', ',') + ' s'),
        h('span', null, 'Fairer Preis'), h('b', null, fmtFull(fair)),
        h('span', null, 'Lager reicht für'), h('b', null, reach === Infinity ? 'unbegrenzt' : fmtFull(reach) + ' Burger')),
      ...hints.map(x => h('div', { class: 'hint ' + (x.good ? 'good' : 'bad') }, x.text)),
      !valid ? h('div', { class: 'hint bad' }, 'Mindestens ein Patty ist Pflicht') : null,
    );
    const menu = g.loc.menu;
    const onMenu = this.editId && menu.burgers.includes(this.editId);
    const canAdd = onMenu || menu.burgers.length < this.slots();
    this.saveBtn.textContent = this.editId ? 'Änderungen speichern' : canAdd ? 'Speichern und auf die Karte' : 'Speichern (Karte ist voll)';
    this.saveBtn.classList.toggle('poor', !valid);
    this.saveBtn.classList.toggle('can', valid);
  }

  save() {
    const g = this.g;
    if (!this.layers.some(l => INGREDIENTS[l].tags.includes('patty'))) { g.audio.error(); this.saveBtn.classList.remove('wiggle'); void this.saveBtn.offsetWidth; this.saveBtn.classList.add('wiggle'); return; }
    let name = (this.name || '').replace(/\s+/g, ' ').trim().slice(0, RECIPE_NAME_MAX) || suggestName(this.layers);
    const id = this.editId || ('r' + Date.now().toString(36));
    const isNew = !this.editId;
    g.state.recipes[id] = { id, name, layers: this.layers.slice() };
    const menu = g.loc.menu;
    if (isNew && menu.burgers.length < this.slots()) menu.burgers.push(id);
    g.offersCache = null;
    g.audio.build();
    g.screenFx.screenConfetti(g.rd.w, g.rd.h, 40, ['#FF3B30', '#FFD60A', '#34C759', '#00C7BE']);
    g.ui.toast((isNew ? 'Neuer Burger: ' : 'Gespeichert: ') + name, 'good');
    g.checkAchievements();
    g.save();
    this.tab = 'karte'; this.editId = null; this.layers = []; this.hist = [];
    this.build();
  }

  // ---------------------------------------------------------------------------
  // 2,5D-Vorschau: Schichten fallen mit Overshoot, Stapel wackelt nach
  // ---------------------------------------------------------------------------
  update(dt) {
    if (!this.open_ || this.tab !== 'neu' || !this.cv || !this.cv.isConnected) return;
    for (let i = 0; i < this.drop.length; i++) if (this.drop[i] < 1) this.drop[i] = Math.min(1, this.drop[i] + dt / 0.42);
    this.wobble.target = 0; this.wobble.update(dt);
    this.t = (this.t || 0) + dt;
    this.draw();
  }
  draw() {
    const cv = this.cv, c = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    const s = Math.min(2.2, 2.4 * 5 / Math.max(5, this.layers.length + 2));
    c.translate(W / 2, H - 40);
    c.scale(s, s);
    // Teller / Schatten
    c.fillStyle = 'rgba(43,45,66,0.15)'; c.beginPath(); c.ellipse(0, 6, 70, 16, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.strokeStyle = LINE; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 0, 64, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    const wob = this.wobble.value;
    let y = -4;
    const RX = 44, RY = 12;
    // unteres Brötchen
    y = cyl(c, 0, y, RX, RY, 12, '#D8913F', 0);
    for (let i = 0; i < this.layers.length; i++) {
      const ing = this.layers[i], d = INGREDIENTS[ing];
      const hgt = Math.max(4, d.h * 1.35);
      const p = this.drop[i];
      const fall = p < 1 ? (1 - Ease.outBack(p, 2.2)) * 120 : 0;
      const shear = wob * 0.012 * (i + 1);
      c.save();
      c.translate(shear * 40, -fall);
      if (ing === 'salat') y = lettuce(c, 0, y, RX + 6, RY + 2, hgt, d.color);
      else if (ing === 'kaese' || ing === 'ziegenkaese') y = cheese(c, 0, y, RX + 4, RY, hgt, d.color);
      else if (d.tags.includes('sauce')) y = sauce(c, 0, y, RX - 2, RY, hgt, d.color);
      else if (ing === 'tomate') y = slices(c, 0, y, RX, RY, hgt, d.color);
      else y = cyl(c, 0, y, RX, RY, hgt, d.color, d.tags.includes('patty') ? 1 : 0);
      c.restore();
      if (fall > 0) y -= 0;
    }
    // oberes Brötchen (Kuppel)
    c.save();
    c.translate(wob * 0.012 * (this.layers.length + 1) * 40, 0);
    dome(c, 0, y, RX + 2, RY + 2);
    c.restore();
  }
}

// --- Zeichen-Hilfen für die 2,5D-Vorschau -----------------------------------
function shadeCol(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const m = t < 0 ? 0 : 255, k = Math.abs(t);
  r = Math.round(r + (m - r) * k); g = Math.round(g + (m - g) * k); b = Math.round(b + (m - b) * k);
  return `rgb(${r},${g},${b})`;
}
function cyl(c, x, y, rx, ry, hgt, col, patty) {
  c.lineWidth = 3; c.strokeStyle = LINE; c.lineJoin = 'round';
  c.fillStyle = shadeCol(col, -0.22);
  c.beginPath(); c.moveTo(x - rx, y); c.lineTo(x - rx, y - hgt); c.ellipse(x, y - hgt, rx, ry, 0, Math.PI, 0, true); c.lineTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI, false); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = shadeCol(col, 0.18);
  c.beginPath(); c.ellipse(x, y - hgt, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  if (patty) {
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x + i * 12 - 6, y - hgt - 3 + (i % 2) * 3); c.lineTo(x + i * 12 + 4, y - hgt - 3 + (i % 2) * 3); c.stroke(); }
  }
  return y - hgt;
}
function lettuce(c, x, y, rx, ry, hgt, col) {
  c.lineWidth = 3; c.strokeStyle = LINE; c.lineJoin = 'round';
  c.fillStyle = col;
  c.beginPath();
  const n = 16;
  for (let i = 0; i <= n; i++) {
    const a = i / n * Math.PI * 2;
    const r = 1 + (i % 2 ? 0.1 : -0.02);
    const px = x + Math.cos(a) * rx * r, py = y - hgt * 0.5 + Math.sin(a) * ry * r + (i % 2 ? 4 : 0);
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = shadeCol(col, 0.25); c.beginPath(); c.ellipse(x, y - hgt * 0.7, rx * 0.8, ry * 0.7, 0, 0, Math.PI * 2); c.fill();
  return y - hgt * 0.7;
}
function cheese(c, x, y, rx, ry, hgt, col) {
  c.lineWidth = 3; c.strokeStyle = LINE; c.lineJoin = 'round';
  c.fillStyle = col;
  c.beginPath(); c.moveTo(x - rx, y - hgt); c.lineTo(x, y - hgt - ry * 1.1); c.lineTo(x + rx, y - hgt); c.lineTo(x + rx * 0.7, y + ry * 0.4); c.lineTo(x + rx * 0.2, y + ry * 0.2); c.lineTo(x, y + ry * 1.2); c.lineTo(x - rx * 0.25, y + ry * 0.3); c.lineTo(x - rx * 0.8, y + ry * 0.5); c.closePath(); c.fill(); c.stroke();
  return y - hgt * 0.9;
}
function sauce(c, x, y, rx, ry, hgt, col) {
  c.lineWidth = 3; c.strokeStyle = LINE; c.lineJoin = 'round';
  c.fillStyle = col;
  c.beginPath(); c.ellipse(x, y - hgt * 0.5, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  for (const [dx, len] of [[-24, 9], [-6, 6], [16, 11]]) { c.beginPath(); c.moveTo(x + dx - 4, y + 2); c.quadraticCurveTo(x + dx, y + len + 6, x + dx + 4, y + 2); c.closePath(); c.fill(); c.stroke(); }
  return y - hgt * 0.8;
}
function slices(c, x, y, rx, ry, hgt, col) {
  for (const dx of [-26, 0, 26]) cyl(c, x + dx, y, 16, 6, hgt, col, 0);
  return y - hgt;
}
function dome(c, x, y, rx, ry) {
  c.lineWidth = 3; c.strokeStyle = LINE; c.lineJoin = 'round';
  c.fillStyle = '#E8A54B';
  c.beginPath(); c.moveTo(x - rx, y); c.bezierCurveTo(x - rx, y - 58, x + rx, y - 58, x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI, false); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(x - 14, y - 30, 12, 5, -0.4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFF3D6';
  for (const [sx, sy] of [[-20, -18], [-6, -30], [10, -24], [22, -14], [0, -14], [-26, -8]]) { c.beginPath(); c.ellipse(x + sx, y + sy, 3, 1.8, 0.4, 0, Math.PI * 2); c.fill(); }
}
export { recipeInfo, CUSTOMER_TYPES, SUPPLY, iconURL, drawFries, drawDrink, drawDessert, roundRectPath };

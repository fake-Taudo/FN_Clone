// =============================================================================
// ui.js – DOM-Oberfläche: Startbildschirm, Namenseingabe, HUD (Geld mit
// Hochzählen), Ziel-Balken, Toasts, Banner, Seitenpanel (Einkauf, Editor),
// Ausbau-Menü, Einstellungen, Erfolge, Joystick, Debug-Overlay.
// Benutzertexte (Name, Rezeptnamen) werden nur per textContent gesetzt.
// =============================================================================
import { PALETTE, ANIM, NAME_MAX, DEFAULT_NAME, NAME_SUGGESTIONS, PLAYER, STATION_UPGRADES, WORKER_UPGRADES, INGREDIENTS, SUPPLY, DEBUG_ENABLED, CUSTOMER_TYPES } from './config.js';
import { iconURL } from './render.js';
import { Ease, clamp, Spring, pick } from './anim.js';
import { STATION_TYPES } from './stations.js';

// ---------------------------------------------------------------------------
// Zahlenformat (deutsch): 12.300 ausgeschrieben, ab 100.000 abgekürzt (1,2K, 3,4M, 5,6B)
// ---------------------------------------------------------------------------
const NF = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const NF1 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function fmtFull(n) { return NF.format(Math.floor(n + 1e-6)); }
export function fmt(n) {
  n = Math.floor(n + 1e-6);
  const a = Math.abs(n);
  if (a < 100000) return NF.format(n);
  const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [v, u] of units) if (a >= v) return NF1.format(Math.floor(n / v * 10) / 10) + u;
  return NF.format(n);
}

// Kleiner DOM-Helfer: Strings werden immer als Text eingefügt
export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'style') Object.assign(e.style, v);
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'text') e.textContent = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return e;
}
export const img = (name, cls = 'ico') => h('img', { class: cls, src: iconURL(name, 32), alt: '' });

// ---------------------------------------------------------------------------
// Erfolge
// ---------------------------------------------------------------------------
export const ACHIEVEMENTS = [
  { id: 'ersterBurger', name: 'Erster Burger', desc: 'Den ersten Burger verkauft', test: g => g.state.counters.burgers >= 1, icon: 'burger' },
  { id: 'hundert', name: 'Hundert Gäste', desc: '100 Kunden bedient', test: g => g.state.counters.customers >= 100, icon: 'person' },
  { id: 'eigenerBurger', name: 'Erster eigener Burger', desc: 'Einen eigenen Burger entworfen', test: g => Object.keys(g.state.recipes).length > 1, icon: 'burger' },
  { id: 'gourmet', name: 'Gourmet', desc: 'Einen Burger mit Geschmack 90 oder mehr gebaut', test: g => g.bestTaste && g.bestTaste() >= 90, icon: 'star' },
  { id: 'bestseller', name: 'Bestseller', desc: 'Von einem Burger 100 Stück verkauft', test: g => Object.values(g.state.locs).some(l => Object.entries(l.stats || {}).some(([k, s]) => k.startsWith('b:') && s.sold >= 100)), icon: 'crown' },
  { id: 'wucherer', name: 'Der Wucherer', desc: 'Einen Burger zu einem Wucherpreis an einen Gönner verkauft', test: () => false, icon: 'coin' },
  { id: 'tausend', name: 'Tausender', desc: '1.000 Münzen verdient', test: g => g.state.totalEarned >= 1000, icon: 'coin' },
  { id: 'eigeneBude', name: 'Eigene Bude', desc: 'Die eigene Burgerbude gekauft', test: g => !!g.state.locs.bude, icon: 'star' },
  { id: 'driveIn', name: 'Erster Drive-in-Kunde', desc: 'Einen Kunden im Auto bedient', test: g => (g.state.counters.driveIn || 0) >= 1, icon: 'truck' },
  { id: 'million', name: 'Erste Million', desc: '1.000.000 Münzen verdient', test: g => g.state.totalEarned >= 1e6, icon: 'trophy' },
  { id: 'kette', name: 'Kette', desc: 'Die erste Filiale eröffnet', test: g => g.state.branchesOpen.length >= 1, icon: 'map' },
  { id: 'alleFilialen', name: 'Alle Filialen eröffnet', desc: 'Alle acht Filialen eröffnet', test: g => g.state.branchesOpen.length >= 8, icon: 'map' },
  { id: 'flagship', name: 'Flagship', desc: 'Das Burger-Hochhaus eröffnet', test: g => !!g.state.locs.flagship, icon: 'trophy' },
];

export class UI {
  constructor(game) {
    this.g = game;
    const $ = id => document.getElementById(id);
    this.el = {
      hud: $('hud'), money: $('money'), moneyVal: $('moneyVal'), moneyIco: $('moneyIco'), rep: $('rep'),
      goalText: $('goalText'), goalBar: $('goalBar'), goalIco: $('goalIco'),
      levelText: $('levelText'), levelBar: $('levelBar'), levelIco: $('levelIco'), hudEl: $('hud'), btnUpgrade: $('btnUpgrade'), btnMenu: $('btnMenu'),
      toasts: $('toasts'), banner: $('banner'), side: $('side'), modalWrap: $('modalWrap'), modal: $('modal'),
      joy: $('joy'), joyKnob: $('joyKnob'), start: $('start'), startBar: $('startBar'), startTap: $('startTap'), startLogo: $('startLogo'),
      debug: $('debug'), debugTap: $('debugTap'), eventBadge: $('eventBadge'), fade: $('fade'),
    };
    this.fmt = fmt; this.fmtFull = fmtFull;
    this.shown = 0; this.from = 0; this.to = 0; this.countT = 1;
    this.pulse = new Spring(1, 300, 14);
    this.goalT = 0; this.sideT = 0;
    this.toastKeys = {};
    this.side = null; this.modalKind = null;
    this.joy = { active: false, x: 0, y: 0 };
    this.debugOn = false;
    this.goalP = 0;
    this.repCache = '';
    this.initStatic();
    this.initJoystick();
  }

  applyPalette() {
    const map = { boden: '--boden', bodenInnen: '--boden-innen', asphalt: '--asphalt', rot: '--rot', gelb: '--gelb', orange: '--orange', tuerkis: '--tuerkis', blau: '--blau', lila: '--lila', gruen: '--gruen', braunPatty: '--braun-patty', weiss: '--weiss', uiDunkel: '--ui-dunkel', grau: '--grau', creme: '--creme' };
    for (const k in map) document.documentElement.style.setProperty(map[k], PALETTE[k]);
  }

  initStatic() {
    const e = this.el;
    e.moneyIco.src = iconURL('coin', 32);
    e.goalIco.src = iconURL('star', 32);
    e.levelIco.src = iconURL('star', 32);
    this.measureSafe();
    window.addEventListener('resize', () => this.measureSafe());
    e.btnUpgrade.append(img('wrench', ''));
    e.btnMenu.append(img('menu', ''));
    // Weltkarten-Knopf (ab Expansion sichtbar)
    this.el.btnMap = h('button', { class: 'round hidden', 'aria-label': 'Weltkarte', onclick: () => { this.g.audio.click(); this.g.openWorldMap(); } }, img('map', ''));
    e.btnUpgrade.parentNode.insertBefore(this.el.btnMap, e.btnUpgrade);
    this.el.passive = h('div', { class: 'passive-pop' });
    e.money.parentNode.append(this.el.passive);
    e.startLogo.src = iconURL('burger', 96);
    e.btnUpgrade.addEventListener('click', () => { this.g.audio.click(); this.openUpgrades(); });
    e.btnMenu.addEventListener('click', () => { this.g.audio.click(); this.openMenu(); });
    e.modalWrap.addEventListener('pointerdown', ev => { if (ev.target === e.modalWrap && !this.modalLocked) this.closeModal(); });
    // Dreifach-Tipp oben rechts: Debug
    let taps = [];
    e.debugTap.addEventListener('pointerdown', () => {
      const t = performance.now(); taps = taps.filter(x => t - x < 600); taps.push(t);
      if (taps.length >= 3) { taps = []; this.toggleDebug(); }
    });
  }

  // -------------------------------------------------------------------------
  // Joystick (Pointer Events, nur auf Touch-Geräten sichtbar)
  // -------------------------------------------------------------------------
  initJoystick() {
    const e = this.el;
    const R = 52;
    let id = null, cx = 0, cy = 0;
    const isTouchUI = () => matchMedia('(pointer: coarse)').matches || this.touchSeen;
    const canvas = this.g.canvas;
    const base = () => { const r = e.joy.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const setKnob = (dx, dy) => { e.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`; };
    const down = ev => {
      if (ev.pointerType === 'mouse') return;
      this.touchSeen = true;
      e.joy.classList.add('show');
      if (id !== null) return;
      // Joystick nur in der linken Bildschirmhälfte, dort wo der Daumen aufsetzt
      if (ev.clientX > window.innerWidth / 2) return;
      // Joystick überall in der linken unteren Bildschirmhälfte, sonst auch rechts wenn kein Panel
      id = ev.pointerId;
      const b = base();
      const nearBase = false;
      cx = nearBase ? b.x : ev.clientX; cy = nearBase ? b.y : ev.clientY;
      e.joy.style.transform = nearBase ? '' : `translate(${ev.clientX - b.x}px, ${ev.clientY - b.y}px)`;
      e.joy.classList.add('active');
      this.joy.active = true;
      move(ev);
    };
    const move = ev => {
      if (ev.pointerId !== id) return;
      let dx = ev.clientX - cx, dy = ev.clientY - cy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx = dx / d * R; dy = dy / d * R; }
      setKnob(dx, dy);
      const m = Math.min(1, d / R);
      const dz = PLAYER.JOY_DEADZONE;
      const mag = m < dz ? 0 : (m - dz) / (1 - dz);
      this.joy.x = d > 0 ? dx / Math.max(1, Math.hypot(dx, dy)) * mag : 0;
      this.joy.y = d > 0 ? dy / Math.max(1, Math.hypot(dx, dy)) * mag : 0;
    };
    const up = ev => {
      if (ev.pointerId !== id) return;
      id = null; this.joy.active = false; this.joy.x = this.joy.y = 0;
      setKnob(0, 0);
      e.joy.style.transform = '';
      e.joy.classList.remove('active');
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    if (isTouchUI()) e.joy.classList.add('show');
  }

  // -------------------------------------------------------------------------
  // Startbildschirm und Name
  // -------------------------------------------------------------------------
  setLoading(p) { this.el.startBar.style.transform = `scaleX(${clamp(p, 0, 1)})`; if (p >= 1) this.el.startTap.classList.add('ready'); }
  showStart(cb) {
    const e = this.el;
    const go = ev => {
      if (ev && ev.target && ev.target.closest && ev.target.closest('a')) return;
      window.removeEventListener('pointerdown', go);
      window.removeEventListener('keydown', go);
      e.start.classList.add('gone');
      e.hud.classList.remove('hidden');
      this.setMoney(this.g.state.money, true);
      setTimeout(() => { e.start.style.display = 'none'; }, 400);
      // Ton nur bei Gesten starten, die der Browser dafür erlaubt (Taste, Maus);
      // bei Touch übernimmt das touchend weiter unten
      cb(ev && (ev.type === 'keydown' || ev.pointerType === 'mouse'));
    };
    window.addEventListener('pointerdown', go);
    window.addEventListener('keydown', go);
    // Ton erst bei einer vollständigen Geste freischalten (iOS braucht touchend/click)
    const unlock = () => { this.g.audio.unlock(); window.removeEventListener('touchend', unlock); window.removeEventListener('click', unlock); };
    window.addEventListener('touchend', unlock, { passive: true });
    window.addEventListener('click', unlock);
  }
  askName(current, cb) {
    const def = current || pick(NAME_SUGGESTIONS);
    const input = h('input', { class: 'name-input', type: 'text', maxlength: String(NAME_MAX), value: def, 'aria-label': 'Name des Restaurants', autocomplete: 'off', spellcheck: 'false' });
    const counter = h('div', { class: 'muted', style: { textAlign: 'right', marginTop: '4px' } });
    const upd = () => { counter.textContent = input.value.length + ' / ' + NAME_MAX; };
    input.addEventListener('input', upd); upd();
    const finish = () => {
      let v = input.value.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
      if (!v) v = DEFAULT_NAME;
      this.modalLocked = false;
      this.closeModal();
      this.g.audio.build();
      cb(v);
    };
    input.addEventListener('keydown', ev => { if (ev.key === 'Enter') finish(); ev.stopPropagation(); });
    this.openModal(current ? 'Umbenennen' : 'Wie heißt dein Laden?', 'star', body => {
      body.append(
        h('div', { class: 'card' },
          h('p', { style: { margin: '0 0 8px', fontWeight: 600 } }, 'Der Name steht groß auf deinem Schild. Maximal ' + NAME_MAX + ' Zeichen.'),
          input, counter,
          h('div', { class: 'btns', style: { marginTop: '10px' } },
            h('button', { class: 'btn ghost', onclick: () => { input.value = pick(NAME_SUGGESTIONS); upd(); this.g.audio.click(); } }, 'Vorschlag'),
            h('button', { class: 'btn', style: { flex: 1 }, onclick: finish }, current ? 'Speichern' : "Los geht's!"),
          ),
        ),
      );
    }, { locked: !current, noClose: !current });
    setTimeout(() => { input.focus(); input.select(); }, 260);
  }

  // -------------------------------------------------------------------------
  // HUD
  // -------------------------------------------------------------------------
  setMoney(v, instant) {
    if (instant) { this.shown = this.from = this.to = v; this.countT = 1; this.el.moneyVal.textContent = fmt(v); return; }
    this.from = this.shown; this.to = v; this.countT = 0;
  }
  moneyPulse() { this.pulse.kick(4); }
  passivePulse(amt) {
    this.pulse.kick(2);
    const e = this.el.passive;
    if (!e) return;
    e.textContent = '+' + fmt(amt) + ' passiv';
    e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop');
  }
  moneyTarget() {
    const r = this.el.moneyIco.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  update(dt) {
    const e = this.el, g = this.g;
    // Geld zählt mit Easing hoch
    if (this.countT < 1) {
      this.countT = Math.min(1, this.countT + dt / ANIM.moneyCount);
      this.shown = this.from + (this.to - this.from) * Ease.outCubic(this.countT);
      e.moneyVal.textContent = fmt(this.shown);
    }
    this.pulse.target = 1; this.pulse.update(dt);
    if (g.editor) g.editor.update(dt);
    e.money.style.transform = `scale(${this.pulse.value.toFixed(3)})`;
    this.goalT -= dt;
    if (this.goalT <= 0) { this.goalT = 0.2; this.updateGoal(); this.updateRep(); }
    // Ziel-Balken weich füllen
    this.goalShown = (this.goalShown || 0) + ((this.goalP || 0) - (this.goalShown || 0)) * (1 - Math.exp(-dt / 0.12));
    e.goalBar.style.transform = `scaleX(${clamp(this.goalShown, 0, 1).toFixed(4)})`;
    this.levelShown = (this.levelShown || 0) + ((this.levelP || 0) - (this.levelShown || 0)) * (1 - Math.exp(-dt / 0.15));
    e.levelBar.style.transform = `scaleX(${clamp(this.levelShown, 0, 1).toFixed(4)})`;
    // Event-Hinweis
    const ev = g.event;
    if (ev) { e.eventBadge.textContent = ev.name + ' · ' + Math.ceil(ev.t) + ' s'; e.eventBadge.classList.add('on'); } else e.eventBadge.classList.remove('on');
    // Seitenpanel aktualisieren
    if (this.side) { this.sideT -= dt; if (this.sideT <= 0) { this.sideT = 0.4; this.refreshSide(); } }
    if (this.debugOn) {
      e.debug.textContent = `FPS ${g.fps.toFixed(0)}  Frame ${g.frameMs.toFixed(1)} ms\nKunden ${g.customers.list.length}  Partikel ${g.fx.pool.count()}\nQualität ${g.rd.quality}  Zoom ${g.rd.zoom.toFixed(2)}\nZeit ${Math.floor(g.state.playTime)} s`;
    }
    // Ausbau-Knopf leuchtet, wenn ein Upgrade bezahlbar ist
    if ((this.attnT = (this.attnT || 0) - dt) <= 0) {
      this.attnT = 0.5;
      e.btnUpgrade.classList.toggle('attn', g.anyUpgradeAffordable && g.anyUpgradeAffordable());
      if (this.el.btnMap) this.el.btnMap.classList.toggle('hidden', !(g.empire && g.empire.expansionUnlocked()));
    }
  }
  // Sichere Bildfläche (Notch, Home-Indikator) und Unterkante des HUD messen
  measureSafe() {
    const probe = h('div', { style: { position: 'fixed', left: '0', top: '0', visibility: 'hidden', paddingTop: 'env(safe-area-inset-top)', paddingRight: 'env(safe-area-inset-right)', paddingBottom: 'env(safe-area-inset-bottom)', paddingLeft: 'env(safe-area-inset-left)' } });
    document.body.append(probe);
    const cs = getComputedStyle(probe);
    this.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
    probe.remove();
  }
  updateLevel() {
    const g = this.g, st = g.stage;
    const short = st.short || (st.branch ? 'Filiale' : st.name);
    const nx = g.nextStageInfo ? g.nextStageInfo() : null;
    let p = g.loc.level / st.maxLevel;
    if (nx && nx.ready) p = nx.p;
    this.el.levelText.textContent = short + ' · Level ' + g.loc.level + ' von ' + st.maxLevel;
    this.levelP = p;
    const r = this.el.hudEl.getBoundingClientRect();
    this.hudBottom = r.bottom + 4;
    // Toasts immer unter das HUD
    const tb = Math.round(r.bottom + 10);
    if (tb !== this.toastTop) { this.toastTop = tb; this.el.toasts.style.top = tb + 'px'; this.el.eventBadge.style.top = (tb - 4) + 'px'; }
  }
  updateGoal() {
    this.updateLevel();
    const g = this.g;
    const goal = g.currentGoal ? g.currentGoal() : null;
    if (!goal) { this.el.goalText.textContent = ''; this.goalP = 0; return; }
    this.el.goalText.textContent = goal.text;
    if (goal.icon && this.goalIcoName !== goal.icon) { this.goalIcoName = goal.icon; this.el.goalIco.src = iconURL(goal.icon, 32); }
    this.goalP = goal.p;
  }
  updateRep() {
    const rep = this.g.loc.reputation;
    const key = rep.toFixed(1) + '|' + (this.g.state.stars || 0);
    if (key === this.repCache) return;
    this.repCache = key;
    const kids = [];
    for (let i = 0; i < 5; i++) kids.push(h('img', { src: iconURL(rep >= i + 0.5 ? 'heart' : 'heartEmpty', 32), alt: '' }));
    if (this.g.state.stars) kids.push(h('span', { class: 'stars' }, h('img', { src: iconURL('star', 32), alt: '' }), String(this.g.state.stars)));
    this.el.rep.replaceChildren(...kids);
    this.el.rep.title = 'Ruf: ' + rep.toFixed(1).replace('.', ',') + ' von 5 Herzen';
  }

  // -------------------------------------------------------------------------
  // Toasts und Banner
  // -------------------------------------------------------------------------
  toast(text, type = 'info', key, dur = 2.6) {
    const now = performance.now();
    if (key) { if (this.toastKeys[key] && now - this.toastKeys[key] < 8000) return; this.toastKeys[key] = now; }
    const t = h('div', { class: 'toast ' + type }, text);
    this.el.toasts.append(t);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 180); }, dur * 1000);
  }
  banner(title, sub, opts = {}) {
    const b = this.el.banner;
    b.querySelector('.banner-title').textContent = title;
    b.querySelector('.banner-title').classList.toggle('banner-name', !!opts.name);
    const s = b.querySelector('.banner-sub');
    s.textContent = sub || ''; s.style.display = sub ? '' : 'none';
    b.classList.remove('in', 'out');
    void b.offsetWidth;
    b.classList.add('in');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => { b.classList.remove('in'); b.classList.add('out'); }, (opts.dur || 2.4) * 1000);
  }

  // -------------------------------------------------------------------------
  // Zonen öffnen Menüs automatisch (Einkaufs-PC, Menütafel)
  // -------------------------------------------------------------------------
  onZone(zoneId) {
    if (zoneId === 'pc') this.openSide('pc');
    else if (zoneId === 'board') this.openSide('board');
    else if (this.side) this.closeSide();
  }
  openSide(kind) {
    if (this.side === kind) return;
    this.side = kind;
    this.sideT = 0;
    this.buildSide(true);
    this.el.side.classList.add('open');
    document.body.classList.add('side-open');
    this.g.audio.whoosh();
  }
  closeSide() {
    if (!this.side) return;
    if (this.el.side.contains(document.activeElement)) document.activeElement.blur();
    if (this.side === 'board' && this.g.editor) this.g.editor.close();
    this.side = null;
    this.el.side.classList.remove('open');
    document.body.classList.remove('side-open');
  }
  buildSide(full) {
    const kind = this.side;
    if (kind === 'pc') this.buildPurchase(full);
    else if (kind === 'board' && this.g.editor) { if (full) this.g.editor.open(this.el.side); }
  }
  refreshSide() {
    if (this.side === 'pc') this.buildPurchase(false);
    else if (this.side === 'board' && this.g.editor) this.g.editor.refresh();
  }

  // Einkaufsmenü am PC
  buildPurchase(full) {
    const g = this.g, sup = g.supply;
    const side = this.el.side;
    if (full || !this.pcBody) {
      const supp = sup.supplier();
      this.pcBody = h('div', { class: 'side-body' });
      side.replaceChildren(
        h('div', { class: 'side-head' }, img('pc'), h('div', null, 'Einkauf', h('div', { class: 'sub' }, supp.name + ' · Lieferzeit ca. ' + Math.round(sup.deliveryTime()) + ' s')),
          h('button', { class: 'x', 'aria-label': 'Schließen', onclick: () => this.closeSide() }, img('x', ''))),
        this.pcBody,
      );
      this.pcRows = null;
    }
    const body = this.pcBody;
    const ings = sup.panelIngredients();
    // Lieferungen
    const pend = sup.pending();
    const parts = [];
    const cap = sup.cap(), used = sup.used();
    parts.push(h('div', { class: 'card' },
      h('div', { class: 'deliv' }, img('box'), 'Lager ' + fmtFull(used) + ' / ' + fmtFull(cap), h('div', { class: 'bar' }, h('i', { style: { transform: `scaleX(${clamp(used / cap, 0, 1)})` } }))),
      ...pend.map(d => h('div', { class: 'deliv', style: { marginTop: '6px' } }, img('truck'), d.label, h('div', { class: 'bar' }, h('i', { style: { transform: `scaleX(${clamp(d.p, 0, 1)})` } })), d.eta > 0 ? Math.ceil(d.eta) + ' s' : 'da')),
      sup.zoneCount() > 0 ? h('div', { class: 'muted', style: { marginTop: '6px' } }, sup.zoneCount() + ' Kisten warten in der Lieferzone') : null,
    ));
    if (!ings.length) parts.push(h('div', { class: 'card' }, 'Noch keine Zutaten zum Einkaufen.'));
    for (const ing of ings) {
      const d = INGREDIENTS[ing];
      const st = sup.stockOf(ing);
      const use = sup.usagePerMin(ing);
      const low = sup.isLow(ing);
      const pk = h('div', { class: 'pkg' });
      for (const size of SUPPLY.PACKAGES) {
        const price = sup.priceFor(ing, size);
        const allowed = size <= sup.maxPackage();
        const can = allowed && g.state.money >= price;
        const b = h('button', { class: 'btn small ' + (!allowed ? 'locked' : can ? '' : 'poor') },
          allowed ? h('span', null, size + ' Stück') : img('lock'),
          h('small', null, allowed ? fmt(price) + ' Münzen' : 'größerer Lieferant'));
        b.addEventListener('click', () => {
          if (!allowed) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); g.audio.error(); return; }
          if (sup.order(ing, size)) { g.audio.click(); this.toast(size + ' ' + d.name + ' bestellt', 'good'); this.buildPurchase(false); }
          else { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); g.audio.error(); }
        });
        pk.append(b);
      }
      const auto = sup.autoUnlocked() ? this.autoRow(ing) : null;
      parts.push(h('div', { class: 'card' },
        h('div', { class: 'ing' }, h('div', { class: 'dot', style: { background: d.color } }),
          h('div', null, h('div', { class: 'name' }, d.name),
            h('div', { class: 'info' }, 'Bestand ' + fmtFull(st.total) + ' (Lager ' + fmtFull(st.storage) + ') · Verbrauch ' + use.toFixed(1).replace('.', ',') + ' pro Minute'),
            low ? h('div', { class: 'info warn' }, 'Wird bald knapp, rechtzeitig nachbestellen!') : null)),
        pk, auto));
    }
    body.replaceChildren(...parts);
  }
  autoRow(ing) {
    const g = this.g, sup = g.supply;
    const v = sup.autoMin(ing);
    const lab = h('span', { class: 'lbl' }, 'Auto-Nachbestellung ab ', h('b', null, v ? String(v) : 'aus'));
    const minus = h('button', { class: 'btn small ghost', onclick: () => { sup.setAutoMin(ing, Math.max(0, v - 10)); this.buildPurchase(false); } }, '−');
    const plus = h('button', { class: 'btn small ghost', onclick: () => { sup.setAutoMin(ing, v + 10); this.buildPurchase(false); } }, '+');
    return h('div', { class: 'row' }, lab, minus, plus);
  }

  // -------------------------------------------------------------------------
  // Modale Fenster
  // -------------------------------------------------------------------------
  openModal(title, icon, build, opts = {}) {
    const m = this.el.modal;
    this.modalKind = opts.kind || title;
    this.modalLocked = !!opts.locked;
    const head = h('div', { class: 'modal-head' }, img(icon), h('span', null, title),
      opts.noClose ? null : h('button', { class: 'x', 'aria-label': 'Schließen', onclick: () => this.closeModal() }, img('x', '')));
    const body = h('div', { class: 'modal-body' });
    const kids = [head];
    if (opts.tabs) kids.push(opts.tabs);
    kids.push(body);
    m.replaceChildren(...kids);
    build(body);
    this.el.modalWrap.classList.add('open');
    this.g.audio.whoosh();
    this.modalBody = body;
  }
  closeModal() {
    // Fokus aus versteckten Eingabefeldern nehmen, sonst schlucken sie die Tasten
    if (this.el.modal.contains(document.activeElement)) document.activeElement.blur();
    this.el.modalWrap.classList.remove('open'); this.modalKind = null; this.modalLocked = false;
  }
  closeAll() { if (!this.modalLocked) this.closeModal(); this.closeSide(); if (this.g.worldmap && this.g.worldmap.isOpen()) this.g.worldmap.close(); }

  // Ausbau-Menü: Stationen, Team, Du, Standort
  openUpgrades(tab = this.lastTab || 'stationen') {
    this.lastTab = tab;
    const tabs = h('div', { class: 'tabs' });
    const defs = [['stationen', 'Stationen'], ['team', 'Team'], ['du', 'Du'], ['standort', 'Standort']];
    for (const [id, name] of defs) tabs.append(h('button', { class: 'tab' + (id === tab ? ' on' : ''), onclick: () => { this.g.audio.click(); this.openUpgrades(id); } }, name));
    this.openModal('Ausbau', 'wrench', body => this.fillUpgrades(body, tab), { tabs, kind: 'upgrades' });
  }
  fillUpgrades(body, tab) {
    const g = this.g;
    body.replaceChildren();
    const upRow = (label, lvl, max, cost, onBuy, desc) => {
      const pips = h('span', { class: 'pips' }); for (let i = 0; i < max; i++) pips.append(h('i', { class: i < lvl ? 'on' : '' }));
      const maxed = lvl >= max;
      const can = !maxed && g.state.money >= cost;
      const b = h('button', { class: 'btn small ' + (maxed ? 'max' : can ? 'can' : 'poor') }, maxed ? 'Max' : [img('coin'), fmt(cost)]);
      b.addEventListener('click', () => {
        if (maxed) return;
        if (!onBuy()) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); g.audio.error(); return; }
        g.audio.build();
        this.fillUpgrades(body, tab);
      });
      return h('div', { class: 'row' }, h('div', { class: 'lbl' }, label, pips, desc ? h('small', null, desc) : null), b);
    };
    if (tab === 'stationen') {
      let any = false;
      for (const s of g.stations.values()) {
        if (!s.built || s.def.deco || ['pc', 'board', 'delivery'].includes(s.type)) continue;
        any = true;
        const u = g.stationUpgrades(s.id);
        const card = h('div', { class: 'card' }, h('h3', null, img(stationIcon(s.type)), s.place.label || s.def.name));
        const stats = s.type === 'storage' ? ['kapazitaet'] : ['tempo', 'kapazitaet', 'gewinn'];
        for (const stat of stats) {
          const info = STATION_UPGRADES[stat];
          const desc = stat === 'tempo' ? 'Schneller produzieren' : stat === 'kapazitaet' ? (s.type === 'storage' ? 'Mehr Platz im Lager' : 'Mehr Ablage und Vorrat') : 'Höherer fairer Preis';
          card.append(upRow(info.name, u[stat] || 0, info.max, g.stationUpgradeCost(s, stat), () => g.buyStationUpgrade(s, stat), desc));
        }
        body.append(card);
      }
      for (const c of g.world.counters) {
        const key = 'counter:' + c.id;
        const u = g.stationUpgrades(key);
        const card = h('div', { class: 'card' }, h('h3', null, img('coin'), c.place.label || 'Ausgabefenster'));
        card.append(upRow('Ablage', u.kapazitaet || 0, STATION_UPGRADES.kapazitaet.max, g.counterUpgradeCost(c), () => g.buyCounterUpgrade(c), 'Mehr Platz für fertige Produkte'));
        body.append(card);
      }
      if (!any) body.append(h('div', { class: 'card' }, 'Noch keine Stationen.'));
    } else if (tab === 'team') {
      const ws = g.workers.list;
      if (!ws.length) body.append(h('div', { class: 'card' }, h('h3', null, img('person'), 'Noch kein Team'), h('div', { class: 'muted' }, 'Mitarbeiter stellst du über die Bauplätze im Laden ein.')));
      for (const w of ws) {
        const card = h('div', { class: 'card' }, h('h3', null, img(w.role === 'koch' ? 'chef' : 'person'), w.title()), h('div', { class: 'muted' }, w.describe()));
        for (const stat of w.upgradeStats()) {
          const info = WORKER_UPGRADES[stat];
          card.append(upRow(info.name, w.up[stat] || 0, info.max, g.workerUpgradeCost(w, stat), () => g.buyWorkerUpgrade(w, stat)));
        }
        body.append(card);
      }
    } else if (tab === 'du') {
      const card = h('div', { class: 'card' }, h('h3', null, img('person'), 'Deine Figur'), h('div', { class: 'muted' }, 'Wenn du selbst an einer Station arbeitest, ist sie doppelt so schnell.'));
      for (const stat of ['tempo', 'kapazitaet']) {
        const info = PLAYER.UPGRADES[stat];
        card.append(upRow(info.name, g.state.player[stat] || 0, info.max, g.playerUpgradeCost(stat), () => g.buyPlayerUpgrade(stat), stat === 'tempo' ? 'Schneller laufen' : '+' + info.step + ' Plätze im Stapel'));
      }
      body.append(card);
    } else if (tab === 'standort') {
      this.fillLocation(body);
    }
  }
  fillLocation(body) {
    const g = this.g;
    const st = g.stage;
    body.append(h('div', { class: 'card' },
      h('h3', null, img('star'), st.name + ' · Level ' + g.loc.level + ' / ' + st.maxLevel),
      h('div', { class: 'muted' }, (st.place || '') + ' · Ruf ' + g.loc.reputation.toFixed(1).replace('.', ',') + ' Herzen'),
    ));
    // Aufstieg
    const nx = g.nextStageInfo ? g.nextStageInfo() : null;
    if (nx) {
      const can = nx.ready && g.state.money >= nx.cost;
      const card = h('div', { class: 'card' }, h('h3', null, img(nx.ready ? 'up' : 'lock'), nx.title),
        h('div', { class: 'muted' }, nx.cond),
        h('div', { class: 'bar', style: { height: '16px', margin: '8px 0' } }, h('i', { style: { transform: `scaleX(${clamp(nx.p, 0, 1)})` } })),
        h('div', { class: 'muted' }, nx.progressText));
      const b = h('button', { class: 'btn ' + (can ? 'can' : nx.ready ? 'poor' : 'locked'), style: { marginTop: '8px', width: '100%' } }, nx.ready ? [img('coin'), fmtFull(nx.cost), ' · ' + nx.action] : [img('lock'), 'Noch nicht freigeschaltet']);
      b.addEventListener('click', () => {
        if (!can) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); g.audio.error(); return; }
        this.closeModal();
        nx.go();
      });
      card.append(b);
      body.append(card);
    }
    // Statistik je Artikel
    const stats = Object.entries(g.loc.stats || {});
    if (stats.length) {
      const best = stats.slice().sort((a, b) => b[1].sold - a[1].sold)[0][0];
      const grid = h('div', { class: 'stat' }, h('span', { class: 'h' }, 'Artikel'), h('span', { class: 'h' }, 'Verkauft'), h('span', { class: 'h' }, 'Umsatz'), h('span', { class: 'h' }, 'Gewinn'));
      for (const [pid, s] of stats.sort((a, b) => b[1].sold - a[1].sold)) {
        const info = g.productInfo(pid);
        grid.append(h('span', null, pid === best ? h('img', { class: 'crown', src: iconURL('crown', 32), alt: 'Bestseller' }) : null, ' ', info ? info.name : pid), h('span', null, fmtFull(s.sold)), h('span', null, fmt(s.revenue)), h('span', null, fmt(s.profit)));
      }
      body.append(h('div', { class: 'card' }, h('h3', null, img('trophy'), 'Verkaufsstatistik'), grid));
    }
  }

  openMenu() {
    const g = this.g, s = g.state.settings;
    this.openModal('Menü', 'menu', body => {
      const tog = (label, key, onChange, opts = {}) => {
        const dis = opts.disabled;
        const t = h('div', { class: 'toggle' + (s[key] && !dis ? ' on' : '') + (dis ? ' disabled' : ''), role: 'switch', 'aria-checked': String(!!s[key] && !dis), 'aria-disabled': dis ? 'true' : null, tabindex: '0' },
          h('span', { class: 't' }, label, opts.note ? h('small', { class: 'note' }, opts.note) : null), h('span', { class: 'sw' }));
        t.addEventListener('click', () => {
          if (dis) { g.audio.error(); return; }
          s[key] = !s[key];
          if (key === 'reducedMotion') { s.motionFromDevice = false; if (s[key]) s.shake = false; }
          g.applySettings(); g.audio.click(); if (onChange) onChange(); g.save();
          this.openMenu();
        });
        return t;
      };
      body.append(
        h('div', { class: 'card' }, h('h3', null, img('gear'), 'Einstellungen'),
          tog('Ton', 'sound'), tog('Musik', 'music'),
          tog('Bewegung reduzieren', 'reducedMotion', null, { note: s.reducedMotion && s.motionFromDevice ? 'Von deinem Gerät übernommen' : 'Kein Wackeln, weniger Partikel, kürzere Übergänge' }),
          tog('Bildschirm-Wackeln', 'shake', null, { disabled: !!s.reducedMotion, note: s.reducedMotion ? 'Aus, weil Bewegung reduziert ist' : null }),
          tog('Grafik sparsam', 'lowGfx', () => { g.rd.quality = s.lowGfx ? 0.5 : 1; g.fx.setQuality(s.lowGfx ? 0.5 : 1); })),
        h('div', { class: 'card' }, h('h3', null, img('star'), g.state.name || ''),
          h('div', { class: 'btns' },
            h('button', { class: 'btn blue', onclick: () => { this.askName(g.state.name, name => { g.state.name = name; g.save(); this.toast('Neuer Name: ' + name, 'good'); g.signReveal(); }); } }, 'Umbenennen'),
            h('button', { class: 'btn', onclick: () => this.openAchievements() }, img('trophy'), 'Erfolge'),
            g.state.locs.restaurant ? h('button', { class: 'btn blue', onclick: () => { this.closeModal(); g.openWorldMap && g.openWorldMap(); } }, img('map'), 'Weltkarte') : null,
          )),
        this.homescreenCard(),
        h('div', { class: 'card' }, h('h3', null, img('save'), 'Spielstand'),
          h('div', { class: 'muted' }, 'Das Spiel speichert alle 5 Sekunden automatisch.'),
          h('div', { class: 'btns', style: { marginTop: '8px' } },
            h('button', { class: 'btn red', onclick: () => this.confirmReset() }, 'Neu beginnen')),
          h('a', { class: 'menu-link', href: 'fortschritt.html', target: '_blank', rel: 'noopener' }, 'Entwicklungsfortschritt ansehen')),
      );
    }, { kind: 'menu' });
  }
  // Einmaliger Hinweis, wie man das Spiel ohne Safari-Leisten startet
  homescreenCard() {
    const g = this.g;
    const standalone = (window.navigator && window.navigator.standalone) || matchMedia('(display-mode: standalone)').matches;
    if (standalone || (g.state.flags && g.state.flags.homescreenHint)) return null;
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
    const card = h('div', { class: 'card' }, h('h3', null, img('star'), 'Vollbild ohne Browserleisten'),
      h('div', { class: 'muted' }, ios ? 'In Safari auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen. Dann startet das Spiel wie eine App.' : 'Im Browsermenü „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen.'),
      h('div', { class: 'btns', style: { marginTop: '6px' } }, h('button', { class: 'btn small ghost', onclick: () => { g.state.flags = g.state.flags || {}; g.state.flags.homescreenHint = true; g.save(); card.remove(); } }, 'Verstanden')));
    return card;
  }
  confirmReset() {
    this.openModal('Wirklich neu beginnen?', 'x', body => {
      body.append(h('div', { class: 'card' }, 'Dein gesamter Fortschritt wird gelöscht.',
        h('div', { class: 'btns', style: { marginTop: '10px' } },
          h('button', { class: 'btn ghost', onclick: () => this.closeModal() }, 'Abbrechen'),
          h('button', { class: 'btn red', onclick: () => this.g.resetGame() }, 'Ja, alles löschen'))));
    });
  }
  openAchievements() {
    const g = this.g;
    this.openModal('Erfolge', 'trophy', body => {
      const card = h('div', { class: 'card' });
      for (const a of ACHIEVEMENTS) {
        const has = !!g.state.achievements[a.id];
        card.append(h('div', { class: 'ach' + (has ? '' : ' off') }, h('img', { src: iconURL(a.icon, 40), alt: '' }), h('div', null, h('b', null, a.name), h('span', null, a.desc))));
      }
      body.append(card);
    });
  }
  achievement(id) {
    const g = this.g;
    if (g.state.achievements[id]) return;
    const a = ACHIEVEMENTS.find(x => x.id === id);
    if (!a) return;
    g.state.achievements[id] = true;
    this.toast('Erfolg: ' + a.name, 'achv', null, 3.2);
    g.audio.levelup();
  }
  checkAchievements() {
    const g = this.g;
    for (const a of ACHIEVEMENTS) if (!g.state.achievements[a.id] && a.test(g)) this.achievement(a.id);
  }

  toggleDebug() {
    if (!DEBUG_ENABLED) return;
    this.debugOn = !this.debugOn;
    this.el.debug.classList.toggle('on', this.debugOn);
    // Test-Werkzeuge (nur mit DEBUG_ENABLED in config.js)
    if (!this.dbgPanel) {
      const g = this.g;
      const b = (label, fn) => h('button', { class: 'btn small', onclick: () => { fn(); g.audio.click(); } }, label);
      this.dbgPanel = h('div', { class: 'debug-panel' },
        h('div', { class: 'muted', style: { color: '#fff' } }, 'Test-Werkzeuge'),
        h('div', { class: 'btns' },
          b('Zeit ×1', () => { g.warp = 1; }), b('×4', () => { g.warp = 4; }), b('×10', () => { g.warp = 10; })),
        h('div', { class: 'btns' },
          b('+10.000', () => g.earn(10000, g.player.x, g.player.y, 40)), b('+1 Mio', () => g.earn(1e6, g.player.x, g.player.y, 40))),
        h('div', { class: 'btns' },
          b('Bauplatz kaufen', () => { const sp = g.buildSpots[0]; if (sp) { g.state.money += g.buildCost(sp.def); g.completeBuild(sp); } }),
          b('Nächste Etappe', () => { const nx = g.nextStageInfo(); if (nx) { g.state.money += nx.cost; while (g.buildSpots.length && g.loc.level < g.stage.maxLevel) { const sp = g.buildSpots[0]; g.state.money += g.buildCost(sp.def); g.completeBuild(sp); } nx.go(); } })),
      );
      document.body.append(this.dbgPanel);
    }
    this.dbgPanel.classList.toggle('on', this.debugOn);
  }

  // Überblendung in Markenfarbe
  fadeTo(color, dur, onMid) {
    const f = this.el.fade;
    f.style.background = color;
    f.style.transition = `opacity ${dur / 2}s ease-in`;
    f.style.opacity = '1';
    setTimeout(() => { if (onMid) onMid(); f.style.transition = `opacity ${dur / 2}s ease-out`; f.style.opacity = '0'; }, dur * 500);
  }
}

export function stationIcon(type) {
  return { grill: 'burger', fryer: 'fries', drinks: 'drink', dessert: 'dessert', storage: 'box', assembly: 'burger', pc: 'pc' }[type] || 'star';
}
export { CUSTOMER_TYPES, STATION_TYPES };

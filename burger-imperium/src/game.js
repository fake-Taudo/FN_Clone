// =============================================================================
// game.js – Hauptschleife (fester Zeitschritt + Render-Interpolation),
// Standort laden, Interaktionen, Wirtschaft, Kamera, Bauplätze, Zeichnen.
// =============================================================================
import {
  LOOP, VIEW, ANIM, PALETTE, PLAYER, HELP_FACTOR, ECON, STATION_UPGRADES, WORKER_UPGRADES, SUPPLY,
  INGREDIENTS, SIDE_PRODUCTS, TASTE, CUSTOMER_TYPES, REPUTATION, PARTICLES, EVENTS, MILESTONES, DEBUG_ENABLED, NAME_MAX, DEFAULT_NAME,
} from './config.js';
import { STAGES, BRAND, STAGE_ORDER } from './stages.js';
import { LOCATIONS } from './locations.js';
import { Tweens, Spring, Particles, Popups, CoinFlyers, Ease, clamp, lerp, rand, approach, arcPoint, pick } from './anim.js';
import { Renderer, drawIcon, outlinedText, roundRectPath, fitFont, FONT, drawCoin } from './render.js';
import { World, R, Pt, inRect, drawItem, itemHeight, setPackaging } from './world.js';
import { Player } from './player.js';
import { Station, Counter, drawZoneRect, progressRing, STATION_TYPES, stationInputs } from './stations.js';
import { Customers, drawProductIcon } from './customers.js';
import { Workers } from './workers.js';
import { Supply } from './supply.js';
import { KLASSIKER, computeTaste, recipeCost, tasteFactor, addStat, priceZone } from './menu.js';
import { GameAudio } from './audio.js';
import { newState, newLoc, loadState, saveState } from './save.js';
import { SAVE_KEY } from './config.js';
import { UI } from './ui.js';
import { Editor } from './editor.js';
import { startStageMove } from './cutscene.js';
import { Empire, WorldMap } from './worldmap.js';

const T = VIEW.TILE;
const GY = VIEW.GY;
const P = PALETTE;

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.rd = new Renderer(this.canvas);
    this.audio = new GameAudio();
    this.tweens = new Tweens();
    const mobile = matchMedia('(pointer: coarse)').matches;
    this.mobile = mobile;
    this.fx = new Particles(mobile ? PARTICLES.MAX_MOBILE : PARTICLES.MAX_DESKTOP);
    this.popups = new Popups(40);
    this.coins = new CoinFlyers(70);
    this.screenFx = new Particles(120);
    this.state = loadState() || newState();
    this.ui = new UI(this);
    this.editor = new Editor(this);
    this.empire = new Empire(this);
    this.worldmap = new WorldMap(this);
    this.offline = this.empire;
    this.keys = {};
    this.time = 0; this.acc = 0; this.last = 0;
    this.timeScale = 1; this.slowT = 0;
    this.shakeT = 0; this.shakeAmp = 0;
    this.camX = new Spring(0, ANIM.camStiffness, ANIM.camDamping);
    this.camY = new Spring(0, ANIM.camStiffness, ANIM.camDamping);
    this.zoomS = new Spring(1, 120, 14);
    this.camFocus = null;
    this.running = false;
    this.saveT = 0;
    this.event = null; this.eventT = EVENTS.FIRST_AFTER;
    this.fps = 60; this.frameMs = 0; this.lowFpsT = 0;
    this.offersCache = null; this.offersT = 0;
    this.hint = null;
    this.sinks = [];
    this.cutscene = null;
    this.signFx = {};
  }

  // ---------------------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------------------
  async boot() {
    this.ui.applyPalette();
    this.ui.setLoading(0.1);
    // Schriften vorab laden (keine Ruckler durch nachladende Schriften)
    try {
      const faces = [['500', 'fonts/fredoka-latin-500-normal.woff2'], ['600', 'fonts/fredoka-latin-600-normal.woff2'], ['700', 'fonts/fredoka-latin-700-normal.woff2']];
      let n = 0;
      await Promise.all(faces.map(async ([w, url]) => {
        const f = new FontFace('Fredoka', `url(${url})`, { weight: w });
        await f.load(); document.fonts.add(f);
        n++; this.ui.setLoading(0.1 + 0.6 * n / faces.length);
      }));
    } catch (e) { console.warn('Schrift nicht geladen, Fallback aktiv', e); }
    if (DEBUG_ENABLED) this.checkVisuals();
    this.loadLocation(this.state.current, true);
    // Sprites vorwärmen
    this.render(1);
    this.ui.setLoading(1);
    this.applySettings();
    const onResize = () => { if (this.rd.resize()) this.rd.invalidateFloor(); };
    window.addEventListener('resize', onResize);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', onResize);
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => { this.keys = {}; });
    this.canvas.addEventListener('pointerdown', () => { if (this.cutscene) this.skipCutscene(); });
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(t => this.frame(t));
    this.ui.showStart(() => this.onStart());
  }
  onStart(gestureOk) {
    if (gestureOk) this.audio.unlock();
    this.applySettings();
    this.started = true;
    // iPhone: Web Audio folgt dem Stumm-Schalter. Einmaliger Hinweis.
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    this.state.flags = this.state.flags || {};
    if (ios && this.state.settings.sound && !this.state.flags.audioHint) {
      this.state.flags.audioHint = true;
      setTimeout(() => this.ui.toast('Kein Ton? Prüfe den Stumm-Schalter an der Seite des iPhones.', 'info', 'audioHint', 5), 2500);
    }
    if (!this.state.name) {
      this.ui.askName(null, name => { this.state.name = name; this.save(); this.ui.toast('Willkommen bei ' + name + '!', 'good'); this.signReveal(); });
    } else {
      this.ui.toast('Willkommen zurück bei ' + this.state.name + '!', 'good');
      this.supply.offlineReport();
    }
  }
  applySettings() {
    const s = this.state.settings;
    this.audio.setEnabled(s.sound);
    this.audio.setMusic(s.music);
    document.documentElement.classList.toggle('reduced', !!s.reducedMotion);
    this.fx.setQuality(s.reducedMotion ? 0.4 : 1);
  }
  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    this.keys[k] = down;
    if (down && k === 'f3' && DEBUG_ENABLED) { e.preventDefault(); this.ui.toggleDebug(); }
    if (down && k === 'escape') this.ui.closeAll();
    if (down && this.cutscene && this.cutscene.t > ANIM.cutsceneSkipAfter) this.skipCutscene();
  }
  input() {
    const k = this.keys;
    let x = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
    let y = (k['s'] || k['arrowdown'] ? 1 : 0) - (k['w'] || k['arrowup'] ? 1 : 0);
    if (x || y) { const m = Math.hypot(x, y); x /= m; y /= m; }
    const j = this.ui.joy;
    if (j && j.active) { x = j.x; y = j.y; }
    if (this.cutscene) return { x: 0, y: 0 };
    return { x, y };
  }

  // ---------------------------------------------------------------------------
  // Standort laden
  // ---------------------------------------------------------------------------
  stageDef(id) { return STAGES[id] || (LOCATIONS[id] && LOCATIONS[id].stage) || STAGES.van; }
  loadLocation(id, first = false) {
    const st = this.state;
    st.current = id;
    if (!st.locs[id]) st.locs[id] = newLoc(id);
    this.stage = this.stageDef(id);
    this.loc = st.locs[id];
    if (!this.loc.built) this.loc.built = {};
    const def = this.stage;
    this.world = new World(def, this, this.loc);
    this.world.spawnsW = def.spawns.map(Pt);
    this.world.idleW = (def.idle || []).map(Pt);
    // Stationen
    this.stations = new Map();
    for (const place of def.stations) {
      const s = new Station(place, this.world, this);
      s.built = !!(place.built || this.loc.built[place.id]);
      if (place.built) this.loc.built[place.id] = true;
      if (!s.def.deco && s.type !== 'delivery') s.solid = this.world.addSolid(s.r, { off: !s.built });
      this.stations.set(place.id, s);
    }
    this.world.counters = def.counters.map(c => new Counter(c, this.world, this));
    this.loc.countersActive = this.loc.countersActive || {};
    for (const c of this.world.counters) { c.queue = []; if (this.loc.countersActive[c.id]) c.active = true; }
    this.world.trays = (this.loc.trays || []).map(t => ({ ...t }));
    this.world.tableSpotsW = (def.tableSpots || []).map(Pt);
    for (const t of this.world.trays) { const sp = this.world.tableSpotsW[t.spot]; if (sp) sp.dirty = true; }
    this.world.rebuildNav();
    // gespeicherte Gegenstände wiederherstellen
    for (const [sid, items] of Object.entries(this.loc.stationItems || {})) {
      const s = this.stations.get(sid); if (!s) continue;
      for (const it of items) s.out.push({ ...it }, null);
    }
    for (const c of this.world.counters) for (const it of (this.loc.counterItems[c.id] || [])) c.items.push({ ...it }, null);
    // Spieler
    if (!this.player) this.player = new Player(this);
    this.player.stack.items.length = 0;
    for (const it of (this.loc.carry || [])) this.player.stack.push({ ...it }, null);
    const ps = Pt(def.playerStart);
    this.player.place(ps.x, ps.y);
    this.customers = new Customers(this);
    this.customers.reset();
    this.supply = new Supply(this);
    this.workers = new Workers(this);
    this.supply.restore();
    this.workers.restore();
    this.refreshBuildSpots();
    this.computeVisuals();
    this.applyTracked(true);
    // Neuer Standort: Startvorrat, damit es sofort losgehen kann
    if (!this.loc.started) {
      this.loc.started = true;
      for (const ing of this.trackedSet()) {
        this.loc.storage[ing] = (this.loc.storage[ing] || 0) + (this.stage.startStock || 30);
        for (const s of this.stations.values()) if (s.built && stationInputs(s, this).includes(ing)) this.stationSupply(s.id)[ing] = s.stockCap();
      }
    }
    this.rd.invalidateFloor();
    const cam = Pt(def.camStart || def.playerStart);
    this.camX.snap(ps.x); this.camY.snap(ps.y);
    this.rd.cam.x = ps.x; this.rd.cam.y = ps.y;
    this.offersCache = null;
    this.ui.onLocationChanged && this.ui.onLocationChanged();
    void cam; void first;
  }

  // ---------------------------------------------------------------------------
  // Hauptschleife
  // ---------------------------------------------------------------------------
  frame(now) {
    if (!this.running) return;
    requestAnimationFrame(t => this.frame(t));
    let dtReal = (now - this.last) / 1000;
    this.last = now;
    if (dtReal > LOOP.MAX_FRAME) dtReal = LOOP.MAX_FRAME;
    if (dtReal < 0) dtReal = 0;
    const t0 = performance.now();
    // Zeitlupe
    if (this.slowT > 0) { this.slowT -= dtReal; this.timeScale = ANIM.slowMoScale; } else this.timeScale = approach(this.timeScale, 1, dtReal, 0.08);
    this.acc += dtReal * this.timeScale * (this.warp || 1);
    let steps = 0;
    const maxSteps = 5 * (this.warp || 1);
    while (this.acc >= LOOP.STEP && steps < maxSteps) { this.update(LOOP.STEP); this.acc -= LOOP.STEP; steps++; }
    if (steps >= maxSteps) this.acc = 0;
    const alpha = this.acc / LOOP.STEP;
    this.updateVisual(dtReal);
    this.render(alpha);
    this.ui.update(dtReal);
    // FPS / Framezeit messen, bei < 50 FPS Qualität senken
    const ms = performance.now() - t0;
    this.frameMs = lerp(this.frameMs, ms, 0.05);
    this.fps = lerp(this.fps, 1 / Math.max(dtReal, 1e-3), 0.05);
    if (this.fps < PARTICLES.LOW_FPS && this.started) { this.lowFpsT += dtReal; if (this.lowFpsT > 3 && this.rd.quality > 0.5) { this.rd.quality = 0.5; this.fx.setQuality(0.5); } }
    else this.lowFpsT = Math.max(0, this.lowFpsT - dtReal * 0.5);
  }

  update(dt) {
    this.time += dt;
    this.state.playTime += dt;
    const inp = this.input();
    this.player.update(dt, inp, this.world);
    this.updateInteractions(dt);
    for (const s of this.stations.values()) s.update(dt);
    for (const c of this.world.counters) { c.items.cap = this.counterCap(c); c.update(dt); }
    this.customers.update(dt);
    this.workers.update(dt);
    this.supply.update(dt);
    this.updateBuildSpots(dt);
    this.updateEvents(dt);
    this.empire.update(dt);
    this.updateSinks(dt);
    this.updateTrays(dt);
    this.updateHints();
    this.world.time = this.time;
    // Hinweis, wenn das Lager voll ist und Stationen hungern
    this.lagerHintT = (this.lagerHintT || 0) - dt;
    if (this.lagerHintT <= 0 && this.supply.storage()) {
      this.lagerHintT = 3;
      if (this.supply.used() >= this.supply.cap() - 2 && this.supply.zoneCount() > 0) {
        const starving = [...this.stations.values()].some(s => s.built && s.isProducer && s.needs().some(n => n.ratio === 0 && (this.loc.storage[n.ing] || 0) === 0));
        if (starving) this.ui.toast('Das Lager ist voll! Bring Kisten direkt zur Station oder baue das Lager aus.', 'warn', 'lagerVollHint', 4);
      }
    }
    // Ruf leicht Richtung Mitte erholen, wenn er niedrig ist
    if (this.loc.reputation < 2) this.loc.reputation += dt * 0.004;
    this.loc.reputation = clamp(this.loc.reputation, REPUTATION.MIN, REPUTATION.MAX);
    this.saveT += dt;
    if (this.saveT >= LOOP.AUTOSAVE) { this.saveT = 0; this.save(); }
    this.offersT -= dt;
    if (this.offersT <= 0) { this.offersCache = null; this.offersT = 0.5; }
    if (this.cutscene) this.updateCutscene(dt);
  }

  updateVisual(dt) {
    this.tweens.update(dt);
    this.fx.update(dt);
    this.screenFx.update(dt);
    this.popups.update(dt);
    this.coins.target = this.ui.moneyTarget();
    this.coins.update(dt);
    this.audio.update(dt);
    // Kamera: Feder mit Vorausblick, begrenzt auf die Map
    const p = this.player;
    let tx = p.x + p.vx * ANIM.camLookAhead, ty = p.y + p.vy * ANIM.camLookAhead;
    if (this.camFocus) {
      this.camFocus.t += dt;
      if (this.camFocus.t < ANIM.camPan + ANIM.camHold) { tx = this.camFocus.x; ty = this.camFocus.y; }
      else this.camFocus = null;
    }
    if (this.cutscene && this.cutscene.cam) { tx = this.cutscene.cam.x; ty = this.cutscene.cam.y; }
    const rd = this.rd;
    const hw = rd.w / 2 / rd.zoom, hh = rd.h / 2 / rd.zoom / GY;
    // Kamera bleibt in der erweiterten Welt (Karte plus gezeichnete Umgebung)
    const E = this.world.ext || { x0: 0, y0: 0, x1: this.world.w, y1: this.world.h };
    tx = E.x1 - E.x0 <= hw * 2 ? (E.x0 + E.x1) / 2 : clamp(tx, E.x0 + hw, E.x1 - hw);
    ty = E.y1 - E.y0 <= hh * 2 ? (E.y0 + E.y1) / 2 : clamp(ty, E.y0 + hh, E.y1 - hh);
    this.camX.target = tx; this.camY.target = ty;
    this.camX.update(dt); this.camY.update(dt);
    rd.cam.x = this.camX.value; rd.cam.y = this.camY.value;
    this.zoomS.target = 1;
    this.zoomS.update(dt);
    rd.setZoomMul(this.zoomS.value);
    // Screen-Shake (leicht, kurz, abschaltbar)
    if (this.shakeT > 0 && this.state.settings.shake && !this.state.settings.reducedMotion) {
      this.shakeT -= dt;
      const a = this.shakeAmp * clamp(this.shakeT / ANIM.shake, 0, 1);
      rd.shake.x = rand(-a, a); rd.shake.y = rand(-a, a);
    } else { rd.shake.x = 0; rd.shake.y = 0; }
  }
  shake(amp = 4) { this.shakeT = ANIM.shake; this.shakeAmp = amp; }
  slowMo() { if (!this.state.settings.reducedMotion) this.slowT = ANIM.slowMo; }
  zoomPulse(v = 0.06) { if (!this.state.settings.reducedMotion) this.zoomS.kick(v * 6); }
  focusCamera(x, y) { this.camFocus = { x, y, t: 0 }; }

  // ---------------------------------------------------------------------------
  // Interaktionen des Spielers (automatisch, sobald er in einer Zone steht)
  // ---------------------------------------------------------------------------
  updateInteractions(dt) {
    const p = this.player;
    for (const s of this.stations.values()) s.playerHere = false;
    for (const c of this.world.counters) c.playerHere = false;
    let zoneId = null;
    // Stationen
    for (const s of this.stations.values()) {
      if (!s.built || !s.zone || s.def.deco) continue;
      if (!inRect(p.x, p.y, s.zone)) continue;
      s.playerHere = true; zoneId = s.id;
      this.interactStation(s, p, dt);
      break;
    }
    if (!zoneId) {
      for (const c of this.world.counters) {
        if (c.active === false || !inRect(p.x, p.y, c.zone)) continue;
        c.playerHere = true; zoneId = 'counter:' + c.id;
        this.interactCounter(c, p, dt);
        break;
      }
    }
    if (zoneId !== p.zoneId) { p.zoneId = zoneId; p.zoneTime = 0; this.ui.onZone(zoneId); }
    else p.zoneTime += dt;
  }

  interactStation(s, p, dt) {
    const st = p.stack;
    if (s.type === 'pc' || s.type === 'board') return; // Menüs öffnen sich über ui.onZone
    if (s.type === 'storage') { this.supply.interactStorage(p, dt); return; }
    if (s.type === 'delivery') { this.supply.interactDelivery(p, dt); return; }
    // 1) Zutaten-Portionen abgeben (jede Portion, für die noch Platz ist)
    if (p.dropCd <= 0) {
      const sup0 = this.stationSupply(s.id);
      const inputs0 = stationInputs(s, this);
      const i = st.findIndex(it => it.k === 'pack' && inputs0.includes(it.ing) && (sup0[it.ing] || 0) + it.n <= s.stockCap() + SUPPLY.PACK_SIZE - 1);
      if (i >= 0) {
        const it = st.items[i];
        if (s.acceptPack(it)) {
          const t = st.take(i);
          this.sink(t.item, t.from, { x: s.cx, y: s.cy, z: (s.def.h || 30) + 4 });
          p.dropCd = PLAYER.DROP_INTERVAL;
          p.anim.hop(2);
          this.audio.drop(0);
          return;
        }
      }
    }
    // 1a) Gebratene Patties am Montage-Tisch abgeben
    if (s.type === 'assembly' && p.dropCd <= 0) {
      const i = st.findIndex(it => it.k === 'patty');
      const sup = this.stationSupply(s.id);
      if (i >= 0 && (sup.pattyFertig || 0) < s.stockCap()) {
        const t = st.take(i);
        this.sink(t.item, t.from, { x: s.cx, y: s.cy, z: (s.def.h || 30) + 4 }, () => { sup.pattyFertig = (sup.pattyFertig || 0) + 1; this.offersCache = null; });
        p.dropCd = PLAYER.DROP_INTERVAL;
        p.anim.hop(2);
        this.audio.drop(0);
        return;
      }
    }
    // 1b) Ganze Lieferkisten direkt an der Station auspacken (falls das Lager voll ist)
    if (p.dropCd <= 0) {
      const inputs = stationInputs(s, this);
      const sup = this.stationSupply(s.id);
      const i = st.findIndex(it => it.k === 'crate' && inputs.includes(it.ing) && s.stockCap() + SUPPLY.PACK_SIZE - (sup[it.ing] || 0) > 0);
      if (i >= 0) {
        const it = st.items[i];
        const space = s.stockCap() + SUPPLY.PACK_SIZE - (sup[it.ing] || 0);
        if (space > 0) {
          const n = Math.min(space, it.n);
          sup[it.ing] = (sup[it.ing] || 0) + n;
          it.n -= n;
          if (it.n <= 0) { const t = st.take(i); this.sink(t.item, t.from, { x: s.cx, y: s.cy, z: (s.def.h || 30) + 4 }); }
          else this.sink({ k: 'pack', ing: it.ing, n }, st.pos(i), { x: s.cx, y: s.cy, z: (s.def.h || 30) + 4 });
          p.dropCd = PLAYER.DROP_INTERVAL * 1.5;
          p.anim.hop(2);
          this.audio.drop(0);
          this.offersCache = null;
          return;
        }
      }
    }
    // 2) Fertige Produkte einsammeln
    if (p.pickCd <= 0 && s.out.n > 0 && !st.full()) {
      const t = s.out.take(s.out.n - 1);
      st.push(t.item, t.from);
      p.pickCd = PLAYER.PICK_INTERVAL;
      p.anim.hop(2.6);
      this.audio.pick(st.n);
      this.state.tutorial.picked = true;
    }
  }

  // Nimmt die Theke dieses Produkt an? Nur was bestellt ist (plus kleiner Puffer),
  // damit die Ablage nie mit Unbestelltem verstopft.
  demandAt(c, pid) {
    let n = 0;
    for (const cu of c.queue || []) if (cu.order && !cu.paid && (cu.state === 'queue' || cu.state === 'counter')) for (const x of cu.remaining()) if (x === pid) n++;
    return n;
  }
  // Platz auf der Theke wird für die vordersten Kunden freigehalten: Produkte für
  // Kunden weiter hinten dürfen nur in freie Plätze, die nicht reserviert sind.
  counterAccepts(c, pid) {
    if (c.items.full()) return false;
    const pool = c.items.items.map(it => it.p);
    const K = this.customers.serveSlots(c) + 2;
    let missingNear = 0, near = 0, far = 0;
    const q = c.queue || [];
    for (let i = 0; i < q.length; i++) {
      const cu = q[i];
      if (!cu.order || cu.paid || (cu.state !== 'queue' && cu.state !== 'counter')) continue;
      for (const x of cu.remaining()) {
        const k = pool.indexOf(x);
        if (k >= 0) { pool.splice(k, 1); continue; }
        if (i < K) { missingNear++; if (x === pid) near++; } else if (x === pid) far++;
      }
    }
    if (near > 0) return true;
    const free = c.items.free();
    if (far > 0) return free > missingNear + 1;
    // gar nicht bestellt: höchstens ein Stück als Puffer, und nur wenn viel frei ist
    return free > missingNear + 3 && c.items.count(it => it.p === pid) < 1;
  }
  interactCounter(c, p, dt) {
    const st = p.stack;
    if (p.dropCd > 0) return;
    // Bestelltes zuerst; der Spieler darf aber alles ablegen, solange Platz ist
    let i = st.findIndex(it => ['burger', 'pommes', 'getraenk', 'dessert'].includes(it.k) && this.counterAccepts(c, it.p));
    if (i < 0 && !c.items.full()) i = st.findIndex(it => ['burger', 'pommes', 'getraenk', 'dessert'].includes(it.k));
    if (i < 0) return;
    const t = st.take(i);
    c.items.push(t.item, t.from);
    p.dropCd = PLAYER.DROP_INTERVAL;
    p.anim.hop(2);
    this.audio.drop(c.items.n);
    this.state.tutorial.dropped = true;
  }

  // Tabletts auf den Tischen (Restaurant): blockieren den Platz, bis jemand abräumt
  leaveTray(spot) {
    if (!spot || !(this.stage.id === 'restaurant' || this.stage.indoorTables)) return;
    const i = this.world.tableSpotsW.indexOf(spot);
    if (i < 0) return;
    spot.dirty = true;
    this.world.trays.push({ spot: i, t: 0 });
  }
  cleanTray(tr, by) {
    const sp = this.world.tableSpotsW[tr.spot];
    if (sp) sp.dirty = false;
    this.world.trays = this.world.trays.filter(t => t !== tr);
    this.fx.sparkle(sp.x, sp.y, 26, 6, '#fff');
    this.loc.reputation = Math.min(REPUTATION.MAX, this.loc.reputation + 0.01);
    if (by === this.player) { this.audio.pick(2); this.player.anim.hop(2); }
  }
  updateTrays(dt) {
    const p = this.player;
    for (const tr of this.world.trays || []) {
      tr.t += dt;
      const sp = this.world.tableSpotsW[tr.spot];
      if (sp && Math.hypot(sp.x - p.x, sp.y - p.y) < 30) { this.cleanTray(tr, p); break; }
    }
  }
  drawTrays(rd) {
    const c = rd.ctx;
    for (const tr of this.world.trays || []) {
      const sp = this.world.tableSpotsW[tr.spot]; if (!sp) continue;
      const X = rd.px(sp.x, 26), Y = sp.y * GY - 26;
      c.save(); c.lineWidth = 2; c.strokeStyle = P.uiDunkel;
      c.fillStyle = '#FF9500'; roundRectPath(c, X - 11, Y - 6, 22, 11, 3); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(X - 3, Y - 3, 5, 2.5, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = P.rot; c.fillRect(X + 3, Y - 8, 5, 6); c.strokeRect(X + 3, Y - 8, 5, 6);
      c.restore();
    }
  }

  // Gegenstand fliegt in einen Behälter ohne Anzeige (Lager, Station-Vorrat)
  sink(item, from, to, onDone) { this.sinks.push({ item, from, to, t: 0, onDone }); }
  updateSinks(dt) {
    for (const s of this.sinks) { s.t += dt / ANIM.itemFly; if (s.t >= 1 && s.onDone) { s.onDone(); s.onDone = null; } }
    this.sinks = this.sinks.filter(s => s.t < 1);
  }

  // ---------------------------------------------------------------------------
  // Wirtschaft
  // ---------------------------------------------------------------------------
  helpFactor() { return HELP_FACTOR * (1 + this.franchisePerk('tempo') * 0.05); }
  franchisePerk(id) { return (this.state.franchise.perks && this.state.franchise.perks[id]) || 0; }
  incomeMul() { return (1 + this.state.stars * ECON.STAR_BONUS) * (1 + this.franchisePerk('einnahmen') * 0.1); }
  milestoneMul() { let m = 1; for (const ms of MILESTONES) if (this.state.milestones[ms.id]) m += ms.bonus; return m; }
  priceLevel() { return this.stage.priceLevel || 1; }
  stationUpgrades(id) { return this.loc.upgrades[id] || (this.loc.upgrades[id] = { tempo: 0, kapazitaet: 0, gewinn: 0 }); }
  stationSupply(id) { return this.loc.supply[id] || (this.loc.supply[id] = {}); }

  trackedSet() {
    const set = new Set();
    const tr = this.stage.tracked || {};
    for (const lvl in tr) if (this.loc.level >= +lvl) for (const i of tr[lvl]) set.add(i);
    return set;
  }
  isTracked(ing) { if (!this._tracked) this._tracked = this.trackedSet(); return this._tracked.has(ing); }
  // Wird nach Levelaufstieg aufgerufen: neu einzukaufende Zutaten bekommen einen Startvorrat
  applyTracked(silent) {
    const before = this._tracked || new Set();
    this._tracked = this.trackedSet();
    if (silent) return;
    for (const ing of this._tracked) {
      if (before.has(ing)) continue;
      for (const s of this.stations.values()) {
        if (s.built && stationInputs(s, this).includes(ing)) { const sup = this.stationSupply(s.id); sup[ing] = Math.max(sup[ing] || 0, s.stockCap()); }
      }
      this.loc.storage[ing] = (this.loc.storage[ing] || 0) + 20;
    }
  }

  recipe(id) { return this.state.recipes[id] || null; }
  menuBurgers() { return this.loc.menu.burgers.map(id => this.recipe(id)).filter(Boolean); }
  burgerIngredients() {
    const set = new Set(['broetchen', 'patty']);
    for (const r of this.menuBurgers()) for (const l of r.layers) set.add(l);
    return [...set];
  }
  burgerStation() {
    for (const s of this.stations.values()) if (s.built && s.type === 'assembly') return s;
    for (const s of this.stations.values()) if (s.built && s.type === 'grill') return s;
    return null;
  }
  // Ist die Zutat irgendwo verfügbar (Station oder Lager)?
  ingredientAvailable(ing, station) {
    if (ing !== 'broetchen' && this.stage.ingredients && !this.stage.ingredients.includes(ing)) return false;
    if (!this.isTracked(ing)) return true;
    if (station && (this.stationSupply(station.id)[ing] || 0) > 0) return true;
    if ((this.loc.storage[ing] || 0) > 0) return true;
    for (const s of this.stations.values()) if ((this.stationSupply(s.id)[ing] || 0) > 0 && stationInputs(s, this).includes(ing)) return true;
    return false;
  }
  recipeAvailable(rec) {
    const bs = this.burgerStation();
    if (!bs) return false;
    for (const ing of ['broetchen', ...rec.layers]) if (!this.ingredientAvailable(ing, bs)) return false;
    return true;
  }
  qualityMul(stationType) {
    let m = 1;
    for (const s of this.stations.values()) if (s.built && s.type === stationType) m = Math.max(m, 1 + (this.stationUpgrades(s.id).gewinn || 0) * STATION_UPGRADES.gewinn.effect);
    return m;
  }
  productInfo(pid) {
    const pl = this.priceLevel();
    const locMul = this.milestoneMul() * (this.stage.fairMul || 1) * (this.loc.effects.fairMul || 1);
    if (pid.startsWith('b:')) {
      const rec = this.recipe(pid.slice(2));
      if (!rec) return null;
      const { taste } = computeTaste(rec.layers);
      const cost = recipeCost(rec.layers, pl, this.supply ? this.supply.discount() : 0);
      const rawCost = recipeCost(rec.layers, pl, 0);
      const q = this.qualityMul(this.burgerStation() && this.burgerStation().type === 'assembly' ? 'assembly' : 'grill');
      const fair = Math.max(1, Math.round(rawCost / ECON.FAIR_SHARE * tasteFactor(taste) * locMul * q));
      return { pid, kind: 'burger', name: rec.name, recipe: rec, taste, cost, fair };
    }
    const sp = SIDE_PRODUCTS[pid];
    if (!sp) return null;
    let rawCost = 0;
    for (const ing in sp.inputs) rawCost += INGREDIENTS[ing].cost * sp.inputs[ing] * pl;
    const q = this.qualityMul(sp.station);
    const fair = Math.max(1, Math.round(rawCost / ECON.FAIR_SHARE * tasteFactor(sp.taste) * locMul * q));
    return { pid, kind: sp.kind, name: sp.name, taste: sp.taste, cost: rawCost * (1 - (this.supply ? this.supply.discount() : 0)), fair };
  }
  priceOf(pid, info) {
    info = info || this.productInfo(pid);
    if (!info) return 0;
    // Bis Level 4 im Van: fester Preis (fairer Preis)
    const pr = this.loc.menu.prices[pid];
    if (pr && pr.manual && this.pricingUnlocked()) return Math.max(1, Math.round(pr.value));
    return info.fair;
  }
  pricingUnlocked() { return this.stage.id !== 'van' || this.loc.level >= 4; }
  sideAvailable(pid) {
    const sp = SIDE_PRODUCTS[pid];
    const st = [...this.stations.values()].find(s => s.built && s.type === sp.station);
    if (!st) return false;
    if (st.out.count(it => it.p === pid) > 0) return true;
    for (const ing in sp.inputs) if (!this.ingredientAvailable(ing, st)) return false;
    return true;
  }
  sideOnMenu(pid) {
    const sp = SIDE_PRODUCTS[pid];
    if (![...this.stations.values()].some(s => s.built && s.type === sp.station)) return false;
    const off = this.loc.menu.sidesOff || {};
    return !off[pid];
  }
  offers() {
    if (this.offersCache) return this.offersCache;
    const out = [];
    for (const rec of this.menuBurgers()) {
      const pid = 'b:' + rec.id;
      const info = this.productInfo(pid);
      if (!info) continue;
      out.push({ ...info, price: this.priceOf(pid, info), available: this.recipeAvailable(rec) });
    }
    for (const pid of Object.keys(SIDE_PRODUCTS)) {
      if (!this.sideOnMenu(pid)) continue;
      const info = this.productInfo(pid);
      out.push({ ...info, price: this.priceOf(pid, info), available: this.sideAvailable(pid) });
    }
    this.offersCache = out;
    return out;
  }
  klassikerInfo() { return this.productInfo('b:klassiker'); }
  customerMix() { return this.stage.customerMix || { normalo: 1 }; }
  boardLines() { return this.offers().filter(o => o.kind === 'burger').map(o => ({ name: o.name, price: o.price, soldOut: !o.available })); }
  storageFill() { return this.supply ? this.supply.fill() : 0; }

  // Bedarf: offene Bestellungen minus vorhandene Produkte
  existing(pid) {
    let n = 0;
    const f = it => it.p === pid;
    for (const s of this.stations.values()) n += s.out.count(f);
    for (const c of this.world.counters) n += c.items.count(f);
    n += this.player.stack.count(f);
    for (const w of this.workers.list) n += w.stack.count(f);
    return n;
  }
  demand(pid) {
    let n = 0;
    for (const c of this.customers.list) if (c.order && !c.paid && (c.state === 'queue' || c.state === 'counter')) for (const x of c.remaining()) if (x === pid) n++;
    return n;
  }
  chooseProduction(st) {
    const sup = this.stationSupply(st.id);
    const has = ing => !this.isTracked(ing) || (sup[ing] || 0) > 0;
    if ((st.type === 'grill' && st.mode === 'burger') || st.type === 'assembly') {
      const cands = this.menuBurgers().filter(r => ['broetchen', ...r.layers].every(i => (st.type === 'assembly' && i === 'patty') ? (sup.pattyFertig || 0) > 0 : has(i)));
      if (!cands.length) return null;
      let best = null, bestN = 0;
      for (const r of cands) {
        const pid = 'b:' + r.id;
        const out = this.demand(pid) - this.existing(pid);
        if (out > bestN) { bestN = out; best = r; }
      }
      if (!best) {
        // kleiner Vorrat: Bestseller oder Klassiker
        let total = 0;
        for (const r of cands) total += this.existing('b:' + r.id);
        if (total >= 2) return null;
        best = cands.slice().sort((a, b) => ((this.loc.stats['b:' + b.id] || {}).sold || 0) - ((this.loc.stats['b:' + a.id] || {}).sold || 0))[0];
      }
      const time = (st.def.baseTime + TASTE.LAYER_TIME * best.layers.length) * (st.type === 'assembly' ? 1 : 1);
      return { k: 'burger', pid: 'b:' + best.id, layers: best.layers.slice(), time };
    }
    if (st.type === 'grill' && st.mode === 'patty') {
      if (!has('patty')) return null;
      // nicht endlos Patties braten: Bedarf an Burgern + kleiner Vorrat
      let patties = this.existing('patty');
      for (const a of this.stations.values()) if (a.type === 'assembly') patties += (this.stationSupply(a.id).pattyFertig || 0);
      let burgerDemand = 0;
      for (const r of this.menuBurgers()) { const pid = 'b:' + r.id; burgerDemand += Math.max(0, this.demand(pid) - this.existing(pid)) * r.layers.filter(l => l === 'patty' || l === 'premium').length; }
      if (patties >= burgerDemand + 4) return null;
      return { k: 'patty', pid: 'patty', layers: ['patty'], time: st.def.baseTime };
    }
    const prodId = st.def.product;
    if (!prodId) return null;
    const sp = SIDE_PRODUCTS[prodId];
    if (!this.sideOnMenu(prodId)) return null;
    for (const ing in sp.inputs) if (!has(ing)) return null;
    return { k: prodId, pid: prodId, time: st.def.baseTime };
  }
  consume(st, prod) {
    const sup = this.stationSupply(st.id);
    const use = ing => { if (this.isTracked(ing)) { sup[ing] = Math.max(0, (sup[ing] || 0) - 1); this.supply.noteUsage(ing, 1); } };
    if (prod.k === 'burger') {
      if (st.type === 'assembly') sup.pattyFertig = Math.max(0, (sup.pattyFertig || 0) - 1);
      for (const ing of ['broetchen', ...prod.layers]) { if (st.type === 'assembly' && ing === 'patty') continue; use(ing); }
    } else if (prod.k === 'patty') use('patty');
    else { const sp = SIDE_PRODUCTS[prod.pid]; for (const ing in sp.inputs) use(ing); }
    this.offersCache = null;
  }
  needsEmergency() {
    if (!this.isTracked('patty')) return false;
    const rec = KLASSIKER;
    const bs = this.burgerStation();
    if (!bs) return false;
    const missing = ['broetchen', ...rec.layers].filter(i => !this.ingredientAvailable(i, bs));
    if (!missing.length) return false;
    if (this.supply.pendingFor(missing)) return false;
    return this.state.money < this.supply.cheapestPackage(missing);
  }
  emergencyProduct() { return { k: 'burger', pid: 'b:klassiker', layers: KLASSIKER.layers.slice(), time: 1 }; }

  earn(amount, wx, wy, wz = 40, opts = {}) {
    amount = Math.max(0, amount);
    this.state.money += amount;
    this.state.totalEarned += amount;
    this.loc.earnedWindow = (this.loc.earnedWindow || 0) + amount;
    const s = this.rd.toScreen(wx, wy, wz);
    const n = clamp(Math.round(Math.log2(amount + 1)), 2, 9);
    for (let i = 0; i < n; i++) this.coins.add(s.x + rand(-8, 8), s.y + rand(-8, 8), i * 0.04, () => { this.audio.coin(); this.ui.moneyPulse(); });
    if (!opts.silent) this.popups.add(wx, wy, wz + 10, '+' + this.ui.fmt(amount), { icon: 'coin' });
    this.ui.setMoney(this.state.money);
    this.checkAchievements();
  }
  spend(amount) {
    if (this.state.money + 1e-6 < amount) return false;
    this.state.money -= amount;
    this.ui.setMoney(this.state.money);
    return true;
  }

  onOrder(c) { this.state.tutorial.firstOrder = true; }
  onReject(c, res) {
    this.state.counters.rejected++;
    if (res.wucher) this.loc.reputation += REPUTATION.REJECT_WUCHER;
    this.audio.reject();
  }
  completeSale(c, counter) {
    const o = c.order;
    const tipBase = o.total * ECON.TIP_MAX * CUSTOMER_TYPES[c.type].tipMul * (c.regular ? 1.6 : 1);
    const waitFactor = clamp(1 - c.waitT / (CUSTOMERS_WAIT * c.patience), 0, 1);
    const tip = Math.round(tipBase * waitFactor * rand(0.3, 1) * (this.event ? EVENTS.TIP_MUL : 1));
    const amount = Math.round((o.total + tip) * this.incomeMul());
    this.earn(amount, c.x, c.y, 46);
    this.audio.ding();
    this.audio.pay();
    // Statistik, Ruf
    let worst = 0, bestTaste = 0;
    for (const l of o.lines) {
      const paid = l.o.price * (o.isCombo ? (1 - this.loc.menu.combo.discount) : 1);
      addStat(this.loc.stats, l.o.pid, paid, l.o.cost);
      worst = Math.max(worst, l.r);
      if (l.o.kind === 'burger') bestTaste = Math.max(bestTaste, l.o.taste);
      const z = priceZone(l.r).id;
      let d = z === 'schnaeppchen' ? REPUTATION.SALE_SCHNAEPPCHEN : z === 'fair' ? REPUTATION.SALE_FAIR : z === 'teuer' ? REPUTATION.SALE_TEUER : REPUTATION.SALE_WUCHER;
      if (l.o.kind === 'burger') { if (l.o.taste >= 70) d += REPUTATION.TASTE_GOOD; if (l.o.taste < 35) d += REPUTATION.TASTE_BAD; }
      this.loc.reputation += d;
    }
    this.state.counters.sold += o.items.length;
    this.state.counters.customers++;
    const burgers = o.items.filter(x => x.startsWith('b:')).length;
    this.state.counters.burgers += burgers;
    // Reaktion
    if (worst > 1.8) { c.react('angry'); c.mood = -0.3; if (c.type === 'goenner') this.unlock('wucherer'); }
    else if (worst > 1.3) { c.react('frown'); c.mood = 0; }
    else if (bestTaste >= 65 || worst < 0.8) { c.react('heart'); c.mood = 1; this.audio.happy(); }
    else { c.react('thumb'); c.mood = 0.7; }
    this.customers.afterSale(c);
    this.checkMilestones();
    this.offersCache = null;
  }

  // ---------------------------------------------------------------------------
  // Bauplätze (Monkey-Mart-Prinzip: draufstellen, Münzen fließen hinein)
  // ---------------------------------------------------------------------------
  refreshBuildSpots() {
    const done = this.loc.builds;
    const list = [];
    for (const b of this.stage.builds || []) {
      if (done[b.id]) continue;
      if (b.after && !done[b.after]) continue;
      let rect;
      if (b.spot === 'station') {
        const s = this.stations.get(b.unlock);
        rect = s.zone ? { ...s.zone } : { ...s.r };
      } else {
        const c = Pt(b.spot);
        rect = { x: c.x - T * 0.72, y: c.y - T * 0.5, w: T * 1.44, d: T * 1.0 };
      }
      // Nicht auf demselben Fleck wie der gerade abgeschlossene Kauf erscheinen
      const lr = this.lastBuiltRect;
      if (lr && b.spot !== 'station' && this.stage.spotAlt && Math.abs(lr.x - rect.x) < 4 && Math.abs(lr.y - rect.y) < 4) {
        const c = Pt(this.stage.spotAlt);
        rect = { x: c.x - T * 0.72, y: c.y - T * 0.5, w: T * 1.44, d: T * 1.0 };
      }
      const old = (this.buildSpots || []).find(x => x.def.id === b.id);
      // Steht der Spieler beim Erscheinen schon drauf, ist das Pad "entwaffnet"
      const p = this.player;
      list.push(old || { def: b, rect, appear: 0, stand: 0, coinT: 0, glow: 0, armed: !(p && inRect(p.x, p.y, rect)) });
    }
    this.buildSpots = list;
  }
  // Welche sichtbaren Ausbauten (visual) gehören zu diesem Standort?
  computeVisuals() {
    const v = new Set();
    for (const b of this.stage.builds || []) if (this.loc.builds[b.id] && b.visual) v.add(b.visual);
    this.world.visuals = v;
    // Linie der Vorderfront für die Wimpelkette
    let x0 = Infinity, x1 = -Infinity, y = 0;
    for (const st of this.world.statics) if (['counter', 'lowwall', 'vanfront', 'window'].includes(st.type)) { x0 = Math.min(x0, st.r.x); x1 = Math.max(x1, st.r.x + st.r.w); y = Math.max(y, st.r.y + st.r.d); }
    this.world.frontLine = x0 < x1 ? { x0, x1, y } : null;
  }
  // Entwickler-Check: jeder Ausbau braucht eine sichtbare Änderung
  checkVisuals() {
    for (const [id, st] of Object.entries(STAGES)) for (const b of st.builds || []) if (!b.visual) console.warn('Ausbau ohne visual:', id, b.id);
  }
  buildCost(b) { return Math.round(b.cost * (1 - this.franchisePerk('rabatt') * 0.05)); }
  updateBuildSpots(dt) {
    const p = this.player;
    for (const sp of this.buildSpots) {
      sp.appear = Math.min(1, sp.appear + dt / 0.45);
      const cost = this.buildCost(sp.def);
      const paid = this.loc.paid[sp.def.id] || 0;
      const inside = inRect(p.x, p.y, sp.rect) && !this.cutscene;
      sp.glow = approach(sp.glow, inside && sp.armed ? 1 : 0, dt, 0.1);
      if (!inside) { sp.stand = 0; sp.armed = true; continue; }
      if (!sp.armed) continue; // erst verlassen und neu betreten
      sp.stand += dt;
      if (sp.stand < 0.4) continue;
      if (this.state.money < 0.5) { if (sp.stand > 0.3 && !sp.warned) { sp.warned = true; this.audio.error(); } continue; }
      const rate = Math.max(cost / ECON.BUILD_PAY_TIME, ECON.BUILD_PAY_MIN_RATE);
      const amt = Math.min(rate * dt, this.state.money, cost - paid);
      if (amt <= 0) continue;
      this.state.money -= amt;
      this.loc.paid[sp.def.id] = paid + amt;
      this.ui.setMoney(this.state.money, true);
      sp.coinT -= dt;
      if (sp.coinT <= 0) {
        sp.coinT = 0.06;
        const c = { x: sp.rect.x + sp.rect.w / 2, y: sp.rect.y + sp.rect.d / 2 };
        this.sink({ k: 'coin' }, { x: p.x, y: p.y, z: 30 }, { x: c.x, y: c.y, z: 4 });
        this.audio.pay(Math.floor(paid / cost * 8));
      }
      if (this.loc.paid[sp.def.id] >= cost - 0.01) this.completeBuild(sp);
    }
  }
  completeBuild(sp) {
    const b = sp.def;
    this.lastBuiltRect = { ...sp.rect };
    // alle Pads, auf denen der Spieler gerade steht, entwaffnen
    for (const o of this.buildSpots) if (inRect(this.player.x, this.player.y, o.rect)) o.armed = false;
    this.loc.builds[b.id] = true;
    delete this.loc.paid[b.id];
    let focus = { x: sp.rect.x + sp.rect.w / 2, y: sp.rect.y + sp.rect.d / 2 };
    const unlocks = b.unlock ? (Array.isArray(b.unlock) ? b.unlock : [b.unlock]) : [];
    for (const id of unlocks) {
      const s = this.stations.get(id);
      if (!s) continue;
      s.built = true; s.popT = 0; this.loc.built[id] = true;
      if (s.solid) s.solid.off = false;
      focus = { x: s.cx, y: s.cy };
      // Startvorrat für neue Station
      for (const ing of stationInputs(s, this)) if (this.isTracked(ing)) this.stationSupply(id)[ing] = s.stockCap();
      this.fx.dust(s.cx, s.cy + s.r.d / 2, 10);
      this.fx.confetti(s.cx, s.cy, 30, 26, [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen]);
    }
    if (unlocks.length) this.world.rebuildNav();
    if (b.effect) {
      const e = this.loc.effects;
      for (const k in b.effect) {
        const v = b.effect[k];
        if (k === 'serveSlots') e.serveSlots = Math.max(e.serveSlots || 1, v);
        else if (k === 'queueCap') e.queueCap = (e.queueCap || 0) + v;
        else if (k === 'spawnMul') e.spawnMul = (e.spawnMul || 1) * v;
        else if (k === 'fairMul') e.fairMul = (e.fairMul || 1) * v;
        else if (k === 'storageBonus') e.storageBonus = (e.storageBonus || 0) + v;
        else if (k === 'reputationBonus') this.loc.reputation = Math.min(REPUTATION.MAX, this.loc.reputation + v * 2);
        else e[k] = v;
      }
    }
    if (b.counter) {
      const cn = this.world.counters.find(c => c.id === b.counter);
      if (cn) { cn.active = true; this.loc.countersActive[cn.id] = true; focus = { x: cn.zone.x + cn.zone.w / 2, y: cn.zone.y }; this.fx.confetti(focus.x, focus.y, 40, 26, [P.rot, P.gelb, P.tuerkis]); }
    }
    if (b.hire) this.workers.hire(b.hire);
    // sichtbare Änderung am betroffenen Objekt hervorheben
    this.computeVisuals();
    const c0 = this.world.counters.find(cc => cc.active !== false && cc.kind !== 'drivein') || this.world.counters[0];
    const stationOf = type => [...this.stations.values()].find(x => x.built && x.type === type);
    if (b.visual === 'window' || b.visual === 'packaging') { c0.popT = 0; focus = { x: c0.display.x + c0.display.w / 2, y: c0.display.y }; }
    else if (b.visual === 'queue') { this.queuePopT = 0; const qp = this.customers.queuePos(c0, 4); focus = { x: qp.x, y: qp.y }; }
    else if (b.visual === 'tuning') { const cab = this.world.statics.find(x => x.type === 'cab'); if (cab) focus = { x: cab.r.x, y: cab.r.y + cab.r.d / 2 }; this.fx.sparkle(focus.x, focus.y, 60, 16); }
    else if (b.visual === 'shelf') { const st0 = stationOf('storage'); if (st0) { st0.popT = 0.45; st0.shineT = 0; focus = { x: st0.cx, y: st0.cy }; } }
    else if (b.visual === 'autoorder') { const st0 = stationOf('pc'); if (st0) { st0.popT = 0.45; focus = { x: st0.cx, y: st0.cy }; } }
    else if (b.visual === 'bunting' && this.world.frontLine) { this.buntingPopT = 0; const fl = this.world.frontLine; focus = { x: (fl.x0 + fl.x1) / 2, y: fl.y }; }
    else if (b.visual === 'golden') { const sg = this.world.statics.find(x => x.type === 'sign'); if (sg) { focus = { x: sg.r.x + sg.r.w / 2, y: sg.r.y + 60 }; this.world.signFx = { shine: 0 }; this.tweens.to(this.world.signFx, { shine: 1 }, 0.8, Ease.inOutCubic, { onDone: () => { this.world.signFx = {}; } }); } }
    if (!unlocks.length) { this.fx.dust(focus.x, focus.y, 10); this.fx.confetti(focus.x, focus.y, 40, 24, [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen]); }
    this.audio.build();
    this.shake(3);
    this.fx.confetti(focus.x, focus.y, 20, 18, [P.rot, P.gelb, P.tuerkis, P.orange]);
    if (b.level) this.levelUp(b.level);
    else this.ui.toast(b.name + ' gekauft!', 'good');
    this.focusCamera(focus.x, focus.y);
    this.refreshBuildSpots();
    this.offersCache = null;
    this.checkAchievements();
    this.save();
  }
  levelUp(lvl) {
    this.loc.level = lvl;
    setTimeout(() => this.empire.checkStars(), 2600);
    this.applyTracked(false);
    this.audio.levelup();
    this.slowMo();
    this.zoomPulse(0.05);
    this.screenFx.screenConfetti(this.rd.w, this.rd.h, this.mobile ? 50 : 90, [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen, P.orange]);
    const info = this.levelInfo(lvl);
    this.ui.banner('Level ' + lvl + '!', info);
    this.announceNew();
    if (this.stage.next && lvl >= this.stage.next.level) this.ui.toast('Maximalstufe erreicht! Der Umzug ist freigeschaltet.', 'good');
  }
  // Neu freigeschaltete Systeme: Toast und pulsierender Pfeil zum Objekt
  announceNew() {
    const st = id => this.stations.get(id);
    const lastBuild = (this.stage.builds || []).filter(b => this.loc.builds[b.id] && b.level === this.loc.level)[0];
    const items = [];
    if (lastBuild) {
      const un = lastBuild.unlock ? [].concat(lastBuild.unlock) : [];
      if (un.includes('pc')) items.push(['Neu: Einkauf am Laptop. Bestelle hier Zutaten!', st('pc')]);
      if (un.includes('board')) items.push(['Neu: Burger-Editor an der Menütafel', st('board')]);
      if (lastBuild.counter === 'drivein') items.push(['Neu: Drive-in-Fenster für Autos', this.world.counters.find(c => c.id === 'drivein')]);
      if (lastBuild.counter && lastBuild.counter !== 'drivein') items.push(['Neu: zweite Kasse geöffnet', this.world.counters.find(c => c.id === lastBuild.counter)]);
      if (lastBuild.visual === 'autoorder') items.push(['Neu: Auto-Nachbestellung am PC', st('pc')]);
    }
    items.forEach(([text, obj], i) => {
      setTimeout(() => this.ui.toast(text, 'good', null, 4), 1500 + i * 600);
      if (obj && i === 0) {
        const pos = obj.zoneCenter ? obj.zoneCenter() : { x: obj.zone.x + obj.zone.w / 2, y: obj.zone.y + obj.zone.d / 2 };
        this.tempHint = { ...pos, text: text.replace(/^Neu: /, '').replace(/\..*$/, ''), until: this.time + 9 };
      }
    });
  }
  levelInfo(lvl) {
    if (this.stage.id === 'van') return ['', '', 'Einkauf: Bestelle Zutaten am Laptop', 'Dein erster Helfer ist da', 'Eigene Burger an der Menütafel', 'Der Umzug in eine Bude ist möglich'][lvl] || '';
    return this.stage.levelText ? this.stage.levelText[lvl] || '' : '';
  }

  // ---------------------------------------------------------------------------
  // Upgrades (Stationen, Theke, Mitarbeiter, eigene Figur)
  // ---------------------------------------------------------------------------
  costMul() { return (this.stage.costMul || 1) * (1 - this.franchisePerk('rabatt') * 0.05); }
  stationUpgradeCost(s, stat) {
    const lvl = this.stationUpgrades(s.id)[stat] || 0;
    return Math.round(STATION_UPGRADES.base[stat] * this.costMul() * Math.pow(STATION_UPGRADES.costFactor, lvl) * (s.type === 'storage' ? 0.8 : 1));
  }
  buyStationUpgrade(s, stat) {
    const u = this.stationUpgrades(s.id);
    if ((u[stat] || 0) >= STATION_UPGRADES[stat].max) return false;
    const cost = this.stationUpgradeCost(s, stat);
    if (!this.spend(cost)) return false;
    u[stat] = (u[stat] || 0) + 1;
    s.shineT = 0; s.popT = 0.55;
    this.fx.sparkle(s.cx, s.cy, (s.def.h || 30) + 10, 10);
    this.offersCache = null;
    this.save();
    return true;
  }
  counterCap(c) { return 10 + (this.stationUpgrades('counter:' + c.id).kapazitaet || 0) * 3; }
  counterUpgradeCost(c) { const lvl = this.stationUpgrades('counter:' + c.id).kapazitaet || 0; return Math.round(STATION_UPGRADES.counterBase * this.costMul() * Math.pow(STATION_UPGRADES.costFactor, lvl)); }
  buyCounterUpgrade(c) {
    const u = this.stationUpgrades('counter:' + c.id);
    if ((u.kapazitaet || 0) >= STATION_UPGRADES.kapazitaet.max) return false;
    if (!this.spend(this.counterUpgradeCost(c))) return false;
    u.kapazitaet = (u.kapazitaet || 0) + 1;
    this.save();
    return true;
  }
  workerUpgradeCost(w, stat) { return Math.round(WORKER_UPGRADES.base[stat] * this.costMul() * Math.pow(WORKER_UPGRADES.costFactor, w.up[stat] || 0)); }
  buyWorkerUpgrade(w, stat) {
    if ((w.up[stat] || 0) >= WORKER_UPGRADES[stat].max) return false;
    if (!this.spend(this.workerUpgradeCost(w, stat))) return false;
    w.up[stat] = (w.up[stat] || 0) + 1;
    w.anim.hop(4);
    this.fx.sparkle(w.x, w.y, 40, 8);
    this.save();
    return true;
  }
  playerUpgradeCost(stat) { const u = PLAYER.UPGRADES[stat]; return Math.round(u.base * Math.pow(u.factor, this.state.player[stat] || 0) * Math.max(1, (this.stage.costMul || 1) * 0.5)); }
  buyPlayerUpgrade(stat) {
    if ((this.state.player[stat] || 0) >= PLAYER.UPGRADES[stat].max) return false;
    if (!this.spend(this.playerUpgradeCost(stat))) return false;
    this.state.player[stat] = (this.state.player[stat] || 0) + 1;
    this.player.anim.hop(5);
    this.fx.sparkle(this.player.x, this.player.y, 40, 10);
    this.save();
    return true;
  }
  anyUpgradeAffordable() {
    const m = this.state.money;
    for (const s of this.stations.values()) {
      if (!s.built || s.def.deco || ['pc', 'board', 'delivery'].includes(s.type)) continue;
      for (const stat of (s.type === 'storage' ? ['kapazitaet'] : ['tempo', 'kapazitaet', 'gewinn'])) {
        if ((this.stationUpgrades(s.id)[stat] || 0) < STATION_UPGRADES[stat].max && this.stationUpgradeCost(s, stat) <= m) return true;
      }
    }
    return false;
  }
  bestTaste() { let b = 0; for (const r of Object.values(this.state.recipes)) b = Math.max(b, computeTaste(r.layers).taste); return b; }

  // Nächstes Ziel für den Balken oben
  currentGoal() {
    const m = this.state.money;
    let best = null;
    for (const sp of this.buildSpots) {
      const left = this.buildCost(sp.def) - (this.loc.paid[sp.def.id] || 0);
      if (!best || left < best.left) best = { left, sp };
    }
    if (best) {
      const cost = this.buildCost(best.sp.def);
      const paid = this.loc.paid[best.sp.def.id] || 0;
      const nm = best.sp.def.name.replace(/^Level \d+: /, '');
      return { text: nm + ' · ' + (paid > 0 ? 'noch ' : '') + this.ui.fmt(Math.ceil(best.left)), p: (paid + m) / cost, icon: best.sp.def.icon || 'star' };
    }
    const nx = this.nextStageInfo();
    if (nx) return { text: nx.ready ? nx.title + ' · ' + this.ui.fmt(nx.cost) : nx.title, p: nx.p, icon: nx.ready ? 'up' : 'lock' };
    return { text: this.stage.name + ' · Level ' + this.loc.level, p: 1, icon: 'star' };
  }
  // Aufstieg zur nächsten Etappe
  nextStageInfo() {
    const nx = this.stage.next;
    if (!nx) return null;
    const ready = this.loc.level >= nx.level;
    const m = this.state.money;
    const left = Math.max(0, nx.cost - m);
    return {
      title: nx.text, cost: nx.cost, ready,
      cond: 'Voraussetzung: ' + this.stage.name + ' Level ' + nx.level + (nx.cost ? ' · Kosten ' + this.ui.fmtFull(nx.cost) + ' Münzen' : ''),
      p: ready ? m / nx.cost : this.loc.level / nx.level,
      progressText: ready ? (left > 0 ? 'Noch ' + this.ui.fmtFull(left) + ' Münzen' : 'Bereit!') : 'Noch ' + (nx.level - this.loc.level) + ' Level bis zur Freischaltung',
      action: nx.stage === 'worldmap' ? 'Weltkarte öffnen' : 'Umziehen',
      go: () => this.moveToStage(nx.stage, nx.cost),
    };
  }
  openWorldMap(focus) { this.worldmap.open(focus); }
  ingredientName(id) { return (INGREDIENTS[id] || {}).name || id; }
  moveToStage(id, cost) {
    if (id === 'worldmap') { this.openWorldMap(); return; }
    if (!STAGES[id]) { this.ui.toast('Diese Etappe ist noch im Bau. Schau bald wieder vorbei!', 'warn'); return; }
    if (!this.spend(cost)) return;
    this.startStageCutscene(id);
  }
  startStageCutscene(id) { startStageMove(this, id); }
  // Neu beginnen: zuerst jedes Speichern sperren (auch beforeunload/visibilitychange),
  // dann einen frischen Spielstand mit den alten Einstellungen schreiben und neu laden.
  resetGame() {
    this.noSave = true;
    const settings = this.state.settings;
    const flags = this.state.flags;
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith('burger-imperium')) localStorage.removeItem(k);
      const fresh = newState();
      fresh.settings = settings;
      if (flags) fresh.flags = { homescreenHint: flags.homescreenHint, audioHint: flags.audioHint };
      localStorage.setItem(SAVE_KEY, JSON.stringify(fresh));
    } catch (e) { /* egal */ }
    location.reload();
  }

  // ---------------------------------------------------------------------------
  // Ereignisse, Meilensteine, Achievements
  // ---------------------------------------------------------------------------
  updateEvents(dt) {
    if (!this.started) return;
    if (this.event) {
      this.event.t -= dt;
      if (this.event.t <= 0) { this.event = null; this.ui.toast('Der Ansturm ist vorbei.', 'info'); this.eventT = rand(EVENTS.INTERVAL_MIN, EVENTS.INTERVAL_MAX); }
      return;
    }
    if (this.loc.level < 2) return;
    this.eventT -= dt;
    if (this.eventT <= 0) {
      const names = this.stage.events || ['Ansturm!'];
      this.event = { name: pick(names), t: EVENTS.DURATION };
      this.ui.banner(this.event.name, 'Mehr Kunden und doppeltes Trinkgeld für ' + EVENTS.DURATION + ' Sekunden');
      this.audio.levelup();
    }
  }
  checkMilestones() {
    for (const m of MILESTONES) {
      if (this.state.milestones[m.id] || this.state.counters.burgers < m.sold) continue;
      this.state.milestones[m.id] = true;
      this.ui.banner('Meilenstein!', m.text + ' · fairer Preis +' + Math.round(m.bonus * 100) + ' %');
      this.screenFx.screenConfetti(this.rd.w, this.rd.h, 60, [P.gelb, P.orange, P.rot]);
      this.audio.levelup(); this.slowMo(); this.zoomPulse(0.04);
    }
  }
  unlock(id) { this.ui.achievement(id); }
  checkAchievements() { this.ui.checkAchievements(); }

  // ---------------------------------------------------------------------------
  // Hinweise (Tutorial-Pfeile)
  // ---------------------------------------------------------------------------
  updateHints() {
    const tu = this.state.tutorial;
    let h = null;
    const st = id => this.stations.get(id);
    const zc = s => s.zoneCenter();
    const p = this.player;
    if (!this.started) { this.hint = null; return; }
    if (this.tempHint && this.time < this.tempHint.until) { this.hint = this.tempHint; return; }
    if (!tu.picked && st('grill')) { const g = st('grill'); h = { ...zc(g), text: 'Stell dich an den Grill' }; }
    else if (!tu.dropped && p.stack.n > 0) { const c = this.world.counters[0]; h = { x: c.zone.x + c.zone.w / 2, y: c.zone.y + c.zone.d / 2, text: 'Ab zum Fenster' }; }
    else if (!tu.served && this.state.counters.customers === 0 && this.world.counters[0].items.n > 0) { const c = this.world.counters[0]; h = { x: c.zone.x + c.zone.w / 2, y: c.zone.y + c.zone.d / 2, text: 'Kassieren' }; }
    else if (this.loc.level >= 2 && !tu.ordered && st('pc') && st('pc').built) { h = { ...zc(st('pc')), text: 'Zutaten bestellen' }; }
    else if (this.loc.level >= 2 && tu.ordered && !tu.stored && this.supply.zone && this.supply.zone.n > 0) { const d = st('delivery'); h = { x: d.cx, y: d.cy, text: 'Kisten abholen' }; }
    else if (this.loc.level >= 2 && tu.ordered && !tu.stored && p.stack.count(it => it.k === 'crate') > 0) { h = { ...zc(st('storage')), text: 'Ins Lager bringen' }; }
    else if (this.loc.level >= 4 && !tu.editor && st('board') && st('board').built) { h = { ...zc(st('board')), text: 'Eigenen Burger bauen' }; }
    else if ((h = this.logisticsHint())) { /* freundlicher Hinweis bei fehlenden Zutaten */ }
    else {
      // bezahlbarer Bauplatz
      const sp = this.buildSpots.find(s => this.state.money >= this.buildCost(s.def) - (this.loc.paid[s.def.id] || 0) && this.state.counters.customers < 40);
      if (sp && this.loc.level <= 2 && !this.loc.builds[sp.def.id]) h = { x: sp.rect.x + sp.rect.w / 2, y: sp.rect.y + sp.rect.d / 2, text: sp.def.name + ' kaufen' };
    }
    if (this.state.counters.customers > 0) tu.served = true;
    this.hint = h;
  }

  // Fehlt eine Zutat? Dann zeigt ein Pfeil, was zu tun ist (Kisten holen, Lager, PC).
  logisticsHint() {
    this.logT = (this.logT || 0) - 1 / 60;
    if (this.logT > 0) return this.logHint;
    this.logT = 0.5;
    this.logHint = null;
    if (!this.supply.storage()) return null;
    const bs = this.burgerStation();
    const offers = this.offers();
    const soldOut = offers.filter(o => !o.available);
    if (!soldOut.length && !this.stationsStarving()) return null;
    const missing = new Set();
    for (const s of this.stations.values()) for (const n of s.needs()) if (n.ratio === 0) missing.add(n.ing);
    for (const o of soldOut) if (o.recipe) for (const i of ['broetchen', ...o.recipe.layers]) if (!this.ingredientAvailable(i, bs)) missing.add(i);
    if (!missing.size) return null;
    const ing = [...missing][0];
    const name = (INGREDIENTS[ing] || {}).name || ing;
    const st = id => this.stations.get(id);
    const crateWaiting = this.supply.zone && this.supply.zone.items.some(it => missing.has(it.ing));
    const hasLager = [...missing].some(i => (this.loc.storage[i] || 0) > 0);
    const hasStocker = this.workers.list.some(w => w.role === 'auffueller');
    const hasWarehouse = this.workers.list.some(w => w.role === 'lagerarbeiter');
    const d = [...this.stations.values()].find(s => s.type === 'delivery');
    if (crateWaiting && !hasWarehouse && d) this.logHint = { x: d.cx, y: d.cy, text: 'Kisten abholen: ' + name };
    else if (hasLager && !hasStocker) this.logHint = { ...st('storage').zoneCenter(), text: name + ' aus dem Lager holen' };
    else if (!hasLager && !this.supply.pendingFor([...missing]) && st('pc')) this.logHint = { ...st('pc').zoneCenter(), text: name + ' bestellen' };
    return this.logHint;
  }
  stationNeeds(ing) { for (const s of this.stations.values()) if (s.built && s.isProducer && s.needs().some(n => n.ing === ing && n.missing >= 1)) return s; return null; }
  stationsStarving() { for (const s of this.stations.values()) if (s.built && s.isProducer && s.needs().some(n => n.ratio === 0)) return true; return false; }

  // ---------------------------------------------------------------------------
  // Zeichnen
  // ---------------------------------------------------------------------------
  render(alpha) {
    const rd = this.rd, c = rd.ctx;
    // Verpackungen mit Namen (ab Bude Level 6, danach überall)
    const packOn = Object.values(this.state.locs).some(l => l.effects && l.effects.packaging);
    const ini = (this.state.name || 'B').trim().charAt(0).toUpperCase();
    if (packOn !== this._packOn || ini !== this._packIni) { this._packOn = packOn; this._packIni = ini; setPackaging(packOn ? { initial: ini } : null); }
    // Interpolation
    this.player.interp(alpha);
    for (const cu of this.customers.list) cu.interp(alpha);
    for (const w of this.workers.list) w.interp(alpha);
    this.supply.interp(alpha);
    rd.beginScreen();
    c.fillStyle = this.stage.outside || '#5FBF3F';
    c.fillRect(0, 0, rd.w, rd.h);
    rd.beginWorld();
    rd.drawFloor(this.stage.id + ':' + (this.loc.effects.floorRev || 0), (g, x0, y0, x1, y1) => this.world.paint(g, x0, y0, x1, y1), this.world.ext || this.world.bounds);
    // bewegliche Bodenflächen (Van-Boden)
    if (this.world.driveX) { c.save(); c.translate(this.world.driveX, this.world.driveBob || 0); this.world.paintDynamic(c); c.restore(); }
    else this.world.paintDynamic(c);
    // Zonen am Boden
    const t = this.time;
    this.drawQueueMarks(rd, t);
    if (this.world.visuals && this.world.visuals.has('tuning')) {
      const cab = this.world.statics.find(x => x.type === 'cab');
      const back = this.world.statics.find(x => x.s && x.s.part === 'vanBack');
      if (cab && back) {
        c.save(); c.translate(this.world.driveX || 0, 0);
        const x0 = back.r.x, x1 = cab.r.x + cab.r.w, y1 = cab.r.y + cab.r.d;
        const glow = 0.35 + 0.15 * Math.sin(t * 3);
        c.fillStyle = `rgba(175,82,222,${glow})`;
        c.beginPath(); c.ellipse((x0 + x1) / 2, y1 * GY + 4, (x1 - x0) / 2 + 10, 14, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
    this.supply.drawFloor(rd, t);
    if (!this.cutscene) {
      for (const s of this.stations.values()) s.drawZone(rd, t);
      for (const cn of this.world.counters) if (cn.active !== false) cn.drawZone(rd, t);
      this.drawBuildSpotsFloor(rd, t);
    }
    // Schatten
    const vs = rd.viewRect(60);
    for (const s of this.world.statics) {
      if (s.r.x > vs.x1 || s.r.x + s.r.w < vs.x0 || s.r.y > vs.y1 || s.r.y + s.r.d < vs.y0) continue;
      if (s.shadow) s.shadow(rd); else if (s.h) rd.shadowRect(s.r.x, s.r.y, s.r.w, s.r.d, s.h);
    }
    for (const s of this.stations.values()) s.drawShadow(rd);
    if (!this.cutscene || !this.cutscene.hideChars) this.player.drawShadow(rd);
    for (const cu of this.customers.list) cu.drawShadow(rd);
    for (const w of this.workers.list) w.drawShadow(rd);
    this.supply.drawShadows(rd);
    // Y-sortierte Objekte
    const list = this.drawList || (this.drawList = []);
    list.length = 0;
    const vr = rd.viewRect(60);
    for (const s of this.world.statics) {
      if (s.r.x > vr.x1 || s.r.x + s.r.w < vr.x0 || s.r.y > vr.y1 || s.r.y + s.r.d + (s.h || 0) / GY < vr.y0) continue;
      list.push({ sortY: s.sortY, kind: 'static', ent: s });
    }
    for (const s of this.stations.values()) if (s.built) list.push({ sortY: s.def.deco ? s.r.y + s.r.d : s.sortY(), kind: 'station', ent: s });
    for (const cn of this.world.counters) list.push({ sortY: cn.display.y + cn.display.d + 0.5, kind: 'counter', ent: cn });
    list.push({ sortY: this.player.ry, kind: 'player', ent: this.player });
    this.customers.drawables(list);
    for (const w of this.workers.list) list.push({ sortY: w.ry, kind: 'worker', ent: w });
    this.supply.drawables(list);
    this.queueDrawables(list);
    if (this.world.visuals && this.world.visuals.has('bunting') && this.world.frontLine) list.push({ sortY: this.world.frontLine.y + 2, kind: 'deco', ent: { draw: r => this.drawBunting(r) } });
    list.sort((a, b) => a.sortY - b.sortY);
    const head = { x: this.player.rx, y: this.player.ry * GY - 38 };
    let afterPlayer = false;
    const cs = this.cutscene;
    const vanParts = this.stage.vanParts;
    const drive = this.world.driveX || 0;
    for (const d of list) {
      if (d.kind === 'player') { afterPlayer = true; if (!cs || !cs.hideChars) d.ent.draw(rd); continue; }
      if (cs && cs.hideChars && d.kind === 'worker') continue;
      // Van fährt in der Zwischensequenz weg
      const moves = drive && (d.kind === 'counter' || (d.kind === 'static' && d.ent.structure) || (d.kind === 'station' && vanParts && vanParts.includes(d.ent.id)));
      // Bauteile fallen mit Overshoot ein
      const ap = d.kind === 'static' && d.ent.appear != null && d.ent.appear < 1 ? d.ent.appear : 1;
      if (ap <= 0) continue;
      if (moves || ap < 1) {
        c.save();
        if (moves) c.translate(drive, this.world.driveBob || 0);
        if (ap < 1) {
          const e = d.ent, ax = rd.px(e.r.x + e.r.w / 2, 0), ay = (e.r.y + e.r.d) * GY;
          const sc = Ease.pop(ap);
          c.translate(ax, ay - (1 - Ease.outCubic(ap)) * 80); c.scale(sc, sc); c.translate(-ax, -ay);
        }
      }
      let alpha2 = 1;
      if (afterPlayer && (d.kind === 'static' || d.kind === 'station')) {
        const e = d.ent, r = e.r, h = d.kind === 'static' ? (e.h || 0) : (e.def.h || 0);
        if (h > 40 || e.type === 'awning') {
          const b = e.type === 'awning' ? { x0: r.x - 10, x1: r.x + r.w + 10, y0: r.y * GY - 90, y1: (r.y + r.d) * GY - 60 } : rd.boxScreenBounds(r.x, r.y, r.w, r.d, h);
          if (head.x > b.x0 - 6 && head.x < b.x1 + 6 && head.y > b.y0 - 10 && head.y < b.y1) alpha2 = 0.4;
        }
        if (e.type === 'awning') { e.fade = approach(e.fade == null ? 0.92 : e.fade, alpha2 < 1 ? 0.35 : 0.92, 1 / 60, 0.08); alpha2 = 1; }
      }
      switch (d.kind) {
        case 'static': d.ent.draw(rd, alpha2 < 1 ? alpha2 : undefined); break;
        case 'station': if (!d.ent.popHold) d.ent.draw(rd, alpha2); break;
        case 'counter': d.ent.drawRegister(rd); d.ent.drawItems(rd); break;
        default: d.ent.draw(rd);
      }
      if (moves || ap < 1) c.restore();
    }
    this.drawTrays(rd);
    // fliegende Gegenstände in Behälter
    for (const s of this.sinks) {
      const p = arcPoint(s.from, s.to, Ease.inOutCubic(clamp(s.t, 0, 1)), 28);
      if (s.item.k === 'coin') drawCoin(c, rd.px(p.x, p.z), p.y * GY - p.z, 6);
      else drawItem(rd, s.item, rd.px(p.x, p.z), p.y * GY - p.z, 0.7 * (1 - 0.4 * s.t));
    }
    // Überlagerungen: Blasen, Beschriftungen, Popups, Partikel
    this.drawParticles(rd, false);
    for (const cu of this.customers.list) cu.drawOverlay(rd);
    for (const w of this.workers.list) w.drawOverlay && w.drawOverlay(rd);
    this.supply.drawOverlay(rd, t);
    this.drawHintArrow(rd, t);
    this.drawPopups(rd);
    // Bildschirm-Raum: Beschriftungen in festen Mindestgrößen
    rd.beginScreen();
    if (!this.cutscene) { this.drawStationLabels(rd, t); this.drawStationBadges(rd); this.drawBuildSpotLabels(rd, t); }
    const now = performance.now();
    const bdt = Math.min(0.05, (now - (this.lastBubbleT || now)) / 1000); this.lastBubbleT = now;
    if (!this.cutscene) this.customers.drawBubbles(rd, bdt);
    this.drawHintText(rd, t);
    this.coins.pool.each(co => { if (co.delay > 0) return; const p = this.coins.pos(co); drawCoin(c, p.x, p.y, 9 * p.s); });
    this.drawParticles(rd, true);
    if (this.cutscene) this.drawCutscene(rd);
  }

  // Feste Warteplätze in einer Reihe, auf dem Boden markiert
  drawQueueMarks(rd, t) {
    if (this.cutscene) return;
    const c = rd.ctx;
    c.save();
    for (const cn of this.world.counters) {
      if (cn.active === false || cn.kind === 'drivein') continue;
      const slots = this.customers.serveSlots(cn);
      const cap = this.customers.queueCap(cn) + slots;
      for (let i = slots; i < cap; i++) {
        const p = this.customers.queuePos(cn, i);
        c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.setLineDash([5, 4]);
        c.beginPath(); c.ellipse(p.x, p.y * GY + 2, 13, 6, 0, 0, Math.PI * 2); c.stroke();
      }
    }
    c.setLineDash([]);
    c.restore();
  }
  // Absperrband an Pfosten entlang der Schlange (Upgrade "Längere Schlange")
  queueDrawables(list) {
    if (!this.world.visuals || !this.world.visuals.has('queue')) return;
    if (this.queuePopT != null && this.queuePopT < 1) this.queuePopT = Math.min(1, this.queuePopT + 1 / 60 / 0.6);
    for (const cn of this.world.counters) {
      if (cn.active === false || cn.kind === 'drivein') continue;
      const slots = this.customers.serveSlots(cn);
      const cap = this.customers.queueCap(cn) + slots;
      const pts = [];
      for (let i = slots; i <= cap; i++) pts.push(this.customers.queuePos(cn, i));
      for (const side of [-1, 1]) {
        let prev = null;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
          let dx = b.x - a.x, dy = b.y - a.y; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
          const post = { x: pts[i].x - dy * 24 * side, y: pts[i].y + dx * 24 * side, k: i };
          const pr = prev;
          list.push({ sortY: post.y, kind: 'deco', ent: { draw: r => this.drawStanchion(r, post, pr) } });
          prev = post;
        }
      }
    }
  }
  drawStanchion(rd, p, prev) {
    const c = rd.ctx;
    const pop = this.queuePopT != null && this.queuePopT < 1 ? Ease.pop(clamp(this.queuePopT * 1.6 - p.k * 0.08, 0, 1)) : 1;
    if (pop <= 0) return;
    const h = 26 * pop;
    rd.box(p.x - 2.5, p.y - 2.5, 5, 5, h, '#D8DEE9', { stripe: false, lw: 1.6 });
    if (prev && pop >= 1) {
      c.strokeStyle = P.rot; c.lineWidth = 3.4; c.lineCap = 'round';
      const ax = rd.px(prev.x, 22), ay = prev.y * GY - 22, bx = rd.px(p.x, 22), by = p.y * GY - 22;
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 5, bx, by); c.stroke();
    }
  }
  // Wimpelkette über der Vorderfront
  drawBunting(rd) {
    const fl = this.world.frontLine, c = rd.ctx;
    const pop = this.buntingPopT != null && this.buntingPopT < 1 ? (this.buntingPopT = Math.min(1, this.buntingPopT + 1 / 60 / 0.7)) : 1;
    const z = 74, n = Math.max(6, Math.floor((fl.x1 - fl.x0) / 30));
    const cols = [P.rot, P.gelb, P.tuerkis, P.lila, P.gruen, P.orange];
    c.save(); c.lineJoin = 'round';
    c.strokeStyle = P.uiDunkel; c.lineWidth = 1.6;
    c.beginPath();
    for (let i = 0; i <= n; i++) { const tt = i / n; const x = fl.x0 + (fl.x1 - fl.x0) * tt; const sag = Math.sin(tt * Math.PI * 4) ** 2 * 8; const X = rd.px(x, z), Y = fl.y * GY - z + sag; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    c.stroke();
    for (let i = 0; i < n; i++) {
      if (i / n > pop) break;
      const tt = (i + 0.5) / n; const x = fl.x0 + (fl.x1 - fl.x0) * tt; const sag = Math.sin(tt * Math.PI * 4) ** 2 * 8;
      const X = rd.px(x, z), Y = fl.y * GY - z + sag;
      const sw = Math.sin(this.time * 3 + i) * 1.5;
      c.fillStyle = cols[i % cols.length];
      c.beginPath(); c.moveTo(X - 7, Y); c.lineTo(X + 7, Y); c.lineTo(X + sw, Y + 13); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }
  drawParticles(rd, screen) {
    const c = rd.ctx;
    const pool = screen ? this.screenFx.pool : this.fx.pool;
    pool.each(p => {
      if (!!p.screen !== screen) return;
      const life = 1 - p.t / p.life;
      const X = screen ? p.x : rd.px(p.x, p.z), Y = screen ? p.y : p.y * GY - p.z;
      c.globalAlpha = p.kind === 'confetti' ? Math.min(1, life * 3) : life;
      c.fillStyle = p.color;
      if (p.kind === 'confetti') {
        c.save(); c.translate(X, Y); c.rotate(p.rot); c.scale(1, Math.cos(p.rot * 1.7)); c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); c.restore();
      } else if (p.kind === 'spark') {
        c.beginPath(); c.arc(X, Y, p.size * life, 0, Math.PI * 2); c.fill();
      } else {
        const sz = p.size * (1 + (1 - life) * 0.8);
        c.beginPath(); c.arc(X, Y, sz, 0, Math.PI * 2); c.fill();
      }
    });
    c.globalAlpha = 1;
  }
  drawPopups(rd) {
    const c = rd.ctx;
    this.popups.pool.each(p => {
      const t = p.t / p.life;
      const rise = Ease.outCubic(t) * 34;
      const s = t < 0.15 ? Ease.outBack(t / 0.15) : 1;
      c.save();
      c.globalAlpha = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
      const X = rd.px(p.x, p.z), Y = p.y * GY - p.z - rise;
      c.translate(X, Y); c.scale(s, s);
      const size = p.big ? 22 : 17;
      c.font = `700 ${size}px ${FONT}`;
      const w = c.measureText(p.text).width;
      if (p.icon) drawIcon(c, p.icon, -w / 2 - 8, 0, size);
      outlinedText(c, p.text, p.icon ? 6 : 0, 0, size, p.color, P.uiDunkel);
      c.restore();
    });
  }
  drawBuildSpotsFloor(rd, t) {
    for (const sp of this.buildSpots) {
      const cost = this.buildCost(sp.def);
      const paid = this.loc.paid[sp.def.id] || 0;
      const a = Ease.outBack(sp.appear);
      const r = sp.rect;
      const c = rd.ctx;
      c.save();
      const cx = r.x + r.w / 2, cy = (r.y + r.d / 2) * GY;
      c.translate(cx, cy); c.scale(a, a); c.translate(-cx, -cy);
      drawZoneRect(rd, r, t, sp.glow > 0.5, P.gruen, paid / cost);
      // Umriss der kommenden Station
      if (sp.def.spot === 'station') {
        const s = this.stations.get(sp.def.unlock);
        c.setLineDash([6, 5]); c.lineWidth = 2.2; c.strokeStyle = 'rgba(255,255,255,0.8)';
        roundRectPath(c, s.r.x, s.r.y * GY, s.r.w, s.r.d * GY, 6); c.stroke(); c.setLineDash([]);
      }
      c.restore();
    }
  }
  // ---------------------------------------------------------------------------
  // Beschriftungen im Bildschirmmaßstab (Mindestgrößen in CSS-Pixeln, an die
  // sichere Fläche geklemmt, nie über den Rand)
  // ---------------------------------------------------------------------------
  safeRect() {
    const s = this.ui.safe || { t: 0, r: 0, b: 0, l: 0 };
    return { x0: 6 + s.l, x1: this.rd.w - 6 - s.r, y0: Math.max(6 + s.t, this.ui.hudBottom || 0), y1: this.rd.h - 6 - s.b };
  }
  clampBox(cx, cy, w, h) {
    const r = this.safeRect();
    return { x: clamp(cx, r.x0 + w / 2, r.x1 - w / 2), y: clamp(cy, r.y0 + h / 2, r.y1 - h / 2) };
  }
  labelScale() { return clamp(this.rd.zoom, 1, 1.25); }
  drawBuildSpotLabels(rd, t) {
    const c = rd.ctx;
    const k = this.labelScale();
    for (const sp of this.buildSpots) {
      const cost = this.buildCost(sp.def);
      const paid = this.loc.paid[sp.def.id] || 0;
      const left = Math.max(0, Math.ceil(cost - paid));
      const r = sp.rect;
      const a = Ease.outBack(sp.appear);
      const afford = this.state.money >= left;
      let ax = r.x + r.w / 2, ay = r.y + r.d / 2, az = 30;
      if (sp.def.spot === 'station') { const s = this.stations.get(sp.def.unlock); ax = s.cx; ay = s.cy; az = 58; }
      const sc = rd.toScreen(ax, ay, az);
      const name = sp.def.name;
      const price = (paid > 0 ? 'noch ' : '') + this.ui.fmt(left);
      const nf = Math.round(12 * k), pf = Math.round(15 * k);
      c.font = `600 ${nf}px ${FONT}`; const nw = c.measureText(name).width;
      c.font = `700 ${pf}px ${FONT}`; const pw = c.measureText(price).width;
      const w = Math.max(nw + 20, pw + 40, 72), hgt = nf + pf + 16;
      const pos = this.clampBox(sc.x, sc.y - hgt / 2 - 6 - Math.sin(t * 3) * 2, w, hgt);
      c.save();
      c.translate(pos.x, pos.y);
      const pulse = afford && sp.armed !== false ? 1 + Math.sin(t * 6) * 0.04 : 1;
      const z = a * pulse * (1 + sp.glow * 0.06);
      c.scale(z, z);
      c.lineJoin = 'round';
      roundRectPath(c, -w / 2, -hgt / 2, w, hgt, 12);
      c.fillStyle = afford ? P.gruen : '#8A93A6'; c.fill();
      c.lineWidth = 3; c.strokeStyle = P.uiDunkel; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)'; roundRectPath(c, -w / 2 + 4, -hgt / 2 + 3, w - 8, 7, 4); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = `600 ${nf}px ${FONT}`; c.fillText(name, 0, -hgt / 2 + 6 + nf / 2);
      const py = hgt / 2 - 6 - pf / 2;
      drawIcon(c, 'coin', -pw / 2 - 9, py, pf + 2);
      outlinedText(c, price, 7, py, pf, '#fff', P.uiDunkel);
      if (sp.def.icon) drawIcon(c, sp.def.icon, -w / 2 + 2, -hgt / 2 + 2, 20 * k);
      c.restore();
    }
  }
  drawStationLabels(rd, t) {
    const c = rd.ctx;
    const k = this.labelScale();
    for (const s of this.stations.values()) {
      if (!s.built || s.def.deco) continue;
      if (!(s.isProducer && this.supply.storage())) continue;
      const needs = stationInputs(s, this).filter(i => this.isTracked(i));
      if (!needs.length) continue;
      const sup = this.stationSupply(s.id);
      const low = needs.filter(i => (sup[i] || 0) <= 2);
      if (!low.length) continue;
      const txt = ((sup[low[0]] || 0) === 0 ? 'leer: ' : 'fast leer: ') + ((INGREDIENTS[low[0]] || {}).name || low[0]);
      const f = Math.round(12 * k);
      c.font = `600 ${f}px ${FONT}`;
      const w = c.measureText(txt).width + 34, hgt = f + 12;
      const sc = rd.toScreen(s.cx, s.cy, (s.def.h || 30) + 40);
      const pos = this.clampBox(sc.x, sc.y - hgt / 2 + Math.sin(t * 4) * 2, w, hgt);
      c.save();
      c.translate(pos.x, pos.y);
      roundRectPath(c, -w / 2, -hgt / 2, w, hgt, hgt / 2); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2.4; c.strokeStyle = P.uiDunkel; c.stroke();
      c.fillStyle = (INGREDIENTS[low[0]] || {}).color || '#ccc';
      c.beginPath(); c.arc(-w / 2 + 14, 0, 6, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.6; c.stroke();
      c.fillStyle = P.uiDunkel; c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(txt, -w / 2 + 25, 0.5);
      c.restore();
    }
  }
  // Badge über jeder Station: wie viele offene Bestellungen genau diesen Artikel brauchen
  drawStationBadges(rd) {
    const c = rd.ctx;
    const need = {};
    for (const cu of this.customers.list) {
      if (!cu.order || cu.paid || (cu.state !== 'queue' && cu.state !== 'counter')) continue;
      for (const pid of cu.remaining()) { const key = pid.startsWith('b:') ? 'burger' : pid; need[key] = (need[key] || 0) + 1; }
    }
    // auf der Ablage liegt schon etwas? dann zählt es nicht als offen
    for (const cn of this.world.counters) for (const it of cn.items.items) { const key = it.k === 'burger' ? 'burger' : it.p; if (need[key]) need[key]--; }
    const bs = this.burgerStation();
    for (const s of this.stations.values()) {
      if (!s.built || !s.isProducer) continue;
      let key = s.def.product;
      if (s === bs || (s.type === 'assembly')) key = 'burger';
      if (s.type === 'grill' && s.mode === 'patty') continue;
      const n = need[key] || 0;
      if (n <= 0) continue;
      const sc = rd.toScreen(s.cx, s.r.y, (s.def.h || 30) + 46);
      const pos = this.clampBox(sc.x + 18, sc.y, 26, 26);
      c.save();
      c.fillStyle = P.rot; c.strokeStyle = P.uiDunkel; c.lineWidth = 2.4;
      c.beginPath(); c.arc(pos.x, pos.y, 12, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), pos.x, pos.y + 0.5);
      c.restore();
    }
  }
  // Pfeil zeigt in der Welt auf das Ziel, die Sprechblase bleibt lesbar auf dem Bildschirm
  drawHintArrow(rd, t) {
    if (!this.hint || this.cutscene) return;
    const c = rd.ctx;
    const h = this.hint;
    const bob = this.state.settings.reducedMotion ? 0 : Math.sin(t * 5) * 6;
    const X = rd.px(h.x, 70), Y = h.y * GY - 70 - bob;
    c.save();
    drawIcon(c, 'arrow', X, Y, Math.max(34, 30 / rd.zoom));
    const pr = 18 + (t * 30) % 16;
    c.globalAlpha = 1 - ((t * 30) % 16) / 16;
    c.strokeStyle = P.gelb; c.lineWidth = 3;
    c.beginPath(); c.ellipse(h.x, h.y * GY, pr, pr * GY, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  drawHintText(rd, t) {
    if (!this.hint || this.cutscene || !this.hint.text) return;
    const c = rd.ctx;
    const h = this.hint;
    const k = this.labelScale();
    const f = Math.round(14 * k);
    c.font = `700 ${f}px ${FONT}`;
    const w = c.measureText(h.text).width + 24, hgt = f + 14;
    const sc = rd.toScreen(h.x, h.y, 70);
    const bob = this.state.settings.reducedMotion ? 0 : Math.sin(t * 5) * 6;
    const pos = this.clampBox(sc.x, sc.y - 34 * rd.zoom - hgt / 2 - bob, w, hgt);
    c.save();
    roundRectPath(c, pos.x - w / 2, pos.y - hgt / 2, w, hgt, hgt / 2);
    c.fillStyle = P.uiDunkel; c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(h.text, pos.x, pos.y + 0.5);
    c.restore();
  }

  // ---------------------------------------------------------------------------
  // Name auf dem Schild enthüllen (kleine Sequenz)
  // ---------------------------------------------------------------------------
  signReveal() {
    const sign = this.world.statics.find(s => s.type === 'sign');
    if (!sign) return;
    this.world.signFx = { reveal: 0, shine: 0 };
    this.focusCamera(sign.r.x + sign.r.w / 2, sign.r.y + 40);
    this.tweens.to(this.world.signFx, { reveal: 1 }, 0.6, Ease.outCubic, { delay: 0.3 });
    this.tweens.to(this.world.signFx, { shine: 1 }, 0.8, Ease.inOutCubic, { delay: 0.7, onDone: () => { this.world.signFx = {}; } });
    this.fx.confetti(sign.r.x + sign.r.w / 2, sign.r.y + 10, 120, 30, [P.rot, P.gelb, P.tuerkis, P.lila]);
    this.audio.levelup();
  }

  // Zwischensequenzen (Etappen-Aufstieg) – Platzhalter, wird in stages erweitert
  updateCutscene(dt) {
    const cs = this.cutscene;
    cs.t += dt;
    if (cs.update) cs.update(dt, cs.t);
    if (cs.t >= (cs.dur || ANIM.cutsceneMax)) this.endCutscene();
  }
  skipCutscene() { if (this.cutscene && this.cutscene.t > ANIM.cutsceneSkipAfter) this.endCutscene(); }
  endCutscene() { const cs = this.cutscene; this.cutscene = null; if (cs && cs.onEnd) cs.onEnd(); }
  drawCutscene(rd) { const cs = this.cutscene; if (cs.draw) cs.draw(rd, cs.t); }

  save() { if (this.noSave) return; this.serializeRuntime(); saveState(this.state); }
  serializeRuntime() {
    if (!this.world) return;
    const l = this.loc;
    l.stationItems = {};
    for (const s of this.stations.values()) if (s.out.n) l.stationItems[s.id] = s.out.items.filter(it => it.k !== 'patty' || true).map(it => ({ k: it.k, p: it.p, layers: it.layers }));
    l.counterItems = {};
    for (const c of this.world.counters) l.counterItems[c.id] = c.items.items.map(it => ({ k: it.k, p: it.p, layers: it.layers }));
    l.carry = this.player.stack.items.map(it => ({ k: it.k, p: it.p, layers: it.layers, ing: it.ing, n: it.n }));
    l.trays = (this.world.trays || []).map(t => ({ spot: t.spot }));
    this.supply.serialize();
    this.workers.serialize();
  }
}

const CUSTOMERS_WAIT = 25;

const game = new Game();
window.__game = game; // für Tests und Debug
game.boot();
export default game;

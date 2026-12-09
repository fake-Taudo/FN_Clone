// Spielzustand eines Levels: Feld, Wirtschaft, Karten, Wellen, Hauptschritt.
let UID = 1;

class Game {
  constructor(L, o = {}) {
    this.L = L; this.o = o;
    this.W = WORLDS[L.world];
    this.sim = !!o.sim;
    this.rng = makeRng(o.seed != null ? o.seed : (Math.random() * 4294967296) >>> 0);
    this.rules = Object.assign({}, L.rules || {});
    this.upg = o.upgrades || {};
    this.t = 0; this.state = 'play'; this.events = [];
    this.variant = L.variant;
    this.survival = L.variant === 'survival';
    this.conveyor = L.variant === 'conveyor';
    this.stats = { sun: 0, sunLog: [], kills: 0, killsBy: {}, placed: 0, lost: 0, mowers: 0, reflected: 0, frogs: 0, chomped: 0, maxPlants: 0, firstKillT: 0, coins: 0, items: 0 };
    this.coins = 0;
    // Feld
    this.active = [false, false, false, false, false];
    for (const r of L.rows) this.active[r] = true;
    const water = this.W.water || [];
    this.tiles = []; this.cells = [];
    for (let r = 0; r < ROWS; r++) {
      const tr = [], cr = [];
      for (let c = 0; c < COLS; c++) {
        let type = !this.active[r] ? 'dirt' : water.includes(r) ? 'water' : this.W.roof ? 'roof' : 'grass';
        tr.push({ type, ice: false, oasis: false, lava: 0, lavaWarn: 0, trail: 0, grave: null, blockT: 0, sticky: 0, warn: 0 });
        cr.push({ pad: null, main: null, shield: null });
      }
      this.tiles.push(tr); this.cells.push(cr);
    }
    this.rowFx = []; for (let r = 0; r < ROWS; r++) this.rowFx.push({ gust: 0, dark: 0, blizzard: 0 });
    this.plants = []; this.instants = []; this.enemies = []; this.projs = []; this.eprojs = []; this.suns = []; this.zones = []; this.mounds = [];
    this.rowEnemies = [[], [], [], [], []];
    this.mowers = [];
    for (let r = 0; r < ROWS; r++) this.mowers.push({ row: r, state: this.active[r] && !this.rules.noMowers ? 'ready' : 'none', x: -0.55, ox: -0.55, kills: 0 });
    this.setupWorld();
    // Wirtschaft
    this.sun = (L.startSun || 50) + (o.bonusSun || 0);
    this.skyEvery = this.conveyor ? 0 : (this.rules.sky != null ? this.rules.sky : this.W.sky);
    if (this.survival && this.skyEvery) this.skyEvery *= 1.35;
    this.skyT = 5.5;
    this.autoCollect = this.sim || !!o.autoCollect;
    // Karten
    this.deck = (o.deck || L.deck || START_PLANTS).slice();
    this.cards = this.deck.map(id => {
      const d = PLANTS[id], lvl = this.lvl(id);
      let cdMax = d.cd * (1 - UPGRADE.cd * lvl) * (this.rules.cdMul || 1);
      if (id === 'kirschknaller' && lvl >= 5) cdMax *= 0.7;
      if (id === 'sanduhr' && lvl >= 5) cdMax *= 0.75;
      return { id, cdMax, cd: cdMax > 9 ? cdMax - 8 : 0, cost: d.cost };
    });
    this.belt = []; this.beltT = 1.5;
    this.items = Object.assign({ frost: 0, bomb: 0, mower: 0 }, o.items || {});
    this.itemsUsed = {};
    // Wellen
    this.diff = o.diff != null ? o.diff : (CALIB[L.id] || 1);
    if (L.endless) { this.waves = []; this.endlessChunk = 0; this.extendEndless(); }
    // Wellen variieren von Partie zu Partie (gleiches Budget, andere Zusammensetzung): mehr Abwechslung beim
    // Wiederholen und eine glatte Schwierigkeitskurve für die Kalibrierung.
    this.waveSeed = (hashStr(L.id + ':waves') ^ ((this.rng() * 4294967296) >>> 0)) >>> 0;
    if (!L.endless) this.waves = buildWaves(L, this.diff, this.waveSeed);
    this.waveIdx = 0; this.nextWaveT = L.firstWave; this.lastWaveT = 0; this.lastWaveHp = 1; this.lastWaveUids = [];
    this.bannerFor = -1; this.spawnQ = [];
    this.flagCount = 0;
    // Boss
    this.boss = null;
    if (L.boss) {
      // Boss-Level: erst Aufbauphase mit leichten Begleitwellen, dann kommt der Boss.
      // Begleitwellen wachsen nur bis Welle 7 und wiederholen sich dann, damit der Kampf nicht ins Unendliche eskaliert.
      this.bossPending = BOSS_DELAY;
      const esc = buildWaves(Object.assign({}, L, { waves: 7, flags: 1, noFlags: true, intro: null }), this.diff * 0.55, this.waveSeed ^ hashStr(L.id + ':escort'));
      this.waves = []; for (let i = 0; i < 40; i++) this.waves.push(esc[Math.min(i, esc.length - 1 - (i >= esc.length ? (i - esc.length) % 3 : 0))]);
      this.nextWaveT = 22;
    }
    this.envT = { gust: 22, lava: 26, storm: 4, roulette: 4 };
    this.glowDirty = true;
    this.lastKill = null;
    this.endT = 0;
  }

  lvl(id) { return this.upg[id] || 0; }
  fx(type, data) { if (!this.sim) { const ev = data || {}; ev.type = type; this.events.push(ev); } }

  setupWorld() {
    const W = this.W, rng = makeRng(hashStr(this.L.id + ':field'));
    const free = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (this.active[r] && this.tiles[r][c].type !== 'water') free.push([r, c]);
    rng.shuffle(free);
    if (W.graves && !this.L.endless) {
      const n = 3 + Math.floor((this.L.num || 6) / 2);
      let k = 0;
      for (const [r, c] of free) { if (k >= n) break; if (c >= 4) { this.tiles[r][c].grave = { hp: 300 }; k++; } }
    }
    if (W.ice || this.rules.allIce) {
      const n = this.rules.allIce ? 999 : 5 + (this.L.num || 5);
      let k = 0;
      for (const [r, c] of free) { if (k >= n) break; if (!this.tiles[r][c].grave) { this.tiles[r][c].ice = true; k++; } }
    }
    if (W.oasis) {
      let k = 0;
      for (const [r, c] of free) { if (k >= 4) break; if (c <= 3 && !this.tiles[r][c].ice) { this.tiles[r][c].oasis = true; k++; } }
    }
  }

  // ---------- Karten & Pflanzen setzen ----------
  cardCost(id, r, c) {
    let cost = PLANTS[id].cost;
    if (this.W.roof && r != null && !this.isInstant(id) && PLANTS[id].layer !== 'shield') {
      const cell = this.cells[r][c];
      if (!cell.main || PLANTS[id].layer === 'main') cost += 25;
    }
    return cost;
  }
  isInstant(id) { const k = PLANTS[id].kind; return k === 'bomb' || k === 'rowfire' || k === 'gas' || k === 'timestop'; }

  canPlant(id, r, c, free) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return { ok: false, why: 'Außerhalb' };
    if (!this.active[r]) return { ok: false, why: 'Hier wächst nichts' };
    const d = PLANTS[id], t = this.tiles[r][c], cell = this.cells[r][c];
    if (!free) {
      const card = this.cards.find(k => k.id === id);
      if (!card) return { ok: false, why: '' };
      if (card.cd > 0) return { ok: false, why: 'Lädt noch' };
      if (this.sun < this.cardCost(id, r, c)) return { ok: false, why: 'Zu wenig Sonne' };
    }
    if (this.isInstant(id)) {
      if (t.type === 'water' && !cell.pad) return { ok: false, why: 'Braucht eine Seerose' };
      return { ok: true };
    }
    if (t.grave) return { ok: false, why: 'Ein Grab steht im Weg' };
    if (t.lava > 0 || t.lavaWarn > 0) return { ok: false, why: 'Zu heiß!' };
    if (t.trail > 0) return { ok: false, why: 'Spiegelglatt' };
    if (t.blockT > 0) return { ok: false, why: 'Blockiert' };
    if (d.layer === 'pad') {
      if (t.type !== 'water') return { ok: false, why: 'Nur aufs Wasser' };
      if (cell.pad) return { ok: false, why: 'Besetzt' };
      return { ok: true };
    }
    if (t.type === 'water' && !cell.pad) return { ok: false, why: 'Braucht eine Seerose' };
    if (d.layer === 'shield') {
      if (cell.shield) return { ok: false, why: 'Hat schon ein Schild' };
      if (cell.main && cell.main.def.layer === 'ground') return { ok: false, why: 'Nicht auf Bodenpflanzen' };
      return { ok: true };
    }
    if (cell.main) return { ok: false, why: 'Besetzt' };
    if (d.layer === 'ground' && cell.shield) return { ok: false, why: 'Besetzt' };
    return { ok: true };
  }

  plant(id, r, c, opts = {}) {
    const free = !!opts.free;
    const chk = this.canPlant(id, r, c, free);
    if (!chk.ok) return chk;
    if (!free) {
      const card = this.cards.find(k => k.id === id);
      this.sun -= this.cardCost(id, r, c);
      card.cd = card.cdMax;
    }
    const p = this.makePlant(id, r, c);
    if (this.isInstant(id)) { this.instants.push(p); this.fx('plant', { p }); this.stats.placed++; return { ok: true, p }; }
    const cell = this.cells[r][c];
    if (this.W.roof && p.def.layer === 'main') p.pot = true;
    cell[p.def.layer === 'ground' ? 'main' : p.def.layer] = p;
    this.plants.push(p);
    this.glowDirty = true;
    this.stats.placed++;
    this.stats.maxPlants = Math.max(this.stats.maxPlants, this.plants.length);
    this.fx('plant', { p });
    return { ok: true, p };
  }

  makePlant(id, r, c) {
    const d = PLANTS[id], lvl = this.lvl(id);
    let hp = d.hp * (1 + UPGRADE.hp * lvl) * (this.rules.plantHp || 1);
    if (id === 'seerose' && lvl >= 3) hp *= 2;
    if (id === 'kuerbisschild' && lvl >= 3) hp += 300;
    const p = {
      uid: UID++, id, def: d, kind: d.kind, row: r, col: c, x: c + 0.5, hp, maxHp: hp, lvl, s3: lvl >= 3, s5: lvl >= 5,
      dmgMul: 1 + UPGRADE.dmg * lvl, t: 0, timer: 0, rate: 1, frogT: 0, frogHp: 0, iceT: 0, act: 0, hitT: 0, shots: 0, pot: false, dead: false,
    };
    const P = d.p;
    switch (d.kind) {
      case 'producer': p.timer = p.s3 ? 2 : P.first; p.drops = 0; break;
      case 'shooter': p.timer = 0.35; break;
      case 'mine': p.armT = p.s3 ? 8 : P.arm; break;
      case 'bomb': case 'rowfire': case 'gas': case 'timestop': p.fuse = P.delay; break;
      case 'trap': p.dur = P.dur * (p.s3 ? 1.5 : 1); p.durMax = p.dur; break;
      case 'chomper': p.state = 'ready'; p.chewT = 0; p.biteT = 0; break;
      case 'lobber': p.timer = 0.6; break;
      case 'magnet': p.recharge = 0; p.holding = []; break;
      case 'binder': p.timer = 0.2; break;
      case 'blower': p.recharge = 0.6; break;
      case 'bees': p.timer = 1; break;
      case 'lightning': p.timer = 2.5; break;
      case 'mirror': p.hits = p.s3 ? 10 : P.hits; p.hitsMax = p.hits; p.pauseT = 0; break;
      case 'sticky': p.life = P.life * (p.s5 ? 2 : 1); p.lifeMax = p.life; p.len = p.s3 ? 4 : P.len; break;
      case 'boomer': p.timer = 0.5; break;
      case 'bank': p.timer = p.s5 ? 22 : P.interval; break;
    }
    return p;
  }

  shovel(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
    const cell = this.cells[r][c];
    const p = cell.main || cell.shield || cell.pad;
    if (!p) return false;
    this.removePlant(p, 'shovel');
    return true;
  }

  removePlant(p, cause) {
    if (p.dead) return;
    p.dead = true;
    const cell = this.cells[p.row][p.col];
    if (cell.main === p) cell.main = null;
    if (cell.shield === p) cell.shield = null;
    if (cell.pad === p) {
      cell.pad = null;
      // ohne Seerose versinkt die Pflanze obendrauf
      if (cell.main) this.removePlant(cell.main, 'sink');
      if (cell.shield) this.removePlant(cell.shield, 'sink');
    }
    const i = this.plants.indexOf(p); if (i >= 0) this.plants.splice(i, 1);
    this.glowDirty = true;
    if (cause === 'eaten' || cause === 'crushed' || cause === 'smash' || cause === 'burn' || cause === 'hit' || cause === 'sink') this.stats.lost++;
    this.fx('plantDie', { p, cause });
  }

  // ---------- Sonne ----------
  spawnSun(x, y, value, from) {
    const s = { uid: UID++, x, y, ox: x, oy: y, ty: y, vx: 0, vy: 0, value: Math.round(value * (this.rules.sunMul || 1)), state: 'fall', t: 0, life: SUN_LIFE, from, big: value >= 75 };
    if (from === 'sky') { s.y = s.oy = -1.6; s.ty = y; }
    else { s.state = 'pop'; s.vx = (this.rng() - 0.5) * 0.9; s.vy = -2.2; s.ty = y + 0.15; }
    this.suns.push(s);
    this.fx('sunSpawn', { s });
    return s;
  }
  collectSun(s) {
    if (s.state === 'fly' || s.state === 'gone') return false;
    s.state = 'fly'; s.t = 0;
    this.fx('sunCollect', { s });
    return true;
  }
  updateSuns(dt) {
    if (this.skyEvery > 0 && this.state === 'play') {
      this.skyT -= dt;
      if (this.skyT <= 0) {
        this.skyT = this.skyEvery * this.rng.range(0.9, 1.1);
        const rows = this.L.rows;
        this.spawnSun(this.rng.range(0.4, 8.6), rows[Math.floor(this.rng() * rows.length)] + 0.35, SKY_SUN_VALUE, 'sky');
      }
    }
    compact(this.suns, s => {
      s.ox = s.x; s.oy = s.y;
      s.t += dt;
      if (s.state === 'fall') {
        s.y += dt * 1.25;
        if (s.y >= s.ty) { s.y = s.ty; s.state = 'rest'; s.t = 0; this.fx('sunLand', { s }); }
      } else if (s.state === 'pop') {
        s.vy += 9 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
        if (s.vy > 0 && s.y >= s.ty) { s.y = s.ty; s.state = 'rest'; s.t = 0; }
      } else if (s.state === 'rest') {
        if (this.autoCollect && s.t > (this.sim ? 0 : 0.75)) this.collectSun(s);
        else if (s.t > s.life && !this.keepSuns) { s.state = 'gone'; this.fx('sunExpire', { s }); }
      } else if (s.state === 'fly') {
        if (s.t >= (this.sim ? 0 : 0.6)) {
          this.sun += s.value; this.stats.sun += s.value;
          this.stats.sunLog.push([this.t, s.value]);
          if (this.stats.sunLog.length > 80) this.stats.sunLog.shift();
          this.fx('sunGain', { s });
          s.state = 'gone';
        }
      }
      return s.state !== 'gone';
    });
  }

  // ---------- Förderband ----------
  updateBelt(dt) {
    if (!this.conveyor) return;
    this.beltT -= dt;
    if (this.beltT <= 0 && this.belt.length < 8) {
      const deck = this.L.belt;
      const ids = Object.keys(deck);
      // weniger Wiederholungen: was schon auf dem Band liegt, kommt seltener
      const id = this.rng.weighted(ids, id => deck[id] / (1 + this.belt.filter(b => b.id === id).length));
      this.belt.push({ uid: UID++, id, t: 0 });
      // Bandtempo hängt auch an der Schwierigkeit: leichtere Level liefern schneller Nachschub
      this.beltT = this.rng.range(3.6, 5.4) * (this.t < 30 ? 0.65 : 1) * (0.7 + 0.3 * Math.min(2.5, this.diff));
      this.fx('beltCard', {});
    }
    for (const b of this.belt) b.t += dt;
  }
  plantFromBelt(uid, r, c) {
    const i = this.belt.findIndex(b => b.uid === uid);
    if (i < 0) return { ok: false };
    const res = this.plant(this.belt[i].id, r, c, { free: true });
    if (res.ok) this.belt.splice(i, 1);
    return res;
  }

  // ---------- Einmal-Hilfen ----------
  useItem(kind, row) {
    if (this.itemsUsed[kind] || !(this.items[kind] > 0) || this.state !== 'play') return false;
    if (kind === 'frost') {
      for (const e of this.enemies) this.applyCC(e, 'freezeT', 4, true);
      this.fx('itemFrost', {});
    } else if (kind === 'bomb') {
      if (row == null || !this.active[row]) return false;
      for (const e of this.rowList(row)) this.damage(e, 650, 'explosion', { instant: true });
      this.fx('itemBomb', { row });
    } else if (kind === 'mower') {
      const m = this.mowers.find(m => this.active[m.row] && m.state === 'gone');
      if (!m) return false;
      m.state = 'ready'; m.x = m.ox = -0.55;
      this.fx('itemMower', { row: m.row });
    }
    this.items[kind]--; this.itemsUsed[kind] = true; this.stats.items++;
    return true;
  }

  // ---------- Wellen ----------
  extendEndless() {
    const k = this.endlessChunk++;
    const w = Math.min(7, 1 + Math.floor(k / 2));
    const pool = poolFor(w, 10);
    delete pool.taucher;
    const L = { id: 'endlos-' + k, world: 1, num: 9, rows: [0, 1, 2, 3, 4], waves: 10, flags: 2, pool, intro: null };
    // Steigt quadratisch: nach ~25–40 Spielminuten wird es auch für ein volles, ausgebautes Beet zu eng
    const waves = buildWaves(L, 1 + k * 0.6 + k * k * 0.09, hashStr('endlos' + k) ^ (this.o.endlessSeed || 0));
    for (const wv of waves) this.waves.push(wv);
  }
  updateWaves(dt) {
    if (this.L.endless && this.waves.length - this.waveIdx < 4) this.extendEndless();
    if (this.boss !== null || this.bossPending > 0) {
      if (this.bossPending > 0) {
        const before = this.bossPending;
        this.bossPending -= dt;
        if (before > 8 && this.bossPending <= 8) this.fx('bossSoon', { boss: this.L.boss });
        if (this.bossPending <= 0) { this.bossPending = 0; this.spawnBoss(); }
      }
    }
    if (this.waveIdx < this.waves.length) {
      const next = this.waves[this.waveIdx];
      const isBossLevel = !!this.L.boss;
      if (isBossLevel && (!this.boss || this.boss.dead)) { /* nach dem Boss keine Wellen mehr */ }
      else {
        if (!this.survival && !isBossLevel && this.waveIdx > 0 && this.t - this.lastWaveT > 8) {
          let hp = 0;
          for (const e of this.enemies) if (this.lastWaveUids.includes(e.uid)) hp += e.hp + (e.hat ? e.hat.hp : 0) + (e.shield ? e.shield.hp : 0);
          if (hp <= this.lastWaveHp * 0.3) this.nextWaveT = Math.min(this.nextWaveT, this.t + (next.flag ? 5.5 : 2.5));
        }
        if (next.flag && this.bannerFor !== this.waveIdx && this.t >= this.nextWaveT - 5.5) {
          this.bannerFor = this.waveIdx;
          this.nextWaveT = Math.max(this.nextWaveT, this.t + 5.5);
          this.fx('hugeWave', { final: this.waveIdx === this.waves.length - 1 && !this.L.endless });
        }
        if (this.t >= this.nextWaveT) this.startWave(next);
      }
    }
    compact(this.spawnQ, q => {
      q.t -= dt;
      if (q.t <= 0) { const e = this.spawnEnemy(q.e, q.row, SPAWN_X + this.rng.range(0, 0.35)); this.lastWaveUids.push(e.uid); return false; }
      return true;
    });
  }
  startWave(wv) {
    const idx = this.waveIdx++;
    this.lastWaveT = this.t;
    this.lastWaveUids = [];
    let hp = 0;
    for (const s of wv.spawns) {
      this.spawnQ.push({ e: s.e, row: s.row, t: s.delay });
      const d = ENEMIES[s.e]; hp += d.hp + (d.hat ? d.hat.hp : 0) + (d.shield ? d.shield.hp : 0);
    }
    this.lastWaveHp = Math.max(1, hp);
    let gap = this.survival ? 12.5 : 25;
    if (wv.flag) { gap += this.survival ? 4 : 6; this.flagCount++; }
    if (this.L.world === 1 && this.L.num <= 2) gap += 4;
    if (this.L.boss) gap = 21;
    this.nextWaveT = this.t + gap;
    // Gräber spucken bei Flaggenwellen Matschlinge aus
    if (wv.flag) {
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const g = this.tiles[r][c].grave;
        if (g) { const e = this.spawnEnemy(this.rng() < 0.7 ? 'matschling' : 'huetchen', r, c + 0.6); e.stunT = 1.2; e.rise = 1.2; this.lastWaveUids.push(e.uid); }
      }
    }
    this.fx('wave', { idx, flag: wv.flag });
  }
  waveProgress() {
    if (this.L.endless) return { p: 0, flags: [], endless: this.waveIdx };
    const n = this.waves.length;
    const flags = [];
    this.waves.forEach((w, i) => { if (w.flag) flags.push((i + 1) / n); });
    return { p: this.waveIdx / n, flags };
  }

  // ---------- Hauptschritt ----------
  step(dt) {
    if (this.state !== 'play' && this.state !== 'winning') return;
    this.t += dt;
    this.updateRowLists();
    if (this.glowDirty) this.computeBuffs();
    this.updateWorldFx(dt);
    if (this.state === 'play') { this.updateWaves(dt); this.updateBelt(dt); }
    for (const c of this.cards) if (c.cd > 0) c.cd = Math.max(0, c.cd - dt);
    this.updatePlants(dt);
    this.updateInstants(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateEnemyProjectiles(dt);
    this.updateZones(dt);
    this.updateMowers(dt);
    this.updateSuns(dt);
    this.checkEnd(dt);
  }

  updateRowLists() {
    for (let r = 0; r < ROWS; r++) this.rowEnemies[r].length = 0;
    for (const e of this.enemies) if (!e.dead) this.rowEnemies[e.row].push(e);
  }
  rowList(r) { return r >= 0 && r < ROWS ? this.rowEnemies[r] : []; }

  computeBuffs() {
    this.glowDirty = false;
    const glows = this.plants.filter(p => p.kind === 'glow' && p.frogT <= 0);
    for (const p of this.plants) {
      let buff = 0;
      for (const g of glows) {
        const r = g.s5 ? 2 : 1;
        if (Math.abs(g.row - p.row) <= r && Math.abs(g.col - p.col) <= r) buff = Math.max(buff, g.s3 ? 0.3 : 0.2);
      }
      p.buff = buff;
      p.lit = buff > 0 || p.kind === 'glow';
    }
  }

  updateWorldFx(dt) {
    const W = this.W;
    for (let r = 0; r < ROWS; r++) {
      const f = this.rowFx[r];
      if (f.gust > 0) f.gust -= dt;
      if (f.dark > 0) f.dark -= dt;
      if (f.blizzard > 0) f.blizzard -= dt;
      for (let c = 0; c < COLS; c++) {
        const t = this.tiles[r][c];
        if (t.trail > 0) t.trail -= dt;
        if (t.blockT > 0) t.blockT -= dt;
        if (t.warn > 0) t.warn -= dt;
        if (t.sticky > 0) t.sticky -= dt;
        if (t.lavaWarn > 0) { t.lavaWarn -= dt; if (t.lavaWarn <= 0) { t.lava = t.lavaDur || 12; this.fx('lavaOn', { r, c }); } }
        else if (t.lava > 0) {
          t.lava -= dt;
          const cell = this.cells[r][c];
          const top = cell.shield || cell.main || cell.pad;
          if (top) this.hurtPlant(top, 40 * dt, 'burn');
          if (t.lava <= 0) this.fx('lavaOff', { r, c });
        }
      }
    }
    if (this.state !== 'play') return;
    if (W.gusts) {
      this.envT.gust -= dt;
      if (this.envT.gust <= 0) {
        this.envT.gust = this.rng.range(20, 28);
        const r = this.rng.pick(this.L.rows);
        this.rowFx[r].gust = 5; this.fx('gust', { r });
      }
    }
    if (W.lava) {
      this.envT.lava -= dt;
      if (this.envT.lava <= 0) {
        this.envT.lava = this.rng.range(22, 32);
        const opts = [];
        for (const r of this.L.rows) for (let c = 0; c < COLS; c++) { const t = this.tiles[r][c], cell = this.cells[r][c]; if (!cell.main && !cell.pad && !t.lava && !t.lavaWarn && !t.grave) opts.push([r, c]); }
        if (opts.length) { const [r, c] = this.rng.pick(opts); this.tiles[r][c].lavaWarn = 2.2; this.tiles[r][c].lavaDur = 12; this.fx('lavaWarn', { r, c }); }
      }
    }
    if (this.rules.storm) {
      this.envT.storm -= dt;
      if (this.envT.storm <= 0) {
        this.envT.storm = this.rules.storm * this.rng.range(0.8, 1.2);
        const r = this.rng.pick(this.L.rows), c = this.rng.int(0, 8);
        this.tiles[r][c].warn = 1;
        this.zones.push({ kind: 'strike', r, c, t: 0, dur: 1 });
      }
    }
    if (this.rules.roulette) {
      this.envT.roulette -= dt;
      if (this.envT.roulette <= 0) {
        this.envT.roulette = 3.5;
        for (const e of this.enemies) {
          if (e.boss || e.underground || this.rng() > 0.35) continue;
          const nr = e.row + (this.rng() < 0.5 ? -1 : 1);
          if (nr >= 0 && nr < ROWS && this.active[nr]) { e.fromRow = e.row; e.row = nr; e.hopT = 0.45; this.fx('hop', { e }); }
        }
      }
    }
  }

  updateInstants(dt) {
    compact(this.instants, p => {
      p.t += dt; p.fuse -= dt;
      if (p.fuse > 0) return true;
      this.triggerInstant(p);
      return false;
    });
  }

  updateZones(dt) {
    compact(this.zones, z => {
      z.t += dt;
      if (z.kind === 'gas') {
        for (const e of this.enemies) {
          if (e.dead || z.hit.has(e.uid) || e.underground || e.flying) continue;
          if (Math.abs(e.row - z.r) <= z.rr && Math.abs(e.x - (z.c + 0.5)) <= z.cr + 0.5) {
            z.hit.add(e.uid);
            if (!e.boss) this.applyCC(e, 'cryT', z.cryDur);
          }
        }
      } else if (z.kind === 'ember') {
        for (const e of this.rowList(z.r)) if (!e.underground && !e.submerged) this.damage(e, 20 * dt, 'fire', { fire: true, quiet: true });
      } else if (z.kind === 'strike' && z.t >= z.dur && !z.done) {
        z.done = true;
        for (const e of this.rowList(z.r)) if (Math.abs(e.x - (z.c + 0.5)) < 0.6) this.damage(e, 150, 'lightning', {});
        const cell = this.cells[z.r][z.c], top = cell.shield || cell.main || cell.pad;
        if (top) this.hurtPlant(top, 80, 'hit');
        this.fx('strike', { r: z.r, c: z.c });
      }
      return z.t < z.dur || (z.kind === 'strike' && !z.done);
    });
  }

  updateMowers(dt) {
    for (const m of this.mowers) {
      m.ox = m.x;
      if (m.state === 'ready') {
        for (const e of this.rowList(m.row)) {
          if (!e.dead && !e.underground && e.x <= MOWER_TRIGGER_X) { m.state = 'run'; this.stats.mowers++; this.fx('mower', { m }); break; }
        }
      } else if (m.state === 'run') {
        m.x += 5.5 * dt;
        for (const e of this.rowList(m.row)) {
          if (e.dead || e.underground || e.mowed) continue;
          if (Math.abs(e.x - m.x) < 0.45) {
            e.mowed = true;
            if (e.boss) { this.damage(e, 800, 'mower', {}); m.state = 'wreck'; this.fx('mowerWreck', { m }); break; }
            if (e.def.giant) { this.damage(e, 1500, 'mower', {}); m.state = 'wreck'; this.fx('mowerWreck', { m }); break; }
            this.kill(e, 'mower');
            m.kills++;
          }
        }
        if (m.x > 10.4) m.state = 'gone';
      } else if (m.state === 'wreck') {
        m.wreckT = (m.wreckT || 0) + dt;
        if (m.wreckT > 1.2) m.state = 'gone';
      }
    }
  }

  checkEnd(dt) {
    if (this.state === 'winning') {
      this.endT += dt;
      if (this.endT > 0.1) this.state = 'won';
      return;
    }
    // Niederlage: ein Gegner erreicht das Haus
    for (const e of this.enemies) {
      if (e.dead || e.underground) continue;
      if (e.x <= HOUSE_X) {
        const m = this.mowers[e.row];
        if (m.state !== 'ready' && m.state !== 'run') { this.state = 'lost'; this.loseRow = e.row; this.loser = e; this.fx('lose', { e }); return; }
      }
    }
    // Sieg
    const bossDone = !this.L.boss || (this.boss && this.boss.dead);
    if (this.L.endless) return;
    if (bossDone && (this.L.boss || (this.waveIdx >= this.waves.length && this.spawnQ.length === 0)) && this.enemies.length === 0) {
      this.state = 'winning'; this.endT = 0;
      this.fx('win', { at: this.lastKill });
    }
  }

  result() {
    const mowersLost = this.mowers.filter(m => this.active[m.row] && m.state !== 'ready' && m.state !== 'none').length;
    return { won: this.state === 'won' || this.state === 'winning', t: this.t, mowersLost, plantsLost: this.stats.lost, stats: this.stats, coins: this.coins, waves: this.waveIdx };
  }
}

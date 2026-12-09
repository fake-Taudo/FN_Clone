// Bot-Simulator: spielt Level mit einer einfachen Standardstrategie durch und misst Gewinnquoten.
// Die Strategie ist absichtlich „durchschnittlich“: etwas Reaktionszeit, gelegentlich zweitbeste Wahl.
const BOT_DPS = { kernspucker: 7.1, doppelspucker: 12.5, eisbeere: 7.5, sporling: 3.7, katapult: 10, kaktus: 9, bumerang: 9, summblume: 3, gewitter: 4, rankenwuerger: 5, schnappdistel: 6, magnetblume: 2 };
const BOT_LIGHT = { strahlblume: 1, sonnenspeicher: 1, seerose: 1, gluehpilz: 1, heilkraut: 1 };

// Welche Pflanzen besitzt ein durchschnittlicher Spieler, wenn er Level L spielt?
function ownedBefore(L) {
  const owned = START_PLANTS.slice();
  const idx = L.bonus ? LEVELS.findIndex(x => x.id === L.world + '-10') + 1 : LEVELS.indexOf(L);
  for (let i = 0; i < idx; i++) { const r = LEVELS[i].reward; if (r && r.plant && !owned.includes(r.plant)) owned.push(r.plant); }
  return owned;
}
function botProfile(L) {
  const w = L.endless ? 3 : L.world;
  // Passt zum Taler-Einkommen: bis Welt 7 reichen die Erstabschluss-Taler (~13.000) für 9 Plätze
  // und die Deck-Pflanzen auf Stufe 3.
  const lvl = Math.min(5, Math.floor((w - 1) * 0.55));
  return { slots: Math.min(10, 6 + Math.floor((w - 1) * 0.6)), upgradeLevel: lvl };
}

// Samenauswahl des Bots
function botChooseDeck(L, owned, slots) {
  if (L.deck) return L.deck.slice();
  const W = WORLDS[L.world];
  const types = new Set(levelEnemyTypes(L));
  const has = id => owned.includes(id);
  const want = [];
  const add = id => { if (has(id) && !want.includes(id) && (!L.rules || !L.rules.maxCost || PLANTS[id].cost <= L.rules.maxCost)) want.push(id); };
  if (W.water) add('seerose');
  add('strahlblume');
  if (W.roof) { add('katapult'); add('bumerang'); }
  if (W.night || L.world === 2) add('sporling');
  add(has('doppelspucker') && L.world >= 2 ? 'doppelspucker' : 'kernspucker');
  add('kirschknaller');
  add('knollenwall');
  if (types.has('taucher')) add('katapult');
  if (types.has('tuer') || types.has('sandsturm')) { add('katapult'); add('bumerang'); }
  if (types.has('ballon')) { add('summblume'); add('kaktus'); }
  if (types.has('eisbahn')) add('dornenteppich');
  if (types.has('gigant')) { add('rankenwuerger'); add('eisbeere'); }
  if (types.has('mumie')) add('feuerpfeffer');
  if (types.has('lava')) add('eisbeere');
  if (types.has('schleuder') || types.has('zauberer')) add('spiegelblume');
  if (types.has('eimer') && L.world >= 3) add('magnetblume');
  add('sonnenspeicher');
  add('eisbeere');
  add('kaktus');
  add('gewitter');
  add('knallknolle');
  add('feuerpfeffer');
  add('kernspucker');
  add('gluehpilz');
  add('heilkraut');
  add('kuerbisschild');
  for (const id of owned) add(id);
  return want.slice(0, slots);
}

class Bot {
  constructor(g, rng, skill = 1) {
    this.g = g; this.rng = rng; this.skill = skill;
    this.thinkT = 1;
    this.has = new Set(g.cards.map(c => c.id));
  }
  ready(id) { const c = this.g.cards.find(c => c.id === id); return c && c.cd <= 0 && this.g.sun >= this.g.cardCost(id, 0, 0); }
  card(id) { return this.g.cards.find(c => c.id === id); }

  rowInfo() {
    const g = this.g;
    const info = [];
    for (let r = 0; r < ROWS; r++) {
      const I = { r, active: g.active[r], threat: 0, near: 99, dps: 0, attackers: 0, flyer: false, diver: false, door: false, heavy: 0, wall: false, ranged: false, prod: 0, enemies: 0, mole: false, vehicle: false, airDps: 0 };
      info.push(I);
      if (!g.active[r]) continue;
      for (const e of g.rowEnemies[r]) {
        if (e.dead) continue;
        const hp = e.hp + (e.hat ? e.hat.hp : 0) + (e.shield ? e.shield.hp : 0);
        I.threat += hp * (e.x < 9.4 ? 1 : 0.7) * (1 + Math.max(0, 6 - e.x) * 0.12);
        I.enemies++;
        if (!e.underground) I.near = Math.min(I.near, e.x);
        if (e.flying) I.flyer = true;
        if (e.def.diver) I.diver = true;
        if (e.shield && e.shield.kind === 'door') I.door = true;
        if (hp >= 450 && !e.boss) I.heavy++;
        if (e.def.ranged || e.def.wizard) I.ranged = true;
        if (e.underground) I.mole = true;
        if (e.def.vehicle) I.vehicle = true;
      }
    }
    for (const p of g.plants) {
      const I = info[p.row];
      if (BOT_DPS[p.id]) { let d = BOT_DPS[p.id]; if (g.W.roof && p.col < ROOF_EDGE && !PLANT_TRAITS.overRoof[p.id]) d *= 0.15; I.dps += d * (1 + (p.buff || 0)); I.attackers++; if (PLANT_TRAITS.hitsFlying[p.id]) I.airDps += d; }
      if (p.id === 'knollenwall' || p.id === 'kuerbisschild') I.wall = true;
      if (p.kind === 'producer' || p.kind === 'bank') I.prod++;
    }
    // globale Angreifer zählen überall ein bisschen
    const globals = g.plants.filter(p => p.id === 'summblume' || p.id === 'gewitter').length;
    for (const I of info) I.dps += globals * 1.5;
    return info;
  }

  // freies Feld in Reihe r, Spalten von a bis b (Richtung dir)
  freeCol(r, a, b, id) {
    const g = this.g;
    const step = a <= b ? 1 : -1;
    for (let c = a; step > 0 ? c <= b : c >= b; c += step) {
      if (g.canPlant(id, r, c, true).ok) return c;
      // Wasser: erst Seerose nötig
    }
    return -1;
  }
  needsPad(r, c) { const g = this.g; return g.tiles[r][c].type === 'water' && !g.cells[r][c].pad && !g.tiles[r][c].grave; }

  tryPlant(id, r, cFrom, cTo) {
    const g = this.g;
    const step = cFrom <= cTo ? 1 : -1;
    for (let c = cFrom; step > 0 ? c <= cTo : c >= cTo; c += step) {
      if (this.needsPad(r, c) && id !== 'seerose' && PLANTS[id].layer !== 'pad') {
        if (this.has.has('seerose') && this.ready('seerose') && g.cells[r][c].main == null) { if (this.doPlant('seerose', r, c)) return true; }
        continue;
      }
      if (g.canPlant(id, r, c, this.free).ok) return this.doPlant(id, r, c);
    }
    return false;
  }
  doPlant(id, r, c) {
    const g = this.g;
    if (this.free) {
      const b = g.belt.find(b => b.id === id);
      if (!b) return false;
      return g.plantFromBelt(b.uid, r, c).ok;
    }
    return g.plant(id, r, c).ok;
  }
  avail(id) {
    if (this.free) return this.g.belt.some(b => b.id === id);
    return this.has.has(id) && this.ready(id);
  }

  update(dt) {
    const g = this.g;
    if (g.state !== 'play') return;
    this.thinkT -= dt;
    if (this.thinkT > 0) return;
    this.thinkT = this.rng.range(0.35, 0.9) / this.skill;
    this.free = g.conveyor;
    if (this.free) { if (g.belt.length) this.act(); return; }
    this.act();
  }

  act() {
    const g = this.g, rng = this.rng;
    const info = this.rowInfo();
    const rows = g.L.rows;
    // 1) Notfall: Gegner kurz vor dem Haus oder gefährliches Gedränge
    let worst = null;
    for (const I of info) if (I.active && I.near < 2.6 && I.threat > 120 && (!worst || I.near < worst.near)) worst = I;
    if (worst) {
      const e = g.rowEnemies[worst.r].filter(e => !e.dead && !e.underground).sort((a, b) => a.x - b.x)[0];
      if (e) {
        const c = Math.max(0, Math.min(8, Math.floor(e.x)));
        if (this.avail('kirschknaller') && this.doPlant('kirschknaller', worst.r, c)) return;
        if (this.avail('feuerpfeffer') && this.doPlant('feuerpfeffer', worst.r, c)) return;
        if (this.avail('traenenzwiebel') && this.doPlant('traenenzwiebel', worst.r, c)) return;
        if (g.mowers[worst.r].state !== 'ready' && this.avail('sanduhr') && this.doPlant('sanduhr', worst.r, c)) return;
        if (this.avail('schnappdistel') && c >= 1 && this.tryPlant('schnappdistel', worst.r, c - 1, Math.max(0, c - 2))) return;
        if (this.avail('knollenwall') && c >= 1 && this.tryPlant('knollenwall', worst.r, c - 1, Math.max(0, c - 2))) return;
      }
    }
    // Gedränge -> Kirschknaller
    if (this.avail('kirschknaller')) {
      let best = null, bv = 0;
      for (const e of g.enemies) {
        if (e.dead || e.underground || e.submerged || e.x > 8.6) continue;
        let v = 0;
        for (const o of g.enemies) if (!o.dead && Math.abs(o.row - e.row) <= 1 && Math.abs(o.x - e.x) <= 1.4) v += o.hp + (o.hat ? o.hat.hp : 0) + (o.shield ? o.shield.hp : 0);
        if (v > bv) { bv = v; best = e; }
      }
      if (best && bv > (g.L.world >= 4 ? 1100 : 750)) { if (this.doPlant('kirschknaller', best.row, Math.max(0, Math.min(8, Math.floor(best.x))))) return; }
    }
    if (this.avail('feuerpfeffer')) {
      for (const I of info) if (I.active && I.threat > 1400 && I.near < 6) { if (this.doPlant('feuerpfeffer', I.r, 4)) return; }
    }
    // 2) Wirtschaft
    const prodTotal = info.reduce((s, I) => s + I.prod, 0);
    const sky = g.skyEvery > 0;
    const target = this.free ? 0 : Math.round(rows.length * (sky ? 1.5 : 1.7) + (g.L.world >= 4 ? 1 : 0) - (g.L.boss ? 1 : 0));
    // Erst jede Reihe mit mindestens einem Angreifer sichern, sobald Gegner unterwegs sind oder ein Boss naht
    const undefended = prodTotal >= rows.length && info.some(I => I.active && I.attackers === 0 && (g.waveIdx > 0 || g.L.boss));
    const urgent = undefended || info.some(I => I.active && ((I.near < 5.5 && I.dps < 4 && I.enemies > 0) || (I.flyer && I.airDps < 3)));
    if (prodTotal < target && !urgent) {
      const pid = this.avail('sonnenspeicher') && prodTotal >= 3 ? 'sonnenspeicher' : this.avail('strahlblume') ? 'strahlblume' : null;
      if (pid) {
        const order = rows.slice().sort((a, b) => info[a].prod - info[b].prod || (rng() - 0.5));
        for (const r of order) {
          // Oase bevorzugen
          for (let c = 0; c <= 3; c++) if (g.tiles[r][c].oasis && g.canPlant(pid, r, c, this.free).ok) { if (this.doPlant(pid, r, c)) return; }
          if (this.tryPlant(pid, r, 0, 1)) return;
        }
      }
      // Sparen: Solange keine Gefahr droht, nicht alles für Kleinkram ausgeben
      const calm = info.every(I => !I.active || I.near > 6.5 || I.dps >= 4);
      const prodCard = this.card('strahlblume');
      if (calm && prodCard && g.sun < g.cardCost('strahlblume', 0, 0) && prodTotal < Math.min(target, rows.length + 2)) return;
    }
    // 3) Abwehr: Reihe mit dem größten Bedarf
    const cands = info.filter(I => I.active).map(I => ({ I, need: (I.threat + 60) / (I.dps + 1) + (I.attackers === 0 ? 40 : 0) + (I.flyer && I.airDps < 3 ? 80 : 0) - I.attackers * 2 + rng() * 6 }));
    cands.sort((a, b) => b.need - a.need);
    let pickIdx = 0;
    if (cands.length > 1 && rng() < 0.12 / this.skill) pickIdx = 1;
    for (let k = 0; k < cands.length; k++) {
      const I = cands[(k + pickIdx) % cands.length].I;
      // Spezialfälle
      if (I.ranged && !this.rowHas(I.r, 'spiegelblume') && this.avail('spiegelblume') && this.tryPlant('spiegelblume', I.r, 3, 4)) return;
      if (I.vehicle && !this.rowHas(I.r, 'dornenteppich') && this.avail('dornenteppich') && this.tryPlant('dornenteppich', I.r, 7, 5)) return;
      if (I.heavy && this.avail('rankenwuerger') && !this.rowHas(I.r, 'rankenwuerger') && this.tryPlant('rankenwuerger', I.r, 3, 5)) return;
      if (I.heavy >= 2 && this.avail('magnetblume') && !this.anyHas('magnetblume') && this.tryPlant('magnetblume', I.r, 3, 4)) return;
      if (I.flyer && this.avail('wirbelwind') && !this.rowHas(I.r, 'wirbelwind') && this.tryPlant('wirbelwind', I.r, 2, 4)) return;
      const att = this.pickAttacker(I);
      if (att) {
        const start = this.attackStart(att);
        if (this.tryPlant(att, I.r, start, att === 'sporling' ? 5 : 5)) return;
      }
      // Wall vor die Schützen, wenn Gegner kommen
      if (I.attackers >= 2 && !I.wall && (I.heavy || I.enemies >= 3) && this.avail('knollenwall')) {
        if (this.tryPlant('knollenwall', I.r, 6, 7)) return;
      }
      if (k >= 1 && rng() < 0.6) break;
    }
    // 4) Luxus, wenn reich
    if (g.sun > 300 || this.free) {
      if (this.avail('knallknolle')) { const r = rng.pick(rows); if (this.tryPlant('knallknolle', r, 8, 7)) return; }
      if (this.avail('gluehpilz') && this.count('gluehpilz') < 2) { const r = rows[Math.floor(rows.length / 2)] + (this.count('gluehpilz') ? (rows.length > 1 ? -1 : 0) : 0); if (g.active[r] && this.tryPlant('gluehpilz', r, 2, 5)) return; }
      if (this.avail('gewitter') && this.count('gewitter') < 3) { if (this.tryPlant('gewitter', rng.pick(rows), 2, 5)) return; }
      if (this.avail('summblume') && this.count('summblume') < 2) { if (this.tryPlant('summblume', rng.pick(rows), 1, 5)) return; }
      if (this.avail('heilkraut') && this.count('heilkraut') < 2) { const r = rng.pick(rows); if (this.rowHas(r, 'knollenwall') && this.tryPlant('heilkraut', r, 5, 4)) return; }
      if (this.avail('kuerbisschild')) {
        for (const r of rows) for (let c = 6; c >= 2; c--) { const m = g.cells[r][c].main; if (m && BOT_DPS[m.id] && !g.cells[r][c].shield) { if (this.doPlant('kuerbisschild', r, c)) return; } }
      }
      // noch freie Plätze mit Angreifern füllen
      for (const r of rng.shuffle(rows.slice())) { const att = this.pickAttacker(info[r]); if (att && this.tryPlant(att, r, this.attackStart(att), 5)) return; }
      if (this.avail('knollenwall')) for (const r of rows) if (!info[r].wall && info[r].attackers >= 2 && this.tryPlant('knollenwall', r, 6, 7)) return;
    }
    // Förderband: übrig gebliebene Karten irgendwo sinnvoll ablegen, bevor es voll ist
    if (this.free && g.belt.length >= 6) {
      const b = g.belt[0];
      const id = b.id;
      const r = rng.pick(rows);
      if (this.isInstantCard(id)) { const e = g.enemies.find(e => !e.dead && e.x < 8); if (e) this.doPlant(id, e.row, Math.floor(e.x)); }
      else this.tryPlant(id, r, PLANTS[id].kind === 'wall' ? 7 : 2, PLANTS[id].kind === 'wall' ? 5 : 6);
    }
  }
  isInstantCard(id) { return this.g.isInstant(id); }
  rowHas(r, id) { return this.g.plants.some(p => p.row === r && p.id === id); }
  anyHas(id) { return this.g.plants.some(p => p.id === id); }
  count(id) { return this.g.plants.filter(p => p.id === id).length; }
  attackStart(id) { const prodCols = this.free ? 0 : 1; return id === 'sporling' ? 2 : Math.min(prodCols + 1, 2); }

  pickAttacker(I) {
    const g = this.g;
    const roof = g.W.roof;
    const opts = [];
    const owns = id => (this.free ? this.g.belt.some(b => b.id === id) : this.has.has(id));
    const push = (id, score) => { if (owns(id) && (!g.rules.maxCost || PLANTS[id].cost <= g.rules.maxCost)) opts.push({ id, score }); };
    const rich = g.sun > 350 || this.free;
    if (I.diver) push('katapult', 9);
    if (I.door) { push('katapult', 8); push('bumerang', 7.5); }
    if (I.flyer) { push('kaktus', 7); push('bumerang', 6.5); push('doppelspucker', 6); }
    if (roof) { push('katapult', 8.5); push('bumerang', 8); push('summblume', 4); }
    push('doppelspucker', rich ? 7 : 5);
    push('kernspucker', rich ? 4 : 6);
    if (!this.rowHas(I.r, 'eisbeere')) push('eisbeere', I.heavy ? 6.5 : 4.5);
    push('kaktus', 5.5);
    push('katapult', 5);
    push('bumerang', 5);
    push('sporling', I.attackers === 0 ? 4.5 : 2);
    if (I.flyer) for (let i = opts.length - 1; i >= 0; i--) if (opts[i].id === 'katapult' || opts[i].id === 'sporling') opts.splice(i, 1); // Würfe treffen keine Ballons
    if (!opts.length) return null;
    opts.sort((a, b) => b.score - a.score);
    if (this.avail(opts[0].id)) return opts[0].id;
    // Beste Karte noch zu teuer: sparen, solange die Reihe nicht brennt
    const hot = (I.enemies > 0 && I.near < 5 && I.dps < 4) || (I.flyer && I.airDps < 3);
    if (!hot) return null;
    const alt = opts.find(o => this.avail(o.id));
    return alt ? alt.id : null;
  }
}

// Ein Level komplett simulieren
function simulateLevel(L, o = {}) {
  const owned = o.owned || ownedBefore(L);
  const prof = botProfile(L);
  const upgrades = {};
  for (const id of PLANT_IDS) upgrades[id] = o.upgradeLevel != null ? o.upgradeLevel : prof.upgradeLevel;
  const deck = o.deck || (L.variant === 'conveyor' ? [] : botChooseDeck(L, owned, prof.slots));
  const seed = o.seed != null ? o.seed : (Math.random() * 4294967296) >>> 0;
  const g = new Game(L, { sim: true, seed, deck, upgrades, diff: o.diff, autoCollect: true });
  const bot = new Bot(g, makeRng(seed ^ 0x9e3779b9), o.skill || 1);
  const dt = o.dt || STEP * 2;
  const maxT = o.maxT || (L.endless ? 1800 : 1500);
  while ((g.state === 'play' || g.state === 'winning') && g.t < maxT) {
    bot.update(dt);
    g.step(dt);
  }
  const res = g.result();
  res.timeout = g.t >= maxT;
  res.deck = deck;
  return res;
}
function simulateBatch(L, n, o = {}) {
  let wins = 0, t = 0, mowers = 0;
  for (let i = 0; i < n; i++) {
    const r = simulateLevel(L, Object.assign({}, o, { seed: (o.seed0 || 1000) + i * 7919 }));
    if (r.won) wins++;
    t += r.t; mowers += r.mowersLost;
  }
  return { id: L.id, n, win: wins / n, avgT: t / n, mowers: mowers / n };
}

// Die 7 Bosse. Jeder Angriff hat ein Warnsignal (Telegraph) vorher.
Object.assign(Game.prototype, {
  spawnBoss() {
    const B = BOSSES[this.L.boss];
    const hp = B.hp * (0.3 + 0.7 * this.diff) * (this.rules.enemyHp || 1);
    const startRow = this.L.boss === 'krake' ? 2 : 2;
    const e = {
      uid: UID++, id: B.id, def: { name: B.name, hp, boss: true, speed: 0, eat: 0, cost: 0 }, boss: true, row: startRow, x: 10.6, ox: 10.6, y: 0, t: 0,
      hp, maxHp: hp, hat: null, shield: null, speed: 0, eat: 0, state: 'enter',
      slowT: 0, slowF: 1, freezeT: 0, bindT: 0, stunT: 0, cryT: 0, stopT: 0, ccImm: 0, wasCC: false, popT: 0,
      burnT: 0, burnDps: 0, poisonT: 0, poisonDps: 0, bindDps: 0, frogT: 0, flash: 0, dead: false, moving: false, curSpeed: 0,
      flying: false, underground: false, submerged: false, hitW: 0.75, phase: 0,
      ai: { phase: 1, home: 8.35, enterT: 2.2, moveT: 8, atkT: 4, sumT: 10, spT: 14, sp2T: 20, guard: null },
    };
    e.aggro = (B.aggro || 1) * (0.5 + 0.5 * Math.min(1.6, this.diff));
    BOSS_AI[B.id].init(this, e);
    this.boss = e;
    this.enemies.push(e); this.rowEnemies[e.row].push(e);
    this.fx('bossIntro', { e });
    return e;
  },
});

// Gemeinsame Boss-Bausteine
const BossKit = {
  phaseOf(e) { const f = e.hp / e.maxHp; return f > 0.66 ? 1 : f > 0.33 ? 2 : 3; },
  // Reinlaufen, Phasenwechsel, Reihenwechsel, Kriechen in Phase 3
  base(g, e, dt, inCC, o = {}) {
    const ai = e.ai;
    if (ai.enterT > 0) { ai.enterT -= dt; e.x = lerp(ai.home, 10.6, Math.max(0, ai.enterT / 2.2)); e.state = 'enter'; return false; }
    const ph = BossKit.phaseOf(e);
    if (ph !== ai.phase) { ai.phase = ph; g.fx('bossPhase', { e, phase: ph }); if (o.onPhase) o.onPhase(ph); }
    if (e.freezeT > 0 || e.stunT > 0 || e.stopT > 0) return false;
    const slow = e.slowF;
    // Reihenwechsel mit Schatten-Vorwarnung
    if (o.rows && ai.moveTo == null) {
      ai.moveT -= dt * slow;
      if (ai.moveT <= 0) {
        const opts = o.rows.filter(r => r !== e.row && g.active[r]);
        if (opts.length) { ai.moveTo = g.rng.pick(opts); ai.moveWarn = 1.2; g.fx('bossMoveWarn', { e, to: ai.moveTo }); }
        ai.moveT = (o.moveEvery || 9) * (ai.phase === 3 ? 0.7 : 1);
      }
    } else if (ai.moveTo != null) {
      ai.moveWarn -= dt;
      if (ai.moveWarn <= 0) { e.fromRow = e.row; e.row = ai.moveTo; e.hopT = 0.5; ai.moveTo = null; g.fx('bossMove', { e }); }
    }
    // Wutphase: langsam nach vorn, Pflanzen werden zerdrückt
    if (ai.phase === 3 && o.creep) {
      const f = g.frontCell(e);
      if (f) {
        const cell = f.cell;
        const top = cell.shield || cell.main || cell.pad;
        if (top) { g.hurtStack(e.row, f.c, 160 * dt, 'smash'); e.state = 'smash'; return true; }
      }
      e.x -= o.creep * slow * dt; e.moving = true; e.curSpeed = o.creep;
    }
    e.state = 'idle';
    return true;
  },
  throwAt(g, e, kind, r, c, dur, dmg, onHit, reflect = true) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    g.eprojs.push({ uid: UID++, kind, from: e.uid, row: r, col: c, sx: e.x, sr: e.row, t: 0, dur, dmg, reflect, onHit, boss: true });
    g.tiles[r][c].warn = Math.max(g.tiles[r][c].warn, dur);
  },
  randomPlantTile(g, filter) {
    const opts = [];
    for (const r of g.L.rows) for (let c = 0; c < COLS; c++) {
      const cell = g.cells[r][c];
      const top = cell.shield || cell.main || cell.pad;
      // Bosse zielen lieber auf die vorderen Kampfpflanzen als auf die Sonnenpflanzen ganz hinten
      if (top && (!filter || filter(top))) opts.push({ rc: [r, c], w: (top.kind === 'producer' || top.kind === 'bank' ? 0.25 : 1) * (0.5 + c * 0.15) });
    }
    if (!opts.length) return [g.rng.pick(g.L.rows), g.rng.int(1, 6)];
    return g.rng.weighted(opts, o => o.w).rc;
  },
  summon(g, e, ids, rows) {
    for (const id of ids) {
      const rs = (rows || g.L.rows).filter(r => g.active[r]);
      const r = g.rng.pick(rs);
      const m = g.spawnEnemy(id, r, SPAWN_X - g.rng.range(0, 0.6));
      m.popT = 0.4;
    }
    g.fx('bossSummon', { e });
  },
};

const BOSS_AI = {
  // Welt 1: wechselt Reihen, wirft Matschkugeln, ruft Eskorte
  matschkoenig: {
    init(g, e) { e.ai.atkT = 5; e.ai.sumT = 9; },
    update(g, e, dt, inCC) {
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 9, creep: 0.035 })) return;
      const ai = e.ai, slow = e.slowF;
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = ai.phase === 1 ? 5 : 4;
        e.act = 0.6;
        const n = ai.phase;
        for (let k = 0; k < n; k++) {
          const [r, c] = BossKit.randomPlantTile(g);
          BossKit.throwAt(g, e, 'mud', r, c, 1.5 + k * 0.25, 110, null);
        }
        g.fx('bossThrow', { e });
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = ai.phase === 3 ? 11 : 14;
        const ids = ai.phase === 1 ? ['matschling', 'huetchen'] : ai.phase === 2 ? ['huetchen', 'eimer', 'matschling'] : ['eimer', 'huetchen', 'laeufer', 'zeitung'];
        BossKit.summon(g, e, ids);
      }
    },
  },
  // Welt 2: verdunkelt Reihen, beschwört Gräber, verhext Pflanzen
  hexe: {
    init(g, e) { e.ai.atkT = 6; e.ai.sumT = 12; e.ai.spT = 8; },
    update(g, e, dt, inCC) {
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 8, creep: 0.03 })) return;
      const ai = e.ai, slow = e.slowF;
      ai.spT -= dt * slow;
      if (ai.spT <= 0) {
        ai.spT = 13;
        const rows = g.rng.shuffle(g.L.rows.slice()).slice(0, ai.phase >= 2 ? 2 : 1);
        for (const r of rows) g.rowFx[r].dark = 11;
        g.fx('darkness', { e, rows });
        e.act = 0.6;
      }
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = ai.phase === 3 ? 6 : 9;
        const [r, c] = BossKit.randomPlantTile(g, p => p.def.layer === 'main');
        BossKit.throwAt(g, e, 'beam', r, c, 1.0, 0, null);
        e.act = 0.5;
        g.fx('castStart', { e });
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = 15;
        const n = ai.phase >= 2 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const opts = [];
          for (const r of g.L.rows) for (let c = 3; c < COLS; c++) { const t = g.tiles[r][c], cell = g.cells[r][c]; if (!t.grave && !cell.main && !cell.pad) opts.push([r, c]); }
          if (!opts.length) break;
          const [r, c] = g.rng.pick(opts);
          g.tiles[r][c].grave = { hp: 300 };
          const m = g.spawnEnemy(g.rng() < 0.5 ? 'matschling' : ai.phase === 3 ? 'tuer' : 'huetchen', r, c + 0.6);
          m.popT = 1.2; m.rise = 1.2;
          g.fx('graveRise', { r, c });
        }
      }
    },
  },
  // Welt 3: Tentakel blockieren Felder, taucht ab (dann treffen nur Würfe)
  krake: {
    init(g, e) { e.ai.atkT = 5; e.ai.sumT = 12; e.ai.spT = 16; e.ai.subT = 0; },
    update(g, e, dt, inCC) {
      const ai = e.ai;
      const water = (g.W.water || [2, 3]).filter(r => g.active[r]);
      if (ai.subT > 0) {
        ai.subT -= dt;
        if (ai.subT <= 0) { e.submerged = false; ai.guard = null; g.fx('bossEmerge', { e }); }
      }
      if (!BossKit.base(g, e, dt, inCC, { rows: ai.subT > 0 ? null : water, moveEvery: 12, creep: 0.03 })) return;
      const slow = e.slowF;
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = ai.phase === 3 ? 4.5 : 6.5;
        const n = ai.phase >= 2 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const [r, c] = BossKit.randomPlantTile(g);
          BossKit.throwAt(g, e, 'tentacle', r, Math.min(7, Math.max(1, c)), 1.6, 260, (g2, q) => {
            g2.hurtStack(q.row, q.col, q.dmg, 'smash');
            g2.tiles[q.row][q.col].blockT = 8;
            g2.fx('tentacle', { r: q.row, c: q.col });
          }, false);
        }
        e.act = 0.6;
      }
      ai.spT -= dt * slow;
      if (ai.spT <= 0 && ai.subT <= 0) {
        ai.spT = 17;
        ai.subT = 5; e.submerged = true; ai.guard = { arc: 1, mower: 1 };
        const opts = water.filter(r => r !== e.row);
        if (opts.length) { e.fromRow = e.row; e.row = g.rng.pick(opts); e.hopT = 0.5; }
        g.fx('bossDive', { e });
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = 14;
        BossKit.summon(g, e, ['taucher', 'taucher'], water);
        if (ai.phase >= 2) BossKit.summon(g, e, ['ballon', 'huetchen']);
      }
    },
  },
  // Welt 4: Raketen, Schulterkanone (rote Linie), Selbstreparatur
  titan: {
    init(g, e) { e.ai.atkT = 6; e.ai.sumT = 14; e.ai.spT = 12; e.ai.sp2T = 22; e.ai.metal = true; e.ai.repair = 0; },
    onDamage(g, e, amt) { if (e.ai.repair > 0) { e.ai.repairDmg += amt; if (e.ai.repairDmg >= 650) { e.ai.repair = 0; g.fx('repairBreak', { e }); } } },
    update(g, e, dt, inCC) {
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 11, creep: 0.03 })) return;
      const ai = e.ai, slow = e.slowF;
      if (ai.repair > 0) {
        ai.repair -= dt;
        e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.022 * dt);
        e.state = 'repair';
        return;
      }
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = ai.phase === 3 ? 4.5 : 6;
        const n = 1 + ai.phase;
        for (let k = 0; k < n; k++) { const [r, c] = BossKit.randomPlantTile(g); BossKit.throwAt(g, e, 'rocket', r, c, 1.6 + k * 0.2, 100, null); }
        e.act = 0.5; g.fx('rockets', { e });
      }
      ai.spT -= dt * slow;
      if (ai.spT <= 0) {
        ai.spT = 14;
        const r = g.rng.pick(g.L.rows);
        g.zones.push({ kind: 'laser', r, t: 0, dur: 1.9, done: false });
        g.rowFx[r].laserWarn = 1.9;
        g.fx('laserWarn', { e, r });
      }
      ai.sp2T -= dt;
      if (ai.sp2T <= 0 && ai.phase >= 2) {
        ai.sp2T = 22;
        ai.repair = 5; ai.repairDmg = 0;
        g.fx('repair', { e });
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = 15;
        BossKit.summon(g, e, ai.phase === 3 ? ['gigant'] : ['eimer', 'schleuder']);
      }
    },
  },
  // Welt 5: friert Pflanzen ein, Eisstürme bremsen Reihen
  frostkaiser: {
    init(g, e) { e.ai.atkT = 6; e.ai.sumT = 13; e.ai.spT = 15; e.ai.fireMul = 1.5; e.ai.iceMul = 0.5; },
    update(g, e, dt, inCC) {
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 10, creep: 0.03 })) return;
      const ai = e.ai, slow = e.slowF;
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = ai.phase === 3 ? 5 : 7;
        const n = ai.phase + 1;
        for (let k = 0; k < n; k++) {
          const [r, c] = BossKit.randomPlantTile(g, p => p.iceT <= 0);
          BossKit.throwAt(g, e, 'ice', r, c, 1.3, 40, (g2, q) => {
            const cell = g2.cells[q.row][q.col];
            for (const p of [cell.main, cell.shield, cell.pad]) if (p) { p.iceT = 6; g2.fx('plantFreeze', { p }); }
            g2.hurtStack(q.row, q.col, q.dmg, 'hit');
          });
        }
        e.act = 0.5; g.fx('bossThrow', { e });
      }
      ai.spT -= dt * slow;
      if (ai.spT <= 0) {
        ai.spT = 17;
        const rows = g.rng.shuffle(g.L.rows.slice()).slice(0, ai.phase >= 2 ? 2 : 1);
        for (const r of rows) g.rowFx[r].blizzard = 6;
        g.fx('blizzard', { e, rows });
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = ai.phase === 3 ? 12 : 15;
        BossKit.summon(g, e, ai.phase >= 2 ? ['eisbahn', 'huetchen'] : ['huetchen', 'matschling', 'eimer']);
      }
    },
  },
  // Welt 6: Sandstürme, Mumien, Sarkophag-Schild; Feuer ist seine Schwäche
  pharao: {
    init(g, e) { e.ai.atkT = 6; e.ai.sumT = 12; e.ai.spT = 10; e.ai.sp2T = 16; e.ai.fireMul = 2; e.ai.shieldT = 0; },
    update(g, e, dt, inCC) {
      const ai = e.ai;
      if (ai.shieldT > 0) { ai.shieldT -= dt; if (ai.shieldT <= 0) { ai.guard = null; g.fx('shieldDown', { e }); } }
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 10, creep: 0.03 })) return;
      const slow = e.slowF;
      ai.spT -= dt * slow;
      if (ai.spT <= 0) {
        ai.spT = 11;
        const rows = g.rng.shuffle(g.L.rows.slice()).slice(0, ai.phase >= 2 ? 3 : 2);
        for (const r of rows) g.rowFx[r].gust = 6;
        g.fx('sandstorm', { e, rows });
      }
      ai.sp2T -= dt;
      if (ai.sp2T <= 0) {
        ai.sp2T = ai.phase === 3 ? 13 : 17;
        ai.shieldT = 6; ai.guard = { arc: 1, homing: 1, lightning: 1, back: 1, reflect: 1 };
        g.fx('shieldUp', { e });
      }
      ai.atkT -= dt * slow;
      if (ai.atkT <= 0) {
        ai.atkT = 6;
        const [r, c] = BossKit.randomPlantTile(g);
        BossKit.throwAt(g, e, 'scarab', r, c, 1.5, 130, null);
        e.act = 0.5;
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = 14;
        BossKit.summon(g, e, ai.phase === 1 ? ['mumie', 'matschling'] : ['mumie', 'mumie', 'sandsturm']);
      }
    },
  },
  // Welt 7: dreiphasig – Feuerbälle, Lava-Felder, Wutphase mit Lava-Matschlingen
  glutzahn: {
    init(g, e) { e.ai.atkT = 4; e.ai.sumT = 14; e.ai.spT = 10; e.ai.fireImmune = true; e.ai.iceMul = 2; },
    update(g, e, dt, inCC) {
      if (!BossKit.base(g, e, dt, inCC, { rows: g.L.rows, moveEvery: 9, creep: 0.04 })) return;
      const ai = e.ai, rage = ai.phase === 3 ? 1.5 : 1, slow = e.slowF;
      ai.atkT -= dt * slow * rage;
      if (ai.atkT <= 0) {
        ai.atkT = 4.5;
        const n = ai.phase === 1 ? 2 : 3;
        for (let k = 0; k < n; k++) {
          const [r, c] = BossKit.randomPlantTile(g);
          BossKit.throwAt(g, e, 'fireball', r, c, 1.5, 90, (g2, q) => {
            g2.hurtStack(q.row, q.col, q.dmg, 'burn');
            const t = g2.tiles[q.row][q.col]; t.lava = Math.max(t.lava, 2.5);
            g2.fx('impact', { r: q.row, c: q.col, kind: 'fireball' });
          });
        }
        e.act = 0.5; g.fx('bossThrow', { e });
      }
      if (ai.phase >= 2) {
        ai.spT -= dt * slow;
        if (ai.spT <= 0) {
          ai.spT = 10;
          const opts = [];
          for (const r of g.L.rows) for (let c = 0; c < COLS; c++) { const t = g.tiles[r][c], cell = g.cells[r][c]; if (!t.lava && !t.lavaWarn && !cell.main && !cell.pad) opts.push([r, c]); }
          g.rng.shuffle(opts);
          for (const [r, c] of opts.slice(0, 3)) { g.tiles[r][c].lavaWarn = 2; g.tiles[r][c].lavaDur = 10; }
          g.fx('lavaWarn', { e });
        }
      }
      ai.sumT -= dt * slow;
      if (ai.sumT <= 0) {
        ai.sumT = ai.phase === 3 ? 9 : 14;
        BossKit.summon(g, e, ai.phase === 3 ? ['lava', 'lava', 'zauberer'] : ai.phase === 2 ? ['lava', 'huetchen'] : ['huetchen', 'eimer']);
      }
    },
  },
};

// Laser des Titans: nach dem Warnsignal trifft er die ganze Reihe
const _zoneUpdate = Game.prototype.updateZones;
Game.prototype.updateZones = function (dt) {
  for (const z of this.zones) {
    if (z.kind === 'laser' && !z.done && z.t + dt >= z.dur) {
      z.done = true;
      for (let c = 0; c < COLS; c++) this.hurtStack(z.r, c, 120, 'hit');
      this.fx('laser', { r: z.r });
    }
  }
  for (let r = 0; r < ROWS; r++) if (this.rowFx[r].laserWarn > 0) this.rowFx[r].laserWarn -= dt;
  _zoneUpdate.call(this, dt);
};

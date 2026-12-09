// Verhalten der Matschlinge, Projektile, Schaden und Statuseffekte.
Object.assign(Game.prototype, {
  spawnEnemy(id, row, x) {
    const d = ENEMIES[id];
    const hpMul = this.rules.enemyHp || 1;
    const isWater = this.tiles[row][0].type === 'water';
    const e = {
      uid: UID++, id, def: d, row, x, ox: x, y: 0, t: 0,
      hp: d.hp * hpMul, maxHp: d.hp * hpMul,
      hat: d.hat ? { kind: d.hat.kind, hp: d.hat.hp * hpMul, max: d.hat.hp * hpMul, metal: !!d.hat.metal } : null,
      shield: d.shield ? { kind: d.shield.kind, hp: d.shield.hp * hpMul, max: d.shield.hp * hpMul, metal: !!d.shield.metal, blocks: d.shield.blocks } : null,
      speed: d.speed * (this.rules.speed || 1), eat: d.eat, state: 'walk',
      slowT: 0, slowF: 1, freezeT: 0, bindT: 0, stunT: 0, cryT: 0, stopT: 0, ccImm: 0, wasCC: false, popT: 0,
      burnT: 0, burnDps: 0, poisonT: 0, poisonDps: 0, bindDps: 0, frogT: 0,
      flash: 0, dead: false, moving: false, curSpeed: 0,
      flying: !!d.flying, underground: !!d.digger, submerged: !!d.diver && isWater, swim: isWater && !d.diver,
      hitW: d.giant ? 0.5 : d.small ? 0.24 : 0.32,
      pole: !!d.pole, angry: false, atkT: 1.5, castT: 0, discoT: 0, healT: 0, gustT: 2, smash: 0, smashCd: 0,
      phase: Math.random() * 10,
    };
    if (d.flag) e.flagBearer = true;
    this.enemies.push(e);
    this.rowEnemies[row].push(e);
    this.fx('spawn', { e });
    return e;
  },

  frontCell(e) {
    const front = e.x - e.hitW;
    const c = Math.floor(front);
    if (c < 0 || c >= COLS) return null;
    if (front > c + (e.def.vehicle ? 0.9 : 0.82)) return null;
    return { c, cell: this.cells[e.row][c] };
  },
  frontPlant(e) {
    if (e.flying || e.underground) return null;
    const f = this.frontCell(e);
    if (!f) return null;
    const cell = f.cell;
    const main = cell.main && cell.main.def.layer !== 'ground' ? cell.main : null;
    return cell.shield || main || cell.pad || null;
  },

  updateEnemies(dt) {
    const list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.dead) continue;
      e.ox = e.x; e.t += dt;
      if (e.flash > 0) e.flash -= dt;
      if (e.hopT > 0) e.hopT -= dt;
      if (e.pushT > 0) e.pushT -= dt;
      if (e.hitTick > 0) e.hitTick -= dt;
      if (e.chewFx > 0) e.chewFx -= dt;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slowF = 1; }
      if (e.freezeT > 0) e.freezeT -= dt;
      if (e.bindT > 0) { e.bindT -= dt; if (e.bindDps) this.damage(e, e.bindDps * dt, 'bind', { quiet: true }); }
      if (e.stunT > 0) e.stunT -= dt;
      if (e.cryT > 0) e.cryT -= dt;
      if (e.stopT > 0) e.stopT -= dt;
      if (e.ccImm > 0) e.ccImm -= dt;
      if (e.frogT > 0) e.frogT -= dt;
      if (e.burnT > 0) { e.burnT -= dt; this.damage(e, e.burnDps * dt, 'fire', { fire: true, quiet: true }); }
      if (e.poisonT > 0) { e.poisonT -= dt; this.damage(e, e.poisonDps * dt, 'poison', { quiet: true }); }
      if (e.dead) continue;
      const inCC = e.freezeT > 0 || e.bindT > 0 || e.stunT > 0 || e.cryT > 0 || e.stopT > 0;
      if (e.wasCC && !inCC) e.ccImm = CC_IMMUNE;
      e.wasCC = inCC;
      e.moving = false;
      if (e.boss) { BOSS_AI[e.id].update(this, e, dt * e.aggro, inCC); continue; }
      if (e.popT > 0) { e.popT -= dt; continue; }
      if (e.jumpT > 0) {
        e.jumpT -= dt;
        const u = 1 - e.jumpT / 0.75;
        e.x = lerp(e.jumpFrom, e.jumpTo, Ease.inOutSine(Math.min(1, u)));
        e.y = Math.sin(Math.min(1, u) * Math.PI) * 1.3;
        if (e.jumpT <= 0) { e.y = 0; e.pole = false; e.speed = 0.2 * (this.rules.speed || 1); this.fx('land', { e }); }
        continue;
      }
      if (e.flying && e.fallT > 0) continue;
      if (e.freezeT > 0 || e.bindT > 0 || e.stunT > 0 || e.stopT > 0) { e.state = e.state === 'eat' ? 'eat' : 'walk'; continue; }
      let spd = e.speed * e.slowF * (e.angry ? 2.2 : 1) * (e.frogT > 0 ? 0.5 : 1);
      const tc = Math.max(0, Math.min(COLS - 1, Math.floor(e.x)));
      const tile = this.tiles[e.row][tc];
      if (tile.sticky > 0 && !e.flying && e.x < COLS) {
        if (e.underground) { this.surface(e, tc); this.applyCC(e, 'stunT', 2, true); this.fx('stuck', { e }); continue; }
        if (e.def.vehicle && !e.skidded) { e.skidded = true; this.applyCC(e, 'stunT', 1.2, true); this.damage(e, 150, 'trap', {}); this.fx('skid', { e }); continue; }
        spd *= 0.4;
      }
      if (e.cryT > 0) { e.x = Math.min(9.4, e.x + spd * 0.55 * dt); e.state = 'cry'; e.moving = true; e.curSpeed = -spd * 0.55; continue; }

      // Spezialverhalten
      const d = e.def;
      if (e.underground) {
        e.x -= 0.45 * dt * e.slowF; e.moving = true; e.curSpeed = 0.45;
        if (!e.warned && e.x <= 3.6) { e.warned = true; this.mounds.push({ row: e.row, c: 1, uid: e.uid }); this.fx('mound', { row: e.row, c: 1 }); }
        if (e.x <= 1.4) this.surface(e, 1);
        continue;
      }
      if (d.dancer && e.x < 8.6) {
        e.discoT -= dt;
        if (e.discoT <= 0) {
          e.discoT = 12;
          if (!e.dancers) e.dancers = [];
          e.dancers = e.dancers.filter(u => this.enemies.some(x => x.uid === u && !x.dead));
          if (e.dancers.length < 4) this.summonDancers(e);
        }
      }
      if (d.healer) {
        e.healT -= dt;
        if (e.healT <= 0) {
          e.healT = 0.25;
          for (const o of this.enemies) {
            if (o === e || o.dead || o.boss) continue;
            const dx = o.x - e.x, dr = o.row - e.row;
            if (dx * dx + dr * dr > 1.6 * 1.6) continue;
            if (o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + 3); o.healed = 0.4; }
            else if (o.hat && o.hat.hp < o.hat.max) o.hat.hp = Math.min(o.hat.max, o.hat.hp + 3);
          }
        }
      }
      if (d.sand && e.x < 9) {
        e.gustT -= dt;
        if (e.gustT <= 0) { e.gustT = 9; this.rowFx[e.row].gust = 5; this.fx('gust', { r: e.row, e }); }
      }
      if (d.giant && !e.threw && e.hp <= e.maxHp * 0.5 && e.x > 3.5) {
        e.threw = true;
        const imp = this.spawnEnemy('wichtel', e.row, Math.max(1.2, e.x - 5.5));
        imp.popT = 1.0; imp.thrownFrom = e.x; imp.landT = 1.0;
        this.fx('throwImp', { e, imp });
      }
      const pl = this.frontPlant(e);
      if (d.vehicle) {
        e.state = 'drive';
        const f = this.frontCell(e);
        if (f) {
          const cell = f.cell;
          if (cell.main && cell.main.kind === 'trap') { this.removePlant(cell.main, 'used'); this.damage(e, 99999, 'trap', {}); this.fx('tirePop', { e }); continue; }
          for (const q of [cell.shield, cell.main, cell.pad]) if (q) this.removePlant(q, 'crushed');
        }
        e.x -= spd * dt; e.moving = true; e.curSpeed = spd;
        if (tc >= 0 && e.x < COLS) this.tiles[e.row][tc].trail = 20;
        continue;
      }
      if (pl) {
        if (d.giant) {
          e.state = 'smash';
          if (e.smashCd > 0) { e.smashCd -= dt; continue; }
          if (!e.smash) { e.smash = 1.0; this.fx('windup', { e }); }
          e.smash -= dt;
          if (e.smash <= 0) {
            e.smash = 0; e.smashCd = 3;
            this.hurtStack(e.row, Math.floor(e.x - e.hitW), 400, 'smash');
            this.fx('smash', { e });
          }
          continue;
        }
        if (e.pole) {
          e.jumpT = 0.75; e.jumpFrom = e.x; e.jumpTo = Math.max(-0.2, pl.col - 0.15);
          this.fx('vault', { e });
          continue;
        }
        if (e.submerged) { e.submerged = false; this.fx('surface', { e }); }
        e.state = 'eat';
        e.resub = 0.6;
        let dps = e.eat * e.slowF * (e.angry ? 1.5 : 1) * (e.frogT > 0 ? 0 : 1);
        this.hurtPlant(pl, dps * dt, 'eaten', e);
        if (pl.id === 'knollenwall' && pl.s5) this.damage(e, 8 * dt, 'thorn', { quiet: true });
        if (pl.id === 'kuerbisschild' && pl.s5) this.damage(e, 10 * dt, 'thorn', { quiet: true });
        if (!(e.chewFx > 0)) { e.chewFx = 0.32; this.fx('eat', { e, p: pl }); }
        continue;
      }
      if (d.diver && !e.submerged && this.tiles[e.row][tc].type === 'water') {
        e.resub = (e.resub || 0) - dt;
        if (e.resub <= 0) { e.submerged = true; this.fx('dive', { e }); }
      }
      // Fernkämpfer bleiben stehen, solange sie Ziele haben
      if (d.ranged && e.x <= 7.6 && e.x < 9) {
        const targets = this.plantsInRow(e.row, e.x - 0.6);
        if (targets.length && e.frogT <= 0) {
          e.state = 'aim';
          e.atkT -= dt;
          if (e.atkT <= 0) {
            e.atkT = 4;
            const t = this.rng.pick(targets);
            this.eprojs.push({ uid: UID++, kind: 'ball', from: e.uid, row: e.row, col: t.col, sx: e.x, sr: e.row, t: 0, dur: 1.3, dmg: 60, reflect: true });
            this.tiles[e.row][t.col].warn = 1.3;
            this.fx('sling', { e, c: t.col });
          }
          continue;
        }
      }
      if (d.wizard && e.x <= 8.2 && e.frogT <= 0) {
        if (e.castT > 0) {
          e.castT -= dt; e.state = 'cast';
          if (e.castT <= 0) {
            const t = this.plants.find(q => q.uid === e.castTgt && !q.dead);
            if (t) this.eprojs.push({ uid: UID++, kind: 'beam', from: e.uid, row: t.row, col: t.col, sx: e.x, sr: e.row, t: 0, dur: 0.45, dmg: 0, reflect: true });
            e.atkT = 8;
          }
          continue;
        }
        const cands = this.plants.filter(q => !q.dead && q.frogT <= 0 && q.def.layer === 'main' && Math.abs(q.row - e.row) <= 1 && q.x < e.x - 0.3);
        if (cands.length) {
          e.atkT -= dt;
          e.state = 'aim';
          if (e.atkT <= 0) { const t = this.rng.pick(cands); e.castTgt = t.uid; e.castT = 0.8; this.fx('castStart', { e, p: t }); }
          continue;
        }
      }
      e.state = 'walk';
      e.x -= spd * dt; e.moving = true; e.curSpeed = spd;
    }
    compact(this.enemies, e => !e.dead);
  },

  plantsInRow(r, maxX) {
    const out = [];
    for (let c = 0; c < COLS; c++) {
      if (c + 0.5 >= maxX) break;
      const cell = this.cells[r][c];
      const top = cell.shield || (cell.main && cell.main.def.layer !== 'ground' ? cell.main : null) || cell.pad;
      if (top) out.push(top);
    }
    return out;
  },

  surface(e, c) {
    e.underground = false;
    e.x = Math.min(e.x, c + 0.6);
    e.popT = 0.8;
    this.mounds = this.mounds.filter(m => m.uid !== e.uid);
    this.fx('surface', { e });
  },

  summonDancers(e) {
    const spots = [[e.row - 1, e.x], [e.row + 1, e.x], [e.row, e.x + 0.9], [e.row, e.x - 0.9]];
    for (const [r, x] of spots) {
      if (e.dancers.length >= 4) break;
      if (r < 0 || r >= ROWS || !this.active[r] || x > SPAWN_X || x < 0.5) continue;
      const d = this.spawnEnemy('taenzer', r, x);
      d.popT = 1; d.rise = 1;
      e.dancers.push(d.uid);
    }
    this.fx('disco', { e });
  },

  hurtPlant(p, amt, cause, eater) {
    if (p.dead || amt <= 0) return;
    if (p.frogT > 0) { p.frogHp -= amt; p.hitT = 0.1; if (p.frogHp <= 0) this.removePlant(p, cause); return; }
    p.hp -= amt; p.hitT = 0.1;
    if (p.hp <= 0) this.removePlant(p, cause);
  },
  // Schaden auf den Stapel eines Feldes: Schild -> Pflanze -> Seerose
  hurtStack(r, c, amt, cause) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
    const cell = this.cells[r][c];
    for (const key of ['shield', 'main', 'pad']) {
      const p = cell[key];
      if (!p || amt <= 0) continue;
      if (key === 'main' && p.def.layer === 'ground' && cause !== 'smash' && cause !== 'hit') continue;
      const has = p.frogT > 0 ? p.frogHp : p.hp;
      this.hurtPlant(p, amt, cause);
      amt -= has;
    }
  },

  applySlow(e, f, dur) {
    if (e.dead) return;
    if (e.slowT <= 0 || f < e.slowF) { e.slowF = f; e.slowT = dur; }
    else if (f === e.slowF) e.slowT = Math.max(e.slowT, dur);
  },
  applyCC(e, key, dur, force) {
    if (e.dead) return false;
    if (e.ccImm > 0 && !force) return false;
    if (e.boss && key === 'cryT') return false;
    if (e.boss || e.def.giant) dur *= 0.5;
    e[key] = Math.max(e[key], dur);
    if (key === 'freezeT') this.fx('freeze', { e });
    return true;
  },

  damage(e, amt, kind, o = {}) {
    if (e.dead || amt <= 0) return 0;
    if (e.underground && !o.hitUnder) return 0;
    if (e.submerged && kind !== 'arc' && kind !== 'bite' && kind !== 'mower') return 0;
    const bd = e.boss ? BOSSES[e.id] : null;
    if (o.fire) {
      if (e.def.fireImmune || (bd && e.ai.fireImmune)) { if (!o.quiet) this.fx('immune', { e }); return 0; }
      amt *= e.def.fireMul || (e.ai && e.ai.fireMul) || 1;
    }
    if (o.ice) amt *= e.def.iceMul || (e.ai && e.ai.iceMul) || 1;
    if (o.metalBonus && ((e.hat && e.hat.metal) || (e.shield && e.shield.metal) || (e.ai && e.ai.metal))) amt *= o.metalBonus;
    if (e.frogT > 0) amt *= 1.5;
    if (e.boss) {
      if (o.instant) amt *= 0.25;
      if (e.ai.guard && !e.ai.guard[kind]) { if (!o.quiet) this.fx('blocked', { e }); return 0; }
      if (e.ai.dmgMul) amt *= e.ai.dmgMul;
    }
    let rest = amt;
    if (e.shield && e.shield.blocks && e.shield.blocks[kind]) {
      const s = e.shield;
      s.hp -= rest; rest = 0;
      if (s.hp <= 0) {
        e.shield = null;
        this.fx('shieldOff', { e, kind: s.kind });
        if (s.kind === 'paper' && e.def.angry) { e.angry = true; this.fx('angry', { e }); }
      }
    }
    if (rest > 0 && e.hat) {
      const h = e.hat, take = Math.min(h.hp, rest);
      h.hp -= take; rest -= take;
      if (h.hp <= 0) { e.hat = null; this.fx('hatOff', { e, kind: h.kind }); }
    }
    if (rest > 0) e.hp -= rest;
    if (!o.quiet) { e.flash = 0.09; this.fx('hit', { e, kind, amt, crit: o.crit }); }
    else if (!(e.flash > 0.02)) e.flash = 0.04;
    if (e.boss && BOSS_AI[e.id].onDamage) BOSS_AI[e.id].onDamage(this, e, amt, kind);
    if (e.hp <= 0) this.kill(e, kind);
    return amt;
  },

  kill(e, cause) {
    if (e.dead) return;
    e.dead = true; e.hp = 0;
    this.stats.kills++;
    if (!this.stats.firstKillT) this.stats.firstKillT = this.t;
    this.lastKill = { x: e.x, row: e.row };
    if (!e.def.minion && !e.boss) {
      const roll = this.rng();
      if (roll < 0.012) { this.coins += 25; this.stats.coins += 25; this.fx('coin', { e, v: 25 }); }
      else if (roll < 0.07) { this.coins += 5; this.stats.coins += 5; this.fx('coin', { e, v: 5 }); }
    }
    if (e.def.splitter && cause !== 'chomp') {
      for (const dx of [-0.25, 0.3]) { const b = this.spawnEnemy('blaeschen', e.row, Math.max(0.2, Math.min(SPAWN_X, e.x + dx))); b.popT = 0.5; }
    }
    if (e.def.lavaPuddle) {
      const c = Math.floor(e.x);
      if (c >= 0 && c < COLS) { const t = this.tiles[e.row][c]; t.lava = Math.max(t.lava, 10); this.fx('lavaOn', { r: e.row, c }); }
    }
    if (e.boss) { this.boss.dead = true; BOSS_AI[e.id].onDeath && BOSS_AI[e.id].onDeath(this, e); for (const o of this.enemies) if (!o.dead && o !== e) { o.dead = true; this.fx('poof', { e: o }); } this.spawnQ.length = 0; }
    this.fx('die', { e, cause });
  },

  // ---------- Spieler-Projektile ----------
  updateProjectiles(dt) {
    compact(this.projs, p => {
      p.ox = p.x;
      switch (p.kind) {
        case 'kern': case 'eis': case 'stachel': case 'spore': {
          if (p.wait > 0) { p.wait -= dt; return true; }
          p.x += p.vx * dt;
          if (p.x >= p.maxX) { if (this.W.roof && Math.abs(p.maxX - ROOF_EDGE) < 0.01) this.fx('bounce', { p }); else this.fx('fizzle', { p }); return false; }
          if (p.x > 10) return false;
          let tgt = null;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.underground || e.submerged) continue;
            if (e.flying && !p.air) continue;
            if (p.hit && p.hit.has(e.uid)) continue;
            if (Math.abs(e.x - p.x) < e.hitW + 0.06 && (!tgt || e.x < tgt.x)) tgt = e;
          }
          if (!tgt) return true;
          let dmg = p.dmg;
          if (this.rowFx[p.row].gust > 0) dmg *= 0.5;
          const blocked = tgt.shield && tgt.shield.blocks && tgt.shield.blocks.straight && tgt.shield.kind === 'door';
          this.damage(tgt, dmg, 'straight', { ice: p.ice, crit: p.crit });
          if (p.ice && !tgt.dead && !blocked) {
            const im = tgt.def.iceMul || (tgt.ai && tgt.ai.iceMul) || 1;
            this.applySlow(tgt, p.slow, p.slowDur * im);
            if (this.t - (tgt.lastIce || -9) <= p.freezeWin) this.applyCC(tgt, 'freezeT', p.freezeDur * (im > 1 ? 1.5 : 1));
            tgt.lastIce = this.t;
            if (p.shard) for (const o of this.rowList(p.row)) if (o !== tgt && !o.dead && Math.abs(o.x - tgt.x) < 0.9) this.damage(o, 4, 'straight', { quiet: true, ice: true });
          }
          if (p.chill && !tgt.dead) this.applySlow(tgt, 0.8, 1);
          if (p.poison && !tgt.dead) { tgt.poisonT = 3; tgt.poisonDps = 4; }
          if (blocked) return false;
          p.pierce--;
          if (p.pierce <= 0) return false;
          if (!p.hit) p.hit = new Set();
          p.hit.add(tgt.uid);
          p.dmg *= 1 - p.falloff;
          return true;
        }
        case 'lob': {
          p.t += dt;
          const u = Math.min(1, p.t / p.dur);
          p.oh = p.h;
          p.x = lerp(p.x0, p.x1, u);
          p.h = Math.sin(u * Math.PI) * 2.1;
          if (u < 1) return true;
          let tgt = this.enemies.find(e => e.uid === p.tgt && !e.dead && !e.flying && !e.underground && e.row === p.row && Math.abs(e.x - p.x1) < 0.75);
          if (!tgt) {
            let bd = 0.6;
            for (const e of this.rowList(p.row)) { if (e.dead || e.flying || e.underground) continue; const d = Math.abs(e.x - p.x1); if (d < bd) { bd = d; tgt = e; } }
          }
          if (tgt) {
            this.damage(tgt, p.dmg, 'arc', {});
            if (p.stun) this.applyCC(tgt, 'stunT', 1);
          }
          const hx = tgt ? tgt.x : p.x1;
          for (let r = p.row - (p.wide ? 1 : 0); r <= p.row + (p.wide ? 1 : 0); r++) {
            for (const e of this.rowList(r)) {
              if (e === tgt || e.dead || e.flying || e.underground) continue;
              if (Math.abs(e.x - hx) <= 1) this.damage(e, p.splash, 'arc', { quiet: true });
            }
          }
          this.fx('lobHit', { x: hx, row: p.row, hit: !!tgt });
          return false;
        }
        case 'bee': {
          p.life -= dt;
          p.ory = p.ry;
          if (p.life <= 0) return false;
          let tgt = p.te && !p.te.dead && !p.te.underground && !p.te.submerged ? p.te : null;
          if (!tgt) {
            if (p.te) p.te.beeCount = Math.max(0, (p.te.beeCount || 1) - 1);
            tgt = this.pickBeeTarget(p.x, p.ry);
            p.te = tgt;
            if (tgt) tgt.beeCount = (tgt.beeCount || 0) + 1;
          }
          let tx = p.x + 1, ty = p.ry - 1;
          if (tgt) { tx = tgt.x; ty = tgt.row - (tgt.flying ? 0.55 : 0.25); }
          const dx = tx - p.x, dy = ty - p.ry, dist = Math.hypot(dx, dy) || 1;
          const sp = 4.6;
          const k = Math.min(1, dt * 5);
          p.vx = lerp(p.vx, dx / dist * sp, k); p.vy = lerp(p.vy, dy / dist * sp, k);
          p.x += p.vx * dt; p.ry += p.vy * dt;
          if (tgt && dist < 0.25) {
            this.damage(tgt, p.dmg, 'homing', {});
            if (p.slow && !tgt.dead) this.applySlow(tgt, 0.7, 2);
            tgt.beeCount = Math.max(0, (tgt.beeCount || 1) - 1);
            this.fx('sting', { x: p.x, ry: p.ry });
            return false;
          }
          return !(p.x > 11 || p.x < -2 || p.ry < -3);
        }
        case 'boom': {
          p.spin += dt * 22;
          const sp = 5.5;
          if (p.dir > 0) {
            p.x += sp * dt;
            if (p.x >= 9.35) p.dir = -1;
          } else p.x -= sp * dt;
          const set = p.dir > 0 ? p.hitsOut : p.hitsBack;
          if (set.size < p.maxHits) {
            for (const e of this.rowList(p.row)) {
              if (e.dead || e.underground || e.submerged || set.has(e.uid)) continue;
              if (Math.abs(e.x - p.x) < e.hitW + 0.1) {
                set.add(e.uid);
                this.damage(e, p.dmg, p.dir > 0 ? 'straight' : 'back', {});
                if (set.size >= p.maxHits) break;
              }
            }
          }
          if (p.dir < 0 && p.x <= p.home) { this.fx('catch', { uid: p.plant }); return false; }
          return true;
        }
      }
      return false;
    });
  },

  findMirror(r, c) {
    for (const p of this.plants) {
      if (p.kind !== 'mirror' || p.dead || p.row !== r || p.pauseT > 0 || p.frogT > 0 || p.iceT > 0) continue;
      if (Math.abs(p.col - c) <= p.def.p.reach) return p;
    }
    return null;
  },

  // ---------- Gegner-Projektile (Schleuder, Zauber, Boss) ----------
  updateEnemyProjectiles(dt) {
    compact(this.eprojs, q => {
      q.t += dt;
      if (q.t < q.dur) return true;
      if (q.back) {
        const src = this.enemies.find(e => e.uid === q.from && !e.dead);
        if (src) {
          if (q.kind === 'beam' && !src.boss) { src.frogT = 6; this.fx('frogEnemy', { e: src }); }
          else this.damage(src, Math.max(40, q.dmg) * (q.mirrorS5 ? 2 : 1.5), 'reflect', {});
        }
        return false;
      }
      const m = q.reflect ? this.findMirror(q.row, q.col) : null;
      if (m) {
        m.hits--; m.act = 0.4;
        if (m.hits <= 0) m.pauseT = m.def.p.pause;
        q.back = true; q.t = 0; q.dur = 0.45; q.mirrorS5 = m.s5;
        q.bx = m.x; q.br = m.row;
        this.stats.reflected++;
        this.fx('reflect', { p: m, q });
        return true;
      }
      if (q.onHit) q.onHit(this, q);
      else if (q.kind === 'beam') {
        const cell = this.cells[q.row][q.col];
        const t = cell.main && cell.main.def.layer === 'main' ? cell.main : null;
        if (t && t.frogT <= 0) { t.frogT = 5; t.frogHp = 60; this.stats.frogs++; this.glowDirty = true; this.fx('frog', { p: t }); }
      } else {
        this.hurtStack(q.row, q.col, q.dmg, 'hit');
        this.fx('impact', { r: q.row, c: q.col, kind: q.kind });
      }
      return false;
    });
  },
});

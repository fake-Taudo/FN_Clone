// Verhalten aller Pflanzen.
Object.assign(Game.prototype, {
  plantRate(p) {
    let r = 1 + (p.buff || 0);
    const t = this.tiles[p.row][p.col];
    if (t.ice) r *= 0.7;
    if (this.rowFx[p.row].blizzard > 0) r *= 0.5;
    return r;
  },

  // erster treffbarer Gegner rechts von x in Reihe r
  firstEnemy(r, x, o = {}) {
    let best = null;
    const maxX = o.maxX != null ? o.maxX : 9.35;
    for (const e of this.rowList(r)) {
      if (e.dead || e.underground) continue;
      if (e.submerged && !o.submerged) continue;
      if (e.flying && !o.air) continue;
      if (o.ground && e.flying) continue;
      if (e.x < x - 0.25 || e.x > maxX) continue;
      if (!best || e.x < best.x) best = e;
    }
    return best;
  },

  shooterRange(p) {
    let range = p.def.p.range ? p.def.p.range + (p.s3 && p.id === 'sporling' ? 1 : 0) : 99;
    if (this.rowFx[p.row].dark > 0 && !p.lit) range = Math.min(range, 3);
    return range;
  },

  updatePlants(dt) {
    for (let i = 0; i < this.plants.length; i++) {
      const p = this.plants[i];
      if (p.dead) continue;
      p.t += dt;
      if (p.act > 0) p.act -= dt;
      if (p.hitT > 0) p.hitT -= dt;
      if (p.frogT > 0) { p.frogT -= dt; if (p.frogT <= 0) { this.fx('unfrog', { p }); this.glowDirty = true; } continue; }
      if (p.iceT > 0) { p.iceT -= dt; continue; }
      const P = p.def.p;
      const rate = this.plantRate(p);
      switch (p.kind) {
        case 'producer': {
          p.timer -= dt * rate;
          if (p.timer < 0.6 && !p.glow) { p.glow = true; this.fx('glowUp', { p }); }
          if (p.timer <= 0) {
            p.glow = false; p.drops++;
            p.timer = P.interval;
            let v = P.value;
            if (this.tiles[p.row][p.col].oasis) v *= 2;
            if (p.s5 && p.drops % 4 === 0) v *= 2;
            this.spawnSun(p.x + 0.05, p.row + 0.35, v, 'plant');
            p.act = 0.35;
          }
          break;
        }
        case 'shooter': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          const range = this.shooterRange(p);
          const air = !!PLANT_TRAITS.hitsFlying[p.id];
          const tgt = this.firstEnemy(p.row, p.x, { air, maxX: Math.min(9.35, p.x + range) });
          if (!tgt) { p.timer = 0; break; }
          p.timer = P.interval;
          p.shots++;
          let n = P.n;
          if (p.id === 'doppelspucker' && p.s3 && p.shots % 3 === 0) n = 3;
          for (let k = 0; k < n; k++) this.fireStraight(p, k * 0.13, tgt);
          p.act = 0.25;
          this.fx('shoot', { p });
          break;
        }
        case 'lobber': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          const tgt = this.firstEnemy(p.row, p.x, { submerged: true, ground: true });
          if (!tgt) { p.timer = 0; break; }
          p.timer = P.interval; p.shots++;
          const flight = 0.85;
          const lead = tgt.moving ? tgt.curSpeed * flight * 0.8 : 0;
          const tx = Math.max(p.x + 0.3, tgt.x - lead);
          this.projs.push({ uid: UID++, kind: 'lob', row: p.row, x: p.x, ox: p.x, x0: p.x, x1: tx, t: 0, dur: flight, dmg: P.dmg * p.dmgMul, splash: P.splash * p.dmgMul, tgt: tgt.uid, stun: p.s5 && p.shots % 4 === 0, wide: p.s3, h: 0, oh: 0, from: p.id });
          p.act = 0.35;
          this.fx('lob', { p });
          break;
        }
        case 'mine': {
          if (p.armT > 0) { p.armT -= dt; if (p.armT <= 0) this.fx('armed', { p }); break; }
          const R = p.s5 ? 1.5 : P.radius;
          let trigger = false;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.flying) continue;
            if (e.underground ? Math.abs(e.x - p.x) < 0.5 : (e.x - 0.32 <= p.col + 0.9 && e.x > p.col - 0.3)) { trigger = true; break; }
          }
          if (trigger) {
            for (const e of this.rowList(p.row)) if (!e.dead && !e.flying && !e.submerged && Math.abs(e.x - p.x) <= R + 0.3) this.damage(e, P.dmg * p.dmgMul, 'explosion', { instant: true, hitUnder: true });
            this.fx('explode', { r: p.row, c: p.col, small: true });
            this.removePlant(p, 'used');
          }
          break;
        }
        case 'trap': {
          let contact = 0;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.flying || e.underground || e.submerged) continue;
            if (e.x > p.col - 0.15 && e.x < p.col + 1.15) {
              if (e.def.vehicle) { this.damage(e, 99999, 'trap', {}); this.fx('tirePop', { e }); p.dur = 0; contact++; continue; }
              this.damage(e, P.dps * p.dmgMul * dt, 'trap', { quiet: true });
              if (p.s5) this.applySlow(e, 0.7, 0.3);
              contact++;
              if (e.hitTick == null || e.hitTick <= 0) { e.hitTick = 0.5; this.fx('spike', { e }); }
            }
          }
          if (contact) { p.dur -= dt * contact; p.act = 0.1; }
          if (p.dur <= 0) this.removePlant(p, 'used');
          break;
        }
        case 'chomper': {
          if (p.state === 'chew') { p.chewT -= dt; if (p.chewT <= 0) { p.state = 'ready'; this.fx('chewDone', { p }); } break; }
          if (p.state === 'bite') {
            p.biteT -= dt;
            if (p.biteT <= 0) {
              const e = this.enemies.find(x => x.uid === p.prey);
              if (e && !e.dead) {
                if (e.def.giant) { this.damage(e, P.giantDmg * p.dmgMul, 'bite', {}); p.chewT = P.giantChew; }
                else { this.kill(e, 'chomp'); this.stats.chomped++; p.chewT = p.s3 ? 14 : P.chew; }
                p.state = 'chew'; this.fx('chomp', { p, e });
              } else p.state = 'ready';
            }
            break;
          }
          const range = p.s5 ? 2.4 : P.range;
          const tgt = this.firstEnemy(p.row, p.x, { submerged: true, ground: true, maxX: p.x + range });
          if (tgt && !tgt.boss) { p.state = 'bite'; p.biteT = 0.35; p.prey = tgt.uid; p.act = 0.5; this.fx('biteStart', { p }); }
          break;
        }
        case 'magnet': {
          if (p.recharge > 0) { p.recharge -= dt * rate; if (p.recharge <= 0) { p.holding = []; this.fx('magnetReady', { p }); } break; }
          const R = P.range;
          const cands = [];
          for (const e of this.enemies) {
            if (e.dead || e.underground || e.boss) continue;
            const item = (e.shield && e.shield.metal) ? 'shield' : (e.hat && e.hat.metal) ? 'hat' : null;
            if (!item || e.x > 9.3) continue;
            const dx = e.x - p.x, dr = e.row - p.row;
            if (dx * dx + dr * dr <= R * R) cands.push({ e, item, d: dx * dx + dr * dr });
          }
          if (!cands.length) break;
          cands.sort((a, b) => a.d - b.d);
          const n = p.s5 ? 2 : 1;
          for (let k = 0; k < Math.min(n, cands.length); k++) {
            const { e, item } = cands[k];
            const kind = e[item].kind;
            e[item] = null;
            p.holding.push(kind);
            this.fx('magnet', { p, e, kind });
          }
          p.recharge = P.recharge * (p.s3 ? 0.5 : 1);
          p.act = 0.6;
          break;
        }
        case 'binder': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          let tgt = null;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.flying || e.underground || e.submerged || e.ccImm > 0 || e.bindT > 0) continue;
            if (e.x < p.x - 0.3 || e.x > p.x + P.range + 0.3) continue;
            if (!tgt || e.x < tgt.x) tgt = e;
          }
          if (!tgt) { p.timer = 0; break; }
          if (this.applyCC(tgt, 'bindT', p.s3 ? 5.5 : P.dur)) {
            tgt.bindDps = p.s5 ? 10 : 0;
            p.timer = P.interval; p.act = 0.6;
            this.fx('bind', { p, e: tgt });
          } else p.timer = 0.3;
          break;
        }
        case 'blower': {
          if (p.recharge > 0) { p.recharge -= dt * rate; if (p.recharge <= 0) this.fx('blowerReady', { p }); break; }
          let go = false;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.underground || e.x > 9.3) continue;
            if (e.flying || (e.x > p.x - 0.4 && e.x - p.x <= P.trigger)) { go = true; break; }
          }
          if (!go) break;
          const push = p.s3 ? 3 : P.push;
          for (const e of this.rowList(p.row)) {
            if (e.dead || e.underground) continue;
            if (e.flying) { this.kill(e, 'blow'); continue; }
            if (e.x < p.x - 0.4) continue;
            const k = e.boss ? 0.25 : e.def.giant ? 0.5 : 1;
            e.x = Math.min(SPAWN_X - 0.2, e.x + push * k);
            e.ox = e.x - 0.15;
            e.pushT = 0.5;
          }
          p.recharge = P.recharge * (p.s5 ? 0.65 : 1);
          p.act = 0.8;
          this.fx('blow', { p });
          break;
        }
        case 'bees': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          if (!this.pickBeeTarget(p.x, p.row)) { p.timer = 0; break; }
          p.timer = P.interval;
          const n = p.s3 ? 2 : P.n;
          for (let k = 0; k < n; k++) {
            const tgt = this.pickBeeTarget(p.x, p.row);
            this.projs.push({ uid: UID++, kind: 'bee', row: p.row, x: p.x, ox: p.x, ry: p.row - 0.1 - k * 0.15, ory: p.row, vx: 0.5, vy: -2.5 - k, tgt: tgt ? tgt.uid : 0, dmg: P.dmg * p.dmgMul, life: 7, slow: p.s5 });
          }
          p.act = 0.4;
          this.fx('bees', { p });
          break;
        }
        case 'lightning': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          const cands = this.enemies.filter(e => !e.dead && !e.underground && !e.submerged && e.x < 9.35);
          if (!cands.length) { p.timer = 0; break; }
          p.timer = P.interval;
          let cur = cands[Math.floor(this.rng() * cands.length)];
          const hitSet = new Set([cur.uid]);
          const path = [{ x: cur.x, r: cur.row, e: cur }];
          const stun = p.s5;
          this.damage(cur, P.dmg * p.dmgMul, 'lightning', { metalBonus: P.metal });
          if (stun) this.applyCC(cur, 'stunT', 0.8);
          const chains = p.s3 ? 4 : P.chain;
          for (let k = 0; k < chains; k++) {
            let next = null, bd = 1e9;
            for (const e of cands) {
              if (e.dead || hitSet.has(e.uid)) continue;
              const dx = e.x - cur.x, dr = e.row - cur.row, d = dx * dx + dr * dr;
              if (d <= P.chainR * P.chainR && d < bd) { bd = d; next = e; }
            }
            if (!next) break;
            hitSet.add(next.uid); path.push({ x: next.x, r: next.row, e: next });
            this.damage(next, P.chainDmg * p.dmgMul, 'lightning', { metalBonus: P.metal });
            if (stun) this.applyCC(next, 'stunT', 0.8);
            cur = next;
          }
          p.act = 0.6;
          this.fx('lightning', { p, path });
          break;
        }
        case 'mirror': {
          if (p.pauseT > 0) { p.pauseT -= dt; if (p.pauseT <= 0) { p.hits = p.hitsMax; this.fx('mirrorReady', { p }); } }
          break;
        }
        case 'sticky': {
          p.life -= dt;
          for (let k = 0; k < p.len; k++) { const c = p.col + k; if (c < COLS) this.tiles[p.row][c].sticky = Math.max(this.tiles[p.row][c].sticky, 0.1); }
          if (p.life <= 0) this.removePlant(p, 'used');
          break;
        }
        case 'healer': {
          const R = p.s5 ? 2 : P.r, hps = (p.s3 ? 8 : P.hps) * dt;
          for (const q of this.plants) {
            if (q.dead || q === p || Math.abs(q.row - p.row) > R || Math.abs(q.col - p.col) > R) continue;
            if (q.hp < q.maxHp) { q.hp = Math.min(q.maxHp, q.hp + hps); q.healed = 0.3; }
          }
          if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + hps * 0.5);
          break;
        }
        case 'boomer': {
          p.timer -= dt * rate;
          if (p.timer > 0) break;
          const tgt = this.firstEnemy(p.row, p.x, { air: true });
          if (!tgt) { p.timer = 0; break; }
          p.timer = P.interval;
          const n = p.s5 ? 2 : 1;
          for (let k = 0; k < n; k++) this.projs.push({ uid: UID++, kind: 'boom', row: p.row, x: p.x - k * 0.5, ox: p.x, home: p.x, dir: 1, dmg: P.dmg * p.dmgMul, maxHits: p.s3 ? 5 : P.maxHits, hitsOut: new Set(), hitsBack: new Set(), spin: 0, plant: p.uid });
          p.act = 0.4;
          this.fx('throw', { p });
          break;
        }
        case 'bank': {
          p.timer -= dt * rate;
          p.fill = 1 - p.timer / (p.s5 ? 22 : P.interval);
          if (p.timer <= 0) {
            p.timer = p.s5 ? 22 : P.interval;
            this.spawnSun(p.x, p.row + 0.35, p.s3 ? 125 : P.value, 'bank');
            p.act = 0.6;
            this.fx('bankPop', { p });
          }
          break;
        }
        case 'wall': {
          if (p.s3 && p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + 3 * dt);
          break;
        }
        case 'pad': {
          if (p.s5) { const m = this.cells[p.row][p.col].main; if (m && m.hp < m.maxHp) m.hp = Math.min(m.maxHp, m.hp + 3 * dt); }
          break;
        }
      }
    }
  },

  fireStraight(p, delay, tgt) {
    const P = p.def.p;
    let dmg = P.dmg * p.dmgMul;
    let crit = false;
    if (p.id === 'kernspucker' && p.s3 && p.shots % 5 === 0) { dmg *= 3; crit = true; }
    const roofStop = this.W.roof && p.col < ROOF_EDGE ? ROOF_EDGE : 99;
    this.projs.push({
      uid: UID++, kind: P.proj, row: p.row, x: p.x + 0.25 - delay * 7, ox: p.x, vx: 7, dmg, crit,
      pierce: p.id === 'kaktus' ? (p.s3 ? 5 : P.pierce) : (p.id === 'kernspucker' && p.s5 ? 2 : 1),
      falloff: p.id === 'kaktus' && !p.s5 ? P.falloff : 0, hit: null,
      air: !!PLANT_TRAITS.hitsFlying[p.id], ice: P.proj === 'eis', slow: P.slow, slowDur: P.slowDur, freezeWin: P.freezeWin,
      freezeDur: p.s3 && p.id === 'eisbeere' ? 2.5 : P.freezeDur, shard: p.id === 'eisbeere' && p.s5,
      chill: p.id === 'doppelspucker' && p.s5, poison: p.id === 'sporling' && p.s5,
      maxX: Math.min(roofStop, p.def.p.range ? p.x + this.shooterRange(p) + 0.3 : 99), from: p.id, wait: delay,
    });
  },

  pickBeeTarget(x, row) {
    let best = null, bs = -1e9;
    for (const e of this.enemies) {
      if (e.dead || e.underground || e.submerged || e.x > 9.35) continue;
      let s = -e.x * 1.2 - Math.abs(e.row - row) * 0.3;
      if (e.flying) s += 3; if (e.def.wizard || e.def.healer) s += 2.5; if (e.boss) s += 1;
      s -= (e.beeCount || 0) * 1.5;
      if (s > bs) { bs = s; best = e; }
    }
    return best;
  },

  triggerInstant(p) {
    const P = p.def.p;
    if (p.kind === 'bomb') {
      for (const e of this.enemies) {
        if (e.dead || e.underground || e.submerged) continue;
        if (Math.abs(e.row - p.row) <= 1 && Math.abs(e.x - p.x) <= 1.5) {
          this.damage(e, P.dmg * p.dmgMul, 'explosion', { instant: true });
          if (p.s3) { e.burnT = 3; e.burnDps = 10; }
        }
      }
      for (let r = p.row - 1; r <= p.row + 1; r++) for (let c = p.col - 1; c <= p.col + 1; c++) {
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS && this.tiles[r][c].grave) { this.tiles[r][c].grave = null; this.fx('graveBreak', { r, c }); }
      }
      this.fx('explode', { r: p.row, c: p.col, big: true });
    } else if (p.kind === 'rowfire') {
      const rows = [[p.row, 1]];
      if (p.s5) { rows.push([p.row - 1, 0.5]); rows.push([p.row + 1, 0.5]); }
      for (const [r, k] of rows) {
        if (r < 0 || r >= ROWS || !this.active[r]) continue;
        for (const e of this.rowList(r)) if (!e.dead && !e.underground && !e.submerged && e.x < 9.9) this.damage(e, P.dmg * p.dmgMul * k, 'fire', { fire: true, instant: true });
        for (let c = 0; c < COLS; c++) {
          const t = this.tiles[r][c];
          if (k === 1) { t.ice = false; t.trail = 0; t.blockT = 0; }
          const cell = this.cells[r][c];
          for (const q of [cell.main, cell.shield, cell.pad]) if (q && q.iceT > 0) { q.iceT = 0; this.fx('thaw', { p: q }); }
        }
        if (k === 1) { this.rowFx[r].blizzard = 0; this.rowFx[r].dark = 0; }
        if (p.s3 && k === 1) this.zones.push({ kind: 'ember', r, t: 0, dur: 4 });
        this.fx('rowFire', { r });
      }
    } else if (p.kind === 'gas') {
      const wide = p.s5;
      // dur = wie lange die Wolke steht, cryDur = wie lange getroffene Gegner heulen
      this.zones.push({ kind: 'gas', r: p.row, c: p.col, rr: 1, cr: wide ? 2 : 1, t: 0, dur: P.cloud, cryDur: p.s3 ? 7 : P.dur, hit: new Set() });
      this.fx('gas', { r: p.row, c: p.col, wide });
    } else if (p.kind === 'timestop') {
      const dur = p.s3 ? 4 : P.dur;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (e.boss || e.def.giant) this.applySlow(e, 0.3, dur);
        else this.applyCC(e, 'stopT', dur, true);
      }
      this.fx('timestop', { dur });
    }
  },
});

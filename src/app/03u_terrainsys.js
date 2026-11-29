// =====================================================================
// TerrainSys: main-thread manager for baked terrain chunks.
// Up to two Web Workers (built from TerrainCore's own source, so it all
// stays inside this single file), a main-thread fallback in 2 ms time
// slices, an LRU cache with a memory budget, four detail levels with
// cross-fades, look-ahead prefetching, and the rock/prop layer.
// =====================================================================
const TerrainSys = {
  LEVELS: [4, 10, 20, 34],
  workers: [], idle: [], queue: [], inflight: new Map(),
  cache: new Map(), bytes: 0,
  P: null, gen: 0, fallback: null, ok: true,
  budget() { return App.touch ? 110e6 : 190e6; },
  source() {
    const parts = [];
    for (const [k, v] of Object.entries(TerrainCore)) {
      if (typeof v === 'function') parts.push(v.toString());
      else parts.push(k + ': ' + JSON.stringify(k === 'GT' || k === '_gc' ? null : v));
    }
    const rparts = [];
    for (const [k, v] of Object.entries(RockCore)) rparts.push(typeof v === 'function' ? v.toString() : k + ': ' + JSON.stringify(v));
    return 'const TerrainCore = {\n' + parts.join(',\n') + '\n};\n' +
      'const RockCore = {\n' + rparts.join(',\n') + '\n};\n' +
      'const spriteJob = j => { let r; try { const sc = j.dep ? RockCore.depositScene(j.dep, j.P) : RockCore.scene(j.fam, j.size, j.vi, j.vein, j.P, j.tv); r = RockCore.raster(sc, j.ppt, j.P, j.SS); } catch (err) { self.postMessage({ type: "sprite", key: j.key, gen: j.gen, error: String(err) }); return; }\n' +
      ' const msg = { type: "sprite", key: j.key, gen: j.gen, w: r.w, h: r.h, ax: r.ax, ay: r.ay, ppt: j.ppt }; const tr = [];\n' +
      ' if (typeof OffscreenCanvas !== "undefined" && r.w > 0 && r.h > 0) { const oc = new OffscreenCanvas(r.w, r.h); oc.getContext("2d").putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0); msg.bmp = oc.transferToImageBitmap(); tr.push(msg.bmp); }\n' +
      ' else { msg.rgba = r.rgba; tr.push(r.rgba.buffer); }\n' +
      ' self.postMessage(msg, tr); };\n' +
      'self.onmessage = e => { const j = e.data; let r;\n' +
      ' if (j.type === "sprite") { spriteJob(j); return; }\n' +
      ' try { r = TerrainCore.bake(j); } catch (err) { self.postMessage({ key: j.key, gen: j.gen, error: String(err) }); return; }\n' +
      ' const msg = { key: j.key, gen: j.gen, w: r.w, h: r.h, mats: r.mats, props: r.props, lms: r.lms }; const tr = [];\n' +
      ' if (typeof OffscreenCanvas !== "undefined") {\n' +
      '  const oc = new OffscreenCanvas(r.w, r.h); oc.getContext("2d").putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0); msg.bmp = oc.transferToImageBitmap(); tr.push(msg.bmp);\n' +
      '  if (r.emis) { const oe = new OffscreenCanvas(r.w, r.h); oe.getContext("2d").putImageData(new ImageData(r.emis, r.w, r.h), 0, 0); msg.ebmp = oe.transferToImageBitmap(); tr.push(msg.ebmp); }\n' +
      '  if (r.stones) { const os = new OffscreenCanvas(r.sw, r.sw); os.getContext("2d").putImageData(new ImageData(r.stones, r.sw, r.sw), 0, 0); msg.sbmp = os.transferToImageBitmap(); tr.push(msg.sbmp); msg.spad = r.spad; }\n' +
      ' } else { msg.rgba = r.rgba; tr.push(r.rgba.buffer); if (r.emis) { msg.emis = r.emis; tr.push(r.emis.buffer); } if (r.stones) { msg.stones = r.stones; msg.sw = r.sw; msg.spad = r.spad; tr.push(r.stones.buffer); } }\n' +
      ' self.postMessage(msg, tr); };';
  },
  init() {
    TerrainCore.init();
    if (TerrainSys.workers.length || !window.Worker || !window.Blob) return;
    try {
      const url = URL.createObjectURL(new Blob([TerrainSys.source()], { type: 'text/javascript' }));
      const n = Math.max(1, Math.min(2, (navigator.hardwareConcurrency || 2) - 1));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url);
        w.onmessage = e => TerrainSys.onResult(w, e.data);
        w.onerror = () => { TerrainSys.workers = TerrainSys.workers.filter(x => x !== w); TerrainSys.idle = TerrainSys.idle.filter(x => x !== w); };
        TerrainSys.workers.push(w); TerrainSys.idle.push(w);
      }
    } catch (e) { TerrainSys.workers = []; TerrainSys.idle = []; }
  },
  setPlanet(planet, seed) {
    TerrainSys.init();
    TerrainSys.P = TerrainCore.params(planet, seed);
    TerrainSys.P.landing = [CONFIG.landing.x, CONFIG.landing.y];
    TerrainSys.gen++;
    TerrainSys.cache.clear(); TerrainSys.bytes = 0; TerrainSys.queue.length = 0; TerrainSys.inflight.clear(); TerrainSys.fallback = null;
    if (TerrainCore._gc) TerrainCore._gc.clear();
    TerrainSys.idle = TerrainSys.workers.slice();
    TerrainSys.matCache = new Map();
    SpriteBank.clear();
  },
  key(cx, cy, L) { return cx + ',' + cy + ',' + L; },
  levelFor(ppt) {
    const L = TerrainSys.LEVELS, q = App.quality === 'low' ? 2 : 3;
    for (let i = 0; i <= q; i++) if (L[i] >= ppt * 0.8) return i;
    return q;
  },
  depsFor(g, cx, cy) {
    const S = CONFIG.chunkSize;
    const list = World.depositsInRect(g.world, cx * S - 5, cy * S - 5, (cx + 1) * S + 5, (cy + 1) * S + 5);
    return list.map(d => {
      let sx = 0, sy = 0; for (const t of d.tiles) { sx += t[0] + 0.5; sy += t[1] + 0.5; }
      const lead = DepositArt.lead(ItemArt.spec(d.res).c1 || DATA.RESOURCES[d.res].color, 0.6);
      return { x: sx / d.tiles.length, y: sy / d.tiles.length, r: 0.7 + Math.sqrt(d.tiles.length) * 0.55, tier: d.tier, col: lead, tiles: d.tiles.map(t => [t[0], t[1]]), seed: d.id & 0xffff };
    });
  },
  request(g, cx, cy, L, prio) {
    const key = TerrainSys.key(cx, cy, L);
    if (TerrainSys.cache.has(key) || TerrainSys.inflight.has(key)) return;
    const q = TerrainSys.queue.find(j => j.key === key);
    if (q) { q.prio = Math.min(q.prio, prio); return; }
    const deps = TerrainSys.depsFor(g, cx, cy);
    TerrainSys.queue.push({ key, cx, cy, L, prio, S: CONFIG.chunkSize, res: TerrainSys.LEVELS[L], P: TerrainSys.P, deps, depKey: deps.length + ':' + deps.map(d => d.x.toFixed(1) + d.seed).join(','), gen: TerrainSys.gen });
  },
  pump() {
    const Q = TerrainSys.queue;
    if (!Q.length) return;
    Q.sort((a, b) => a.prio - b.prio);
    if (Q.length > 60) { for (const j of Q.splice(60)) if (j.type === 'sprite') SpriteBank.pending.delete(j.key); }
    if (TerrainSys.workers.length) {
      while (TerrainSys.idle.length && Q.length) {
        const j = Q.shift(), w = TerrainSys.idle.pop();
        TerrainSys.inflight.set(j.key, j);
        w.postMessage(j);
      }
      return;
    }
    // fallback: bake on the main thread in time slices (max ~2 ms per frame)
    const t0 = performance.now();
    if (!TerrainSys.fallback) {
      const j = Q.shift();
      const it = j.type === 'sprite' ? RockCore.rasterIter(j.dep ? RockCore.depositScene(j.dep, j.P) : RockCore.scene(j.fam, j.size, j.vi, j.vein, j.P, j.tv), j.ppt, j.P, j.SS) : TerrainCore.bakeIter(j);
      TerrainSys.fallback = { job: j, it };
    }
    const F = TerrainSys.fallback;
    let r;
    do { r = F.it.next(); } while (!r.done && performance.now() - t0 < 2);
    if (r.done) {
      TerrainSys.fallback = null;
      const v = r.value;
      if (F.job.type === 'sprite') SpriteBank.store({ key: F.job.key, gen: F.job.gen, w: v.w, h: v.h, ax: v.ax, ay: v.ay, ppt: F.job.ppt, rgba: v.rgba });
      else TerrainSys.store(F.job, { w: v.w, h: v.h, rgba: v.rgba, emis: v.emis, mats: v.mats, props: v.props, lms: v.lms, stones: v.stones, sw: v.sw, spad: v.spad });
    }
  },
  // worker failures are reported (first few) so tests and the console see them
  errors: 0,
  reportError(kind, e) { if (TerrainSys.errors++ < 3) console.error('Terrain-Worker (' + kind + '): ' + e); },
  onResult(w, m) {
    TerrainSys.idle.push(w);
    if (m.type === 'sprite') { TerrainSys.inflight.delete(m.key); if (m.error) { TerrainSys.reportError('sprite', m.error); SpriteBank.pending.delete(m.key); return; } SpriteBank.store(m); TerrainSys.pump(); return; }
    const job = TerrainSys.inflight.get(m.key);
    TerrainSys.inflight.delete(m.key);
    if (m.error) TerrainSys.reportError('chunk', m.error);
    if (!job || m.gen !== TerrainSys.gen || m.error) return;
    TerrainSys.store(job, m);
  },
  store(job, m) {
    let img = m.bmp, em = m.ebmp || null;
    if (!img) {
      const c = Art.canvas(m.w, m.h); c.getContext('2d').putImageData(new ImageData(m.rgba, m.w, m.h), 0, 0); img = c;
      if (m.emis) { const e = Art.canvas(m.w, m.h); e.getContext('2d').putImageData(new ImageData(m.emis, m.w, m.h), 0, 0); em = e; }
    }
    let st = m.sbmp || null;
    if (!st && m.stones) { const c = Art.canvas(m.sw, m.sw); c.getContext('2d').putImageData(new ImageData(m.stones, m.sw, m.sw), 0, 0); st = c; }
    const bytes = m.w * m.h * 4 * (em ? 2 : 1) + (st ? st.width * st.height * 4 : 0);
    const S = CONFIG.chunkSize;
    const e = { img, em, mats: m.mats, props: m.props, lms: m.lms, L: job.L, bytes, used: App.frame, born: App.now, comp: null, rocks: !!st, st, spad: m.spad || 2, ox: job.cx * S, oy: job.cy * S };
    TerrainSys.cache.set(job.key, e);
    TerrainSys.bytes += bytes;
    TerrainSys.matCache.set(job.cx + ',' + job.cy, m.mats);
    if (m.lms) for (const l of m.lms) TerrainSys.landmarks.set(l.x.toFixed(1) + ',' + l.y.toFixed(1), l);
    TerrainSys.evict();
  },
  landmarks: new Map(),
  evict() {
    if (TerrainSys.bytes <= TerrainSys.budget()) return;
    const arr = [...TerrainSys.cache.entries()].sort((a, b) => a[1].used - b[1].used);
    const dead = [];
    for (const [k, e] of arr) {
      if (TerrainSys.bytes <= TerrainSys.budget() * 0.8 || e.used >= App.frame - 2) break;
      TerrainSys.cache.delete(k); TerrainSys.bytes -= e.bytes + (e.comp ? e.comp.width * e.comp.height * 4 : 0);
      e.dead = true; dead.push(e);
    }
    if (!dead.length) return;
    // drop every cross-fade that still points at an evicted image, then release the bitmaps
    for (const [k, st] of TerrainSys.shown) if (st.e.dead || (st.from && st.from.dead)) TerrainSys.shown.delete(k);
    if (TerrainSys.visible) TerrainSys.visible = TerrainSys.visible.filter(e => !e.dead);
    for (const e of dead) { if (e.img && e.img.close) e.img.close(); if (e.em && e.em.close) e.em.close(); if (e.st && e.st.close) e.st.close(); e.comp = null; e.st = null; }
  },
  // best available image for a chunk: exact level, else the nearest other level
  best(cx, cy, L) {
    const C = TerrainSys.cache;
    let e = C.get(TerrainSys.key(cx, cy, L));
    if (e) return e;
    for (let d = 1; d < 4; d++) {
      e = C.get(TerrainSys.key(cx, cy, L - d)); if (e) return e;
      e = C.get(TerrainSys.key(cx, cy, L + d)); if (e) return e;
    }
    return null;
  },
  matAt(x, y) {
    const S = CONFIG.chunkSize, cx = Math.floor(x / S), cy = Math.floor(y / S);
    const m = TerrainSys.matCache && TerrainSys.matCache.get(cx + ',' + cy);
    if (!m) return 2;
    return m[(Math.floor(y) - cy * S) * S + (Math.floor(x) - cx * S)];
  },

  // ---------------- drawing ----------------
  draw(ctx, g, vr) {
    if (!TerrainSys.P) return;
    const S = CONFIG.chunkSize, ppt = Render.ppt();
    const L = TerrainSys.levelFor(ppt);
    const bakeProps = ppt <= 24;
    TerrainSys.liveProps = !bakeProps;
    const cx0 = Math.floor(vr.x0 / S), cy0 = Math.floor(vr.y0 / S), cx1 = Math.floor(vr.x1 / S), cy1 = Math.floor(vr.y1 / S);
    const ccx = App.cam.x / S, ccy = App.cam.y / S;
    const P = Render.palette;
    ctx.imageSmoothingEnabled = true;
    let comps = 1;
    TerrainSys.visible = TerrainSys.visible || [];
    TerrainSys.visible.length = 0;
    TerrainSys.wearIn.clear();
    for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
      const dist = Math.hypot(cx + 0.5 - ccx, cy + 0.5 - ccy);
      // coarse level first so nothing is ever empty, then the needed level
      if (!TerrainSys.cache.has(TerrainSys.key(cx, cy, 0))) TerrainSys.request(g, cx, cy, 0, dist);
      TerrainSys.request(g, cx, cy, L, 2 + dist);
      const e = TerrainSys.best(cx, cy, L);
      const rx = cx * S - Render.ox, ry = cy * S - Render.oy;
      if (!e) { ctx.fillStyle = P.ground[1]; ctx.fillRect(rx, ry, S + 0.02, S + 0.02); continue; }
      e.used = App.frame;
      TerrainSys.visible.push(e);
      // cross-fade from the previously shown level of this chunk
      const ck = cx + ',' + cy, prev = TerrainSys.shown.get(ck);
      if (prev && prev.e !== e && prev.e.L !== e.L && !prev.fading) { prev.fading = true; prev.from = prev.e; prev.t0 = App.now; prev.e = e; }
      else if (!prev) TerrainSys.shown.set(ck, { e, fading: false });
      const st = TerrainSys.shown.get(ck);
      let img = e.img;
      // one opaque picture per chunk: ground, trampled paths, baked stones (own and the border
      // stones of the neighbours), far-zoom props; paths stay under the stones
      const stones = e.rocks;
      const extra = bakeProps && e.props && e.props.some(TerrainSys.extraProp);
      if (stones || extra) {
        const sig = stones ? TerrainSys.stoneSig(cx, cy, e.L) : 0, wr = stones ? Ground.wearImage(cx, cy) : null, wv = wr ? wr.built : 0;
        const stale = !e.comp || e.compX !== extra || e.compS !== stones || (sig & ~e.compSig) !== 0 || e.compW !== wv;
        if (stale && comps-- > 0) TerrainSys.composite(e, cx, cy, stones, extra, sig, wr);
        if (e.comp && e.compX === extra && e.compS === stones) { img = e.comp; if (stones) { e.stIn = App.frame; TerrainSys.wearIn.add(ck); } }
      }
      if (st.fading && !App.settings.reducedFx) {
        const k = (App.now - st.t0) / 180;
        if (k >= 1) st.fading = false;
        else { ctx.drawImage(st.from.comp || st.from.img, rx, ry, S + 0.02, S + 0.02); ctx.globalAlpha = k; ctx.drawImage(img, rx, ry, S + 0.02, S + 0.02); ctx.globalAlpha = 1; continue; }
      }
      ctx.drawImage(img, rx, ry, S + 0.02, S + 0.02);
    }
    if (TerrainSys.shown.size > 300) TerrainSys.shown.clear();
    // look-ahead: prefetch the ring of chunks in the walking direction
    const p = g.run.player, vx = p.vx || 0, vy = p.vy || 0, sp = Math.hypot(vx, vy);
    if (sp > 0.5) {
      const ax = Math.round(vx / sp), ay = Math.round(vy / sp);
      for (let i = -1; i <= 1; i++) {
        const tx = Math.floor((ax ? (ax > 0 ? vr.x1 : vr.x0) : App.cam.x) / S) + ax + (ax ? 0 : i), ty = Math.floor((ay ? (ay > 0 ? vr.y1 : vr.y0) : App.cam.y) / S) + ay + (ay ? 0 : i);
        TerrainSys.request(g, tx, ty, Math.max(0, L - 1), 6);
      }
    }
    TerrainSys.pump();
  },
  shown: new Map(),
  wearIn: new Set(),
  // props that are not stones (wrecks, debris, flora, pylons, pools, tracks): stones and rocks are baked by the worker
  extraProp(pr) { return !RockCore.pick(pr, TerrainSys.P); },
  // which of the 3x3 neighbours (same level) have a baked stone layer: bit mask
  stoneSig(cx, cy, L) {
    let m = 0, b = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++, b <<= 1) { const n = TerrainSys.cache.get(TerrainSys.key(cx + dx, cy + dy, L)); if (n && n.st) m |= b; }
    return m;
  },
  composite(e, cx, cy, stones, extra, sig, wr) {
    const S = CONFIG.chunkSize, w = e.img.width, ppt = w / S;
    const c = e.comp && e.comp.width === w ? e.comp : Art.canvas(w, w), x = c.getContext('2d');
    if (c !== e.comp) TerrainSys.bytes += w * w * 4 - (e.comp ? e.comp.width * e.comp.height * 4 : 0);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.drawImage(e.img, 0, 0);
    // trampled paths (overlay with a one-tile margin of the neighbours; the canvas edge clips it to the chunk)
    if (wr) { const bb = wr.bb; x.imageSmoothingEnabled = true; x.drawImage(wr.c, bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1], (bb[0] - 1) * ppt, (bb[1] - 1) * ppt, (bb[2] - bb[0]) * ppt, (bb[3] - bb[1]) * ppt); }
    if (stones) {
      let b = 1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++, b <<= 1) {
        if (!(sig & b)) continue;
        const n = TerrainSys.cache.get(TerrainSys.key(cx + dx, cy + dy, e.L)), p = n.spad;
        x.drawImage(n.st, (n.ox - p - e.ox) * ppt, (n.oy - p - e.oy) * ppt, (S + p * 2) * ppt, (S + p * 2) * ppt);
      }
    }
    if (extra) {
      x.setTransform(ppt, 0, 0, ppt, -e.ox * ppt, -e.oy * ppt);
      for (const pr of e.props) if (TerrainSys.extraProp(pr)) RockArt.draw(x, pr, 0, 0, ppt);
    }
    e.comp = c; e.compX = extra; e.compS = stones; e.compSig = stones ? sig : 0; e.compW = wr ? wr.built : 0;
    return c;
  },
  // live props at close zoom (crisp, culled)
  // live props at near zoom; large rocks (class L) are y-sorted with figures and buildings.
  // Stones on tiles that carry a building or a belt are cleared away (construction removes them).
  drawProps(ctx, vr, g) {
    TerrainSys.tall.length = 0;
    // baked stone layers of the far levels (margins keep stones on chunk borders whole); above tracks and decals
    const S = CONFIG.chunkSize;
    for (const e of TerrainSys.visible) if (e.st && e.stIn !== App.frame) { const p = e.spad; ctx.drawImage(e.st, e.ox - p - Render.ox, e.oy - p - Render.oy, S + p * 2, S + p * 2); }
    if (!TerrainSys.liveProps) return;
    const ppt = Render.ppt(), P = TerrainSys.P;
    for (const e of TerrainSys.visible) {
      if (!e.props) continue;
      const baked = e.rocks; // fallback image of a far level: its stones are already in the picture
      for (const pr of e.props) {
        if (pr[2] < vr.x0 - 3 || pr[2] > vr.x1 + 3 || pr[3] < vr.y0 - 3 || pr[3] > vr.y1 + 3) continue;
        const pk = RockCore.pick(pr, P);
        if (!pk) { RockArt.draw(ctx, pr, Render.ox, Render.oy, ppt); continue; }
        if (baked) continue;
        if (g && g.occ.has(U.tileKey(Math.floor(pr[2]), Math.floor(pr[3])))) continue;
        if (pk.size === 2 && pk.fam !== 3 && pk.fam !== 7) { TerrainSys.tall.push([pr, pk]); continue; }
        RockArt.drawLive(ctx, pr, pk, ppt);
      }
    }
  },
  tall: [],
  sortProps(items) {
    const ppt = Render.ppt();
    for (const [pr, pk] of TerrainSys.tall) items.push({ kind: 'rock', key: pr[3] + 0.32 * pk.scale, draw: c => RockArt.drawLive(c, pr, pk, ppt) });
  },
  // night emission (lava, grid lines, bioluminescence, sparkles), additive after the grade
  drawEmission(ctx, night, tm) {
    if (!TerrainSys.P || !TerrainSys.P.emis || !TerrainSys.visible) return;
    const S = CONFIG.chunkSize;
    const pulse = TerrainSys.P.emis === 'lava' ? 0.8 + 0.2 * Math.sin(tm * 1.7) : 0.9 + 0.1 * Math.sin(tm * 0.9);
    const a = (0.25 + night * 0.75) * pulse;
    if (a < 0.02) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    for (const e of TerrainSys.visible) if (e.em) ctx.drawImage(e.em, e.ox * 1 - Render.ox, e.oy - Render.oy, S + 0.02, S + 0.02);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
};

// =====================================================================
// RockCore: one analytic model for stones, rocks and deposit objects.
// Every object is a small height field built from shapes (faceted
// polyhedra, rounded boulders, crystal prisms, heaps). The raster uses the
// terrain's own light vector, grain size and shadow formula, projects the
// heights in the game's 2.5D view (column scan with occlusion), fades the
// base into the ground, adds a dust foot, contact shadow and a shadow cast
// from the form. DOM free: runs in the terrain worker (far chunks are baked
// with their rocks) and for the near sprites. Nothing here touches the
// world RNG: all variety comes from hashes of seed + purpose + object.
// =====================================================================
const RockCore = {
  V: 0.55,                 // 1 tile of height = 0.55 tiles upwards on screen (same as Art.V)
  // ---------------- palette derived from the ground ----------------
  rgb2hsl(c) {
    const r = c[0], g = c[1], b = c[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  },
  hsl2rgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    if (s === 0) return [l, l, l];
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = t < 0 ? t + 1 : t > 1 ? t - 1 : t; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
  },
  Lstar(c) {
    const lin = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    const Y = 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    return Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y;
  },
  mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
  // keep a stone tone inside the ground palette: hue within ±8° of the nearest ground palette hue (±6° tint and shading stay inside ±25°),
  // saturation <= rendered ground + 5 % (lightness is calibrated separately, see makePalette())
  fit(t, G, hues) {
    const R = RockCore, hg = R.rgb2hsl(G), ht = R.rgb2hsl(t);
    let ref = hg[0], best = 1e9;
    for (const h of hues) { const d = Math.abs(((ht[0] - h + 540) % 360) - 180); if (d < best) { best = d; ref = h; } }
    let dh = ((ht[0] - ref + 540) % 360) - 180;
    if (ht[1] < 0.04) dh = 0;
    dh = Math.max(-8, Math.min(8, dh));
    return [ref + dh, Math.min(ht[1], hg[1] + 0.05), ht[2]];
  },
  // figure-ground of two small rendered test stones in colour c (round boulder and angular block; same
  // shading, dust and grain as every stone): mean per-pixel |L* - Lg| of the body, the weaker form decides
  probe(c, P, Lg) {
    const R = RockCore; let worst = 1e9;
    for (let f = 0; f < 2; f++) {
      const rnd = TerrainCore.rng(0x9A1E77 + f);
      const sh = f ? R.poly(0, 0, 0.32, 0.3, rnd, { tilt: 0.3 }) : R.round(0, 0, 0.32, 0.22, rnd, { k: 0.5, lobe: 0.3, m: 0, rough: 0.02 });
      sh.m = 0;
      const r = R.raster({ shapes: [sh], mats: [R.mat(c, { spots: 0.6, crack: 0.5 })] }, 11, P, 1);
      let d = 0, n = 0;
      for (let i = 0; i < r.w * r.h; i++) if (r.rgba[i * 4 + 3] >= 250) { d += Math.abs(R.Lstar([r.rgba[i * 4] / 255, r.rgba[i * 4 + 1] / 255, r.rgba[i * 4 + 2] / 255]) - Lg); n++; }
      worst = Math.min(worst, n ? d / n : 0);
    }
    return worst;
  },
  // stone deposits: the leading colour stays readable, bound to the ground hue ±25°, 14 L* figure-ground
  fitLead(t, g, dir) {
    const R = RockCore, hg = R.rgb2hsl(g), ht = R.rgb2hsl(t);
    let dh = ((ht[0] - hg[0] + 540) % 360) - 180;
    if (ht[1] < 0.04) dh = 0;
    dh = Math.max(-25, Math.min(25, dh));
    const s = Math.min(ht[1], hg[1] + 0.1);
    let l = ht[2], c = R.hsl2rgb(hg[0] + dh, s, l);
    const Lg = R.Lstar(g);
    for (let k = 0; k < 40 && Math.abs(R.Lstar(c) - Lg) < 14; k++) { l = Math.max(0.02, Math.min(0.97, l + (dir || (R.Lstar(c) < Lg ? -1 : 1)) * 0.02)); c = R.hsl2rgb(hg[0] + dh, s, l); }
    return c;
  },
  _pc: null,
  palette(P) {
    if (P._rp) return P._rp;
    // computed once per planet and seed (jobs to the worker carry fresh copies of P); the cache is created
    // lazily because the worker rebuilds this object from source text
    if (!(RockCore._pc instanceof Map)) RockCore._pc = new Map();
    const key = P.k + '|' + P.seed + '|' + P.col.map(q => q.join(',')).join(';');
    const hit = RockCore._pc.get(key);
    if (hit) { P._rp = hit; return hit; }
    const rp = RockCore.makePalette(P);
    RockCore._pc.set(key, rp); if (RockCore._pc.size > 8) RockCore._pc.delete(RockCore._pc.keys().next().value);
    P._rp = rp;
    return rp;
  },
  makePalette(P) {
    TerrainCore.init();
    const R = RockCore, c = P.col, z = P.zones;
    const g = R.mix(R.mix(c[0], c[1], 0.5), c[2], 0.3);
    // reference for the rendered ground: mean colour and hues of three small real ground bakes (zones, hillshade, grain)
    let G; const bins = new Array(36).fill(0), hues = [];
    { const PL = P.landing ? P : Object.assign({}, P, { landing: [16, 16] }), run = it => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };
      let sr = 0, sg = 0, sb = 0, n = 0, ns = 0;
      for (const [cx, cy] of [[6, 4], [-4, 2], [3, -5]]) { // 16-tile samples, outside the chunk cache
        const job = { cx, cy, S: 16, res: 2, P: PL, deps: [] }, r = run(TerrainCore.pixelIter(job, run(TerrainCore.gridIter(job, 2))));
        for (let i = 0; i < r.w * r.h; i++) {
          const q = [r.rgba[i * 4] / 255, r.rgba[i * 4 + 1] / 255, r.rgba[i * 4 + 2] / 255], h = R.rgb2hsl(q);
          sr += q[0]; sg += q[1]; sb += q[2]; n++;
          if (h[1] >= 0.08) { bins[Math.floor(h[0] / 10) % 36]++; ns++; }
        }
      }
      G = [sr / n, sg / n, sb / n];
      // the ground palette = hues the rendered ground really shows (10° bins with >= 3 % of its coloured pixels)
      for (let b = 0; b < 36; b++) if (bins[b] >= ns * 0.03) hues.push(b * 10 + 5); }
    // stones take their hue from the colour family of the dust that coats them (two-family grounds such as
    // green dust on violet sand would otherwise mix into off-palette greys)
    { const dh = R.rgb2hsl(c[0]); if (dh[1] >= 0.06) { const near = hues.filter(h => Math.abs(((h - dh[0] + 540) % 360) - 180) <= 45); if (near.length) hues.splice(0, hues.length, ...near); } }
    if (!hues.length) hues.push(R.rgb2hsl(G)[0]);
    const dark = R.Lstar(G) < 32;
    const k = (a, f) => a.map(v => Math.min(1, v * f));
    const raw = [
      k(R.mix(c[4], c[2], 0.3), 0.78),   // 0 rust basalt (dark)
      R.mix(c[2], c[1], 0.35),          // 1 red-brown sandstone
      R.mix(c[1], z[0], 0.45),          // 2 ochre
      R.mix(c[0], c[5], 0.45),          // 3 warm tuff grey (light)
      R.mix(c[3], z[1], 0.5),           // 4 muted violet grey (accent only)
      k(c[4], 0.55)                     // 5 black basalt
    ];
    const dirs = dark ? [1, 1, 1, 1, 1, 1] : [-1, -1, 1, 1, -1, -1];
    const hsl = raw.map(t => R.fit(t, G, hues));
    // figure-ground: the rendered body (shading, dust coat, grain) keeps a mean per-pixel distance of >= 18 L* (test threshold 12; margin for the form variety)
    // from the rendered ground. Calibrated once per planet with two small test rasters; the lightness moves
    // (bisection) only as far as needed, in the tone's own direction, the other way if that cannot reach it.
    P._rp = { tones: hsl.map(h => R.hsl2rgb(h[0], h[1], h[2])), ground: g, dust: c[0], salt: c[5], shadow: P.shadow, dk: P.dark || 0 };
    const Lg = R.Lstar(G);
    const tones = hsl.map((h, i) => {
      const minD = 18 + (dark ? [0, 3, 5, 8, 4, 1][i] : 0), col = l => R.hsl2rgb(h[0], h[1], l), ok = l => R.probe(col(l), P, Lg) >= minD;
      if (ok(h[2])) return col(h[2]);
      const search = d => { const end = d > 0 ? 0.95 : 0.04; if (!ok(end)) return null; let a = h[2], b = end; for (let k = 0; k < 5; k++) { const m = (a + b) / 2; if (ok(m)) b = m; else a = m; } return b; };
      let l = search(dirs[i]); if (l === null) l = search(-dirs[i]);
      return col(l === null ? (dirs[i] > 0 ? 0.97 : 0.03) : l);
    });
    // iron crust of concretions: rust bound to the planet palette (no fixed orange on cool planets)
    const rh = R.fit([0.55, 0.26, 0.12], G, hues), rust = R.hsl2rgb(rh[0], Math.min(rh[1], 0.5), 0.33);
    return { tones, ground: g, dust: c[0], salt: c[5], shadow: P.shadow, dk: P.dark || 0, rust, Lg, dark };
  },

  // ---------------- which model a terrain prop uses (own hash stream) ----------------
  FAM: ['Findling', 'Spaltblock', 'Schichtfels', 'Platte', 'Windkanter', 'Geröllbrocken', 'Konkretion', 'Kieselfeld', 'Lavagestein', 'Eisbrocken', 'Kristallgruppe', 'Leerensplitter'],
  pick(pr, P) {
    const kind = pr[0], cls = pr[4], geo = pr[5], flag = pr[6];
    const h = TerrainCore.hi(Math.round(pr[2] * 64), Math.round(pr[3] * 64), P.seed + 0x0B1E);
    let fam, size;
    if (kind === 'pebbles') { fam = 7; size = cls ? 1 : 0; }
    else if (kind === 'rock') {
      if (cls === 3) { fam = 3; size = 2; }
      else { size = cls; const o = [[1, 2, 4, 1], [0, 5, 2, 4], [0, 6, 0, 3], [5, 1, 6, 5]][geo] || [0, 1]; fam = o[(h >>> 4) % o.length]; }
    } else if (kind === 'lavarock') { fam = 8; size = cls ? 2 : 1; }
    else if (kind === 'ice') { fam = 9; size = cls ? 2 : 1; }
    else if (kind === 'crystal') { fam = 10; size = cls ? 2 : 1; }
    else if (kind === 'voidshard') { fam = 11; size = cls ? 2 : 1; }
    else return null;
    const vi = (h >>> 9) & 3, sc = [0.9, 1, 1.1][(h >>> 13) % 3], tv = TerrainCore.hi(h & 0xffff, h >>> 16, 0x71A7) % 3;
    return { fam, size, vi, vein: flag ? 1 : 0, tv, scale: sc, key: fam + '.' + size + '.' + vi + '.' + (flag ? 1 : 0) + '.' + tv };
  },

  // ---------------- shapes ----------------
  // t: 0 poly, 1 round, 2 prism, 3 mound. Coordinates in tiles, origin = foot point of the object.
  poly(x, y, R, H, rnd, o = {}) {
    // uneven angular spacing and radii: broken, irregular outlines instead of regular polygons
    const n = o.n || 5 + Math.floor(rnd() * 4), sides = [], a0 = rnd() * 6.283, gaps = [];
    let gs = 0; for (let i = 0; i < n; i++) { const g = 0.45 + rnd() * 1.1; gaps.push(g); gs += g; }
    let a = a0;
    const rmin = o.rmin || 0.7, rmax = o.rmax || 1.15;
    for (let i = 0; i < n; i++) {
      a += gaps[i] / gs * 6.283;
      sides.push(Math.cos(a), Math.sin(a), R * (rmin + (rmax - rmin) * rnd()), (o.smin || 2.2) + rnd() * ((o.smax || 4) - (o.smin || 2.2)));
    }
    // chipped corners: a few steep extra cuts
    for (let i = 0; i < (o.chips === undefined ? 2 : o.chips); i++) { const a = rnd() * 6.283; sides.push(Math.cos(a), Math.sin(a), R * (0.78 + rnd() * 0.12), 6 + rnd() * 4); }
    const tilt = o.tilt === undefined ? 0.3 : o.tilt;
    return { t: 0, x, y, H, tx: (rnd() - 0.5) * tilt, ty: (rnd() - 0.5) * tilt, s: sides, ter: o.ter || 0, groove: o.groove || null, rough: o.rough === undefined ? 0.012 : o.rough, seed: (rnd() * 1e9) | 0, m: o.m || 0, bb: [x - R * 1.25, y - R * 1.25, x + R * 1.25, y + R * 1.25], Hs: H };
  },
  round(x, y, R, H, rnd, o = {}) {
    const lb = [];
    for (let i = 1; i <= 3; i++) lb.push((rnd() - 0.5) * (o.lobe || 0.22) / i, rnd() * 6.283);
    return { t: 1, x, y, R, H, k: o.k || 0.6, lb, rough: o.rough === undefined ? 0.01 : o.rough, bump: o.bump || 0, seed: (rnd() * 1e9) | 0, m: o.m || 0, bb: [x - R * 1.4, y - R * 1.4, x + R * 1.4, y + R * 1.4], Hs: H };
  },
  prism(x, y, zb, rc, Hc, lean, la, rnd, o = {}) {
    const lx = Math.cos(la) * lean, ly = Math.sin(la) * lean, tip = rc * (0.9 + rnd() * 0.9);
    const ex = Math.abs(lx) * (Hc + tip) + rc * 1.2, ey = Math.abs(ly) * (Hc + tip) + rc * 1.2;
    return { t: 2, x, y, zb, rc, Hc, tip, lx, ly, rot: rnd() * 1.047, m: o.m || 0, bb: [x - ex, y - ey, x + ex, y + ey], Hs: Hc + tip };
  },
  mound(x, y, R, H, rnd, o = {}) {
    const s = RockCore.round(x, y, R, H, rnd, { k: o.k || 1.4, lobe: 0.5, rough: 0.006, bump: 0.008, m: o.m || 0 });
    s.t = 3; return s;
  },
  // height of one shape at (u,v); for prisms out[0] receives the radial fraction and out[1] the facet angle
  evalShape(s, u, v, out) {
    const T = TerrainCore;
    if (s.t === 0) {
      const du = u - s.x, dv = v - s.y, S = s.s;
      let h = s.H + s.tx * du + s.ty * dv;
      for (let i = 0; i < S.length; i += 4) { const p = S[i + 3] * (S[i + 2] - (du * S[i] + dv * S[i + 1])); if (p < h) h = p; }
      if (h <= 0) return 0;
      if (s.groove) { const g = s.groove, q = (du * g[0] + dv * g[1] - g[2]) / g[3]; h -= g[4] * Math.exp(-q * q); if (h <= 0) return 0; }
      if (s.ter) { const sh = du * s.tx * 1.6 + dv * s.ty * 1.6, f = (h + sh) / s.ter, fl = Math.floor(f), fr = f - fl; h = (fl + T.ss(0.45, 1, fr)) * s.ter - sh; if (h <= 0) return 0; }
      if (s.rough) h += s.rough * T.gn(du * 7, dv * 7, s.seed) * T.ss(0, 0.06, h);
      return h > 0 ? h : 0;
    }
    if (s.t === 1 || s.t === 3) {
      const du = u - s.x, dv = v - s.y, d2 = du * du + dv * dv;
      if (d2 > s.R * s.R * 1.9) return 0;
      const a = Math.atan2(dv, du), L = s.lb;
      const r = s.R * (1 + L[0] * Math.cos(a + L[1]) + L[2] * Math.cos(2 * a + L[3]) + L[4] * Math.cos(3 * a + L[5]));
      const q2 = d2 / (r * r);
      if (q2 >= 1) return 0;
      let h = s.H * Math.pow(1 - q2, s.k);
      if (s.bump) h += s.bump * T.gn(du * 11, dv * 11, s.seed) * T.ss(0, 0.05, h);
      if (s.rough) h += s.rough * T.gn(du * 6, dv * 6, s.seed + 1);
      return h > 0 ? h : 0;
    }
    // leaning hexagonal prism with a pyramidal tip, standing on height zb
    const wx = u - s.x, wy = v - s.y, lx = s.lx, ly = s.ly;
    const ax = wx - lx * s.Hc * 0.5, ay = wy - ly * s.Hc * 0.5;
    const ang = Math.atan2(ay, ax) - s.rot;
    const sec = ((ang % 1.0472) + 1.0472) % 1.0472 - 0.5236;
    const hr = s.rc * 0.866 / Math.cos(sec);
    let best = 0;
    // top surface (tip)
    const tx = wx - lx * s.Hc, ty = wy - ly * s.Hc, dt = Math.sqrt(tx * tx + ty * ty);
    if (dt < hr) best = s.Hc + s.tip * (1 - dt / hr);
    else {
      const ll = lx * lx + ly * ly;
      if (ll > 1e-6) {
        const wl = wx * lx + wy * ly, ww = wx * wx + wy * wy, disc = wl * wl - ll * (ww - hr * hr);
        if (disc >= 0) { const zB = (wl + Math.sqrt(disc)) / ll, zA = (wl - Math.sqrt(disc)) / ll; if (zB > 0 && zA < s.Hc) best = Math.min(zB, s.Hc); }
      }
    }
    if (best <= 0) return 0;
    if (out) { out[0] = Math.min(1, Math.sqrt(ax * ax + ay * ay) / hr); out[1] = sec; }
    return s.zb + best;
  },

  // ---------------- scenes ----------------
  // material: kind 0 stone, 1 crystal, 2 metal ore, 3 salt, 4 ice, 5 powder, 6 lava rock
  mat(c, o = {}) { return Object.assign({ c, kind: 0, crack: 0.4, strata: 0, spots: 0.5, vein: 0, vc: null, dust: 0.3, grain: 1, rust: 0 }, o); },
  // colour variant of an instance (own hash stream): lighter/warmer/less saturated, neutral, darker/cooler/more saturated
  TINT: [[0.06, 6, -0.08], [0, 0, 0], [-0.06, -6, 0.08]],
  tint(c, t) {
    const R = RockCore, h = R.rgb2hsl(c);
    return R.hsl2rgb(h[0] + t[1], Math.max(0, Math.min(1, h[1] * (1 + t[2]))), Math.max(0, Math.min(1, h[2] * (1 + t[0]))));
  },
  scene(fam, size, vi, vein, P, tv) {
    const R = RockCore, T = TerrainCore, pal = R.palette(P), tn = pal.tones;
    const rnd = T.rng(T.hi(fam * 131 + size * 17 + vi, vein, 0x5CE7E));
    const D = [0.42, 0.74, 1.28][size], Rr = D / 2;
    const shapes = [], mats = [];
    const tone = list => { const c = tn[list[Math.floor(rnd() * list.length)]]; const j = 1 + (rnd() - 0.5) * 0.12; return c.map(v => Math.min(1, v * j)); };
    const vc = P.style === 4 ? [1, 0.55, 0.2] : R.mix(pal.salt, [0.95, 0.85, 0.55], 0.5);
    const addMat = m => { mats.push(m); return mats.length - 1; };
    if (fam === 0) { // Findling: rounded, weathered, spots and cracks
      const m = addMat(R.mat(tone([1, 2, 3, 1]), { spots: 0.9, crack: 0.4, vein, vc }));
      shapes.push(R.round(0, 0, Rr, Rr * (0.55 + rnd() * 0.25), rnd, { k: 0.5, lobe: 0.45, m, rough: 0.02, bump: 0.012 }));
      if (rnd() < 0.6) { const a = rnd() * 6.283; shapes.push(R.round(Math.cos(a) * Rr * 0.45, Math.sin(a) * Rr * 0.3, Rr * 0.6, Rr * (0.4 + rnd() * 0.2), rnd, { k: 0.5, lobe: 0.4, m, rough: 0.02 })); }
    } else if (fam === 1 || fam === 8) { // Spaltblock / lava rock: angular, cleavage faces, chips
      const m = addMat(R.mat(fam === 8 ? R.mix(tn[5], [0.08, 0.06, 0.06], 0.5) : tone([0, 5, 4, 0]), { kind: fam === 8 ? 6 : 0, crack: 0.6, spots: 0.3, vein, vc }));
      shapes.push(R.poly(0, 0, Rr, Rr * (0.75 + rnd() * 0.4), rnd, { smin: 2.2, smax: 5, chips: 3, m }));
      if (rnd() < 0.55) { const a = rnd() * 6.283; shapes.push(R.poly(Math.cos(a) * Rr * 0.5, Math.sin(a) * Rr * 0.35, Rr * 0.55, Rr * (0.45 + rnd() * 0.3), rnd, { smin: 2.5, smax: 5, chips: 2, m })); }
    } else if (fam === 2) { // Schichtfels: sediment layers, ledges
      const m = addMat(R.mat(tone([1, 2]), { strata: 1, crack: 0.25, spots: 0.4, vein, vc }));
      shapes.push(R.poly(0, 0, Rr, Rr * (0.7 + rnd() * 0.3), rnd, { n: 5 + Math.floor(rnd() * 3), smin: 1.8, smax: 3.4, ter: Rr * (0.2 + rnd() * 0.1), tilt: 0.45, rmin: 0.6, rmax: 1.2, m }));
    } else if (fam === 3) { // Platte: flat slab with a broken outline, layered edge, cracks, raised rim
      const m = addMat(R.mat(tone([1, 0, 1]), { strata: 1.4, crack: 0.6, spots: 0.5, dust: 0.15, vein, vc }));
      const W = 1.05;
      shapes.push(R.poly(0, 0, W, 0.17 + rnd() * 0.07, rnd, { n: 7 + Math.floor(rnd() * 4), rmin: 0.55, rmax: 1.15, smin: 4, smax: 8, chips: 5, tilt: 0.22, rough: 0.008, m }));
      const s = shapes[0]; s.s = s.s.map((v, i) => i % 4 === 1 ? v * 0.72 : v); // wider than deep
      s.bb = [-W * 1.3, -W * 1, W * 1.3, W * 1];
    } else if (fam === 4) { // Windkanter: few large smooth facets, sharp ridges, a groove
      const m = addMat(R.mat(tone([0, 4, 5]), { crack: 0.1, spots: 0.2, grain: 0.6, vein, vc }));
      const s = R.poly(0, 0, Rr, Rr * 2.2, rnd, { n: 3 + Math.floor(rnd() * 2), smin: 1.25, smax: 1.8, chips: 1, tilt: 0, rough: 0.004, m });
      const ga = rnd() * 6.283; s.groove = [Math.cos(ga), Math.sin(ga), (rnd() - 0.5) * Rr * 0.4, Rr * 0.18, Rr * 0.25];
      shapes.push(s);
    } else if (fam === 5) { // Geröllbrocken: two or three blocks leaning on each other
      const n = 2 + (rnd() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) {
        const m = addMat(R.mat(tone([0, 1, 4, 5]), { crack: 0.5, spots: 0.4, vein: i === 0 ? vein : 0, vc }));
        const a = rnd() * 6.283, d = i ? Rr * (0.45 + rnd() * 0.25) : 0, rr = Rr * (i ? 0.5 + rnd() * 0.2 : 0.72);
        shapes.push(R.poly(Math.cos(a) * d, Math.sin(a) * d * 0.7, rr, rr * (0.8 + rnd() * 0.4), rnd, { smin: 2.2, smax: 4, m }));
      }
    } else if (fam === 6) { // Konkretion: rounded nodule with a rough rusty crust
      const m = addMat(R.mat(R.mix(tone([1, 2]), pal.rust, 0.35), { rust: 1, spots: 0.6, crack: 0.2, vein, vc }));
      shapes.push(R.round(0, 0, Rr * 0.92, Rr * 0.8, rnd, { k: 0.7, bump: 0.035, lobe: 0.12, m }));
    } else if (fam === 7) { // Kieselfeld: many pebbles, mixed sizes, dense core fading out
      const Rf = size ? 0.62 : 0.42, n = size ? 26 : 15;
      const ms = [0, 1, 2, 3, 5].map(i => { const j = 0.95 + rnd() * 0.1; return addMat(R.mat(tn[i].map(v => Math.min(1, v * j)), { crack: 0, spots: 0.3, dust: 0.25 })); });
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283, d = Rf * Math.pow(rnd(), 0.75), r = 0.022 + Math.pow(rnd(), 2.4) * (size ? 0.09 : 0.07);
        shapes.push(R.round(Math.cos(a) * d, Math.sin(a) * d * 0.75, r, r * (0.55 + rnd() * 0.3), rnd, { k: 0.5, lobe: 0.3, rough: 0, m: ms[Math.floor(rnd() * ms.length)] }));
      }
    } else if (fam === 9) { // ice chunks
      const m = addMat(R.mat([0.78, 0.88, 0.97], { kind: 4, crack: 0.3, spots: 0, dust: 0.15 }));
      const n = 2 + (rnd() < 0.5 ? 1 : 0);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = i ? Rr * 0.5 : 0, rr = Rr * (i ? 0.5 : 0.75); shapes.push(R.poly(Math.cos(a) * d, Math.sin(a) * d * 0.7, rr, rr * (0.7 + rnd() * 0.5), rnd, { smin: 2, smax: 4, m })); }
    } else if (fam === 10 || fam === 11) { // crystal group (Crystallis) or void shards (Singularis)
      const host = addMat(R.mat(fam === 10 ? tn[3] : tn[5], { crack: 0.4 }));
      const cm = addMat(R.mat(fam === 10 ? [0.86, 0.82, 0.98] : [0.16, 0.15, 0.3], { kind: 1, rim: fam === 10 ? [1, 1, 1] : [0.6, 0.5, 1] }));
      shapes.push(R.poly(0, 0, Rr * 0.55, Rr * 0.35, rnd, { m: host, smin: 2, smax: 3 }));
      const n = 3 + Math.floor(rnd() * 3);
      for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = rnd() * Rr * 0.3; shapes.push(R.prism(Math.cos(a) * d, Math.sin(a) * d * 0.7, Rr * 0.2, Rr * (0.1 + rnd() * 0.07), Rr * (0.6 + rnd() * 1.1), 0.12 + rnd() * 0.35, a, rnd, { m: cm })); }
    }
    // debris halo around medium and large rocks: dense near the rock, fading out, mixed sizes
    if (size >= 1 && fam !== 7) {
      const n = size === 2 ? 12 : 6, dm = addMat(R.mat(tn[Math.floor(rnd() * 6)], { crack: 0, spots: 0.2 }));
      const base = shapes.length ? shapes[0].m : dm;
      for (let i = 0; i < n; i++) {
        const a = rnd() * 6.283, d = (fam === 3 ? 1.15 : Rr * 1.05) + Math.pow(rnd(), 1.8) * Rr * 0.9, r = 0.018 + Math.pow(rnd(), 2) * 0.05;
        shapes.push(R.round(Math.cos(a) * d, Math.sin(a) * d * 0.72, r, r * 0.6, rnd, { k: 0.5, lobe: 0.35, rough: 0, m: rnd() < 0.6 ? base : dm }));
      }
    }
    if (tv !== undefined && tv !== 1) for (const m of mats) m.c = R.tint(m.c, R.TINT[tv]);
    return { shapes, mats };
  },

  // ---------------- deposit scenes (ore fields' objects) ----------------
  // dep: { tiles:[[x,y]...] relative to the anchor, tier, fam, col:[r,g,b], c2:[r,g,b], seed }
  depositScene(dep, P) {
    const R = RockCore, T = TerrainCore, pal = R.palette(P), tn = pal.tones;
    const rnd = T.rng(T.hi(dep.seed | 0, dep.tier * 7 + 3, 0xD3B0));
    const shapes = [], mats = [];
    const addMat = m => { mats.push(m); return mats.length - 1; };
    const tiles = dep.tiles, nt = tiles.length, tier = dep.tier;
    const lead = dep.col, lead2 = dep.c2 || dep.col;
    // centres of the field, ordered from the middle
    let mx = 0, my = 0; for (const t of tiles) { mx += t[0] + 0.5; my += t[1] + 0.5; } mx /= nt; my /= nt;
    const spots = tiles.map(t => [t[0] + 0.5, t[1] + 0.5]).sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
    const jit = () => (rnd() - 0.5) * 0.45;
    const elems = [2, 4, 5, 6, 7, 7, 8, 8][tier] + Math.floor(nt / 2);
    const hostTone = R.mix(tn[rnd() < 0.5 ? 0 : 5], lead2, 0.18);
    const f = dep.fam, sub = dep.sub || '';
    const cube = (x, y, r, H, a, m) => ({ t: 0, x, y, H, tx: 0, ty: 0, s: [Math.cos(a), Math.sin(a), r, 14, -Math.cos(a), -Math.sin(a), r, 14, -Math.sin(a), Math.cos(a), r, 14, Math.sin(a), -Math.cos(a), r, 14], ter: 0, groove: null, rough: 0, seed: 1, m, bb: [x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5], Hs: H });
    if (f === 'crystal' || f === 'special') {
      const host = addMat(R.mat(hostTone, { crack: 0.45, spots: 0.3 }));
      const cm = addMat(R.mat(lead, { kind: 1, rim: R.mix(lead, [1, 1, 1], 0.6) }));
      const hosts = Math.max(1, Math.min(spots.length, Math.round(nt / 2)));
      let left = elems;
      for (let h = 0; h < hosts; h++) {
        const sp = spots[h], hx = sp[0] + jit() * 0.6, hy = sp[1] + jit() * 0.5, hr = 0.38 + rnd() * 0.18, hh = 0.2 + rnd() * 0.12;
        shapes.push(R.poly(hx, hy, hr, hh, rnd, { m: host, smin: 1.8, smax: 3.2 }));
        const k = h === hosts - 1 ? left : Math.max(1, Math.round(elems / hosts));
        left -= k;
        for (let i = 0; i < k; i++) {
          const a = rnd() * 6.283, d = rnd() * hr * 0.45, big = i === 0;
          const needle = sub === 'needles', glass = sub === 'glass' || sub === 'dense';
          // richness first: rarer finds grow larger, thicker crystals
          const rc = (big ? 0.12 : 0.062 + rnd() * 0.04) * (1 + tier * 0.07) * (needle ? 0.5 : glass ? 1.25 : 1);
          const Hc = (big ? 0.72 : 0.26 + rnd() * 0.4) * (1 + tier * 0.16) * (needle ? 1.35 : glass ? 0.6 : 1);
          const pz = R.prism(hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.7, hh * 0.7, rc, Hc, glass ? 0.5 + rnd() * 0.4 : big ? 0.08 + rnd() * 0.12 : 0.2 + rnd() * 0.45, a + (rnd() - 0.5) * 0.6, rnd, { m: cm });
          if (glass) pz.tip *= 0.45;
          shapes.push(pz);
        }
        // small crystals at the foot
        for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) { const a = rnd() * 6.283, d = hr * (0.8 + rnd() * 0.35); shapes.push(R.prism(hx + Math.cos(a) * d, hy + Math.sin(a) * d * 0.7, 0, 0.028 + rnd() * 0.02, 0.07 + rnd() * 0.1, 0.3 + rnd() * 0.5, a, rnd, { m: cm })); }
      }
    } else if (f === 'ore') {
      // ore rock carries its mineral: desaturated leading colour as the body, lighter lead in veins and glint band
      const host = addMat(R.mat(R.mix(lead, hostTone, 0.3), { kind: 2, vc: R.mix(lead, [1, 1, 1], 0.3), vein: 0.6 + tier * 0.1, crack: 0.4, spots: 0.2, metal: 1 }));
      const n = Math.min(elems, 3 + nt);
      const lm = addMat(R.mat(R.mix(lead, [1, 1, 1], 0.15), { kind: 2, vc: R.mix(lead, [1, 1, 1], 0.35), vein: 0.5, crack: 0, spots: 0, metal: 1, dust: 0.1 }));
      for (let i = 0; i < n; i++) {
        const sp = spots[i % spots.length], s = i < 2 ? 1 : Math.pow(0.72, i - 1);
        const rr = (0.4 + rnd() * 0.1) * Math.max(0.35, s), x = sp[0] + jit(), y = sp[1] + jit() * 0.8;
        if (sub === 'blades' || sub === 'plates') { for (let q = 0; q < 2; q++) shapes.push(R.poly(x + q * 0.08, y - q * 0.05, rr * (1 - q * 0.25), 0.08 + q * 0.07, rnd, { m: host, n: 6, smin: 5, smax: 8, tilt: 0.25, chips: 2 })); continue; }
        const hs = R.poly(x, y, rr, rr * (0.7 + rnd() * 0.4), rnd, { m: host, smin: 2, smax: 4, chips: 3 });
        shapes.push(hs);
        // the mineral itself sits on / grows out of the host: cubes, nuggets or crusts in the leading colour
        if (sub === 'cubes' || sub === 'rhomb') for (let q = 0; q < 2 + (tier > 1 ? 1 : 0); q++) { const a = rnd() * 6.283, c = 0.05 + rnd() * 0.05; shapes.push(Object.assign(cube(x + Math.cos(a) * rr * 0.35, y + Math.sin(a) * rr * 0.25, c, hs.H * 0.75 + c * 1.6, rnd() * 1.57, lm), { zb: 0 })); }
        else if (sub === 'nugget' || sub === 'granules' || sub === 'sponge' || sub === 'meteor' || sub === 'pallasite') for (let q = 0; q < 2; q++) { const a = rnd() * 6.283, c = 0.06 + rnd() * 0.05; shapes.push(R.round(x + Math.cos(a) * rr * 0.3, y + Math.sin(a) * rr * 0.2, c, hs.H * 0.9 + c * 0.6, rnd, { k: 0.6, lobe: 0.35, m: lm, rough: 0.004 })); }
      }
    } else if (f === 'stone') {
      const sm = addMat(R.mat(R.fitLead(R.mix(lead, pal.ground, 0.25), pal.ground, R.Lstar(lead) < R.Lstar(pal.ground) ? -1 : 1), { crack: 0.5, spots: 0.4, vein: tier >= 1 ? 0.4 : 0, vc: R.mix(lead, [1, 1, 1], 0.4) }));
      // piece form: the sub-form's own, shifted per resource inside a same-looking group (dep.sv), so pale
      // stones of one family (limestone, gypsum, pumice) also differ in form, not only in colour
      const form = ((sub === 'nodule' || sub === 'banded' ? 1 : sub === 'slate' ? 2 : sub === 'gravel' ? 3 : 0) + (dep.sv || 0)) % 4;
      const gravel = form === 3, slate = form === 2, roundish = form === 1;
      if (sub === 'banded') mats[sm].strata = 1.6;
      const n = Math.min(elems + 2, 4 + nt) * (gravel ? 2 : 1);
      for (let i = 0; i < n; i++) {
        const sp = spots[i % spots.length], s = i < 1 ? 1 : Math.pow(gravel ? 0.86 : 0.74, i);
        const rr = (gravel ? 0.24 : 0.46) * Math.max(0.3, s), x = sp[0] + jit() * (i ? 1.2 : 0.4), y = sp[1] + jit();
        if (slate) shapes.push(R.poly(x, y, rr * 1.2, 0.07 + rnd() * 0.06, rnd, { m: sm, n: 7, smin: 5, smax: 8, tilt: 0.3, chips: 3 }));
        else shapes.push(roundish || i % 3 === 2 ? R.round(x, y, rr, rr * 0.8, rnd, { m: sm, lobe: 0.3, bump: roundish ? 0.02 : 0 }) : R.poly(x, y, rr, rr * (0.75 + rnd() * 0.35), rnd, { m: sm, smin: 2.2, smax: 4 }));
      }
    } else if (f === 'powder') {
      const pm = addMat(R.mat(R.mix(R.mix(lead, pal.dust, 0.3), pal.ground, 0.3), { kind: 5, crack: 0, spots: 0.35, dust: 0.1 }));
      const ps = ['', 'flakes', 'granules', 'clay'][((sub === 'flakes' ? 1 : sub === 'granules' ? 2 : sub === 'clay' ? 3 : 0) + (dep.sv || 0)) % 4];
      const flat = ps === 'flakes' || ps === 'granules';
      const n = Math.min(spots.length, 1 + Math.floor(nt / 2));
      for (let i = 0; i < n; i++) { const sp = spots[i]; shapes.push(R.mound(sp[0] + jit(), sp[1] + jit(), (flat ? 0.4 : 0.55) + rnd() * 0.25, (flat ? 0.05 : 0.1) + rnd() * 0.07, rnd, { m: pm, k: 2.2 })); }
      if (ps === 'clay') { mats[pm].crack = 0.7; }
      for (let i = 0; i < elems * (flat ? 3 : 1); i++) {
        const sp = spots[i % spots.length], a = rnd() * 6.283, d = 0.3 + rnd() * 0.45;
        if (ps === 'flakes') shapes.push(R.poly(sp[0] + Math.cos(a) * d, sp[1] + Math.sin(a) * d * 0.7, 0.05 + rnd() * 0.04, 0.015, rnd, { n: 5, smin: 6, smax: 9, m: pm, tilt: 0.2, rough: 0 }));
        else if (ps === 'granules') shapes.push(R.round(sp[0] + Math.cos(a) * d, sp[1] + Math.sin(a) * d * 0.7, 0.03 + rnd() * 0.02, 0.025, rnd, { k: 0.5, m: pm, rough: 0 }));
        else shapes.push(R.mound(sp[0] + Math.cos(a) * 0.6, sp[1] + Math.sin(a) * 0.45, 0.12 + rnd() * 0.1, 0.04 + rnd() * 0.04, rnd, { m: pm }));
      }
    } else if (f === 'salt') {
      const cr = addMat(R.mat(R.mix(R.mix(lead, pal.salt, 0.35), pal.ground, 0.3), { kind: 3, crack: 0.9, spots: 0.3, dust: 0.25 }));
      const cu = addMat(R.mat(R.mix(lead, [1, 1, 1], 0.25), { kind: 3, crack: 0, spots: 0, dust: 0.05 }));
      for (const sp of spots) if (rnd() < 0.8) shapes.push(R.poly(sp[0] + jit() * 0.5, sp[1] + jit() * 0.5, 0.28 + rnd() * 0.3, 0.035 + rnd() * 0.04, rnd, { n: 6 + Math.floor(rnd() * 4), m: cr, smin: 5, smax: 9, tilt: 0.08, rough: 0.004, rmin: 0.6 }));
      for (let i = 0; i < elems; i++) {
        const sp = spots[i % spots.length], x = sp[0] + jit() * 1.2, y = sp[1] + jit(), r = 0.07 + rnd() * 0.08, a = rnd() * 1.57;
        shapes.push(sub === 'needles' ? R.prism(x, y, 0.04, 0.025, 0.18 + rnd() * 0.16, 0.3 + rnd() * 0.5, rnd() * 6.283, rnd, { m: cu }) : cube(x, y, r, 0.06 + r * 1.3, a, cu));
      }
    } else if (f === 'ice') {
      const im = addMat(R.mat(R.mix(lead, [0.82, 0.9, 0.98], 0.5), { kind: 4, crack: 0.3, spots: 0, dust: 0.1 }));
      const n = Math.min(elems, 2 + nt);
      for (let i = 0; i < n; i++) { const sp = spots[i % spots.length], s = i < 1 ? 1 : Math.pow(0.75, i), rr = 0.36 * Math.max(0.35, s); shapes.push(R.poly(sp[0] + jit(), sp[1] + jit(), rr, rr * (0.7 + rnd() * 0.5), rnd, { m: im, smin: 2, smax: 3.5 })); }
    }
    // fine scatter of splinters around the field
    const fm = addMat(R.mat(R.mix(lead, hostTone, 0.45), { crack: 0, spots: 0.1 }));
    for (let i = 0; i < 6 + nt * 2; i++) {
      const sp = spots[Math.floor(rnd() * spots.length)], a = rnd() * 6.283, d = 0.45 + Math.pow(rnd(), 1.6) * 0.9, r = 0.016 + Math.pow(rnd(), 2) * 0.04;
      shapes.push(R.round(sp[0] + Math.cos(a) * d, sp[1] + Math.sin(a) * d * 0.75, r, r * 0.6, rnd, { k: 0.5, lobe: 0.35, rough: 0, m: fm }));
    }
    // figure-ground for the finds (crystals excepted: they carry their own light): every material keeps
    // >= 16 L* (rendered body) from the ground, lighter on dark planets, else away from the ground
    const sep = c => {
      const body = q => R.Lstar(q) * 0.85, h = R.rgb2hsl(c);
      if (Math.abs(body(c) - pal.Lg) >= 16) return c;
      const walk = d => { let l = h[2]; for (let k = 0; k < 45; k++) { l = Math.max(0.03, Math.min(0.95, l + d * 0.02)); const q = R.hsl2rgb(h[0], h[1], l); if (Math.abs(body(q) - pal.Lg) >= 16) return q; } return null; };
      const d0 = pal.dark || body(c) >= pal.Lg ? 1 : -1;
      return walk(d0) || walk(-d0) || c;
    };
    if (pal.Lg !== undefined) for (const m of mats) if (m.kind !== 1) { m.c = sep(m.c); if (m.vc) m.vc = sep(m.vc); }
    return { shapes, mats };
  },

  // ---------------- raster ----------------
  // returns { w, h, ax, ay, rgba } (straight alpha), ax/ay: pixel of the scene origin (foot point)
  raster(scene, ppt, P, SS) { const it = RockCore.rasterIter(scene, ppt, P, SS); let r = it.next(); while (!r.done) r = it.next(); return r.value; },
  *rasterIter(scene, ppt, P, SS) {
    TerrainCore.init(); // noise tables (a fresh worker can get a sprite job before any chunk job)
    const R = RockCore, T = TerrainCore, V = R.V;
    const L = T.LIGHT, LX = L[0], LY = L[1], LZ = L[2];
    const pal = R.palette(P), shapes = scene.shapes, mats = scene.mats;
    SS = SS || 1;
    const r = ppt * SS;
    let gx0 = 1e9, gy0 = 1e9, gx1 = -1e9, gy1 = -1e9, Hmax = 0;
    for (const s of shapes) { gx0 = Math.min(gx0, s.bb[0]); gy0 = Math.min(gy0, s.bb[1]); gx1 = Math.max(gx1, s.bb[2]); gy1 = Math.max(gy1, s.bb[3]); Hmax = Math.max(Hmax, (s.zb || 0) + s.Hs); }
    const sl = Hmax * (LZ > 0 ? Math.hypot(LX, LY) / LZ : 1);
    gx0 -= 0.16; gy0 -= 0.16; gx1 += sl * 0.72 + 0.2; gy1 += sl * 0.72 + 0.2;
    const gw = Math.max(2, Math.ceil((gx1 - gx0) * r)), gh = Math.max(2, Math.ceil((gy1 - gy0) * r));
    const Hoff = Math.ceil(Hmax * V * r) + 2, sh = gh + Hoff, N = gw * gh;
    const H = new Float32Array(N), SI = new Int16Array(N).fill(-1), RF = new Float32Array(N), FA = new Float32Array(N);
    const tmp = new Float32Array(2);
    // 1) heights (max over shapes)
    for (let j = 0; j < gh; j++) {
      const v = gy0 + (j + 0.5) / r;
      for (let i = 0; i < gw; i++) {
        const u = gx0 + (i + 0.5) / r;
        let best = 0, bi = -1;
        for (let k = 0; k < shapes.length; k++) {
          const s = shapes[k], bb = s.bb;
          if (u < bb[0] || u > bb[2] || v < bb[1] || v > bb[3]) continue;
          const h = R.evalShape(s, u, v, tmp);
          if (h > best) { best = h; bi = k; if (s.t === 2) { RF[j * gw + i] = tmp[0]; FA[j * gw + i] = tmp[1]; } }
        }
        H[j * gw + i] = best; SI[j * gw + i] = bi;
      }
      if ((j & 31) === 31) yield;
    }
    // 2) distance to the body (chamfer, in cells) for the contact shadow and the dust foot
    const DI = new Float32Array(N);
    for (let k = 0; k < N; k++) DI[k] = H[k] > 0.004 ? 0 : 1e6;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const k = j * gw + i; let d = DI[k]; if (i > 0) d = Math.min(d, DI[k - 1] + 1); if (j > 0) d = Math.min(d, DI[k - gw] + 1); if (i > 0 && j > 0) d = Math.min(d, DI[k - gw - 1] + 1.414); if (i < gw - 1 && j > 0) d = Math.min(d, DI[k - gw + 1] + 1.414); DI[k] = d; }
    for (let j = gh - 1; j >= 0; j--) for (let i = gw - 1; i >= 0; i--) { const k = j * gw + i; let d = DI[k]; if (i < gw - 1) d = Math.min(d, DI[k + 1] + 1); if (j < gh - 1) d = Math.min(d, DI[k + gw] + 1); if (i < gw - 1 && j < gh - 1) d = Math.min(d, DI[k + gw + 1] + 1.414); if (i > 0 && j < gh - 1) d = Math.min(d, DI[k + gw - 1] + 1.414); DI[k] = d; }
    // 3) shadow cast from the form (march towards the sun, soft penumbra growing with distance)
    const SH = new Float32Array(N), SC = new Int16Array(N).fill(-1);
    const lxy = Math.hypot(LX, LY), dx = LX / lxy, dy = LY / lxy, rise = LZ / lxy / r; // height gained per cell step
    const steps = Math.ceil(Hmax / (rise || 1e-3)) + 2;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const k = j * gw + i, h0 = H[k];
      let s = 0, sc = -1;
      for (let m = 1; m <= steps; m++) {
        const qi = Math.round(i + dx * m), qj = Math.round(j + dy * m);
        if (qi < 0 || qj < 0 || qi >= gw || qj >= gh) break;
        const q = qj * gw + qi, over = H[q] - (h0 + m * rise);
        if (over > 0) { const pen = 0.015 + m / r * 0.06; const a = T.ss(0, pen, over); if (a > s) { s = a; sc = SI[q]; } if (s >= 1) break; }
      }
      SH[k] = s; SC[k] = sc;
    }
    yield;
    // 4) shading of the surface cells
    const CR = new Float32Array(N), CG = new Float32Array(N), CB = new Float32Array(N);
    const shC = pal.shadow, dust = pal.dust, dk = pal.dk, rus = pal.rust || [0.55, 0.26, 0.12];
    const finish = (rr, gg, bb, sh, k) => {
      if (sh < 1) { const t = 1 - sh; CR[k] = rr * sh + shC[0] * t * 0.55; CG[k] = gg * sh + shC[1] * t * 0.55; CB[k] = bb * sh + shC[2] * t * 0.55; }
      else { const t = sh - 1; CR[k] = rr * (1 + t * 0.95) + t * dk * 0.34; CG[k] = gg * (1 + t * 0.85) + t * dk * 0.3; CB[k] = bb * (1 + t * 0.7) + t * dk * 0.38; }
    };
    const G = T.GRAIN;
    for (let j = 1; j < gh - 1; j++) {
      const v = gy0 + (j + 0.5) / r;
      for (let i = 1; i < gw - 1; i++) {
        const k = j * gw + i, h = H[k];
        if (h <= 0.004) continue;
        const s = shapes[SI[k]], M = mats[s.m], u = gx0 + (i + 0.5) / r;
        const hx = (H[k + 1] - H[k - 1]) * r * 0.5, hy = (H[k + gw] - H[k - gw]) * r * 0.5;
        const nl = Math.sqrt(hx * hx + hy * hy + 1), nz = 1 / nl;
        let lam = (-hx * LX - hy * LY + LZ) / nl / LZ;
        lam = lam < 0 ? 0 : lam > 1.5 ? 1.5 : lam;
        const hs = h - (s.zb || 0), Hs = s.Hs;
        let sh = 0.35 + 0.65 * lam;
        sh *= 1 - 0.45 * SH[k];
        sh *= 0.74 + 0.26 * T.ss(0, Math.max(0.03, Hs * 0.35), hs);            // AO towards the base
        const lap = (H[k + 1] + H[k - 1] + H[k + gw] + H[k - gw] - 4 * h) * r * r * 0.25;
        sh *= Math.max(0.78, Math.min(1.05, 1 - lap * 0.02));                 // crevices
        // rim light on the upper-left silhouette
        const bi = Math.max(0, i - 2), bj = Math.max(0, j - 2), back = H[bj * gw + bi];
        if (back < h * 0.35 && lam > 0.9) sh += 0.12;
        let cr = M.c[0], cg = M.c[1], cb = M.c[2], val = 0;
        // grain at the ground's grain size
        val += (T.hf(Math.floor(u * G[0]), Math.floor(v * G[0]), 7711) - 0.5) * G[1] * M.grain + (T.hf(Math.floor(u * G[0] * 0.5), Math.floor(v * G[0] * 0.5), 7712) - 0.5) * G[2] * M.grain;
        const kind = M.kind;
        if (M.crack) { const d = T.worley(u * 3.4 + s.x * 9, v * 3.4 + s.y * 9, 7713, null); val -= M.crack * (1 - T.ss(0.012, 0.05, d)) * 0.32; }
        if (M.strata) { const b = Math.sin(hs / Math.max(0.02, Hs) * 6.283 * 2.2 * M.strata + 1.4 * T.gn(u * 3, v * 3, 7714)); val += 0.07 * b - 0.12 * T.ss(0.82, 1, -b); }
        if (M.spots) { const sp = T.gn(u * 4.5 + s.x, v * 4.5, 7715); if (sp > 0.32) { const q = T.ss(0.32, 0.6, sp) * 0.3 * M.spots; cr += (dust[0] * 1.08 - cr) * q; cg += (dust[1] * 1.08 - cg) * q; cb += (dust[2] * 1.05 - cb) * q; } else if (sp < -0.42) val -= 0.08 * M.spots; }
        if (M.rust) { const ru = T.gn(u * 6, v * 6, 7716); const q = T.ss(-0.1, 0.4, ru) * 0.4; cr += (rus[0] - cr) * q; cg += (rus[1] - cg) * q; cb += (rus[2] - cb) * q; if (ru < -0.45) val -= 0.15; }
        let metal = 0;
        if (M.vein && M.vc) {
          const d = T.worley(u * 2.6 + 3, v * 2.6, 7717, null), vm = (1 - T.ss(0.01, 0.06, d)) * T.ss(-0.1, 0.25, T.gn(u * 1.3, v * 1.3, 7718));
          const sp2 = T.hf(Math.floor(u * 22), Math.floor(v * 22), 7719) > 0.93 ? 1 : 0;
          const q = Math.min(1, vm * M.vein + sp2 * 0.6 * M.vein);
          if (q > 0) { cr += (M.vc[0] - cr) * q; cg += (M.vc[1] - cg) * q; cb += (M.vc[2] - cb) * q; metal = M.metal ? q : q * 0.4; }
        }
        if (kind === 5) { const wa = P.wind || 0; val += 0.06 * Math.sin((u * Math.cos(wa) + v * Math.sin(wa)) * 26 + T.gn(u * 2, v * 2, 7720) * 2); }
        if (kind === 6) { const d = T.worley(u * 3, v * 3, 7721, null); const lc = (1 - T.ss(0.01, 0.045, d)) * T.ss(-0.2, 0.2, T.gn(u * 1.5, v * 1.5, 7722)); if (lc > 0) { cr += (1 - cr) * lc * 0.9; cg += (0.42 - cg) * lc * 0.9; cb += (0.1 - cb) * lc * 0.9; sh = Math.max(sh, 0.9 + lc * 0.3); } }
        if (kind === 1) {
          // crystal: dark cloudy base, clearer tip, brighter rim, growth stripes, facet reflexes
          const f = T.ss(0, 1, hs / Math.max(0.02, Hs)), rf = RF[k];
          const dkC = 0.5 + 0.75 * Math.pow(f, 0.8);
          cr *= dkC; cg *= dkC; cb *= dkC;
          const rim = T.ss(0.55, 1, rf) * 0.35; const rc = M.rim || [1, 1, 1];
          cr += (rc[0] - cr) * rim; cg += (rc[1] - cg) * rim; cb += (rc[2] - cb) * rim;
          val += 0.05 * Math.sin(FA[k] * 30 + hs * 40);
          sh = Math.max(sh, 0.6);
          if (lam > 1.22) sh += (lam - 1.22) * 1.6;
        }
        if (kind === 4) { const rf = Math.min(1, DI[k]); const depth = T.ss(0, 0.25, hs) * 0.25; cr *= 1 - depth; cg *= 1 - depth * 0.6; val += (1 - nz) * 0.25; sh = Math.max(sh, 0.62); void rf; }
        if (kind === 3) { if (lam > 1.2 && T.hf(Math.floor(u * 30), Math.floor(v * 30), 7723) > 0.9) sh += 0.4; }
        if (metal > 0 && lam > 1.12 && lam < 1.42) sh += metal * 0.55 * Math.sin((lam - 1.12) / 0.3 * Math.PI);
        // a little dust on surfaces that face up
        const up = Math.pow(nz, 6) * M.dust;
        if (up > 0.01) { cr += (dust[0] * 1.1 - cr) * up; cg += (dust[1] * 1.1 - cg) * up; cb += (dust[2] * 1.08 - cb) * up; }
        cr *= 1 + val; cg *= 1 + val; cb *= 1 + val;
        finish(cr, cg, cb, sh, k);
      }
      if ((j & 31) === 31) yield;
    }
    // 5) ground layer (shadow cast + contact shade + dust foot) and 6) the body, column by column, front to back
    const OUT = new Float32Array(gw * sh * 4); // premultiplied
    const wa = P.wind || 0, wdx = Math.cos(wa), wdy = Math.sin(wa);
    const mc = shapes.length ? (() => { let x = 0, y = 0, n = 0; for (const s of shapes) { x += s.x; y += s.y; n++; } return [x / n, y / n]; })() : [0, 0];
    const put = (x, y, cr, cg, cb, a) => { // "under" compositing (front-to-back)
      const o = (y * gw + x) * 4, rem = 1 - OUT[o + 3];
      if (rem <= 0.002) return;
      const w = a * rem; OUT[o] += cr * w; OUT[o + 1] += cg * w; OUT[o + 2] += cb * w; OUT[o + 3] += w;
    };
    const Vr = V * r;
    for (let i = 1; i < gw - 1; i++) {
      let ymin = 1e9;
      for (let j = gh - 2; j >= 1; j--) {
        const k = j * gw + i, h = H[k], gy = j + Hoff;
        if (h > 0.004) {
          const s = shapes[SI[k]], M = mats[s.m], zb = s.zb || 0, bury = Math.max(0.02, s.Hs * 0.13);
          const sy = gy - h * Vr, bottom = Math.min(ymin, gy + 1);
          for (let y = Math.floor(sy); y < bottom; y++) {
            if (y < 0) continue;
            const cov = y === Math.floor(sy) ? 1 - (sy - Math.floor(sy)) : 1;
            const z = (gy + 0.5 - y) / Vr;
            let cr = CR[k], cg = CG[k], cb = CB[k];
            if (h - z > 1.6 / Vr) {
              // vertical part (wall) below the top surface: front faces are away from the light
              if (M.kind === 1) {
                const fz = T.ss(0, 1, (z - zb) / Math.max(0.02, s.Hs)), fa = FA[k];
                const face = 0.58 + 0.3 * Math.cos(fa * 3 + 2.3) * 0.5 + 0.22 * fz;
                cr = M.c[0] * face * (0.55 + 0.7 * fz); cg = M.c[1] * face * (0.55 + 0.7 * fz); cb = M.c[2] * face * (0.55 + 0.7 * fz);
                const rim = T.ss(0.6, 1, RF[k]) * 0.3; const rc = M.rim || [1, 1, 1];
                cr += (rc[0] - cr) * rim; cg += (rc[1] - cg) * rim; cb += (rc[2] - cb) * rim;
                const st = 1 + 0.06 * Math.sin(i * 1.7 / SS + fz * 3);
                cr *= st; cg *= st; cb *= st;
              } else {
                const wz = (M.kind === 3 || M.kind === 4 ? 0.8 : 0.56) + 0.12 * T.ss(0, s.Hs, z - zb);
                cr *= wz; cg *= wz; cb *= wz;
                if (M.strata) { const b = Math.sin((z - zb) / Math.max(0.02, s.Hs) * 6.283 * 2.2 * M.strata); const q = 1 + 0.08 * b; cr *= q; cg *= q; cb *= q; }
              }
            }
            const al = T.ss(0, bury, z - zb * 0.0) * cov;
            if (al <= 0.003) continue;
            // the buried base takes on the dust of the ground
            const dz = 1 - T.ss(0, bury * 2.2, z);
            if (dz > 0) { const q = dz * 0.45 * (M.kind === 4 ? 0.3 : 1); cr += (dust[0] - cr) * q; cg += (dust[1] - cg) * q; cb += (dust[2] - cb) * q; }
            put(i, y, cr, cg, cb, al);
          }
          if (sy < ymin) ymin = sy;
        }
      }
    }
    yield;
    // ground layer under the body: same shadow formula as the terrain (towards 0.55 x shadow colour)
    for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) {
      const k = j * gw + i;
      if (H[k] > 0.004) continue;
      const di = DI[k] / r; // tiles
      const contact = 1 - T.ss(0, 0.16, di);
      const sa = Math.min(0.6, 0.42 * SH[k] + 0.3 * contact);
      const y = j + Hoff;
      // dust foot: a thin sand rim around the base, stronger on the windward side
      if (di < 0.13 && di > 0) {
        const u = gx0 + (i + 0.5) / r, v = gy0 + (j + 0.5) / r;
        const ex = u - mc[0], ey = v - mc[1], el = Math.hypot(ex, ey) || 1;
        const ww = 1 + 0.6 * Math.max(0, -(ex * wdx + ey * wdy) / el);
        const castM = SC[k] >= 0 ? mats[shapes[SC[k]].m] : null;
        const ice = castM && castM.kind === 4;
        const da = (1 - di / 0.13) * 0.34 * ww * (ice ? 0 : 1);
        if (da > 0.01) put(i, y, dust[0] * 1.1, dust[1] * 1.08, dust[2] * 1.05, Math.min(0.5, da));
      }
      if (sa > 0.01) {
        let cr = shC[0] * 0.55, cg = shC[1] * 0.55, cb = shC[2] * 0.55, a = sa;
        const cm = SC[k] >= 0 ? mats[shapes[SC[k]].m] : null;
        if (cm && (cm.kind === 1 || cm.kind === 4)) { cr = cr * 0.6 + cm.c[0] * 0.35; cg = cg * 0.6 + cm.c[1] * 0.35; cb = cb * 0.6 + cm.c[2] * 0.35; a *= 0.8; }
        put(i, y, cr, cg, cb, a);
      }
    }
    // 7) downsample (box filter) to the target resolution
    const ow = Math.ceil(gw / SS), oh = Math.ceil(sh / SS), rgba = new Uint8ClampedArray(ow * oh * 4);
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      let pr = 0, pg = 0, pb = 0, pa = 0, n = 0;
      for (let sy2 = 0; sy2 < SS; sy2++) for (let sx2 = 0; sx2 < SS; sx2++) {
        const X = x * SS + sx2, Y = y * SS + sy2;
        if (X >= gw || Y >= sh) continue;
        const o = (Y * gw + X) * 4; pr += OUT[o]; pg += OUT[o + 1]; pb += OUT[o + 2]; pa += OUT[o + 3]; n++;
      }
      if (pa <= 0) continue;
      const o2 = (y * ow + x) * 4;
      rgba[o2] = pr / pa * 255; rgba[o2 + 1] = pg / pa * 255; rgba[o2 + 2] = pb / pa * 255; rgba[o2 + 3] = pa / n * 255;
    }
    return { w: ow, h: oh, ax: (0 - gx0) * ppt, ay: (0 - gy0) * ppt + Hoff / SS, rgba };
  },
  // composite a raster over a transparent layer (straight alpha, source-over with alpha)
  over(dst, dw, dh, src, px, py) {
    const sw = src.w, shh = src.h, S = src.rgba;
    for (let y = 0; y < shh; y++) {
      const ty = py + y; if (ty < 0 || ty >= dh) continue;
      for (let x = 0; x < sw; x++) {
        const tx = px + x; if (tx < 0 || tx >= dw) continue;
        const so = (y * sw + x) * 4, a = S[so + 3]; if (!a) continue;
        const o = (ty * dw + tx) * 4, sa = a / 255, da = dst[o + 3] / 255, oa = sa + da * (1 - sa);
        dst[o] = (S[so] * sa + dst[o] * da * (1 - sa)) / oa; dst[o + 1] = (S[so + 1] * sa + dst[o + 1] * da * (1 - sa)) / oa; dst[o + 2] = (S[so + 2] * sa + dst[o + 2] * da * (1 - sa)) / oa; dst[o + 3] = oa * 255;
      }
    }
  },
  // blend a raster into an RGBA buffer (straight alpha, source-over); px/py: top-left in the target
  blend(dst, dw, dh, src, px, py) {
    const sw = src.w, shh = src.h, S = src.rgba;
    for (let y = 0; y < shh; y++) {
      const ty = py + y; if (ty < 0 || ty >= dh) continue;
      for (let x = 0; x < sw; x++) {
        const tx = px + x; if (tx < 0 || tx >= dw) continue;
        const so = (y * sw + x) * 4, a = S[so + 3]; if (!a) continue;
        const k = a / 255, o = (ty * dw + tx) * 4;
        dst[o] += (S[so] - dst[o]) * k; dst[o + 1] += (S[so + 1] - dst[o + 1]) * k; dst[o + 2] += (S[so + 2] - dst[o + 2]) * k;
      }
    }
  }
};

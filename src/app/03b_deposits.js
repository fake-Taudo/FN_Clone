// =====================================================================
// DepositArt: deposits as finds in the landscape. The ground under a
// deposit is a mineralised ore field baked into the terrain (soft frayed
// edge, the terrain's crack network runs through it). The objects on it
// (crystals growing from host rock, ore chunks, staggered stones, heaps,
// salt crusts, ice) come from the shared object model (RockCore) and are
// baked by the worker. Rarity shows as richness first, light second.
// Footprint, click area, extractor rules and minimap stay unchanged.
// =====================================================================
const DepositArt = {
  bbox(d) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const t of d.tiles) { if (t[0] < x0) x0 = t[0]; if (t[1] < y0) y0 = t[1]; if (t[0] > x1) x1 = t[0]; if (t[1] > y1) y1 = t[1]; }
    return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
  },
  // resource -> visual family (keeps the silhouette family of the item art)
  famOf(res) {
    const s = ItemArt.spec(res);
    if (s.cat === 'special') return 'special';
    if (s.fam === 'ice') return 'ice';
    if (s.cat === 'salt') return 'salt';
    if (s.cat === 'powder') return 'powder';
    if (s.cat === 'gem') return 'crystal';
    if (s.cat === 'metal') return 'ore';
    return 'stone';
  },
  // leading colour: kept, but desaturated and bound into the light of the planet
  // (lightness compressed into 0.14..0.92 instead of clipped, and nearly grey leads keep their faint tint,
  // so near-white, near-black and pale leads stay apart)
  lead(hex, k) {
    const c = Col.rgb(hex).map(v => v / 255), h = RockCore.rgb2hsl(c), kk = k || 0.72;
    const ke = kk + (1 - kk) * (1 - Math.min(1, h[1] / 0.25));
    return RockCore.hsl2rgb(h[0], h[1] * ke, 0.14 + h[2] * 0.78);
  },
  // index of a resource inside its group of same family and sub-form (by resource id): varies the piece form
  sv(res) {
    if (!DepositArt._sv) {
      DepositArt._sv = new Map(); const seen = new Map();
      DATA.RESOURCES.forEach((r, i) => { const k = DepositArt.famOf(i) + '|' + ItemArt.spec(i).fam, n = seen.get(k) || 0; DepositArt._sv.set(i, n); seen.set(k, n + 1); });
    }
    return DepositArt._sv.get(res) || 0;
  },
  desc(d) {
    if (d._desc && d._desc.gen === TerrainSys.gen) return d._desc;
    const bb = DepositArt.bbox(d), sp = ItemArt.spec(d.res), R = DATA.RESOURCES[d.res];
    d._desc = {
      gen: TerrainSys.gen, tiles: d.tiles.map(t => [t[0] - bb.x0, t[1] - bb.y0]), tier: d.tier, fam: DepositArt.famOf(d.res), sub: sp.fam,
      col: d.res === 90 || d.res === 89 ? [0.9, 0.92, 1] : DepositArt.lead(sp.c1 || R.color, sp.cat === 'gem' || sp.cat === 'special' ? Math.min(1, 0.8 + d.tier * 0.03) : 0.68),
      c2: DepositArt.lead(sp.c2 || R.color, 0.6), seed: (d.id * 2654435761) >>> 0, sv: DepositArt.sv(d.res)
    };
    return d._desc;
  },
  get(d, ppt, prio) { return SpriteBank.get('D' + d.id, { dep: DepositArt.desc(d) }, ppt, prio === undefined ? 0.3 : prio); },
  draw(ctx, d, ppt) {
    const e = DepositArt.get(d, ppt);
    if (!e) return;
    const bb = DepositArt.bbox(d);
    SpriteBank.draw(ctx, e, bb.x0, bb.y0, 1);
  },
  // synchronous bake (texture export and tools)
  sprite(d, ppt) {
    return Art.cached('P|DEP2|' + d.id + '|' + ppt, () => {
      const r = RockCore.raster(RockCore.depositScene(DepositArt.desc(d), TerrainSys.P), ppt, TerrainSys.P, ppt <= 48 ? 2 : 1);
      const c = Art.canvas(Math.max(1, r.w), Math.max(1, r.h));
      if (r.w && r.h) c.getContext('2d').putImageData(new ImageData(r.rgba, r.w, r.h), 0, 0);
      const bb = DepositArt.bbox(d);
      return { canvas: c, ox: bb.x0 - r.ax / ppt, oy: bb.y0 - r.ay / ppt, w: r.w / ppt, h: r.h / ppt };
    });
  },

  // ---------------- rarity: richness first, light second (8 tiers) ----------------
  // 0 matte; 1 fine veins; 2 first glint facets and a rare shimmer; 3 soft inner glow, a spark about every 4 s;
  // 4 slow pulse, small light spot, sparks; 5 shimmer wave over the facets, larger light spot;
  // 6 floating splinters, refraction at the rim; 7 aura, ground haze, a very restrained light column
  parts: 0,
  frame: -1,
  dynamic(ctx, d, tm, night, zoom) {
    const t = d.tier;
    if (DepositArt.frame !== App.frame) { DepositArt.frame = App.frame; DepositArt.parts = 0; }
    if (t === 0) return;
    const bb = DepositArt.bbox(d);
    const cx = (bb.x0 + bb.x1) / 2 - Render.ox, cy = (bb.y0 + bb.y1) / 2 - Render.oy;
    const col = t === 7 ? Col.prism(tm, 0) : DATA.TIERS[t].color;
    const fx = !App.settings.reducedFx, ph = Art.phase(d.id);
    const glow = (x, y, r, a, c) => { if (a <= 0.003) return; ctx.globalAlpha = a; ctx.drawImage(Sprites.glow(c || col), x - r, y - r, r * 2, r * 2); };
    ctx.globalCompositeOperation = 'lighter';
    // at night every coloured find stays a landmark
    if (night > 0.05) glow(cx, cy - 0.2, 1.4 + t * 0.12, night * (0.16 + t * 0.06));
    // seen from far away: a soft marker for legendary and above (no beam)
    if (t >= 4 && zoom < 16) glow(cx, cy - 0.3, 2.4, 0.22 * (16 - zoom) / 6);
    const pulse = t >= 4 ? 0.72 + 0.28 * Math.sin(tm * 1.3 + ph * 6.28) : 1;
    if (t >= 3) glow(cx, cy - 0.3, 0.75 + (t - 3) * 0.12, (0.1 + (t - 3) * 0.035) * pulse);
    if (t >= 4) { ctx.globalAlpha = (0.1 + (t - 4) * 0.035) * pulse; const rx = 1.1 + (t - 4) * 0.35; ctx.drawImage(Sprites.glow(col), cx - rx, cy + 0.05 - rx * 0.45, rx * 2, rx * 0.9); }
    if (fx) {
      const spark = (k, every, life, rise, size) => {
        if (DepositArt.parts >= 60) return;
        const q = ((tm + ph * every + k * every / 3) % every) / life;
        if (q > 1) return;
        DepositArt.parts++;
        const tl = d.tiles[(k * 7 + d.id) % d.tiles.length];
        const x = tl[0] + 0.3 + ((k * 37 + d.id) % 10) / 25 - Render.ox, y = tl[1] + 0.25 - q * rise - Render.oy;
        ctx.globalAlpha = Math.sin(q * Math.PI) * 0.85;
        ctx.drawImage(FxLib.tinted('soft', 0, Col.mix(col, '#ffffff', 0.5)), x - size, y - size, size * 2, size * 2);
      };
      if (t === 2) spark(0, 3.2, 0.5, 0.05, 0.08);
      if (t >= 3) spark(0, 4, 0.9, 0.55, 0.07);
      if (t >= 4) spark(1, 3.1, 0.9, 0.6, 0.07);
      if (t >= 5) spark(2, 2.7, 1.0, 0.7, 0.06);
      // mythic: a shimmer wave runs across the facets
      if (t === 5) {
        const w = ((tm * 0.35 + ph) % 1.6) - 0.3, x = bb.x0 + (bb.x1 - bb.x0) * w - Render.ox;
        ctx.save(); ctx.beginPath(); ctx.rect(bb.x0 - 0.3 - Render.ox, bb.y0 - 1.6 - Render.oy, bb.x1 - bb.x0 + 0.6, bb.y1 - bb.y0 + 1.8); ctx.clip();
        ctx.globalAlpha = 0.1; ctx.translate(x, cy - 0.4); ctx.rotate(0.45); ctx.drawImage(Sprites.glow('#ffffff'), -0.25, -1.1, 0.5, 2.2); ctx.restore();
      }
      // exotic: floating splinters, light broken at the rim
      if (t === 6) {
        ctx.globalCompositeOperation = 'source-over';
        for (let i = 0; i < 3; i++) {
          if (DepositArt.parts >= 60) break; DepositArt.parts++;
          const a = tm * 0.6 + i * 2.09 + ph * 6, px = cx + Math.cos(a) * 0.55, py = cy - 0.75 + Math.sin(a) * 0.18 + Math.sin(tm * 1.7 + i) * 0.05;
          ctx.save(); ctx.translate(px, py); ctx.rotate(a * 0.7);
          const g = ctx.createLinearGradient(-0.05, -0.12, 0.05, 0.1); g.addColorStop(0, Col.mix(col, '#ffffff', 0.6)); g.addColorStop(1, Col.shade(col, -0.45));
          ctx.globalAlpha = 0.95; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -0.13); ctx.lineTo(0.05, 0); ctx.lineTo(0, 0.09); ctx.lineTo(-0.05, 0); ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.globalAlpha = 0.18; ctx.fillStyle = 'rgba(0,0,0,1)'; ctx.beginPath(); ctx.ellipse(px + 0.15, cy + 0.15, 0.06, 0.025, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.12; ctx.lineWidth = 0.035;
        ctx.strokeStyle = '#ff6a8a'; ctx.beginPath(); ctx.ellipse(cx - 0.03, cy - 0.1, (bb.x1 - bb.x0) * 0.55, (bb.y1 - bb.y0) * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#6ab0ff'; ctx.beginPath(); ctx.ellipse(cx + 0.03, cy - 0.08, (bb.x1 - bb.x0) * 0.55, (bb.y1 - bb.y0) * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
      }
      // exquisite: aura, ground haze, very restrained column
      if (t === 7) {
        glow(cx, cy - 0.4, 1.6, 0.14);
        for (let i = 0; i < 2; i++) { const q = (tm * 0.25 + i * 0.5 + ph) % 1; ctx.globalAlpha = 0.1 * Math.sin(q * Math.PI); ctx.drawImage(Sprites.glow(Col.prism(tm, i * 160)), cx - 1.3 + q * 0.6, cy + 0.05 - 0.35, 2.6, 0.7); }
        ctx.globalAlpha = 0.14; ctx.drawImage(FxLib.tinted('beam', 0, Col.prism(tm, 60)), cx - 0.22, cy - 4.6, 0.44, 4.6);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
};

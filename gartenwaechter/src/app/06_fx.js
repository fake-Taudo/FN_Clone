// Partikel (aus einem Pool, keine Garbage-Spitzen), Screenshake, Banner, Todesanimationen.
const FX = {
  parts: [], pool: [], max: 700,
  shakeA: 0, shakeT: 0, flashA: 0, flashCol: '#fff',
  banners: [], texts: [], corpses: [], rings: [], bolts: [], tint: null, tintT: 0,
  hitstop: 0, slowmo: 0,
};
function part(type, x, y, o = {}) {
  if (FX.parts.length >= FX.max) return null;
  const p = FX.pool.pop() || {};
  p.type = type; p.x = x; p.y = y;
  p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g != null ? o.g : 900; p.drag = o.drag != null ? o.drag : 0.6;
  p.life = 0; p.max = o.life || 0.6; p.size = o.size || 6; p.size2 = o.size2 != null ? o.size2 : p.size;
  p.color = o.color || '#fff'; p.rot = o.rot || 0; p.vr = o.vr || 0; p.line = o.line !== false; p.floor = o.floor || 0; p.a = o.a != null ? o.a : 1;
  p.text = o.text || ''; p.top = !!o.top; p.spr = o.spr || null;
  FX.parts.push(p);
  return p;
}
function burst(type, x, y, n, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * (o.spread != null ? o.spread : TAU);
    const sp = (o.speed || 260) * (0.45 + Math.random() * 0.75);
    part(type, x + (Math.random() - 0.5) * (o.jx || 6), y + (Math.random() - 0.5) * (o.jy || 6), {
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: o.g, drag: o.drag, life: (o.life || 0.6) * (0.7 + Math.random() * 0.6),
      size: (o.size || 6) * (0.7 + Math.random() * 0.6), size2: o.size2, color: Array.isArray(o.color) ? o.color[Math.floor(Math.random() * o.color.length)] : o.color,
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * (o.vr || 12), line: o.line, floor: o.floor, a: o.a, top: o.top,
    });
  }
}
function shake(a, t = 0.35) { if (!SETTINGS.shake) return; FX.shakeA = Math.max(FX.shakeA, a); FX.shakeT = Math.max(FX.shakeT, t); vibrate(a > 8 ? 40 : 15); }
function flash(a, col = '#fff') { FX.flashA = Math.max(FX.flashA, a); FX.flashCol = col; }
function floatText(text, x, y, color = '#fff', size = 26) { FX.texts.push({ text, x, y, color, size, t: 0, max: 1.1 }); }
function banner(text, o = {}) { if (RT.demo) return; FX.banners.push({ text, sub: o.sub || '', t: 0, dur: o.dur || 2.6, color: o.color || '#FFD60A', size: o.size || 64, style: o.style || 'swoosh' }); }
function ring(x, y, r0, r1, color, life = 0.45, lw = 6) { FX.rings.push({ x, y, r0, r1, color, t: 0, life, lw }); }
function vibrate(ms) { try { if (SETTINGS.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* */ } }

function puffSprite() {
  return spr('puff', 64, 64, 32, 32, c => { const gr = c.createRadialGradient(0, 0, 2, 0, 0, 32); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(-32, -32, 64, 64); });
}
function updateFx(dt) {
  const parts = FX.parts;
  let j = 0;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    p.life += dt;
    if (p.life >= p.max) { FX.pool.push(p); continue; }
    p.vy += p.g * dt;
    const d = Math.pow(p.drag, dt);
    p.vx *= d; p.vy *= d;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.6; }
    parts[j++] = p;
  }
  parts.length = j;
  if (FX.shakeT > 0) { FX.shakeT -= dt; if (FX.shakeT <= 0) FX.shakeA = 0; }
  FX.flashA = Math.max(0, FX.flashA - dt * 3);
  compact(FX.texts, t => (t.t += dt) < t.max);
  compact(FX.banners, b => (b.t += dt) < b.dur);
  compact(FX.rings, r => (r.t += dt) < r.life);
  compact(FX.corpses, c => (c.t += dt) < c.max);
  compact(FX.bolts, b => (b.t += dt) < b.max);
  if (FX.tintT > 0) FX.tintT -= dt;
}
function shakeOffset(t) {
  if (FX.shakeA <= 0) return [0, 0];
  const k = FX.shakeA * Math.min(1, FX.shakeT / 0.3);
  return [Math.sin(t * 71) * k, Math.cos(t * 53) * k * 0.7];
}

function drawParticles(g, top) {
  for (const p of FX.parts) {
    if (p.top !== top) continue;
    const u = p.life / p.max;
    const a = p.a * (u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1);
    if (a <= 0.01) continue;
    g.globalAlpha = a;
    const s = p.size + (p.size2 - p.size) * u;
    switch (p.type) {
      case 'dot':
        g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fillStyle = p.color; g.fill();
        if (p.line && s > 3) { g.lineWidth = 2.2; g.strokeStyle = INK; g.stroke(); }
        break;
      case 'chunk':
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); rr(g, -s, -s * 0.7, s * 2, s * 1.4, s * 0.4); g.fillStyle = p.color; g.fill();
        if (p.line) { g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); } g.restore();
        break;
      case 'puff': {
        const sp = puffSprite();
        if (p.color !== '#fff') { g.drawImage(tinted(sp, p.color), p.x - s, p.y - s, s * 2, s * 2); }
        else g.drawImage(sp.cv, p.x - s, p.y - s, s * 2, s * 2);
        break;
      }
      case 'spark':
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); g.lineWidth = s; g.strokeStyle = p.color; g.lineCap = 'round'; g.stroke();
        break;
      case 'star':
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath();
        for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? s * 0.45 : s; g.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
        g.closePath(); g.fillStyle = p.color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.restore();
        break;
      case 'confetti':
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.life * 9)); g.fillStyle = p.color; g.fillRect(-s, -s * 0.5, s * 2, s); g.restore();
        break;
      case 'drop':
        g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2);
        g.beginPath(); g.moveTo(0, s * 1.6); g.quadraticCurveTo(s, 0, 0, -s); g.quadraticCurveTo(-s, 0, 0, s * 1.6); g.fillStyle = p.color; g.fill(); if (p.line) { g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); } g.restore();
        break;
      case 'coin': {
        g.save(); g.translate(p.x, p.y); g.scale(Math.cos(p.life * 10), 1);
        g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fillStyle = p.color; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
        g.beginPath(); g.arc(0, 0, s * 0.55, 0, TAU); g.strokeStyle = rgba('#FFFFFF', 0.6); g.lineWidth = 2; g.stroke(); g.restore();
        break;
      }
      case 'leaf':
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * 0.8, s, 0); g.quadraticCurveTo(0, s * 0.8, -s, 0); g.fillStyle = p.color; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.restore();
        break;
      case 'flame':
        glowAt(g, p.x, p.y, s * 2, p.color, 0.9);
        break;
      case 'snow':
        g.beginPath(); g.arc(p.x, p.y, s, 0, TAU); g.fillStyle = '#fff'; g.fill();
        break;
      case 'spr':
        if (p.spr) dspr(g, p.spr, p.x, p.y, s / p.size, s / p.size, p.rot);
        break;
      case 'zzz':
        txt(g, p.text, p.x, p.y, s, p.color || '#fff', { lw: 0.22, shadow: false });
        break;
    }
  }
  g.globalAlpha = 1;
}
function drawRings(g) {
  for (const r of FX.rings) {
    const u = r.t / r.life, e = Ease.outCubic(u);
    g.globalAlpha = 1 - u;
    g.beginPath(); g.arc(r.x, r.y, r.r0 + (r.r1 - r.r0) * e, 0, TAU);
    g.lineWidth = r.lw * (1 - u) + 1; g.strokeStyle = r.color; g.stroke();
  }
  g.globalAlpha = 1;
}
function drawTexts(g) {
  for (const t of FX.texts) {
    const u = t.t / t.max;
    const sc = u < 0.2 ? Ease.outBack(u / 0.2) : 1;
    g.globalAlpha = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1;
    g.save(); g.translate(t.x, t.y - u * 40); g.scale(sc, sc);
    txt(g, t.text, 0, 0, t.size, t.color);
    g.restore();
  }
  g.globalAlpha = 1;
}
function drawBanners(g) {
  for (const b of FX.banners) {
    const u = b.t, d = b.dur;
    let x = VIEW.w / 2, sc = 1, a = 1, rot = -0.03;
    if (u < 0.35) { const k = Ease.outBack(u / 0.35, 2.2); x = lerp(-VIEW.w * 0.4, VIEW.w / 2, k); sc = 0.6 + 0.4 * k; }
    else if (u > d - 0.35) { const k = Ease.inCubic((u - (d - 0.35)) / 0.35); x = lerp(VIEW.w / 2, VIEW.w * 1.4, k); }
    else sc = 1 + Math.sin((u - 0.35) * 6) * 0.02;
    g.save(); g.globalAlpha = a; g.translate(x, 330); g.rotate(rot); g.scale(sc, sc);
    if (b.style === 'swoosh') {
      g.save(); g.globalAlpha = 0.85; rr(g, -520, -64, 1040, 128, 40); g.fillStyle = rgba(INK, 0.55); g.fill(); g.restore();
      for (let i = 0; i < 6; i++) { g.fillStyle = rgba('#FFFFFF', 0.5); g.fillRect(-620 + i * 22 - (u * 600) % 60, -40 + i * 14, 80, 5); }
    }
    txt(g, b.text, 0, b.sub ? -12 : 0, b.size, b.color, { lw: 0.22 });
    if (b.sub) txt(g, b.sub, 0, 40, 26, '#fff', { lw: 0.25 });
    g.restore();
  }
}

// Blitz: gezackte Linie zwischen Punkten (Punkte in logischen Pixeln)
function bolt(pts, color = '#FFE45C', life = 0.32, w = 6) {
  const jag = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 22));
    for (let k = 0; k < n; k++) {
      const u = k / n, j = k === 0 ? 0 : 1;
      jag.push([lerp(x0, x1, u) + (Math.random() - 0.5) * 22 * j, lerp(y0, y1, u) + (Math.random() - 0.5) * 22 * j]);
    }
  }
  jag.push(pts[pts.length - 1]);
  FX.bolts.push({ pts: jag, t: 0, max: life, color, w });
}
function drawBolts(g) {
  for (const b of FX.bolts) {
    const a = 1 - b.t / b.max;
    g.globalAlpha = a;
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (const [w, col] of [[b.w + 7, INK], [b.w, b.color], [b.w * 0.35, '#FFFFFF']]) {
      g.beginPath(); b.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.lineWidth = w; g.strokeStyle = col; g.stroke();
    }
  }
  g.globalAlpha = 1;
}

// Welt-Grafik: Hintergründe (statisch, eigener Canvas), Rasenblöcke, Haus, Rasenflitzer, Sonne, Projektile.
const THEMES = {
  garden: { sky: ['#6EC6FF', '#C8EEFF'], g1: '#8EE05A', g2: '#76CC45', soil: '#B07A45', soilD: '#8A5A30', tuft: '#5DBB3F', hill: '#9BE36B', hill2: '#7CCF52', house: '#FFF1D6', roof: '#FF3B30', street: '#9AA3B5', deco: 'flowers' },
  night: { sky: ['#1A1446', '#3C2C7E'], g1: '#3F8A5E', g2: '#357A52', soil: '#5A4470', soilD: '#3F2F52', tuft: '#2F6E4A', hill: '#2E2A66', hill2: '#25225A', house: '#B9B2E0', roof: '#6E4BC8', street: '#4C4E73', deco: 'mushrooms', dark: true },
  pond: { sky: ['#5FD0F0', '#D2F6FF'], g1: '#8EE05A', g2: '#76CC45', soil: '#B07A45', soilD: '#8A5A30', tuft: '#5DBB3F', hill: '#7FDDC6', hill2: '#5CC9AE', house: '#FFF1D6', roof: '#00A8A0', street: '#9AA3B5', water: '#2FC6DA', waterD: '#1A9CB3', deco: 'reeds' },
  roof: { sky: ['#FF9B5C', '#FFD7A1'], g1: '#E8673A', g2: '#D95A30', soil: '#B0452A', soilD: '#86321E', tuft: '#C24B27', hill: '#F2A66B', hill2: '#E08A4F', house: '#FFE6C2', roof: '#B0452A', street: '#C9714A', deco: 'chimney' },
  frost: { sky: ['#9FD8FF', '#EAF7FF'], g1: '#F2FAFF', g2: '#DDEFFC', soil: '#9DBAD6', soilD: '#7896B5', tuft: '#C7E3F7', hill: '#FFFFFF', hill2: '#DCEFFF', house: '#E8F4FF', roof: '#5B8FD0', street: '#B8C8DC', ice: '#9FE3FF', deco: 'snowmen' },
  desert: { sky: ['#3FD0E0', '#BFF6F0'], g1: '#F6D88F', g2: '#EDC977', soil: '#D6A253', soilD: '#B07E36', tuft: '#E0B860', hill: '#F7CD7A', hill2: '#E9B862', house: '#FFE2A8', roof: '#E0A040', street: '#D9B270', deco: 'cacti' },
  volcano: { sky: ['#2A0C10', '#7A1E14'], g1: '#5A4646', g2: '#4C3B3B', soil: '#3A2C2C', soilD: '#271D1D', tuft: '#6E5050', hill: '#3B2323', hill2: '#2E1B1B', house: '#9C8A86', roof: '#FF5A1F', street: '#3A3030', deco: 'rocks', dark: true, lava: '#FF6A1A' },
};
function themeOf(W) { return THEMES[W.key]; }

let bgCanvas = null, bgKey = '';
function buildBackground(game) {
  const W = game.W, T = themeOf(W);
  const key = W.key + ':' + game.L.id + ':' + VIEW.w + ':' + VIEW.px + ':' + (game.skin || '');
  if (bgCanvas && bgKey === key) return bgCanvas;
  bgKey = key;
  bgCanvas = bgCanvas || document.createElement('canvas');
  bgCanvas.width = cv.width; bgCanvas.height = cv.height;
  const g = bgCanvas.getContext('2d');
  g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0);
  g.lineJoin = 'round'; g.lineCap = 'round';
  drawScenery(g, W, T, game);
  drawField(g, game, T);
  return bgCanvas;
}

function drawScenery(g, W, T, game) {
  const w = VIEW.w, ox = VIEW.ox;
  const gr = g.createLinearGradient(0, 0, 0, 260);
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, w, 720);
  const rng = makeRng(hashStr(W.key));
  // Himmelskörper
  if (T.dark && W.key === 'night') { for (let i = 0; i < 60; i++) dot(g, rng() * w, rng() * 140, rng() * 1.6 + 0.6, rgba('#ffffff', 0.5 + rng() * 0.5)); shaded(g, c => ell(c, w - 220, 50, 30, 30), '#FFF6C8', { s: 5, l: 4 }); }
  else if (W.key === 'volcano') {
    for (let i = 0; i < 40; i++) dot(g, rng() * w, rng() * 140, rng() * 1.5 + 0.5, rgba('#FFB070', 0.4 + rng() * 0.4));
  } else { glowAt(g, w - 210, 46, 70, '#FFF2A0', 0.8); shaded(g, ROUND_AT(w - 210, 46, 26), '#FFE45C', { s: 4, l: 4 }); }
  // Hügel / Silhouetten
  const hill = (y, col, amp, seed) => {
    const r2 = makeRng(seed);
    g.beginPath(); g.moveTo(0, 720); g.lineTo(0, y);
    for (let x = 0; x <= w + 40; x += 80) g.quadraticCurveTo(x + 40, y - amp * (0.5 + r2()), x + 80, y + r2() * 10);
    g.lineTo(w, 720); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
  };
  if (W.key === 'volcano') {
    g.beginPath(); g.moveTo(w * 0.45, 140); g.lineTo(w * 0.58, 40); g.lineTo(w * 0.66, 40); g.lineTo(w * 0.8, 140); g.closePath(); g.fillStyle = '#3B2323'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
    glowAt(g, w * 0.62, 40, 60, '#FF6A1A', 0.9);
    g.beginPath(); g.moveTo(w * 0.6, 42); g.quadraticCurveTo(w * 0.61, 80, w * 0.57, 120); g.lineWidth = 7; g.strokeStyle = '#FF9500'; g.stroke();
  }
  if (W.key === 'desert') {
    for (const [x, s] of [[w * 0.62, 70], [w * 0.74, 50]]) { g.beginPath(); g.moveTo(x - s, 132); g.lineTo(x, 132 - s * 1.1); g.lineTo(x + s, 132); g.closePath(); g.fillStyle = '#E9B862'; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(x, 132 - s * 1.1); g.lineTo(x + s, 132); g.lineTo(x + s * 0.3, 132); g.closePath(); g.fillStyle = '#D29C46'; g.fill(); g.stroke(); }
  }
  hill(112, T.hill, 30, 7); hill(126, T.hill2, 18, 11);
  // Wolken
  if (!T.dark) for (let i = 0; i < 4; i++) cloudShape(g, 160 + i * w / 4 + rng() * 60, 24 + rng() * 40, 0.7 + rng() * 0.4, W.key === 'roof' ? '#FFE9D0' : '#FFFFFF');
  // Hecke/Zaun hinter dem Feld
  const fx0 = ox + GX - 30, fx1 = ox + GX + COLS * CW + 30;
  if (W.key === 'roof') {
    shaded(g, c => rr(c, fx0, GY - 22, fx1 - fx0, 26, 8), '#B0452A', { s: 3, l: 3 });
  } else {
    for (let x = fx0; x < fx1; x += 34) shaded(g, c => rr(c, x, GY - 34, 24, 40, 8), W.key === 'volcano' ? '#5A4646' : W.key === 'frost' ? '#E8F4FF' : W.key === 'night' ? '#6C64A8' : '#FFF1D6', { s: 3, l: 3, lw: 3 });
    shaded(g, c => rr(c, fx0 - 6, GY - 22, fx1 - fx0 + 12, 10, 5), W.key === 'volcano' ? '#4C3B3B' : W.key === 'frost' ? '#CFE3F5' : W.key === 'night' ? '#57509A' : '#F2DDB6', { s: 2, l: 2, lw: 3 });
  }
  // Straße rechts
  const sx = ox + GX + COLS * CW + 16;
  g.fillStyle = T.street; g.fillRect(sx + 26, GY - 10, w - sx, 720);
  g.lineWidth = LW; g.strokeStyle = INK; g.beginPath(); g.moveTo(sx + 26, GY - 10); g.lineTo(sx + 26, 720); g.stroke();
  g.fillStyle = mix(T.street, '#fff', 0.5); for (let y = GY + 10; y < 700; y += 70) rr(g, sx + 60 + (w - 1280) * 0.25, y, 10, 36, 5), g.fill();
  shaded(g, c => rr(c, sx, GY - 10, 28, 720, 6), mix(T.street, '#fff', 0.35), { s: 3, l: 3 });
  // Haus links
  drawHouse(g, W, T);
  // Unterer Rand: Büsche
  const by = GY + ROWS * CH + 8;
  g.fillStyle = mix(T.hill2, INK, 0.15); g.fillRect(0, by, w, 720 - by);
  for (let x = -20; x < w + 40; x += 46) { const r = 26 + (Math.sin(x * 0.7) + 1) * 6; shaded(g, c => ell(c, x, by + 34, r, r * 0.8), W.key === 'desert' ? '#E0B860' : W.key === 'frost' ? '#FFFFFF' : W.key === 'volcano' ? '#3B2323' : W.key === 'night' ? '#2F6E4A' : '#5DBB3F', { s: 4, l: 4, lw: 3 }); }
}
function ROUND_AT(x, y, r) { return c => { c.beginPath(); c.arc(x, y, r, 0, TAU); }; }
function cloudShape(g, x, y, s, col = '#fff') {
  g.save(); g.translate(x, y); g.scale(s, s);
  const p = c => { c.beginPath(); c.arc(-30, 8, 18, Math.PI * 0.5, Math.PI * 1.5); c.arc(-8, -6, 24, Math.PI * 1.05, Math.PI * 1.85); c.arc(22, 0, 20, Math.PI * 1.3, Math.PI * 0.4); c.lineTo(-30, 26); c.closePath(); };
  shaded(g, p, col, { s: 4, l: 0, noLight: true });
  g.restore();
}
function drawHouse(g, W, T) {
  const x0 = VIEW.ox + 6, base = GY + ROWS * CH + 6;
  const wall = T.house, roof = T.roof;
  // Wand
  shaded(g, c => rr(c, x0 - 120, GY - 40, 230, base - GY + 40, 10), wall, { s: 8, l: 6 });
  // Fenster
  for (const y of [GY + 40, GY + 250]) {
    shaded(g, c => rr(c, x0 - 10, y, 70, 80, 10), '#A86B3C', { s: 3, l: 3 });
    rr(g, x0, y + 8, 50, 62, 6); g.fillStyle = T.dark ? '#FFE45C' : '#BFE9FF'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(x0 + 25, y + 8); g.lineTo(x0 + 25, y + 70); g.moveTo(x0, y + 39); g.lineTo(x0 + 50, y + 39); g.stroke();
    if (T.dark) glowAt(g, x0 + 25, y + 40, 60, '#FFD060', 0.35);
  }
  // Tür
  shaded(g, c => rr(c, x0 + 52, GY + 150, 52, 86, 12), '#FF3B30', { s: 4, l: 3 });
  dot(g, x0 + 64, GY + 196, 4, '#FFD60A');
  // Dachkante oben
  shaded(g, c => { c.beginPath(); c.moveTo(x0 - 140, GY - 20); c.lineTo(x0 + 150, GY - 20); c.lineTo(x0 + 120, GY - 96); c.lineTo(x0 - 140, GY - 96); c.closePath(); }, roof, { s: 6, l: 6 });
  // Treppe
  shaded(g, c => rr(c, x0 + 40, GY + 230, 80, 20, 6), '#B8C2D1', { s: 3, l: 3 });
}

function drawField(g, game, T) {
  const W = game.W;
  const x0 = VIEW.ox + GX;
  for (let r = 0; r < ROWS; r++) {
    const y = rowTop(r);
    const active = game.active[r];
    const tt = game.tiles[r][0].type;
    const fh = 14; // Erdkante
    const top = y + 2, h = CH - fh - 2;
    if (!active) {
      // Erdreihe ohne Rasen
      block(g, x0 - 8, top, COLS * CW + 16, h, fh, mix(T.soil, '#fff', 0.15), T.soilD, { r: 14 });
      g.save(); rr(g, x0 - 8, top, COLS * CW + 16, h, 14); g.clip();
      const rng = makeRng(r * 77);
      for (let i = 0; i < 40; i++) dot(g, x0 + rng() * COLS * CW, top + rng() * h, 2 + rng() * 3, rgba(T.soilD, 0.35));
      g.restore();
      continue;
    }
    if (tt === 'water') {
      block(g, x0 - 8, top, COLS * CW + 16, h, fh, T.water, '#7C8AA0', { r: 14 });
      g.save(); rr(g, x0 - 8, top, COLS * CW + 16, h, 14); g.clip();
      g.lineWidth = 3; g.strokeStyle = rgba('#fff', 0.45);
      for (let i = 0; i < 4; i++) { const yy = top + 14 + i * 20; g.beginPath(); for (let x = x0 - 8; x < x0 + COLS * CW + 8; x += 24) { g.moveTo(x, yy); g.quadraticCurveTo(x + 6, yy - 5, x + 12, yy); } g.stroke(); }
      g.fillStyle = rgba(T.waterD, 0.35); g.fillRect(x0 - 8, top + h - 16, COLS * CW + 16, 16);
      g.restore();
      continue;
    }
    // Rasen-/Dach-/Schnee-/Sand-/Basaltblock
    g.save();
    rr(g, x0 - 8, top + fh, COLS * CW + 16, h, 14); g.fillStyle = T.soilD; g.fill();
    rr(g, x0 - 8, top, COLS * CW + 16, h, 14); g.fillStyle = T.g1; g.fill();
    g.save(); rr(g, x0 - 8, top, COLS * CW + 16, h, 14); g.clip();
    for (let c = 0; c < COLS; c++) {
      const t = game.tiles[r][c];
      const tx = x0 + c * CW;
      let col = (r + c) % 2 ? T.g2 : T.g1;
      g.fillStyle = col; g.fillRect(tx, top, CW, h);
      if (W.key === 'roof') { g.lineWidth = 2.5; g.strokeStyle = rgba(INK, 0.25); for (let yy = top + 16; yy < top + h; yy += 18) { g.beginPath(); for (let xx = tx + ((yy / 18) % 2) * 12; xx < tx + CW; xx += 24) { g.moveTo(xx, yy); g.quadraticCurveTo(xx + 12, yy + 10, xx + 24, yy); } g.stroke(); } }
      if (t.oasis) {
        g.fillStyle = '#8EE05A'; ell(g, tx + CW / 2, top + h / 2, 40, 30); g.fill();
        g.fillStyle = '#2FC6DA'; ell(g, tx + CW / 2, top + h / 2, 26, 17); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
        g.lineWidth = 2; g.strokeStyle = rgba('#fff', 0.7); g.beginPath(); g.arc(tx + CW / 2 - 6, top + h / 2 - 4, 8, 3.6, 4.6); g.stroke();
      }
      if (t.ice) {
        rr(g, tx + 6, top + 6, CW - 12, h - 12, 12); g.fillStyle = T.ice || '#9FE3FF'; g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(INK, 0.6); g.stroke();
        gloss(g, tx + 26, top + 22, 26, 7, -0.4, 0.7); gloss(g, tx + 50, top + 34, 12, 5, -0.4, 0.6);
      }
      if (W.key === 'volcano') { g.lineWidth = 2.5; g.strokeStyle = rgba('#FF6A1A', 0.55); const rr2 = makeRng(r * 31 + c); g.beginPath(); let px = tx + rr2() * CW, py = top + rr2() * h; g.moveTo(px, py); for (let k = 0; k < 3; k++) { px += (rr2() - 0.5) * 40; py += (rr2() - 0.5) * 30; g.lineTo(px, py); } g.stroke(); }
    }
    // Lichtkante oben
    g.fillStyle = rgba('#ffffff', 0.22); g.fillRect(x0 - 8, top, COLS * CW + 16, 6);
    g.restore();
    // Erdkante mit Krümeln
    g.save(); rr(g, x0 - 8, top + h - 2, COLS * CW + 16, fh + 2, 0); g.clip();
    g.fillStyle = T.soil; g.fillRect(x0 - 8, top + h - 2, COLS * CW + 16, fh + 2);
    const rng = makeRng(r * 13 + 5);
    for (let i = 0; i < 26; i++) dot(g, x0 + rng() * COLS * CW, top + h + 3 + rng() * (fh - 4), 1.5 + rng() * 2, rgba(T.soilD, 0.7));
    g.restore();
    g.lineWidth = LW; g.strokeStyle = INK;
    rr(g, x0 - 8, top, COLS * CW + 16, h + fh, 14); g.stroke();
    g.beginPath(); g.moveTo(x0 - 6, top + h); g.lineTo(x0 + COLS * CW + 6, top + h); g.stroke();
    // Grasbüschel an der Oberkante
    if (W.key !== 'roof' && W.key !== 'volcano') {
      const r3 = makeRng(r * 101);
      for (let x = x0; x < x0 + COLS * CW; x += 26 + r3() * 20) tuft(g, x, top + 2, T.tuft, 0.8 + r3() * 0.4);
    }
    g.restore();
    // Dachkante
    if (W.roof) {
      const ex = x0 + ROOF_EDGE * CW;
      shaded(g, c => rr(c, ex - 6, top - 4, 12, h + fh + 6, 5), '#86321E', { s: 2, l: 2, lw: 3 });
    }
  }
}
function tuft(g, x, y, col, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-8, 2); g.quadraticCurveTo(-8, -8, -12, -12); g.quadraticCurveTo(-3, -7, -2, -2); g.quadraticCurveTo(0, -14, 2, -16); g.quadraticCurveTo(4, -6, 4, -2); g.quadraticCurveTo(8, -9, 13, -10); g.quadraticCurveTo(9, -4, 9, 2); g.closePath();
  g.fillStyle = col; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.restore();
}

// ---------- Rasenflitzer ----------
function mowerSprite(kind, skin) {
  const col = { red: '#FF3B30', blue: '#1E90FF', gold: '#FFD60A', lila: '#AF52DE', mint: '#00C7BE' }[skin || 'red'] || '#FF3B30';
  return spr('mower:' + kind + ':' + col, 110, 90, 55, 74, g => {
    if (kind === 'water') {
      shaded(g, c => { c.beginPath(); c.ellipse(0, -6, 44, 16, 0, 0, TAU); }, '#FF6FB5', { s: 4, l: 4 });
      ell(g, 0, -8, 26, 8); g.fillStyle = '#2FC6DA'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
      g.save(); g.translate(0, -16); g.scale(0.8, 0.8);
      shaded(g, c => rr(c, -28, -44, 56, 46, 14), col, { s: 5, l: 5 });
      eyes(g, -4, -26, 16, { lx: -0.4 }); mouth(g, -4, -12, 14, 'grin');
      g.restore();
      return;
    }
    // Griff
    g.lineCap = 'round'; g.beginPath(); g.moveTo(16, -40); g.lineTo(40, -66); g.lineWidth = 6 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#3A3D52'; g.stroke();
    shaded(g, c => rr(c, 32, -74, 18, 10, 4), '#3A3D52', { s: 1, l: 1 });
    // Körper
    shaded(g, c => rr(c, -40, -48, 72, 38, 14), col, { s: 6, l: 6 });
    shaded(g, c => rr(c, -44, -16, 80, 10, 4), '#3A3D52', { s: 2, l: 2 });
    gloss(g, -24, -40, 18, 6, -0.1);
    eyes(g, -16, -30, 16, { lx: -0.4 });
    mouth(g, -16, -18, 14, 'grin');
    for (const x of [-28, 22]) { shaded(g, c => ell(c, x, -2, 12, 12), '#3A3D52', { s: 2, l: 2 }); dot(g, x, -2, 4, '#B8C2D1'); }
  });
}

// ---------- Sonnentropfen ----------
function sunSprite(big) {
  return spr('sun:' + (big ? 'b' : 's'), 90, 100, 45, 54, g => {
    const s = big ? 1.25 : 1;
    g.scale(s, s);
    const drop = c => { c.beginPath(); c.moveTo(0, -30); c.bezierCurveTo(10, -18, 24, -6, 24, 8); c.bezierCurveTo(24, 24, 12, 30, 0, 30); c.bezierCurveTo(-12, 30, -24, 24, -24, 8); c.bezierCurveTo(-24, -6, -10, -18, 0, -30); c.closePath(); };
    shaded(g, drop, '#FFC21A', { s: 5, l: 6 });
    gloss(g, -10, -2, 7, 16, 0.4, 0.9);
    dot(g, 10, -8, 2.5, rgba('#fff', 0.85));
    eyes(g, 0, 10, 12, { gap: 0.9 });
    mouth(g, 0, 18, 8, 'smile');
  });
}
function sunRays() {
  return spr('sunrays', 120, 120, 60, 60, g => {
    for (let i = 0; i < 10; i++) {
      g.save(); g.rotate(i * TAU / 10);
      g.beginPath(); g.moveTo(-6, -24); g.lineTo(0, -46); g.lineTo(6, -24); g.closePath();
      g.fillStyle = rgba('#FFE45C', 0.85); g.fill();
      g.restore();
    }
  });
}

// ---------- Projektile ----------
const PROJ_ART = {
  kern: g => { shaded(g, c => ell(c, 0, 0, 10, 8), '#C9863C', { s: 2.5, l: 2.5, lw: 3 }); gloss(g, -3, -3, 6, 3, -0.4); },
  eis: g => { shaded(g, c => ell(c, 0, 0, 10, 9), '#5DB2FF', { s: 2.5, l: 2.5, lw: 3 }); gloss(g, -3, -3, 6, 3, -0.4); for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2 + 0.4); g.fillStyle = '#E6FAFF'; g.fillRect(9, -1.5, 6, 3); g.restore(); } },
  stachel: g => { shaded(g, c => { c.beginPath(); c.moveTo(-14, -4); c.lineTo(14, 0); c.lineTo(-14, 4); c.closePath(); }, '#9BE36B', { s: 1.5, l: 1.5, lw: 2.6 }); },
  spore: g => { shaded(g, c => ell(c, 0, 0, 8, 8), '#C77DEB', { s: 2, l: 2, lw: 2.8 }); dot(g, -2, -2, 2.5, '#F7E8FF'); },
  lob: g => { shaded(g, c => ell(c, 0, 0, 13, 11), '#FF9500', { s: 3, l: 3 }); g.lineWidth = 2; g.strokeStyle = rgba('#C2560A', 0.7); g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(5, 0, 0, 11); g.stroke(); stem(g, 0, -10, 2, -16, 3); },
  bee: g => {
    g.save(); g.globalAlpha = 0.85; ell(g, -2, -9, 7, 5, -0.4); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); ell(g, 5, -9, 6, 4, 0.4); g.fill(); g.stroke(); g.restore();
    shaded(g, c => ell(c, 0, 0, 11, 8), '#FFD60A', { s: 2, l: 2, lw: 2.8 });
    g.save(); ell(g, 0, 0, 11, 8); g.clip(); g.fillStyle = INK; g.fillRect(-2, -9, 4, 18); g.fillRect(5, -9, 3, 18); g.restore();
    dot(g, -7, -1, 2, INK);
  },
  boom: g => BUMERANG_SHAPE(g, 1),
  mud: g => { shaded(g, c => ell(c, 0, 0, 14, 12), '#8A5A30', { s: 3, l: 3 }); dot(g, -4, -4, 3, rgba('#fff', 0.5)); },
  ball: g => { shaded(g, c => ell(c, 0, 0, 11, 10), '#9AA3B5', { s: 2.5, l: 2.5 }); },
  rocket: g => { shaded(g, c => { c.beginPath(); c.moveTo(-16, -6); c.lineTo(8, -6); c.lineTo(18, 0); c.lineTo(8, 6); c.lineTo(-16, 6); c.closePath(); }, '#FF3B30', { s: 2, l: 2 }); shaded(g, c => { c.beginPath(); c.moveTo(-16, -6); c.lineTo(-22, -12); c.lineTo(-12, -6); c.closePath(); }, '#8E9AAF', { s: 1, l: 1, lw: 2 }); },
  fireball: g => { glowAt(g, 0, 0, 26, '#FF9500', 0.8); shaded(g, c => ell(c, 0, 0, 13, 13), '#FF6A1A', { s: 3, l: 3 }); dot(g, -3, -3, 5, '#FFE45C'); },
  ice: g => { shaded(g, c => { c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 0); c.lineTo(0, 14); c.lineTo(-10, 0); c.closePath(); }, '#BFF1FF', { s: 2, l: 2 }); },
  scarab: g => { shaded(g, c => ell(c, 0, 0, 13, 10), '#00C7BE', { s: 3, l: 3 }); g.lineWidth = 2; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 10); g.stroke(); dot(g, -12, 0, 3, INK); },
  tentacle: g => { shaded(g, c => { c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-16, -40, 0, -60); c.quadraticCurveTo(16, -40, 14, 0); c.closePath(); }, '#FF6FB5', { s: 3, l: 3 }); for (let y = -44; y < 0; y += 12) dot(g, 0, y, 4, '#FFD1E8'); },
  beam: g => { glowAt(g, 0, 0, 22, '#C77DEB', 0.9); dot(g, 0, 0, 7, '#F7E8FF'); },
};
function projSprite(kind) { return spr('pj:' + kind, 70, 70, 35, 45, PROJ_ART[kind] || PROJ_ART.kern); }

// Grab
function graveSprite() {
  return spr('grave', 80, 96, 40, 82, g => {
    shaded(g, c => { c.beginPath(); c.ellipse(0, 4, 32, 10, 0, 0, TAU); }, '#5A4470', { s: 2, l: 2 });
    const p = c => { c.beginPath(); c.moveTo(-24, 2); c.lineTo(-24, -42); c.quadraticCurveTo(-24, -66, 0, -66); c.quadraticCurveTo(24, -66, 24, -42); c.lineTo(24, 2); c.closePath(); };
    shaded(g, p, '#A8A3C8', { s: 5, l: 4 });
    g.lineWidth = 3; g.strokeStyle = rgba(INK, 0.7); g.beginPath(); g.moveTo(-10, -40); g.lineTo(10, -40); g.moveTo(0, -50); g.lineTo(0, -24); g.stroke();
    shaded(g, c => ell(c, -14, -2, 12, 6), '#3F8A5E', { s: 1, l: 1, lw: 2.5 });
  });
}
// Zwerg Brumm (Tutorial-Helfer)
function drawGnome(g, t, talk) {
  const bob = Math.sin(t * 3) * 2;
  g.save(); g.translate(0, bob);
  shadowAt(g, 0, 4, 90);
  // Stiefel
  for (const x of [-14, 14]) shaded(g, c => ell(c, x, -2, 14, 8), '#6B4A2B', { s: 2, l: 2 });
  // Körper
  shaded(g, c => { c.beginPath(); c.moveTo(-30, -6); c.quadraticCurveTo(-34, -60, 0, -62); c.quadraticCurveTo(34, -60, 30, -6); c.closePath(); }, '#1E90FF', { s: 5, l: 5 });
  shaded(g, c => rr(c, -30, -26, 60, 10, 4), '#6B4A2B', { s: 1, l: 1 });
  shaded(g, c => rr(c, -7, -28, 14, 14, 3), '#FFD60A', { s: 1, l: 1, lw: 2.5 });
  // Bart
  shaded(g, c => { c.beginPath(); c.moveTo(-24, -70); c.quadraticCurveTo(-30, -30, 0, -24); c.quadraticCurveTo(30, -30, 24, -70); c.closePath(); }, '#FFFFFF', { s: 3, l: 2 });
  // Gesicht
  shaded(g, c => ell(c, 0, -78, 22, 18), '#FFD3B0', { s: 3, l: 3 });
  shaded(g, c => ell(c, 0, -72, 8, 7), '#FF9AA2', { s: 1.5, l: 1.5, lw: 2.5 });
  const blink = (t % 3.4) < 0.12;
  eyes(g, 0, -84, 12, { closed: blink, gap: 1.1 });
  if (talk) mouth(g, 0, -60, 10, Math.sin(t * 16) > 0 ? 'o' : 'flat');
  // Mütze
  g.save(); g.rotate(Math.sin(t * 2) * 0.05);
  shaded(g, c => { c.beginPath(); c.moveTo(-26, -86); c.quadraticCurveTo(-6, -120, 18, -150); c.quadraticCurveTo(14, -110, 26, -86); c.closePath(); }, '#FF3B30', { s: 4, l: 4 });
  shaded(g, c => rr(c, -28, -94, 56, 12, 6), '#FFFFFF', { s: 1.5, l: 1.5 });
  g.restore();
  g.restore();
}

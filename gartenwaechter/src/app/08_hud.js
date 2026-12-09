// HUD auf dem Canvas: Sonnenzähler, Samenkarten mit Abklingzeit, Schaufel, Einmal-Hilfen, Tempo/Pause,
// Wellenfortschritt, Bossleiste, Drag-Geist. Alle Treffer-Rechtecke kommen aus hudLayout().
const HUD = { sunBump: 0, sunErr: 0, shake: {}, ready: {}, prevCd: {}, hover: null, beltX: {}, tipT: 0 };
const HUD_SUN = { x: 70, y: 46 };
const ITEM_INFO = {
  frost: { name: 'Frostblitz', col: '#5DB2FF', key: 'Z' },
  bomb: { name: 'Notbombe', col: '#FF3B30', key: 'B' },
  mower: { name: 'Extra-Flitzer', col: '#FFD60A', key: 'V' },
};
const CARD_FRAMES = {
  classic: { top: '#FFFDF3', bot: '#F1E2BC', txt: INK },
  holz: { top: '#F3D8AE', bot: '#B9884F', txt: INK },
  nacht: { top: '#5B4FA8', bot: '#2E2660', txt: '#FFFFFF' },
  gold: { top: '#FFF6C8', bot: '#FFC21A', txt: INK },
  minze: { top: '#E3FFF8', bot: '#7EE3CF', txt: INK },
  regenbogen: { top: 'rainbow', bot: '#FF8FC8', txt: INK },
};

function hudLayout(game) {
  const L = { cards: [], items: [] };
  let x = 136;
  if (game.conveyor) { L.beltX0 = 136; L.beltX1 = 136 + 8 * 76; x = L.beltX1; }
  else for (let i = 0; i < game.cards.length; i++) { L.cards.push({ i, x, y: 14, w: 70, h: 94 }); x += 76; }
  L.trayW = x - 8 + 4;
  L.shovel = { x: x + 10, y: 18, w: 84, h: 86 };
  x += 108;
  for (const k of ['frost', 'bomb', 'mower']) if ((game.items[k] || 0) > 0) { L.items.push({ kind: k, x, y: 24, w: 72, h: 72 }); x += 80; }
  L.pause = { x: VIEW.w - 82, y: 16, w: 66, h: 66 };
  L.speed = { x: VIEW.w - 156, y: 16, w: 66, h: 66 };
  return L;
}
const inRect = (x, y, b) => b && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function hudHit(x, y, game) {
  const L = hudLayout(game);
  for (const c of L.cards) if (inRect(x, y, c)) return { type: 'card', i: c.i };
  if (game.conveyor) {
    for (const b of game.belt) { const bx = HUD.beltX[b.uid] != null ? HUD.beltX[b.uid] : L.beltX1; if (x >= bx && x <= bx + 70 && y >= 14 && y <= 108) return { type: 'belt', uid: b.uid }; }
  }
  if (inRect(x, y, L.shovel)) return { type: 'shovel' };
  for (const it of L.items) if (inRect(x, y, it)) return { type: 'item', kind: it.kind };
  if (inRect(x, y, L.pause)) return { type: 'pause' };
  if (inRect(x, y, L.speed)) return { type: 'speed' };
  if (y < 118 && x < L.trayW + 140) return { type: 'tray' };
  return null;
}

function cardSprite(id, frame = 'classic') {
  return spr('card:' + id + ':' + frame, 70, 94, 0, 0, g => {
    const F = CARD_FRAMES[frame] || CARD_FRAMES.classic;
    g.save(); rr(g, 0, 0, 70, 94, 13); g.clip();
    if (F.top === 'rainbow') { const gr = g.createLinearGradient(0, 0, 70, 70); ['#FF3B30', '#FF9500', '#FFD60A', '#4CB944', '#1E90FF', '#AF52DE'].forEach((c, i) => gr.addColorStop(i / 5, mix(c, '#fff', 0.55))); g.fillStyle = gr; }
    else g.fillStyle = F.top;
    g.fillRect(0, 0, 70, 94);
    g.fillStyle = F.bot; g.fillRect(0, 66, 70, 28);
    g.fillStyle = rgba('#FFFFFF', 0.5); g.fillRect(0, 0, 70, 5);
    const ps = plantSprite(id, 'n');
    const k = id === 'knollenwall' || id === 'kaktus' || id === 'kuerbisschild' || id === 'doppelspucker' ? 0.5 : 0.55;
    g.drawImage(ps.cv, 35 - ps.ax * k, 64 - ps.ay * k, ps.w * k, ps.h * k);
    if (id === 'wirbelwind') { g.save(); g.translate(35, 64 - 62 * k); g.scale(k, k); PLANT_ART.wirbelwind_blades(g); g.restore(); g.drawImage(ps.cv, 35 - ps.ax * k, 64 - ps.ay * k, ps.w * k, ps.h * k); }
    g.restore();
    rr(g, 1.5, 1.5, 67, 91, 12); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.moveTo(2, 66); g.lineTo(68, 66); g.lineWidth = 2.5; g.stroke();
  });
}
function shovelSprite() {
  return spr('shovel', 80, 100, 40, 90, g => {
    g.save(); g.rotate(0.5);
    g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, -78); g.lineWidth = 8 + LW * 2; g.strokeStyle = INK; g.stroke(); g.lineWidth = 8; g.strokeStyle = '#B9773E'; g.stroke();
    shaded(g, c => rr(c, -14, -88, 28, 12, 5), '#FF3B30', { s: 2, l: 2 });
    shaded(g, c => { c.beginPath(); c.moveTo(-20, -24); c.lineTo(20, -24); c.lineTo(18, 6); c.quadraticCurveTo(0, 22, -18, 6); c.closePath(); }, '#C9D3E0', { s: 4, l: 4 });
    gloss(g, -8, -12, 5, 16, 0.1, 0.8);
    g.restore();
  });
}
function itemSprite(kind) {
  return spr('item:' + kind, 72, 72, 36, 36, g => {
    if (kind === 'frost') {
      shaded(g, ROUND(26), '#5DB2FF', { s: 4, l: 4 });
      g.lineWidth = 4; g.strokeStyle = '#fff'; g.lineCap = 'round';
      for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, -15); g.lineTo(0, 15); g.moveTo(-5, -10); g.lineTo(0, -15); g.lineTo(5, -10); g.moveTo(-5, 10); g.lineTo(0, 15); g.lineTo(5, 10); g.stroke(); g.restore(); }
      gloss(g, -10, -14, 10, 5, -0.7);
    } else if (kind === 'bomb') {
      g.lineWidth = 4 + LW * 2; g.strokeStyle = INK; g.beginPath(); g.moveTo(8, -18); g.quadraticCurveTo(18, -30, 12, -34); g.stroke(); g.lineWidth = 4; g.strokeStyle = '#B9773E'; g.stroke();
      shaded(g, c => ell(c, 0, 2, 24, 24), '#3A3D52', { s: 4, l: 4 });
      shaded(g, c => rr(c, -2, -24, 16, 9, 3), '#8E9AAF', { s: 1, l: 1, lw: 2.5 });
      gloss(g, -9, -8, 10, 5, -0.7);
      glowAt(g, 12, -34, 12, '#FFD60A', 0.9); dot(g, 12, -34, 4, '#FFE45C');
      txt(g, '!', 0, 6, 22, '#FF3B30', { lw: 0.25 });
    } else {
      g.save(); g.scale(0.55, 0.55); g.translate(0, 28); const s = mowerSprite('land', SAVE && SAVE.cosm.mower); g.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h); g.restore();
      txt(g, '+', 24, -20, 26, '#4CB944', { lw: 0.25 });
    }
  });
}

function hudButton(g, b, col, draw, hover, press) {
  const lift = press ? 4 : hover ? -3 : 0;
  g.save(); g.translate(0, lift);
  rr(g, b.x, b.y + 6, b.w, b.h - 4, 18); g.fillStyle = INK; g.fill();
  rr(g, b.x, b.y, b.w, b.h - 6, 18); g.fillStyle = col; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.save(); rr(g, b.x, b.y, b.w, b.h - 6, 18); g.clip(); g.fillStyle = rgba('#000', 0.15); g.fillRect(b.x, b.y + b.h - 18, b.w, 12); g.restore();
  gloss(g, b.x + 18, b.y + 10, 16, 5, -0.15, 0.7);
  draw(b.x + b.w / 2, b.y + (b.h - 6) / 2);
  g.restore();
}

function drawHud(g, game, inp) {
  const L = hudLayout(game);
  const sel = inp.sel;
  HUD.sunBump = Math.max(0, HUD.sunBump - RT.dt);
  HUD.sunErr = Math.max(0, HUD.sunErr - RT.dt);
  // Saatgut-Ablage
  rr(g, 8, 8, L.trayW + 4, 108, 22); g.fillStyle = INK; g.fill();
  rr(g, 8, 4, L.trayW + 4, 106, 22); g.fillStyle = '#C98B4B'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
  g.save(); rr(g, 8, 4, L.trayW + 4, 106, 22); g.clip(); g.fillStyle = rgba('#FFFFFF', 0.2); g.fillRect(8, 4, L.trayW + 4, 8); g.fillStyle = rgba('#000', 0.12); g.fillRect(8, 98, L.trayW + 4, 12); g.restore();
  // Sonnenzähler
  const bump = HUD.sunBump > 0 ? Ease.outBack(1 - HUD.sunBump / 0.3) : 1;
  rr(g, 16, 12, 108, 92, 16); g.fillStyle = HUD.sunErr > 0 && Math.sin(RT.now * 40) > 0 ? '#FF8A80' : '#FFF6DF'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  g.save(); g.translate(HUD_SUN.x, HUD_SUN.y - 4); const sb = 1 + (HUD.sunBump > 0 ? Math.sin((1 - HUD.sunBump / 0.3) * Math.PI) * 0.18 : 0); g.scale(sb * 0.62, sb * 0.62);
  g.save(); g.rotate(RT.now * 0.6); const rays = sunRays(); g.drawImage(rays.cv, -60, -60, 120, 120); g.restore();
  const ss = sunSprite(false); g.drawImage(ss.cv, -ss.ax, -ss.ay + 10, ss.w, ss.h); g.restore();
  txt(g, String(game.sun), 70, 86, 28 * (HUD.sunBump > 0 ? 1 + Math.sin((1 - HUD.sunBump / 0.3) * Math.PI) * 0.15 : 1), HUD.sunErr > 0 ? '#FF3B30' : '#fff');
  // Karten
  const frame = (SAVE && SAVE.cosm.frame) || 'classic';
  for (const c of L.cards) {
    const card = game.cards[c.i], id = card.id;
    const cost = game.cardCost(id) + (game.W.roof && PLANTS[id].layer === 'main' && !game.isInstant(id) ? 25 : 0);
    const ready = card.cd <= 0, afford = game.sun >= cost;
    if (HUD.prevCd[c.i] > 0 && ready) HUD.ready[c.i] = 0.4;
    HUD.prevCd[c.i] = card.cd;
    const isSel = sel && sel.type === 'card' && sel.i === c.i;
    const hov = HUD.hover && HUD.hover.type === 'card' && HUD.hover.i === c.i;
    let dy = isSel ? -9 : hov && ready && afford ? -4 : 0, dx = 0;
    const sh = HUD.shake[c.i]; if (sh > 0) { HUD.shake[c.i] -= RT.dt; dx = Math.sin(sh * 60) * 5 * (sh / 0.3); }
    const rd = HUD.ready[c.i] || 0; if (rd > 0) HUD.ready[c.i] -= RT.dt;
    const sc = rd > 0 ? 1 + Math.sin((1 - rd / 0.4) * Math.PI) * 0.1 : 1;
    g.save(); g.translate(c.x + 35 + dx, c.y + 47 + dy); g.scale(sc, sc);
    rr(g, -35, -47 + 5, 70, 94, 13); g.fillStyle = INK; g.fill();
    if (isSel) { glowAt(g, 0, 0, 70, '#FFE45C', 0.8); }
    const cs = cardSprite(id, frame); g.drawImage(cs.cv, -35, -47, 70, 94);
    // Abklingzeit & Sonne
    if (!ready) { g.save(); rr(g, -35, -47, 70, 94, 13); g.clip(); g.fillStyle = rgba(INK, 0.55); g.fillRect(-35, -47, 70, 94 * (card.cd / card.cdMax)); g.restore(); }
    if (!afford) { g.save(); rr(g, -35, -47, 70, 94, 13); g.fillStyle = rgba(INK, 0.32); g.fill(); g.restore(); }
    txt(g, String(cost), 0, 33, 19, afford ? ((CARD_FRAMES[frame] || CARD_FRAMES.classic).txt === '#FFFFFF' ? '#fff' : '#FFE45C') : '#FF6B5E', { lw: 0.28 });
    if (rd > 0) { g.globalAlpha = rd / 0.4; rr(g, -35, -47, 70, 94, 13); g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1; }
    if (isSel) { rr(g, -37, -49, 74, 98, 15); g.lineWidth = 5; g.strokeStyle = '#FFD60A'; g.stroke(); }
    if (!IS_TOUCH && c.i < 10) { ell(g, -26, -38, 10, 10); g.fillStyle = INK; g.fill(); txt(g, String((c.i + 1) % 10), -26, -38, 14, '#fff', { shadow: false, lw: 0.1 }); }
    g.restore();
  }
  // Förderband
  if (game.conveyor) {
    const x0 = L.beltX0 - 6, x1 = L.beltX1 + 2;
    rr(g, x0, 18, x1 - x0, 88, 14); g.fillStyle = '#4C4E73'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.save(); rr(g, x0, 18, x1 - x0, 88, 14); g.clip(); g.strokeStyle = rgba('#fff', 0.18); g.lineWidth = 6;
    const off = (RT.now * 40) % 30;
    for (let x = x0 - 30; x < x1 + 30; x += 30) { g.beginPath(); g.moveTo(x - off + 30, 18); g.lineTo(x - off, 106); g.stroke(); }
    g.restore();
    game.belt.forEach((b, i) => {
      const target = L.beltX0 + i * 76;
      let bx = HUD.beltX[b.uid];
      if (bx == null) bx = L.beltX1;
      bx = Math.max(target, bx - RT.dt * 260);
      HUD.beltX[b.uid] = bx;
      const isSel = sel && sel.type === 'belt' && sel.uid === b.uid;
      g.save(); g.translate(bx + 35, 61 + (isSel ? -9 : 0));
      if (isSel) glowAt(g, 0, 0, 70, '#FFE45C', 0.8);
      rr(g, -35, -42, 70, 94, 13); g.fillStyle = INK; g.fill();
      g.drawImage(cardSprite(b.id, frame).cv, -35, -47, 70, 94);
      g.save(); rr(g, -35, 19, 70, 28, 0); g.clip(); g.fillStyle = (CARD_FRAMES[frame] || CARD_FRAMES.classic).bot; g.fillRect(-35, 19, 70, 26); g.restore();
      txt(g, 'gratis', 0, 33, 15, '#4CB944', { lw: 0.3 });
      if (isSel) { rr(g, -37, -49, 74, 98, 15); g.lineWidth = 5; g.strokeStyle = '#FFD60A'; g.stroke(); }
      g.restore();
    });
  }
  // Schaufel
  {
    const b = L.shovel, isSel = sel && sel.type === 'shovel';
    rr(g, b.x, b.y, b.w, b.h, 18); g.fillStyle = '#8D5A2B'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    g.save(); rr(g, b.x, b.y, b.w, b.h, 18); g.clip(); g.fillStyle = rgba('#000', 0.18); g.fillRect(b.x, b.y, b.w, 10); g.restore();
    if (!isSel || inp.drag) {
      const hov = HUD.hover && HUD.hover.type === 'shovel';
      if (!isSel) dspr(g, shovelSprite(), b.x + b.w / 2, b.y + b.h - 4, 0.85, 0.85, hov ? Math.sin(RT.now * 10) * 0.1 : 0);
    } else { g.save(); g.globalAlpha = 0.35; dspr(g, shovelSprite(), b.x + b.w / 2, b.y + b.h - 4, 0.85, 0.85); g.restore(); }
    if (!IS_TOUCH) { ell(g, b.x + 12, b.y + 12, 11, 11); g.fillStyle = INK; g.fill(); txt(g, 'S', b.x + 12, b.y + 12, 14, '#fff', { shadow: false, lw: 0.1 }); }
  }
  // Einmal-Hilfen
  for (const it of L.items) {
    const used = game.itemsUsed[it.kind], isSel = sel && sel.type === 'item' && sel.kind === it.kind;
    const hov = HUD.hover && HUD.hover.type === 'item' && HUD.hover.kind === it.kind;
    g.save(); if (used) g.globalAlpha = 0.35;
    rr(g, it.x, it.y + 5, it.w, it.h, 20); g.fillStyle = INK; g.fill();
    rr(g, it.x, it.y - (isSel ? 6 : hov ? 3 : 0), it.w, it.h, 20); g.fillStyle = isSel ? '#FFE45C' : '#FFF6DF'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke();
    dspr(g, itemSprite(it.kind), it.x + it.w / 2, it.y + it.h / 2 - (isSel ? 6 : 0), 0.85, 0.85, isSel ? Math.sin(RT.now * 8) * 0.12 : 0);
    ell(g, it.x + it.w - 6, it.y + 6, 12, 12); g.fillStyle = used ? '#8E9AAF' : '#FF3B30'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    txt(g, used ? '✓' : String(game.items[it.kind]), it.x + it.w - 6, it.y + 6, 15, '#fff', { shadow: false, lw: 0.15 });
    if (!IS_TOUCH) txt(g, ITEM_INFO[it.kind].key, it.x + 10, it.y + it.h - 6, 14, '#fff', { lw: 0.3 });
    g.restore();
  }
  // Tempo & Pause
  const hp = HUD.hover && HUD.hover.type;
  hudButton(g, L.speed, S.speed > 1 ? '#FF9500' : '#00C7BE', (cx, cy) => {
    g.save(); g.translate(cx, cy);
    for (const ox of [-9, 7]) { g.beginPath(); g.moveTo(ox - 8, -12); g.lineTo(ox + 8, 0); g.lineTo(ox - 8, 12); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
    g.restore();
    txt(g, S.speed > 1 ? '×2' : '×1', cx + 18, cy + 20, 16, '#fff', { lw: 0.3 });
  }, hp === 'speed');
  hudButton(g, L.pause, '#1E90FF', (cx, cy) => {
    for (const ox of [-9, 9]) { rr(g, cx + ox - 5, cy - 14, 10, 28, 4); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); }
  }, hp === 'pause');
  drawWaveMeter(g, game);
  if (game.boss && !game.boss.dead) drawBossBar(g, game.boss);
  // Tooltip über Karte (Desktop)
  if (!IS_TOUCH && HUD.hover && (HUD.hover.type === 'card' || HUD.hover.type === 'belt') && !inp.drag) {
    const id = HUD.hover.type === 'card' ? game.cards[HUD.hover.i] && game.cards[HUD.hover.i].id : (game.belt.find(b => b.uid === HUD.hover.uid) || {}).id;
    if (id) {
      const card = HUD.hover.type === 'card' ? game.cards[HUD.hover.i] : null;
      const why = card ? (card.cd > 0 ? 'Lädt noch …' : game.sun < game.cardCost(id) ? 'Zu wenig Sonne' : '') : 'Gratis vom Band';
      const bx = HUD.hover.type === 'card' ? 136 + HUD.hover.i * 76 + 35 : (HUD.beltX[HUD.hover.uid] || 0) + 35;
      tooltip(g, bx, 128, PLANTS[id].name, why || PLANTS[id].role);
    }
  }
  // Drag-Geist und Schaufel-Cursor
  if (inp.drag && inp.dragId) {
    g.save(); g.globalAlpha = 0.85; dspr(g, plantSprite(inp.dragId, 'n'), inp.x, inp.y + 40, 0.9, 0.9, Math.sin(RT.now * 8) * 0.06); g.restore();
  } else if (sel && sel.type === 'shovel' && inp.over && !IS_TOUCH) {
    dspr(g, shovelSprite(), inp.x + 18, inp.y + 30, 0.8, 0.8, -0.3 + Math.sin(RT.now * 6) * 0.08);
  } else if (sel && sel.type === 'shovel' && inp.drag) {
    dspr(g, shovelSprite(), inp.x + 18, inp.y + 30, 0.8, 0.8, -0.3);
  }
  if (S.fps) txt(g, S.fps.toFixed(0) + ' fps · ' + S.ft.toFixed(1) + ' ms', VIEW.w - 120, 102, 14, '#fff', { lw: 0.3 });
}
function tooltip(g, x, y, title, sub) {
  g.font = `700 18px ${FONT}`; const w1 = g.measureText(title).width; g.font = `600 14px ${FONT}`; const w2 = g.measureText(sub || '').width;
  const w = Math.max(w1, w2) + 24;
  x = clamp(x, 10 + w / 2, VIEW.w - 10 - w / 2);
  rr(g, x - w / 2, y, w, sub ? 52 : 34, 12); g.fillStyle = '#FFF6DF'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 18px ${FONT}`; g.fillText(title, x, y + 17);
  if (sub) { g.font = `600 14px ${FONT}`; g.fillStyle = '#8A5A30'; g.fillText(sub, x, y + 38); }
}
function drawWaveMeter(g, game) {
  const w = 300, x = VIEW.w - w - 22, y = 678;
  const L = game.L;
  rr(g, x - 6, y - 6 + 4, w + 12, 38, 16); g.fillStyle = INK; g.fill();
  rr(g, x - 6, y - 6, w + 12, 38, 16); g.fillStyle = '#FFF6DF'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  if (L.endless) {
    txt(g, 'Welle ' + game.waveIdx + (SAVE && SAVE.tot.endlessBest ? '   ·   Rekord ' + SAVE.tot.endlessBest : ''), x + w / 2, y + 13, 20, '#FFD60A');
    return;
  }
  const wp = game.waveProgress();
  rr(g, x + 4, y + 4, w - 8, 18, 9); g.fillStyle = '#D9CFB6'; g.fill();
  const f = clamp(wp.p, 0, 1);
  if (f > 0) { rr(g, x + 4, y + 4, Math.max(18, (w - 8) * f), 18, 9); g.fillStyle = '#4CB944'; g.fill(); g.fillStyle = rgba('#fff', 0.35); g.fillRect(x + 10, y + 6, Math.max(0, (w - 20) * f), 4); }
  rr(g, x + 4, y + 4, w - 8, 18, 9); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  for (const fl of wp.flags) {
    const fx = x + 4 + (w - 8) * fl, up = f >= fl - 0.001;
    g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(fx, y + 22); g.lineTo(fx, y - 12 - (up ? 6 : 0)); g.stroke();
    g.beginPath(); g.moveTo(fx, y - 12 - (up ? 6 : 0)); g.lineTo(fx + 16, y - 6 - (up ? 6 : 0)); g.lineTo(fx, y - (up ? 6 : 0)); g.closePath(); g.fillStyle = up ? '#FF3B30' : '#B8A88A'; g.fill(); g.stroke();
  }
  // Kopf als Fortschrittsmarke
  const hx = x + 4 + (w - 8) * f;
  dspr(g, ePart('head', MATSCH, 'n', ''), hx, y + 30, 0.36, 0.36, Math.sin(RT.now * 4) * 0.1);
  const vn = { conveyor: 'Förderband', preset: 'Vorgabe', survival: 'Überleben', boss: 'Boss' }[L.variant];
  const label = (L.bonus ? 'Bonus · ' + L.name : 'Level ' + L.id + (vn ? ' · ' + vn : ''));
  txt(g, label, x + w / 2, y - 26, 17, '#fff', { lw: 0.3 });
}
function drawBossBar(g, e) {
  const w = 460, x = VIEW.w / 2 - w / 2 - 120, y = 676;
  const f = clamp(e.hp / e.maxHp, 0, 1);
  rr(g, x, y + 4, w, 32, 14); g.fillStyle = INK; g.fill();
  rr(g, x, y, w, 32, 14); g.fillStyle = '#5A2730'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke();
  const shown = HUD.bossShown == null ? f : HUD.bossShown;
  HUD.bossShown = lerp(shown, f, Math.min(1, RT.dt * 3));
  if (HUD.bossShown > f) { rr(g, x + 4, y + 4, (w - 8) * HUD.bossShown, 24, 10); g.fillStyle = '#FFD60A'; g.fill(); }
  if (f > 0) { rr(g, x + 4, y + 4, (w - 8) * f, 24, 10); g.fillStyle = '#FF3B30'; g.fill(); g.fillStyle = rgba('#fff', 0.35); g.fillRect(x + 10, y + 7, (w - 20) * f, 5); }
  for (const m of [0.66, 0.33]) { const mx = x + 4 + (w - 8) * m; g.lineWidth = 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(mx, y + 2); g.lineTo(mx, y + 30); g.stroke(); }
  const bs = bossSprite(e.id, 'n');
  g.save(); g.beginPath(); g.arc(x - 6, y + 16, 30, 0, TAU); g.fillStyle = '#FFF6DF'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.clip();
  g.drawImage(bs.cv, x - 6 - bs.ax * 0.2, y + 44 - bs.ay * 0.2, bs.w * 0.2, bs.h * 0.2); g.restore();
  txt(g, BOSSES[e.id].name, x + w / 2, y - 14, 18, '#fff', { lw: 0.3 });
}

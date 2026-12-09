// Eingabe: Touch/Maus (Tippen ODER Ziehen von Karte aufs Feld), Tastatur (1–0, Pfeile/WASD, Enter/Leertaste, S, P/Esc, F, T).
// Hinweis: S ist die Schaufel – darum geht es mit WASD per W/A/D und X (oder Pfeil runter) nach unten.
const INP = { x: 0, y: 0, over: false, down: false, sel: null, drag: false, dragId: null, start: null, pid: null, kb: false, cur: { r: 2, c: 2 }, lastMove: 0 };

function tileAt(x, y) {
  const c = Math.floor((x - VIEW.ox - GX) / CW), r = Math.floor((y - GY) / CH);
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
  return { r, c };
}
function selId(game) {
  const s = INP.sel;
  if (!s) return null;
  if (s.type === 'card') return game.cards[s.i] && game.cards[s.i].id;
  if (s.type === 'belt') { const b = game.belt.find(b => b.uid === s.uid); return b ? b.id : null; }
  return null;
}
function clearSel() { INP.sel = null; INP.drag = false; INP.dragId = null; }

// Tipp auf Karte / Band / Schaufel / Hilfe
function selectCard(game, i) {
  const card = game.cards[i];
  if (!card) return;
  if (INP.sel && INP.sel.type === 'card' && INP.sel.i === i) { clearSel(); sfx('click'); return; }
  const cost = game.cardCost(card.id);
  if (card.cd > 0 || game.sun < cost) {
    HUD.shake[i] = 0.3; if (game.sun < cost) HUD.sunErr = 0.5; sfx('error');
    return false;
  }
  INP.sel = { type: 'card', i }; sfx('pick');
  tutorialSignal('select', card.id);
  return true;
}
function trySunAt(game, x, y, r = 50) {
  let got = false;
  for (const s of game.suns) {
    if (s.state === 'fly' || s.state === 'gone') continue;
    const [X, Y] = sunScreen(s, 1);
    if (Math.hypot(X - x, Y - y) < r * (s.big ? 1.2 : 1)) { if (game.collectSun(s)) got = true; }
  }
  return got;
}
function collectAll(game) { let n = 0; for (const s of game.suns) if (s.state === 'rest' || s.state === 'fall' || s.state === 'pop') { if (game.collectSun(s)) n++; } return n; }

function actAtTile(game, t) {
  const s = INP.sel;
  if (!s || !t) return false;
  if (s.type === 'shovel') {
    const ok = game.shovel(t.r, t.c);
    if (!ok) { sfx('error'); }
    clearSel(); return ok;
  }
  if (s.type === 'item') {
    const ok = game.useItem(s.kind, t.r);
    if (ok) consumeItem(s.kind); else sfx('error');
    clearSel(); return ok;
  }
  const id = selId(game);
  if (!id) { clearSel(); return false; }
  const res = s.type === 'belt' ? game.plantFromBelt(s.uid, t.r, t.c) : game.plant(id, t.r, t.c);
  if (res.ok) { clearSel(); tutorialSignal('plant', id); return true; }
  if (res.why) { floatText(res.why, fieldX(t.c + 0.5), rowTop(t.r) + 30, '#FF6B5E', 22); sfx('error'); if (res.why === 'Zu wenig Sonne') HUD.sunErr = 0.5; }
  return false;
}
function useItemNow(game, kind) {
  if (game.itemsUsed[kind] || !(game.items[kind] > 0)) { sfx('error'); return; }
  if (kind === 'bomb') { INP.sel = INP.sel && INP.sel.type === 'item' ? null : { type: 'item', kind }; sfx('pick'); return; }
  if (game.useItem(kind)) consumeItem(kind); else { sfx('error'); toast(kind === 'mower' ? 'Alle Rasenflitzer sind noch da!' : 'Gerade nicht möglich'); }
}

function onDown(ev) {
  if (S.mode !== 'game' || !S.game || S.paused) return;
  audioInit();
  const p = toLogical(ev.clientX, ev.clientY);
  INP.x = p.x; INP.y = p.y; INP.down = true; INP.pid = ev.pointerId; INP.start = { x: p.x, y: p.y, t: performance.now() }; INP.kb = false;
  const game = S.game;
  if (game.state !== 'play') return;
  const h = hudHit(p.x, p.y, game);
  if (h) {
    if (h.type === 'card') { if (selectCard(game, h.i)) { INP.dragId = game.cards[h.i].id; INP.dragFrom = 'card'; } }
    else if (h.type === 'belt') { const b = game.belt.find(b => b.uid === h.uid); if (b) { if (INP.sel && INP.sel.uid === h.uid) clearSel(); else { INP.sel = { type: 'belt', uid: h.uid }; INP.dragId = b.id; INP.dragFrom = 'belt'; sfx('pick'); } } }
    else if (h.type === 'shovel') { if (INP.sel && INP.sel.type === 'shovel') clearSel(); else { INP.sel = { type: 'shovel' }; INP.dragFrom = 'shovel'; sfx('pick'); } }
    else if (h.type === 'item') useItemNow(game, h.kind);
    else if (h.type === 'pause') { sfx('click'); pauseGame(true); }
    else if (h.type === 'speed') { toggleSpeed(); }
    return;
  }
  if (trySunAt(game, p.x, p.y, IS_TOUCH ? 62 : 50)) { INP.sunSwipe = true; return; }
  const t = tileAt(p.x, p.y);
  if (t && INP.sel) { INP.tapTile = t; return; }   // wird beim Loslassen ausgeführt (damit Ziehen nicht doppelt zählt)
  if (!t && INP.sel) clearSel();
}
function onMove(ev) {
  const p = toLogical(ev.clientX, ev.clientY);
  INP.x = p.x; INP.y = p.y; INP.over = true;
  if (S.mode !== 'game' || !S.game) return;
  const game = S.game;
  if (!INP.down) { HUD.hover = hudHit(p.x, p.y, game); if (HUD.hover && HUD.hover.type === 'tray') HUD.hover = null; return; }
  if (INP.pid != null && ev.pointerId !== INP.pid) return;
  if (INP.start && !INP.drag && Math.hypot(p.x - INP.start.x, p.y - INP.start.y) > 14 && INP.sel && INP.dragFrom) { INP.drag = true; }
  if (INP.sunSwipe || (IS_TOUCH && !INP.sel)) trySunAt(game, p.x, p.y, IS_TOUCH ? 58 : 46);
}
function onUp(ev) {
  if (INP.pid != null && ev.pointerId !== INP.pid) return;
  const p = toLogical(ev.clientX, ev.clientY);
  INP.x = p.x; INP.y = p.y;
  const game = S.game;
  if (S.mode === 'game' && game && game.state === 'play' && !S.paused) {
    if (INP.drag) {
      const t = tileAt(p.x, p.y);
      if (t) actAtTile(game, t);
      else if (!hudHit(p.x, p.y, game)) clearSel();
      INP.drag = false;
    } else if (INP.tapTile) {
      const t = tileAt(p.x, p.y);
      if (t && t.r === INP.tapTile.r && t.c === INP.tapTile.c) actAtTile(game, t);
    }
  }
  INP.down = false; INP.pid = null; INP.tapTile = null; INP.sunSwipe = false; INP.dragFrom = null; INP.drag = false;
  if (!INP.sel) INP.dragId = null;
}
cv.addEventListener('pointerdown', ev => { ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (e) { /* */ } onDown(ev); });
cv.addEventListener('pointermove', onMove);
cv.addEventListener('pointerup', onUp);
cv.addEventListener('pointercancel', onUp);
cv.addEventListener('pointerleave', () => { INP.over = false; HUD.hover = null; });
window.addEventListener('pointerdown', () => audioInit(), { capture: true });

// Hover-Infos fürs Rendering (Feld unter Zeiger bzw. Tastatur-Cursor)
function hoverInfo(game) {
  const s = INP.sel;
  let t = null;
  if (INP.kb) t = INP.cur;
  else if ((INP.over || INP.drag) && !(IS_TOUCH && !INP.drag)) t = tileAt(INP.x, INP.y);
  if (!t) return null;
  if (!s) return INP.kb ? { r: t.r, c: t.c, ok: true } : null;
  if (s.type === 'item') return { r: t.r, c: t.c, mode: 'row' };
  if (s.type === 'shovel') { const cell = game.cells[t.r][t.c]; return { r: t.r, c: t.c, ok: !!(cell.main || cell.shield || cell.pad) }; }
  const id = selId(game);
  if (!id) return null;
  return { r: t.r, c: t.c, id, ok: game.canPlant(id, t.r, t.c, s.type === 'belt').ok };
}

// ---------- Tastatur ----------
window.addEventListener('keydown', ev => {
  audioInit();
  const k = ev.key, low = k.length === 1 ? k.toLowerCase() : k;
  if (ev.target && (ev.target.tagName === 'TEXTAREA' || ev.target.tagName === 'INPUT')) return;
  if (low === 'f') { fullscreen(); return; }
  if (S.mode !== 'game') { if (k === 'Escape' && UI.back) { UI.back(); ev.preventDefault(); } return; }
  const game = S.game;
  if (!game) return;
  if (k === 'Escape' || low === 'p') {
    if (S.paused) pauseGame(false);
    else if (INP.sel && k === 'Escape') clearSel();
    else pauseGame(true);
    ev.preventDefault(); return;
  }
  if (S.paused || game.state !== 'play') return;
  if (low === 't') { toggleSpeed(); return; }
  if (/^[0-9]$/.test(k)) { const i = k === '0' ? 9 : +k - 1; if (game.conveyor) { const b = game.belt[i]; if (b) { INP.sel = { type: 'belt', uid: b.uid }; sfx('pick'); } } else selectCard(game, i); INP.kb = true; return; }
  if (low === 's') { INP.sel = INP.sel && INP.sel.type === 'shovel' ? null : { type: 'shovel' }; sfx('pick'); INP.kb = true; return; }
  if (low === 'z' && game.items.frost > 0) { useItemNow(game, 'frost'); return; }
  if (low === 'b' && game.items.bomb > 0) { useItemNow(game, 'bomb'); return; }
  if (low === 'v' && game.items.mower > 0) { useItemNow(game, 'mower'); return; }
  if (low === 'c') { collectAll(game); return; }
  const mv = { ArrowUp: [-1, 0], w: [-1, 0], ArrowDown: [1, 0], x: [1, 0], ArrowLeft: [0, -1], a: [0, -1], ArrowRight: [0, 1], d: [0, 1] }[low];
  if (mv) {
    if (!INP.kb) { INP.kb = true; } else { INP.cur.r = clamp(INP.cur.r + mv[0], 0, ROWS - 1); INP.cur.c = clamp(INP.cur.c + mv[1], 0, COLS - 1); }
    if (!game.active[INP.cur.r]) { const rows = game.L.rows; INP.cur.r = rows.reduce((b, r) => Math.abs(r - INP.cur.r) < Math.abs(b - INP.cur.r) ? r : b, rows[0]); }
    trySunAt(game, fieldX(INP.cur.c + 0.5), rowTop(INP.cur.r) + CH * 0.6, 70);
    sfx('tick'); ev.preventDefault(); return;
  }
  if (k === 'Enter' || k === ' ') {
    ev.preventDefault();
    if (INP.sel) { INP.kb = true; actAtTile(game, INP.cur); }
    else if (!collectAll(game)) { INP.kb = true; }
  }
});

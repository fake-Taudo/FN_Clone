// Hauptschleife: requestAnimationFrame, Delta begrenzt, Logik in festen 60-Hz-Schritten, Darstellung interpoliert.
const S = {
  mode: 'boot', game: null, L: null, deck: null, speed: 1, paused: false, acc: 0, last: 0, ftAvg: 16.7, fps: 0, ft: 0, work: 0,
  demo: null, demoBot: null, demoEnd: 0, ending: null, endT: 0, endShown: false, tutHold: false, onEvent: null, preview: null, mapWorld: 1, introPending: null, pauseEl: null,
};

// ---------- Level-Ablauf ----------
function resetFx() {
  for (const p of FX.parts) FX.pool.push(p);
  FX.parts.length = 0; FX.corpses.length = 0; FX.texts.length = 0; FX.banners.length = 0; FX.rings.length = 0; FX.bolts.length = 0;
  FX.shakeA = FX.shakeT = FX.flashA = FX.hitstop = FX.slowmo = 0;
  RT.beams.length = 0; RT.flyItems.length = 0; RT.timestop = 0;
}
function startLevel(L, deck) {
  closeBubble();
  stopDemo();
  S.L = L; S.deck = (deck || []).slice();
  const g = new Game(L, {
    deck: L.variant === 'conveyor' ? [] : S.deck, upgrades: playerUpgrades(), bonusSun: SAVE.sunUp * 25,
    items: L.autoDeck ? {} : playerItems(), autoCollect: SETTINGS.autoCollect,
  });
  g.seenNow = {}; g.magnetCount = 0; g.frogBack = 0;
  S.game = g; S.mode = 'game'; S.paused = false; S.speed = 1; S.acc = 0; S.ending = null; S.endT = 0; S.endShown = false;
  S.tutHold = false; S.introPending = null; S.pauseEl = null; S.testBot = null;
  clearSel(); INP.kb = false; INP.cur = { r: L.rows[Math.floor(L.rows.length / 2)], c: 2 };
  HUD.beltX = {}; HUD.prevCd = {}; HUD.ready = {}; HUD.shake = {}; HUD.bossShown = null; HUD.hover = null;
  resetFx();
  bgKey = '';
  buildIngameUI();
  playMusic(L.endless ? 'roof' : WORLDS[L.world].key);
  musicIntensity(0.1);
  const vn = { conveyor: 'Förderband', preset: 'Vorgegebene Pflanzen', survival: 'Überleben – halte 5 Flaggen durch!', boss: 'Bosskampf' }[L.variant];
  banner(L.endless ? 'Dauerregen' : L.bonus ? L.name : 'Level ' + L.id, { sub: L.endless ? 'Wie lange hältst du durch?' : L.bonus ? L.desc : vn || L.name, dur: 2.4, size: 60, color: '#FFFFFF' });
  startTutorial(L);
}
function restartLevel() { startLevel(S.L, S.deck); }
function leaveLevel() { const w = S.L ? S.L.world : 1; S.game = null; closeBubble(); showMap(w); }
function pauseGame(on) {
  if (!S.game || S.ending) return;
  if (on === S.paused) return;
  S.paused = on;
  if (on) { S.pauseEl = showPause(); if (AUDIO.mus && AUDIO.ctx) AUDIO.mus.gain.setTargetAtTime(SETTINGS.musicOn ? SETTINGS.music * 0.15 : 0, AUDIO.ctx.currentTime, 0.1); }
  else { if (S.pauseEl) S.pauseEl.remove(); S.pauseEl = null; applyVolumes(); }
}
function toggleSpeed() { S.speed = S.speed > 1 ? 1 : 2; sfx('click'); }
function finishLevel() {
  const L = S.L, g = S.game;
  closeBubble();
  const out = applyResult(L, g);
  stopMusic();
  if (out.won && !L.endless) { sfx('win'); showWin(L, out); }
  else showLose(L, out);
}

// Spiel-Ereignisse, die Meta/Tutorial betreffen
S.onEvent = (ev, game) => {
  if (game !== S.game) return;
  switch (ev.type) {
    case 'spawn':
      game.seenNow[ev.e.id] = 1;
      if (S.introPending === ev.e.id) {
        const E = ENEMIES[ev.e.id]; S.introPending = null; SAVE.seenE[ev.e.id] = 1;
        brumm(`Achtung, neuer Gegner: <b>${esc(E.name)}</b>! ${esc(E.tip)}`, { auto: 9 });
      }
      break;
    case 'magnet': game.magnetCount++; break;
    case 'frogEnemy': game.frogBack++; break;
    case 'sunCollect': tutorialSignal('sun'); break;
    case 'win': {
      const at = game.lastKill;
      const X = at ? fieldX(at.x) : VIEW.w / 2, Y = at ? rowBase(at.row) - 60 : 360;
      burst('confetti', X, Y, 60, { speed: 600, life: 2.2, size: 7, g: 500, drag: 0.5, color: ['#FF3B30', '#FFD60A', '#FF9500', '#00C7BE', '#1E90FF', '#AF52DE'], top: true });
      banner('Geschafft!', { color: '#FFD60A', size: 80, dur: 2.2 });
      break;
    }
    case 'lose': banner('Die Matschlinge sind im Haus!', { color: '#FF3B30', size: 50, dur: 2.4 }); break;
  }
};

function updateGame(dt) {
  const g = S.game;
  if (S.paused) return;
  let sdt = dt * S.speed;
  if (FX.hitstop > 0) { FX.hitstop -= dt; sdt *= 0.15; }
  if (FX.slowmo > 0) { FX.slowmo -= dt; sdt *= 0.35; }
  g.keepSuns = !!UI.tutorial;
  if (S.tutHold && g.waveIdx === 0) g.nextWaveT = Math.max(g.nextWaveT, g.t + 14);
  if (g.state === 'play' || g.state === 'winning') {
    S.acc += sdt;
    let n = 0;
    while (S.acc >= STEP && n < 12) { if (S.testBot) S.testBot.update(STEP); g.step(STEP); processEvents(g); S.acc -= STEP; n++; }
    if (n >= 12) S.acc = 0;
  } else processEvents(g);
  tutorialUpdate(dt);
  // Musik passt sich der Lage an
  if (Math.random() < 0.1) {
    const wp = g.L.endless ? Math.min(1, g.waveIdx / 20) : g.waveProgress().p;
    musicIntensity(0.12 + Math.min(0.55, g.enemies.length * 0.035) + wp * 0.3);
  }
  if (!S.ending && (g.state === 'won' || g.state === 'lost')) { S.ending = g.state; S.endT = 0; clearSel(); }
  if (S.ending) { S.endT += dt; if (!S.endShown && S.endT > (S.ending === 'won' ? 2.3 : 2.6)) { S.endShown = true; finishLevel(); } }
}

// ---------- Titel-Demo: ein Bot spielt im Hintergrund ----------
function startDemo() {
  if (S.demo && S.demo.state === 'play') return;
  const worlds = [1, 2, 3, 4, 5, 6, 7].filter(w => worldUnlocked(w));
  const w = worlds[Math.floor(Math.random() * worlds.length)];
  const nums = [3, 4, 6, 7, 9].filter(n => !WORLD_VARIANTS[w][n]);
  const L = LEVEL_BY_ID[w + '-' + nums[Math.floor(Math.random() * nums.length)]];
  const seed = (Math.random() * 1e9) >>> 0;
  const up = {}; for (const id of PLANT_IDS) up[id] = 2;
  const g = new Game(L, { seed, deck: botChooseDeck(L, ownedBefore(L), 8), upgrades: up, autoCollect: true, diff: 0.75 });
  const bot = new Bot(g, makeRng(seed ^ 77), 1.4);
  RT.demo = true;
  for (let i = 0; i < 60 * 30 && g.state === 'play'; i++) { bot.update(STEP); g.step(STEP); }
  g.events.length = 0;
  for (const p of g.plants) p._r = { born: -10, ph: 0, blink: Math.random() * 3, bl: 0, seed: Math.random() * 100, squash: 0 };
  S.demo = g; S.demoBot = bot; S.demoEnd = 0;
  bgKey = '';
}
function stopDemo() { S.demo = null; S.demoBot = null; RT.demo = false; }
function updateDemo(dt) {
  const g = S.demo;
  if (!g) return;
  RT.demo = true;
  S.acc += dt;
  let n = 0;
  while (S.acc >= STEP && n < 6) { S.demoBot.update(STEP); g.step(STEP); processEvents(g); S.acc -= STEP; n++; }
  if (n >= 6) S.acc = 0;
  if (g.state !== 'play') { S.demoEnd += dt; if (S.demoEnd > 2.5) { S.demo = null; resetFx(); startDemo(); } }
}

// ---------- Hintergründe für Menüs ----------
let mapCanvas = null, mapKey = '';
function mapBackground(w) {
  const W = WORLDS[w], T = THEMES[W.key];
  const key = w + ':' + VIEW.w + ':' + VIEW.px;
  if (mapCanvas && mapKey === key) return mapCanvas;
  mapKey = key;
  mapCanvas = mapCanvas || document.createElement('canvas');
  mapCanvas.width = cv.width; mapCanvas.height = cv.height;
  const g = mapCanvas.getContext('2d');
  g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0); g.lineJoin = 'round'; g.lineCap = 'round';
  const gr = g.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, T.sky[0]); gr.addColorStop(1, T.sky[1]);
  g.fillStyle = gr; g.fillRect(0, 0, VIEW.w, 720);
  const rng = makeRng(w * 999);
  if (T.dark) for (let i = 0; i < 50; i++) dot(g, rng() * VIEW.w, rng() * 180, rng() * 1.6 + 0.5, rgba('#fff', 0.6));
  const hill = (y, col, amp, seed) => { const r2 = makeRng(seed); g.beginPath(); g.moveTo(0, 720); g.lineTo(0, y); for (let x = 0; x <= VIEW.w + 80; x += 90) g.quadraticCurveTo(x + 45, y - amp * (0.5 + r2()), x + 90, y + r2() * 12); g.lineTo(VIEW.w, 720); g.closePath(); g.fillStyle = col; g.fill(); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); };
  hill(190, T.hill, 40, w * 3 + 1); hill(208, T.hill2, 26, w * 3 + 2);
  // Grundfläche
  const ox = VIEW.ox;
  block(g, -20, 200, VIEW.w + 40, 540, 0, T.g1, T.g2, { r: 0, noLine: true });
  g.save(); g.beginPath(); g.rect(0, 200, VIEW.w, 520); g.clip();
  for (let i = 0; i < 90; i++) { const x = rng() * VIEW.w, y = 210 + rng() * 500; ell(g, x, y, 30 + rng() * 60, 10 + rng() * 20); g.fillStyle = rgba(T.g2, 0.6); g.fill(); }
  g.restore();
  g.beginPath(); g.moveTo(0, 200); g.lineTo(VIEW.w, 200); g.lineWidth = LW; g.strokeStyle = INK; g.stroke();
  // Weg zwischen den Leveln
  const pts = MAP_POS.map(([x, y]) => [ox + x, y]);
  const path = (list, dash) => {
    g.beginPath(); g.moveTo(list[0][0], list[0][1]);
    for (let i = 1; i < list.length; i++) { const [x0, y0] = list[i - 1], [x1, y1] = list[i]; g.quadraticCurveTo(x0 + (x1 - x0) * 0.5, Math.min(y0, y1) - 30, x1, y1); }
    g.lineWidth = 34; g.strokeStyle = INK; g.stroke(); g.lineWidth = 26; g.strokeStyle = T.soil; g.stroke();
    g.setLineDash(dash); g.lineWidth = 6; g.strokeStyle = rgba('#FFFFFF', 0.7); g.stroke(); g.setLineDash([]);
  };
  path(pts, [2, 16]);
  path([pts[9], ...MAP_BONUS.map(([x, y]) => [ox + x, y])], [10, 12]);
  // Deko
  const deco = W.key;
  for (let i = 0; i < 26; i++) {
    const x = ox + rng() * 1280, y = 230 + rng() * 460;
    if (pts.some(([px, py]) => Math.hypot(px - x, py - y) < 90)) continue;
    if (x < 460 && y > 540) continue;
    g.save(); g.translate(x, y);
    if (deco === 'garden' || deco === 'pond') { tuft(g, 0, 0, T.tuft, 1.3); dot(g, 8, -14, 6, ['#FF3B30', '#FFD60A', '#AF52DE', '#FF8FC8'][i % 4]); }
    else if (deco === 'night') { shaded(g, c => { c.beginPath(); c.ellipse(0, -16, 14, 10, 0, Math.PI, 0); c.closePath(); }, '#C77DEB', { s: 2, l: 2 }); shaded(g, c => rr(c, -4, -16, 8, 16, 3), '#F0E6FF', { s: 1, l: 1, lw: 2.5 }); }
    else if (deco === 'roof') { shaded(g, c => rr(c, -20, -16, 40, 18, 5), '#B0452A', { s: 2, l: 2 }); }
    else if (deco === 'frost') { shaded(g, ROUND(12), '#FFFFFF', { s: 2, l: 2 }); shaded(g, c => ell(c, 0, -18, 8, 8), '#FFFFFF', { s: 2, l: 2 }); }
    else if (deco === 'desert') { shaded(g, c => rr(c, -6, -34, 12, 34, 6), '#5BBE4A', { s: 2, l: 2 }); }
    else { shaded(g, c => { c.beginPath(); c.ellipse(0, -8, 20, 12, 0, 0, TAU); }, '#5A4646', { s: 3, l: 3 }); }
    g.restore();
  }
  if (W.key === 'pond') { shaded(g, c => { c.beginPath(); c.ellipse(ox + 260, 640, 170, 50, 0, 0, TAU); }, '#2FC6DA', { s: 4, l: 4 }); }
  if (W.key === 'volcano') { glowAt(g, ox + 1180, 150, 90, '#FF6A1A', 0.8); }
  return mapCanvas;
}
function renderMenuScene(g, w) {
  g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0);
  g.drawImage(mapBackground(w), 0, 0, VIEW.w, VIEW.h);
  // ziehende Wolken
  const T = THEMES[WORLDS[w].key];
  if (!T.dark) for (let i = 0; i < 3; i++) { const x = ((RT.now * (10 + i * 6) + i * 520) % (VIEW.w + 300)) - 200; cloudShape(g, x, 40 + i * 38, 0.6 + i * 0.15, '#FFFFFF'); }
}

// ---------- Hauptschleife ----------
function frame(now) {
  requestAnimationFrame(frame);
  const t = now / 1000;
  let dt = S.last ? t - S.last : 1 / 60;
  S.last = t;
  if (dt <= 0) return;
  S.ftAvg = lerp(S.ftAvg, dt * 1000, 0.05);
  S.fps = SETTINGS.fps ? 1000 / S.ftAvg : 0;
  dt = Math.min(dt, 0.1);
  const w0 = performance.now();
  const frozen = S.mode === 'game' && S.paused;
  RT.dt = frozen ? 0 : dt; if (!frozen) RT.now += dt;
  RT.demo = S.mode === 'title';
  const g = ctx;
  try {
    if (S.mode === 'game' && S.game) {
      updateGame(dt);
      if (!frozen) updateFx(dt);
      const hov = S.game.state === 'play' && !S.paused ? hoverInfo(S.game) : null;
      renderGame(g, S.game, clamp(S.acc / STEP, 0, 1), { hover: hov });
      drawHud(g, S.game, INP);
      drawBanners(g);
    } else if (S.mode === 'title') {
      if (!S.demo) startDemo();
      updateDemo(dt); updateFx(dt);
      renderGame(g, S.demo, clamp(S.acc / STEP, 0, 1), {});
      const gr = g.createLinearGradient(0, 0, 0, VIEW.h); gr.addColorStop(0, 'rgba(43,45,66,0.15)'); gr.addColorStop(0.5, 'rgba(43,45,66,0.35)'); gr.addColorStop(1, 'rgba(43,45,66,0.5)');
      g.fillStyle = gr; g.fillRect(0, 0, VIEW.w, VIEW.h);
    } else if (S.mode === 'seeds' && S.preview) {
      g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0);
      g.drawImage(buildBackground(S.preview), 0, 0, VIEW.w, VIEW.h);
      g.fillStyle = 'rgba(43,45,66,0.35)'; g.fillRect(0, 0, VIEW.w, VIEW.h);
    } else if (S.mode === 'map') {
      renderMenuScene(g, S.mapWorld);
    } else {
      renderMenuScene(g, SAVE ? (SAVE.map || 1) : 1);
      g.fillStyle = 'rgba(43,45,66,0.25)'; g.fillRect(0, 0, VIEW.w, VIEW.h);
    }
    if (FX.flashA > 0) { g.setTransform(VIEW.px, 0, 0, VIEW.px, 0, 0); g.globalAlpha = FX.flashA * 0.6; g.fillStyle = FX.flashCol; g.fillRect(0, 0, VIEW.w, VIEW.h); g.globalAlpha = 1; }
    drawBrumm();
  } catch (err) {
    if (!frame.errShown) { frame.errShown = true; console.error(err); }
  }
  S.work = lerp(S.work, performance.now() - w0, 0.05);
  S.ft = S.work;
}

// ---------- Simulator (?sim=1) ----------
function runSimPage(params) {
  S.mode = 'sim';
  const n = +params.get('n') || 20;
  const wf = params.get('w');
  const list = LEVELS.filter(L => !wf || String(L.world) === wf);
  const out = el(`<div class="simout panel scroll">Bot-Simulator: ${n} Läufe je Level …\n\n</div>`);
  setUI(out);
  const lines = ['Level   Ziel   Bot    Abw.   Ø Zeit  Rasenflitzer  Status'];
  let i = 0;
  const step = () => {
    if (i >= list.length) { lines.push('\nFertig.'); out.textContent = lines.join('\n'); window.SIM_DONE = true; return; }
    const L = list[i++];
    const r = simulateBatch(L, n);
    const tgt = targetWinRate(L);
    const dev = r.win - tgt;
    lines.push(`${L.id.padEnd(7)} ${(tgt * 100).toFixed(0).padStart(4)} % ${(r.win * 100).toFixed(0).padStart(4)} % ${(dev >= 0 ? '+' : '') + (dev * 100).toFixed(0).padStart(3)} %  ${r.avgT.toFixed(0).padStart(5)} s  ${r.mowers.toFixed(2).padStart(6)}        ${Math.abs(dev) > 0.15 ? 'AUSREISSER' : 'ok'}`);
    out.textContent = lines.join('\n');
    setTimeout(step, 0);
  };
  setTimeout(step, 50);
}

// ---------- Start ----------
function boot() {
  loadSave();
  layout();
  const params = new URLSearchParams(location.search);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { SPR.clear(); bgKey = ''; mapKey = ''; for (const k in _iconUrls) delete _iconUrls[k]; });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.mode === 'game' && S.game && S.game.state === 'play' && !S.ending) pauseGame(true); });
  window.GW = {
    S, INP, LEVEL_BY_ID, LEVELS, PLANTS, PLANT_IDS, ENEMY_IDS, BOSS_IDS, WORLDS, VIEW, FX, startLevel, showMap, showTitle, showSeeds, showShop, showAlmanac, showAchievements, showSettings, showHelp, showPause, pauseGame, openLevel, get save() { return SAVE; },
    botPlay(skill = 1.2) { S.testBot = new Bot(S.game, makeRng(7), skill); S.game.autoCollect = true; },
    unlockAll() { for (const L of LEVELS) { SAVE.done[L.id] = 1; SAVE.stars[L.id] = 3; } SAVE.owned = PLANT_IDS.slice(); for (const id of ENEMY_IDS) SAVE.seenE[id] = 1; for (const id of BOSS_IDS) SAVE.seenB[id] = 1; SAVE.taler = 99999; persist(); },
  };
  requestAnimationFrame(frame);
  if (params.get('sim')) { runSimPage(params); return; }
  showTitle();
}
boot();

// DOM-Oberflächen über dem Canvas (skalieren mit der Bühne): Menüs, Dialoge, Tutorial-Blasen, Toasts.
const UI = { back: null, tutorial: null, gnomeCv: null, bubbleEl: null };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function setUI(node) { uiRoot.innerHTML = ''; if (node) uiRoot.appendChild(node); UI.bubbleEl = null; UI.gnomeCv = null; return node; }
function on(root, sel, ev, fn) { root.querySelectorAll(sel).forEach(n => n.addEventListener(ev, e => { e.stopPropagation(); fn(n, e); })); }
function wipe(fn) {
  wipeEl.className = 'in';
  setTimeout(() => { try { fn(); } finally { requestAnimationFrame(() => { wipeEl.className = 'out'; }); } }, 380);
}
// kleine Strich-Icons (SVG) im Cartoon-Stil
const ICON = {
  gear: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M15 3l2.6 3.4 4.2-1 .6 4.3 3.9 1.9-1.9 3.9 1.9 3.9-3.9 1.9-.6 4.3-4.2-1L15 27l-2.6-3.4-4.2 1-.6-4.3-3.9-1.9L5.6 15l-1.9-3.9 3.9-1.9.6-4.3 4.2 1z" fill="#fff" stroke="#2B2D42" stroke-width="2.6" stroke-linejoin="round"/><circle cx="15" cy="15" r="4.2" fill="#2B2D42"/></svg>',
  help: '<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="12" fill="#fff" stroke="#2B2D42" stroke-width="2.6"/><path d="M11 12a4 4 0 1 1 6 3.4c-1.4.8-2 1.6-2 3" fill="none" stroke="#2B2D42" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="22.5" r="1.9" fill="#2B2D42"/></svg>',
  full: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M4 11V4h7M19 4h7v7M26 19v7h-7M11 26H4v-7" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 11V4h7M19 4h7v7M26 19v7h-7M11 26H4v-7" fill="none" stroke="#2B2D42" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  back: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M18 5L8 15l10 10" fill="none" stroke="#2B2D42" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 5L8 15l10 10" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  sound: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M4 11h5l7-6v20l-7-6H4z" fill="#fff" stroke="#2B2D42" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 10q4 5 0 10M23 7q7 8 0 16" fill="none" stroke="#2B2D42" stroke-width="2.6" stroke-linecap="round"/></svg>',
  mute: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M4 11h5l7-6v20l-7-6H4z" fill="#fff" stroke="#2B2D42" stroke-width="2.6" stroke-linejoin="round"/><path d="M20 11l7 8M27 11l-7 8" stroke="#2B2D42" stroke-width="3" stroke-linecap="round"/></svg>',
  play: '<svg width="34" height="34" viewBox="0 0 30 30"><path d="M8 4l18 11L8 26z" fill="#fff" stroke="#2B2D42" stroke-width="2.8" stroke-linejoin="round"/></svg>',
  lock: '<svg width="30" height="34" viewBox="0 0 30 34"><rect x="4" y="14" width="22" height="17" rx="4" fill="#FFD60A" stroke="#2B2D42" stroke-width="2.6"/><path d="M9 14V10a6 6 0 0 1 12 0v4" fill="none" stroke="#2B2D42" stroke-width="3"/></svg>',
  trophy: '<svg width="30" height="30" viewBox="0 0 30 30"><path d="M9 4h12v6a6 6 0 0 1-12 0zM9 7H4q0 6 6 6M21 7h5q0 6-6 6M15 16v5M10 26h10l-1-5h-8z" fill="#FFD60A" stroke="#2B2D42" stroke-width="2.4" stroke-linejoin="round"/></svg>',
};

// ---------- Bilder für Menüs ----------
function fakeEnemy(id) {
  const d = ENEMIES[id];
  return { id, def: d, hp: d.hp, maxHp: d.hp, hat: d.hat ? { kind: d.hat.kind, hp: 1, max: 1, metal: d.hat.metal } : null, shield: d.shield ? { kind: d.shield.kind, hp: 1, max: 1 } : null,
    state: 'walk', flying: !!d.flying, pole: !!d.pole, frogT: 0, freezeT: 0, cryT: 0, stunT: 0, bindT: 0, stopT: 0, angry: false, slowF: 1, smash: 0, moving: false };
}
function enemyIcon(id, size = 96) {
  return iconUrl('ei:' + id + ':' + size, size, (g, s) => {
    const d = ENEMIES[id];
    g.translate(s * 0.5, s * (d.flying ? 1.0 : 0.94));
    const k = (d.vehicle ? 0.5 : d.giant ? 0.6 : d.flying ? 0.5 : (ENEMY_LOOK[id] || {}).scale ? 0.75 : 0.62) * s / 96;
    g.scale(k, k);
    if (d.flying) g.translate(0, -30);
    drawEnemyFigure(g, fakeEnemy(id), { ph: 0, walk: 0, lean: 0, bl: 0, seed: 0 }, null);
  });
}
function plantBig(id, size = 190) {
  return iconUrl('pb:' + id + ':' + size, size, (g, s) => {
    g.translate(s / 2, s * 0.9); const k = s / 150; g.scale(k, k);
    if (id === 'wirbelwind') { g.save(); g.translate(0, -62); PLANT_ART.wirbelwind_blades(g); g.restore(); }
    PLANT_ART[id](g, 'n');
  });
}
function bossBig(id, size = 190) { return iconUrl('bb:' + id + ':' + size, size, (g, s) => { g.translate(s / 2, s * 0.97); const k = s / 330; g.scale(k, k); BOSS_ART[id](g, 'n'); }); }
function mowerIcon(val) { return iconUrl('mw:' + val, 64, (g, s) => { g.translate(s / 2, s * 0.82); g.scale(0.55, 0.55); const sp = mowerSprite('land', val); g.drawImage(sp.cv, -sp.ax, -sp.ay, sp.w, sp.h); }); }
function frameIcon(val) { return iconUrl('fr:' + val, 64, (g, s) => { g.translate(s / 2 - 23, 2); g.scale(0.65, 0.65); const sp = cardSprite('strahlblume', val); g.drawImage(sp.cv, 0, 0, 70, 94); }); }

// ---------- Kleinteile ----------
function toast(msg) {
  const t = el(`<div class="toast panel">${msg}</div>`);
  uiRoot.appendChild(t); setTimeout(() => t.remove(), 2700);
}
function showAchievement(a) {
  const t = el(`<div class="ach panel"><div class="medal">★</div><div>${esc(a.name)}<small>${esc(a.desc)}</small></div></div>`);
  uiRoot.appendChild(t); sfx('unlock'); setTimeout(() => t.remove(), 3700);
}
function chips() {
  return `<span class="chip"><i class="star"></i>${totalStars()}</span><span class="chip"><i class="coin"></i><span class="taler">${fmtInt(SAVE.taler)}</span></span>`;
}
function topbar(title, backFn) {
  const n = el(`<div class="topbar"><button class="btn sm icon b" data-back aria-label="Zurück">${ICON.back}</button><h2 class="ol">${title}</h2>${chips()}</div>`);
  on(n, '[data-back]', 'click', () => { sfx('click'); backFn(); });
  UI.back = () => { sfx('click'); backFn(); };
  return n;
}
function confirmDlg(title, text, yes, no = 'Abbrechen', fnYes, col = 'r') {
  const d = el(`<div><div class="dim"></div><div class="dlg panel pop"><h2 class="ol">${title}</h2><p>${text}</p><div class="btns"><button class="btn sm w" data-n>${no}</button><button class="btn sm ${col === 'r' ? '' : col}" data-y>${yes}</button></div></div></div>`);
  uiRoot.appendChild(d);
  on(d, '[data-n]', 'click', () => { sfx('click'); d.remove(); });
  on(d, '[data-y]', 'click', () => { sfx('click'); d.remove(); fnYes(); });
}

// ---------- Titel ----------
function showTitle() {
  S.mode = 'title'; UI.back = null;
  playMusic('menu');
  const word = 'Gartenwächter';
  const letters = [...word].map((ch, i) => `<span style="animation-delay:${(i * 0.08).toFixed(2)}s">${ch}</span>`).join('');
  const n = el(`<div class="title fadein">
    <div class="logo"><h1>${letters}</h1><div class="sub">Verteidige deinen Garten gegen die Matschlinge!</div></div>
    <div class="menu">
      <button class="btn y big" data-play>${ICON.play} Spielen</button>
      <div class="row"><button class="btn t sm" data-alm>Almanach</button><button class="btn o sm" data-shop>Laden</button><button class="btn l sm" data-ach>${ICON.trophy} Erfolge</button></div>
    </div>
    <div class="cornerl">${chips()}</div>
    <div class="corner">
      <button class="btn sm icon w" data-snd aria-label="Ton">${SETTINGS.musicOn || SETTINGS.sfxOn ? ICON.sound : ICON.mute}</button>
      <button class="btn sm icon b" data-set aria-label="Einstellungen">${ICON.gear}</button>
      <button class="btn sm icon g" data-help aria-label="Hilfe">${ICON.help}</button>
      ${canFullscreen ? `<button class="btn sm icon o" data-full aria-label="Vollbild">${ICON.full}</button>` : ''}
    </div>
    ${SAVE_OK ? '' : '<div class="note">Hinweis: Dein Browser erlaubt kein Speichern – nutze „Exportieren“ in den Einstellungen.</div>'}
  </div>`);
  setUI(n);
  on(n, '[data-play]', 'click', () => { sfx('pick'); wipe(() => showMap(SAVE.map || currentWorld())); });
  on(n, '[data-alm]', 'click', () => { sfx('click'); wipe(() => showAlmanac('plants')); });
  on(n, '[data-shop]', 'click', () => { sfx('click'); wipe(() => showShop('plants')); });
  on(n, '[data-ach]', 'click', () => { sfx('click'); wipe(() => showAchievements()); });
  on(n, '[data-set]', 'click', () => { sfx('click'); wipe(() => showSettings(showTitle)); });
  on(n, '[data-help]', 'click', () => { sfx('click'); wipe(() => showHelp(showTitle)); });
  on(n, '[data-full]', 'click', () => { sfx('click'); fullscreen(); });
  on(n, '[data-snd]', 'click', b => { const onNow = !(SETTINGS.musicOn || SETTINGS.sfxOn); SETTINGS.musicOn = SETTINGS.sfxOn = onNow; applyVolumes(); persist(); b.innerHTML = onNow ? ICON.sound : ICON.mute; sfx('click'); });
  startDemo();
}

// ---------- Weltkarte ----------
const MAP_POS = [[150, 250], [290, 330], [430, 258], [570, 338], [710, 262], [850, 342], [990, 268], [1120, 352], [1050, 468], [860, 480]];
const MAP_BONUS = [[650, 488], [500, 520]];
function showMap(w) {
  w = clamp(w, 1, 7);
  if (!worldUnlocked(w)) w = currentWorld();
  SAVE.map = w; persist();
  S.mode = 'map'; S.mapWorld = w;
  playMusic('map');
  const W = WORLDS[w];
  const n = el(`<div class="map fadein"></div>`);
  n.appendChild(topbar(esc(W.name), () => wipe(showTitle)));
  const tabs = el(`<div class="worlds"></div>`);
  for (let i = 1; i <= 7; i++) {
    const ok = worldUnlocked(i);
    const b = el(`<button class="wtab ${i === w ? 'on' : ''} ${ok ? '' : 'lock'}">${ok ? i + ' · ' + esc(WORLDS[i].name) : '🔒 ' + i}</button>`);
    b.addEventListener('click', () => { if (!ok) { sfx('error'); toast(isDone((i - 1) + '-10') ? `Welt ${i}: ${starsForWorld(i)} Sterne nötig (du hast ${totalStars()})` : `Besiege zuerst den Boss von Welt ${i - 1}`); return; } sfx('click'); showMap(i); });
    tabs.appendChild(b);
  }
  n.appendChild(tabs);
  const nodes = el(`<div class="nodes"></div>`);
  const info = el(`<div class="info panel"></div>`);
  let selected = null;
  const pick = (L, nodeEl) => {
    nodes.querySelectorAll('.node').forEach(x => x.style.outline = '');
    if (nodeEl) nodeEl.style.outline = '6px solid #FFD60A';
    selected = L;
    const unl = levelUnlocked(L);
    const intro = L.intro ? ENEMIES[L.intro] : null;
    const vn = VARIANT_NAMES[L.variant] || 'Normal';
    let rew = '';
    if (L.reward && L.reward.plant && !SAVE.owned.includes(L.reward.plant)) rew = `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><img src="${plantIcon(L.reward.plant)}" width="44" height="44" alt=""> Belohnung: <b style="display:inline;font-size:18px">${esc(PLANTS[L.reward.plant].name)}</b></div>`;
    else if (L.reward && L.reward.cosmetic && !isDone(L.id)) rew = `<div style="margin-top:6px">Belohnung: Kosmetik-Überraschung</div>`;
    info.innerHTML = `<b>${esc(L.name)}</b>${L.bonus ? 'Bonus-Level' : 'Level ' + L.id} · ${vn}${L.desc ? '<br>' + esc(L.desc) : ''}
      ${intro && unl ? `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><img src="${enemyIcon(L.intro, 56)}" width="48" height="48" alt=""> Neu: <b style="display:inline;font-size:18px">${esc(intro.name)}</b></div>` : ''}
      ${L.boss && unl ? `<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><img src="${bossIcon(L.boss)}" width="52" height="52" alt=""> Boss: <b style="display:inline;font-size:18px">${esc(BOSSES[L.boss].name)}</b></div>` : ''}
      ${rew}
      ${unl ? `<div style="margin-top:10px"><button class="btn g sm" data-go>${ICON.play} Los!</button></div>` : `<div style="margin-top:8px;display:flex;gap:8px;align-items:center">${ICON.lock} ${esc(lockReason(L))}</div>`}`;
    on(info, '[data-go]', 'click', () => { sfx('pick'); openLevel(L); });
  };
  const addNode = (L, x, y, cls, label) => {
    const unl = levelUnlocked(L), done = isDone(L.id);
    const next = unl && !done;
    const st = starsOf(L.id);
    const tag = { conveyor: 'Band', preset: 'Vorgabe', survival: 'Überleben' }[L.variant];
    const node = el(`<button class="node ${cls} ${unl ? '' : 'lock'} ${done ? 'done' : ''} ${next ? 'next' : ''}" style="left:${VIEW.ox + x}px;top:${y}px;animation-delay:${(Math.random() * 0.25).toFixed(2)}s">
      ${unl ? label : `<span class="lockico">${ICON.lock}</span>`}
      ${tag && unl ? `<span class="tag">${tag}</span>` : ''}
      ${unl || done ? `<span class="stars">${[0, 1, 2].map(i => `<i class="${i < st ? 'on' : ''}"></i>`).join('')}</span>` : ''}
    </button>`);
    node.addEventListener('click', () => { sfx(unl ? 'click' : 'error'); if (selected === L && unl) openLevel(L); else pick(L, node); });
    nodes.appendChild(node);
    if (next && !selected) pick(L, node);
    return node;
  };
  for (let i = 1; i <= 10; i++) {
    const L = LEVEL_BY_ID[w + '-' + i];
    const [x, y] = MAP_POS[i - 1];
    addNode(L, x, y, i === 10 ? 'boss' : '', i === 10 ? `<img src="${bossIcon(L.boss)}" width="84" height="84" alt="" style="pointer-events:none">` : String(i));
  }
  BONUS_LEVELS.filter(L => L.world === w).forEach((L, k) => { const [x, y] = MAP_BONUS[k]; addNode(L, x, y, 'bonus', 'B' + L.bonus); });
  if (!selected) pick(LEVEL_BY_ID[w + '-10'], null);
  n.appendChild(nodes); n.appendChild(info);
  if (levelUnlocked(ENDLESS)) {
    const eb = el(`<div class="endless"><button class="btn l">Dauerregen${SAVE.tot.endlessBest ? ` <small style="font-size:16px">(Rekord ${SAVE.tot.endlessBest})</small>` : ''}</button></div>`);
    on(eb, 'button', 'click', () => { sfx('pick'); openLevel(ENDLESS); });
    n.appendChild(eb);
  }
  setUI(n);
  UI.back = () => { sfx('click'); wipe(showTitle); };
  S.mapScene = null;
}
function openLevel(L) {
  if (L.autoDeck) {
    const deck = SAVE.owned.filter(id => id !== 'seerose' || WORLDS[L.world].water).slice(0, SAVE.slots);
    wipe(() => startLevel(L, deck));
    return;
  }
  wipe(() => showSeeds(L));
}

// ---------- Samenauswahl ----------
function showSeeds(L) {
  S.mode = 'seeds'; S.seedL = L;
  S.preview = new Game(L, { sim: true, seed: 1, deck: [] });
  const W = WORLDS[L.world];
  const fixed = L.deck ? L.deck.slice() : null;
  const conveyor = L.variant === 'conveyor';
  const maxC = (L.rules && L.rules.maxCost) || 0;
  const allowed = id => SAVE.owned.includes(id) && (!maxC || PLANTS[id].cost <= maxC);
  let chosen = fixed ? fixed : conveyor ? [] : (SAVE.lastDeck || []).filter(allowed).slice(0, SAVE.slots);
  if (!fixed && !conveyor && !chosen.length) chosen = botChooseDeck(L, SAVE.owned.filter(allowed), SAVE.slots);
  const n = el(`<div class="seeds fadein">
    <div class="chosen panel"></div>
    <div class="book panel"><h3><span>${fixed ? 'Vorgegebene Pflanzen' : conveyor ? 'Förderband-Level' : 'Wähle deine Pflanzen'}</span><span style="display:flex;gap:8px">${fixed || conveyor ? '' : '<button class="btn sm t" data-auto>Vorschlag</button><button class="btn sm w" data-clear>Leeren</button>'}</span></h3><div class="grid scroll"></div></div>
    <div class="enemies panel"><b>Matschlinge in diesem Level</b></div>
    <div class="tipbox panel"></div>
    <div class="back"><button class="btn sm b">${ICON.back} Karte</button></div>
    <div class="go"><button class="btn g">${ICON.play} Los!</button></div>
  </div>`);
  const chosenEl = n.querySelector('.chosen'), grid = n.querySelector('.grid'), tip = n.querySelector('.tipbox');
  const slots = fixed ? fixed.length : SAVE.slots;
  const render = () => {
    chosenEl.innerHTML = '';
    if (conveyor) { chosenEl.innerHTML = `<div style="font-size:20px;font-weight:700;padding:0 12px">Die Pflanzen kommen gratis über das Förderband: ${Object.keys(L.belt).map(id => `<img src="${plantIcon(id)}" width="40" height="40" alt="" style="vertical-align:middle">`).join('')}</div>`; }
    else for (let i = 0; i < slots; i++) {
      const id = chosen[i];
      if (id) {
        const c = el(`<div class="card pop" title="${esc(PLANTS[id].name)}"><img src="${plantIcon(id)}" alt=""><div class="cost">${PLANTS[id].cost}</div></div>`);
        if (!fixed) c.addEventListener('click', () => { sfx('click'); chosen.splice(i, 1); render(); });
        chosenEl.appendChild(c);
      } else chosenEl.appendChild(el(`<div class="slot"></div>`));
    }
    grid.innerHTML = '';
    for (const id of PLANT_IDS) {
      const own = SAVE.owned.includes(id), ok = allowed(id);
      const used = chosen.includes(id);
      const fresh = SAVE.fresh.includes(id);
      const c = el(`<div class="card ${own ? '' : 'locked'} ${used ? 'used' : ''} ${own && !ok ? 'na' : ''} ${fresh && own ? 'new' : ''}" title="${own ? esc(PLANTS[id].name) : '???'}">${own ? `<img src="${plantIcon(id)}" alt=""><div class="cost">${PLANTS[id].cost}</div>` : ''}</div>`);
      if (own) c.addEventListener('click', () => {
        if (fixed || conveyor) { showTip(id); return; }
        if (!ok) { sfx('error'); tip.innerHTML = `In diesem Level sind nur Pflanzen bis ${maxC} Sonne erlaubt.`; return; }
        if (used) { chosen.splice(chosen.indexOf(id), 1); sfx('click'); }
        else if (chosen.length < slots) { chosen.push(id); sfx('pick'); }
        else { sfx('error'); tip.innerHTML = `Alle ${slots} Plätze sind voll. Tippe oben auf eine Karte, um sie zu entfernen. Mehr Plätze gibt es im Laden.`; return; }
        showTip(id); render();
      });
      grid.appendChild(c);
    }
  };
  const showTip = id => { const P = PLANTS[id]; tip.innerHTML = `<b>${esc(P.name)}</b> · ${P.cost} Sonne · ${esc(P.role)} – ${esc(P.tip)}`; };
  const types = levelEnemyTypes(L);
  const en = n.querySelector('.enemies');
  for (const id of types.slice(0, 7)) {
    const seen = SAVE.seenE[id];
    const img = el(`<img src="${enemyIcon(id)}" class="${seen ? 'seen' : ''}" title="${seen ? esc(ENEMIES[id].name) : '???'}" alt="">`);
    img.addEventListener('click', () => { tip.innerHTML = seen ? `<b>${esc(ENEMIES[id].name)}</b> – ${esc(ENEMIES[id].tip)}` : 'Diesen Matschling kennst du noch nicht. Pass gut auf!'; });
    en.appendChild(img);
  }
  if (L.boss) en.appendChild(el(`<img src="${bossIcon(L.boss)}" class="seen" alt="" title="${esc(BOSSES[L.boss].name)}">`));
  // Startinfo
  const waterNoPad = W.water && !fixed && !conveyor;
  tip.innerHTML = L.desc ? esc(L.desc) : waterNoPad ? 'Tipp: Ohne <b>Seerose</b> kannst du die Wasserreihen nicht bepflanzen.' : W.night ? 'Nachts fällt keine Sonne vom Himmel – Sporlinge sind günstig und stark.' : W.roof ? 'Auf dem Dach braucht jede Pflanze einen Topf (+25 Sonne). Gerade Schüsse prallen an der Dachkante ab.' : esc(W.sub);
  on(n, '.back button', 'click', () => { sfx('click'); wipe(() => showMap(L.world)); });
  on(n, '[data-auto]', 'click', () => { sfx('click'); chosen = botChooseDeck(L, SAVE.owned.filter(allowed), slots); render(); });
  on(n, '[data-clear]', 'click', () => { sfx('click'); chosen = []; render(); });
  on(n, '.go button', 'click', () => {
    if (!conveyor && !chosen.length) { sfx('error'); tip.innerHTML = 'Wähle mindestens eine Pflanze!'; return; }
    if (waterNoPad && !chosen.includes('seerose') && SAVE.owned.includes('seerose')) {
      confirmDlg('Keine Seerose?', 'Ohne Seerose bleiben die Wasserreihen leer. Trotzdem starten?', 'Trotzdem', 'Zurück', go, 'o');
      return;
    }
    go();
  });
  const go = () => { sfx('pick'); if (!fixed && !conveyor) { SAVE.lastDeck = chosen.slice(); persist(); } wipe(() => startLevel(L, fixed || chosen)); };
  render();
  setUI(n);
  UI.back = () => { sfx('click'); wipe(() => showMap(L.world)); };
}

// ---------- Im Spiel: Pause, Sieg, Niederlage ----------
function showPause() {
  const d = el(`<div class="pausebox"><div class="dim"></div><div class="dlg panel pop">
    <h2 class="ol">Pause</h2>
    <div class="btns"><button class="btn g" data-go>${ICON.play} Weiter</button></div>
    <div class="btns">
      <button class="btn sm o" data-restart>Neustart</button>
      <button class="btn sm b" data-set>${ICON.gear}</button>
      <button class="btn sm" data-map>Zur Karte</button>
    </div>
    <div class="setrow" style="min-height:48px;font-size:18px"><label>Musik</label><div class="tog ${SETTINGS.musicOn ? 'on' : ''}" data-mus></div><label style="flex:0">Effekte</label><div class="tog ${SETTINGS.sfxOn ? 'on' : ''}" data-sfx></div></div>
    ${IS_TOUCH ? '' : '<p class="why">Tasten: 1–0 Karte · Pfeile/W A D X Feld · Enter pflanzen · S Schaufel · C Sonne · T Tempo · P Pause · F Vollbild</p>'}
  </div></div>`);
  uiRoot.appendChild(d);
  on(d, '[data-go]', 'click', () => { sfx('click'); pauseGame(false); });
  on(d, '[data-restart]', 'click', () => { sfx('click'); confirmDlg('Neu starten?', 'Das Level beginnt von vorn.', 'Neustart', 'Abbrechen', () => wipe(() => restartLevel())); });
  on(d, '[data-map]', 'click', () => { sfx('click'); confirmDlg('Level verlassen?', 'Dein Fortschritt in diesem Level geht verloren.', 'Verlassen', 'Bleiben', () => wipe(() => leaveLevel())); });
  on(d, '[data-set]', 'click', () => { sfx('click'); showSettingsOverlay(); });
  on(d, '[data-mus]', 'click', t => { SETTINGS.musicOn = !SETTINGS.musicOn; t.classList.toggle('on', SETTINGS.musicOn); applyVolumes(); persist(); sfx('click'); });
  on(d, '[data-sfx]', 'click', t => { SETTINGS.sfxOn = !SETTINGS.sfxOn; t.classList.toggle('on', SETTINGS.sfxOn); applyVolumes(); persist(); sfx('click'); });
  return d;
}
function showSettingsOverlay() {
  const d = el(`<div><div class="dim"></div></div>`);
  const box = buildSettings(() => d.remove(), true);
  box.style.zIndex = 5; d.appendChild(box);
  uiRoot.appendChild(d);
}
function showWin(L, out) {
  const why = ['Level geschafft', 'Kein Rasenflitzer verbraucht', 'Höchstens 2 Pflanzen verloren'];
  const next = nextLevelOf(L);
  const canNext = next && levelUnlocked(next);
  const d = el(`<div><div class="dim"></div><div class="dlg win panel pop">
    <h2 class="ol" style="color:#FFD60A">${L.endless ? 'Geschafft!' : 'Gewonnen!'}</h2>
    ${L.endless ? '' : `<div class="starrow">${out.stars.map((s, i) => `<div class="bigstar ${s ? 'on' : ''}" style="animation-delay:${0.25 + i * 0.3}s" title="${why[i]}"><i></i></div>`).join('')}</div>
    <div class="why">${out.stars.map((s, i) => (s ? '✔ ' : '✘ ') + why[i]).join(' · ')}</div>`}
    <div class="reward"><i class="coin"></i> +${out.taler} Taler${out.coins ? ` <small style="font-size:15px">(davon ${out.coins} gefunden)</small>` : ''}</div>
    ${out.plant ? `<div class="unlock"><img src="${plantBig(out.plant, 110)}" alt=""><b style="font-size:24px">Neue Pflanze: ${esc(PLANTS[out.plant].name)}!</b><span style="font-size:16px;max-width:420px">${esc(PLANTS[out.plant].tip)}</span></div>` : ''}
    ${out.cosmetic ? `<div class="unlock"><img src="${out.cosmetic.kind === 'mower' ? mowerIcon(out.cosmetic.val) : frameIcon(out.cosmetic.val)}" alt=""><b style="font-size:22px">Kosmetik: ${esc(out.cosmetic.name)}</b></div>` : ''}
    ${L.id === '7-10' ? '<p><b>Du hast alle sieben Welten gerettet!</b> Der Garten ist sicher – bis der Dauerregen kommt.</p>' : ''}
    <div class="btns"><button class="btn sm w" data-again>Nochmal</button><button class="btn sm b" data-map>Karte</button>${canNext ? `<button class="btn g" data-next>${ICON.play} Weiter</button>` : ''}</div>
  </div></div>`);
  setUI(d);
  out.stars.forEach((s, i) => { if (s) setTimeout(() => sfx('star'), 250 + i * 300); });
  if (out.plant) setTimeout(() => sfx('unlock'), 900);
  on(d, '[data-again]', 'click', () => { sfx('click'); wipe(() => (L.autoDeck || L.endless ? startLevel(L, S.deck) : showSeeds(L))); });
  on(d, '[data-map]', 'click', () => { sfx('click'); wipe(() => showMap(L.world)); });
  on(d, '[data-next]', 'click', () => { sfx('pick'); if (next.world !== L.world) { SAVE.map = next.world; } openLevel(next); });
  UI.back = () => wipe(() => showMap(L.world));
}
function showLose(L, out) {
  const types = levelEnemyTypes(L);
  const tips = types.map(id => ENEMIES[id].tip).filter(Boolean);
  const tip = L.boss ? BOSSES[L.boss].tip : tips.length ? tips[Math.floor(Math.random() * tips.length)] : 'Mehr Strahlblumen am Anfang zahlen sich später aus.';
  const d = el(`<div><div class="dim"></div><div class="dlg panel pop">
    <h2 class="ol" style="color:#FF3B30">${L.endless ? 'Vom Regen weggespült!' : 'Oh nein!'}</h2>
    <p>${L.endless ? `Du hast <b>${out.waves}</b> Wellen überstanden${out.endlessBest ? ' – <b>neuer Rekord!</b>' : '.'}` : 'Die Matschlinge sind in dein Haus geschlurft …'}</p>
    <img class="lose-art" src="${enemyIcon('matschling', 150)}" alt="" style="width:150px;height:150px">
    <div class="tip"><b>Tipp von Zwerg Brumm:</b> ${esc(tip)}</div>
    ${out.taler ? `<div class="reward"><i class="coin"></i> +${out.taler} Taler</div>` : ''}
    <div class="btns"><button class="btn sm b" data-map>Karte</button><button class="btn g" data-again>Nochmal</button></div>
  </div></div>`);
  setUI(d);
  on(d, '[data-again]', 'click', () => { sfx('click'); wipe(() => (L.autoDeck || L.endless || L.deck || L.variant === 'conveyor' ? startLevel(L, S.deck) : showSeeds(L))); });
  on(d, '[data-map]', 'click', () => { sfx('click'); wipe(() => showMap(L.world)); });
  UI.back = () => wipe(() => showMap(L.world));
}

// ---------- Laden ----------
function showShop(tab = 'plants', selId) {
  S.mode = 'menu'; playMusic('menu');
  const n = el(`<div class="map fadein"></div>`);
  n.appendChild(topbar('Laden', () => wipe(showTitle))).classList.add('tabbed');
  const book = el(`<div class="book2"><div class="tabs"><button class="tabbtn ${tab === 'plants' ? 'on' : ''}" data-t="plants">Pflanzen</button><button class="tabbtn ${tab === 'garden' ? 'on' : ''}" data-t="garden">Garten</button><button class="tabbtn ${tab === 'cosm' ? 'on' : ''}" data-t="cosm">Kosmetik</button></div><div class="list panel scroll"></div><div class="detail panel scroll"></div></div>`);
  n.appendChild(book);
  const list = book.querySelector('.list'), det = book.querySelector('.detail');
  on(book, '[data-t]', 'click', b => { sfx('click'); showShop(b.dataset.t); });
  const refresh = (t, id) => { showShop(t, id); };
  const coinBtn = (cost, ok, attr) => `<button class="btn sm ${ok ? 'g' : ''}" ${ok ? '' : 'disabled'} ${attr}><i class="coin"></i> ${fmtInt(cost)}</button>`;
  if (tab === 'plants') {
    const owned = PLANT_IDS.filter(id => SAVE.owned.includes(id));
    let cur = selId && owned.includes(selId) ? selId : owned[0];
    for (const id of owned) {
      const l = SAVE.upg[id] || 0;
      const e = el(`<div class="entry ${id === cur ? 'on' : ''}"><img src="${plantIcon(id)}" alt="">${esc(PLANTS[id].name)}<div class="pips" style="justify-content:center">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''} ${i === 3 || i === 5 ? 'sp' : ''}" style="width:10px;height:10px;border-width:2px"></i>`).join('')}</div></div>`);
      e.addEventListener('click', () => { sfx('click'); refresh('plants', id); });
      list.appendChild(e);
    }
    const P = PLANTS[cur], l = SAVE.upg[cur] || 0, cost = upgradeCost(cur);
    det.innerHTML = `<h3>${esc(P.name)}</h3><img class="portrait" src="${plantBig(cur)}" alt="">
      <div class="stats"><span>Stufe ${l} / 5</span><span>Schaden +${Math.round(UPGRADE.dmg * l * 100)} %</span><span>Leben +${Math.round(UPGRADE.hp * l * 100)} %</span><span>Abklingzeit −${Math.round(UPGRADE.cd * l * 100)} %</span></div>
      <div class="pips" style="gap:6px">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= l ? 'on' : ''} ${i === 3 || i === 5 ? 'sp' : ''}" style="width:26px;height:26px"></i>`).join('')}</div>
      <div class="tipx"><b>Stufe 3:</b> ${esc(P.s3)} ${l >= 3 ? '✔' : ''}<br><b>Stufe 5:</b> ${esc(P.s5)} ${l >= 5 ? '✔' : ''}</div>
      <p class="text">Jede Stufe: +8 % Schaden, +10 % Leben, −4 % Abklingzeit. Stufe 3 und 5 schalten Spezialeffekte frei.</p>
      <div>${cost == null ? '<b>Voll ausgebaut!</b>' : coinBtn(cost, SAVE.taler >= cost, 'data-buy')}</div>`;
    on(det, '[data-buy]', 'click', () => { if (buy('upg', cur)) { sfx('buy'); refresh('plants', cur); } else sfx('error'); });
  } else if (tab === 'garden') {
    book.style.gridTemplateColumns = '1fr 1fr';
    list.style.display = 'grid'; list.style.gridTemplateColumns = '1fr'; list.style.gap = '12px';
    const sc = SAVE.slots < 10 ? SHOP.slotCosts[SAVE.slots - 6] : null;
    const uc = SAVE.sunUp < SHOP.sunCosts.length ? SHOP.sunCosts[SAVE.sunUp] : null;
    list.innerHTML = `
      <div class="shoprow"><img src="${frameIcon('classic')}" alt=""><div class="nm">Mehr Samenplätze <small>${SAVE.slots} von 10 Plätzen</small><div class="pips">${[6, 7, 8, 9, 10].map(i => `<i class="${i <= SAVE.slots ? 'on' : ''}"></i>`).join('')}</div></div>${sc == null ? '<b>Max</b>' : coinBtn(sc, SAVE.taler >= sc, 'data-slot')}</div>
      <div class="shoprow"><img src="${iconUrl('sunicon', 64, (g, s) => { g.translate(s / 2, s / 2); const sp = sunSprite(true); g.drawImage(sp.cv, -sp.ax * 0.6, -sp.ay * 0.6 + 6, sp.w * 0.6, sp.h * 0.6); })}" alt=""><div class="nm">Startsonne <small>+25 Sonne zu Beginn jedes Levels (jetzt +${SAVE.sunUp * 25})</small><div class="pips">${[1, 2, 3].map(i => `<i class="${i <= SAVE.sunUp ? 'on' : ''}"></i>`).join('')}</div></div>${uc == null ? '<b>Max</b>' : coinBtn(uc, SAVE.taler >= uc, 'data-sun')}</div>`;
    det.innerHTML = `<h3>Einmal-Hilfen</h3><p class="text">Je Level einmal einsetzbar. Sie erscheinen im Spiel neben der Schaufel.</p>`;
    for (const k of ['frost', 'bomb', 'mower']) {
      const it = SHOP.items[k];
      const row = el(`<div class="shoprow"><img src="${iconUrl('it:' + k, 64, (g, s) => { g.translate(s / 2, s / 2); const sp = itemSprite(k); g.drawImage(sp.cv, -36, -36, 72, 72); })}" alt=""><div class="nm">${esc(it.name)} <small>${esc(it.desc)}</small><small>Vorrat: <b>${SAVE.items[k]}</b> / ${SHOP.itemMax}</small></div>${SAVE.items[k] >= SHOP.itemMax ? '<b>Voll</b>' : coinBtn(it.cost, SAVE.taler >= it.cost, 'data-item="' + k + '"')}</div>`);
      det.appendChild(row);
    }
    on(list, '[data-slot]', 'click', () => { if (buy('slot')) { sfx('buy'); refresh('garden'); } });
    on(list, '[data-sun]', 'click', () => { if (buy('sun')) { sfx('buy'); refresh('garden'); } });
    on(det, '[data-item]', 'click', b => { if (buy('item', b.dataset.item)) { sfx('buy'); refresh('garden'); } });
  } else {
    book.style.gridTemplateColumns = '1fr 1fr';
    for (const [kind, box, title] of [['mower', list, 'Rasenflitzer'], ['frame', det, 'Kartenrahmen']]) {
      box.style.display = 'grid'; box.style.gridTemplateColumns = '1fr'; box.style.gap = '10px'; box.style.alignContent = 'start';
      box.appendChild(el(`<h3 style="margin:0;font-size:26px">${title}</h3>`));
      for (const c of COSMETICS.filter(c => c.kind === kind)) {
        const own = SAVE.cosm.owned.includes(c.id), eq = SAVE.cosm[kind] === c.val;
        const img = kind === 'mower' ? mowerIcon(c.val) : frameIcon(c.val);
        const right = eq ? '<b>Ausgerüstet</b>' : own ? '<button class="btn sm t" data-eq>Benutzen</button>' : c.bonus ? `<small style="font-weight:600">Belohnung für Bonus-Level ${c.bonus.slice(1)}</small>` : coinBtn(c.cost, SAVE.taler >= c.cost, 'data-buyc');
        const row = el(`<div class="shoprow"><img src="${img}" alt=""><div class="nm">${esc(c.name)}</div>${right}</div>`);
        on(row, '[data-eq]', 'click', () => { SAVE.cosm[kind] = c.val; persist(); sfx('pick'); SPR.clear(); refresh('cosm'); });
        on(row, '[data-buyc]', 'click', () => { if (buy('cosm', c.id)) { SAVE.cosm[kind] = c.val; persist(); sfx('buy'); SPR.clear(); refresh('cosm'); } });
        box.appendChild(row);
      }
    }
  }
  setUI(n);
}

// ---------- Almanach ----------
function showAlmanac(tab = 'plants', selId) {
  S.mode = 'menu'; playMusic('menu');
  const n = el(`<div class="map fadein"></div>`);
  n.appendChild(topbar('Almanach', () => wipe(showTitle))).classList.add('tabbed');
  const book = el(`<div class="book2"><div class="tabs"><button class="tabbtn ${tab === 'plants' ? 'on' : ''}" data-t="plants">Pflanzen</button><button class="tabbtn ${tab === 'enemies' ? 'on' : ''}" data-t="enemies">Matschlinge</button><button class="tabbtn ${tab === 'bosses' ? 'on' : ''}" data-t="bosses">Bosse</button></div><div class="list panel scroll"></div><div class="detail panel scroll"></div></div>`);
  n.appendChild(book);
  const list = book.querySelector('.list'), det = book.querySelector('.detail');
  on(book, '[data-t]', 'click', b => { sfx('click'); showAlmanac(b.dataset.t); });
  const ids = tab === 'plants' ? PLANT_IDS : tab === 'enemies' ? ENEMY_IDS : BOSS_IDS;
  const known = id => tab === 'plants' ? SAVE.owned.includes(id) : tab === 'enemies' ? !!SAVE.seenE[id] : !!SAVE.seenB[id];
  let cur = selId || ids.find(known) || ids[0];
  for (const id of ids) {
    const k = known(id);
    const img = tab === 'plants' ? plantIcon(id) : tab === 'enemies' ? enemyIcon(id) : bossIcon(id);
    const name = tab === 'plants' ? PLANTS[id].name : tab === 'enemies' ? ENEMIES[id].name : BOSSES[id].name;
    const e = el(`<div class="entry ${k ? '' : 'lock'} ${id === cur ? 'on' : ''}"><img src="${img}" alt="">${k ? esc(name) : '???'}</div>`);
    e.addEventListener('click', () => { sfx('click'); showAlmanac(tab, id); });
    list.appendChild(e);
  }
  const k = known(cur);
  if (!k) det.innerHTML = `<h3>???</h3><p class="text">${tab === 'plants' ? 'Diese Pflanze hast du noch nicht freigeschaltet.' : 'Diesem Gegner bist du noch nicht begegnet.'}</p>`;
  else if (tab === 'plants') {
    const P = PLANTS[cur], l = SAVE.upg[cur] || 0;
    const traits = [];
    if (PLANT_TRAITS.hitsFlying[cur]) traits.push('trifft Flieger'); if (PLANT_TRAITS.hitsSubmerged[cur]) traits.push('trifft Abgetauchte'); if (PLANT_TRAITS.overRoof[cur]) traits.push('schießt über die Dachkante');
    det.innerHTML = `<h3>${esc(P.name)}</h3><img class="portrait" src="${plantBig(cur)}" alt="">
      <div class="stats"><span>${P.cost} Sonne</span><span>Abklingzeit ${String(P.cd).replace(".", ",")} s</span><span>${P.hp} Leben</span><span>${esc(P.role)}</span>${l ? `<span>Stufe ${l}</span>` : ''}${traits.map(t => `<span>${t}</span>`).join('')}</div>
      <p class="text">${esc(P.text)}</p><div class="tipx"><b>Tipp:</b> ${esc(P.tip)}</div>
      <div class="tipx" style="background:#FFF6C8"><b>Stufe 3:</b> ${esc(P.s3)}<br><b>Stufe 5:</b> ${esc(P.s5)}</div>`;
  } else if (tab === 'enemies') {
    const E = ENEMIES[cur], spd = E.speed >= 0.4 ? 'sehr schnell' : E.speed >= 0.3 ? 'schnell' : E.speed >= 0.19 ? 'normal' : 'langsam';
    const tough = E.hp + (E.hat ? E.hat.hp : 0) + (E.shield ? E.shield.hp : 0);
    det.innerHTML = `<h3>${esc(E.name)}</h3><img class="portrait" src="${enemyIcon(cur, 190)}" alt="">
      <div class="stats"><span>Zähigkeit ${tough}</span><span>Tempo: ${spd}</span>${E.flying ? '<span>fliegt</span>' : ''}${E.digger ? '<span>gräbt</span>' : ''}${E.diver ? '<span>taucht</span>' : ''}${E.fireImmune ? '<span>feuerfest</span>' : ''}${E.fireMul ? '<span>feuerempfindlich</span>' : ''}</div>
      <p class="text">${esc(E.text)}</p><div class="tipx"><b>So besiegst du ihn:</b> ${esc(E.tip)}</div>`;
  } else {
    const B = BOSSES[cur];
    det.innerHTML = `<h3>${esc(B.name)}</h3><img class="portrait" src="${bossBig(cur)}" alt="">
      <div class="stats"><span>Welt ${B.world}</span><span>${fmtInt(B.hp)} Leben</span><span>3 Phasen</span></div>
      <p class="text">${esc(B.text)}</p><div class="tipx"><b>Taktik:</b> ${esc(B.tip)}</div>`;
  }
  setUI(n);
}

// ---------- Erfolge ----------
function showAchievements() {
  S.mode = 'menu';
  const n = el(`<div class="map fadein"></div>`);
  const got = ACHIEVEMENTS.filter(a => SAVE.ach[a.id]).length;
  n.appendChild(topbar(`Erfolge ${got}/${ACHIEVEMENTS.length}`, () => wipe(showTitle)));
  const box = el(`<div class="settings panel scroll" style="width:900px;grid-template-columns:1fr 1fr"></div>`);
  for (const a of ACHIEVEMENTS) {
    const ok = !!SAVE.ach[a.id];
    box.appendChild(el(`<div class="setrow" style="${ok ? '' : 'opacity:.55'}"><div class="medal" style="width:42px;height:42px;border-radius:50%;border:4px solid #2B2D42;display:grid;place-items:center;background:${ok ? 'radial-gradient(circle at 35% 30%,#FFF6A8 0 20%,#FFD60A 22% 62%,#FF9500 64%)' : '#d9d0bd'}">${ok ? '★' : ''}</div><label>${esc(a.name)}<br><small style="font-weight:500;font-size:15px">${esc(a.desc)}</small></label></div>`));
  }
  n.appendChild(box);
  setUI(n);
}

// ---------- Einstellungen ----------
function buildSettings(close, overlay) {
  const box = el(`<div class="settings panel scroll ${overlay ? 'pop' : ''}" style="${overlay ? 'top:60px;bottom:40px' : ''}">
    ${overlay ? '<h2 class="ol" style="margin:0;text-align:center">Einstellungen</h2>' : ''}
    <div class="setrow"><label>Musik</label><input type="range" min="0" max="1" step="0.05" value="${SETTINGS.music}" data-r="music"><div class="tog ${SETTINGS.musicOn ? 'on' : ''}" data-k="musicOn"></div></div>
    <div class="setrow"><label>Soundeffekte</label><input type="range" min="0" max="1" step="0.05" value="${SETTINGS.sfx}" data-r="sfx"><div class="tog ${SETTINGS.sfxOn ? 'on' : ''}" data-k="sfxOn"></div></div>
    <div class="setrow"><label>Bildschirmwackeln</label><div class="tog ${SETTINGS.shake ? 'on' : ''}" data-k="shake"></div></div>
    <div class="setrow"><label>Vibration (Handy)</label><div class="tog ${SETTINGS.vibrate ? 'on' : ''}" data-k="vibrate"></div></div>
    <div class="setrow"><label>Sonne automatisch einsammeln</label><div class="tog ${SETTINGS.autoCollect ? 'on' : ''}" data-k="autoCollect"></div></div>
    <div class="setrow"><label>FPS-Anzeige</label><div class="tog ${SETTINGS.fps ? 'on' : ''}" data-k="fps"></div></div>
    ${canFullscreen ? '<div class="setrow"><label>Vollbild</label><button class="btn sm o" data-full>Umschalten</button></div>' : ''}
    ${overlay ? '<div style="text-align:center"><button class="btn g" data-close>Fertig</button></div>' : `
    <div class="setrow" style="flex-wrap:wrap"><label>Spielstand exportieren</label><button class="btn sm t" data-exp>Code erzeugen</button><textarea class="code" data-code readonly placeholder="Hier erscheint dein Code zum Kopieren."></textarea></div>
    <div class="setrow" style="flex-wrap:wrap"><label>Spielstand importieren</label><button class="btn sm b" data-imp>Laden</button><textarea class="code" data-in placeholder="Code hier einfügen (beginnt mit GW1-)"></textarea></div>
    <div class="setrow"><label>Alles zurücksetzen</label><button class="btn sm" data-reset>Zurücksetzen</button></div>
    <div class="setrow" style="font-size:16px;font-weight:500"><label>Gartenwächter – ein Lane-Defense-Spiel. Alle Grafiken, Klänge und Musik werden im Browser erzeugt. ${SAVE_OK ? 'Fortschritt wird automatisch gespeichert.' : '<b>Speichern ist in diesem Browser nicht möglich.</b>'}</label></div>`}
  </div>`);
  on(box, '[data-k]', 'click', t => { const k = t.dataset.k; SETTINGS[k] = !SETTINGS[k]; t.classList.toggle('on', SETTINGS[k]); applyVolumes(); persist(); sfx('click'); if (k === 'autoCollect' && S.game) S.game.autoCollect = SETTINGS.autoCollect; });
  box.querySelectorAll('[data-r]').forEach(r => r.addEventListener('input', () => { SETTINGS[r.dataset.r] = +r.value; applyVolumes(); }));
  box.querySelectorAll('[data-r]').forEach(r => r.addEventListener('change', () => { persist(); sfx('click'); }));
  on(box, '[data-full]', 'click', () => fullscreen());
  on(box, '[data-close]', 'click', () => { sfx('click'); close(); });
  on(box, '[data-exp]', 'click', () => { const ta = box.querySelector('[data-code]'); ta.value = exportSave(); ta.select(); try { navigator.clipboard && navigator.clipboard.writeText(ta.value).then(() => toast('Code kopiert!')).catch(() => {}); } catch (e) { /* */ } sfx('pick'); });
  on(box, '[data-imp]', 'click', () => { const err = importSave(box.querySelector('[data-in]').value); if (err) { sfx('error'); toast(esc(err)); } else { sfx('unlock'); toast('Spielstand geladen!'); setTimeout(() => wipe(showTitle), 600); } });
  on(box, '[data-reset]', 'click', () => {
    confirmDlg('Wirklich zurücksetzen?', 'Alle Sterne, Pflanzen, Taler und Erfolge gehen verloren.', 'Ja, löschen', 'Nein', () => {
      confirmDlg('Ganz sicher?', 'Das lässt sich nicht rückgängig machen!', 'Endgültig löschen', 'Doch nicht', () => { resetSave(); sfx('lose'); toast('Spielstand zurückgesetzt.'); setTimeout(() => wipe(showTitle), 500); });
    });
  });
  return box;
}
function showSettings(backFn) {
  S.mode = 'menu';
  const n = el(`<div class="map fadein"></div>`);
  n.appendChild(topbar('Einstellungen', () => wipe(backFn)));
  n.appendChild(buildSettings(() => wipe(backFn), false));
  setUI(n);
}
function showHelp(backFn) {
  S.mode = 'menu';
  const n = el(`<div class="map fadein"></div>`);
  n.appendChild(topbar('So geht’s', () => wipe(backFn)));
  n.appendChild(el(`<div class="settings panel scroll" style="width:900px;font-size:19px;line-height:1.4">
    <div class="setrow" style="display:block"><b>Ziel:</b> Die Matschlinge laufen von rechts in deinen Garten. Lass keinen bis zum Haus links durch! Jede Reihe hat einen Rasenflitzer als letzte Rettung – er fährt einmal pro Level.</div>
    <div class="setrow" style="display:block"><b>Sonne:</b> Tippe auf fallende Sonnentropfen (oder wische drüber). Mit Sonne bezahlst du Pflanzen. Strahlblumen machen zusätzliche Sonne.</div>
    <div class="setrow" style="display:block"><b>Pflanzen:</b> Tippe eine Karte oben an und dann ein Feld – oder ziehe die Karte direkt aufs Feld. Danach lädt die Karte kurz nach.</div>
    <div class="setrow" style="display:block"><b>Schaufel:</b> Entfernt eine Pflanze, um Platz zu schaffen.</div>
    <div class="setrow" style="display:block"><b>Sterne:</b> ★ Level geschafft · ★ kein Rasenflitzer verbraucht · ★ höchstens 2 Pflanzen verloren. Sterne öffnen neue Welten und Bonus-Level.</div>
    <div class="setrow" style="display:block"><b>Taler & Laden:</b> Für Siege gibt es Taler. Im Laden verbesserst du Pflanzen (Stufe 3 und 5 mit Spezialeffekt), kaufst Samenplätze, Startsonne, Einmal-Hilfen und Kosmetik.</div>
    <div class="setrow" style="display:block"><b>Tastatur:</b> 1–0 Karte wählen · Pfeile oder W/A/D/X Feld wählen · Enter/Leertaste pflanzen (ohne Karte: Sonne einsammeln) · S Schaufel · C alle Sonnen · Z/B/V Einmal-Hilfen · T Tempo ×2 · P/Esc Pause · F Vollbild</div>
    <div class="setrow" style="display:block"><b>Touch:</b> Tippen oder Ziehen. Zum Einsammeln von Sonne über die Tropfen wischen.</div>
  </div>`));
  setUI(n);
}

// ---------- Im-Spiel-Oberfläche & Tutorial (Zwerg Brumm) ----------
function buildIngameUI() {
  const n = el(`<div class="ingame"></div>`);
  setUI(n);
  return n;
}
function brumm(html, o = {}) {
  closeBubble();
  const wrap = el(`<div class="brumm"><canvas class="gnome" width="300" height="360"></canvas><div class="bubble panel pop">${html}${o.wait === 'tap' ? '<small>Tippen zum Weitermachen</small>' : ''}</div></div>`);
  uiRoot.appendChild(wrap);
  UI.bubbleEl = wrap; UI.gnomeCv = wrap.querySelector('canvas'); UI.talkT = 1.6;
  const bub = wrap.querySelector('.bubble');
  const clickFn = () => { if (o.wait === 'tap' || o.wait === 'any') tutorialSignal('tap'); else if (!o.sticky) closeBubble(); };
  bub.addEventListener('pointerdown', e => { e.stopPropagation(); clickFn(); });
  UI.gnomeCv.addEventListener('pointerdown', e => { e.stopPropagation(); clickFn(); });
  if (o.auto) UI.bubbleTimer = setTimeout(() => { if (UI.bubbleEl === wrap) closeBubble(); }, o.auto * 1000);
  sfx('pop');
}
function closeBubble() { clearTimeout(UI.bubbleTimer); if (UI.bubbleEl) { UI.bubbleEl.remove(); UI.bubbleEl = null; UI.gnomeCv = null; } }
function drawBrumm() {
  const c = UI.gnomeCv;
  if (!c) return;
  const g = c.getContext('2d');
  g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 150, 180);
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.translate(75, 172);
  UI.talkT = Math.max(0, (UI.talkT || 0) - RT.dt);
  drawGnome(g, RT.now, UI.talkT > 0);
}

// Tutorial-Skripte: Schritte warten auf Signale (tap / select / plant / sun / time)
const TUTORIALS = {
  '1-1': [
    { say: 'Hallo! Ich bin <b>Zwerg Brumm</b>. Die Matschlinge wollen durch deinen Garten ins Haus – das lassen wir nicht zu!', wait: 'tap' },
    { say: 'Tippe oben auf die Karte <b>Kernspucker</b>.', wait: 'select' },
    { say: 'Super! Jetzt tippe auf ein Feld in der Reihe – am besten ganz links. Du kannst Karten auch direkt aufs Feld ziehen.', wait: 'plant' },
    { say: 'Sieh mal, Sonnentropfen fallen vom Himmel! <b>Tippe sie an</b>, um sie einzusammeln.', wait: 'sun' },
    { say: 'Mit Sonne kaufst du Pflanzen. Pflanze noch mehr Kernspucker – die Matschlinge kommen gleich!', wait: 'time', t: 7 },
  ],
  '1-2': [
    { say: 'Neu: die <b>Strahlblume</b>! Sie macht selbst Sonne. Pflanze zuerst ein paar Strahlblumen ganz links.', wait: 'plantId', id: 'strahlblume' },
    { say: 'Genau so! Je früher du Strahlblumen pflanzt, desto mehr Sonne hast du später. Jetzt Kernspucker davor!', wait: 'time', t: 6 },
  ],
  '1-3': [
    { say: 'Der <b>Kirschknaller</b> sprengt alles um sich herum weg – perfekt, wenn es eng wird. Er braucht aber lange zum Nachladen.', wait: 'tap' },
  ],
};
function startTutorial(L) {
  UI.tutorial = null;
  const script = TUTORIALS[L.id];
  if (script && !SAVE.tut[L.id]) { UI.tutorial = { L, steps: script, i: -1, t: 0 }; nextTutStep(); return; }
  // Neue Pflanze / neuer Gegner vorstellen
  const fresh = (S.deck || []).find(id => SAVE.fresh.includes(id));
  const intro = L.intro && !SAVE.seenE[L.intro] ? L.intro : null;
  if (fresh) {
    setTimeout(() => { if (S.game && S.game.state === 'play') brumm(`Neue Pflanze: <b>${esc(PLANTS[fresh].name)}</b>! ${esc(PLANTS[fresh].tip)}`, { auto: 9 }); }, 900);
    SAVE.fresh = SAVE.fresh.filter(x => !S.deck.includes(x)); persist();
  }
  if (intro) S.introPending = intro;
}
function nextTutStep() {
  const T = UI.tutorial;
  if (!T) return;
  T.i++; T.t = 0;
  if (T.i >= T.steps.length) { SAVE.tut[T.L.id] = 1; persist(); UI.tutorial = null; closeBubble(); S.tutHold = false; return; }
  const st = T.steps[T.i];
  S.tutHold = st.wait !== 'time';
  if (st.wait === 'sun' && S.game && !S.game.suns.some(s => s.state !== 'gone' && s.state !== 'fly')) S.game.skyT = Math.min(S.game.skyT, 0.6);
  brumm(st.say, { wait: st.wait, sticky: true });
}
function tutorialSignal(kind, id) {
  const T = UI.tutorial;
  if (!T || T.i < 0) return;
  const st = T.steps[T.i];
  if (st.wait === kind && (!st.id || st.id === id)) nextTutStep();
  else if (st.wait === 'plantId' && kind === 'plant' && id === st.id) nextTutStep();
}
function tutorialUpdate(dt) {
  const T = UI.tutorial;
  if (!T || T.i < 0) return;
  T.t += dt;
  const st = T.steps[T.i];
  if (st.wait === 'time' && T.t >= st.t) nextTutStep();
}

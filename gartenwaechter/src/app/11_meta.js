// Fortschritt & Meta: Speicherstand (localStorage, abgesichert), Sterne, Taler, Laden, Kosmetik, Erfolge.
const SAVE_KEY = 'gartenwaechter-save-v1';
const SETTINGS = { music: 0.6, sfx: 0.8, musicOn: true, sfxOn: true, shake: true, vibrate: true, autoCollect: false, fps: false };
let SAVE = null;
let SAVE_OK = true;   // false, wenn localStorage nicht verfügbar ist (privater Modus o. ä.)

function freshSave() {
  return {
    v: 1, created: Date.now(), owned: START_PLANTS.slice(), fresh: [], stars: {}, done: {}, taler: 0, upg: {}, slots: 6, sunUp: 0,
    items: { frost: 0, bomb: 0, mower: 0 }, cosm: { owned: ['mower:red', 'frame:classic'], mower: 'red', frame: 'classic' },
    ach: {}, seenE: {}, seenB: {}, tot: { kills: 0, sun: 0, wins: 0, plays: 0, reflected: 0, chomped: 0, magnet: 0, conveyorWins: 0, endlessBest: 0, upgrades: 0, mowerMax: 0, frogs: 0, bonusWins: 0 },
    lastDeck: [], tut: {}, map: 1,
  };
}
function migrate(d) {
  const f = freshSave();
  for (const k in f) if (d[k] == null) d[k] = f[k];
  for (const k of ['tot', 'items', 'cosm']) d[k] = Object.assign({}, f[k], d[k]);
  d.owned = d.owned.filter(id => PLANTS[id]);
  for (const id of START_PLANTS) if (!d.owned.includes(id)) d.owned.push(id);
  return d;
}
function loadSave() {
  SAVE = null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) SAVE = migrate(JSON.parse(raw));
  } catch (e) { SAVE_OK = false; SAVE = null; }
  if (!SAVE) SAVE = freshSave();
  Object.assign(SETTINGS, SAVE.settings || {});
  SAVE.settings = SETTINGS;
}
function persist() {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); SAVE_OK = true; return true; }
  catch (e) { SAVE_OK = false; return false; }
}
// Export/Import als Text-Code (Base64 + Prüfsumme)
function exportSave() {
  const json = JSON.stringify(SAVE);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return 'GW1-' + (hashStr(json) % 100000).toString(36) + '-' + b64;
}
function importSave(code) {
  try {
    code = String(code || '').trim();
    const m = code.match(/^GW1-([0-9a-z]+)-(.+)$/s);
    if (!m) return 'Das ist kein Gartenwächter-Code.';
    const json = decodeURIComponent(escape(atob(m[2].replace(/\s+/g, ''))));
    if ((hashStr(json) % 100000).toString(36) !== m[1]) return 'Der Code ist beschädigt (Prüfsumme passt nicht).';
    const d = JSON.parse(json);
    if (!d || !Array.isArray(d.owned)) return 'Der Code enthält keinen Spielstand.';
    SAVE = migrate(d); Object.assign(SETTINGS, SAVE.settings || {}); SAVE.settings = SETTINGS;
    persist();
    return null;
  } catch (e) { return 'Der Code konnte nicht gelesen werden.'; }
}
function resetSave() { const keep = Object.assign({}, SETTINGS); SAVE = freshSave(); SAVE.settings = SETTINGS; Object.assign(SETTINGS, keep); persist(); }

// ---------- Fortschritt ----------
const isDone = id => !!SAVE.done[id];
const starsOf = id => SAVE.stars[id] || 0;
function totalStars() { let n = 0; for (const k in SAVE.stars) n += SAVE.stars[k]; return n; }
function worldStars(w) { let n = 0; for (let i = 1; i <= 10; i++) n += starsOf(w + '-' + i); return n; }
const starsForWorld = w => (w - 1) * 12;
function worldUnlocked(w) { return w === 1 || (isDone((w - 1) + '-10') && totalStars() >= starsForWorld(w)); }
function levelUnlocked(L) {
  if (L.endless) return isDone('1-10');
  if (L.bonus) return isDone(L.world + '-10') && worldStars(L.world) >= L.starsNeeded;
  if (!worldUnlocked(L.world)) return false;
  return L.num === 1 || isDone(L.world + '-' + (L.num - 1));
}
function lockReason(L) {
  if (L.endless) return 'Besiege zuerst den Matschkönig (Level 1-10).';
  if (L.bonus) return isDone(L.world + '-10') ? `Sammle ${L.starsNeeded} Sterne in dieser Welt (${worldStars(L.world)}/${L.starsNeeded}).` : 'Besiege zuerst den Boss dieser Welt.';
  if (!worldUnlocked(L.world)) return isDone((L.world - 1) + '-10') ? `Du brauchst ${starsForWorld(L.world)} Sterne (hast ${totalStars()}).` : 'Besiege zuerst den Boss der vorigen Welt.';
  return 'Schaffe zuerst das vorige Level.';
}
function nextLevelOf(L) {
  if (L.bonus || L.endless) return null;
  if (L.num < 10) return LEVEL_BY_ID[L.world + '-' + (L.num + 1)];
  return L.world < 7 ? LEVEL_BY_ID[(L.world + 1) + '-1'] : null;
}
function currentWorld() { let w = 1; for (let i = 2; i <= 7; i++) if (worldUnlocked(i)) w = i; return w; }

// Was bekommt der Spieler mit in ein Level?
function playerUpgrades() { return Object.assign({}, SAVE.upg); }
function playerItems() { return Object.assign({}, SAVE.items); }
function consumeItem(kind) { if (SAVE.items[kind] > 0) { SAVE.items[kind]--; persist(); } }

// ---------- Ergebnis eines Levels ----------
function applyResult(L, game) {
  const res = game.result();
  const out = { won: res.won, stars: [false, false, false], newStars: 0, taler: 0, coins: res.coins, plant: null, cosmetic: null, first: false, ach: [], waves: game.waveIdx };
  const T = SAVE.tot;
  T.plays++; T.kills += res.stats.kills; T.sun += res.stats.sun; T.reflected += res.stats.reflected; T.chomped += res.stats.chomped; T.frogs += res.stats.frogs;
  T.magnet += game.magnetCount || 0;
  T.mowerMax = Math.max(T.mowerMax, ...game.mowers.map(m => m.kills));
  for (const e of Object.keys(game.seenNow || {})) SAVE.seenE[e] = 1;
  if (L.boss) SAVE.seenB[L.boss] = 1;
  if (L.endless) {
    const w = game.waveIdx;
    out.endlessBest = w > T.endlessBest;
    T.endlessBest = Math.max(T.endlessBest, w);
    out.taler = Math.round(w * 9) + res.coins;
    SAVE.taler += out.taler;
    out.ach = checkAchievements({ L, game, out });
    persist();
    return out;
  }
  if (res.won) {
    T.wins++;
    if (L.variant === 'conveyor') T.conveyorWins++;
    if (L.bonus) T.bonusWins++;
    out.stars = [true, res.mowersLost === 0, res.plantsLost <= 2];
    const n = out.stars.filter(Boolean).length;
    const before = starsOf(L.id);
    out.newStars = Math.max(0, n - before);
    SAVE.stars[L.id] = Math.max(before, n);
    out.first = !isDone(L.id);
    SAVE.done[L.id] = 1;
    if (out.first) {
      out.taler = (L.reward && L.reward.taler) || (40 + L.world * 15 + L.num * 3);
      if (L.reward && L.reward.plant && !SAVE.owned.includes(L.reward.plant)) { SAVE.owned.push(L.reward.plant); SAVE.fresh.push(L.reward.plant); out.plant = L.reward.plant; }
      if (L.bonus) { const c = COSMETICS.find(c => c.bonus === L.id); if (c && !SAVE.cosm.owned.includes(c.id)) { SAVE.cosm.owned.push(c.id); out.cosmetic = c; } }
    } else out.taler = 15 + L.world * 5;
    out.taler += out.newStars * 10 + res.coins;
  } else {
    out.taler = res.coins;
  }
  SAVE.taler += out.taler;
  out.ach = checkAchievements({ L, game, out });
  persist();
  return out;
}

// ---------- Laden ----------
const SHOP = {
  slotCosts: [450, 1000, 1800, 3000],          // Slot 7..10
  sunCosts: [300, 750, 1500],                   // +25 Startsonne je Stufe
  items: {
    frost: { name: 'Frostblitz', cost: 150, desc: 'Friert einmal pro Level alle Matschlinge 4 s lang ein.' },
    bomb: { name: 'Notbombe', cost: 200, desc: 'Räumt einmal pro Level eine ganze Reihe ab.' },
    mower: { name: 'Extra-Rasenflitzer', cost: 120, desc: 'Stellt einmal pro Level einen verbrauchten Rasenflitzer wieder hin.' },
  },
  itemMax: 5,
};
const COSMETICS = [
  { id: 'mower:red', kind: 'mower', val: 'red', name: 'Roter Flitzer', cost: 0 },
  { id: 'mower:blue', kind: 'mower', val: 'blue', name: 'Blauer Blitz', cost: 400 },
  { id: 'mower:mint', kind: 'mower', val: 'mint', name: 'Minz-Mäher', cost: 900 },
  { id: 'mower:lila', kind: 'mower', val: 'lila', name: 'Lila Laune', cost: 0, bonus: 'B2-1' },
  { id: 'mower:gold', kind: 'mower', val: 'gold', name: 'Goldflitzer', cost: 2500 },
  { id: 'frame:classic', kind: 'frame', val: 'classic', name: 'Klassische Karten', cost: 0 },
  { id: 'frame:holz', kind: 'frame', val: 'holz', name: 'Holzkarten', cost: 500 },
  { id: 'frame:minze', kind: 'frame', val: 'minze', name: 'Minzkarten', cost: 0, bonus: 'B1-1' },
  { id: 'frame:nacht', kind: 'frame', val: 'nacht', name: 'Nachtkarten', cost: 0, bonus: 'B3-1' },
  { id: 'frame:gold', kind: 'frame', val: 'gold', name: 'Goldkarten', cost: 0, bonus: 'B5-1' },
  { id: 'frame:regenbogen', kind: 'frame', val: 'regenbogen', name: 'Regenbogenkarten', cost: 0, bonus: 'B7-2' },
];
function upgradeCost(id) { const l = SAVE.upg[id] || 0; return l >= UPGRADE.maxLevel ? null : UPGRADE.costs[l]; }
function buy(kind, id) {
  let cost = 0, apply = null;
  if (kind === 'upg') { cost = upgradeCost(id); if (cost == null || !SAVE.owned.includes(id)) return false; apply = () => { SAVE.upg[id] = (SAVE.upg[id] || 0) + 1; SAVE.tot.upgrades++; }; }
  else if (kind === 'slot') { if (SAVE.slots >= 10) return false; cost = SHOP.slotCosts[SAVE.slots - 6]; apply = () => SAVE.slots++; }
  else if (kind === 'sun') { if (SAVE.sunUp >= SHOP.sunCosts.length) return false; cost = SHOP.sunCosts[SAVE.sunUp]; apply = () => SAVE.sunUp++; }
  else if (kind === 'item') { if (SAVE.items[id] >= SHOP.itemMax) return false; cost = SHOP.items[id].cost; apply = () => SAVE.items[id]++; }
  else if (kind === 'cosm') { const c = COSMETICS.find(c => c.id === id); if (!c || SAVE.cosm.owned.includes(id) || c.bonus) return false; cost = c.cost; apply = () => SAVE.cosm.owned.push(id); }
  if (SAVE.taler < cost) return false;
  SAVE.taler -= cost; apply();
  checkAchievements({});
  persist();
  return true;
}

// ---------- Erfolge ----------
const ACHIEVEMENTS = [
  { id: 'sieg1', name: 'Erste Ernte', desc: 'Gewinne dein erstes Level.', ok: () => SAVE.tot.wins >= 1 },
  { id: 'w1', name: 'Kronkorken-Sammler', desc: 'Besiege den Matschkönig.', ok: () => isDone('1-10') },
  { id: 'w2', name: 'Nachtwache', desc: 'Besiege die Nachtschatten-Hexe.', ok: () => isDone('2-10') },
  { id: 'w3', name: 'Teichretter', desc: 'Besiege die Teichkrake.', ok: () => isDone('3-10') },
  { id: 'w4', name: 'Schrottplatz', desc: 'Besiege den Schrott-Titan.', ok: () => isDone('4-10') },
  { id: 'w5', name: 'Tauwetter', desc: 'Besiege den Frostkaiser.', ok: () => isDone('5-10') },
  { id: 'w6', name: 'Sandmann', desc: 'Besiege Pharao Matschamun.', ok: () => isDone('6-10') },
  { id: 'w7', name: 'Gartenwächter', desc: 'Besiege Lavafürst Glutzahn.', ok: () => isDone('7-10') },
  { id: 'sun1', name: 'Sonnenkind', desc: 'Sammle insgesamt 1.000 Sonne.', ok: () => SAVE.tot.sun >= 1000 },
  { id: 'sun2', name: 'Sonnenkönig', desc: 'Sammle insgesamt 50.000 Sonne.', ok: () => SAVE.tot.sun >= 50000 },
  { id: 'kill1', name: 'Matschjäger', desc: 'Besiege 500 Matschlinge.', ok: () => SAVE.tot.kills >= 500 },
  { id: 'kill2', name: 'Matsch-Meister', desc: 'Besiege 5.000 Matschlinge.', ok: () => SAVE.tot.kills >= 5000 },
  { id: 'star3', name: 'Blitzblank', desc: 'Schaffe ein Level mit drei Sternen.', ok: () => Object.values(SAVE.stars).some(s => s >= 3) },
  { id: 'star30', name: 'Sternensammler', desc: 'Sammle 30 Sterne.', ok: () => totalStars() >= 30 },
  { id: 'star150', name: 'Sternenhimmel', desc: 'Sammle 150 Sterne.', ok: () => totalStars() >= 150 },
  { id: 'mow5', name: 'Rasenmäher-Rodeo', desc: 'Ein Rasenflitzer erwischt 5 Matschlinge auf einmal.', ok: () => SAVE.tot.mowerMax >= 5 },
  { id: 'mirror', name: 'Zurück zum Absender', desc: 'Wirf 25 Geschosse mit der Spiegelblume zurück.', ok: () => SAVE.tot.reflected >= 25 },
  { id: 'chomp', name: 'Vielfraß', desc: 'Die Schnappdistel verschlingt 50 Matschlinge.', ok: () => SAVE.tot.chomped >= 50 },
  { id: 'magnet', name: 'Hutsammler', desc: 'Die Magnetblume klaut 30 Hüte, Eimer und Türen.', ok: () => SAVE.tot.magnet >= 30 },
  { id: 'band', name: 'Fließbandarbeiter', desc: 'Gewinne 3 Förderband-Level.', ok: () => SAVE.tot.conveyorWins >= 3 },
  { id: 'end10', name: 'Regenfest', desc: 'Überstehe 10 Wellen im Dauerregen.', ok: () => SAVE.tot.endlessBest >= 10 },
  { id: 'end30', name: 'Unwetter-Legende', desc: 'Überstehe 30 Wellen im Dauerregen.', ok: () => SAVE.tot.endlessBest >= 30 },
  { id: 'upg', name: 'Gut investiert', desc: 'Kaufe dein erstes Upgrade.', ok: () => SAVE.tot.upgrades >= 1 },
  { id: 'max', name: 'Vollausbau', desc: 'Bringe eine Pflanze auf Stufe 5.', ok: () => Object.values(SAVE.upg).some(l => l >= 5) },
  { id: 'all', name: 'Botaniker', desc: 'Schalte alle 28 Pflanzen frei.', ok: () => SAVE.owned.length >= PLANT_IDS.length },
  { id: 'bonus', name: 'Extrarunde', desc: 'Gewinne ein Bonus-Level.', ok: () => SAVE.tot.bonusWins >= 1 },
  { id: 'close', name: 'Haaresbreite', desc: 'Gewinne ein Level, obwohl 3 Rasenflitzer losfahren mussten.', ok: c => c.out && c.out.won && c.game && c.game.result().mowersLost >= 3 },
  { id: 'frog', name: 'Froschkönig', desc: 'Lass einen Zauberer-Matschling seinen eigenen Zauber abbekommen.', ok: c => c.game && c.game.frogBack > 0 },
];
function checkAchievements(ctx) {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (SAVE.ach[a.id]) continue;
    let ok = false; try { ok = a.ok(ctx); } catch (e) { ok = false; }
    if (ok) { SAVE.ach[a.id] = Date.now(); got.push(a); }
  }
  for (const a of got) showAchievement(a);
  return got;
}

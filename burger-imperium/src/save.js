// =============================================================================
// save.js – Spielstand in localStorage (mit Versionsnummer), Autosave,
// Migration, Offline-Zeitstempel.
// =============================================================================
import { SAVE_KEY, SAVE_VERSION, ECON, REPUTATION } from './config.js';
import { KLASSIKER } from './menu.js';

export function newLoc(id, extra = {}) {
  return {
    id,
    level: 1,
    built: {},          // Stations-ID -> true
    builds: {},         // Bauplatz-ID -> true (fertig)
    paid: {},           // Bauplatz-ID -> bereits eingezahlt
    upgrades: {},       // Stations-ID -> { tempo, kapazitaet, gewinn }
    workers: [],        // { id, role, station, up: { tempo, produktion, kapazitaet } }
    manager: false,
    storage: {},        // Zutat -> Menge
    supply: {},         // Stations-ID -> { Zutat -> Menge }
    deliveries: [],     // offene Bestellungen { id, items: [{ing, n}], eta }
    crates: [],         // Kisten in der Lieferzone { ing, n }
    autoReorder: {},    // Zutat -> Mindestbestand
    autoReorderOn: false,
    menu: { burgers: ['klassiker'], prices: {}, combo: { on: false, discount: 0.1 } },
    reputation: REPUTATION.START,
    effects: { serveSlots: 1, queueCap: 0, spawnMul: 1 },
    stats: {},
    counterItems: {},
    stationItems: {},
    rate: 0,            // gemessener Gewinn pro Minute (für passives Einkommen)
    ...extra,
  };
}

export function newState() {
  let reduced = false;
  try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* egal */ }
  return {
    v: SAVE_VERSION,
    name: null,
    money: ECON.START_MONEY,
    totalEarned: 0,
    current: 'van',
    player: { tempo: 0, kapazitaet: 0 },
    locs: { van: newLoc('van') },
    recipes: { klassiker: { ...KLASSIKER } },
    recipeOrder: ['klassiker'],
    achievements: {},
    milestones: {},
    counters: { sold: 0, burgers: 0, customers: 0, rejected: 0 },
    stars: 0,
    franchise: { points: 0, total: 0, perks: {} },
    branchesOpen: [],
    garage: { van: false },
    tutorial: {},
    settings: { sound: true, music: false, reducedMotion: reduced, motionFromDevice: reduced, shake: false, quality: 'auto' },
    flags: {},          // einmalige Hinweise (Home-Bildschirm, Stumm-Schalter)
    playTime: 0,
    t: Date.now(),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return migrate(s);
  } catch (e) {
    console.warn('Spielstand konnte nicht geladen werden', e);
    return null;
  }
}

function migrate(s) {
  if (!s || typeof s !== 'object') return null;
  const base = newState();
  // fehlende Felder ergänzen (vorwärtskompatibel)
  for (const k in base) if (!(k in s)) s[k] = base[k];
  for (const id in s.locs) {
    const l = s.locs[id], nl = newLoc(id);
    for (const k in nl) if (!(k in l)) l[k] = nl[k];
    for (const k in nl.effects) if (!(k in l.effects)) l.effects[k] = nl.effects[k];
  }
  if (!s.recipes.klassiker) s.recipes.klassiker = { ...KLASSIKER };
  // Version 1 -> 2: Bildschirm-Wackeln standardmäßig aus, nie zusammen mit
  // "Bewegung reduzieren"; Hinweis-Flags
  if ((s.v || 1) < 2) {
    s.settings.shake = false;
    s.settings.motionFromDevice = !!s.settings.reducedMotion && (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
    s.flags = s.flags || {};
  }
  if (s.settings.reducedMotion) s.settings.shake = false;
  s.v = SAVE_VERSION;
  return s;
}

export function saveState(state) {
  try {
    state.t = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch (e) {
    return false;
  }
}

export function clearState() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* egal */ } }

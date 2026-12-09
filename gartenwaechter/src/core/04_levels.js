// Welten, 70 Level, 14 Bonus-Level, Endlosmodus und der Wellengenerator.
const WORLDS = [
  null,
  { id: 1, key: 'garden', name: 'Sonniger Garten', sky: 10, boss: 'matschkoenig', mower: 'Rasenflitzer', sub: 'Wo alles anfängt – mit Sonne satt.' },
  { id: 2, key: 'night', name: 'Nachtgarten', sky: 0, night: true, graves: true, boss: 'hexe', mower: 'Rasenflitzer', sub: 'Keine Himmelssonne, dafür Gräber und Glühwürmchen.' },
  { id: 3, key: 'pond', name: 'Teichgarten', sky: 10, water: [2, 3], boss: 'krake', mower: 'Rasenflitzer', sub: 'Zwei Wasserreihen: ohne Seerose geht nichts.' },
  { id: 4, key: 'roof', name: 'Dachterrasse', sky: 11, roof: true, boss: 'titan', mower: 'Dachfeger', sub: 'Blumentöpfe nötig, gerade Schüsse prallen an der Kante ab.' },
  { id: 5, key: 'frost', name: 'Frostfeld', sky: 11, ice: true, boss: 'frostkaiser', mower: 'Schneeflitzer', sub: 'Eisfelder bremsen deine Pflanzen. Feuer taut sie auf.' },
  { id: 6, key: 'desert', name: 'Wüstenoase', sky: 20, oasis: true, gusts: true, boss: 'pharao', mower: 'Sandflitzer', sub: 'Wenig Himmelssonne, dafür Oasen und Sandböen.' },
  { id: 7, key: 'volcano', name: 'Vulkaninsel', sky: 12, lava: true, boss: 'glutzahn', mower: 'Glutflitzer', sub: 'Lava blockiert Felder. Das große Finale.' },
];

// Neue Gegner je Welt: [Levelnummer, Gegner]
const WORLD_INTROS = {
  1: [[1, 'matschling'], [2, 'huetchen'], [4, 'eimer'], [6, 'laeufer'], [7, 'zeitung']],
  2: [[2, 'tuer'], [4, 'disco'], [6, 'schleimblase'], [8, 'heiler']],
  3: [[1, 'taucher'], [3, 'ballon'], [6, 'maulwurf']],
  4: [[2, 'schleuder'], [7, 'gigant']],
  5: [[2, 'eisbahn']],
  6: [[1, 'mumie'], [3, 'sandsturm']],
  7: [[1, 'lava'], [4, 'zauberer']],
};
// Varianten je Welt: Levelnummer -> Variante
const WORLD_VARIANTS = {
  1: { 5: 'conveyor', 8: 'preset' }, 2: { 5: 'preset', 8: 'conveyor' }, 3: { 5: 'conveyor', 8: 'survival' },
  4: { 5: 'preset', 8: 'conveyor' }, 5: { 5: 'conveyor', 8: 'survival' }, 6: { 5: 'preset', 8: 'conveyor' }, 7: { 5: 'survival', 8: 'conveyor' },
};
const VARIANT_NAMES = { normal: 'Normal', conveyor: 'Förderband', preset: 'Vorgegebene Pflanzen', survival: 'Überleben', boss: 'Boss', bonus: 'Bonus', endless: 'Endlos' };

// Feste Decks für Förderband- und Vorgabe-Level (Pflanze: Gewicht)
const SPECIAL_DECKS = {
  '1-5': { name: 'Förderband-Fest', deck: { kernspucker: 4, knollenwall: 1.4, knallknolle: 1.2, kirschknaller: 0.7 } },
  '1-8': { name: 'Knobelbeet', deck: ['strahlblume', 'kernspucker', 'eisbeere', 'knollenwall', 'knallknolle', 'kirschknaller'], sun: 100 },
  '2-5': { name: 'Pilzparty', deck: ['sporling', 'gluehpilz', 'strahlblume', 'knollenwall', 'schnappdistel', 'knallknolle'], sun: 150 },
  '2-8': { name: 'Nachtschicht am Band', deck: { sporling: 3, doppelspucker: 1.5, gluehpilz: 1, knollenwall: 1.2, dornenteppich: 1, schnappdistel: 0.8, kirschknaller: 0.5 } },
  '3-5': { name: 'Schwimmendes Band', deck: { seerose: 2.5, kernspucker: 2.5, rankenwuerger: 1, klebemoos: 1, knollenwall: 1, eisbeere: 1, kirschknaller: 0.5 } },
  '4-5': { name: 'Topfschlacht', deck: ['strahlblume', 'katapult', 'bumerang', 'magnetblume', 'knollenwall', 'kirschknaller'], sun: 150 },
  '4-8': { name: 'Dachdecker-Band', deck: { katapult: 3, bumerang: 2, kuerbisschild: 1, magnetblume: 1, knollenwall: 1, summblume: 1, kirschknaller: 0.6 } },
  '5-5': { name: 'Eiskaltes Band', deck: { feuerpfeffer: 1.2, doppelspucker: 2.5, wirbelwind: 0.8, heilkraut: 1, knollenwall: 1.4, eisbeere: 1.5, dornenteppich: 1 } },
  '6-5': { name: 'Oasen-Rätsel', deck: ['strahlblume', 'kaktus', 'traenenzwiebel', 'feuerpfeffer', 'katapult', 'knollenwall', 'gluehpilz'], sun: 150 },
  '6-8': { name: 'Karawanen-Band', deck: { kaktus: 3, katapult: 2, feuerpfeffer: 1, traenenzwiebel: 1, kuerbisschild: 1, spiegelblume: 1, knollenwall: 1 } },
  '7-8': { name: 'Glutband', deck: { eisbeere: 3, gewitter: 1.2, klebemoos: 1.2, kaktus: 2, spiegelblume: 1, knollenwall: 1.4, kirschknaller: 0.8 } },
};

// Grundgerüst aller Gegner aus früheren Welten (Gewicht im Pool)
function poolFor(world, num) {
  const pool = {};
  for (let w = 1; w <= world; w++) {
    for (const [n, e] of WORLD_INTROS[w]) {
      if (w === world && n > num) continue;
      let weight = w === world ? 1.6 : 0.9;
      if (e === 'matschling') weight = 3;
      if (e === 'huetchen') weight = 2.2;
      if (e === 'eimer') weight = 1.1;
      if (e === 'gigant') weight = w === world ? 0.35 : 0.25;
      if (e === 'disco' || e === 'eisbahn') weight *= 0.6;
      pool[e] = weight;
    }
  }
  // Weltregeln: Taucher nur im Teich, Maulwürfe nicht auf dem Dach
  if (world !== 3) delete pool.taucher;
  if (world === 4) delete pool.maulwurf;
  return pool;
}

const LEVELS = [];
const LEVEL_BY_ID = {};
function addLevel(L) { LEVELS.push(L); LEVEL_BY_ID[L.id] = L; return L; }

for (let w = 1; w <= 7; w++) {
  const W = WORLDS[w];
  for (let n = 1; n <= 10; n++) {
    const id = w + '-' + n;
    const variant = n === 10 ? 'boss' : (WORLD_VARIANTS[w][n] || 'normal');
    let rows = [0, 1, 2, 3, 4];
    if (w === 1 && n === 1) rows = [2];
    else if (w === 1 && n <= 3) rows = [1, 2, 3];
    const intro = (WORLD_INTROS[w].find(x => x[0] === n) || [])[1] || null;
    const L = {
      id, world: w, num: n, variant, rows,
      name: (SPECIAL_DECKS[id] && SPECIAL_DECKS[id].name) || (variant === 'boss' ? BOSSES[W.boss].name : W.name + ' ' + n),
      waves: variant === 'survival' ? 15 : Math.min(16, (w === 1 ? 3 : 6) + n + (w > 2 ? 1 : 0)),
      flags: variant === 'survival' ? 5 : n <= 3 ? 1 : n <= 7 ? 2 : 3,
      pool: poolFor(w, n), intro,
      startSun: w === 1 && n === 1 ? 150 : variant === 'boss' ? 250 + 25 * w : W.roof ? 150 : W.night ? 100 : 50,
      firstWave: w === 1 && n <= 2 ? 24 : W.roof ? 22 : 18,
      reward: PLANT_REWARDS[id] ? { plant: PLANT_REWARDS[id] } : { taler: 60 + w * 20 + n * 6 },
      boss: variant === 'boss' ? W.boss : null,
    };
    if (w === 1 && n === 1) { L.waves = 4; L.pool = { matschling: 1 }; }
    if (w === 1 && n === 2) L.waves = 6;
    if (SPECIAL_DECKS[id]) {
      const sd = SPECIAL_DECKS[id];
      if (variant === 'conveyor') L.belt = sd.deck; else { L.deck = sd.deck; L.startSun = sd.sun; }
    }
    if (w === 1 && n <= 3) L.autoDeck = true; // Tutorial-Level: keine Samenauswahl
    if (n === 10) L.reward = Object.assign({ taler: 250 + w * 50 }, PLANT_REWARDS[id] ? { plant: PLANT_REWARDS[id] } : {});
    addLevel(L);
  }
}

// Bonus-Level: je Welt zwei, mit Sonderregeln
const BONUS_DEFS = [
  { w: 1, k: 1, name: 'Sonnenregen', desc: 'Himmelssonne alle 3 s – aber doppelt so viele Matschlinge.', rules: { sky: 3, budget: 2.1 } },
  { w: 1, k: 2, name: 'Bombenstimmung', desc: 'Nur Knallknolle, Kirschknaller, Strahlblume und Knollenwall.', deck: ['strahlblume', 'knallknolle', 'kirschknaller', 'knollenwall'], sun: 150, rules: { cdMul: 0.5 } },
  { w: 2, k: 1, name: 'Nur Pilze', desc: 'Sporling und Glühpilz kommen vom Förderband. Sonst nichts.', belt: { sporling: 4, gluehpilz: 1.2 }, rules: {} },
  { w: 2, k: 2, name: 'Dauer-Gewitter', desc: 'Alle paar Sekunden schlägt ein Blitz ein – in Matschlinge und Pflanzen.', rules: { storm: 3.2 } },
  { w: 3, k: 1, name: 'Reihen-Roulette', desc: 'Matschlinge hüpfen ständig die Reihe.', rules: { roulette: 1 } },
  { w: 3, k: 2, name: 'Glasgarten', desc: 'Pflanzen haben nur halbes Leben, dafür gibt es doppelte Sonne.', rules: { plantHp: 0.5, sunMul: 2 } },
  { w: 4, k: 1, name: 'Riesen-Ansturm', desc: 'Nur Giganten. Viele Giganten.', deck: ['strahlblume', 'katapult', 'bumerang', 'knollenwall', 'kirschknaller', 'kuerbisschild', 'summblume'], sun: 400, pool: { gigant: 1 }, rules: { budget: 0.55 } },
  { w: 4, k: 2, name: 'Mäherlos', desc: 'Keine Rasenflitzer. Kein Netz, kein doppelter Boden.', rules: { noMowers: 1 } },
  { w: 5, k: 1, name: 'Turbo-Matsch', desc: 'Alle Matschlinge sind 70 % schneller, aber zerbrechlicher.', rules: { speed: 1.7, enemyHp: 0.6 } },
  { w: 5, k: 2, name: 'Eiszeit', desc: 'Der ganze Garten ist vereist. Feuerpfeffer kommen gratis vom Band.', belt: { feuerpfeffer: 1, doppelspucker: 2, eisbeere: 1, knollenwall: 1.2, kaktus: 1.5 }, rules: { allIce: 1 } },
  { w: 6, k: 1, name: 'Nebelsturm', desc: 'Dichter Nebel über der rechten Gartenhälfte. Glühpilze lichten ihn.', rules: { fog: 1 } },
  { w: 6, k: 2, name: 'Kleinkram', desc: 'Nur Pflanzen bis 100 Sonne erlaubt.', rules: { maxCost: 100 } },
  { w: 7, k: 1, name: 'Ballon-Fest', desc: 'Der Himmel ist voller Ballon-Matschlinge.', pool: { ballon: 3, matschling: 1, huetchen: 1 }, rules: {} },
  { w: 7, k: 2, name: 'Letztes Gefecht', desc: 'Sieben Flaggen, alle Matschlinge, keine Pause.', rules: { survival: 7 } },
];
const BONUS_LEVELS = [];
for (const b of BONUS_DEFS) {
  const id = 'B' + b.w + '-' + b.k;
  const W = WORLDS[b.w];
  const surv = b.rules.survival;
  const L = {
    id, world: b.w, num: 10 + b.k, bonus: b.k, variant: b.belt ? 'conveyor' : surv ? 'survival' : b.deck ? 'preset' : 'normal',
    name: b.name, desc: b.desc, rows: [0, 1, 2, 3, 4],
    waves: surv ? surv * 3 : 12, flags: surv ? surv : 3,
    pool: b.pool || poolFor(b.w, 10), intro: null, startSun: b.sun || (W.roof ? 150 : W.night ? 100 : 75), firstWave: 18,
    rules: b.rules, belt: b.belt || null, deck: b.deck || null,
    starsNeeded: b.k === 1 ? 15 : 24,
    reward: { taler: 300 + b.w * 40, cosmetic: true },
  };
  BONUS_LEVELS.push(L); addLevel(L);
}

// Endlosmodus „Dauerregen“
const ENDLESS = {
  id: 'endlos', world: 1, num: 0, variant: 'endless', name: 'Dauerregen', endless: true, rows: [0, 1, 2, 3, 4],
  waves: 9999, flags: 9999, pool: null, startSun: 150, firstWave: 18, reward: {}, rules: {},
};
LEVEL_BY_ID.endlos = ENDLESS;

// Gewünschte Gewinnquote der Standard-Bot-Strategie (Abschnitt 11)
function targetWinRate(L) {
  if (L.endless) return null;
  if (L.bonus) return 0.6;
  if (L.num === 10) return 0.4;
  const first = L.world === 1 ? 0.95 : 0.85;
  return first + (0.55 - first) * (L.num - 1) / 8;
}

// Wellen bauen (deterministisch je Level). Ergebnis: [{flag, spawns:[{e,row,delay}]}]
function levelGeometry(L) {
  const W = WORLDS[L.world];
  const water = W.water ? W.water.filter(r => L.rows.includes(r)) : [];
  return { rows: L.rows, water };
}
function buildWaves(L, diff, seed) {
  const rng = makeRng(seed);
  const W = WORLDS[L.world];
  const geo = levelGeometry(L);
  const N = L.waves;
  const per = Math.max(1, Math.round(N / L.flags));
  const rowF = 0.35 + 0.65 * (L.rows.length / 5);
  const base = (0.55 + 0.22 * (L.world - 1)) * rowF;
  const growth = (0.42 + 0.1 * (L.world - 1)) * rowF;
  const budgetMul = (L.rules && L.rules.budget) || 1;
  const pool = Object.entries(L.pool || {}).map(([e, w]) => ({ e, w }));
  const introWave = L.intro ? Math.min(N, L.world === 1 && L.num === 1 ? 1 : 2) : 0;
  const waves = [];
  const lastRow = [];
  let wr = rng; // Zufallsstrom der aktuellen Welle
  const pickRow = (e) => {
    const d = ENEMIES[e];
    let opts = geo.rows.slice();
    if (d.diver) opts = geo.water.slice();
    else if (d.digger || d.vehicle || d.giant || e === 'schleuder') { const o = opts.filter(r => !geo.water.includes(r)); if (o.length) opts = o; }
    if (!opts.length) opts = geo.rows.slice();
    // gleichmäßig verteilen: Reihen, die zuletzt dran waren, seltener
    const r = wr.weighted(opts, r => 1 / (1 + (lastRow.filter(x => x === r).length) * 1.5));
    lastRow.push(r); if (lastRow.length > geo.rows.length) lastRow.shift();
    return r;
  };
  for (let i = 1; i <= N; i++) {
    // eigener Zufallsstrom je Welle: ändert sich das Budget, bleiben die anderen Wellen gleich (glattere Kalibrierung)
    wr = makeRng((seed ^ Math.imul(i, 0x9E3779B1)) >>> 0);
    const flag = !L.noFlags && (i % per === 0 || i === N);
    let budget = diff * budgetMul * (base + growth * i);
    if (flag) budget = budget * 2.3 + 1.5;
    const spawns = [];
    let delay = 0;
    const add = e => { spawns.push({ e, row: pickRow(e), delay }); delay += flag ? wr.range(0.25, 0.9) : wr.range(0.8, 2.6); };
    if (flag) { add('fahne'); budget -= 1; }
    if (i === introWave && L.intro) { add(L.intro); budget -= ENEMIES[L.intro].cost; }
    let guard = 0;
    while (budget > 0.45 && guard++ < 200) {
      const cands = pool.filter(p => ENEMIES[p.e].cost <= budget + 0.6 && (!(ENEMIES[p.e].diver) || geo.water.length));
      if (!cands.length) break;
      // frühe Wellen bevorzugen billige Gegner
      const pick = wr.weighted(cands, p => p.w * (i < N * 0.3 ? 1 / ENEMIES[p.e].cost : 1));
      add(pick.e); budget -= ENEMIES[pick.e].cost;
    }
    if (!spawns.length) add('matschling');
    waves.push({ flag, spawns });
  }
  return waves;
}

// Gegnertypen, die im Level vorkommen (für die Vorschau in der Samenauswahl)
function levelEnemyTypes(L) {
  if (L.endless) return ['matschling', 'huetchen', 'eimer', 'laeufer', 'zeitung', 'ballon', 'tuer', 'gigant'];
  const s = new Set(Object.keys(L.pool || {}));
  if (L.intro) s.add(L.intro);
  return [...s].filter(e => !ENEMIES[e].minion);
}

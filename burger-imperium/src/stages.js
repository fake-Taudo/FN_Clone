// =============================================================================
// stages.js – Etappen als reine Daten: Maps, Stationen, Bauplätze, Level.
// Alle Positionen in Kacheln (1 Kachel = VIEW.TILE Welt-Einheiten).
// Rechtecke: [x, y, breite, tiefe]
// =============================================================================

// Markenfarben des Spielers (eigene Farbwelt, keine Anlehnung an echte Ketten)
export const BRAND = { main: '#FF3B30', accent: '#00C7BE', light: '#FFF6D6', dark: '#2B2D42' };

// Etappen-Reihenfolge und Aufstiegsbedingungen
export const STAGE_ORDER = ['van', 'bude', 'restaurant'];

export const STAGES = {
  // ===========================================================================
  // Etappe 1: Burger-Van auf dem Supermarkt-Parkplatz
  // ===========================================================================
  van: {
    id: 'van',
    name: 'Burger-Van',
    short: 'Van',
    outskirtsRoad: true,
    place: 'Supermarkt-Parkplatz',
    maxLevel: 5,
    priceLevel: 1,
    costMul: 1,
    burgerSlots: 2,
    maxLayers: 5,
    next: { stage: 'bude', level: 5, cost: 15000, text: 'Eigene Burgerbude kaufen' },
    size: [24, 18],
    supplier: 'roller',
    events: ['Supermarkt-Rabattaktion!', 'Mittagspause im Supermarkt!'],
    // Zutaten, die ab einem Level eingekauft werden müssen (vorher gratis)
    tracked: { 2: ['patty', 'broetchen', 'kartoffeln'], 4: ['kaese', 'salat', 'sauce'] },
    // Verfügbare Zutaten im Editor
    ingredients: ['patty', 'kaese', 'salat', 'sauce'],
    storageCap: 200,
    customerMix: { sparfuchs: 0.3, normalo: 0.45, feinschmecker: 0.1, goenner: 0.1, tourist: 0.05 },
    spawnBase: 4.6,
    camStart: [11, 10],
    playerStart: [10.5, 9.4],
    // Boden: Grundfläche + Bereiche (Reihenfolge = Zeichenreihenfolge)
    ground: [
      { type: 'asphalt', r: [0, 0, 24, 18] },
      { type: 'sidewalk', r: [0, 3.2, 24, 1.5] },
      { type: 'grass', r: [0, 0, 24, 0.4] },
      { type: 'grass', r: [0, 16.4, 24, 1.6] },
      { type: 'grass', r: [21.2, 4.7, 2.8, 2.2] },
      { type: 'van', r: [6.75, 7.6, 7.4, 4.0], dynamic: true },
    ],
    // Parkplatz-Linien: [x1, y1, x2, y2]
    lines: [
      ...[1, 2.6, 4.2].map(x => [x, 12.6, x, 15.4]),
      [1, 15.4, 5.8, 15.4],
      ...[18.4, 20, 21.6, 23.2].map(x => [x, 12.6, x, 15.4]),
      [18.4, 15.4, 23.2, 15.4],
      ...[15.2, 16.8, 18.4, 20].map(x => [x, 5.2, x, 7.6]),
    ],
    // Deko (Y-sortiert, mit Höhe). type bestimmt die Zeichnung in world.js
    decor: [
      { type: 'supermarket', r: [2, 0.3, 20, 2.9], h: 150 },
      { type: 'car', r: [1.15, 13.0, 1.3, 2.1], color: '#1E90FF' },
      { type: 'car', r: [4.35, 13.1, 1.3, 2.1], color: '#AF52DE' },
      { type: 'car', r: [18.55, 13.0, 1.3, 2.1], color: '#34C759' },
      { type: 'car', r: [21.75, 13.2, 1.3, 2.1], color: '#FF9500' },
      { type: 'car', r: [16.95, 5.4, 1.3, 2.1], color: '#FFD60A' },
      { type: 'cart', r: [6.2, 4.9, 0.7, 0.5] },
      { type: 'cart', r: [6.9, 4.9, 0.7, 0.5] },
      { type: 'cart', r: [10.6, 15.5, 0.7, 0.5] },
      { type: 'cartcorral', r: [5.9, 4.7, 2.2, 0.15] },
      { type: 'tree', r: [22.1, 5.2, 1, 1] },
      { type: 'tree', r: [0.4, 16.6, 1, 1] },
      { type: 'tree', r: [6, 16.7, 1, 1] },
      { type: 'tree', r: [13.5, 16.6, 1, 1] },
      { type: 'tree', r: [21, 16.7, 1, 1] },
      { type: 'lamp', r: [6.3, 15.9, 0.3, 0.3] },
      { type: 'lamp', r: [16.6, 15.9, 0.3, 0.3] },
      { type: 'bush', r: [3, 16.6, 1.3, 0.8] },
      { type: 'bush', r: [9.5, 16.8, 1.4, 0.8] },
      { type: 'bush', r: [17.5, 16.7, 1.3, 0.8] },
    ],
    // Gebäude-Teile des Standorts (Van-Karosserie)
    structure: [
      { type: 'wall', r: [6.75, 7.5, 7.5, 0.28], h: 78, color: '#FFF6D6', inner: true, part: 'vanBack' },
      { type: 'wall', r: [6.75, 7.78, 0.25, 2.2], h: 78, color: '#FFF6D6', part: 'vanSide' },
      { type: 'cab', r: [14.0, 7.6, 2.3, 4.0], h: 66, color: '#FFF6D6' },
      { type: 'vanfront', r: [6.75, 11.35, 7.25, 0.28], h: 26, color: '#FFF6D6' },
      { type: 'sign', r: [8.0, 7.5, 5.2, 0.28], z0: 78, h: 42 },
    ],
    // Zentrale Interaktions-Punkte
    counters: [
      // Ausgabefenster = Theke + Kasse in einem. zone = Stehbereich innen, display = Ablage
      { id: 'fenster', label: 'Ausgabefenster', zone: [10.6, 9.95, 3.2, 0.85], display: [10.7, 11.35, 3.1, 0.28], displayZ: 26, slots: [[12.2, 12.15], [11.1, 12.15], [13.3, 12.15]],
        queue: [[12.2, 12.15], [12.2, 14.1], [8.6, 14.1], [8.6, 16.3]], dir: 'up' },
    ],
    // Stationen (built: von Anfang an vorhanden)
    stations: [
      { id: 'grill', type: 'grill', r: [8.1, 7.8, 1.6, 0.85], zone: [8.1, 8.75, 1.6, 0.95], built: true, mode: 'burger' },
      { id: 'fryer', type: 'fryer', r: [10.05, 7.8, 1.25, 0.85], zone: [10.05, 8.75, 1.25, 0.95] },
      { id: 'drinks', type: 'drinks', r: [11.75, 7.78, 1.15, 0.85], zone: [11.75, 8.75, 1.15, 0.95] },
      { id: 'pc', type: 'pc', r: [7.08, 7.8, 0.85, 0.78], zone: [7.08, 8.75, 0.9, 0.95], label: 'Einkaufs-Laptop' },
      { id: 'board', type: 'board', r: [13.05, 7.78, 0.85, 0.3], zone: [13.0, 8.75, 0.95, 0.95], label: 'Menütafel' },
      { id: 'storage', type: 'storage', r: [4.55, 8.6, 1.4, 1.0], zone: [4.45, 9.7, 1.6, 0.95], label: 'Lagerkiste', cap: 200 },
      { id: 'delivery', type: 'delivery', r: [1.3, 8.2, 2.9, 2.6], zone: [1.3, 8.2, 2.9, 2.6], stop: [2.8, 11.7], road: [[-2, 11.9], [2.8, 11.7]], vehicle: 'roller' },
      { id: 'tables', type: 'tables', r: [16.8, 9.0, 3.6, 2.4], deco: true },
      { id: 'lights', type: 'lights', r: [7, 7.45, 7.2, 0.2], deco: true },
      { id: 'awning', type: 'awning', r: [10.4, 11.15, 3.6, 0.9], deco: true },
    ],
    // Bauplätze in Reihenfolge. after = Voraussetzung (id), level = Level nach dem Kauf
    builds: [
      { id: 'fryer', visual: 'station', name: 'Fritteuse', cost: 90, spot: 'station', unlock: 'fryer', icon: 'fries' },
      { id: 'drinks', visual: 'station', name: 'Getränkekühlschrank', cost: 200, spot: 'station', unlock: 'drinks', after: 'fryer', icon: 'drink' },
      { id: 'window2', visual: 'window', name: 'Größeres Fenster', cost: 330, spot: [14.9, 12.5], effect: { serveSlots: 2 }, after: 'drinks', icon: 'up', desc: 'Zwei Kunden gleichzeitig' },
      { id: 'queue2', visual: 'queue', name: 'Längere Schlange', cost: 420, spot: [14.9, 12.5], effect: { queueCap: 3 }, after: 'window2', icon: 'person', desc: 'Mehr Kunden warten' },
      { id: 'lvl2', visual: 'station', name: 'Level 2: Einkauf', cost: 650, spot: [14.9, 12.5], level: 2, unlock: ['pc', 'storage', 'delivery'], after: 'queue2', icon: 'star', desc: 'Laptop, Lagerkiste und Lieferant' },
      { id: 'tables', visual: 'station', name: 'Sonnenschirme', cost: 850, spot: [17.9, 12.5], unlock: 'tables', after: 'lvl2', icon: 'star', effect: { reputationBonus: 0.15, tables: 1 }, desc: 'Stehtische, Kunden bleiben' },
      { id: 'lvl3', visual: 'worker', name: 'Level 3: Auffüller', cost: 1000, spot: [14.9, 12.5], level: 3, hire: 'auffueller', after: 'lvl2', icon: 'star', desc: 'Erster Helfer bringt Zutaten' },
      { id: 'cashier', visual: 'worker', name: 'Kassierer', cost: 1400, spot: [14.9, 12.5], hire: 'kassierer', after: 'lvl3', icon: 'person', desc: 'Kassiert am Fenster' },
      { id: 'lvl4', visual: 'station', name: 'Level 4: Eigene Burger', cost: 1900, spot: [14.9, 12.5], level: 4, unlock: ['board'], after: 'cashier', icon: 'star', desc: 'Menütafel, Burger-Editor, neue Zutaten' },
      { id: 'lights', visual: 'station', name: 'Lichterkette', cost: 2200, spot: [17.9, 12.5], unlock: 'lights', after: 'lvl4', icon: 'star', effect: { reputationBonus: 0.15, spawnMul: 1.08 }, desc: 'Mehr Laufkundschaft' },
      { id: 'cook', visual: 'worker', name: 'Koch am Grill', cost: 2200, spot: [14.9, 12.5], hire: 'koch:grill', after: 'lvl4', icon: 'chef', desc: 'Brät und bringt Burger zum Fenster' },
      { id: 'awning', visual: 'station', name: 'Markise und Lackierung', cost: 2600, spot: [17.9, 12.5], unlock: 'awning', after: 'lights', icon: 'star', effect: { reputationBonus: 0.2, paint: 1, spawnMul: 1.08 }, desc: 'Der Van glänzt' },
      { id: 'cook2', visual: 'worker', name: 'Koch an der Fritteuse', cost: 2800, spot: [14.9, 12.5], hire: 'koch:fryer', after: 'cook', icon: 'chef', desc: 'Macht Pommes' },
      { id: 'lvl5', visual: 'tuning', name: 'Level 5: Van-Tuning', cost: 3600, spot: [14.9, 12.5], level: 5, after: 'cook2', icon: 'star', effect: { reputationBonus: 0.2, spawnMul: 1.1 }, desc: 'Maximalstufe, Umzug möglich' },
    ],
    // Kunden kommen und gehen hier
    spawns: [[12, 4.0], [-0.5, 15.2], [24.5, 11.8], [12.5, 18.5]],
    // Stehtische (Kunden essen dort kurz)
    tableSpots: [[17.3, 10.1], [18.9, 9.3], [18.2, 11.3], [19.9, 10.9]],
    // Ruheplatz für Helfer
    idle: [[9.6, 9.45]],
    vanParts: ['grill', 'fryer', 'drinks', 'pc', 'board', 'lights', 'awning'],
    spotAlt: [20.6, 12.5],
  },

  // ===========================================================================
  // Etappe 2: Eigene Burgerbude an einer Straßenecke (gekauft, nicht gemietet)
  // ===========================================================================
  bude: {
    id: 'bude',
    name: 'Burgerbude',
    short: 'Bude',
    place: 'Straßenecke',
    welcome: 'Willkommen in deiner eigenen Burgerbude!',
    maxLevel: 8,
    priceLevel: 5,
    costMul: 12,
    burgerSlots: 4,
    maxLayers: 7,
    next: { stage: 'restaurant', level: 8, cost: 250000, text: 'Restaurant mit Drive-in bauen' },
    size: [28, 20],
    supplier: 'transporter',
    events: ['Feierabend-Ansturm!', 'Straßenfest an der Ecke!'],
    tracked: { 1: ['patty', 'broetchen', 'kartoffeln', 'kaese', 'salat', 'sauce', 'getraenke', 'tomate', 'zwiebel', 'gurke', 'speck'], 3: ['eis'] },
    ingredients: ['patty', 'kaese', 'salat', 'sauce', 'tomate', 'zwiebel', 'gurke', 'speck'],
    customerMix: { sparfuchs: 0.3, normalo: 0.42, feinschmecker: 0.13, goenner: 0.1, tourist: 0.05 },
    spawnBase: 3.7,
    outside: '#5FBF3F',
    camStart: [12, 9],
    playerStart: [11.5, 8.2],
    levelText: ['', '', 'Der Lagerarbeiter räumt Lieferungen ein', 'Dessert-Station: Eisbecher auf der Karte', 'Saucen-Bar: Burger mit Sauce schmecken besser', 'Neue Beleuchtung lockt mehr Kunden', 'Verpackungen mit deinem Namen', 'Größerer Lagerraum', 'Maximalstufe: Ein Restaurant mit Drive-in ist möglich'],
    ground: [
      { type: 'grass', r: [0, 0, 28, 20] },
      { type: 'plaza', r: [0, 11.6, 28, 4.0] },
      { type: 'sidewalk', r: [0, 15.6, 28, 0.5] },
      { type: 'road', r: [0, 16.1, 28, 3.2], dash: true },
      { type: 'sidewalk', r: [0, 19.3, 28, 0.7] },
      { type: 'tiles', r: [6, 3.7, 12.1, 7.9] },
      { type: 'dark', r: [0.75, 3.7, 5.4, 7.9], color: '#C9CED8' },
      { type: 'plaza', r: [18.2, 3.5, 3.2, 8.1] },
    ],
    lines: [],
    decor: [
      { type: 'tree', r: [22.4, 4.2, 1, 1] }, { type: 'tree', r: [25.2, 6.2, 1, 1] }, { type: 'tree', r: [23.4, 9.3, 1, 1] },
      { type: 'tree', r: [26.5, 2.0, 1, 1] }, { type: 'tree', r: [2.0, 0.6, 1, 1] }, { type: 'tree', r: [19.6, 0.8, 1, 1] },
      { type: 'bush', r: [8, 1.6, 1.4, 0.8] }, { type: 'bush', r: [13, 1.5, 1.4, 0.8] }, { type: 'bush', r: [25.2, 10.5, 1.3, 0.8] },
      { type: 'bin', r: [5.75, 12.0, 0.45, 0.45] }, { type: 'bin', r: [18.4, 11.9, 0.45, 0.45] },
      { type: 'bench', r: [19.2, 5.5, 1.6, 0.5] },
      { type: 'lamp', r: [6.6, 15.2, 0.3, 0.3] }, { type: 'lamp', r: [20.8, 15.2, 0.3, 0.3] },
      { type: 'hydrant', r: [26.4, 15.0, 0.35, 0.35] },
    ],
    structure: [
      { type: 'wall', r: [5.9, 3.45, 12.3, 0.3], h: 88, color: '#FFF6D6', part: 'back' },
      { type: 'wall', r: [0.75, 3.45, 5.15, 0.3], h: 88, color: '#E6EAF1', part: 'back' },
      { type: 'wall', r: [0.5, 3.45, 0.25, 8.15], h: 88, color: '#E6EAF1' },
      { type: 'wall', r: [5.9, 3.75, 0.3, 4.6], h: 88, color: '#FFF6D6' },
      { type: 'wall', r: [5.9, 9.75, 0.3, 1.55], h: 88, color: '#FFF6D6' },
      { type: 'wall', r: [17.95, 3.45, 0.25, 8.15], h: 88, color: '#FFF6D6' },
      { type: 'lowwall', r: [0.5, 11.3, 1.7, 0.3], h: 26, color: '#E6EAF1' },
      { type: 'lowwall', r: [3.4, 11.3, 2.8, 0.3], h: 26, color: '#E6EAF1' },
      { type: 'counter', r: [6.2, 11.3, 8.1, 0.3], h: 26 },
      { type: 'lowwall', r: [15.6, 11.3, 2.6, 0.3], h: 26, color: '#FFF6D6' },
      { type: 'sign', r: [8.6, 3.45, 7, 0.3], z0: 88, h: 46 },
    ],
    counters: [
      { id: 'kasse', label: 'Kasse', zone: [8.6, 10.25, 4.4, 0.9], display: [8.6, 11.3, 4.6, 0.3], displayZ: 26,
        slots: [[10.8, 12.15], [9.6, 12.15], [12.0, 12.15]], queue: [[10.8, 12.15], [10.8, 14.5], [7.6, 14.5], [7.6, 15.4]] },
    ],
    stations: [
      { id: 'grill', type: 'grill', r: [6.9, 3.8, 1.5, 0.85], zone: [6.9, 4.75, 1.5, 0.95], built: true, mode: 'patty' },
      { id: 'grill2', type: 'grill', r: [8.65, 3.8, 1.5, 0.85], zone: [8.65, 4.75, 1.5, 0.95], mode: 'patty' },
      { id: 'assembly', type: 'assembly', r: [10.5, 3.8, 2.1, 0.85], zone: [10.5, 4.75, 2.1, 0.95], built: true },
      { id: 'fryer', type: 'fryer', r: [12.95, 3.8, 1.25, 0.85], zone: [12.95, 4.75, 1.25, 0.95], built: true },
      { id: 'drinks', type: 'drinks', r: [14.5, 3.78, 1.15, 0.85], zone: [14.5, 4.75, 1.15, 0.95], built: true },
      { id: 'dessert', type: 'dessert', r: [16.05, 3.8, 1.35, 0.85], zone: [16.05, 4.75, 1.35, 0.95] },
      { id: 'pc', type: 'pc', r: [0.85, 8.4, 0.85, 0.8], zone: [1.75, 8.35, 0.95, 0.95], built: true, label: 'Einkaufs-PC' },
      { id: 'board', type: 'board', r: [15.6, 7.6, 1.5, 0.3], zone: [15.7, 8.0, 1.3, 0.95], built: true, label: 'Menütafel' },
      { id: 'storage', type: 'storage', r: [1.0, 3.85, 4.6, 0.8], zone: [1.2, 4.8, 4.2, 0.95], built: true, label: 'Lagerraum', cap: 600, look: 'shelves' },
      { id: 'delivery', type: 'delivery', r: [0.6, 12.0, 4.7, 2.9], zone: [0.6, 12.0, 4.7, 2.9], built: true, stop: [3.0, 17.0], road: [[-3, 17.0], [3.0, 17.0]], vehicle: 'transporter' },
      { id: 'tables', type: 'tables', r: [19.6, 12.0, 6.4, 2.8], deco: true },
      { id: 'lights', type: 'lights', r: [6, 3.5, 12, 0.2], deco: true, z: 92 },
      { id: 'aufsteller', type: 'aufsteller', r: [16.0, 13.9, 0.9, 0.45], deco: true },
      { id: 'saucebar', type: 'saucebar', r: [12.7, 7.4, 1.6, 0.6], deco: true },
    ],
    builds: [
      { id: 'auffueller', visual: 'worker', name: 'Auffüller', cost: 800, spot: [16.8, 13.3], hire: 'auffueller', icon: 'person', desc: 'Bringt Zutaten aus dem Lagerraum' },
      { id: 'grill2', visual: 'station', name: 'Zweiter Grill', cost: 1200, spot: 'station', unlock: 'grill2', after: 'auffueller', icon: 'burger' },
      { id: 'koch1', visual: 'worker', name: 'Koch am Grill', cost: 1800, spot: [16.8, 13.3], hire: 'koch:grill', after: 'grill2', icon: 'chef' },
      { id: 'lvl2', visual: 'worker', name: 'Level 2: Lagerarbeiter', cost: 2600, spot: [16.8, 13.3], level: 2, hire: 'lagerarbeiter', after: 'koch1', icon: 'star' },
      { id: 'tables', visual: 'station', name: 'Sitzplätze draußen', cost: 3400, spot: [19.0, 13.3], unlock: 'tables', after: 'lvl2', icon: 'star', effect: { tables: 1, reputationBonus: 0.15 } },
      { id: 'kassierer', visual: 'worker', name: 'Kassierer', cost: 4200, spot: [16.8, 13.3], hire: 'kassierer', after: 'lvl2', icon: 'person' },
      { id: 'lvl3', visual: 'station', name: 'Level 3: Dessert-Station', cost: 5200, spot: 'station', unlock: 'dessert', level: 3, after: 'kassierer', icon: 'dessert' },
      { id: 'aufsteller', visual: 'station', name: 'Werbeaufsteller', cost: 6200, spot: [19.0, 13.3], unlock: 'aufsteller', after: 'tables', icon: 'star', effect: { spawnMul: 1.12 } },
      { id: 'koch2', visual: 'worker', name: 'Koch am Montage-Tisch', cost: 7200, spot: [16.8, 13.3], hire: 'koch:assembly', after: 'lvl3', icon: 'chef' },
      { id: 'lvl4', visual: 'station', name: 'Level 4: Saucen-Bar', cost: 8400, spot: [16.8, 13.3], level: 4, unlock: 'saucebar', after: 'koch2', icon: 'star', effect: { fairMul: 1.06 } },
      { id: 'koch3', visual: 'worker', name: 'Koch am zweiten Grill', cost: 9600, spot: [16.8, 13.3], hire: 'koch:grill2', after: 'lvl4', icon: 'chef' },
      { id: 'lvl5', visual: 'station', name: 'Level 5: Beleuchtung', cost: 11000, spot: [16.8, 13.3], level: 5, unlock: 'lights', after: 'koch3', icon: 'star', effect: { spawnMul: 1.1, reputationBonus: 0.15 } },
      { id: 'service', visual: 'worker', name: 'Service für Getränke', cost: 12500, spot: [16.8, 13.3], hire: 'service:drinks', after: 'lvl5', icon: 'drink' },
      { id: 'lvl6', visual: 'packaging', name: 'Level 6: Verpackungen', cost: 14000, spot: [16.8, 13.3], level: 6, after: 'service', icon: 'star', effect: { packaging: 1, fairMul: 1.05 } },
      { id: 'window3', visual: 'window', name: 'Dritter Kassenplatz', cost: 15500, spot: [16.8, 13.3], effect: { serveSlots: 3, queueCap: 3 }, after: 'lvl6', icon: 'up' },
      { id: 'lvl7', visual: 'shelf', name: 'Level 7: Größerer Lagerraum', cost: 17000, spot: [16.8, 13.3], level: 7, after: 'window3', icon: 'box', effect: { storageBonus: 400 } },
      { id: 'koch4', visual: 'worker', name: 'Koch an der Fritteuse', cost: 18500, spot: [16.8, 13.3], hire: 'koch:fryer', after: 'lvl7', icon: 'chef' },
      { id: 'lvl8', visual: 'bunting', name: 'Level 8: Bude komplett', cost: 21000, spot: [16.8, 13.3], level: 8, after: 'koch4', icon: 'star', effect: { spawnMul: 1.08, reputationBonus: 0.2 } },
    ],
    spawns: [[-0.6, 15.8], [28.6, 15.8], [14, 20.6], [28.6, 12.6], [-0.6, 13.4]],
    tableSpots: [[20.2, 13.0], [21.8, 14.3], [23.0, 12.9], [24.6, 14.2], [25.6, 12.9]],
    idle: [[12.3, 8.4]],
    buildParts: true,
    spotAlt: [16.8, 14.9],
  },

  // ===========================================================================
  // Etappe 3: Restaurant mit Drive-in (wird zum Stammhaus)
  // ===========================================================================
  restaurant: {
    id: 'restaurant',
    name: 'Restaurant mit Drive-in',
    short: 'Restaurant',
    place: 'Stammhaus an der Ausfallstraße',
    welcome: 'Willkommen in deinem Restaurant mit Drive-in!',
    maxLevel: 10,
    priceLevel: 18,
    costMul: 120,
    burgerSlots: 6,
    maxLayers: 9,
    next: { stage: 'worldmap', level: 10, cost: 0, text: 'Expansion: Weltkarte öffnen' },
    size: [36, 27],
    supplier: 'lieferwagen',
    supplierUpgrade: [{ level: 5, id: 'lkw' }],
    autoReorder: true, autoReorderLevel: 4,
    events: ['Familienwochenende!', 'Drive-in-Stau!'],
    tracked: { 1: ['patty', 'broetchen', 'kartoffeln', 'kaese', 'salat', 'sauce', 'getraenke', 'tomate', 'zwiebel', 'gurke', 'speck', 'eis', 'ei', 'jalapeno', 'avocado', 'pilze', 'premium'] },
    ingredients: ['patty', 'premium', 'kaese', 'salat', 'sauce', 'tomate', 'zwiebel', 'gurke', 'speck', 'ei', 'jalapeno', 'avocado', 'pilze'],
    customerMix: { sparfuchs: 0.22, normalo: 0.4, feinschmecker: 0.18, goenner: 0.15, tourist: 0.05 },
    spawnBase: 3.2, carBase: 6.0,
    startStock: 40,
    camStart: [17, 10],
    playerStart: [17, 8.6],
    levelText: ['', '', 'Das Drive-in-Fenster ist offen', 'Zweite Kasse', 'Auto-Nachbestellung am PC', 'Kühlraum und LKW', 'Salatbar', 'Eisstation', 'Lieferdienst mit Roller', 'Familienbereich', 'Maximalstufe: Die Expansion ist freigeschaltet'],
    ground: [
      { type: 'grass', r: [0, 0, 36, 27] },
      { type: 'road', r: [0, 0.6, 36, 3.0], dash: true },
      { type: 'asphalt', r: [0, 3.6, 5.8, 13.4] },
      { type: 'asphalt', r: [0, 17, 36, 6.6] },
      { type: 'road', r: [0, 23.6, 36, 3.0], dash: true },
      { type: 'asphalt', r: [26.4, 3.6, 2.6, 20] },
      { type: 'sidewalk', r: [5.8, 16.0, 20.6, 1.0] },
      { type: 'tiles', r: [6, 4.9, 20.2, 11.1] },
      { type: 'dark', r: [6, 8.0, 4.6, 8.0], color: '#D3D8E2' },
    ],
    lines: [
      ...[1, 3.4, 5.8, 8.2, 10.6, 19.4, 21.8, 24.2].map(x => [x, 18.4, x, 21.6]),
      [27.7, 4.2, 27.7, 7.6],
    ],
    decor: [
      { type: 'car', r: [1.7, 18.6, 1.3, 2.1], color: '#FF9500' },
      { type: 'car', r: [6.5, 18.7, 1.3, 2.1], color: '#1E90FF' },
      { type: 'car', r: [9.0, 18.6, 1.3, 2.1], color: '#AF52DE' },
      { type: 'car', r: [22.5, 18.7, 1.3, 2.1], color: '#34C759' },
      { type: 'tree', r: [30.5, 6.0, 1, 1] }, { type: 'tree', r: [33, 9.5, 1, 1] }, { type: 'tree', r: [31.2, 14.5, 1, 1] }, { type: 'tree', r: [34, 18.5, 1, 1] },
      { type: 'tree', r: [12.5, 3.75, 1, 0.6] }, { type: 'tree', r: [20.5, 3.75, 1, 0.6] },
      { type: 'bush', r: [30.6, 20.2, 1.4, 0.8] }, { type: 'bush', r: [33.2, 12.2, 1.4, 0.8] },
      { type: 'lamp', r: [13.4, 17.2, 0.3, 0.3] }, { type: 'lamp', r: [25.0, 17.2, 0.3, 0.3] }, { type: 'lamp', r: [29.4, 12.0, 0.3, 0.3] },
      { type: 'bin', r: [19.0, 16.2, 0.45, 0.45] }, { type: 'bin', r: [14.6, 16.2, 0.45, 0.45] },
      { type: 'orderpost', r: [29.1, 13.3, 0.6, 0.5] },
    ],
    structure: [
      { type: 'wall', r: [5.75, 4.6, 20.5, 0.3], h: 92, color: '#FFF6D6', part: 'back' },
      { type: 'wall', r: [5.5, 4.6, 0.25, 4.4], h: 92, color: '#FFF6D6' },
      { type: 'wall', r: [5.5, 10.6, 0.25, 5.4], h: 92, color: '#FFF6D6' },
      { type: 'wall', r: [26.25, 4.6, 0.25, 4.0], h: 92, color: '#FFF6D6' },
      { type: 'wall', r: [26.25, 10.8, 0.25, 5.2], h: 92, color: '#FFF6D6' },
      { type: 'window', r: [26.25, 8.6, 0.25, 2.2], h: 30 },
      { type: 'wall', r: [5.75, 7.75, 3.4, 0.25], h: 66, color: '#E6EAF1' },
      { type: 'wall', r: [10.6, 7.75, 0.25, 8.25], h: 66, color: '#E6EAF1' },
      { type: 'counter', r: [11.0, 11.4, 9.6, 0.3], h: 26 },
      { type: 'lowwall', r: [5.5, 15.75, 9.9, 0.25], h: 22, color: '#BFE9FF', glass: true },
      { type: 'lowwall', r: [18.2, 15.75, 8.3, 0.25], h: 22, color: '#BFE9FF', glass: true },
      { type: 'sign', r: [11.5, 4.6, 9, 0.3], z0: 92, h: 52 },
    ],
    counters: [
      { id: 'kasse1', label: 'Kasse 1', zone: [11.4, 10.3, 3.6, 0.95], display: [11.2, 11.4, 4.0, 0.3], displayZ: 26,
        slots: [[12.4, 12.2], [13.8, 12.2]], queue: [[13.1, 12.2], [13.1, 15.2], [14.6, 15.4]] },
      { id: 'kasse2', label: 'Kasse 2', zone: [16.1, 10.3, 3.6, 0.95], display: [16.1, 11.4, 4.0, 0.3], displayZ: 26, inactive: true,
        slots: [[17.1, 12.2], [18.5, 12.2]], queue: [[17.8, 12.2], [17.8, 15.2], [16.6, 15.4]] },
      { id: 'drivein', label: 'Drive-in', kind: 'drivein', zone: [24.6, 8.7, 1.5, 2.0], display: [26.25, 8.7, 0.25, 2.0], displayZ: 30, inactive: true, spacing: 92,
        slots: [[27.7, 9.7]], queue: [[27.7, 9.7], [27.7, 13.6], [27.7, 25.5]], exit: [[27.7, 2.2], [37.5, 2.2]], spawn: [27.7, 27.8] },
    ],
    stations: [
      { id: 'grill', type: 'grill', r: [10.9, 4.95, 1.4, 0.85], zone: [10.9, 5.9, 1.4, 0.95], built: true, mode: 'patty' },
      { id: 'grill2', type: 'grill', r: [12.5, 4.95, 1.4, 0.85], zone: [12.5, 5.9, 1.4, 0.95], mode: 'patty' },
      { id: 'grill3', type: 'grill', r: [14.1, 4.95, 1.4, 0.85], zone: [14.1, 5.9, 1.4, 0.95], mode: 'patty' },
      { id: 'assembly', type: 'assembly', r: [15.8, 4.95, 1.9, 0.85], zone: [15.8, 5.9, 1.9, 0.95], built: true },
      { id: 'assembly2', type: 'assembly', r: [17.9, 4.95, 1.9, 0.85], zone: [17.9, 5.9, 1.9, 0.95] },
      { id: 'fryer', type: 'fryer', r: [20.0, 4.95, 1.2, 0.85], zone: [20.0, 5.9, 1.2, 0.95], built: true },
      { id: 'fryer2', type: 'fryer', r: [21.4, 4.95, 1.2, 0.85], zone: [21.4, 5.9, 1.2, 0.95] },
      { id: 'drinks', type: 'drinks', r: [22.8, 4.93, 1.2, 0.85], zone: [22.8, 5.9, 1.2, 0.95], built: true },
      { id: 'dessert', type: 'dessert', r: [24.3, 4.95, 1.6, 0.85], zone: [24.3, 5.9, 1.6, 0.95] },
      { id: 'pc', type: 'pc', r: [9.4, 14.6, 0.9, 0.8], zone: [8.3, 14.55, 1.0, 0.95], built: true, label: 'Einkaufs-PC' },
      { id: 'board', type: 'board', r: [21.4, 9.2, 1.6, 0.3], zone: [21.5, 9.6, 1.4, 0.95], built: true, label: 'Menütafel' },
      { id: 'storage', type: 'storage', r: [6.1, 8.2, 4.2, 0.8], zone: [6.3, 9.15, 3.8, 0.95], built: true, label: 'Lager und Kühlraum', cap: 900, look: 'shelves' },
      { id: 'delivery', type: 'delivery', r: [0.6, 4.3, 4.6, 3.6], zone: [0.6, 4.3, 4.6, 3.6], built: true, stop: [3.0, 2.2], road: [[-4, 2.2], [3.0, 2.2]], vehicle: 'lieferwagen' },
      { id: 'tables', type: 'tables', r: [20.0, 12.6, 6.0, 3.0], deco: true, look: 'inside', built: true },
      { id: 'salatbar', type: 'saucebar', r: [23.6, 9.6, 1.6, 0.6], deco: true, look: 'salat' },
      { id: 'lights', type: 'lights', r: [5.8, 4.6, 20.4, 0.2], deco: true, z: 96 },
      { id: 'coldroom', type: 'coldroom', r: [6.15, 12.3, 2.3, 1.3], deco: true },
      { id: 'playcorner', type: 'playcorner', r: [14.3, 12.9, 2.0, 1.2], deco: true },
    ],
    builds: [
      { id: 'auffueller', visual: 'worker', name: 'Auffüller', cost: 2000, spot: [22.6, 17.6], hire: 'auffueller', icon: 'person' },
      { id: 'koch1', visual: 'worker', name: 'Koch am Grill', cost: 3000, spot: [22.6, 17.6], hire: 'koch:grill', after: 'auffueller', icon: 'chef' },
      { id: 'lvl2', visual: 'counter', name: 'Level 2: Drive-in', cost: 4500, spot: [22.6, 17.6], level: 2, counter: 'drivein', after: 'koch1', icon: 'truck', desc: 'Drive-in-Fenster öffnen' },
      { id: 'drivein', visual: 'worker', name: 'Drive-in-Mitarbeiter', cost: 6000, spot: [22.6, 17.6], hire: 'drivein:drivein', after: 'lvl2', icon: 'person' },
      { id: 'grill2', visual: 'station', name: 'Zweiter Grill', cost: 7000, spot: 'station', unlock: 'grill2', after: 'lvl2', icon: 'burger' },
      { id: 'lagerarbeiter', visual: 'worker', name: 'Lagerarbeiter', cost: 9000, spot: [22.6, 17.6], hire: 'lagerarbeiter', after: 'drivein', icon: 'box' },
      { id: 'lvl3', visual: 'counter', name: 'Level 3: Zweite Kasse', cost: 10500, spot: [22.6, 17.6], level: 3, counter: 'kasse2', after: 'lagerarbeiter', icon: 'coin', effect: { queueCap: 2 } },
      { id: 'kassierer', visual: 'worker', name: 'Kassierer', cost: 12000, spot: [22.6, 17.6], hire: 'kassierer:kasse1', after: 'lvl3', icon: 'person' },
      { id: 'assembly2', visual: 'station', name: 'Zweiter Montage-Tisch', cost: 14000, spot: 'station', unlock: 'assembly2', after: 'lvl3', icon: 'burger' },
      { id: 'koch2', visual: 'worker', name: 'Koch am Montage-Tisch', cost: 16000, spot: [22.6, 17.6], hire: 'koch:assembly', after: 'kassierer', icon: 'chef' },
      { id: 'lvl4', visual: 'autoorder', name: 'Level 4: Auto-Nachbestellung', cost: 18000, spot: [22.6, 17.6], level: 4, after: 'koch2', icon: 'pc', desc: 'Mindestbestände am PC festlegen' },
      { id: 'fryer2', visual: 'station', name: 'Zweite Fritteuse', cost: 20500, spot: 'station', unlock: 'fryer2', after: 'lvl4', icon: 'fries' },
      { id: 'reinigung', visual: 'worker', name: 'Reinigungskraft', cost: 23000, spot: [22.6, 17.6], hire: 'reinigung', after: 'lvl4', icon: 'person' },
      { id: 'lvl5', visual: 'station', unlock: 'coldroom', name: 'Level 5: Kühlraum und LKW', cost: 26500, spot: [22.6, 17.6], level: 5, after: 'reinigung', icon: 'truck', effect: { storageBonus: 700 } },
      { id: 'kassierer2', visual: 'worker', name: 'Kassierer an Kasse 2', cost: 29500, spot: [22.6, 17.6], hire: 'kassierer:kasse2', after: 'lvl5', icon: 'person' },
      { id: 'grill3', visual: 'station', name: 'Dritter Grill', cost: 33000, spot: 'station', unlock: 'grill3', after: 'lvl5', icon: 'burger' },
      { id: 'lvl6', visual: 'station', name: 'Level 6: Salatbar', cost: 37500, spot: [22.6, 17.6], level: 6, unlock: 'salatbar', after: 'kassierer2', icon: 'star', effect: { fairMul: 1.06, reputationBonus: 0.15 } },
      { id: 'koch3', visual: 'worker', name: 'Koch am zweiten Grill', cost: 42000, spot: [22.6, 17.6], hire: 'koch:grill2', after: 'lvl6', icon: 'chef' },
      { id: 'lagerarbeiter2', visual: 'worker', name: 'Zweiter Lagerarbeiter', cost: 46000, spot: [22.6, 17.6], hire: 'lagerarbeiter', after: 'koch3', icon: 'box' },
      { id: 'lvl7', visual: 'station', name: 'Level 7: Eisstation', cost: 51000, spot: 'station', unlock: 'dessert', level: 7, after: 'lagerarbeiter2', icon: 'dessert' },
      { id: 'koch4', visual: 'worker', name: 'Koch am Montage-Tisch 2', cost: 56000, spot: [22.6, 17.6], hire: 'koch:assembly2', after: 'lvl7', icon: 'chef' },
      { id: 'lvl8', visual: 'worker', name: 'Level 8: Lieferdienst', cost: 62500, spot: [22.6, 17.6], level: 8, hire: 'lieferfahrer', after: 'koch4', icon: 'truck', desc: 'Lieferfahrer mit Roller' },
      { id: 'koch5', visual: 'worker', name: 'Koch an der Fritteuse', cost: 69500, spot: [22.6, 17.6], hire: 'koch:fryer', after: 'lvl8', icon: 'chef' },
      { id: 'lvl9', visual: 'station', unlock: 'playcorner', name: 'Level 9: Familienbereich', cost: 77000, spot: [22.6, 17.6], level: 9, after: 'koch5', icon: 'star', effect: { spawnMul: 1.15, tablesBonus: 1 } },
      { id: 'auffueller2', visual: 'worker', name: 'Zweiter Auffüller', cost: 85000, spot: [22.6, 17.6], hire: 'auffueller', after: 'lvl9', icon: 'person' },
      { id: 'lvl10', visual: 'bunting', name: 'Level 10: Restaurant komplett', cost: 99000, spot: [22.6, 17.6], level: 10, after: 'auffueller2', icon: 'star', effect: { spawnMul: 1.1, reputationBonus: 0.2 } },
    ],
    spawns: [[16.8, 27.6], [-0.6, 20.2], [24.8, 27.6], [10.2, 27.6]],
    entrance: [16.8, 16.4],
    tableSpots: [[20.5, 13.4], [21.8, 14.9], [23.0, 13.4], [24.3, 14.9], [25.4, 13.4], [11.8, 13.6], [11.8, 15.0], [20.3, 15.1]],
    idle: [[17.2, 8.6], [8.2, 11.5]],
    spotAlt: [20.0, 17.6],
  },
};

// =============================================================================
// Etappe 4 und 5: Filialen und Flagship werden aus der Restaurant-Vorlage
// erzeugt (vereinfachte Version von Etappe 3) und je Standort angepasst:
// Umgebung (Thema), Kundschaft, Spezialzutat, Preisniveau, Kosten.
// =============================================================================
import { BRANCHES, BRANCH_ORDER, BRANCH_FIRST_COST, FLAGSHIP } from './locations.js';
import { ECON } from './config.js';

export function branchCost(i) { return Math.round(BRANCH_FIRST_COST * Math.pow(ECON.BRANCH_COST_FACTOR, i)); }

// Deko je Thema (Positionen in Kacheln, außerhalb des Gebäudes)
const THEMES = {
  city: { grass: '#AEB6C4', ground: [{ type: 'plaza', r: [29.5, 3.6, 6.5, 13.4] }], decor: [
    { type: 'tower', r: [30, 4, 3, 3], h: 220, color: '#5AC8FA' }, { type: 'tower', r: [33.2, 8.5, 2.6, 3], h: 170, color: '#AF52DE' }, { type: 'tower', r: [30.2, 12.6, 3, 3], h: 200, color: '#FF9500' },
    { type: 'tree', r: [29.6, 9.2, 1, 1] }, { type: 'bench', r: [33.5, 15.5, 1.6, 0.5] }] },
  highway: { grass: '#9FD67A', ground: [{ type: 'asphalt', r: [29.5, 3.6, 6.5, 13.4] }], decor: [
    { type: 'truck', r: [30.2, 5, 4.6, 1.6], color: '#FF3B30' }, { type: 'truck', r: [30.2, 9, 4.6, 1.6], color: '#1E90FF' }, { type: 'gaspump', r: [31.5, 13.2, 0.8, 0.6] }, { type: 'gaspump', r: [33.5, 13.2, 0.8, 0.6] }] },
  mall: { grass: '#E3D5C0', ground: [{ type: 'plaza', r: [0, 17, 36, 6.6] }, { type: 'plaza', r: [29.5, 3.6, 6.5, 13.4] }], decor: [
    { type: 'fountain', r: [31.2, 8.0, 2.4, 2.4] }, { type: 'planter', r: [30, 4.5, 1, 1] }, { type: 'planter', r: [34, 4.5, 1, 1] }, { type: 'planter', r: [30, 13.5, 1, 1] }, { type: 'planter', r: [34, 13.5, 1, 1] }] },
  beach: { grass: '#F5D99A', ground: [{ type: 'sand', r: [29, 3.6, 7, 23.4] }, { type: 'water', r: [33, 3.6, 3, 23.4] }], decor: [
    { type: 'palm', r: [30, 5, 1, 1] }, { type: 'palm', r: [31.4, 10, 1, 1] }, { type: 'palm', r: [30.2, 15, 1, 1] }, { type: 'parasol', r: [31.8, 19.5, 1, 1] }] },
  campus: { grass: '#7ED957', ground: [{ type: 'plaza', r: [29.5, 9, 6.5, 2] }], decor: [
    { type: 'tower', r: [30.5, 3.8, 5, 3.4], h: 120, color: '#C98A4B' }, { type: 'tree', r: [30, 13, 1, 1] }, { type: 'tree', r: [33, 14, 1, 1] }, { type: 'bike', r: [31, 11.5, 1.6, 0.5] }] },
  station: { grass: '#C9CED8', ground: [{ type: 'plaza', r: [29.5, 3.6, 6.5, 13.4] }, { type: 'rails', r: [29.5, 3.6, 6.5, 13.4] }], decor: [
    { type: 'tower', r: [30, 4, 5.5, 2], h: 90, color: '#E6EAF1', clock: true }] },
  stadium: { grass: '#5FBF3F', ground: [], decor: [
    { type: 'stadium', r: [29.3, 3.8, 6.6, 9], h: 140 }, { type: 'flag', r: [30, 14, 0.3, 0.3], color: '#FF3B30' }, { type: 'flag', r: [33, 14, 0.3, 0.3], color: '#1E90FF' }] },
  airport: { grass: '#9FD67A', ground: [{ type: 'dark', r: [29.5, 3.6, 6.5, 13.4], runway: true }], decor: [
    { type: 'plane', r: [30, 6, 5, 4] }, { type: 'tower', r: [33.6, 12.4, 1.6, 1.6], h: 160, color: '#E6EAF1', control: true }] },
  skyline: { grass: '#7ED957', ground: [{ type: 'wood', r: [29.5, 3.6, 6.5, 8] }], decor: [
    { type: 'tower', r: [29.8, 12.5, 2.6, 2.6], h: 260, color: '#5AC8FA' }, { type: 'tower', r: [32.8, 13, 3, 3], h: 300, color: '#AF52DE' },
    { type: 'planter', r: [30, 4.4, 1, 1] }, { type: 'planter', r: [34, 4.4, 1, 1] }, { type: 'parasol', r: [32, 6, 1, 1] }, { type: 'parasol', r: [30.6, 8.6, 1, 1] }, { type: 'planter', r: [34, 9.5, 1, 1] }] },
};

// Vereinfachte Bauliste für Filialen (Level 1 bis 8). cost = Anteil an den Eröffnungskosten
const BRANCH_BUILDS = [
  ['auffueller', 'Auffüller', 0.02, { hire: 'auffueller' }],
  ['koch1', 'Koch am Grill', 0.03, { hire: 'koch:grill' }],
  ['lvl2', 'Level 2: Kassierer', 0.04, { level: 2, hire: 'kassierer:kasse1' }],
  ['grill2', 'Zweiter Grill', 0.05, { spot: 'station', unlock: 'grill2' }],
  ['lagerarbeiter', 'Lagerarbeiter', 0.06, { hire: 'lagerarbeiter' }],
  ['lvl3', 'Level 3: Zweite Kasse', 0.07, { level: 3, counter: 'kasse2', effect: { queueCap: 2 } }],
  ['koch2', 'Koch am Montage-Tisch', 0.08, { hire: 'koch:assembly' }],
  ['lvl4', 'Level 4: Drive-in', 0.09, { level: 4, counter: 'drivein' }],
  ['drivein', 'Drive-in-Mitarbeiter', 0.1, { hire: 'drivein:drivein' }],
  ['assembly2', 'Zweiter Montage-Tisch', 0.11, { spot: 'station', unlock: 'assembly2' }],
  ['lvl5', 'Level 5: Kühlraum', 0.12, { level: 5, unlock: 'coldroom', effect: { storageBonus: 700 } }],
  ['kassierer2', 'Kassierer an Kasse 2', 0.13, { hire: 'kassierer:kasse2' }],
  ['lvl6', 'Level 6: Eisstation', 0.14, { level: 6, spot: 'station', unlock: 'dessert' }],
  ['koch3', 'Koch am zweiten Grill', 0.15, { hire: 'koch:grill2' }],
  ['lvl7', 'Level 7: Reinigungskraft', 0.17, { level: 7, hire: 'reinigung' }],
  ['koch4', 'Koch am Montage-Tisch 2', 0.19, { hire: 'koch:assembly2' }],
  ['lvl8', 'Level 8: Filiale komplett', 0.22, { level: 8, effect: { spawnMul: 1.15, reputationBonus: 0.3 } }],
];

// Sichtbare Änderung eines Ausbaus (Pflichtfeld visual)
function visualOf(e) {
  if (e.hire) return 'worker';
  if (e.unlock) return 'station';
  if (e.counter) return 'counter';
  if (e.level === 8) return 'bunting';
  return 'golden';
}

function cloneStage(base) { return JSON.parse(JSON.stringify(base)); }

function makeBranch(id, i) {
  const b = BRANCHES[id];
  const base = STAGES.restaurant;
  const st = cloneStage(base);
  const cost = branchCost(i);
  const th = THEMES[b.theme] || THEMES.city;
  st.id = id; st.name = 'Filiale ' + b.name; st.place = b.idea; st.welcome = 'Willkommen in deiner Filiale ' + b.name + '!';
  st.branch = true; st.branchLabel = b.label; st.openCost = cost; st.short = 'Filiale ' + b.label;
  st.maxLevel = 8; st.next = null;
  st.priceLevel = Math.round(base.priceLevel * Math.pow(2.05, i + 1) * b.priceMul);
  st.costMul = Math.round(base.costMul * Math.pow(2.3, i + 1));
  st.customerMix = b.mix; st.events = b.events;
  st.ingredients = base.ingredients.concat([b.special]);
  st.tracked = { 1: base.tracked[1].concat([b.special]) };
  st.special = b.special;
  st.ground = st.ground.map(g => (g.type === 'grass' ? { ...g, color: th.grass } : g)).concat(th.ground);
  st.decor = st.decor.filter(d => !['tree', 'bush'].includes(d.type) || d.r[0] < 26).concat(th.decor);
  st.outside = th.grass;
  st.levelText = ['', '', 'Kassierer an Bord', 'Zweite Kasse', 'Drive-in geöffnet', 'Kühlraum', 'Eisstation', 'Alles blitzsauber', 'Filiale komplett: ein Stern!'];
  st.builds = BRANCH_BUILDS.map(([bid, name, f, extra], k) => ({
    id: bid, name, cost: Math.round(cost * f / 100) * 100, spot: extra.spot || [22.6, 17.6], after: k ? BRANCH_BUILDS[k - 1][0] : undefined,
    icon: extra.hire ? 'person' : extra.level ? 'star' : 'up', ...extra, ...(extra.spot ? { spot: extra.spot } : {}),
    visual: visualOf(extra),
  }));
  st.supplierUpgrade = [{ level: 5, id: 'lkw' }];
  st.startStock = 60;
  return st;
}

function makeFlagship() {
  const base = STAGES.restaurant;
  const st = cloneStage(base);
  const th = THEMES.skyline;
  st.id = 'flagship'; st.name = 'Flagship'; st.short = 'Flagship'; st.place = FLAGSHIP.place; st.welcome = 'Willkommen im Burger-Hochhaus!';
  st.flagship = true; st.branchLabel = 'Flagship'; st.openCost = FLAGSHIP.cost;
  st.maxLevel = 10; st.next = null;
  st.priceLevel = FLAGSHIP.priceLevel * 40; st.costMul = Math.round(base.costMul * 900);
  st.burgerSlots = 8; st.maxLayers = 11;
  st.customerMix = { sparfuchs: 0.08, normalo: 0.3, feinschmecker: 0.25, goenner: 0.22, tourist: 0.15 };
  st.events = ['Skyline-Party auf der Dachterrasse!', 'Promi-Besuch!'];
  st.ingredients = base.ingredients.concat(['trueffel', 'ziegenkaese']);
  st.tracked = { 1: base.tracked[1].concat(['trueffel', 'ziegenkaese']) };
  st.ground = st.ground.map(g => (g.type === 'grass' ? { ...g, color: '#7ED957' } : g)).concat(th.ground);
  st.decor = st.decor.filter(d => !['tree', 'bush'].includes(d.type) || d.r[0] < 26).concat(th.decor);
  st.skyline = true;
  st.structure = st.structure.map(s => (s.part === 'back' ? { ...s, h: 150, floors: true } : s.type === 'sign' ? { ...s, z0: 150, h: 60 } : s));
  st.levelText = ['', '', 'Kassierer an Bord', 'Zweite Kasse', 'Drive-in geöffnet', 'Kühlraum', 'Eisstation', 'Alles blitzsauber', 'Dachterrasse', 'Skybar', 'Flagship komplett: ein Stern!'];
  st.builds = BRANCH_BUILDS.slice(0, 16).map(([bid, name, f, extra], k) => ({
    id: bid, name, cost: Math.round(FLAGSHIP.cost * f / 100) * 100, spot: extra.spot || [22.6, 17.6], after: k ? BRANCH_BUILDS[k - 1][0] : undefined,
    icon: extra.hire ? 'person' : extra.level ? 'star' : 'up', ...extra, visual: visualOf(extra),
  })).concat([
    { id: 'lvl8', visual: 'bunting', name: 'Level 8: Dachterrasse', cost: Math.round(FLAGSHIP.cost * 0.2), spot: [22.6, 17.6], level: 8, after: 'koch4', icon: 'star', effect: { spawnMul: 1.1 } },
    { id: 'lvl9', visual: 'golden', name: 'Level 9: Skybar', cost: Math.round(FLAGSHIP.cost * 0.25), spot: [22.6, 17.6], level: 9, after: 'lvl8', icon: 'star', effect: { fairMul: 1.1 } },
    { id: 'lvl10', visual: 'golden', name: 'Level 10: Flagship komplett', cost: Math.round(FLAGSHIP.cost * 0.3), spot: [22.6, 17.6], level: 10, after: 'lvl9', icon: 'trophy', effect: { spawnMul: 1.15, reputationBonus: 0.3 } },
  ]);
  st.supplierUpgrade = [{ level: 1, id: 'lkw' }];
  st.startStock = 80;
  return st;
}

BRANCH_ORDER.forEach((id, i) => { STAGES[id] = makeBranch(id, i); });
STAGES.flagship = makeFlagship();

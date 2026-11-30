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
      { id: 'fryer', name: 'Fritteuse', cost: 90, spot: 'station', unlock: 'fryer', icon: 'fries' },
      { id: 'drinks', name: 'Getränkekühlschrank', cost: 200, spot: 'station', unlock: 'drinks', after: 'fryer', icon: 'drink' },
      { id: 'window2', name: 'Größeres Fenster', cost: 330, spot: [14.9, 12.5], effect: { serveSlots: 2 }, after: 'drinks', icon: 'up', desc: 'Zwei Kunden gleichzeitig' },
      { id: 'queue2', name: 'Längere Schlange', cost: 420, spot: [14.9, 12.5], effect: { queueCap: 3 }, after: 'window2', icon: 'person', desc: 'Mehr Kunden warten' },
      { id: 'lvl2', name: 'Level 2: Einkauf', cost: 650, spot: [14.9, 12.5], level: 2, unlock: ['pc', 'storage', 'delivery'], after: 'queue2', icon: 'star', desc: 'Laptop, Lagerkiste und Lieferant' },
      { id: 'tables', name: 'Sonnenschirme', cost: 850, spot: [17.9, 12.5], unlock: 'tables', after: 'lvl2', icon: 'star', effect: { reputationBonus: 0.15, tables: 1 }, desc: 'Stehtische, Kunden bleiben' },
      { id: 'lvl3', name: 'Level 3: Auffüller', cost: 1000, spot: [14.9, 12.5], level: 3, hire: 'auffueller', after: 'lvl2', icon: 'star', desc: 'Erster Helfer bringt Zutaten' },
      { id: 'cashier', name: 'Kassierer', cost: 1400, spot: [14.9, 12.5], hire: 'kassierer', after: 'lvl3', icon: 'person', desc: 'Kassiert am Fenster' },
      { id: 'lvl4', name: 'Level 4: Eigene Burger', cost: 1900, spot: [14.9, 12.5], level: 4, unlock: ['board'], after: 'cashier', icon: 'star', desc: 'Menütafel, Burger-Editor, neue Zutaten' },
      { id: 'lights', name: 'Lichterkette', cost: 2200, spot: [17.9, 12.5], unlock: 'lights', after: 'lvl4', icon: 'star', effect: { reputationBonus: 0.15, spawnMul: 1.08 }, desc: 'Mehr Laufkundschaft' },
      { id: 'cook', name: 'Koch am Grill', cost: 2500, spot: [14.9, 12.5], hire: 'koch:grill', after: 'lvl4', icon: 'chef', desc: 'Brät und bringt Burger zum Fenster' },
      { id: 'awning', name: 'Markise und Lackierung', cost: 3000, spot: [17.9, 12.5], unlock: 'awning', after: 'lights', icon: 'star', effect: { reputationBonus: 0.2, paint: 1, spawnMul: 1.08 }, desc: 'Der Van glänzt' },
      { id: 'cook2', name: 'Koch an der Fritteuse', cost: 3300, spot: [14.9, 12.5], hire: 'koch:fryer', after: 'cook', icon: 'chef', desc: 'Macht Pommes' },
      { id: 'lvl5', name: 'Level 5: Van-Tuning', cost: 4400, spot: [14.9, 12.5], level: 5, after: 'cook2', icon: 'star', effect: { reputationBonus: 0.2, spawnMul: 1.1 }, desc: 'Maximalstufe, Umzug möglich' },
    ],
    // Kunden kommen und gehen hier
    spawns: [[12, 4.0], [-0.5, 15.2], [24.5, 11.8], [12.5, 18.5]],
    // Stehtische (Kunden essen dort kurz)
    tableSpots: [[17.3, 10.1], [18.9, 9.3], [18.2, 11.3], [19.9, 10.9]],
    // Ruheplatz für Helfer
    idle: [[9.6, 9.45]],
    vanParts: ['grill', 'fryer', 'drinks', 'pc', 'board', 'lights', 'awning'],
  },

  // ===========================================================================
  // Etappe 2: Eigene Burgerbude an einer Straßenecke (gekauft, nicht gemietet)
  // ===========================================================================
  bude: {
    id: 'bude',
    name: 'Burgerbude',
    place: 'Straßenecke',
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
      { id: 'auffueller', name: 'Auffüller', cost: 800, spot: [16.8, 13.3], hire: 'auffueller', icon: 'person', desc: 'Bringt Zutaten aus dem Lagerraum' },
      { id: 'grill2', name: 'Zweiter Grill', cost: 1200, spot: 'station', unlock: 'grill2', after: 'auffueller', icon: 'burger' },
      { id: 'koch1', name: 'Koch am Grill', cost: 1800, spot: [16.8, 13.3], hire: 'koch:grill', after: 'grill2', icon: 'chef' },
      { id: 'lvl2', name: 'Level 2: Lagerarbeiter', cost: 2600, spot: [16.8, 13.3], level: 2, hire: 'lagerarbeiter', after: 'koch1', icon: 'star' },
      { id: 'tables', name: 'Sitzplätze draußen', cost: 3400, spot: [19.0, 13.3], unlock: 'tables', after: 'lvl2', icon: 'star', effect: { tables: 1, reputationBonus: 0.15 } },
      { id: 'kassierer', name: 'Kassierer', cost: 4200, spot: [16.8, 13.3], hire: 'kassierer', after: 'lvl2', icon: 'person' },
      { id: 'lvl3', name: 'Level 3: Dessert-Station', cost: 5200, spot: 'station', unlock: 'dessert', level: 3, after: 'kassierer', icon: 'dessert' },
      { id: 'aufsteller', name: 'Werbeaufsteller', cost: 6200, spot: [19.0, 13.3], unlock: 'aufsteller', after: 'tables', icon: 'star', effect: { spawnMul: 1.12 } },
      { id: 'koch2', name: 'Koch am Montage-Tisch', cost: 7200, spot: [16.8, 13.3], hire: 'koch:assembly', after: 'lvl3', icon: 'chef' },
      { id: 'lvl4', name: 'Level 4: Saucen-Bar', cost: 8400, spot: [16.8, 13.3], level: 4, unlock: 'saucebar', after: 'koch2', icon: 'star', effect: { fairMul: 1.06 } },
      { id: 'koch3', name: 'Koch am zweiten Grill', cost: 9600, spot: [16.8, 13.3], hire: 'koch:grill2', after: 'lvl4', icon: 'chef' },
      { id: 'lvl5', name: 'Level 5: Beleuchtung', cost: 11000, spot: [16.8, 13.3], level: 5, unlock: 'lights', after: 'koch3', icon: 'star', effect: { spawnMul: 1.1, reputationBonus: 0.15 } },
      { id: 'service', name: 'Service für Getränke', cost: 12500, spot: [16.8, 13.3], hire: 'service:drinks', after: 'lvl5', icon: 'drink' },
      { id: 'lvl6', name: 'Level 6: Verpackungen', cost: 14000, spot: [16.8, 13.3], level: 6, after: 'service', icon: 'star', effect: { packaging: 1, fairMul: 1.05 } },
      { id: 'window3', name: 'Dritter Kassenplatz', cost: 15500, spot: [16.8, 13.3], effect: { serveSlots: 3, queueCap: 3 }, after: 'lvl6', icon: 'up' },
      { id: 'lvl7', name: 'Level 7: Größerer Lagerraum', cost: 17000, spot: [16.8, 13.3], level: 7, after: 'window3', icon: 'box', effect: { storageBonus: 400 } },
      { id: 'koch4', name: 'Koch an der Fritteuse', cost: 18500, spot: [16.8, 13.3], hire: 'koch:fryer', after: 'lvl7', icon: 'chef' },
      { id: 'lvl8', name: 'Level 8: Bude komplett', cost: 21000, spot: [16.8, 13.3], level: 8, after: 'koch4', icon: 'star', effect: { spawnMul: 1.08, reputationBonus: 0.2 } },
    ],
    spawns: [[-0.6, 15.8], [28.6, 15.8], [14, 20.6], [28.6, 12.6], [-0.6, 13.4]],
    tableSpots: [[20.2, 13.0], [21.8, 14.3], [23.0, 12.9], [24.6, 14.2], [25.6, 12.9]],
    idle: [[12.3, 8.4]],
    buildParts: true,
  },
};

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
      { type: 'van', r: [6.75, 7.6, 7.4, 4.0] },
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
  },
};

// =============================================================================
// config.js – zentrale Balancing-Werte, Palette, Animationsdauern
// Alle Zahlen hier sind Startwerte und dürfen frei angepasst werden.
// Etappen-spezifische Daten stehen in stages.js, Filial-Daten in locations.js.
// =============================================================================

export const SAVE_KEY = 'burger-imperium-save';
export const SAVE_VERSION = 2;
export const DEFAULT_NAME = 'Mein Burgerladen';
export const NAME_MAX = 20;
export const RECIPE_NAME_MAX = 16;
export const NAME_SUGGESTIONS = [
  'Zum goldenen Patty', 'Brutzelbude', 'Grillglück', 'Patty-Paradies', 'Bulette & Brötchen',
  'Knusperkiste', 'Burgerbahnhof', 'Senf & Sonne', 'Die Grillgrube', 'Heißer Rost',
];

// Debug-Overlay (F3 / Dreifach-Tipp oben rechts). In der Release-Fassung auf false setzen.
export const DEBUG_ENABLED = true;

// ---------------------------------------------------------------------------
// Palette (wird beim Start als CSS-Variablen gespiegelt, siehe ui.js)
// ---------------------------------------------------------------------------
export const PALETTE = {
  boden: '#7ED957',
  bodenInnen: '#FFE8A3',
  asphalt: '#7A8599',
  rot: '#FF3B30',
  gelb: '#FFD60A',
  orange: '#FF9500',
  tuerkis: '#00C7BE',
  blau: '#1E90FF',
  lila: '#AF52DE',
  gruen: '#34C759',
  braunPatty: '#8B4513',
  weiss: '#FFFFFF',
  uiDunkel: '#2B2D42',
  // Ergänzungen (aus der Palette abgeleitet)
  grau: '#B8BFCC',
  pink: '#FF6FA8',
  creme: '#FFF6D6',
  holz: '#C98A4B',
};

// ---------------------------------------------------------------------------
// Darstellung / 2,5D
// ---------------------------------------------------------------------------
export const VIEW = {
  TILE: 48,              // Welt-Einheiten pro Kachel
  GY: 0.78,              // Stauchung des Bodens (Blick von schräg oben)
  PERSP: 0.0005,
  SKEW: -0.13,           // feste Schrägsicht: Seitenflächen immer sichtbar         // Seitliche Perspektive: Oberseite wandert vom Bildmittelpunkt weg
  DPR_MAX: 2,
  OUTLINE: 3.2,          // Konturstärke in Welt-Pixeln
  // Gewünschter Bildausschnitt in Kacheln (kleinere Seite), daraus ergibt sich der Zoom
  VIEW_TILES_MIN: 9.5,
  VIEW_TILES_MAX: 19,
  ZOOM_MIN: 0.55,
  ZOOM_MAX: 1.6,
  CHUNK: 256,            // Größe der vorgerenderten Bodenkacheln (Welt-Einheiten)
};

// ---------------------------------------------------------------------------
// Spiel-Schleife
// ---------------------------------------------------------------------------
export const LOOP = {
  STEP: 1 / 60,          // fester Logik-Zeitschritt
  MAX_FRAME: 0.05,       // max. 50 ms pro Frame (nach Tab-Wechsel)
  AUTOSAVE: 5,           // Sekunden
};

// ---------------------------------------------------------------------------
// Animation (Dauern in Sekunden)
// ---------------------------------------------------------------------------
export const ANIM = {
  menuIn: 0.23,
  menuOut: 0.15,
  buttonPress: 0.95,     // Scale beim Drücken
  moneyCount: 0.42,
  popup: 0.7,
  itemFly: 0.32,
  itemStagger: 0.05,     // Versatz beim Einsammeln/Abgeben
  coinFly: 0.55,
  camPan: 0.5,
  camHold: 0.6,
  stationPop: 0.55,
  bannerIn: 0.45,
  slowMo: 0.3,
  slowMoScale: 0.35,
  transition: 0.75,
  cutsceneMax: 6,
  cutsceneSkipAfter: 1,
  shake: 0.18,
  // Kamera-Feder
  camStiffness: 42,
  camDamping: 13,
  camLookAhead: 0.32,    // Sekunden Vorausblick in Laufrichtung
};

export const PARTICLES = { MAX_DESKTOP: 300, MAX_MOBILE: 150, LOW_FPS: 50 };

// ---------------------------------------------------------------------------
// Spielerfigur
// ---------------------------------------------------------------------------
export const PLAYER = {
  SPEED: 235,            // Welt-Einheiten pro Sekunde
  ACCEL_TIME: 0.08,      // bis Höchsttempo
  DECEL_TIME: 0.10,      // bis Stillstand
  RADIUS: 13,
  CARRY: 4,              // Start-Tragekapazität (Stapelplätze)
  PICK_INTERVAL: 0.09,   // Sekunden zwischen zwei Gegenständen beim Einsammeln
  DROP_INTERVAL: 0.07,
  JOY_DEADZONE: 0.12,
  // Upgrades für die eigene Figur
  UPGRADES: {
    tempo: { name: 'Lauftempo', max: 5, base: 180, factor: 1.9, step: 0.1 },
    kapazitaet: { name: 'Tragekapazität', max: 5, base: 240, factor: 1.9, step: 2 },
  },
};

// Mithelfen: Arbeitet der Spieler an einer Station, ist sie so viel schneller
// als mit dem Mitarbeiter allein.
export const HELP_FACTOR = 2;

// ---------------------------------------------------------------------------
// Wirtschaft
// ---------------------------------------------------------------------------
export const ECON = {
  START_MONEY: 0,
  FAIR_SHARE: 0.35,          // Zutatenkosten / fairer Preis
  COST_GROWTH: 1.55,         // Kostenanstieg pro Upgrade-Stufe
  BUILD_PAY_TIME: 1.1,       // Sekunden, um einen Bauplatz voll zu bezahlen
  BUILD_PAY_MIN_RATE: 60,    // mind. Münzen pro Sekunde beim Einzahlen
  TIP_MAX: 0.15,             // max. Trinkgeld-Anteil
  STAR_BONUS: 0.05,          // +5 % Einnahmen je Stern
  OFFLINE_MAX_H: 2,          // Offline-Einnahmen gedeckelt (Stunden)
  PASSIVE_RATE: 0.3,         // passives Einkommen: Anteil der aktiven Rate (0,2 bis 0,4)
  BRANCH_COST_FACTOR: 2.5,   // jede Filiale kostet das 2,5-Fache der vorherigen
  CENTRAL_DISCOUNT: 0.10,    // Zentrallager (Flagship): Einkaufsrabatt
};

// Station-Upgrades: je 5 Stufen Tempo, Kapazität, Gewinn
export const STATION_UPGRADES = {
  tempo: { name: 'Tempo', max: 5, effect: 0.22 },        // +22 % Tempo je Stufe
  kapazitaet: { name: 'Kapazität', max: 5, effect: 2 },  // +2 Plätze je Stufe
  gewinn: { name: 'Gewinn', max: 5, effect: 0.12 },      // +12 % fairer Preis je Stufe
  costFactor: 1.6,
  base: { tempo: 120, kapazitaet: 90, gewinn: 160 },        // Grundkosten (mal costMul der Etappe)
  counterBase: 100,
};

// Mitarbeiter-Upgrades
export const WORKER_UPGRADES = {
  tempo: { name: 'Lauftempo', max: 5, effect: 0.14 },
  produktion: { name: 'Produktion', max: 5, effect: 0.18 },
  kapazitaet: { name: 'Kapazität', max: 5, effect: 1 },
  costFactor: 1.6,
  base: { tempo: 110, produktion: 150, kapazitaet: 100 },
};

export const WORKER = {
  SPEED: 150,
  CARRY: 3,
  RADIUS: 12,
};

// ---------------------------------------------------------------------------
// Preise und Nachfrage (siehe menu.js)
// ---------------------------------------------------------------------------
export const PRICE_ZONES = [
  // bis "max" (Verhältnis Preis / fairer Preis)
  { id: 'schnaeppchen', name: 'Schnäppchen', max: 0.7, color: '#00C7BE' },
  { id: 'fair', name: 'Fair', max: 1.3, color: '#34C759' },
  { id: 'teuer', name: 'Teuer', max: 1.8, color: '#FF9500' },
  { id: 'wucher', name: 'Wucher', max: Infinity, color: '#FF3B30' },
];

// Kundentypen. r50 = Preisverhältnis, bei dem nur noch die Hälfte kauft, k = Steilheit.
export const CUSTOMER_TYPES = {
  sparfuchs: { double: 0.03, name: 'Sparfuchs', r50: 1.28, k: 11, tasteW: 0.35, minTaste: 15, budget: 1.35, side: 0.45, drink: 0.4, tipMul: 0.3, patience: 0.8 },
  normalo: { double: 0.1, name: 'Normalo', r50: 1.62, k: 7.5, tasteW: 0.6, minTaste: 25, budget: 3.0, side: 0.6, drink: 0.55, tipMul: 1, patience: 1 },
  feinschmecker: { double: 0.05, name: 'Feinschmecker', r50: 1.3, k: 7, tasteW: 1.4, minTaste: 45, budget: 5, side: 0.5, drink: 0.6, tipMul: 1.3, patience: 1.1, tasteRaise: 0.6 },
  goenner: { double: 0.2, name: 'Gönner', r50: 2.4, k: 4, tasteW: 0.8, minTaste: 20, budget: 99, side: 0.75, drink: 0.75, tipMul: 2, patience: 1.2 },
  tourist: { double: 0.14, name: 'Tourist', r50: 2.1, k: 4.5, tasteW: 0.7, minTaste: 20, budget: 99, side: 0.65, drink: 0.7, tipMul: 1.2, patience: 1.3 },
};

// Vorlieben, die ein Kunde haben kann (Bonus auf passende Burger)
export const PREFERENCES = [
  { id: 'kaese', text: 'mag Käse', test: r => r.count('kaese') + r.count('chilikaese') > 0, bonus: 0.35 },
  { id: 'scharf', text: 'will etwas Scharfes', test: r => r.count('jalapeno') + r.count('chilikaese') > 0, bonus: 0.4 },
  { id: 'doppel', text: 'möchte einen Doppelburger', test: r => r.patties() >= 2, bonus: 0.4 },
  { id: 'gemuese', text: 'mag viel Gemüse', test: r => r.veg() >= 2, bonus: 0.3 },
  { id: 'speck', text: 'liebt Speck', test: r => r.count('speck') > 0, bonus: 0.35 },
  { id: 'einfach', text: 'mag es einfach', test: r => r.layers.length <= 3, bonus: 0.25 },
];

// Ruf (Herzen, pro Standort)
export const REPUTATION = {
  START: 2.5, MIN: 1, MAX: 5,
  SALE_SCHNAEPPCHEN: 0.03,
  SALE_FAIR: 0.012,
  SALE_TEUER: 0.0,
  SALE_WUCHER: -0.02,
  REJECT_WUCHER: -0.012,
  TASTE_GOOD: 0.006,         // zusätzlich bei Geschmack >= 70
  TASTE_BAD: -0.006,         // bei Geschmack < 35
  SPAWN_FACTOR: 0.22,        // Kundenfluss: Faktor (0,45 + 0,22 * Herzen)
};

// ---------------------------------------------------------------------------
// Einkauf, Lieferung, Lager
// ---------------------------------------------------------------------------
export const SUPPLY = {
  PACKAGES: [10, 50, 200],
  PACKAGE_DISCOUNT: { 10: 0, 50: 0.08, 200: 0.16 },
  CRATE_SIZE: 25,            // Einheiten pro Lieferkiste
  PACK_SIZE: 5,              // Einheiten pro Portion vom Lager zur Station
  STATION_STOCK: 15,         // Vorrat pro Zutat an einer Station (Start)
  LOW_WARN_MINUTES: 1.5,     // Warnung, wenn der Bestand weniger als so viele Minuten reicht
  EMERGENCY_INTERVAL: 10,    // Notration: ein Burger alle 10 Sekunden
  USAGE_SMOOTH: 60,          // Sekunden für den gleitenden Verbrauchsdurchschnitt
  // Lieferanten je nach Etappe
  SUPPLIERS: {
    roller: { name: 'Kurier auf dem Roller', time: 9, maxPackage: 50, discount: 0 },
    transporter: { name: 'Kleintransporter', time: 8, maxPackage: 200, discount: 0.04 },
    lieferwagen: { name: 'Lieferwagen', time: 7, maxPackage: 200, discount: 0.08 },
    lkw: { name: 'LKW', time: 6, maxPackage: 200, discount: 0.12 },
  },
};

// ---------------------------------------------------------------------------
// Zutaten. cost = Einkaufspreis pro Einheit (bei Preisniveau 1)
// taste = Grundgeschmack, q = Qualität, tags = für Kombi-Regeln und Vorlieben
// ---------------------------------------------------------------------------
export const INGREDIENTS = {
  broetchen: { name: 'Brötchen', cost: 4.5, color: '#E8A54B', taste: 0, q: 1, tags: ['brot'], layer: false },
  patty: { name: 'Patty', cost: 10, color: '#8B4513', taste: 32, q: 1, tags: ['fleisch', 'patty'], h: 9 },
  kaese: { name: 'Käse', cost: 3.5, color: '#FFD60A', taste: 13, q: 1, tags: ['kaese'], h: 3 },
  salat: { name: 'Salat', cost: 2, color: '#34C759', taste: 8, q: 1, tags: ['gemuese'], h: 4 },
  sauce: { name: 'Sauce', cost: 1.2, color: '#FF6F3C', taste: 9, q: 1, tags: ['sauce'], h: 2 },
  tomate: { name: 'Tomate', cost: 2.5, color: '#FF3B30', taste: 9, q: 1, tags: ['gemuese'], h: 4 },
  zwiebel: { name: 'Zwiebel', cost: 1.5, color: '#E9D7F5', taste: 7, q: 1, tags: ['gemuese'], h: 3 },
  gurke: { name: 'Gurke', cost: 1.5, color: '#7BC043', taste: 7, q: 1, tags: ['gemuese'], h: 3 },
  speck: { name: 'Speck', cost: 6, color: '#D9534F', taste: 16, q: 1, tags: ['fleisch'], h: 3 },
  ei: { name: 'Spiegelei', cost: 4, color: '#FFF6D6', taste: 12, q: 1, tags: ['ei'], h: 4 },
  jalapeno: { name: 'Jalapeño', cost: 3, color: '#2E9E44', taste: 11, q: 1, tags: ['scharf', 'gemuese'], h: 3 },
  avocado: { name: 'Avocado', cost: 7, color: '#9ACD32', taste: 13, q: 1.1, tags: ['gemuese'], h: 4 },
  pilze: { name: 'Pilze', cost: 4, color: '#A0785A', taste: 11, q: 1, tags: ['gemuese'], h: 4 },
  premium: { name: 'Premium-Patty', cost: 22, color: '#6B2E0E', taste: 46, q: 1.4, tags: ['fleisch', 'patty'], h: 10 },
  // Spezialzutaten der Filialen
  ziegenkaese: { name: 'Ziegenkäse', cost: 6, color: '#F4F1E8', taste: 16, q: 1.2, tags: ['kaese'], h: 3, special: 'innenstadt' },
  roestzwiebeln: { name: 'Röstzwiebeln', cost: 2.5, color: '#C98A4B', taste: 12, q: 1.1, tags: ['gemuese'], h: 3, special: 'raststaette' },
  bbq: { name: 'BBQ-Sauce', cost: 2.5, color: '#7A2E12', taste: 13, q: 1.1, tags: ['sauce'], h: 2, special: 'einkaufszentrum' },
  ananas: { name: 'Ananas', cost: 4, color: '#FFE14D', taste: 13, q: 1.1, tags: ['frucht'], h: 4, special: 'strand' },
  erdnuss: { name: 'Erdnusssauce', cost: 2.5, color: '#B07A3A', taste: 12, q: 1.1, tags: ['sauce'], h: 2, special: 'uni' },
  senf: { name: 'Senfsauce', cost: 2, color: '#E0B000', taste: 11, q: 1.1, tags: ['sauce'], h: 2, special: 'bahnhof' },
  chilikaese: { name: 'Chili-Käsesauce', cost: 4, color: '#FF8C1A', taste: 15, q: 1.2, tags: ['sauce', 'kaese', 'scharf'], h: 3, special: 'stadion' },
  trueffel: { name: 'Trüffelsauce', cost: 9, color: '#4A3B2A', taste: 20, q: 1.5, tags: ['sauce'], h: 2, special: 'flughafen' },
  // Beilagen / Getränke / Desserts (keine Burger-Schichten)
  kartoffeln: { name: 'Kartoffeln', cost: 7, color: '#E3B505', taste: 0, q: 1, tags: [], layer: false },
  getraenke: { name: 'Getränke', cost: 6, color: '#00C7BE', taste: 0, q: 1, tags: [], layer: false },
  eis: { name: 'Eis', cost: 8, color: '#FF9ECF', taste: 0, q: 1, tags: [], layer: false },
};

// Feste Artikel (Beilagen, Getränke, Desserts)
export const SIDE_PRODUCTS = {
  pommes: { name: 'Pommes', kind: 'beilage', inputs: { kartoffeln: 1 }, taste: 55, station: 'fryer' },
  getraenk: { name: 'Getränk', kind: 'getraenk', inputs: { getraenke: 1 }, taste: 50, station: 'drinks' },
  dessert: { name: 'Eisbecher', kind: 'dessert', inputs: { eis: 1 }, taste: 60, station: 'dessert' },
};

// Geschmack: Sättigung und Regeln (Kombis). Weitere Regeln in menu.js.
export const TASTE = {
  SATURATION: 80,       // raw-Wert, bei dem ~63 % erreicht sind
  REPEAT_FALLOFF: 0.55, // jede Wiederholung derselben Zutat zählt nur noch so viel
  BALANCE_BONUS: 10,    // Fleisch + Gemüse + (Käse oder Sauce)
  FACTOR_MIN: 0.78,     // Faktor auf fairen Preis bei Geschmack 0
  FACTOR_MAX: 1.28,     // bei Geschmack 100
  LAYER_TIME: 0.35,     // zusätzliche Zubereitungszeit je Schicht (Sekunden)
};

// Kunden
export const CUSTOMERS = {
  SPEED: 105,
  RADIUS: 13,
  BASE_INTERVAL: 6.0,    // Sekunden zwischen Kunden bei 1 Herz Faktor
  MIN_INTERVAL: 1.1,
  SERVE_TIME: 0.55,      // Kassieren (Sekunden, Mitarbeiter allein)
  DECIDE_TIME: 0.55,
  QUEUE_SPACING: 34,
  WAIT_IMPATIENT: 14,    // ab hier wippt der Kunde ungeduldig
  COMBO_BOOST: 1.8,      // Kombi-Rabatt erhöht die Chance auf Beilage + Getränk
  PATIENCE_BASE: 55,     // Sekunden Geduld ab der Bestellung (mal Kundentyp)
  PATIENCE_RAND: 25,
  PATIENCE_REP: -0.03,   // Ruf sinkt leicht, wenn ein Kunde wütend geht
  PICKUP_INTERVAL: 0.12, // Kunde nimmt bestellte Artikel einzeln von der Ablage
  BUBBLE_FULL: 3,        // so viele Kunden je Schlange zeigen die volle Blase
  BUBBLE_ICON_MIN: 28,   // Mindestgröße der Symbole in CSS-Pixeln
};

// Ereignisse (Stoßzeiten)
export const EVENTS = {
  FIRST_AFTER: 120,      // erstes Event frühestens nach 2 Minuten
  INTERVAL_MIN: 150,
  INTERVAL_MAX: 260,
  DURATION: 30,
  SPAWN_MUL: 2.2,
  TIP_MUL: 2,
};

// Meilensteine: jeweils fairer Preis +10 %
export const MILESTONES = [
  { id: 'm50', sold: 50, bonus: 0.1, text: '50 Burger verkauft' },
  { id: 'm250', sold: 250, bonus: 0.1, text: '250 Burger verkauft' },
  { id: 'm1000', sold: 1000, bonus: 0.1, text: '1.000 Burger verkauft' },
  { id: 'm5000', sold: 5000, bonus: 0.1, text: '5.000 Burger verkauft' },
  { id: 'm20000', sold: 20000, bonus: 0.1, text: '20.000 Burger verkauft' },
];

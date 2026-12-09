// Globale Spielkonstanten. Logik rechnet in Feldeinheiten (x: Spalten 0..9, Reihen 0..4).
const COLS = 9;
const ROWS = 5;
const STEP = 1 / 60;            // feste Logik-Schrittweite (60 Hz)
const SPAWN_X = 9.75;           // Gegner betreten das Feld von rechts
const MOWER_TRIGGER_X = 0.02;   // erreicht ein Gegner diese Linie, fährt der Rasenflitzer
const HOUSE_X = -0.7;           // dahinter ist das Haus -> Niederlage
const SKY_SUN_VALUE = 25;
const BOSS_DELAY = 50;        // Sekunden Aufbauphase, bevor der Boss erscheint
const SUN_LIFE = 10;            // Sekunden, bis ein liegengebliebener Tropfen verschwindet
const CC_IMMUNE = 2;            // Immunität nach Kontrolleffekten
const ROOF_EDGE = 5;            // Dachkante zwischen Spalte 5 und 6 (1-basiert)

// Upgrades: jede Stufe gibt diese Boni; Stufe 3 und 5 schalten Spezialeffekte frei.
const UPGRADE = { dmg: 0.08, hp: 0.10, cd: 0.04, maxLevel: 5, costs: [120, 260, 480, 800, 1250] };

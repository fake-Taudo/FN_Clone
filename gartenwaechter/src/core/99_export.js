// Schnittstelle der Spiellogik (für die App und für Node-Werkzeuge)
const CORE = {
  PLANTS, PLANT_IDS, PLANT_TRAITS, PLANT_REWARDS, START_PLANTS, ENEMIES, ENEMY_IDS, BOSSES, BOSS_IDS,
  WORLDS, LEVELS, LEVEL_BY_ID, BONUS_LEVELS, ENDLESS, CALIB, VARIANT_NAMES,
  Game, Bot, simulateLevel, simulateBatch, ownedBefore, botChooseDeck, botProfile, targetWinRate, buildWaves, levelEnemyTypes,
  makeRng, hashStr, STEP, COLS, ROWS,
  get META() { return typeof META !== 'undefined' ? META : null; },
};

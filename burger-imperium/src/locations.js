// =============================================================================
// locations.js – Standorte der Expansion (Etappe 4) und das Flagship (Etappe 5).
// Reine Daten. Die Filialen werden in dieser Reihenfolge eröffnet. Die erste
// kostet BRANCH_FIRST_COST, jede weitere das ECON.BRANCH_COST_FACTOR-Fache.
// map: Position auf der Weltkarte (0..1). special: Spezialzutat (nur dort).
// =============================================================================

export const BRANCH_FIRST_COST = 2000000;
export const FLAGSHIP = {
  id: 'flagship', name: 'Flagship', place: 'Burger-Hochhaus in der Skyline', cost: 500000000,
  requires: { branchesAtLevel: 4, level: 8 }, priceLevel: 260, map: [0.52, 0.18],
};

export const BRANCH_ORDER = ['innenstadt', 'raststaette', 'einkaufszentrum', 'strand', 'uni', 'bahnhof', 'stadion', 'flughafen'];

export const BRANCHES = {
  innenstadt: {
    name: 'Innenstadt', label: 'Innenstadt', idea: 'Viele Geschäftsleute, Mittagsansturm', special: 'ziegenkaese',
    mix: { sparfuchs: 0.15, normalo: 0.35, feinschmecker: 0.25, goenner: 0.2, tourist: 0.05 },
    priceMul: 1.1, events: ['Mittagsansturm!'], theme: 'city', map: [0.46, 0.42],
  },
  raststaette: {
    name: 'Autobahnraststätte', label: 'Raststätte', idea: 'Autoschlangen, Nachtbetrieb', special: 'roestzwiebeln',
    mix: { sparfuchs: 0.25, normalo: 0.45, feinschmecker: 0.05, goenner: 0.1, tourist: 0.15 },
    priceMul: 1.05, events: ['Ferienstau!', 'Nachtschicht der Trucker!'], theme: 'highway', map: [0.2, 0.3],
  },
  einkaufszentrum: {
    name: 'Einkaufszentrum', label: 'Einkaufszentrum', idea: 'Food-Court, Familien', special: 'bbq',
    mix: { sparfuchs: 0.3, normalo: 0.45, feinschmecker: 0.1, goenner: 0.1, tourist: 0.05 },
    priceMul: 1.0, events: ['Familienshopping!', 'Schlussverkauf!'], theme: 'mall', map: [0.62, 0.55],
  },
  strand: {
    name: 'Strandpromenade', label: 'Strand', idea: 'Sommer-Events, Eis und Shakes', special: 'ananas',
    mix: { sparfuchs: 0.15, normalo: 0.3, feinschmecker: 0.1, goenner: 0.15, tourist: 0.3 },
    priceMul: 1.2, events: ['Sommerwelle!', 'Strandfest!'], theme: 'beach', map: [0.82, 0.78],
  },
  uni: {
    name: 'Universität', label: 'Uni', idea: 'Studenten, Schnäppchen-Menüs', special: 'erdnuss',
    mix: { sparfuchs: 0.55, normalo: 0.3, feinschmecker: 0.1, goenner: 0.03, tourist: 0.02 },
    priceMul: 0.9, events: ['Prüfungsphase!', 'Semesterparty!'], theme: 'campus', map: [0.3, 0.62],
  },
  bahnhof: {
    name: 'Bahnhof', label: 'Bahnhof', idea: 'Pendler, schnelle Bestellungen', special: 'senf',
    mix: { sparfuchs: 0.25, normalo: 0.45, feinschmecker: 0.1, goenner: 0.1, tourist: 0.1 },
    priceMul: 1.05, events: ['Berufsverkehr!', 'Zugausfall, alle haben Hunger!'], theme: 'station', map: [0.55, 0.3],
  },
  stadion: {
    name: 'Stadion', label: 'Stadion', idea: 'Spieltag-Events, riesige Schlangen', special: 'chilikaese',
    mix: { sparfuchs: 0.2, normalo: 0.5, feinschmecker: 0.05, goenner: 0.15, tourist: 0.1 },
    priceMul: 1.15, events: ['Spieltag im Stadion!', 'Verlängerung!'], theme: 'stadium', map: [0.74, 0.38],
  },
  flughafen: {
    name: 'Flughafen', label: 'Flughafen', idea: 'Internationale Kunden, hohe Preise', special: 'trueffel',
    mix: { sparfuchs: 0.05, normalo: 0.25, feinschmecker: 0.2, goenner: 0.2, tourist: 0.3 },
    priceMul: 1.45, events: ['Urlaubsbeginn!', 'Verspätete Flüge!'], theme: 'airport', map: [0.88, 0.22],
  },
};

// Laufzeit-Standorte (Filialen als spielbare Maps) werden in stages.js erzeugt
export const LOCATIONS = {};

// =============================================================================
// menu.js – Rezepte, Geschmack, fairer Preis, Karte, Preise, Nachfrage,
// Kundenwahl und Verkaufsstatistik. Reine Logik ohne Zeichnen.
// =============================================================================
import { INGREDIENTS, SIDE_PRODUCTS, TASTE, ECON, PRICE_ZONES, CUSTOMER_TYPES, PREFERENCES, CUSTOMERS } from './config.js';
import { clamp } from './anim.js';

// Der feste Klassiker: bleibt immer auf der Karte
export const KLASSIKER = { id: 'klassiker', name: 'Klassiker', layers: ['patty', 'salat', 'sauce'], fixed: true };

// Kombi-Regeln (Bonus/Malus). Klein und leicht verständlich.
export const TASTE_RULES = [
  { all: ['speck', 'kaese'], v: 10, text: 'Passt gut: Speck + Käse' },
  { all: ['salat', 'tomate'], v: 8, text: 'Passt gut: Salat + Tomate' },
  { all: ['patty', 'kaese'], v: 5, text: 'Passt gut: Patty + Käse' },
  { all: ['jalapeno', 'kaese'], v: 8, text: 'Passt gut: Jalapeño + Käse' },
  { all: ['pilze', 'kaese'], v: 6, text: 'Passt gut: Pilze + Käse' },
  { all: ['avocado', 'tomate'], v: 8, text: 'Passt gut: Avocado + Tomate' },
  { all: ['ei', 'speck'], v: 10, text: 'Passt gut: Spiegelei + Speck' },
  { all: ['zwiebel', 'gurke'], v: 5, text: 'Passt gut: Zwiebel + Gurke' },
  { all: ['ananas', 'speck'], v: 10, text: 'Passt gut: Ananas + Speck' },
  { all: ['trueffel', 'pilze'], v: 12, text: 'Passt gut: Trüffel + Pilze' },
  { all: ['ziegenkaese', 'zwiebel'], v: 9, text: 'Passt gut: Ziegenkäse + Zwiebel' },
  { all: ['bbq', 'roestzwiebeln'], v: 10, text: 'Passt gut: BBQ + Röstzwiebeln' },
  { all: ['chilikaese', 'jalapeno'], v: 8, text: 'Passt gut: Chili-Käse + Jalapeño' },
  { all: ['erdnuss', 'gurke'], v: 8, text: 'Passt gut: Erdnuss + Gurke' },
  { all: ['senf', 'gurke'], v: 7, text: 'Passt gut: Senf + Gurke' },
  { all: ['ananas', 'gurke'], v: -6, text: 'Seltsame Mischung: Ananas + Gurke' },
];
export const TASTE_LIMITS = [
  { tag: 'sauce', max: 2, v: -15, text: 'Zu viel Sauce' },
  { tag: 'patty', max: 3, v: -12, text: 'Zu viel Fleisch' },
  { tag: 'scharf', max: 2, v: -10, text: 'Viel zu scharf' },
  { id: 'ei', max: 2, v: -8, text: 'Zu viele Eier' },
];

// Hilfsobjekt zum Abfragen eines Rezepts
export function recipeInfo(layers) {
  const counts = {};
  for (const l of layers) counts[l] = (counts[l] || 0) + 1;
  const tagCount = tag => layers.reduce((n, l) => n + ((INGREDIENTS[l] && INGREDIENTS[l].tags.includes(tag)) ? 1 : 0), 0);
  return {
    layers,
    count: id => counts[id] || 0,
    tag: tagCount,
    patties: () => tagCount('patty'),
    veg: () => tagCount('gemuese') + tagCount('frucht'),
  };
}

// Geschmack 0..100 mit Hinweisen
export function computeTaste(layers) {
  const info = recipeInfo(layers);
  const seen = {};
  let raw = 0;
  for (const l of layers) {
    const d = INGREDIENTS[l]; if (!d) continue;
    const n = seen[l] = (seen[l] || 0) + 1;
    raw += d.taste * d.q * Math.pow(TASTE.REPEAT_FALLOFF, n - 1);
  }
  const hints = [];
  for (const r of TASTE_RULES) {
    if (r.all.every(id => info.count(id) > 0)) { raw += r.v; hints.push({ text: r.text, good: r.v > 0 }); }
  }
  for (const lim of TASTE_LIMITS) {
    const n = lim.tag ? info.tag(lim.tag) : info.count(lim.id);
    if (n > lim.max) { raw += lim.v * (n - lim.max); hints.push({ text: lim.text, good: false }); }
  }
  const hasMeat = info.tag('fleisch') > 0, hasVeg = info.veg() > 0, hasTop = info.tag('kaese') + info.tag('sauce') > 0;
  if (hasMeat && hasVeg && hasTop) { raw += TASTE.BALANCE_BONUS; hints.push({ text: 'Ausgewogen: Fleisch, Gemüse und Käse oder Sauce', good: true }); }
  const taste = Math.round(100 * (1 - Math.exp(-Math.max(0, raw) / TASTE.SATURATION)));
  return { taste: clamp(taste, 0, 100), hints };
}

export function recipeCost(layers, priceLevel = 1, discount = 0) {
  let c = INGREDIENTS.broetchen.cost;
  for (const l of layers) c += (INGREDIENTS[l] ? INGREDIENTS[l].cost : 0);
  return c * priceLevel * (1 - discount);
}
export function tasteFactor(taste) { return TASTE.FACTOR_MIN + (TASTE.FACTOR_MAX - TASTE.FACTOR_MIN) * taste / 100; }

// Name automatisch vorschlagen (z. B. "Doppel-Käse")
export function suggestName(layers) {
  const info = recipeInfo(layers);
  const p = info.patties();
  const parts = [];
  if (info.count('premium') > 0) parts.push('Premium');
  if (p === 2) parts.push('Doppel'); else if (p === 3) parts.push('Dreifach'); else if (p >= 4) parts.push('Monster');
  const order = ['trueffel', 'ananas', 'chilikaese', 'bbq', 'ziegenkaese', 'erdnuss', 'senf', 'speck', 'jalapeno', 'avocado', 'pilze', 'ei', 'kaese', 'roestzwiebeln', 'tomate', 'gurke', 'zwiebel', 'salat'];
  const shortName = { kaese: 'Käse', speck: 'Speck', jalapeno: 'Feuer', avocado: 'Avocado', pilze: 'Pilz', ei: 'Frühstück', tomate: 'Tomate', gurke: 'Gurke', zwiebel: 'Zwiebel', salat: 'Garten', trueffel: 'Trüffel', ananas: 'Hawaii', chilikaese: 'Chili', bbq: 'BBQ', ziegenkaese: 'Ziege', erdnuss: 'Erdnuss', senf: 'Senf', roestzwiebeln: 'Röst' };
  for (const id of order) if (info.count(id) > 0) { parts.push(shortName[id]); break; }
  let name = parts.length ? parts.join('-') : 'Basic';
  if (!parts.length || (parts.length === 1 && (p === 2 || p === 3))) name += parts.length ? '-Burger' : '-Burger';
  return name.slice(0, 16);
}

// ---------------------------------------------------------------------------
// Produkte und Preise eines Standorts
// ---------------------------------------------------------------------------
export function priceZone(ratio) { for (const z of PRICE_ZONES) if (ratio <= z.max) return z; return PRICE_ZONES[PRICE_ZONES.length - 1]; }

// Kaufwahrscheinlichkeit eines Kundentyps bei Preisverhältnis r
export function acceptance(typeId, r, taste = 50) {
  const t = CUSTOMER_TYPES[typeId];
  let r50 = t.r50;
  if (t.tasteRaise) r50 += t.tasteRaise * (taste - 50) / 50;
  return 1 / (1 + Math.exp(t.k * (r - r50)));
}

// Erwartete Kaufquote (gewichtet nach Kundenmix)
export function expectedRate(mix, r, taste = 50) {
  let s = 0, w = 0;
  for (const id in mix) {
    const t = CUSTOMER_TYPES[id];
    const ok = taste >= t.minTaste ? 1 : 0;
    s += mix[id] * acceptance(id, r, taste) * ok; w += mix[id];
  }
  return w > 0 ? s / w : 0;
}

// Kunde wählt aus der Karte. offers: [{ pid, kind, price, fair, taste, available, recipe }]
export function chooseOrder(cust, offers, combo, kInfo) {
  const T = CUSTOMER_TYPES[cust.type];
  const burgers = offers.filter(o => o.kind === 'burger');
  const avail = burgers.filter(o => o.available);
  if (!avail.length) return { reject: 'soldout', fav: burgers[0] && burgers[0].pid };
  // Favorit ohne Preis (für "Ausverkauft"-Hinweis)
  const noise = {};
  for (const o of burgers) noise[o.pid] = Math.random() * 0.25;
  const util = o => T.tasteW * o.taste / 100 + (cust.pref && o.recipe && cust.pref.test(recipeInfo(o.recipe.layers)) ? cust.pref.bonus : 0) + noise[o.pid];
  let fav = null, favU = -1e9;
  for (const o of burgers) { const u = util(o); if (u > favU) { favU = u; fav = o; } }
  const tasty = avail.filter(o => o.taste >= T.minTaste);
  if (!tasty.length) return { reject: 'taste', fav: fav && fav.pid };
  let best = null, bestU = -1e9;
  const budget = T.budget * kInfo.fair;
  for (const o of tasty) {
    const r = o.price / Math.max(0.01, o.fair);
    let a = acceptance(cust.type, cust.regular ? r * 0.85 : r, o.taste);
    if (o.price > budget * (cust.regular ? 1.3 : 1)) a = 0;
    if (Math.random() >= a) continue;
    const u = util(o) + (1 - r) * 0.35;
    if (u > bestU) { bestU = u; best = o; }
  }
  if (!best) return { reject: 'expensive', fav: (fav && fav.available ? fav : tasty[0]).pid, wucher: tasty.every(o => o.price / o.fair > PRICE_ZONES[2].max) };
  const items = [best.pid];
  const lines = [{ o: best, r: best.price / best.fair }];
  // manche Kunden nehmen zwei Burger
  if (Math.random() < (T.double || 0)) { items.push(best.pid); lines.push({ o: best, r: best.price / best.fair }); }
  const comboOn = combo && combo.on;
  const boost = p => (comboOn ? p + (1 - p) * combo.discount * 3 : p);
  const side = (pid, prob) => {
    const o = offers.find(x => x.pid === pid && x.available);
    if (!o) return;
    if (Math.random() >= boost(prob)) return;
    const r = o.price / Math.max(0.01, o.fair);
    if (Math.random() >= acceptance(cust.type, r, o.taste)) return;
    items.push(pid); lines.push({ o, r });
  };
  side('pommes', T.side);
  side('getraenk', T.drink);
  side('dessert', T.side * 0.45);
  const isCombo = comboOn && items.includes('pommes') && items.includes('getraenk');
  let total = lines.reduce((s, l) => s + l.o.price, 0);
  if (isCombo) total *= (1 - combo.discount);
  return { items, lines, total, isCombo, favSoldOut: fav && !fav.available && fav !== best };
}

// Statistik-Eintrag
export function addStat(stats, pid, revenue, cost) {
  const s = stats[pid] || (stats[pid] = { sold: 0, revenue: 0, profit: 0 });
  s.sold++; s.revenue += revenue; s.profit += revenue - cost;
}

export { SIDE_PRODUCTS, CUSTOMERS, ECON };

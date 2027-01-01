// Kartenvalidierung (10.4): Weglänge, Weichen-Konsistenz, Portale, Spielfeldgrenzen, bebaubare Fläche,
// Bauplatz-Abdeckung, Wasserplätze, Hindernisse (Preise, blockierte starke Plätze), Kartenregeln, Spawnabstände.
// Aufruf: npm run validate:maps              → Tabelle in der Konsole
//         npm run validate:maps -- --progress → zusätzlich Ergebnis in PROGRESS.md eintragen
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIELD_H, FIELD_W, FOOTPRINT, HEART_RADIUS, KNOWN_MAP_EFFECTS, MapRuntime, PATH_HALF_WIDTH, mainPathIds, spawnPathIds } from "../packages/sim/src/map";
import type { MapDef, TowerDef } from "../packages/sim/src/types";
import { DATA_DIR, readAll } from "./lib/dataFiles";

export interface MapResult {
  id: string;
  name: string;
  weglaenge: number;
  bebaubar: number;
  bauplaetze: number;
  wasserplaetze: number;
  starkBlockiert: number;
  fehler: string[];
}

/** Grenzwerte aus 10.1 und 10.4. */
export const RULES = {
  wegMin: 45, wegMax: 110, /** Ohne Herzbaum darf der Weg länger sein (Karten zum Einsteigen). */ wegMaxFrei: 160, bebaubarMin: 0.18, bauplaetzeMin: 25, abdeckungMin: 12, abdeckungRadius: 4,
  /** Bis zu dieser Fläche (Zellen²) gilt Wasser als Tümpel oder Tank: ein Wasserplatz genügt. */
  kleinesWasser: 14,
  wasserplaetzeMin: 6, /** Karten ohne Herzbaum (nach Vorlage): Das Wasser darf am Rand liegen. */ wasserplaetzeFrei: 2, wasserAbdeckungMin: 6, spawnWegMin: 30, spawnAbstandMin: 5, hudRand: 2, starkMin: 2, portalSprungMin: 12,
  /** Anteil der besten Bauplätze, die als „stark“ gelten. */
  starkAnteil: 0.08,
};

const TEMPO_ARTEN = new Set(["laufband", "eis", "treibsand", "stroemung"]);
const ZYKLISCH = new Set(["regen", "nebel", "schneesturm", "hitzewelle", "sturmwellen", "lavafluss", "gezeiten", "magnetkran", "leuchtturm"]);

function probe(platzierung: "land" | "wasser", fuss: TowerDef["fussabdruck"]): TowerDef {
  return { fussabdruck: fuss, platzierung } as TowerDef;
}

const inField = (x: number, y: number) => x >= 0 && y >= 0 && x <= FIELD_W && y <= FIELD_H;
const inInterior = (x: number, y: number, m: number) => x >= m && y >= m && x <= FIELD_W - m && y <= FIELD_H - m;

export interface Spot { x: number; y: number; cov: number }

/** Nicht überlappende Plätze (gierig nach Abdeckung), Abstand = doppelter Fußabdruck. */
export function pack(spots: Spot[], minCov: number, footprint: number): Spot[] {
  const d2 = (footprint * 2) ** 2;
  const greedy = (sorted: Spot[]) => {
    const taken: Spot[] = [];
    for (const s of sorted) if (taken.every((t) => (t.x - s.x) ** 2 + (t.y - s.y) ** 2 >= d2 - 1e-9)) taken.push(s);
    return taken;
  };
  const good = spots.filter((s) => s.cov >= minCov);
  // zwei Reihenfolgen (beste Abdeckung zuerst, zeilenweise), die dichtere Packung zählt
  const a = greedy(good.slice().sort((p, q) => q.cov - p.cov || p.x - q.x || p.y - q.y));
  const b = greedy(good.slice().sort((p, q) => p.y - q.y || p.x - q.x));
  return a.length >= b.length ? a : b;
}

function coverage(rt: MapRuntime, x: number, y: number, r: number): number {
  let c = 0;
  for (const p of rt.paths) c += p.coverage(x, y, r);
  return c;
}

/** Analysiert die Bauplätze einer Karte (auch vom Karten-Werkzeug genutzt). */
export function analyzeSpots(def: MapDef, ignoreObstacles = false): { land: Spot[]; water: Spot[] } {
  const rt = new MapRuntime(def);
  const removed = new Set<string>(ignoreObstacles ? def.hindernisse.map((o) => o.id) : []);
  const land = probe("land", "klein"), water = probe("wasser", "mittel");
  const L: Spot[] = [], W: Spot[] = [];
  for (let x = 0.5; x < FIELD_W; x += 0.5) for (let y = 0.5; y < FIELD_H; y += 0.5) {
    if (rt.checkPlacement(land, x, y, [], removed) === null) L.push({ x, y, cov: coverage(rt, x, y, RULES.abdeckungRadius) });
    if (rt.checkPlacement(water, x, y, [], removed) === null) W.push({ x, y, cov: coverage(rt, x, y, RULES.abdeckungRadius) });
  }
  return { land: L, water: W };
}

/** Starke Bauplätze: die besten Plätze nach Abdeckung (ohne Hindernisse gerechnet), nicht unter dem HUD. */
export function strongSpots(def: MapDef): Spot[] {
  const rt = new MapRuntime(def);
  const all: Spot[] = [];
  const land = probe("land", "klein");
  const removed = new Set(def.hindernisse.map((o) => o.id));
  for (let x = 0.5; x < FIELD_W; x += 0.5) for (let y = 0.5; y < FIELD_H; y += 0.5) {
    if (!inInterior(x, y, RULES.hudRand + 0.5)) continue;
    if (rt.checkPlacement(land, x, y, [], removed) !== null) continue;
    all.push({ x, y, cov: coverage(rt, x, y, RULES.abdeckungRadius) });
  }
  all.sort((a, b) => b.cov - a.cov);
  const n = Math.max(6, Math.round(all.length * RULES.starkAnteil));
  return all.slice(0, n);
}

export function validateMap(def: MapDef): MapResult {
  const fehler: string[] = [];
  const rt = new MapRuntime(def);
  const tmp = [0, 0, 0];
  const ids = new Set(def.wege.map((w) => w.id));
  if (ids.size !== def.wege.length) fehler.push("Weg-Ids sind nicht eindeutig");

  // Weglänge der Hauptwege (Spawn-Wege und Portal-Ausgänge), nur der Teil im Spielfeld
  const mains = mainPathIds(def);
  const spawns = spawnPathIds(def);
  const wegMax = def.herzbaum ? RULES.wegMax : RULES.wegMaxFrei;
  let weglaenge = 0;
  for (const id of mains) {
    const p = rt.pathById.get(id)!;
    for (let d = 0; d < p.length; d += 0.05) { p.sample(d, tmp); if (inField(tmp[0], tmp[1])) weglaenge += 0.05; }
  }
  if (weglaenge < RULES.wegMin || weglaenge > wegMax) fehler.push(`Weglänge ${weglaenge.toFixed(1)} Zellen liegt außerhalb ${RULES.wegMin}–${wegMax}`);

  // Spawns: am Rand, weit genug vom Herzbaum, untereinander auf Abstand
  const spawnPts: [number, number][] = [];
  for (const id of spawns) {
    const p = rt.pathById.get(id)!;
    p.sample(0, tmp);
    if (inInterior(tmp[0], tmp[1], 1)) fehler.push(`Weg ${id} beginnt nicht am Spielfeldrand`);
    spawnPts.push([tmp[0], tmp[1]]);
    const total = rt.remaining(id, 0);
    if (!Number.isFinite(total)) fehler.push(`Weg ${id} erreicht das Ziel nicht`);
    else if (total < RULES.spawnWegMin) fehler.push(`Weg ${id}: nur ${total.toFixed(1)} Zellen vom Spawn zum Ziel (mind. ${RULES.spawnWegMin})`);
  }
  for (let i = 0; i < spawnPts.length; i++) for (let j = i + 1; j < spawnPts.length; j++) {
    const d = Math.hypot(spawnPts[i][0] - spawnPts[j][0], spawnPts[i][1] - spawnPts[j][1]);
    if (d < RULES.spawnAbstandMin) fehler.push(`Spawns ${spawns[i]} und ${spawns[j]} liegen nur ${d.toFixed(1)} Zellen auseinander`);
  }

  // Wege: Grenzen, Enden, Weichen, Mündungen, Portale, Abschnitte
  const baum = def.herzbaum;
  if (baum && !inInterior(baum[0], baum[1], RULES.hudRand)) fehler.push("Herzbaum liegt unter dem HUD-Rand oder außerhalb");
  const reach = new Set<string>(spawns);
  for (let k = 0; k < 8; k++) for (const w of def.wege) {
    if (!reach.has(w.id)) continue;
    for (const s of w.weichen || []) for (const z of s.ziele) reach.add(z);
    if (w.muendetIn) reach.add(w.muendetIn.weg);
  }
  for (const w of def.wege) {
    const p = rt.pathById.get(w.id)!;
    if (!reach.has(w.id)) fehler.push(`Weg ${w.id} wird von keinem Spawn erreicht`);
    for (const [x, y] of w.punkte) if (x < -3 || y < -3 || x > FIELD_W + 3 || y > FIELD_H + 3) fehler.push(`Weg ${w.id}: Punkt (${x}, ${y}) liegt weit außerhalb des Spielfelds`);
    if (!w.muendetIn) {
      const [ex, ey] = w.punkte[w.punkte.length - 1];
      if (baum ? Math.hypot(ex - baum[0], ey - baum[1]) > HEART_RADIUS + 0.6 : inField(ex, ey)) fehler.push(`Weg ${w.id} endet nicht ${baum ? "am Herzbaum" : "außerhalb des Spielfelds"}`);
    } else {
      const target = rt.pathById.get(w.muendetIn.weg);
      if (!target) fehler.push(`Weg ${w.id} mündet in unbekannten Weg ${w.muendetIn.weg}`);
      else if (w.muendetIn.bei > target.length) fehler.push(`Weg ${w.id}: Mündungspunkt hinter dem Ende von ${w.muendetIn.weg}`);
      else {
        target.sample(w.muendetIn.bei, tmp);
        const [ex, ey] = w.punkte[w.punkte.length - 1];
        const gap = Math.hypot(ex - tmp[0], ey - tmp[1]);
        if (w.muendetIn.portal) {
          if (!inField(ex, ey) || !inField(tmp[0], tmp[1])) fehler.push(`Portal von ${w.id} liegt außerhalb des Spielfelds`);
          if (gap < RULES.portalSprungMin) fehler.push(`Portal von ${w.id} springt nur ${gap.toFixed(1)} Zellen (mind. ${RULES.portalSprungMin})`);
        } else if (gap > 0.35) fehler.push(`Weg ${w.id} endet ${gap.toFixed(2)} Zellen neben seiner Mündung in ${w.muendetIn.weg}`);
      }
    }
    for (const s of w.weichen || []) {
      if (s.bei > p.length) fehler.push(`Weg ${w.id}: Weiche bei ${s.bei} liegt hinter dem Wegende`);
      if (s.ziele.length < 2) fehler.push(`Weg ${w.id}: Weiche bei ${s.bei} hat nur ein Ziel`);
      p.sample(s.bei, tmp);
      for (const z of s.ziele) {
        if (z === w.id) continue;
        const b = def.wege.find((x) => x.id === z);
        if (!b) { fehler.push(`Weiche auf ${w.id} zeigt auf unbekannten Weg ${z}`); continue; }
        const gap = Math.hypot(b.punkte[0][0] - tmp[0], b.punkte[0][1] - tmp[1]);
        if (gap > 0.35) fehler.push(`Abzweigung ${z} beginnt ${gap.toFixed(2)} Zellen neben der Weiche auf ${w.id}`);
      }
    }
    for (const a of w.abschnitte || []) {
      if (!(a.von < a.bis) || a.bis > p.length + 0.01) fehler.push(`Weg ${w.id}: Abschnitt ${a.art} ${a.von}–${a.bis} passt nicht auf den Weg`);
      if (TEMPO_ARTEN.has(a.art) && !a.tempo) fehler.push(`Weg ${w.id}: Abschnitt ${a.art} ohne Tempo`);
    }
  }
  const arts = new Set(def.wege.flatMap((w) => (w.abschnitte || []).map((a) => a.art)));

  // Kartenregeln vollständig und stimmig
  const seen = new Set<string>();
  for (const e of def.karteneffekte) {
    if (!KNOWN_MAP_EFFECTS.includes(e.typ)) { fehler.push(`Kartenregel „${e.typ}“ ist in der Simulation nicht umgesetzt`); continue; }
    if (seen.has(e.typ)) fehler.push(`Kartenregel „${e.typ}“ doppelt`);
    seen.add(e.typ);
    if (ZYKLISCH.has(e.typ)) {
      const z = e as { zyklus: number; dauer?: number; flut?: number; wechsel?: number; warnung?: number };
      const busy = (z.dauer ?? z.flut ?? 0) + (z.warnung ?? 0) + 2 * (z.wechsel ?? 0);
      if (busy >= z.zyklus) fehler.push(`Kartenregel „${e.typ}“: Ereignis länger als der Zyklus`);
    }
    if (e.typ === "lavafluss" && !arts.has("lava")) fehler.push("Lavafluss ohne markierten Lava-Abschnitt");
    if (e.typ === "gezeiten" && !arts.has("steg")) fehler.push("Gezeiten ohne Steg-Abschnitte");
    if (e.typ === "magnetkran" && rt.pathDistance(e.position[0], e.position[1]) > e.radius) fehler.push("Magnetkran erreicht den Weg nicht");
    if (e.typ === "laternen") for (const [x, y] of e.positionen) if (!inField(x, y)) fehler.push("Laterne außerhalb des Spielfelds");
    if (e.typ === "leuchtturm" && !inField(e.position[0], e.position[1])) fehler.push("Leuchtturm außerhalb des Spielfelds");
  }
  if (arts.has("lava") && !seen.has("lavafluss")) fehler.push("Lava-Abschnitt ohne Lavafluss-Regel");
  if (!def.besonderheit || def.besonderheit.length < 5) fehler.push("Besonderheit fehlt");

  // Hindernisse und Deko
  const obstIds = new Set<string>();
  for (const o of def.hindernisse) {
    if (obstIds.has(o.id)) fehler.push(`Hindernis-Id ${o.id} doppelt`);
    obstIds.add(o.id);
    if (!inField(o.position[0], o.position[1])) fehler.push(`Hindernis ${o.id} liegt außerhalb des Spielfelds`);
    if (rt.pathDistance(o.position[0], o.position[1]) < PATH_HALF_WIDTH + o.radius * 0.5) fehler.push(`Hindernis ${o.id} liegt auf dem Weg`);
    if (o.runde ? o.preis !== 0 : o.preis < 100 || o.preis > 2500 || o.preis % 5 !== 0) fehler.push(`Hindernis ${o.id}: Preis ${o.preis} (100–2500, durch 5 teilbar)`);
  }
  if (def.presse) {
    const [px, py] = def.presse.position, [kx, ky] = def.presse.knopf;
    if (rt.pathDistance(px, py) > def.presse.tiefe / 2) fehler.push("Die Presse liegt nicht über dem Weg");
    if (!inInterior(kx, ky, 1) || rt.pathDistance(kx, ky) < 0.9) fehler.push("Der Knopf der Presse liegt auf dem Weg oder am Rand");
  }
  for (const d of def.deko) {
    if (d.kollision && rt.pathDistance(d.position[0], d.position[1]) < PATH_HALF_WIDTH + d.groesse * 0.3) fehler.push(`Deko ${d.typ} bei (${d.position}) liegt auf dem Weg`);
  }
  for (const pl of def.sonderplatten || []) {
    if (!inInterior(pl.position[0], pl.position[1], RULES.hudRand)) fehler.push(`Sonderplatte bei (${pl.position}) liegt unter dem HUD-Rand`);
    if (rt.checkPlacement(probe("land", "klein"), pl.position[0], pl.position[1], [], new Set(def.hindernisse.map((o) => o.id))) !== null) fehler.push(`Auf der Sonderplatte bei (${pl.position}) kann kein Turm stehen`);
  }

  // Bebaubare Fläche (Raster 0,25)
  const land = probe("land", "klein"), wasser = probe("wasser", "mittel");
  const none = new Set<string>();
  let ok = 0, all = 0;
  for (let x = 0.125; x < FIELD_W; x += 0.25) for (let y = 0.125; y < FIELD_H; y += 0.25) {
    all++;
    if (rt.checkPlacement(land, x, y, [], none) === null || rt.checkPlacement(wasser, x, y, [], none) === null) ok++;
  }
  const bebaubar = ok / all;
  if (bebaubar < RULES.bebaubarMin) fehler.push(`Nur ${(bebaubar * 100).toFixed(1)} % bebaubar (mind. ${RULES.bebaubarMin * 100} %)`);

  // Bauplätze: nicht überlappende Plätze mit guter Wegabdeckung
  const sp = analyzeSpots(def, false);
  // getrennte Turmpositionen (Land oder Wasser) im Abstand von mindestens einer Zelle
  const both = new Map<string, Spot>();
  for (const s of [...sp.land, ...sp.water]) both.set(s.x + ":" + s.y, s);
  const bauplaetze = pack([...both.values()], RULES.abdeckungMin, 0.5).length;
  if (bauplaetze < RULES.bauplaetzeMin) fehler.push(`Nur ${bauplaetze} getrennte Bauplätze mit ≥ ${RULES.abdeckungMin} Zellen Wegabdeckung (mind. ${RULES.bauplaetzeMin})`);
  const wasserplaetze = def.wasser.length ? pack(sp.water, RULES.wasserAbdeckungMin, FOOTPRINT.mittel).length : 0;
  // Ein Tank oder Tümpel darf mit weniger auskommen als ein See
  const wasserMin = def.wasser.reduce((a, w) => a + flaeche(w), 0) < RULES.kleinesWasser ? 1 : def.herzbaum ? RULES.wasserplaetzeMin : RULES.wasserplaetzeFrei;
  if (def.wasser.length && wasserplaetze < wasserMin) fehler.push(`Nur ${wasserplaetze} Wasserplätze, die den Weg abdecken (mind. ${wasserMin})`);

  // Starke Bauplätze, die erst ein Hindernis freigibt
  const strong = strongSpots(def);
  const blockers = new Set<string>();
  for (const s of strong) {
    const hitting = def.hindernisse.filter((o) => Math.hypot(s.x - o.position[0], s.y - o.position[1]) < o.radius + FOOTPRINT.klein);
    if (hitting.length) for (const o of hitting) blockers.add(o.id);
  }
  const starkBlockiert = blockers.size;
  if (def.hindernisse.length && starkBlockiert < RULES.starkMin) fehler.push(`Nur ${starkBlockiert} Hindernisse blockieren starke Bauplätze (mind. ${RULES.starkMin})`);

  return { id: def.id, name: def.name, weglaenge, bebaubar, bauplaetze, wasserplaetze, starkBlockiert, fehler };
}

function flaeche(p: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(a) / 2;
}

export function validateMaps(maps: MapDef[] = readAll().maps): MapResult[] {
  return maps.map(validateMap);
}

export function markdownTable(rs: MapResult[]): string {
  const rows = rs.map((r) => `| ${r.id} | ${r.name} | ${r.weglaenge.toFixed(1)} | ${(r.bebaubar * 100).toFixed(1)} % | ${r.bauplaetze} | ${r.wasserplaetze || "–"} | ${r.starkBlockiert} | ${r.fehler.length ? "✗ " + r.fehler.join("; ") : "✓"} |`);
  return [
    `Grenzen: Weg ${RULES.wegMin}–${RULES.wegMax} Zellen · bebaubar ≥ ${RULES.bebaubarMin * 100} % · ≥ ${RULES.bauplaetzeMin} getrennte Bauplätze mit ≥ ${RULES.abdeckungMin} Zellen Weg in Reichweite ${RULES.abdeckungRadius} · ≥ ${RULES.wasserplaetzeMin} Wasserplätze (Karten mit Wasser) · ≥ ${RULES.starkMin} Hindernisse auf starken Bauplätzen`,
    "",
    "| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Hindernisse auf starken Plätzen | Ergebnis |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
  ].join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const rs = validateMaps();
  const table = markdownTable(rs);
  console.log(table);
  if (process.argv.includes("--progress")) {
    const file = join(DATA_DIR, "..", "PROGRESS.md");
    const start = "<!-- karten-validierung:start -->", end = "<!-- karten-validierung:ende -->";
    let md = readFileSync(file, "utf8");
    const block = `${start}\n### Kartenvalidierung (automatisch, ${new Date().toISOString().slice(0, 10)})\n\n${table}\n${end}`;
    md = md.includes(start) ? md.replace(new RegExp(`${start}[\\s\\S]*?${end}`), block) : md.trimEnd() + "\n\n" + block + "\n";
    writeFileSync(file, md);
  }
  if (rs.some((r) => r.fehler.length)) process.exit(1);
}

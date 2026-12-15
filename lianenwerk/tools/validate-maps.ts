// Kartenvalidierung (10.4): Weglänge, Weichen, Spielfeldgrenzen, bebaubare Fläche, Bauplatz-Abdeckung,
// Wasserplätze, Hindernisse, Kartenregeln, Spawnabstände.
// Aufruf: npm run validate:maps            → Tabelle in der Konsole
//         npm run validate:maps -- --progress → zusätzlich Ergebnis in PROGRESS.md eintragen
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { FIELD_H, FIELD_W, HEART_RADIUS, KNOWN_MAP_EFFECTS, MapRuntime, PATH_HALF_WIDTH } from "../packages/sim/src/map";
import { spawnPaths } from "../packages/sim/src/waves";
import type { MapDef, TowerDef } from "../packages/sim/src/types";
import { DATA_DIR, readAll } from "./lib/dataFiles";

export interface MapResult {
  id: string;
  name: string;
  weglaenge: number;
  bebaubar: number;
  bauplaetze: number;
  wasserplaetze: number;
  fehler: string[];
}

/** Grenzwerte aus 10.1. */
export const RULES = { wegMin: 45, wegMax: 110, bebaubarMin: 0.18, bauplaetzeMin: 25, abdeckungMin: 12, abdeckungRadius: 4, wasserplaetzeMin: 6, spawnWegMin: 30 };

function probe(platzierung: "land" | "wasser"): TowerDef {
  return { fussabdruck: "klein", platzierung } as TowerDef;
}

const inField = (x: number, y: number) => x >= 0 && y >= 0 && x <= FIELD_W && y <= FIELD_H;

export function validateMap(def: MapDef): MapResult {
  const fehler: string[] = [];
  const rt = new MapRuntime(def);
  const none = new Set<string>();
  const tmp = [0, 0, 0];

  // Weglänge der Hauptwege (Spawn-Wege), nur der Teil im Spielfeld
  const mains = spawnPaths(def);
  let weglaenge = 0;
  for (const id of mains) {
    const p = rt.pathById.get(id)!;
    let inside = 0;
    for (let d = 0; d < p.length; d += 0.05) { p.sample(d, tmp); if (inField(tmp[0], tmp[1])) inside += 0.05; }
    weglaenge += inside;
    // Spawn am Rand, Abstand Spawn → Herzbaum
    p.sample(0, tmp);
    if (inField(tmp[0] - 0.01, tmp[1] - 0.01) && tmp[0] > 1 && tmp[1] > 1 && tmp[0] < FIELD_W - 1 && tmp[1] < FIELD_H - 1) fehler.push(`Weg ${id} beginnt nicht am Spielfeldrand`);
    const total = rt.remaining(id, 0);
    if (total < RULES.spawnWegMin) fehler.push(`Weg ${id}: nur ${total.toFixed(1)} Zellen vom Spawn zum Herzbaum (mind. ${RULES.spawnWegMin})`);
  }
  if (weglaenge < RULES.wegMin || weglaenge > RULES.wegMax) fehler.push(`Weglänge ${weglaenge.toFixed(1)} Zellen liegt außerhalb ${RULES.wegMin}–${RULES.wegMax}`);

  // Wege enden am Herzbaum (sofern sie nicht in einen anderen Weg münden) und bleiben nahe am Feld
  const [hx, hy] = def.herzbaum;
  for (const w of def.wege) {
    for (const [x, y] of w.punkte) if (x < -3 || y < -3 || x > FIELD_W + 3 || y > FIELD_H + 3) fehler.push(`Weg ${w.id}: Punkt (${x}, ${y}) liegt weit außerhalb des Spielfelds`);
    if (!w.muendetIn) {
      const [ex, ey] = w.punkte[w.punkte.length - 1];
      if (Math.hypot(ex - hx, ey - hy) > HEART_RADIUS + 0.6) fehler.push(`Weg ${w.id} endet nicht am Herzbaum`);
    } else {
      const target = rt.pathById.get(w.muendetIn.weg);
      if (target && w.muendetIn.bei > target.length) fehler.push(`Weg ${w.id}: Mündungspunkt hinter dem Ende von ${w.muendetIn.weg}`);
    }
    const p = rt.pathById.get(w.id)!;
    for (const s of w.weichen || []) if (s.bei > p.length) fehler.push(`Weg ${w.id}: Weiche bei ${s.bei} liegt hinter dem Wegende`);
  }
  if (!inField(hx, hy)) fehler.push("Herzbaum liegt außerhalb des Spielfelds");

  // Hindernisse und Deko mit Kollision nicht auf dem Weg
  for (const o of def.hindernisse) {
    if (!inField(o.position[0], o.position[1])) fehler.push(`Hindernis ${o.id} liegt außerhalb des Spielfelds`);
    if (rt.pathDistance(o.position[0], o.position[1]) < PATH_HALF_WIDTH + o.radius * 0.5) fehler.push(`Hindernis ${o.id} liegt auf dem Weg`);
  }
  for (const d of def.deko) {
    if (d.kollision && rt.pathDistance(d.position[0], d.position[1]) < PATH_HALF_WIDTH + d.groesse * 0.3) fehler.push(`Deko ${d.typ} bei (${d.position}) liegt auf dem Weg`);
  }
  for (const e of def.karteneffekte) if (!KNOWN_MAP_EFFECTS.includes(e.typ)) fehler.push(`Kartenregel „${e.typ}“ ist in der Simulation nicht umgesetzt`);

  // Bebaubare Fläche (Raster 0,25) und Bauplätze mit guter Abdeckung (Raster 0,5)
  const land = probe("land"), wasser = probe("wasser");
  let ok = 0, all = 0;
  for (let x = 0.125; x < FIELD_W; x += 0.25) for (let y = 0.125; y < FIELD_H; y += 0.25) {
    all++;
    if (rt.checkPlacement(land, x, y, [], none) === null || rt.checkPlacement(wasser, x, y, [], none) === null) ok++;
  }
  const bebaubar = ok / all;
  if (bebaubar < RULES.bebaubarMin) fehler.push(`Nur ${(bebaubar * 100).toFixed(1)} % bebaubar (mind. ${RULES.bebaubarMin * 100} %)`);
  let bauplaetze = 0, wasserplaetze = 0;
  for (let x = 0.5; x < FIELD_W; x += 0.5) for (let y = 0.5; y < FIELD_H; y += 0.5) {
    if (rt.checkPlacement(wasser, x, y, [], none) === null) wasserplaetze++;
    if (rt.checkPlacement(land, x, y, [], none) !== null) continue;
    let cov = 0;
    for (const p of rt.paths) cov += p.coverage(x, y, RULES.abdeckungRadius);
    if (cov >= RULES.abdeckungMin) bauplaetze++;
  }
  if (bauplaetze < RULES.bauplaetzeMin) fehler.push(`Nur ${bauplaetze} Bauplätze mit ≥ ${RULES.abdeckungMin} Zellen Wegabdeckung (mind. ${RULES.bauplaetzeMin})`);
  if (def.wasser.length && wasserplaetze < RULES.wasserplaetzeMin) fehler.push(`Nur ${wasserplaetze} Wasserplätze (mind. ${RULES.wasserplaetzeMin})`);

  return { id: def.id, name: def.name, weglaenge, bebaubar, bauplaetze, wasserplaetze, fehler };
}

export function validateMaps(maps: MapDef[] = readAll().maps): MapResult[] {
  return maps.map(validateMap);
}

export function markdownTable(rs: MapResult[]): string {
  const rows = rs.map((r) => `| ${r.id} | ${r.name} | ${r.weglaenge.toFixed(1)} | ${(r.bebaubar * 100).toFixed(1)} % | ${r.bauplaetze} | ${r.wasserplaetze} | ${r.fehler.length ? "✗ " + r.fehler.join("; ") : "✓"} |`);
  return [
    `Grenzen: Weg ${RULES.wegMin}–${RULES.wegMax} Zellen · bebaubar ≥ ${RULES.bebaubarMin * 100} % · ≥ ${RULES.bauplaetzeMin} Bauplätze mit ≥ ${RULES.abdeckungMin} Zellen Weg in Reichweite ${RULES.abdeckungRadius}`,
    "",
    "| Karte | Name | Weg (Zellen) | bebaubar | Bauplätze | Wasserplätze | Ergebnis |",
    "|---|---|---|---|---|---|---|",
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

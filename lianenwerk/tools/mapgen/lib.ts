// Karten-Werkzeug: baut Karten-JSON aus kompakten Beschreibungen (Wegpunkte, Hindernis- und Deko-Listen).
import { MapRuntime, FIELD_W, FIELD_H, PATH_HALF_WIDTH } from "../../packages/sim/src/map";
import { PathRuntime } from "../../packages/sim/src/path";
import { Rng, hashSeed } from "../../packages/sim/src/rng";
import { strongSpots, analyzeSpots, type Spot } from "../validate-maps";
import type { MapDef, Vec, MapEffectDef, PathSectionDef, BlockedAreaDef, MapStyle, PlateDef, DecoDef, ObstacleDef } from "../../packages/sim/src/types";

export type Art = PathSectionDef["art"];

export interface WaySpec {
  id: string;
  punkte: Vec[];
  /** Weichen: Ziele (eigener Weg = bleiben). Der Ort ergibt sich aus dem ersten Punkt der Abzweigung. */
  weichen?: { ziele: string[] }[];
  muendetIn?: { weg: string; portal?: boolean };
  abschnitte?: { von: Vec; bis: Vec; art: Art; tempo?: number }[];
  /** Abschnitte automatisch, wo der Weg über Wasser läuft. */
  ueberWasser?: { art: Art; tempo?: number };
  /** Abschnitte automatisch, wo der Weg über Sperrflächen läuft (Brücken über Lava, Stege über Abgrund). */
  ueberSperre?: { art: Art };
}

/** `orte`: feste Plätze (die ersten `anzahl`-vielen, teuerste zuerst); ohne sie sucht das Werkzeug selbst. */
/** `runden`: Diese Hindernisse verschwinden von selbst in ihrer Runde (eine Zahl je Ort) und kosten nichts. */
export interface ObstSpec { typ: string; name: string; preis: [number, number]; radius: number; anzahl: number; orte?: Vec[]; runden?: number[] }
export interface DecoSpec { typ: string; anzahl: number; groesse: [number, number]; kollision: boolean; wo: "rand" | "frei" | "wasser" | "nahWeg" | "fern" | "sperre"; varianten?: number }

export interface MapSpec {
  id: string; fassung?: number; name: string; thema: string; stil: MapStyle; schwierigkeit: MapDef["schwierigkeit"]; level: number;
  beschreibung: string; rankaSatz: string; besonderheit: string;
  palette: Record<string, string>;
  /** Ohne Herzbaum laufen die Ballons am Ende aus dem Bild. */
  herzbaum?: Vec;
  pfeile?: MapDef["pfeile"];
  wegBreite?: number;
  wege: WaySpec[];
  wasser?: Vec[][];
  sperrflaechen?: BlockedAreaDef[];
  hindernisse: ObstSpec[];
  /** Wie viele (der teuersten) Hindernisse auf starke Bauplätze kommen. */
  stark: number;
  deko: DecoSpec[];
  dekoFix?: DecoDef[];
  presse?: MapDef["presse"];
  platten?: { art: PlateDef["art"]; anzahl: number; radius: number };
  laternen?: { anzahl: number; radius: number };
  effekte: MapEffectDef[];
  musik: MapDef["musik"];
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Abstand entlang des Wegs zum nächsten Punkt. */
export function project(p: PathRuntime, x: number, y: number): number {
  let best = Infinity, bd = 0;
  for (let i = 0; i < p.n; i++) {
    const d = (p.xs[i] - x) ** 2 + (p.ys[i] - y) ** 2;
    if (d < best) { best = d; bd = i * 0.05; }
  }
  return Math.min(p.length, bd);
}

function pointInPoly(x: number, y: number, poly: Vec[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function runs(p: PathRuntime, test: (x: number, y: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  for (let i = 0; i < p.n; i++) {
    const on = test(p.xs[i], p.ys[i]);
    if (on && start < 0) start = i;
    if ((!on || i === p.n - 1) && start >= 0) { out.push([start * 0.05, (on ? i : i - 1) * 0.05]); start = -1; }
  }
  // kleine Lücken schließen, Ränder etwas verlängern
  const merged: [number, number][] = [];
  for (const r of out) {
    const last = merged[merged.length - 1];
    if (last && r[0] - last[1] < 0.6) last[1] = r[1];
    else merged.push([r[0], r[1]]);
  }
  return merged.filter((r) => r[1] - r[0] > 0.4).map(([a, b]) => [Math.max(0, a - 0.35), Math.min(p.length, b + 0.35)]);
}

export function buildMap(s: MapSpec): MapDef {
  const rng = new Rng(hashSeed("karte", s.id));
  const water = s.wasser || [];
  const isWater = (x: number, y: number) => { let ins = false; for (const w of water) if (pointInPoly(x, y, w)) ins = !ins; return ins; };
  const isBlocked = (x: number, y: number) => (s.sperrflaechen || []).some((a) => pointInPoly(x, y, a.punkte));

  // Wege mit berechneten Abständen
  const prt = new Map<string, PathRuntime>();
  for (const w of s.wege) prt.set(w.id, new PathRuntime(w.id, w.punkte));
  const wege: MapDef["wege"] = s.wege.map((w) => {
    const p = prt.get(w.id)!;
    const out: MapDef["wege"][number] = { id: w.id, punkte: w.punkte.map(([x, y]) => [r2(x), r2(y)] as Vec) };
    if (w.weichen) {
      out.weichen = w.weichen.map((wb) => {
        const branch = s.wege.find((b) => b.id === wb.ziele.find((z) => z !== w.id))!;
        return { bei: r2(project(p, branch.punkte[0][0], branch.punkte[0][1])), ziele: wb.ziele };
      });
    }
    if (w.muendetIn) {
      const t = prt.get(w.muendetIn.weg)!;
      const [ex, ey] = w.punkte[w.punkte.length - 1];
      out.muendetIn = w.muendetIn.portal ? { weg: w.muendetIn.weg, bei: 0, portal: true } : { weg: w.muendetIn.weg, bei: r2(project(t, ex, ey)) };
    }
    const secs: PathSectionDef[] = [];
    for (const a of w.abschnitte || []) {
      const von = project(p, a.von[0], a.von[1]), bis = project(p, a.bis[0], a.bis[1]);
      const sec: PathSectionDef = { von: r2(Math.min(von, bis)), bis: r2(Math.max(von, bis)), art: a.art };
      if (a.tempo) sec.tempo = a.tempo;
      secs.push(sec);
    }
    if (w.ueberWasser) for (const [a, b] of runs(p, isWater)) { const sec: PathSectionDef = { von: r2(a), bis: r2(b), art: w.ueberWasser.art }; if (w.ueberWasser.tempo) sec.tempo = w.ueberWasser.tempo; secs.push(sec); }
    if (w.ueberSperre) for (const [a, b] of runs(p, isBlocked)) {
      // keine Brücke dort, wo schon ein eigener Abschnitt liegt (z. B. Seilbahn über die Kluft)
      if (secs.some((q) => q.von < b && q.bis > a)) continue;
      secs.push({ von: r2(a), bis: r2(b), art: w.ueberSperre.art });
    }
    if (secs.length) out.abschnitte = secs.sort((a, b) => a.von - b.von);
    return out;
  });

  const def: MapDef = {
    id: s.id, ...(s.fassung ? { fassung: s.fassung } : {}), name: s.name, thema: s.thema, stil: s.stil, schwierigkeit: s.schwierigkeit, level: s.level,
    beschreibung: s.beschreibung, rankaSatz: s.rankaSatz, besonderheit: s.besonderheit, palette: s.palette,
    ...(s.herzbaum ? { herzbaum: s.herzbaum } : {}), ...(s.pfeile ? { pfeile: s.pfeile } : {}), ...(s.wegBreite ? { wegBreite: s.wegBreite } : {}), wege, wasser: water, hindernisse: [], deko: [], karteneffekte: s.effekte, musik: s.musik,
  };
  if (s.sperrflaechen) def.sperrflaechen = s.sperrflaechen;
  if (s.presse) def.presse = s.presse;
  const rt = new MapRuntime(def);
  const cov = (x: number, y: number) => { let c = 0; for (const p of rt.paths) c += p.coverage(x, y, 4); return c; };
  const [hx, hy] = s.herzbaum ?? [-99, -99];

  // Hindernisse: die teuersten auf starke Bauplätze, der Rest auf mittlere Plätze
  const obstList: { spec: ObstSpec; preis: number }[] = [];
  for (const o of s.hindernisse) for (let i = 0; i < o.anzahl; i++) {
    if (o.runden) { obstList.push({ spec: o, preis: 0 }); continue; }
    const k = o.anzahl > 1 ? i / (o.anzahl - 1) : 0.5;
    obstList.push({ spec: o, preis: Math.min(o.preis[1], Math.max(o.preis[0], Math.round((o.preis[0] + (o.preis[1] - o.preis[0]) * k) / 50) * 50)) });
  }
  obstList.sort((a, b) => b.preis - a.preis);
  const placed: ObstacleDef[] = [];
  const blocked = (x: number, y: number, r: number) =>
    placed.some((o) => Math.hypot(o.position[0] - x, o.position[1] - y) < o.radius + r + 0.5) ||
    (s.dekoFix || []).some((d) => d.kollision && Math.hypot(d.position[0] - x, d.position[1] - y) < d.groesse * 0.55 + r + 0.3);
  // in den gemalten Szenen kleben Hindernisse nicht im Dickicht, am Ufer oder an einem Blickfang
  const eng = (x: number, y: number, r: number) => !!s.fassung && [0, 1, 2, 3, 4, 5, 6, 7].some((i) => { const a = (i / 8) * 6.2832, q = r + 0.15; return isBlocked(x + Math.cos(a) * q, y + Math.sin(a) * q) || isWater(x + Math.cos(a) * q, y + Math.sin(a) * q); });
  const strong = strongSpots(def);
  const usedStrong: Spot[] = [];
  let id = 1;
  for (let i = 0; i < obstList.length; i++) {
    const { spec, preis } = obstList[i];
    const nr = placed.filter((o) => o.typ === spec.typ).length;
    let pos: Vec | null = spec.orte?.[nr] ?? null;
    if (!pos && i < s.stark) {
      for (const sp of strong) {
        if (usedStrong.some((u) => Math.hypot(u.x - sp.x, u.y - sp.y) < (s.fassung ? 3 : 4))) continue;
        if (rt.pathDistance(sp.x, sp.y) < (s.fassung ? 0.72 + spec.radius * 0.95 : PATH_HALF_WIDTH + spec.radius * 0.5 + 0.05)) continue;
        if (blocked(sp.x, sp.y, spec.radius) || eng(sp.x, sp.y, spec.radius)) continue;
        usedStrong.push(sp); pos = [sp.x, sp.y]; break;
      }
    }
    for (let tries = 0; !pos && tries < 4000; tries++) {
      const x = r1(rng.range(1.2, FIELD_W - 1.2)), y = r1(rng.range(1.2, FIELD_H - 1.2));
      const pd = rt.pathDistance(x, y);
      if (pd < (s.fassung ? 0.74 + spec.radius : PATH_HALF_WIDTH + spec.radius * 0.5 + 0.35) || pd > 3.2) continue;
      if (eng(x, y, spec.radius)) continue;
      if (isWater(x, y) || isBlocked(x, y) || Math.hypot(x - hx, y - hy) < 2.6) continue;
      // nicht hinter der Krone des Herzbaums verstecken
      if (s.fassung && Math.abs(x - hx) < 2.6 && y < hy && y > hy - 4.2) continue;
      if (blocked(x, y, spec.radius)) continue;
      const c = cov(x, y);
      if (c < 5) continue;
      pos = [x, y];
    }
    if (!pos) throw new Error(`${s.id}: kein Platz für Hindernis ${spec.typ}`);
    placed.push({ id: "h" + id++, typ: spec.typ, name: spec.name, position: [r2(pos[0]), r2(pos[1])], radius: spec.radius, preis: preis, ...(spec.runden ? { runde: spec.runden[nr] } : {}) });
  }
  def.hindernisse = placed.sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)));

  // Sonderplatten auf gute, freie Plätze (nicht auf Hindernissen)
  if (s.platten) {
    const plates: PlateDef[] = [];
    const sorted = strong.length ? analyzeSpots(def, false).land.filter((sp) => sp.x > 3 && sp.x < 29 && sp.y > 3 && sp.y < 15).sort((a, b) => b.cov - a.cov) : [];
    for (const sp of sorted) {
      if (plates.length >= s.platten.anzahl) break;
      if (s.fassung && Math.abs(sp.x - hx) < 3 && sp.y > hy - 4.4 && sp.y < hy + 1.4) continue; // nicht unter der Baumkrone
      if (plates.some((p) => Math.hypot(p.position[0] - sp.x, p.position[1] - sp.y) < 3.2)) continue;
      if (placed.some((o) => Math.hypot(o.position[0] - sp.x, o.position[1] - sp.y) < o.radius + 1.6)) continue;
      plates.push({ art: s.platten.art, position: [sp.x, sp.y], radius: s.platten.radius });
    }
    if (plates.length < s.platten.anzahl) throw new Error(`${s.id}: nur ${plates.length} Sonderplatten`);
    def.sonderplatten = plates;
  }

  // Laternen gleichmäßig entlang der Hauptwege, etwas neben dem Weg
  const deko: DecoDef[] = [...(s.dekoFix || [])];
  if (s.laternen) {
    const pos: Vec[] = [];
    const main = rt.paths[0];
    const tmp = [0, 0, 0];
    const total = rt.paths.reduce((a, p) => a + p.length, 0);
    let k = 0;
    for (let guard = 0; pos.length < s.laternen.anzahl && guard < 400; guard++) {
      const along = ((k + 0.5) / s.laternen.anzahl) * total + (guard >= s.laternen.anzahl ? (guard * 1.7) % 6 : 0);
      k = (k + 1) % s.laternen.anzahl;
      let acc = 0, path = main;
      for (const p of rt.paths) { if (along <= acc + p.length) { path = p; break; } acc += p.length; }
      path.sample(Math.min(path.length, along - acc), tmp);
      for (const side of [1, -1]) {
        const x = r1(tmp[0] - Math.sin(tmp[2]) * 1.4 * side), y = r1(tmp[1] + Math.cos(tmp[2]) * 1.4 * side);
        if (x < 2.5 || y < 2.5 || x > 29.5 || y > 15.5) continue;
        if (rt.pathDistance(x, y) < 1.1 || isWater(x, y)) continue;
        if (pos.some((p) => Math.hypot(p[0] - x, p[1] - y) < 4.5)) continue;
        if (placed.some((o) => Math.hypot(o.position[0] - x, o.position[1] - y) < o.radius + 0.8)) continue;
        pos.push([x, y]);
        break;
      }
    }
    if (pos.length < s.laternen.anzahl) throw new Error(`${s.id}: nur ${pos.length} Laternen`);
    def.karteneffekte = def.karteneffekte.map((e) => (e.typ === "laternen" ? { ...e, positionen: pos } : e));
    for (const p of pos) deko.push({ typ: "laterne", position: p, groesse: 0.7, kollision: true });
  }

  // Deko
  for (const d of s.deko) {
    let n = 0;
    for (let tries = 0; n < d.anzahl && tries < 6000; tries++) {
      const x = r1(rng.range(0.3, FIELD_W - 0.3)), y = r1(rng.range(0.3, FIELD_H - 0.3));
      const g = r2(rng.range(d.groesse[0], d.groesse[1]));
      const pd = rt.pathDistance(x, y);
      const w = isWater(x, y), bl = isBlocked(x, y);
      if (d.wo === "wasser") { if (!w || pd < 1.2) continue; }
      else if (d.wo === "sperre") { if (!bl || pd < 1) continue; }
      else if (w || bl) continue;
      if (d.wo === "nahWeg") { if (pd < 0.95 || pd > 1.7) continue; }
      else if (d.wo === "rand") { const edge = Math.min(x, y, FIELD_W - x, FIELD_H - y); if (edge > 1.8 && pd < 2.8) continue; if (pd < PATH_HALF_WIDTH + g * 0.45 + 0.25) continue; }
      else if (d.wo === "fern") { if (pd < 2.2) continue; }
      else if (pd < PATH_HALF_WIDTH + g * 0.35 + 0.3) continue;
      if (Math.hypot(x - hx, y - hy) < 2.2) continue;
      if (placed.some((o) => Math.hypot(o.position[0] - x, o.position[1] - y) < o.radius + g * 0.5 + 0.2)) continue;
      if ((def.sonderplatten || []).some((p) => Math.hypot(p.position[0] - x, p.position[1] - y) < p.radius + g * 0.4 + 0.3)) continue;
      if (deko.some((o) => Math.hypot(o.position[0] - x, o.position[1] - y) < (o.groesse + g) * (o.kollision || d.kollision ? 0.5 : 0.3))) continue;
      const item: DecoDef = { typ: d.typ, position: [x, y], groesse: g, kollision: d.kollision };
      if (d.varianten) item.variante = rng.int(0, d.varianten - 1);
      deko.push(item);
      n++;
    }
  }
  def.deko = deko;
  return def;
}

/** JSON mit kompakten Zahlen-Arrays (wie die übrigen Datendateien). */
export function formatJson(v: unknown): string {
  const raw = JSON.stringify(v, null, 2);
  return raw.replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]").replace(/\[\n\s+("[^"\n]*"(?:,\n\s+"[^"\n]*")*)\n\s+\]/g, (_m, inner: string) => "[" + inner.replace(/,\n\s+/g, ", ") + "]") + "\n";
}

export { FIELD_W, FIELD_H };

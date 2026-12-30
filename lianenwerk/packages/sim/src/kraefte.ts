// Kräfte: einmalige Helfer, die man mit Affengeld kauft und in der Partie einsetzt (data/kraefte.json).
// Sofort wirkende (Sturm, Boost, Zeitstopp …), Fallen auf dem Weg und Dinge, die bis zum Ende der Partie stehen bleiben.
import datei from "@data/kraefte.json";
import { geldFaktor } from "./balance";
import { applyStatus, reinige, strike, type HitSrc } from "./combat";
import { ZK, type Zone } from "./entities";
import type { Game, PlayerState } from "./game";
import { faehigkeitVon } from "./helden";
import { FIELD_H, FIELD_W, PATH_HALF_WIDTH, type Blocker, type MapRuntime, type PlaceReason } from "./map";
import { bauerSammelt } from "./plantage";
import { explode } from "./projectiles";
import { TEXTS, fehler } from "./texts";
import type { ModeDef, TowerDef } from "./types";
import { OHNE_WISSEN, type WissenStand } from "./wissen";

export type KraftArt = "sofort" | "aufstellen" | "weg";
export interface KraftDef {
  id: string; name: string; preis: number; art: KraftArt;
  /** Wohin? `keins`: wirkt sofort, sonst ein Punkt auf dem Weg, an Land, auf dem Wasser oder Platz für einen See. */
  ziel: "keins" | "land" | "wasser" | "weg" | "see";
  icon: string; kurz: string; text: string; werte: Record<string, number>;
  /** Platzbedarf auf der Karte. */
  radius?: number;
  nurKampf?: boolean;
  /** Bringt Bananen: gesperrt, wo es keine Zusatzeinnahmen gibt. */
  braucht?: "geld";
}
export const KRAEFTE = (datei as unknown as { kraefte: KraftDef[] }).kraefte;
/** So viele von einer Sorte passen höchstens ins Lager. */
export const KRAFT_MAX = datei.hoechstens;
const NACH_ID = new Map(KRAEFTE.map((k) => [k.id, k]));
export const kraftDef = (id: string): KraftDef | undefined => NACH_ID.get(id);
/** Nur bekannte Kräfte mit gültiger Anzahl (Prüfung im Server und beim Laden). */
export function sauberesLager(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (v && typeof v === "object") for (const k of KRAEFTE) { const n = Math.floor(Number((v as Record<string, unknown>)[k.id])); if (n > 0) out[k.id] = Math.min(KRAFT_MAX, n); }
  return out;
}

/** Gibt es in dieser Partie Kräfte (und Affenwissen)? */
export const hilfenErlaubt = (m: ModeDef): boolean => !m.pur;
export const kraftErlaubt = (m: ModeDef, k: KraftDef): boolean => hilfenErlaubt(m) && !(k.braucht === "geld" && (geldFaktor(m) <= 0 || !!m.sandkasten));

/** Etwas, das bis zum Ende der Partie auf der Karte steht: Bananenbauer, Technikroboter, Ponton, See. */
export interface Objekt { id: number; art: string; x: number; y: number; r: number; owner: string; radius: number; lauert: boolean; cd: number }

/** Objekte als Hindernisse für Türme; Ponton und See ändern dazu den Untergrund. */
export const objektBlocker = (list: readonly { art: string; x: number; y: number; r: number }[]): Blocker[] =>
  list.map((o) => (o.art === "ponton" ? { x: o.x, y: o.y, r: 0, flaeche: { art: "land", r: o.r } } : o.art === "see" ? { x: o.x, y: o.y, r: 0, flaeche: { art: "wasser", r: o.r } } : { x: o.x, y: o.y, r: o.r }));

const punkt = [0, 0, 0];
/** Nächster Punkt auf einem Weg, höchstens `max` entfernt. */
export function wegpunkt(m: MapRuntime, x: number, y: number, max = 1.2): { path: string; dist: number; x: number; y: number } | null {
  let best: { path: string; dist: number; x: number; y: number } | null = null, bd = max;
  for (const p of m.paths) for (let d = 0; d <= p.length; d += 0.1) {
    p.sample(d, punkt);
    const f = Math.hypot(punkt[0] - x, punkt[1] - y);
    if (f < bd && punkt[0] > 0.2 && punkt[0] < FIELD_W - 0.2 && punkt[1] > 0.2 && punkt[1] < FIELD_H - 0.2) { bd = f; best = { path: p.id, dist: d, x: punkt[0], y: punkt[1] }; }
  }
  return best;
}

const KLEIN = { fussabdruck: "klein", platzierung: "land" } as TowerDef;
/** Passt die Kraft an diese Stelle? Türme und schon aufgestellte Dinge stecken in `da`. */
export function kraftPlatz(m: MapRuntime, k: KraftDef, x: number, y: number, da: readonly Blocker[], weg: ReadonlySet<string>): PlaceReason | null {
  if (k.ziel === "keins") return null;
  if (k.ziel === "weg") return wegpunkt(m, x, y) ? null : "aufWeg";
  if (k.ziel === "land") return m.checkPlacement(KLEIN, x, y, da, weg);
  const r = k.radius ?? 1.5, wasser = k.ziel === "wasser";
  if (x - r < 0.1 || y - r < 0.1 || x + r > FIELD_W - 0.1 || y + r > FIELD_H - 0.1) return "rand";
  if (m.pathDistance(x, y) < PATH_HALF_WIDTH + r * 0.92) return "weg";
  for (const o of m.def.hindernisse) if (!weg.has(o.id) && Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + r * 0.92) return "hindernis";
  for (const d of m.def.deko) if (d.kollision && Math.hypot(x - d.position[0], y - d.position[1]) < d.groesse * 0.5 + r * 0.92) return "deko";
  if (Math.hypot(x - m.def.herzbaum[0], y - m.def.herzbaum[1]) < 1.4 + r) return "herzbaum";
  for (const b of da) if (Math.hypot(x - b.x, y - b.y) < (b.flaeche?.r ?? b.r) + r - 1e-6) return "turm";
  for (let i = 0; i < 17; i++) {
    const a = (i * Math.PI) / 8, q = i === 16 ? 0 : r * 0.94, px = x + Math.cos(a) * q, py = y + Math.sin(a) * q;
    if (m.isBlocked(px, py)) return "gelaende";
    if (m.isWater(px, py) !== wasser) return wasser ? "wasser" : "land";
  }
  return null;
}

// ---------- Einsetzen ----------

const quelle = (p: PlayerState): HitSrc => ({ owner: p.id, tower: null, stats: null });
type Antwort = { ok: true; id?: number } | { ok: false; grund: string; text: string };
const nein = (grund: string, text: string): Antwort => ({ ok: false, grund, text });

export function setzeKraftEin(g: Game, p: PlayerState, id: string, x?: number, y?: number): Antwort {
  const k = kraftDef(id), sand = !!g.mode.sandkasten;
  if (!k || g.tutorial) return nein("kraft", fehler("nichtErlaubt"));
  if (!kraftErlaubt(g.mode, k)) return nein("modus", fehler("kraftModus"));
  if (!sand && !(p.kraefte?.[id] ?? 0)) return nein("vorrat", fehler("kraftLeer"));
  if (k.nurKampf && g.phase !== "kampf") return nein("phase", fehler("nurInRunde"));
  if (id === "ernte" && p.ernte) return nein("laeuft", fehler("kraftLaeuft"));
  let px = x ?? 16, py = y ?? 9;
  if (k.ziel !== "keins") {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return nein("ort", fehler("ort"));
    if (k.ziel !== "weg") { px = Math.round(px * 4) / 4; py = Math.round(py * 4) / 4; }
    const grund = kraftPlatz(g.map, k, px, py, g.belegt(), g.removed) ?? (k.ziel === "weg" || g.bereichFrei(p, px, py) ? null : "bereich");
    if (grund) return nein(grund, TEXTS.platzieren.lang[grund]);
  }
  const w = p.stand.kraftWerte(id, k.werte), src = quelle(p);
  let neu: number | undefined;
  switch (id) {
    case "sturm": {
      const n = w.wellen;
      for (let i = 0; i < n; i++) g.schedule(0.7 + i * 0.4, () => {
        if (g.phase !== "kampf") return;
        for (const e of g.enemies.slice()) if (e.alive && e.portalT <= 0) strike(g, e, w.schaden / n, "energie", src, { alles: true, area: true, noStatus: true, cap: e.def.kind === "boss" ? Math.max(1, Math.floor((e.hpMax * w.boss) / n)) : undefined });
      });
      break;
    }
    case "boost": p.boostT = Math.max(p.boostT ?? 0, w.dauer); p.boostF = w.faktor; g.buffDirty = true; g.markTowersChanged(); break;
    case "zeit": g.zeitT = Math.max(g.zeitT, w.dauer); g.zeitBoss = w.boss; break;
    case "ernte": p.ernte = w.anteil; p.ernteSumme = 0; break;
    case "geld": { const n = Math.round(w.geld * geldFaktor(g.mode)); p.kerne += n; p.verdient += n; break; }
    case "bauer": case "roboter": case "ponton": case "see": neu = stelleAuf(g, p.id, p.stand, k, px, py).id; break;
    default: { // Fallen auf dem Weg
      const q = wegpunkt(g.map, px, py)!;
      px = q.x; py = q.y;
      const z = legeFalle(g, p.id, k, w, px, py);
      z.path = q.path; z.dist = q.dist;
      neu = z.id;
    }
  }
  if (!sand) p.kraefte![id]--;
  g.stats.kraefte = { ...g.stats.kraefte, [id]: (g.stats.kraefte?.[id] ?? 0) + 1 };
  g.events.push({ k: "kraft", owner: p.id, kraft: id, x: px, y: py, dauer: w.dauer ?? 0, id: neu ?? 0 });
  return { ok: true, id: neu };
}

export function stelleAuf(g: Game, owner: string, stand: WissenStand, k: KraftDef, x: number, y: number): Objekt {
  const w = stand.kraftWerte(k.id, k.werte), o: Objekt = { id: g.nextObjektId++, art: k.id, x, y, r: k.radius ?? 0.45, owner, radius: w.radius ?? 0, lauert: !!w.lauert, cd: 0 };
  g.objekte.push(o);
  g.objekteGeaendert();
  return o;
}

const zoneArt = (id: string): number => (id === "naegel" ? ZK.strassennaegel : id === "kleber" ? ZK.klebefalle : id === "tarnfalle" ? ZK.tarnfalle : ZK.moabmine);
/** Falle einer Kraft: bleibt liegen, bis sie verbraucht ist, auch über Runden hinweg. */
export function legeFalle(g: Game, owner: string, k: KraftDef, w: Record<string, number>, x: number, y: number): Zone {
  const z = g.addZone({ kind: zoneArt(k.id), x, y, r: k.radius ?? 0.5, dur: 1e6, damage: w.schaden ?? 0, art: k.id === "mine" ? "explosion" : "hitze", owner });
  z.mine = true; z.kraft = k.id; z.werte = w; z.armed = 0.35;
  z.naegel = z.naegelMax = Math.max(1, Math.round(w.anzahl ?? 1));
  return z;
}

/** Ein Tick einer Falle auf dem Weg. */
export function stepFalleKraft(g: Game, z: Zone): void {
  const w = z.werte!, src: HitSrc = { owner: z.owner, tower: null, stats: null };
  for (const e of g.queryCircle(z.x, z.y, z.r * 0.8, [])) {
    if (!z.alive) return;
    if (e.offGround && z.kraft !== "mine") continue;
    if (z.kraft === "mine") {
      if (!e.isBossLike) continue;
      z.alive = false;
      explode(g, z.x, z.y, 1.2, 1, "explosion", src, null, true, true);
      for (const o of g.queryCircle(z.x, z.y, w.umkreis, [])) if (o.isBossLike) strike(g, o, w.schaden, "explosion", src, { alles: true, area: true, noStatus: true, cap: o.def.kind === "boss" ? Math.max(1, Math.floor(o.hpMax * w.boss)) : undefined });
      g.events.push({ k: "boom", x: z.x, y: z.y, r: w.umkreis, art: "explosion" });
      return;
    }
    if (z.hits.includes(e.id)) continue;
    if (z.kraft === "tarnfalle") { if (!e.camo || !reinige(g, e, { tarnung: true })) continue; }
    else if (z.kraft === "kleber") {
      if (e.isBossLike && !w.boss) continue;
      if (!applyStatus(g, e, "klebrig", { staerke: w.staerke, dauer: w.dauer }, src)) continue;
    } else strike(g, e, z.damage, "hitze", src, { alles: e.def.kind === "ballon", noStatus: true });
    z.hits.push(e.id);
    if (z.hits.length > 700) z.hits.splice(0, 100);
    if (--z.naegel <= 0) { z.alive = false; g.events.push({ k: "zoneGone", x: z.x, y: z.y }); return; }
  }
}

// ---------- Laufende Wirkungen ----------

/** Fähigkeiten, die der Technikroboter nicht selbst auslöst: Sie brauchen eine Entscheidung. */
const NICHT_AUTOMATISCH = ["wechsel", "kredit"];

export function stepKraefte(g: Game, dt: number): void {
  for (const p of g.players) if (p.boostT) { p.boostT = Math.max(0, p.boostT - dt); if (!p.boostT) { g.buffDirty = true; g.markTowersChanged(); } }
  for (const o of g.objekte) {
    if (o.art === "bauer") { bauerSammelt(g, o); continue; }
    if (o.art !== "roboter") continue;
    o.cd -= dt;
    if (o.cd > 0) continue;
    o.cd = 0.4;
    if (!g.enemies.some((e) => e.alive) || (o.lauert && !g.queryCircle(o.x, o.y, o.radius, []).length)) continue;
    let best = null as Game["towers"][number] | null, bd = o.radius;
    for (const t of g.towers) if (t.owner === o.owner && t.abilityUnlocked && !NICHT_AUTOMATISCH.includes(String(faehigkeitVon(t, 0)?.wirkung.typ))) { const d = Math.hypot(t.x - o.x, t.y - o.y); if (d < bd) { bd = d; best = t; } }
    if (!best || best.abilityCd > 0) continue;
    const f = faehigkeitVon(best, 0)!;
    let ziel: { x: number; y: number } | undefined;
    if (f.wirkung.typ === "uebertakten") ziel = g.towers.filter((t) => t !== best && !t.isSupport && Math.hypot(t.x - best!.x, t.y - best!.y) <= best!.range + 2).sort((a, b) => b.invested - a.invested || a.id - b.id)[0];
    else if (f.zielpunkt) ziel = g.enemies.filter((e) => e.alive && e.portalT <= 0).sort((a, b) => b.totalHp - a.totalHp || a.id - b.id)[0];
    if (f.zielpunkt && !ziel) continue;
    if (g.command({ c: "ability", p: o.owner, id: best.id, x: ziel?.x, y: ziel?.y }).ok) g.events.push({ k: "roboter", id: o.id, x: o.x, y: o.y });
  }
}

/** Rundenende: „Reiche Ernte“ zahlt aus. */
export function ernteAuszahlen(g: Game): void {
  for (const p of g.players) {
    if (!p.ernte) continue;
    const n = Math.floor((p.ernteSumme ?? 0) * p.ernte);
    p.ernte = undefined; p.ernteSumme = undefined;
    if (n <= 0) continue;
    p.kerne += n; p.verdient += n;
    g.events.push({ k: "ernteZahlt", owner: p.id, n });
  }
}

/** Preis einer Kraft im Laden. */
export const kraftPreis = (k: KraftDef, stand: WissenStand = OHNE_WISSEN): number => stand.kraftPreis(k.id, k.preis);

// Affenwissen in der Partie: Lage auf dem Feld, Manaschild, Nägel zur Vorbereitung, kreuzende Strahlen, Ranken und die
// zwei gemeinsamen Fähigkeiten. Was sich als Turmwert ausdrücken lässt, steckt in wissen.ts.
import { ZK, type Tower } from "./entities";
import type { Game, PlayerState } from "./game";
import { kraftDef, legeFalle } from "./kraefte";
import { explode } from "./projectiles";
import { srcFor } from "./towerAI";
import { fehler } from "./texts";
import { OHNE_WISSEN, WISSEN, wissenStand, type WissenStand } from "./wissen";
import { setzeWerte, turmWerte } from "./besonderes";
import { faehigkeitVon } from "./helden";

type W = Record<string, unknown>;
const zahl = (v: unknown, d: number): number => (v === undefined ? d : Number(v));

/** Wissen eines Spielers in dieser Partie (Schimpansen und Tutorial: keins). */
export const standFuer = (p: { wissen?: string[] }, erlaubt: boolean): WissenStand => (erlaubt ? wissenStand(p.wissen) : OHNE_WISSEN);

const hoechste = (t: Tower): number => Math.max(t.levels.A, t.levels.B, t.levels.C);
/** Wie weit sind die Primäraffen dieses Spielers? „jung“: alle unter Stufe 3, „reif“: alle auf 3 oder 4. */
export function primaerLage(g: Game, owner: string): "jung" | "reif" | "" {
  const da = g.towers.filter((t) => t.owner === owner && !t.def.held && t.def.kategorie === "Primär").map(hoechste);
  return !da.length ? "" : da.every((n) => n < 3) ? "jung" : da.every((n) => n === 3 || n === 4) ? "reif" : "";
}

/** Bestimmt neu, welche Bedingungen gerade für welchen Turm gelten, und rechnet nur dort neu, wo sich etwas ändert. */
export function lageNeu(g: Game): void {
  for (const p of g.players) {
    if (!p.stand.lageabhaengig) continue;
    const eigene = g.towers.filter((t) => t.owner === p.id && !t.def.held), je = new Map<string, number>(), fuenf = new Map<string, number>();
    for (const t of eigene) { je.set(t.def.id, (je.get(t.def.id) ?? 0) + 1); if (hoechste(t) >= 5) fuenf.set(t.def.id, (fuenf.get(t.def.id) ?? 0) + 1); }
    const jung = p.stand.regel("gemeinsam") > 0 && primaerLage(g, p.id) === "jung", bunt = p.stand.regel("verschieden") > 0 && [...je.values()].every((n) => n === 1);
    for (const t of eigene) {
      const l: string[] = [];
      if (eigene.length === 1 && !hoechste(t)) l.push("einziger");
      if (je.get(t.def.id) === 1) l.push("einmalig");
      if (hoechste(t) >= 5 && fuenf.get(t.def.id) === 1) l.push("einzige5");
      if (jung && t.def.kategorie === "Primär") l.push("gemeinsam");
      if (bunt) l.push("verschieden");
      const neu = l.join("+");
      if (neu === t.wissenLage) continue;
      t.wissenLage = neu;
      setzeWerte(t);
      if (t.abilityStats && t.abilityT > 0) t.abilityStats = turmWerte(t, (faehigkeitVon(t, 0)?.wirkung.effekte as never) || []);
    }
  }
}

// ---------- Manaschild ----------

/** Fängt Schaden am Herzbaum ab; gibt zurück, was übrig bleibt. */
export function schildFaengt(g: Game, n: number): number {
  const ab = Math.min(g.schild, n);
  if (ab > 0) { g.schild -= ab; g.events.push({ k: "schild", n: ab }); }
  return n - ab;
}
/** Sekunden je nachgeladenem Punkt. */
const SCHILD_TAKT = 3;

// ---------- Je Tick im Kampf ----------

export function stepWissen(g: Game, dt: number): void {
  if (g.schild < g.schildMax) { g.schildT += dt; if (g.schildT >= SCHILD_TAKT) { g.schildT -= SCHILD_TAKT; g.schild++; } } else g.schildT = 0;
}

/** Zu Rundenbeginn: am Ende jedes Wegs ein frischer Nagelhaufen. */
export function vorbereitung(g: Game): void {
  const p = g.players.find((q) => q.stand.regel("vorbereitung") > 0 && !q.weg);
  if (!p) return;
  const k = kraftDef("naegel")!, w = p.stand.kraftWerte("naegel", k.werte);
  for (const z of g.zones) if (z.vorbereitet) z.alive = false;
  for (const pfad of g.map.paths) {
    if (g.map.wayById.get(pfad.id)?.muendetIn) continue;
    // So weit vorn, dass der Haufen nicht unter dem Herzbaum verschwindet
    const o = [0, 0, 0], dist = Math.max(0, pfad.length - 1.9);
    pfad.sample(dist, o);
    const z = legeFalle(g, p.id, k, w, o[0], o[1]);
    z.path = pfad.id; z.dist = dist; z.vorbereitet = true;
  }
}

/** Kreuzen sich zwei Strahlen von Pfeilschussschützen, liegt dort eine Plasmapfütze. */
export function kreuzeStrahlen(g: Game, t: Tower, dt: number): void {
  const w = t.s.spezial.get("kreuzung") as W | undefined;
  if (!w || !t.strahl) return;
  t.uhren.kreuz = (t.uhren.kreuz ?? 0) - dt;
  if (t.uhren.kreuz > 0) return;
  t.uhren.kreuz = zahl(w.intervall, 0.6);
  for (const o of g.towers) {
    if (o.id <= t.id || o.owner !== t.owner || !o.strahl || !o.s.spezial.has("kreuzung")) continue;
    const p = schnitt(t.x, t.y, t.strahl[0], t.strahl[1], o.x, o.y, o.strahl[0], o.strahl[1]);
    if (!p || p[0] < 0 || p[0] > 32 || p[1] < 0 || p[1] > 18 || g.zones.some((z) => z.alive && z.kind === ZK.plasma && Math.hypot(z.x - p[0], z.y - p[1]) < 0.5 && z.t > 1)) continue;
    g.addZone({ kind: ZK.plasma, x: p[0], y: p[1], r: zahl(w.radius, 0.8), dur: zahl(w.dauer, 3), interval: zahl(w.takt, 0.3), damage: zahl(w.schaden, 4), art: "energie", owner: t.owner, tower: t.id, hitAir: true });
  }
}
function schnitt(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): [number, number] | null {
  const n = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx);
  if (Math.abs(n) < 1e-6) return null;
  const u = ((cx - ax) * (dy - cy) - (cy - ay) * (dx - cx)) / n, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / n;
  return u < 0 || u > 1 || v < 0 || v > 1 ? null : [ax + u * (bx - ax), ay + u * (by - ay)];
}

/** Ranken platzen der Reihe nach auf allen Wegen auf. */
export function rankenPlatzen(g: Game, t: Tower, w: W): void {
  const schritt = zahl(w.schritt, 1.6), o = [0, 0, 0], id = t.id;
  for (const p of g.map.paths) for (let d = schritt / 2; d < p.length; d += schritt) {
    p.sample(d, o);
    const x = o[0], y = o[1];
    g.schedule(0.3 + (d / p.length) * 1.4, () => { const q = g.towerById(id); if (q && g.phase === "kampf") explode(g, x, y, zahl(w.radius, 1), zahl(w.schaden, 60), "natur", srcFor(q), null, false, true, { alles: true }); });
  }
}

// ---------- Gemeinsame Fähigkeiten ----------

export const aktionDef = (id: string): (typeof WISSEN.aktionen)[number] | undefined => WISSEN.aktionen.find((a) => a.id === id);
/** Löst eine Fähigkeit aus, die ein Wissen allen Türmen einer Art gibt. */
export function loeseAktionAus(g: Game, p: PlayerState, id: string, x?: number, y?: number): { ok: true } | { ok: false; grund: string; text: string } {
  const a = aktionDef(id), nein = (grund: string, text: string) => ({ ok: false as const, grund, text });
  if (!a || p.stand.aktion(a.turm)?.id !== id) return nein("gesperrt", fehler("faehigkeitGesperrt"));
  const da = g.towers.filter((t) => t.owner === p.id && t.def.id === a.turm);
  if (!da.length) return nein("turm", fehler("turmWeg"));
  if ((p.aktionBis?.[id] ?? 0) > g.tickCount) return nein("abklingen", fehler("faehigkeitLaedt"));
  if (a.zielpunkt && (!Number.isFinite(x) || !Number.isFinite(y))) return nein("ziel", fehler("zielpunkt"));
  const w = a.wirkung as W & { typ: string };
  p.aktionBis = { ...p.aktionBis, [id]: g.tickCount + Math.round(a.abklingzeit * 60) };
  if (w.typ === "notfall") for (const t of da) {
    t.taktF = Math.max(t.taktT > 0 ? t.taktF : 1, zahl(w.faktor, 1.6)); t.taktT = Math.max(t.taktT, a.dauer); t.uhren.wendig = 1;
    g.events.push({ k: "ability", tower: t.id, name: a.name, x: t.x, y: t.y });
  }
  else for (const t of da) {
    if (t.target === "manuell") { t.aimX = x!; t.aimY = y!; }
    g.events.push({ k: "ability", tower: t.id, name: a.name, x: x!, y: y! });
    for (let i = 0; i < zahl(w.schuesse, 3); i++) g.schedule(0.15 + i * zahl(w.abstand, 0.25), () => {
      const q = g.towerById(t.id);
      if (!q || g.phase !== "kampf") return;
      q.aim = Math.atan2(y! - q.y, x! - q.x); q.lastShot = g.tickCount;
      g.spawnLob(q, x!, y!);
    });
  }
  g.buffDirty = true;
  g.markTowersChanged();
  return { ok: true };
}

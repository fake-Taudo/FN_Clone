// Spielart „Rückwärts“: dieselbe Karte mit umgedrehten Wegen. Die Ballons starten am Herzbaum und wollen zum Eingang hinaus.
// Aus jeder Mündung wird eine Weiche und umgekehrt, Portale führen in die Gegenrichtung. Boden, Hindernisse und Bauplätze bleiben gleich.
import type { Content } from "./content";
import { PathRuntime } from "./path";
import type { MapDef, MapPathDef, ModeDef } from "./types";

const rund = (x: number): number => Math.round(x * 1000) / 1000;

export function umgekehrteKarte(def: MapDef): MapDef {
  const laenge = new Map(def.wege.map((w) => [w.id, new PathRuntime(w.id, w.punkte).length]));
  const wege = def.wege.map((w): MapPathDef => {
    const L = laenge.get(w.id)!, neu: MapPathDef = { id: w.id, punkte: w.punkte.slice().reverse() };
    // Was hier mündete, zweigt jetzt ab
    const ab = new Map<number, string[]>();
    for (const m of def.wege) if (m.muendetIn?.weg === w.id && !m.muendetIn.portal) { const bei = rund(L - m.muendetIn.bei); ab.set(bei, [...(ab.get(bei) ?? [w.id]), m.id]); }
    if (ab.size) neu.weichen = [...ab].sort((a, b) => a[0] - b[0]).map(([bei, ziele]) => ({ bei, ziele }));
    // Wo dieser Weg abzweigte oder aus einem Portal kam, mündet er jetzt
    const portal = def.wege.find((m) => m.muendetIn?.portal && m.muendetIn.weg === w.id);
    if (portal) neu.muendetIn = { weg: portal.id, bei: 0, portal: true };
    for (const v of def.wege) if (v.id !== w.id) for (const x of v.weichen ?? []) if (x.ziele.includes(w.id)) neu.muendetIn = { weg: v.id, bei: rund(laenge.get(v.id)! - x.bei) };
    if (w.abschnitte) neu.abschnitte = w.abschnitte.map((a) => ({ ...a, von: rund(Math.max(0, L - a.bis)), bis: rund(L - a.von) })).reverse();
    return neu;
  });
  return { ...def, wege };
}

const fertig = new WeakMap<MapDef, MapDef>();
/** Karte einer Partie: in der Spielart „Rückwärts“ mit umgedrehten Wegen. */
export function partieKarte(c: Content, mapId: string, mode: ModeDef): MapDef {
  const def = c.map.get(mapId)!;
  if (!mode.umgekehrt) return def;
  let u = fertig.get(def);
  if (!u) fertig.set(def, (u = umgekehrteKarte(def)));
  return u;
}

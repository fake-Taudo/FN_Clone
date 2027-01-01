// Kartenregeln (10.3): Karten-Uhr, zyklische Ereignisse (Regen, Nebel, Schneesturm, Hitzewelle, Sturmwellen,
// Lavafluss, Gezeiten, Magnetkran, Leuchtturm), Wegabschnitte (Strömung, Förderband, Eis, Treibsand, Seilbahn),
// Sonderplatten, Laternen und Alarmphasen. Alles deterministisch über die Karten-Uhr.
import type { Enemy, Tower } from "./entities";
import type { Game } from "./game";
import { effectCycle } from "./map";
import type { MapEffectType } from "./types";

/** Tempo darf durch Kartenregeln nicht unter diesen Faktor fallen. */
const MIN_TEMPO = 0.3;

/** Feste Boni eines Turms durch seinen Standort (Sonderplatten, Laternen) und das aktuelle Wetter. */
export function applyMapBonus(g: Game, t: Tower): void {
  const b = g.map.towerBonus(t.x, t.y);
  t.plateRate = b.rate;
  t.mapRangeAdd = b.range;
  t.mapDetect = b.detect;
  t.mapRangeMul = g.fx.rangeMul;
  t.mapRateMul = t.def.platzierung === "wasser" || (t.def.platzierung === "beides" && g.map.isWater(t.x, t.y)) ? g.fx.rateMul * g.fx.waterRateMul : g.fx.rateMul;
}

/** Zustand der Kartenregeln, Teil des Spielzustands. */
export class MapFxState {
  /** Karten-Uhr: läuft nur während der Kampfphase. */
  t = 0;
  /** Restzeit der Alarmphase (M20). */
  alarmT = 0;
  lavaAcc = 0;
  rangeMul = 1;
  rateMul = 1;
  waterRateMul = 1;
  tempo = 0;
  raining = false;
  flood = false;
  lava = false;
  crane = -1;
  /** Letzter gemeldeter Zustand je Ereignis (für Ereignis-Meldungen an Oberfläche und Ton). */
  states = new Map<MapEffectType, number>();
}

/** Ein Tick der Kartenregeln (vor der Bewegung der Ballons). */
export function stepMapFx(g: Game, dt: number): void {
  const fx = g.fx;
  const map = g.map;
  const effects = map.def.karteneffekte;
  fx.t += dt;
  if (fx.alarmT > 0) fx.alarmT = Math.max(0, fx.alarmT - dt);

  let rangeMul = 1, rateMul = 1, waterRateMul = 1, tempo = fx.alarmT > 0 ? (map.effect("alarm")?.tempo ?? 0) : 0;
  fx.raining = fx.flood = fx.lava = false;
  fx.crane = -1;
  let reveal = false;
  for (const e of effects) {
    const cy = effectCycle(e, fx.t);
    if (!cy) continue;
    const before = fx.states.get(e.typ) ?? 0;
    if (before !== cy.state) { fx.states.set(e.typ, cy.state); g.events.push({ k: "karte", typ: e.typ, state: cy.state }); }
    if (cy.state !== 2) continue;
    switch (e.typ) {
      case "regen": fx.raining = true; tempo += e.tempo; break;
      case "nebel": rangeMul *= 1 + e.reichweite; break;
      case "schneesturm": tempo += e.tempo; rangeMul *= 1 + e.reichweite; break;
      case "hitzewelle": rateMul *= 1 + e.rate; break;
      case "sturmwellen": waterRateMul *= 1 + e.rate; break;
      case "lavafluss": fx.lava = true; break;
      case "gezeiten": fx.flood = true; break;
      case "magnetkran": fx.crane = cy.n; break;
      case "leuchtturm": reveal = true; break;
    }
  }
  fx.tempo = tempo;
  if (rangeMul !== fx.rangeMul || rateMul !== fx.rateMul || waterRateMul !== fx.waterRateMul) {
    fx.rangeMul = rangeMul; fx.rateMul = rateMul; fx.waterRateMul = waterRateMul;
    for (const t of g.towers) applyMapBonus(g, t);
    g.markTowersChanged();
  }
  if (reveal) g.revealAllT = Math.max(g.revealAllT, dt * 1.5);

  const tide = fx.flood ? map.effect("gezeiten")!.tempo : 0;
  const lanterns = map.effect("laternen");
  const crane = fx.crane >= 0 ? map.effect("magnetkran") : null;
  let lavaTicks = 0;
  if (fx.lava) {
    const lv = map.effect("lavafluss")!;
    fx.lavaAcc += dt;
    while (fx.lavaAcc >= lv.intervall) { fx.lavaAcc -= lv.intervall; lavaTicks++; }
  } else fx.lavaAcc = 0;

  // Karte ohne Wegabschnitte und ohne aktive Sonderregel: nur das Grundtempo setzen
  if (!map.sections.size && !lanterns && !crane && !lavaTicks && !fx.raining) {
    const mt = Math.max(MIN_TEMPO, 1 + tempo);
    for (const e of g.enemies) if (e.alive) { e.cable = false; e.mapTempo = mt; }
    return;
  }
  for (const e of g.enemies.slice()) {
    if (!e.alive) continue;
    const sec = map.sectionAt(e.path, e.dist);
    e.cable = !!sec && sec.art === "seilbahn";
    // Im Tunnel reicht die Restzeit immer genau bis zum nächsten Tick
    e.tunnel = !!sec && sec.art === "tunnel";
    if (e.tunnel) e.portalT = Math.max(e.portalT, dt * 2);
    let k = tempo;
    if (sec) {
      if (sec.tempo) k += sec.tempo;
      if (tide && sec.art === "steg") k += tide;
    }
    e.mapTempo = Math.max(MIN_TEMPO, 1 + k);
    if (fx.raining && e.burnT > 0) e.burnT = 0;
    if (e.portalT > 0) continue;
    if (lanterns) for (const [lx, ly] of lanterns.positionen) if (Math.hypot(e.x - lx, e.y - ly) <= lanterns.radius) { e.revealT = Math.max(e.revealT, 0.1); break; }
    if (crane && !e.def.stur && !e.kopf && e.craneN !== fx.crane && Math.hypot(e.x - crane.position[0], e.y - crane.position[1]) <= crane.radius + e.def.radius) {
      e.craneN = fx.crane;
      pullBack(g, e, crane.zurueck);
    }
    if (lavaTicks && sec && sec.art === "lava" && !e.offGround) {
      const lv = map.effect("lavafluss")!;
      for (let i = 0; i < lavaTicks && e.alive; i++) g.hit(e, lv.schaden, "hitze");
    }
  }
}

/** Magnetkran: zieht einen Ballon auf seinem Weg zurück (nicht über den Wegbeginn hinaus). */
function pullBack(g: Game, e: Enemy, d: number): void {
  e.dist = Math.max(0, e.dist - d);
  g.events.push({ k: "kran", id: e.id, x: e.x, y: e.y });
}

/** Alarmphase (M20): jeder Totenkopf eines Bosses beschleunigt alle Ballons kurz. */
export function onBossPhase(g: Game): void {
  const al = g.map.effect("alarm");
  if (!al) return;
  g.fx.alarmT = al.dauer;
  g.events.push({ k: "karte", typ: "alarm", state: 2 });
}

/** Kartenregeln ruhen in der Bauphase: Wetter aus, damit Reichweitenkreise beim Bauen stimmen. */
export function calmMapFx(g: Game): void {
  const fx = g.fx;
  fx.alarmT = 0;
  fx.raining = fx.flood = fx.lava = false;
  fx.crane = -1;
  fx.tempo = 0;
  if (fx.rangeMul !== 1 || fx.rateMul !== 1 || fx.waterRateMul !== 1) {
    fx.rangeMul = fx.rateMul = fx.waterRateMul = 1;
    for (const t of g.towers) applyMapBonus(g, t);
    g.markTowersChanged();
  }
  for (const [typ, st] of fx.states) if (st !== 0) { fx.states.set(typ, 0); g.events.push({ k: "karte", typ, state: 0 }); }
}

// Bananenplantage (Teil 3, T28): Bananen abwerfen, verderben, einsammeln, dazu Bank (Pfad A) und Markt (Pfad C).
// Alles läuft in Ticks und nur in der laufenden Runde. Der Zufall kommt aus einem eigenen Strom je Plantage,
// deshalb ändert eine Plantage nichts am Zufall der übrigen Partie. Ohne Plantage tut dieses Modul nichts.
//
// Erträge gehen am normalen Weg (Game.pay) vorbei: Auren, Boni und „Beute geteilt“ wirken nicht (4.3, 4.5).
import type { Farm, Pickup, Tower } from "./entities";
import type { Game } from "./game";
import { FIELD_H, FIELD_W, HEART_RADIUS, PATH_HALF_WIDTH } from "./map";
import { Rng, hashSeed } from "./rng";
import { newBananenStat, type BananenStat } from "./stats";
import type { TowerStats } from "./towerStats";
import type { BananenFile, ModeDef } from "./types";

const TPS = 60;
const ticks = (sek: number) => Math.max(1, Math.round(sek * TPS));

/** Werte einer Plantage mit allen gekauften Stufen. */
export interface FarmWerte {
  intervall: number; wert: number; haltbar: number; maxLiegend: number;
  /** Jede N-te Banane ist golden (0 = nie) und zählt `goldFaktor`-fach. */
  goldJede: number; goldFaktor: number;
  /** Bank: Auszahlung je Runde (0 = keine Bank), in Wächter- und Bossrunden doppelt. */
  auszahlung: number; doppeltBoss: boolean;
  /** Markt: Faktor auf den Wert (null = kein Markt), Abholzeit, jede N-te Banane zahlt doppelt. */
  markt: { faktor: number; abholung: number; doppeltJede: number } | null;
}

export function farmWerte(s: TowerStats): FarmWerte {
  const p = s.spezial.get("plantage") || {}, b = s.spezial.get("bank") || {}, m = s.spezial.get("markt");
  return {
    intervall: Number(p.intervall ?? 5), wert: Number(p.wert ?? 0), haltbar: Number(p.haltbar ?? 16), maxLiegend: Number(p.maxLiegend ?? 6),
    goldJede: Number(p.goldJede ?? 0), goldFaktor: Number(p.goldFaktor ?? 3),
    auszahlung: Number(b.auszahlung ?? 0), doppeltBoss: !!b.doppeltBoss,
    markt: m ? { faktor: Number(m.faktor ?? 1), abholung: Number(m.abholung ?? 1.5), doppeltJede: Number(m.doppeltJede ?? 0) } : null,
  };
}

/** Durchschnittlicher Ertrag je Runde von `sek` Sekunden, wenn der Anteil `quote` der Bananen eingesammelt wird. */
export function ertragProRunde(w: FarmWerte, mode: ModeDef, sek: number, quote = 1): number {
  const gold = w.goldJede > 0 ? 1 + (w.goldFaktor - 1) / w.goldJede : 1;
  const markt = w.markt ? w.markt.faktor * (w.markt.doppeltJede > 0 ? 1 + 1 / w.markt.doppeltJede : 1) : 1;
  const bananen = (sek / w.intervall) * w.wert * gold * markt * (w.markt ? 1 : quote);
  return (bananen + w.auszahlung) * mode.kerneFaktor;
}

/** Neue Plantage: eigener Timer (halbes Intervall Restzeit) und eigener Zufallsstrom. */
export function initFarm(g: Game, t: Tower): void {
  if (!t.stats.spezial.has("plantage")) return;
  t.farm = {
    restT: ticks(farmWerte(t.stats).intervall * g.c.bananen.startAnteil),
    rng: new Rng(hashSeed(g.map.def.id, g.mode.id, g.runSeed, "plantage", t.id)),
    abwuerfe: 0, verkaeufe: 0, sack: 0,
    geerntet: 0, ertrag: 0, verdorben: 0, bank: 0, gold: 0,
  };
}

/** Nach einem Upgrade: kürzeres Intervall gilt sofort; ein neuer Markt holt auch, was schon liegt. */
export function farmUpgraded(g: Game, t: Tower): void {
  if (!t.farm) return;
  const w = farmWerte(t.stats);
  t.farm.restT = Math.min(t.farm.restT, ticks(w.intervall));
  if (w.markt) for (const p of g.pickups) if (p.tower === t.id && !p.faul && p.abholT < 0) { p.abholT = ticks(w.markt.abholung); g.pickupVersion++; }
}

/** Zählt für die Statistik je Spieler (nur, wenn es eine Plantage gibt). */
function statOf(g: Game, owner: string): BananenStat {
  // Herrenlose Plantage, deren Ertrag geteilt wurde: zählt bei niemandem
  if (!owner) return newBananenStat();
  const all = (g.stats.bananen ??= {});
  return (all[owner] ??= newBananenStat());
}

/** Schreibt dem Besitzer gut. Herrenlose Plantage: dem Sammler, sonst gleichmäßig an die verbundenen Spieler. */
function gutschrift(g: Game, t: Tower, n: number, sammler: string): string {
  const p = g.player(t.owner) ?? g.player(sammler);
  if (!p) { g.pay("", n, t); return ""; }
  t.counters.kerne += n;
  p.kerne += n;
  p.verdient += n;
  return p.id;
}

/** Freier Boden für eine Banane? Der Weg ist erlaubt, Türme, Hindernisse, Wasser und Abgründe nicht. */
function frei(g: Game, x: number, y: number): boolean {
  const m = g.map;
  if (x < 0.3 || y < 0.3 || x > FIELD_W - 0.3 || y > FIELD_H - 0.3) return false;
  const [hx, hy] = m.def.herzbaum;
  if (Math.hypot(x - hx, y - hy) < HEART_RADIUS) return false;
  for (const t of g.towers) if (Math.hypot(x - t.x, y - t.y) < t.r + 0.05) return false;
  for (const o of m.def.hindernisse) if (!g.removed.has(o.id) && Math.hypot(x - o.position[0], y - o.position[1]) < o.radius + 0.05) return false;
  for (const d of m.def.deko) if (d.kollision && Math.hypot(x - d.position[0], y - d.position[1]) < d.groesse * 0.55) return false;
  if ((m.isWater(x, y) || m.isBlocked(x, y)) && m.pathDistance(x, y) > PATH_HALF_WIDTH) return false;
  const min = g.c.bananen.abstand;
  for (const p of g.pickups) if (Math.hypot(x - p.x, y - p.y) < min) return false;
  return true;
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Platz im Erntekreis suchen (4.1). Findet sich keiner, fällt die Banane auf den Ersatz-Abstand. */
function platz(g: Game, t: Tower, rng: Rng, B: BananenFile): [number, number] {
  let a = 0;
  for (let i = 0; i < B.versuche; i++) {
    a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.range(B.ringInnen * B.ringInnen, B.ringAussen * B.ringAussen));
    const x = r2(t.x + Math.cos(a) * r), y = r2(t.y + Math.sin(a) * r);
    if (frei(g, x, y)) return [x, y];
  }
  const clamp = (v: number, hi: number) => r2(Math.min(hi - 0.3, Math.max(0.3, v)));
  return [clamp(t.x + Math.cos(a) * B.ersatzAbstand, FIELD_W), clamp(t.y + Math.sin(a) * B.ersatzAbstand, FIELD_H)];
}

/** Wirft eine Banane ab. Der Wert steht damit fest (Modus, Gold, Markt), er sinkt bis zum Verderben nicht. */
function abwurf(g: Game, t: Tower, f: Farm, w: FarmWerte): Pickup {
  f.abwuerfe++;
  const golden = w.goldJede > 0 && f.abwuerfe % w.goldJede === 0;
  let wert = w.wert * (golden ? w.goldFaktor : 1) * g.mode.kerneFaktor;
  if (w.markt) {
    f.verkaeufe++;
    wert *= w.markt.faktor * (w.markt.doppeltJede > 0 && f.verkaeufe % w.markt.doppeltJede === 0 ? 2 : 1);
  }
  const [x, y] = platz(g, t, f.rng, g.c.bananen);
  const p: Pickup = {
    id: g.nextPickupId++, tower: t.id, x, y, wert: Math.max(1, Math.round(wert)), golden,
    alter: 0, haltbar: ticks(w.haltbar), faul: false, reif: false, abholT: w.markt ? ticks(w.markt.abholung) : -1, bornT: g.fx.t,
  };
  g.pickups.push(p);
  g.pickupVersion++;
  g.events.push({ k: "banane", id: p.id, tower: t.id, x, y, wert: p.wert, golden: golden ? 1 : 0 });
  return p;
}

/** Wer die Banane geholt hat: Spieler, Träger-Affe oder Fähigkeit. */
export const ERNTE = { tippen: 0, markt: 1, faehigkeit: 2 } as const;

/** Banane einsammeln: sofort gutschreiben und aus dem Spiel nehmen. */
function ernte(g: Game, p: Pickup, t: Tower, art: number, sammler: string): void {
  const an = gutschrift(g, t, p.wert, sammler);
  const f = t.farm!, st = statOf(g, t.owner || an);
  f.geerntet++; f.ertrag += p.wert;
  st.geerntet++; st.ertrag += p.wert;
  if (p.golden) { f.gold++; st.gold++; }
  p.weg = true;
  g.pickupVersion++;
  g.events.push({ k: "ernte", id: p.id, tower: t.id, x: p.x, y: p.y, wert: p.wert, golden: p.golden ? 1 : 0, art, owner: an, by: sammler });
}

function aufraeumen(g: Game): void {
  let n = 0;
  for (const p of g.pickups) if (!p.weg) g.pickups[n++] = p;
  g.pickups.length = n;
}

/** Ein Tick in der laufenden Runde. */
export function stepPlantagen(g: Game): void {
  const B = g.c.bananen;
  if (g.pickups.length) {
    let weg = false;
    for (const p of g.pickups) {
      p.alter++;
      const t = g.towerById(p.tower);
      if (!t) { p.weg = weg = true; continue; }
      if (p.abholT >= 0) {
        if (--p.abholT <= 0) { ernte(g, p, t, ERNTE.markt, ""); weg = true; }
        continue;
      }
      if (!p.reif && p.alter >= p.haltbar * B.ueberreifAb) { p.reif = true; g.events.push({ k: "reife", id: p.id, tower: t.id, x: p.x, y: p.y, stufe: 1 }); }
      if (!p.faul && p.alter >= p.haltbar) {
        p.faul = true;
        t.farm!.verdorben++;
        statOf(g, t.owner).verdorben++;
        g.pickupVersion++; g.markTowersChanged();
        g.events.push({ k: "reife", id: p.id, tower: t.id, x: p.x, y: p.y, stufe: 2 });
      }
      if (p.faul && p.alter >= p.haltbar + ticks(B.faulDauer)) {
        p.weg = weg = true;
        g.pickupVersion++;
        g.events.push({ k: "reife", id: p.id, tower: t.id, x: p.x, y: p.y, stufe: 3 });
      }
    }
    if (weg) { aufraeumen(g); g.markTowersChanged(); }
  }
  for (const t of g.towers) {
    const f = t.farm;
    // Betäubte Plantagen pausieren wie jeder andere Turm
    if (!f || t.stunT > 0) continue;
    if (--f.restT > 0) continue;
    const w = farmWerte(t.stats);
    f.restT += ticks(w.intervall);
    let liegt = 0;
    for (const p of g.pickups) if (p.tower === t.id) liegt++;
    if (liegt < w.maxLiegend) abwurf(g, t, f, w);
    g.markTowersChanged();
  }
}

/** Rundenende: Der Markt holt alles ab, die Bank stellt den Geldsack hin (nicht beim Sieg). */
export function farmsRoundEnd(g: Game, letzte: boolean): void {
  let n = 0;
  for (const p of g.pickups) {
    if (p.abholT < 0) continue;
    const t = g.towerById(p.tower);
    if (t) { ernte(g, p, t, ERNTE.markt, ""); n++; }
  }
  if (n) { aufraeumen(g); g.markTowersChanged(); }
  if (letzte) return;
  for (const t of g.towers) {
    if (!t.farm) continue;
    const w = farmWerte(t.stats);
    if (w.auszahlung <= 0) continue;
    const doppelt = w.doppeltBoss && (g.mode.waechter.includes(g.round) || g.mode.bosse.includes(g.round));
    t.farm.sack += Math.round(w.auszahlung * (doppelt ? 2 : 1) * g.mode.kerneFaktor);
    g.pickupVersion++; g.markTowersChanged();
    g.events.push({ k: "sack", tower: t.id, x: t.x, y: t.y, n: t.farm.sack, owner: t.owner });
  }
}

/** Offenen Geldsack gutschreiben (angetippt oder automatisch). */
export function leereSack(g: Game, t: Tower, sammler: string): void {
  const f = t.farm;
  if (!f || f.sack <= 0) return;
  const n = f.sack;
  f.sack = 0;
  f.bank += n;
  const an = gutschrift(g, t, n, sammler);
  statOf(g, t.owner || an).bank += n;
  g.pickupVersion++; g.markTowersChanged();
  g.events.push({ k: "bank", tower: t.id, x: t.x, y: t.y, n, auto: sammler ? 0 : 1, owner: an, by: sammler });
}

/** Rundenstart: vergessene Geldsäcke werden automatisch gutgeschrieben (4.4). */
export function farmsRoundStart(g: Game): void { for (const t of g.towers) if (t.farm && t.farm.sack > 0) leereSack(g, t, ""); }

/** Befehl collectPickups: Unbekannte, schon geholte und faule Bananen werden still übergangen. */
export function collectPickups(g: Game, spieler: string, ids: readonly number[]): void {
  if (!g.pickups.length) return;
  let n = 0;
  for (const id of ids) {
    const p = g.pickups.find((x) => x.id === id);
    if (!p || p.weg || p.faul) continue;
    const t = g.towerById(p.tower);
    if (!t) continue;
    ernte(g, p, t, ERNTE.tippen, spieler);
    n++;
  }
  if (n) { aufraeumen(g); g.markTowersChanged(); }
}

/** Plantage wird verkauft: offener Sack zuerst gutschreiben, Bananen am Boden verschwinden. */
export function farmSold(g: Game, t: Tower): void {
  if (!t.farm) return;
  leereSack(g, t, t.owner);
  const n = g.pickups.length;
  g.pickups = g.pickups.filter((p) => p.tower !== t.id);
  if (g.pickups.length !== n) g.pickupVersion++;
}

/** Fähigkeit „Großes Ernten“ (B4): alle eigenen Bananen holen, dazu wirft jede eigene Plantage eine ab, die gleich mitkommt. */
export function grossesErnten(g: Game, owner: string): void {
  const eigene = g.towers.filter((t) => t.farm && t.owner === owner);
  for (const t of eigene) {
    for (const p of g.pickups) if (p.tower === t.id && !p.weg && !p.faul) ernte(g, p, t, ERNTE.faehigkeit, owner);
    ernte(g, abwurf(g, t, t.farm!, farmWerte(t.stats)), t, ERNTE.faehigkeit, owner);
  }
  aufraeumen(g);
  g.markTowersChanged();
}

/** Wie viele Türme dieser Art hat der Spieler schon? (Höchstzahl pro Spieler, z. B. 3 Plantagen) */
export function anzahlVon(g: { towers: readonly { def: { id: string }; owner: string }[] }, typ: string, owner: string): number {
  let n = 0;
  for (const t of g.towers) if (t.def.id === typ && t.owner === owner) n++;
  return n;
}

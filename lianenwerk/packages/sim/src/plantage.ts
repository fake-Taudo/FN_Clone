// Bananenplantage (T28): Bananen und Kisten abwerfen, verderben, einsammeln, dazu Bank (Pfad B) und Markt (Pfad C).
// Alles läuft in Ticks und nur in der laufenden Runde. Der Zufall kommt aus einem eigenen Strom je Plantage,
// deshalb ändert eine Plantage nichts am Zufall der übrigen Partie. Ohne Plantage tut dieses Modul nichts.
//
// Erträge gehen am normalen Weg (Game.pay) vorbei: Auren, Boni und „Beute geteilt“ wirken nicht (4.3, 4.5).
import { geldFaktor } from "./balance";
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
  /** `wert` enthält schon den Aufschlag für wertvolle Bananen. */
  intervall: number; wert: number; haltbar: number; maxLiegend: number;
  /** Statt einzelner Bananen fallen ganze Kisten. */
  kiste: boolean;
  /** Anteil, um den eine Bananenzentrale die Kisten der eigenen Forschungszentren wertvoller macht. */
  zentrale: number;
  /** Bank: Bananen gehen aufs Konto. Fester Betrag und Zinsen am Rundenende, Höchststand. */
  bank: { zins: number; grund: number; grenze: number } | null;
  /** Sammeln: größerer Fingerkreis (Faktor), Anteil für Bananen, die niemand holt, volle Bank zahlt selbst aus. */
  sammlung: { radius: number; rest: number } | null;
  /** Markt: Faktor auf den Wert (null = kein Markt), Abholzeit. */
  markt: { faktor: number; abholung: number } | null;
}

export function farmWerte(s: TowerStats): FarmWerte {
  const p = s.spezial.get("plantage") || {}, b = s.spezial.get("bank"), e = s.spezial.get("sammlung"), m = s.spezial.get("markt");
  return {
    intervall: Number(p.intervall ?? 5), wert: Number(p.wert ?? 0) * Number(p.wertvoll ?? 1), haltbar: Number(p.haltbar ?? 16), maxLiegend: Number(p.maxLiegend ?? 6),
    kiste: !!p.kiste, zentrale: Number(p.zentrale ?? 0),
    bank: b ? { zins: Number(b.zins ?? 0.15), grund: Number(b.grund ?? 0), grenze: Number(b.grenze ?? 1000) } : null,
    sammlung: e ? { radius: Number(e.radius ?? 1), rest: Number(e.rest ?? 0) } : null,
    markt: m ? { faktor: Number(m.faktor ?? 1), abholung: Number(m.abholung ?? 1.5) } : null,
  };
}

/** Durchschnittlicher Ertrag je Runde von `sek` Sekunden, wenn der Anteil `quote` der Bananen eingesammelt wird. */
export function ertragProRunde(w: FarmWerte, mode: ModeDef, sek: number, quote = 1): number {
  const alle = (sek / w.intervall) * w.wert, k = geldFaktor(mode);
  if (w.markt) return alle * w.markt.faktor * k;
  if (w.bank) {
    // Wer die Bank immer erst leert, wenn sie voll ist, bekommt im Mittel Einzahlung und Zinsen dieser Zeitspanne
    const ein = (alle + w.bank.grund) * k, z = w.bank.zins;
    return z > 0 && ein > 0 ? w.bank.grenze / (Math.log(1 + (z * w.bank.grenze) / ein) / Math.log(1 + z)) : ein;
  }
  return alle * (quote + (1 - quote) * (w.sammlung?.rest ?? 0)) * k;
}

const bankVon = (t: Tower) => farmWerte(t.stats).bank;
/** Zahlt aufs Konto ein, höchstens bis zum Höchststand. Mit Sammelhilfe zahlt eine volle Bank selbst aus. */
function einzahlen(g: Game, t: Tower, n: number): void {
  const f = t.farm!, w = farmWerte(t.stats), rein = Math.max(0, Math.min(Math.round(n), w.bank!.grenze - f.sack));
  f.sack += rein;
  g.pickupVersion++;
  if (f.sack < w.bank!.grenze) return;
  if (w.sammlung) leereSack(g, t, "");
  else if (rein > 0) g.events.push({ k: "sack", tower: t.id, x: t.x, y: t.y, n: f.sack, owner: t.owner });
}

/** Neue Plantage: eigener Timer (halbes Intervall Restzeit) und eigener Zufallsstrom. */
export function initFarm(g: Game, t: Tower): void {
  if (!t.stats.spezial.has("plantage")) return;
  t.farm = {
    restT: ticks(farmWerte(t.stats).intervall * g.c.bananen.startAnteil),
    rng: new Rng(hashSeed(g.map.def.id, g.mode.id, g.runSeed, "plantage", t.id)),
    abwuerfe: 0, sack: 0,
    geerntet: 0, ertrag: 0, verdorben: 0, bank: 0, kisten: 0,
  };
}

/** Nach einem Upgrade: kürzeres Intervall gilt sofort; ein neuer Markt oder eine Bank holt auch, was schon liegt. */
export function farmUpgraded(g: Game, t: Tower): void {
  if (!t.farm) return;
  const w = farmWerte(t.stats);
  t.farm.restT = Math.min(t.farm.restT, ticks(w.intervall));
  if (w.markt || w.bank) for (const p of g.pickups) if (p.tower === t.id && !p.faul && p.abholT < 0) { p.abholT = ticks(w.markt?.abholung ?? 0.5); g.pickupVersion++; }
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
  g.einnahme(p, n);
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

/** Zuschlag einer Bananenzentrale auf die Kisten der Forschungszentren desselben Spielers. */
function zuschlag(g: Game, t: Tower, w: FarmWerte): number {
  if (!w.kiste || w.zentrale > 0) return 1;
  let z = 0;
  for (const o of g.towers) if (o.farm && o.owner === t.owner) z = Math.max(z, farmWerte(o.stats).zentrale);
  return 1 + z;
}

/** Wirft eine Banane oder eine Kiste ab. Der Wert steht damit fest (Modus, Markt), er sinkt bis zum Verderben nicht. */
function abwurf(g: Game, t: Tower, f: Farm, w: FarmWerte): void {
  f.abwuerfe++;
  t.lastShot = g.tickCount;
  const wert = w.wert * zuschlag(g, t, w) * geldFaktor(g.mode) * (w.markt?.faktor ?? 1);
  if (w.bank) { einzahlen(g, t, wert); return; }
  const [x, y] = platz(g, t, f.rng, g.c.bananen);
  const p: Pickup = {
    id: g.nextPickupId++, tower: t.id, x, y, wert: Math.max(1, Math.round(wert)), kiste: w.kiste,
    alter: 0, haltbar: ticks(w.haltbar), faul: false, reif: false, abholT: w.markt ? ticks(w.markt.abholung) : -1, bornT: g.fx.t,
  };
  g.pickups.push(p);
  g.pickupVersion++;
  g.events.push({ k: "banane", id: p.id, tower: t.id, x, y, wert: p.wert, kiste: p.kiste ? 1 : 0 });
}

/** Wer die Banane geholt hat: Spieler, Träger-Affe, niemand (Rest-Wert) oder die Affen-Wall-Street. */
export const ERNTE = { tippen: 0, markt: 1, rest: 2, boerse: 3, bauer: 4 } as const;

/** Banane einsammeln: sofort gutschreiben und aus dem Spiel nehmen. */
function ernte(g: Game, p: Pickup, t: Tower, art: number, sammler: string): void {
  const an = gutschrift(g, t, p.wert, sammler);
  const f = t.farm!, st = statOf(g, t.owner || an);
  f.geerntet++; f.ertrag += p.wert;
  st.geerntet++; st.ertrag += p.wert;
  if (p.kiste) { f.kisten++; st.kisten++; }
  p.weg = true;
  g.pickupVersion++;
  g.events.push({ k: "ernte", id: p.id, tower: t.id, x: p.x, y: p.y, wert: p.wert, kiste: p.kiste ? 1 : 0, art, owner: an, by: sammler });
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
      const rest = !p.faul && p.alter >= p.haltbar ? farmWerte(t.stats).sammlung?.rest ?? 0 : 0;
      if (rest > 0) {
        p.wert = Math.max(1, Math.round(p.wert * rest));
        ernte(g, p, t, ERNTE.rest, "");
        weg = true;
        continue;
      }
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
    if (boersen(g)) weg = true;
    if (weg) { aufraeumen(g); g.markTowersChanged(); }
  }
  for (const t of g.towers) {
    const f = t.farm;
    // Betäubte Plantagen pausieren wie jeder andere Turm
    if (!f || t.stunT > 0) continue;
    f.restT -= t.taktT > 0 ? t.taktF : 1;
    if (f.restT > 0) continue;
    const w = farmWerte(t.stats);
    f.restT += ticks(w.intervall);
    let liegt = 0;
    for (const p of g.pickups) if (p.tower === t.id) liegt++;
    if (liegt < w.maxLiegend) abwurf(g, t, f, w);
    g.markTowersChanged();
  }
}

/** Affen-Wall-Street: holt eigene Bananen im Umkreis, auch die anderer Plantagen. */
function boersen(g: Game): boolean {
  let n = 0;
  for (const b of g.towers) {
    const w = b.stats.spezial.get("boerse");
    if (!w || b.stunT > 0) continue;
    const r = Number(w.umkreis ?? 5);
    for (const p of g.pickups) {
      if (p.weg || p.faul || p.abholT >= 0 || p.alter < 40 || Math.hypot(p.x - b.x, p.y - b.y) > r) continue;
      const t = g.towerById(p.tower);
      if (t && t.owner === b.owner) { ernte(g, p, t, ERNTE.boerse, ""); n++; }
    }
  }
  return n > 0;
}

/** Der Bananenbauer (Kraft) holt die Bananen seines Besitzers im Umkreis. */
export function bauerSammelt(g: Game, b: { x: number; y: number; owner: string; radius: number }): void {
  let n = 0;
  for (const p of g.pickups) {
    if (p.weg || p.faul || p.abholT >= 0 || p.alter < 40 || Math.hypot(p.x - b.x, p.y - b.y) > b.radius) continue;
    const t = g.towerById(p.tower);
    if (t && t.owner === b.owner) { ernte(g, p, t, ERNTE.bauer, ""); n++; }
  }
  if (n) { aufraeumen(g); g.markTowersChanged(); }
}

/** Eigene Bananen aufs Konto einer Bank legen (Affenwissen); ohne Betrag so viel wie hineinpasst. */
export const EINZAHLEN_AB = 4;
export function zahleEin(g: Game, t: Tower, hat: number, n?: number): number {
  const b = bankVon(t);
  if (!b || !t.farm) return 0;
  const rein = Math.max(0, Math.floor(Math.min(hat, b.grenze - t.farm.sack, Number.isFinite(n) ? Number(n) : Infinity)));
  if (rein > 0) { einzahlen(g, t, rein); g.markTowersChanged(); }
  return rein;
}

/** Rundenende: Der Markt holt alles ab, die Bank schreibt Festbetrag und Zinsen gut (nicht beim Sieg), die Börse spendet Leben. */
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
    const leben = Number(t.stats.spezial.get("boerse")?.leben ?? 0) + Number(t.stats.spezial.get("markt")?.leben ?? 0), w = bankVon(t);
    if (leben > 0) g.heal(leben);
    if (!w) continue;
    einzahlen(g, t, t.farm.sack * w.zins + w.grund * geldFaktor(g.mode));
    g.markTowersChanged();
  }
}

/** Konto der Bank gutschreiben (angetippt oder automatisch). */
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

/** Kredit: Bananen sofort. Danach geht die Hälfte jeder Einnahme an die Bank zurück, bis alles beglichen ist. */
export function kredit(g: Game, t: Tower, w: Record<string, unknown>): void {
  const p = g.player(t.owner), n = Math.round(Number(w.geld ?? 0) * geldFaktor(g.mode));
  if (!p || n <= 0) return;
  if (w.rueckzahlung) { p.kerne += n; p.schulden = (p.schulden ?? 0) + Math.round(n * Number(w.rueckzahlung)); }
  else { t.counters.kerne += n; g.einnahme(p, n); }
  g.markTowersChanged();
  g.events.push({ k: "geld", tower: t.id, x: t.x, y: t.y, n });
}

/** Wie viele Türme dieser Art hat der Spieler schon? (Höchstzahl pro Spieler, z. B. 3 Plantagen) */
export function anzahlVon(g: { towers: readonly { def: { id: string }; owner: string }[] }, typ: string, owner: string): number {
  let n = 0;
  for (const t of g.towers) if (t.def.id === typ && t.owner === owner) n++;
  return n;
}

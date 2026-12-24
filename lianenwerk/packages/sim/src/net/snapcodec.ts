// Koop-Snapshots (3.2): Delta-komprimiert, binär, mit Vorhersage.
//
// Server und Clients halten denselben „Spiegel“ des Spiels. Der Server vergleicht jeden Snapshot mit dem Spiegel
// und schickt nur, was der Client nicht selbst vorhersagen kann: Rostlinge und Geschosse laufen mit Richtung und
// Tempo weiter, Abklingzeiten zählen herunter. Erst wenn die Vorhersage mehr als ein paar Hundertstel Zellen
// danebenliegt, kommt eine Korrektur. Der Server wendet seine eigenen Bytes mit demselben Decoder auf seinen
// Spiegel an; so sind Server- und Client-Spiegel gleich, solange die Nachrichten in Reihenfolge ankommen
// (WebSocket garantiert das). Neue oder zurückkehrende Spieler bekommen zuerst ein Schlüsselbild des Spiegels.
import type { Content } from "../content";
import type { GameEvent } from "../game";
import { BM_STRIDE, DR_STRIDE, EF, EN_STRIDE, PR_STRIDE, TW_STRIDE, ZN_STRIDE, type Hud, type PickupView, type SackView, type Snapshot, type TowerView } from "../snapshot";
import { ByteReader, ByteWriter } from "./bytes";
import { EventCodec } from "./events";

export const MSG_DELTA = 1;
export const MSG_KEY = 2;

const TAU = Math.PI * 2;
const DIR_Q = 4096, AIM_Q = 1024;
/** Toleranzen in Zellen bzw. Sekunden: darunter wird nichts gesendet. */
const TOL_EN = 0.05, TOL_PR = 0.06, TOL_T = 0.1;
const SHOT_OLD = 60000;

const qPos = (v: number) => Math.round(v * 100);
const qAng = (a: number, n: number) => { const t = ((a % TAU) + TAU) % TAU; return Math.round((t / TAU) * n) % n; };
const dAng = (q: number, n: number) => (q * TAU) / n;
const angDiff = (a: number, b: number, n: number) => { const d = Math.abs(a - b) % n; return Math.min(d, n - d); };
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Bits je Datensatz
const B_NEW = 1, B_MOT = 2, B_FLG = 4, B_HP = 8, B_Z = 16, B_EX = 32, B_UNIT = 64;
const T_NEW = 1, T_AIM = 2, T_SHOT = 4, T_TIM = 8;
const Z_NEW = 1, Z_GEO = 2, Z_REST = 4;
// Abschnitte im Kopf
const S_HUD = 1, S_TOW = 2, S_MAP = 4, S_ALARM = 8, S_PICK = 16;

export interface EnemyM { id: number; unit: number; x: number; y: number; dir: number; spd: number; t0: number; flags: number; hp: number; z: number; ex: number }
export interface ProjM { id: number; kind: number; look: number; x: number; y: number; dir: number; spd: number; t0: number; z: number }
export interface TowerM { id: number; aim: number; shot: number; cd: number; act: number; stun: number; focus: number; cd2: number; tt0: number }
export interface ZoneM { id: number; kind: number; art: number; x: number; y: number; r: number; rest: number }

/** Vorhergesagte Position eines Rostlings bzw. Geschosses zum Tick `t`. */
export function predict(m: { x: number; y: number; dir: number; spd: number; t0: number }, t: number, frozen = false): [number, number] {
  const k = frozen ? 0 : (m.spd * (t - m.t0)) / 60;
  return [m.x + Math.cos(m.dir) * k, m.y + Math.sin(m.dir) * k];
}

const timerAt = (v: number, t0: number, t: number) => Math.max(0, v - (t - t0) / 60);

/** Der gemeinsame Stand von Server und Client. */
export class Mirror {
  tick = 0;
  en = new Map<number, EnemyM>();
  pr = new Map<number, ProjM>();
  tw = new Map<number, TowerM>();
  zn = new Map<number, ZoneM>();
  dr: number[] = [];
  bm: number[] = [];
  hud: Hud | null = null;
  towers = new Map<number, TowerView>();
  towerJson = new Map<number, string>();
  /** Bananen am Boden und Geldsäcke (Teil 3). */
  pickups = new Map<number, PickupView>();
  saecke = new Map<number, number>();
  hudJson: Record<string, string> = {};
  mapT = 0;
  alarmT = 0;
  mapTick = 0;
  /** Zählt bei jeder Änderung der Turmliste hoch. */
  towerVersion = 0;

  reset(): void {
    this.tick = 0; this.en.clear(); this.pr.clear(); this.tw.clear(); this.zn.clear(); this.dr = []; this.bm = [];
    this.hud = null; this.towers.clear(); this.towerJson.clear(); this.pickups.clear(); this.saecke.clear(); this.hudJson = {}; this.mapT = 0; this.alarmT = 0; this.mapTick = 0;
  }

  mapTAt(t: number): number { return this.hud && this.hud.phase === "kampf" ? this.mapT + (t - this.mapTick) / 60 : this.mapT; }
  alarmAt(t: number): number { return this.hud && this.hud.phase === "kampf" ? timerAt(this.alarmT, this.mapTick, t) : this.alarmT; }
}

/** Kleine Rundungen im HUD, damit nicht jedes Hundertstel eine Nachricht auslöst. */
function quantHud(h: Hud): Hud {
  return {
    ...h,
    roundProgress: Math.round(h.roundProgress * 200) / 200,
    autoStartT: Math.round(h.autoStartT * 10) / 10,
    heartShield: Math.round(h.heartShield * 10) / 10,
    clearing: h.clearing.map((c) => ({ id: c.id, t: Math.round(c.t * 20) / 20 })),
    boss: h.boss ? { ...h.boss, hp: Math.ceil(h.boss.hp) } : null,
  };
}

/** Liest Delta- und Schlüsselbilder und baut daraus Snapshots für den Renderer. */
export class SnapDecoder {
  readonly m = new Mirror();
  private ev: EventCodec;
  /** Ereignisse seit dem letzten gebauten Snapshot. */
  pending: GameEvent[] = [];
  private towersDirty = true;
  ready = false;

  constructor(c: Content) { this.ev = new EventCodec(c); }

  apply(buf: Uint8Array): { tick: number; key: boolean } {
    const r = new ByteReader(buf);
    const type = r.u8();
    const m = this.m;
    const key = type === MSG_KEY;
    if (key) { m.reset(); this.ready = true; this.towersDirty = true; }
    else if (type !== MSG_DELTA) throw new RangeError("Unbekannter Snapshot-Typ");
    const T = r.uv();
    m.tick = T;
    const sec = r.u8();
    if (sec & S_HUD) {
      const patch = JSON.parse(r.str()) as Record<string, unknown>;
      const hud = (m.hud ? { ...m.hud } : {}) as Record<string, unknown>;
      for (const k of Object.keys(patch)) { hud[k] = patch[k]; m.hudJson[k] = JSON.stringify(patch[k]); }
      m.hud = hud as unknown as Hud;
    }
    if (sec & S_TOW) {
      const p = JSON.parse(r.str()) as { u: TowerView[]; r: number[] };
      for (const id of p.r) { m.towers.delete(id); m.towerJson.delete(id); }
      for (const v of p.u) { m.towers.set(v.id, v); m.towerJson.set(v.id, JSON.stringify(v)); }
      m.towerVersion++;
      this.towersDirty = true;
    }
    if (sec & S_MAP) { m.mapT = r.f32(); m.mapTick = T; }
    if (sec & S_ALARM) { m.alarmT = r.f32(); m.mapTick = T; }
    // Schlüsselbild: Stand der Uhr unverändert plus sein Alter in Ticks, damit der Spiegel Byte für Byte gleich bleibt
    if (key && sec & (S_MAP | S_ALARM)) m.mapTick = T - r.uv();
    if (sec & S_PICK) {
      const p = JSON.parse(r.str()) as { u: PickupView[]; r: number[]; s: SackView[] };
      for (const id of p.r) m.pickups.delete(id);
      for (const v of p.u) m.pickups.set(v.id, v);
      m.saecke = new Map(p.s.map((v) => [v.tower, v.n]));
    }
    // Rostlinge
    this.removals(r, m.en);
    for (let n = r.uv(); n > 0; n--) {
      const id = r.uv(), mask = r.uv();
      let e = m.en.get(id);
      if (mask & B_NEW) { e = { id, unit: r.uv(), x: 0, y: 0, dir: 0, spd: 0, t0: T, flags: 0, hp: 1, z: 0, ex: 0 }; m.en.set(id, e); }
      if (!e) throw new RangeError("Ballon fehlt im Spiegel: " + id);
      // Platzt eine Schicht, lebt das Kind unter derselben Id weiter
      if (mask & B_UNIT) e.unit = r.uv();
      if (mask & B_MOT) { e.x = r.iv() / 100; e.y = r.iv() / 100; e.dir = dAng(r.uv(), DIR_Q); e.spd = r.iv() / 100; e.t0 = T - r.uv(); }
      if (mask & B_FLG) e.flags = r.uv();
      if (mask & B_HP) e.hp = r.u8() / 255;
      if (mask & B_Z) e.z = r.iv() / 100;
      if (mask & B_EX) e.ex = r.uv();
    }
    // Geschosse
    this.removals(r, m.pr);
    for (let n = r.uv(); n > 0; n--) {
      const id = r.uv(), mask = r.uv();
      let p = m.pr.get(id);
      if (mask & B_NEW) { p = { id, kind: r.uv(), look: r.uv(), x: 0, y: 0, dir: 0, spd: 0, t0: T, z: 0 }; m.pr.set(id, p); }
      if (!p) throw new RangeError("Geschoss fehlt im Spiegel: " + id);
      if (mask & B_MOT) { p.x = r.iv() / 100; p.y = r.iv() / 100; p.dir = dAng(r.uv(), DIR_Q); p.spd = r.iv() / 100; p.t0 = T - r.uv(); }
      if (mask & B_Z) p.z = r.iv() / 100;
    }
    // Türme (Zielwinkel, letzter Schuss, Abklingzeiten)
    this.removals(r, m.tw);
    for (let n = r.uv(); n > 0; n--) {
      const id = r.uv(), mask = r.uv();
      let t = m.tw.get(id);
      if (mask & T_NEW) { t = { id, aim: 0, shot: -100000, cd: 0, act: 0, stun: 0, focus: 0, cd2: 0, tt0: T }; m.tw.set(id, t); }
      if (!t) throw new RangeError("Turm fehlt im Spiegel: " + id);
      if (mask & T_AIM) t.aim = dAng(r.uv(), AIM_Q);
      if (mask & T_SHOT) t.shot = T - r.uv();
      if (mask & T_TIM) { t.cd = r.uv() / 10; t.act = r.uv() / 10; t.stun = r.uv() / 10; t.focus = r.uv() / 10; t.cd2 = r.uv() / 10; t.tt0 = T - r.uv(); }
    }
    // Zonen
    this.removals(r, m.zn);
    for (let n = r.uv(); n > 0; n--) {
      const id = r.uv(), mask = r.uv();
      let z = m.zn.get(id);
      if (mask & Z_NEW) { z = { id, kind: r.uv(), art: r.u8() - 1, x: 0, y: 0, r: 0, rest: 0 }; m.zn.set(id, z); }
      if (!z) throw new RangeError("Zone fehlt im Spiegel: " + id);
      if (mask & Z_GEO) { z.x = r.iv() / 100; z.y = r.iv() / 100; z.r = r.iv() / 100; }
      if (mask & Z_REST) z.rest = r.u8() / 255;
    }
    // Drohnen und Strahlen: jedes Mal vollständig (wenige, ändern sich ständig)
    m.dr = [];
    for (let n = r.uv(); n > 0; n--) m.dr.push(r.uv(), r.iv() / 100, r.iv() / 100, dAng(r.uv(), AIM_Q), r.u8(), r.u8(), r.u8() / 60);
    m.bm = [];
    for (let n = r.uv(); n > 0; n--) m.bm.push(r.uv(), r.iv() / 100, r.iv() / 100, r.iv() / 100, r.iv() / 100, r.u8() - 1);
    for (let n = r.uv(); n > 0; n--) this.pending.push(this.ev.read(r));
    if (!r.done) throw new RangeError("Snapshot hat überzählige Bytes");
    if (m.hud) this.ready = true;
    return { tick: T, key };
  }

  private removals(r: ByteReader, map: Map<number, unknown>): void {
    for (let n = r.uv(); n > 0; n--) map.delete(r.uv());
  }

  /** Snapshot für den Renderer zum (gebrochenen) Tick `t`, mit vorhergesagten Positionen. */
  build(t: number): Snapshot | null {
    const m = this.m;
    if (!this.ready || !m.hud) return null;
    const en = new Float32Array(Math.max(1, m.en.size) * EN_STRIDE);
    let i = 0;
    for (const e of m.en.values()) {
      const [x, y] = predict(e, t, (e.flags & EF.frozen) !== 0);
      const o = i * EN_STRIDE;
      en[o] = e.id; en[o + 1] = e.unit; en[o + 2] = x; en[o + 3] = y; en[o + 4] = e.dir; en[o + 5] = e.flags;
      en[o + 6] = e.hp; en[o + 7] = e.spd; en[o + 8] = e.z; en[o + 9] = e.ex;
      i++;
    }
    const pr = new Float32Array(Math.max(1, m.pr.size) * PR_STRIDE);
    i = 0;
    for (const p of m.pr.values()) {
      const [x, y] = predict(p, t);
      const o = i * PR_STRIDE;
      pr[o] = p.id; pr[o + 1] = p.kind; pr[o + 2] = x; pr[o + 3] = y; pr[o + 4] = p.dir; pr[o + 5] = p.spd; pr[o + 6] = p.z; pr[o + 7] = p.look;
      i++;
    }
    const tw = new Float32Array(Math.max(1, m.tw.size) * TW_STRIDE);
    i = 0;
    for (const w of m.tw.values()) {
      const o = i * TW_STRIDE;
      tw[o] = w.id; tw[o + 1] = w.aim; tw[o + 2] = Math.max(0, t - w.shot);
      tw[o + 3] = timerAt(w.cd, w.tt0, t); tw[o + 4] = timerAt(w.act, w.tt0, t); tw[o + 5] = timerAt(w.stun, w.tt0, t); tw[o + 6] = w.focus; tw[o + 7] = timerAt(w.cd2, w.tt0, t);
      i++;
    }
    const zn = new Float32Array(Math.max(1, m.zn.size) * ZN_STRIDE);
    i = 0;
    for (const z of m.zn.values()) {
      const o = i * ZN_STRIDE;
      zn[o] = z.id; zn[o + 1] = z.kind; zn[o + 2] = z.x; zn[o + 3] = z.y; zn[o + 4] = z.r; zn[o + 5] = z.rest; zn[o + 6] = z.art;
      i++;
    }
    const ev = this.pending;
    this.pending = [];
    const towers = this.towersDirty ? [...m.towers.values()] : null;
    this.towersDirty = false;
    return {
      tick: Math.floor(t),
      en, enN: m.en.size, pr, prN: m.pr.size, tw, twN: m.tw.size, zn, znN: m.zn.size,
      dr: Float32Array.from(m.dr.length ? m.dr : [0]), drN: m.dr.length / DR_STRIDE,
      bm: Float32Array.from(m.bm.length ? m.bm : [0]), bmN: m.bm.length / BM_STRIDE,
      ev, hud: m.hud, towers, towerVersion: m.towerVersion,
      mapT: m.mapTAt(t), alarmT: m.alarmAt(t),
      pickups: [...m.pickups.values()], saecke: [...m.saecke].map(([tower, n]) => ({ tower, n })),
    };
  }
}

// Spalten der Vergleichstabelle
const S_ID = 0, S_X = 1, S_Y = 2, S_COS = 3, S_SIN = 4, S_SPD = 5, S_T0 = 6, S_DIR = 7, S_MS = 8, S_FLG = 9, S_HP = 10, S_Z = 11, S_EX = 12, S_UNIT = 13, TAFEL_N = 14;

/**
 * Was die Clients über die Ballons wissen, als dichte Tabelle: eine Zeile je Ballon, Richtung schon als Kosinus und Sinus.
 * Der Vergleich läuft 20-mal je Sekunde über alle Ballons aller Räume. Über den Spiegel (Map aus Objekten) müsste er dafür je
 * Ballon ein Dutzend verstreute Werte einsammeln, hier liegen sie nebeneinander.
 * Die Zeilen folgen der Reihenfolge des letzten Zustandsbilds. Das Spiel streicht Ballons aus der Liste und hängt neue hinten an,
 * daher genügt meist ein gemeinsamer Durchgang; nur Kinder, die die Id des Elternteils erben, wandern ans Ende.
 */
export class Tafel {
  private alt = new Float64Array(64 * TAFEL_N);
  private neu = new Float64Array(64 * TAFEL_N);
  n = 0;

  /** Zeilen des letzten Bilds (für den Abgleich mit dem Spiegel in Tests). */
  zeilen(): number[][] {
    const r: number[][] = [];
    for (let i = 0; i < this.n; i++) r.push([...this.alt.subarray(i * TAFEL_N, (i + 1) * TAFEL_N)]);
    return r;
  }

  /** Schreibt die verschwundenen Ballons und sammelt je geändertem Ballon [Index, Maske] in `recs`. */
  vergleiche(s: Snapshot, recs: number[], w: ByteWriter): void {
    const T = s.tick, en = s.en, N = s.enN, n = this.n;
    if (this.neu.length < N * TAFEL_N) this.neu = new Float64Array(Math.ceil(N * 1.5) * TAFEL_N);
    const a = this.alt, b = this.neu;
    /** Übersprungene alte Zeilen: verschwunden oder ans Ende gewandert. */
    const offen: number[] = [];
    let j = 0;
    for (let i = 0; i < N; i++) {
      const o = i * EN_STRIDE, q = i * TAFEL_N, id = en[o];
      let p = -1;
      if (j < n && a[j * TAFEL_N] === id) p = j++ * TAFEL_N;
      else {
        let k = j;
        while (k < n && a[k * TAFEL_N] !== id) k++;
        if (k < n) { while (j < k) offen.push(j++); p = j++ * TAFEL_N; }
        else for (let u = 0; u < offen.length; u++) if (a[offen[u] * TAFEL_N] === id) { p = offen[u] * TAFEL_N; offen.splice(u, 1); break; }
      }
      const x = en[o + 2], y = en[o + 3], dir = qAng(en[o + 4], DIR_Q), flags = en[o + 5], hp = Math.round(clamp01(en[o + 6]) * 255);
      const ms = Math.round(en[o + 7] * 100), z = Math.round(en[o + 8] * 100), ex = en[o + 9], unit = en[o + 1];
      let mask = 0;
      if (p < 0) mask = B_NEW | B_MOT | B_FLG | B_HP | B_Z | B_EX;
      else {
        const alt = a[p + S_MS], k = a[p + S_FLG] & EF.frozen ? 0 : (a[p + S_SPD] * (T - a[p + S_T0])) / 60;
        const dx = a[p + S_X] + a[p + S_COS] * k - x, dy = a[p + S_Y] + a[p + S_SIN] * k - y;
        if (dx * dx + dy * dy > TOL_EN * TOL_EN || angDiff(dir, a[p + S_DIR], DIR_Q) > 12 || Math.abs(ms - alt) > Math.max(2, Math.abs(alt) * 0.04)) mask |= B_MOT;
        if (flags !== a[p + S_FLG]) mask |= B_FLG;
        if (hp !== a[p + S_HP]) mask |= B_HP;
        if (z !== a[p + S_Z]) mask |= B_Z;
        if (ex !== a[p + S_EX]) mask |= B_EX;
        if (unit !== a[p + S_UNIT]) mask |= B_UNIT;
      }
      if (mask & B_MOT) {
        const r = dAng(dir, DIR_Q);
        b[q + S_X] = qPos(x) / 100; b[q + S_Y] = qPos(y) / 100; b[q + S_COS] = Math.cos(r); b[q + S_SIN] = Math.sin(r);
        b[q + S_SPD] = ms / 100; b[q + S_T0] = T; b[q + S_DIR] = dir; b[q + S_MS] = ms;
      } else for (let c = S_X; c <= S_MS; c++) b[q + c] = a[p + c];
      b[q + S_ID] = id; b[q + S_FLG] = flags; b[q + S_HP] = hp; b[q + S_Z] = z; b[q + S_EX] = ex; b[q + S_UNIT] = unit;
      if (mask) recs.push(i, mask);
    }
    while (j < n) offen.push(j++);
    w.uv(offen.length);
    for (const k of offen) w.uv(a[k * TAFEL_N]);
    this.alt = b; this.neu = a; this.n = N;
  }
}

/** Server: vergleicht Snapshots mit dem Spiegel und schreibt Deltas (bzw. Schlüsselbilder für Neue). */
export class SnapEncoder {
  /** Der Spiegel, wie ihn alle Clients haben (wird mit den eigenen Bytes fortgeschrieben). */
  readonly dec: SnapDecoder;
  private ev: EventCodec;
  private w = new ByteWriter(16384);
  /** Zuletzt verglichene HUD-Objekte: Die Rundenvorschau ist zwischengespeichert, dieselbe Referenz muss nicht erneut als JSON verglichen werden. */
  private hudRef: Record<string, unknown> = {};
  /** Vergleichstabelle der Ballons: dieselben Werte wie im Spiegel, siehe Tafel. */
  readonly tafel = new Tafel();
  lastTowerVersion = -1;

  constructor(c: Content) {
    this.dec = new SnapDecoder(c);
    this.ev = new EventCodec(c);
  }

  get mirror(): Mirror { return this.dec.m; }

  /** Delta zum Spiegel; danach entspricht der Spiegel dem, was die Clients sehen. */
  encode(s: Snapshot): Uint8Array {
    const m = this.dec.m;
    const w = this.w;
    w.reset();
    const T = s.tick;
    w.u8(MSG_DELTA);
    w.uv(T);
    // HUD-Felder, die sich geändert haben
    const hud = quantHud(s.hud) as unknown as Record<string, unknown>;
    const patch: Record<string, unknown> = {};
    let hudN = 0;
    for (const k of Object.keys(hud)) {
      const v = hud[k];
      if (this.hudRef[k] === v && k in m.hudJson) continue;
      this.hudRef[k] = v;
      const j = JSON.stringify(v);
      if (m.hudJson[k] !== j) { patch[k] = v; hudN++; }
    }
    let tow: { u: TowerView[]; r: number[] } | null = null;
    if (s.towers) {
      const u: TowerView[] = [], gone: number[] = [];
      const seen = new Set<number>();
      for (const v of s.towers) {
        seen.add(v.id);
        if (m.towerJson.get(v.id) !== JSON.stringify(v)) u.push(v);
      }
      for (const id of m.towers.keys()) if (!seen.has(id)) gone.push(id);
      if (u.length || gone.length) tow = { u, r: gone };
    }
    const mapPred = m.mapTAt(T), alarmPred = m.alarmAt(T);
    const kampf = s.hud.phase === "kampf";
    const sendMap = Math.abs(mapPred - s.mapT) > 0.05 || (m.hud?.phase === "kampf") !== kampf;
    const sendAlarm = Math.abs(alarmPred - s.alarmT) > 0.05 || sendMap;
    // Bananen und Säcke: nur Neues, Geändertes (Markt übernimmt) und Verschwundenes
    const pick = this.pickupDelta(s);
    w.u8((hudN ? S_HUD : 0) | (tow ? S_TOW : 0) | (sendMap || sendAlarm ? S_MAP | S_ALARM : 0) | (pick ? S_PICK : 0));
    if (hudN) w.str(JSON.stringify(patch));
    if (tow) w.str(JSON.stringify(tow));
    if (sendMap || sendAlarm) { w.f32(s.mapT); w.f32(s.alarmT); }
    if (pick) w.str(JSON.stringify(pick));

    // Rostlinge
    const alive = new Set<number>();
    const enRecs: number[] = [];
    this.tafel.vergleiche(s, enRecs, w);
    w.uv(enRecs.length / 2);
    for (let k = 0; k < enRecs.length; k += 2) {
      const o = enRecs[k] * EN_STRIDE, mask = enRecs[k + 1];
      w.uv(s.en[o]); w.uv(mask);
      if (mask & B_NEW) w.uv(s.en[o + 1]);
      if (mask & B_UNIT) w.uv(s.en[o + 1]);
      if (mask & B_MOT) { w.iv(qPos(s.en[o + 2])); w.iv(qPos(s.en[o + 3])); w.uv(qAng(s.en[o + 4], DIR_Q)); w.iv(Math.round(s.en[o + 7] * 100)); w.uv(0); }
      if (mask & B_FLG) w.uv(s.en[o + 5]);
      if (mask & B_HP) w.u8(Math.round(clamp01(s.en[o + 6]) * 255));
      if (mask & B_Z) w.iv(Math.round(s.en[o + 8] * 100));
      if (mask & B_EX) w.uv(s.en[o + 9]);
    }

    // Geschosse
    alive.clear();
    for (let i = 0; i < s.prN; i++) alive.add(s.pr[i * PR_STRIDE]);
    this.writeRemovals(m.pr, alive);
    const prRecs: number[] = [];
    for (let i = 0; i < s.prN; i++) {
      const o = i * PR_STRIDE;
      const p = m.pr.get(s.pr[o]);
      let mask = 0;
      if (!p) mask = B_NEW | B_MOT | B_Z;
      else {
        const [px, py] = predict(p, T);
        const qs = Math.round(s.pr[o + 5] * 100), ms = Math.round(p.spd * 100);
        if (Math.hypot(px - s.pr[o + 2], py - s.pr[o + 3]) > TOL_PR || angDiff(qAng(s.pr[o + 4], DIR_Q), qAng(p.dir, DIR_Q), DIR_Q) > 12 || Math.abs(qs - ms) > Math.max(3, Math.abs(ms) * 0.04)) mask |= B_MOT;
        if (Math.abs(Math.round(s.pr[o + 6] * 100) - Math.round(p.z * 100)) >= 4) mask |= B_Z;
      }
      if (mask) prRecs.push(i, mask);
    }
    w.uv(prRecs.length / 2);
    for (let k = 0; k < prRecs.length; k += 2) {
      const o = prRecs[k] * PR_STRIDE, mask = prRecs[k + 1];
      w.uv(s.pr[o]); w.uv(mask);
      if (mask & B_NEW) { w.uv(s.pr[o + 1]); w.uv(s.pr[o + 7]); }
      if (mask & B_MOT) { w.iv(qPos(s.pr[o + 2])); w.iv(qPos(s.pr[o + 3])); w.uv(qAng(s.pr[o + 4], DIR_Q)); w.iv(Math.round(s.pr[o + 5] * 100)); w.uv(0); }
      if (mask & B_Z) w.iv(Math.round(s.pr[o + 6] * 100));
    }

    // Türme
    alive.clear();
    for (let i = 0; i < s.twN; i++) alive.add(s.tw[i * TW_STRIDE]);
    this.writeRemovals(m.tw, alive);
    const twRecs: number[] = [];
    for (let i = 0; i < s.twN; i++) {
      const o = i * TW_STRIDE;
      const t = m.tw.get(s.tw[o]);
      // Länger als SHOT_OLD Ticks kein Schuss: zählt als „lange her“ (sonst wanderte der Wert jeden Tick)
      const age = s.tw[o + 2], old = age >= SHOT_OLD;
      let mask = 0;
      if (!t) mask = T_NEW | T_AIM | T_SHOT | T_TIM;
      else {
        if (qAng(s.tw[o + 1], AIM_Q) !== qAng(t.aim, AIM_Q)) mask |= T_AIM;
        if (old ? T - t.shot < SHOT_OLD : T - age !== t.shot) mask |= T_SHOT;
        if (Math.abs(timerAt(t.cd, t.tt0, T) - s.tw[o + 3]) > TOL_T || Math.abs(timerAt(t.act, t.tt0, T) - s.tw[o + 4]) > TOL_T
          || Math.abs(timerAt(t.stun, t.tt0, T) - s.tw[o + 5]) > TOL_T || Math.abs(t.focus - s.tw[o + 6]) > TOL_T || Math.abs(timerAt(t.cd2, t.tt0, T) - s.tw[o + 7]) > TOL_T) mask |= T_TIM;
      }
      if (mask) twRecs.push(i, mask);
    }
    w.uv(twRecs.length / 2);
    for (let k = 0; k < twRecs.length; k += 2) {
      const o = twRecs[k] * TW_STRIDE, mask = twRecs[k + 1];
      w.uv(s.tw[o]); w.uv(mask);
      if (mask & T_AIM) w.uv(qAng(s.tw[o + 1], AIM_Q));
      if (mask & T_SHOT) w.uv(Math.min(SHOT_OLD, s.tw[o + 2]));
      if (mask & T_TIM) { for (let j = 3; j <= 7; j++) w.uv(Math.round(Math.max(0, s.tw[o + j]) * 10)); w.uv(0); }
    }

    // Zonen
    alive.clear();
    for (let i = 0; i < s.znN; i++) alive.add(s.zn[i * ZN_STRIDE]);
    this.writeRemovals(m.zn, alive);
    const znRecs: number[] = [];
    for (let i = 0; i < s.znN; i++) {
      const o = i * ZN_STRIDE;
      const z = m.zn.get(s.zn[o]);
      let mask = 0;
      if (!z) mask = Z_NEW | Z_GEO | Z_REST;
      else {
        if (Math.abs(z.x - s.zn[o + 2]) > 0.03 || Math.abs(z.y - s.zn[o + 3]) > 0.03 || Math.abs(z.r - s.zn[o + 4]) > 0.03) mask |= Z_GEO;
        if (Math.abs(Math.round(clamp01(s.zn[o + 5]) * 255) - Math.round(z.rest * 255)) >= 3) mask |= Z_REST;
      }
      if (mask) znRecs.push(i, mask);
    }
    w.uv(znRecs.length / 2);
    for (let k = 0; k < znRecs.length; k += 2) {
      const o = znRecs[k] * ZN_STRIDE, mask = znRecs[k + 1];
      w.uv(s.zn[o]); w.uv(mask);
      if (mask & Z_NEW) { w.uv(s.zn[o + 1]); w.u8(s.zn[o + 6] + 1); }
      if (mask & Z_GEO) { w.iv(qPos(s.zn[o + 2])); w.iv(qPos(s.zn[o + 3])); w.iv(qPos(s.zn[o + 4])); }
      if (mask & Z_REST) w.u8(Math.round(clamp01(s.zn[o + 5]) * 255));
    }

    // Drohnen und Strahlen
    w.uv(s.drN);
    for (let i = 0; i < s.drN; i++) {
      const o = i * DR_STRIDE;
      w.uv(s.dr[o]); w.iv(qPos(s.dr[o + 1])); w.iv(qPos(s.dr[o + 2])); w.uv(qAng(s.dr[o + 3], AIM_Q)); w.u8(s.dr[o + 4]); w.u8(s.dr[o + 5]); w.u8(Math.min(240, Math.round(s.dr[o + 6] * 60)));
    }
    w.uv(s.bmN);
    for (let i = 0; i < s.bmN; i++) {
      const o = i * BM_STRIDE;
      w.uv(s.bm[o]); for (let j = 1; j <= 4; j++) w.iv(qPos(s.bm[o + j])); w.u8(s.bm[o + 5] + 1);
    }
    w.uv(s.ev.length);
    for (const e of s.ev) this.ev.write(w, e);

    const out = w.bytes();
    this.dec.apply(out);
    this.dec.pending = [];
    return out;
  }

  private pickupDelta(s: Snapshot): { u: PickupView[]; r: number[]; s: SackView[] } | null {
    const m = this.dec.m;
    if (!s.pickups.length && !m.pickups.size && !s.saecke.length && !m.saecke.size) return null;
    const u = s.pickups.filter((p) => { const o = m.pickups.get(p.id); return !o || o.holen !== p.holen; });
    const da = new Set(s.pickups.map((p) => p.id));
    const r = [...m.pickups.keys()].filter((id) => !da.has(id));
    const sack = s.saecke.length !== m.saecke.size || s.saecke.some((v) => m.saecke.get(v.tower) !== v.n);
    return u.length || r.length || sack ? { u, r, s: s.saecke } : null;
  }

  private writeRemovals(map: Map<number, unknown>, alive: Set<number>): void {
    const gone: number[] = [];
    for (const id of map.keys()) if (!alive.has(id)) gone.push(id);
    this.w.uv(gone.length);
    for (const id of gone) this.w.uv(id);
  }

  /** Schlüsselbild des Spiegels: damit steigt ein neuer (oder zurückgekehrter) Client in den Strom ein. */
  keyframe(): Uint8Array { return writeKeyframe(this.dec.m); }
}

/** Schreibt den ganzen Spiegel als Schlüsselbild (auch für Vergleiche in Tests). */
export function writeKeyframe(m: Mirror): Uint8Array {
  const w = new ByteWriter(8192);
  const T = m.tick;
  w.u8(MSG_KEY);
  w.uv(T);
  const hud = m.hud;
  const pick = m.pickups.size > 0 || m.saecke.size > 0;
  w.u8((hud ? S_HUD : 0) | S_TOW | S_MAP | S_ALARM | (pick ? S_PICK : 0));
  if (hud) w.str(JSON.stringify(hud));
  w.str(JSON.stringify({ u: [...m.towers.values()], r: [] }));
  // Uhr wie gespeichert, dazu ihr Alter (ein Umrechnen auf T würde durch Rundung vom Server-Spiegel abweichen)
  w.f32(m.mapT); w.f32(m.alarmT); w.uv(Math.max(0, T - m.mapTick));
  if (pick) w.str(JSON.stringify({ u: [...m.pickups.values()], r: [], s: [...m.saecke].map(([tower, n]) => ({ tower, n })) }));
  w.uv(0); w.uv(m.en.size);
  for (const e of m.en.values()) {
    w.uv(e.id); w.uv(B_NEW | B_MOT | B_FLG | B_HP | B_Z | B_EX);
    w.uv(e.unit); w.iv(qPos(e.x)); w.iv(qPos(e.y)); w.uv(qAng(e.dir, DIR_Q)); w.iv(Math.round(e.spd * 100)); w.uv(T - e.t0);
    w.uv(e.flags); w.u8(Math.round(e.hp * 255)); w.iv(Math.round(e.z * 100)); w.uv(e.ex);
  }
  w.uv(0); w.uv(m.pr.size);
  for (const p of m.pr.values()) {
    w.uv(p.id); w.uv(B_NEW | B_MOT | B_Z);
    w.uv(p.kind); w.uv(p.look); w.iv(qPos(p.x)); w.iv(qPos(p.y)); w.uv(qAng(p.dir, DIR_Q)); w.iv(Math.round(p.spd * 100)); w.uv(T - p.t0);
    w.iv(Math.round(p.z * 100));
  }
  w.uv(0); w.uv(m.tw.size);
  for (const t of m.tw.values()) {
    w.uv(t.id); w.uv(T_NEW | T_AIM | T_SHOT | T_TIM);
    w.uv(qAng(t.aim, AIM_Q)); w.uv(T - t.shot);
    w.uv(Math.round(t.cd * 10)); w.uv(Math.round(t.act * 10)); w.uv(Math.round(t.stun * 10)); w.uv(Math.round(t.focus * 10)); w.uv(Math.round(t.cd2 * 10)); w.uv(T - t.tt0);
  }
  w.uv(0); w.uv(m.zn.size);
  for (const z of m.zn.values()) {
    w.uv(z.id); w.uv(Z_NEW | Z_GEO | Z_REST);
    w.uv(z.kind); w.u8(z.art + 1); w.iv(qPos(z.x)); w.iv(qPos(z.y)); w.iv(qPos(z.r)); w.u8(Math.round(z.rest * 255));
  }
  w.uv(m.dr.length / DR_STRIDE);
  for (let i = 0; i < m.dr.length; i += DR_STRIDE) { w.uv(m.dr[i]); w.iv(qPos(m.dr[i + 1])); w.iv(qPos(m.dr[i + 2])); w.uv(qAng(m.dr[i + 3], AIM_Q)); w.u8(m.dr[i + 4]); w.u8(m.dr[i + 5]); w.u8(Math.round(m.dr[i + 6] * 60)); }
  w.uv(m.bm.length / BM_STRIDE);
  for (let i = 0; i < m.bm.length; i += BM_STRIDE) { w.uv(m.bm[i]); for (let j = 1; j <= 4; j++) w.iv(qPos(m.bm[i + j])); w.u8(m.bm[i + 5] + 1); }
  w.uv(0);
  return w.bytes();
}

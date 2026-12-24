// Bewegung der Turm-Figuren auf dem Spielfeld: Schuss-Takt je Turm, Mündungsfeuer, Geschosse, die an Hand oder Rohr
// starten, Nagelhaufen, die aus der Fabrik fliegen, Raketenstart, Abtauchen, Verwandlung und das Schwarze Loch.
import { HAUFEN, ZK } from "@sim/entities";
import { SCHUSS, schussTeile } from "@sim/optik";
import { ZN_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import type { TowerDef } from "@sim/types";
import { feldfigur, maleFigur, muendungsort, stelle, type Fertig } from "../kunst/feldfigur";
import type { Muendung, Stufen, Takt } from "../kunst/figuren/bau";
import { hatFigur } from "../kunst/figuren";
import { HAUFEN_VOLL, haufenbild, schuss, type Schuss } from "../kunst/figuren/schuesse";
import { schussVon, schussbild } from "../kunst/schussbild";
import { CELL, ellipse, type Ctx } from "./art";

/** Merkt sich, was ein Turm gerade tut. */
interface Regung { alter: number; schuss: number; takt: number; nr: number; tauch: number; rakete: number; zuletzt: number; mx: number; my: number; form: number; formAt: number }
interface Flug { turm: number; mx: number; my: number; x: number; y: number; w: number; gesehen: number; rakete: boolean }
interface Wurf { x: number; y: number; t0: number }
export interface Loch { x: number; y: number; t0: number; dauer: number }

/** Verwandelte Wurfpfeilaffen (Fanclub) sehen aus wie Superaffen. */
const FORMEN: Record<number, { id: string; l: Stufen }> = { 1: { id: "T06", l: { A: 0, B: 0, C: 0 } }, 2: { id: "T06", l: { A: 2, B: 0, C: 0 } } };
const RUHE: Takt = { t: 0, alter: 9, ziel: 0, takt: 1, nr: 0, wach: 0, ruhig: false, aktiv: 0, tauch: 0 };
/** So lange fliegt ein Nagelhaufen; so weit reicht der Übergang von der Mündung zur echten Flugbahn (Zellen). */
const WURF = 0.42, UEBERGANG = 1.5;
/** Mitte der Geschosse über dem Boden (wie bei allen Türmen). */
const HOEHE = 14;
/** Klingen, die um den Turm kreisen. */
const KRANZ: Record<string, Schuss | null> = { T03: schuss("T03", { A: 5, B: 0, C: 0 }, 0) };
const OPFERFARBEN = ["#FF5B4A", "#4F9BFF", "#C46BFF", "#FFC531"];

export const einheit = (r: number): number => (r * 4.1) / 356;

/** Figur ohne Kampf (Geist beim Platzieren, Verkauf, Wunsch). Gibt false zurück, solange sie lädt. */
export function maleRuhend(c: Ctx, id: string, l: Stufen, r: number, t: number, links: boolean): boolean {
  const f = feldfigur(id, l);
  if (!f) return false;
  stelle(f, { ...RUHE, t });
  c.save();
  if (links) c.scale(-1, 1);
  maleFigur(c, f, einheit(r), true);
  c.restore();
  return true;
}

let eisCv: HTMLCanvasElement | null = null;
/** Runde Eisfläche: gefrorenes Wasser rund um den Eisaffen, einmal gemalt. */
function eisplatte(): HTMLCanvasElement | null {
  if (eisCv || typeof document === "undefined") return eisCv;
  const cv = document.createElement("canvas"), n = 512, c = cv.getContext("2d");
  cv.width = cv.height = n;
  if (!c) return null;
  const rand = (k: number) => { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, r = n * 0.48 * k * (1 + Math.sin(a * 5) * 0.012 + Math.sin(a * 9 + 2) * 0.012); c.lineTo(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); } c.closePath(); };
  const g = c.createRadialGradient(n / 2, n / 2, n * 0.08, n / 2, n / 2, n * 0.5);
  g.addColorStop(0, "rgba(232,250,255,.8)"); g.addColorStop(0.7, "rgba(178,232,252,.62)"); g.addColorStop(1, "rgba(150,216,246,.55)");
  rand(1); c.fillStyle = g; c.fill(); c.lineWidth = 7; c.strokeStyle = "rgba(255,255,255,.9)"; c.stroke();
  rand(0.93); c.lineWidth = 3; c.strokeStyle = "rgba(120,190,226,.5)"; c.stroke();
  // Risse und Glanzstreifen
  c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < 9; i++) {
    let a = i * 0.72 + 0.3, r = n * (0.14 + (i % 3) * 0.06), x = n / 2 + Math.cos(a) * r, y = n / 2 + Math.sin(a) * r;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { a += Math.sin(i * 5 + k * 2.3) * 0.5; r = n * 0.055; x += Math.cos(a) * r; y += Math.sin(a) * r; c.lineTo(x, y); }
    c.lineWidth = 3; c.strokeStyle = i % 2 ? "rgba(255,255,255,.8)" : "rgba(110,180,220,.5)"; c.stroke();
  }
  c.lineWidth = 9; c.strokeStyle = "rgba(255,255,255,.55)";
  for (const [x, y, l] of [[0.26, 0.3, 0.1], [0.32, 0.36, 0.06], [0.66, 0.7, 0.1], [0.72, 0.62, 0.05]]) { c.beginPath(); c.moveTo(x * n, y * n); c.lineTo((x + l) * n, (y - l) * n); c.stroke(); }
  return (eisCv = cv);
}

export class FigurenFeld {
  private regung = new Map<number, Regung>();
  private flug = new Map<number, Flug>();
  private wuerfe = new Map<number, Wurf>();
  private zonenDa = new Map<number, number>();
  private loecher: Loch[] = [];
  private bild = 0;
  /** Bewegungen verringern: kein Wiegen und Wippen, nur der Schuss selbst. */
  ruhig = false;

  private von(id: number): Regung {
    let r = this.regung.get(id);
    if (!r) { r = { alter: 9, schuss: -9, takt: 0.8, nr: 0, tauch: 0, rakete: -9, zuletzt: -1, mx: 0, my: 0, form: 0, formAt: -9 }; this.regung.set(id, r); }
    return r;
  }

  /** Neues Bild: alte Einträge fallen heraus. */
  beginne(): void {
    this.bild++;
    if (this.bild % 120 === 0) for (const [id, r] of this.regung) if (r.zuletzt < this.bild - 120) this.regung.delete(id);
  }

  onWurf(id: number, x: number, y: number, now: number): void { this.wuerfe.set(id, { x: x * CELL, y: y * CELL, t0: now }); }
  onLoch(x: number, y: number, dauer: number, now: number): void { this.loecher.push({ x: x * CELL, y: y * CELL, t0: now, dauer }); }
  onForm(turm: number, form: number, now: number): void { const r = this.von(turm); r.form = form; r.formAt = now; }

  /** Malt den Turm mit Bewegung. Der Ursprung liegt am Fußpunkt; false: keine neue Figur oder sie lädt noch. */
  turm(c: Ctx, t: TowerView, def: TowerDef, R: number, now: number, dt: number, aim: number, alter: number, seed: number, sx: number, sy: number): boolean {
    if (!hatFigur(def.id)) return false;
    const als = t.form ? FORMEN[t.form] : null, id = als?.id ?? def.id, l = als?.l ?? t.levels, r = this.von(t.id);
    // Neuer Schuss: Das Alter springt zurück. Der Abstand zweier Schüsse gibt der Bewegung ihr Tempo.
    if (alter < r.alter - 0.012 || (alter < 0.02 && r.alter > 0.05)) {
      const abstand = now - r.schuss;
      r.nr++; r.schuss = now;
      if (abstand < 4) r.takt = r.takt * 0.4 + Math.max(0.05, abstand) * 0.6;
    }
    r.alter = alter; r.zuletzt = this.bild;
    const taucht = t.target === "tauchen";
    r.tauch = Math.max(0, Math.min(1, r.tauch + (taucht ? dt : -dt) / 0.9));
    const f = feldfigur(id, l);
    if (!f) return false;
    const links = Math.cos(aim) < -0.05, ziel = (Math.atan2(Math.sin(aim), Math.abs(Math.cos(aim))) * 180) / Math.PI;
    const wach = def.id === "T12" ? Math.max(0, 1 - Math.max(0, alter - 1.6)) : Math.max(0, Math.min(1, 1 - (alter - 1.1) / 0.7));
    const ruhend = this.ruhig ? 0 : now + seed * 7, start = (now - r.rakete) / 0.55;
    stelle(f, { t: ruhend, alter, ziel, takt: r.takt, nr: r.nr, wach, ruhig: this.ruhig, aktiv: start >= 0 && start < 1.7 ? Math.min(1, start) : 0, tauch: r.tauch });
    const k = einheit(R);
    if (r.tauch > 0) this.unterWasser(c, t, R, now, r.tauch);
    c.save();
    c.scale((links ? -1 : 1) * sx, sy);
    if (r.tauch > 0) { // Unter der Wasserlinie verschwindet das Boot
      c.beginPath(); c.rect(-R * 4, -R * 6, R * 8, R * 6 + R * 0.12); c.clip();
      c.globalAlpha *= 1 - r.tauch * 0.35;
    }
    maleFigur(c, f, k, true);
    this.muendung(c, f, r, k, links);
    c.restore();
    if (t.opfer) this.opfergaben(c, t.opfer, R, now);
    return true;
  }

  /** Merkt sich den Ort der Mündung (für die Geschosse) und malt das Feuer kurz nach dem Schuss. */
  private muendung(c: Ctx, f: Fertig, r: Regung, k: number, links: boolean): void {
    const liste = f.figur.muendung;
    if (!liste?.length) return;
    const m = liste[r.nr % liste.length], ort: [number, number] = [0, 0];
    muendungsort(f, m, ort);
    r.mx = ort[0] * k * (links ? -1 : 1); r.my = ort[1] * k;
    if (m.blitz && r.alter < 0.11) malBlitz(c, m, ort[0] * k, ort[1] * k, 1 - r.alter / 0.11, k * 3.1, r.nr);
  }

  /** Ort der Mündung in Weltpunkten (für Schusslinien); null, wenn der Turm noch nie gemalt wurde. */
  mund(t: TowerView): [number, number] | null {
    const r = this.regung.get(t.id);
    return r && r.zuletzt >= 0 ? [t.x * CELL + r.mx, t.y * CELL + r.my] : null;
  }

  // ---------- Felder der Türme ----------

  /** Eisflächen unter den Figuren: an Land nur ein Hauch Reif, auf dem Wasser eine begehbare Platte. */
  boden(c: Ctx, tuerme: readonly TowerView[], wasser: readonly (readonly (readonly [number, number])[])[]): void {
    for (const t of tuerme) {
      if (!t.eis) continue;
      const cv = eisplatte(), r = t.eis * CELL, x = t.x * CELL, y = t.y * CELL;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(226,248,255,.42)"); g.addColorStop(0.6, "rgba(200,240,255,.24)"); g.addColorStop(1, "rgba(200,240,255,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
      if (!cv || !wasser.length) continue;
      c.save();
      c.beginPath();
      for (const w of wasser) { w.forEach(([px, py], i) => (i ? c.lineTo(px * CELL, py * CELL) : c.moveTo(px * CELL, py * CELL))); c.closePath(); }
      c.clip("evenodd");
      c.drawImage(cv, x - r, y - r, r * 2, r * 2);
      c.restore();
    }
  }
  /** Klingen, die um einen Turm kreisen, samt Schweif. */
  kraenze(c: Ctx, tuerme: readonly TowerView[], now: number): void {
    for (const t of tuerme) {
      if (!t.kranz) continue;
      const [n, r] = t.kranz, s = KRANZ[t.typ], b = s && schussbild(s);
      if (!s || !b) continue;
      const x0 = t.x * CELL, y0 = t.y * CELL - HOEHE, R = r * CELL, h = s.r * s.k;
      for (let i = 0; i < n; i++) {
        const a = now * 4.2 + (i / n) * Math.PI * 2, x = x0 + Math.cos(a) * R, y = y0 + Math.sin(a) * R;
        c.lineCap = "round";
        for (let k = 0; k < 4; k++) { c.strokeStyle = `rgba(255,226,122,${0.5 - k * 0.12})`; c.lineWidth = h * (0.9 - k * 0.18); c.beginPath(); c.arc(x0, y0, R, a - 0.16 * (k + 1), a - 0.16 * k); c.stroke(); }
        c.fillStyle = "rgba(0,0,0,.18)"; ellipse(c, x, y + HOEHE + 4, h * 0.7, h * 0.3); c.fill();
        c.save(); c.translate(x, y); c.rotate(now * 16); c.drawImage(b.cv, -h, -h, h * 2, h * 2); c.restore();
      }
    }
  }

  private unterWasser(c: Ctx, t: TowerView, R: number, now: number, tauch: number): void {
    const reaktor = t.levels.A >= 4;
    c.save();
    c.globalAlpha *= tauch;
    if (reaktor) {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 2.3), p = 0.42 + Math.sin(now * 3) * 0.1;
      g.addColorStop(0, `rgba(190,255,60,${p})`); g.addColorStop(1, "rgba(160,240,40,0)");
      c.fillStyle = g; ellipse(c, 0, 0, R * 2.3, R * 1.3); c.fill();
    }
    // Sonarringe und Blasen über dem Boot
    for (let i = 0; i < 3; i++) {
      const q = (now * 0.5 + i / 3) % 1;
      c.strokeStyle = reaktor ? `rgba(214,255,110,${0.75 * (1 - q)})` : `rgba(255,255,255,${0.7 * (1 - q)})`; c.lineWidth = 3;
      ellipse(c, 0, 0, R * (0.4 + q * 1.8), R * (0.2 + q * 0.95)); c.stroke();
    }
    c.fillStyle = "rgba(255,255,255,.8)";
    for (let i = 0; i < 5; i++) { const q = (now * 0.8 + i * 0.37) % 1; c.beginPath(); c.arc(Math.sin(i * 2.4 + now) * R * 0.7, R * 0.15 - q * R * 0.7, (1 - q) * 3 + 1, 0, 7); c.fill(); }
    c.restore();
  }

  /** Geopferte Gruppen kreisen als Lichter um den Tempel, je Stufe größer. */
  private opfergaben(c: Ctx, opfer: number[], R: number, now: number): void {
    opfer.forEach((n, i) => {
      if (!n) return;
      const a = now * 0.9 + (i * Math.PI) / 2, x = Math.cos(a) * R * 1.75, y = -R * 1.5 + Math.sin(a) * R * 0.55, r = 4 + n * 2.2;
      const g = c.createRadialGradient(x, y, 0, x, y, r * 2);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(0.4, OPFERFARBEN[i]); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2, 0, 7); c.fill();
    });
  }

  // ---------- Geschosse ----------

  /** Malt ein Geschoss, das zu einer neuen Figur gehört. false: der Aufrufer malt es wie bisher. */
  geschoss(c: Ctx, snap: Snapshot, o: number, ext: number, now: number, turmVon: Map<string, TowerView[]>): boolean {
    const s = schussVon(snap.pr[o + 7]);
    if (!s) return false;
    const id = snap.pr[o], a = snap.pr[o + 4], sp = snap.pr[o + 5], z = snap.pr[o + 6];
    let x = (snap.pr[o + 2] + Math.cos(a) * sp * ext) * CELL, y = (snap.pr[o + 3] + Math.sin(a) * sp * ext) * CELL, f = this.flug.get(id);
    if (!f) {
      const teile = schussTeile(snap.pr[o + 7]), rakete = teile.sorte === SCHUSS.rakete, frei = teile.sorte === SCHUSS.splitter || teile.sorte === SCHUSS.kugel || teile.sorte === SCHUSS.himmel;
      const t = frei ? null : naechster(turmVon.get(teile.id), x / CELL, y / CELL), r = t && this.regung.get(t.id);
      if (r && rakete) r.rakete = now;
      f = { turm: t?.id ?? 0, mx: r ? (rakete ? -Math.sign(r.mx || 1) * CELL * 0.72 : r.mx) : 0, my: r ? (rakete ? -CELL * 1.25 : r.my + HOEHE) : 0, x: t ? t.x * CELL : x, y: t ? t.y * CELL : y, w: rakete ? -Math.PI / 2 : a, gesehen: 0, rakete };
      this.flug.set(id, f);
    }
    if (s.bahn) { this.rakete(c, s, f, x, y, z); f.gesehen = this.bild; return true; }
    f.gesehen = this.bild;
    if (f.turm) {
      const q = Math.min(1, Math.hypot(x - f.x, y - f.y) / (UEBERGANG * CELL)), u = 1 - q * q * (3 - 2 * q);
      x += f.mx * u; y += f.my * u;
    }
    if (z > 0.01) { c.fillStyle = "rgba(0,0,0,.2)"; ellipse(c, x, y + 2, 8 - z, 3.6 - z * 0.5); c.fill(); }
    this.male(c, s, x, y - HOEHE - z * CELL, a, now + id);
    return true;
  }

  private male(c: Ctx, s: Schuss, x: number, y: number, a: number, now: number): void {
    c.save();
    c.translate(x, y); c.rotate(a);
    if (s.spur) {
      const { farbe, l, b, o } = s.spur;
      const g = c.createLinearGradient(-l, 0, 0, 0);
      g.addColorStop(0, farbe + "00"); g.addColorStop(1, farbe);
      c.globalAlpha = o ?? 0.75; c.fillStyle = g;
      c.beginPath(); c.moveTo(-l, 0); c.lineTo(0, -b / 2); c.lineTo(0, b / 2); c.closePath(); c.fill();
      c.globalAlpha = 1;
    }
    if (s.feuer) flamme(c, -s.r * s.k * 0.55, s.r * s.k * 0.16);
    const b = schussbild(s);
    if (s.dreh) c.rotate(now * s.dreh);
    if (b) { const h = s.r * s.k; c.drawImage(b.cv, -h, -h, h * 2, h * 2); }
    c.restore();
  }

  /** Rakete: steigt vom Deck, kippt in die Flugbahn und zieht Feuer und Rauch hinter sich her. */
  private rakete(c: Ctx, s: Schuss, f: Flug, x: number, y: number, z: number): void {
    const px = f.x, py = f.y;
    const q = Math.min(1, Math.max(0, z) / 1.2), dy = y - HOEHE - z * CELL * 1.35;
    // Anfang am Deck, danach die Wurfbahn
    const weg = Math.min(1, Math.hypot(x - px, y - py) / (UEBERGANG * CELL)), u = f.gesehen ? 1 - weg * weg * (3 - 2 * weg) : 1;
    const nx = x + f.mx * u, ny = dy + (f.my + HOEHE) * u * 0.8 * (1 - q * 0.5);
    const lx = f.gesehen ? this.letzteX.get(f) ?? nx : nx, ly = f.gesehen ? this.letzteY.get(f) ?? ny + 4 : ny + 4;
    if (Math.hypot(nx - lx, ny - ly) > 0.4) { const w = Math.atan2(ny - ly, nx - lx); let d = w - f.w; d = Math.atan2(Math.sin(d), Math.cos(d)); f.w += d * 0.35; }
    this.letzteX.set(f, nx); this.letzteY.set(f, ny);
    c.fillStyle = "rgba(0,0,0,.2)"; ellipse(c, x, y + 2, 9, 4); c.fill();
    c.save();
    c.translate(nx, ny); c.rotate(f.w);
    const hinten = -s.r * s.k * 0.72;
    flamme(c, hinten, 6);
    const b = schussbild(s);
    if (b) { const h = s.r * s.k; c.drawImage(b.cv, -h, -h, h * 2, h * 2); }
    c.restore();
    if (this.rauch && this.bild % 2 === 0) this.rauch(nx + Math.cos(f.w) * hinten, ny + Math.sin(f.w) * hinten);
  }
  private letzteX = new WeakMap<Flug, number>();
  private letzteY = new WeakMap<Flug, number>();
  /** Rauchwölkchen einer Rakete (setzt der Renderer). */
  rauch: ((x: number, y: number) => void) | null = null;

  /** Nach allen Geschossen: Verschwundene vergessen. */
  fertigMitGeschossen(): void { for (const [id, f] of this.flug) if (f.gesehen !== this.bild) this.flug.delete(id); }

  // ---------- Nagelhaufen ----------

  haufen(c: Ctx, snap: Snapshot, o: number, now: number): void {
    const id = snap.zn[o], art = snap.zn[o + 1] - ZK.haufen, x = snap.zn[o + 2] * CELL, y = snap.zn[o + 3] * CELL, rest = snap.zn[o + 5];
    let da = this.zonenDa.get(id);
    if (da === undefined) { da = now; this.zonenDa.set(id, now); }
    const w = this.wuerfe.get(id), s = haufenbild(art, Math.max(0, Math.min(HAUFEN_VOLL, Math.ceil(rest * (HAUFEN_VOLL + 1)) - 1))), b = schussbild(s);
    if (!b) return;
    const h = s.r * s.k, sturm = !w && now - da < 0.24;
    if (w && now - w.t0 < WURF) {
      // Bogen aus der Öffnung der Fabrik auf den Weg
      const q = Math.max(0, (now - w.t0) / WURF), hoch = CELL * 1.05 * (1 - q) + Math.sin(q * Math.PI) * CELL * 1.1, k = 0.45 + q * 0.55;
      const px = w.x + (x - w.x) * q, py = w.y + (y - w.y) * q;
      c.fillStyle = "rgba(0,0,0,.18)"; ellipse(c, px, py + 4, 8, 4); c.fill();
      c.save(); c.translate(px, py - hoch); c.rotate((1 - q) * 5 * (x < w.x ? -1 : 1)); c.scale(k, k); c.drawImage(b.cv, -h, -h, h * 2, h * 2); c.restore();
      return;
    }
    const alter = now - (w ? w.t0 + WURF : da + (sturm ? 0 : 0.24)), feder = alter >= 0 && alter < 0.22 ? Math.sin((alter / 0.22) * Math.PI) * 0.18 : 0, fall = sturm ? 1 - (now - da) / 0.24 : 0;
    c.save();
    c.translate(x, y - fall * fall * CELL * 1.6); c.scale(1 + feder, 1 - feder);
    if (fall) c.globalAlpha = 1 - fall * 0.7;
    c.drawImage(b.cv, -h, -h, h * 2, h * 2);
    c.restore();
  }
  fertigMitZonen(snap: Snapshot): void {
    if (this.bild % 90) return;
    const da = new Set<number>();
    for (let i = 0; i < snap.znN; i++) da.add(snap.zn[i * ZN_STRIDE]);
    for (const m of [this.zonenDa, this.wuerfe]) for (const id of m.keys()) if (!da.has(id)) m.delete(id);
  }
  static istHaufen(art: number): boolean { return art >= ZK.haufen && art < ZK.haufen + HAUFEN.length; }

  // ---------- Schwarzes Loch ----------

  loch(c: Ctx, now: number): void {
    for (let i = this.loecher.length - 1; i >= 0; i--) {
      const l = this.loecher[i], q = (now - l.t0) / l.dauer;
      if (q >= 1) { this.loecher.splice(i, 1); continue; }
      const auf = Math.min(1, q * 12) * Math.min(1, (1 - q) * 8), r = CELL * 1.15 * auf;
      c.save();
      c.translate(l.x, l.y - CELL * 0.3); c.scale(1, 0.62);
      const g = c.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.5);
      g.addColorStop(0, "rgba(12,4,28,.98)"); g.addColorStop(0.5, "rgba(76,24,140,.85)"); g.addColorStop(0.75, "rgba(190,90,255,.5)"); g.addColorStop(1, "rgba(190,90,255,0)");
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.5, 0, 7); c.fill();
      c.lineCap = "round";
      for (let k = 0; k < 7; k++) {
        const a = -now * 3.4 + (k / 7) * Math.PI * 2;
        c.strokeStyle = k % 2 ? "rgba(236,190,255,.8)" : "rgba(150,80,230,.9)"; c.lineWidth = 4;
        c.beginPath(); c.arc(0, 0, r * (0.55 + (k % 3) * 0.2), a, a + 0.9); c.stroke();
      }
      c.restore();
    }
  }
}

/** Triebwerksfeuer nach links, flackernd. */
function flamme(c: Ctx, x: number, b: number): void {
  const l = b * (3.3 + Math.random() * 2);
  for (const [farbe, k] of [["#FF6A2B", 1], ["#FFD23C", 0.62], ["#FFFFFF", 0.3]] as const) { c.fillStyle = farbe; c.beginPath(); c.moveTo(x, -b * k); c.quadraticCurveTo(x - l * k * 0.6, -b * k * 0.83, x - l * k, 0); c.quadraticCurveTo(x - l * k * 0.6, b * k * 0.83, x, b * k); c.closePath(); c.fill(); }
}

function naechster(liste: TowerView[] | undefined, x: number, y: number): TowerView | null {
  let best: TowerView | null = null, d = 1e9;
  if (liste) for (const t of liste) { const q = (t.x - x) ** 2 + (t.y - y) ** 2; if (q < d) { d = q; best = t; } }
  return d < 36 ? best : null;
}

/** Mündungsfeuer: `q` klingt von 1 auf 0 ab, `g` ist die Größe. */
function malBlitz(c: Ctx, m: Muendung, x: number, y: number, q: number, g: number, nr: number): void {
  const r = 9 * g * (m.k ?? 1) * (0.7 + (1 - q) * 0.6), farbe = m.farbe ?? "#FFD75A";
  c.save();
  c.translate(x, y); c.globalAlpha *= Math.min(1, q * 1.6);
  const schein = (f: string, k: number) => { const v = c.createRadialGradient(0, 0, 0, 0, 0, r * k); v.addColorStop(0, "#FFFFFF"); v.addColorStop(0.35, f); v.addColorStop(1, f.length === 7 ? f + "00" : "rgba(255,255,255,0)"); c.fillStyle = v; c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.fill(); };
  switch (m.blitz) {
    case "feuer":
      schein("#FF9A2A", 1.5);
      c.fillStyle = "#FFE27A"; c.beginPath();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + nr, w = i % 2 ? r * 0.45 : r * (0.95 + ((i * 7 + nr) % 3) * 0.18); c.lineTo(Math.cos(a) * w, Math.sin(a) * w); }
      c.closePath(); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r * 0.38, 0, 7); c.fill();
      break;
    case "plasma": case "strahl":
      schein(farbe, m.blitz === "strahl" ? 1.7 : 1.35);
      c.strokeStyle = farbe; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, r * (1.5 - q * 0.6), 0, 7); c.stroke();
      break;
    case "funken":
      schein(farbe, 1);
      c.strokeStyle = farbe; c.lineWidth = 2.4; c.lineCap = "round";
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42 + Math.sin(nr * 3 + i) * 0.2, w = r * (1.7 - q * 0.8); c.beginPath(); c.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * w, Math.sin(a) * w); c.stroke(); }
      break;
    case "blasen":
      c.fillStyle = "rgba(255,255,255,.92)"; c.strokeStyle = "rgba(70,150,190,.8)"; c.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + nr, w = r * (1.25 - q * 0.7); c.beginPath(); c.arc(Math.cos(a) * w, Math.sin(a) * w * 0.8, r * (0.24 + (i % 3) * 0.08), 0, 7); c.fill(); c.stroke(); }
      break;
    default: // Staub
      c.fillStyle = "rgba(255,255,255,.85)";
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + nr * 0.7, w = r * (1.35 - q * 0.8); c.beginPath(); c.arc(Math.cos(a) * w, Math.sin(a) * w * 0.7, r * 0.4 * (0.5 + q * 0.5), 0, 7); c.fill(); }
  }
  c.restore();
}
/** Türme nach Art, für die Zuordnung der Geschosse. */
export function nachArt(tuerme: readonly TowerView[], aus: Map<string, TowerView[]>): Map<string, TowerView[]> {
  for (const l of aus.values()) l.length = 0;
  for (const t of tuerme) { const l = aus.get(t.typ); if (l) l.push(t); else aus.set(t.typ, [t]); }
  return aus;
}

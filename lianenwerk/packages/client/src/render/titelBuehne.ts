// Lebendige Bühne des Titelbilds auf einem Canvas: Die Affen zielen und schießen auf Ballons, die durch den Himmel steigen, der
// Doppeldecker und das Luftschiff fliegen, das Zahnrad im Schriftzug dreht sich, und jeder Ballon platzt, wenn man ihn antippt.
import type { Content } from "@sim/content";
import { audio } from "../audio";
import { LICHT, grossfigur, maleFigur, muendungsort, stelle, type Fertig } from "../kunst/feldfigur";
import type { Takt } from "../kunst/figuren/bau";
import { schuss, type Schuss } from "../kunst/figuren/schuesse";
import { flieger, schraube } from "../kunst/flieger";
import { schussbild } from "../kunst/schussbild";
import { bildAdresse } from "../kunst/stil";
import { PROPELLER, SCHIFF, titelSchiff } from "../kunst/titel/schiff";
import type { Lage, Platz } from "../screens/titelLage";
import { malBlitz } from "./blitz";
import { titelBallon, type Ballonbild } from "./titelBallon";
import { LOGO, malRad, malSchriftzug } from "./titelLogo";

type C = CanvasRenderingContext2D;
interface Akteur { p: Platz; f: Fertig | null; schuss: Schuss | null; fein: number; alter: number; nr: number; ziel: number; soll: number; feuer: number; opfer: Steiger | null; hopp: number; ph: number }
interface Steiger { x: number; y: number; b: number; v: number; ph: number; bild: Ballonbild; tot: boolean; gemeint: boolean }
interface Vorn { x: number; y: number; b: number; bild: Ballonbild | null; art: () => Ballonbild | null; ph: number; dx: number; dy: number; vx: number; vy: number; neu: number; weg: boolean; seite: number }
interface Flug { x: number; y: number; ziel: Steiger | null; wx: number; wy: number; s: Schuss; k: number; dreh: number; alter: number }
interface Fetzen { x: number; y: number; vx: number; vy: number; r: number; vr: number; g: number; t: number; farbe: string }
interface Knall { x: number; y: number; r: number; t: number }

const STEIGER = ["rot", "blau", "gruen", "gelb", "pink", "lila", "weiss", "zebra", "regenbogen", "keramik", "schwarz"];
const klemm = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const feder = (x: number) => { const q = klemm(x) - 1; return 1 + 2.6 * q * q * q + 1.6 * q * q; };
const sanft = (x: number) => { const q = 1 - klemm(x); return 1 - q * q * q; };
const bildVon = (name: string, svg: () => string) => { const i = new Image(); i.src = bildAdresse(name, svg); return i; };
/** Größe eines Spielpunkts in Zeichen-Einheiten einer Figur (Geschosse sind in Spielpunkten gezeichnet). */
const SPIELPUNKT = 3.4;

export class TitelBuehne {
  readonly cv = document.createElement("canvas");
  private c = this.cv.getContext("2d")!;
  private lage: Lage | null = null;
  private dpr = 1;
  private akteure = new Map<string, Akteur>();
  private reihe: Akteur[] = [];
  private steiger: Steiger[] = [];
  private vorn: Vorn[] = [];
  private fluege: Flug[] = [];
  private fetzen: Fetzen[] = [];
  private knalle: Knall[] = [];
  private luft: Ballonbild[] = [];
  private logo = document.createElement("canvas");
  private rad = document.createElement("canvas");
  private glanz = document.createElement("canvas");
  private logoPx = 0;
  private vorlagen = { schiff: bildVon("titel:schiff", titelSchiff), flieger: bildVon("titel:flieger", flieger), schraube: bildVon("titel:schraube", schraube) };
  /** Fertig gemalte Fassungen davon: SVG-Bilder rechnet Safari sonst bei jedem Bild neu. */
  private bilder = { schiff: document.createElement("canvas"), flieger: document.createElement("canvas"), schraube: document.createElement("canvas") };
  private lauf = 0;
  private zuletzt = 0;
  private t = 0;
  private an = -1;
  private aus = -1;
  private naechster = 1.3;
  /** Sparstufe: 0 voll, 1 weniger Bildpunkte, 2 dazu halbe Bildrate. */
  private spar = 0;
  private mess = { n: 0, s: 0 };
  private takt = 0;

  constructor(private content: Content, private ruhig: boolean) {
    this.cv.className = "sb-feld"; this.cv.setAttribute("aria-hidden", "true");
  }

  /** Lädt den `i`-ten von `n` Teilen der Figuren (für die Ladeschritte). */
  async vorab(i: number, n: number): Promise<void> {
    const alle = [...this.akteure.values()], je = Math.ceil(alle.length / n);
    if (!i) await Promise.all(Object.values(this.vorlagen).map((b) => b.decode().catch(() => undefined)));
    this.zeichneVorrat(i, n);
    for (const a of alle.slice(i * je, (i + 1) * je)) if (this.aus < 9) await this.lade(a);
    if (this.ruhig && this.an >= 0) this.male();
  }
  private async lade(a: Akteur): Promise<void> {
    const fein = this.feinheit(a.p);
    if (a.f && fein <= a.fein * 1.15) return;
    a.fein = fein;
    try { a.f = await grossfigur(a.p.id, a.p.st, fein); } catch { /* bleibt weg, das Titelbild steht trotzdem */ }
    if (a.schuss) schussbild(a.schuss);
  }
  private feinheit(p: Platz): number { return Math.max(0.4, Math.min(1.7, p.m * (this.lage?.e ?? 1) * this.dpr * 1.04)); }

  /** Neue Bildschirmgröße. */
  setze(lage: Lage, dpr: number): void {
    this.lage = lage; this.dpr = dpr;
    this.groesse();
    const reihe: Akteur[] = [];
    for (const p of lage.figuren) {
      const key = p.id + p.st.A + p.st.B + p.st.C; let a = this.akteure.get(key);
      if (!a) this.akteure.set(key, (a = { p, f: null, schuss: schuss(p.id, p.st, 0), fein: 0, alter: 9, nr: 0, ziel: -8, soll: -8, feuer: -1, opfer: null, hopp: 9, ph: (reihe.length * 2.39) % 6.28 }));
      a.p = p; reihe.push(a);
    }
    const schon = this.reihe.length > 0; this.reihe = reihe;
    // Nach dem Drehen des Geräts: größere Figuren nach und nach nachladen
    if (schon) void (async () => { for (const a of reihe) await this.lade(a); if (this.ruhig) this.male(); })();
    this.luft = [];
    this.vorn = lage.ballons.map((b, i) => ({ x: b.x, y: b.y, b: b.b, bild: null, art: () => titelBallon(this.content, b.art, b.b * dpr, b.weich, b.mods), ph: i * 1.7, dx: 0, dy: 0, vx: 0, vy: 0, neu: -9, weg: false, seite: b.seite }));
    // Beim Öffnen zeichnen die Ladeschritte den Vorrat (`vorab`), damit nichts lange am Stück rechnet
    if (this.an >= 0) { this.zeichneVorrat(0, 1); if (this.ruhig) this.male(); }
  }
  /** Zeichnet den `i`-ten von `n` Teilen: Schriftzug, kleine und vordere Ballons. */
  private zeichneVorrat(i: number, n: number): void {
    const l = this.lage; if (!l || this.aus >= 9) return;
    if (!i) {
      const px = 0.07 * Math.min(l.b, l.h) * this.dpr, breit = Math.round(l.logo[2] * l.e * this.dpr);
      const stempel = (cv: HTMLCanvasElement, im: HTMLImageElement, w: number, h: number) => { if (!im.complete || !im.naturalWidth) return; cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height); };
      const sk = (l.schiff[2] * l.e * this.dpr) / SCHIFF.b, fk = (l.flug[1] * l.e * this.dpr) / 466, { schiff, flieger: f, schraube: r } = this.vorlagen;
      stempel(this.bilder.schiff, schiff, SCHIFF.b * sk, SCHIFF.h * sk); stempel(this.bilder.flieger, f, 466 * fk, 356 * fk); stempel(this.bilder.schraube, r, 52 * fk, 302 * fk);
      this.luft = STEIGER.map((id) => titelBallon(this.content, id, px, 0)).filter((x): x is Ballonbild => !!x);
      this.steiger = []; for (let k = 0; k < 12; k++) this.steige(((k * 0.618) % 1) * 1.05);
      if (breit !== this.logoPx) { this.logoPx = breit; malSchriftzug(this.logo, breit / LOGO.b); malRad(this.rad, breit / LOGO.b); }
    }
    this.vorn.forEach((v, k) => { if (k % n === i) v.bild ??= v.art(); });
  }
  private groesse(): void {
    const l = this.lage; if (!l) return;
    // Höchstens gut vier Millionen Bildpunkte, damit große Tablets flüssig bleiben
    const d = Math.min(this.dpr, Math.sqrt(4.4e6 / (l.b * l.h))) * (this.spar ? 0.62 : 1), w = Math.round(l.b * d), h = Math.round(l.h * d);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
  }

  /** Alles springt aus der Mitte auf. */
  zeige(): void {
    // Wer den Vorspann abkürzt, bekommt den Rest sofort gezeichnet
    if (!this.luft.length) this.zeichneVorrat(0, 1); else this.vorn.forEach((v) => { v.bild ??= v.art(); });
    this.an = this.t = 0; this.zuletzt = 0;
    if (this.ruhig) { this.an = 9; this.t = 9; this.male(); return; }
    cancelAnimationFrame(this.lauf); this.lauf = requestAnimationFrame(this.bild);
  }
  /** START gedrückt: alles schrumpft in die Mitte, die Ballons fliegen hinaus. */
  zu(): void { this.aus = 0; if (this.ruhig) cancelAnimationFrame(this.lauf); }
  dispose(): void { cancelAnimationFrame(this.lauf); this.aus = 9; this.akteure.clear(); this.reihe = []; this.vorn = []; this.steiger = []; for (const cv of [this.cv, this.logo, this.rad, this.glanz, ...Object.values(this.bilder)]) cv.width = cv.height = 0; }

  private bild = (jetzt: number): void => {
    if (this.aus > 0.6) return;
    this.lauf = requestAnimationFrame(this.bild);
    if (this.spar > 1 && ++this.takt % 2) return;
    const roh = this.zuletzt ? (jetzt - this.zuletzt) / 1000 : 0.016, dt = Math.min(0.08, roh); this.zuletzt = jetzt;
    this.t += dt; this.an += Math.min(0.4, roh); if (this.aus >= 0) this.aus += roh;
    const vorher = performance.now();
    this.rechne(dt); this.male();
    // Kommt das Gerät nicht mit, wird erst das Bild gröber, dann die Bildrate halbiert
    if (this.an > 1.2 && roh < 0.4) { const m = this.mess; m.n++; m.s += Math.max(roh * 1000 / (this.spar > 1 ? 2 : 1), performance.now() - vorher); if (m.n >= 40) { if (m.s / m.n > 25 && this.spar < 2) { this.spar++; this.groesse(); } m.n = m.s = 0; } }
  };

  // ---------- Bewegung ----------

  /** Ein kleiner Ballon steigt auf; `hoehe` 0 unten … 1 oben. Die Mitte mit START und Unterzeile bleibt frei. */
  private steige(hoehe = -0.08): void {
    const l = this.lage!, bv = Math.min(l.b, l.h) / 100, b = (5.2 + Math.random() * 3.6) * bv, frei = Math.max(l.knopf.b * 0.72, l.logo[2] * l.e * 0.42), links = Math.random() < 0.5, raum = l.b / 2 - frei;
    const x = links ? Math.random() * raum : l.b - Math.random() * raum;
    this.steiger.push({ x, y: l.h * (1 - hoehe), b, v: (0.055 + Math.random() * 0.05) * l.h, ph: Math.random() * 6, bild: this.luft[Math.floor(Math.random() * this.luft.length)], tot: false, gemeint: false });
  }

  private rechne(dt: number): void {
    const l = this.lage!, t = this.t;
    for (const s of this.steiger) { s.y -= s.v * dt; if (s.y < -s.b) s.tot = true; }
    if (this.steiger.some((s) => s.tot)) this.steiger = this.steiger.filter((s) => !s.tot);
    while (this.steiger.length < 12) this.steige(-0.08 - Math.random() * 0.25);
    // Regie: alle paar Augenblicke nimmt ein Affe einen Ballon aufs Korn
    if (this.an > this.naechster && this.aus < 0) {
      this.naechster = this.an + 0.24 + Math.random() * 0.42;
      const frei = this.reihe.filter((a) => a.f && a.feuer < 0 && a.alter > 0.9), a = frei[Math.floor(Math.random() * frei.length)];
      if (a) this.ziele(a);
    }
    for (const a of this.reihe) {
      a.alter += dt; a.hopp += dt;
      if (a.opfer?.tot) a.opfer = null;
      if (a.opfer) a.soll = this.winkel(a, a.opfer.x, a.opfer.y); else if (a.feuer < 0) a.soll = -10 + Math.sin(t * 0.7 + a.ph) * 14;
      a.ziel += (a.soll - a.ziel) * Math.min(1, dt * 9);
      if (a.feuer >= 0 && t >= a.feuer) this.schiesse(a);
    }
    for (const f of this.fluege) {
      f.alter += dt; const tempo = 1500 * l.e * dt;
      if (f.ziel && !f.ziel.tot) { const dx = f.ziel.x - f.x, dy = f.ziel.y - f.y, d = Math.hypot(dx, dy) || 1; f.wx = dx / d; f.wy = dy / d; if (d < tempo + f.ziel.b * 0.4) { f.ziel.tot = true; this.platze(f.ziel.x, f.ziel.y, f.ziel.b, f.ziel.bild.farbe); f.alter = 9; } }
      f.x += f.wx * tempo; f.y += f.wy * tempo;
    }
    this.fluege = this.fluege.filter((f) => f.alter < 1.4 && f.x > -80 && f.x < l.b + 80 && f.y > -80);
    for (const v of this.vorn) {
      v.vx += (-v.dx * 26 - v.vx * 3.4) * dt; v.vy += (-v.dy * 26 - v.vy * 3.4) * dt; v.dx += v.vx * dt; v.dy += v.vy * dt;
      if (v.weg && t - v.neu > 0.35) { v.weg = false; const gleich = this.vorn.filter((o) => o !== v && Math.abs(o.b - v.b) < v.b * 0.45 && o.bild); if (gleich.length) { const o = gleich[Math.floor(Math.random() * gleich.length)]; [v.bild, o.weg] = [o.bild, o.weg]; } v.neu = t; }
    }
    for (const f of this.fetzen) { f.t += dt; f.vy += 900 * l.e * dt; f.vx *= 1 - 1.6 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.r += f.vr * dt; }
    if (this.fetzen.length) this.fetzen = this.fetzen.filter((f) => f.t < 0.75);
    for (const k of this.knalle) k.t += dt;
    if (this.knalle.length) this.knalle = this.knalle.filter((k) => k.t < 0.26);
  }

  private ort(a: Akteur): [number, number] { const l = this.lage!; return [l.ox + a.p.x * l.e, l.oy + a.p.y * l.e]; }
  /** Winkel zum Punkt, schon auf „Blick nach rechts“ gespiegelt. */
  private winkel(a: Akteur, x: number, y: number): number {
    const [ax, ay] = this.ort(a), dx = (x - ax) * (a.p.links ? -1 : 1), dy = y - (ay + 60 * a.p.m * this.lage!.e);
    return klemm((Math.atan2(dy, Math.max(20, dx)) * 180) / Math.PI, -72, 50);
  }
  private ziele(a: Akteur): void {
    const s = a.p.links ? -1 : 1, [ax, ay] = this.ort(a), l = this.lage!;
    if (!a.schuss || !a.f?.figur.muendung?.length) { if (a.hopp > 2) a.hopp = 0; return; }
    let nah: Steiger | null = null, best = 1e9;
    for (const b of this.steiger) { const dx = (b.x - ax) * s, d = Math.hypot(dx, b.y - ay); if (b.gemeint || dx < 60 * l.e || b.y < b.b || b.y > l.h * 0.94 || Math.abs(b.y - ay) > dx * 2.4) continue; if (d < best) { best = d; nah = b; } }
    if (nah) nah.gemeint = true;
    a.opfer = nah; a.feuer = this.t + 0.3; if (!nah) a.soll = -20 - Math.random() * 25;
  }
  private schiesse(a: Akteur): void {
    a.feuer = -1; a.alter = 0; a.nr++;
    const s = a.schuss, f = a.f, l = this.lage!;
    if (!s || !f) return;
    stelle(f, this.takten(a));
    const m = f.figur.muendung![a.nr % f.figur.muendung!.length], o: [number, number] = [0, 0], k = a.p.m * l.e, r = a.p.links ? -1 : 1;
    muendungsort(f, m, o);
    const [ax, ay] = this.ort(a), x = ax + (o[0] + 5) * k * r, y = ay + (o[1] + 206) * k, w = (a.ziel * Math.PI) / 180;
    this.fluege.push({ x, y, ziel: a.opfer, wx: Math.cos(w) * r, wy: Math.sin(w), s, k: k * SPIELPUNKT, dreh: 0, alter: 0 });
    a.opfer = null;
  }
  private takten(a: Akteur): Takt { return { t: this.ruhig ? 0 : this.t + a.ph, alter: a.alter, ziel: a.ziel, takt: 0.8, nr: a.nr, wach: 1, ruhig: this.ruhig, aktiv: 0, tauch: 0 }; }

  private platze(x: number, y: number, b: number, farbe: string): void {
    this.knalle.push({ x, y, r: b * 0.95, t: 0 });
    const n = b > 90 ? 14 : 8;
    for (let i = 0; i < n; i++) { const w = (i / n) * 6.283 + Math.random() * 0.5, v = b * (2.2 + Math.random() * 2.6); this.fetzen.push({ x: x + Math.cos(w) * b * 0.25, y: y + Math.sin(w) * b * 0.25, vx: Math.cos(w) * v, vy: Math.sin(w) * v - b * 0.8, r: w, vr: (Math.random() - 0.5) * 16, g: b * (0.09 + Math.random() * 0.08), t: 0, farbe }); }
    for (const v of this.vorn) { const dx = v.x - x, dy = v.y - y, d = Math.hypot(dx, dy) || 1, k = (b * 2.4 - d) / (b * 2.4); if (k > 0 && d > 1) { v.vx += (dx / d) * k * b * 2.4; v.vy += (dy / d) * k * b * 2.4; } }
  }

  /** Antippen: Ballons platzen, Affen schießen oder hüpfen. Ergebnis: ob etwas getroffen wurde. */
  tippe(x: number, y: number): boolean {
    if (this.an < 0.5 || this.aus >= 0 || this.ruhig) return false;
    const plopp = (b: number) => audio.play(`platzen_${1 + Math.floor(Math.random() * 3)}`, { param: b > 90 ? 1 : 4 });
    for (let i = this.vorn.length - 1; i >= 0; i--) {
      const v = this.vorn[i];
      if (v.weg || this.t - v.neu < 0.5) continue;
      const [vx, vy] = this.ballonOrt(v);
      if (((x - vx) / (v.b * 0.5)) ** 2 + ((y - vy) / (v.b * 0.58)) ** 2 > 1) continue;
      v.weg = true; v.neu = this.t; this.platze(vx, vy, v.b, v.bild?.farbe ?? "#E3202B"); plopp(v.b); return true;
    }
    const s = this.steiger.find((q) => !q.tot && Math.hypot(x - this.steigerX(q), y - q.y) < Math.max(24, q.b * 0.75));
    if (s) { s.tot = true; this.platze(s.x, s.y, s.b, s.bild.farbe); plopp(s.b); return true; }
    const e = this.lage!.e, a = [...this.reihe].reverse().find((q) => { const [ax, ay] = this.ort(q); return Math.hypot(x - ax, y - ay) < 96 * q.p.m * e; });
    if (!a) return false;
    if (a.feuer < 0 && a.alter > 0.25) { a.hopp = 0; if (a.schuss) this.ziele(a); }
    return true;
  }
  private steigerX(s: Steiger): number { return s.x + Math.sin(this.t * 0.9 + s.ph) * s.b * 0.22; }
  private ballonOrt(v: Vorn): [number, number] {
    const t = this.ruhig ? 0 : this.t, auf = this.ruhig ? 1 : sanft((this.t - v.neu) / 1.25), l = this.lage!;
    return [v.x + v.dx + Math.sin(t * 0.55 + v.ph) * v.b * 0.045, v.y + v.dy + Math.sin(t * 0.85 + v.ph * 1.3) * v.b * 0.05 + (1 - auf) * (l.h - v.y + v.b)];
  }

  // ---------- Bild ----------

  private male(): void {
    const l = this.lage, c = this.c; if (!l) return;
    const d = this.cv.width / l.b, an = this.an < 0 ? 9 : this.an, zu = this.aus < 0 ? 1 : 1 - klemm(this.aus / 0.3) ** 2;
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, l.b, l.h); c.imageSmoothingQuality = "high";
    const mx = l.ox, my = l.oy - 230 * l.e;
    c.save(); c.translate(mx, my); c.scale(zu, zu); c.translate(-mx, -my);
    for (const s of this.steiger) this.ballon(c, s.bild, this.steigerX(s), s.y, s.b * sanft(an / 0.5), Math.sin(this.t * 0.9 + s.ph) * 0.12);
    this.maleFlieger(c, l, an); this.maleSchiff(c, l, an);
    this.reihe.forEach((a, i) => this.maleAkteur(c, a, l, feder((an - 0.05 - i * 0.018) / 0.42)));
    this.maleLogo(c, l, feder((an - 0.2) / 0.42));
    for (const f of this.fluege) this.maleFlug(c, f, l);
    c.restore();
    const raus = this.aus < 0 ? 0 : klemm(this.aus / 0.3);
    for (const v of this.vorn) {
      if (v.weg || !v.bild) continue;
      const [x, y] = this.ballonOrt(v), k = 1 - sanft((an - 0.08) / 0.55) + raus * raus, w = Math.atan2(y - l.h / 2, x - l.b / 2);
      this.ballon(c, v.bild, x + Math.cos(w) * k * l.b * 0.5, y + Math.sin(w) * k * l.h * 0.6, v.b, this.ruhig ? 0 : Math.sin(this.t * 0.7 + v.ph) * 0.05);
    }
    this.maleKnalle(c);
  }

  private ballon(c: C, b: Ballonbild, x: number, y: number, g: number, r: number): void {
    c.save(); c.translate(x, y); c.rotate(r); c.drawImage(b.cv, -b.mx * g, -b.my * g, b.w * g, b.h * g); c.restore();
  }

  private maleAkteur(c: C, a: Akteur, l: Lage, q: number): void {
    if (!a.f || q <= 0.01) return;
    const { p } = a, k = p.m * l.e, t = this.ruhig ? 0 : this.t, h = a.hopp < 0.5 ? Math.sin((a.hopp / 0.5) * Math.PI) : 0, my = -230;
    const x = l.ox + p.x * q * l.e, y = l.oy + (my + (p.y - my) * q) * l.e + (p.schwebt ? Math.sin(t * 1.4 + a.ph) * 13 * l.e : Math.sin(t * 1.9 + a.ph) * 3.4 * l.e) - h * 34 * l.e;
    c.save(); c.translate(x, y); c.rotate(p.schwebt ? Math.sin(t * 1.1 + a.ph) * 0.05 : Math.sin(t * 1.3 + a.ph) * 0.022);
    c.scale(q * (p.links ? -1 : 1), q * (1 + h * 0.05));
    // Gesichtsmitte (150 / 120) auf den Platz schieben; maleFigur rechnet vom Fußpunkt (155 / 326)
    c.translate(5 * k, 206 * k);
    stelle(a.f, this.takten(a)); maleFigur(c, a.f, k, false);
    const m = a.f.figur.muendung?.[a.nr % a.f.figur.muendung.length];
    if (m?.blitz && a.alter < 0.13) { const o: [number, number] = [0, 0]; muendungsort(a.f, m, o); malBlitz(c, m, o[0] * k, o[1] * k, 1 - a.alter / 0.13, k * 3.4, a.nr); }
    c.restore();
  }

  private maleFlug(c: C, f: Flug, l: Lage): void {
    const b = schussbild(f.s), w = Math.atan2(f.wy, f.wx), g = f.s.r * 2 * f.s.k * f.k;
    if (f.s.spur) { const n = Math.min(f.s.spur.l * f.k * 1.6, f.alter * 1500 * l.e), v = c.createLinearGradient(f.x, f.y, f.x - f.wx * n, f.y - f.wy * n); v.addColorStop(0, f.s.spur.farbe); v.addColorStop(1, "rgba(255,255,255,0)"); c.strokeStyle = v; c.globalAlpha = f.s.spur.o ?? 0.8; c.lineWidth = Math.max(2, f.s.spur.b * f.k); c.lineCap = "round"; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - f.wx * n, f.y - f.wy * n); c.stroke(); c.globalAlpha = 1; }
    if (!b) return;
    c.save(); c.translate(f.x, f.y); c.rotate(f.s.dreh ? f.alter * f.s.dreh * 1.2 : w); if (!f.s.dreh && f.wx < 0) c.scale(1, -1); c.drawImage(b.cv, -g / 2, -g / 2, g, g); c.restore();
  }

  private maleLogo(c: C, l: Lage, q: number): void {
    if (q <= 0.01 || !this.logo.width) return;
    const [x, y, b] = l.logo, w = b * l.e, k = w / LOGO.b, h = LOGO.h * k, t = this.ruhig ? 0 : this.t, atem = 1 + Math.sin(t * 1.6) * 0.006;
    c.save(); c.translate(l.ox + x * l.e, l.oy + y * l.e - h / 2); c.scale(q * atem, q * atem);
    c.save(); c.translate((LOGO.rad[0] - LOGO.b / 2) * k, (LOGO.rad[1] - LOGO.h / 2) * k); c.rotate(t * 0.55); const r = (LOGO.rad[2] + 26) * k; c.drawImage(this.rad, -r, -r, r * 2, r * 2); c.restore();
    c.drawImage(this.logo, -w / 2, -h / 2, w, h);
    // Alle fünf Sekunden huscht ein Lichtstreif über die Buchstaben
    const s = ((t + 3.4) % 5) / 0.9;
    if (t && s < 1) {
      const g = this.glanz, gw = Math.round(this.logo.width / 2), gh = Math.round(this.logo.height / 2); if (g.width !== gw || g.height !== gh) { g.width = gw; g.height = gh; }
      const q2 = g.getContext("2d")!; q2.globalCompositeOperation = "source-over"; q2.clearRect(0, 0, gw, gh); q2.drawImage(this.logo, 0, 0, gw, gh); q2.globalCompositeOperation = "source-in";
      const m = -gw * 0.3 + s * gw * 1.6, v = q2.createLinearGradient(m - gw * 0.13, 0, m + gw * 0.13, gw * 0.07); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(0.5, "rgba(255,255,255,.75)"); v.addColorStop(1, "rgba(255,255,255,0)"); q2.fillStyle = v; q2.fillRect(0, 0, gw, gh);
      c.drawImage(g, -w / 2, -h / 2, w, h);
    }
    c.restore();
  }

  private maleSchiff(c: C, l: Lage, an: number): void {
    const [x, y, b] = l.schiff, w = b * l.e, k = w / SCHIFF.b, t = this.ruhig ? 0 : this.t, h = SCHIFF.h * k, q = 1 - sanft((an - 0.15) / 0.7);
    c.save(); c.translate(l.ox + x * l.e, l.oy + y * l.e + h * 0.41 + Math.sin(t * 0.9) * 9 * l.e - q * h * 1.2); c.rotate(Math.sin(t * 0.6) * 0.025);
    c.drawImage(this.bilder.schiff, -w / 2, -h * 0.41, w, h);
    for (const [px, py, r] of PROPELLER) {
      c.save(); c.translate((px - SCHIFF.b / 2) * k, py * k - h * 0.41); c.fillStyle = "rgba(240,246,250,.34)"; c.beginPath(); c.arc(0, 0, r * k, 0, 7); c.fill(); c.rotate(t * 17 * (px < 380 ? 1 : -1) + 0.5);
      for (let i = 0; i < 3; i++) { c.rotate(2.0944); c.beginPath(); c.ellipse(0, -r * k * 0.54, r * k * 0.17, r * k * 0.46, 0.12, 0, 7); c.fillStyle = "#E9EDF2"; c.fill(); c.lineWidth = Math.max(1, 5 * k); c.strokeStyle = "#3A0A0C"; c.stroke(); }
      c.beginPath(); c.arc(0, 0, r * k * 0.2, 0, 7); c.fillStyle = "#FFC531"; c.fill(); c.stroke(); c.restore();
    }
    c.restore();
  }

  /** Der Doppeldecker zieht hinter den Affen seine Bahnen: hin nach rechts, etwas höher und kleiner zurück. */
  private maleFlieger(c: C, l: Lage, an: number): void {
    const t = this.ruhig ? 1.5 : this.t, hin = 9, p = ((t + 1.6) % (hin * 2)) / hin, zurueck = p > 1, q = zurueck ? 2 - p : p, [y, b] = l.flug, w = b * l.e * (zurueck ? 0.8 : 1), k = w / 466;
    c.save(); c.globalAlpha = klemm(an / 0.4);
    c.translate(-w + q * (l.b + 2 * w), Math.max(w * 0.42, l.oy + (y - (zurueck ? 40 : 0)) * l.e) + Math.sin(t * 1.7) * 14 * l.e); c.rotate(Math.cos(t * 1.7) * 0.07 * (zurueck ? -1 : 1)); if (zurueck) c.scale(-1, 1);
    c.drawImage(this.bilder.flieger, -233 * k, -178 * k, w, 356 * k);
    c.translate((442 + 8 - 233) * k, (198 + 8 - 178) * k); const s = Math.cos(t * 31); c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.ellipse(0, 0, 12 * k, 140 * k, 0, 0, 7); c.fill(); c.scale(1, s); c.drawImage(this.bilder.schraube, -26 * k, -151 * k, 52 * k, 302 * k);
    c.restore();
  }

  private maleKnalle(c: C): void {
    for (const f of this.fetzen) { c.save(); c.globalAlpha = klemm((0.75 - f.t) / 0.3); c.translate(f.x, f.y); c.rotate(f.r); c.fillStyle = f.farbe; c.strokeStyle = "rgba(30,10,20,.7)"; c.lineWidth = Math.max(1, f.g * 0.16); c.beginPath(); c.moveTo(-f.g, -f.g * 0.4); c.quadraticCurveTo(0, -f.g * 1.1, f.g, -f.g * 0.3); c.quadraticCurveTo(f.g * 0.5, f.g * 0.3, f.g * 0.7, f.g); c.quadraticCurveTo(-f.g * 0.4, f.g * 0.5, -f.g, -f.g * 0.4); c.fill(); c.stroke(); c.restore(); }
    for (const k of this.knalle) {
      const q = k.t / 0.26, r = k.r * (0.45 + q * 0.6); c.save(); c.translate(k.x, k.y); c.rotate(k.x); c.globalAlpha = 1 - q * q; c.beginPath();
      for (let i = 0; i < 18; i++) { const w = (i / 18) * 6.283, g = i % 2 ? r * 0.56 : r * (i % 4 ? 0.86 : 1.05); c.lineTo(Math.cos(w) * g, Math.sin(w) * g); }
      c.closePath(); c.fillStyle = "#fff"; c.fill(); c.lineWidth = Math.max(1.5, r * 0.06); c.strokeStyle = "#7F9FAE"; c.lineJoin = "round"; c.stroke(); c.restore();
    }
  }

  // ---------- Prüfung ----------

  /** Sichtbare Rahmen der Figuren und vorderen Ballons in Bildpunkten, für die Prüfung „START überdeckt nichts“. */
  kaesten(): { name: string; x: number; y: number; b: number; h: number }[] {
    const l = this.lage; if (!l) return [];
    const aus = this.reihe.filter((a) => a.f).map((a) => {
      const f = a.f!, k = a.p.m * l.e, [ax, ay] = this.ort(a); stelle(f, { ...this.takten(a), alter: 9, ziel: -10 }); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      f.ebenen.forEach((e, i) => { if (!e || !f.deck[i] || LICHT.has(f.figur.teile[i].id)) return; const m = f.mat, o = i * 6; for (const [ex, ey] of [[e.x, e.y], [e.x + e.b, e.y], [e.x, e.y + e.h], [e.x + e.b, e.y + e.h]]) { const x = (m[o] * ex + m[o + 2] * ey + m[o + 4] - 150) * (a.p.links ? -1 : 1), y = m[o + 1] * ex + m[o + 3] * ey + m[o + 5] - 120; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
      return { name: a.p.id, x: ax + x0 * k, y: ay + y0 * k, b: (x1 - x0) * k, h: (y1 - y0) * k };
    });
    return [...aus, ...this.vorn.map((v) => ({ name: "ballon", x: v.x - v.b / 2, y: v.y - v.b * 0.58, b: v.b, h: v.b * 1.25 }))];
  }
  /** Zustand für Prüfungen: geladene Figuren, Sparstufe, Zahl der vorderen Ballons. */
  stand(): { figuren: number; spar: number; vorn: number; geplatzt: number } { return { figuren: this.reihe.filter((a) => a.f).length, spar: this.spar, vorn: this.vorn.length, geplatzt: this.vorn.filter((v) => v.weg).length }; }
}

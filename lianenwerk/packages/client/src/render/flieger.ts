// Alles, was zu einem Turm gehört und über der Karte unterwegs ist: Flugzeuge, Hubschrauber, Trägerflugzeuge, Comanches und
// abgesetzte Affen. Dazu Start- und Landeplätze, Fallschirmkisten, Harpunen, die große Bombe und Dauerstrahlen.
import { DR_STRIDE, type Snapshot, type TowerView } from "@sim/snapshot";
import { feldfigur, maleFigur, muendungsort, stelle } from "../kunst/feldfigur";
import { BEGLEITER_MASS } from "../kunst/figuren/begleiter";
import { schuss } from "../kunst/figuren/schuesse";
import { schussbild } from "../kunst/schussbild";
import { icon } from "../ui/icons";
import { CELL, ellipse, type Ctx } from "./art";
import { malBlitz } from "./blitz";

const KONTUR = "#2C1407", KALT = "#1D2140";
/** Türme, die selbst fliegen: Am Platz bleibt nur die Landefläche. */
const FLIEGER_PLATZ: Record<string, "bahn" | "kreis"> = { T10: "bahn", T08: "kreis" };
type Platz = "bahn" | "kreis" | "halt";
/** Landefläche eines Turms, der selbst unterwegs ist; der Gelände-Sauger (T09 ab C3) lässt eine Haltebucht zurück. */
export const platzVon = (id: string, l: { C: number }): Platz | undefined => FLIEGER_PLATZ[id] ?? (id === "T09" && l.C >= 3 ? "halt" : undefined);
/** Tiere des Biestzähmers: 21–25 Fische, 31–35 Echsen, 41–45 Vögel. Wachkanonen: 8–13. */
const istFisch = (a: number): boolean => a > 20 && a < 30, istEchse = (a: number): boolean => a > 30 && a < 40, istVogel = (a: number): boolean => a > 40, istWache = (a: number): boolean => a >= 8 && a <= 13;

export interface Fluggast { turm: number; typ: string; art: number; /** Tiere: 0 lauert, 1 springt, 2 hält fest, 3 kehrt zurück. */ zustand: number; hub: number; tauch: number; lauf: number; vonX: number; vonY: number; x: number; y: number; vx: number; vy: number; roh: [number, number]; seit: number; seite: number; neig: number; alter: number; nr: number; takt: number; schuss: number; mx: number; my: number; gesehen: number; da: number }
interface Kiste { x: number; y: number; t0: number; n: number; leben: number }
interface Leine { turm: number; ziel: number; x: number; y: number; t0: number; dauer: number }
interface Bombe { x: number; y: number; t0: number; dauer: number; tsar: boolean }

/** Lande- oder Startbahn unter dem Turm. */
export function landeplatz(c: Ctx, art: Platz, R: number, l: { A: number; B: number; C: number }): void {
  const st = Math.max(l.A, l.B, l.C), rand = st >= 5 ? "#FFC531" : st >= 3 ? "#E5312B" : "#F6EFD8";
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  if (art === "kreis") {
    c.fillStyle = KALT; ellipse(c, 0, R * 0.08, R * 1.26, R * 0.66); c.fill();
    c.fillStyle = "#59627F"; ellipse(c, 0, 0, R * 1.18, R * 0.6); c.fill();
    c.strokeStyle = rand; c.lineWidth = R * 0.1; ellipse(c, 0, 0, R * 0.96, R * 0.48); c.stroke();
    c.strokeStyle = "#FFFFFF"; c.lineWidth = R * 0.15; c.beginPath();
    c.moveTo(-R * 0.3, -R * 0.24); c.lineTo(-R * 0.3, R * 0.24); c.moveTo(R * 0.3, -R * 0.24); c.lineTo(R * 0.3, R * 0.24); c.moveTo(-R * 0.3, 0); c.lineTo(R * 0.3, 0); c.stroke();
  } else if (art === "halt") {
    c.fillStyle = KALT; ellipse(c, 0, R * 0.07, R * 1.1, R * 0.56); c.fill();
    c.fillStyle = "#6B5138"; ellipse(c, 0, 0, R * 1.02, R * 0.5); c.fill();
    c.strokeStyle = rand; c.lineWidth = R * 0.09; c.setLineDash([R * 0.34, R * 0.2]); ellipse(c, 0, 0, R * 0.86, R * 0.41); c.stroke(); c.setLineDash([]);
    // Kettenspuren
    c.strokeStyle = "rgba(38,22,12,.6)"; c.lineWidth = R * 0.12; c.setLineDash([R * 0.09, R * 0.08]);
    for (const y of [-0.13, 0.13]) { c.beginPath(); c.moveTo(-R * 0.62, R * y); c.lineTo(R * 0.62, R * y); c.stroke(); }
    c.setLineDash([]);
  } else {
    const form = (g: number, dy: number) => { c.beginPath(); c.moveTo(-R * (1.42 + g), R * (0.34 + g * 0.6) + dy); c.lineTo(-R * (1.2 + g * 0.8), -R * (0.36 + g * 0.6) + dy); c.lineTo(R * (1.42 + g), -R * (0.36 + g * 0.6) + dy); c.lineTo(R * (1.2 + g * 0.8), R * (0.34 + g * 0.6) + dy); c.closePath(); };
    c.fillStyle = KALT; form(0.09, R * 0.05); c.fill();
    c.fillStyle = "#59627F"; form(0, 0); c.fill();
    c.strokeStyle = rand; c.lineWidth = R * 0.07; form(-0.1, 0); c.stroke();
    c.strokeStyle = "#FFFFFF"; c.lineWidth = R * 0.1; c.setLineDash([R * 0.3, R * 0.26]);
    c.beginPath(); c.moveTo(-R * 1.02, 0); c.lineTo(R * 1.04, 0); c.stroke(); c.setLineDash([]);
    // Windsack
    c.strokeStyle = KONTUR; c.lineWidth = R * 0.12; c.beginPath(); c.moveTo(-R * 1.12, -R * 0.2); c.lineTo(-R * 1.12, -R * 1.02); c.stroke();
    c.fillStyle = "#FF7A35"; c.lineWidth = R * 0.08; c.beginPath(); c.moveTo(-R * 1.1, -R * 1.04); c.lineTo(-R * 0.5, -R * 0.92); c.lineTo(-R * 0.52, -R * 0.74); c.lineTo(-R * 1.1, -R * 0.66); c.closePath(); c.fill(); c.stroke();
  }
  c.restore();
}

export class Flieger {
  readonly alle = new Map<string, Fluggast>();
  private kisten: Kiste[] = [];
  private leinen: Leine[] = [];
  private bomben: Bombe[] = [];
  private bild = 0;
  ruhig = false;

  onKiste(x: number, y: number, n: number, leben: number, now: number): void {
    if (n) this.kisten.push({ x: x * CELL - (leben ? 22 : 0), y: y * CELL, t0: now, n, leben: 0 });
    if (leben) this.kisten.push({ x: x * CELL + (n ? 22 : 0), y: y * CELL + 6, t0: now + (n ? 0.12 : 0), n: 0, leben });
  }
  onHarpune(turm: number, ziel: number, x: number, y: number, dauer: number, now: number): void { this.leinen.push({ turm, ziel, x: x * CELL, y: y * CELL, t0: now, dauer }); }
  onBombe(x: number, y: number, dauer: number, tsar: boolean, now: number): void { this.bomben.push({ x: x * CELL, y: y * CELL, t0: now, dauer, tsar }); }

  /** Der Begleiter eines Turmtyps, der einem Punkt (Zellen) am nächsten ist. */
  naechster(typ: string, x: number, y: number, selbst: boolean): Fluggast | null {
    let best: Fluggast | null = null, d = 9;
    for (const f of this.alle.values()) { if (f.typ !== typ || (f.art === 2) !== selbst) continue; const q = (f.x / CELL - x) ** 2 + (f.y / CELL - y) ** 2; if (q < d) { d = q; best = f; } }
    return best;
  }
  /** Bildort eines fliegenden Turms (für Auswahl und Schusslinien). */
  von(turm: number): Fluggast | null { return this.alle.get(turm + ":2:0") ?? null; }

  /** Liest die Orte aus dem Zustandsbild; dazwischen fliegt jeder mit seinem letzten Tempo weiter. */
  private lies(snap: Snapshot, tuerme: Map<number, TowerView>, now: number, dt: number): void {
    this.bild++;
    for (let i = 0; i < snap.drN; i++) {
      const o = i * DR_STRIDE, t = tuerme.get(snap.dr[o]);
      if (!t) continue;
      const roh = snap.dr[o + 4], zustand = Math.floor(roh / 100), art = roh % 100, key = `${t.id}:${art}:${art === 2 ? 0 : snap.dr[o + 5]}`, x = snap.dr[o + 1] * CELL, y = snap.dr[o + 2] * CELL, w = snap.dr[o + 3], alter = snap.dr[o + 6];
      let f = this.alle.get(key);
      if (!f) { f = { turm: t.id, typ: t.typ, art, zustand, hub: 0, tauch: istFisch(art) ? 1 : 0, lauf: 0, vonX: t.x * CELL, vonY: t.y * CELL, x, y, vx: 0, vy: 0, roh: [x, y], seit: now, seite: Math.cos(w) < 0 ? -1 : 1, neig: 0, alter: 9, nr: 0, takt: 0.6, schuss: -9, mx: 0, my: 0, gesehen: 0, da: now }; this.alle.set(key, f); }
      if (x !== f.roh[0] || y !== f.roh[1]) {
        const z = Math.max(1 / 120, now - f.seit), nx = (x - f.roh[0]) / z, ny = (y - f.roh[1]) / z, k = Math.hypot(nx, ny) > CELL * 14 ? 0 : 0.35;
        f.vx += (nx * (k ? 1 : 0) - f.vx) * (k || 1); f.vy += (ny * (k ? 1 : 0) - f.vy) * (k || 1);
        f.roh = [x, y]; f.seit = now;
      } else if (now - f.seit > 0.15) { f.vx *= 0.9; f.vy *= 0.9; }
      const vor = Math.min(0.1, now - f.seit), zx = x + f.vx * vor, zy = y + f.vy * vor, q = Math.min(1, dt * 14);
      if (Math.hypot(zx - f.x, zy - f.y) > CELL * 3) { f.x = zx; f.y = zy; } else { f.x += (zx - f.x) * q; f.y += (zy - f.y) * q; }
      // Schneller Seitenwechsel statt Umklappen; Hubschrauber schauen zum Ziel, Flugzeuge in Flugrichtung
      const soll = Math.cos(w) < -0.08 ? -1 : Math.cos(w) > 0.08 ? 1 : Math.sign(f.seite) || 1;
      f.seite += Math.max(-dt * 9, Math.min(dt * 9, soll - f.seite));
      const flugzeug = (art === 2 && t.typ === "T10") || art === 3, boden = art === 5 || istWache(art) || istEchse(art) || (art === 2 && t.typ === "T09"), vp = Math.hypot(f.vx, f.vy) / CELL;
      f.zustand = zustand;
      const weich = (von: number, zu: number, k: number) => von + (zu - von) * Math.min(1, dt * k);
      f.lauf = weich(f.lauf, istVogel(art) ? (zustand ? 1 : 0.15) : Math.min(1, vp / 2.5), 8);
      f.tauch = weich(f.tauch, istFisch(art) && !zustand ? 1 : 0, 11);
      f.hub = weich(f.hub, istFisch(art) ? [0, 0.95, 0.4, 0.8][zustand] : istVogel(art) ? [0, -0.75, -0.42, -0.1][zustand] : istEchse(art) && zustand === 1 ? 0.18 : 0, 7);
      const neig = flugzeug ? Math.sin(w) * 0.42 : istFisch(art) ? (zustand ? Math.max(-0.55, Math.min(0.55, (f.vy / CELL) * 0.06 + (zustand === 1 ? -0.3 : 0.35))) : 0) : istVogel(art) ? (zustand ? Math.max(-0.4, Math.min(0.5, (f.vy / CELL) * 0.05)) : 0) : boden ? 0 : Math.max(-0.2, Math.min(0.2, (Math.abs(f.vx) / CELL) * 0.045 * Math.sign(f.vx || 1) * (Math.sign(f.seite) || 1)));
      f.neig += (neig - f.neig) * Math.min(1, dt * 7);
      if (alter < f.alter - 0.012 || (alter < 0.02 && f.alter > 0.05)) { const ab = now - f.schuss; f.nr++; f.schuss = now; if (ab < 4) f.takt = f.takt * 0.4 + Math.max(0.05, ab) * 0.6; }
      f.alter = alter; f.gesehen = this.bild;
    }
    for (const [k, f] of this.alle) if (f.gesehen !== this.bild) { this.alle.delete(k); if (istWache(f.art)) this.weg?.(f.x, f.y); }
  }
  /** Eine Wachkanone hat ausgedient (setzt der Renderer: Rauchwolke). */
  weg: ((x: number, y: number) => void) | null = null;

  private hoch(f: Fluggast): number { return ((f.art === 2 && f.typ === "T09" ? 0 : BEGLEITER_MASS[f.art]?.hoch ?? 1) + f.hub) * CELL; }
  /** Läuft, steht oder schwimmt am Boden: wird mit Türmen und Ballons nach Tiefe sortiert. */
  private amBoden(f: Fluggast): boolean { return f.art === 5 || istWache(f.art) || istFisch(f.art) || istEchse(f.art) || (f.art === 2 && f.typ === "T09"); }
  boden(): Fluggast[] { return [...this.alle.values()].filter((f) => this.amBoden(f)); }

  /** Schatten am Boden, vor den Figuren. */
  schatten(c: Ctx, snap: Snapshot, tuerme: Map<number, TowerView>, now: number, dt: number): void {
    this.lies(snap, tuerme, now, dt);
    c.fillStyle = "rgba(16,30,12,.24)";
    for (const f of this.alle.values()) { if (f.tauch > 0.5) continue; const k = (BEGLEITER_MASS[f.art]?.k ?? 0.5) * 1.1; ellipse(c, f.x + (this.amBoden(f) ? 0 : 8), f.y + 4, 34 * k, 13 * k); c.fill(); }
  }

  /** Alle Begleiter in der Luft, über den Figuren am Boden. */
  male(c: Ctx, tuerme: Map<number, TowerView>, now: number, R0: number): void {
    for (const f of [...this.alle.values()].filter((f) => !this.amBoden(f)).sort((a, b) => a.y - b.y)) this.einen(c, f, tuerme.get(f.turm), now, R0);
  }
  /** Ein Begleiter samt Mündungsfeuer. */
  einen(c: Ctx, f: Fluggast, t: TowerView | undefined, now: number, R0: number): void {
    if (!t) return;
    const mass = f.art === 2 ? { k: f.typ === "T09" ? 1 : BEGLEITER_MASS[2].k } : BEGLEITER_MASS[f.art] ?? { k: 0.5 }, id = f.art === 2 ? f.typ : "G" + f.art, bau = feldfigur(id, t.levels);
    if (!bau) return;
    const w = f.art === 3 || (f.art === 2 && f.typ !== "T09") ? 0 : this.zielwinkel(f, snapWinkel.get(f) ?? 0), tier = f.art > 20;
    stelle(bau, { t: now + f.turm * 3 + (tier ? f.art : 0), alter: f.alter, ziel: f.typ === "T08" && f.art === 2 ? this.zielwinkel(f, snapWinkel.get(f) ?? 0) : w, takt: f.takt, nr: f.nr, wach: tier ? f.lauf : Math.max(0, Math.min(1, 1 - (f.alter - 0.9) / 0.7)), ruhig: this.ruhig, aktiv: tier && f.zustand === 2 ? 1 : 0, tauch: f.tauch });
    const wurf = istWache(f.art), q = Math.min(1, (now - f.da) / (wurf ? 0.45 : 0.35)), kommt = wurf ? 0.35 + 0.65 * q : q;
    const r = (f.art === 2 ? t.r * CELL * 1.25 : R0) * mass.k, k = (r * 4.1) / 356, h = this.hoch(f), dreh = Math.sign(f.seite || 1) * Math.max(0.34, Math.sqrt(Math.abs(f.seite)));
    let x = f.x, y = f.y;
    // Wachkanonen wirft der Pionier im Bogen an ihren Platz; beim Landen federn sie
    if (wurf && q < 1) { x = f.vonX + (f.x - f.vonX) * q; y = f.vonY + (f.y - f.vonY) * q - Math.sin(q * Math.PI) * CELL * 1.3 - (1 - q) * CELL * 0.6; }
    const feder = wurf && now - f.da > 0.45 && now - f.da < 0.7 ? Math.sin(((now - f.da - 0.45) / 0.25) * Math.PI) * 0.16 : 0;
    c.save();
    // Drehpunkt ist die Mitte der Maschine, nicht die Kufen
    const mitte = this.amBoden(f) && !istFisch(f.art) ? 0 : 118 * k, heb = istFisch(f.art) ? mitte : mitte * 0.35;
    c.translate(x, y - h - heb); c.scale(dreh * (0.4 + 0.6 * kommt) * (1 + feder), (0.4 + 0.6 * kommt) * (1 - feder)); c.rotate(f.neig + (wurf && q < 1 ? q * 6.3 : 0));
    c.translate(0, mitte);
    maleFigur(c, bau, k, true);
    const m = bau.figur.muendung;
    if (m?.length) {
      const nr = m[f.nr % m.length], ort: [number, number] = [0, 0];
      muendungsort(bau, nr, ort);
      const px = ort[0] * k, py = ort[1] * k + mitte, co = Math.cos(f.neig), si = Math.sin(f.neig);
      f.mx = dreh * (px * co - py * si); f.my = px * si + py * co - h - heb;
      if (nr.blitz && f.alter < 0.09) malBlitz(c, nr, ort[0] * k, ort[1] * k, 1 - f.alter / 0.09, k * 3.1, f.nr);
    }
    c.restore();
  }
  private zielwinkel(f: Fluggast, w: number): number { return (Math.atan2(Math.sin(w), Math.abs(Math.cos(w))) * 180) / Math.PI - (f.neig * 180) / Math.PI; }
  /** Merkt sich die Schussrichtung je Begleiter (für drehbare Waffen). */
  richte(snap: Snapshot): void {
    for (let i = 0; i < snap.drN; i++) { const o = i * DR_STRIDE, art = snap.dr[o + 4] % 100, f = this.alle.get(`${snap.dr[o]}:${art}:${art === 2 ? 0 : snap.dr[o + 5]}`); if (f) snapWinkel.set(f, snap.dr[o + 3]); }
  }

  // ---------- Kisten, Harpunen, Bombe ----------

  /** Kisten schweben am Fallschirm herab und springen auf. */
  effekte(c: Ctx, now: number, wo: (id: number) => readonly number[] | null, mund: (turm: number) => [number, number] | null): void {
    for (let i = this.kisten.length - 1; i >= 0; i--) {
      const b = this.kisten[i], q = (now - b.t0) / 1.5;
      if (q >= 1.35) { this.kisten.splice(i, 1); continue; }
      if (q < 0) continue;
      const fall = Math.min(1, q), y = b.y - (1 - fall) * CELL * 4.2 - 16, x = b.x + Math.sin(q * 7) * 12 * (1 - fall), weg = Math.max(0, (q - 1) / 0.35);
      c.save();
      c.globalAlpha = 1 - weg;
      c.fillStyle = "rgba(0,0,0,.2)"; ellipse(c, b.x, b.y + 4, 16 * (0.5 + fall * 0.5), 6 * (0.5 + fall * 0.5)); c.fill();
      c.translate(x, y); c.rotate(Math.sin(q * 7) * 0.14 * (1 - fall)); c.lineJoin = "round";
      if (fall < 1) {
        c.strokeStyle = KONTUR; c.lineWidth = 2;
        c.beginPath(); for (const v of [-22, -8, 8, 22]) { c.moveTo(v, -42); c.lineTo(v * 0.4, -12); } c.stroke();
        c.lineWidth = 3.4;
        for (const [a, e, f] of [[-26, -9, b.leben ? "#FF6A7A" : "#FFC531"], [-9, 9, "#FFFFFF"], [9, 26, b.leben ? "#FF6A7A" : "#FFC531"]] as const) { c.fillStyle = f; c.beginPath(); c.moveTo(a, -42); c.quadraticCurveTo(a * 0.9, -66, 0, -70); c.quadraticCurveTo(e * 0.9, -66, e, -42); c.quadraticCurveTo((a + e) / 2, -48, a, -42); c.closePath(); c.fill(); c.stroke(); }
      }
      const auf = 1 + weg * 0.5; c.scale(auf, auf);
      c.fillStyle = "#B5773A"; c.strokeStyle = KONTUR; c.lineWidth = 3.4; c.beginPath(); c.roundRect(-14, -13, 28, 25, 3); c.fill(); c.stroke();
      c.strokeStyle = "#7A4A22"; c.lineWidth = 2; c.beginPath(); c.moveTo(-13, -5); c.lineTo(13, -5); c.moveTo(-13, 4); c.lineTo(13, 4); c.stroke();
      const bild = kistenbild(b.leben ? "herz" : "banane");
      if (bild) c.drawImage(bild, -9, -10, 18, 18);
      c.restore();
    }
    for (let i = this.leinen.length - 1; i >= 0; i--) {
      const l = this.leinen[i], q = (now - l.t0) / l.dauer;
      if (q >= 1) { this.leinen.splice(i, 1); continue; }
      const z = wo(l.ziel);
      if (z) { l.x = z[0]; l.y = z[1]; }
      const von = mund(l.turm);
      if (!von) continue;
      const flug = Math.min(1, q / 0.25), x = von[0] + (l.x - von[0]) * flug, y = von[1] + (l.y - von[1]) * flug, a = Math.atan2(l.y - von[1], l.x - von[0]), hang = (1 - Math.min(1, Math.max(0, (q - 0.25) / 0.2))) * 22;
      c.save(); c.lineCap = "round"; c.lineJoin = "round";
      for (const [f, b] of [[KONTUR, 7], ["#D9B27A", 3.4]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(von[0], von[1]); c.quadraticCurveTo((von[0] + x) / 2, (von[1] + y) / 2 + hang, x, y); c.stroke(); }
      c.translate(x, y); c.rotate(a);
      for (const [f, b] of [[KALT, 9], ["#DCE6F6", 4.4]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.moveTo(-16, 0); c.lineTo(8, 0); c.moveTo(-4, -11); c.quadraticCurveTo(10, -10, 9, 0); c.quadraticCurveTo(10, 10, -4, 11); c.stroke(); }
      c.restore();
    }
  }
  /** Die große Bombe fällt vor allem anderen auf die Kartenmitte. */
  bombe(c: Ctx, now: number): void {
    for (let i = this.bomben.length - 1; i >= 0; i--) {
      const b = this.bomben[i], q = (now - b.t0) / b.dauer;
      if (q >= 1) { this.bomben.splice(i, 1); continue; }
      const s = schuss("T10", { A: 0, B: b.tsar ? 5 : 4, C: 0 }, 8), bild = s && schussbild(s), k = (b.tsar ? 150 : 112) * (1.5 - q * 0.75);
      c.strokeStyle = `rgba(255,74,60,${0.5 + 0.4 * Math.sin(now * 24)})`; c.lineWidth = 6; ellipse(c, b.x, b.y, 150 - q * 60, 84 - q * 34); c.stroke();
      c.fillStyle = `rgba(0,0,0,${0.12 + q * 0.25})`; ellipse(c, b.x, b.y, 40 + q * 46, 18 + q * 22); c.fill();
      if (!bild) continue;
      c.save(); c.translate(b.x, b.y - (1 - q * q) * CELL * 11); c.rotate(Math.PI / 2 - 0.12 * (1 - q)); c.drawImage(bild.cv, -k, -k, k * 2, k * 2); c.restore();
    }
  }
}
const snapWinkel = new WeakMap<Fluggast, number>();

const kistenBilder = new Map<string, HTMLImageElement>();
/** Banane oder Herz auf der Kiste, aus den Symbolen des Spiels. */
function kistenbild(was: string): HTMLImageElement | null {
  let b = kistenBilder.get(was);
  if (!b) {
    if (typeof Image === "undefined") return null;
    const svg = /<svg[\s\S]*<\/svg>/.exec(icon(was))?.[0];
    b = new Image();
    if (svg) b.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.includes("xmlns=") ? svg : svg.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"'));
    kistenBilder.set(was, b);
  }
  return b.complete && b.naturalWidth ? b : null;
}

// ---------- Dauerstrahlen ----------

/** Strahl aus der Plasmakanone (Stufe 4) oder der Blitzkanone (Stufe 5). */
export function dauerstrahl(c: Ctx, x1: number, y1: number, x2: number, y2: number, stufe: number, now: number): void {
  const gross = stufe >= 5, a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), b = (gross ? 25 : 11) * (1 + Math.sin(now * 38) * 0.07), aussen = gross ? "#FF8A1E" : "#FF3AA8", innen = gross ? "#FFE45C" : "#FF9BE0";
  c.save();
  c.translate(x1, y1); c.rotate(a); c.lineCap = "round";
  for (const [f, w, al] of [[aussen, 2.5, 0.28], [aussen, 1.6, 0.75], [innen, 1, 1], ["#FFFFFF", 0.46, 1]] as const) { c.globalAlpha = al; c.strokeStyle = f; c.lineWidth = b * w; c.beginPath(); c.moveTo(0, 0); c.lineTo(L, 0); c.stroke(); }
  // Wellen laufen den Strahl entlang
  c.globalAlpha = 0.9; c.strokeStyle = gross ? "#FFF6C8" : "#FFE3F6"; c.lineWidth = gross ? 4 : 2.4;
  for (const v of gross ? [1, -1] : [1]) { c.beginPath(); for (let x = 0; x <= L; x += 14) { const y = v * Math.sin(x * 0.045 - now * 26) * b * 0.8 + (gross ? Math.sin(x * 0.31 + now * 40) * 5 : 0); if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  const q = c.createRadialGradient(0, 0, 0, 0, 0, b * 2.1); q.addColorStop(0, "#fff"); q.addColorStop(0.4, innen); q.addColorStop(1, aussen + "00"); c.globalAlpha = 1; c.fillStyle = q; c.beginPath(); c.arc(0, 0, b * 2.1, 0, 7); c.fill();
  if (!gross) { c.translate(L, 0); c.beginPath(); for (let i = 0; i < 16; i++) { const w = i * (Math.PI / 8), r = b * (i % 2 ? 1.1 : 2.3 + Math.sin(now * 30 + i) * 0.4); c.lineTo(Math.cos(w) * r, Math.sin(w) * r); } c.closePath(); c.fillStyle = innen; c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, b * 0.9, 0, 7); c.fill(); }
  c.restore();
}

let decks: HTMLCanvasElement | null = null;
/** Begehbares Holzdeck rund um das Träger-Flaggschiff, einmal gemalt. */
export function deckplatte(): HTMLCanvasElement | null {
  if (decks || typeof document === "undefined") return decks;
  const cv = document.createElement("canvas"), n = 512, c = cv.getContext("2d");
  cv.width = cv.height = n;
  if (!c) return null;
  c.beginPath(); c.arc(n / 2, n / 2, n * 0.47, 0, 7); c.save(); c.clip();
  c.fillStyle = "#6E7D99"; c.fillRect(0, 0, n, n);
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#7B8AA6" : "#69788F"; c.fillRect(0, (i * n) / 12, n, n / 12 - 4); }
  c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 9; c.setLineDash([44, 30]); c.beginPath(); c.moveTo(0, n / 2); c.lineTo(n, n / 2); c.stroke(); c.setLineDash([]);
  c.restore();
  c.lineWidth = 16; c.strokeStyle = KALT; c.stroke(); c.lineWidth = 6; c.strokeStyle = "#FFC531"; c.beginPath(); c.arc(n / 2, n / 2, n * 0.44, 0, 7); c.stroke();
  return (decks = cv);
}

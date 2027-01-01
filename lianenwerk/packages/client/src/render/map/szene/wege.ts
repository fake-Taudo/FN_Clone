// Wege: Steinplatten im Kiesbett, staubige Asphaltstraße, weicher Waldpfad, Bohlenbrücke. Alles folgt der echten Strecke.
import { CELL, type Ctx } from "../../art";
import type { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { alpha, baustein, halm, kachel, klecks, mix, ortSeed, oval, rund, setze, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { graesBueschel } from "./laub";

const q = [0, 0, 0];

/** Punkt auf dem Weg, `s` Einheiten ab Anfang, um `o` Einheiten nach rechts versetzt. Vor dem Anfang (und nach einem Ende am Kartenrand) läuft er gerade weiter. */
export function amWeg(p: PathRuntime, s: number, o = 0): [number, number, number] {
  const d = s / CELL;
  p.sample(Math.max(0, Math.min(p.length, d)), q);
  let x = q[0] * CELL, y = q[1] * CELL;
  const a = q[2];
  if (d < 0) { x += Math.cos(a) * s; y += Math.sin(a) * s; }
  else if (d > p.length && nachAussen(p)) { const w = s - p.length * CELL; x += Math.cos(a) * w; y += Math.sin(a) * w; }
  if (o) { x -= Math.sin(a) * o; y += Math.cos(a) * o; }
  return [x, y, a];
}

/** Zieht den Weg nach; am Eingang reicht er bis weit aus dem Bild. */
export function wegLinie(c: Ctx, p: PathRuntime, vor = 900): void {
  c.beginPath();
  const [ax, ay] = amWeg(p, -vor);
  c.moveTo(ax, ay);
  for (let i = 0; i < p.poly.length; i++) c.lineTo(p.poly[i][0] * CELL, p.poly[i][1] * CELL);
  if (nachAussen(p)) { const [ex, ey] = amWeg(p, wegBis(p)); c.lineTo(ex, ey); }
}

/** Beginnt der Weg am Kartenrand (dann führt er aus dem Bild) oder zweigt er ab? */
const draussen = (x: number, y: number): boolean => x < 0 || y < 0 || x > 32 || y > 18;
export const vonAussen = (p: PathRuntime): boolean => draussen(p.xs[0], p.ys[0]);
/** Endet der Weg am Kartenrand statt am Herzbaum? */
export const nachAussen = (p: PathRuntime): boolean => draussen(p.xs[p.n - 1], p.ys[p.n - 1]);
/** Bis hierher wird ein Weg gemalt (Einheiten ab Anfang): bis zum Ende oder weit aus dem Bild. */
export const wegBis = (p: PathRuntime): number => p.length * CELL + (nachAussen(p) ? 900 : 0);

/** Alle Wege als Linienzug, mit Verlängerung nach draußen. */
export function alle(c: Ctx, rt: MapRuntime, breite: number, farbe: string): void {
  c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = breite; c.strokeStyle = farbe;
  for (const p of rt.paths) { wegLinie(c, p, vonAussen(p) ? 900 : 0); c.stroke(); }
}

/** Abstand eines Punktes zu allen Wegen (Einheiten), auch zur Verlängerung an Eingang und Ausgang. */
export function wegAbstand(rt: MapRuntime, x: number, y: number): number {
  let d = rt.pathDistance(x / CELL, y / CELL) * CELL;
  const jenseits = ([ax, ay, a]: [number, number, number], r: number): void => {
    const dx = x - ax, dy = y - ay, l = (dx * Math.cos(a) + dy * Math.sin(a)) * r;
    if (l > 0) d = Math.min(d, Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)));
  };
  for (const p of rt.paths) { if (vonAussen(p)) jenseits(amWeg(p, 0), -1); if (nachAussen(p)) jenseits(amWeg(p, p.length * CELL), 1); }
  return d;
}

export interface Steinton { platte: string[]; flanke: string; bett: string; kiesel: string[]; gras: [string, string, string] }

export interface Wegstueck { p: PathRuntime; s0: number; s1: number; k0: number; k1: number }

/** Teilt alle Wege in Platten auf. An Kreuzungen und Einmündungen liegt nur eine Lage; `schraeg` = wie schief die Fugen laufen. */
export function wegStuecke(rt: MapRuntime, laengen: () => number, laenge: () => number, schraeg = 20, fuge = 2.6, eng = 37): Wegstueck[] {
  const gelegt: Pkt[] = [], out: Wegstueck[] = [];
  for (const p of rt.paths) {
    const L = wegBis(p), von = vonAussen(p) ? -900 : 0, frei: [number, number][] = [];
    let start: number | null = null;
    const eigene: Pkt[] = [];
    const belegt = (s: number): boolean => {
      const [x, y] = amWeg(p, s);
      for (const g of gelegt) if ((g[0] - x) ** 2 + (g[1] - y) ** 2 < eng * eng) return true;
      // eigene, schon belegte Strecke, aber nicht das eben gelegte Stück davor
      const bis = eigene.length - 12;
      for (let i = 0; i < bis; i++) if ((eigene[i][0] - x) ** 2 + (eigene[i][1] - y) ** 2 < eng * eng) return true;
      return false;
    };
    for (let s = von; s <= L; s += 8) {
      if (belegt(s)) { if (start !== null) { frei.push([start, s - 8]); start = null; } } else if (start === null) start = s;
      const [x, y] = amWeg(p, s); eigene.push([x, y]);
    }
    if (start !== null) frei.push([start, L - 40]);
    for (const [a, b] of frei) {
      const ziel = b - a; if (ziel < 14) continue;
      // Stückelung: zufällige Längen, am Ende passend gestreckt
      const st: number[] = []; let sum = 0;
      while (sum < ziel - 26) { const l = laenge(); st.push(l); sum += l; }
      if (!st.length) { st.push(ziel); sum = ziel; }
      const f = ziel / sum; let s = a, k0 = 0;
      st.forEach((l0, i) => {
        // Fugen laufen leicht schräg; benachbarte Platten teilen sich die Schräge
        const l = l0 * f, k1 = i === st.length - 1 ? 0 : (laengen() - 0.5) * Math.min(schraeg, l * 0.36);
        out.push({ p, s0: s + fuge, s1: s + l - fuge, k0, k1 }); s += l; k0 = k1;
      });
    }
    gelegt.push(...eigene);
  }
  return out;
}

/** Steinplatten im Kiesbett. */
export function steinweg(m: Maler, rt: MapRuntime, t: Steinton, seed: number): void {
  const c = m.c, B = 27;
  c.save();
  // weicher Schatten im Gras und dunkle Erde mit unruhigem Rand
  for (const [b, a] of [[108, 0.07], [94, 0.1], [84, 0.14]] as const) alle(c, rt, b, alpha("#21350A", a));
  alle(c, rt, 71, shade(t.bett, -0.34));
  const rnd = wuerfel(seed + 5), laengen = wuerfel(seed + 6);
  const lauf = (p: PathRuntime): number => (vonAussen(p) ? -900 : 0);
  if (m.fein) {
    for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 9) for (const seite of [-1, 1]) {
      const [x, y] = amWeg(p, s + rnd() * 8, seite * (33 + rnd() * 5)), r = 4 + rnd() * 5, h = rnd();
      if (!sichtbar(m, x, y, 14)) continue;
      c.fillStyle = shade(t.bett, -0.34 + h * 0.1); oval(c, x, y, r, r * 0.85); c.fill();
    }
  }
  alle(c, rt, 62, t.bett);
  // Kiesel: dicht am Rand, dazwischen in den Fugen
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 5.2) {
    const o = (rnd() > 0.5 ? 1 : -1) * (rnd() < 0.72 ? 24 + rnd() * 11 : rnd() * 24), [x, y] = amWeg(p, s, o), r = 3 + rnd() * 5.2, f = t.kiesel[Math.floor(rnd() * t.kiesel.length)];
    if (!sichtbar(m, x, y, 14)) continue;
    c.fillStyle = shade(t.bett, -0.5); oval(c, x + 0.6, y + 1.8, r + 0.9, r * 0.86 + 0.9); c.fill();
    c.fillStyle = f; oval(c, x, y, r, r * 0.84); c.fill();
    c.fillStyle = alpha("#FFFFFF", 0.2); oval(c, x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.3); c.fill();
  }
  for (const w of wegStuecke(rt, laengen, () => { const kurz = laengen() < 0.2; return kurz ? 24 + laengen() * 12 : 48 + laengen() * 34; })) platte(m, w.p, w.s0, w.s1, B, t, w.k0, w.k1);
  c.restore();
}

/** Eine Platte zwischen s0 und s1: folgt der Kurve, mit Flanke, Fase, Körnung, abgeschlagenen Ecken und manchmal einem Riss. */
function platte(m: Maler, p: PathRuntime, s0: number, s1: number, B: number, t: Steinton, k0: number, k1: number): void {
  const [mx, my] = amWeg(p, (s0 + s1) / 2), rnd = wuerfel(ortSeed(mx, my, 3));
  if (!sichtbar(m, mx, my, 70)) return;
  const z = Array.from({ length: 12 }, rnd), l = s1 - s0, jit = Math.min(3.4, l * 0.07);
  const P = (s: number, o: number): Pkt => { const [x, y] = amWeg(p, s, o); return [x, y]; };
  const n = Math.max(2, Math.round(l / 22)), pt: Pkt[] = [], fuell: [number, number][] = [];
  const ob = -B + z[0] * 3, un = B - z[1] * 3, li = (o: number) => s0 + (k0 * o) / B, re = (o: number) => s1 + (k1 * o) / B;
  // abgeschlagene Ecke: dort liegt ein Füllstein
  const schlag = (k: number) => (l > 40 && z[k] < 0.27 ? 9 + z[k] * 34 : 0);
  const [e0, e1, e2, e3] = [schlag(2), schlag(3), schlag(4), schlag(5)];
  if (e0) { pt.push(P(li(ob), ob + e0 * 1.15), P(li(ob) + e0, ob)); fuell.push([li(ob) + 2, ob + 2]); } else pt.push(P(li(ob) + z[6] * jit, ob + z[7] * 2));
  for (let i = 1; i < n; i++) pt.push(P(li(ob) + ((re(ob) - li(ob)) * i) / n, ob + (rnd() - 0.5) * 3.4));
  if (e1) { pt.push(P(re(ob) - e1, ob), P(re(ob), ob + e1 * 1.1)); fuell.push([re(ob) - 2, ob + 2]); } else pt.push(P(re(ob) - z[8] * jit, ob + z[9] * 2));
  pt.push(P(re(0) + (rnd() - 0.6) * 3, (rnd() - 0.5) * 16));
  if (e2) { pt.push(P(re(un), un - e2 * 1.1), P(re(un) - e2, un)); fuell.push([re(un) - 2, un - 2]); } else pt.push(P(re(un) - z[10] * jit, un - z[6] * 2));
  for (let i = n - 1; i > 0; i--) pt.push(P(li(un) + ((re(un) - li(un)) * i) / n, un + (rnd() - 0.5) * 3.4));
  if (e3) { pt.push(P(li(un) + e3, un), P(li(un), un - e3 * 1.1)); fuell.push([li(un) + 2, un - 2]); } else pt.push(P(li(un) + z[8] * jit, un - z[9] * 2));
  pt.push(P(li(0) - (rnd() - 0.6) * 3, (rnd() - 0.5) * 16));
  if (m.fein) for (const [s, o] of fuell) { const [x, y] = P(s, o); steinplatte(m, klecks(x, y, 8.5 + rnd() * 3, 7.5 + rnd() * 2.5, rnd, 6, 0.36), x, y, 20, t, rnd, 0.55); }
  steinplatte(m, pt, mx, my, l, t, rnd, 1);
}

/** Steinkörper aus einem Umriss: Schatten, Flanke, Oberseite mit Fase, Flecken und Körnung. */
function steinplatte(m: Maler, pt: Pkt[], mx: number, my: number, l: number, t: Steinton, rnd: () => number, dick: number): void {
  const c = m.c, z = [0, 0, 0, 0, 0, 0, rnd(), 0, rnd(), rnd()];
  const farbe = t.platte[Math.floor(z[6] * t.platte.length)], r = 4.6 * (0.4 + dick * 0.6);
  // Schatten, Flanke, Oberseite
  c.fillStyle = alpha("#2A251F", 0.5); rund(c, pt.map(([x, y]) => [x + 1.5, y + 6 * dick] as Pkt), r); c.fill();
  const fl = mix(t.flanke, shade(farbe, -0.4), 0.35);
  rund(c, pt.map(([x, y]) => [x + 0.6, y + 4.4 * dick] as Pkt), r); c.fillStyle = fl; c.fill();
  c.strokeStyle = shade(fl, -0.42); c.lineWidth = 1.5; c.stroke();
  const o: Pkt[] = pt.map(([x, y]) => [mx + (x - mx) * 0.985, my + (y - my) * 0.985 - 0.6]);
  rund(c, o, r);
  const g = c.createLinearGradient(mx - 24, my - 30, mx + 22, my + 32);
  g.addColorStop(0, shade(farbe, 0.2)); g.addColorStop(0.5, farbe); g.addColorStop(1, shade(farbe, -0.13));
  c.fillStyle = g; c.fill();
  if (!m.fein) return;
  c.save(); c.clip();
  // helle Fase oben links, dunkle unten rechts
  c.lineWidth = 5; c.strokeStyle = alpha("#FFFFFF", 0.34); rund(c, o.map(([x, y]) => [x + 1.2, y + 1.6] as Pkt), r); c.stroke();
  c.lineWidth = 4.4; c.strokeStyle = alpha(shade(t.flanke, -0.3), 0.32); rund(c, o.map(([x, y]) => [x - 2.4, y - 2.6] as Pkt), r); c.stroke();
  c.lineWidth = 2; c.strokeStyle = alpha(farbe, 0.9);
  // Flecken, Körnung
  for (let i = 0; i < 3; i++) { const k = klecks(mx + (rnd() - 0.5) * l * 0.8, my + (rnd() - 0.5) * 34, 7 + rnd() * 12, 5 + rnd() * 7, rnd, 8, 0.5); rund(c, k, 5); c.fillStyle = alpha(rnd() > 0.5 ? "#FFFFFF" : shade(farbe, -0.4), 0.1); c.fill(); }
  for (let i = 0, N = Math.round(l / 5); i < N; i++) { const x = mx + (rnd() - 0.5) * 78, y = my + (rnd() - 0.5) * 56, w = 0.7 + rnd() * 1.2; c.fillStyle = alpha(shade(farbe, -0.5), 0.5); oval(c, x, y, w, w * 0.8); c.fill(); c.fillStyle = "rgba(255,255,255,0.4)"; oval(c, x + 0.5, y + 1, w * 0.8, w * 0.4); c.fill(); }
  if (z[8] > 0.66 && l > 34) {
    let x = mx + (rnd() - 0.5) * l * 0.6, y = my - 26, a = 1.3 + (rnd() - 0.5) * 1.2; const riss: Pkt[] = [[x, y]];
    for (let i = 0; i < 4; i++) { x += Math.cos(a) * 8; y += Math.sin(a) * 8; a += (rnd() - 0.5) * 1.5; riss.push([x, y]); }
    const zeichne = (dx: number, f: string, w: number) => { c.beginPath(); riss.forEach(([a1, b1], i) => (i ? c.lineTo(a1 + dx, b1 + dx) : c.moveTo(a1 + dx, b1 + dx))); c.strokeStyle = f; c.lineWidth = w; c.stroke(); };
    zeichne(1, "rgba(255,255,255,0.45)", 1.3); zeichne(0, alpha(shade(farbe, -0.62), 0.8), 1.3);
  }
  // abgeplatzte Ecke
  if (dick === 1 && z[9] > 0.7) { const [ex, ey] = o[Math.floor(z[9] * 97) % o.length]; rund(c, klecks(ex, ey, 9, 8, rnd, 7, 0.4), 2); c.fillStyle = alpha(shade(t.flanke, -0.1), 0.75); c.fill(); }
  c.restore();
}

/** Gras hängt über den Wegrand. */
export function wegGras(m: Maler, rt: MapRuntime, farben: [string, string, string], seed: number, abstand = 38, dichte = 0.5, gross = 13): void {
  if (!m.fein) return;
  const c = m.c;
  for (const p of rt.paths) for (let s = vonAussen(p) ? -600 : 20; s < wegBis(p) - 60; s += 16) for (const seite of [-1, 1]) {
    const rnd = wuerfel(ortSeed(s, seite * 50 + p.length * 9, seed)), w = rnd(), v = rnd(), g = rnd(), n = 3 + Math.floor(rnd() * 5);
    if (w > dichte) continue;
    const [x, y, a] = amWeg(p, s + v * 12, seite * (abstand - g * 5));
    if (!sichtbar(m, x, y, 30) || rt.pathDistance(x / CELL, y / CELL) * CELL < abstand - 6.5) continue;
    // Halme neigen sich vom Rand zum Weg hin
    const nx = Math.sin(a) * seite, ny = -Math.cos(a) * seite;
    for (let i = 0; i < n; i++) {
      const o = (i - n / 2) * 3.4 + rnd() * 3, bx = x + Math.cos(a) * o, by = y + Math.sin(a) * o, l = gross * (0.6 + rnd() * 0.7);
      halm(c, bx, by, bx + nx * l * 0.3, by + ny * l * 0.3 - (ny > 0.3 ? l * 0.1 : l * 0.45), bx + nx * l * 0.75 + (rnd() - 0.5) * 6, ny > 0.3 ? by + ny * l * 0.8 : by + ny * l * 0.6 - l * 0.4, 2.4);
      c.fillStyle = farben[i % 3]; c.fill();
    }
    if (g > 0.93) graesBueschel(c, x - nx * 8, y - ny * 8 + 4, 22, farben, rnd, 8);
  }
}

export interface Asphaltton { teer: string; kante: string; sand: string; linie: string }

/** Asphalt mit sandigem Rand, Rissen, Flicken und Reifenspuren. `linie` = Wegstücke (in Zellen) mit gelbem Mittelstrich. */
export function asphalt(m: Maler, rt: MapRuntime, t: Asphaltton, seed: number, linien: { p: PathRuntime; von: number; bis: number }[]): void {
  const c = m.c, rnd = wuerfel(seed + 9), lauf = (p: PathRuntime) => (vonAussen(p) ? -900 : 0);
  c.save();
  for (const [b, a] of [[116, 0.07], [106, 0.09], [97, 0.13], [89, 0.2], [82, 0.32]] as const) alle(c, rt, b, alpha(t.kante, a));
  // ausgefranste Kante
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 7) for (const seite of [-1, 1]) {
    const [x, y] = amWeg(p, s + rnd() * 7, seite * (34 + rnd() * 3.6)), r = 2.4 + rnd() * 3.6, h = rnd();
    if (!sichtbar(m, x, y, 12)) continue;
    c.fillStyle = mix(t.teer, t.kante, 0.1 + h * 0.3); oval(c, x, y, r * 1.6, r); c.fill();
  }
  alle(c, rt, 74, mix(t.teer, t.kante, 0.16));
  for (const b of [68, 63, 58]) alle(c, rt, b, alpha(t.teer, 0.55));
  for (const b of [46, 36, 26, 16]) alle(c, rt, b, alpha(shade(t.teer, 0.14), 0.16));
  // Körnung nur auf der Straße: als Linienmuster gestrichelt, damit kein Ausschnitt nötig ist
  if (m.fein) {
    for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 1.5) {
      const [x, y] = amWeg(p, s, (rnd() - 0.5) * 72), w = 0.6 + rnd() * 1.1, h = rnd();
      if (!sichtbar(m, x, y, 4)) continue;
      c.fillStyle = h > 0.45 ? alpha("#2A2420", 0.34) : alpha("#C9B08C", 0.3); oval(c, x, y, w, w); c.fill();
    }
    // Risse
    for (const p of rt.paths) for (let s0 = lauf(p) + 40, i0 = 0; s0 < wegBis(p); s0 += 135, i0++) {
      const rnd = wuerfel(seed * 31 + i0);
      let [x, y, a] = amWeg(p, s0 + rnd() * 90, (rnd() - 0.5) * 60); a += 1.57 + (rnd() - 0.5) * 2; if (!sichtbar(m, x, y, 60)) continue;
      c.beginPath(); c.moveTo(x, y);
      for (let i = 0; i < 5; i++) { x += Math.cos(a) * 8; y += Math.sin(a) * 8; a += (rnd() - 0.5) * 1.6; if (rt.pathDistance(x / CELL, y / CELL) * CELL > 35) break; c.lineTo(x, y); }
      c.strokeStyle = alpha("#2B2522", 0.55); c.lineWidth = 1.3; c.stroke();
    }
  }
  // gelber Mittelstrich, abgenutzt
  for (const { p, von, bis } of linien) for (let s = von * CELL; s < bis * CELL; s += 62) {
    const e = Math.min(bis * CELL, s + 36); if (e - s < 14) continue;
    c.beginPath(); for (let u = s; u <= e; u += 6) { const [x, y] = amWeg(p, u); if (u === s) c.moveTo(x, y); else c.lineTo(x, y); }
    c.lineCap = "butt"; c.lineWidth = 6.5; c.strokeStyle = alpha("#3A2E1C", 0.35); c.stroke(); c.lineWidth = 5; c.strokeStyle = t.linie; c.stroke();
    if (m.fein) for (let i = 0; i < 6; i++) { const [x, y] = amWeg(p, s + rnd() * (e - s), (rnd() - 0.5) * 6); c.fillStyle = alpha(t.teer, 0.85); oval(c, x, y, 1 + rnd() * 2.4, 0.8 + rnd()); c.fill(); }
  }
  // Sandverwehungen vom Rand her
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 1.7) for (const seite of [-1, 1]) {
    const v = rnd(), w = rnd(), k = rnd();
    const [x, y] = amWeg(p, s, seite * (43 - v * v * 20)); if (!sichtbar(m, x, y, 6) || rt.pathDistance(x / CELL, y / CELL) * CELL < 21) continue;
    c.fillStyle = alpha(t.sand, 0.26 + w * 0.5); oval(c, x, y, 0.7 + k * k * 3.4, 0.6 + k * k * 1.7); c.fill();
  }
  c.restore();
}

/** Reifenspur quer über Straße und Sand. */
export function reifenspur(m: Maler, x: number, y: number, a: number, l: number, bieg: number, a0 = 0.5): void {
  if (!m.fein) return;
  const c = m.c;
  c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = alpha("#2A211B", a0); c.lineWidth = 2.6; c.lineCap = "butt";
  for (const sp of [-11, 11]) for (let s = 0; s < l; s += 6) {
    const u = s / l, by = Math.sin(u * 1.6) * bieg + sp; c.globalAlpha = 1 - Math.abs(u - 0.45) * 1.5 > 0 ? 1 - Math.abs(u - 0.45) * 1.5 : 0;
    c.beginPath(); c.moveTo(s, by - 5); c.lineTo(s + 3.5, by); c.lineTo(s, by + 5); c.stroke();
  }
  c.restore();
}

/** Weicher, ausgetretener Pfad. */
export function pfad(m: Maler, rt: MapRuntime, hell: string, dunkel: string, seed: number): void {
  const c = m.c, rnd = wuerfel(seed + 21), lauf = (p: PathRuntime) => (vonAussen(p) ? -900 : 0);
  c.save();
  for (const [b, a] of [[104, 0.1], [94, 0.16], [84, 0.24], [76, 0.34]] as const) alle(c, rt, b, alpha(dunkel, a));
  // unruhiger Rand aus weichen Flecken
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 13) for (const seite of [-1, 1]) {
    const [x, y] = amWeg(p, s + rnd() * 12, seite * (26 + rnd() * 9)), r = 9 + rnd() * 9; if (!sichtbar(m, x, y, 20)) continue;
    c.fillStyle = alpha(mix(dunkel, hell, 0.35), 0.5); oval(c, x, y, r * 1.2, r); c.fill();
  }
  alle(c, rt, 62, alpha(mix(dunkel, hell, 0.55), 0.85));
  alle(c, rt, 46, alpha(hell, 0.75));
  alle(c, rt, 26, alpha(shade(hell, 0.12), 0.5));
  if (m.fein) for (const p of rt.paths) for (let s = lauf(p); s < wegBis(p); s += 4) {
    const [x, y, a] = amWeg(p, s, (rnd() - 0.5) * 62), w = rnd(), z = wuerfel(ortSeed(x, y)); if (!sichtbar(m, x, y, 12)) continue;
    if (w < 0.5) { c.fillStyle = alpha(z() > 0.5 ? shade(hell, 0.3) : shade(dunkel, -0.3), 0.16); oval(c, x, y, 6 + z() * 12, 2 + z() * 4, a + (z() - 0.5) * 0.6); c.fill(); }
    else if (w < 0.62) { const r = 1.6 + z() * 3; c.fillStyle = alpha("#1B130A", 0.5); oval(c, x + 0.6, y + 1.4, r, r * 0.8); c.fill(); c.fillStyle = shade(hell, 0.18); oval(c, x, y, r, r * 0.78); c.fill(); }
  }
  c.restore();
}

/** Bohlenbrücke entlang eines Wegstücks (Zellen): einzelne, verschieden lange Bohlen mit Maserung, Nägeln und Schatten im Wasser. */
export function bohlen(m: Maler, p: PathRuntime, von: number, bis: number, holz: string, seed: number): void {
  const c = m.c, rnd = wuerfel(seed + 31), a0 = von * CELL, e = bis * CELL;
  c.save();
  // Schatten auf dem Wasser
  c.beginPath(); for (let s = a0; s <= e; s += 10) { const [x, y] = amWeg(p, s); if (s === a0) c.moveTo(x + 3, y + 14); else c.lineTo(x + 3, y + 14); }
  c.lineCap = "butt"; c.lineWidth = 76; c.strokeStyle = "rgba(3,30,34,0.42)"; c.stroke();
  let s = a0;
  while (s < e) {
    const b = Math.min(e - s, 15 + rnd() * 12), [x, y, a] = amWeg(p, s + b / 2), o = 36 + rnd() * 7, u = 36 + rnd() * 7, f = shade(holz, (rnd() - 0.5) * 0.3), v = rnd(), dreh = (rnd() - 0.5) * 0.045;
    if (sichtbar(m, x, y, 60)) {
      const eigen = wuerfel(ortSeed(x, y, 7)); // eigener Zufall: Der Bildausschnitt darf die nächsten Bretter nicht verändern
      c.save(); c.translate(x, y); c.rotate(a + dreh);
      const P: Pkt[] = [[-b / 2, -o], [b / 2, -o - (v - 0.5) * 3], [b / 2, u], [-b / 2, u + (v - 0.5) * 3]];
      c.fillStyle = shade(f, -0.55); rund(c, P.map(([i, j]) => [i, j + 5] as Pkt), 2); c.fill();
      const g = c.createLinearGradient(-b / 2, 0, b / 2, 0); g.addColorStop(0, shade(f, 0.16)); g.addColorStop(0.4, f); g.addColorStop(1, shade(f, -0.22));
      rund(c, P, 2); c.fillStyle = g; c.fill(); c.strokeStyle = shade(f, -0.6); c.lineWidth = 1.7; c.stroke();
      if (m.fein) {
        c.strokeStyle = alpha(shade(f, -0.5), 0.5); c.lineWidth = 1;
        for (let i = 0; i < 2; i++) { const lx = (eigen() - 0.5) * b * 0.7, bg = (eigen() - 0.5) * 4; c.beginPath(); c.moveTo(lx, -o + 5); c.bezierCurveTo(lx + bg, -10, lx - bg, 12, lx, u - 6); c.stroke(); }
        if (v > 0.7) { c.beginPath(); c.ellipse(0, (v - 0.85) * 120, 2.6, 4, 0, 0, 6.29); c.stroke(); }
        c.fillStyle = "#1F1712"; for (const j of [-o + 7, u - 7]) { oval(c, 0, j, 1.5, 1.5); c.fill(); }
        c.fillStyle = "rgba(255,255,255,0.12)"; c.fillRect(-b / 2 + 1, -o + 1.5, b - 2, 2);
      }
      c.restore();
    }
    s += b + 0.8;
  }
  c.restore();
}

export { baustein, kachel, ortSeed, setze };

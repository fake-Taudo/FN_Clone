// Böden: gemalte Wiese mit Halmen, Sand mit Wellen und Körnern, dunkler Waldboden. Licht kommt von oben links.
import { alpha, farbfeld, fbm, halm, kachel, oval, rampe, wuerfel, type Maler } from "./malkasten";
import { WORLD_H, WORLD_W } from "../../art";

/** Abstand zum Feld (0 im Feld). */
export const aussen = (x: number, y: number): number => Math.hypot(Math.max(0, -x, x - WORLD_W), Math.max(0, -y, y - WORLD_H));

export interface Bodenton {
  /** Vom tiefen Schatten bis zum vollen Licht. */
  stufen: string[];
  /** Halme oder Körner: helle und dunkle Striche. */
  hell: string; dunkel: string;
}

/** Wiese: große Licht- und Schattenflächen, darüber feine Halme. `dunkel(x, y)` 0..1 zieht Schatten unter Büsche und Wege. */
export function wiese(m: Maler, t: Bodenton, seed: number, dunkel: (x: number, y: number) => number): void {
  const f = rampe(t.stufen);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const gross = fbm(x / 520 + seed, y / 380 + 3, seed, 3), mittel = fbm(x / 120 + 7, y / 90 + seed, seed + 40, 3), klein = fbm(x / 34, y / 26, seed + 80, 2);
    // schräge Lichtbahnen über das Feld
    const bahn = Math.sin((x * 0.75 + y * 1.15) / 260 + gross * 5) * 0.5 + 0.5;
    const mitte = 1 - Math.min(1, Math.hypot((x - WORLD_W * 0.46) / 1080, (y - WORLD_H * 0.46) / 700));
    let v = 0.3 + (gross - 0.44) * 0.95 + (mittel - 0.44) * 0.36 + (klein - 0.4) * 0.12 + bahn * 0.13 + mitte * 0.34;
    v -= Math.min(0.62, dunkel(x, y)) + Math.min(0.3, aussen(x, y) / 700);
    f(v, aus);
  });
  if (!m.fein) return;
  halme(m, "halme", 380, t.hell, t.dunkel, 2300, seed);
  // größere Pinselstriche brechen die Kachel
  const rnd = wuerfel(seed * 7 + 3), c = m.c;
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 2600 - 500, y = rnd() * 1900 - 500, l = 16 + rnd() * 26, a = -1.57 + (rnd() - 0.5) * 1.5, h = rnd() > 0.5, w = 1.4 + rnd() * 1.2, al = 0.1 + rnd() * 0.14;
    if (x < m.A.x0 - 40 || x > m.A.x1 + 40 || y < m.A.y0 - 40 || y > m.A.y1 + 40) continue;
    halm(c, x, y, x + Math.cos(a) * l * 0.5 + 3, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l + (rnd() - 0.5) * 12, y + Math.sin(a) * l, w * 1.7);
    c.fillStyle = alpha(h ? t.hell : t.dunkel, al); c.fill();
  }
}

/** Nahtlose Kachel aus vielen feinen, leicht gebogenen Strichen. */
export function halme(m: Maler, key: string, gross: number, hell: string, dunkel: string, n: number, seed: number, a = 1, streu = 1.5): void {
  kachel(m, key, gross, (c, wrap) => {
    const rnd = wuerfel(seed + 991);
    for (let i = 0; i < n; i++) {
      const x = rnd() * gross, y = rnd() * gross, l = 6 + rnd() * 13, w = -1.57 + (rnd() - 0.5) * streu, h = rnd() > 0.46, b = 0.7 + rnd() * 1.1, bieg = (rnd() - 0.5) * 7, al = (h ? 0.12 : 0.13) + rnd() * 0.15;
      c.strokeStyle = alpha(h ? hell : dunkel, al); c.lineWidth = b;
      wrap(x, y, 24, (X, Y) => { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + Math.cos(w) * l * 0.5 + bieg, Y + Math.sin(w) * l * 0.5, X + Math.cos(w) * l, Y + Math.sin(w) * l); c.stroke(); });
    }
  }, undefined, a);
}

/** Sand: warme Flächen, feine Körner, flache Windrippel. */
export function sand(m: Maler, t: Bodenton, seed: number, dunkel: (x: number, y: number) => number): void {
  const f = rampe(t.stufen);
  farbfeld(m, m.fein ? 9 : 16, (x, y, aus) => {
    const gross = fbm(x / 460 + seed, y / 330 + 3, seed, 3), mittel = fbm(x / 150 + 7, y / 70 + seed, seed + 40, 3);
    const mitte = 1 - Math.min(1, Math.hypot((x - WORLD_W * 0.48) / 1050, (y - WORLD_H * 0.48) / 700));
    let v = 0.34 + (gross - 0.44) * 0.85 + (mittel - 0.44) * 0.42 + mitte * 0.4;
    v -= Math.min(0.6, dunkel(x, y)) + Math.min(0.26, aussen(x, y) / 900);
    f(v, aus);
  });
  if (!m.fein) return;
  kachel(m, "koerner", 360, (c, wrap) => {
    const rnd = wuerfel(seed + 11);
    for (let i = 0; i < 1500; i++) {
      const x = rnd() * 360, y = rnd() * 360, r = 0.5 + rnd() * 1.1, h = rnd() > 0.5;
      c.fillStyle = alpha(h ? t.hell : t.dunkel, 0.14 + rnd() * 0.24);
      wrap(x, y, 3, (X, Y) => { oval(c, X, Y, r, r * 0.8); c.fill(); });
    }
    for (let i = 0; i < 46; i++) {
      const x = rnd() * 360, y = rnd() * 360, l = 24 + rnd() * 54, h = rnd() > 0.5;
      c.strokeStyle = alpha(h ? t.hell : t.dunkel, 0.09 + rnd() * 0.1); c.lineWidth = 1 + rnd() * 1.6;
      wrap(x, y, 90, (X, Y) => { c.beginPath(); c.moveTo(X, Y); c.bezierCurveTo(X + l * 0.3, Y - 5, X + l * 0.65, Y + 5, X + l, Y - 1); c.stroke(); });
    }
  });
}

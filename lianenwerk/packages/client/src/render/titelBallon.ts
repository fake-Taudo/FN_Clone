// Ballons des Titelbilds: dieselben Zeichnungen wie in der Partie (balloonArt.ts), groß und auf Wunsch unscharf wie vor einer Linse.
import type { Content } from "@sim/content";
import { balloonBox, balloonGeom, drawBalloon, type EnemyLook } from "./balloonArt";
import { lookFor } from "./enemyArt";

/** Bild eines Ballons. Alle Maße in Ballonbreiten: Größe des Bildes und Ort der Körpermitte darin. */
export interface Ballonbild { cv: HTMLCanvasElement; w: number; h: number; mx: number; my: number; farbe: string }

/** Weichzeichnen ohne `filter` (fehlt in Safari): mehrfach halbieren und wieder vergrößern. Bleibt bei halber Größe stehen, das reicht für Unscharfes. */
function unscharf(cv: HTMLCanvasElement, n: number): HTMLCanvasElement {
  let q = cv; const masse: [number, number][] = [];
  const zu = (w: number, h: number) => { const z = document.createElement("canvas"); z.width = Math.max(1, w); z.height = Math.max(1, h); const c = z.getContext("2d")!; c.imageSmoothingQuality = "high"; c.drawImage(q, 0, 0, z.width, z.height); q = z; };
  for (let i = 0; i < n; i++) { masse.push([q.width, q.height]); zu(Math.round(q.width / 2), Math.round(q.height / 2)); }
  for (const [w, h] of masse.slice(n > 2 ? 1 : 0).reverse()) zu(w, h);
  return q;
}

/** Zeichnet einen Ballon mit `px` Bildpunkten Körperbreite; `weich` = Unschärfe (0 scharf … 5 sehr weich, unabhängig von der Größe). */
export function titelBallon(content: Content, id: string, px: number, weich = 0, mods = 0): Ballonbild | null {
  const u = content.units.get(id); if (!u) return null;
  const S = 40, L: EnemyLook = lookFor(content, u, S), g = L.groesse ?? 1, rand = 4 + weich * 4, b = balloonBox(L), breite = 2 * 0.76 * S * g, k = px / breite, w = b.w + rand * 2, h = b.h + rand * 2;
  const cv = document.createElement("canvas"); cv.width = Math.ceil(w * k); cv.height = Math.ceil(h * k);
  const c = cv.getContext("2d")!; c.setTransform(k, 0, 0, k, (b.ox + rand) * k, (b.oy + rand) * k);
  drawBalloon(c, L, { mods, detail: true });
  // Je größer das Bild, desto mehr Stufen, damit die Unschärfe auf jedem Bildschirm gleich wirkt
  const n = weich ? Math.max(1, Math.round(Math.log2((px / 150) * 2 ** weich * 0.62))) : 0;
  return { cv: n ? unscharf(cv, n) : cv, w: w / breite, h: h / breite, mx: (b.ox + rand) / breite, my: (b.oy + rand + balloonGeom(L).cy) / breite, farbe: L.color };
}

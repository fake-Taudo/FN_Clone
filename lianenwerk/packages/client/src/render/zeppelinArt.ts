// Wächter-Zeppeline und Luftschiffe (Teil 2, 4.7, 4.8, 5.7): starre Rümpfe in Segmenten mit Rippen, Heckflossen,
// Gondel, Propellern und Positionslichtern. Jede Art hat eine eigene Silhouette, Bosse zeigen ihre vier Phasen am
// Rumpf. Das Sprite (einmal je Typ, Blickrichtung, Schadensstufe und Phase) enthält alles Feste; Propeller, Lichter,
// Radar, Funkringe und die Immunitäts-Anzeige zeichnet zeppelinOverlay() jedes Frame darüber.
// Ursprung = Bodenpunkt auf dem Weg. Gezeichnet mit Nase nach rechts; F = −1 spiegelt alles außer Schrift und Logo.
import { CELL, INK, alpha, ellipse, mix, polygon, rrect, shade, type Ctx } from "./art";
import type { DrawOpts, EnemyLook } from "./balloonArt";
import { grauwerkTag, sensorEye } from "./balloonArt";
import { anchor, chain } from "./balloonSpecial";
import { drawIcon } from "./svgIcon";

/** Maße eines Zeppelins (Welt-Pixel, Ursprung Bodenpunkt, Nase rechts). */
export interface ZepG {
  /** Rumpflänge und halbe Rumpfhöhe. */
  len: number; hh: number;
  /** Rumpfmitte (y, negativ = über dem Boden). */
  cy: number;
  /** Gondel: Oberkante, halbe Breite, Höhe. */
  gy: number; gw: number; gh: number;
  s: number;
}

const HULL_K: Record<string, number> = { eisenwal: 0.21, aufseher: 0.15, schmelzer: 0.19, netzweber: 0.18 };

export function zeppelinGeom(L: EnemyLook): ZepG {
  const s = L.size, len = (L.laenge ?? 2) * CELL;
  const hh = len * (HULL_K[L.form] ?? 0.17);
  const gw = len * (L.kind === "boss" ? 0.15 : 0.14), gh = hh * 0.5;
  // Boden-Zeppeline hängen tief über dem Weg (Ankerkette), Flieger schweben deutlich höher (5.4)
  const bottom = -s * 0.55 - (L.flying ? CELL * 0.75 : 0);
  const cy = bottom - gh - hh * 0.82;
  return { len, hh, cy, gy: cy + hh * 0.82, gw, gh, s };
}

/** Sprite-Rahmen; großzügig, der Renderer schneidet auf die sichtbaren Pixel zu. */
export function zeppelinBox(L: EnemyLook): { w: number; h: number; ox: number; oy: number } {
  const G = zeppelinGeom(L);
  const w = Math.ceil(G.len * 1.55 + G.s * 1.2);
  const top = Math.ceil(-G.cy + G.hh * 1.7 + G.s * 1.3);
  return { w, h: Math.ceil(top + G.s * 0.6), ox: w / 2, oy: top };
}

/** Körpermitte über dem Bodenpunkt (Info-Blase, Treffer, Fetzen). */
export function zeppelinLift(L: EnemyLook): number { return -zeppelinGeom(L).cy; }

function line(c: Ctx, col: string, w: number): void {
  c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.lineCap = "round"; c.stroke();
}

/** Rumpfumriss je Form. */
function hullPath(c: Ctx, form: string, G: ZepG): void {
  const { len: L, hh, cy } = G;
  c.beginPath();
  if (form === "eisenwal") {
    // Walfisch: hoher, stumpfer Kopf, Rücken fällt zum schmalen Schwanzstiel ab
    c.moveTo(-0.5 * L, cy - 0.16 * hh);
    c.bezierCurveTo(-0.3 * L, cy - 0.45 * hh, -0.1 * L, cy - 1.05 * hh, 0.22 * L, cy - 1.0 * hh);
    c.bezierCurveTo(0.45 * L, cy - 0.95 * hh, 0.53 * L, cy - 0.45 * hh, 0.52 * L, cy + 0.05 * hh);
    c.bezierCurveTo(0.51 * L, cy + 0.6 * hh, 0.38 * L, cy + 1.0 * hh, 0.15 * L, cy + 1.0 * hh);
    c.bezierCurveTo(-0.1 * L, cy + 1.0 * hh, -0.3 * L, cy + 0.5 * hh, -0.5 * L, cy + 0.16 * hh);
  } else if (form === "aufseher") {
    // Flaggschiff: lang, glatt, spitze Nase
    c.moveTo(-0.5 * L, cy);
    c.bezierCurveTo(-0.42 * L, cy - 0.9 * hh, -0.1 * L, cy - 1.02 * hh, 0.25 * L, cy - 0.95 * hh);
    c.bezierCurveTo(0.42 * L, cy - 0.88 * hh, 0.54 * L, cy - 0.35 * hh, 0.55 * L, cy + 0.05 * hh);
    c.bezierCurveTo(0.54 * L, cy + 0.45 * hh, 0.42 * L, cy + 0.9 * hh, 0.25 * L, cy + 0.95 * hh);
    c.bezierCurveTo(-0.1 * L, cy + 1.02 * hh, -0.42 * L, cy + 0.9 * hh, -0.5 * L, cy);
  } else if (form === "netzweber") {
    // Rumpf mit dickem Hinterleib (wie eine Spinne), schmaler Vorderteil
    c.moveTo(-0.5 * L, cy);
    c.bezierCurveTo(-0.5 * L, cy - 1.15 * hh, -0.15 * L, cy - 1.12 * hh, 0.05 * L, cy - 0.85 * hh);
    c.bezierCurveTo(0.2 * L, cy - 0.7 * hh, 0.48 * L, cy - 0.7 * hh, 0.5 * L, cy);
    c.bezierCurveTo(0.48 * L, cy + 0.7 * hh, 0.2 * L, cy + 0.7 * hh, 0.05 * L, cy + 0.85 * hh);
    c.bezierCurveTo(-0.15 * L, cy + 1.12 * hh, -0.5 * L, cy + 1.15 * hh, -0.5 * L, cy);
  } else {
    // Zigarre mit spitzem Heck
    c.moveTo(-0.5 * L, cy);
    c.bezierCurveTo(-0.38 * L, cy - 0.95 * hh, 0.1 * L, cy - 1.05 * hh, 0.3 * L, cy - 0.92 * hh);
    c.bezierCurveTo(0.45 * L, cy - 0.8 * hh, 0.52 * L, cy - 0.35 * hh, 0.5 * L, cy);
    c.bezierCurveTo(0.52 * L, cy + 0.35 * hh, 0.45 * L, cy + 0.8 * hh, 0.3 * L, cy + 0.92 * hh);
    c.bezierCurveTo(0.1 * L, cy + 1.05 * hh, -0.38 * L, cy + 0.95 * hh, -0.5 * L, cy);
  }
  c.closePath();
}

/** Heckflossen (oben, unten) bzw. Walflosse; vor dem Rumpf gezeichnet, damit der Rumpf die Wurzel verdeckt. */
function fins(c: Ctx, form: string, G: ZepG, col: string, accent: string, lw: number): void {
  const { len: L, hh, cy } = G;
  const fill = shade(col, -0.18);
  if (form === "eisenwal") {
    // Schwanzflosse als V
    for (const sy of [-1, 1]) {
      c.beginPath(); c.moveTo(-0.46 * L, cy + sy * 0.05 * hh);
      c.quadraticCurveTo(-0.56 * L, cy + sy * 0.2 * hh, -0.66 * L, cy + sy * 0.85 * hh);
      c.quadraticCurveTo(-0.58 * L, cy + sy * 0.5 * hh, -0.5 * L, cy + sy * 0.42 * hh);
      c.closePath(); c.fillStyle = fill; c.fill(); line(c, INK, lw);
    }
    return;
  }
  for (const sy of [-1, 1]) {
    polygon(c, [-0.3 * L, cy + sy * 0.82 * hh, -0.46 * L, cy + sy * 1.55 * hh, -0.57 * L, cy + sy * 1.5 * hh, -0.52 * L, cy + sy * 0.25 * hh]);
    c.fillStyle = fill; c.fill(); line(c, INK, lw);
    c.beginPath(); c.moveTo(-0.44 * L, cy + sy * 1.25 * hh); c.lineTo(-0.535 * L, cy + sy * 1.22 * hh); line(c, accent, Math.max(2, hh * 0.12));
  }
}

/** Seitliche Höhenflosse (vor dem Rumpf). */
function sideFin(c: Ctx, form: string, G: ZepG, col: string, lw: number): void {
  if (form === "eisenwal") return;
  const { len: L, hh, cy } = G;
  polygon(c, [-0.3 * L, cy + 0.05 * hh, -0.56 * L, cy - 0.08 * hh, -0.58 * L, cy + 0.28 * hh, -0.38 * L, cy + 0.34 * hh]);
  c.fillStyle = mix(col, "#FFFFFF", 0.18); c.fill(); line(c, INK, lw * 0.85);
}

/** Akzentfarbe je Form (Flossenstreifen, Zierlinien). */
const ACCENT: Record<string, string> = {
  "zeppelin-tor": "#8ECAE6", "zeppelin-seil": "#C9A66B", "zeppelin-werft": "#FFC93C", "zeppelin-schalt": "#19D3C5",
  eisenwal: "#FFC93C", netzweber: "#E9ECEF", schmelzer: "#FFC93C", aufseher: "#FFC93C",
};

/** Zeichnet den Zeppelin (feste Teile) – Ursprung Bodenpunkt. */
export function drawZeppelin(c: Ctx, L: EnemyLook, o: DrawOpts = {}): void {
  const G = zeppelinGeom(L);
  const F = o.face ?? 1, ph = o.phase ?? 0, dmg = o.dmg ?? 0;
  const { len, hh, cy, gy, gw, gh, s } = G;
  const col = L.color, accent = ACCENT[L.form] ?? "#FFC93C";
  const lw = Math.max(2.4, Math.min(5, s * 0.1));
  c.lineJoin = "round"; c.lineCap = "round";
  c.save();
  c.scale(F, 1);
  // Ankerketten der Boden-Zeppeline (hängen bis knapp über den Weg)
  if (!L.flying && !o.icon) {
    const two = L.kind === "boss";
    for (const k of two ? [-0.6, 0.55] : [0]) {
      const ax = k * gw - s * 0.25, ay = -s * 0.05;
      chain(c, k * gw * 0.8, gy + gh * 0.9, ax, ay - s * 0.16, s * 0.85, "#8D99AE");
      anchor(c, ax, ay, s * 0.85);
    }
  }
  behind(c, L, G, ph, lw);
  fins(c, L.form, G, col, accent, lw);
  // Rumpf: matter Verlauf von oben, Segmente leicht abgestuft
  hullPath(c, L.form, G);
  const gr = c.createLinearGradient(0, cy - hh, 0, cy + hh);
  gr.addColorStop(0, shade(col, 0.28)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, -0.32));
  c.fillStyle = gr; c.fill();
  c.save();
  hullPath(c, L.form, G); c.clip();
  const segs = L.kind === "boss" ? 7 : 5;
  for (let i = 0; i < segs; i++) if (i % 2) { c.fillStyle = "rgba(0,0,0,0.06)"; c.fillRect(-len / 2 + (i * len) / segs, cy - hh, len / segs, hh * 2); }
  hullSkin(c, L, G, ph);
  // Rippen (leicht zur Nase gewölbt) und Längsträger
  c.strokeStyle = alpha(shade(col, -0.5), 0.55); c.lineWidth = Math.max(1, s * 0.035);
  for (let i = 1; i < segs; i++) {
    const x = -len / 2 + (i * len) / segs;
    c.beginPath(); c.moveTo(x, cy - hh * 1.1); c.quadraticCurveTo(x + len * 0.025, cy, x, cy + hh * 1.1); c.stroke();
  }
  c.beginPath(); c.moveTo(-len / 2, cy + hh * 0.05); c.quadraticCurveTo(0, cy - hh * 0.05, len / 2, cy + hh * 0.05);
  c.strokeStyle = alpha("#FFFFFF", 0.28); c.lineWidth = Math.max(1, s * 0.04); c.stroke();
  if (dmg) hullDamage(c, G, dmg, col);
  c.restore();
  hullPath(c, L.form, G);
  line(c, INK, lw);
  // ein langer, schmaler Glanzstreif oben (kein Rundumglanz)
  c.beginPath(); c.moveTo(-len * 0.28, cy - hh * 0.72); c.quadraticCurveTo(len * 0.05, cy - hh * 0.92, len * 0.3, cy - hh * 0.7);
  line(c, "rgba(255,255,255,0.45)", Math.max(2, hh * 0.12));
  sideFin(c, L.form, G, col, lw);
  // Gondel mit Streben und Fenstern
  if (L.form !== "eisenwal") gondola(c, G, col, lw, L.kind === "boss");
  front(c, L, G, ph, lw);
  // Sensorauge vorn (wie bei den Ballons: Grauwerk-Bauart)
  const [ex, ey, er] = eyeAt(L, G);
  sensorEye(c, ex, ey, er, col, 1, !!o.blink);
  c.restore();
  // Schrift und Logo nicht spiegeln
  if (L.form === "aufseher") logo(c, F * -len * 0.12, cy + hh * 0.05, hh * 0.62);
  else grauwerkTag(c, F * -len * 0.36, cy + hh * 0.18, Math.max(16, s * 0.75), false);
}

/** Lage des Sensorauges (Nase rechts). */
function eyeAt(L: EnemyLook, G: ZepG): [number, number, number] {
  const x = L.form === "eisenwal" ? G.len * 0.36 : L.form === "netzweber" ? G.len * 0.34 : G.len * 0.33;
  return [x, G.cy - G.hh * 0.12, Math.max(4, G.hh * 0.3)];
}

/** Flicken, Dellen und (Stufe 2) ein aufgerissenes Segment mit sichtbarem Gerippe (im Rumpf-Clip). */
function hullDamage(c: Ctx, G: ZepG, dmg: number, col: string): void {
  const { len, hh, cy, s } = G;
  if (dmg >= 2) {
    // aufgerissenes Segment: dunkles Inneres, Gitterträger
    const x0 = -len * 0.22, w = len * 0.16;
    polygon(c, [x0, cy - hh * 0.75, x0 + w * 0.4, cy - hh * 0.95, x0 + w, cy - hh * 0.7, x0 + w * 0.85, cy - hh * 0.1, x0 + w * 1.05, cy + hh * 0.35, x0 + w * 0.3, cy + hh * 0.5, x0 - w * 0.1, cy]);
    c.fillStyle = "rgba(30,32,48,0.85)"; c.fill();
    c.save(); c.clip();
    c.strokeStyle = "#8D99AE"; c.lineWidth = Math.max(1, s * 0.05);
    for (let i = 0; i <= 4; i++) { const x = x0 + (i * w) / 4; c.beginPath(); c.moveTo(x, cy - hh); c.lineTo(x, cy + hh); c.stroke(); }
    for (let i = 0; i < 4; i++) { const x = x0 + (i * w) / 4; c.beginPath(); c.moveTo(x, cy - hh); c.lineTo(x + w / 4, cy + hh); c.stroke(); }
    c.restore();
    polygon(c, [x0, cy - hh * 0.75, x0 + w * 0.4, cy - hh * 0.95, x0 + w, cy - hh * 0.7, x0 + w * 0.85, cy - hh * 0.1, x0 + w * 1.05, cy + hh * 0.35, x0 + w * 0.3, cy + hh * 0.5, x0 - w * 0.1, cy]);
    line(c, INK, Math.max(1.2, s * 0.05));
  }
  const patches = dmg >= 2 ? [[0.12, -0.45, 0.3], [0.3, 0.35, -0.2], [-0.36, 0.4, 0.15], [0.02, 0.55, 0.05]] : [[0.12, -0.45, 0.3], [-0.3, 0.35, -0.2]];
  for (const [px, py, r] of patches) {
    c.save(); c.translate(px * len, cy + py * hh); c.rotate(r);
    const w = len * 0.07, h = hh * 0.32;
    rrect(c, -w / 2, -h / 2, w, h, h * 0.2);
    c.fillStyle = mix(col, "#F2E3C6", 0.65); c.fill(); c.lineWidth = Math.max(1, s * 0.035); c.strokeStyle = INK; c.stroke();
    c.setLineDash([2, 2]); rrect(c, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, h * 0.15); c.strokeStyle = alpha(INK, 0.55); c.lineWidth = 0.8; c.stroke(); c.setLineDash([]);
    c.restore();
  }
  // Dellen
  c.strokeStyle = alpha(INK, 0.5); c.lineWidth = Math.max(1, s * 0.035);
  for (const [px, py] of [[0.22, 0.05], [-0.1, -0.6]]) { c.beginPath(); c.arc(px * len, cy + py * hh, hh * 0.18, 0.3, Math.PI - 0.3); c.stroke(); }
}

/** Gondel unter dem Rumpf: Streben, Kabine, Fenster. */
function gondola(c: Ctx, G: ZepG, col: string, lw: number, big: boolean): void {
  const { gy, gw, gh, hh } = G;
  c.strokeStyle = INK; c.lineWidth = Math.max(1.4, lw * 0.5);
  for (const k of [-0.75, 0.75]) { c.beginPath(); c.moveTo(k * gw, gy - hh * 0.25); c.lineTo(k * gw * 0.85, gy + gh * 0.2); c.stroke(); }
  c.beginPath();
  c.moveTo(-gw, gy); c.lineTo(gw * 0.85, gy); c.quadraticCurveTo(gw * 1.12, gy + gh * 0.1, gw * 1.05, gy + gh * 0.6);
  c.quadraticCurveTo(gw * 0.9, gy + gh, gw * 0.5, gy + gh); c.lineTo(-gw * 0.8, gy + gh); c.quadraticCurveTo(-gw * 1.05, gy + gh * 0.9, -gw, gy);
  c.closePath();
  c.fillStyle = shade(col, -0.38); c.fill(); line(c, INK, lw * 0.8);
  const n = big ? 5 : 3, r = gh * 0.22;
  for (let i = 0; i < n; i++) {
    const x = -gw * 0.6 + (i * gw * 1.3) / Math.max(1, n - 1);
    ellipse(c, x, gy + gh * 0.45, r, r); c.fillStyle = "#FFE8C2"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
  }
}

/** Grauwerk-Firmenzeichen (Zahnrad mit „G“), groß auf dem Aufseher. */
function logo(c: Ctx, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, rr = i % 2 ? r : r * 1.2; if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath(); c.fillStyle = "#AEB6C4"; c.fill(); line(c, INK, Math.max(1.4, r * 0.12));
  ellipse(c, x, y, r * 0.72, r * 0.72); c.fillStyle = "#5C6378"; c.fill();
  c.beginPath(); c.arc(x, y, r * 0.42, -0.4, Math.PI * 1.75); c.moveTo(x + r * 0.42 * Math.cos(-0.4), y + r * 0.42 * Math.sin(-0.4) + r * 0.3); c.lineTo(x + r * 0.08, y + r * 0.06);
  line(c, "#E9ECEF", Math.max(1.4, r * 0.2));
}

// ---------- Form-Details ----------

/** Feste Teile hinter dem Rumpf (Masten, Kran, Schornstein, Netzarme, Ring hinten). */
function behind(c: Ctx, L: EnemyLook, G: ZepG, ph: number, lw: number): void {
  const { len, hh, cy, gy, gw, gh, s } = G;
  switch (L.form) {
    case "zeppelin-tor": {
      // Schildring (Ringantenne) um die Gondel: hintere Hälfte
      c.beginPath(); c.ellipse(0, gy + gh * 0.5, gw * 1.45, gh * 1.25, 0, Math.PI, Math.PI * 2);
      line(c, INK, lw * 1.2); line(c, "#8ECAE6", lw * 0.55);
      break;
    }
    case "zeppelin-werft": {
      // Kran oben: Fuß, Mast, Ausleger nach vorn, Seil mit Haken
      const bx = -len * 0.05, by = cy - hh * 0.92, mh = hh * 1.5;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - mh); line(c, INK, lw * 1.1); line(c, "#FFC93C", lw * 0.5);
      c.beginPath(); c.moveTo(bx, by - mh); c.lineTo(bx + len * 0.32, by - mh * 0.75); line(c, INK, lw); line(c, "#FFC93C", lw * 0.45);
      c.beginPath(); c.moveTo(bx, by - mh * 0.55); c.lineTo(bx + len * 0.2, by - mh * 0.8); line(c, INK, lw * 0.5);
      // Schirmkuppel hinten auf dem Rücken: Sender der Schildaura
      const kx = -len * 0.3, ky = cy - hh * 0.78, kr = hh * 0.5;
      c.beginPath(); c.arc(kx, ky, kr, Math.PI, 0); c.closePath();
      c.fillStyle = "rgba(142,202,230,0.75)"; c.fill(); line(c, INK, lw * 0.7);
      for (const a of [-0.6, 0, 0.6]) { c.beginPath(); c.moveTo(kx, ky - kr); c.quadraticCurveTo(kx + Math.sin(a) * kr * 1.1, ky - kr * 0.5, kx + Math.sin(a) * kr, ky); line(c, alpha("#FFFFFF", 0.7), Math.max(1, lw * 0.25)); }
      const hx = bx + len * 0.3, hy = by - mh * 0.76;
      c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx, hy + mh * 0.55); line(c, INK, Math.max(1, lw * 0.3));
      c.beginPath(); c.arc(hx, hy + mh * 0.62, hh * 0.1, -Math.PI / 2, Math.PI * 0.9); line(c, INK, Math.max(1.4, lw * 0.4));
      break;
    }
    case "zeppelin-schalt": {
      // Funkmast hinten, Radarmast vorn (Schüssel dreht im Overlay)
      const fx = -len * 0.12, fy = cy - hh * 0.95, fh = hh * 1.5;
      c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - fh); line(c, INK, lw * 0.9); line(c, "#B8C0CC", lw * 0.4);
      for (const k of [0.45, 0.72]) { c.beginPath(); c.moveTo(fx - hh * 0.25 * (1 - k * 0.4), fy - fh * k); c.lineTo(fx + hh * 0.25 * (1 - k * 0.4), fy - fh * k); line(c, INK, lw * 0.5); }
      const rx = len * 0.14, ry = cy - hh * 0.92;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx, ry - hh * 0.75); line(c, INK, lw * 0.9); line(c, "#B8C0CC", lw * 0.4);
      break;
    }
    case "aufseher": {
      // hoher Funkmast mit Querstreben
      const mx = len * 0.05, my = cy - hh * 0.98, mh = hh * 2.1;
      c.beginPath(); c.moveTo(mx, my); c.lineTo(mx, my - mh); line(c, INK, lw * 0.9); line(c, "#B8C0CC", lw * 0.4);
      for (const k of [0.35, 0.6, 0.82]) { c.beginPath(); c.moveTo(mx - hh * 0.35 * (1 - k * 0.5), my - mh * k); c.lineTo(mx + hh * 0.35 * (1 - k * 0.5), my - mh * k); line(c, INK, lw * 0.45); }
      if (ph >= 1) {
        // Auftrag: Richtantenne am Mast
        c.beginPath(); c.ellipse(mx + hh * 0.3, my - mh * 0.6, hh * 0.12, hh * 0.32, 0, -Math.PI / 2, Math.PI / 2); c.closePath();
        c.fillStyle = "#DDE3EE"; c.fill(); line(c, INK, lw * 0.4);
      }
      break;
    }
    case "schmelzer": {
      // Schornstein oben, hinten
      const sx = -len * 0.14, sy = cy - hh * 0.9, w = hh * 0.42, h = hh * 1.05;
      c.beginPath(); c.moveTo(sx - w / 2, sy + hh * 0.2); c.lineTo(sx - w * 0.42, sy - h); c.lineTo(sx + w * 0.42, sy - h); c.lineTo(sx + w / 2, sy + hh * 0.2); c.closePath();
      c.fillStyle = "#5C4B51"; c.fill(); line(c, INK, lw);
      rrect(c, sx - w * 0.55, sy - h - hh * 0.12, w * 1.1, hh * 0.18, hh * 0.05); c.fillStyle = ph >= 2 ? "#FF7A3D" : "#3A3136"; c.fill(); line(c, INK, lw * 0.7);
      for (const k of [0.35, 0.65]) { c.beginPath(); c.moveTo(sx - w * 0.45, sy - h * k); c.lineTo(sx + w * 0.45, sy - h * k); line(c, alpha("#FFC93C", 0.8), Math.max(1, hh * 0.06)); }
      break;
    }
    case "netzweber": {
      // drei Netzarme unter dem Rumpf (Gelenke wie Spinnenbeine)
      for (const [x0, k] of [[-0.25, -1], [-0.08, -0.6], [0.1, 0.4]]) {
        const ax = x0 * len, ay = cy + hh * 0.75, kx = ax + k * len * 0.06, ky = ay + hh * 0.75, ex = kx + k * len * 0.03, ey = ky + hh * 0.7;
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.lineTo(ex, ey); line(c, INK, lw * 1.1); line(c, "#3A345E", lw * 0.5);
        ellipse(c, kx, ky, hh * 0.08, hh * 0.08); c.fillStyle = "#8D99AE"; c.fill();
      }
      break;
    }
  }
  void s;
}

/** Muster und Teile auf der Rumpfhaut (im Rumpf-Clip). */
function hullSkin(c: Ctx, L: EnemyLook, G: ZepG, ph: number): void {
  const { len, hh, cy, s } = G;
  const col = L.color;
  switch (L.form) {
    case "zeppelin-seil": {
      // Tarnfolie: schräge, schimmernde Bahnen
      for (let i = -6; i <= 6; i++) {
        const x = i * len * 0.09;
        polygon(c, [x, cy - hh, x + len * 0.045, cy - hh, x - len * 0.06, cy + hh, x - len * 0.105, cy + hh]);
        c.fillStyle = i % 2 ? "rgba(255,255,255,0.13)" : "rgba(40,60,40,0.16)"; c.fill();
      }
      break;
    }
    case "zeppelin-werft": {
      // Warnband vorn (Werft)
      const x0 = len * 0.12, w = len * 0.07;
      c.fillStyle = "#FFC93C"; c.fillRect(x0, cy - hh, w, hh * 2);
      c.save(); c.beginPath(); c.rect(x0, cy - hh, w, hh * 2); c.clip();
      c.fillStyle = INK;
      for (let k = -10; k < 10; k++) polygon(c, [x0, cy + k * hh * 0.3, x0 + w, cy + k * hh * 0.3 - w, x0 + w, cy + k * hh * 0.3 - w + hh * 0.15, x0, cy + k * hh * 0.3 + hh * 0.15]), c.fill();
      c.restore();
      break;
    }
    case "zeppelin-schalt": {
      // Leiterbahnen
      c.strokeStyle = alpha("#19D3C5", 0.45); c.lineWidth = Math.max(1, s * 0.035);
      for (const [x0, y0, x1, y1] of [[-0.3, -0.4, -0.05, -0.4], [-0.05, -0.4, 0.05, -0.15], [-0.2, 0.3, 0.15, 0.3], [0.15, 0.3, 0.22, 0.05]]) {
        c.beginPath(); c.moveTo(x0 * len, cy + y0 * hh); c.lineTo(x1 * len, cy + y1 * hh); c.stroke();
        ellipse(c, x1 * len, cy + y1 * hh, s * 0.05, s * 0.05); c.fillStyle = "#19D3C5"; c.fill();
      }
      break;
    }
    case "eisenwal": {
      // Panzerplatten in Reihen; ab Phase 2 fehlen Platten (Bolzenlöcher sichtbar)
      const pw = len * 0.075, phh = hh * 0.34;
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) {
        const px = -len * 0.4 + i * pw * 0.95 + (r % 2 ? pw * 0.45 : 0), py = cy - hh * 0.85 + r * phh * 1.15;
        if (px > len * 0.42) continue;
        const missing = ph >= 1 && (i * 7 + r * 3) % (ph >= 3 ? 2 : 3) === 0;
        if (missing) {
          for (const dx of [0.25, 0.75]) { ellipse(c, px + pw * dx, py + phh * 0.5, s * 0.03, s * 0.03); c.fillStyle = alpha(INK, 0.6); c.fill(); }
          continue;
        }
        rrect(c, px, py, pw, phh, phh * 0.18);
        c.fillStyle = mix(col, "#AEB6C2", 0.35); c.fill(); c.lineWidth = 1; c.strokeStyle = alpha(INK, 0.6); c.stroke();
        ellipse(c, px + pw * 0.2, py + phh * 0.3, s * 0.025, s * 0.025); c.fillStyle = "#DDE3EE"; c.fill();
      }
      // Maul
      c.beginPath(); c.moveTo(len * 0.52, cy + hh * 0.2); c.quadraticCurveTo(len * 0.42, cy + hh * 0.42, len * 0.28, cy + hh * 0.38);
      line(c, INK, Math.max(1.6, s * 0.06));
      if (ph >= 3) { c.fillStyle = "rgba(255,77,79,0.14)"; c.fillRect(-len, cy - hh, len * 2, hh * 2); }
      break;
    }
    case "netzweber": {
      // Spinnennetz-Muster auf dem Hinterleib
      const hx = -len * 0.22, hy = cy - hh * 0.05;
      c.strokeStyle = alpha("#E9ECEF", 0.6); c.lineWidth = Math.max(1, s * 0.03);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a) * len * 0.3, hy + Math.sin(a) * hh * 1.2); c.stroke(); }
      for (const r of [0.3, 0.55, 0.8]) {
        c.beginPath();
        for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI * 2, x = hx + Math.cos(a) * len * 0.3 * r, y = hy + Math.sin(a) * hh * 1.2 * r; if (i) c.quadraticCurveTo((x + hx) / 2 + Math.cos(a) * len * 0.1 * r, (y + hy) / 2 + Math.sin(a) * hh * 0.4 * r, x, y); else c.moveTo(x, y); }
        c.stroke();
      }
      if (ph >= 1) {
        // Brut-Luke offen: kleine Höhenballons schauen heraus
        const lx = len * 0.02, ly = cy + hh * 0.55;
        ellipse(c, lx, ly, len * 0.07, hh * 0.22); c.fillStyle = "#1E1B33"; c.fill();
        for (const dx of [-0.035, 0.03]) { ellipse(c, lx + dx * len, ly - hh * 0.02, hh * 0.13, hh * 0.17); c.fillStyle = "#4CC9F0"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); }
      }
      break;
    }
    case "schmelzer": {
      // glühender Bauch, je Phase heller; ab Phase 3 glühende Risse
      const a = [0.35, 0.5, 0.65, 0.85][ph] ?? 0.35;
      const g = c.createLinearGradient(0, cy, 0, cy + hh);
      g.addColorStop(0, "rgba(255,122,61,0)"); g.addColorStop(0.6, `rgba(255,122,61,${a})`); g.addColorStop(1, `rgba(255,224,102,${a})`);
      c.fillStyle = g; c.fillRect(-len, cy, len * 2, hh * 1.1);
      // Nietenreihe
      for (let i = -6; i <= 6; i++) { ellipse(c, i * len * 0.07, cy - hh * 0.35, s * 0.03, s * 0.03); c.fillStyle = "#3A3136"; c.fill(); }
      if (ph >= 3) {
        for (const pts of [[-0.35, -0.6, -0.25, -0.2, -0.3, 0.3], [0.05, -0.75, 0.15, -0.35, 0.08, 0.1], [0.3, -0.3, 0.38, 0.2]]) {
          c.beginPath();
          for (let k = 0; k < pts.length; k += 2) { const x = pts[k] * len, y = cy + pts[k + 1] * hh; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
          line(c, "rgba(255,122,61,0.35)", s * 0.2); line(c, "#FF7A3D", s * 0.08); line(c, "#FFE066", s * 0.03);
        }
      }
      break;
    }
    case "aufseher": {
      // goldene Zierlinie, Kommandobrücke vorn
      c.beginPath(); c.moveTo(-len / 2, cy + hh * 0.38); c.quadraticCurveTo(0, cy + hh * 0.3, len / 2, cy + hh * 0.38);
      line(c, "#FFC93C", Math.max(2, hh * 0.1));
      if (ph >= 3) {
        // Notprotokoll: rote Warnstreifen
        for (let i = -5; i <= 5; i++) { polygon(c, [i * len * 0.08, cy + hh * 0.55, i * len * 0.08 + len * 0.035, cy + hh * 0.55, i * len * 0.08 + len * 0.005, cy + hh * 0.9, i * len * 0.08 - len * 0.03, cy + hh * 0.9]); c.fillStyle = "rgba(255,77,79,0.75)"; c.fill(); }
      }
      break;
    }
  }
}

/** Feste Teile vor dem Rumpf (Ring vorne, Winden, Arme, Werfer, Brenner, Lampen). */
function front(c: Ctx, L: EnemyLook, G: ZepG, ph: number, lw: number): void {
  const { len, hh, cy, gy, gw, gh, s } = G;
  switch (L.form) {
    case "zeppelin-tor": {
      c.beginPath(); c.ellipse(0, gy + gh * 0.5, gw * 1.45, gh * 1.25, 0, 0, Math.PI);
      line(c, INK, lw * 1.2); line(c, "#8ECAE6", lw * 0.55);
      for (const a of [0.35, Math.PI / 2, Math.PI - 0.35]) { ellipse(c, Math.cos(a) * gw * 1.45, gy + gh * 0.5 + Math.sin(a) * gh * 1.25, s * 0.08, s * 0.08); c.fillStyle = "#BDE8FF"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); }
      break;
    }
    case "zeppelin-seil": {
      // Seilwinden an der Gondel, Düse darunter
      for (const k of [-1, 1]) {
        const wx = k * gw * 1.15, wy = gy + gh * 0.45, r = gh * 0.55;
        ellipse(c, wx, wy, r, r); c.fillStyle = "#8D99AE"; c.fill(); line(c, INK, lw * 0.6);
        ellipse(c, wx, wy, r * 0.55, r * 0.55); c.fillStyle = "#C9A66B"; c.fill(); line(c, alpha(INK, 0.6), 1);
        c.beginPath(); c.moveTo(wx, wy + r * 0.55); c.quadraticCurveTo(wx + k * r, wy + r * 2.2, wx + k * r * 0.4, wy + r * 3); line(c, "#C9A66B", Math.max(1, s * 0.04));
      }
      polygon(c, [-gw * 0.15, gy + gh, gw * 0.15, gy + gh, gw * 0.26, gy + gh * 1.5, -gw * 0.26, gy + gh * 1.5]);
      c.fillStyle = "#8D99AE"; c.fill(); line(c, INK, lw * 0.6);
      break;
    }
    case "zeppelin-werft": {
      // Reparaturarm unter der Gondel mit Schraubenschlüssel
      const ax = gw * 0.6, ay = gy + gh;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + gw * 0.5, ay + gh * 0.9); c.lineTo(ax + gw * 0.95, ay + gh * 0.5); line(c, INK, lw); line(c, "#FFC93C", lw * 0.45);
      ellipse(c, ax + gw * 0.5, ay + gh * 0.9, s * 0.07, s * 0.07); c.fillStyle = "#8D99AE"; c.fill();
      c.beginPath(); c.arc(ax + gw * 1.05, ay + gh * 0.42, gh * 0.25, 0.8, Math.PI * 2 - 0.8); line(c, INK, lw * 0.6); line(c, "#B8C0CC", lw * 0.3);
      break;
    }
    case "zeppelin-schalt": {
      // Anzeige-Rahmen an der Gondel (das Symbol zeichnet das Overlay)
      rrect(c, gw * 1.05, gy - gh * 0.1, gh * 1.3, gh * 1.2, gh * 0.2); c.fillStyle = "#FFF6E5"; c.fill(); line(c, INK, lw * 0.6);
      break;
    }
    case "eisenwal": {
      // Bauch-Gondel als Kiel, Ballast-Luke (ab Phase 1 offen mit Sandsäcken), Brenner hinten (ab Phase 2)
      rrect(c, -len * 0.12, cy + hh * 0.86, len * 0.3, gh * 0.9, gh * 0.3); c.fillStyle = shade(L.color, -0.4); c.fill(); line(c, INK, lw * 0.8);
      for (let i = 0; i < 4; i++) { ellipse(c, -len * 0.08 + i * len * 0.07, cy + hh * 0.86 + gh * 0.45, gh * 0.18, gh * 0.18); c.fillStyle = "#FFE8C2"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); }
      if (ph >= 1) {
        const lx = -len * 0.28, ly = cy + hh * 0.72;
        polygon(c, [lx - len * 0.05, ly, lx + len * 0.05, ly, lx + len * 0.07, ly + hh * 0.35, lx - len * 0.03, ly + hh * 0.42]);
        c.fillStyle = "#1E2030"; c.fill(); line(c, INK, lw * 0.6);
        for (const dx of [-0.02, 0.025]) { rrect(c, lx + dx * len - hh * 0.1, ly + hh * 0.1, hh * 0.2, hh * 0.17, hh * 0.05); c.fillStyle = "#B08968"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); }
      }
      if (ph >= 2) for (const dy of [-0.35, 0.35]) {
        const bx = -len * 0.44, by = cy + dy * hh;
        polygon(c, [bx + len * 0.04, by - hh * 0.12, bx + len * 0.04, by + hh * 0.12, bx - len * 0.02, by + hh * 0.18, bx - len * 0.02, by - hh * 0.18]);
        c.fillStyle = "#5C6378"; c.fill(); line(c, INK, lw * 0.6);
      }
      if (ph >= 3) warnLamps(c, [[-0.1, -1.0], [0.12, -1.02]], G, lw);
      break;
    }
    case "netzweber": {
      // zwei Netzwerfer vorn unten
      for (const k of [0, 1]) {
        const tx = len * (0.12 + k * 0.1), ty = cy + hh * (0.55 - k * 0.05);
        c.save(); c.translate(tx, ty); c.rotate(0.45);
        rrect(c, -hh * 0.12, -hh * 0.15, hh * 0.75, hh * 0.3, hh * 0.1); c.fillStyle = "#3A345E"; c.fill(); line(c, INK, lw * 0.6);
        ellipse(c, hh * 0.63, 0, hh * 0.06, hh * 0.13); c.fillStyle = "#E9ECEF"; c.fill();
        c.restore();
      }
      if (ph >= 2) {
        // Netzkokon: Netz spannt sich über den Rumpf
        c.save(); hullPath(c, L.form, G); c.clip();
        c.strokeStyle = "rgba(233,236,239,0.7)"; c.lineWidth = Math.max(1, s * 0.035);
        for (let i = -10; i <= 10; i++) { c.beginPath(); c.moveTo(i * len * 0.06, cy - hh); c.lineTo(i * len * 0.06 + hh * 1.2, cy + hh); c.stroke(); c.beginPath(); c.moveTo(i * len * 0.06, cy - hh); c.lineTo(i * len * 0.06 - hh * 1.2, cy + hh); c.stroke(); }
        c.restore();
      }
      if (ph >= 3) {
        // Spinnfäden hängen herab, rote Augenlichter
        for (const x of [-0.32, -0.12, 0.2]) { c.beginPath(); c.moveTo(x * len, cy + hh * 0.8); c.lineTo(x * len + 2, cy + hh * 2.3); line(c, "rgba(233,236,239,0.85)", 1.2); ellipse(c, x * len + 2, cy + hh * 2.3, 2.2, 2.8); c.fillStyle = "#E9ECEF"; c.fill(); }
        for (const [x, y] of [[0.4, -0.38], [0.44, -0.2], [0.37, -0.55]]) { ellipse(c, x * len, cy + y * hh, s * 0.05, s * 0.05); c.fillStyle = "#FF4D4F"; c.fill(); }
      }
      break;
    }
    case "schmelzer": {
      if (ph >= 1) {
        // Glutschleppe: glühende Tropfen am Bauch
        for (const [x, l] of [[-0.25, 0.5], [0.0, 0.7], [0.2, 0.45]]) {
          const dx = x * len, dy = cy + hh * 0.95;
          rrect(c, dx - hh * 0.07, dy - hh * 0.1, hh * 0.14, hh * l, hh * 0.07); c.fillStyle = "#FF7A3D"; c.fill();
          ellipse(c, dx, dy + hh * l - hh * 0.05, hh * 0.1, hh * 0.12); c.fillStyle = "#FFE066"; c.fill();
        }
      }
      if (ph >= 3) warnLamps(c, [[0.08, -0.98], [0.25, -0.9]], G, lw);
      break;
    }
    case "aufseher": {
      // Kommandobrücke oben vorn mit Fensterband
      const bx = len * 0.12, by = cy - hh * 0.95;
      rrect(c, bx, by - hh * 0.35, len * 0.16, hh * 0.45, hh * 0.15); c.fillStyle = shade(L.color, -0.2); c.fill(); line(c, INK, lw * 0.7);
      rrect(c, bx + len * 0.015, by - hh * 0.26, len * 0.13, hh * 0.16, hh * 0.06); c.fillStyle = "#BDE8FF"; c.fill();
      // Anzeige-Fenster für die Wechselpanzerung (Symbol im Overlay)
      rrect(c, len * 0.18, cy - hh * 0.1, hh * 0.7, hh * 0.62, hh * 0.12); c.fillStyle = "#FFF6E5"; c.fill(); line(c, INK, lw * 0.6);
      if (ph >= 2) {
        // Systemsperre: violette Schlosslampen
        for (let i = 0; i < 4; i++) {
          const lx = -len * 0.3 + i * len * 0.1, ly = cy - hh * 0.45;
          ellipse(c, lx, ly, hh * 0.1, hh * 0.1); c.fillStyle = "#9B5DE5"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
          c.beginPath(); c.arc(lx, ly - hh * 0.06, hh * 0.05, Math.PI, 0); c.strokeStyle = "#FFFFFF"; c.lineWidth = 1; c.stroke();
        }
      }
      if (ph >= 3) warnLamps(c, [[-0.05, -1.0], [0.3, -0.92], [-0.3, -0.95]], G, lw);
      break;
    }
  }
}

/** Rote Warnlampen auf dem Rücken (Kuppeln; das Blinken macht das Overlay). */
function warnLamps(c: Ctx, at: number[][], G: ZepG, lw: number): void {
  for (const [x, y] of at) {
    const px = x * G.len, py = G.cy + y * G.hh;
    c.beginPath(); c.arc(px, py, G.hh * 0.13, Math.PI, 0); c.closePath(); c.fillStyle = "#B0122B"; c.fill(); line(c, INK, lw * 0.5);
  }
}

// ---------- Live-Teile (jedes Frame) ----------

/** Propeller-Positionen (x, y, Radius) bei Nase rechts. */
function props(L: EnemyLook, G: ZepG): number[][] {
  const { len, hh, cy, gy, gw, gh } = G;
  const list = [[-len * 0.53, cy, hh * 0.42]];
  if (L.kind === "boss" || L.form === "zeppelin-werft" || L.form === "zeppelin-schalt") list.push([-gw * 1.15, gy + gh * 0.45, gh * 0.8]);
  // Eisenwal: kein Heckpropeller (die Fluke sitzt dort), dafür zwei Bauchpropeller am Kiel
  if (L.form === "eisenwal") { list.length = 0; list.push([-len * 0.19, cy + hh * 0.86 + gh * 0.45, gh * 1.05], [len * 0.23, cy + hh * 0.86 + gh * 0.45, gh * 1.05]); }
  return list;
}

export interface ZepLive {
  now: number; spd: number; phase: number; id: number;
  /** Aktuelle Immunität (Schaltwächter, Aufseher). */
  immun?: string;
  /** Eingefroren oder gehackt: Propeller stehen, Lichter aus. */
  still: boolean;
  /** Sensorauge kurz geschlossen (live gezeichnet, damit es kein eigenes Sprite braucht). */
  blink?: boolean;
}

/** Propeller (drehen schneller bei mehr Tempo), Positionslichter, Radar, Funkringe, Anzeigen. Ursprung Bodenpunkt. */
export function zeppelinOverlay(c: Ctx, L: EnemyLook, F: number, v: ZepLive): void {
  const G = zeppelinGeom(L);
  const { len, hh, cy, gy, gw, gh, s } = G;
  const t = v.now + v.id * 0.37;
  c.save();
  c.scale(F, 1);
  // Propeller: Scheibe von der Seite, zwei Blätter
  const spin = v.still ? 0 : t * (9 + v.spd * 14);
  for (const [px, py, r] of props(L, G)) {
    c.beginPath(); c.moveTo(px + r * 0.3, py); c.lineTo(px, py); c.strokeStyle = INK; c.lineWidth = Math.max(1.4, s * 0.05); c.stroke();
    ellipse(c, px, py, r * 0.22, r); c.fillStyle = "rgba(221,227,238,0.35)"; c.fill();
    for (const off of [0, Math.PI]) {
      const a = spin + off, by = Math.sin(a) * r, bx = Math.cos(a) * r * 0.18;
      c.beginPath(); c.moveTo(px, py); c.lineTo(px + bx, py + by); c.strokeStyle = INK; c.lineWidth = Math.max(2, s * 0.08); c.lineCap = "round"; c.stroke();
      c.strokeStyle = "#B8C0CC"; c.lineWidth = Math.max(1, s * 0.035); c.stroke();
    }
    ellipse(c, px, py, Math.max(1.5, r * 0.15), Math.max(1.5, r * 0.15)); c.fillStyle = "#5C6378"; c.fill();
  }
  if (v.blink) { const [ex, ey, er] = eyeAt(L, G); sensorEye(c, ex, ey, er, L.color, 1, true); }
  // Positionslichter: Heck weiß, Nase grün, Bauch rot blinkend
  const blink = !v.still && (t * 1.2) % 1 < 0.18;
  const dot = (x: number, y: number, r: number, col: string, glow: boolean) => {
    if (glow) { ellipse(c, x, y, r * 2.6, r * 2.6); c.fillStyle = alpha(col, 0.3); c.fill(); }
    ellipse(c, x, y, r, r); c.fillStyle = col; c.fill(); c.lineWidth = 0.8; c.strokeStyle = INK; c.stroke();
  };
  dot(-len * 0.5 + 2, cy, Math.max(1.6, hh * 0.07), "#FFF6E5", false);
  dot(len * 0.47, cy + hh * 0.2, Math.max(1.6, hh * 0.07), "#2FBF71", false);
  const belly = L.form === "eisenwal" ? cy + hh * 0.86 + gh * 0.9 : gy + gh;
  dot(0, belly + 1, Math.max(1.8, hh * 0.08), blink ? "#FF4D4F" : "#8A2A20", blink);
  // Warnlampen blinken in der letzten Phase
  if (L.kind === "boss" && v.phase >= 3 && !v.still && (t * 3) % 1 < 0.5) {
    const at = L.form === "eisenwal" ? [[-0.1, -1.0], [0.12, -1.02]] : L.form === "schmelzer" ? [[0.08, -0.98], [0.25, -0.9]] : L.form === "aufseher" ? [[-0.05, -1.0], [0.3, -0.92], [-0.3, -0.95]] : [];
    for (const [x, y] of at) dot(x * len, cy + y * hh - hh * 0.05, hh * 0.08, "#FF4D4F", true);
  }
  // Brenner des Eisenwals (ab Phase 2)
  if (L.form === "eisenwal" && v.phase >= 2 && !v.still) for (const dy of [-0.35, 0.35]) {
    const bx = -len * 0.46, by = cy + dy * hh, f = hh * (0.35 + 0.12 * Math.sin(t * 30 + dy * 9)) * (v.phase >= 3 ? 1.6 : 1);
    c.beginPath(); c.moveTo(bx, by - hh * 0.12); c.quadraticCurveTo(bx - f * 1.5, by, bx, by + hh * 0.12); c.closePath(); c.fillStyle = "rgba(255,122,61,0.85)"; c.fill();
    c.beginPath(); c.moveTo(bx, by - hh * 0.06); c.quadraticCurveTo(bx - f * 0.8, by, bx, by + hh * 0.06); c.closePath(); c.fillStyle = "#FFE066"; c.fill();
  }
  // Schornstein-Glut des Schmelzers (ab Phase 2)
  if (L.form === "schmelzer" && v.phase >= 2 && !v.still) {
    const sx = -len * 0.14, sy = cy - hh * 0.9 - hh * 1.17, f = hh * (0.4 + 0.15 * Math.sin(t * 22));
    c.beginPath(); c.moveTo(sx - hh * 0.18, sy); c.quadraticCurveTo(sx, sy - f * 1.6, sx + hh * 0.18, sy); c.closePath(); c.fillStyle = "rgba(255,122,61,0.85)"; c.fill();
    c.beginPath(); c.moveTo(sx - hh * 0.09, sy); c.quadraticCurveTo(sx, sy - f, sx + hh * 0.09, sy); c.closePath(); c.fillStyle = "#FFE066"; c.fill();
  }
  // Radarschüssel des Schaltwächters dreht sich
  if (L.form === "zeppelin-schalt") {
    const rx = len * 0.14, ry = cy - hh * 0.92 - hh * 0.75, k = v.still ? 1 : Math.cos(t * 2.2);
    c.beginPath(); c.ellipse(rx, ry, Math.max(1, Math.abs(k) * hh * 0.45), hh * 0.2, 0, 0, Math.PI * 2);
    c.fillStyle = k > 0 ? "#DDE3EE" : "#8D99AE"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = INK; c.stroke();
  }
  // Funkringe am Mast des Aufsehers (Auftrag, ab Phase 2)
  if (L.form === "aufseher" && v.phase >= 1 && !v.still) {
    const mx = len * 0.05 + hh * 0.3, my = cy - hh * 0.98 - hh * 2.1 * 0.6;
    for (let i = 0; i < 2; i++) {
      const k = (t * 0.8 + i * 0.5) % 1;
      c.beginPath(); c.arc(mx, my, hh * (0.3 + k * 1.1), -0.6, 0.6); c.strokeStyle = alpha("#19D3C5", 1 - k); c.lineWidth = 2; c.stroke();
    }
  }
  c.restore();
  // Immunitäts-Anzeige (nicht gespiegelt): Schaltwächter an der Gondel, Aufseher am Rumpf
  if (v.immun && (L.form === "zeppelin-schalt" || L.form === "aufseher")) {
    const [sx, sy, sz] = L.form === "zeppelin-schalt" ? [F * (gw * 1.05 + gh * 0.65), gy + gh * 0.5, gh * 1.05] : [F * (len * 0.18 + hh * 0.35), cy + hh * 0.21, hh * 0.55];
    drawIcon(c, v.immun, sx, sy, sz);
  }
}

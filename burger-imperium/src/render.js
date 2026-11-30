// =============================================================================
// render.js – eigene Render-Schicht: Canvas, Kamera, 2,5D-Projektion,
// Quader mit drei Flächen, Schatten, Figuren, Gegenstände, Icons, Boden-Cache.
// Alles wird mit Canvas-Pfaden selbst gezeichnet (keine Bild-Assets).
// =============================================================================
import { VIEW, PALETTE, INGREDIENTS } from './config.js';
import { clamp, lerp } from './anim.js';

const P = PALETTE;
const GY = VIEW.GY;
const LINE = P.uiDunkel;

// ---------------------------------------------------------------------------
// Farb-Hilfen
// ---------------------------------------------------------------------------
function hexToRgb(h) {
  if (h[0] !== '#') return [200, 200, 200];
  if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return toHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t));
}
export const lighten = (c, t) => mix(c, '#ffffff', t);
export const darken = (c, t) => mix(c, '#1b1c2e', t);
const shadeCache = new Map();
export function shade(base) {
  let s = shadeCache.get(base);
  if (!s) {
    s = { top: lighten(base, 0.24), front: base, side: darken(base, 0.24), stripe: lighten(base, 0.5), line: LINE };
    shadeCache.set(base, s);
  }
  return s;
}

// Deterministischer Zufall (für Boden-Details, damit Kacheln stabil bleiben)
export function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177 | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------
// Renderer
// ---------------------------------------------------------------------------
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = 1; this.w = 1; this.h = 1;
    this.zoom = 1; this.zoomMul = 1;
    this.cam = { x: 0, y: 0 };
    this.shake = { x: 0, y: 0 };
    this.quality = 1;          // 1 = hoch, 0.5 = niedrig (Schatten/Partikel)
    this.chunks = new Map();
    this.chunkKey = '';
    this.spriteCache = new Map();
    this.spriteScale = 0;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, VIEW.DPR_MAX);
    // sichtbare Höhe (iOS Safari: ohne Browserleisten)
    const vv = window.visualViewport;
    const w = Math.max(1, Math.round(vv ? vv.width : window.innerWidth)), h = Math.max(1, Math.round(vv ? Math.max(vv.height, window.innerHeight * 0.5) : window.innerHeight));
    if (w === this.w && h === this.h && dpr === this.dpr) return false;
    this.dpr = dpr; this.w = w; this.h = h;
    // Größe nur setzen, wenn sie sich ändert (kein Flackern)
    const cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (this.canvas.width !== cw) this.canvas.width = cw;
    if (this.canvas.height !== ch) this.canvas.height = ch;
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    const tiles = clamp(Math.min(w, h) / 62, VIEW.VIEW_TILES_MIN, VIEW.VIEW_TILES_MAX);
    this.baseZoom = clamp(Math.min(w, h) / (tiles * VIEW.TILE), VIEW.ZOOM_MIN, VIEW.ZOOM_MAX);
    this.zoom = this.baseZoom * this.zoomMul;
    return true;
  }

  setZoomMul(m) { this.zoomMul = m; this.zoom = this.baseZoom * m; }

  // Sichtbarer Weltbereich (Boden)
  viewRect(pad = 0) {
    const hw = this.w / 2 / this.zoom, hh = this.h / 2 / this.zoom / GY;
    return { x0: this.cam.x - hw - pad, x1: this.cam.x + hw + pad, y0: this.cam.y - hh - pad, y1: this.cam.y + hh + pad + 160 };
  }

  // Welt -> Bildschirm (CSS-Pixel)
  toScreen(x, y, z = 0) {
    const ox = z * this.k(x);
    return {
      x: (x + ox - this.cam.x) * this.zoom + this.w / 2 + this.shake.x,
      y: (y * GY - z - this.cam.y * GY) * this.zoom + this.h / 2 + this.shake.y,
    };
  }
  // Bildschirm -> Boden
  toWorld(sx, sy) {
    return { x: (sx - this.w / 2) / this.zoom + this.cam.x, y: ((sy - this.h / 2) / this.zoom + this.cam.y * GY) / GY };
  }

  // Transformation für Weltzeichnung: Punkt (x, y, z) -> (x + Persp, y*GY - z)
  beginWorld() {
    const c = this.ctx, s = this.dpr * this.zoom;
    c.setTransform(s, 0, 0, s, this.dpr * (this.w / 2 - this.cam.x * this.zoom + this.shake.x), this.dpr * (this.h / 2 - this.cam.y * GY * this.zoom + this.shake.y));
  }
  beginScreen() { this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); }

  // Perspektivischer Versatz für Höhe z bei Weltposition x
  // Feste Schrägsicht (SKEW: Oberseite leicht nach links, rechte Seitenfläche sichtbar)
  // plus etwas Perspektive zum Bildrand hin
  px(x, z) { return x + z * this.k(x); }
  k(x) { return (x - this.cam.x) * VIEW.PERSP + VIEW.SKEW; }

  // -------------------------------------------------------------------------
  // Quader mit drei sichtbaren Flächen
  // x,y,w,d = Grundfläche, h = Höhe, z0 = Sockelhöhe
  // opt: { alpha, top(ctx,w,dd), front(ctx,w,h), noOutline, stripe, round }
  // -------------------------------------------------------------------------
  box(x, y, w, d, h, color, opt = {}) {
    const c = this.ctx;
    const col = typeof color === 'string' ? shade(color) : color;
    const z0 = opt.z0 || 0;
    const kk = this.k(x + w / 2);
    const ox0 = z0 * kk, ox1 = (z0 + h) * kk;
    const yb = (y + d) * GY - z0, yt = y * GY - z0;
    const BFLx = x + ox0, BFRx = x + w + ox0;
    const TFLx = x + ox1, TFRx = x + w + ox1;
    const TY = yb - h, TBY = yt - h;
    if (opt.alpha != null && opt.alpha < 1) { c.save(); c.globalAlpha *= opt.alpha; }
    c.lineJoin = 'round'; c.lineCap = 'round';
    const dx = ox1 - ox0;
    // Seitenfläche
    if (Math.abs(dx) > 0.3) {
      c.fillStyle = col.side;
      c.beginPath();
      if (dx < 0) { c.moveTo(BFRx, yb); c.lineTo(TFRx, TY); c.lineTo(TFRx, TBY); c.lineTo(BFRx, yt); }
      else { c.moveTo(BFLx, yb); c.lineTo(TFLx, TY); c.lineTo(TFLx, TBY); c.lineTo(BFLx, yt); }
      c.closePath(); c.fill();
    }
    // Vorderseite
    if (h > 0.5) {
      c.fillStyle = col.front;
      c.beginPath(); c.moveTo(BFLx, yb); c.lineTo(BFRx, yb); c.lineTo(TFRx, TY); c.lineTo(TFLx, TY); c.closePath(); c.fill();
      if (opt.front) {
        c.save();
        c.transform(1, 0, h > 0 ? -dx / h : 0, 1, TFLx, TY);
        opt.front(c, w, h);
        c.restore();
      }
      // Glanzkante oben an der Vorderseite
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.beginPath(); c.moveTo(TFLx, TY); c.lineTo(TFRx, TY); c.lineTo(TFRx - dx * 0.12, TY + h * 0.12); c.lineTo(TFLx - dx * 0.12, TY + h * 0.12); c.closePath(); c.fill();
    }
    // Oberseite
    const dd = d * GY;
    c.fillStyle = col.top;
    c.fillRect(TFLx, TBY, w, dd);
    if (opt.top) { c.save(); c.translate(TFLx, TBY); opt.top(c, w, dd); c.restore(); }
    if (opt.stripe !== false && dd > 6) {
      c.fillStyle = col.stripe;
      c.globalAlpha *= 0.55;
      c.fillRect(TFLx + 3, TY - Math.min(4, dd * 0.18), w - 6, Math.min(2.2, dd * 0.1));
      c.globalAlpha /= 0.55;
    }
    // Konturen
    if (!opt.noOutline) {
      c.strokeStyle = col.line;
      c.lineWidth = opt.lw || VIEW.OUTLINE;
      c.beginPath();
      if (dx < -0.3) { c.moveTo(TFLx, TBY); c.lineTo(TFRx, TBY); c.lineTo(BFRx, yt); c.lineTo(BFRx, yb); c.lineTo(BFLx, yb); c.lineTo(TFLx, TY); }
      else if (dx > 0.3) { c.moveTo(TFLx, TBY); c.lineTo(TFRx, TBY); c.lineTo(TFRx, TY); c.lineTo(BFRx, yb); c.lineTo(BFLx, yb); c.lineTo(BFLx, yt); }
      else { c.moveTo(TFLx, TBY); c.lineTo(TFRx, TBY); c.lineTo(TFRx, TY); c.lineTo(BFRx, yb); c.lineTo(BFLx, yb); c.lineTo(TFLx, TY); }
      c.closePath(); c.stroke();
      // Innenkanten dünner
      c.lineWidth = 1.4;
      c.globalAlpha *= 0.55;
      c.beginPath(); c.moveTo(TFLx, TY); c.lineTo(TFRx, TY);
      if (dx < -0.3) { c.moveTo(TFRx, TY); c.lineTo(BFRx, yb); }
      else if (dx > 0.3) { c.moveTo(TFLx, TY); c.lineTo(BFLx, yb); }
      c.stroke();
      c.globalAlpha /= 0.55;
    }
    if (opt.alpha != null && opt.alpha < 1) c.restore();
    return { topX: TFLx, topY: TBY, frontY: TY, w, dd };
  }

  // Bildschirm-Bounding-Box eines Quaders (für Transparenz über dem Spieler)
  boxScreenBounds(x, y, w, d, h, z0 = 0) {
    const kk = this.k(x + w / 2);
    const ox1 = (z0 + h) * kk;
    return { x0: Math.min(x, x + ox1), x1: Math.max(x + w, x + w + ox1), y0: y * GY - z0 - h, y1: (y + d) * GY - z0 };
  }

  // Weicher Schatten unter einem Quader
  shadowRect(x, y, w, d, h = 20) {
    const c = this.ctx;
    const off = Math.min(10, 3 + h * 0.06);
    c.fillStyle = 'rgba(30,32,60,0.13)';
    roundRectPath(c, x - 3, (y - 1) * GY + off * 0.6, w + 6 + off * 0.5, d * GY + 4 + off * 0.3, 8);
    c.fill();
    if (this.quality > 0.6) {
      c.fillStyle = 'rgba(30,32,60,0.09)';
      roundRectPath(c, x - 7, (y - 2) * GY + off, w + 14 + off, d * GY + 10 + off * 0.4, 12);
      c.fill();
    }
  }
  shadowEllipse(x, y, rx, ry, a = 0.2) {
    const c = this.ctx;
    c.fillStyle = `rgba(30,32,60,${a})`;
    c.beginPath(); c.ellipse(x + 2, y * GY + 1, rx, ry, 0, 0, Math.PI * 2); c.fill();
  }

  // -------------------------------------------------------------------------
  // Boden-Cache in Kacheln (Offscreen-Canvas). painter(ctx, x0, y0, x1, y1)
  // zeichnet in Weltkoordinaten (Boden, z = 0).
  // -------------------------------------------------------------------------
  invalidateFloor() { this.chunks.clear(); }
  drawFloor(mapId, painter, bounds) {
    const C = VIEW.CHUNK;
    const s = Math.min(this.zoom * this.dpr, 2.6);
    const key = mapId + '|' + s.toFixed(3);
    if (key !== this.chunkKey) { this.chunks.clear(); this.chunkKey = key; }
    const v = this.viewRect(40);
    const cx0 = Math.floor(Math.max(bounds.x0, v.x0) / C), cx1 = Math.floor(Math.min(bounds.x1 - 1, v.x1) / C);
    const cy0 = Math.floor(Math.max(bounds.y0, v.y0) / C), cy1 = Math.floor(Math.min(bounds.y1 - 1, v.y1) / C);
    const c = this.ctx;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        const k = cx + ',' + cy;
        let ch = this.chunks.get(k);
        if (!ch) {
          ch = document.createElement('canvas');
          ch.width = Math.ceil(C * s) + 2; ch.height = Math.ceil(C * GY * s) + 2;
          const g = ch.getContext('2d');
          g.setTransform(s, 0, 0, s, -cx * C * s + 1, -cy * C * GY * s + 1);
          painter(g, cx * C, cy * C, (cx + 1) * C, (cy + 1) * C);
          this.chunks.set(k, ch);
          if (this.chunks.size > 90) { const first = this.chunks.keys().next().value; this.chunks.delete(first); }
        }
        c.drawImage(ch, cx * C - 1 / s, cy * C * GY - 1 / s, ch.width / s, ch.height / s);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Sprite-Cache für Gegenstände (Burger, Pommes, Kisten ...)
  // -------------------------------------------------------------------------
  sprite(key, w, h, drawFn) {
    const s = Math.min(this.zoom * this.dpr, 3);
    if (Math.abs(s - this.spriteScale) > 0.01) { this.spriteCache.clear(); this.spriteScale = s; }
    let sp = this.spriteCache.get(key);
    if (!sp) {
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(w * s) + 4; cv.height = Math.ceil(h * s) + 4;
      const g = cv.getContext('2d');
      g.setTransform(s, 0, 0, s, 2, 2);
      g.lineJoin = 'round'; g.lineCap = 'round';
      drawFn(g);
      sp = { cv, w: cv.width / s, h: cv.height / s, s };
      this.spriteCache.set(key, sp);
    }
    return sp;
  }
}

// Hilfsfunktionen mit sprechenden Namen (Quader, Schatten), damit Sprites später
// austauschbar sind: drawBox(rd, x, y, breite, tiefe, hoehe, farben, opt)
export function drawBox(rd, x, y, w, d, h, colors, opt) { return rd.box(x, y, w, d, h, colors, opt); }
export function drawShadow(rd, x, y, w, d, h) { return d == null ? rd.shadowEllipse(x, y, w, w * 0.42) : rd.shadowRect(x, y, w, d, h); }

// ---------------------------------------------------------------------------
// Pfad-Hilfen
// ---------------------------------------------------------------------------
export function roundRectPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

export const FONT = '"Fredoka", "Trebuchet MS", system-ui, sans-serif';

// Text mit dicker Kontur (für Schilder, Preise, Popups)
export function outlinedText(c, text, x, y, size, fill = '#fff', stroke = LINE, align = 'center', weight = 700, lw) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = lw || Math.max(2, size * 0.22);
  c.strokeStyle = stroke;
  c.strokeText(text, x, y);
  c.fillStyle = fill;
  c.fillText(text, x, y);
}
// Schriftgröße so wählen, dass der Text in maxW passt
export function fitFont(c, text, maxW, maxSize, minSize = 6, weight = 700) {
  let size = maxSize;
  c.font = `${weight} ${size}px ${FONT}`;
  const w = c.measureText(text).width;
  if (w > maxW) size = Math.max(minSize, size * maxW / w);
  return size;
}

// ---------------------------------------------------------------------------
// Icons (Canvas). Auch für DOM-Buttons als Data-URL nutzbar (iconURL).
// Koordinaten: Mittelpunkt (0,0), Größe s
// ---------------------------------------------------------------------------
export function drawIcon(c, name, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s / 32, s / 32);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.lineWidth = 3;
  c.strokeStyle = LINE;
  const f = (col) => { c.fillStyle = col; c.fill(); c.stroke(); };
  switch (name) {
    case 'coin': {
      c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); f('#FFC21A');
      c.beginPath(); c.arc(0, 0, 8.5, 0, Math.PI * 2); c.lineWidth = 2; c.strokeStyle = '#D98E00'; c.stroke();
      c.fillStyle = '#FFE680'; c.beginPath(); c.ellipse(-4, -5, 3.5, 2.2, -0.6, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'heart': {
      c.beginPath();
      c.moveTo(0, 11); c.bezierCurveTo(-16, 0, -12, -14, 0, -6); c.bezierCurveTo(12, -14, 16, 0, 0, 11);
      f(P.rot);
      c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(-6, -5, 3, 2, -0.6, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'heartEmpty': {
      c.beginPath();
      c.moveTo(0, 11); c.bezierCurveTo(-16, 0, -12, -14, 0, -6); c.bezierCurveTo(12, -14, 16, 0, 0, 11);
      f('#E4DCC8');
      break;
    }
    case 'star': {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); f(P.gelb);
      break;
    }
    case 'lock': {
      c.beginPath(); c.arc(0, -4, 7, Math.PI, 0); c.lineWidth = 4; c.stroke(); c.lineWidth = 3;
      roundRectPath(c, -10, -4, 20, 16, 4); f('#B8BFCC');
      c.fillStyle = LINE; c.beginPath(); c.arc(0, 3, 2.5, 0, Math.PI * 2); c.fill();
      break;
    }
    case 'wrench': {
      c.save(); c.rotate(-Math.PI / 4);
      roundRectPath(c, -3.5, -2, 7, 17, 3); f('#D8DEE9');
      c.beginPath(); c.moveTo(-8, -4); c.lineTo(-8, -10); c.quadraticCurveTo(-8, -15, -3, -15); c.lineTo(-3, -8); c.lineTo(3, -8); c.lineTo(3, -15); c.quadraticCurveTo(8, -15, 8, -10); c.lineTo(8, -4); c.quadraticCurveTo(8, 0, 0, 0); c.quadraticCurveTo(-8, 0, -8, -4); c.closePath(); f('#D8DEE9');
      c.restore();
      break;
    }
    case 'gear': {
      c.beginPath();
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 10 : 13.5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath(); f('#D8DEE9');
      c.beginPath(); c.arc(0, 0, 4.5, 0, Math.PI * 2); f(P.creme);
      break;
    }
    case 'menu': {
      for (let i = -1; i <= 1; i++) { roundRectPath(c, -11, i * 7 - 2.5, 22, 5, 2.5); f('#fff'); }
      break;
    }
    case 'thumb': {
      roundRectPath(c, -11, -2, 7, 13, 2); f(P.blau);
      c.beginPath(); c.moveTo(-3, -1); c.lineTo(1, -12); c.quadraticCurveTo(6, -12, 5, -4); c.lineTo(11, -4); c.quadraticCurveTo(13, 4, 9, 11); c.lineTo(-3, 11); c.closePath(); f('#FFD3A8');
      break;
    }
    case 'frown': {
      c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); f('#FFD60A');
      c.fillStyle = LINE; c.beginPath(); c.arc(-5, -3, 2, 0, Math.PI * 2); c.arc(5, -3, 2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(0, 9, 5, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      break;
    }
    case 'angry': { // Wutwolke
      c.beginPath();
      c.arc(-7, 2, 7, Math.PI * 0.5, Math.PI * 1.5); c.arc(-2, -5, 7, Math.PI, Math.PI * 1.8); c.arc(7, -2, 7, Math.PI * 1.3, Math.PI * 0.4); c.lineTo(-7, 9);
      c.closePath(); f('#5A5F7A');
      c.beginPath(); c.moveTo(1, 3); c.lineTo(-3, 10); c.lineTo(2, 10); c.lineTo(-1, 16); c.strokeStyle = P.gelb; c.lineWidth = 2.5; c.stroke();
      break;
    }
    case 'expensive': { // Münze mit rotem Strich
      drawIcon(c, 'coin', 0, 0, 30);
      c.strokeStyle = P.rot; c.lineWidth = 4.5; c.beginPath(); c.moveTo(-12, -12); c.lineTo(12, 12); c.stroke();
      break;
    }
    case 'yuck': {
      c.beginPath(); c.arc(0, 0, 13, 0, Math.PI * 2); f('#A6D96A');
      c.fillStyle = LINE; c.beginPath(); c.moveTo(-8, -5); c.lineTo(-3, -3); c.lineTo(-8, -1); c.moveTo(8, -5); c.lineTo(3, -3); c.lineTo(8, -1); c.stroke();
      c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-3, 3, 0, 6); c.quadraticCurveTo(3, 9, 6, 6); c.stroke();
      break;
    }
    case 'soldout': {
      c.beginPath(); c.ellipse(0, 4, 13, 6, 0, 0, Math.PI * 2); f('#fff');
      c.strokeStyle = P.rot; c.lineWidth = 4; c.beginPath(); c.arc(0, -2, 9, 0, Math.PI * 2); c.moveTo(-6, -8); c.lineTo(6, 4); c.stroke();
      break;
    }
    case 'clock': {
      c.beginPath(); c.arc(0, 0, 12, 0, Math.PI * 2); f('#fff');
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -7); c.moveTo(0, 0); c.lineTo(5, 3); c.stroke();
      break;
    }
    case 'sound': {
      c.beginPath(); c.moveTo(-11, -4); c.lineTo(-5, -4); c.lineTo(2, -10); c.lineTo(2, 10); c.lineTo(-5, 4); c.lineTo(-11, 4); c.closePath(); f('#fff');
      c.beginPath(); c.arc(4, 0, 6, -0.9, 0.9); c.moveTo(7, -9); c.arc(4, 0, 10, -0.9, 0.9); c.stroke();
      break;
    }
    case 'truck': {
      roundRectPath(c, -13, -8, 17, 14, 3); f(P.tuerkis);
      roundRectPath(c, 4, -3, 9, 9, 2); f(P.orange);
      c.beginPath(); c.arc(-7, 8, 3.5, 0, Math.PI * 2); f('#444'); c.beginPath(); c.arc(8, 8, 3.5, 0, Math.PI * 2); f('#444');
      break;
    }
    case 'box': {
      roundRectPath(c, -11, -9, 22, 19, 3); f(P.orange);
      c.beginPath(); c.moveTo(-11, -3); c.lineTo(11, -3); c.stroke();
      break;
    }
    case 'burger': {
      c.beginPath(); c.moveTo(-12, -1); c.quadraticCurveTo(-12, -12, 0, -12); c.quadraticCurveTo(12, -12, 12, -1); c.closePath(); f('#E8A54B');
      roundRectPath(c, -13, -1, 26, 4, 2); f(P.gruen);
      roundRectPath(c, -12, 3, 24, 5, 2.5); f(P.braunPatty);
      roundRectPath(c, -12, 8, 24, 5, 2.5); f('#E8A54B');
      break;
    }
    case 'fries': drawFries(c, 0, 12, 1.15); break;
    case 'drink': drawDrink(c, 0, 13, 1.1); break;
    case 'dessert': drawDessert(c, 0, 12, 1.1); break;
    case 'trophy': {
      c.beginPath(); c.moveTo(-9, -11); c.lineTo(9, -11); c.quadraticCurveTo(9, 3, 0, 4); c.quadraticCurveTo(-9, 3, -9, -11); f(P.gelb);
      c.beginPath(); c.rect(-2, 4, 4, 5); f(P.gelb); roundRectPath(c, -8, 9, 16, 4, 1.5); f(P.orange);
      break;
    }
    case 'map': {
      c.beginPath(); c.moveTo(-12, -9); c.lineTo(-4, -12); c.lineTo(4, -9); c.lineTo(12, -12); c.lineTo(12, 9); c.lineTo(4, 12); c.lineTo(-4, 9); c.lineTo(-12, 12); c.closePath(); f('#BDE5A8');
      c.beginPath(); c.arc(2, -1, 4, 0, Math.PI * 2); f(P.rot);
      break;
    }
    case 'crown': {
      c.beginPath(); c.moveTo(-12, 8); c.lineTo(-13, -7); c.lineTo(-6, 0); c.lineTo(0, -10); c.lineTo(6, 0); c.lineTo(13, -7); c.lineTo(12, 8); c.closePath(); f(P.gelb);
      break;
    }
    case 'chef': {
      c.beginPath(); c.arc(-6, -4, 6, 0, Math.PI * 2); c.arc(0, -8, 7, 0, Math.PI * 2); c.arc(6, -4, 6, 0, Math.PI * 2); f('#fff');
      roundRectPath(c, -8, -2, 16, 9, 2); f('#fff');
      break;
    }
    case 'x': {
      c.lineWidth = 4.5; c.beginPath(); c.moveTo(-8, -8); c.lineTo(8, 8); c.moveTo(8, -8); c.lineTo(-8, 8); c.strokeStyle = '#fff'; c.stroke();
      break;
    }
    case 'arrow': {
      c.beginPath(); c.moveTo(0, 13); c.lineTo(-11, 0); c.lineTo(-4, 0); c.lineTo(-4, -12); c.lineTo(4, -12); c.lineTo(4, 0); c.lineTo(11, 0); c.closePath(); f(P.gelb);
      break;
    }
    case 'up': {
      c.beginPath(); c.moveTo(0, -12); c.lineTo(11, 1); c.lineTo(4, 1); c.lineTo(4, 11); c.lineTo(-4, 11); c.lineTo(-4, 1); c.lineTo(-11, 1); c.closePath(); f(P.gruen);
      break;
    }
    case 'person': {
      c.beginPath(); c.arc(0, -6, 6, 0, Math.PI * 2); f('#FFD3A8');
      c.beginPath(); c.moveTo(-10, 12); c.quadraticCurveTo(-10, 1, 0, 1); c.quadraticCurveTo(10, 1, 10, 12); c.closePath(); f(P.blau);
      break;
    }
    case 'pc': {
      roundRectPath(c, -12, -11, 24, 16, 3); f('#3D4157');
      c.fillStyle = P.tuerkis; c.fillRect(-9, -8, 18, 10);
      roundRectPath(c, -14, 6, 28, 5, 2); f('#B8BFCC');
      break;
    }
    case 'save': { // Diskette
      roundRectPath(c, -12, -12, 24, 24, 3); f(P.blau);
      c.beginPath(); c.rect(-7, -12, 14, 8); f('#fff');
      c.fillStyle = LINE; c.fillRect(2, -10, 3, 5);
      roundRectPath(c, -8, 2, 16, 10, 2); f('#E8ECF2');
      break;
    }
    case 'undo': {
      c.lineWidth = 4; c.strokeStyle = '#fff';
      c.beginPath(); c.arc(1, 2, 9, Math.PI * 1.1, Math.PI * 0.55, false); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-14, -2); c.lineTo(-4, -8); c.lineTo(-4, 4); c.closePath(); c.fill();
      break;
    }
    default: {
      c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); f('#ccc');
    }
  }
  c.restore();
}

const iconCache = new Map();
export function iconURL(name, size = 32) {
  const key = name + '@' + size;
  if (iconCache.has(key)) return iconCache.get(key);
  const s = 2;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size * s;
  const g = cv.getContext('2d');
  g.scale(s, s);
  drawIcon(g, name, size / 2, size / 2, size * 0.92);
  const url = cv.toDataURL();
  iconCache.set(key, url);
  return url;
}

// ---------------------------------------------------------------------------
// Gegenstände (Seitenansicht, Fußpunkt unten Mitte bei 0,0)
// ---------------------------------------------------------------------------
export function layerHeight(ing) { return (INGREDIENTS[ing] && INGREDIENTS[ing].h) || 3; }

// Burger aus Schichten (von unten nach oben, ohne Brötchen)
export function drawBurger(c, x, y, layers, scale = 1, lw = 2.2) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.strokeStyle = LINE; c.lineWidth = lw;
  const W = 24;
  let yy = 0;
  // Unteres Brötchen
  roundRectPath(c, -W / 2, -6, W, 6, 3); c.fillStyle = '#D8913F'; c.fill(); c.stroke();
  yy = -6;
  for (const ing of layers) {
    const def = INGREDIENTS[ing] || { color: '#ccc', h: 3 };
    const h = Math.max(2, def.h * 0.75);
    c.fillStyle = def.color;
    if (ing === 'salat') {
      c.beginPath(); c.moveTo(-W / 2 - 2, yy);
      for (let i = 0; i <= 6; i++) c.lineTo(-W / 2 - 2 + i * (W + 4) / 6, yy - h - (i % 2 ? 1.5 : -0.5));
      c.lineTo(W / 2 + 2, yy); c.closePath(); c.fill(); c.stroke();
    } else if (ing === 'kaese' || ing === 'ziegenkaese') {
      c.beginPath(); c.moveTo(-W / 2 - 1, yy - h); c.lineTo(W / 2 + 1, yy - h); c.lineTo(W / 2 + 1, yy); c.lineTo(4, yy); c.lineTo(1, yy + 3); c.lineTo(-2, yy); c.lineTo(-W / 2 - 1, yy); c.closePath(); c.fill(); c.stroke();
    } else if (ing === 'tomate') {
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * 7.5, yy - h / 2, 4.6, h / 2 + 0.3, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    } else if (def.tags && def.tags.includes('sauce')) {
      c.beginPath(); c.moveTo(-W / 2 + 1, yy - h);
      c.lineTo(W / 2 - 1, yy - h); c.lineTo(W / 2 - 1, yy); c.quadraticCurveTo(6, yy + 3, 3, yy); c.quadraticCurveTo(-4, yy + 4, -7, yy); c.lineTo(-W / 2 + 1, yy); c.closePath(); c.fill(); c.stroke();
    } else if (ing === 'ei') {
      roundRectPath(c, -W / 2, yy - h, W, h, h / 2); c.fill(); c.stroke();
      c.fillStyle = '#FFB000'; c.beginPath(); c.ellipse(0, yy - h / 2, 4, h / 2 - 0.4, 0, 0, Math.PI * 2); c.fill();
    } else {
      roundRectPath(c, -W / 2, yy - h, W, h, Math.min(3, h / 2)); c.fill(); c.stroke();
      if (def.tags && def.tags.includes('patty')) {
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-8, yy - h * 0.55); c.lineTo(-4, yy - h * 0.55); c.moveTo(2, yy - h * 0.45); c.lineTo(7, yy - h * 0.45); c.stroke();
        c.strokeStyle = LINE; c.lineWidth = lw;
      }
    }
    yy -= h;
  }
  // Oberes Brötchen (Kuppel)
  c.beginPath(); c.moveTo(-W / 2 - 1, yy); c.quadraticCurveTo(-W / 2 - 1, yy - 12, 0, yy - 12); c.quadraticCurveTo(W / 2 + 1, yy - 12, W / 2 + 1, yy); c.closePath();
  c.fillStyle = '#E8A54B'; c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-4, yy - 8, 5, 2, -0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFF3D6';
  for (const [sx, sy] of [[-6, -5], [-1, -8], [4, -6], [7, -3], [-3, -3]]) { c.beginPath(); c.ellipse(sx, yy + sy, 1.2, 0.8, 0.4, 0, Math.PI * 2); c.fill(); }
  c.restore();
  return -yy + 12;
}
export function burgerHeight(layers) {
  let h = 6 + 12;
  for (const ing of layers) h += Math.max(2, layerHeight(ing) * 0.75);
  return h;
}

export function drawFries(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.fillStyle = '#FFD24A';
  for (let i = -3; i <= 3; i++) {
    c.save(); c.translate(i * 2.6, -14); c.rotate(i * 0.07);
    roundRectPath(c, -1.6, -9 - (i % 2 ? 2 : 0), 3.2, 12, 1.2); c.fill(); c.stroke();
    c.restore();
  }
  c.beginPath(); c.moveTo(-10, -16); c.lineTo(10, -16); c.lineTo(8, 0); c.lineTo(-8, 0); c.closePath();
  c.fillStyle = P.rot; c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -8, 3, 0, Math.PI * 2); c.fill();
  c.restore();
}
export function drawDrink(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(3, -22); c.lineTo(6, -30); c.lineWidth = 2.6; c.strokeStyle = P.rot; c.stroke();
  c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-8, -20); c.lineTo(8, -20); c.lineTo(6, 0); c.lineTo(-6, 0); c.closePath();
  c.fillStyle = P.tuerkis; c.fill(); c.stroke();
  roundRectPath(c, -9.5, -23, 19, 4, 2); c.fillStyle = '#fff'; c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-5, -16, 2.5, 11);
  c.restore();
}
export function drawDessert(c, x, y, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath(); c.arc(-4, -14, 6, 0, Math.PI * 2); c.arc(4, -14, 6, 0, Math.PI * 2); c.arc(0, -19, 6, 0, Math.PI * 2);
  c.fillStyle = P.pink; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-9, -12); c.lineTo(9, -12); c.lineTo(6, 0); c.lineTo(-6, 0); c.closePath(); c.fillStyle = P.lila; c.fill(); c.stroke();
  c.fillStyle = P.rot; c.beginPath(); c.arc(1, -25, 2.5, 0, Math.PI * 2); c.fill();
  c.restore();
}
// Lieferkiste (kleiner Quader in Seitenansicht mit Zutatenfarbe)
export function drawCrate(c, x, y, ingColor, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.fillStyle = '#E58A00';
  c.beginPath(); c.moveTo(-12, -14); c.lineTo(-8, -18); c.lineTo(16, -18); c.lineTo(12, -14); c.closePath(); c.fillStyle = '#FFB547'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(12, -14); c.lineTo(16, -18); c.lineTo(16, -4); c.lineTo(12, 0); c.closePath(); c.fillStyle = '#C46F00'; c.fill(); c.stroke();
  roundRectPath(c, -12, -14, 24, 14, 2); c.fillStyle = P.orange; c.fill(); c.stroke();
  c.strokeStyle = 'rgba(43,45,66,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, -7); c.lineTo(12, -7); c.stroke();
  c.strokeStyle = LINE; c.lineWidth = 1.8;
  c.beginPath(); c.arc(0, -7, 4.2, 0, Math.PI * 2); c.fillStyle = ingColor; c.fill(); c.stroke();
  c.restore();
}
// Portion (Tüte) vom Lager zur Station
export function drawPack(c, x, y, ingColor, scale = 1) {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  c.lineJoin = 'round'; c.strokeStyle = LINE; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-9, 0); c.lineTo(-8, -14); c.lineTo(-5, -17); c.lineTo(5, -17); c.lineTo(8, -14); c.lineTo(9, 0); c.closePath();
  c.fillStyle = '#F1D9A8'; c.fill(); c.stroke();
  c.fillStyle = ingColor; c.fillRect(-7.5, -10, 15, 5); c.strokeRect(-7.5, -10, 15, 5);
  c.restore();
}
export function drawCoin(c, x, y, r = 7) {
  c.save(); c.translate(x, y);
  c.lineWidth = 2; c.strokeStyle = LINE;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = '#FFC21A'; c.fill(); c.stroke();
  c.fillStyle = '#FFE680'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.35, r * 0.3, r * 0.18, -0.6, 0, Math.PI * 2); c.fill();
  c.restore();
}

// ---------------------------------------------------------------------------
// Figuren (aufrecht wie Aufsteller, Fußpunkt bei X,Y in Weltzeichnung)
// o = { kind, body, skin, hat, apron, facing (-1..1), walk (0..1), speed (0..1),
//       blink (0..1), squash, lean, carry, mood, accessory, scale }
// ---------------------------------------------------------------------------
export function drawCharacter(c, X, Y, o) {
  const s = o.scale || 1;
  c.save();
  c.translate(X, Y);
  const squash = o.squash || 0;
  c.rotate(o.lean || 0);
  c.scale(s * (1 + squash * 0.5), s * (1 - squash));
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = LINE;
  const lw = 2.6;
  c.lineWidth = lw;
  const ph = (o.walk || 0) * Math.PI * 2;
  const mv = o.speed || 0;
  const bob = Math.abs(Math.sin(ph)) * 3 * mv + (o.breath || 0) * 1.2;
  const face = o.facing || 0;
  if (o.kind === 'customer') { drawBlob(c, o, ph, mv, bob, face); c.restore(); return; }

  // Füße
  const fA = Math.sin(ph) * 5 * mv, fB = -fA;
  c.fillStyle = '#3D4157';
  c.beginPath(); c.ellipse(-5 + fA * 0.6, -2 - Math.max(0, Math.sin(ph)) * 2 * mv, 4.2, 3, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(5 + fB * 0.6, -2 - Math.max(0, -Math.sin(ph)) * 2 * mv, 4.2, 3, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // Körper
  const by = -4 - bob;
  c.fillStyle = o.body || '#fff';
  roundRectPath(c, -10, by - 19, 20, 20, 8); c.fill(); c.stroke();
  // Schürze
  if (o.apron) {
    c.fillStyle = o.apron;
    c.beginPath(); c.moveTo(-7, by - 12); c.lineTo(7, by - 12); c.lineTo(8, by - 1); c.quadraticCurveTo(0, by + 1, -8, by - 1); c.closePath(); c.fill();
    c.lineWidth = 1.8; c.stroke(); c.lineWidth = lw;
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-4, by - 8, 8, 2);
  }
  // Arme
  c.fillStyle = o.skin || '#FFD3A8';
  if (o.carry) {
    c.beginPath(); c.ellipse(-9, by - 11, 3.6, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(9, by - 11, 3.6, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  } else {
    const sw = Math.sin(ph) * 3 * mv;
    c.beginPath(); c.ellipse(-12, by - 8 + sw, 3.4, 3.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(12, by - 8 - sw, 3.4, 3.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    if (o.work) { // Arbeitsanimation: Pfanne/Tippen
      const wv = Math.sin(o.work * Math.PI * 2 * 3) * 3;
      c.beginPath(); c.ellipse(12 * (face >= 0 ? 1 : -1), by - 12 + wv, 3.6, 3.6, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    }
  }
  // Kopf
  const hy = by - 31;
  c.fillStyle = o.skin || '#FFD3A8';
  c.beginPath(); c.arc(0, hy, 14.5, 0, Math.PI * 2); c.fill(); c.stroke();
  // Wangen
  c.fillStyle = 'rgba(255,120,120,0.35)';
  c.beginPath(); c.ellipse(-7 + face * 3, hy + 4, 3, 2, 0, 0, Math.PI * 2); c.ellipse(7 + face * 3, hy + 4, 3, 2, 0, 0, Math.PI * 2); c.fill();
  // Augen (blinzeln)
  const eo = face * 4;
  const bl = 1 - (o.blink || 0);
  c.fillStyle = LINE;
  c.beginPath(); c.ellipse(-5 + eo, hy - 1, 2.1, 3.1 * bl + 0.3, 0, 0, Math.PI * 2); c.ellipse(5 + eo, hy - 1, 2.1, 3.1 * bl + 0.3, 0, 0, Math.PI * 2); c.fill();
  // Mund
  c.lineWidth = 1.8;
  c.beginPath(); c.arc(eo * 0.8, hy + 4, 3.5, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  c.lineWidth = lw;
  // Kopfbedeckung
  drawHat(c, o.hat, hy, face, lw);
  c.restore();
}

function drawHat(c, hat, hy, face, lw) {
  if (!hat) return;
  if (hat.type === 'cap') {
    c.fillStyle = hat.color;
    c.beginPath(); c.arc(0, hy - 3, 14.8, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill(); c.stroke();
    // Schirm in Blickrichtung
    c.beginPath(); c.ellipse(face * 9, hy - 5, 11 - Math.abs(face) * 2, 3.4, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-4, hy - 12, 4, 2, -0.3, 0, Math.PI * 2); c.fill();
    if (hat.badge) { c.fillStyle = hat.badge; c.beginPath(); c.arc(face * 2, hy - 10, 3, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.5; c.stroke(); c.lineWidth = lw; }
  } else if (hat.type === 'chef') {
    c.fillStyle = '#fff';
    roundRectPath(c, -10, hy - 18, 20, 8, 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(-6, hy - 21, 6, 0, Math.PI * 2); c.arc(0, hy - 25, 7, 0, Math.PI * 2); c.arc(6, hy - 21, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillRect(-9, hy - 21, 18, 6);
  } else if (hat.type === 'helmet') {
    c.fillStyle = hat.color;
    c.beginPath(); c.arc(0, hy - 4, 15.5, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    roundRectPath(c, -17, hy - 6, 34, 4, 2); c.fill(); c.stroke();
  } else if (hat.type === 'band') {
    c.fillStyle = hat.color;
    roundRectPath(c, -14.5, hy - 10, 29, 5, 2.5); c.fill(); c.stroke();
  }
}

// Kunde: bunte Kugelfigur mit Gesicht
function drawBlob(c, o, ph, mv, bob, face) {
  const lw = 2.6;
  const fA = Math.sin(ph) * 4 * mv;
  c.fillStyle = darken(o.body, 0.35);
  c.beginPath(); c.ellipse(-6 + fA * 0.5, -2 - Math.max(0, Math.sin(ph)) * 2 * mv, 4, 2.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(6 - fA * 0.5, -2 - Math.max(0, -Math.sin(ph)) * 2 * mv, 4, 2.8, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  const cy = -21 - bob;
  const wob = o.wobble || 0;
  c.save();
  c.translate(0, cy);
  c.scale(1 + wob * 0.06, 1 - wob * 0.06);
  c.fillStyle = o.body;
  c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill(); c.stroke();
  // Glanz
  c.fillStyle = 'rgba(255,255,255,0.38)';
  c.beginPath(); c.ellipse(-7, -8, 5, 3, -0.6, 0, Math.PI * 2); c.fill();
  // Gesicht
  const eo = face * 5;
  const bl = 1 - (o.blink || 0);
  c.fillStyle = '#fff';
  c.beginPath(); c.ellipse(-5.5 + eo, -2, 4, 4.6 * bl + 0.4, 0, 0, Math.PI * 2); c.ellipse(5.5 + eo, -2, 4, 4.6 * bl + 0.4, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 1.5; c.stroke();
  c.fillStyle = LINE;
  c.beginPath(); c.ellipse(-5 + eo * 1.15, -1.5, 2, 2.4 * bl + 0.2, 0, 0, Math.PI * 2); c.ellipse(6 + eo * 1.15, -1.5, 2, 2.4 * bl + 0.2, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 2;
  const mood = o.mood || 0; // -1 böse, 0 neutral, 1 glücklich
  c.beginPath();
  if (mood > 0.3) c.arc(eo, 5, 5, 0.1 * Math.PI, 0.9 * Math.PI);
  else if (mood < -0.3) c.arc(eo, 11, 5, 1.2 * Math.PI, 1.8 * Math.PI);
  else { c.moveTo(eo - 3, 7); c.lineTo(eo + 3, 7); }
  c.stroke();
  if (mood < -0.3) { c.beginPath(); c.moveTo(-9 + eo, -9); c.lineTo(-3 + eo, -7); c.moveTo(9 + eo, -9); c.lineTo(3 + eo, -7); c.stroke(); }
  c.lineWidth = lw;
  // Zubehör je Kundentyp
  const acc = o.accessory;
  if (acc === 'zylinder') {
    c.fillStyle = '#2B2D42';
    roundRectPath(c, -11, -19, 22, 4, 2); c.fill(); c.stroke();
    roundRectPath(c, -7, -33, 14, 15, 2); c.fill(); c.stroke();
    c.fillStyle = P.rot; c.fillRect(-7, -22, 14, 3);
  } else if (acc === 'sonnenhut') {
    c.fillStyle = '#FFE08A';
    c.beginPath(); c.ellipse(0, -15, 19, 5, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -16, 9, Math.PI, 0); c.fill(); c.stroke();
    c.fillStyle = P.rot; c.fillRect(-9, -19, 18, 3);
  } else if (acc === 'baskenmuetze') {
    c.fillStyle = '#7A2E5A';
    c.beginPath(); c.ellipse(2, -15, 13, 5.5, -0.15, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(3, -20); c.lineTo(4, -24); c.stroke();
  } else if (acc === 'sparschwein') {
    c.fillStyle = '#FFB6C8';
    c.beginPath(); c.ellipse(13, 9, 6, 4.5, 0, 0, Math.PI * 2); c.fill(); c.lineWidth = 1.6; c.stroke();
    c.fillStyle = LINE; c.fillRect(12, 4.5, 3, 1.2);
  } else if (acc === 'muetze') {
    c.fillStyle = o.accColor || P.blau;
    c.beginPath(); c.arc(0, -10, 14, Math.PI * 1.05, Math.PI * 1.95); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.arc(0, -25, 3.5, 0, Math.PI * 2); c.fill(); c.stroke();
  }
  c.restore();
}

// Sprechblase (Welt-Zeichnung, Bildschirm-orientiert). content(c, cx, cy)
export function bubble(c, x, y, w, h, content, alpha = 1, scale = 1) {
  c.save();
  c.globalAlpha *= alpha;
  c.translate(x, y);
  c.scale(scale, scale);
  c.lineJoin = 'round';
  c.fillStyle = '#fff'; c.strokeStyle = LINE; c.lineWidth = 2.4;
  roundRectPath(c, -w / 2, -h - 8, w, h, 9);
  c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-5, -9.5); c.lineTo(0, -1); c.lineTo(5, -9.5); c.fill(); c.stroke();
  c.fillRect(-6, -11.5, 12, 3.5);
  content(c, 0, -h / 2 - 8);
  c.restore();
}

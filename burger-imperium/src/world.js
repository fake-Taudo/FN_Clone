// =============================================================================
// world.js – Laufzeit-Welt eines Standorts: Geometrie, Kollision, Wegfindung,
// Boden-Zeichnung, Deko und Gebäude-Teile, Gegenstandsstapel (ItemStack).
// =============================================================================
import { VIEW, PALETTE, ANIM, INGREDIENTS } from './config.js';
import { BRAND } from './stages.js';
import { approach, arcPoint, Ease, clamp } from './anim.js';
import {
  roundRectPath, outlinedText, fitFont, drawIcon, drawBurger, drawFries, drawDrink, drawDessert,
  drawCrate, drawPack, burgerHeight, hash2, lighten, darken, FONT,
} from './render.js';

const T = VIEW.TILE;
const GY = VIEW.GY;
const P = PALETTE;
const LINE = P.uiDunkel;

export const R = r => ({ x: r[0] * T, y: r[1] * T, w: r[2] * T, d: r[3] * T });
export const Pt = p => ({ x: p[0] * T, y: p[1] * T });
export const inRect = (x, y, r, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.d + pad;
export const rectCenter = r => ({ x: r.x + r.w / 2, y: r.y + r.d / 2 });
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// -----------------------------------------------------------------------------
// Kollision: Kreis gegen Rechtecke (nur Grundfläche)
// -----------------------------------------------------------------------------
export function pushOut(e, rad, solids) {
  for (let pass = 0; pass < 2; pass++) {
    for (const s of solids) {
      if (s.off) continue;
      const cx = clamp(e.x, s.x, s.x + s.w), cy = clamp(e.y, s.y, s.y + s.d);
      let dx = e.x - cx, dy = e.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rad * rad) continue;
      if (d2 < 1e-6) {
        // Mittelpunkt im Rechteck: zur nächsten Kante schieben
        const l = e.x - s.x, r = s.x + s.w - e.x, t = e.y - s.y, b = s.y + s.d - e.y;
        const m = Math.min(l, r, t, b);
        if (m === l) e.x = s.x - rad; else if (m === r) e.x = s.x + s.w + rad; else if (m === t) e.y = s.y - rad; else e.y = s.y + s.d + rad;
        continue;
      }
      const d = Math.sqrt(d2);
      e.x = cx + dx / d * rad; e.y = cy + dy / d * rad;
    }
  }
}

// -----------------------------------------------------------------------------
// Wegfindung: A* auf grobem Raster mit Glättung per Sichtlinie
// -----------------------------------------------------------------------------
export class NavGrid {
  constructor(w, h, cell = 16) {
    this.cell = cell; this.cols = Math.ceil(w / cell); this.rows = Math.ceil(h / cell);
    this.block = new Uint8Array(this.cols * this.rows);
    this.w = w; this.h = h;
    // Puffer für A*
    const n = this.cols * this.rows;
    this.g = new Float32Array(n); this.f = new Float32Array(n); this.from = new Int32Array(n); this.stamp = new Uint32Array(n); this.closed = new Uint32Array(n);
    this.run = 1;
    this.heap = new Int32Array(n * 4);
  }
  build(solids, inflate = 11) {
    const { cols, rows, cell } = this;
    this.block.fill(0);
    for (const s of solids) {
      if (s.off || s.nonav) continue;
      const x0 = Math.max(0, Math.floor((s.x - inflate) / cell)), x1 = Math.min(cols - 1, Math.floor((s.x + s.w + inflate) / cell));
      const y0 = Math.max(0, Math.floor((s.y - inflate) / cell)), y1 = Math.min(rows - 1, Math.floor((s.y + s.d + inflate) / cell));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const cx = (x + 0.5) * cell, cy = (y + 0.5) * cell;
        const qx = clamp(cx, s.x, s.x + s.w), qy = clamp(cy, s.y, s.y + s.d);
        if ((cx - qx) ** 2 + (cy - qy) ** 2 < inflate * inflate) this.block[y * cols + x] = 1;
      }
    }
  }
  idx(x, y) { return clamp(Math.floor(y / this.cell), 0, this.rows - 1) * this.cols + clamp(Math.floor(x / this.cell), 0, this.cols - 1); }
  blocked(i) { return this.block[i] === 1; }
  nearestFree(i) {
    if (!this.block[i]) return i;
    const { cols, rows } = this;
    const cx = i % cols, cy = (i / cols) | 0;
    for (let r = 1; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        const x = cx + dx, y = cy + dy;
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        const j = y * cols + x;
        if (!this.block[j]) return j;
      }
    }
    return i;
  }
  los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay), steps = Math.ceil(d / (this.cell * 0.4));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (this.block[this.idx(ax + (bx - ax) * t, ay + (by - ay) * t)]) return false;
    }
    return true;
  }
  findPath(ax, ay, bx, by) {
    if (this.los(ax, ay, bx, by)) return [{ x: bx, y: by }];
    const { cols, rows, cell, g, f, from, stamp, closed, heap } = this;
    const run = ++this.run;
    const start = this.nearestFree(this.idx(ax, ay)), goal = this.nearestFree(this.idx(bx, by));
    const gx = goal % cols, gy = (goal / cols) | 0;
    const H = i => { const dx = Math.abs(i % cols - gx), dy = Math.abs(((i / cols) | 0) - gy); return (dx + dy + (Math.SQRT2 - 2) * Math.min(dx, dy)); };
    let hn = 0;
    const push = i => { let k = hn++; heap[k] = i; while (k > 0) { const p = (k - 1) >> 1; if (f[heap[p]] <= f[heap[k]]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } };
    const pop = () => { const top = heap[0]; heap[0] = heap[--hn]; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hn && f[heap[l]] < f[heap[m]]) m = l; if (r < hn && f[heap[r]] < f[heap[m]]) m = r; if (m === k) break; const t = heap[m]; heap[m] = heap[k]; heap[k] = t; k = m; } return top; };
    stamp[start] = run; g[start] = 0; f[start] = H(start); from[start] = -1; push(start);
    let found = false, iter = 0;
    while (hn > 0 && iter++ < 6000) {
      const cur = pop();
      if (closed[cur] === run) continue;
      closed[cur] = run;
      if (cur === goal) { found = true; break; }
      const cx = cur % cols, cy = (cur / cols) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const ni = ny * cols + nx;
        if (this.block[ni] || closed[ni] === run) continue;
        if (dx && dy && (this.block[cy * cols + nx] || this.block[ny * cols + cx])) continue;
        const ng = g[cur] + (dx && dy ? Math.SQRT2 : 1);
        if (stamp[ni] !== run || ng < g[ni]) {
          stamp[ni] = run; g[ni] = ng; f[ni] = ng + H(ni); from[ni] = cur; push(ni);
        }
      }
      if (hn >= heap.length - 8) break;
    }
    if (!found) return [{ x: bx, y: by }];
    const cells = [];
    for (let i = goal; i !== -1; i = from[i]) cells.push(i);
    cells.reverse();
    const pts = cells.map(i => ({ x: (i % cols + 0.5) * cell, y: (((i / cols) | 0) + 0.5) * cell }));
    pts[pts.length - 1] = { x: bx, y: by };
    // Glätten: Punkte überspringen, solange Sichtlinie besteht
    const out = [];
    let ax2 = ax, ay2 = ay, i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !this.los(ax2, ay2, pts[j].x, pts[j].y)) j--;
      out.push(pts[j]); ax2 = pts[j].x; ay2 = pts[j].y; i = j + 1;
    }
    return out;
  }
}

// -----------------------------------------------------------------------------
// Gegenstände und Stapel
// Item: { k: 'burger'|'pommes'|'getraenk'|'dessert'|'crate'|'pack', p: Produkt-ID,
//         layers: [Zutaten] (Burger), ing: Zutat (Kiste/Portion), n: Einheiten }
// -----------------------------------------------------------------------------
export function itemHeight(it) {
  switch (it.k) {
    case 'burger': return burgerHeight(it.layers || []) * 0.72;
    case 'pommes': return 22;
    case 'getraenk': return 21;
    case 'dessert': return 20;
    case 'crate': return 15;
    case 'pack': return 14;
    case 'patty': return 8;
    default: return 14;
  }
}

export class ItemStack {
  // slotFn(i, items) -> {x, y, z}
  constructor(cap, slotFn) { this.items = []; this.cap = cap; this.slotFn = slotFn; this.bounce = 0; }
  get n() { return this.items.length; }
  full() { return this.items.length >= this.cap; }
  free() { return Math.max(0, this.cap - this.items.length); }
  rest(i) { return this.slotFn(i, this.items); }
  push(item, from, delay = 0) {
    item.vis = from ? { fx: from.x, fy: from.y, fz: from.z, t: -delay, dur: ANIM.itemFly } : null;
    item.ox = item.oy = item.oz = 0;
    item.pop = from ? 0 : 1;
    this.items.push(item);
    return item;
  }
  pos(i) {
    const it = this.items[i];
    const r = this.rest(i);
    const x = r.x + (it.ox || 0), y = r.y + (it.oy || 0), z = r.z + (it.oz || 0);
    if (it.vis && it.vis.t < it.vis.dur) {
      const t = Ease.outCubic(clamp(it.vis.t / it.vis.dur, 0, 1));
      if (it.vis.t < 0) return { x: it.vis.fx, y: it.vis.fy, z: it.vis.fz, flying: true };
      const p = arcPoint({ x: it.vis.fx, y: it.vis.fy, z: it.vis.fz }, { x, y, z }, t, 30);
      p.flying = true;
      return p;
    }
    return { x, y, z };
  }
  take(i = this.items.length - 1) {
    if (i < 0 || i >= this.items.length) return null;
    const from = this.pos(i);
    const before = [];
    for (let j = i + 1; j < this.items.length; j++) before.push(this.rest(j));
    const it = this.items.splice(i, 1)[0];
    for (let j = i; j < this.items.length; j++) {
      const now = this.rest(j), old = before[j - i], o = this.items[j];
      o.ox = (o.ox || 0) + old.x - now.x; o.oy = (o.oy || 0) + old.y - now.y; o.oz = (o.oz || 0) + old.z - now.z;
    }
    return { item: it, from };
  }
  findIndex(fn) { for (let i = this.items.length - 1; i >= 0; i--) if (fn(this.items[i])) return i; return -1; }
  count(fn) { let n = 0; for (const it of this.items) if (fn(it)) n++; return n; }
  update(dt) {
    for (const it of this.items) {
      if (it.vis) { it.vis.t += dt; if (it.vis.t >= it.vis.dur) { it.vis = null; it.pop = 0; } }
      if (it.pop < 1) it.pop = Math.min(1, it.pop + dt / 0.25);
      if (it.ox) it.ox = approach(it.ox, 0, dt, 0.06);
      if (it.oy) it.oy = approach(it.oy, 0, dt, 0.06);
      if (it.oz) it.oz = approach(it.oz, 0, dt, 0.06);
    }
    if (this.bounce > 0) this.bounce = Math.max(0, this.bounce - dt * 4);
  }
}

// Gegenstand zeichnen (Welt-Zeichnung), Fußpunkt bei X,Y
let PACKAGING = null; // { initial } wenn Verpackungen mit Namen freigeschaltet sind
export function setPackaging(p) { PACKAGING = p; }
export function drawItem(rd, it, X, Y, scale = 0.72, squash = 0) {
  const c = rd.ctx;
  const pack = PACKAGING && (it.k === 'burger' || it.k === 'pommes' || it.k === 'getraenk');
  const key = (it.k === 'burger' ? 'b:' + (it.layers || []).join(',') : it.k === 'crate' || it.k === 'pack' ? it.k + ':' + it.ing : it.k) + (pack ? '|p' + PACKAGING.initial : '');
  const sp = rd.sprite(key, 40, 46, g => {
    switch (it.k) {
      case 'burger': drawBurger(g, 20, 42, it.layers || [], 1); break;
      case 'pommes': drawFries(g, 20, 42, 1); break;
      case 'getraenk': drawDrink(g, 20, 42, 1); break;
      case 'dessert': drawDessert(g, 20, 42, 1); break;
      case 'crate': drawCrate(g, 18, 42, (INGREDIENTS[it.ing] || {}).color || '#ccc', 1); break;
      case 'pack': drawPack(g, 20, 42, (INGREDIENTS[it.ing] || {}).color || '#ccc', 1); break;
      case 'patty': {
        g.lineWidth = 2.2; g.strokeStyle = LINE;
        g.fillStyle = '#6B3410'; g.beginPath(); g.ellipse(20, 38, 13, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = '#8B4513'; g.beginPath(); g.ellipse(20, 34, 13, 5, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(13, 34); g.lineTo(18, 34); g.moveTo(22, 33); g.lineTo(27, 33); g.stroke();
        break;
      }
      default: g.fillStyle = '#ccc'; g.fillRect(10, 20, 20, 20);
    }
    if (pack) {
      // Verpackung mit Markenband und Initiale des Restaurantnamens
      g.save();
      if (it.k === 'burger') {
        g.fillStyle = '#FFF6D6'; g.strokeStyle = LINE; g.lineWidth = 2;
        g.beginPath(); g.moveTo(6, 42); g.lineTo(34, 42); g.lineTo(35, 31); g.lineTo(5, 31); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = BRAND.main; g.fillRect(6, 34, 28, 5);
      }
      g.fillStyle = BRAND.main; g.strokeStyle = LINE; g.lineWidth = 1.6;
      const cy = it.k === 'burger' ? 36.5 : it.k === 'pommes' ? 33 : 32;
      g.beginPath(); g.arc(20, cy, 5.2, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#fff'; g.font = `700 7px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(PACKAGING.initial, 20, cy + 0.5);
      g.restore();
    }
  });
  const s = scale * (it.pop != null && it.pop < 1 ? Ease.pop(it.pop) : 1);
  const w = sp.w * s, h = sp.h * s * (1 - squash);
  c.drawImage(sp.cv, X - w / 2, Y - h + 2 * s, w, h);
}

// -----------------------------------------------------------------------------
// Boden-Zeichnung (für den Kachel-Cache)
// -----------------------------------------------------------------------------
const GROUND = {
  asphalt: { base: P.asphalt },
  road: { base: '#6B7488' },
  sidewalk: { base: '#C9CED8' },
  grass: { base: P.boden },
  van: { base: P.bodenInnen },
  tiles: { base: P.bodenInnen },
  wood: { base: '#D9A066' },
  sand: { base: '#F5D99A' },
  plaza: { base: '#E3D5C0' },
  water: { base: '#5AC8FA' },
  rails: { base: '#C9CED8' },
  dark: { base: '#4B5266' },
};

// Umgebung außerhalb der Karte (damit am Handy nie ein leerer Balken entsteht):
// Gras mit Details, optional Gehweg und Straße unterhalb der Karte
function paintOutskirts(c, def, x0, y0, x1, y1) {
  const W = def.w, H = def.h, T = VIEW.TILE;
  if (x0 >= 0 && y0 >= 0 && x1 <= W && y1 <= H) return;
  c.fillStyle = def.outsideColor || P.boden;
  c.fillRect(x0, y0 * GY, x1 - x0, (y1 - y0) * GY + 1);
  detail(c, 'grass', x0, y0, x1, y1, {});
  if (def.def.outskirtsRoad) {
    const sy0 = H + 0.4 * T, ry0 = H + 1.0 * T, ry1 = H + 4.0 * T;
    if (y1 > sy0 && y0 < ry1 + T) {
      const road = { type: 'road', x: Math.max(x0, -20 * T), y: ry0, w: x1 - x0, d: ry1 - ry0, dash: true };
      c.fillStyle = '#C9CED8'; c.fillRect(x0, sy0 * GY, x1 - x0, (ry0 - sy0) * GY);
      c.fillStyle = '#6B7488'; c.fillRect(x0, ry0 * GY, x1 - x0, (ry1 - ry0) * GY);
      c.save(); c.beginPath(); c.rect(x0, ry0 * GY, x1 - x0, (ry1 - ry0) * GY); c.clip();
      road.x = x0; detail(c, 'road', x0, ry0, x1, ry1, road); c.restore();
      c.fillStyle = 'rgba(43,45,66,0.18)'; c.fillRect(x0, ry0 * GY - 3, x1 - x0, 3);
    }
  }
}

export function paintGround(c, def, x0, y0, x1, y1) {
  paintOutskirts(c, def, x0, y0, x1, y1);
  for (const g of def.groundR) {
    if (g.dynamic) continue;
    const ix0 = Math.max(x0, g.x), ix1 = Math.min(x1, g.x + g.w), iy0 = Math.max(y0, g.y), iy1 = Math.min(y1, g.y + g.d);
    if (ix0 >= ix1 || iy0 >= iy1) continue;
    const gd = GROUND[g.type] || GROUND.asphalt;
    c.fillStyle = g.color || gd.base;
    c.fillRect(ix0, iy0 * GY, ix1 - ix0, (iy1 - iy0) * GY + 0.5);
    c.save();
    c.beginPath(); c.rect(ix0, iy0 * GY, ix1 - ix0, (iy1 - iy0) * GY); c.clip();
    detail(c, g.type, ix0, iy0, ix1, iy1, g);
    c.restore();
  }
  // Linien (Parkplatz-Markierungen)
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const l of def.linesR) {
    if (Math.max(l[0], l[2]) < x0 - 4 || Math.min(l[0], l[2]) > x1 + 4 || Math.max(l[1], l[3]) < y0 - 4 || Math.min(l[1], l[3]) > y1 + 4) continue;
    c.beginPath(); c.moveTo(l[0], l[1] * GY); c.lineTo(l[2], l[3] * GY); c.stroke();
  }
  if (def.paintExtra) def.paintExtra(c, x0, y0, x1, y1);
}

function detail(c, type, x0, y0, x1, y1, g) {
  const s = 12;
  if (type === 'asphalt' || type === 'road' || type === 'dark') {
    for (let y = Math.floor(y0 / s) * s; y < y1; y += s) for (let x = Math.floor(x0 / s) * s; x < x1; x += s) {
      const h = hash2(x / s | 0, y / s | 0);
      if (h < 0.22) { c.fillStyle = h < 0.11 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'; c.fillRect(x + h * 40 % 10, y * GY + (h * 97 % 8), 2.5, 2); }
      if (h > 0.997) { c.fillStyle = 'rgba(30,30,50,0.12)'; c.beginPath(); c.ellipse(x + 6, y * GY + 4, 14, 6, 0.3, 0, Math.PI * 2); c.fill(); }
    }
    if (g.runway) {
      c.fillStyle = 'rgba(255,255,255,0.85)';
      const my = (g.y + g.d / 2) * GY;
      for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) c.fillRect(x, my - 3, 36, 6);
      c.fillRect(g.x, g.y * GY + 6, g.w, 4); c.fillRect(g.x, (g.y + g.d) * GY - 10, g.w, 4);
    }
    if (type === 'road' && g.dash) {
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 4; c.setLineDash([26, 22]);
      const my = (g.y + g.d / 2) * GY;
      if (g.w > g.d) { c.beginPath(); c.moveTo(g.x, my); c.lineTo(g.x + g.w, my); c.stroke(); }
      else { const mx = g.x + g.w / 2; c.beginPath(); c.moveTo(mx, g.y * GY); c.lineTo(mx, (g.y + g.d) * GY); c.stroke(); }
      c.setLineDash([]);
    }
  } else if (type === 'grass') {
    for (let y = Math.floor(y0 / s) * s; y < y1; y += s) for (let x = Math.floor(x0 / s) * s; x < x1; x += s) {
      const h = hash2(x / s | 0, (y / s | 0) + 999);
      if (h < 0.18) {
        c.strokeStyle = h < 0.09 ? '#5FBF3F' : '#9BE87A'; c.lineWidth = 2; c.lineCap = 'round';
        const bx = x + (h * 131 % 10), by = y * GY + (h * 71 % 8);
        c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - 2, by - 5); c.moveTo(bx + 3, by); c.lineTo(bx + 4, by - 6); c.stroke();
      } else if (h > 0.985) {
        c.fillStyle = h > 0.993 ? '#fff' : P.gelb; c.beginPath(); c.arc(x + 5, y * GY + 4, 2.4, 0, Math.PI * 2); c.fill();
      }
    }
  } else if (type === 'sidewalk' || type === 'plaza') {
    c.strokeStyle = 'rgba(43,45,66,0.12)'; c.lineWidth = 1.5;
    const ts = type === 'plaza' ? 36 : 48;
    for (let x = Math.floor(x0 / ts) * ts; x <= x1; x += ts) { c.beginPath(); c.moveTo(x, y0 * GY); c.lineTo(x, y1 * GY); c.stroke(); }
    for (let y = Math.floor(y0 / ts) * ts; y <= y1; y += ts) { c.beginPath(); c.moveTo(x0, y * GY); c.lineTo(x1, y * GY); c.stroke(); }
    if (type === 'sidewalk') { c.fillStyle = 'rgba(43,45,66,0.18)'; c.fillRect(g.x, (g.y + g.d) * GY - 4, g.w, 4); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(g.x, g.y * GY, g.w, 2); }
  } else if (type === 'van' || type === 'tiles') {
    const ts = type === 'van' ? 24 : 40;
    c.fillStyle = type === 'van' ? '#FFF3C9' : '#FFF1C2';
    for (let y = Math.floor(y0 / ts) * ts; y < y1; y += ts) for (let x = Math.floor(x0 / ts) * ts; x < x1; x += ts) {
      if (((x / ts) + (y / ts)) % 2 === 0) c.fillRect(x, y * GY, ts, ts * GY);
    }
    c.strokeStyle = 'rgba(201,138,75,0.25)'; c.lineWidth = 1;
    for (let x = Math.floor(x0 / ts) * ts; x <= x1; x += ts) { c.beginPath(); c.moveTo(x, y0 * GY); c.lineTo(x, y1 * GY); c.stroke(); }
    for (let y = Math.floor(y0 / ts) * ts; y <= y1; y += ts) { c.beginPath(); c.moveTo(x0, y * GY); c.lineTo(x1, y * GY); c.stroke(); }
  } else if (type === 'wood') {
    c.strokeStyle = 'rgba(120,70,20,0.28)'; c.lineWidth = 1.5;
    for (let y = Math.floor(y0 / 16) * 16; y <= y1; y += 16) { c.beginPath(); c.moveTo(x0, y * GY); c.lineTo(x1, y * GY); c.stroke(); }
  } else if (type === 'water') {
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let y = Math.floor(y0 / 30) * 30; y < y1; y += 30) for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) {
      const h = hash2(x / 60 | 0, y / 30 | 0);
      const bx = x + h * 30, by = y * GY;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + 8, by - 5, bx + 16, by); c.stroke();
    }
  } else if (type === 'rails') {
    // Gleise mit Schwellen
    for (const ry of [g.y + g.d * 0.62, g.y + g.d * 0.85]) {
      c.fillStyle = '#8A6A4A';
      for (let x = Math.floor(x0 / 18) * 18; x < x1; x += 18) c.fillRect(x, (ry - 14) * GY, 8, 28 * GY);
      c.fillStyle = '#5A5F7A'; c.fillRect(x0, (ry - 10) * GY, x1 - x0, 3); c.fillRect(x0, (ry + 9) * GY, x1 - x0, 3);
    }
  } else if (type === 'sand') {
    for (let y = Math.floor(y0 / s) * s; y < y1; y += s) for (let x = Math.floor(x0 / s) * s; x < x1; x += s) {
      const h = hash2(x / s | 0, (y / s | 0) + 333);
      if (h < 0.2) { c.fillStyle = h < 0.1 ? 'rgba(201,138,75,0.25)' : 'rgba(255,255,255,0.35)'; c.fillRect(x + h * 50 % 10, y * GY + h * 30 % 8, 2.5, 2); }
    }
  }
}

// -----------------------------------------------------------------------------
// Deko- und Gebäude-Zeichnungen. Jede liefert { sortY, solid, draw(rd, world) }
// -----------------------------------------------------------------------------
function treeDraw(rd, r, t) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(cx - 5, cy - 3, 10, 6, 34, '#A0662F', { stripe: false, lw: 2.4 });
  const X = rd.px(cx, 58), Y = cy * GY - 58;
  const sway = Math.sin(t * 1.3 + cx) * 1.5;
  c.lineWidth = 3; c.strokeStyle = LINE;
  c.fillStyle = '#41B649';
  c.beginPath(); c.arc(X - 14 + sway, Y + 6, 17, 0, Math.PI * 2); c.arc(X + 14 + sway, Y + 6, 17, 0, Math.PI * 2); c.arc(X + sway, Y - 9, 22, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#41B649';
  c.beginPath(); c.arc(X - 14 + sway, Y + 6, 15.5, 0, Math.PI * 2); c.arc(X + 14 + sway, Y + 6, 15.5, 0, Math.PI * 2); c.arc(X + sway, Y - 9, 20.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6FD66F';
  c.beginPath(); c.arc(X - 6 + sway, Y - 15, 8, 0, Math.PI * 2); c.fill();
}

function carDraw(rd, r, color) {
  const c = rd.ctx;
  const body = shadeColor(color);
  rd.box(r.x, r.y + 4, r.w, r.d - 8, 22, color, { z0: 6, lw: 2.8 });
  rd.box(r.x + 5, r.y + r.d * 0.28, r.w - 10, r.d * 0.42, 18, { top: lighten(color, 0.3), front: '#BFE9FF', side: '#8CC7E8', stripe: '#fff', line: LINE }, { z0: 28, lw: 2.6 });
  // Räder
  c.fillStyle = '#2B2D42';
  for (const yy of [r.y + 14, r.y + r.d - 10]) {
    for (const xx of [r.x - 1, r.x + r.w - 5]) { c.beginPath(); c.ellipse(rd.px(xx + 3, 6), yy * GY - 4, 4, 7, 0, 0, Math.PI * 2); c.fill(); }
  }
  void body;
}
const shadeColor = c => c;

function cartDraw(rd, r) {
  const c = rd.ctx;
  rd.box(r.x, r.y, r.w, r.d, 18, { top: '#E8ECF2', front: '#C6CDD8', side: '#9AA3B3', stripe: '#fff', line: LINE }, { z0: 7, lw: 2,
    front: (g, w, h) => { g.strokeStyle = 'rgba(43,45,66,0.45)'; g.lineWidth = 1.2; for (let x = 4; x < w; x += 5) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x, h - 2); g.stroke(); } } });
  c.fillStyle = LINE;
  c.beginPath(); c.arc(rd.px(r.x + 4, 2), (r.y + r.d) * GY - 2, 2.6, 0, Math.PI * 2); c.arc(rd.px(r.x + r.w - 4, 2), (r.y + r.d) * GY - 2, 2.6, 0, Math.PI * 2); c.fill();
}

function lampDraw(rd, r, t, night) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(cx - 3, cy - 2, 6, 4, 92, '#5A5F7A', { stripe: false, lw: 2.2 });
  const X = rd.px(cx, 96), Y = cy * GY - 96;
  c.fillStyle = '#5A5F7A'; c.strokeStyle = LINE; c.lineWidth = 2.4;
  roundRectPath(c, X - 12, Y - 6, 24, 9, 4); c.fill(); c.stroke();
  c.fillStyle = night ? '#FFF2A8' : '#FFF6D6'; c.fillRect(X - 9, Y + 2, 18, 3);
}

function bushDraw(rd, r) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  const X = rd.px(cx, 12), Y = cy * GY - 6;
  c.lineWidth = 3; c.strokeStyle = LINE; c.fillStyle = '#3FAE4A';
  c.beginPath(); c.arc(X - r.w * 0.25, Y, r.w * 0.28, 0, Math.PI * 2); c.arc(X + r.w * 0.25, Y, r.w * 0.28, 0, Math.PI * 2); c.arc(X, Y - 8, r.w * 0.3, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(X - r.w * 0.25, Y, r.w * 0.28 - 1.5, 0, Math.PI * 2); c.arc(X + r.w * 0.25, Y, r.w * 0.28 - 1.5, 0, Math.PI * 2); c.arc(X, Y - 8, r.w * 0.3 - 1.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FF6FA8'; c.beginPath(); c.arc(X - 6, Y - 10, 2.5, 0, Math.PI * 2); c.arc(X + 9, Y - 4, 2.5, 0, Math.PI * 2); c.fill();
}

function supermarketDraw(rd, r, h) {
  rd.box(r.x, r.y, r.w, r.d, h, { top: '#F4F6FA', front: '#E6EAF1', side: '#C3CAD6', stripe: '#fff', line: LINE }, {
    front: (g, w, hh) => {
      // grünes Band oben, Fenster, Eingang
      g.fillStyle = '#34C759'; g.fillRect(0, 0, w, 34);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, 4, w, 4);
      g.lineWidth = 3; g.strokeStyle = LINE; g.beginPath(); g.moveTo(0, 34); g.lineTo(w, 34); g.stroke();
      outlinedText(g, 'SUPERMARKT', w / 2, 18, 22, '#fff', LINE);
      const gl = (x, y, ww, hh2) => {
        g.fillStyle = '#9FD8F5'; roundRectPath(g, x, y, ww, hh2, 5); g.fill(); g.lineWidth = 2.6; g.strokeStyle = LINE; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.moveTo(x + 6, y + hh2 - 6); g.lineTo(x + ww * 0.45, y + 6); g.lineTo(x + ww * 0.6, y + 6); g.lineTo(x + 14, y + hh2 - 6); g.closePath(); g.fill();
      };
      const mid = w / 2;
      for (let x = 24; x < mid - 80; x += 92) gl(x, 52, 74, 58);
      for (let x = w - 24 - 74; x > mid + 80; x -= 92) gl(x, 52, 74, 58);
      // Eingang (Schiebetür)
      g.fillStyle = '#5A5F7A'; roundRectPath(g, mid - 62, 44, 124, hh - 44, 6); g.fill(); g.stroke();
      g.fillStyle = '#BFE9FF'; g.fillRect(mid - 56, 50, 54, hh - 50); g.fillRect(mid + 2, 50, 54, hh - 50);
      g.strokeRect(mid - 56, 50, 54, hh - 50); g.strokeRect(mid + 2, 50, 54, hh - 50);
      // Markise über dem Eingang
      for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#34C759'; g.fillRect(mid - 76 + i * 19, 34, 19, 9); }
      g.strokeRect(mid - 76, 34, 152, 9);
    },
  });
}

function cartCorralDraw(rd, r) {
  rd.box(r.x, r.y, r.w, r.d, 26, '#B8BFCC', { stripe: false, lw: 2.2 });
}

// Van-Teile -------------------------------------------------------------------
function vanBackDraw(rd, s, w) {
  const paint = w.paintLevel();
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, paint.body, {
    front: (g, ww, hh) => {
      // Innenwand: Fliesenspiegel + Regal
      g.fillStyle = '#F1F7FA'; g.fillRect(4, 14, ww - 8, hh - 18);
      g.strokeStyle = 'rgba(43,45,66,0.1)'; g.lineWidth = 1;
      for (let x = 4; x < ww - 4; x += 12) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, hh - 4); g.stroke(); }
      for (let y = 14; y < hh - 4; y += 12) { g.beginPath(); g.moveTo(4, y); g.lineTo(ww - 4, y); g.stroke(); }
      g.fillStyle = paint.stripe; g.fillRect(0, 2, ww, 8);
    },
  });
}
function vanSideDraw(rd, s, w) {
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, w.paintLevel().body, {});
}
function wheel(rd, x, y, tuned) {
  const c = rd.ctx;
  c.fillStyle = LINE;
  c.beginPath(); c.arc(x, y - 1, 13, Math.PI, 0); c.fill();
  c.fillStyle = tuned ? '#E8ECF2' : '#8A93A6';
  c.beginPath(); c.arc(x, y - 1, tuned ? 8 : 5, Math.PI, 0); c.fill();
  if (tuned) { c.strokeStyle = '#8A93A6'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { const a = Math.PI + i * Math.PI / 4; c.beginPath(); c.moveTo(x, y - 1); c.lineTo(x + Math.cos(a) * 8, y - 1 + Math.sin(a) * 8); c.stroke(); } }
}
function vanFrontDraw(rd, s, w, alpha) {
  const c = rd.ctx;
  const paint = w.paintLevel();
  const tuned = w.visuals && w.visuals.has('tuning');
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, { top: '#D8DEE9', front: paint.body.front || paint.body, side: paint.bodySide || '#D6CFB4', stripe: '#fff', line: LINE }, {
    alpha,
    front: (g, ww, hh) => {
      g.fillStyle = paint.stripe; g.fillRect(0, 6, ww, 7);
      g.fillStyle = paint.trim; g.fillRect(0, hh - 9, ww, 9);
      if (paint.stars) { for (let x = 30; x < ww - 20; x += 70) drawIcon(g, 'star', x, hh * 0.55, 12); }
    },
  });
  c.save(); if (alpha != null) c.globalAlpha *= alpha;
  wheel(rd, rd.px(s.r.x + 70, 0), (s.r.y + s.r.d) * GY, tuned);
  c.restore();
}
// Fahrerhaus mit Motorhaube: Tür, Seitenfenster mit Fahrersitz, Spiegel,
// Scheinwerfer, Windschutzscheibe auf dem Dach, Initiale auf der Tür
function cabDraw(rd, s, w) {
  const c = rd.ctx;
  const paint = w.paintLevel();
  const r = s.r;
  const tuned = w.visuals && w.visuals.has('tuning');
  const cw = r.w * 0.66;
  const ini = ((w.game.state.name || 'B').trim().charAt(0) || 'B').toUpperCase();
  // Motorhaube (niedriger, vorne rechts)
  rd.box(r.x + cw - 2, r.y + r.d * 0.08, r.w - cw + 2, r.d * 0.86, 36, paint.body, {
    front: (g, ww, hh) => {
      g.fillStyle = paint.trim; g.fillRect(0, hh - 9, ww, 9);
      g.fillStyle = '#FFF2A8'; roundRectPath(g, ww - 13, 8, 10, 9, 3); g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
      g.fillStyle = '#5A5F7A'; for (let i = 0; i < 3; i++) g.fillRect(4, 8 + i * 5, ww - 22, 2);
    },
    top: (g, ww, dd) => { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(4, dd * 0.15, ww - 8, 3); g.fillRect(4, dd * 0.8, ww - 8, 3); },
  });
  // Fahrerkabine
  rd.box(r.x, r.y, cw, r.d, s.h, paint.body, {
    front: (g, ww, hh) => {
      g.fillStyle = paint.stripe; g.fillRect(0, hh - 34, ww, 7);
      g.fillStyle = paint.trim; g.fillRect(0, hh - 9, ww, 9);
      // Tür
      g.strokeStyle = 'rgba(43,45,66,0.55)'; g.lineWidth = 2; roundRectPath(g, 6, 5, ww - 14, hh - 12, 5); g.stroke();
      // Seitenfenster mit Sitz
      g.fillStyle = '#BFE9FF'; roundRectPath(g, 10, 8, ww - 22, 22, 6); g.fill(); g.lineWidth = 2.6; g.strokeStyle = LINE; g.stroke();
      g.fillStyle = '#5A5F7A'; roundRectPath(g, ww * 0.45, 14, 12, 16, 3); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(16, 26); g.lineTo(26, 11); g.lineTo(32, 11); g.lineTo(22, 26); g.closePath(); g.fill();
      // Griff und Initiale
      g.fillStyle = LINE; g.fillRect(ww - 22, hh * 0.58, 9, 3);
      g.fillStyle = BRAND.main; g.beginPath(); g.arc(ww * 0.36, hh * 0.68, 8, 0, Math.PI * 2); g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke();
      g.fillStyle = '#fff'; g.font = `700 10px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ini, ww * 0.36, hh * 0.68 + 0.5);
    },
    top: (g, ww, dd) => {
      // Windschutzscheibe am vorderen (rechten) Dachrand
      g.fillStyle = '#7FC8EE'; g.beginPath(); g.moveTo(ww - 4, 4); g.lineTo(ww - 4, dd - 4); g.lineTo(ww - 16, dd - 8); g.lineTo(ww - 16, 8); g.closePath(); g.fill();
      g.strokeStyle = LINE; g.lineWidth = 2; g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.07)'; roundRectPath(g, 8, dd * 0.25, ww - 32, dd * 0.5, 4); g.fill();
    },
  });
  // Spiegel
  rd.box(r.x + cw - 6, r.y + r.d + 1, 6, 4, 10, '#5A5F7A', { z0: 40, lw: 1.6, stripe: false });
  // Tuning: Lichtleiste auf dem Dach
  if (tuned) {
    rd.box(r.x + cw - 18, r.y + r.d * 0.15, 8, r.d * 0.7, 6, '#2B2D42', { z0: s.h, lw: 1.6, top: (g, ww, dd) => { for (let i = 0; i < 5; i++) { g.fillStyle = (Math.floor(w.time * 4) + i) % 2 ? '#FFD60A' : '#FFF6D6'; g.beginPath(); g.arc(ww / 2, 5 + i * (dd - 10) / 4, 2.4, 0, Math.PI * 2); g.fill(); } } });
  }
  wheel(rd, rd.px(r.x + r.w * 0.62, 0), (r.y + r.d) * GY, tuned);
}

// Schild mit Restaurantname und Herz-Leiste
export function signDraw(rd, s, w, opts = {}) {
  const r = s.r;
  const name = w.game.state.name;
  const rep = w.loc ? w.loc.reputation : 3;
  const reveal = opts.reveal != null ? opts.reveal : 1;
  rd.box(r.x, r.y, r.w, r.d, s.h, { top: lighten(BRAND.main, 0.2), front: BRAND.main, side: darken(BRAND.main, 0.25), stripe: '#fff', line: LINE }, {
    z0: s.z0 || 0,
    front: (g, ww, hh) => {
      g.fillStyle = BRAND.accent; g.fillRect(0, hh - 13, ww, 13);
      g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(0, hh - 13); g.lineTo(ww, hh - 13); g.stroke();
      const size = fitFont(g, name, ww - 16, 24, 7);
      g.save();
      g.globalAlpha *= reveal;
      outlinedText(g, name, ww / 2, (hh - 13) / 2 + 1, size, '#fff', LINE);
      g.restore();
      // Herzen (Ruf)
      const n = 5, hs = 9.5;
      const x0 = ww / 2 - (n - 1) * hs * 0.6;
      for (let i = 0; i < n; i++) {
        const full = rep >= i + 1 ? 1 : rep > i ? rep - i : 0;
        drawIcon(g, 'heartEmpty', x0 + i * hs * 1.2, hh - 6.5, hs);
        if (full > 0) {
          g.save(); g.beginPath(); g.rect(x0 + i * hs * 1.2 - hs / 2, hh - 13, hs * full, 13); g.clip();
          drawIcon(g, 'heart', x0 + i * hs * 1.2, hh - 6.5, hs); g.restore();
        }
      }
      if (w.visuals && w.visuals.has('golden')) {
        g.strokeStyle = '#FFC21A'; g.lineWidth = 4; g.strokeRect(2, 2, ww - 4, hh - 4);
        const ph = (w.time * 0.5) % 1;
        if (ph < 0.3) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(4 + (ww - 8) * ph / 0.3, 3, 3, 0, Math.PI * 2); g.fill(); }
      }
      if (opts.shine != null && opts.shine > 0 && opts.shine < 1) {
        const sx = -40 + (ww + 80) * opts.shine;
        g.fillStyle = 'rgba(255,255,255,0.55)';
        g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx + 18, 0); g.lineTo(sx - 2, hh); g.lineTo(sx - 20, hh); g.closePath(); g.fill();
      }
    },
  });
  if (w.loc && w.loc.branchLabel) {
    // kleines Zusatzschild für Filialen
    const lb = w.loc.branchLabel;
    rd.box(r.x + r.w * 0.3, r.y + 1, r.w * 0.4, r.d, 14, { top: '#fff', front: '#fff', side: '#ddd', stripe: '#fff', line: LINE }, {
      z0: (s.z0 || 0) - 14,
      front: (g, ww, hh) => { const sz = fitFont(g, lb, ww - 6, 10, 5); g.font = `700 ${sz}px ${FONT}`; g.fillStyle = LINE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lb, ww / 2, hh / 2 + 0.5); },
    });
  }
}

function backWallDraw(rd, s, a) {
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, s.color || '#FFF6D6', {
    alpha: a,
    front: (g, ww, hh) => {
      if (s.floors) {
        // mehrstöckige Fassade: obere Etagen mit Fenstern
        for (let f = 0; f < 2; f++) {
          const y0 = 6 + f * 32;
          g.fillStyle = f ? '#5AC8FA' : '#7FD8FF';
          for (let x = 10; x < ww - 30; x += 44) { roundRectPath(g, x, y0, 32, 22, 4); g.fill(); g.lineWidth = 2; g.strokeStyle = LINE; g.stroke(); }
        }
        g.fillStyle = BRAND.main; g.fillRect(0, 72, ww, 8);
        g.translate(0, 70);
        hh -= 70;
      }
      g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(4, 18, ww - 8, hh - 22);
      g.strokeStyle = 'rgba(43,45,66,0.09)'; g.lineWidth = 1;
      for (let x = 4; x < ww - 4; x += 14) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x, hh - 4); g.stroke(); }
      for (let y = 18; y < hh - 4; y += 14) { g.beginPath(); g.moveTo(4, y); g.lineTo(ww - 4, y); g.stroke(); }
      g.fillStyle = BRAND.main; g.fillRect(0, 4, ww, 8);
      g.fillStyle = BRAND.accent; g.fillRect(0, 12, ww, 3);
    },
  });
}
function counterDraw(rd, s, a) {
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, { top: '#D8DEE9', front: BRAND.main, side: darken(BRAND.main, 0.25), stripe: '#fff', line: LINE }, {
    alpha: a,
    front: (g, ww, hh) => {
      g.fillStyle = BRAND.accent; g.fillRect(0, hh - 8, ww, 8);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (let x = 16; x < ww - 10; x += 34) { g.beginPath(); g.arc(x, hh * 0.42, 4, 0, Math.PI * 2); g.fill(); }
    },
  });
}
function benchDraw(rd, r) {
  rd.box(r.x + 4, r.y + 4, 6, r.d - 8, 14, '#5A5F7A', { stripe: false, lw: 2 });
  rd.box(r.x + r.w - 10, r.y + 4, 6, r.d - 8, 14, '#5A5F7A', { stripe: false, lw: 2 });
  rd.box(r.x, r.y, r.w, r.d, 5, '#C98A4B', { z0: 14, lw: 2.4 });
  rd.box(r.x, r.y, r.w, 4, 16, '#C98A4B', { z0: 19, lw: 2.4 });
}
function binDraw(rd, r) {
  rd.box(r.x, r.y, r.w, r.d, 24, '#34C759', { lw: 2.4, front: (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(3, 5, w - 6, 3); } });
  rd.box(r.x - 1, r.y - 1, r.w + 2, r.d + 2, 4, '#2E9E44', { z0: 24, lw: 2.2 });
}
function hydrantDraw(rd, r) {
  rd.box(r.x + 2, r.y + 2, r.w - 4, r.d - 4, 22, '#FF3B30', { lw: 2.2 });
  rd.box(r.x, r.y + 4, r.w, r.d - 8, 6, '#FF3B30', { z0: 12, lw: 2 });
}

// --- Deko der Filialen ---------------------------------------------------------
function towerDraw(rd, r, d, t) {
  const col = d.color || '#5AC8FA';
  rd.box(r.x, r.y, r.w, r.d, d.h, { top: lighten(col, 0.4), front: lighten(col, 0.15), side: darken(col, 0.2), stripe: '#fff', line: LINE }, {
    front: (g, w, h) => {
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (let y = 12; y < h - 14; y += 20) for (let x = 8; x < w - 12; x += 18) { g.fillRect(x, y, 10, 12); }
      if (d.clock) { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, 22, 14, 0, Math.PI * 2); g.fill(); g.lineWidth = 2.5; g.strokeStyle = LINE; g.stroke(); g.beginPath(); g.moveTo(w / 2, 22); g.lineTo(w / 2, 12); g.moveTo(w / 2, 22); g.lineTo(w / 2 + 7, 24); g.stroke(); }
    },
  });
  if (d.control) {
    rd.box(r.x - 6, r.y - 6, r.w + 12, r.d + 12, 26, '#5AC8FA', { z0: d.h, lw: 2.6 });
    rd.box(r.x - 8, r.y - 8, r.w + 16, r.d + 16, 6, '#E6EAF1', { z0: d.h + 26, lw: 2.6 });
  }
}
function truckDraw(rd, r, d) {
  rd.box(r.x, r.y, r.w * 0.72, r.d, 58, '#F4F6FA', { z0: 8, lw: 2.8, front: (g, w, h) => { g.fillStyle = d.color || P.rot; g.fillRect(0, h * 0.4, w, h * 0.2); } });
  rd.box(r.x + r.w * 0.74, r.y + 4, r.w * 0.26, r.d - 8, 46, d.color || P.rot, { z0: 8, lw: 2.8, front: (g, w, h) => { g.fillStyle = '#BFE9FF'; roundRectPath(g, 4, 6, w - 8, h * 0.35, 3); g.fill(); } });
  const c = rd.ctx; c.fillStyle = LINE;
  for (const fx of [0.12, 0.6, 0.88]) { c.beginPath(); c.arc(rd.px(r.x + r.w * fx, 6), (r.y + r.d) * GY - 6, 9, 0, Math.PI * 2); c.fill(); }
}
function gasPumpDraw(rd, r) {
  rd.box(r.x, r.y, r.w, r.d, 54, P.gruen, { lw: 2.4, front: (g, w, h) => { g.fillStyle = '#fff'; roundRectPath(g, 4, 6, w - 8, 14, 3); g.fill(); g.fillStyle = LINE; g.fillRect(w / 2 - 6, 30, 12, 14); } });
}
function fountainDraw(rd, r, t) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(r.x, r.y, r.w, r.d, 16, '#D8DEE9', { lw: 2.6, top: (g, w, dd) => { g.fillStyle = '#5AC8FA'; roundRectPath(g, 6, 4, w - 12, dd - 8, 10); g.fill(); } });
  rd.box(cx - 6, cy - 6, 12, 12, 34, '#D8DEE9', { lw: 2.2 });
  c.save(); c.fillStyle = 'rgba(191,233,255,0.9)';
  for (let i = 0; i < 6; i++) { const a = t * 2 + i; const X = rd.px(cx, 40) + Math.cos(a) * 10, Y = cy * GY - 40 - Math.abs(Math.sin(a * 1.3)) * 10; c.beginPath(); c.arc(X, Y, 3, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function planterDraw(rd, r) {
  const c = rd.ctx;
  rd.box(r.x + 6, r.y + 6, r.w - 12, r.d - 12, 18, '#C98A4B', { lw: 2.4 });
  const X = rd.px(r.x + r.w / 2, 30), Y = (r.y + r.d / 2) * GY - 30;
  c.fillStyle = '#41B649'; c.strokeStyle = LINE; c.lineWidth = 2.6;
  c.beginPath(); c.arc(X - 7, Y + 2, 10, 0, Math.PI * 2); c.arc(X + 7, Y + 2, 10, 0, Math.PI * 2); c.arc(X, Y - 7, 11, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.arc(X - 7, Y + 2, 8.5, 0, Math.PI * 2); c.arc(X + 7, Y + 2, 8.5, 0, Math.PI * 2); c.arc(X, Y - 7, 9.5, 0, Math.PI * 2); c.fill();
}
function palmDraw(rd, r, t) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  const X0 = rd.px(cx, 0), Y0 = cy * GY;
  const sway = Math.sin(t * 1.2 + cx) * 3;
  c.save(); c.lineCap = 'round';
  c.strokeStyle = LINE; c.lineWidth = 9; c.beginPath(); c.moveTo(X0, Y0); c.quadraticCurveTo(X0 + 8, Y0 - 50, X0 + sway, Y0 - 92); c.stroke();
  c.strokeStyle = '#C98A4B'; c.lineWidth = 6; c.beginPath(); c.moveTo(X0, Y0); c.quadraticCurveTo(X0 + 8, Y0 - 50, X0 + sway, Y0 - 92); c.stroke();
  c.fillStyle = '#34C759'; c.strokeStyle = LINE; c.lineWidth = 2.4;
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i - 2.5) * 0.55;
    const ex = X0 + sway + Math.cos(a) * 40, ey = Y0 - 92 + Math.sin(a) * 18 + 18;
    c.beginPath(); c.moveTo(X0 + sway, Y0 - 92); c.quadraticCurveTo((X0 + sway + ex) / 2, ey - 26, ex, ey); c.quadraticCurveTo((X0 + sway + ex) / 2, ey - 10, X0 + sway, Y0 - 90); c.fill(); c.stroke();
  }
  c.restore();
}
function parasolDecorDraw(rd, r, t) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(cx - 1.5, cy - 1.5, 3, 3, 60, '#8A93A6', { stripe: false, lw: 1.4 });
  const X = rd.px(cx, 62), Y = cy * GY - 62;
  c.save(); c.lineJoin = 'round';
  for (let i = 0; i < 8; i++) {
    const a0 = i * Math.PI / 4, a1 = (i + 1) * Math.PI / 4;
    c.beginPath(); c.moveTo(X, Y - 10); c.lineTo(X + Math.cos(a0) * 34, Y + Math.sin(a0) * 13 + 4); c.lineTo(X + Math.cos(a1) * 34, Y + Math.sin(a1) * 13 + 4); c.closePath();
    c.fillStyle = i % 2 ? '#fff' : P.tuerkis; c.fill();
  }
  c.strokeStyle = LINE; c.lineWidth = 2.6; c.beginPath(); c.ellipse(X, Y + 4, 34, 13, 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}
function bikeDraw(rd, r) {
  const c = rd.ctx;
  for (let i = 0; i < 3; i++) {
    const X = rd.px(r.x + 10 + i * 24, 10), Y = (r.y + r.d) * GY - 8;
    c.strokeStyle = LINE; c.lineWidth = 2.2;
    c.beginPath(); c.arc(X - 7, Y, 6, 0, Math.PI * 2); c.arc(X + 7, Y, 6, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = [P.rot, P.blau, P.gelb][i]; c.lineWidth = 3; c.beginPath(); c.moveTo(X - 7, Y); c.lineTo(X, Y - 9); c.lineTo(X + 7, Y); c.moveTo(X, Y - 9); c.lineTo(X + 3, Y - 13); c.stroke();
  }
}
function stadiumDraw(rd, r, d) {
  rd.box(r.x, r.y, r.w, r.d, d.h, { top: '#5FBF3F', front: '#D8DEE9', side: '#AEB6C4', stripe: '#fff', line: LINE }, {
    front: (g, w, h) => {
      g.fillStyle = P.rot; g.fillRect(0, 8, w, 12);
      g.fillStyle = 'rgba(43,45,66,0.25)'; for (let x = 6; x < w - 6; x += 22) g.fillRect(x, 30, 12, h - 40);
    },
    top: (g, w, dd) => { g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(10, 6, w - 20, dd - 12); g.beginPath(); g.arc(w / 2, dd / 2, 10, 0, Math.PI * 2); g.stroke(); },
  });
}
function flagDraw(rd, r, d, t) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(cx - 1.5, cy - 1.5, 3, 3, 80, '#8A93A6', { stripe: false, lw: 1.4 });
  const X = rd.px(cx, 80), Y = cy * GY - 80;
  c.save(); c.fillStyle = d.color || P.rot; c.strokeStyle = LINE; c.lineWidth = 2;
  c.beginPath(); c.moveTo(X, Y); for (let i = 0; i <= 6; i++) c.lineTo(X + i * 5, Y + Math.sin(t * 6 + i) * 2); c.lineTo(X + 30, Y + 18); for (let i = 6; i >= 0; i--) c.lineTo(X + i * 5, Y + 18 + Math.sin(t * 6 + i) * 2); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function planeDraw(rd, r) {
  const c = rd.ctx;
  const cx = r.x + r.w / 2, cy = r.y + r.d / 2;
  rd.box(r.x, cy - 12, r.w, 24, 26, '#F4F6FA', { z0: 10, lw: 2.8, front: (g, w, h) => { g.fillStyle = P.tuerkis; g.fillRect(0, h * 0.55, w, 4); g.fillStyle = '#5AC8FA'; for (let x = 20; x < w - 30; x += 12) g.fillRect(x, 6, 6, 6); } });
  rd.box(cx - 24, r.y, 30, r.d, 4, '#D8DEE9', { z0: 18, lw: 2.4 });
  rd.box(r.x + 4, cy - 4, 14, 8, 34, P.tuerkis, { z0: 26, lw: 2.2 });
  void c;
}

function orderPostDraw(rd, r, t) {
  // Bestellsäule am Drive-in mit kleinem Bildschirm
  rd.box(r.x, r.y, r.w, r.d, 56, '#5A5F7A', {
    front: (g, w, h) => {
      g.fillStyle = BRAND.main; g.fillRect(0, 0, w, 10);
      g.fillStyle = '#7CFFE9'; roundRectPath(g, 3, 14, w - 6, 18, 3); g.fill();
      g.fillStyle = '#2B2D42'; for (let i = 0; i < 3; i++) g.fillRect(6, 18 + i * 5, (w - 12) * (0.5 + 0.5 * ((i * 7 + Math.floor(t * 2)) % 3) / 2), 2);
      g.fillStyle = '#D8DEE9'; g.beginPath(); g.arc(w / 2, 42, 4, 0, Math.PI * 2); g.fill();
    },
  });
}
function windowDraw(rd, s, a) {
  // Drive-in-Fenster: Fensterbank mit Rahmen
  rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, { top: '#D8DEE9', front: BRAND.accent, side: darken(BRAND.accent, 0.25), stripe: '#fff', line: LINE }, { alpha: a });
  rd.box(s.r.x, s.r.y, s.r.w, 6, 92 - s.h, '#FFF6D6', { z0: s.h, alpha: a, stripe: false });
  rd.box(s.r.x, s.r.y + s.r.d - 6, s.r.w, 6, 92 - s.h, '#FFF6D6', { z0: s.h, alpha: a, stripe: false });
}

const STRUCT_DRAW = {
  window: (rd, s, w, a) => windowDraw(rd, s, a),
  wall: (rd, s, w, a) => (s.part === 'vanBack' ? vanBackDraw(rd, s, w) : s.part === 'vanSide' ? vanSideDraw(rd, s, w) : s.part === 'back' ? backWallDraw(rd, s, a) : rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, s.color || '#FFF6D6', { alpha: a })),
  lowwall: (rd, s, w, a) => rd.box(s.r.x, s.r.y, s.r.w, s.r.d, s.h, s.color || '#FFF6D6', { alpha: s.glass ? 0.75 * (a || 1) : a, front: (g, ww, hh) => { if (s.glass) { g.fillStyle = 'rgba(255,255,255,0.5)'; for (let x = 10; x < ww; x += 60) { g.beginPath(); g.moveTo(x, hh); g.lineTo(x + 14, 0); g.lineTo(x + 24, 0); g.lineTo(x + 10, hh); g.closePath(); g.fill(); } g.fillStyle = '#5A5F7A'; g.fillRect(0, hh - 5, ww, 5); } else { g.fillStyle = BRAND.accent; g.fillRect(0, hh - 7, ww, 7); } } }),
  counter: (rd, s, w, a) => counterDraw(rd, s, a),
  cab: (rd, s, w) => cabDraw(rd, s, w),
  vanfront: (rd, s, w, a) => vanFrontDraw(rd, s, w, a),
  sign: (rd, s, w) => signDraw(rd, s, w, w.signFx || {}),
};

// -----------------------------------------------------------------------------
// World: baut die Laufzeit-Daten eines Standorts aus den Etappen-Daten
// -----------------------------------------------------------------------------
export class World {
  constructor(def, game, loc) {
    this.def = def; this.game = game; this.loc = loc;
    this.w = def.size[0] * T; this.h = def.size[1] * T;
    this.def = def;
    this.bounds = { x0: 0, y0: 0, x1: this.w, y1: this.h };
    this.groundR = def.ground.map(g => ({ ...g, ...R(g.r) }));
    this.linesR = (def.lines || []).map(l => [l[0] * T, l[1] * T, l[2] * T, l[3] * T]);
    this.solids = [];
    this.statics = [];
    this.time = 0;
    this.signFx = {};
    for (const d of def.decor || []) this.addDecor(d);
    // Umgebung außerhalb der Karte: Bäume und Büsche (ohne Kollision)
    const ex = 7 * T;
    this.ext = { x0: -ex, y0: -4 * T, x1: this.w + ex, y1: this.h + 9 * T };
    this.outsideColor = def.outside || PALETTE.boden;
    const yRow = def.outskirtsRoad ? this.h + 5.2 * T : this.h + 1.2 * T;
    for (let x = -ex + T; x < this.w + ex; x += 2.6 * T) {
      const hsh = hash2(Math.floor(x), 7);
      for (const y of [yRow + hsh * T, yRow + 2.6 * T + hsh * 0.8 * T]) {
        const kind = hash2(Math.floor(x), Math.floor(y)) < 0.5 ? 'tree' : 'bush';
        this.addDecor({ type: kind, r: [x / T, y / T, kind === 'tree' ? 1 : 1.4, kind === 'tree' ? 1 : 0.8], outside: true });
      }
    }
    for (let y = -2 * T; y < this.h + 8 * T; y += 3 * T) {
      for (const x of [-3.5 * T, this.w + 2.5 * T]) {
        const kind = hash2(Math.floor(x), Math.floor(y)) < 0.6 ? 'tree' : 'bush';
        this.addDecor({ type: kind, r: [x / T, y / T, 1, 1], outside: true });
      }
    }
    this.solids = this.solids.filter(sl => !sl.outside);
    for (const s of def.structure || []) this.addStructure(s);
    this.nav = new NavGrid(this.w, this.h, 16);
  }
  addSolid(r, extra = {}) { const s = { x: r.x, y: r.y, w: r.w, d: r.d, ...extra }; this.solids.push(s); return s; }
  addDecor(d) {
    const r = R(d.r);
    const nSol = this.solids.length;
    const item = { type: d.type, r, d, sortY: r.y + r.d };
    switch (d.type) {
      case 'supermarket': this.addSolid(r); item.draw = rd => supermarketDraw(rd, r, d.h); item.tall = true; item.h = d.h; item.shadow = () => {}; break;
      case 'car': this.addSolid(r); item.draw = rd => carDraw(rd, r, d.color); item.h = 46; break;
      case 'cart': this.addSolid(r); item.draw = rd => cartDraw(rd, r); item.h = 26; break;
      case 'cartcorral': this.addSolid(r); item.draw = rd => cartCorralDraw(rd, r); item.h = 26; break;
      case 'tree': { const cx = r.x + r.w / 2, cy = r.y + r.d / 2; this.addSolid({ x: cx - 8, y: cy - 5, w: 16, d: 10 }); item.sortY = cy + 3; item.draw = rd => treeDraw(rd, r, this.time); item.h = 100; item.tall = true; item.shadow = rd => rd.shadowEllipse(cx + 6, cy + 2, 34, 13, 0.16); break; }
      case 'lamp': { const cx = r.x + r.w / 2, cy = r.y + r.d / 2; this.addSolid({ x: cx - 4, y: cy - 3, w: 8, d: 6 }); item.sortY = cy + 2; item.draw = rd => lampDraw(rd, r, this.time, false); item.h = 100; item.shadow = rd => rd.shadowEllipse(cx + 2, cy + 1, 8, 4, 0.18); break; }
      case 'bench': this.addSolid(r); item.draw = rd => benchDraw(rd, r); item.h = 35; break;
      case 'orderpost': this.addSolid(r); item.draw = rd => orderPostDraw(rd, r, this.time); item.h = 56; break;
      case 'tower': this.addSolid(r); item.draw = rd => towerDraw(rd, r, d, this.time); item.h = d.h; item.tall = true; break;
      case 'truck': this.addSolid(r); item.draw = rd => truckDraw(rd, r, d); item.h = 66; break;
      case 'gaspump': this.addSolid(r); item.draw = rd => gasPumpDraw(rd, r); item.h = 54; break;
      case 'fountain': this.addSolid(r); item.draw = rd => fountainDraw(rd, r, this.time); item.h = 40; break;
      case 'planter': this.addSolid({ x: r.x + 6, y: r.y + 6, w: r.w - 12, d: r.d - 12 }); item.draw = rd => planterDraw(rd, r); item.h = 40; item.shadow = rd => rd.shadowEllipse(r.x + r.w / 2, r.y + r.d / 2 + 4, 18, 7, 0.16); break;
      case 'palm': { const cx = r.x + r.w / 2, cy = r.y + r.d / 2; this.addSolid({ x: cx - 6, y: cy - 4, w: 12, d: 8 }); item.sortY = cy + 2; item.draw = rd => palmDraw(rd, r, this.time); item.h = 110; item.tall = true; item.shadow = rd => rd.shadowEllipse(cx + 8, cy + 2, 34, 12, 0.15); break; }
      case 'parasol': { const cx = r.x + r.w / 2, cy = r.y + r.d / 2; item.sortY = cy + 2; item.draw = rd => parasolDecorDraw(rd, r, this.time); item.h = 70; item.shadow = rd => rd.shadowEllipse(cx + 6, cy + 2, 30, 11, 0.14); break; }
      case 'bike': item.draw = rd => bikeDraw(rd, r); item.h = 20; item.shadow = () => {}; break;
      case 'stadium': this.addSolid(r); item.draw = rd => stadiumDraw(rd, r, d); item.h = d.h; item.tall = true; break;
      case 'flag': { const cx = r.x + r.w / 2, cy = r.y + r.d / 2; item.sortY = cy; item.draw = rd => flagDraw(rd, r, d, this.time); item.h = 90; item.shadow = rd => rd.shadowEllipse(cx, cy, 6, 3, 0.15); break; }
      case 'plane': this.addSolid(r); item.draw = rd => planeDraw(rd, r); item.h = 60; break;
      case 'bin': this.addSolid(r); item.draw = rd => binDraw(rd, r); item.h = 28; break;
      case 'hydrant': this.addSolid(r); item.draw = rd => hydrantDraw(rd, r); item.h = 22; break;
      case 'bush': item.draw = rd => bushDraw(rd, r); item.h = 20; item.shadow = rd => rd.shadowEllipse(r.x + r.w / 2 + 4, r.y + r.d / 2 + 2, r.w * 0.55, r.d * 0.45, 0.16); this.addSolid({ x: r.x + 4, y: r.y + 4, w: r.w - 8, d: r.d - 8 }); break;
      default: item.draw = () => {};
    }
    if (d.outside) { for (let i = nSol; i < this.solids.length; i++) this.solids[i].outside = true; }
    this.statics.push(item);
  }
  addStructure(s) {
    const r = R(s.r);
    const item = { type: s.type, r, s: { ...s, r }, sortY: r.y + r.d, h: (s.z0 || 0) + s.h };
    if (s.type !== 'sign') this.addSolid(r);
    if (s.type === 'sign') { item.sortY = r.y + r.d + 0.5; item.shadow = () => {}; }
    item.draw = (rd, alpha) => STRUCT_DRAW[s.type](rd, item.s, this, alpha);
    item.fadeable = s.type === 'vanfront' || s.type === 'cab' || s.type === 'wall';
    item.structure = true;
    item.appear = 1;
    this.statics.push(item);
  }
  rebuildNav() { this.nav.build(this.solids, 12); }
  paint(c, x0, y0, x1, y1) { paintGround(c, this, x0, y0, x1, y1); }
  // Bodenflächen, die sich bewegen können (z. B. Van-Boden in der Zwischensequenz)
  paintDynamic(c) {
    for (const g of this.groundR) {
      if (!g.dynamic) continue;
      c.fillStyle = g.color || (GROUND[g.type] || GROUND.asphalt).base;
      c.fillRect(g.x, g.y * GY, g.w, g.d * GY);
      c.save(); c.beginPath(); c.rect(g.x, g.y * GY, g.w, g.d * GY); c.clip();
      detail(c, g.type, g.x, g.y, g.x + g.w, g.y + g.d, g);
      c.restore();
    }
  }
  paintLevel() {
    const painted = this.loc && this.loc.effects && this.loc.effects.paint;
    if (painted && this.game.franchisePerk('lackierung')) return { body: { top: '#FFE680', front: '#FFC21A', side: '#D98E00', stripe: '#fff', line: LINE }, stripe: BRAND.main, trim: '#2B2D42', stars: true, bodySide: '#D98E00' };
    return painted
      ? { body: { top: '#7FF0E8', front: '#00C7BE', side: '#00968F', stripe: '#fff', line: LINE }, stripe: BRAND.main, trim: '#2B2D42', stars: true, bodySide: '#00968F' }
      : { body: { top: '#FFFFFF', front: '#FFF6D6', side: '#D6CFB4', stripe: '#fff', line: LINE }, stripe: BRAND.main, trim: BRAND.accent, stars: false };
  }
}

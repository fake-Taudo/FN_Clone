// Zeichen-Grundlagen im „Dicker Cartoon“-Stil: dicke #2B2D42-Outlines, 2,5D-Schattierung (oben hell, vorne Grundfarbe,
// Seite dunkel), weiße Glanzstreifen. Alles wird einmal in Sprite-Caches gezeichnet und danach nur noch transformiert.
const LW = 3.5;
function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgbHex(r, g, b) { return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1); }
function mix(a, b, t) { const A = hexRgb(a), B = hexRgb(b); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
const _pal = {};
function pal(hex) { return _pal[hex] || (_pal[hex] = { base: hex, dark: mix(hex, '#2B2D42', 0.3), light: mix(hex, '#FFFFFF', 0.36), deep: mix(hex, '#2B2D42', 0.5) }); }
function rgba(hex, a) { const [r, g, b] = hexRgb(hex); return `rgba(${r},${g},${b},${a})`; }

// ---------- Pfade ----------
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); }
// Tropfen/Bohnenform: unten breit, oben schmaler
function blob(g, x, y, w, h, top = 0.8) {
  const hw = w / 2;
  g.beginPath();
  g.moveTo(x, y - h);
  g.bezierCurveTo(x + hw * top, y - h, x + hw * 1.05, y - h * 0.55, x + hw, y - h * 0.25);
  g.bezierCurveTo(x + hw * 0.98, y + h * 0.02, x + hw * 0.6, y, x, y);
  g.bezierCurveTo(x - hw * 0.6, y, x - hw * 0.98, y + h * 0.02, x - hw, y - h * 0.25);
  g.bezierCurveTo(x - hw * 1.05, y - h * 0.55, x - hw * top, y - h, x, y - h);
  g.closePath();
}

// ---------- Schattierte Formen ----------
// path(g) baut den Pfad; col = Grundfarbe (hex) oder pal(); o.s = Schattenbreite, o.l = Lichtband
function shaded(g, path, col, o = {}) {
  const P = typeof col === 'string' ? pal(col) : col;
  const s = o.s != null ? o.s : 5, l = o.l != null ? o.l : 5, sx = o.sx != null ? o.sx : s, sy = o.sy != null ? o.sy : s * 0.7;
  g.save();
  path(g); g.clip();
  path(g); g.fillStyle = P.dark; g.fill();
  g.translate(-sx, -sy); path(g); g.fillStyle = o.noLight ? P.base : P.light; g.fill();
  g.translate(0, l); path(g); g.fillStyle = P.base; g.fill();
  g.restore();
  if (o.noLine) return;
  path(g); g.lineWidth = o.lw || LW; g.strokeStyle = INK; g.stroke();
}
function flat(g, path, fill, lw = LW) { path(g); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = INK; g.stroke(); } }
function gloss(g, x, y, w, h, rot = -0.5, a = 0.85) {
  g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
  g.translate(x, y); g.rotate(rot); rr(g, -w / 2, -h / 2, w, h, h / 2); g.fill();
  g.restore();
}
function dot(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); }

// 2,5D-Block (z. B. Rasenfeld, Topf, Kiste): Oberseite hell, Vorderseite Grundfarbe, Seite dunkel
function block(g, x, y, w, h, d, top, front, o = {}) {
  const r = o.r != null ? o.r : 10;
  g.save();
  // Vorderseite
  rr(g, x, y + d, w, h, r); g.fillStyle = front; g.fill();
  if (o.side) { g.save(); rr(g, x, y + d, w, h, r); g.clip(); g.fillStyle = o.side; g.fillRect(x + w - (o.sideW || 10), y, (o.sideW || 10) + 2, h + d + 4); g.restore(); }
  // Oberseite
  rr(g, x, y, w, h, r); g.fillStyle = top; g.fill();
  g.restore();
  if (o.noLine) return;
  g.lineWidth = o.lw || LW; g.strokeStyle = INK;
  g.beginPath();
  rr(g, x, y, w, h + d, r); g.stroke();
  g.beginPath(); g.moveTo(x + 2, y + h - r * 0.2); g.lineTo(x + w - 2, y + h - r * 0.2);
}

// ---------- Gesichter ----------
function eyes(g, x, y, s, o = {}) {
  const gap = (o.gap || 0.62) * s, r = s * 0.42, ry = r * (o.tall || 1.12);
  for (const k of [-1, 1]) {
    const ex = x + k * gap / 2 * (o.single ? 0 : 1);
    if (o.single && k === 1) break;
    if (o.closed) {
      g.beginPath(); g.lineWidth = LW * 0.9; g.strokeStyle = INK;
      g.arc(ex, y + r * 0.1, r * 0.75, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      continue;
    }
    ell(g, ex, y, r, ry); g.fillStyle = '#fff'; g.fill(); g.lineWidth = LW * 0.85; g.strokeStyle = INK; g.stroke();
    if (o.dizzy) {
      g.beginPath(); g.lineWidth = 2.2; g.strokeStyle = INK;
      for (let a = 0; a < 9; a += 0.3) { const rr2 = a * r * 0.07; g.lineTo(ex + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
      g.stroke(); continue;
    }
    if (o.x) { g.beginPath(); g.lineWidth = 3; g.moveTo(ex - r * 0.45, y - r * 0.45); g.lineTo(ex + r * 0.45, y + r * 0.45); g.moveTo(ex + r * 0.45, y - r * 0.45); g.lineTo(ex - r * 0.45, y + r * 0.45); g.stroke(); continue; }
    const lx = (o.lx != null ? o.lx : 0.18) * r, ly = (o.ly != null ? o.ly : 0.1) * r;
    const pr = r * (o.pupil || 0.55);
    dot(g, ex + lx, y + ly, pr, o.pupilCol || INK);
    dot(g, ex + lx - pr * 0.35, y + ly - pr * 0.4, pr * 0.38, '#fff');
    if (o.lid) { // halb geschlossene, gelangweilte Lider
      g.save(); ell(g, ex, y, r, ry); g.clip(); g.fillStyle = o.lidCol || '#9D6BD8'; g.fillRect(ex - r - 2, y - ry - 2, r * 2 + 4, ry * (o.lid) + 2); g.restore();
      g.beginPath(); g.lineWidth = LW * 0.8; g.strokeStyle = INK; g.moveTo(ex - r * 0.95, y - ry + ry * o.lid); g.lineTo(ex + r * 0.95, y - ry + ry * o.lid); g.stroke();
    }
    if (o.angry) { g.beginPath(); g.lineWidth = LW; g.strokeStyle = INK; g.moveTo(ex - k * r * 1.1, y - ry * 1.05); g.lineTo(ex + k * r * 0.6, y - ry * 0.55); g.stroke(); }
    if (o.sad) { g.beginPath(); g.lineWidth = LW * 0.9; g.strokeStyle = INK; g.moveTo(ex - k * r * 0.9, y - ry * 0.75); g.lineTo(ex + k * r * 0.7, y - ry * 1.15); g.stroke(); }
  }
}
function mouth(g, x, y, w, kind = 'smile', o = {}) {
  g.lineWidth = LW * 0.9; g.strokeStyle = INK; g.lineCap = 'round';
  if (kind === 'smile') { g.beginPath(); g.arc(x, y - w * 0.3, w * 0.5, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); return; }
  if (kind === 'flat') { g.beginPath(); g.moveTo(x - w * 0.4, y); g.lineTo(x + w * 0.4, y); g.stroke(); return; }
  if (kind === 'frown') { g.beginPath(); g.arc(x, y + w * 0.45, w * 0.45, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke(); return; }
  if (kind === 'wavy') { g.beginPath(); g.moveTo(x - w / 2, y); for (let i = 1; i <= 4; i++) g.quadraticCurveTo(x - w / 2 + (i - 0.5) * w / 4, y + (i % 2 ? -4 : 4), x - w / 2 + i * w / 4, y); g.stroke(); return; }
  // offener Mund (grin / open / o / teeth)
  g.beginPath();
  if (kind === 'o') ell(g, x, y, w * 0.28, w * 0.34);
  else if (kind === 'open') { g.moveTo(x - w / 2, y - w * 0.12); g.quadraticCurveTo(x, y - w * 0.22, x + w / 2, y - w * 0.12); g.quadraticCurveTo(x + w * 0.35, y + w * 0.62, x, y + w * 0.62); g.quadraticCurveTo(x - w * 0.35, y + w * 0.62, x - w / 2, y - w * 0.12); }
  else { g.moveTo(x - w / 2, y - w * 0.1); g.quadraticCurveTo(x, y + w * 0.05, x + w / 2, y - w * 0.1); g.quadraticCurveTo(x + w * 0.4, y + w * 0.45, x, y + w * 0.48); g.quadraticCurveTo(x - w * 0.4, y + w * 0.45, x - w / 2, y - w * 0.1); }
  g.closePath();
  g.fillStyle = o.inner || '#7A2335'; g.fill();
  g.save(); g.clip();
  if (kind !== 'o') { ell(g, x, y + w * 0.52, w * 0.3, w * 0.2); g.fillStyle = o.tongue || '#FF6F8E'; g.fill(); }
  if (kind === 'teeth' || o.teeth) { g.fillStyle = '#fff'; g.fillRect(x - w * 0.18, y - w * 0.2, w * 0.16, w * 0.2); g.fillRect(x + w * 0.04, y - w * 0.2, w * 0.14, w * 0.17); }
  g.restore();
  g.stroke();
}
function cheeks(g, x, y, s, col = '#FF8FA3') { g.save(); g.globalAlpha = 0.55; ell(g, x - s, y, s * 0.28, s * 0.17); g.fillStyle = col; g.fill(); ell(g, x + s, y, s * 0.28, s * 0.17); g.fill(); g.restore(); }

// ---------- Text ----------
function txt(g, s, x, y, size, fill = '#fff', o = {}) {
  g.font = `${o.weight || 700} ${size}px ${FONT}`;
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'middle';
  g.lineJoin = 'round';
  if (o.shadow !== false) { g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = size * (o.lw || 0.2); g.strokeText(s, x, y + size * 0.09); }
  g.strokeStyle = INK; g.lineWidth = size * (o.lw || 0.2); g.strokeText(s, x, y);
  g.fillStyle = fill; g.fillText(s, x, y);
}

// ---------- Sprite-Cache ----------
const SPR = new Map();
function spr(key, w, h, ax, ay, fn) {
  let s = SPR.get(key);
  if (s && s.k === VIEW.cache) return s;
  const k = VIEW.cache;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k));
  const g = c.getContext('2d');
  g.scale(k, k); g.translate(ax, ay); g.lineJoin = 'round'; g.lineCap = 'round';
  fn(g);
  s = { cv: c, w, h, ax, ay, k, tint: null };
  SPR.set(key, s);
  return s;
}
// Einfarbige Silhouette eines Sprites (für Hit-Flash, Frost, Schatten)
function tinted(s, color) {
  if (!s.tint) s.tint = {};
  let c = s.tint[color];
  if (c) return c;
  c = document.createElement('canvas'); c.width = s.cv.width; c.height = s.cv.height;
  const g = c.getContext('2d');
  g.drawImage(s.cv, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  s.tint[color] = c;
  return c;
}
// Zeichnet ein Sprite mit Anker an (x,y), Skalierung und Drehung
function dspr(g, s, x, y, sx = 1, sy = 1, rot = 0, tint = null, tintA = 1) {
  g.save();
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (sx !== 1 || sy !== 1) g.scale(sx, sy);
  g.drawImage(s.cv, -s.ax, -s.ay, s.w, s.h);
  if (tint) { g.globalAlpha *= tintA; g.drawImage(tinted(s, tint), -s.ax, -s.ay, s.w, s.h); }
  g.restore();
}
resizeListeners.push(changed => { if (changed) SPR.clear(); });

// weicher Bodenschatten
function shadowAt(g, x, y, w, a = 1) {
  const s = spr('shadow', 120, 40, 60, 20, c => {
    const gr = c.createRadialGradient(0, 0, 4, 0, 0, 58);
    gr.addColorStop(0, 'rgba(30,20,50,0.42)'); gr.addColorStop(0.6, 'rgba(30,20,50,0.25)'); gr.addColorStop(1, 'rgba(30,20,50,0)');
    c.fillStyle = gr; c.save(); c.scale(1, 0.33); c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.fill(); c.restore();
  });
  g.save(); g.globalAlpha *= a; g.drawImage(s.cv, x - w / 2, y - w / 6, w, w / 3); g.restore();
}
// weicher Leuchtpunkt (vorgerendert)
function glowAt(g, x, y, r, color, a = 1) {
  const s = spr('glow' + color, 128, 128, 64, 64, c => {
    const gr = c.createRadialGradient(0, 0, 2, 0, 0, 64);
    gr.addColorStop(0, rgba(color, 0.9)); gr.addColorStop(0.35, rgba(color, 0.45)); gr.addColorStop(1, rgba(color, 0));
    c.fillStyle = gr; c.fillRect(-64, -64, 128, 128);
  });
  g.save(); g.globalAlpha *= a; g.drawImage(s.cv, x - r, y - r, r * 2, r * 2); g.restore();
}
// Sprite als <img>-Quelle für DOM-Menüs
const _iconUrls = {};
function iconUrl(key, size, drawFn) {
  if (_iconUrls[key]) return _iconUrls[key];
  const c = document.createElement('canvas');
  const k = 2; c.width = size * k; c.height = size * k;
  const g = c.getContext('2d'); g.scale(k, k); g.lineJoin = 'round'; g.lineCap = 'round';
  drawFn(g, size);
  return (_iconUrls[key] = c.toDataURL());
}

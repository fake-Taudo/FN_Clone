// Bühne: feste logische Höhe 720, Breite 1280..1560 je nach Seitenverhältnis, skaliert mit „contain“.
const $ = (sel, el = document) => el.querySelector(sel);
const stage = $('#stage'), cv = $('#cv'), uiRoot = $('#ui'), wipeEl = $('#wipe');
const ctx = cv.getContext('2d', { alpha: false });
const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if (IS_TOUCH) document.body.classList.add('touch');
const VIEW = { w: 1280, h: 720, scale: 1, dpr: 1, ox: 0, px: 1, cache: 1, left: 0, top: 0 };
const INK = '#2B2D42';
const FONT = 'Fredoka, "Arial Rounded MT Bold", "Arial Rounded", system-ui, sans-serif';

// Spielfeld-Geometrie (logische Pixel, ox = Versatz bei breiten Displays)
const GX = 236, GY = 132, CW = 96, CH = 104;
const fieldX = x => VIEW.ox + GX + x * CW;
const rowTop = r => GY + r * CH;
const rowBase = r => GY + r * CH + CH * 0.8;   // „Fußlinie“ der Figuren

let resizeListeners = [];
function layout() {
  const iw = window.innerWidth, ih = window.innerHeight;
  const aspect = iw / ih;
  VIEW.w = Math.round(clamp(720 * aspect, 1280, 1560));
  VIEW.scale = Math.min(iw / VIEW.w, ih / VIEW.h);
  VIEW.dpr = Math.min(2, window.devicePixelRatio || 1);
  VIEW.px = VIEW.scale * VIEW.dpr;
  VIEW.ox = (VIEW.w - 1280) / 2;
  const newCache = clamp(Math.round(VIEW.px * 4) / 4, 1, 2.5);
  const cacheChanged = Math.abs(newCache - VIEW.cache) > 0.01;
  VIEW.cache = newCache;
  const cssW = VIEW.w * VIEW.scale, cssH = VIEW.h * VIEW.scale;
  VIEW.left = Math.round((iw - cssW) / 2); VIEW.top = Math.round((ih - cssH) / 2);
  stage.style.width = VIEW.w + 'px'; stage.style.height = VIEW.h + 'px';
  stage.style.transform = `translate(${VIEW.left}px,${VIEW.top}px) scale(${VIEW.scale})`;
  cv.width = Math.round(VIEW.w * VIEW.px); cv.height = Math.round(VIEW.h * VIEW.px);
  for (const f of resizeListeners) f(cacheChanged);
}
let resizeTimer = 0;
window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 60); });
window.addEventListener('orientationchange', () => setTimeout(layout, 200));
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
// Pull-to-refresh / Doppeltipp-Zoom verhindern
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.scroll')) e.preventDefault(); }, { passive: false });
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const now = Date.now(); if (now - lastTouchEnd < 320 && !e.target.closest('input,textarea')) e.preventDefault(); lastTouchEnd = now; }, { passive: false });

// Bildschirm -> logische Koordinaten
function toLogical(clientX, clientY) {
  return { x: (clientX - VIEW.left) / VIEW.scale, y: (clientY - VIEW.top) / VIEW.scale };
}
function fullscreen() {
  const d = document, el = d.documentElement;
  try {
    if (!d.fullscreenElement && !d.webkitFullscreenElement) (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
    else (d.exitFullscreen || d.webkitExitFullscreen || (() => {})).call(d);
  } catch (e) { /* nicht erlaubt */ }
}
const canFullscreen = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

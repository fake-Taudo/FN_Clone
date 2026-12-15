// Boden je Stil, Wasser (Gerade/ungerade-Regel, Inseln), Sperrflächen und Sonderplatten.
import type { BlockedAreaDef, MapDef, PlateDef, Vec } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, INK, WORLD_H, WORLD_W, alpha, ellipse, fbm, gearPath, gloss, hash2, inkFill, mix, rrect, shade, type Ctx } from "../art";
import { pal, type MapLook } from "./look";

type Canvasish = OffscreenCanvas | HTMLCanvasElement;
function scratch(w: number, h: number): Canvasish {
  return typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : Object.assign(document.createElement("canvas"), { width: w, height: h });
}

/** Weiches Rauschbild in Niedrigauflösung, weich hochskaliert. */
function noiseLayer(c: Ctx, colorAt: (n: number, m: number, x: number, y: number) => string, a = 0.85, seed = 3): void {
  const lw = 160, lh = 90;
  const off = scratch(lw, lh);
  const oc = off.getContext("2d") as Ctx;
  const img = oc.createImageData(lw, lh);
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      const n = fbm(x / 14, y / 14, seed, 4);
      const m = fbm(x / 9 + 40, y / 9, seed + 6, 3);
      const v = parseInt(colorAt(n, m, x / lw * 32, y / lh * 18).slice(1), 16);
      const i = (y * lw + x) * 4;
      img.data[i] = (v >> 16) & 255; img.data[i + 1] = (v >> 8) & 255; img.data[i + 2] = v & 255; img.data[i + 3] = 255;
    }
  }
  oc.putImageData(img, 0, 0);
  c.save();
  c.imageSmoothingEnabled = true;
  c.globalAlpha = a;
  c.drawImage(off as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
  c.restore();
}

function radialSpot(c: Ctx, x: number, y: number, r: number, color: string, a: number): void {
  const g = c.createRadialGradient(x, y, r * 0.15, x, y, r);
  g.addColorStop(0, alpha(color, a));
  g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Geschlossene Fläche mit weich gerundeten Ecken (Kurven durch die Kantenmitten, Ecken als Kontrollpunkte). */
export function tracePoly(c: Ctx, pts: Vec[]): void {
  const n = pts.length;
  const mx = (i: number) => ((pts[i % n][0] + pts[(i + 1) % n][0]) / 2) * CELL;
  const my = (i: number) => ((pts[i % n][1] + pts[(i + 1) % n][1]) / 2) * CELL;
  c.moveTo(mx(0), my(0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(pts[i % n][0] * CELL, pts[i % n][1] * CELL, mx(i), my(i));
  c.closePath();
}

/** Darf hier Bodendetail hin (nicht auf Weg, Wasser oder Sperrfläche)? */
function free(rt: MapRuntime, x: number, y: number, pad = 0.85): boolean {
  const cx = x / CELL, cy = y / CELL;
  return rt.pathDistance(cx, cy) >= pad && !rt.isWater(cx, cy) && !rt.isBlocked(cx, cy);
}

// ---------------------------------------------------------------- Boden

export function drawGround(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  const P = def.palette;
  const base = P.boden, dark = P.bodenDunkel, moss = P.moos;
  c.fillStyle = base;
  c.fillRect(0, 0, WORLD_W, WORLD_H);
  const seed = def.id.charCodeAt(2) * 7 + def.id.charCodeAt(1);
  noiseLayer(c, (n, m) => {
    let col = base;
    if (n < 0.42) col = mix(base, dark, Math.min(1, (0.42 - n) * 2.2));
    if (m > 0.62) col = mix(col, moss, Math.min(0.7, (m - 0.62) * 2.5));
    return col;
  }, look.ground === "metall" || look.ground === "all" ? 0.5 : 0.85, seed);

  switch (look.ground) {
    case "gras": grass(c, def, rt, look); break;
    case "laub": canopy(c, def, rt); break;
    case "sand": sand(c, def, rt); break;
    case "stein": flagstones(c, def, rt, 1.6, 0.22); grass(c, def, rt, look); break;
    case "pflaster": flagstones(c, def, rt, 1.0, 0.3); break;
    case "asche": ash(c, def, rt); break;
    case "moor": bog(c, def, rt, look); break;
    case "metall": plates(c, def, rt, 2); break;
    case "all": plates(c, def, rt, 1.6); deckLines(c, def, rt); break;
    case "schnee": snow(c, def, rt); break;
    case "fels": rock(c, def, rt, look); break;
  }

  // Randabdunklung
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const side = i % 4;
    const x = side === 0 ? t * WORLD_W : side === 1 ? WORLD_W : side === 2 ? (1 - t) * WORLD_W : 0;
    const y = side === 0 ? 0 : side === 1 ? t * WORLD_H : side === 2 ? WORLD_H : (1 - t) * WORLD_H;
    radialSpot(c, x + (hash2(i, 1) - 0.5) * 120, y + (hash2(i, 2) - 0.5) * 120, 150 + hash2(i, 3) * 120, look.edge, look.edgeA);
  }
  if (look.sun) for (let i = 0; i < 9; i++) radialSpot(c, 200 + hash2(i, 7) * 1200, 120 + hash2(i, 8) * 660, 60 + hash2(i, 9) * 70, look.sun, 0.16);
}

function grass(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  const P = def.palette;
  c.lineCap = "round";
  for (let i = 0; i < look.tufts; i++) {
    const x = hash2(i, 11) * WORLD_W, y = hash2(i, 12) * WORLD_H;
    if (!free(rt, x, y)) continue;
    const s = 5 + hash2(i, 13) * 6;
    c.strokeStyle = hash2(i, 14) > 0.5 ? shade(P.bodenDunkel, 0.05) : shade(P.moos, -0.05);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x - s * 0.5, y - s);
    c.moveTo(x, y); c.lineTo(x + 0.5, y - s * 1.2);
    c.moveTo(x, y); c.lineTo(x + s * 0.55, y - s * 0.9);
    c.stroke();
  }
  const leaf = def.stil === "mangrove" ? "#C98A5A" : "#E0863C";
  for (let i = 0; i < look.tufts / 7; i++) {
    const x = hash2(i, 21) * WORLD_W, y = hash2(i, 22) * WORLD_H;
    if (!free(rt, x, y, 0.9)) continue;
    c.save();
    c.translate(x, y);
    c.rotate(hash2(i, 23) * 6.28);
    c.fillStyle = alpha(hash2(i, 24) > 0.5 ? P.moos : leaf, 0.55);
    c.beginPath(); c.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}

/** Blätterdach (M18): große Blattbüschel in mehreren Grüntönen, dazwischen Sonnenflecken. */
function canopy(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const P = def.palette;
  const greens = [P.bodenDunkel, mix(P.boden, P.bodenDunkel, 0.4), P.boden, P.moos];
  for (let i = 0; i < 340; i++) {
    const x = hash2(i, 61) * WORLD_W, y = hash2(i, 62) * WORLD_H;
    if (!free(rt, x, y, 0.7)) continue;
    const r = 10 + hash2(i, 63) * 16;
    c.save();
    c.translate(x, y);
    c.rotate(hash2(i, 64) * 6.28);
    c.fillStyle = alpha(greens[Math.floor(hash2(i, 65) * 4)], 0.75);
    c.beginPath(); c.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = alpha(shade(P.bodenDunkel, -0.3), 0.35);
    c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(-r * 0.9, 0); c.lineTo(r * 0.9, 0); c.stroke();
    c.restore();
  }
  // Äste unter dem Laub
  c.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const x = hash2(i, 71) * WORLD_W, y = hash2(i, 72) * WORLD_H, a = hash2(i, 73) * 6.28, l = 60 + hash2(i, 74) * 90;
    const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l;
    if (!free(rt, x, y, 1.2) || !free(rt, ex, ey, 1.2)) continue;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + 12, (y + ey) / 2 - 10, ex, ey);
    c.strokeStyle = alpha(pal(def, "holz", "#A9714B"), 0.55); c.lineWidth = 7; c.stroke();
  }
}

function sand(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const P = def.palette;
  c.lineCap = "round";
  for (let i = 0; i < 150; i++) {
    const x = hash2(i, 31) * WORLD_W, y = hash2(i, 32) * WORLD_H;
    if (!free(rt, x, y, 1)) continue;
    const w = 18 + hash2(i, 33) * 26;
    c.strokeStyle = alpha(shade(P.bodenDunkel, -0.05), 0.35);
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 7, x + w, y); c.stroke();
    c.strokeStyle = alpha(shade(P.boden, 0.4), 0.45);
    c.beginPath(); c.moveTo(x - w * 0.8, y - 3); c.quadraticCurveTo(x, y - 9, x + w * 0.8, y - 3); c.stroke();
  }
  for (let i = 0; i < 90; i++) {
    const x = hash2(i, 34) * WORLD_W, y = hash2(i, 35) * WORLD_H;
    if (!free(rt, x, y, 0.9)) continue;
    ellipse(c, x, y, 1.6 + hash2(i, 36) * 1.6, 1.2 + hash2(i, 37));
    c.fillStyle = alpha(shade(P.bodenDunkel, -0.25), 0.55); c.fill();
  }
}

/** Steinplatten (Tempel, Platz): unregelmäßige Fugen, leicht versetzt. */
function flagstones(c: Ctx, def: MapDef, rt: MapRuntime, size: number, a: number): void {
  const P = def.palette;
  const s = size * CELL;
  c.lineWidth = 2;
  for (let row = 0; row * s < WORLD_H + s; row++) {
    const off = (row % 2) * s * 0.5;
    for (let col = -1; col * s < WORLD_W + s; col++) {
      const x = col * s + off + (hash2(col, row, 3) - 0.5) * s * 0.12, y = row * s;
      const w = s * (0.92 + hash2(col, row, 4) * 0.08), h = s * 0.94;
      if (!free(rt, x + w / 2, y + h / 2, 0.6)) continue;
      rrect(c, x + 2, y + 2, w - 4, h - 4, 6);
      c.fillStyle = alpha(hash2(col, row, 5) > 0.5 ? shade(P.boden, 0.08) : shade(P.boden, -0.06), 0.6);
      c.fill();
      c.strokeStyle = alpha(shade(P.bodenDunkel, -0.35), a);
      c.stroke();
      if (hash2(col, row, 6) > 0.8) { // Riss
        c.beginPath(); c.moveTo(x + w * 0.2, y + h * 0.3); c.lineTo(x + w * 0.45, y + h * 0.5); c.lineTo(x + w * 0.4, y + h * 0.8);
        c.strokeStyle = alpha(INK, 0.18); c.stroke();
      }
    }
  }
}

function ash(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const P = def.palette;
  const glow = pal(def, "lava", pal(def, "rost", "#FF6B35"));
  for (let i = 0; i < 260; i++) {
    const x = hash2(i, 41) * WORLD_W, y = hash2(i, 42) * WORLD_H;
    if (!free(rt, x, y, 0.8)) continue;
    ellipse(c, x, y, 1.5 + hash2(i, 43) * 3, 1 + hash2(i, 44) * 2);
    c.fillStyle = alpha(hash2(i, 45) > 0.5 ? shade(P.boden, 0.25) : shade(P.bodenDunkel, -0.3), 0.6); c.fill();
  }
  // Risse (im Vulkan glühend, im Schrott ölig)
  const hot = def.stil === "vulkan";
  c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < 22; i++) {
    let x = hash2(i, 46) * WORLD_W, y = hash2(i, 47) * WORLD_H;
    if (!free(rt, x, y, 1.2)) continue;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (hash2(i, k + 50) - 0.5) * 50; y += (hash2(i, k + 60) - 0.3) * 30; c.lineTo(x, y); }
    if (hot) { c.strokeStyle = alpha(glow, 0.25); c.lineWidth = 7; c.stroke(); }
    c.strokeStyle = hot ? alpha(glow, 0.8) : alpha(shade(P.bodenDunkel, -0.5), 0.55);
    c.lineWidth = hot ? 2.2 : 2;
    c.stroke();
  }
}

function bog(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  const P = def.palette;
  for (let i = 0; i < 40; i++) {
    const x = hash2(i, 81) * WORLD_W, y = hash2(i, 82) * WORLD_H;
    if (!free(rt, x, y, 1.2)) continue;
    const r = 14 + hash2(i, 83) * 22;
    ellipse(c, x, y, r, r * 0.45);
    c.fillStyle = alpha(shade(P.bodenDunkel, -0.35), 0.45); c.fill();
    ellipse(c, x - r * 0.3, y - r * 0.1, r * 0.3, r * 0.08);
    c.fillStyle = alpha("#FFFFFF", 0.12); c.fill();
    for (let k = 0; k < 2; k++) { ellipse(c, x + (hash2(i, k + 84) - 0.5) * r, y + (hash2(i, k + 86) - 0.5) * r * 0.3, 2.2, 2.2); c.strokeStyle = alpha("#FFFFFF", 0.25); c.lineWidth = 1; c.stroke(); }
  }
  grass(c, def, rt, look);
}

/** Metallplatten mit Nieten und Fugen (Zahnradstadt, Schrott, Hauptwerk, Station). */
function plates(c: Ctx, def: MapDef, rt: MapRuntime, size: number): void {
  const P = def.palette;
  const s = size * CELL;
  for (let row = 0; row * s < WORLD_H; row++) {
    for (let col = 0; col * s < WORLD_W; col++) {
      const x = col * s, y = row * s;
      const shadeK = (hash2(col, row, 9) - 0.5) * 0.12;
      c.fillStyle = alpha(shade(P.boden, shadeK), 0.55);
      c.fillRect(x + 1, y + 1, s - 2, s - 2);
      c.strokeStyle = alpha(shade(P.bodenDunkel, -0.4), 0.5);
      c.lineWidth = 2;
      c.strokeRect(x + 1, y + 1, s - 2, s - 2);
      c.strokeStyle = alpha(shade(P.boden, 0.35), 0.25);
      c.beginPath(); c.moveTo(x + 3, y + s - 3); c.lineTo(x + 3, y + 3); c.lineTo(x + s - 3, y + 3); c.stroke();
      for (const [dx, dy] of [[7, 7], [s - 7, 7], [7, s - 7], [s - 7, s - 7]]) {
        ellipse(c, x + dx, y + dy, 2.4, 2.4);
        c.fillStyle = alpha(shade(P.boden, 0.3), 0.7); c.fill();
      }
    }
  }
  // Warnstreifen und Bodenzahnräder an freien Stellen
  const warn = pal(def, "akzent", "#F2C14E");
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(hash2(i, 91) * 15) * s, y = Math.floor(hash2(i, 92) * 8) * s;
    if (!free(rt, x + s / 2, y + s / 2, 1.6)) continue;
    c.save();
    c.beginPath(); c.rect(x + 6, y + s - 16, s - 12, 10); c.clip();
    c.fillStyle = alpha(INK, 0.55); c.fillRect(x, y + s - 16, s, 10);
    c.fillStyle = alpha(warn, 0.75);
    for (let k = -10; k < s; k += 14) { c.beginPath(); c.moveTo(x + k, y + s - 6); c.lineTo(x + k + 7, y + s - 16); c.lineTo(x + k + 14, y + s - 16); c.lineTo(x + k + 7, y + s - 6); c.fill(); }
    c.restore();
  }
  if (def.stil === "schrott") {
    for (let i = 0; i < 60; i++) {
      const x = hash2(i, 93) * WORLD_W, y = hash2(i, 94) * WORLD_H;
      if (!free(rt, x, y, 0.9)) continue;
      c.save(); c.translate(x, y); c.rotate(hash2(i, 95) * 6.28);
      c.fillStyle = alpha(hash2(i, 96) > 0.5 ? pal(def, "rost", "#C8553D") : pal(def, "stahl", "#8D99AE"), 0.7);
      c.fillRect(-5, -2, 10 + hash2(i, 97) * 6, 4);
      c.restore();
    }
  }
}

function deckLines(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const neon = pal(def, "neon", "#19D3C5");
  c.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const vertical = hash2(i, 101) > 0.5;
    const p = (vertical ? Math.floor(hash2(i, 102) * 20) : Math.floor(hash2(i, 102) * 11)) * 1.6 * CELL;
    const a = hash2(i, 103) * (vertical ? WORLD_H : WORLD_W), l = 80 + hash2(i, 104) * 200;
    const [x0, y0, x1, y1] = vertical ? [p, a, p, a + l] : [a, p, a + l, p];
    if (!free(rt, x0, y0, 1) || !free(rt, x1, y1, 1)) continue;
    c.strokeStyle = alpha(neon, 0.22); c.lineWidth = 6;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = alpha(neon, 0.7); c.lineWidth = 2; c.stroke();
  }
}

function snow(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const P = def.palette;
  for (let i = 0; i < 70; i++) {
    const x = hash2(i, 111) * WORLD_W, y = hash2(i, 112) * WORLD_H;
    if (!free(rt, x, y, 1)) continue;
    const w = 30 + hash2(i, 113) * 50;
    ellipse(c, x, y, w, w * 0.25);
    c.fillStyle = alpha(shade(P.bodenDunkel, 0), 0.25); c.fill();
    ellipse(c, x - w * 0.15, y - w * 0.08, w * 0.7, w * 0.14);
    c.fillStyle = alpha("#FFFFFF", 0.6); c.fill();
  }
  for (let i = 0; i < 180; i++) {
    const x = hash2(i, 114) * WORLD_W, y = hash2(i, 115) * WORLD_H;
    if (!free(rt, x, y, 0.8)) continue;
    c.fillStyle = hash2(i, 116) > 0.5 ? "rgba(255,255,255,0.9)" : alpha(pal(def, "eis", "#B8E1FF"), 0.9);
    c.fillRect(x, y, 2, 2);
  }
}

function rock(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  const P = def.palette;
  c.lineCap = "round"; c.lineJoin = "round";
  for (let i = 0; i < 46; i++) {
    let x = hash2(i, 121) * WORLD_W, y = hash2(i, 122) * WORLD_H;
    if (!free(rt, x, y, 1)) continue;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 3; k++) { x += (hash2(i, k + 123) - 0.5) * 40; y += (hash2(i, k + 127) - 0.5) * 30; c.lineTo(x, y); }
    c.strokeStyle = alpha(shade(P.bodenDunkel, -0.45), 0.45); c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = alpha(shade(P.boden, 0.3), 0.25); c.lineWidth = 1; c.stroke();
  }
  // Gesteinsplatten
  for (let i = 0; i < 30; i++) {
    const x = hash2(i, 131) * WORLD_W, y = hash2(i, 132) * WORLD_H;
    if (!free(rt, x, y, 1.2)) continue;
    const r = 18 + hash2(i, 133) * 26;
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28, rr = r * (0.7 + hash2(i, k + 134) * 0.3); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.55); }
    c.closePath();
    c.fillStyle = alpha(shade(P.boden, hash2(i, 140) > 0.5 ? 0.1 : -0.12), 0.5); c.fill();
  }
  if (def.stil === "hoehle") {
    const cols = [pal(def, "kristall", "#19D3C5"), pal(def, "violett", "#9B5DE5"), pal(def, "rosa", "#FF5C8A")];
    for (let i = 0; i < 120; i++) {
      const x = hash2(i, 141) * WORLD_W, y = hash2(i, 142) * WORLD_H;
      if (!free(rt, x, y, 0.8)) continue;
      const col = cols[i % 3];
      radialSpot(c, x, y, 9, col, 0.35);
      c.fillStyle = col; c.fillRect(x - 1, y - 1, 2.5, 2.5);
    }
  } else if (look.tufts) {
    grass(c, def, rt, look);
  }
}

// ---------------------------------------------------------------- Wasser

export function drawWater(c: Ctx, def: MapDef, rt: MapRuntime): void {
  if (!def.wasser.length) return;
  const P = def.palette;
  const wcol = pal(def, "wasser", "#3DA9FC"), deep = pal(def, "wasserTief", shade(wcol, -0.35));
  const all = () => { c.beginPath(); for (const w of def.wasser) tracePoly(c, w); };
  // Ufer (dunkler Saum, außen sichtbar)
  c.save();
  c.lineJoin = "round";
  all();
  c.strokeStyle = alpha(shade(P.bodenDunkel, -0.2), 0.55);
  c.lineWidth = 18;
  c.stroke();
  all();
  c.strokeStyle = def.stil === "moor" ? alpha(shade(P.moos, -0.25), 0.8) : shade(P.boden, 0.18);
  c.lineWidth = 9;
  c.stroke();
  // Wasserfläche
  all();
  c.fillStyle = wcol;
  c.fill("evenodd");
  all();
  c.clip("evenodd");
  // Tiefe: dunkler, je weiter vom Ufer (gröber geschätzt über Rauschen und Abstand zum Rand der Fläche)
  const lw = 128, lh = 72;
  const off = scratch(lw, lh);
  const oc = off.getContext("2d") as Ctx;
  const img = oc.createImageData(lw, lh);
  const [dr, dg, db] = [parseInt(deep.slice(1, 3), 16), parseInt(deep.slice(3, 5), 16), parseInt(deep.slice(5, 7), 16)];
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      const cx = (x + 0.5) / lw * 32, cy = (y + 0.5) / lh * 18;
      let dmin = 3;
      for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7]]) {
        for (let d = 0.4; d < dmin; d += 0.4) if (!rt.isWater(cx + ox * d, cy + oy * d)) { dmin = d; break; }
      }
      const n = fbm(x / 10, y / 10, 17, 3);
      const k = Math.min(1, Math.max(0, (dmin - 0.4) / 2.4) * 0.8 + (n - 0.5) * 0.4);
      const i = (y * lw + x) * 4;
      img.data[i] = dr; img.data[i + 1] = dg; img.data[i + 2] = db; img.data[i + 3] = Math.round(k * 220);
    }
  }
  oc.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(off as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
  const murky = def.stil === "moor";
  // Moor: Entengrütze und Blasen statt Lichtkringeln
  if (murky) {
    for (let i = 0; i < 420; i++) {
      const x = hash2(i, 161) * WORLD_W, y = hash2(i, 162) * WORLD_H;
      if (!rt.isWater(x / CELL, y / CELL) || fbm(x / 90, y / 90, 23, 2) < 0.5) continue;
      ellipse(c, x, y, 2.5 + hash2(i, 163) * 3, 1.6 + hash2(i, 164) * 2);
      c.fillStyle = alpha(mix(P.moos, "#C6F27A", hash2(i, 165) * 0.5), 0.75); c.fill();
    }
  }
  // Lichtkringel
  c.lineCap = "round";
  for (let i = 0; i < (murky ? 60 : 220); i++) {
    const x = hash2(i, 151) * WORLD_W, y = hash2(i, 152) * WORLD_H;
    if (!rt.isWater(x / CELL, y / CELL)) continue;
    const w = 6 + hash2(i, 153) * 12;
    c.strokeStyle = alpha("#FFFFFF", (murky ? 0.08 : 0.18) + hash2(i, 154) * (murky ? 0.08 : 0.2));
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y - 4, x + w, y); c.stroke();
  }
  c.restore();
  // Schaumkante (Moor: schlammiger Rand)
  c.save();
  all();
  c.strokeStyle = murky ? alpha(shade(P.moos, 0.1), 0.6) : "rgba(255,255,255,0.55)";
  c.lineWidth = 3.5;
  c.lineJoin = "round";
  c.stroke();
  c.setLineDash([10, 14]);
  c.strokeStyle = murky ? alpha(P.moos, 0.35) : "rgba(255,255,255,0.35)";
  c.lineWidth = 2;
  c.translate(0, 5);
  all();
  c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- Sperrflächen

export function drawBlocked(c: Ctx, def: MapDef): void {
  for (const a of def.sperrflaechen || []) {
    c.save();
    c.beginPath(); tracePoly(c, a.punkte);
    const bb = bbox(a.punkte);
    switch (a.art) {
      case "lava": lavaPool(c, def, a, bb); break;
      case "abgrund": abyss(c, def, a, bb, "#05060A", "#3A3D52"); break;
      case "kluft": skyGap(c, def, a, bb); break;
      case "leere": space(c, def, a, bb); break;
    }
    c.restore();
  }
}

function bbox(pts: Vec[]): { x0: number; y0: number; x1: number; y1: number; cx: number; cy: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0: x0 * CELL, y0: y0 * CELL, x1: x1 * CELL, y1: y1 * CELL, cx: (x0 + x1) * CELL / 2, cy: (y0 + y1) * CELL / 2 };
}

function lavaPool(c: Ctx, def: MapDef, a: BlockedAreaDef, bb: ReturnType<typeof bbox>): void {
  const lava = pal(def, "lava", "#FF6B35"), glut = pal(def, "glut", "#FFC93C");
  c.strokeStyle = alpha(lava, 0.35); c.lineWidth = 22; c.lineJoin = "round"; c.stroke();
  c.strokeStyle = "#2B1A18"; c.lineWidth = 10; c.stroke();
  const g = c.createRadialGradient(bb.cx, bb.cy, 4, bb.cx, bb.cy, Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) * 0.6);
  g.addColorStop(0, glut); g.addColorStop(0.5, lava); g.addColorStop(1, shade(lava, -0.35));
  c.fillStyle = g; c.fill();
  c.clip();
  // Krusten
  for (let i = 0; i < 26; i++) {
    const x = bb.x0 + hash2(i, 161, bb.cx) * (bb.x1 - bb.x0), y = bb.y0 + hash2(i, 162, bb.cy) * (bb.y1 - bb.y0);
    const r = 6 + hash2(i, 163) * 14;
    c.beginPath();
    for (let k = 0; k < 5; k++) { const an = (k / 5) * 6.28 + hash2(i, k); c.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r * 0.6); }
    c.closePath();
    c.fillStyle = alpha("#3B2320", 0.85); c.fill();
    c.strokeStyle = alpha(glut, 0.8); c.lineWidth = 1.5; c.stroke();
  }
}

function abyss(c: Ctx, _def: MapDef, _a: BlockedAreaDef, bb: ReturnType<typeof bbox>, deep: string, rim: string): void {
  const g = c.createRadialGradient(bb.cx, bb.cy, 4, bb.cx, bb.cy, Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0) * 0.6);
  g.addColorStop(0, deep); g.addColorStop(1, rim);
  c.fillStyle = g; c.fill();
  c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
}

/** Lücke zwischen den Baumkronen: Blick nach unten auf Himmel und Wolken. */
function skyGap(c: Ctx, def: MapDef, _a: BlockedAreaDef, bb: ReturnType<typeof bbox>): void {
  const sky = pal(def, "himmel", "#7FDBDA");
  const g = c.createLinearGradient(bb.x0, 0, bb.x1, 0);
  g.addColorStop(0, shade(sky, -0.35)); g.addColorStop(0.5, sky); g.addColorStop(1, shade(sky, -0.35));
  c.fillStyle = g; c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 9; i++) {
    const x = bb.x0 + hash2(i, 171, bb.cx) * (bb.x1 - bb.x0), y = bb.y0 + hash2(i, 172, bb.cx) * (bb.y1 - bb.y0);
    for (const [dx, dy, r] of [[0, 0, 14], [12, 3, 10], [-12, 4, 9]]) { ellipse(c, x + dx, y + dy, r, r * 0.6); c.fillStyle = "rgba(255,255,255,0.7)"; c.fill(); }
  }
  // Stämme tief unten
  for (let i = 0; i < 4; i++) {
    const y = bb.y0 + hash2(i, 173, bb.cx) * (bb.y1 - bb.y0);
    c.fillStyle = alpha(shade(pal(def, "holz", "#A9714B"), -0.4), 0.45);
    c.fillRect(bb.x0, y, bb.x1 - bb.x0, 6);
  }
  c.restore();
  // Laubkante
  c.lineJoin = "round";
  c.strokeStyle = shade(def.palette.bodenDunkel, -0.3); c.lineWidth = 8; c.stroke();
  c.strokeStyle = def.palette.moos; c.lineWidth = 3; c.setLineDash([6, 9]); c.stroke(); c.setLineDash([]);
}

function space(c: Ctx, def: MapDef, _a: BlockedAreaDef, bb: ReturnType<typeof bbox>): void {
  c.fillStyle = "#07061A"; c.fill();
  c.save();
  c.clip();
  for (let i = 0; i < 40; i++) {
    const x = bb.x0 + hash2(i, 181, bb.cx) * (bb.x1 - bb.x0), y = bb.y0 + hash2(i, 182, bb.cy) * (bb.y1 - bb.y0);
    c.fillStyle = `rgba(255,255,255,${0.4 + hash2(i, 183) * 0.6})`;
    c.fillRect(x, y, 1.5 + hash2(i, 184) * 1.5, 1.5 + hash2(i, 184) * 1.5);
  }
  if (bb.x1 - bb.x0 > 120) radialSpot(c, bb.cx + 20, bb.cy, 50, pal(def, "magenta", "#E05297"), 0.25);
  c.restore();
  const neon = pal(def, "neon", "#19D3C5");
  c.strokeStyle = "#5C6B8A"; c.lineWidth = 8; c.stroke();
  c.strokeStyle = alpha(neon, 0.8); c.lineWidth = 2; c.stroke();
}

// ---------------------------------------------------------------- Sonderplatten

export function drawPlate(c: Ctx, def: MapDef, p: PlateDef): void {
  const x = p.position[0] * CELL, y = p.position[1] * CELL, r = p.radius * CELL;
  if (p.art === "leuchtplatte") {
    const col = pal(def, "akzent", "#19D3C5");
    radialSpot(c, x, y, r * 1.8, col, 0.35);
    c.save(); c.translate(x, y); c.rotate(Math.PI / 4);
    rrect(c, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6, 6);
    inkFill(c, pal(def, "stein", "#8D99AE"), 3);
    rrect(c, -r * 0.55, -r * 0.55, r * 1.1, r * 1.1, 4);
    c.strokeStyle = col; c.lineWidth = 3; c.stroke();
    c.restore();
    c.strokeStyle = col; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x - r * 0.15, y); c.lineTo(x, y - r * 0.2); c.lineTo(x + r * 0.15, y); c.lineTo(x + r * 0.5, y); c.stroke();
    ellipse(c, x, y, 3.5, 3.5); c.fillStyle = "#FFFFFF"; c.fill();
  } else {
    const col = pal(def, "violett", "#9B5DE5"), hi = pal(def, "kristall", "#19D3C5");
    radialSpot(c, x, y, r * 1.8, col, 0.4);
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62); }
    c.closePath();
    inkFill(c, col, 3);
    c.strokeStyle = alpha("#FFFFFF", 0.5); c.lineWidth = 1.5;
    c.beginPath();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.62); }
    c.stroke();
    ellipse(c, x, y, r * 0.35, r * 0.22); c.fillStyle = hi; c.fill();
    gloss(c, x - r * 0.6, y - r * 0.45, r * 0.6, r * 0.14, 0.5);
  }
}

/** Kleines Zahnrad im Boden (für Deko und Platten). */
export function floorGear(c: Ctx, x: number, y: number, r: number, color: string): void {
  c.save();
  c.translate(x, y); c.scale(1, 0.62);
  gearPath(c, 0, 0, r, r * 0.78, 9);
  inkFill(c, color, 2.5);
  ellipse(c, 0, 0, r * 0.35, r * 0.35); c.fillStyle = shade(color, -0.35); c.fill();
  c.restore();
}

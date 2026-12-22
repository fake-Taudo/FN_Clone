// Deko aller 20 Karten – prozedural im dicken Cartoon-Stil. (x, y) ist der Fußpunkt, size die Größe in Welt-Einheiten.
import type { MapDef } from "@sim/types";
import { INK, alpha, ball, block, ellipse, gearPath, gloss, glint, hash2, inkFill, mix, rrect, shade, warnLight, type Ctx } from "../art";
import { floorGear } from "./ground";
import { pal } from "./look";

// ---------------------------------------------------------------- Grundformen

export function shadowAt(c: Ctx, x: number, y: number, rx: number, ry: number, a = 0.25): void {
  ellipse(c, x, y, rx, ry); c.fillStyle = `rgba(0,0,0,${a})`; c.fill();
}

export function glow(c: Ctx, x: number, y: number, r: number, color: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

function leafBlobs(c: Ctx, x: number, y: number, s: number, blobs: [number, number, number][], dark: string, light: string, lw = 3.2): void {
  for (const [bx, by, br] of blobs) { ellipse(c, x + bx * s, y + by * s, br * s, br * s * 0.92); inkFill(c, dark, lw); }
  for (const [bx, by, br] of blobs) { ellipse(c, x + bx * s - 2, y + by * s - 3, br * s * 0.82, br * s * 0.72); c.fillStyle = light; c.fill(); }
  for (const [bx, by, br] of blobs.slice(0, 3)) gloss(c, x + bx * s - br * s * 0.5, y + by * s - br * s * 0.6, br * s * 0.6, br * s * 0.2, 0.3);
}

export function rockShape(c: Ctx, x: number, y: number, w: number, h: number, color: string, seed: number, moss?: string): void {
  shadowAt(c, x + 3, y + 2, w * 0.6, h * 0.22);
  c.beginPath();
  const n = 7;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + (i / n) * Math.PI;
    const k = 0.82 + hash2(i, seed) * 0.22;
    c.lineTo(x + Math.cos(a) * w * 0.5 * k, y - h * 0.15 + Math.sin(a) * h * k);
  }
  c.quadraticCurveTo(x, y + h * 0.18, x - w * 0.5, y - h * 0.1);
  c.closePath();
  const g = c.createLinearGradient(0, y - h, 0, y);
  g.addColorStop(0, shade(color, 0.22)); g.addColorStop(1, shade(color, -0.2));
  inkFill(c, g, 3);
  gloss(c, x - w * 0.32, y - h * 0.85, w * 0.35, h * 0.12, 0.4);
  if (moss) { ellipse(c, x + w * 0.08, y - h * 0.92, w * 0.22, h * 0.1); c.fillStyle = alpha(moss, 0.9); c.fill(); }
}

function crystal(c: Ctx, x: number, y: number, w: number, h: number, color: string, tilt: number): void {
  c.save(); c.translate(x, y); c.rotate(tilt);
  c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(-w / 2, -h * 0.7); c.lineTo(0, -h); c.lineTo(w / 2, -h * 0.7); c.lineTo(w / 2, 0); c.closePath();
  inkFill(c, color, 2.6);
  c.beginPath(); c.moveTo(0, -h); c.lineTo(0, 0); c.strokeStyle = alpha("#FFFFFF", 0.35); c.lineWidth = 1.5; c.stroke();
  c.beginPath(); c.moveTo(-w / 2 + 2, -h * 0.68); c.lineTo(-1, -h * 0.95); c.lineTo(-1, -h * 0.2); c.lineTo(-w / 2 + 2, -h * 0.1); c.closePath();
  c.fillStyle = alpha("#FFFFFF", 0.35); c.fill();
  c.restore();
}

function pole(c: Ctx, x: number, y: number, h: number, w: number, color: string): void {
  rrect(c, x - w / 2, y - h, w, h, w / 3); inkFill(c, color, 2.5);
}

export function flame(c: Ctx, x: number, y: number, s: number): void {
  glow(c, x, y - s * 0.4, s * 2.2, "#FFB347", 0.45);
  c.beginPath(); c.moveTo(x, y - s * 1.3); c.quadraticCurveTo(x + s * 0.7, y - s * 0.3, x, y); c.quadraticCurveTo(x - s * 0.7, y - s * 0.3, x, y - s * 1.3);
  inkFill(c, "#FF7A3D", 2);
  c.beginPath(); c.moveTo(x, y - s * 0.85); c.quadraticCurveTo(x + s * 0.35, y - s * 0.2, x, y - s * 0.05); c.quadraticCurveTo(x - s * 0.35, y - s * 0.2, x, y - s * 0.85);
  c.fillStyle = "#FFE066"; c.fill();
}

export function puff(c: Ctx, x: number, y: number, s: number, color: string, a = 0.75): void {
  for (const [dx, dy, r] of [[0, 0, 0.5], [0.4, -0.25, 0.38], [-0.35, -0.3, 0.34], [0.05, -0.6, 0.32]] as [number, number, number][]) {
    ellipse(c, x + dx * s, y + dy * s, r * s, r * s * 0.85); c.fillStyle = alpha(color, a); c.fill();
  }
}

function crate(c: Ctx, x: number, y: number, s: number, wood: string): void {
  shadowAt(c, x + 3, y + 3, s * 0.55, s * 0.18);
  block(c, x - s / 2, y - s * 0.8, s, s * 0.7, s * 0.12, wood, 4, 3);
  c.strokeStyle = shade(wood, -0.45); c.lineWidth = 2;
  c.beginPath(); c.moveTo(x - s / 2 + 3, y - s * 0.78); c.lineTo(x + s / 2 - 3, y - s * 0.13); c.moveTo(x - s / 2 + 3, y - s * 0.45); c.lineTo(x + s / 2 - 3, y - s * 0.45); c.stroke();
}

function barrel(c: Ctx, x: number, y: number, s: number, color: string, band: string): void {
  shadowAt(c, x + 3, y + 2, s * 0.45, s * 0.16);
  c.beginPath();
  c.ellipse(x, y, s * 0.38, s * 0.14, 0, 0, Math.PI);
  c.lineTo(x - s * 0.38, y - s * 0.85);
  c.ellipse(x, y - s * 0.85, s * 0.38, s * 0.14, 0, Math.PI, 0, true);
  c.closePath();
  const g = c.createLinearGradient(x - s * 0.4, 0, x + s * 0.4, 0);
  g.addColorStop(0, shade(color, -0.25)); g.addColorStop(0.4, shade(color, 0.15)); g.addColorStop(1, shade(color, -0.35));
  inkFill(c, g, 3);
  c.strokeStyle = band; c.lineWidth = 3;
  for (const k of [0.25, 0.62]) { c.beginPath(); c.ellipse(x, y - s * k, s * 0.38, s * 0.13, 0, 0, Math.PI); c.stroke(); }
  ellipse(c, x, y - s * 0.85, s * 0.38, s * 0.14); inkFill(c, shade(color, 0.1), 2.5);
}

function house(c: Ctx, x: number, y: number, w: number, h: number, wall: string, roof: string, roofH: number): void {
  shadowAt(c, x + 6, y + 4, w * 0.62, w * 0.16);
  block(c, x - w / 2, y - h, w, h - 6, 6, wall, 4, 3);
  c.beginPath(); c.moveTo(x - w * 0.62, y - h + 4); c.lineTo(x, y - h - roofH); c.lineTo(x + w * 0.62, y - h + 4); c.closePath();
  inkFill(c, roof, 3.2);
  c.strokeStyle = alpha(shade(roof, -0.4), 0.7); c.lineWidth = 2;
  for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x - w * 0.62 + k * w * 0.15, y - h + 4 - k * roofH * 0.25 * 0.95); c.lineTo(x + w * 0.62 - k * w * 0.15, y - h + 4 - k * roofH * 0.25 * 0.95); c.stroke(); }
}

function bird(c: Ctx, x: number, y: number, s: number, body: string, beak: string, legs: boolean): void {
  shadowAt(c, x + 2, y + 2, s * 0.35, s * 0.1);
  if (legs) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 2, y - s * 0.45); c.moveTo(x + 3, y); c.lineTo(x + 2, y - s * 0.45); c.stroke(); }
  const by = legs ? y - s * 0.55 : y - s * 0.2;
  ellipse(c, x, by, s * 0.42, s * 0.24); inkFill(c, body, 2.4);
  ellipse(c, x + s * 0.28, by - s * 0.28, s * 0.15, s * 0.14); inkFill(c, body, 2.2);
  c.beginPath(); c.moveTo(x + s * 0.4, by - s * 0.3); c.lineTo(x + s * 0.62, by - s * 0.25); c.lineTo(x + s * 0.4, by - s * 0.22); c.closePath(); inkFill(c, beak, 1.6);
  ellipse(c, x + s * 0.3, by - s * 0.31, 1.6, 1.6); c.fillStyle = INK; c.fill();
  c.beginPath(); c.moveTo(x - s * 0.25, by - s * 0.05); c.quadraticCurveTo(x, by - s * 0.2, x + s * 0.15, by); c.strokeStyle = alpha(INK, 0.5); c.lineWidth = 1.6; c.stroke();
}

// ---------------------------------------------------------------- Deko

/** Hohe Deko (wird mit Türmen und Rostlingen nach y sortiert, damit Figuren dahinter verschwinden). */
export const TALL_DECO = new Set([
  "baum", "palme", "tanne", "totbaum", "mangrove", "leuchtturm", "zahnradturm", "schornstein", "schlot", "seilbahnmast",
  "laterne", "statue", "stalagmit", "kuppel", "lampe", "fackel", "huette", "werkhalle", "tempel", "tank", "maschine",
  "stand", "dampfrohr", "warnlampe", "warnlicht", "ruine", "saeulenrest", "klippe", "schrott",
]);

export function drawDeco(c: Ctx, def: MapDef, typ: string, x: number, y: number, size: number, rnd: number, variante = 0): void {
  const P = def.palette;
  const s = size;
  const wood = pal(def, "holz", "#8B5A2B");
  switch (typ) {
    // ---------------- Pflanzen
    case "baum": {
      shadowAt(c, x + 6, y + s * 0.2, s * 0.6, s * 0.22);
      rrect(c, x - s * 0.13, y - s * 0.5, s * 0.26, s * 0.7, s * 0.08); inkFill(c, "#8B5A2B", 3.2);
      c.strokeStyle = "#6b4220"; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x - s * 0.03, y - s * 0.35); c.lineTo(x - s * 0.05, y + s * 0.1); c.stroke();
      leafBlobs(c, x, y, s, [[-0.38, -0.75, 0.42], [0.35, -0.8, 0.4], [0, -1.05, 0.5], [-0.1, -0.62, 0.42], [0.25, -0.55, 0.36]], P.bodenDunkel, mix(P.bodenDunkel, P.boden, 0.6));
      if (rnd > 0.5) ball(c, x + s * 0.2, y - s * 0.5, s * 0.07, "#E0863C", 2);
      break;
    }
    case "palme": {
      shadowAt(c, x + 10, y + 4, s * 0.7, s * 0.2);
      c.lineCap = "round";
      const lean = (rnd - 0.5) * 0.6;
      const tx = x + lean * s, ty = y - s * 1.5;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * s * 0.2, y - s * 0.8, tx, ty);
      c.strokeStyle = INK; c.lineWidth = s * 0.2; c.stroke();
      c.strokeStyle = "#B07A45"; c.lineWidth = s * 0.13; c.stroke();
      for (let k = 1; k < 6; k++) { const t = k / 6; const px = x + (tx - x) * t, py = y + (ty - y) * t; c.beginPath(); c.moveTo(px - s * 0.06, py); c.lineTo(px + s * 0.06, py - 3); c.strokeStyle = "#7A5030"; c.lineWidth = 2; c.stroke(); }
      for (let k = 0; k < 6; k++) {
        const a = -Math.PI / 2 + (k - 2.5) * 0.62;
        const ex = tx + Math.cos(a) * s * 0.9, ey = ty + Math.sin(a) * s * 0.5 + s * 0.25;
        c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * s * 0.5, ty + Math.sin(a) * s * 0.5 - s * 0.2, ex, ey);
        c.strokeStyle = INK; c.lineWidth = s * 0.2; c.stroke();
        c.strokeStyle = k % 2 ? "#2FBF71" : "#1B9F5C"; c.lineWidth = s * 0.13; c.stroke();
      }
      for (const dx of [-0.08, 0.08]) ball(c, tx + dx * s, ty + s * 0.08, s * 0.07, "#8B5A2B", 2);
      break;
    }
    case "tanne": {
      shadowAt(c, x + 6, y + 3, s * 0.5, s * 0.16);
      rrect(c, x - s * 0.07, y - s * 0.3, s * 0.14, s * 0.32, 3); inkFill(c, "#6b4220", 2.5);
      for (let k = 0; k < 3; k++) {
        const ty = y - s * (0.25 + k * 0.38), w = s * (0.55 - k * 0.13);
        c.beginPath(); c.moveTo(x - w, ty); c.lineTo(x, ty - s * 0.55); c.lineTo(x + w, ty); c.closePath();
        inkFill(c, "#1E6B4A", 3);
        c.beginPath(); c.moveTo(x - w * 0.85, ty - 2); c.quadraticCurveTo(x, ty - s * 0.12, x + w * 0.85, ty - 2); c.lineTo(x + w * 0.5, ty - s * 0.2); c.lineTo(x - w * 0.5, ty - s * 0.2); c.closePath();
        c.fillStyle = "#FFFFFF"; c.fill();
      }
      c.beginPath(); c.moveTo(x - s * 0.1, y - s * 1.32); c.lineTo(x, y - s * 1.42); c.lineTo(x + s * 0.1, y - s * 1.32); c.closePath(); c.fillStyle = "#FFFFFF"; c.fill();
      break;
    }
    case "totbaum": {
      shadowAt(c, x + 6, y + 3, s * 0.5, s * 0.16);
      c.lineCap = "round";
      const branch = (x0: number, y0: number, a: number, l: number, w: number, d: number) => {
        const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
        c.strokeStyle = INK; c.lineWidth = w + 3; c.stroke();
        c.strokeStyle = "#5E5148"; c.lineWidth = w; c.stroke();
        if (d > 0) { branch(x1, y1, a - 0.5, l * 0.65, w * 0.6, d - 1); branch(x1, y1, a + 0.45, l * 0.6, w * 0.6, d - 1); }
      };
      branch(x, y, -Math.PI / 2 + (rnd - 0.5) * 0.3, s * 0.6, s * 0.16, 2);
      break;
    }
    case "mangrove": {
      shadowAt(c, x + 6, y + 3, s * 0.6, s * 0.16, 0.2);
      c.lineCap = "round";
      for (let k = 0; k < 5; k++) {
        const fx = x + (k - 2) * s * 0.18;
        c.beginPath(); c.moveTo(fx, y + 2); c.quadraticCurveTo(fx + (k - 2) * 2, y - s * 0.3, x + (k - 2) * s * 0.05, y - s * 0.5);
        c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
        c.strokeStyle = "#7A5A3A"; c.lineWidth = 3.4; c.stroke();
      }
      rrect(c, x - s * 0.08, y - s * 0.9, s * 0.16, s * 0.45, 3); inkFill(c, "#7A5A3A", 2.6);
      leafBlobs(c, x, y - s * 0.1, s * 0.9, [[-0.42, -0.95, 0.38], [0.4, -0.95, 0.36], [0, -1.2, 0.45]], "#1B7F4C", variante === 1 ? "#4FB56A" : variante === 2 ? "#2F9A58" : "#3DAA62");
      break;
    }
    case "busch": {
      shadowAt(c, x + 3, y + 4, s * 0.7, s * 0.25, 0.2);
      for (const [bx, by, br] of [[-0.35, -0.2, 0.42], [0.3, -0.22, 0.4], [0, -0.45, 0.45]] as [number, number, number][]) {
        ellipse(c, x + bx * s, y + by * s, br * s, br * s * 0.85); inkFill(c, mix(P.bodenDunkel, P.boden, 0.4), 3);
      }
      gloss(c, x - s * 0.25, y - s * 0.75, s * 0.4, s * 0.12, 0.3);
      if (rnd > 0.4) for (let i = 0; i < 3; i++) { ellipse(c, x + (hash2(i, rnd * 99) - 0.5) * s * 0.9, y - s * 0.3 + (hash2(i, rnd * 77) - 0.5) * s * 0.4, 2.6, 2.6); c.fillStyle = "#FF5C8A"; c.fill(); }
      break;
    }
    case "farn": {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.45;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.4 - 4, x + Math.cos(a) * s, y + Math.sin(a) * s);
        c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke();
        c.strokeStyle = P.moos; c.lineWidth = 2.6; c.stroke();
      }
      break;
    }
    case "blume": case "orchidee": {
      c.strokeStyle = "#1B7F4C"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3, y - s * 0.3, x, y - s * 0.6); c.stroke();
      const cols = typ === "orchidee" ? ["#C77DFF", "#FF5C8A", "#F7A8D8"] : ["#FF5C8A", "#F2C14E", "#9B5DE5", "#19D3C5"];
      const col = cols[Math.floor(rnd * cols.length)];
      const n = typ === "orchidee" ? 3 : 5;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; ellipse(c, x + Math.cos(a) * s * 0.22, y - s * 0.6 + Math.sin(a) * s * 0.22, s * (typ === "orchidee" ? 0.2 : 0.16), s * 0.16); inkFill(c, col, 1.6); }
      ellipse(c, x, y - s * 0.6, s * 0.12, s * 0.12); c.fillStyle = typ === "orchidee" ? "#FFFFFF" : "#FFC93C"; c.fill();
      if (typ === "orchidee") { ellipse(c, x, y - s * 0.5, s * 0.14, s * 0.1); inkFill(c, "#FFC93C", 1.4); }
      break;
    }
    case "setzling": {
      ellipse(c, x, y, s * 0.4, s * 0.14); c.fillStyle = alpha(pal(def, "erde", "#A9714B"), 0.9); c.fill();
      c.strokeStyle = "#1B7F4C"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.55); c.stroke();
      for (const sd of [-1, 1]) { c.save(); c.translate(x, y - s * 0.5); c.rotate(sd * 0.7); ellipse(c, sd * s * 0.18, -s * 0.05, s * 0.2, s * 0.09); inkFill(c, "#8BD450", 2); c.restore(); }
      ellipse(c, x, y - s * 0.6, s * 0.06, s * 0.06); c.fillStyle = pal(def, "bluete", "#FF5C8A"); c.fill();
      break;
    }
    case "pilz": case "leuchtpilz": {
      const glowCol = typ === "leuchtpilz" ? pal(def, "kristall", "#19D3C5") : "";
      if (glowCol) glow(c, x, y - s * 0.5, s * 1.4, glowCol, 0.5);
      rrect(c, x - s * 0.15, y - s * 0.5, s * 0.3, s * 0.5, s * 0.1); inkFill(c, "#f6ead2", 2);
      c.beginPath(); c.ellipse(x, y - s * 0.5, s * 0.5, s * 0.38, 0, Math.PI, 0); c.closePath();
      inkFill(c, glowCol || "#FF4D4F", 2.4);
      c.fillStyle = glowCol ? "rgba(255,255,255,0.75)" : "#fff";
      for (const [dx, dy] of [[-0.2, -0.65], [0.15, -0.7], [0.3, -0.58]]) { ellipse(c, x + dx * s, y + dy * s, s * 0.07, s * 0.06); c.fill(); }
      break;
    }
    case "schilf": {
      c.lineCap = "round";
      for (let i = 0; i < 5; i++) {
        const bx = x + (i - 2) * s * 0.12, h = s * (0.75 + hash2(i, rnd * 50) * 0.4), lean = (i - 2) * 0.06;
        c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + lean * s, y - h * 0.6, bx + lean * s * 2, y - h);
        c.strokeStyle = INK; c.lineWidth = 4; c.stroke(); c.strokeStyle = "#6E9A3A"; c.lineWidth = 2.2; c.stroke();
        if (i % 2 === 0) { rrect(c, bx + lean * s * 2 - 3, y - h - 2, 6, s * 0.22, 3); inkFill(c, "#7A4F2A", 1.6); }
      }
      break;
    }
    case "gras": {
      c.lineCap = "round";
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.22;
        c.beginPath(); c.moveTo(x + (i - 3) * 2, y); c.quadraticCurveTo(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.5, x + Math.cos(a) * s * 0.75 + 3, y + Math.sin(a) * s * 0.8);
        c.strokeStyle = INK; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = i % 2 ? P.moos : shade(P.moos, -0.2); c.lineWidth = 1.8; c.stroke();
      }
      break;
    }
    case "seerose": {
      c.save(); c.translate(x, y); c.scale(1, 0.55);
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, s * 0.55, 0.35, Math.PI * 2 - 0.05); c.closePath();
      inkFill(c, "#3DAA62", 2.5);
      c.strokeStyle = alpha("#1B7F4C", 0.8); c.lineWidth = 1.4;
      for (let k = 0; k < 6; k++) { const a = 0.6 + k * 0.9; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * s * 0.48, Math.sin(a) * s * 0.48); c.stroke(); }
      c.restore();
      if (rnd > 0.45) for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28; ellipse(c, x + Math.cos(a) * s * 0.12, y - s * 0.08 + Math.sin(a) * s * 0.07, s * 0.12, s * 0.07); inkFill(c, "#FFB3C7", 1.4); }
      break;
    }
    case "koralle": {
      const col = ["#FF8A7A", "#FF5C8A", "#F2C14E"][Math.floor(rnd * 3)];
      c.lineCap = "round";
      const twig = (x0: number, y0: number, a: number, l: number, d: number) => {
        const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
        c.strokeStyle = shade(col, -0.35); c.lineWidth = 6; c.stroke(); c.strokeStyle = col; c.lineWidth = 3.6; c.stroke();
        if (d > 0) { twig(x1, y1, a - 0.55, l * 0.7, d - 1); twig(x1, y1, a + 0.5, l * 0.7, d - 1); }
      };
      twig(x, y, -Math.PI / 2, s * 0.35, 2);
      break;
    }
    case "liane": {
      c.lineCap = "round";
      c.beginPath(); c.moveTo(x - s * 0.2, y - s);
      for (let k = 0; k <= 10; k++) c.lineTo(x - s * 0.2 + Math.sin(k * 0.9 + rnd * 6) * s * 0.12, y - s + (k / 10) * s * 1.2);
      c.strokeStyle = INK; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#3DAA62"; c.lineWidth = 3; c.stroke();
      for (let k = 1; k < 5; k++) { const ly = y - s + k * s * 0.25; ellipse(c, x - s * 0.2 + (k % 2 ? 7 : -7), ly, 6, 3.2); inkFill(c, "#8BD450", 1.6); }
      break;
    }
    case "blattwerk": {
      const greens = ["#1B7F4C", "#2F9A58", "#4FB56A"];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2 + rnd * 3, r = s * 0.28;
        c.save(); c.translate(x + Math.cos(a) * r, y - s * 0.2 + Math.sin(a) * r * 0.55); c.rotate(a);
        c.beginPath(); c.moveTo(-s * 0.3, 0); c.quadraticCurveTo(0, -s * 0.16, s * 0.3, 0); c.quadraticCurveTo(0, s * 0.16, -s * 0.3, 0);
        inkFill(c, greens[(k + variante) % 3], 2.2);
        c.beginPath(); c.moveTo(-s * 0.26, 0); c.lineTo(s * 0.26, 0); c.strokeStyle = alpha("#0A3A20", 0.5); c.lineWidth = 1.2; c.stroke();
        c.restore();
      }
      break;
    }
    case "ast": {
      shadowAt(c, x + 4, y + 4, s * 0.6, s * 0.12);
      c.lineCap = "round";
      c.beginPath(); c.moveTo(x - s * 0.6, y + s * 0.05); c.quadraticCurveTo(x, y - s * 0.25, x + s * 0.6, y - s * 0.05);
      c.strokeStyle = INK; c.lineWidth = s * 0.22; c.stroke(); c.strokeStyle = wood; c.lineWidth = s * 0.15; c.stroke();
      c.beginPath(); c.moveTo(x + s * 0.1, y - s * 0.12); c.quadraticCurveTo(x + s * 0.2, y - s * 0.35, x + s * 0.35, y - s * 0.4);
      c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = wood; c.lineWidth = 4; c.stroke();
      for (const [lx, ly] of [[0.35, -0.42], [-0.35, -0.1], [0.5, -0.12]]) { ellipse(c, x + lx * s, y + ly * s, s * 0.13, s * 0.07); inkFill(c, "#4FB56A", 2); }
      break;
    }
    case "nest": {
      ellipse(c, x, y - s * 0.15, s * 0.45, s * 0.25); inkFill(c, "#A9714B", 2.6);
      c.strokeStyle = alpha("#6b4220", 0.8); c.lineWidth = 1.4;
      for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(x - s * 0.4 + k * 4, y - s * 0.05); c.lineTo(x - s * 0.2 + k * 5, y - s * 0.3); c.stroke(); }
      ellipse(c, x, y - s * 0.22, s * 0.3, s * 0.12); c.fillStyle = "#5A3A20"; c.fill();
      for (const dx of [-0.1, 0.1, 0]) { ellipse(c, x + dx * s, y - s * (dx === 0 ? 0.3 : 0.25), s * 0.08, s * 0.1); inkFill(c, "#BDE8FF", 1.4); }
      break;
    }
    case "haengematte": {
      for (const sd of [-1, 1]) pole(c, x + sd * s * 0.5, y, s * 0.55, 6, wood);
      c.beginPath(); c.moveTo(x - s * 0.5, y - s * 0.45); c.quadraticCurveTo(x, y - s * 0.05, x + s * 0.5, y - s * 0.45);
      c.quadraticCurveTo(x, y + s * 0.1, x - s * 0.5, y - s * 0.45); inkFill(c, pal(def, "sonne", "#FFE08A"), 2.4);
      c.strokeStyle = alpha("#E0863C", 0.8); c.lineWidth = 2;
      for (const k of [-0.2, 0, 0.2]) { c.beginPath(); c.moveTo(x + k * s, y - s * 0.3); c.lineTo(x + k * s, y - s * 0.16); c.stroke(); }
      break;
    }
    // ---------------- Steine, Fels, Eis, Sand
    case "stein": rockShape(c, x, y, s * 1.4, s * 0.65, "#9aa3b5", Math.floor(rnd * 99), P.moos); break;
    case "fels": rockShape(c, x, y, s * 1.4, s * 0.8, shade(P.boden, 0.15), Math.floor(rnd * 99)); glint(c, x + s * 0.2, y - s * 0.5, 2.5); break;
    case "lavastein": {
      rockShape(c, x, y, s * 1.3, s * 0.6, "#3B3434", Math.floor(rnd * 99));
      c.strokeStyle = pal(def, "lava", "#FF6B35"); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.35); c.lineTo(x - s * 0.05, y - s * 0.2); c.lineTo(x + s * 0.2, y - s * 0.4); c.stroke();
      break;
    }
    case "klippe": {
      shadowAt(c, x + 6, y + 3, s * 0.7, s * 0.2);
      for (const [dx, w, h, k] of [[-0.25, 0.8, 0.9, 0.05], [0.25, 0.7, 0.65, -0.05], [0, 0.6, 1.2, 0.12]] as [number, number, number, number][]) {
        rrect(c, x + dx * s - w * s / 2, y - h * s, w * s, h * s, 8);
        const g = c.createLinearGradient(x + dx * s - w * s / 2, 0, x + dx * s + w * s / 2, 0);
        g.addColorStop(0, shade("#8A94A8", k + 0.1)); g.addColorStop(1, shade("#8A94A8", k - 0.25));
        inkFill(c, g, 3);
      }
      ellipse(c, x, y - s * 1.18, s * 0.26, s * 0.08); c.fillStyle = P.moos; c.fill();
      break;
    }
    case "stalagmit": {
      shadowAt(c, x + 4, y + 2, s * 0.4, s * 0.12);
      c.beginPath(); c.moveTo(x - s * 0.32, y); c.quadraticCurveTo(x - s * 0.15, y - s * 0.6, x - s * 0.02, y - s * 1.2); c.quadraticCurveTo(x + s * 0.12, y - s * 0.55, x + s * 0.32, y); c.closePath();
      const g = c.createLinearGradient(x - s * 0.3, 0, x + s * 0.3, 0);
      g.addColorStop(0, shade(P.moos, 0.25)); g.addColorStop(1, shade(P.bodenDunkel, -0.1));
      inkFill(c, g, 3);
      c.strokeStyle = alpha("#FFFFFF", 0.25); c.lineWidth = 1.5;
      for (const k of [0.3, 0.55, 0.8]) { c.beginPath(); c.moveTo(x - s * 0.3 * (1 - k), y - s * k * 1.1); c.lineTo(x + s * 0.25 * (1 - k), y - s * k * 1.1 + 2); c.stroke(); }
      break;
    }
    case "kristall": case "eiskristall": {
      const cols = typ === "eiskristall" ? ["#BDE8FF", "#E6F6FF", "#9AD0FF"] : [pal(def, "kristall", "#19D3C5"), pal(def, "violett", "#9B5DE5"), pal(def, "rosa", "#FF5C8A")];
      const col = cols[variante % cols.length];
      glow(c, x, y - s * 0.4, s * 1.3, col, typ === "kristall" ? 0.45 : 0.2);
      shadowAt(c, x + 3, y + 2, s * 0.45, s * 0.12);
      crystal(c, x - s * 0.22, y, s * 0.26, s * 0.65, shade(col, -0.1), -0.35);
      crystal(c, x + s * 0.22, y, s * 0.24, s * 0.55, shade(col, 0.05), 0.4);
      crystal(c, x, y + 1, s * 0.32, s * 0.95, col, 0.02);
      break;
    }
    case "schneehuegel": {
      ellipse(c, x, y - s * 0.12, s * 0.6, s * 0.3);
      const g = c.createLinearGradient(0, y - s * 0.4, 0, y);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, pal(def, "eis", "#B8E1FF"));
      c.fillStyle = g; c.fill();
      c.strokeStyle = alpha("#8FA6C2", 0.6); c.lineWidth = 2; c.stroke();
      gloss(c, x - s * 0.35, y - s * 0.34, s * 0.4, s * 0.08, 0.7);
      break;
    }
    case "duene": {
      c.beginPath(); c.moveTo(x - s * 0.8, y); c.quadraticCurveTo(x - s * 0.2, y - s * 0.5, x + s * 0.15, y - s * 0.4); c.quadraticCurveTo(x + s * 0.5, y - s * 0.3, x + s * 0.8, y); c.closePath();
      const g = c.createLinearGradient(x - s * 0.5, 0, x + s * 0.5, 0);
      g.addColorStop(0, shade(P.boden, 0.18)); g.addColorStop(0.55, shade(P.boden, 0.05)); g.addColorStop(1, shade(P.bodenDunkel, -0.05));
      c.fillStyle = g; c.fill();
      c.strokeStyle = alpha(shade(P.bodenDunkel, -0.2), 0.45); c.lineWidth = 1.6;
      for (const k of [0.15, 0.3]) { c.beginPath(); c.moveTo(x - s * 0.6, y - s * k * 0.5); c.quadraticCurveTo(x - s * 0.1, y - s * (k + 0.25), x + s * 0.5, y - s * k * 0.4); c.stroke(); }
      break;
    }
    case "pfuetze": case "oelpfuetze": {
      c.save(); c.translate(x, y); c.scale(1, 0.45);
      c.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28, r = s * 0.5 * (0.8 + hash2(k, rnd * 30) * 0.3); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath();
      c.restore();
      if (typ === "oelpfuetze") {
        c.fillStyle = "#1A1C26"; c.fill();
        const g = c.createLinearGradient(x - s * 0.4, y - s * 0.2, x + s * 0.4, y + s * 0.2);
        g.addColorStop(0, "rgba(155,93,229,0.45)"); g.addColorStop(0.5, "rgba(25,211,197,0.35)"); g.addColorStop(1, "rgba(242,193,78,0.4)");
        c.fillStyle = g; c.fill();
      } else {
        c.fillStyle = alpha(pal(def, "kristall", "#3DA9FC"), 0.55); c.fill();
        c.strokeStyle = alpha("#FFFFFF", 0.35); c.lineWidth = 1.5; c.stroke();
      }
      gloss(c, x - s * 0.25, y - s * 0.08, s * 0.25, 3, 0.45);
      break;
    }
    case "terrasse": {
      // Terrassenkante: Bogen aus Steinen mit Grasrand
      c.lineCap = "round";
      c.beginPath(); c.moveTo(x - s * 0.8, y); c.quadraticCurveTo(x, y - s * 0.35, x + s * 0.8, y);
      c.strokeStyle = alpha("#0A321E", 0.35); c.lineWidth = 14; c.stroke();
      c.strokeStyle = "#8A8F7A"; c.lineWidth = 8; c.stroke();
      c.setLineDash([9, 5]); c.strokeStyle = "#5E6352"; c.lineWidth = 8; c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(x - s * 0.8, y - 6); c.quadraticCurveTo(x, y - s * 0.35 - 6, x + s * 0.8, y - 6);
      c.strokeStyle = P.moos; c.lineWidth = 4; c.stroke();
      break;
    }
    // ---------------- Wasser- und Küstentiere
    case "muschel": {
      c.beginPath(); c.moveTo(x, y); for (let k = 0; k <= 8; k++) { const a = Math.PI + (k / 8) * Math.PI; c.lineTo(x + Math.cos(a) * s * 0.5, y - s * 0.05 + Math.sin(a) * s * 0.45); } c.closePath();
      inkFill(c, "#FFD8C2", 2.2);
      c.strokeStyle = alpha("#E0863C", 0.8); c.lineWidth = 1.4;
      for (let k = 1; k < 8; k++) { const a = Math.PI + (k / 8) * Math.PI; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * s * 0.45, y - s * 0.05 + Math.sin(a) * s * 0.4); c.stroke(); }
      break;
    }
    case "krabbe": {
      shadowAt(c, x + 2, y + 2, s * 0.5, s * 0.15);
      c.strokeStyle = INK; c.lineWidth = 2;
      for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x + sd * s * 0.2, y - s * 0.15); c.lineTo(x + sd * s * 0.5, y - s * 0.05 + k * 3); c.stroke(); }
      ellipse(c, x, y - s * 0.2, s * 0.35, s * 0.22); inkFill(c, "#E5484D", 2.2);
      for (const sd of [-1, 1]) { ellipse(c, x + sd * s * 0.45, y - s * 0.45, s * 0.14, s * 0.11); inkFill(c, "#E5484D", 2); }
      for (const sd of [-1, 1]) { ellipse(c, x + sd * s * 0.1, y - s * 0.42, 2.4, 2.4); inkFill(c, "#FFFFFF", 1.2); }
      break;
    }
    case "reiher": bird(c, x, y, s * 1.3, "#D6DDE8", "#F2C14E", true); break;
    case "moewe": bird(c, x, y, s * 1.2, "#FFFFFF", "#F2C14E", false); break;
    case "gischt": {
      c.lineCap = "round";
      for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * s * 0.4, y + Math.sin(a) * s * 0.6, x + Math.cos(a) * s * 0.6, y + Math.sin(a) * s * 0.5); c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 3; c.stroke(); }
      for (let k = 0; k < 6; k++) { ellipse(c, x + (hash2(k, rnd * 9) - 0.5) * s, y - s * 0.3 - hash2(k, rnd * 7) * s * 0.4, 2.5, 2.5); c.fillStyle = "rgba(255,255,255,0.85)"; c.fill(); }
      ellipse(c, x, y, s * 0.5, s * 0.12); c.fillStyle = "rgba(255,255,255,0.55)"; c.fill();
      break;
    }
    case "boje": {
      ellipse(c, x, y, s * 0.6, s * 0.18); c.fillStyle = "rgba(255,255,255,0.35)"; c.fill();
      c.beginPath(); c.moveTo(x - s * 0.35, y); c.lineTo(x - s * 0.2, y - s * 0.7); c.lineTo(x + s * 0.2, y - s * 0.7); c.lineTo(x + s * 0.35, y); c.closePath();
      inkFill(c, "#FF4D4F", 2.4);
      rrect(c, x - s * 0.28, y - s * 0.42, s * 0.56, s * 0.14, 2); c.fillStyle = "#FFFFFF"; c.fill();
      ellipse(c, x, y - s * 0.8, s * 0.1, s * 0.1); inkFill(c, "#FFE066", 1.6);
      break;
    }
    // ---------------- Lichter
    case "fackel": pole(c, x, y, s * 0.9, 7, wood); rrect(c, x - 6, y - s * 0.98, 12, 8, 3); inkFill(c, "#5C4033", 2); flame(c, x, y - s * 0.98, s * 0.32); break;
    case "laterne": {
      shadowAt(c, x + 4, y + 2, s * 0.35, s * 0.1);
      pole(c, x, y, s * 1.3, 6, "#3B2A28");
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - s * 1.28); c.lineTo(x + s * 0.35, y - s * 1.28); c.stroke();
      const red = pal(def, "rot", "#FF4D4F"), gold = pal(def, "gold", "#FFC93C");
      glow(c, x + s * 0.35, y - s * 0.95, s * 1.1, gold, 0.55);
      ellipse(c, x + s * 0.35, y - s * 0.95, s * 0.24, s * 0.3); inkFill(c, red, 2.4);
      c.strokeStyle = alpha(gold, 0.9); c.lineWidth = 1.5;
      for (const k of [-0.12, 0, 0.12]) { c.beginPath(); c.ellipse(x + s * 0.35, y - s * 0.95, Math.abs(k) * s + 1, s * 0.29, 0, 0, Math.PI * 2); c.stroke(); }
      rrect(c, x + s * 0.27, y - s * 1.27, s * 0.16, 5, 2); inkFill(c, gold, 1.6);
      rrect(c, x + s * 0.27, y - s * 0.68, s * 0.16, 5, 2); inkFill(c, gold, 1.6);
      break;
    }
    case "lampe": {
      shadowAt(c, x + 4, y + 2, s * 0.3, s * 0.1);
      pole(c, x, y, s * 1.2, 7, pal(def, "kupfer", "#B87333"));
      glow(c, x, y - s * 1.25, s * 0.9, "#FFE2A0", 0.5);
      c.beginPath(); c.moveTo(x - s * 0.2, y - s * 1.12); c.lineTo(x - s * 0.13, y - s * 1.38); c.lineTo(x + s * 0.13, y - s * 1.38); c.lineTo(x + s * 0.2, y - s * 1.12); c.closePath();
      inkFill(c, "#FFE8A8", 2.4);
      rrect(c, x - s * 0.24, y - s * 1.45, s * 0.48, 7, 3); inkFill(c, pal(def, "messing", "#F2C14E"), 2);
      break;
    }
    case "warnlampe": case "warnlicht": {
      shadowAt(c, x + 3, y + 2, s * 0.35, s * 0.1);
      pole(c, x, y, s * 0.9, 6, "#5C6B8A");
      c.fillStyle = "#F2C14E"; for (let k = 0; k < 3; k++) c.fillRect(x - 3, y - s * 0.8 + k * s * 0.25, 6, s * 0.1);
      warnLight(c, x, y - s * 0.98, s * 0.2, true);
      break;
    }
    case "irrlicht": {
      const col = pal(def, "akzent", "#C6F27A");
      glow(c, x, y - s * 0.6, s * 1.2, col, 0.55);
      ellipse(c, x, y - s * 0.6, s * 0.18, s * 0.2); c.fillStyle = "#FFFFFF"; c.fill();
      ellipse(c, x, y, s * 0.25, s * 0.07); c.fillStyle = alpha(col, 0.3); c.fill();
      break;
    }
    case "lichtleiste": {
      const neon = pal(def, "neon", "#19D3C5");
      c.save(); c.translate(x, y); c.rotate(variante * 0.5 + (rnd > 0.5 ? Math.PI / 2 : 0));
      glow(c, 0, 0, s * 0.7, neon, 0.35);
      rrect(c, -s * 0.5, -4, s, 8, 4); inkFill(c, "#2D2456", 2);
      rrect(c, -s * 0.45, -2, s * 0.9, 4, 2); c.fillStyle = neon; c.fill();
      c.restore();
      break;
    }
    case "lampionkette": {
      const cols = [pal(def, "rot", "#FF4D4F"), pal(def, "gold", "#FFC93C"), pal(def, "seide", "#9B5DE5")];
      const w = s * 0.9;
      for (const sd of [-1, 1]) pole(c, x + sd * w, y, s * 0.75, 5, "#3B2A28");
      c.beginPath(); c.moveTo(x - w, y - s * 0.72); c.quadraticCurveTo(x, y - s * 0.4, x + w, y - s * 0.72); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      for (let k = 1; k < 6; k++) {
        const t = k / 6, lx = x - w + 2 * w * t, ly = y - s * 0.72 + Math.sin(t * Math.PI) * s * 0.16 + 6;
        glow(c, lx, ly, 16, cols[k % 3], 0.45);
        ellipse(c, lx, ly, 6, 7.5); inkFill(c, cols[k % 3], 1.8);
      }
      break;
    }
    // ---------------- Bauten
    case "huette": house(c, x, y, s * 1.1, s * 0.6, pal(def, "bambus", "#F2C14E"), "#5E8C3A", s * 0.45); rrect(c, x - s * 0.12, y - s * 0.4, s * 0.24, s * 0.34, 4); c.fillStyle = "#4A3020"; c.fill(); break;
    case "werkhalle": {
      house(c, x, y, s * 1.3, s * 0.65, pal(def, "bambus", "#E3C18A"), pal(def, "akzent", "#E0863C"), s * 0.35);
      rrect(c, x - s * 0.3, y - s * 0.5, s * 0.6, s * 0.44, 5); inkFill(c, "#4A3020", 2.5);
      c.strokeStyle = pal(def, "ader", "#19D3C5"); c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - s * 0.62, y - s * 0.62); c.lineTo(x + s * 0.62, y - s * 0.62); c.stroke();
      ellipse(c, x + s * 0.4, y - s * 0.95, s * 0.12, s * 0.12); inkFill(c, "#B87333", 2);
      break;
    }
    case "tempel": {
      shadowAt(c, x + 8, y + 6, s * 0.7, s * 0.2);
      const st = pal(def, "stein", "#8D99AE");
      for (let k = 0; k < 4; k++) { const w = s * (1.25 - k * 0.25); block(c, x - w / 2, y - s * 0.22 * (k + 1), w, s * 0.2, 5, shade(st, k * 0.04), 4, 3); }
      rrect(c, x - s * 0.1, y - s * 0.84, s * 0.2, s * 0.18, 3); c.fillStyle = "#2B2D42"; c.fill();
      c.strokeStyle = pal(def, "akzent", "#19D3C5"); c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - s * 0.6, y - s * 0.12); c.lineTo(x - s * 0.3, y - s * 0.12); c.lineTo(x - s * 0.2, y - s * 0.32); c.lineTo(x + s * 0.4, y - s * 0.32); c.stroke();
      ellipse(c, x, y - s * 1.0, s * 0.12, s * 0.12); inkFill(c, pal(def, "gold", "#F2C14E"), 2.4);
      break;
    }
    case "statue": {
      shadowAt(c, x + 4, y + 3, s * 0.4, s * 0.12);
      const st = pal(def, "stein", "#8D99AE");
      block(c, x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.25, 5, shade(st, -0.1), 3, 2.6);
      ellipse(c, x, y - s * 0.62, s * 0.26, s * 0.3); inkFill(c, st, 2.6);
      ellipse(c, x, y - s * 1.0, s * 0.22, s * 0.2); inkFill(c, st, 2.6);
      for (const sd of [-1, 1]) { ellipse(c, x + sd * s * 0.22, y - s * 1.02, s * 0.08, s * 0.08); inkFill(c, st, 2); }
      ellipse(c, x, y - s * 0.96, s * 0.13, s * 0.09); c.fillStyle = shade(st, 0.2); c.fill();
      for (const sd of [-1, 1]) { ellipse(c, x + sd * s * 0.07, y - s * 1.04, 2.4, 2.4); c.fillStyle = pal(def, "akzent", "#19D3C5"); c.fill(); }
      ellipse(c, x + s * 0.1, y - s * 0.75, s * 0.1, s * 0.05); c.fillStyle = alpha(P.moos, 0.9); c.fill();
      break;
    }
    case "saeulenrest": case "ruine": {
      shadowAt(c, x + 4, y + 3, s * 0.45, s * 0.12);
      const st = typ === "ruine" ? shade(P.boden, -0.08) : pal(def, "stein", "#8D99AE");
      if (typ === "ruine") {
        for (const [dx, dy, w] of [[-0.25, 0, 0.45], [0.2, 0, 0.4], [-0.05, -0.32, 0.42], [0.25, -0.32, 0.25], [-0.15, -0.62, 0.3]] as [number, number, number][]) block(c, x + dx * s - w * s / 2, y + dy * s - s * 0.3, w * s, s * 0.26, 4, st, 3, 2.6);
      } else {
        c.beginPath(); c.moveTo(x - s * 0.25, y); c.lineTo(x - s * 0.25, y - s * 0.7); c.lineTo(x - s * 0.05, y - s * 0.8); c.lineTo(x + s * 0.1, y - s * 0.62); c.lineTo(x + s * 0.25, y - s * 0.75); c.lineTo(x + s * 0.25, y); c.closePath();
        inkFill(c, st, 3);
        c.strokeStyle = alpha(INK, 0.3); c.lineWidth = 2;
        for (const k of [-0.12, 0, 0.12]) { c.beginPath(); c.moveTo(x + k * s, y - 4); c.lineTo(x + k * s, y - s * 0.6); c.stroke(); }
        ellipse(c, x - s * 0.1, y - s * 0.72, s * 0.14, s * 0.05); c.fillStyle = alpha(P.moos, 0.9); c.fill();
      }
      break;
    }
    case "kuppel": {
      shadowAt(c, x + 8, y + 5, s * 0.6, s * 0.16);
      block(c, x - s * 0.5, y - s * 0.3, s, s * 0.25, 6, "#C9D6E6", 6, 3);
      c.beginPath(); c.arc(x, y - s * 0.3, s * 0.48, Math.PI, 0); c.closePath();
      const g = c.createLinearGradient(x - s * 0.5, 0, x + s * 0.5, 0);
      g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#AFC3DD");
      inkFill(c, g, 3);
      c.save(); c.translate(x, y - s * 0.3); c.rotate(-0.4);
      rrect(c, -s * 0.07, -s * 0.48, s * 0.14, s * 0.45, 3); c.fillStyle = "#1E2A4A"; c.fill();
      rrect(c, -s * 0.05, -s * 0.66, s * 0.1, s * 0.3, 3); inkFill(c, pal(def, "akzent", "#F2C14E"), 2);
      c.restore();
      gloss(c, x - s * 0.38, y - s * 0.62, s * 0.2, s * 0.08, 0.6);
      break;
    }
    case "zahnradturm": {
      shadowAt(c, x + 6, y + 4, s * 0.45, s * 0.14);
      const br = pal(def, "kupfer", "#B87333"), ms = pal(def, "messing", "#F2C14E");
      block(c, x - s * 0.3, y - s * 1.3, s * 0.6, s * 1.25, 6, br, 5, 3);
      gearPath(c, x, y - s * 1.0, s * 0.27, s * 0.21, 10); inkFill(c, ms, 2.6);
      ellipse(c, x, y - s * 1.0, s * 0.08, s * 0.08); c.fillStyle = INK; c.fill();
      c.beginPath(); c.moveTo(x - s * 0.36, y - s * 1.3); c.lineTo(x, y - s * 1.62); c.lineTo(x + s * 0.36, y - s * 1.3); c.closePath(); inkFill(c, shade(br, -0.25), 3);
      rrect(c, x - s * 0.12, y - s * 0.45, s * 0.24, s * 0.38, 4); c.fillStyle = "#3B2A20"; c.fill();
      break;
    }
    case "schornstein": {
      shadowAt(c, x + 6, y + 3, s * 0.35, s * 0.1);
      block(c, x - s * 0.18, y - s * 1.2, s * 0.36, s * 1.15, 5, "#A65A3A", 4, 3);
      c.strokeStyle = alpha("#5A2A1A", 0.6); c.lineWidth = 1.5;
      for (let k = 1; k < 8; k++) { c.beginPath(); c.moveTo(x - s * 0.18, y - k * s * 0.14); c.lineTo(x + s * 0.18, y - k * s * 0.14); c.stroke(); }
      rrect(c, x - s * 0.22, y - s * 1.26, s * 0.44, 8, 3); inkFill(c, "#5C4033", 2.4);
      puff(c, x + 6, y - s * 1.45, s * 0.45, pal(def, "dampf", "#E8E4DA"), 0.8);
      break;
    }
    case "schlot": {
      shadowAt(c, x + 6, y + 3, s * 0.5, s * 0.14);
      c.beginPath(); c.moveTo(x - s * 0.45, y); c.lineTo(x - s * 0.22, y - s * 0.75); c.lineTo(x + s * 0.22, y - s * 0.75); c.lineTo(x + s * 0.45, y); c.closePath();
      inkFill(c, "#4A3F44", 3);
      ellipse(c, x, y - s * 0.75, s * 0.22, s * 0.08); c.fillStyle = pal(def, "lava", "#FF6B35"); c.fill();
      glow(c, x, y - s * 0.8, s * 0.6, pal(def, "glut", "#FFC93C"), 0.4);
      puff(c, x + 4, y - s * 1.1, s * 0.5, pal(def, "rauch", "#9AA0AD"), 0.75);
      break;
    }
    case "tank": {
      shadowAt(c, x + 6, y + 3, s * 0.55, s * 0.16);
      c.beginPath(); c.ellipse(x, y, s * 0.45, s * 0.16, 0, 0, Math.PI); c.lineTo(x - s * 0.45, y - s * 0.8); c.ellipse(x, y - s * 0.8, s * 0.45, s * 0.16, 0, Math.PI, 0, true); c.closePath();
      const g = c.createLinearGradient(x - s * 0.45, 0, x + s * 0.45, 0);
      g.addColorStop(0, "#8C83B8"); g.addColorStop(0.4, "#C9C3E6"); g.addColorStop(1, "#5A5088");
      inkFill(c, g, 3);
      ellipse(c, x, y - s * 0.8, s * 0.45, s * 0.16); inkFill(c, "#B8B0DE", 2.4);
      c.strokeStyle = pal(def, "neon", "#19D3C5"); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - s * 0.4, s * 0.45, s * 0.15, 0, 0, Math.PI); c.stroke();
      break;
    }
    case "maschine": {
      shadowAt(c, x + 6, y + 3, s * 0.6, s * 0.16);
      const body = ["#6E778A", "#5C6B8A", "#7A6A5E"][variante % 3];
      block(c, x - s * 0.5, y - s * 0.85, s, s * 0.78, 8, body, 5, 3);
      rrect(c, x - s * 0.38, y - s * 0.72, s * 0.4, s * 0.28, 4); c.fillStyle = "#1d1f30"; c.fill();
      c.strokeStyle = pal(def, "neon", "#19D3C5"); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - s * 0.34, y - s * 0.55); c.lineTo(x - s * 0.24, y - s * 0.62); c.lineTo(x - s * 0.14, y - s * 0.5); c.lineTo(x - s * 0.04, y - s * 0.6); c.stroke();
      for (let k = 0; k < 3; k++) { ellipse(c, x + s * (0.12 + k * 0.12), y - s * 0.62, 4, 4); c.fillStyle = ["#FF4D4F", "#F2C14E", "#2FBF71"][k]; c.fill(); }
      rrect(c, x + s * 0.3, y - s * 1.15, s * 0.14, s * 0.35, 3); inkFill(c, "#8D99AE", 2.4);
      puff(c, x + s * 0.37, y - s * 1.25, s * 0.25, "#D6DDE8", 0.7);
      break;
    }
    case "stand": {
      shadowAt(c, x + 5, y + 3, s * 0.6, s * 0.16);
      const cols = [[pal(def, "rot", "#FF4D4F"), "#FFFFFF"], [pal(def, "gold", "#FFC93C"), pal(def, "seide", "#9B5DE5")], [pal(def, "seide", "#9B5DE5"), "#FFFFFF"]][variante % 3];
      for (const sd of [-1, 1]) pole(c, x + sd * s * 0.45, y, s * 0.9, 5, "#3B2A28");
      block(c, x - s * 0.5, y - s * 0.42, s, s * 0.3, 6, "#8B5A2B", 4, 2.6);
      for (let k = 0; k < 4; k++) { ellipse(c, x - s * 0.32 + k * s * 0.21, y - s * 0.46, s * 0.08, s * 0.06); c.fillStyle = ["#FF8A7A", "#F2C14E", "#2FBF71", "#9B5DE5"][k]; c.fill(); }
      c.beginPath(); c.moveTo(x - s * 0.6, y - s * 0.85); c.lineTo(x + s * 0.6, y - s * 0.85); c.lineTo(x + s * 0.5, y - s * 1.05); c.lineTo(x - s * 0.5, y - s * 1.05); c.closePath();
      inkFill(c, cols[0], 2.6);
      c.save(); c.clip();
      c.fillStyle = cols[1];
      for (let k = -3; k < 3; k++) c.fillRect(x + k * s * 0.2 + s * 0.05, y - s * 1.1, s * 0.1, s * 0.3);
      c.restore();
      for (let k = 0; k < 6; k++) { ellipse(c, x - s * 0.5 + k * s * 0.2, y - s * 0.84, s * 0.1, s * 0.06); c.fillStyle = cols[0]; c.fill(); }
      break;
    }
    case "seilbahnmast": {
      shadowAt(c, x + 6, y + 3, s * 0.4, s * 0.12);
      c.beginPath(); c.moveTo(x - s * 0.3, y); c.lineTo(x - s * 0.08, y - s * 1.1); c.lineTo(x + s * 0.08, y - s * 1.1); c.lineTo(x + s * 0.3, y); c.closePath();
      inkFill(c, pal(def, "bambus", "#F2C14E"), 2.6);
      c.strokeStyle = shade(pal(def, "bambus", "#F2C14E"), -0.4); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - s * 0.22, y - s * 0.3); c.lineTo(x + s * 0.15, y - s * 0.75); c.moveTo(x + s * 0.22, y - s * 0.3); c.lineTo(x - s * 0.15, y - s * 0.75); c.stroke();
      rrect(c, x - s * 0.3, y - s * 1.2, s * 0.6, 8, 3); inkFill(c, "#B87333", 2.2);
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x - s * 1.2, y - s * 1.05); c.lineTo(x + s * 1.2, y - s * 1.2); c.stroke();
      break;
    }
    case "leuchtturm": {
      shadowAt(c, x + 8, y + 4, s * 0.45, s * 0.14);
      ellipse(c, x, y, s * 0.42, s * 0.14); inkFill(c, "#6E7C99", 2.6);
      c.beginPath(); c.moveTo(x - s * 0.3, y); c.lineTo(x - s * 0.18, y - s * 1.4); c.lineTo(x + s * 0.18, y - s * 1.4); c.lineTo(x + s * 0.3, y); c.closePath();
      c.fillStyle = "#FFFFFF"; c.fill();
      c.save(); c.clip();
      c.fillStyle = pal(def, "akzent", "#FF4D4F");
      for (let k = 0; k < 3; k++) c.fillRect(x - s * 0.4, y - s * (0.2 + k * 0.45), s * 0.8, s * 0.2);
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      rrect(c, x - s * 0.22, y - s * 1.6, s * 0.44, s * 0.22, 4); inkFill(c, "#FFE066", 2.6);
      c.beginPath(); c.moveTo(x - s * 0.26, y - s * 1.6); c.lineTo(x, y - s * 1.8); c.lineTo(x + s * 0.26, y - s * 1.6); c.closePath(); inkFill(c, pal(def, "akzent", "#FF4D4F"), 2.6);
      break;
    }
    case "zaun": {
      const bam = pal(def, "bambus", "#F2C14E");
      for (let k = -2; k <= 2; k++) { rrect(c, x + k * s * 0.18 - 3, y - s * 0.55, 6, s * 0.58, 3); inkFill(c, bam, 2); }
      c.strokeStyle = "#7A5030"; c.lineWidth = 3;
      for (const k of [0.2, 0.42]) { c.beginPath(); c.moveTo(x - s * 0.42, y - s * k); c.lineTo(x + s * 0.42, y - s * k); c.stroke(); }
      break;
    }
    case "fahne": {
      pole(c, x, y, s * 1.1, 4, "#8FA6C2");
      const col = ["#FF4D4F", "#F2C14E", "#3DA9FC", "#2FBF71"][Math.floor(rnd * 4)];
      c.beginPath(); c.moveTo(x + 2, y - s * 1.08); c.quadraticCurveTo(x + s * 0.3, y - s * 1.15, x + s * 0.55, y - s * 0.98); c.lineTo(x + 2, y - s * 0.75); c.closePath();
      inkFill(c, col, 2);
      break;
    }
    // ---------------- Technik, Schrott, Boden
    case "bodenzahnrad": floorGear(c, x, y, s * 0.5, pal(def, "messing", "#F2C14E")); break;
    case "zahnrad": {
      c.save(); c.translate(x, y - s * 0.1); c.scale(1, 0.55); c.rotate(rnd * 3);
      gearPath(c, 0, 0, s * 0.45, s * 0.36, 8); inkFill(c, rnd > 0.5 ? pal(def, "rost", "#C8553D") : "#8D99AE", 3);
      ellipse(c, 0, 0, s * 0.14, s * 0.14); c.fillStyle = INK; c.fill();
      c.restore();
      break;
    }
    case "knochenrad": {
      ellipse(c, x, y, s * 0.5, s * 0.12); c.fillStyle = alpha(shade(P.bodenDunkel, -0.2), 0.5); c.fill();
      c.save(); c.beginPath(); c.rect(x - s, y - s, s * 2, s); c.clip();
      ellipse(c, x, y, s * 0.42, s * 0.42); inkFill(c, "#8A6A4A", 3);
      ellipse(c, x, y, s * 0.28, s * 0.28); c.fillStyle = shade(P.boden, -0.1); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 4; k++) { const a = Math.PI + (k + 0.5) * (Math.PI / 4); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * s * 0.3, y + Math.sin(a) * s * 0.3); c.strokeStyle = "#8A6A4A"; c.lineWidth = 3; c.stroke(); }
      c.restore();
      ellipse(c, x, y + 1, s * 0.5, s * 0.1); c.fillStyle = shade(P.boden, 0.1); c.fill();
      break;
    }
    case "rostlingkopf": {
      // Ballonrest (Teil 2 Kapitel 8): ein geplatzter, schlaffer Ballon mit halb geschlossenem Sensorauge und Knoten.
      // Der Schlüssel heißt intern weiter „rostlingkopf“, damit die Kartendaten unverändert bleiben.
      shadowAt(c, x + 3, y + 2, s * 0.55, s * 0.12);
      const farben = ["#C41A30", "#5B4BDB", "#FFD60A", "#1FD1C4", "#FF7A00"];
      const col = farben[Math.floor(rnd * farben.length) % farben.length];
      c.beginPath();
      c.moveTo(x - s * 0.55, y);
      c.bezierCurveTo(x - s * 0.6, y - s * 0.25, x - s * 0.3, y - s * 0.42, x - s * 0.02, y - s * 0.3);
      c.bezierCurveTo(x + s * 0.1, y - s * 0.44, x + s * 0.42, y - s * 0.36, x + s * 0.5, y - s * 0.12);
      c.quadraticCurveTo(x + s * 0.58, y + s * 0.02, x + s * 0.3, y + s * 0.04);
      c.lineTo(x - s * 0.5, y + s * 0.04); c.closePath();
      inkFill(c, col, 2.6);
      // Falten im Stoff
      c.strokeStyle = alpha(shade(col, -0.45), 0.7); c.lineWidth = 1.6; c.lineCap = "round";
      for (const [x0, x1] of [[-0.35, -0.2], [0.05, 0.2], [0.28, 0.38]]) { c.beginPath(); c.moveTo(x + x0 * s, y - s * 0.02); c.quadraticCurveTo(x + (x0 + x1) * 0.5 * s, y - s * 0.2, x + x1 * s, y - s * 0.26); c.stroke(); }
      // Sensorauge, halb geschlossen (schläft)
      const ex = x - s * 0.18, ey = y - s * 0.2;
      ellipse(c, ex, ey, s * 0.1, s * 0.1); inkFill(c, "#F4EBD0", 2);
      c.beginPath(); c.arc(ex, ey, s * 0.1, Math.PI, 0); c.closePath(); c.fillStyle = shade(col, -0.25); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      ellipse(c, ex, ey + s * 0.03, s * 0.035, s * 0.03); c.fillStyle = "#1d1f30"; c.fill();
      // Knoten mit Schnurrest
      c.beginPath(); c.moveTo(x + s * 0.5, y - s * 0.06); c.lineTo(x + s * 0.62, y - s * 0.12); c.lineTo(x + s * 0.6, y); c.closePath(); inkFill(c, shade(col, -0.15), 2);
      c.strokeStyle = "#6C5A44"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + s * 0.62, y - s * 0.06); c.quadraticCurveTo(x + s * 0.75, y - s * 0.2, x + s * 0.82, y - s * 0.02); c.stroke();
      break;
    }
    case "schrott": {
      shadowAt(c, x + 6, y + 3, s * 0.6, s * 0.16);
      const rost = pal(def, "rost", "#C8553D"), stahl = pal(def, "stahl", "#8D99AE");
      c.beginPath(); c.moveTo(x - s * 0.6, y); c.lineTo(x - s * 0.35, y - s * 0.45); c.lineTo(x - s * 0.05, y - s * 0.62); c.lineTo(x + s * 0.3, y - s * 0.5); c.lineTo(x + s * 0.6, y); c.closePath();
      inkFill(c, variante === 1 ? shade(stahl, -0.25) : shade(rost, -0.3), 3);
      rrect(c, x - s * 0.4, y - s * 0.4, s * 0.4, s * 0.16, 3); inkFill(c, stahl, 2.2);
      gearPath(c, x + s * 0.18, y - s * 0.38, s * 0.18, s * 0.13, 7, rnd * 3); inkFill(c, rost, 2.2);
      c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.moveTo(x - s * 0.1, y - s * 0.5); c.lineTo(x + s * 0.05, y - s * 0.9); c.stroke();
      c.strokeStyle = variante === 2 ? "#F2C14E" : stahl; c.lineWidth = 3; c.stroke();
      break;
    }
    case "warnschild": {
      pole(c, x, y, s * 0.7, 4, "#5C6B8A");
      c.beginPath(); c.moveTo(x, y - s * 1.12); c.lineTo(x + s * 0.3, y - s * 0.62); c.lineTo(x - s * 0.3, y - s * 0.62); c.closePath();
      inkFill(c, "#F2C14E", 2.4);
      c.fillStyle = INK; c.fillRect(x - 1.5, y - s * 0.98, 3, s * 0.18); ellipse(c, x, y - s * 0.72, 2, 2); c.fill();
      break;
    }
    case "dampfrohr": case "rohrleitung": {
      shadowAt(c, x + 4, y + 3, s * 0.6, s * 0.12);
      const col = pal(def, "kupfer", "#8D99AE");
      if (typ === "dampfrohr") {
        rrect(c, x - s * 0.12, y - s * 1.0, s * 0.24, s, 5); inkFill(c, col, 3);
        rrect(c, x - s * 0.17, y - s * 0.6, s * 0.34, 8, 3); inkFill(c, shade(col, -0.2), 2);
        puff(c, x + 4, y - s * 1.15, s * 0.35, pal(def, "dampf", "#E8E4DA"), 0.8);
      } else {
        for (const sd of [-1, 1]) { rrect(c, x + sd * s * 0.4 - 3, y - s * 0.3, 6, s * 0.3, 2); inkFill(c, "#5C6B8A", 2); }
        rrect(c, x - s * 0.6, y - s * 0.48, s * 1.2, s * 0.2, s * 0.1); inkFill(c, "#8D99AE", 3);
        rrect(c, x - s * 0.1, y - s * 0.52, s * 0.08, s * 0.28, 2); inkFill(c, "#6C757D", 2);
      }
      break;
    }
    case "dampfventil": {
      ellipse(c, x, y, s * 0.35, s * 0.15); inkFill(c, "#4A5266", 2.4);
      c.save(); c.translate(x, y - s * 0.2); c.scale(1, 0.5);
      ellipse(c, 0, 0, s * 0.28, s * 0.28); c.strokeStyle = INK; c.lineWidth = 6; c.stroke(); c.strokeStyle = "#FF4D4F"; c.lineWidth = 3.5; c.stroke();
      c.restore();
      puff(c, x + 6, y - s * 0.55, s * 0.3, "#D6DDE8", 0.65);
      break;
    }
    case "gitter": {
      c.save(); c.translate(x, y); c.scale(1, 0.6);
      rrect(c, -s * 0.45, -s * 0.45, s * 0.9, s * 0.9, 4); inkFill(c, "#2B2F3E", 2.4);
      c.strokeStyle = "#8D99AE"; c.lineWidth = 2;
      for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * s * 0.12, -s * 0.4); c.lineTo(k * s * 0.12, s * 0.4); c.stroke(); }
      c.restore();
      break;
    }
    case "luke": {
      c.save(); c.translate(x, y); c.scale(1, 0.6);
      ellipse(c, 0, 0, s * 0.45, s * 0.45); inkFill(c, "#5C5588", 2.6);
      ellipse(c, 0, 0, s * 0.32, s * 0.32); c.strokeStyle = alpha("#FFFFFF", 0.3); c.lineWidth = 2; c.stroke();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28; ellipse(c, Math.cos(a) * s * 0.38, Math.sin(a) * s * 0.38, 2.2, 2.2); c.fillStyle = "#C9C3E6"; c.fill(); }
      c.restore();
      break;
    }
    case "kabel": {
      c.lineCap = "round";
      const col = pal(def, "neon", pal(def, "akzent", "#19D3C5"));
      c.beginPath(); c.moveTo(x - s * 0.6, y); c.bezierCurveTo(x - s * 0.2, y - s * 0.3, x + s * 0.1, y + s * 0.3, x + s * 0.6, y - s * 0.05);
      c.strokeStyle = INK; c.lineWidth = 7; c.stroke(); c.strokeStyle = "#3B3F55"; c.lineWidth = 4; c.stroke();
      c.strokeStyle = alpha(col, 0.85); c.lineWidth = 1.6; c.stroke();
      rrect(c, x + s * 0.55, y - 6, 10, 10, 2); inkFill(c, "#8D99AE", 2);
      break;
    }
    case "glutriss": {
      const lava = pal(def, "lava", "#FF6B35"), glut = pal(def, "glut", "#FFC93C");
      glow(c, x, y, s * 0.8, lava, 0.35);
      c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath(); c.moveTo(x - s * 0.5, y + s * 0.1); c.lineTo(x - s * 0.15, y - s * 0.05); c.lineTo(x + s * 0.05, y + s * 0.12); c.lineTo(x + s * 0.5, y - s * 0.08);
      c.strokeStyle = "#2B1A18"; c.lineWidth = 7; c.stroke(); c.strokeStyle = lava; c.lineWidth = 4; c.stroke(); c.strokeStyle = glut; c.lineWidth = 1.6; c.stroke();
      break;
    }
    case "stern": {
      c.fillStyle = "#FFFFFF";
      c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.28, r = k % 2 ? s * 0.12 : s * 0.45; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill();
      glow(c, x, y, s * 0.8, "#FFFFFF", 0.3);
      break;
    }
    case "teppich": {
      const cols = [[pal(def, "rot", "#FF4D4F"), pal(def, "gold", "#FFC93C")], [pal(def, "seide", "#9B5DE5"), pal(def, "gold", "#FFC93C")], ["#2E7D6B", pal(def, "rot", "#FF4D4F")]][variante % 3];
      c.save(); c.translate(x, y); c.scale(1, 0.55); c.rotate((rnd - 0.5) * 0.4);
      rrect(c, -s * 0.55, -s * 0.38, s * 1.1, s * 0.76, 3); inkFill(c, cols[0], 2.4);
      rrect(c, -s * 0.45, -s * 0.28, s * 0.9, s * 0.56, 2); c.strokeStyle = cols[1]; c.lineWidth = 3; c.stroke();
      c.beginPath(); c.moveTo(0, -s * 0.2); c.lineTo(s * 0.18, 0); c.lineTo(0, s * 0.2); c.lineTo(-s * 0.18, 0); c.closePath(); c.fillStyle = cols[1]; c.fill();
      c.restore();
      break;
    }
    case "seidenband": {
      c.lineCap = "round";
      c.beginPath(); c.moveTo(x - s * 0.5, y); c.bezierCurveTo(x - s * 0.2, y - s * 0.4, x + s * 0.1, y + s * 0.2, x + s * 0.5, y - s * 0.2);
      c.strokeStyle = shade(pal(def, "seide", "#9B5DE5"), -0.3); c.lineWidth = 9; c.stroke();
      c.strokeStyle = pal(def, "seide", "#9B5DE5"); c.lineWidth = 6; c.stroke();
      c.strokeStyle = alpha("#FFFFFF", 0.4); c.lineWidth = 1.5; c.stroke();
      break;
    }
    case "tonkrug": {
      shadowAt(c, x + 2, y + 2, s * 0.35, s * 0.1);
      c.beginPath(); c.moveTo(x - s * 0.12, y - s * 0.75); c.quadraticCurveTo(x - s * 0.5, y - s * 0.5, x - s * 0.25, y); c.lineTo(x + s * 0.25, y); c.quadraticCurveTo(x + s * 0.5, y - s * 0.5, x + s * 0.12, y - s * 0.75); c.closePath();
      inkFill(c, "#C77A45", 2.6);
      c.strokeStyle = alpha("#7A3A1A", 0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(x - s * 0.3, y - s * 0.4); c.lineTo(x + s * 0.3, y - s * 0.4); c.stroke();
      ellipse(c, x, y - s * 0.76, s * 0.14, s * 0.05); c.fillStyle = "#4A2A10"; c.fill();
      break;
    }
    case "kiste": crate(c, x, y, s, "#B07A45"); break;
    default: {
      // Unbekannter Typ: kleiner Stein (darf in gültigen Daten nicht vorkommen, siehe Test „jede Deko hat eine Zeichnung“)
      rockShape(c, x, y, s, s * 0.5, "#9aa3b5", 1);
    }
  }
}

/** Alle Deko-Typen, die drawDeco kennt (für Tests). */
export const DECO_TYPES = [
  "baum", "palme", "tanne", "totbaum", "mangrove", "busch", "farn", "blume", "orchidee", "setzling", "pilz", "leuchtpilz", "schilf", "gras",
  "seerose", "koralle", "liane", "blattwerk", "ast", "nest", "haengematte", "stein", "fels", "lavastein", "klippe", "stalagmit", "kristall",
  "eiskristall", "schneehuegel", "duene", "pfuetze", "oelpfuetze", "terrasse", "muschel", "krabbe", "reiher", "moewe", "gischt", "boje",
  "fackel", "laterne", "lampe", "warnlampe", "warnlicht", "irrlicht", "lichtleiste", "lampionkette", "huette", "werkhalle", "tempel", "statue",
  "saeulenrest", "ruine", "kuppel", "zahnradturm", "schornstein", "schlot", "tank", "maschine", "stand", "seilbahnmast", "leuchtturm", "zaun",
  "fahne", "bodenzahnrad", "zahnrad", "knochenrad", "rostlingkopf", "schrott", "warnschild", "dampfrohr", "rohrleitung", "dampfventil",
  "gitter", "luke", "kabel", "glutriss", "stern", "teppich", "seidenband", "tonkrug", "kiste",
];

export { barrel, crate, crystal, house, leafBlobs, pole };

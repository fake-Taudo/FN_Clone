// Hindernisse (räumbar gegen Bananen). (x, y) ist der Mittelpunkt, r der Radius in Welt-Einheiten.
import type { MapDef } from "@sim/types";
import { INK, alpha, ball, block, ellipse, gearPath, gloss, glint, hash2, inkFill, mix, rrect, shade, warnLight, type Ctx } from "../art";
import { barrel, crate, crystal, glow, leafBlobs, pole, puff, rockShape, shadowAt } from "./decoArt";
import { pal } from "./look";

function stump(c: Ctx, x: number, y: number, r: number, def: MapDef, moss: boolean): void {
  const h = r * 0.7;
  c.beginPath();
  c.ellipse(x, y, r * 0.9, r * 0.42, 0, 0, Math.PI);
  c.lineTo(x - r * 0.9, y - h);
  c.ellipse(x, y - h, r * 0.9, r * 0.42, 0, Math.PI, 0, true);
  c.closePath();
  const g = c.createLinearGradient(x - r, 0, x + r, 0);
  g.addColorStop(0, "#6b4220"); g.addColorStop(0.4, "#8B5A2B"); g.addColorStop(1, "#5a3416");
  inkFill(c, g, 3.2);
  c.strokeStyle = "#4a2a10"; c.lineWidth = 1.4;
  for (const dx of [-0.45, 0.1, 0.55]) { c.beginPath(); c.moveTo(x + dx * r, y - h * 0.8); c.lineTo(x + dx * r * 1.05, y + r * 0.2); c.stroke(); }
  ellipse(c, x, y - h, r * 0.9, r * 0.42);
  inkFill(c, "#E8C98F", 3.2);
  c.strokeStyle = "#C79B5C"; c.lineWidth = 1.4;
  for (const k of [0.65, 0.4, 0.18]) { ellipse(c, x, y - h, r * 0.9 * k, r * 0.42 * k); c.stroke(); }
  if (moss) { ellipse(c, x - r * 0.4, y - h - r * 0.05, r * 0.28, r * 0.12); c.fillStyle = alpha(def.palette.moos, 0.95); c.fill(); }
  glint(c, x - r * 0.45, y - h - r * 0.1, 2);
}

function roots(c: Ctx, x: number, y: number, r: number, def: MapDef, tangle: boolean): void {
  const erde = pal(def, "erde", "#A9714B");
  c.beginPath();
  c.moveTo(x - r * 1.05, y + r * 0.15);
  c.quadraticCurveTo(x - r * 0.9, y - r * 0.45, x - r * 0.1, y - r * 0.42);
  c.quadraticCurveTo(x + r * 0.95, y - r * 0.4, x + r * 1.05, y + r * 0.12);
  c.quadraticCurveTo(x, y + r * 0.5, x - r * 1.05, y + r * 0.15);
  inkFill(c, erde, 3);
  ellipse(c, x - r * 0.25, y - r * 0.22, r * 0.5, r * 0.12);
  c.fillStyle = shade(erde, 0.18); c.fill();
  c.lineCap = "round";
  const arches: [number, number, number, number, number][] = tangle
    ? [[-0.9, -0.05, 0.3, -0.25, 0.6], [-0.4, -0.3, 0.9, 0.0, 0.7], [-0.8, 0.2, 0.2, 0.25, 0.45], [-0.2, 0.15, 0.9, 0.2, 0.5], [-0.6, -0.2, 0.6, 0.1, 0.9]]
    : [[-0.8, -0.12, 0.15, -0.3, 0.75], [-0.15, -0.28, 0.8, -0.08, 0.62], [-0.9, 0.18, -0.05, 0.24, 0.5], [0.0, 0.2, 0.85, 0.22, 0.58]];
  const wood = tangle ? "#7A5A3A" : "#8B5A2B";
  for (const [x0, y0, x1, y1, hh] of arches) {
    const ax = x + x0 * r, ay = y + y0 * r, bx = x + x1 * r, by = y + y1 * r, lift = hh * r * 1.5;
    for (const [hx, hy] of [[ax, ay], [bx, by]]) { ellipse(c, hx, hy + 1, r * 0.17, r * 0.07); c.fillStyle = shade(erde, -0.4); c.fill(); }
    c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(ax, ay - lift, bx, by - lift, bx, by);
    c.strokeStyle = INK; c.lineWidth = r * (tangle ? 0.28 : 0.36); c.stroke();
    c.strokeStyle = wood; c.lineWidth = r * (tangle ? 0.18 : 0.24); c.stroke();
    c.beginPath(); c.moveTo(ax + r * 0.03, ay - r * 0.12); c.bezierCurveTo(ax + r * 0.05, ay - lift * 0.95, bx - r * 0.1, by - lift * 0.95, bx - r * 0.06, by - r * 0.2);
    c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = r * 0.06; c.stroke();
  }
  ellipse(c, x + r * 0.35, y - r * 0.55, r * 0.22, r * 0.09); c.fillStyle = alpha(def.palette.moos, 0.95); c.fill();
  ellipse(c, x - r * 0.5, y - r * 0.32, r * 0.14, r * 0.06); c.fill();
}

function heap(c: Ctx, x: number, y: number, r: number, color: string, bits: string[], seed: number): void {
  c.beginPath(); c.moveTo(x - r * 1.05, y + r * 0.2);
  for (let k = 1; k < 8; k++) { const t = k / 8; c.lineTo(x - r * 1.05 + t * r * 2.1, y + r * 0.2 - Math.sin(t * Math.PI) * r * (0.9 + hash2(k, seed) * 0.3)); }
  c.lineTo(x + r * 1.05, y + r * 0.2); c.closePath();
  const g = c.createLinearGradient(0, y - r, 0, y + r * 0.2);
  g.addColorStop(0, shade(color, 0.2)); g.addColorStop(1, shade(color, -0.25));
  inkFill(c, g, 3);
  for (let k = 0; k < 7; k++) {
    const bx = x + (hash2(k, seed, 1) - 0.5) * r * 1.4, by = y - r * 0.1 - hash2(k, seed, 2) * r * 0.6;
    ellipse(c, bx, by, r * 0.12, r * 0.08); c.fillStyle = bits[k % bits.length]; c.fill();
  }
}

export function drawObstacle(c: Ctx, def: MapDef, typ: string, x: number, y: number, r: number): void {
  const P = def.palette;
  shadowAt(c, x + 4, y + r * 0.35, r * 1.05, r * 0.45);
  switch (typ) {
    case "stumpf": stump(c, x, y, r, def, r > 30); break;
    case "baumstamm": {
      c.save(); c.translate(x, y); c.rotate(-0.15);
      rrect(c, -r * 1.05, -r * 0.55, r * 2.1, r * 0.7, r * 0.3);
      const g = c.createLinearGradient(0, -r * 0.55, 0, r * 0.15);
      g.addColorStop(0, "#9a6634"); g.addColorStop(1, "#5a3416");
      inkFill(c, g, 3);
      ellipse(c, r * 1.0, -r * 0.2, r * 0.2, r * 0.35); inkFill(c, "#E8C98F", 2.6);
      ellipse(c, r * 1.0, -r * 0.2, r * 0.09, r * 0.16); c.strokeStyle = "#C79B5C"; c.lineWidth = 1.4; c.stroke();
      c.strokeStyle = "#4a2a10"; c.lineWidth = 1.5;
      for (const k of [-0.6, -0.1, 0.4]) { c.beginPath(); c.moveTo(k * r, -r * 0.45); c.lineTo(k * r + r * 0.3, -r * 0.4); c.stroke(); }
      ellipse(c, -r * 0.3, -r * 0.55, r * 0.3, r * 0.08); c.fillStyle = alpha(P.moos, 0.9); c.fill();
      c.restore();
      break;
    }
    case "wurzelknoten": roots(c, x, y, r, def, false); break;
    case "wurzelgeflecht": case "wurzel": roots(c, x, y, r, def, true); break;
    case "busch": {
      leafBlobs(c, x, y + r * 0.2, r * 1.2, [[-0.45, -0.35, 0.45], [0.42, -0.35, 0.42], [0, -0.65, 0.5], [0, -0.25, 0.45]], P.bodenDunkel, mix(P.bodenDunkel, P.boden, 0.5));
      for (let k = 0; k < 4; k++) { ellipse(c, x + (hash2(k, x) - 0.5) * r * 1.3, y - r * 0.6 + (hash2(k, y) - 0.5) * r * 0.5, 3, 3); c.fillStyle = "#E0863C"; c.fill(); }
      break;
    }
    case "fels": case "felsbrocken": case "felsen": {
      const col = typ === "felsbrocken" ? shade(P.boden, 0.25) : typ === "felsen" ? "#7E8AA0" : "#9aa3b5";
      rockShape(c, x, y + r * 0.25, r * 2.1, r * 1.15, col, Math.floor(x + y), typ === "felsbrocken" ? undefined : P.moos);
      c.strokeStyle = alpha(INK, 0.35); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - r * 0.1, y - r * 0.75); c.lineTo(x + r * 0.05, y - r * 0.4); c.lineTo(x - r * 0.05, y - r * 0.1); c.stroke();
      break;
    }
    case "muschelfels": {
      rockShape(c, x, y + r * 0.25, r * 2, r * 1.05, "#B9B2A4", Math.floor(x));
      for (let k = 0; k < 4; k++) {
        const sx = x + (hash2(k, x) - 0.5) * r * 1.2, sy = y - r * 0.2 - hash2(k, y) * r * 0.5;
        c.beginPath(); c.moveTo(sx, sy); for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; c.lineTo(sx + Math.cos(a) * 7, sy + Math.sin(a) * 6); } c.closePath();
        inkFill(c, ["#FFD8C2", "#FF8A7A", "#FFFFFF"][k % 3], 1.6);
      }
      break;
    }
    case "algenklumpen": {
      heap(c, x, y + r * 0.1, r, "#3E8A4A", ["#8BD450", "#2F6B3A", "#19D3C5"], 7);
      c.strokeStyle = "#6FB25A"; c.lineWidth = 3; c.lineCap = "round";
      for (let k = 0; k < 5; k++) { const sx = x + (k - 2) * r * 0.35; c.beginPath(); c.moveTo(sx, y - r * 0.3); c.quadraticCurveTo(sx + 6, y - r * 0.7, sx - 2, y - r * 1.0); c.stroke(); }
      gloss(c, x - r * 0.5, y - r * 0.7, r * 0.5, r * 0.1, 0.45);
      break;
    }
    case "moorhuegel": {
      heap(c, x, y + r * 0.1, r, "#4A4A32", ["#6E7A3A", "#2A2A1A"], 11);
      c.strokeStyle = "#8A9A4A"; c.lineWidth = 2.5; c.lineCap = "round";
      for (let k = 0; k < 6; k++) { const sx = x + (k - 2.5) * r * 0.28; c.beginPath(); c.moveTo(sx, y - r * 0.45); c.lineTo(sx + 3, y - r * 0.85); c.stroke(); }
      ellipse(c, x + r * 0.3, y - r * 0.5, 3, 3); c.strokeStyle = "rgba(255,255,255,0.4)"; c.lineWidth = 1; c.stroke();
      break;
    }
    case "kaktus": {
      const g = "#3E9A55";
      rrect(c, x - r * 0.22, y - r * 1.25, r * 0.44, r * 1.35, r * 0.22); inkFill(c, g, 3);
      for (const sd of [-1, 1]) {
        c.beginPath(); c.moveTo(x + sd * r * 0.2, y - r * 0.5); c.lineTo(x + sd * r * 0.55, y - r * 0.5); c.lineTo(x + sd * r * 0.55, y - r * (sd > 0 ? 0.95 : 0.8));
        c.strokeStyle = INK; c.lineWidth = r * 0.32; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); c.strokeStyle = g; c.lineWidth = r * 0.22; c.stroke();
      }
      c.strokeStyle = alpha("#1E6B3A", 0.7); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - r * 1.15); c.lineTo(x, y - 2); c.stroke();
      ellipse(c, x, y - r * 1.28, r * 0.12, r * 0.1); c.fillStyle = "#FF5C8A"; c.fill();
      break;
    }
    case "sandstein": {
      const st = shade(P.boden, -0.12);
      block(c, x - r * 0.9, y - r * 0.9, r * 1.8, r * 0.95, 8, st, 6, 3);
      c.strokeStyle = alpha(shade(st, -0.45), 0.7); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - r * 0.9, y - r * 0.45); c.lineTo(x + r * 0.9, y - r * 0.45); c.moveTo(x - r * 0.2, y - r * 0.9); c.lineTo(x - r * 0.2, y - r * 0.45); c.moveTo(x + r * 0.4, y - r * 0.45); c.lineTo(x + r * 0.4, y + 0.05 * r); c.stroke();
      c.strokeStyle = alpha(pal(def, "akzent", "#D9703C"), 0.8); c.lineWidth = 2.5;
      c.beginPath(); c.arc(x - r * 0.55, y - r * 0.68, r * 0.12, 0, Math.PI * 2); c.stroke();
      break;
    }
    case "wrack": {
      c.save(); c.translate(x, y); c.rotate(0.12);
      rrect(c, -r * 1.0, -r * 0.75, r * 2.0, r * 0.65, 8); inkFill(c, "#8A5A3A", 3);
      rrect(c, -r * 0.6, -r * 1.15, r * 1.0, r * 0.45, 6); inkFill(c, "#A86A44", 3);
      rrect(c, -r * 0.45, -r * 1.05, r * 0.32, r * 0.28, 3); c.fillStyle = "#2B2D42"; c.fill();
      for (const sd of [-0.6, 0.6]) { ellipse(c, sd * r, -r * 0.1, r * 0.25, r * 0.25); inkFill(c, "#3d4058", 2.6); }
      c.strokeStyle = alpha("#5A2A1A", 0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(r * 0.3, -r * 0.7); c.lineTo(r * 0.5, -r * 0.35); c.lineTo(r * 0.8, -r * 0.5); c.stroke();
      c.restore();
      ellipse(c, x + r * 0.2, y + r * 0.15, r * 0.9, r * 0.15); c.fillStyle = shade(P.boden, 0.08); c.fill();
      break;
    }
    case "kiste": crate(c, x, y + r * 0.35, r * 1.5, "#B07A45"); break;
    case "kistenstapel": {
      crate(c, x - r * 0.4, y + r * 0.4, r * 1.0, "#B07A45");
      crate(c, x + r * 0.45, y + r * 0.35, r * 0.9, "#9A6634");
      crate(c, x, y - r * 0.3, r * 0.95, "#C08A55");
      break;
    }
    case "fass": case "tonne": barrel(c, x, y + r * 0.4, r * 1.6, typ === "tonne" ? "#6E8AA0" : "#A9714B", INK); break;
    case "stahlfass": barrel(c, x, y + r * 0.4, r * 1.6, "#8D99AE", "#FF6B35"); break;
    case "oelfass": {
      barrel(c, x, y + r * 0.4, r * 1.6, "#2E3A5A", "#F2C14E");
      c.fillStyle = "#F2C14E"; c.beginPath(); c.moveTo(x, y - r * 0.4); c.lineTo(x + 6, y - r * 0.1); c.lineTo(x - 6, y - r * 0.1); c.closePath(); c.fill();
      break;
    }
    case "lampion": {
      pole(c, x, y + r * 0.4, r * 1.9, 6, "#3B2A28");
      const red = pal(def, "rot", "#FF4D4F"), gold = pal(def, "gold", "#FFC93C");
      for (const [dx, dy] of [[-0.45, -0.9], [0.45, -1.0], [0, -1.45]]) {
        glow(c, x + dx * r, y + dy * r, r * 0.9, gold, 0.4);
        ellipse(c, x + dx * r, y + dy * r, r * 0.3, r * 0.36); inkFill(c, red, 2.2);
        c.strokeStyle = alpha(gold, 0.85); c.lineWidth = 1.4; c.beginPath(); c.ellipse(x + dx * r, y + dy * r, r * 0.12, r * 0.35, 0, 0, Math.PI * 2); c.stroke();
      }
      break;
    }
    case "marktstand": {
      for (const sd of [-1, 1]) pole(c, x + sd * r * 0.85, y + r * 0.4, r * 1.6, 6, "#3B2A28");
      block(c, x - r * 0.95, y - r * 0.35, r * 1.9, r * 0.6, 8, "#8B5A2B", 5, 3);
      c.beginPath(); c.moveTo(x - r * 1.1, y - r * 1.05); c.lineTo(x + r * 1.1, y - r * 1.05); c.lineTo(x + r * 0.9, y - r * 1.4); c.lineTo(x - r * 0.9, y - r * 1.4); c.closePath();
      inkFill(c, shade(pal(def, "rot", "#FF4D4F"), -0.25), 3);
      // zerrissene Plane
      c.fillStyle = alpha("#1E2A4A", 0.9);
      c.beginPath(); c.moveTo(x + r * 0.2, y - r * 1.05); c.lineTo(x + r * 0.35, y - r * 0.85); c.lineTo(x + r * 0.5, y - r * 1.05); c.fill();
      for (let k = 0; k < 3; k++) crate(c, x - r * 0.55 + k * r * 0.5, y - r * 0.25, r * 0.36, "#A9714B");
      c.save(); c.translate(x - r * 0.2, y - r * 0.05); c.rotate(-0.12);
      rrect(c, -r * 0.4, -r * 0.12, r * 0.8, r * 0.24, 3); inkFill(c, "#E8C98F", 2);
      c.fillStyle = INK; c.font = `bold ${Math.round(r * 0.18)}px Fredoka, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ZU", 0, 1);
      c.restore();
      break;
    }
    case "werkbank": {
      for (const sd of [-0.75, 0.75]) { rrect(c, x + sd * r - 4, y - r * 0.35, 8, r * 0.75, 2); inkFill(c, "#6b4220", 2.4); }
      block(c, x - r * 1.0, y - r * 0.65, r * 2.0, r * 0.3, 8, "#A9714B", 4, 3);
      rrect(c, x - r * 0.7, y - r * 0.95, r * 0.5, r * 0.25, 3); inkFill(c, "#8D99AE", 2.2);
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(x + r * 0.2, y - r * 0.7); c.lineTo(x + r * 0.6, y - r * 1.0); c.stroke();
      c.strokeStyle = "#B87333"; c.lineWidth = 2.5; c.stroke();
      ellipse(c, x + r * 0.62, y - r * 1.02, r * 0.12, r * 0.08); inkFill(c, "#8D99AE", 2);
      break;
    }
    case "saeule": {
      c.save(); c.translate(x, y); c.rotate(-0.25);
      rrect(c, -r * 1.05, -r * 0.6, r * 2.1, r * 0.75, r * 0.2);
      const st = pal(def, "stein", "#8D99AE");
      const g = c.createLinearGradient(0, -r * 0.6, 0, r * 0.15);
      g.addColorStop(0, shade(st, 0.25)); g.addColorStop(1, shade(st, -0.25));
      inkFill(c, g, 3);
      c.strokeStyle = alpha(INK, 0.3); c.lineWidth = 2;
      for (const k of [-0.6, -0.2, 0.2, 0.6]) { c.beginPath(); c.moveTo(k * r, -r * 0.55); c.lineTo(k * r, r * 0.1); c.stroke(); }
      ellipse(c, r * 1.02, -r * 0.22, r * 0.2, r * 0.38); inkFill(c, shade(st, 0.1), 2.4);
      ellipse(c, -r * 0.2, -r * 0.58, r * 0.35, r * 0.08); c.fillStyle = alpha(P.moos, 0.9); c.fill();
      c.restore();
      break;
    }
    case "steinkopf": {
      const st = pal(def, "stein", "#8D99AE");
      c.beginPath(); c.moveTo(x - r * 0.85, y + r * 0.3); c.lineTo(x - r * 0.75, y - r * 1.0); c.quadraticCurveTo(x, y - r * 1.4, x + r * 0.75, y - r * 1.0); c.lineTo(x + r * 0.85, y + r * 0.3); c.closePath();
      inkFill(c, st, 3.2);
      for (const sd of [-1, 1]) { rrect(c, x + sd * r * 0.35 - r * 0.18, y - r * 0.75, r * 0.36, r * 0.18, 3); c.fillStyle = shade(st, -0.45); c.fill(); }
      ellipse(c, x - r * 0.35, y - r * 0.66, 3, 3); c.fillStyle = pal(def, "akzent", "#19D3C5"); c.fill();
      ellipse(c, x + r * 0.35, y - r * 0.66, 3, 3); c.fill();
      rrect(c, x - r * 0.12, y - r * 0.55, r * 0.24, r * 0.4, 4); c.fillStyle = shade(st, -0.2); c.fill();
      rrect(c, x - r * 0.45, y - r * 0.05, r * 0.9, r * 0.14, 3); c.fillStyle = shade(st, -0.45); c.fill();
      ellipse(c, x + r * 0.3, y - r * 1.12, r * 0.35, r * 0.1); c.fillStyle = alpha(P.moos, 0.95); c.fill();
      break;
    }
    case "schlacke": heap(c, x, y + r * 0.1, r, "#4A3F44", [pal(def, "lava", "#FF6B35"), "#2B2224", "#6E5A50"], 13); glow(c, x, y - r * 0.4, r * 0.8, pal(def, "lava", "#FF6B35"), 0.25); break;
    case "rohr": {
      for (let k = 0; k < 3; k++) {
        const yy = y - r * 0.15 - k * r * 0.38, xx = x + (k - 1) * r * 0.12;
        rrect(c, xx - r * 1.0, yy - r * 0.2, r * 2.0, r * 0.38, r * 0.19);
        const g = c.createLinearGradient(0, yy - r * 0.2, 0, yy + r * 0.18);
        g.addColorStop(0, "#C9CFDB"); g.addColorStop(1, "#6C757D");
        inkFill(c, g, 2.6);
        ellipse(c, xx + r * 1.0, yy, r * 0.1, r * 0.19); inkFill(c, "#4A5266", 2);
      }
      rrect(c, x - r * 0.3, y - r * 1.1, r * 0.18, r * 1.1, 3); inkFill(c, "#F2C14E", 2.2);
      break;
    }
    case "kessel": {
      ball(c, x, y - r * 0.45, r * 0.75, pal(def, "kupfer", "#B87333"), 3);
      rrect(c, x - r * 0.12, y - r * 1.45, r * 0.24, r * 0.4, 3); inkFill(c, "#6C757D", 2.4);
      c.strokeStyle = pal(def, "messing", "#F2C14E"); c.lineWidth = 3; c.beginPath(); c.ellipse(x, y - r * 0.45, r * 0.75, r * 0.2, 0, 0, Math.PI); c.stroke();
      ellipse(c, x + r * 0.35, y - r * 0.3, r * 0.14, r * 0.14); inkFill(c, "#E8E4DA", 2); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + r * 0.35, y - r * 0.3); c.lineTo(x + r * 0.42, y - r * 0.38); c.stroke();
      puff(c, x + 4, y - r * 1.6, r * 0.5, pal(def, "dampf", "#E8E4DA"), 0.75);
      break;
    }
    case "zahnrad": {
      c.save(); c.translate(x, y - r * 0.4); c.rotate(0.2);
      gearPath(c, 0, 0, r * 0.95, r * 0.75, 10); inkFill(c, pal(def, "messing", "#F2C14E"), 3);
      ellipse(c, 0, 0, r * 0.45, r * 0.45); c.fillStyle = shade(pal(def, "messing", "#F2C14E"), -0.25); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
      ellipse(c, 0, 0, r * 0.15, r * 0.15); c.fillStyle = INK; c.fill();
      c.restore();
      gloss(c, x - r * 0.6, y - r * 1.1, r * 0.5, r * 0.12, 0.45);
      break;
    }
    case "teleskop": {
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = "round";
      for (const [dx] of [[-0.6], [0.6], [0.1]]) { c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x + dx * r, y + r * 0.35); c.stroke(); }
      c.strokeStyle = "#8B5A2B"; c.lineWidth = 2.4;
      for (const [dx] of [[-0.6], [0.6], [0.1]]) { c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x + dx * r, y + r * 0.35); c.stroke(); }
      c.save(); c.translate(x, y - r * 0.75); c.rotate(-0.55);
      rrect(c, -r * 0.8, -r * 0.2, r * 1.5, r * 0.4, r * 0.15); inkFill(c, pal(def, "akzent", "#F2C14E"), 3);
      rrect(c, r * 0.6, -r * 0.27, r * 0.3, r * 0.54, 4); inkFill(c, "#B87333", 2.6);
      ellipse(c, r * 0.9, 0, r * 0.08, r * 0.22); c.fillStyle = "#BDE8FF"; c.fill();
      c.restore();
      ellipse(c, x - r * 0.4, y - r * 0.1, r * 0.4, r * 0.1); c.fillStyle = "#FFFFFF"; c.fill();
      break;
    }
    case "eisblock": {
      block(c, x - r * 0.85, y - r * 0.95, r * 1.7, r * 1.0, 10, pal(def, "eis", "#B8E1FF"), 6, 3);
      c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x - r * 0.6, y - r * 0.75); c.lineTo(x - r * 0.2, y - r * 0.75); c.stroke();
      c.strokeStyle = alpha("#5A8AC8", 0.6); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x + r * 0.2, y - r * 0.95); c.lineTo(x + r * 0.35, y - r * 0.55); c.lineTo(x + r * 0.15, y - r * 0.25); c.stroke();
      ellipse(c, x, y - r * 0.97, r * 0.6, r * 0.08); c.fillStyle = "#FFFFFF"; c.fill();
      break;
    }
    case "schneehaufen": {
      for (const [dx, dy, rr] of [[-0.4, -0.1, 0.55], [0.4, -0.05, 0.5], [0, -0.45, 0.55]] as [number, number, number][]) {
        ellipse(c, x + dx * r, y + dy * r, rr * r, rr * r * 0.75);
        const g = c.createLinearGradient(0, y + (dy - rr) * r, 0, y + (dy + rr) * r);
        g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, pal(def, "eis", "#B8E1FF"));
        inkFill(c, g, 2.6);
      }
      gloss(c, x - r * 0.4, y - r * 0.85, r * 0.5, r * 0.1, 0.8);
      rrect(c, x + r * 0.35, y - r * 0.95, 4, r * 0.5, 2); inkFill(c, "#6b4220", 1.8);
      break;
    }
    case "kristall": case "stalagmit": {
      if (typ === "kristall") {
        const cols = [pal(def, "kristall", "#19D3C5"), pal(def, "violett", "#9B5DE5"), pal(def, "rosa", "#FF5C8A")];
        glow(c, x, y - r * 0.5, r * 1.8, cols[0], 0.45);
        crystal(c, x - r * 0.45, y + r * 0.3, r * 0.45, r * 1.2, cols[1], -0.35);
        crystal(c, x + r * 0.5, y + r * 0.3, r * 0.42, r * 1.0, cols[2], 0.4);
        crystal(c, x, y + r * 0.32, r * 0.55, r * 1.7, cols[0], 0);
      } else {
        for (const [dx, h, w] of [[-0.45, 1.1, 0.5], [0.45, 0.9, 0.45], [0, 1.6, 0.6]] as [number, number, number][]) {
          c.beginPath(); c.moveTo(x + dx * r - w * r * 0.5, y + r * 0.3); c.quadraticCurveTo(x + dx * r - w * r * 0.2, y - h * r * 0.5, x + dx * r, y + r * 0.3 - h * r); c.quadraticCurveTo(x + dx * r + w * r * 0.25, y - h * r * 0.45, x + dx * r + w * r * 0.5, y + r * 0.3); c.closePath();
          const g = c.createLinearGradient(x + dx * r - w * r * 0.5, 0, x + dx * r + w * r * 0.5, 0);
          g.addColorStop(0, shade(P.moos, 0.25)); g.addColorStop(1, shade(P.bodenDunkel, -0.1));
          inkFill(c, g, 3);
        }
        glint(c, x - r * 0.1, y - r * 0.9, 2.5);
      }
      break;
    }
    case "container": {
      const col = [pal(def, "magenta", "#E05297"), pal(def, "neon", "#19D3C5"), "#F2C14E"][Math.floor(hash2(x, y) * 3)];
      block(c, x - r * 1.05, y - r * 0.95, r * 2.1, r * 1.0, 10, col, 4, 3);
      c.strokeStyle = alpha(shade(col, -0.45), 0.8); c.lineWidth = 2;
      for (let k = 1; k < 7; k++) { c.beginPath(); c.moveTo(x - r * 1.05 + k * r * 0.3, y - r * 0.92); c.lineTo(x - r * 1.05 + k * r * 0.3, y + r * 0.02); c.stroke(); }
      rrect(c, x - r * 0.3, y - r * 0.75, r * 0.6, r * 0.22, 3); c.fillStyle = "#FFFFFF"; c.fill();
      c.fillStyle = INK; c.font = `bold ${Math.round(r * 0.18)}px Fredoka, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GW", x, y - r * 0.63);
      break;
    }
    case "antenne": {
      pole(c, x, y + r * 0.3, r * 1.7, 7, "#8D99AE");
      c.strokeStyle = INK; c.lineWidth = 2;
      for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(x, y - r * 0.8); c.lineTo(x + sd * r * 0.6, y + r * 0.3); c.stroke(); }
      c.save(); c.translate(x + r * 0.1, y - r * 1.15); c.rotate(-0.6);
      c.beginPath(); c.ellipse(0, 0, r * 0.55, r * 0.25, 0, 0, Math.PI); c.closePath(); inkFill(c, "#C9C3E6", 2.6);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 0.4); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      c.restore();
      ellipse(c, x, y - r * 1.45, 4, 4); c.fillStyle = pal(def, "magenta", "#E05297"); c.fill();
      glow(c, x, y - r * 1.45, 14, pal(def, "magenta", "#E05297"), 0.5);
      break;
    }
    case "solarsegel": {
      pole(c, x, y + r * 0.3, r * 1.0, 6, "#5C6B8A");
      c.save(); c.translate(x, y - r * 0.75); c.transform(1, 0, -0.3, 0.55, 0, 0);
      rrect(c, -r * 1.05, -r * 0.8, r * 2.1, r * 1.6, 5); inkFill(c, "#1E2A6A", 3);
      c.strokeStyle = alpha(pal(def, "neon", "#19D3C5"), 0.7); c.lineWidth = 1.6;
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * r * 0.38, -r * 0.75); c.lineTo(k * r * 0.38, r * 0.75); c.stroke(); }
      c.beginPath(); c.moveTo(-r, 0); c.lineTo(r, 0); c.stroke();
      c.restore();
      gloss(c, x - r * 0.8, y - r * 1.15, r * 0.8, r * 0.1, 0.4);
      break;
    }
    case "boot": {
      c.save(); c.translate(x, y); c.rotate(-0.08);
      c.beginPath(); c.moveTo(-r * 1.15, -r * 0.55); c.lineTo(r * 1.15, -r * 0.55); c.quadraticCurveTo(r * 0.9, r * 0.2, 0, r * 0.25); c.quadraticCurveTo(-r * 0.9, r * 0.2, -r * 1.15, -r * 0.55); c.closePath();
      inkFill(c, pal(def, "holz", "#8B5A2B"), 3.2);
      c.strokeStyle = alpha("#FFFFFF", 0.4); c.lineWidth = 3; c.beginPath(); c.moveTo(-r * 1.0, -r * 0.35); c.lineTo(r * 1.0, -r * 0.35); c.stroke();
      ellipse(c, 0, -r * 0.55, r * 1.0, r * 0.18); c.fillStyle = "#4A3020"; c.fill();
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(r * 0.2, -r * 0.5); c.lineTo(r * 0.9, -r * 1.05); c.stroke();
      c.strokeStyle = "#E8C98F"; c.lineWidth = 2; c.stroke();
      c.restore();
      ellipse(c, x - r * 0.9, y + r * 0.15, r * 0.4, r * 0.1); c.fillStyle = alpha(pal(def, "abend", "#FFB38A"), 0.5); c.fill();
      break;
    }
    case "netz": case "fischernetz": {
      heap(c, x, y + r * 0.1, r, "#7A6A50", ["#F2C14E", "#FF4D4F"], 17);
      c.save();
      c.beginPath(); c.moveTo(x - r * 1.0, y + r * 0.2); for (let k = 1; k < 8; k++) { const t = k / 8; c.lineTo(x - r + t * 2 * r, y + r * 0.2 - Math.sin(t * Math.PI) * r * 0.95); } c.lineTo(x + r, y + r * 0.2); c.closePath(); c.clip();
      c.strokeStyle = alpha("#E8DCC0", 0.8); c.lineWidth = 1.4;
      for (let k = -6; k <= 6; k++) { c.beginPath(); c.moveTo(x + k * 9, y - r); c.lineTo(x + k * 9 + r, y + r * 0.3); c.moveTo(x + k * 9, y - r); c.lineTo(x + k * 9 - r, y + r * 0.3); c.stroke(); }
      c.restore();
      for (const [dx, col] of [[-0.5, "#FF4D4F"], [0.1, "#F2C14E"], [0.6, "#FF4D4F"]] as [number, string][]) { ellipse(c, x + dx * r, y - r * 0.25, r * 0.14, r * 0.12); inkFill(c, col, 1.8); }
      break;
    }
    case "schrottberg": {
      // Fetzenhaufen (Teil 2 Kapitel 8): geplatzte Ballonhäute, ein Körbchen und ein verbogener Ankermast.
      heap(c, x, y + r * 0.2, r * 1.05, "#7C6A5A", ["#C41A30", "#5B4BDB", "#FFD60A", "#1FD1C4", "#FF7A00", "#E03AAE"], Math.floor(x));
      // obenauf ein schlaffer Ballon mit schläfrigem Sensorauge
      const top = y - r * 0.75;
      c.beginPath(); c.moveTo(x - r * 0.65, top + r * 0.3);
      c.bezierCurveTo(x - r * 0.6, top - r * 0.15, x - r * 0.1, top - r * 0.25, x + r * 0.1, top);
      c.bezierCurveTo(x + r * 0.3, top - r * 0.2, x + r * 0.6, top + r * 0.05, x + r * 0.45, top + r * 0.3);
      c.closePath(); inkFill(c, "#E03AAE", 2.4);
      ellipse(c, x - r * 0.28, top + r * 0.04, r * 0.11, r * 0.11); inkFill(c, "#F4EBD0", 2);
      c.beginPath(); c.arc(x - r * 0.28, top + r * 0.04, r * 0.11, Math.PI, 0); c.closePath(); c.fillStyle = "#A12A80"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke();
      // Frachtkörbchen
      rrect(c, x + r * 0.15, y - r * 0.35, r * 0.42, r * 0.3, 4); inkFill(c, "#C9A66B", 2.2);
      c.strokeStyle = alpha("#7A5A3A", 0.8); c.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + r * 0.15 + k * r * 0.105, y - r * 0.35); c.lineTo(x + r * 0.15 + k * r * 0.105, y - r * 0.05); c.stroke(); }
      // verbogener Ankermast
      c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(x - r * 0.75, y - r * 0.1); c.lineTo(x - r * 0.85, y - r * 0.8); c.lineTo(x - r * 0.6, y - r * 1.1); c.stroke();
      c.strokeStyle = "#8D99AE"; c.lineWidth = 3.5; c.stroke();
      break;
    }
    case "motorblock": {
      // Propellermotor eines abgestürzten Gondelballons
      block(c, x - r * 0.85, y - r * 0.85, r * 1.7, r * 0.9, 8, "#5C6B8A", 5, 3);
      for (let k = 0; k < 4; k++) { rrect(c, x - r * 0.7 + k * r * 0.38, y - r * 1.1, r * 0.28, r * 0.3, 3); inkFill(c, "#8D99AE", 2.2); }
      ellipse(c, x + r * 0.55, y - r * 0.2, r * 0.18, r * 0.18); inkFill(c, "#3d4058", 2);
      // Propeller mit zwei Flügeln, schief abgeknickt
      c.save(); c.translate(x - r * 0.95, y - r * 0.45); c.rotate(0.5);
      for (const sd of [-1, 1]) { ellipse(c, 0, sd * r * 0.32, r * 0.1, r * 0.3); inkFill(c, "#C9A66B", 2.2); }
      ellipse(c, 0, 0, r * 0.1, r * 0.1); inkFill(c, "#F2C14E", 2);
      c.restore();
      break;
    }
    case "reifen": {
      // Ballastsäcke: Sandsäcke, wie Grauwerks Boden-Ballons sie tragen (Schlüssel bleibt „reifen“)
      const sack = (sx: number, sy: number, w: number, h: number, tone: number) => {
        rrect(c, sx - w / 2, sy - h / 2, w, h, h * 0.45); inkFill(c, shade("#D9C089", tone), 2.6);
        c.strokeStyle = alpha("#8A6A3A", 0.8); c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(sx - w * 0.3, sy); c.lineTo(sx + w * 0.3, sy); c.stroke();
        c.strokeStyle = "#7A5A3A"; c.lineWidth = 2; c.beginPath(); c.moveTo(sx + w / 2 - 3, sy - h * 0.3); c.lineTo(sx + w / 2 + 4, sy - h * 0.5); c.stroke();
      };
      sack(x - r * 0.42, y + r * 0.05, r * 0.8, r * 0.46, -0.08);
      sack(x + r * 0.42, y + r * 0.08, r * 0.8, r * 0.46, 0.02);
      sack(x, y - r * 0.36, r * 0.82, r * 0.46, 0.08);
      c.fillStyle = INK; c.font = `700 ${Math.round(r * 0.26)}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("kg", x, y - r * 0.36);
      break;
    }
    case "seilrolle": {
      c.save(); c.translate(x, y - r * 0.35);
      ellipse(c, 0, 0, r * 0.9, r * 0.75); inkFill(c, pal(def, "holz", "#A9714B"), 3);
      ellipse(c, 0, 0, r * 0.62, r * 0.5); c.fillStyle = "#E8C98F"; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke();
      c.strokeStyle = alpha("#B98A4E", 0.9); c.lineWidth = 2;
      for (const k of [0.5, 0.38, 0.26]) { c.beginPath(); c.ellipse(0, 0, r * k * 1.2, r * k, 0, 0, Math.PI * 2); c.stroke(); }
      ellipse(c, 0, 0, r * 0.14, r * 0.12); c.fillStyle = "#4A3020"; c.fill();
      c.restore();
      c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(x + r * 0.5, y - r * 0.1); c.quadraticCurveTo(x + r * 0.9, y + r * 0.2, x + r * 1.1, y + r * 0.1); c.stroke();
      c.strokeStyle = "#E8C98F"; c.lineWidth = 2.4; c.stroke();
      break;
    }
    case "baumhaus": {
      for (const sd of [-0.7, 0.7]) { rrect(c, x + sd * r - 5, y - r * 0.6, 10, r * 0.95, 3); inkFill(c, "#6b4220", 2.4); }
      block(c, x - r * 1.0, y - r * 0.7, r * 2.0, r * 0.18, 6, pal(def, "holz", "#A9714B"), 3, 2.6);
      block(c, x - r * 0.65, y - r * 1.35, r * 1.3, r * 0.65, 5, shade(pal(def, "holz", "#A9714B"), 0.12), 4, 3);
      c.beginPath(); c.moveTo(x - r * 0.85, y - r * 1.3); c.lineTo(x, y - r * 1.85); c.lineTo(x + r * 0.85, y - r * 1.3); c.closePath(); inkFill(c, "#4FB56A", 3);
      rrect(c, x - r * 0.18, y - r * 1.2, r * 0.36, r * 0.45, 4); c.fillStyle = "#3B2A20"; c.fill();
      ellipse(c, x + r * 0.4, y - r * 1.1, r * 0.13, r * 0.13); c.fillStyle = pal(def, "sonne", "#FFE08A"); c.fill();
      c.strokeStyle = "#E8C98F"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + r * 0.9, y - r * 0.6); c.lineTo(x + r * 0.9, y + r * 0.3); c.stroke();
      break;
    }
    case "maschinenblock": {
      block(c, x - r * 1.0, y - r * 1.05, r * 2.0, r * 1.1, 10, "#5E6678", 6, 3);
      rrect(c, x - r * 0.8, y - r * 0.9, r * 0.9, r * 0.5, 4); c.fillStyle = "#1d1f30"; c.fill();
      c.strokeStyle = pal(def, "neon", "#19D3C5"); c.lineWidth = 2.2;
      c.beginPath(); for (let k = 0; k <= 8; k++) c.lineTo(x - r * 0.75 + k * r * 0.1, y - r * 0.65 + Math.sin(k * 1.3) * r * 0.12); c.stroke();
      warnLight(c, x + r * 0.55, y - r * 1.1, r * 0.16, true);
      c.fillStyle = pal(def, "messing", "#F2C14E");
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + r * 0.2 + k * r * 0.18, y - r * 0.1); c.lineTo(x + r * 0.3 + k * r * 0.18, y - r * 0.3); c.lineTo(x + r * 0.38 + k * r * 0.18, y - r * 0.3); c.lineTo(x + r * 0.28 + k * r * 0.18, y - r * 0.1); c.fill(); }
      break;
    }
    case "tresor": {
      block(c, x - r * 0.85, y - r * 1.25, r * 1.7, r * 1.3, 10, "#4A5266", 8, 3.4);
      rrect(c, x - r * 0.65, y - r * 1.05, r * 1.3, r * 0.95, 6); c.strokeStyle = pal(def, "messing", "#F2C14E"); c.lineWidth = 3; c.stroke();
      ellipse(c, x, y - r * 0.6, r * 0.32, r * 0.32); inkFill(c, pal(def, "messing", "#F2C14E"), 2.6);
      c.strokeStyle = INK; c.lineWidth = 3;
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; c.beginPath(); c.moveTo(x, y - r * 0.6); c.lineTo(x + Math.cos(a) * r * 0.28, y - r * 0.6 + Math.sin(a) * r * 0.28); c.stroke(); }
      for (const dy of [-0.95, -0.25]) { rrect(c, x + r * 0.62, y + dy * r, r * 0.14, r * 0.2, 2); inkFill(c, "#8D99AE", 1.8); }
      c.fillStyle = "#FFFFFF"; c.font = `bold ${Math.round(r * 0.2)}px Fredoka, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("GRAUWERK", x, y - r * 1.12);
      gloss(c, x - r * 0.7, y - r * 1.2, r * 0.6, r * 0.1, 0.35);
      break;
    }
    default: {
      // Ersatz: Baumstumpf (darf in gültigen Daten nicht vorkommen, siehe Test „jedes Hindernis hat eine Zeichnung“)
      stump(c, x, y, r, def, false);
    }
  }
}

/** Alle Hindernis-Typen, die drawObstacle kennt (für Tests). */
export const OBSTACLE_TYPES = [
  "stumpf", "baumstamm", "wurzelknoten", "wurzelgeflecht", "wurzel", "busch", "fels", "felsbrocken", "felsen", "muschelfels", "algenklumpen",
  "moorhuegel", "kaktus", "sandstein", "wrack", "kiste", "kistenstapel", "fass", "tonne", "stahlfass", "oelfass", "lampion", "marktstand",
  "werkbank", "saeule", "steinkopf", "schlacke", "rohr", "kessel", "zahnrad", "teleskop", "eisblock", "schneehaufen", "kristall", "stalagmit",
  "container", "antenne", "solarsegel", "boot", "netz", "fischernetz", "schrottberg", "motorblock", "reifen", "seilrolle", "baumhaus",
  "maschinenblock", "tresor",
];

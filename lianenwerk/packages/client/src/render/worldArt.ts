// Boden, Wege, Deko, Hindernisse und Herzbaum – prozedural (keine fremden Bilder).
import type { MapDef, Vec } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import { CELL, INK, WORLD_H, WORLD_W, alpha, ball, ellipse, fbm, gloss, glint, hash2, inkFill, mix, rrect, shade, type Ctx } from "./art";

const PATH_W = 1.1 * CELL;

/** Statischer Hintergrund: Boden, Wege, Deko, Hindernisse. ctx ist bereits auf Welt-Einheiten skaliert. */
export function drawBackground(c: Ctx, rt: MapRuntime, removed: ReadonlySet<string>, skipDeco: (typ: string) => boolean = () => false): void {
  const map = rt.def;
  const P = map.palette;
  drawGround(c, map, rt);
  for (const p of rt.paths) drawPath(c, p.poly, P);
  drawSpawnGates(c, rt);
  // Deko und Hindernisse nach y sortiert
  const items: { y: number; draw: () => void }[] = [];
  for (const d of map.deko) if (!skipDeco(d.typ)) items.push({ y: d.position[1], draw: () => drawDeco(c, d.typ, d.position[0] * CELL, d.position[1] * CELL, d.groesse * CELL, P, hash2(d.position[0] * 10, d.position[1] * 10)) });
  for (const o of map.hindernisse) {
    if (removed.has(o.id)) continue;
    items.push({ y: o.position[1], draw: () => drawObstacle(c, o.typ, o.position[0] * CELL, o.position[1] * CELL, o.radius * CELL, P) });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
}

function drawGround(c: Ctx, map: MapDef, rt: MapRuntime): void {
  const P = map.palette;
  c.fillStyle = P.boden;
  c.fillRect(0, 0, WORLD_W, WORLD_H);
  // weiche Farbflecken (Niedrigauflösung, weich hochskaliert)
  const lw = 160, lh = 90;
  const off = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(lw, lh) : Object.assign(document.createElement("canvas"), { width: lw, height: lh });
  const oc = off.getContext("2d") as Ctx;
  const img = oc.createImageData(lw, lh);
  const base = P.boden, dark = P.bodenDunkel, moss = P.moos;
  for (let y = 0; y < lh; y++) {
    for (let x = 0; x < lw; x++) {
      const n = fbm(x / 14, y / 14, 3, 4);
      const m = fbm(x / 9 + 40, y / 9, 9, 3);
      let col = base;
      if (n < 0.42) col = mix(base, dark, Math.min(1, (0.42 - n) * 2.2));
      if (m > 0.62) col = mix(col, moss, Math.min(0.7, (m - 0.62) * 2.5));
      const i = (y * lw + x) * 4;
      const v = parseInt(col.slice(1), 16);
      img.data[i] = (v >> 16) & 255; img.data[i + 1] = (v >> 8) & 255; img.data[i + 2] = v & 255; img.data[i + 3] = 255;
    }
  }
  oc.putImageData(img, 0, 0);
  c.save();
  c.imageSmoothingEnabled = true;
  c.globalAlpha = 0.85;
  c.drawImage(off as CanvasImageSource, 0, 0, WORLD_W, WORLD_H);
  c.restore();

  // Blätterdach-Schatten an den Rändern
  const shadeBlob = (x: number, y: number, r: number, a: number) => {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    g.addColorStop(0, `rgba(10,50,30,${a})`);
    g.addColorStop(1, "rgba(10,50,30,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const side = i % 4;
    const x = side === 0 ? t * WORLD_W : side === 1 ? WORLD_W : side === 2 ? (1 - t) * WORLD_W : 0;
    const y = side === 0 ? 0 : side === 1 ? t * WORLD_H : side === 2 ? WORLD_H : (1 - t) * WORLD_H;
    shadeBlob(x + (hash2(i, 1) - 0.5) * 120, y + (hash2(i, 2) - 0.5) * 120, 150 + hash2(i, 3) * 120, 0.28);
  }
  // Lichttupfer
  for (let i = 0; i < 9; i++) {
    const x = 200 + hash2(i, 7) * 1200, y = 120 + hash2(i, 8) * 660, r = 60 + hash2(i, 9) * 70;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,250,200,0.16)");
    g.addColorStop(1, "rgba(255,250,200,0)");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Grasbüschel (nicht auf dem Weg)
  c.lineCap = "round";
  for (let i = 0; i < 520; i++) {
    const x = hash2(i, 11) * WORLD_W, y = hash2(i, 12) * WORLD_H;
    if (rt.pathDistance(x / CELL, y / CELL) < 0.85) continue;
    const s = 5 + hash2(i, 13) * 6;
    c.strokeStyle = hash2(i, 14) > 0.5 ? shade(P.bodenDunkel, 0.05) : shade(P.moos, -0.05);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x - s * 0.5, y - s);
    c.moveTo(x, y); c.lineTo(x + 0.5, y - s * 1.2);
    c.moveTo(x, y); c.lineTo(x + s * 0.55, y - s * 0.9);
    c.stroke();
  }
  // kleine Blätter am Boden
  for (let i = 0; i < 70; i++) {
    const x = hash2(i, 21) * WORLD_W, y = hash2(i, 22) * WORLD_H;
    if (rt.pathDistance(x / CELL, y / CELL) < 0.9) continue;
    c.save();
    c.translate(x, y);
    c.rotate(hash2(i, 23) * 6.28);
    c.fillStyle = alpha(hash2(i, 24) > 0.5 ? P.moos : "#E0863C", 0.55);
    c.beginPath(); c.ellipse(0, 0, 6, 2.6, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
}

function tracePoly(c: Ctx, pts: Vec[], dy = 0): void {
  c.beginPath();
  c.moveTo(pts[0][0] * CELL, pts[0][1] * CELL + dy);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] * CELL, pts[i][1] * CELL + dy);
}

/** Weg als Rinne im Boden: dunkler Rand, Lehm, Fahrspuren, Kiesel. Keine Kontur (Bodentextur). */
export function drawPath(c: Ctx, pts: Vec[], P: Record<string, string>): void {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  tracePoly(c, pts, 4);
  c.strokeStyle = "rgba(20,40,20,0.22)";
  c.lineWidth = PATH_W + 14;
  c.stroke();
  tracePoly(c, pts);
  c.strokeStyle = P.wegRand;
  c.lineWidth = PATH_W + 6;
  c.stroke();
  tracePoly(c, pts, -3);
  c.strokeStyle = shade(P.wegRand, -0.25);
  c.lineWidth = PATH_W - 2;
  c.stroke();
  tracePoly(c, pts, 2.5);
  c.strokeStyle = P.weg;
  c.lineWidth = PATH_W - 6;
  c.stroke();
  tracePoly(c, pts, 3);
  c.strokeStyle = alpha(shade(P.weg, 0.25), 0.6);
  c.lineWidth = PATH_W * 0.38;
  c.stroke();
  // Fahrspuren
  c.setLineDash([14, 10]);
  c.strokeStyle = alpha(shade(P.weg, -0.18), 0.5);
  c.lineWidth = 3;
  for (const off of [-0.2, 0.2]) {
    c.beginPath();
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      const px = (x0 + nx * off) * CELL, py = (y0 + ny * off) * CELL + 3;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
  }
  c.setLineDash([]);
  c.restore();
  // Kiesel
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    const l = Math.hypot(x1 - x0, y1 - y0);
    acc += l;
    if (hash2(i, 31) > 0.35) continue;
    const t = hash2(i, 32);
    const px = (x0 + (x1 - x0) * t) * CELL, py = (y0 + (y1 - y0) * t) * CELL;
    const dx = (hash2(i, 33) - 0.5) * PATH_W * 0.7, dy = (hash2(i, 34) - 0.5) * PATH_W * 0.6;
    ellipse(c, px + dx, py + dy + 3, 2.6 + hash2(i, 35) * 2, 1.8 + hash2(i, 36) * 1.4);
    c.fillStyle = alpha(shade(P.wegRand, -0.1), 0.7);
    c.fill();
  }
}

/** Grauwerk-Röhre am Rand, aus der die Rostlinge kommen. */
function drawSpawnGates(c: Ctx, rt: MapRuntime): void {
  for (const p of rt.paths) {
    const pts = p.poly;
    // ersten Punkt im Feld finden
    let k = 0;
    while (k < pts.length - 1 && (pts[k][0] < 0 || pts[k][1] < 0 || pts[k][0] > 32 || pts[k][1] > 18)) k++;
    const [x, y] = pts[k];
    const [nx, ny] = pts[Math.min(pts.length - 1, k + 3)];
    const ang = Math.atan2(ny - y, nx - x);
    if (!(x < 0.6 || y < 0.6 || x > 31.4 || y > 17.4)) continue; // nur am Rand
    c.save();
    c.translate(x * CELL, y * CELL);
    c.rotate(ang);
    rrect(c, -40, -36, 40, 72, 10);
    inkFill(c, "#6C757D", 4);
    rrect(c, -16, -31, 12, 62, 4);
    c.fillStyle = "#1d1f30";
    c.fill();
    c.fillStyle = "#C8553D";
    for (const yy of [-24, 0, 24]) { ellipse(c, -30, yy, 3, 3); c.fill(); }
    c.strokeStyle = "#F2C14E";
    c.lineWidth = 4;
    c.setLineDash([8, 8]);
    c.beginPath(); c.moveTo(-36, -36); c.lineTo(-36, 36); c.stroke();
    c.setLineDash([]);
    c.restore();
  }
}

export function drawDeco(c: Ctx, typ: string, x: number, y: number, size: number, P: Record<string, string>, rnd: number): void {
  switch (typ) {
    case "baum": {
      ellipse(c, x + 6, y + size * 0.2, size * 0.6, size * 0.22);
      c.fillStyle = "rgba(0,0,0,0.25)"; c.fill();
      rrect(c, x - size * 0.13, y - size * 0.5, size * 0.26, size * 0.7, size * 0.08);
      inkFill(c, "#8B5A2B", 3.2);
      c.strokeStyle = "#6b4220"; c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(x - size * 0.03, y - size * 0.35); c.lineTo(x - size * 0.05, y + size * 0.1); c.stroke();
      const blobs: [number, number, number][] = [[-0.38, -0.75, 0.42], [0.35, -0.8, 0.4], [0, -1.05, 0.5], [-0.1, -0.62, 0.42], [0.25, -0.55, 0.36]];
      for (const [bx, by, br] of blobs) { ellipse(c, x + bx * size, y + by * size, br * size, br * size * 0.92); inkFill(c, P.bodenDunkel, 3.2); }
      for (const [bx, by, br] of blobs) { ellipse(c, x + bx * size - 2, y + by * size - 3, br * size * 0.82, br * size * 0.72); c.fillStyle = mix(P.bodenDunkel, P.boden, 0.6); c.fill(); }
      for (const [bx, by, br] of blobs.slice(0, 3)) gloss(c, x + bx * size - br * size * 0.5, y + by * size - br * size * 0.6, br * size * 0.6, br * size * 0.2, 0.3);
      // eine kleine Frucht
      if (rnd > 0.5) ball(c, x + size * 0.2, y - size * 0.5, size * 0.07, "#E0863C", 2);
      break;
    }
    case "busch": {
      ellipse(c, x + 3, y + 4, size * 0.7, size * 0.25); c.fillStyle = "rgba(0,0,0,0.2)"; c.fill();
      for (const [bx, by, br] of [[-0.35, -0.2, 0.42], [0.3, -0.22, 0.4], [0, -0.45, 0.45]] as [number, number, number][]) {
        ellipse(c, x + bx * size, y + by * size, br * size, br * size * 0.85);
        inkFill(c, mix(P.bodenDunkel, P.boden, 0.4), 3);
      }
      gloss(c, x - size * 0.25, y - size * 0.75, size * 0.4, size * 0.12, 0.3);
      if (rnd > 0.4) for (let i = 0; i < 3; i++) { ellipse(c, x + (hash2(i, rnd * 99) - 0.5) * size * 0.9, y - size * 0.3 + (hash2(i, rnd * 77) - 0.5) * size * 0.4, 2.6, 2.6); c.fillStyle = "#FF5C8A"; c.fill(); }
      break;
    }
    case "farn": {
      c.strokeStyle = INK; c.lineWidth = 2.2;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.45;
        const ex = x + Math.cos(a) * size, ey = y + Math.sin(a) * size;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * size * 0.6, y + Math.sin(a) * size * 0.4 - 4, ex, ey);
        c.strokeStyle = INK; c.lineWidth = 4.5; c.stroke();
        c.strokeStyle = P.moos; c.lineWidth = 2.6; c.stroke();
      }
      break;
    }
    case "blume": {
      c.strokeStyle = "#1B7F4C"; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - size * 0.6); c.stroke();
      const cols = ["#FF5C8A", "#F2C14E", "#9B5DE5", "#19D3C5"];
      const col = cols[Math.floor(rnd * cols.length)];
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ellipse(c, x + Math.cos(a) * size * 0.22, y - size * 0.6 + Math.sin(a) * size * 0.22, size * 0.16, size * 0.16); inkFill(c, col, 1.6); }
      ellipse(c, x, y - size * 0.6, size * 0.12, size * 0.12); c.fillStyle = "#FFC93C"; c.fill();
      break;
    }
    case "stein": {
      ellipse(c, x + 3, y + 3, size * 0.75, size * 0.3); c.fillStyle = "rgba(0,0,0,0.25)"; c.fill();
      c.beginPath();
      c.moveTo(x - size * 0.7, y + size * 0.1);
      c.quadraticCurveTo(x - size * 0.75, y - size * 0.55, x - size * 0.1, y - size * 0.65);
      c.quadraticCurveTo(x + size * 0.7, y - size * 0.6, x + size * 0.7, y + size * 0.05);
      c.quadraticCurveTo(x, y + size * 0.3, x - size * 0.7, y + size * 0.1);
      inkFill(c, "#9aa3b5", 3);
      gloss(c, x - size * 0.45, y - size * 0.5, size * 0.5, size * 0.14, 0.45);
      c.fillStyle = alpha(P.moos, 0.8);
      ellipse(c, x + size * 0.15, y - size * 0.52, size * 0.3, size * 0.1); c.fill();
      break;
    }
    case "pilz": {
      rrect(c, x - size * 0.15, y - size * 0.5, size * 0.3, size * 0.5, size * 0.1);
      inkFill(c, "#f6ead2", 2);
      c.beginPath(); c.ellipse(x, y - size * 0.5, size * 0.5, size * 0.38, 0, Math.PI, 0); c.closePath();
      inkFill(c, "#FF4D4F", 2.4);
      c.fillStyle = "#fff";
      for (const [dx, dy] of [[-0.2, -0.65], [0.15, -0.7], [0.3, -0.58]]) { ellipse(c, x + dx * size, y + dy * size, size * 0.07, size * 0.06); c.fill(); }
      break;
    }
  }
}

export function drawObstacle(c: Ctx, typ: string, x: number, y: number, r: number, P: Record<string, string>): void {
  ellipse(c, x + 4, y + r * 0.35, r * 1.05, r * 0.45);
  c.fillStyle = "rgba(0,0,0,0.25)";
  c.fill();
  if (typ === "wurzelknoten") {
    // Erdhügel, aus dem dicke Wurzeln in Bögen heraus- und wieder hineinwachsen
    const erde = P.erde || "#A9714B";
    c.beginPath();
    c.moveTo(x - r * 1.05, y + r * 0.15);
    c.quadraticCurveTo(x - r * 0.9, y - r * 0.45, x - r * 0.1, y - r * 0.42);
    c.quadraticCurveTo(x + r * 0.95, y - r * 0.4, x + r * 1.05, y + r * 0.12);
    c.quadraticCurveTo(x, y + r * 0.5, x - r * 1.05, y + r * 0.15);
    inkFill(c, erde, 3);
    ellipse(c, x - r * 0.25, y - r * 0.22, r * 0.5, r * 0.12);
    c.fillStyle = shade(erde, 0.18); c.fill();
    c.lineCap = "round";
    const arches: [number, number, number, number, number][] = [
      [-0.8, -0.12, 0.15, -0.3, 0.75],
      [-0.15, -0.28, 0.8, -0.08, 0.62],
      [-0.9, 0.18, -0.05, 0.24, 0.5],
      [0.0, 0.2, 0.85, 0.22, 0.58],
    ];
    for (const [x0, y0, x1, y1, hh] of arches) {
      const ax = x + x0 * r, ay = y + y0 * r, bx = x + x1 * r, by = y + y1 * r, lift = hh * r * 1.5;
      for (const [hx, hy] of [[ax, ay], [bx, by]]) { ellipse(c, hx, hy + 1, r * 0.17, r * 0.07); c.fillStyle = shade(erde, -0.4); c.fill(); }
      c.beginPath(); c.moveTo(ax, ay); c.bezierCurveTo(ax, ay - lift, bx, by - lift, bx, by);
      c.strokeStyle = INK; c.lineWidth = r * 0.36; c.stroke();
      c.strokeStyle = "#8B5A2B"; c.lineWidth = r * 0.24; c.stroke();
      c.beginPath(); c.moveTo(ax + r * 0.03, ay - r * 0.12); c.bezierCurveTo(ax + r * 0.05, ay - lift * 0.95, bx - r * 0.1, by - lift * 0.95, bx - r * 0.06, by - r * 0.2);
      c.strokeStyle = "rgba(255,255,255,0.3)"; c.lineWidth = r * 0.06; c.stroke();
    }
    ellipse(c, x + r * 0.35, y - r * 0.55, r * 0.22, r * 0.09); c.fillStyle = alpha(P.moos, 0.95); c.fill();
    ellipse(c, x - r * 0.5, y - r * 0.32, r * 0.14, r * 0.06); c.fill();
    return;
  }
  // Baumstumpf: Zylinder mit Jahresringen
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
  if (typ === "stumpf" && r > 30) { ellipse(c, x - r * 0.4, y - h - r * 0.05, r * 0.28, r * 0.12); c.fillStyle = alpha(P.moos, 0.95); c.fill(); }
  glint(c, x - r * 0.45, y - h - r * 0.1, 2);
}

/** Der Herzbaum: lebendig, mit pochendem Herz im Stamm. hit = 0..1 Treffer-Zucken. */
export function drawHeartTree(c: Ctx, x: number, y: number, t: number, hit: number, lifeFrac: number): void {
  const s = CELL * 1.45;
  const sway = Math.sin(t * 0.9) * 2;
  const shake = hit > 0 ? Math.sin(t * 60) * hit * 4 : 0;
  c.save();
  c.translate(x + shake, y);
  ellipse(c, 6, s * 0.15, s * 1.2, s * 0.38);
  c.fillStyle = "rgba(0,0,0,0.28)"; c.fill();
  // Wurzeln
  c.lineCap = "round";
  for (const [dx, dy] of [[-1.0, 0.15], [-0.55, 0.3], [0.6, 0.28], [1.0, 0.12]]) {
    c.beginPath(); c.moveTo(0, -s * 0.2); c.quadraticCurveTo(dx * s * 0.6, -s * 0.05, dx * s, dy * s);
    c.strokeStyle = INK; c.lineWidth = 14; c.stroke();
    c.strokeStyle = "#8B5A2B"; c.lineWidth = 9; c.stroke();
  }
  // Stamm
  c.beginPath();
  c.moveTo(-s * 0.42, s * 0.05);
  c.quadraticCurveTo(-s * 0.3, -s * 0.6, -s * 0.38, -s * 1.15);
  c.lineTo(s * 0.38, -s * 1.15);
  c.quadraticCurveTo(s * 0.3, -s * 0.6, s * 0.42, s * 0.05);
  c.closePath();
  const g = c.createLinearGradient(-s * 0.4, 0, s * 0.4, 0);
  g.addColorStop(0, "#6b4220"); g.addColorStop(0.45, "#9a6634"); g.addColorStop(1, "#5a3416");
  inkFill(c, g, 4);
  c.strokeStyle = "#4a2a10"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-s * 0.18, -s * 1.0); c.quadraticCurveTo(-s * 0.25, -s * 0.5, -s * 0.15, 0); c.stroke();
  // Herz-Höhle
  const beat = 1 + Math.max(0, Math.sin(t * 4.2)) * 0.12 * (0.4 + lifeFrac * 0.6);
  ellipse(c, 0, -s * 0.5, s * 0.22, s * 0.26);
  inkFill(c, "#3b1d14", 3);
  const glow = c.createRadialGradient(0, -s * 0.5, 2, 0, -s * 0.5, s * 0.5);
  glow.addColorStop(0, `rgba(255,92,138,${0.55 * lifeFrac + 0.15})`);
  glow.addColorStop(1, "rgba(255,92,138,0)");
  c.fillStyle = glow;
  c.fillRect(-s * 0.6, -s * 1.1, s * 1.2, s * 1.2);
  c.save();
  c.translate(0, -s * 0.5);
  c.scale(beat * s * 0.012, beat * s * 0.012);
  heartShape(c);
  inkFill(c, mix("#7a3045", "#FF5C8A", lifeFrac), 2.6 / (beat * s * 0.012));
  c.restore();
  // Krone
  c.translate(sway, 0);
  const crown: [number, number, number][] = [[-0.8, -1.35, 0.55], [0.8, -1.4, 0.55], [0, -1.75, 0.68], [-0.45, -1.95, 0.45], [0.5, -1.95, 0.45], [0, -1.25, 0.5]];
  for (const [bx, by, br] of crown) { ellipse(c, bx * s, by * s, br * s, br * s * 0.9); inkFill(c, "#1B7F4C", 4); }
  for (const [bx, by, br] of crown) { ellipse(c, bx * s - 3, by * s - 4, br * s * 0.84, br * s * 0.72); c.fillStyle = "#2FBF71"; c.fill(); }
  for (const [bx, by, br] of crown.slice(0, 3)) gloss(c, bx * s - br * s * 0.5, by * s - br * s * 0.6, br * s * 0.7, br * s * 0.18, 0.32);
  // Blüten in Herzrosa
  for (let i = 0; i < 7; i++) {
    const bx = (hash2(i, 51) - 0.5) * s * 1.9, by = -s * (1.2 + hash2(i, 52) * 0.8);
    ellipse(c, bx, by, 4.5, 4.5);
    inkFill(c, "#FF5C8A", 1.6);
  }
  // Leuchtader (Technik im Dschungel)
  c.strokeStyle = alpha("#19D3C5", 0.65 + Math.sin(t * 2) * 0.2);
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(-s * 0.3, -s * 1.1); c.quadraticCurveTo(-s * 0.05, -s * 0.85, -s * 0.12, -s * 0.72); c.stroke();
  c.restore();
}

export function heartShape(c: Ctx): void {
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-14, -2, -10, -14, 0, -7);
  c.bezierCurveTo(10, -14, 14, -2, 0, 8);
  c.closePath();
}

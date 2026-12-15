// Wege je Stil, Wegabschnitte (statischer Teil), Weichen-Schilder, Spawn-Röhren und Portalrahmen.
import type { MapDef, PathSectionDef, Vec } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { CELL, INK, alpha, ellipse, gloss, hash2, inkFill, rrect, shade, type Ctx } from "../art";
import { pal, type MapLook } from "./look";

export const PATH_W = 1.1 * CELL;
const tmp = [0, 0, 0];

/** Teilstück eines Wegs als Punktliste (Zellen). */
export function polyRange(p: PathRuntime, a: number, b: number, step = 0.2): Vec[] {
  const out: Vec[] = [];
  for (let d = a; d < b; d += step) { p.sample(d, tmp); out.push([tmp[0], tmp[1]]); }
  p.sample(b, tmp); out.push([tmp[0], tmp[1]]);
  return out;
}

/** Wegstücke ohne Seilbahn (dort hängt der Weg in der Luft). */
function groundRuns(rt: MapRuntime, p: PathRuntime): [number, number][] {
  const cable = (rt.sections.get(p.id) || []).filter((s) => s.art === "seilbahn").sort((a, b) => a.von - b.von);
  const out: [number, number][] = [];
  let at = 0;
  for (const s of cable) { if (s.von > at) out.push([at, s.von]); at = Math.max(at, s.bis); }
  if (at < p.length) out.push([at, p.length]);
  return out;
}

function trace(c: Ctx, pts: Vec[], dy = 0): void {
  c.beginPath();
  c.moveTo(pts[0][0] * CELL, pts[0][1] * CELL + dy);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0] * CELL, pts[i][1] * CELL + dy);
}

/** Läuft fn für Punkte entlang des Wegs (Abstand step) mit Position und Richtung. */
function along(p: PathRuntime, a: number, b: number, step: number, fn: (x: number, y: number, ang: number, i: number) => void): void {
  let i = 0;
  for (let d = a + step * 0.5; d < b; d += step) { p.sample(d, tmp); fn(tmp[0] * CELL, tmp[1] * CELL, tmp[2], i++); }
}

// ---------------------------------------------------------------- Wege

export function drawPaths(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  const P = def.palette;
  const runs = rt.paths.flatMap((p) => groundRuns(rt, p).map(([a, b]) => ({ p, a, b, pts: polyRange(p, a, b) })));
  // 1. Schatten und Rand aller Wege zuerst, damit Kreuzungen sauber verschmelzen
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  for (const r of runs) { trace(c, r.pts, 4); c.strokeStyle = "rgba(10,20,20,0.22)"; c.lineWidth = PATH_W + 14; c.stroke(); }
  for (const r of runs) { trace(c, r.pts); c.strokeStyle = P.wegRand; c.lineWidth = PATH_W + 6; c.stroke(); }
  for (const r of runs) { trace(c, r.pts, -3); c.strokeStyle = shade(P.wegRand, -0.25); c.lineWidth = PATH_W - 2; c.stroke(); }
  for (const r of runs) { trace(c, r.pts, 2.5); c.strokeStyle = P.weg; c.lineWidth = PATH_W - 6; c.stroke(); }
  c.restore();
  // 2. Oberfläche je Stil
  for (const r of runs) surface(c, def, r.p, r.a, r.b, r.pts, look);
}

function surface(c: Ctx, def: MapDef, p: PathRuntime, a: number, b: number, pts: Vec[], look: MapLook): void {
  const P = def.palette;
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  // Clip auf die Wegfläche
  trace(c, pts, 2.5);
  c.lineWidth = PATH_W - 6;
  switch (look.path) {
    case "erde": case "kies": {
      trace(c, pts, 3);
      c.strokeStyle = alpha(shade(P.weg, 0.25), 0.6); c.lineWidth = PATH_W * 0.38; c.stroke();
      c.setLineDash([14, 10]);
      c.strokeStyle = alpha(shade(P.weg, -0.18), 0.5); c.lineWidth = 3;
      for (const off of [-0.2, 0.2]) {
        c.beginPath();
        along(p, a, b, 0.25, (x, y, ang, i) => { const px = x - Math.sin(ang) * off * CELL, py = y + Math.cos(ang) * off * CELL + 3; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); });
        c.stroke();
      }
      c.setLineDash([]);
      const n = look.path === "kies" ? 1.2 : 0.35;
      along(p, a, b, 0.5 / n, (x, y, _ang, i) => {
        const h = hash2(i, x, y);
        const dx = (hash2(i, 33, x) - 0.5) * PATH_W * 0.7, dy = (hash2(i, 34, y) - 0.5) * PATH_W * 0.6;
        ellipse(c, x + dx, y + dy + 3, 2 + h * 2.4, 1.5 + h * 1.4);
        c.fillStyle = alpha(shade(P.wegRand, -0.1), 0.7); c.fill();
      });
      break;
    }
    case "sand": case "schnee": {
      trace(c, pts, 3);
      c.strokeStyle = alpha(shade(P.weg, 0.3), 0.55); c.lineWidth = PATH_W * 0.5; c.stroke();
      // Fußspuren
      along(p, a, b, 0.42, (x, y, ang, i) => {
        const side = i % 2 ? 1 : -1;
        const px = x - Math.sin(ang) * side * 7, py = y + Math.cos(ang) * side * 7 + 3;
        c.save(); c.translate(px, py); c.rotate(ang);
        ellipse(c, 0, 0, 4.2, 2.4);
        c.fillStyle = alpha(shade(P.wegRand, look.path === "schnee" ? -0.05 : -0.15), 0.45); c.fill();
        c.restore();
      });
      break;
    }
    case "pflaster": {
      along(p, a, b, 0.3, (x, y, ang, i) => {
        for (const off of [-0.32, 0, 0.32]) {
          const sh = (i % 2) * 0.15;
          const px = x - Math.sin(ang) * (off + sh - 0.07) * CELL, py = y + Math.cos(ang) * (off + sh - 0.07) * CELL + 3;
          c.save(); c.translate(px, py); c.rotate(ang);
          rrect(c, -6, -6.5, 12, 13, 4);
          c.fillStyle = hash2(i, off * 10, x) > 0.5 ? shade(P.weg, 0.08) : shade(P.weg, -0.1); c.fill();
          c.strokeStyle = alpha(shade(P.wegRand, -0.4), 0.55); c.lineWidth = 1.4; c.stroke();
          c.restore();
        }
      });
      break;
    }
    case "stein": {
      along(p, a, b, 0.85, (x, y, ang, i) => {
        c.save(); c.translate(x, y + 3); c.rotate(ang);
        rrect(c, -20, -PATH_W * 0.42, 40, PATH_W * 0.84, 6);
        c.fillStyle = hash2(i, x) > 0.5 ? shade(P.weg, 0.06) : shade(P.weg, -0.06); c.fill();
        c.strokeStyle = alpha(shade(P.wegRand, -0.4), 0.5); c.lineWidth = 2; c.stroke();
        c.restore();
      });
      break;
    }
    case "holz": {
      along(p, a, b, 0.24, (x, y, ang, i) => plank(c, x, y + 3, ang, PATH_W * 0.84, 10, pal(def, "holz", P.weg), i));
      break;
    }
    case "metall": case "neon": {
      along(p, a, b, 0.9, (x, y, ang, i) => {
        c.save(); c.translate(x, y + 3); c.rotate(ang);
        rrect(c, -21, -PATH_W * 0.42, 42, PATH_W * 0.84, 3);
        c.fillStyle = hash2(i, x) > 0.5 ? shade(P.weg, 0.05) : shade(P.weg, -0.05); c.fill();
        c.strokeStyle = alpha(INK, 0.45); c.lineWidth = 2; c.stroke();
        // Riffelblech
        c.strokeStyle = alpha(shade(P.weg, 0.35), 0.55); c.lineWidth = 2;
        for (let k = -14; k <= 14; k += 7) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(k - 2, s * 7 - 2); c.lineTo(k + 2, s * 7 + 2); c.stroke(); }
        for (const [rx, ry] of [[-17, -16], [17, -16], [-17, 16], [17, 16]]) { ellipse(c, rx, ry, 1.8, 1.8); c.fillStyle = shade(P.weg, 0.4); c.fill(); }
        c.restore();
      });
      if (look.path === "neon") {
        const neon = pal(def, "neon", "#19D3C5");
        for (const off of [-0.47, 0.47]) {
          c.beginPath();
          along(p, a, b, 0.25, (x, y, ang, i) => { const px = x - Math.sin(ang) * off * CELL, py = y + Math.cos(ang) * off * CELL + 2; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); });
          c.strokeStyle = alpha(neon, 0.3); c.lineWidth = 7; c.stroke();
          c.strokeStyle = neon; c.lineWidth = 2.2; c.stroke();
        }
      }
      break;
    }
  }
  c.restore();
}

function plank(c: Ctx, x: number, y: number, ang: number, w: number, h: number, wood: string, i: number): void {
  c.save(); c.translate(x, y); c.rotate(ang);
  rrect(c, -h / 2, -w / 2, h, w, 2);
  c.fillStyle = i % 3 === 0 ? shade(wood, -0.08) : i % 3 === 1 ? wood : shade(wood, 0.08);
  c.fill();
  c.strokeStyle = alpha(shade(wood, -0.55), 0.85); c.lineWidth = 1.6; c.stroke();
  c.fillStyle = alpha(INK, 0.6);
  for (const s of [-1, 1]) { ellipse(c, 0, s * (w / 2 - 4), 1.2, 1.2); c.fill(); }
  c.restore();
}

// ---------------------------------------------------------------- Abschnitte (statisch)

export function drawSections(c: Ctx, def: MapDef, rt: MapRuntime): void {
  for (const p of rt.paths) for (const s of rt.sections.get(p.id) || []) section(c, def, rt, p, s);
}

function section(c: Ctx, def: MapDef, rt: MapRuntime, p: PathRuntime, s: PathSectionDef): void {
  const P = def.palette;
  const wood = pal(def, "holz", "#A9714B");
  const pts = polyRange(p, s.von, s.bis);
  c.save();
  c.lineJoin = "round"; c.lineCap = "butt";
  switch (s.art) {
    case "bruecke": {
      trace(c, pts, 10); c.strokeStyle = "rgba(0,0,0,0.25)"; c.lineWidth = PATH_W + 14; c.stroke();
      along(p, s.von, s.bis, 0.22, (x, y, ang, i) => plank(c, x, y, ang, PATH_W + 6, 10, wood, i));
      // Seile und Pfosten
      for (const side of [-1, 1]) {
        const off = side * (PATH_W / 2 + 4);
        c.beginPath();
        along(p, s.von, s.bis, 0.2, (x, y, ang, i) => { const px = x - Math.sin(ang) * off, py = y + Math.cos(ang) * off - 6; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); });
        c.strokeStyle = INK; c.lineWidth = 5; c.stroke();
        c.strokeStyle = "#E8C98F"; c.lineWidth = 2.5; c.stroke();
        for (const d of [s.von, s.bis]) {
          p.sample(d, tmp);
          const px = tmp[0] * CELL - Math.sin(tmp[2]) * off, py = tmp[1] * CELL + Math.cos(tmp[2]) * off;
          rrect(c, px - 4, py - 16, 8, 18, 3); inkFill(c, shade(wood, -0.15), 2.5);
        }
      }
      break;
    }
    case "steg": {
      // Pfähle
      along(p, s.von, s.bis, 1.0, (x, y, ang) => {
        for (const side of [-1, 1]) {
          const px = x - Math.sin(ang) * side * (PATH_W / 2 - 2), py = y + Math.cos(ang) * side * (PATH_W / 2 - 2);
          ellipse(c, px, py + 8, 5, 3); c.fillStyle = "rgba(0,0,0,0.3)"; c.fill();
          rrect(c, px - 4, py - 4, 8, 12, 3); inkFill(c, shade(wood, -0.3), 2);
        }
      });
      trace(c, pts, 6); c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = PATH_W + 4; c.stroke();
      along(p, s.von, s.bis, 0.24, (x, y, ang, i) => plank(c, x, y + 1, ang, PATH_W - 2, 10, wood, i));
      break;
    }
    case "eis": {
      trace(c, pts, 2); c.strokeStyle = alpha(pal(def, "eis", "#B8E1FF"), 0.85); c.lineCap = "round"; c.lineWidth = PATH_W - 4; c.stroke();
      along(p, s.von, s.bis, 0.7, (x, y, ang, i) => {
        c.save(); c.translate(x, y); c.rotate(ang + 0.5);
        c.strokeStyle = "rgba(255,255,255,0.85)"; c.lineWidth = 2.5;
        c.beginPath(); c.moveTo(-10, -6 + (i % 3) * 4); c.lineTo(10, -8 + (i % 3) * 4); c.stroke();
        c.strokeStyle = alpha("#5A8AC8", 0.5); c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(-6, 8); c.lineTo(0, 2); c.lineTo(5, 9); c.stroke();
        c.restore();
      });
      break;
    }
    case "treibsand": {
      trace(c, pts, 2); c.strokeStyle = alpha(shade(P.weg, -0.18), 0.85); c.lineCap = "round"; c.lineWidth = PATH_W - 6; c.stroke();
      along(p, s.von, s.bis, 0.8, (x, y) => {
        c.strokeStyle = alpha(shade(P.wegRand, -0.3), 0.6); c.lineWidth = 2;
        c.beginPath();
        for (let k = 0; k < 18; k++) { const an = k * 0.7, r = 2 + k * 0.9; c.lineTo(x + Math.cos(an) * r, y + 2 + Math.sin(an) * r * 0.6); }
        c.stroke();
      });
      break;
    }
    case "laufband": {
      trace(c, pts, 2); c.strokeStyle = INK; c.lineCap = "butt"; c.lineWidth = PATH_W + 2; c.stroke();
      trace(c, pts, 2); c.strokeStyle = "#3A3F55"; c.lineWidth = PATH_W - 6; c.stroke();
      for (const side of [-1, 1]) {
        const off = side * (PATH_W / 2 - 1);
        c.beginPath();
        along(p, s.von, s.bis, 0.2, (x, y, ang, i) => { const px = x - Math.sin(ang) * off, py = y + Math.cos(ang) * off + 2; if (i === 0) c.moveTo(px, py); else c.lineTo(px, py); });
        c.strokeStyle = pal(def, "messing", pal(def, "akzent", "#F2C14E")); c.lineWidth = 4; c.stroke();
      }
      break;
    }
    case "stroemung": {
      trace(c, pts, 2); c.strokeStyle = alpha(pal(def, "wasser", "#3DA9FC"), 0.7); c.lineCap = "round"; c.lineWidth = PATH_W - 4; c.stroke();
      break;
    }
    case "lava": {
      trace(c, pts, 2); c.strokeStyle = INK; c.lineCap = "butt"; c.lineWidth = PATH_W + 4; c.stroke();
      trace(c, pts, 2); c.strokeStyle = "#3B2A28"; c.lineWidth = PATH_W - 4; c.stroke();
      along(p, s.von, s.bis, 0.5, (x, y, ang, i) => {
        c.save(); c.translate(x, y + 2); c.rotate(ang + hash2(i, 5) * 2);
        c.strokeStyle = alpha(pal(def, "lava", "#FF6B35"), 0.55); c.lineWidth = 2;
        c.beginPath(); c.moveTo(-9, -3); c.lineTo(-2, 1); c.lineTo(6, -2); c.stroke();
        c.restore();
      });
      // Warnlampen an beiden Enden
      for (const d of [s.von, s.bis]) {
        p.sample(d, tmp);
        const px = tmp[0] * CELL - Math.sin(tmp[2]) * (PATH_W / 2 + 10), py = tmp[1] * CELL + Math.cos(tmp[2]) * (PATH_W / 2 + 10);
        rrect(c, px - 3, py - 22, 6, 24, 2); inkFill(c, "#5C6B8A", 2);
        ellipse(c, px, py - 24, 6, 6); inkFill(c, "#B33A3C", 2);
      }
      break;
    }
    case "seilbahn": {
      cableStatic(c, def, rt, p, s);
      break;
    }
  }
  c.restore();
}

/** Höhe des Seils über dem Boden (Welt-Einheiten). Gondeln hängen darunter. */
export const CABLE_H = 46;

function cableStatic(c: Ctx, def: MapDef, _rt: MapRuntime, p: PathRuntime, s: PathSectionDef): void {
  const wood = pal(def, "holz", "#A9714B");
  const pts = polyRange(p, s.von - 0.3, s.bis + 0.3);
  // Schatten des Seils auf dem Boden
  c.setLineDash([10, 8]);
  trace(c, pts, 6); c.strokeStyle = "rgba(0,0,0,0.28)"; c.lineWidth = 4; c.stroke();
  c.setLineDash([]);
  // Masten
  for (const d of [s.von, s.bis]) {
    p.sample(d, tmp);
    const x = tmp[0] * CELL, y = tmp[1] * CELL;
    ellipse(c, x + 4, y + 6, 20, 7); c.fillStyle = "rgba(0,0,0,0.3)"; c.fill();
    c.beginPath(); c.moveTo(x - 16, y + 4); c.lineTo(x - 5, y - CABLE_H - 8); c.lineTo(x + 5, y - CABLE_H - 8); c.lineTo(x + 16, y + 4); c.closePath();
    inkFill(c, wood, 3);
    c.strokeStyle = shade(wood, -0.4); c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 12, y - 4); c.lineTo(x + 8, y - 22); c.moveTo(x + 12, y - 4); c.lineTo(x - 8, y - 22); c.stroke();
    rrect(c, x - 14, y - CABLE_H - 14, 28, 9, 3); inkFill(c, pal(def, "akzent", "#F2C14E"), 2.5);
    ellipse(c, x, y - CABLE_H - 9, 5, 5); inkFill(c, "#5C6B8A", 2);
  }
}

/** Das Seil selbst (über allem am Boden, unter den Gondeln) – im dynamischen Layer gezeichnet. */
export function drawCable(c: Ctx, p: PathRuntime, s: PathSectionDef): void {
  const pts = polyRange(p, s.von, s.bis, 0.4);
  c.save();
  c.lineJoin = "round"; c.lineCap = "round";
  for (const [lw, col] of [[4.5, INK], [2, "#C9CFDB"]] as [number, string][]) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const sag = Math.sin((i / (pts.length - 1)) * Math.PI) * 10;
      const x = pts[i][0] * CELL, y = pts[i][1] * CELL - CABLE_H + sag;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.strokeStyle = col; c.lineWidth = lw; c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------- Weichen, Spawns, Portale

/** Weichen-Schild: Pfosten mit zwei Pfeilen in die beiden Richtungen und eine Weichenplatte im Weg (10.1: sichtbar markiert). */
export function drawSwitches(c: Ctx, def: MapDef, rt: MapRuntime, look: MapLook): void {
  for (const w of def.wege) {
    for (const wb of w.weichen || []) {
      const p = rt.pathById.get(w.id)!;
      p.sample(wb.bei, tmp);
      const x = tmp[0] * CELL, y = tmp[1] * CELL, ang = tmp[2];
      // Weichenplatte
      c.save(); c.translate(x, y + 2); c.rotate(ang);
      rrect(c, -12, -PATH_W * 0.36, 24, PATH_W * 0.72, 6);
      inkFill(c, alpha(look.sign, 0.9), 2.5);
      c.strokeStyle = INK; c.lineWidth = 3;
      c.beginPath(); c.moveTo(-8, 0); c.lineTo(0, 0); c.lineTo(8, -9); c.moveTo(0, 0); c.lineTo(8, 9); c.stroke();
      c.restore();
      // Richtungen der Ziele
      const dirs: number[] = [];
      for (const z of wb.ziele) {
        if (z === w.id) { p.sample(Math.min(p.length, wb.bei + 1.6), tmp); }
        else { rt.pathById.get(z)!.sample(1.6, tmp); }
        dirs.push(Math.atan2(tmp[1] * CELL - y, tmp[0] * CELL - x));
      }
      // Pfosten neben dem Weg (Seite mit mehr Platz)
      let best = { sx: x, sy: y, d: -1 };
      for (const side of [-1, 1]) {
        const sx = x - Math.sin(ang) * side * (PATH_W / 2 + 22), sy = y + Math.cos(ang) * side * (PATH_W / 2 + 22);
        const d = rt.pathDistance(sx / CELL, sy / CELL);
        if (d > best.d) best = { sx, sy, d };
      }
      const { sx, sy } = best;
      ellipse(c, sx + 3, sy + 3, 9, 4); c.fillStyle = "rgba(0,0,0,0.3)"; c.fill();
      rrect(c, sx - 3, sy - 44, 6, 46, 2); inkFill(c, "#6b4220", 2.5);
      dirs.forEach((a, i) => {
        c.save(); c.translate(sx, sy - 36 + i * 14);
        const left = Math.cos(a) < 0;
        c.scale(left ? -1 : 1, 1);
        c.beginPath(); c.moveTo(-6, -5); c.lineTo(14, -5); c.lineTo(21, 0); c.lineTo(14, 5); c.lineTo(-6, 5); c.closePath();
        inkFill(c, i === 0 ? look.sign : shade(look.sign, -0.2), 2.2);
        c.restore();
      });
    }
  }
}

/** Grauwerk-Röhre am Rand, aus der die Rostlinge kommen (nur an Spawnwegen). */
export function drawSpawnGates(c: Ctx, rt: MapRuntime): void {
  for (const id of rt.spawns) {
    const p = rt.pathById.get(id)!;
    let d = 0;
    for (; d < p.length; d += 0.1) { p.sample(d, tmp); if (tmp[0] >= 0 && tmp[1] >= 0 && tmp[0] <= 32 && tmp[1] <= 18) break; }
    const x = tmp[0], y = tmp[1];
    p.sample(Math.min(p.length, d + 0.6), tmp);
    const ang = Math.atan2(tmp[1] - y, tmp[0] - x);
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

/** Portale: Eingang (Magenta) am Wegende, Ausgang (Türkis) am Anfang des Zielwegs. */
export function portalPairs(def: MapDef, rt: MapRuntime): { ax: number; ay: number; bx: number; by: number }[] {
  const out: { ax: number; ay: number; bx: number; by: number }[] = [];
  for (const w of def.wege) {
    if (!w.muendetIn?.portal) continue;
    const p = rt.pathById.get(w.id)!;
    p.sample(p.length, tmp);
    const ax = tmp[0] * CELL, ay = tmp[1] * CELL;
    rt.pathById.get(w.muendetIn.weg)!.sample(w.muendetIn.bei, tmp);
    out.push({ ax, ay, bx: tmp[0] * CELL, by: tmp[1] * CELL });
  }
  return out;
}

export function drawPortalFrames(c: Ctx, def: MapDef, rt: MapRuntime): void {
  const mag = pal(def, "magenta", "#E05297"), neon = pal(def, "neon", "#19D3C5");
  for (const pp of portalPairs(def, rt)) {
    for (const [x, y, col] of [[pp.ax, pp.ay, mag], [pp.bx, pp.by, neon]] as [number, number, string][]) {
      ellipse(c, x, y + 4, 34, 15); c.fillStyle = "rgba(0,0,0,0.35)"; c.fill();
      ellipse(c, x, y, 32, 14); inkFill(c, "#5C6B8A", 4);
      ellipse(c, x, y, 25, 10); c.fillStyle = "#1d1f30"; c.fill();
      c.strokeStyle = col; c.lineWidth = 3; c.stroke();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; ellipse(c, x + Math.cos(a) * 29, y + Math.sin(a) * 12.5, 2.2, 2.2); c.fillStyle = col; c.fill(); }
      gloss(c, x - 22, y - 12, 18, 4, 0.35);
    }
  }
}

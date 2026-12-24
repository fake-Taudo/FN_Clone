// Besondere Wegstücke: Förderband, Glatteis, Treibsand, Lavarost, Stahlplatten, Pflaster, Hängebrücke, Wegweiser, Portale, Platten.
import type { MapDef, PathSectionDef, PlateDef } from "@sim/types";
import type { MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { CELL, type Ctx } from "../../art";
import { portalPairs } from "../paths";
import { K, fuell, kreis, lampe, linie, niete, schildpfahl } from "./bau";
import { alpha, bodenSchatten, halm, kachel, klecks, mix, ortSeed, oval, rrundeck, rund, schein, shade, sichtbar, wuerfel, type Maler, type Pkt } from "./malkasten";
import { alle, amWeg, vonAussen, wegStuecke } from "./wege";

export const abschnitte = (def: MapDef, rt: MapRuntime, art: PathSectionDef["art"]): { p: PathRuntime; s: PathSectionDef }[] =>
  def.wege.flatMap((w) => (w.abschnitte || []).filter((a) => a.art === art).map((s) => ({ p: rt.pathById.get(w.id)!, s })));

/** Linie auf einem Wegstück (Zellen), seitlich versetzt. */
export function wegZug(c: Ctx, p: PathRuntime, von: number, bis: number, o = 0, dy = 0): void {
  c.beginPath();
  for (let s = von * CELL, i = 0; ; s += 8, i++) { const e = Math.min(s, bis * CELL), [x, y] = amWeg(p, e, o); if (i) c.lineTo(x, y + dy); else c.moveTo(x, y + dy); if (s >= bis * CELL) break; }
}

/** Förderband: Gummi mit Querrippen, Stahlwangen mit Rollen, Walzen an den Enden. */
export function laufband(m: Maler, p: PathRuntime, von: number, bis: number, wange: string, gummi = "#3A3C46"): void {
  const c = m.c, L = (bis - von) * CELL;
  c.save(); c.lineCap = "butt"; c.lineJoin = "round";
  wegZug(c, p, von, bis, 0, 12); c.lineWidth = 84; c.strokeStyle = "rgba(12,10,16,0.3)"; c.stroke();
  wegZug(c, p, von, bis, 0, 6); c.lineWidth = 80; c.strokeStyle = K; c.stroke(); wegZug(c, p, von, bis, 0, 5); c.lineWidth = 76; c.strokeStyle = shade(wange, -0.5); c.stroke();
  wegZug(c, p, von, bis); c.lineWidth = 80; c.strokeStyle = K; c.stroke(); wegZug(c, p, von, bis); c.lineWidth = 75; c.strokeStyle = wange; c.stroke();
  wegZug(c, p, von, bis); c.lineWidth = 60; c.strokeStyle = K; c.stroke(); wegZug(c, p, von, bis); c.lineWidth = 56; c.strokeStyle = gummi; c.stroke();
  wegZug(c, p, von, bis, -8); c.lineWidth = 26; c.strokeStyle = alpha(shade(gummi, 0.3), 0.28); c.stroke();
  for (let s = 0; s < L; s += 11) for (const [d, f, w] of [[0, shade(gummi, -0.5), 3], [2.4, shade(gummi, 0.3), 1.3]] as const) { const [a, b] = amWeg(p, von * CELL + s + d, -27), [u, v] = amWeg(p, von * CELL + s + d, 27); linie(c, [[a, b], [u, v]], f, w); }
  for (const o of [-34, 34]) { wegZug(c, p, von, bis, o, -1.4); c.lineWidth = 2; c.strokeStyle = alpha(shade(wange, 0.6), 0.8); c.stroke(); if (m.fein) for (let s = 14; s < L - 6; s += 27) { const [x, y] = amWeg(p, von * CELL + s, o); niete(c, x, y, 3, shade(wange, 0.1)); } }
  for (const d of [von, bis]) { const [x, y, a] = amWeg(p, d * CELL); c.save(); c.translate(x, y); c.rotate(a); rrundeck(c, -8, -43, 16, 86, 6); const g = c.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, shade(wange, -0.3)); g.addColorStop(0.35, shade(wange, 0.4)); g.addColorStop(1, shade(wange, -0.5)); c.fillStyle = g; c.fill(); c.strokeStyle = K; c.lineWidth = 2.6; c.stroke(); for (const o of [-34, 34]) niete(c, 0, o, 3.4, shade(wange, 0.2)); c.restore(); }
  c.restore();
}

/** Blankes Eis über dem Weg: bläuliches Glas mit Rissen, Spiegelstreifen und Schneerand. */
export function eisbahn(m: Maler, p: PathRuntime, von: number, bis: number, seed: number): void {
  const c = m.c, L = (bis - von) * CELL;
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  wegZug(c, p, von, bis, 0, 2); c.lineWidth = 78; c.strokeStyle = alpha("#FFFFFF", 0.95); c.stroke();
  wegZug(c, p, von, bis, 0, 1); c.lineWidth = 68; c.strokeStyle = "#5FA6D8"; c.stroke(); wegZug(c, p, von, bis); c.lineWidth = 64; c.strokeStyle = "#8FD0F2"; c.stroke();
  wegZug(c, p, von, bis); c.lineWidth = 44; c.strokeStyle = alpha("#5DB2E6", 0.5); c.stroke(); wegZug(c, p, von, bis, 6); c.lineWidth = 20; c.strokeStyle = alpha("#3E93D0", 0.32); c.stroke();
  wegZug(c, p, von, bis, -23); c.lineWidth = 6; c.strokeStyle = alpha("#FFFFFF", 0.6); c.stroke();
  for (let s = 10, i = 0; s < L; s += 26, i++) {
    const r = wuerfel(seed + i), o = (r() - 0.5) * 34, [x, y, a] = amWeg(p, von * CELL + s, o), l = 14 + r() * 22;
    c.save(); c.translate(x, y); c.rotate(a + 0.9); c.strokeStyle = alpha("#FFFFFF", 0.55 + r() * 0.35); c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(-l / 2, 0); c.lineTo(l / 2, 0); c.stroke(); c.restore();
    if (r() > 0.4) { let X = x, Y = y, b = r() * 6.28; c.beginPath(); c.moveTo(X, Y); for (let k = 0; k < 4; k++) { X += Math.cos(b) * 8; Y += Math.sin(b) * 6; b += (r() - 0.5) * 1.6; c.lineTo(X, Y); if (k === 1) { c.lineTo(X + Math.cos(b + 1.2) * 9, Y + Math.sin(b + 1.2) * 7); c.moveTo(X, Y); } } c.strokeStyle = alpha("#2F78B4", 0.6); c.lineWidth = 1.3; c.stroke(); }
  }
  c.restore();
}

/** Treibsand: Der Weg versinkt, Sandringe ziehen nach innen. */
export function treibsand(m: Maler, p: PathRuntime, von: number, bis: number, sand: string, seed: number): void {
  const c = m.c, L = (bis - von) * CELL;
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  for (const [w, a] of [[112, 0.25], [100, 0.5], [88, 0.95]] as const) { wegZug(c, p, von, bis); c.lineWidth = w; c.strokeStyle = alpha(sand, a); c.stroke(); }
  wegZug(c, p, von, bis, 0, 3); c.lineWidth = 60; c.strokeStyle = alpha(shade(sand, -0.22), 0.7); c.stroke(); wegZug(c, p, von, bis, 0, 4); c.lineWidth = 36; c.strokeStyle = alpha(shade(sand, -0.34), 0.5); c.stroke();
  for (let s = 24, i = 0; s < L - 4; s += 50, i++) {
    const r = wuerfel(seed + i * 3), [x, y] = amWeg(p, von * CELL + s, (r() - 0.5) * 12), R = 27 + r() * 6;
    for (let k = 0; k < 5; k++) { const q = 1 - k * 0.2, P = klecks(x, y + k * 1.5, R * q, R * 0.74 * q, r, 12, 0.09); rund(c, P.map(([a, b]) => [a + 0.6, b + 2] as Pkt), 6); c.strokeStyle = alpha(shade(sand, 0.4), 0.75); c.lineWidth = 2.2; c.stroke(); rund(c, P, 6); c.strokeStyle = alpha(shade(sand, -0.5), 0.6); c.lineWidth = 1.9; c.stroke(); }
    oval(c, x, y + 7, R * 0.14, R * 0.1); c.fillStyle = alpha(shade(sand, -0.6), 0.8); c.fill();
  }
  if (m.fein) { const r = wuerfel(seed + 99); for (let s = 0; s < L; s += 2.2) { const [x, y] = amWeg(p, von * CELL + s, (r() - 0.5) * 92), w = 0.7 + r() * 1.4; c.fillStyle = alpha(r() > 0.5 ? shade(sand, 0.4) : shade(sand, -0.45), 0.5); oval(c, x, y, w, w * 0.8); c.fill(); } }
  c.restore();
}

/** Schwarzer Lavarost mit glühenden Spalten und zwei Warnlampen (die Kartenebene lässt sie blinken). */
export function lavarost(m: Maler, p: PathRuntime, von: number, bis: number): void {
  const c = m.c, L = (bis - von) * CELL;
  c.save(); c.lineCap = "butt"; c.lineJoin = "round";
  wegZug(c, p, von, bis, 0, 5); c.lineWidth = 84; c.strokeStyle = K; c.stroke();
  wegZug(c, p, von, bis); c.lineWidth = 78; c.strokeStyle = "#FF6A1E"; c.stroke(); wegZug(c, p, von, bis); c.lineWidth = 56; c.strokeStyle = "#FFB02E"; c.stroke();
  for (let s = 0; s < L; s += 17) { const e = Math.min(L, s + 12), P: Pkt[] = []; for (const [d, o] of [[s, -38], [e, -38], [e, 38], [s, 38]] as const) { const [x, y] = amWeg(p, von * CELL + d, o); P.push([x, y]); } fuell(c, P, "#3B3540", 2); linie(c, [P[0], P[3]], alpha("#8A8094", 0.8), 1.6); }
  for (const o of [-34, 34]) { wegZug(c, p, von, bis, o); c.lineWidth = 10; c.strokeStyle = K; c.stroke(); wegZug(c, p, von, bis, o); c.lineWidth = 6.4; c.strokeStyle = "#6B6478"; c.stroke(); wegZug(c, p, von, bis, o - 1.4); c.lineWidth = 1.6; c.strokeStyle = alpha("#C8BFD6", 0.8); c.stroke(); }
  c.restore();
  for (const d of [von, bis]) { const [x, y, a] = amWeg(p, d * CELL), px = x - Math.sin(a) * 37.5, py = y + Math.cos(a) * 37.5; bodenSchatten(c, px + 5, py + 1, 16, 6, 0.5); c.fillStyle = K; c.fillRect(px - 4.5, py - 23, 9, 26); c.fillStyle = "#7C8494"; c.fillRect(px - 2.6, py - 22, 5.2, 24); lampe(c, px, py - 26, 7.5, "#E23B2E", 3); }
}

export interface Stahlton { platte: string[]; kante: string; fuge: string; licht?: string }
/** Weg aus verschraubten Stahlplatten mit Riffelmuster und Randschienen; `licht` = Leuchtlinie an beiden Rändern. */
export function stahlweg(m: Maler, rt: MapRuntime, t: Stahlton, seed: number): void {
  const c = m.c, rnd = wuerfel(seed + 3);
  c.save(); c.lineCap = "butt";
  for (const [b, a] of [[98, 0.12], [88, 0.2]] as const) alle(c, rt, b, alpha("#08060C", a));
  c.save(); c.translate(0, 6); alle(c, rt, 76, K); c.restore();
  alle(c, rt, 77, K); alle(c, rt, 73, t.kante);
  if (t.licht) { alle(c, rt, 68, alpha(t.licht, 0.35)); alle(c, rt, 65, t.licht); }
  alle(c, rt, 60, K); alle(c, rt, 57, t.fuge);
  for (const w of wegStuecke(rt, rnd, () => 44 + rnd() * 26, 0, 1.6, 36)) {
    const [mx, my, ma] = amWeg(w.p, (w.s0 + w.s1) / 2), r = wuerfel(ortSeed(mx, my, 5)), f = t.platte[Math.floor(r() * t.platte.length)];
    if (!sichtbar(m, mx, my, 70)) continue;
    const n = Math.max(1, Math.round((w.s1 - w.s0) / 16)), P: Pkt[] = [], B = 26.5;
    for (let i = 0; i <= n; i++) { const [x, y] = amWeg(w.p, w.s0 + ((w.s1 - w.s0) * i) / n, -B); P.push([x, y]); }
    for (let i = n; i >= 0; i--) { const [x, y] = amWeg(w.p, w.s0 + ((w.s1 - w.s0) * i) / n, B); P.push([x, y]); }
    rund(c, P, 3); const g = c.createLinearGradient(mx - 24, my - 30, mx + 22, my + 32); g.addColorStop(0, shade(f, 0.2)); g.addColorStop(0.5, f); g.addColorStop(1, shade(f, -0.16)); c.fillStyle = g; c.fill();
    if (!m.fein) continue;
    c.save(); c.clip(); c.lineWidth = 3.4; c.strokeStyle = alpha("#FFFFFF", 0.3); rund(c, P.map(([x, y]) => [x + 1.4, y + 1.6] as Pkt), 3); c.stroke(); c.strokeStyle = alpha("#000000", 0.26); rund(c, P.map(([x, y]) => [x - 1.8, y - 2] as Pkt), 3); c.stroke();
    // Riffel: kurze schräge Stege im Wechsel
    c.translate(mx, my); c.rotate(ma); c.lineWidth = 2; const l = (w.s1 - w.s0) / 2;
    for (let i = -Math.floor(l / 10); i * 10 < l; i++) for (let j = -2; j <= 2; j++) { const x = i * 10 + 3, y = j * 9.4, s = (i + j) & 1 ? 1 : -1; c.strokeStyle = alpha(shade(f, -0.4), 0.42); c.beginPath(); c.moveTo(x - 3, y - 2.6 * s + 1); c.lineTo(x + 3, y + 2.6 * s + 1); c.stroke(); c.strokeStyle = alpha("#FFFFFF", 0.24); c.beginPath(); c.moveTo(x - 3, y - 2.6 * s); c.lineTo(x + 3, y + 2.6 * s); c.stroke(); }
    if (r() > 0.6) { rund(c, klecks((r() - 0.5) * l, (r() - 0.5) * 30, 9 + r() * 10, 6 + r() * 6, r, 9, 0.6), 3); c.fillStyle = alpha(shade(f, -0.5), 0.24); c.fill(); }
    c.restore();
    for (const [s, o] of [[w.s0 + 6, -B + 6], [w.s1 - 6, -B + 6], [w.s0 + 6, B - 6], [w.s1 - 6, B - 6]] as const) { const [x, y] = amWeg(w.p, s, o); niete(c, x, y, 2.4, shade(f, 0.06)); }
  }
  c.restore();
}

export interface Pflasterton { steine: string[]; fuge: string; rand: string; schatten: string }
/** Kopfsteinpflaster in Reihen quer zum Weg, eingefasst von Randsteinen. */
export function pflaster(m: Maler, rt: MapRuntime, t: Pflasterton, seed: number): void {
  const c = m.c, rnd = wuerfel(seed + 13);
  c.save();
  for (const [b, a] of [[104, 0.1], [92, 0.18], [82, 0.3]] as const) alle(c, rt, b, alpha(t.schatten, a));
  alle(c, rt, 74, shade(t.fuge, -0.35)); alle(c, rt, 68, t.fuge);
  const stueck = (w: { p: PathRuntime; s0: number; s1: number }) => {
    const n = Math.max(1, Math.round((w.s1 - w.s0) / 13.5)), h = (w.s1 - w.s0) / n;
    for (let i = 0; i < n; i++) {
      const s = w.s0 + (i + 0.5) * h, [mx, my, a] = amWeg(w.p, s), r = wuerfel(ortSeed(mx, my, 9)), vers = r() * 6;
      if (!sichtbar(m, mx, my, 60)) continue;
      for (const o of [-33, 33]) { const [x, y] = amWeg(w.p, s, o), f = shade(t.rand, (r() - 0.5) * 0.2); c.save(); c.translate(x, y); c.rotate(a); rrundeck(c, -h / 2 + 0.6, -4.6, h - 1.2, 10, 2.5); c.fillStyle = shade(t.rand, -0.55); c.fill(); rrundeck(c, -h / 2 + 0.6, -5, h - 1.2, 8, 2.5); c.fillStyle = f; c.fill(); c.fillStyle = alpha("#FFFFFF", 0.26); c.fillRect(-h / 2 + 2, -4.4, h - 5, 1.8); c.restore(); }
      for (let o = -28 + vers * 0.5 - 6; o < 27; ) {
        const b = 10.5 + r() * 5.5, o0 = Math.max(-28, o), o1 = Math.min(28, o + b - 1.4); o += b; if (o1 - o0 < 4) continue;
        const [x, y] = amWeg(w.p, s + (r() - 0.5) * 1.4, (o0 + o1) / 2), f = shade(t.steine[Math.floor(r() * t.steine.length)], (r() - 0.5) * 0.12), bw = h - 1.5, bh = o1 - o0;
        c.save(); c.translate(x, y); c.rotate(a + (r() - 0.5) * 0.09);
        rrundeck(c, -bw / 2, -bh / 2 + 1.6, bw, bh, 3.4); c.fillStyle = shade(t.fuge, -0.5); c.fill(); rrundeck(c, -bw / 2, -bh / 2, bw, bh, 3.4); c.fillStyle = f; c.fill();
        if (m.fein) { rrundeck(c, -bw / 2 + 1, -bh / 2 + 1, bw * 0.62, bh * 0.5, 2.6); c.fillStyle = alpha("#FFFFFF", 0.15); c.fill(); }
        c.restore();
      }
    }
  };
  for (const w of wegStuecke(rt, rnd, () => 160, 0, 0, 34)) stueck(w);
  c.restore();
}

/** Hängebrücke: dünne Bretter an Seilen, Pfosten an beiden Enden, darunter Leere oder Wasser. */
export function haengebruecke(m: Maler, p: PathRuntime, von: number, bis: number, holz: string, seil: string, seed: number): void {
  const c = m.c, L = (bis - von) * CELL, r = wuerfel(seed);
  c.save(); c.lineCap = "butt";
  wegZug(c, p, von, bis, 4, 34); c.lineWidth = 56; c.strokeStyle = "rgba(6,20,20,0.25)"; c.stroke();
  for (let s = 0; s < L; s += 15.5) {
    const [x, y, a] = amWeg(p, von * CELL + s + 7), f = shade(holz, (r() - 0.5) * 0.3), b = 12.4, o = 30 + r() * 4, u = 30 + r() * 4, kipp = (r() - 0.5) * 0.07; if (!sichtbar(m, x, y, 60)) continue;
    c.save(); c.translate(x, y); c.rotate(a + kipp); const P: Pkt[] = [[-b / 2, -o], [b / 2, -o], [b / 2, u], [-b / 2, u]];
    rund(c, P.map(([i, j]) => [i, j + 5] as Pkt), 2); c.fillStyle = shade(f, -0.6); c.fill(); rund(c, P, 2); const g = c.createLinearGradient(-b / 2, 0, b / 2, 0); g.addColorStop(0, shade(f, 0.2)); g.addColorStop(1, shade(f, -0.2)); c.fillStyle = g; c.fill(); c.strokeStyle = shade(f, -0.62); c.lineWidth = 1.7; c.stroke();
    if (m.fein) { c.strokeStyle = alpha(shade(f, -0.5), 0.5); c.lineWidth = 1; for (let k = 0; k < 2; k++) { const X = (r() - 0.5) * 7; c.beginPath(); c.moveTo(X, -o + 4); c.quadraticCurveTo(X + (r() - 0.5) * 5, 0, X, u - 4); c.stroke(); } }
    c.restore();
  }
  for (const o of [-34, 34]) {
    for (const [w, f, d] of [[6, shade(seil, -0.7), 0], [3.4, seil, 0], [1.2, shade(seil, 0.4), -0.8]] as const) { wegZug(c, p, von, bis, o, d); c.lineWidth = w; c.strokeStyle = f; c.stroke(); }
    c.beginPath(); for (let s = 0; s <= L; s += 6) { const q = s / L, [x, y] = amWeg(p, von * CELL + s, o), Y = y - 22 + Math.sin(q * Math.PI) * 9; if (s) c.lineTo(x, Y); else c.moveTo(x, Y); } c.lineWidth = 5; c.strokeStyle = shade(seil, -0.7); c.stroke(); c.lineWidth = 2.6; c.strokeStyle = seil; c.stroke();
    for (let s = 20; s < L; s += 31) { const q = s / L, [x, y] = amWeg(p, von * CELL + s, o); linie(c, [[x, y], [x, y - 22 + Math.sin(q * Math.PI) * 9]], shade(seil, -0.25), 2); }
    for (const d of [von, bis]) { const [x, y] = amWeg(p, d * CELL, o); bodenSchatten(c, x + 5, y + 3, 15, 6, 0.4); c.fillStyle = K; rrundeck(c, x - 6.4, y - 33, 12.8, 39, 3); c.fill(); rrundeck(c, x - 4.6, y - 31.4, 9.2, 36, 3); const g = c.createLinearGradient(x - 5, 0, x + 5, 0); g.addColorStop(0, shade(holz, 0.25)); g.addColorStop(1, shade(holz, -0.45)); c.fillStyle = g; c.fill(); for (const v of [-25, -21, -17]) linie(c, [[x - 5, y + v], [x + 5, y + v + 1]], seil, 2.4); }
  }
  c.restore();
}

/** An jeder Weiche steht ein Wegweiser mit zwei Pfeilen, neben dem Weg auf der freieren Seite. */
export function wegweiser(m: Maler, def: MapDef, rt: MapRuntime, pfahl: string, brett: string, zeichen?: string): void {
  for (const w of def.wege) for (const wb of w.weichen || []) {
    const p = rt.pathById.get(w.id)!, [x, y, a] = amWeg(p, wb.bei * CELL);
    const ri = wb.ziele.map((z) => { const [X, Y] = z === w.id ? amWeg(p, wb.bei * CELL + 95) : amWeg(rt.pathById.get(z)!, 95); return Math.atan2(Y - y, X - x); });
    let best: [number, number, number] = [x, y, -1];
    for (let i = 0; i < 16; i++) { const b = a + (i / 16) * 6.2832; for (const R of [62, 76]) { const X = x + Math.cos(b) * R, Y = y + Math.sin(b) * R * 0.95, d = Math.min(1.15, rt.pathDistance(X / CELL, Y / CELL)) - (rt.isBlocked(X / CELL, Y / CELL) || rt.isWater(X / CELL, Y / CELL) ? 3 : 0) - ((def.sonderplatten || []).some((o) => Math.hypot(o.position[0] * CELL - X, o.position[1] * CELL - Y + 16) < 74) ? 2 : 0) - (def.hindernisse.some((o) => Math.hypot(o.position[0] * CELL - X, o.position[1] * CELL - Y) < o.radius * CELL + 24) ? 1 : 0) - R * 0.001; if (d > best[2]) best = [X, Y, d]; } }
    if (sichtbar(m, best[0], best[1], 60)) schildpfahl(m.c, best[0], best[1], ri, pfahl, brett, zeichen);
  }
}

/** Leuchtplatten und Kristallplatten: gefasste Bodenplatte, auf die ein Turm passt. */
export function sonderplatte(c: Ctx, p: PlateDef, stein: string, licht: string): void {
  const x = p.position[0] * CELL, y = p.position[1] * CELL, r = p.radius * CELL + 7, rnd = wuerfel(Math.round(x + y * 3));
  const eck = (R: number, dy = 0, n = 8, a0 = 0.3927): Pkt[] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 6.2832; return [x + Math.cos(a) * R, y + Math.sin(a) * R * 0.92 + dy] as Pkt; });
  bodenSchatten(c, x + 4, y + 8, r * 1.4, r * 1.2, 0.5); schein(c, x, y, r * 2, licht, 0.35);
  rund(c, eck(r * 1.08, 7), 5); c.fillStyle = shade(stein, -0.6); c.fill(); c.strokeStyle = K; c.lineWidth = 2.4; c.stroke();
  rund(c, eck(r * 1.08), 5); const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, shade(stein, 0.35)); g.addColorStop(1, shade(stein, -0.2)); c.fillStyle = g; c.fill(); c.stroke();
  rund(c, eck(r * 0.86), 4); c.fillStyle = shade(stein, -0.42); c.fill(); c.strokeStyle = licht; c.lineWidth = 3.4; c.stroke(); c.strokeStyle = alpha("#FFFFFF", 0.7); c.lineWidth = 1.2; c.stroke();
  rund(c, eck(r * 0.7), 4); c.fillStyle = shade(stein, -0.1); c.fill();
  c.save(); c.clip(); schein(c, x, y, r * 0.8, licht, 0.55);
  if (p.art === "leuchtplatte") { c.lineCap = "round"; for (let i = 0; i < 4; i++) { const a = 0.785 + i * 1.5708; c.save(); c.translate(x, y); c.rotate(a); for (const [w, f] of [[5, shade(licht, -0.55)], [2.6, shade(licht, 0.35)]] as const) { c.beginPath(); c.moveTo(r * 0.18, 0); c.lineTo(r * 0.4, 0); c.lineTo(r * 0.52, r * 0.13); c.moveTo(r * 0.4, 0); c.lineTo(r * 0.52, -r * 0.13); c.lineWidth = w; c.strokeStyle = f; c.stroke(); } c.restore(); } kreis(c, x, y, r * 0.15, shade(licht, 0.6), 2, shade(licht, -0.6)); }
  else { for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.5; fuell(c, [[x + Math.cos(a) * r * 0.12, y + Math.sin(a) * r * 0.1], [x + Math.cos(a + 0.34) * r * 0.36, y + Math.sin(a + 0.34) * r * 0.33], [x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.57], [x + Math.cos(a - 0.34) * r * 0.36, y + Math.sin(a - 0.34) * r * 0.33]], i % 2 ? shade(licht, 0.35) : licht, 1.6, shade(licht, -0.6)); } kreis(c, x, y, r * 0.1, "#FFFFFF", 1.4, shade(licht, -0.6)); }
  c.restore();
  if (r > 20) for (const [a, b] of eck(r * 0.97, 0, 8, 0)) niete(c, a, b, 2, shade(stein, 0.1 + rnd() * 0.1));
}

/** Fassungen der Portale: magenta = Eingang, türkis = Ausgang. Der Wirbel selbst bewegt sich in der Kartenebene. */
export function portale(m: Maler, def: MapDef, rt: MapRuntime, metall: string, rein = "#E05297", raus = "#19D3C5"): void {
  const c = m.c;
  for (const q of portalPairs(def, rt)) for (const [x, y, f] of [[q.ax, q.ay, rein], [q.bx, q.by, raus]] as const) {
    bodenSchatten(c, x + 6, y + 12, 74, 40, 0.6); schein(c, x, y, 120, f, 0.4);
    kreis(c, x, y + 8, 55, shade(metall, -0.6), 3, K, 32); const g = c.createLinearGradient(x - 50, y - 26, x + 50, y + 26); g.addColorStop(0, shade(metall, 0.4)); g.addColorStop(0.5, metall); g.addColorStop(1, shade(metall, -0.35)); kreis(c, x, y, 55, g, 3, K, 32);
    kreis(c, x, y, 42, shade(f, -0.75), 2.6, K, 23); c.strokeStyle = f; c.lineWidth = 4; oval(c, x, y, 38, 20); c.stroke(); c.strokeStyle = alpha("#FFFFFF", 0.6); c.lineWidth = 1.4; c.stroke();
    for (let i = 0; i < 8; i++) { const a = 0.39 + i * 0.785, X = x + Math.cos(a) * 48.5, Y = y + Math.sin(a) * 27.6; if (i % 2) lampe(c, X, Y, 4, f, 4); else niete(c, X, Y, 3, shade(metall, 0.1)); }
    for (const s of [-1, 1]) { fuell(c, [[x + s * 50, y + 14], [x + s * 66, y + 20], [x + s * 60, y - 34], [x + s * 50, y - 40]], s < 0 ? shade(metall, 0.14) : shade(metall, -0.22), 2.6); lampe(c, x + s * 56, y - 38, 6, f, 5); }
  }
}
export { halm, kachel, mix };

// Bewegte Kartenebene: Förderband- und Strömungspfeile, Lava, Flut, Portale, Platten, Seilbahn, Kran, Leuchtturm,
// Alarm und Wetter. Alles hängt an der Karten-Uhr (snap.mapT, läuft nur im Kampf; mapT < 0 = Bauphase, alles ruht)
// und an der Echtzeit `now`.
import type { MapDef, MapEffectDef, PathSectionDef } from "@sim/types";
import { effectCycle, type CycleState, type MapRuntime } from "@sim/map";
import type { PathRuntime } from "@sim/path";
import { CELL, INK, WORLD_H, WORLD_W, alpha, ellipse, hash2, inkFill, rrect, shade, type Ctx } from "../art";
import { LAMPENHOEHE } from "./szene/klippen";
import { CABLE_H, PATH_W, drawCable, polyRange, portalPairs } from "./paths";

const tmp = [0, 0, 0];

interface SecRef { p: PathRuntime; s: PathSectionDef }

/** Zustand einer Regel für die Anzeige: 0 Ruhe, 1 Warnung/Vorlauf, 2 aktiv, 3 Nachlauf; level 0..1 (z. B. Wasserstand). */
interface FxState { typ: MapEffectDef["typ"]; state: CycleState["state"]; k: number; level: number }

/** Palettenfarbe der Karte mit Ersatz. */
const pal = (def: MapDef, key: string, ersatz: string): string => def.palette[key] || ersatz;
function glow(c: Ctx, x: number, y: number, r: number, color: string, a: number): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, alpha(color, a)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

export class MapFxView {
  private secs: SecRef[] = [];
  private portals: { ax: number; ay: number; bx: number; by: number }[];
  private drops: { x: number; y: number; s: number }[] = [];
  /** Seilpunkte (Welt-Einheiten) mit Höhe über dem Boden, für Rostlinge in Gondeln. */
  private cablePts: { x: number; y: number; h: number }[] = [];
  /** Zier-Seilbahn zwischen Masten-Deko (M04): Seilspannen von Mastspitze zu Mastspitze. */
  private spans: { ax: number; ay: number; bx: number; by: number }[] = [];

  constructor(private def: MapDef, private rt: MapRuntime) {
    for (const p of rt.paths) for (const s of rt.sections.get(p.id) || []) this.secs.push({ p, s });
    this.portals = portalPairs(def, rt);
    for (const { p, s } of this.secs) {
      if (s.art !== "seilbahn") continue;
      const pts = polyRange(p, s.von, s.bis, 0.2);
      pts.forEach(([x, y], i) => this.cablePts.push({ x: x * CELL, y: y * CELL, h: CABLE_H - Math.sin((i / Math.max(1, pts.length - 1)) * Math.PI) * 10 }));
    }
    const masts = def.deko.filter((d) => d.typ === "seilbahnmast").map((d) => [d.position[0] * CELL, d.position[1] * CELL - d.groesse * CELL * 1.1]).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < masts.length; i++) {
      const [ax, ay] = masts[i - 1], [bx, by] = masts[i];
      if (Math.hypot(bx - ax, by - ay) < 12 * CELL) this.spans.push({ ax, ay, bx, by });
    }
    for (let i = 0; i < 160; i++) this.drops.push({ x: hash2(i, 1) * WORLD_W, y: hash2(i, 2) * WORLD_H, s: 0.6 + hash2(i, 3) * 0.8 });
  }

  private state(typ: MapEffectDef["typ"], mapT: number): FxState | null {
    const e = this.def.karteneffekte.find((x) => x.typ === typ);
    if (!e) return null;
    if (mapT < 0) return { typ, state: 0, k: 0, level: 0 }; // Bauphase: alle Regeln ruhen
    const cs = effectCycle(e, mapT);
    if (!cs) return null;
    const level = cs.state === 2 ? 1 : cs.state === 1 ? (typ === "gezeiten" ? cs.k : 0) : cs.state === 3 ? 1 - cs.k : 0;
    return { typ, state: cs.state, k: cs.k, level };
  }

  /**
   * Windstärke 0–1 für die kosmetische Windneigung der Ballons (Teil 2 Kapitel 8): Schneesturm und Sturmwellen,
   * weich ein- und ausgeblendet. Nur Optik, die Simulation weiß davon nichts.
   */
  wind(mapT: number): number {
    let w = 0;
    for (const typ of ["schneesturm", "sturmwellen"] as const) {
      const st = this.state(typ, mapT);
      if (!st || st.state === 0) continue;
      w = Math.max(w, st.state === 2 ? 1 : st.state === 1 ? st.k * 0.5 : 1 - st.k);
    }
    return w;
  }

  /** Unter den Figuren: Bandpfeile, Strömung, Lava, Flut, Portale, Platten-Glühen, Kran-Ring, Laternen-Flackern. */
  drawLow(c: Ctx, mapT: number, now: number): void {
    const def = this.def;
    // Förderbänder und Strömung
    for (const { p, s } of this.secs) {
      if (s.art === "laufband") this.chevrons(c, p, s, now, s.tempo && s.tempo < 0 ? "#FF4D4F" : "#2FBF71", (s.tempo || 0) >= 0 ? 1 : -1, 1.4);
      else if ((s.art === "steg" || s.art === "stroemung") && s.tempo) this.chevrons(c, p, s, now, s.tempo > 0 ? "#19D3C5" : "#FF8A7A", s.tempo > 0 ? 1 : -1, 0.7, true);
    }
    // Lavafluss
    const lava = this.state("lavafluss", mapT);
    if (lava) for (const { p, s } of this.secs) if (s.art === "lava") this.lavaFlow(c, p, s, lava, now);
    // Gezeiten: Wasser über den Stegen
    const tide = this.state("gezeiten", mapT);
    if (tide && tide.level > 0) for (const { p, s } of this.secs) if (s.art === "steg") this.flood(c, p, s, tide.level, now);
    // Portale
    const mag = pal(def, "magenta", "#E05297"), neon = pal(def, "neon", "#19D3C5");
    for (const pp of this.portals) { this.swirl(c, pp.ax, pp.ay, mag, now, 1); this.swirl(c, pp.bx, pp.by, neon, now, -1); }
    // Sonderplatten
    for (const pl of def.sonderplatten || []) {
      const col = pl.art === "leuchtplatte" ? pal(def, "akzent", "#19D3C5") : pal(def, "violett", "#9B5DE5");
      glow(c, pl.position[0] * CELL, pl.position[1] * CELL, pl.radius * CELL * (1.6 + 0.25 * Math.sin(now * 2.2 + pl.position[0])), col, 0.22);
    }
    // Laternen: weiche Lichtkreise
    const lan = def.karteneffekte.find((e) => e.typ === "laternen");
    if (lan && lan.typ === "laternen") {
      for (const [x, y] of lan.positionen) {
        const f = 0.9 + 0.1 * Math.sin(now * 7 + x * 3) * Math.sin(now * 3.1 + y);
        glow(c, x * CELL, y * CELL, lan.radius * CELL * f, pal(def, "gold", "#FFC93C"), 0.2);
        c.strokeStyle = alpha(pal(def, "gold", "#FFC93C"), 0.35); c.lineWidth = 2; c.setLineDash([6, 8]);
        ellipse(c, x * CELL, y * CELL, lan.radius * CELL, lan.radius * CELL); c.stroke(); c.setLineDash([]);
      }
    }
    // Magnetkran: Bodenring
    const kr = def.karteneffekte.find((e) => e.typ === "magnetkran");
    if (kr && kr.typ === "magnetkran") {
      const st = this.state("magnetkran", mapT)!;
      const x = kr.position[0] * CELL, y = kr.position[1] * CELL, r = kr.radius * CELL;
      const blink = st.state === 1 && Math.sin(now * 14) > 0;
      c.strokeStyle = st.state === 2 ? alpha("#4CC9F0", 0.85) : blink ? alpha("#F2C14E", 0.95) : alpha("#F2C14E", 0.35);
      c.lineWidth = st.state ? 4 : 2.5; c.setLineDash([12, 8]); c.lineDashOffset = -now * 20;
      ellipse(c, x, y, r, r); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
      if (st.state === 2) for (let k = 0; k < 3; k++) { const q = 1 - ((now * 0.9 + k / 3) % 1); c.strokeStyle = alpha("#4CC9F0", 0.5 * q); c.lineWidth = 3; ellipse(c, x, y, r * q, r * q); c.stroke(); }
    }
  }

  /** Über den Figuren: Seil, Kran, Leuchtturm-Strahl, Wetter, Alarm. */
  drawHigh(c: Ctx, mapT: number, alarmT: number, now: number): void {
    const def = this.def;
    // Seilbahn: das Seil (Rostlinge hängen in Gondeln darunter, siehe Renderer)
    for (const { p, s } of this.secs) if (s.art === "seilbahn") drawCable(c, p, s);
    // Zier-Seilbahn: fährt immer, auch in der Bauphase
    if (this.spans.length) this.drawSpans(c, now);
    // Magnetkran
    const kr = def.karteneffekte.find((e) => e.typ === "magnetkran");
    if (kr && kr.typ === "magnetkran") {
      const st = this.state("magnetkran", mapT)!;
      const drop = st.state === 2 ? 1 : st.state === 1 ? st.k : 0;
      crane(c, kr.position[0] * CELL, kr.position[1] * CELL, drop, st.state === 2, now);
    }
    // Leuchtturm-Strahl
    const lt = def.karteneffekte.find((e) => e.typ === "leuchtturm");
    if (lt && lt.typ === "leuchtturm") {
      const st = this.state("leuchtturm", mapT)!;
      const x = lt.position[0] * CELL, y = lt.position[1] * CELL - LAMPENHOEHE;
      glow(c, x, y, 40, "#FFE066", 0.55 + 0.2 * Math.sin(now * 3));
      if (st.state === 2) {
        const a = Math.PI + st.k * Math.PI * 2.2;
        c.save();
        c.globalCompositeOperation = "lighter";
        for (const [w, al] of [[0.22, 0.12], [0.12, 0.18]] as [number, number][]) {
          c.beginPath(); c.moveTo(x, y); c.arc(x, y, 2200, a - w, a + w); c.closePath();
          const g = c.createRadialGradient(x, y, 10, x, y, 1600);
          g.addColorStop(0, `rgba(255,240,170,${al * 2})`); g.addColorStop(1, "rgba(255,240,170,0)");
          c.fillStyle = g; c.fill();
        }
        c.restore();
      }
    }
    // Wetter
    for (const e of def.karteneffekte) {
      const st = this.state(e.typ, mapT);
      if (!st || st.state === 0) continue;
      const k = st.state === 2 ? 1 : st.state === 1 ? st.k * 0.35 : 1 - st.k;
      switch (e.typ) {
        case "regen": this.rain(c, now, k); break;
        case "nebel": this.fog(c, now, k, pal(def, "nebel", "#C9D6CF")); break;
        case "schneesturm": this.snow(c, now, k); break;
        case "hitzewelle": this.heat(c, now, k); break;
        case "sturmwellen": this.surf(c, now, k); break;
        case "lavafluss": if (st.state === 2) { c.fillStyle = `rgba(255,107,53,${0.06 + 0.03 * Math.sin(now * 5)})`; c.fillRect(0, 0, WORLD_W, WORLD_H); } break;
        default: break;
      }
    }
    // Alarm (M20): rote Ränder, pulsierend
    if (alarmT > 0) {
      const p = 0.5 + 0.5 * Math.sin(now * 10);
      const g = c.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.35, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.7);
      g.addColorStop(0, "rgba(255,77,79,0)"); g.addColorStop(1, `rgba(255,77,79,${0.25 + 0.25 * p})`);
      c.fillStyle = g; c.fillRect(0, 0, WORLD_W, WORLD_H);
    }
  }

  /** Höhe des Seils über dem Bodenpunkt (x, y) in Welt-Einheiten. */
  cableHeight(x: number, y: number): number {
    let best = CABLE_H, bd = Infinity;
    for (const q of this.cablePts) { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = q.h; } }
    return best;
  }

  // ---------------------------------------------------------------- Bausteine

  private drawSpans(c: Ctx, now: number): void {
    const sagAt = (t: number) => 56 * t * (1 - t); // genau die Mitte der Seilkurve (Kontrollpunkt +28)
    c.save();
    c.lineCap = "round";
    for (const s of this.spans) {
      for (const [lw, col] of [[3.5, INK], [1.5, "#C9CFDB"]] as [number, string][]) {
        c.beginPath(); c.moveTo(s.ax, s.ay);
        c.quadraticCurveTo((s.ax + s.bx) / 2, (s.ay + s.by) / 2 + 28, s.bx, s.by);
        c.strokeStyle = col; c.lineWidth = lw; c.stroke();
      }
    }
    // eine Gondel pendelt über alle Spannen hin und her
    const n = this.spans.length;
    const u = (now * 0.05) % 2, q = u < 1 ? u : 2 - u;
    const f = Math.min(n - 1e-6, q * n), s = this.spans[Math.floor(f)], t = f - Math.floor(f);
    const x = s.ax + (s.bx - s.ax) * t, y = s.ay + (s.by - s.ay) * t + sagAt(t);
    c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 9); c.stroke();
    ellipse(c, x, y, 3.5, 3.5); c.fillStyle = "#C9CFDB"; c.fill();
    rrect(c, x - 12, y + 9, 24, 16, 5); inkFill(c, pal(this.def, "akzent", "#FFE08A"), 2.5);
    rrect(c, x - 8, y + 12, 16, 6, 2); c.fillStyle = shade(pal(this.def, "himmel", "#7FDBDA"), -0.1); c.fill();
    c.restore();
  }

  private chevrons(c: Ctx, p: PathRuntime, s: PathSectionDef, now: number, col: string, dir: number, speed: number, small = false): void {
    const step = 0.9;
    const off = ((now * speed * dir) % step + step) % step;
    c.save();
    c.lineCap = "round"; c.lineJoin = "round";
    for (let d = s.von + off; d < s.bis; d += step) {
      p.sample(d, tmp);
      const edge = Math.min(d - s.von, s.bis - d);
      const a = Math.min(1, edge / 0.5);
      c.save(); c.translate(tmp[0] * CELL, tmp[1] * CELL + 2); c.rotate(tmp[2] + (dir < 0 ? Math.PI : 0));
      const w = small ? 7 : 10, h = small ? 9 : 13;
      c.beginPath(); c.moveTo(-w / 2, -h); c.lineTo(w / 2, 0); c.lineTo(-w / 2, h);
      c.strokeStyle = alpha(INK, 0.5 * a); c.lineWidth = small ? 6 : 8; c.stroke();
      c.strokeStyle = alpha(col, 0.95 * a); c.lineWidth = small ? 3.4 : 5; c.stroke();
      c.restore();
    }
    c.restore();
  }

  private lavaFlow(c: Ctx, p: PathRuntime, s: PathSectionDef, st: FxState, now: number): void {
    const lava = pal(this.def, "lava", "#FF6B35"), glut = pal(this.def, "glut", "#FFC93C");
    // Warnlampen blinken
    if (st.state === 1 || st.state === 2) {
      for (const d of [s.von, s.bis]) {
        p.sample(d, tmp);
        const px = tmp[0] * CELL - Math.sin(tmp[2]) * (PATH_W / 2 + 10), py = tmp[1] * CELL + Math.cos(tmp[2]) * (PATH_W / 2 + 10) - 24;
        if (Math.sin(now * 12) > 0 || st.state === 2) { glow(c, px, py, 26, "#FF4D4F", 0.7); ellipse(c, px, py, 6, 6); c.fillStyle = "#FF4D4F"; c.fill(); }
      }
    }
    if (st.state !== 2) return;
    // Lava strömt den Abschnitt entlang (füllt sich am Anfang, ebbt am Ende ab)
    const fill = Math.min(1, st.k * 6) - Math.max(0, (st.k - 0.85) / 0.15);
    const a = s.von, b = s.von + (s.bis - s.von) * Math.max(0.05, Math.min(1, fill + (st.k > 0.85 ? 1 : 0)) );
    const from = st.k > 0.85 ? s.von + (s.bis - s.von) * ((st.k - 0.85) / 0.15) : a;
    const pts = polyRange(p, from, Math.max(from + 0.1, b), 0.2);
    c.save();
    c.lineJoin = "round"; c.lineCap = "round";
    const trace = () => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * CELL, y * CELL + 2) : c.moveTo(x * CELL, y * CELL + 2))); };
    trace(); c.strokeStyle = alpha(lava, 0.4); c.lineWidth = PATH_W + 18; c.stroke();
    trace(); c.strokeStyle = lava; c.lineWidth = PATH_W - 8; c.stroke();
    c.setLineDash([12, 16]); c.lineDashOffset = -now * 40;
    trace(); c.strokeStyle = glut; c.lineWidth = PATH_W * 0.3; c.stroke();
    c.setLineDash([]);
    c.restore();
  }

  private flood(c: Ctx, p: PathRuntime, s: PathSectionDef, level: number, now: number): void {
    const wcol = pal(this.def, "wasser", "#3DA9FC");
    const pts = polyRange(p, s.von, s.bis, 0.25);
    c.save();
    c.lineJoin = "round"; c.lineCap = "round";
    c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * CELL, y * CELL + 1) : c.moveTo(x * CELL, y * CELL + 1)));
    c.strokeStyle = alpha(wcol, 0.72 * level); c.lineWidth = PATH_W + 6; c.stroke();
    c.restore();
    // Wellenkringel
    for (let d = s.von + 0.3; d < s.bis; d += 0.8) {
      p.sample(d, tmp);
      const q = (now * 0.8 + d * 0.37) % 1;
      c.strokeStyle = `rgba(255,255,255,${0.6 * level * (1 - q)})`; c.lineWidth = 2;
      ellipse(c, tmp[0] * CELL, tmp[1] * CELL + 2, 6 + q * 14, (6 + q * 14) * 0.45); c.stroke();
    }
  }

  private swirl(c: Ctx, x: number, y: number, col: string, now: number, dir: number): void {
    glow(c, x, y - 4, 46, col, 0.45);
    c.save(); c.translate(x, y); c.scale(1, 0.42);
    c.lineCap = "round";
    for (let k = 0; k < 3; k++) {
      const a0 = now * 3 * dir + (k * Math.PI * 2) / 3;
      c.beginPath(); c.arc(0, 0, 18 - k * 4, a0, a0 + 2.2);
      c.strokeStyle = k === 0 ? "#FFFFFF" : col; c.lineWidth = 4; c.stroke();
    }
    c.restore();
    // aufsteigende Funken
    for (let k = 0; k < 4; k++) {
      const q = (now * 0.8 + k / 4) % 1;
      ellipse(c, x + Math.sin(k * 2.3 + now) * 14, y - q * 40, 2.4 * (1 - q) + 0.5, 2.4 * (1 - q) + 0.5);
      c.fillStyle = alpha(col, 1 - q); c.fill();
    }
  }

  private rain(c: Ctx, now: number, k: number): void {
    c.fillStyle = `rgba(30,50,70,${0.16 * k})`; c.fillRect(0, 0, WORLD_W, WORLD_H);
    c.strokeStyle = `rgba(200,225,255,${0.55 * k})`; c.lineWidth = 2; c.lineCap = "round";
    c.beginPath();
    const n = Math.floor(this.drops.length * k);
    for (let i = 0; i < n; i++) {
      const d = this.drops[i];
      const y = (d.y + now * 900 * d.s) % (WORLD_H + 60) - 30, x = (d.x + now * 220 * d.s) % (WORLD_W + 60) - 30;
      c.moveTo(x, y); c.lineTo(x - 7, y - 26);
    }
    c.stroke();
    // Spritzer
    for (let i = 0; i < n / 4; i++) {
      const d = this.drops[i];
      const q = (now * 2 + d.s * 7) % 1;
      c.strokeStyle = `rgba(220,235,255,${0.5 * k * (1 - q)})`; c.lineWidth = 1.4;
      ellipse(c, (d.x * 1.3) % WORLD_W, (d.y * 1.7) % WORLD_H, 3 + q * 8, (3 + q * 8) * 0.4); c.stroke();
    }
  }

  private fog(c: Ctx, now: number, k: number, col: string): void {
    for (let i = 0; i < 18; i++) {
      const x = ((hash2(i, 41) * WORLD_W * 1.4 + now * (18 + hash2(i, 42) * 20)) % (WORLD_W + 500)) - 250;
      const y = hash2(i, 43) * WORLD_H;
      const r = 160 + hash2(i, 44) * 160;
      const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
      g.addColorStop(0, alpha(col, 0.42 * k)); g.addColorStop(1, alpha(col, 0));
      c.fillStyle = g; c.fillRect(x - r, y - r * 0.6, r * 2, r * 1.2);
    }
  }

  private snow(c: Ctx, now: number, k: number): void {
    c.fillStyle = `rgba(225,238,255,${0.26 * k})`; c.fillRect(0, 0, WORLD_W, WORLD_H);
    // Schneewand an den Rändern: die Sicht wird kürzer
    const g = c.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.3, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.62);
    g.addColorStop(0, "rgba(240,246,255,0)"); g.addColorStop(1, `rgba(240,246,255,${0.55 * k})`);
    c.fillStyle = g; c.fillRect(0, 0, WORLD_W, WORLD_H);
    // Windstreifen
    c.lineCap = "round";
    c.strokeStyle = `rgba(255,255,255,${0.55 * k})`; c.lineWidth = 2.5;
    c.beginPath();
    for (let i = 0; i < 40; i++) {
      const x = (hash2(i, 71) * WORLD_W + now * 700) % (WORLD_W + 200) - 100, y = (hash2(i, 72) * WORLD_H + now * 120) % WORLD_H;
      c.moveTo(x, y); c.lineTo(x - 50 - hash2(i, 73) * 40, y - 9);
    }
    c.stroke();
    // Flocken mit leichtem Schatten, damit sie auf Schnee sichtbar sind
    const n = Math.floor(this.drops.length * k);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        const d = this.drops[i];
        const y = (d.y + pass * 311 + now * 170 * d.s) % WORLD_H, x = (d.x + pass * 523 + now * 420 * d.s + Math.sin(now * 2 + i) * 20) % WORLD_W;
        const r = 2.2 + d.s * 1.8;
        ellipse(c, x + 1, y + 1.5, r, r); c.fillStyle = "rgba(70,100,150,0.35)"; c.fill();
        ellipse(c, x, y, r, r); c.fillStyle = "#FFFFFF"; c.fill();
      }
    }
  }

  private heat(c: Ctx, now: number, k: number): void {
    c.fillStyle = `rgba(255,140,40,${0.16 * k})`; c.fillRect(0, 0, WORLD_W, WORLD_H);
    const v = c.createRadialGradient(WORLD_W / 2, WORLD_H / 2, WORLD_H * 0.35, WORLD_W / 2, WORLD_H / 2, WORLD_W * 0.65);
    v.addColorStop(0, "rgba(255,110,30,0)"); v.addColorStop(1, `rgba(255,110,30,${0.32 * k})`);
    c.fillStyle = v; c.fillRect(0, 0, WORLD_W, WORLD_H);
    // Sonnenglut oben rechts
    const g = c.createRadialGradient(WORLD_W * 0.88, -40, 20, WORLD_W * 0.88, -40, 520);
    g.addColorStop(0, `rgba(255,245,190,${0.75 * k})`); g.addColorStop(1, "rgba(255,245,190,0)");
    c.fillStyle = g; c.fillRect(0, 0, WORLD_W, WORLD_H);
    // Flimmern: aufsteigende Wellenlinien
    c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const yy = ((hash2(i, 51) * WORLD_H - now * 45) % WORLD_H + WORLD_H) % WORLD_H;
      const x0 = hash2(i, 52) * WORLD_W * 0.8, len = 160 + hash2(i, 53) * 220;
      c.strokeStyle = `rgba(255,250,225,${0.32 * k * Math.sin((yy / WORLD_H) * Math.PI)})`;
      c.beginPath();
      for (let x = x0; x <= x0 + len; x += 12) c.lineTo(x, yy + Math.sin(x * 0.05 + now * 6 + i) * 5);
      c.stroke();
    }
  }

  private surf(c: Ctx, now: number, k: number): void {
    c.fillStyle = `rgba(30,50,85,${0.2 * k})`; c.fillRect(0, 0, WORLD_W, WORLD_H);
    // Brandung: Schaumbögen auf dem Wasser
    c.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const x = hash2(i, 61) * WORLD_W, y = hash2(i, 62) * WORLD_H;
      if (!this.rt.isWater(x / CELL, y / CELL)) continue;
      const q = (now * 0.7 + hash2(i, 63)) % 1;
      const w = 16 + hash2(i, 64) * 16;
      c.strokeStyle = `rgba(255,255,255,${0.95 * k * Math.sin(q * Math.PI)})`; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x - w, y + q * 10); c.quadraticCurveTo(x, y - 12 + q * 10, x + w, y + q * 10); c.stroke();
    }
    // Gischt an der Küste
    for (let i = 0; i < 70; i++) {
      const x = hash2(i, 66) * WORLD_W, y = hash2(i, 67) * WORLD_H;
      if (!this.rt.isWater(x / CELL, y / CELL) || this.rt.isWater(x / CELL - 0.6, y / CELL - 0.6) && this.rt.isWater(x / CELL + 0.6, y / CELL - 0.6)) continue;
      const q = (now * 1.1 + hash2(i, 68)) % 1;
      for (let m = 0; m < 3; m++) {
        ellipse(c, x + (m - 1) * 8, y - q * 26 - m * 3, 4 * (1 - q) + 1, 4 * (1 - q) + 1);
        c.fillStyle = `rgba(255,255,255,${0.85 * k * (1 - q)})`; c.fill();
      }
    }
  }
}

/** Besetzte Gondel: Bügel vom Seil (yCable) und Korb, in dem der Rostling (Füße bei yFeet) steht. back = hinter dem Rostling. */
export function gondolaBasket(c: Ctx, x: number, yCable: number, yFeet: number, size: number, def: MapDef, back: boolean): void {
  const w = Math.max(30, size * 2.1);
  if (back) {
    c.strokeStyle = INK; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x, yCable); c.lineTo(x - w * 0.4, yFeet - size * 0.6); c.moveTo(x, yCable); c.lineTo(x + w * 0.4, yFeet - size * 0.6); c.stroke();
    ellipse(c, x, yCable, 4.5, 4.5); inkFill(c, "#C9CFDB", 2);
    rrect(c, x - w / 2, yFeet - size * 0.6, w, size * 0.7, 6); c.fillStyle = shade(pal(def, "akzent", "#FFE08A"), -0.35); c.fill();
    return;
  }
  rrect(c, x - w / 2, yFeet - size * 0.25, w, size * 0.55, 6); inkFill(c, pal(def, "akzent", "#FFE08A"), 2.5);
  c.strokeStyle = alpha(INK, 0.4); c.lineWidth = 2;
  c.beginPath(); c.moveTo(x - w / 2 + 4, yFeet + size * 0.02); c.lineTo(x + w / 2 - 4, yFeet + size * 0.02); c.stroke();
}

function crane(c: Ctx, x: number, y: number, drop: number, active: boolean, now: number): void {
  // Der Gitterausleger kommt von oben ins Bild (auch über dem Spielfeld), der Magnet hängt am Seil
  const ex = x + 6, ey = 14, magY = y - 120 + drop * 60, ax = x - 250, ay = -900, w = 13;
  c.save(); c.lineCap = c.lineJoin = "round";
  const zieh = (p: [number, number][], f: string, b: number) => { c.beginPath(); p.forEach(([a, d], i) => (i ? c.lineTo(a, d) : c.moveTo(a, d))); c.strokeStyle = f; c.lineWidth = b; c.stroke(); };
  const n = 26, li: [number, number][] = [], re: [number, number][] = [], zz: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, X = ax + (ex - ax) * t, Y = ay + (ey - ay) * t, b = w * (1.5 - t * 0.6); li.push([X - b, Y + b * 0.28]); re.push([X + b, Y - b * 0.28]); zz.push(i % 2 ? li[i] : re[i]); }
  for (const [f, b] of [[INK, 6.4], ["#C8902A", 3.2]] as [string, number][]) zieh(zz, f, b);
  for (const p of [li, re]) { zieh(p, INK, 8.4); zieh(p, "#F2C14E", 5); zieh(p, "#FFE9A8", 1.4); }
  ellipse(c, ex, ey + 4, 12, 12); inkFill(c, "#6B7484", 3); ellipse(c, ex, ey + 4, 4.4, 4.4); inkFill(c, "#F2C14E", 2);
  for (const o of [-5, 5]) { zieh([[ex + o, ey + 12], [x + o * 0.8, magY - 24]], INK, 3.6); zieh([[ex + o, ey + 12], [x + o * 0.8, magY - 24]], "#9AA6B8", 1.6); }
  if (active) glow(c, x, magY, 78, "#4CC9F0", 0.45 + 0.15 * Math.sin(now * 12));
  // Haken, Gehäuse mit Wicklung und Warnstreifen, Polschuh
  rrect(c, x - 8, magY - 28, 16, 12, 4); inkFill(c, "#6B7484", 2.6);
  const g = c.createLinearGradient(x - 32, 0, x + 32, 0); g.addColorStop(0, "#8E2F26"); g.addColorStop(0.28, "#F07A5C"); g.addColorStop(0.6, "#D04A36"); g.addColorStop(1, "#7A241E");
  c.beginPath(); c.moveTo(x - 24, magY - 18); c.lineTo(x + 24, magY - 18); c.lineTo(x + 33, magY); c.ellipse(x, magY, 33, 12, 0, 0, Math.PI); c.closePath(); c.fillStyle = g; c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  ellipse(c, x, magY - 18, 24, 7); inkFill(c, "#E8735C", 2.4);
  for (let k = -3; k <= 3; k++) { const X = x + k * 8.6; zieh([[X, magY - 8 + (9 - k * k) * 0.8], [X + 4, magY - 1 + (9 - k * k) * 0.8]], "#F2C14E", 3.4); }
  c.beginPath(); c.ellipse(x, magY + 1, 33, 12, 0, 0.12, Math.PI - 0.12); c.strokeStyle = active ? "#9FF0FF" : "#C6CED9"; c.lineWidth = 4; c.stroke();
  if (active) for (let k = 0; k < 4; k++) { const a = now * 6 + k * 1.6, X = x + Math.cos(a) * 24; zieh([[X, magY + 13], [X + 6, magY + 22], [X - 3, magY + 29], [X + 4, magY + 40]], "rgba(190,246,255,0.9)", 2.2); }
  c.restore();
}

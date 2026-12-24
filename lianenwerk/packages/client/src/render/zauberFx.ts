// Effekte der Zauberer auf dem Spielfeld: Haftbomben, fliegende Tränke, Ranken, Tentakel, Gold und Schrumpfen,
// Gesang, Pfeil-Kombo, Flutwelle, Feuerwand und Dornen. Alles in Welt-Einheiten, Ursprung oben links.
import { EN_STRIDE, type Snapshot } from "@sim/snapshot";
import { klebebombe } from "../kunst/figuren/t16";
import { kolben } from "../kunst/figuren/t17";
import { dorn } from "../kunst/figuren/t22";
import { notenzeichen } from "../kunst/figuren/t23";
import type { Schuss } from "../kunst/figuren/schuesse";
import { schussbild } from "../kunst/schussbild";
import { CELL, WORLD_H, WORLD_W, ellipse, type Ctx } from "./art";

type Ort = readonly [number, number];
interface Klebt { turm: number; ziel: number; x: number; y: number; hoch: number; t0: number; dauer: number; stark: boolean }
interface Trank { von: Ort | null; turm: number; x: number; y: number; t0: number; dauer: number }
interface Ranke { ziel: number; x: number; y: number; hoch: number; t0: number; dauer: number; dreh: number }
interface Griff { turm: number; pts: number[]; t0: number; stufe: number }
interface Lied { x: number; y: number; r: number; t0: number }
interface Kombo { x: number; y: number; art: string; stufe: number; t0: number }

const bildVon = (key: string, r: number, k: number, svg: () => string): Schuss => ({ key, svg, r, k });
const BOMBE = bildVon("zfx-bombe", 78, 0.34, () => klebebombe(1)), BOMBE_GROSS = bildVon("zfx-bombe5", 78, 0.52, () => klebebombe(1, "#7A2230", "#FFD23C", "#E0393A"));
const FLASCHE = bildVon("zfx-trank", 72, 0.34, () => kolben("#FF7A1E", { schein: "#FF9B3C" }));
const NOTEN = ["#FF9BE8", "#8FE3FF", "#FFE27A"].map((f, i) => bildVon("zfx-note" + i, 34, 0.5, () => notenzeichen(f)));
const DORN = bildVon("zfx-dorn", 54, 0.26, () => dorn("#6B4A1E"));
const KOMBO: Record<string, [string, string]> = { wind: ["#CFFFF2", "#3FD0B4"], blitz: ["#FFF6B0", "#FFC531"], eis: ["#F2FCFF", "#5FC8F5"] };

function male(c: Ctx, s: Schuss, x: number, y: number, dreh = 0, k = 1): void {
  const b = schussbild(s);
  if (!b) return;
  const h = s.r * s.k * k;
  c.save(); c.translate(x, y); c.rotate(dreh); c.drawImage(b.cv, -h, -h, h * 2, h * 2); c.restore();
}
/** Dicker Strich mit Kontur, wie bei den Figuren. */
function strang(c: Ctx, breite: number, farbe: string, licht: string, weg: () => void): void {
  c.lineCap = c.lineJoin = "round";
  for (const [f, b] of [["#1B1030", breite + 5], [farbe, breite], [licht, breite * 0.3]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); weg(); c.stroke(); }
}

export class ZauberFx {
  private bomben: Klebt[] = [];
  private traenke: Trank[] = [];
  private ranken: Ranke[] = [];
  private griffe: Griff[] = [];
  private lieder: Lied[] = [];
  private kombos: Kombo[] = [];
  private wellen: { t0: number; dauer: number }[] = [];
  private gold = new Set<number>();
  /** Bewegungen verringern: keine rollende Welle über die ganze Karte, nur ein sanfter Streifen. */
  ruhig = false;

  onHaftbombe(turm: number, ziel: number, x: number, y: number, dauer: number, stark: boolean, now: number): void { this.bomben.push({ turm, ziel, x: x * CELL, y: y * CELL, hoch: 0, t0: now, dauer, stark }); }
  onTrank(turm: number, x: number, y: number, dauer: number, now: number): void { this.traenke.push({ von: null, turm, x: x * CELL, y: y * CELL, t0: now, dauer }); }
  onRanke(ziel: number, x: number, y: number, dauer: number, now: number): void { if (this.ranken.length < 40) this.ranken.push({ ziel, x: x * CELL, y: y * CELL, hoch: 18, t0: now, dauer, dreh: ziel % 2 ? 1 : -1 }); }
  onGold(id: number): void { this.gold.add(id); }
  onGriff(turm: number, pts: number[], stufe: number, now: number): void { this.griffe.push({ turm, pts: pts.map((v) => v * CELL), t0: now, stufe }); }
  onLied(x: number, y: number, r: number, now: number): void { this.lieder.push({ x: x * CELL, y: y * CELL, r: r * CELL, t0: now }); }
  onKombo(x: number, y: number, art: string, stufe: number, now: number): void { if (this.kombos.length < 24) this.kombos.push({ x: x * CELL, y: y * CELL, art, stufe, t0: now }); }
  onWelle(dauer: number, now: number): void { this.wellen.push({ t0: now, dauer }); }

  // ---------- Zonen ----------

  /** Feuerwand: ein Streifen lodernder Flammen quer über dem Weg. */
  feuerwand(c: Ctx, id: number, x: number, y: number, r: number, rest: number, now: number): void {
    const fade = Math.min(1, rest * 5), n = Math.max(4, Math.round(r / 9));
    c.save();
    c.globalAlpha = 0.5 * fade;
    const g = c.createRadialGradient(x, y, 0, x, y, r * 1.1);
    g.addColorStop(0, "#FFB43C"); g.addColorStop(0.6, "#FF5A1E"); g.addColorStop(1, "rgba(255,60,20,0)");
    c.fillStyle = g; ellipse(c, x, y, r * 1.1, r * 0.62); c.fill();
    c.globalAlpha = 0.94 * fade;
    for (let k = 0; k < n; k++) {
      const q = (k + 0.5) / n, fx = x + (q * 2 - 1) * r * 0.86, fy = y + Math.sin(k * 2.4 + id) * r * 0.2;
      const auf = (0.8 + 0.2 * Math.sin(now * 11 + k * 1.9 + id)) * (0.75 + 0.45 * Math.sin(q * Math.PI)), h = 25 * auf, b = 8.5, neig = Math.sin(now * 7 + k) * 3.5;
      for (const [f, s] of [["#A82A10", 1.18], ["#FF6A1E", 1], ["#FFC531", 0.66], ["#FFF6C8", 0.34]] as const) {
        c.fillStyle = f; c.beginPath(); c.moveTo(fx - b * s, fy);
        c.quadraticCurveTo(fx - b * s, fy - h * s * 0.55, fx + neig * s, fy - h * s); c.quadraticCurveTo(fx + b * s, fy - h * s * 0.55, fx + b * s, fy); c.quadraticCurveTo(fx, fy + 6 * s, fx - b * s, fy); c.fill();
      }
    }
    c.restore();
  }
  /** Dornen, die nach den Ranken liegen bleiben: je Rest ein Dorn weniger. */
  dornen(c: Ctx, id: number, x: number, y: number, rest: number): void {
    const n = Math.max(1, Math.round(rest * 6));
    c.fillStyle = "rgba(0,0,0,.16)"; ellipse(c, x, y + 4, 17, 8); c.fill();
    for (let k = 0; k < n; k++) { const a = id * 1.3 + k * 2.4, d = 4 + (k % 3) * 5; male(c, DORN, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, -Math.PI / 2 + Math.cos(a) * 0.8); }
  }

  // ---------- Über den Figuren ----------

  male(c: Ctx, snap: Snapshot | null, now: number, wo: (id: number) => readonly number[] | null, mund: (turm: number) => [number, number] | null): void {
    const lauf = <T extends { t0: number }>(liste: T[], dauer: (e: T) => number, f: (e: T, q: number, t: number) => void): void => {
      for (let i = liste.length - 1; i >= 0; i--) { const e = liste[i], t = now - e.t0, q = t / dauer(e); if (q >= 1 || q < 0) liste.splice(i, 1); else f(e, q, t); }
    };
    if (this.gold.size && snap) this.vergoldet(c, snap, now);
    lauf(this.lieder, () => 0.95, (l, q) => {
      for (let k = 0; k < 3; k++) {
        const p = q * 1.3 - k * 0.15;
        if (p <= 0 || p >= 1) continue;
        c.strokeStyle = [`rgba(255,155,232,${0.6 * (1 - p)})`, `rgba(143,227,255,${0.6 * (1 - p)})`, `rgba(255,226,122,${0.55 * (1 - p)})`][k]; c.lineWidth = 6;
        ellipse(c, l.x, l.y, l.r * p, l.r * p * 0.8); c.stroke();
      }
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + l.t0, d = 30 + q * Math.min(l.r, 190) * 0.8; c.globalAlpha = Math.min(1, (1 - q) * 2.4); male(c, NOTEN[k % 3], l.x + Math.cos(a) * d, l.y - 24 + Math.sin(a) * d * 0.7 - Math.sin(q * 9 + k) * 6, Math.sin(now * 6 + k) * 0.3); }
      c.globalAlpha = 1;
    });
    lauf(this.ranken, (r) => r.dauer, (r, q) => {
      const p = wo(r.ziel); if (p) { r.x = p[0]; r.y = p[1]; r.hoch = p[2] ?? 18; }
      const auf = Math.min(1, q * 3.2), eng = q > 0.72 ? 1 - ((q - 0.72) / 0.28) * 0.34 : 1, h = Math.max(22, r.hoch * 1.35);
      // Zwei Ranken wachsen aus dem Boden und wickeln sich spiralig um den Ballon
      for (const s of [1, -1]) strang(c, 6, s > 0 ? "#5B8A2A" : "#46701F", "#A9D45A", () => {
        for (let i = 0; i <= 18 * auf; i++) { const u = i / 18, a = u * 7.4 * r.dreh * s + (s > 0 ? 0 : Math.PI), b = (24 - u * 7) * eng; const x = r.x + Math.cos(a) * b, y = r.y + 6 - u * h + Math.sin(a) * b * 0.32; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
      });
      c.fillStyle = "#7FC23A"; c.strokeStyle = "#1B1030"; c.lineWidth = 2;
      for (let k = 0; k < 3 * auf; k++) { const a = k * 2.3 + 0.5; c.beginPath(); c.ellipse(r.x + Math.cos(a) * 24 * eng, r.y - k * h * 0.28, 8, 4.4, a, 0, 7); c.fill(); c.stroke(); }
    });
    lauf(this.griffe, () => 0.36, (g, q, t) => {
      const m = mund(g.turm); if (!m) return;
      const aus = q < 0.4 ? q / 0.4 : 1 - ((q - 0.4) / 0.6) ** 2, x0 = m[0], y0 = m[1] + 26;
      for (let i = 0; i < g.pts.length; i += 2) {
        const dx = (g.pts[i] - x0) * aus, dy = (g.pts[i + 1] - 12 - y0) * aus, l = Math.hypot(dx, dy) || 1, s = i % 4 ? 1 : -1, b = l * 0.24 * s * (1.2 - q), nx = -dy / l, ny = dx / l;
        const x1 = x0 + dx, y1 = y0 + dy, w = 10 + g.stufe * 1.6;
        strang(c, w, g.stufe >= 5 ? "#7A2FA8" : "#9A4BD0", g.stufe >= 5 ? "#D58BFF" : "#E2B0FF", () => { c.moveTo(x0, y0); c.bezierCurveTo(x0 + dx * 0.3 + nx * b, y0 + dy * 0.3 + ny * b, x0 + dx * 0.7 - nx * b, y0 + dy * 0.7 - ny * b, x1, y1); });
        // Saugnäpfe und die eingerollte Spitze
        c.fillStyle = "#F6D8FF"; for (let k = 1; k < 5; k++) { const u = k / 5; c.beginPath(); c.arc(x0 + dx * u + nx * b * Math.sin(u * 6.28) * 0.5, y0 + dy * u + ny * b * Math.sin(u * 6.28) * 0.5, w * 0.17, 0, 7); c.fill(); }
        strang(c, w * 0.62, "#9A4BD0", "#E2B0FF", () => c.arc(x1, y1, w * 0.9, Math.atan2(dy, dx) - 0.4, Math.atan2(dy, dx) - 0.4 + s * (3.6 + t)));
      }
    });
    lauf(this.traenke, (k) => k.dauer, (k, q) => {
      k.von ??= mund(k.turm); if (!k.von) return;
      male(c, FLASCHE, k.von[0] + (k.x - k.von[0]) * q, k.von[1] + (k.y - 26 - k.von[1]) * q - Math.sin(q * Math.PI) * 46, q * 11);
    });
    lauf(this.bomben, (b) => b.dauer, (b, q, t) => {
      const p = wo(b.ziel); if (p) { b.x = p[0]; b.y = p[1]; b.hoch = p[2] ?? 0; }
      const zx = b.x + 8, zy = b.y - b.hoch * 0.5, m = t < 0.24 ? mund(b.turm) : null, s = b.stark ? BOMBE_GROSS : BOMBE;
      if (m) { const u = t / 0.24; male(c, s, m[0] + (zx - m[0]) * u, m[1] + (zy - m[1]) * u - Math.sin(u * Math.PI) * 34, u * 9, 0.8); return; }
      const takt = 6 + q * 22, an = Math.sin(t * takt) > 0, k = 1 + (q > 0.8 ? (q - 0.8) * 1.4 : 0) + (an ? 0.05 : 0);
      male(c, s, zx, zy, 0.12, k);
      if (an) { const h = (b.stark ? 60 : 42) * k, g = c.createRadialGradient(zx, zy, 0, zx, zy, h); g.addColorStop(0, "rgba(255,90,60,.75)"); g.addColorStop(1, "rgba(255,60,40,0)"); c.fillStyle = g; c.beginPath(); c.arc(zx, zy, h, 0, 7); c.fill(); }
    });
    lauf(this.kombos, (k) => (k.stufe >= 3 ? 0.55 : 0.38), (k, q) => {
      const [hell, satt] = KOMBO[k.art] ?? KOMBO.wind, r = (k.stufe >= 3 ? 62 : k.stufe === 2 ? 40 : 26) * (0.4 + 0.6 * (1 - (1 - q) ** 3)), y = k.y - 14;
      c.save(); c.globalAlpha = 1 - q * q; c.lineCap = "round";
      if (k.art === "wind") for (let i = 0; i < k.stufe + 1; i++) { const a = now * 9 + (i / (k.stufe + 1)) * Math.PI * 2; for (const [f, b] of [[satt, 7], [hell, 3.4]] as const) { c.strokeStyle = f; c.lineWidth = b; c.beginPath(); c.arc(k.x, y, r * (0.7 + (i % 2) * 0.3), a, a + 1.5); c.stroke(); } }
      else {
        // Zacken- oder Eisstern: 4, 6 oder 8 Strahlen je Kombo-Stufe
        const n = 2 + k.stufe * 2, innen = k.art === "blitz" ? 0.42 : 0.3;
        c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI + k.t0 * 3, d = r * (i % 2 ? innen : 1); c.lineTo(k.x + Math.cos(a) * d, y + Math.sin(a) * d); } c.closePath();
        c.fillStyle = hell; c.strokeStyle = satt; c.lineWidth = 5; c.lineJoin = "round"; c.stroke(); c.fill();
      }
      c.restore();
    });
    lauf(this.wellen, (w) => w.dauer, (_w, q) => this.welle(c, q, now));
  }

  /** Vergoldete Ballons glänzen, bis sie platzen. */
  private vergoldet(c: Ctx, snap: Snapshot, now: number): void {
    const da = new Set<number>();
    for (let i = 0; i < snap.enN; i++) {
      const o = i * EN_STRIDE, id = snap.en[o];
      if (!this.gold.has(id)) continue;
      da.add(id);
      const x = snap.en[o + 2] * CELL, y = snap.en[o + 3] * CELL - 17, q = (now * 0.9 + id * 0.37) % 1;
      const g = c.createRadialGradient(x - 4, y - 5, 2, x, y, 21);
      g.addColorStop(0, "rgba(255,250,200,.95)"); g.addColorStop(0.45, "rgba(255,205,60,.85)"); g.addColorStop(0.8, "rgba(240,160,20,.6)"); g.addColorStop(1, "rgba(240,160,20,0)");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 21, 0, 7); c.fill();
      if (q < 0.4) { const s = Math.sin((q / 0.4) * Math.PI) * 9; c.fillStyle = "#FFFFFF"; c.beginPath(); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, d = k % 2 ? s * 0.28 : s; c.lineTo(x + 8 + Math.cos(a) * d, y - 9 + Math.sin(a) * d); } c.fill(); }
    }
    this.gold = da;
  }

  /** Flutwelle: Kamm mit Schaumkrone, der von links nach rechts über die Karte rollt. */
  private welle(c: Ctx, q: number, now: number): void {
    const x = -160 + q * (WORLD_W + 420), auf = Math.min(1, q * 8) * Math.min(1, (1 - q) * 8);
    c.save();
    if (this.ruhig) { c.fillStyle = `rgba(95,200,245,${0.35 * auf})`; c.fillRect(x - 200, 0, 200, WORLD_H); c.restore(); return; }
    const kante = (dx: number, tief: number) => { c.beginPath(); c.moveTo(x + dx, -30); for (let y = -30; y <= WORLD_H + 30; y += 30) c.lineTo(x + dx + Math.sin(y * 0.021 + now * 5) * 16 + Math.sin(y * 0.05 - now * 8) * 7, y); c.lineTo(x + dx - tief, WORLD_H + 30); c.lineTo(x + dx - tief, -30); c.closePath(); };
    const lauf = c.createLinearGradient(x - 340, 0, x, 0);
    lauf.addColorStop(0, "rgba(63,140,235,0)"); lauf.addColorStop(0.55, `rgba(63,150,240,${0.5 * auf})`); lauf.addColorStop(1, `rgba(38,110,214,${0.86 * auf})`);
    kante(0, 340); c.fillStyle = lauf; c.fill();
    c.globalAlpha = auf;
    // Heller Kamm: eine Bahn, die auf beiden Seiten mitschwingt
    c.lineJoin = "round"; c.beginPath(); for (let y = -30; y <= WORLD_H + 30; y += 30) c.lineTo(x - 48 + Math.sin(y * 0.021 + now * 5) * 16 + Math.sin(y * 0.05 - now * 8) * 9, y);
    c.strokeStyle = "rgba(120,214,255,.7)"; c.lineWidth = 34; c.stroke();
    c.beginPath(); for (let y = -30; y <= WORLD_H + 30; y += 30) c.lineTo(x - 112 + Math.sin(y * 0.018 + now * 4) * 18, y);
    c.strokeStyle = "rgba(150,226,255,.35)"; c.lineWidth = 18; c.stroke();
    c.fillStyle = "#FFFFFF"; c.strokeStyle = "#8FD0F5"; c.lineWidth = 3;
    for (let y = -10; y < WORLD_H + 30; y += 26) { const px = x + Math.sin(y * 0.021 + now * 5) * 16 + Math.sin(y * 0.05 - now * 8) * 7, r = 15 + Math.sin(y * 1.7) * 5; c.beginPath(); c.arc(px, y, r, 0, 7); c.stroke(); c.fill(); }
    c.fillStyle = "rgba(255,255,255,.9)";
    for (let k = 0; k < 26; k++) { const v = (now * 1.6 + k * 0.137) % 1; c.beginPath(); c.arc(x + 20 + v * 60, ((k * 97) % WORLD_H) - Math.sin(v * Math.PI) * 26, 5 * (1 - v) + 1, 0, 7); c.fill(); }
    c.restore();
  }
}

/** Turm unter Trank: warmer Schein am Boden und aufsteigende Blasen. */
export function trankschein(c: Ctx, R: number, now: number, seed: number): void {
  const p = 0.5 + 0.12 * Math.sin(now * 6 + seed), g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.7);
  g.addColorStop(0, `rgba(255,150,50,${p})`); g.addColorStop(1, "rgba(255,90,30,0)");
  c.save(); c.scale(1, 0.6); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 1.7, 0, 7); c.fill(); c.restore();
  c.fillStyle = "#FFC27A"; c.strokeStyle = "#C2451A"; c.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) { const q = (now * 0.9 + i * 0.27 + seed) % 1; c.beginPath(); c.arc(Math.sin(i * 2.7 + seed) * R * 1.05, R * 0.2 - q * R * 2, (1 - q) * 4 + 1.4, 0, 7); c.fill(); c.stroke(); }
}

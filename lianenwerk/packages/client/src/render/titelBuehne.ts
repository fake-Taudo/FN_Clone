// Bühne des Titelbilds in 2,5D: Kulisse, Affen, Schriftzug und Ballons sind je EIN fertig gemaltes Bild und stehen unterschiedlich
// weit weg in einem Raum (CSS 3D). Bewegt wird nur dieser Raum, als Ganzes und allein von der Grafikkarte: Die Kamera pendelt
// langsam, folgt Maus oder Neigung, und durch die Tiefe verschiebt sich alles gegeneinander. Kein Bild wird je neu gerechnet.
import type { Content } from "@sim/content";
import { audio } from "../audio";
import { LICHT, grossfigur, maleFigur, stelle } from "../kunst/feldfigur";
import { KULISSEN, type Kulisse } from "../kunst/titel/himmel";
import { PROPELLER, SCHIFF, titelSchiff } from "../kunst/titel/schiff";
import type { Lage, Platz } from "../screens/titelLage";
import { h, neuStarten } from "../ui/dom";
import { titelBallon } from "./titelBallon";
import { LOGO, malRad, malSchriftzug } from "./titelLogo";

/** Gemaltes Bild: Maße und Ankerpunkt in eigenen Einheiten; `fest` = sichtbarer Körper ohne Lichtschein (relativ zum Anker). */
interface Bild { cv: HTMLCanvasElement; b: number; h: number; ax: number; ay: number; fest?: [number, number, number, number]; farbe?: string }
/** Ein Stück der Bühne: Ort des Ankers und Bildpunkte je Einheit, wie es von vorn zu sehen ist, dazu die Tiefe. */
interface Stueck { key: string; art: "kulisse" | "figur" | "ballon" | "logo"; name: string; x: number; y: number; masz: number; z: number; cls: string; fein: (px: number) => number; male: (fein: number) => Promise<Bild | null> }
interface Teil { s: Stueck; bild: Bild | null; fein: number; weg: boolean }

const klemm = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
/** Abstand des Auges in Einheiten (ein Achthundertstel der kurzen Bildschirmseite). Kleiner = stärkere Tiefe. */
const AUGE = 1150;
/** Größter Winkel in Grad, um den Maus, Finger oder Neigung die Szene kippen. */
const KIPP = 4;
const FERN = ["rot", "gelb", "blau", "pink"];

const flaeche = (b: number, h: number) => { const cv = document.createElement("canvas"); cv.width = Math.max(1, Math.ceil(b)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
/** Malt eine SVG-Zeichnung einmal auf ein Canvas: Safari rechnet SVG-Bilder sonst beim Bewegen neu. */
async function gemalt(svg: string, b: number, h: number, fein: number): Promise<HTMLCanvasElement> {
  const cv = flaeche(b * fein, h * fein), im = new Image();
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.replace("<svg ", `<svg width="${cv.width}" height="${cv.height}" `));
  await im.decode(); cv.getContext("2d")!.drawImage(im, 0, 0, cv.width, cv.height);
  return cv;
}

/** Ein Affe als ein Bild: von der Sonne in der Mitte beleuchtet, hinten im Dunst, mit Schatten auf allem, was hinter ihm steht. */
async function figurbild(p: Platz, fein: number, nr: number): Promise<Bild> {
  const f = await grossfigur(p.id, p.st, fein); stelle(f, { t: nr * 2.39, alter: 9, ziel: -10, takt: 0.8, nr: 0, wach: 1, ruhig: false, aktiv: 0, tauch: 0 });
  const r = p.links ? -1 : 1, rahmen = (licht: boolean): [number, number, number, number] => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    f.ebenen.forEach((e, i) => { if (!e || !f.deck[i] || (!licht && LICHT.has(f.figur.teile[i].id))) return; const m = f.mat, o = i * 6; for (const [ex, ey] of [[e.x, e.y], [e.x + e.b, e.y], [e.x, e.y + e.h], [e.x + e.b, e.y + e.h]]) { const x = (m[o] * ex + m[o + 2] * ey + m[o + 4] - 150) * r, y = m[o + 1] * ex + m[o + 3] * ey + m[o + 5] - 120; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
    return [x0, y0, x1, y1];
  };
  const [x0, y0, x1, y1] = rahmen(true), fest = rahmen(false), rand = 34, b = x1 - x0 + rand * 2, hoch = y1 - y0 + rand * 2, ax = rand - x0, ay = rand - y0;
  const roh = flaeche(b * fein, hoch * fein), q = roh.getContext("2d")!;
  // Anker ist die Gesichtsmitte (150 / 120), maleFigur rechnet vom Fußpunkt (155 / 326)
  q.setTransform(fein * r, 0, 0, fein, ax * fein, ay * fein); q.translate(5, 206); maleFigur(q, f, 1, false);
  for (const e of f.ebenen) if (e) e.bild.width = e.bild.height = 0;
  q.setTransform(fein, 0, 0, fein, 0, 0); q.globalCompositeOperation = "source-atop";
  const innen = p.x === 0 ? 0 : p.x < 0 ? 1 : -1, licht = q.createLinearGradient(ax + innen * 130, ay - 90, ax - innen * 120, ay + 190);
  licht.addColorStop(0, "rgba(255,248,205,.26)"); licht.addColorStop(0.4, "rgba(255,248,205,0)"); licht.addColorStop(0.62, "rgba(28,20,70,0)"); licht.addColorStop(1, "rgba(28,20,70,.34)"); q.fillStyle = licht; q.fillRect(0, 0, b, hoch);
  const dunst = klemm((0.9 - p.m) * 0.62, 0, 0.24); if (dunst) { q.fillStyle = `rgba(178,232,250,${dunst})`; q.fillRect(0, 0, b, hoch); }
  const cv = flaeche(b * fein, hoch * fein), c = cv.getContext("2d")!;
  // Wer auf der Wiese steht, wirft einen weichen Schatten
  if (p.vorn || (p.y > -260 && !p.schwebt && p.m < 0.8)) { c.save(); c.scale(fein, fein); c.translate(ax, ay + 203); c.scale(1, 0.17); const g = c.createRadialGradient(0, 0, 10, 0, 0, 120); g.addColorStop(0, "rgba(10,50,16,.6)"); g.addColorStop(1, "rgba(10,50,16,0)"); c.fillStyle = g; c.fillRect(-130, -130, 260, 260); c.restore(); }
  c.shadowColor = "rgba(18,24,60,.5)"; c.shadowBlur = 20 * fein; c.shadowOffsetX = -innen * 5 * fein; c.shadowOffsetY = 10 * fein; c.drawImage(roh, 0, 0); roh.width = roh.height = 0;
  return { cv, b, h: hoch, ax, ay, fest };
}
/** Luftschiff mit stehenden Propellern als heller Scheibe. */
async function schiffbild(fein: number): Promise<Bild> {
  const cv = await gemalt(titelSchiff(), SCHIFF.b, SCHIFF.h, fein), c = cv.getContext("2d")!; c.scale(fein, fein);
  for (const [x, y, r] of PROPELLER) { const g = c.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(0.7, "rgba(240,246,250,.34)"); g.addColorStop(1, "rgba(240,246,250,.5)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.beginPath(); c.arc(x, y, r * 0.2, 0, 7); c.fillStyle = "#FFC531"; c.fill(); c.lineWidth = 6; c.strokeStyle = "#3A0A0C"; c.stroke(); }
  return { cv, b: SCHIFF.b, h: SCHIFF.h, ax: SCHIFF.b / 2, ay: 0 };
}

export class TitelBuehne {
  /** Raum mit Auge (perspective) › Fahrt (Auftritt) › Zeiger (kippt mit Maus und Neigung) › Pendel (kippt von selbst) › Bilder. */
  readonly el = h("div", { class: "sb-raum", attrs: { "aria-hidden": "true" } });
  private zeigerEl = h("div", { class: "sb-kipp" });
  private pendel = h("div", { class: "sb-pendel" });
  private lage: Lage | null = null;
  private dpr = 1;
  private teile = new Map<string, Teil>();
  private lauf = 0;
  private sichtbar = false;
  private zu_ = false;
  private misst = false;

  constructor(private content: Content, private ruhig: boolean, private folgt: boolean) {
    this.zeigerEl.append(this.pendel); this.el.append(h("div", { class: "sb-fahrt" }, this.zeigerEl));
  }

  // ---------- Aufbau ----------

  /** Neue Bildschirmgröße: alles rückt sofort an seinen Platz, unscharf Gewordenes wird nachgemalt. */
  setze(lage: Lage, dpr: number): void {
    this.lage = lage; this.dpr = dpr;
    this.el.style.setProperty("--einheit", Math.min(lage.b, lage.h) / 800 + "px"); this.el.style.perspective = (AUGE * Math.min(lage.b, lage.h)) / 800 + "px";
    const neu = new Map<string, Teil>();
    for (const s of this.stuecke(lage)) { const alt = this.teile.get(s.key), t: Teil = alt ?? { s, bild: null, fein: 0, weg: false }; t.s = s; neu.set(s.key, t); }
    for (const [k, t] of this.teile) if (!neu.has(k)) this.frei(t);
    this.teile = neu; let i = 0;
    for (const t of neu.values()) { t.s.z += i++ * 0.02; if (t.bild) { this.pendel.append(t.bild.cv); this.stelleAuf(t); } }
    if (this.sichtbar) void this.maleAlle();
  }
  /** Malt den `i`-ten von `n` Teilen (für die Ladeschritte). */
  async vorab(i: number, n: number): Promise<void> {
    const alle = [...this.teile.values()], je = Math.ceil(alle.length / n);
    for (const t of alle.slice(i * je, (i + 1) * je)) await this.male(t);
  }
  private async maleAlle(): Promise<void> { const nr = ++this.lauf; for (const t of [...this.teile.values()]) { if (nr !== this.lauf) return; await this.male(t); } }
  private async male(t: Teil): Promise<void> {
    const fein = t.s.fein(t.s.masz * this.dpr);
    if (this.zu_ || (t.bild && fein <= t.fein * 1.15)) return;
    t.fein = fein; let b: Bild | null = null;
    try { b = await t.s.male(fein); } catch { /* ein fehlendes Bild hält das Titelbild nicht auf */ }
    if (!b || this.zu_ || this.teile.get(t.s.key) !== t) { if (b) b.cv.width = b.cv.height = 0; return; }
    const alt = t.bild; t.bild = b;
    if (alt) { alt.cv.replaceWith(b.cv); alt.cv.width = alt.cv.height = 0; }
    else { const liste = [...this.teile.values()], danach = liste.slice(liste.indexOf(t) + 1).find((x) => x.bild); this.pendel.insertBefore(b.cv, danach?.bild?.cv ?? null); }
    this.stelleAuf(t);
  }
  private frei(t: Teil): void { if (t.bild) { t.bild.cv.remove(); t.bild.cv.width = t.bild.cv.height = 0; t.bild = null; } }

  /** Alles, was auf der Bühne steht, von hinten nach vorn. Tiefen in Einheiten zu einem Achthundertstel der kurzen Seite. */
  private stuecke(l: Lage): Stueck[] {
    const aus: Stueck[] = [], vmin = Math.min(l.b, l.h), hoch = l.form === "hoch", bx = l.b / 2;
    const voll = (px: number) => px;
    const kulisse = (name: keyof typeof KULISSEN, x: number, y: number, masz: number, z: number, ax: number, ay: number, schaerfe: number, cls = "") => { const k: Kulisse = KULISSEN[name]; aus.push({ key: name, art: "kulisse", name, x, y, masz, z, cls, fein: (px) => Math.min(px * schaerfe, 1.6), male: async (f) => ({ cv: await gemalt(k.svg(), k.b, k.h, f), b: k.b, h: k.h, ax: k.b * ax, ay: k.h * ay }) }); };
    // Hinten reicht halbe Schärfe: Das wirkt wie eine Linse und spart Grafikspeicher. Überall ragt die Kulisse über den Rand, damit beim Kippen nichts fehlt
    kulisse("himmel", bx, l.h * 0.5, Math.max((l.b * 1.24) / 1600, (l.h * 1.24) / 1000), -900, 0.5, 0.5, 0.55);
    const boden = l.oy - (hoch ? 40 : 74) * l.e, ferne = Math.max((l.b * 1.22) / 1800, (vmin * (hoch ? 1.9 : 0.9)) / 1800);
    kulisse("ferne", bx, boden + 150 * ferne, ferne, -640, 0.5, 1, 0.7);
    // Das Luftschiff nur, wo es ganz zu sehen ist
    const sy = l.oy + l.schiff[1] * l.e, sm = (l.schiff[2] * l.e) / SCHIFF.b; if (sy > -SCHIFF.h * sm * 0.28) aus.push({ key: "schiff", art: "kulisse", name: "schiff", x: l.ox + l.schiff[0] * l.e, y: sy, masz: sm, z: -520, cls: "sb-schwebt langsam", fein: voll, male: schiffbild });
    // Kleine Ballons in der Ferne
    FERN.forEach((id, i) => { const s = i % 2 ? 1 : -1, b = vmin * (0.052 + (i % 3) * 0.008), x = bx + s * (l.b * (hoch ? 0.3 : 0.2) + i * vmin * 0.07), y = l.h * (0.1 + ((i * 7) % 5) * 0.045); aus.push({ key: "fern" + i, art: "ballon", name: "fern", x, y, masz: b, z: -460 + i * 30, cls: "sb-schwebt langsam", fein: voll, male: async (f) => this.ballon(id, f, 0, 0) }); });
    // Der Fuß der Bäume steckt hinter der Wiese, die Kronen ragen oben hinaus; auf schmalen Bildschirmen rücken sie nach außen
    const fuss = boden + l.h * 0.1, wald = (fuss + l.h * 0.1) / 1000, raus = Math.max(l.b * 0.04, 620 * wald - l.b * (hoch ? 0.4 : 0.34));
    kulisse("wald0", -raus, fuss, wald, -360, 0, 1, 0.75); kulisse("wald1", l.b + raus, fuss, wald, -360, 1, 1, 0.75);
    const wm = Math.max((l.b * 1.16) / 1800, ((l.h - boden) * 1.16) / 520); kulisse("wiese", bx, boden, wm, -340, 0.5, 0.03, 0.9);
    // Figuren: wer vor dem Schriftzug steht, kommt nach ihm
    const figur = (p: Platz, i: number) => aus.push({ key: p.id + p.st.A + p.st.B + p.st.C, art: "figur", name: p.id, x: l.ox + p.x * l.e, y: l.oy + p.y * l.e, masz: p.m * l.e, z: p.z, cls: p.schwebt ? "sb-schwebt" : p.m > 0.9 ? "sb-atmet" : "", fein: (px) => klemm(px * 1.04, 0.4, 1.9), male: (f) => figurbild(p, f, i) });
    l.figuren.forEach((p, i) => { if (!p.vorn) figur(p, i); });
    const [lx, ly, lb] = l.logo, lk = (lb * l.e) / LOGO.b, x = l.ox + lx * l.e, y = l.oy + ly * l.e, logo = (name: string, z: number, cls: string, dx: number, dy: number, male: Stueck["male"]) => aus.push({ key: name, art: "logo", name, x: x + dx * lk, y: y + dy * lk, masz: lk, z, cls, fein: voll, male });
    logo("rad", -8, "sb-rad", LOGO.rad[0] - LOGO.b / 2, LOGO.rad[1] - LOGO.h, async (f) => { const cv = document.createElement("canvas"); malRad(cv, f); const m = cv.width / f; return { cv, b: m, h: m, ax: m / 2, ay: m / 2 }; });
    logo("schriftzug", 0, "", 0, 0, async (f) => { const cv = document.createElement("canvas"); malSchriftzug(cv, f); return { cv, b: LOGO.b, h: LOGO.h, ax: LOGO.b / 2, ay: LOGO.h }; });
    l.figuren.forEach((p, i) => { if (p.vorn) figur(p, i); });
    // Vordere Ballons: je unschärfer, desto näher an der Linse
    l.ballons.map((b, i) => ({ b, i })).sort((p, q) => p.b.z - q.b.z).forEach(({ b, i }) => aus.push({ key: `ballon${l.form}${l.ballons.length}-${i}`, art: "ballon", name: "ballon", x: b.x, y: b.y, masz: b.b, z: b.z, cls: i % 3 ? "sb-ballon" : "sb-ballon sb-wiegt", fein: (px) => px * (b.weich > 2 ? 0.7 : 1), male: async (f) => this.ballon(b.art, f, b.weich, b.mods) }));
    const rk = Math.min(l.h * 0.46, l.b * (hoch ? 0.34 : 0.23)) / 560; kulisse("ranken0", -l.b * 0.02, -l.h * 0.03, rk, 330, 0, 0, 0.5); kulisse("ranken1", l.b * 1.02, -l.h * 0.03, rk, 330, 1, 0, 0.5);
    return aus;
  }
  private ballon(id: string, fein: number, weich: number, mods: number): Bild | null { const b = titelBallon(this.content, id, fein, weich, mods); return b && { cv: b.cv, b: b.w, h: b.h, ax: b.mx, ay: b.my, farbe: b.farbe }; }

  /** Stellt ein Bild so in den Raum, dass es von vorn genau am gedachten Platz in der gedachten Größe erscheint. */
  private stelleAuf(t: Teil): void {
    const l = this.lage!, { s, bild: b } = t, st = b!.cv.style, k = (AUGE - s.z) / AUGE, mx = l.b / 2, my = l.h / 2, x = mx + (s.x - mx) * k, y = my + (s.y - my) * k, m = s.masz;
    b!.cv.className = ("sb-bild " + s.cls).trim(); st.width = b!.b * m + "px"; st.height = b!.h * m + "px"; st.left = x - b!.ax * m + "px"; st.top = y - b!.ay * m + "px";
    // Affen atmen vom Fuß aus, alles andere dreht sich um seinen Anker
    st.transformOrigin = `${b!.ax * m}px ${b!.ay * m}px`; st.transform = `translateZ(${((s.z * Math.min(l.b, l.h)) / 800).toFixed(2)}px) scale(${k.toFixed(4)})`; st.animationDelay = `${(Math.abs(t.s.x * 7 + t.s.y * 3) % 30) / 10}s`;
  }

  // ---------- Bewegung ----------

  /** Das Bild steht: Die Kamera fährt zurück, danach pendelt sie ruhig weiter. */
  zeige(): void { this.sichtbar = true; void this.maleAlle(); if (!this.ruhig) this.waechter(); }
  /** START gedrückt: Die Kamera fliegt ins Bild hinein (styles/start.css). */
  zu(): void { this.zu_ = true; }
  /** Zeigerlage oder Neigung, je −1 … 1. */
  zeiger(x: number, y: number): void { if (this.ruhig || !this.folgt || this.zu_) return; this.zeigerEl.style.transform = `rotateX(${(-klemm(y, -1, 1) * KIPP * 0.5).toFixed(2)}deg) rotateY(${(klemm(x, -1, 1) * KIPP).toFixed(2)}deg)`; }
  /** Misst die erste Zeit mit. Kommt ein Gerät trotz allem nicht mit (unter 22 Bildern je Sekunde; der Stromsparmodus des iPhones zeigt 30), bewegt sich nur noch der Raum, danach gar nichts mehr. */
  private waechter(): void {
    let n = 0, ab = 0, stufe = 0; this.misst = true;
    const bild = (t: number): void => {
      if (this.zu_ || !this.el.isConnected) return;
      this.misst = false;
      if (!ab) ab = t; n++;
      if (t - ab > 1600) { const je = (t - ab) / n; if (je < 45) return; if (!document.hidden) this.el.classList.add(["sparsam", "steht"][stufe++]); if (stufe > 1) return; n = 0; ab = t; }
      this.misst = true; requestAnimationFrame(bild);
    };
    setTimeout(() => requestAnimationFrame(bild), 2200);
  }
  dispose(): void { this.zu_ = true; for (const t of this.teile.values()) this.frei(t); this.teile.clear(); }

  // ---------- Antippen ----------

  /** Ballons platzen, Affen hüpfen. Ergebnis: ob etwas getroffen wurde. */
  tippe(x: number, y: number): boolean {
    if (!this.sichtbar || this.zu_ || this.ruhig) return false;
    const grund = this.el.getBoundingClientRect(), vorn = [...this.teile.values()].filter((t) => t.bild && !t.weg).reverse();
    for (const t of vorn) {
      if (t.s.art !== "ballon" && t.s.art !== "figur") continue;
      const r = t.bild!.cv.getBoundingClientRect(), k = r.width / t.bild!.b, mx = r.left - grund.left + t.bild!.ax * k, my = r.top - grund.top + t.bild!.ay * k;
      if (t.s.art === "ballon") { const g = Math.max(k, t.s.name === "fern" ? 60 : 0); if (((x - mx) / (g * 0.5)) ** 2 + ((y - my) / (g * 0.58)) ** 2 <= 1) { this.platze(t, mx, my, k); return true; } }
      else if (Math.hypot(x - mx, y - my) < 96 * k) { neuStarten(t.bild!.cv, "sb-hopp"); return true; }
    }
    return false;
  }
  private platze(t: Teil, x: number, y: number, b: number): void {
    const cv = t.bild!.cv, farbe = t.bild!.farbe ?? "#E3202B", n = b > 90 ? 12 : 8; t.weg = true; cv.classList.add("weg");
    audio.play(`platzen_${1 + Math.floor(Math.random() * 3)}`, { param: b > 90 ? 1 : 4 });
    const knall = h("div", { class: "sb-knall" }, h("i", { class: "sb-stern" }), ...Array.from({ length: n }, (_, i) => { const w = (i / n) * 6.283 + Math.random() * 0.5, v = 0.9 + Math.random() * 0.8, f = h("i", { class: "sb-fetzen" }); f.style.cssText = `--x:${(Math.cos(w) * v).toFixed(2)}em;--y:${(Math.sin(w) * v).toFixed(2)}em;--r:${Math.round(Math.random() * 500 - 250)}deg;background:${farbe}`; return f; }));
    knall.style.cssText = `left:${x}px;top:${y}px;font-size:${b}px`; this.el.append(knall); setTimeout(() => knall.remove(), 800);
    // Gleich darauf steigt ein neuer auf
    setTimeout(() => { if (this.zu_) return; t.weg = false; cv.classList.remove("weg"); neuStarten(cv, "sb-neu"); }, 420);
  }

  // ---------- Prüfung ----------

  /** Sichtbare Rahmen der Figuren und vorderen Ballons bei ruhiger Kamera, für die Prüfung „START überdeckt nichts“. */
  kaesten(): { name: string; x: number; y: number; b: number; h: number }[] {
    return [...this.teile.values()].filter((t) => t.bild && (t.s.art === "figur" || t.s.name === "ballon")).map(({ s, bild: b }) => { const [x0, y0, x1, y1] = b!.fest ?? [-0.5, -0.58, 0.5, 0.67]; return { name: s.name, x: s.x + x0 * s.masz, y: s.y + y0 * s.masz, b: (x1 - x0) * s.masz, h: (y1 - y0) * s.masz }; });
  }
  /** Zustand für Prüfungen: gemalte Figuren, vordere Ballons, Sparstufe belegter Grafikspeicher in Megapixeln, ob der Wächter noch misst. */
  stand(): { figuren: number; spar: number; vorn: number; geplatzt: number; mpx: number; misst: boolean } {
    const alle = [...this.teile.values()], da = alle.filter((t) => t.bild);
    return { figuren: da.filter((t) => t.s.art === "figur").length, spar: ["sparsam", "steht"].filter((c) => this.el.classList.contains(c)).length, vorn: da.filter((t) => t.s.name === "ballon").length, geplatzt: alle.filter((t) => t.weg).length, mpx: Math.round(da.reduce((a, t) => a + t.bild!.cv.width * t.bild!.cv.height, 0) / 1e5) / 10, misst: this.misst };
  }
}
